// Tests for the lightmap baker (bake.js). Little made-up levels are baked into a temporary folder, and the light in the
// files it writes is compared with what bake.js's header says each kind of light gives, worked out here a second way.
// Run:  node tools/test-bake.js      (about 30 seconds; the last line reads "all N passed")
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), zlib = require('zlib'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'tbh-bake-'));
let count = 0, fails = 0;
process.on('uncaughtException', e => { fs.rmSync(TMP, { recursive: true, force: true }); console.log(e.stack + '\n\nFAILED: the test broke off (see above)'); process.exit(1); });
function check(name, v, ok) {
  count++;
  let pass = false; try { pass = !!ok(v); } catch (e) { v = 'check threw: ' + e.message; }
  if (!pass) fails++;
  console.log((pass ? 'ok   ' : 'FAIL ') + name + '  ' + JSON.stringify(v));
}

// ---- baking a level and reading what came out ----
function unpack(png) {
  const buf = Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'), idat = []; let w = 0, h = 0;
  for (let p = 8; p < buf.length;) {
    const len = buf.readUInt32BE(p), type = buf.toString('latin1', p + 4, p + 8);
    if (type === 'IHDR') { w = buf.readUInt32BE(p + 8); h = buf.readUInt32BE(p + 12); }
    if (type === 'IDAT') idat.push(buf.subarray(p + 8, p + 8 + len));
    p += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(w * h * 3), W = w * 3;
  for (let y = 0; y < h; y++) {      // the plain lightmap has plain rows (filter 0), the fine one whichever of PNG's five packs best
    const f = raw[y * (W + 1)];
    for (let i = 0; i < W; i++) {
      const a = i < 3 ? 0 : px[y * W + i - 3], b = y ? px[(y - 1) * W + i] : 0, c = i < 3 || !y ? 0 : px[(y - 1) * W + i - 3], q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c);
      px[y * W + i] = raw[y * (W + 1) + 1 + i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
    }
  }
  return { w, h, px };
}
function load(file, name, fine) {
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  const text = fs.readFileSync(file, 'utf8'); vm.runInContext(text, ctx);
  const m = (fine ? ctx.FINELIGHT : ctx.LIGHTMAPS)[name];
  return { size: m.size, lm: m.lm, boxes: m.boxes, small: m.small || 0, rects: Array.from(m.rects), ...unpack(m.png), text, dir: fine && unpack(m.dir) };
}
// bake(name, level, args): writes the level (plain data) as <name>.js and bakes it -> { status, text, lm: what it wrote }
function bake(name, level, args = []) {
  const file = path.join(TMP, name + '.js');
  if (level) fs.writeFileSync(file, `(window.LEVELS = window.LEVELS || {})[${JSON.stringify(name)}] = ${JSON.stringify(level)};\n`);
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bake.js'), file, ...args], { encoding: 'utf8' });
  return { status: r.status, text: r.stdout + r.stderr, lm: r.status !== 0 ? null : args.includes('--fine') ? load(path.join(TMP, name + '.fine.js'), name, true) : load(path.join(TMP, name + '.lightmap.js'), name) };
}

// ---- the lumels of a box face, as bake.js's header and js/render.js lay them out ----
const SG = [1, 1, -1];
function chart(b, f, lm) {
  const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1], i = f >> 1, s = f & 1 ? -1 : 1, ua = (i + 1) % 3, va = (i + 2) % 3;
  const c = a => (lo[a] + hi[a]) / 2, h = a => (hi[a] - lo[a]) / 2, n = a => Math.max(2, Math.ceil((hi[a] - lo[a]) / lm) + 1), nu = n(ua), nv = n(va);
  const along = (a, k, cnt) => { const m = h(a) > 0.15 ? 1 - 0.15 / h(a) : 0; return c(a) + SG[a] * h(a) * Math.max(-m, Math.min(m, k / (cnt - 1) * 2 - 1)); };
  const normal = [0, 0, 0]; normal[i] = SG[i] * s;
  return { nu, nv, normal, pos(iu, iv) { const p = [0, 0, 0]; p[i] = c(i) + SG[i] * (h(i) + 0.1) * s; p[ua] = along(ua, iu, nu); p[va] = along(va, iv, nv); return p; } };
}
const inside = (b, p, g = 0) => p[0] > b.x0 - g && p[0] < b.x1 + g && p[1] > b.y0 - g && p[1] < b.y1 + g && p[2] > b.z0 - g && p[2] < b.z1 + g;
// every lumel that is not inside a box: fn(where it is, its normal, what is stored [r, g, b], box number, face). A small box has no charts (bake.small).
function eachLumel(level, lm, fn) {
  level.boxes.forEach((b, bi) => {
    for (let f = 0; f < 6; f++) {
      const ch = chart(b, f, lm.lm), r = lm.rects.slice((bi * 6 + f) * 4, (bi * 6 + f) * 4 + 4);
      if (!r[2]) continue;
      for (let iv = 0; iv < ch.nv; iv++) for (let iu = 0; iu < ch.nu; iu++) {
        const p = ch.pos(iu, iv); if (level.boxes.some(q => inside(q, p))) continue;
        const o = ((r[1] + iv) * lm.w + r[0] + iu) * 3; fn(p, ch.normal, [lm.px[o], lm.px[o + 1], lm.px[o + 2]], bi, f);
      }
    }
  });
}
// is a box, made g bigger all round (smaller if g < 0), on the straight line from p to q? skip: a box to leave out
function blocked(boxes, p, q, g, skip) {
  return boxes.some((b, bi) => {
    if (bi === skip) return false;
    const lo = [b.x0 - g, b.y0 - g, b.z0 - g], hi = [b.x1 + g, b.y1 + g, b.z1 + g]; let t0 = 0, t1 = 1;
    for (let a = 0; a < 3; a++) {
      const d = q[a] - p[a];
      if (Math.abs(d) < 1e-12) { if (p[a] <= lo[a] || p[a] >= hi[a]) return false; continue; }
      const u = (lo[a] - p[a]) / d, v = (hi[a] - p[a]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      if (t0 >= t1) return false;
    }
    return true;
  });
}
// 1 if the way from p to q is free even with every box g bigger, 0 if it is shut even with every box g smaller, -1 if it depends on g (too close to call)
const free = (boxes, p, q, g, skip) => !blocked(boxes, p, q, g, skip) ? 1 : blocked(boxes, p, q, -g, skip) ? 0 : -1;
const enc = v => Math.sqrt(Math.min(v, 4) / 4) * 255, dec = c => 4 * (c / 255) ** 2;      // light <-> what is stored
// is a stored value what light `v` should give, allowing `tol` (a share of v) and the one step that storing it may cost?
const near = (code, v, tol = 0) => code > enc(v * (1 - tol)) - 1.001 && code < enc(v * (1 + tol)) + 1.001;
// compare every lumel with expect(p, normal, box) -> the light [r, g, b] it should have, or null when too close to call
function compare(level, lm, expect, tol) {
  const out = { lit: 0, dark: 0, skipped: 0, wrong: 0 };
  eachLumel(level, lm, (p, n, got, bi) => {
    const want = expect(p, n, bi);
    if (!want) out.skipped++; else if (!want.every((v, c) => v > 0 ? near(got[c], v, tol) : got[c] === 0)) { out.wrong++; if (!out.first) out.first = { p: p.map(v => +v.toFixed(2)), got, want: want.map(v => +enc(v).toFixed(1)) }; }
    else if (want[0] > 0) out.lit++; else out.dark++;
  });
  return out;
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

// ---- building blocks for the little levels ----
const BLACK = [0, 0, 0], GRAY = [0.6, 0.6, 0.6], RHO = 0.6 * 0.85;      // black bounces nothing; what gray bounces (bake.js: color, at most 0.9, times 0.85)
const box = (x0, y0, z0, x1, y1, z1, color = BLACK) => ({ x0, y0, z0, x1, y1, z1, mat: 'S', color });
// a closed room x0..x1, 0..h, z0..z1 with walls 10 thick: floor, ceiling, back (z0), front (z1), left (x0), right (x1)
const room = (x0, x1, h, z0, z1, color) => [box(x0 - 10, -10, z0 - 10, x1 + 10, 0, z1 + 10, color), box(x0 - 10, h, z0 - 10, x1 + 10, h + 10, z1 + 10, color),
  box(x0 - 10, 0, z0 - 10, x1 + 10, h, z0, color), box(x0 - 10, 0, z1, x1 + 10, h, z1 + 10, color), box(x0 - 10, 0, z0, x0, h, z1, color), box(x1, 0, z0, x1 + 10, h, z1, color)];

// ---- a bulb: its light, a hard shadow, and the soft edge a bigger bulb gives ----
const bulb = r => ({ boxes: [box(0, -10, 0, 200, 0, 200), box(120, 0, 60, 130, 80, 140)], bake: { lm: 5, rays: 4, ambient: 0 },
  lights: [{ type: 'point', x: 100, y: 50, z: 100, color: [1, 0.5, 0.25], power: 1000, r }] });
// the light of a bulb at p, were nothing in the way: the mean over its square, r from the middle to a side (r 0: a point)
function bulbLight(t, p, n) {
  const k = t.r ? 16 : 1; let sum = 0;
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
    const v = sub([t.x + ((i + 0.5) / k * 2 - 1) * t.r, t.y, t.z + ((j + 0.5) / k * 2 - 1) * t.r], p), d = Math.hypot(...v), ndl = dot(n, v) / d;
    if (ndl > 0) sum += ndl / (d * d + 60);
  }
  return t.power * sum / (k * k);
}
{
  const L = bulb(0), t = L.lights[0], b = bake('bulb', L);
  check('a bulb lights every lumel by power * cos / (d * d + 60), and a box in the way gives black', b.lm && compare(L, b.lm, (p, n, bi) => {
    const e = bulbLight(t, p, n), f = e > 0 ? free(L.boxes, p, [t.x, t.y, t.z], 0.01, bi) : 0;
    return f < 0 ? null : t.color.map(c => c * e * f);
  }), v => v && v.wrong === 0 && v.lit > 1200 && v.dark > 500 && v.skipped < 60);
  const S = bulb(8), s = bake('bulb-soft', S), partial = (lv, lm) => { let n = 0; eachLumel(lv, lm, (p, nrm, got, bi) => { const e = bulbLight(lv.lights[0], p, nrm); if (bi === 0 && e > 0.01 && dec(got[0]) > 0.05 * e && dec(got[0]) < 0.8 * e) n++; }); return n; };
  check('a bigger bulb (r) gives the same light in the open', s.lm && compare(S, s.lm, (p, n, bi) => {
    const e = bulbLight(S.lights[0], p, n); return bi === 0 && p[0] < 100 && e > 0 ? S.lights[0].color.map(c => c * e) : null;
  }, 0.03), v => v && v.wrong === 0 && v.lit > 700);
  check('and a soft shadow edge where the small one is hard (floor lumels in half shadow: small bulb, big bulb)', b.lm && s.lm && [partial(L, b.lm), partial(S, s.lm)], v => v && v[0] === 0 && v[1] >= 20);
}

// ---- a dark room: a faint lamp's light falls between the 256 steps it is stored in. Rounded, it would band, and under half a step go black ----
{
  const dark = (name, power) => {      // a black room with a lamp of this power in the middle: what its inner lumels should hold (in steps), against what they do
    const L = { boxes: room(0, 300, 150, 0, 300, BLACK), bake: { lm: 5, rays: 4, ambient: 0 }, lights: [{ type: 'point', x: 150, y: 75, z: 150, color: [1, 1, 1], power, r: 0 }] }, lm = bake(name, L).lm;
    const s = { faint: [0, 0, 0, 0], low: [0, 0, 0, 0], high: [0, 0, 0, 0] }, add = (t, want, got) => { t[0]++; t[1] += want; t[2] += got; if (!got) t[3]++; };
    eachLumel(L, lm, (p, n, c) => {
      if (p[0] < 0 || p[0] > 300 || p[1] < 0 || p[1] > 150 || p[2] < 0 || p[2] > 300) return;
      const v = enc(bulbLight(L.lights[0], p, n)), f = v - Math.floor(v);
      if (v < 0.5) add(s.faint, v, c[0]);                                            // rounding would store 0
      if (f > 0.1 && f < 0.4) add(s.low, f, c[0] - Math.floor(v));                   // rounding would store the step below: 0 over it
      if (f > 0.6 && f < 0.9) add(s.high, f, c[0] - Math.floor(v));                  // ... the step above: 1 over the lower one
    });
    return s;
  };
  const mean = s => [+(s[1] / s[0]).toFixed(3), +(s[2] / s[0]).toFixed(3)], { faint } = dark('very-faint', 0.25), { low, high } = dark('faint', 4);
  check('light under half a step is not all rounded to black, and keeps its mean (lumels, of them black, mean wanted, mean stored)', [faint[0], faint[3], ...mean(faint)],
    v => v[0] > 5000 && v[1] < 0.9 * v[0] && Math.abs(v[3] / v[2] - 1) < 0.05);
  check('and light between two steps is stored as a mix of both in the right share (the part above the lower step: wanted, stored; a quarter up, then three quarters up)', [...mean(low), ...mean(high)],
    v => low[0] > 2000 && high[0] > 2000 && Math.abs(v[1] - v[0]) < 0.03 && Math.abs(v[3] - v[2]) < 0.03);
}

// ---- a ceiling panel ----
{
  const L = { boxes: [box(0, -10, 0, 200, 0, 200)], bake: { lm: 10, rays: 4, ambient: 0 }, lights: [{ type: 'area', x0: 90, x1: 110, z0: 90, z1: 110, y: 100, color: [1, 0.8, 0.6], power: 20000 }] }, t = L.lights[0];
  check('an area light: power * cos at the surface * cos at the panel / (d * d), the mean over the panel', compare(L, bake('panel', L).lm, (p, n) => {
    let sum = 0;
    for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const v = sub([t.x0 + (i + 0.5) / 20 * (t.x1 - t.x0), t.y, t.z0 + (j + 0.5) / 20 * (t.z1 - t.z0)], p), d = Math.hypot(...v); if (dot(n, v) > 0 && v[1] > 0) sum += dot(n, v) / d * v[1] / d / (d * d); }
    return t.color.map(c => c * t.power * sum / 400);
  }, 0.03), v => v.wrong === 0 && v.lit > 400 && v.dark > 100);
}

// ---- sun and moon ----
{
  const L = { boxes: [box(0, -10, 0, 200, 0, 200), box(90, 0, 90, 110, 60, 110)], bake: { lm: 5, rays: 4, ambient: 0 }, lights: [{ type: 'sun', dir: [0.6, -1, 0.3], color: [0.5, 0.6, 0.7] }] }, t = L.lights[0], s = unit(t.dir.map(v => -v));
  check('a sun with no window shines wherever nothing is in the way: color * cos, and a shadow behind a pillar', compare(L, bake('sun', L).lm, (p, n, bi) => {
    const f = dot(n, s) > 0 ? free(L.boxes, p, p.map((v, a) => v + s[a] * 1000), 1.5, bi) : 0;
    return f < 0 ? null : t.color.map(c => c * dot(n, s) * f);
  }, 0.04), v => v.wrong === 0 && v.lit > 1500 && v.dark > 100 && v.skipped < 300);
}
// a black room with solid walls: one window only painted on the back wall, one a real hole in the left wall (its rectangle in
// the middle of the opening), one on the right wall, which faces away from the moon. A pillar stands in the first beam.
const moonRoom = () => {
  const boxes = room(0, 200, 100, 0, 200, BLACK);
  boxes.splice(4, 1, box(-10, 0, 0, 0, 40, 200), box(-10, 80, 0, 0, 100, 200), box(-10, 40, 0, 0, 80, 80), box(-10, 40, 140, 0, 80, 200));
  boxes.push(box(120, 0, 40, 130, 50, 50));
  return { boxes, bake: { lm: 5, rays: 4, ambient: 0 }, lights: [{ type: 'sun', dir: [0.5, -0.7, 0.5], color: [0.2, 0.3, 0.4], windows: [[60, 40, 120, 80], [-5, 40, 80, -5, 80, 140], [200, 40, 80, 200, 80, 140]] }] };
};
const moonLm = (() => {
  const L = moonRoom(), t = L.lights[0], s = unit(t.dir.map(v => -v)), b = bake('moon', L), through = [0, 0, 0];
  const wins = [{ a: 2, at: 0, lo: [60, 40], hi: [120, 80] }, { a: 0, at: -5, lo: [40, 80], hi: [80, 140] }, { a: 0, at: 200, lo: [40, 80], hi: [80, 140] }];      // lo, hi: along the other two axes, in the order x, y, z
  check('a moon comes in through windows on two walls, painted or a real hole, and through nothing else', b.lm && compare(L, b.lm, (p, n, bi) => {
    if (dot(n, s) <= 0) return [0, 0, 0];
    let best = 0;
    wins.forEach((w, wi) => {
      const gap = w.at - p[w.a]; if (s[w.a] * gap <= 0) return;
      const d = gap / s[w.a], h = p.map((v, a) => v + s[a] * d), o = [0, 1, 2].filter(a => a !== w.a), m = Math.min(h[o[0]] - w.lo[0], w.hi[0] - h[o[0]], h[o[1]] - w.lo[1], w.hi[1] - h[o[1]]);
      const stop = d - 3.2 / Math.abs(s[w.a]);      // the way is checked to 3.2 short of the window's wall
      const f = m < -3 ? 0 : stop < 0.5 ? -1 : Math.min(m > 3 ? 1 : -1, free(L.boxes, p, p.map((v, a) => v + s[a] * stop), 3, bi));
      if (f > 0) through[wi]++;
      if (f && best <= 0) best = f;
    });
    return best < 0 ? null : t.color.map(c => c * dot(n, s) * best);
  }, 0.04), v => v && v.wrong === 0 && v.lit > 60 && through[0] > 30 && through[1] > 30 && through[2] === 0);
  return b.lm;
})();

// ---- the glow of the sky ----
{
  const L = { boxes: [box(0, -10, 0, 100, 0, 100)], bake: { lm: 10, rays: 16, ambient: 0 }, skylight: { color: [0.3, 0.4, 0.5] } };
  check('a skylight with no window: a surface with nothing around it gets its color', compare(L, bake('sky', L).lm, () => L.skylight.color), v => v.wrong === 0 && v.lit > 300);
  const W = { boxes: room(0, 200, 100, 0, 200, BLACK), bake: { ambient: 0 }, skylight: { color: [0.9, 0.6, 0.3], window: [60, 100, 60, 140, 100, 140] } }, b = bake('skywin', W, ['10', '400', '--quick']);
  let got = [0, 0, 0], want = 0, n = 0;
  if (b.lm) eachLumel(W, b.lm, (p, nrm, c, bi, f) => {
    if (bi !== 0 || f !== 2 || p[0] < 5 || p[0] > 195 || p[2] < 5 || p[2] > 195) return;
    for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) { const v = sub([61 + i * 2, 100, 61 + j * 2], p), d = Math.hypot(...v); want += v[1] * v[1] / (Math.PI * d ** 4) * 4; }      // the share of what the floor sees that is window
    got = got.map((v, k) => v + dec(c[k])); n++;
  });
  check('a skylight through a window in the ceiling: the floor gets color * the share of its view that is window (mean over the floor: baked, expected)', [got[0] / n / 0.9, got[1] / n / 0.6, got[2] / n / 0.3, want / n].map(v => +v.toFixed(4)),
    v => n === 361 && v.slice(0, 3).every(g => Math.abs(g / v[3] - 1) < 0.05));
}

// ---- bounced light: in a closed room each bounce hands on the share of the light that the walls give back ----
// (the rooms here are sized so that rows of lumels fall exactly where one box stands on another: 32 or 64 lumels across)
const cube = (color, tight) => ({ boxes: room(0, 140, 140, 0, 140, color), rooms: [[0, 0, 0, 140, 140, 140]], bake: { lm: 5, rays: 64, ambient: 0, tight },
  lights: [{ type: 'point', x: 70, y: 70, z: 70, color: [1, 1, 1], power: 4000, r: 0 }] });
const meanLight = (L, lm) => {      // over the room's walls, each lumel counted by the area it stands for (half at an edge)
  let sum = 0, area = 0;
  eachLumel(L, lm, (p, n, c) => { if (p.some(v => v < 0 || v > 140)) return; const w = p.reduce((a, v) => a * (v === 0 || v === 140 ? 0.5 : 1), 1); sum += w * dec(c[0]); area += w; });
  return sum / area;
};
{
  const direct = bake('cube-black', cube(BLACK, true)), two = bake('cube-gray', cube(GRAY, true)), one = bake('cube-quick', cube(GRAY, true), ['5', '64', '--quick']), old = bake('cube-old', cube(GRAY, false));
  const d = meanLight(cube(BLACK), direct.lm), r = [meanLight(cube(GRAY), two.lm) / d, meanLight(cube(GRAY), one.lm) / d, meanLight(cube(GRAY), old.lm) / d].map(v => +v.toFixed(3));
  check(`two bounces in a gray room give 1 + b + b * b = ${(1 + RHO + RHO * RHO).toFixed(3)} times the direct light, --quick (one bounce) 1 + b = ${(1 + RHO).toFixed(3)} (tight; the third: not tight)`, r,
    v => Math.abs(v[0] / (1 + RHO + RHO * RHO) - 1) < 0.03 && Math.abs(v[1] / (1 + RHO) - 1) < 0.03);
  check('a level that lists its rooms gets no light outside them (lumels on the outside of the walls, and how many of them are lit)',
    (() => { let n = 0, lit = 0; eachLumel(cube(GRAY), old.lm, (p, nrm, c) => { if (p.some(v => v < -10 || v > 150)) { n++; if (c[0] > 0) lit++; } }); return [n, lit]; })(), v => v[0] > 5000 && v[1] === 0);
}
// two rooms with one solid wall between them and a lamp in the second: the first must stay black. The floor has a row of
// lumels exactly where the wall stands on it, and that is where the light gets through unless the level asks for tight.
{
  const WALL = [box(150, 0, 0, 160, 100, 100, GRAY)], FOUR = [box(150, 0, 0, 160, 50, 50, GRAY), box(150, 50, 0, 160, 100, 50, GRAY), box(150, 0, 50, 160, 50, 100, GRAY), box(150, 50, 50, 160, 100, 100, GRAY)];
  const two = (wall, tight, r = 0) => ({ boxes: room(0, 300, 100, 0, 100, GRAY).concat(wall), bake: { lm: 5, rays: 64, ambient: 0, tight }, lights: [{ type: 'point', x: 230, y: 50, z: 50, color: [1, 1, 1], power: 3000, r }] });
  const brightest = (name, L) => { let m = 0; eachLumel(L, bake(name, L).lm, (p, n, c) => { if (p[0] >= 0 && p[0] <= 150 && p[1] >= 0 && p[1] <= 100 && p[2] >= 0 && p[2] <= 100) m = Math.max(m, c[0]); }); return m; };
  check('tight: no light leaks into the dark room next door (brightest value there: tight, not tight)', [brightest('two-tight', two(WALL, true)), brightest('two-old', two(WALL, false))], v => v[0] === 0 && v[1] > 20);
  // the same with the wall built of four boxes that meet in a cross, and the lamp exactly level with both joints: so are a row and a column of lumels next door
  check('nor between the boxes of a wall built of four, the lamp level with their joints (brightest value next door: a point lamp, a bulb)', [brightest('four-point', two(FOUR, true)), brightest('four-bulb', two(FOUR, true, 1.5))], v => v[0] === 0 && v[1] === 0);
}

// ---- small boxes (bake.small): no charts, but a shadow all the same, and the light bounced off them taken from where the ray left ----
{
  const sunL = small => ({ boxes: [box(0, -10, 0, 200, 0, 200), box(90, 0, 90, 110, 20, 110)], bake: { lm: 2, rays: 4, ambient: 0, small }, lights: [{ type: 'sun', dir: [0.6, -1, 0.3], color: [0.5, 0.6, 0.7] }] });
  const S = sunL(20), s = bake('small', S), n = bake('small-not', sunL(0)), t = S.lights[0], d = unit(t.dir.map(v => -v)), lumels = r => +(/(\d+) lumels/.exec(r.text) || [])[1];
  const cubeLumels = [0, 1, 2, 3, 4, 5].reduce((a, f) => { const c = chart(S.boxes[1], f, 2); return a + c.nu * c.nv; }, 0);
  check('a box no bigger than bake.small every way gets no charts (its rects all 0, small: 1 in the file), and its lumels are saved (lumels: small, not small, its charts)',
    s.lm && n.lm && { rects: s.lm.rects.slice(24, 48).join(), small: s.lm.small, lumels: [lumels(s), lumels(n), cubeLumels], not: n.lm.small },
    v => v && /^0(,0){23}$/.test(v.rects) && v.small === 1 && v.not === 0 && v.lumels[1] - v.lumels[0] === v.lumels[2]);
  let shade = 0; if (s.lm) eachLumel(S, s.lm, (p, nrm, c, bi, f) => { if (bi === 0 && f === 2 && free(S.boxes, p, p.map((v, a) => v + d[a] * 1000), 1.5, 0) === 0) shade++; });
  check('and it still casts its shadow (every lumel: wrong, then floor lumels in its shadow)', s.lm && [compare(S, s.lm, (p, nrm, bi) => {
    const f = dot(nrm, d) > 0 ? free(S.boxes, p, p.map((v, a) => v + d[a] * 1000), 1.5, bi) : 0;
    return f < 0 ? null : t.color.map(c => c * dot(nrm, d) * f);
  }, 0.04).wrong, shade], v => v && v[0] === 0 && v[1] > 20);
  const boxRoom = small => { const L = cube(GRAY, true); L.boxes.push(box(30, 0, 30, 50, 20, 50, GRAY)); L.bake.small = small; return L; };
  const walls = small => { const L = boxRoom(small), lm = bake('small-room-' + small, L).lm; let sum = 0, k = 0; if (lm) eachLumel(L, lm, (p, nrm, c, bi) => { if (bi < 6 && !p.some(v => v < 0 || v > 140)) { sum += dec(c[0]); k++; } }); return sum / k; };
  check('in a gray room with a lamp and a gray box, small or not, the walls get about the same light (mean: small, not small)', [walls(20), walls(0)].map(v => +v.toFixed(4)),
    v => v.every(Number.isFinite) && Math.abs(v[0] / v[1] - 1) < 0.03);
}

// ---- the file the game reads ----
{
  const L = moonRoom(), lm = moonLm, used = new Uint8Array(lm.size * lm.size); let bad = 0;
  L.boxes.forEach((b, bi) => { for (let f = 0; f < 6; f++) {
    const ch = chart(b, f, lm.lm), [x, y, w, h] = lm.rects.slice((bi * 6 + f) * 4, (bi * 6 + f) * 4 + 4);
    if (w !== ch.nu || h !== ch.nv || x < 0 || y < 0 || x + w > lm.size || y + h > lm.size) bad++;
    else for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (used[j * lm.size + i]++) bad++;
  } });
  check('the lightmap file: one rectangle of the right size for every face, none overlapping, a square atlas', { size: lm.size, lm: lm.lm, boxes: lm.boxes, rects: lm.rects.length, png: [lm.w, lm.h], bad },
    v => v.bad === 0 && v.boxes === L.boxes.length && v.rects === L.boxes.length * 24 && v.lm === 5 && v.png[0] === v.size && v.png[1] === v.size && Number.isInteger(Math.log2(v.size)) && lm.text.startsWith('// Baked by bake.js'));
  const t1 = bake('moon', null, ['--threads=1']).lm.text, t3 = bake('moon', null, ['--threads=3']).lm.text;
  check('the same file whatever the number of threads', [t1 === lm.text, t3 === lm.text], v => v[0] && v[1]);
  check('numbers on the command line win over the level, and --quick doubles the lumel size', [bake('moon', null, ['8']).lm.lm, bake('moon', null, ['--quick']).lm.lm, bake('moon', null, ['8', '--quick']).lm.lm], v => v[0] === 8 && v[1] === 10 && v[2] === 8);
}

// ---- --fine: the light of the realistic look, stored only as finely as each chart needs, and the way it comes from ----
{
  // a small bulb over a floor with a post on it, nothing bouncing: the light and its way are known everywhere
  const L = { boxes: [box(0, -10, 0, 200, 0, 200), box(120, 0, 60, 130, 80, 140)], bake: { lm: 5, rays: 4, ambient: 0 }, lights: [{ type: 'point', x: 60, y: 50, z: 100, color: [1, 1, 1], power: 3000, r: 0 }] };
  const b = bake('fine', L, ['--fine']), m = b.lm, t = L.lights[0];
  // what the game's card reads at a spot of the floor (box 0, face 2: u along z from the far side, v along x), between four lumels
  const at = (im, x, z) => {
    const [x0, y0, w, h] = m.rects.slice(8, 12), u = x0 + (1 - z / 200) * (w - 1), v = y0 + x / 200 * (h - 1), i = Math.min(Math.floor(u), x0 + w - 2), j = Math.min(Math.floor(v), y0 + h - 2), a = u - i, c = v - j;
    return [0, 1, 2].map(k => { const g = (p, q) => im.px[((j + q) * im.w + i + p) * 3 + k]; return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - c) + (g(0, 1) * (1 - a) + g(1, 1) * a) * c; });
  };
  const out = { lit: 0, dark: 0, light: 0, way: 0 };
  if (m) for (let x = 6; x < 197; x += 7) for (let z = 6; z < 197; z += 7) {
    const p = [x, 0.1, z], f = free(L.boxes, p, [t.x, t.y, t.z], 3, 0); if (f < 0 || inside(L.boxes[1], p, 3)) continue;
    const got = at(m, x, z)[0], e = f ? bulbLight(t, p, [0, 1, 0]) : 0; out[f ? 'lit' : 'dark']++; out.light = Math.max(out.light, Math.abs(got - enc(e)));
    if (f) { const d = at(m.dir, x, z).map(v => v / 127.5 - 1), w = unit(sub([t.x, t.y, t.z], p)); out.way = Math.max(out.way, Math.hypot(...sub(d, w))); }
  }
  check('--fine: the light on a floor is right to 8 steps of 255 in the lit and the dark, and its way to 0.25 (a small lamp: 1 long)', m ? out : b.text, v => v.lit > 400 && v.dark > 60 && v.light <= 8 && v.way <= 0.25);
  const all = m && m.rects.reduce((n, v, i) => i % 4 === 2 ? n + v * m.rects[i + 1] : n, 0), used = m && new Uint8Array(m.w * m.h); let bad = 0;
  if (m) for (let k = 0; k < m.rects.length; k += 4) { const [x, y, w, h] = m.rects.slice(k, k + 4); if (w < 2 || h < 2 || x < 0 || y < 0 || x + w > m.size || y + h > m.size) bad++; else for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (used[j * m.w + i]++) bad++; }
  check('--fine: a chart for every face inside the atlas, none overlapping, two atlases of one size, and of the lumels baked only the floor\'s kept in full (the hard shadow lies on it)', m && { size: m.size, dir: m.dir.w, rects: m.rects.length, bad, floor: m.rects.slice(10, 12), all, baked: L.boxes.reduce((n, b) => n + [0, 1, 2, 3, 4, 5].reduce((k, f) => { const c = chart(b, f, 5 / 3); return k + c.nu * c.nv; }, 0), 0) },
    v => v && v.bad === 0 && v.size % 64 === 0 && v.dir === v.size && v.rects === 48 && v.floor.join() === '121,121' && v.all < 121 * 121 + 300 && v.baked > 2.5 * v.all);
  // nobody sees the floor under a box: it takes the light beside it, as far in as in the plain lightmap (4 lumels of 5 cm), for when the box is moved or cut away
  const U = { boxes: [box(0, -10, 0, 200, 0, 200), box(80, 0, 80, 110, 40, 110)], bake: { lm: 5, rays: 4, tight: true }, lights: [{ type: 'point', x: 40, y: 150, z: 40, color: [1, 1, 1], power: 20000, r: 0 }] };
  const under = [bake('foot', U).lm, bake('foot', null, ['--fine']).lm].map(u => { if (!u) return null; const [x0, y0, w, h] = u.rects.slice(8, 12); return u.px[((y0 + Math.round(95 / 200 * (h - 1))) * u.w + x0 + Math.round((1 - 95 / 200) * (w - 1))) * 3]; });
  check('--fine: the floor under the middle of a box 30 cm wide is about as bright as in the plain lightmap (stored light: plain, fine), not black', under, v => v[0] > 50 && Math.abs(v[1] - v[0]) < 25);
  check('--fine: the same file whatever the number of threads', m && bake('fine', null, ['--fine', '--threads=3']).lm.text === m.text, v => v === true);
  const upToDate = lv => { if (lv) fs.writeFileSync(path.join(TMP, 'fine.js'), `(window.LEVELS = window.LEVELS || {}).fine = ${JSON.stringify(lv)};\n`); return spawnSync(process.execPath, [path.join(ROOT, 'bake.js'), path.join(TMP, 'fine.js'), '--fine', '--check']).status; };
  const moved = JSON.parse(JSON.stringify(L)), lamp = JSON.parse(JSON.stringify(L)); moved.boxes[1].x1 += 1; lamp.lights[0].power = 2900;
  check('--fine --check: right after a bake, with a box moved, with a lamp dimmed, and as it was again', [upToDate(), upToDate(moved), upToDate(lamp), upToDate(L)], v => v.join() === '0,1,1,0');
}

// ---- parts, level functions, and what it says when something is wrong ----
{
  const file = n => path.join(TMP, n + '.js'), says = (r, re) => r.status === 1 && re.test(r.text) ? true : r.text.trim().split('\n').pop();
  fs.writeFileSync(file('whole'), `(window.LEVELS = window.LEVELS || {}).whole = { boxes: [], parts: ['whole-a', 'whole-b'], bake: { lm: 10, rays: 4 }, order: [],
    textures: [{ paint() { throw new Error('the baker called a level function'); } }], lights: [{ type: 'point', x: 50, y: 50, z: 50, color: [1, 1, 1], power: 500 }] };\n`);
  fs.writeFileSync(file('whole-a'), `if (typeof MeshKit !== 'object') throw new Error('js/meshkit.js was not loaded for the level');
    LEVELS.whole.order.push('a'); LEVELS.whole.boxes.push({ x0: 0, y0: -10, z0: 0, x1: 100, y1: 0, z1: 100, mat: 'S', color: [0.5, 0.5, 0.5] });\n`);
  check('a missing part stops the bake and is named', says(bake('whole'), /its part whole-b\.js is missing/), v => v === true);
  fs.writeFileSync(file('whole-b'), `LEVELS.whole.order.push('b'); if (LEVELS.whole.order.join() !== 'a,b') throw new Error('parts out of order'); LEVELS.whole.boxes.push({ x0: 40, y0: 0, z0: 40, x1: 60, y1: 20, z1: 60, mat: 'S', color: [0.5, 0.5, 0.5] });\n`);
  check('parts are run in order and add their boxes, with MeshKit there for them; a function in the level is not called', (r => r.lm ? r.lm.boxes : r.text)(bake('whole')), v => v === 2);
  check('an unknown switch', says(bake('whole', null, ['--fast']), /unknown switch --fast/), v => v === true);
  check('a level file that is not there', says(bake('nothing'), /there is no level file/), v => v === true);
  check('a box with its corners the wrong way round', says(bake('badbox', { boxes: [box(10, 0, 0, 0, 10, 10)] }), /box 0 is not right/), v => v === true);
  check('a light of an unknown type', says(bake('badlight', { boxes: [box(0, 0, 0, 10, 10, 10)], lights: [{ type: 'spot', color: [1, 1, 1] }] }), /light 0 \(spot\): the types are area, point and sun/), v => v === true);
  const beam = { boxes: [box(0, 0, 0, 50000, 1, 1)], bake: { lm: 4, rays: 4 } }, big = bake('beam', beam), fits = (/Lumel size ([\d.]+) would/.exec(big.text) || [])[1];
  check('charts that cannot fit a 4096 atlas: it stops and names a lumel size that does fit (the size, then the atlas baked with it)', [big.status, +fits, fits && (bake('beam', null, [fits]).lm || {}).size], v => v[0] === 1 && v[1] > 12 && v[1] < 14 && v[2] === 4096);
}

// ---- the kitchen's lightmap in the project is the one the present baker makes from the present level ----
{
  fs.cpSync(path.join(ROOT, 'levels'), path.join(TMP, 'levels'), { recursive: true });      // a copy, so that the bake writes nothing into the project
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bake.js'), path.join(TMP, 'levels/kitchen.js')], { encoding: 'utf8' });
  const secs = +(/([\d.]+) s in all/.exec(r.stdout) || [])[1], same = r.status === 0 && fs.readFileSync(path.join(TMP, 'lightmaps/kitchen.js'), 'utf8') === fs.readFileSync(path.join(ROOT, 'lightmaps/kitchen.js'), 'utf8');
  check('lightmaps/kitchen.js is up to date (if not: node bake.js kitchen); seconds the bake took', same ? secs : (r.stderr.trim() || 'it differs from a fresh bake'), v => typeof v === 'number');
}

fs.rmSync(TMP, { recursive: true, force: true });
console.log(fails ? `\n${fails} of ${count} FAILED` : `\nall ${count} passed`);
process.exitCode = fails ? 1 : 0;
