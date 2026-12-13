#!/usr/bin/env node
// Bakes the lighting for a level into a lightmap, the way the old Quake / Half-Life map compilers did:
// every surface gets a small grid of light samples ("lumels"); each one adds up the lamps and sun it can see
// (soft shadows), then two rounds of light bounced off the other surfaces.
//
//   node bake.js kitchen [lumel size, default 4] [bounce rays, default 32]
//
// Reads levels/<name>.js and writes lightmaps/<name>.js (and a .png to look at). Re-run it whenever the level's boxes or lights change.
'use strict';
const fs = require('fs'), vm = require('vm'), zlib = require('zlib'), path = require('path');
const levelName = (process.argv[2] || 'kitchen').replace(/^levels\//, '').replace(/\.js$/, ''), levelFile = 'levels/' + levelName + '.js';
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
const kit = path.join(__dirname, 'js/meshkit.js');          // levels may build their props with it
if (fs.existsSync(kit)) vm.runInContext(fs.readFileSync(kit, 'utf8'), ctx, { filename: 'js/meshkit.js' });
vm.runInContext(fs.readFileSync(path.join(__dirname, levelFile), 'utf8'), ctx, { filename: levelFile });
const L = ctx.window.LEVELS[levelName], boxes = L.boxes;
const LM = Number(process.argv[3]) || (L.bake && L.bake.lm) || 4, RAYS = Number(process.argv[4]) || (L.bake && L.bake.rays) || 32;
const t0 = Date.now();

// ---- solids as a flat array for fast ray tests ----
const solidIdx = []; boxes.forEach((b, i) => { if (b.mat !== 'D') solidIdx.push(i); });
const NS = solidIdx.length, SB = new Float64Array(NS * 6);
solidIdx.forEach((bi, k) => { const b = boxes[bi]; SB.set([b.x0, b.y0, b.z0, b.x1, b.y1, b.z1], k * 6); });
function occluded(ox, oy, oz, dx, dy, dz, maxT) {
  const hiT = maxT - 1e-3;
  for (let k = 0, o = 0; k < NS; k++, o += 6) {
    let a = 1e-3, b = hiT, t1, t2;
    if (dx > 1e-9 || dx < -1e-9) { t1 = (SB[o] - ox) / dx; t2 = (SB[o + 3] - ox) / dx; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > a) a = t1; if (t2 < b) b = t2; if (a > b) continue; } else if (ox <= SB[o] || ox >= SB[o + 3]) continue;
    if (dy > 1e-9 || dy < -1e-9) { t1 = (SB[o + 1] - oy) / dy; t2 = (SB[o + 4] - oy) / dy; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > a) a = t1; if (t2 < b) b = t2; if (a > b) continue; } else if (oy <= SB[o + 1] || oy >= SB[o + 4]) continue;
    if (dz > 1e-9 || dz < -1e-9) { t1 = (SB[o + 2] - oz) / dz; t2 = (SB[o + 5] - oz) / dz; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > a) a = t1; if (t2 < b) b = t2; if (a > b) continue; } else if (oz <= SB[o + 2] || oz >= SB[o + 5]) continue;
    return true;
  }
  return false;
}
// nearest hit: sets hitT, hitK (solid number), hitAxis (0 x, 1 y, 2 z)
let hitT = 0, hitK = -1, hitAxis = 0;
function trace(ox, oy, oz, dx, dy, dz) {
  hitT = 1e9; hitK = -1;
  for (let k = 0, o = 0; k < NS; k++, o += 6) {
    let a = 1e-3, b = hitT, ax = -1, t1, t2;
    if (dx > 1e-9 || dx < -1e-9) { t1 = (SB[o] - ox) / dx; t2 = (SB[o + 3] - ox) / dx; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > a) { a = t1; ax = 0; } if (t2 < b) b = t2; if (a > b) continue; } else if (ox <= SB[o] || ox >= SB[o + 3]) continue;
    if (dy > 1e-9 || dy < -1e-9) { t1 = (SB[o + 1] - oy) / dy; t2 = (SB[o + 4] - oy) / dy; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > a) { a = t1; ax = 1; } if (t2 < b) b = t2; if (a > b) continue; } else if (oy <= SB[o + 1] || oy >= SB[o + 4]) continue;
    if (dz > 1e-9 || dz < -1e-9) { t1 = (SB[o + 2] - oz) / dz; t2 = (SB[o + 5] - oz) / dz; if (t1 > t2) { const s = t1; t1 = t2; t2 = s; } if (t1 > a) { a = t1; ax = 2; } if (t2 < b) b = t2; if (a > b) continue; } else if (oz <= SB[o + 2] || oz >= SB[o + 5]) continue;
    if (ax >= 0) { hitT = a; hitK = k; hitAxis = ax; }
  }
  return hitK >= 0;
}
function inSolid(x, y, z) { for (let o = 0; o < NS * 6; o += 6) if (x > SB[o] && x < SB[o + 3] && y > SB[o + 1] && y < SB[o + 4] && z > SB[o + 2] && z < SB[o + 5]) return true; return false; }
function inRooms(x, y, z) { for (const r of L.rooms) if (x >= r[0] && x <= r[3] && y >= r[1] && y <= r[4] && z >= r[2] && z <= r[5]) return true; return false; }

// ---- one chart (grid of lumels) per box face, in the same face order and axes the game's box builder uses ----
// faces: 0 +x, 1 -x, 2 +y, 3 -y, 4 -z, 5 +z.  Box axes: 0 = +x, 1 = +y, 2 = -z.
const E = [[1, 0, 0], [0, 1, 0], [0, 0, -1]];
const charts = [];
boxes.forEach((b, bi) => {
  const c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2], h = [(b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2];
  for (let f = 0; f < 6; f++) {
    const i = f >> 1, ua = (i + 1) % 3, va = (i + 2) % 3;
    charts.push({ bi, f, i, s: f & 1 ? -1 : 1, ua, va, c, h, nu: Math.max(2, Math.ceil(2 * h[ua] / LM) + 1), nv: Math.max(2, Math.ceil(2 * h[va] / LM) + 1), x: 0, y: 0, off: 0 });
  }
});
let SIZE = 512, total = 0;
for (const ch of charts) total += ch.nu * ch.nv;
const order = charts.slice().sort((a, b) => b.nv - a.nv);
for (;;) {
  let x = 0, y = 0, rowH = 0, ok = true;
  for (const ch of order) {
    if (ch.nu > SIZE) { ok = false; break; }
    if (x + ch.nu > SIZE) { x = 0; y += rowH; rowH = 0; }
    if (y + ch.nv > SIZE) { ok = false; break; }
    ch.x = x; ch.y = y; x += ch.nu; if (ch.nv > rowH) rowH = ch.nv;
  }
  if (ok) break;
  SIZE *= 2;
}
let off = 0; for (const ch of charts) { ch.off = off; off += ch.nu * ch.nv; }
const N = off, POS = new Float32Array(N * 3), valid = new Uint8Array(N);
for (const ch of charts) {
  const { c, h, i, s, ua, va, nu, nv } = ch;
  for (let iv = 0; iv < nv; iv++) for (let iu = 0; iu < nu; iu++) {
    let tu = iu / (nu - 1) * 2 - 1, tv = iv / (nv - 1) * 2 - 1;
    const mu = h[ua] > 0.15 ? 1 - 0.15 / h[ua] : 0, mv = h[va] > 0.15 ? 1 - 0.15 / h[va] : 0;   // keep samples just inside the edges
    tu = Math.max(-mu, Math.min(mu, tu)); tv = Math.max(-mv, Math.min(mv, tv));
    const k = ch.off + iv * nu + iu, p = [0, 0, 0];
    for (let a = 0; a < 3; a++) p[a] = c[a] + E[i][a] * (h[i] * s + 0.1 * s) + E[ua][a] * h[ua] * tu + E[va][a] * h[va] * tv;
    POS[k * 3] = p[0]; POS[k * 3 + 1] = p[1]; POS[k * 3 + 2] = p[2];
    valid[k] = inRooms(p[0], p[1], p[2]) && !inSolid(p[0], p[1], p[2]) ? 1 : 0;
  }
}
let nValid = 0; for (let k = 0; k < N; k++) nValid += valid[k];
console.log(`${boxes.length} boxes, ${charts.length} faces, ${N} lumels (${nValid} can be seen), atlas ${SIZE}x${SIZE}, lumel ${LM}`);

let seed = 12345;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- pass 1: light straight from the lamps and the sun ----
const direct = new Float32Array(N * 3);
function addDirect(k, nx, ny, nz) {
  const px = POS[k * 3], py = POS[k * 3 + 1], pz = POS[k * 3 + 2];
  let r = 0, g = 0, b = 0;
  for (const Lt of L.lights) {
    if (Lt.type === 'area') {
      const G = 4; let sum = 0;
      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
        const sx = Lt.x0 + (i + rnd()) / G * (Lt.x1 - Lt.x0), sz = Lt.z0 + (j + rnd()) / G * (Lt.z1 - Lt.z0);
        const dx = sx - px, dy = Lt.y - py, dz = sz - pz, d = Math.hypot(dx, dy, dz), ndl = (nx * dx + ny * dy + nz * dz) / d, cl = dy / d;
        if (ndl <= 0 || cl <= 0) continue;
        if (!occluded(px, py, pz, dx / d, dy / d, dz / d, d)) sum += ndl * cl / (d * d);
      }
      const e = Lt.power * sum / (G * G); r += Lt.color[0] * e; g += Lt.color[1] * e; b += Lt.color[2] * e;
    } else if (Lt.type === 'point') {
      const S = 4; let sum = 0;
      for (let i = 0; i < S; i++) {
        const dx = Lt.x + (rnd() - 0.5) * 3 - px, dy = Lt.y - py, dz = Lt.z + (rnd() - 0.5) * 3 - pz, d = Math.hypot(dx, dy, dz), ndl = (nx * dx + ny * dy + nz * dz) / d;
        if (ndl <= 0) continue;
        if (!occluded(px, py, pz, dx / d, dy / d, dz / d, d)) sum += ndl / (d * d + 60);
      }
      const e = Lt.power * sum / S; r += Lt.color[0] * e; g += Lt.color[1] * e; b += Lt.color[2] * e;
    } else if (Lt.type === 'sun') {
      const S = 6, w = Lt.window; let sum = 0;
      for (let i = 0; i < S; i++) {
        let dx = -Lt.dir[0] + (rnd() - 0.5) * 0.03, dy = -Lt.dir[1] + (rnd() - 0.5) * 0.03, dz = -Lt.dir[2] + (rnd() - 0.5) * 0.03; const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl;
        const ndl = nx * dx + ny * dy + nz * dz;
        if (ndl <= 0 || dz >= -1e-6 || pz <= 0.2) continue;
        const t = (pz - 0.05) / -dz, wx = px + dx * t, wy = py + dy * t;
        if (wx < w[0] || wx > w[2] || wy < w[1] || wy > w[3]) continue;
        if (!occluded(px, py, pz, dx, dy, dz, t)) sum += ndl;
      }
      const e = sum / S; r += Lt.color[0] * e; g += Lt.color[1] * e; b += Lt.color[2] * e;
    }
  }
  direct[k * 3] = r; direct[k * 3 + 1] = g; direct[k * 3 + 2] = b;
}
for (const ch of charts) { const n = E[ch.i].map(v => v * ch.s); for (let q = 0; q < ch.nu * ch.nv; q++) if (valid[ch.off + q]) addDirect(ch.off + q, n[0], n[1], n[2]); }
console.log(`direct light done, ${((Date.now() - t0) / 1000).toFixed(1)} s`);

// ---- passes 2 and 3: light bounced off other surfaces, plus the sky through the window and the glow of hot things ----
const chartOf = new Int32Array(boxes.length * 6); charts.forEach((ch, n) => { chartOf[ch.bi * 6 + ch.f] = n; });
function lumelAt(k, axis, dir, hx, hy, hz) {       // the lumel on solid k where a ray along `axis` hit it
  const bi = solidIdx[k], out = dir > 0 ? -1 : 1, f = axis === 2 ? (out < 0 ? 4 : 5) : axis * 2 + (out > 0 ? 0 : 1);
  const ch = charts[chartOf[bi * 6 + f]], rel = [hx - ch.c[0], hy - ch.c[1], hz - ch.c[2]];
  const cu = rel[ch.ua] * (ch.ua === 2 ? -1 : 1) / ch.h[ch.ua], cv = rel[ch.va] * (ch.va === 2 ? -1 : 1) / ch.h[ch.va];
  const iu = Math.max(0, Math.min(ch.nu - 1, Math.round((cu + 1) / 2 * (ch.nu - 1)))), iv = Math.max(0, Math.min(ch.nv - 1, Math.round((cv + 1) / 2 * (ch.nv - 1))));
  return ch.off + iv * ch.nu + iu;
}
const SKY = L.skylight;
function gather(src, withSky) {
  const out = new Float32Array(N * 3), G = Math.max(2, Math.round(Math.sqrt(RAYS)));
  for (const ch of charts) {
    const n = E[ch.i].map(v => v * ch.s), tu = E[ch.ua], tv = E[ch.va];
    for (let q = 0; q < ch.nu * ch.nv; q++) {
      const k = ch.off + q; if (!valid[k]) continue;
      const px = POS[k * 3], py = POS[k * 3 + 1], pz = POS[k * 3 + 2];
      let r = 0, g = 0, b = 0;
      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
        const u1 = (i + rnd()) / G, ph = (j + rnd()) / G * 6.2831853, rr = Math.sqrt(u1), lz = Math.sqrt(1 - u1), lx = rr * Math.cos(ph), ly = rr * Math.sin(ph);
        const dx = n[0] * lz + tu[0] * lx + tv[0] * ly, dy = n[1] * lz + tu[1] * lx + tv[1] * ly, dz = n[2] * lz + tu[2] * lx + tv[2] * ly;
        if (!trace(px, py, pz, dx, dy, dz)) continue;
        const hx = px + dx * hitT, hy = py + dy * hitT, hz = pz + dz * hitT, bx = boxes[solidIdx[hitK]];
        if (withSky && SKY && hitAxis === 2 && hz < 0.01 && hx > SKY.window[0] && hx < SKY.window[2] && hy > SKY.window[1] && hy < SKY.window[3]) { r += SKY.color[0]; g += SKY.color[1]; b += SKY.color[2]; continue; }
        if (withSky && bx.mat === 'H') { r += 3; g += 0.9; b += 0.25; continue; }
        const m = lumelAt(hitK, hitAxis, hitAxis === 0 ? dx : hitAxis === 1 ? dy : dz, hx, hy, hz) * 3, al = 0.85;
        r += src[m] * Math.min(0.9, bx.color[0]) * al; g += src[m + 1] * Math.min(0.9, bx.color[1]) * al; b += src[m + 2] * Math.min(0.9, bx.color[2]) * al;
      }
      out[k * 3] = r / (G * G); out[k * 3 + 1] = g / (G * G); out[k * 3 + 2] = b / (G * G);
    }
  }
  return out;
}
const b1 = gather(direct, true); console.log(`first bounce done, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
const b2 = gather(b1, false); console.log(`second bounce done, ${((Date.now() - t0) / 1000).toFixed(1)} s`);

// smooth the bounced light a little inside each chart (takes the speckle out), then add everything up
const ind = new Float32Array(N * 3);
for (const ch of charts) for (let iv = 0; iv < ch.nv; iv++) for (let iu = 0; iu < ch.nu; iu++) {
  const k = ch.off + iv * ch.nu + iu; if (!valid[k]) continue;
  let r = 0, g = 0, b = 0, w = 0;
  for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
    const u = iu + du, v = iv + dv; if (u < 0 || v < 0 || u >= ch.nu || v >= ch.nv) continue;
    const m = ch.off + v * ch.nu + u; if (!valid[m]) continue;
    const ww = du === 0 && dv === 0 ? 2 : 1; r += (b1[m * 3] + b2[m * 3]) * ww; g += (b1[m * 3 + 1] + b2[m * 3 + 1]) * ww; b += (b1[m * 3 + 2] + b2[m * 3 + 2]) * ww; w += ww;
  }
  ind[k * 3] = r / w; ind[k * 3 + 1] = g / w; ind[k * 3 + 2] = b / w;
}
const tot = new Float32Array(N * 3);
for (let k = 0; k < N * 3; k++) tot[k] = direct[k] + ind[k] + 0.012;
// lumels nobody can see borrow from their neighbours, so no dark fringe leaks in at the edges
for (let pass = 0; pass < 4; pass++) {
  const grow = [];
  for (const ch of charts) for (let iv = 0; iv < ch.nv; iv++) for (let iu = 0; iu < ch.nu; iu++) {
    const k = ch.off + iv * ch.nu + iu; if (valid[k]) continue;
    let r = 0, g = 0, b = 0, w = 0;
    for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = iu + du, v = iv + dv; if (u < 0 || v < 0 || u >= ch.nu || v >= ch.nv) continue; const m = ch.off + v * ch.nu + u; if (valid[m]) { r += tot[m * 3]; g += tot[m * 3 + 1]; b += tot[m * 3 + 2]; w++; } }
    if (w) grow.push([k, r / w, g / w, b / w]);
  }
  for (const [k, r, g, b] of grow) { tot[k * 3] = r; tot[k * 3 + 1] = g; tot[k * 3 + 2] = b; valid[k] = 2; }
}

// ---- write the atlas as a PNG inside a .js file (so the game can load it straight from disk) ----
const px = Buffer.alloc(SIZE * (SIZE * 3 + 1));
const enc = v => Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.min(v, 4) / 4) * 255)));   // stored as sqrt(light / 4)
for (const ch of charts) for (let iv = 0; iv < ch.nv; iv++) for (let iu = 0; iu < ch.nu; iu++) {
  const k = (ch.off + iv * ch.nu + iu) * 3, o = (ch.y + iv) * (SIZE * 3 + 1) + 1 + (ch.x + iu) * 3;
  px[o] = enc(tot[k]); px[o + 1] = enc(tot[k + 1]); px[o + 2] = enc(tot[k + 2]);
}
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0); return Buffer.concat([len, td, crc]); }
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4); ihdr[8] = 8; ihdr[9] = 2;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(px, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
const rects = []; for (const ch of charts) rects.push(ch.x, ch.y, ch.nu, ch.nv);
const outName = 'lightmaps/' + levelName + '.js';
fs.mkdirSync(path.join(__dirname, 'lightmaps'), { recursive: true });
fs.writeFileSync(path.join(__dirname, outName), `// Baked by bake.js from ${levelFile}. Do not edit: re-run the baker.\n(window.LIGHTMAPS = window.LIGHTMAPS || {}).${levelName} = { size: ${SIZE}, lm: ${LM}, boxes: ${boxes.length}, rects: [${rects.join(',')}], png: "data:image/png;base64,${png.toString('base64')}" };\n`);
fs.writeFileSync(path.join(__dirname, outName.replace(/\.js$/, '.png')), png);
console.log(`wrote ${outName} (${Math.round(png.length / 1024)} KB of PNG), ${((Date.now() - t0) / 1000).toFixed(1)} s in all`);
