// Tiny Bug Hunter — js/loud.js: how loud he is, made to be felt (the Hunt only; Greg 12-22: "I want to feel more of the
// sensitivity of my noisiness and the idea that the stalker can hear me like do everything").
//   THE RING    each noise of his own (the 'noise' hook with a `what`: js/core.js) sweeps out over the motion tracker as far as it
//               carries (Stealth.reach). One that carries past the tracker's edge runs off it and lights the rim: one band a room or
//               so, two, three for across the house. The rim goes amber for a moment when something big has heard him (Stealth.heardT).
//   UNDERFOOT   crumbs, foil and paper on the floor give him away as he walks or runs over them; crouched (C) he makes no sound
//               on them. Two kinds: what the levels have lying about already (their boxes, by the color's name: NAMES), and patches
//               put down afresh each Hunt (Loud.patches), by the old food, in the doorways and about the floors, to be gone round or
//               crept over.
// Loud.tune the numbers; Loud.rings the sweeps now; Loud.last the last crunch ({ kind, loud, t }), for tests. The address: ?litter=off
// puts no patches down. Its dice are its own, so the game's fall as they would without it. tools/test-loud.js tests it.
(function () {
  'use strict';
  const T = {
    speed: 420, fade: 0.7, again: 0.2,            // the ring: cm/s it sweeps out at; seconds it takes to fade at its end; at least this long between two (a louder one always goes)
    band: 450, bands: 3, rim: 1.1,                // past the tracker's edge: a band on the rim for every so many cm, at most so many; seconds they glow
    heard: 1.6,                                   // seconds the rim is amber after something big heard him
    patches: [8, 12, 16], small: 0.6,             // patches put down (easy, normal, hard); this share of them in a place of one room
    radius: [6, 10], bits: 16, clear: 90,         // a patch: how far out from its middle it goes, cm; its bits; none this near the way in
    foil: 0.35,                                   // the share of them that are foil and wrappers; the rest crumbs
    walk: 0.35, run: 0.6                          // how loud a step on them is, walking and running (a step on a bare floor: 0.2 and 0.5, for the big ones only)
  };
  // what crunches among a level's own colors, by the name: [the name, the sound, its pitch]
  const NAMES = [[/foil|wrapper|sleeve|crinkle|news|paper$|receipt/i, 'crinkle', 1], [/crumb|kibble|cereal|chips?$|crust|saltine|cracker|sawdust|straw$/i, 'crumbs', 1]];
  let seed = 20261222;
  const rnd = () => (seed = seed * 1664525 + 1013904223 >>> 0) / 4294967296;
  const LD = window.Loud = { tune: T, rings: [], patches: [], last: null, draw, under };
  const hunting = () => GAME === MODES.hunt;
  const pick3 = a => a[S.diff === 'easy' ? 0 : S.diff === 'hard' ? 2 : 1];

  // ---- the ring ----
  let ringT = -9, ringR = 0;
  on('noise', (x, y, z, loud, what) => {
    if (!what || !hunting() || !window.Stealth || !Stealth.on) return;
    const r = Stealth.reach(loud, what);
    if (time - ringT < T.again && r <= ringR) return;
    ringT = time; ringR = r;
    LD.rings.push({ x, z, r, t: time });
    if (LD.rings.length > 6) LD.rings.shift();
  });
  // drawn by the tracker (js/modes.js radar): c the HUD's canvas, its middle and its size on the screen, how many cm that is
  function draw(c, cx, cy, R, range) {
    if (!window.Stealth || !Stealth.on) return;
    const heard = clamp(1 - (time - Stealth.heardT) / T.heard, 0, 1), sy = Math.sin(p.yaw), cw = Math.cos(p.yaw), k = R / range;
    LD.rings = LD.rings.filter(q => time - q.t < q.r / T.speed + T.fade + T.rim);
    let bands = 0, glow = 0;
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.clip(); c.lineWidth = 2;
    for (const q of LD.rings) {
      const age = time - q.t, r = Math.min(age * T.speed, q.r), end = age - q.r / T.speed, a = end > 0 ? 1 - end / T.fade : 1;
      const dx = q.x - p.x, dz = q.z - p.z, x = cx + (dx * cw + dz * sy) * k, y = cy + (dz * cw - dx * sy) * k;
      if (a > 0 && r * k < R * 3) { c.beginPath(); c.arc(x, y, r * k, 0, 6.283); c.strokeStyle = 'rgba(255,220,120,' + (0.75 * a).toFixed(2) + ')'; c.stroke(); }
      if (q.r > range) {
        const n = Math.min(T.bands, 1 + Math.floor((q.r - range) / T.band)), g = clamp(1 - (age - range / T.speed) / T.rim, 0, 1);
        if (age > range / T.speed && g > 0) { bands = Math.max(bands, n); glow = Math.max(glow, g); }
      }
    }
    c.restore();
    c.lineWidth = 2;
    for (let i = 0; i < bands; i++) { c.beginPath(); c.arc(cx, cy, R + 3 + i * 4, 0, 6.283); c.strokeStyle = 'rgba(255,220,120,' + (glow * (0.8 - 0.18 * i)).toFixed(2) + ')'; c.stroke(); }
    if (heard > 0) { c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.lineWidth = 4; c.strokeStyle = 'rgba(255,140,40,' + (heard * (0.7 + 0.3 * Math.sin(time * 22))).toFixed(2) + ')'; c.stroke(); }
    c.lineWidth = 1;
  }

  // ---- underfoot ----
  // the level's own: its boxes of a color that crunches, by 16 cm squares of the floor plan, looked up when a Hunt starts
  let own = null, ownL = null;
  const cell = (x, z) => Math.floor(x / 16) + Math.floor(z / 16) * 4096;
  function index() {
    if (ownL === L) return;
    ownL = L; own = new Map();
    const kinds = new Map();
    for (const n in L.C || {}) { const k = NAMES.find(q => q[0].test(n)); if (k) kinds.set(L.C[n], k); }
    if (!kinds.size) return;
    for (const b of L.boxes) {
      const k = kinds.get(b.color); if (!k) continue;
      for (let ix = Math.floor(b.x0 / 16); ix <= Math.floor(b.x1 / 16); ix++) for (let iz = Math.floor(b.z0 / 16); iz <= Math.floor(b.z1 / 16); iz++) { const c = ix + iz * 4096; if (!own.has(c)) own.set(c, []); own.get(c).push([b, k]); }
    }
  }
  // what crunches under a body with its feet at (x, y, z): [name, sound, pitch], or null
  function under(x, y, z) {
    for (const q of LD.patches) if (Math.abs(q.y - y) < 1.5 && Math.hypot(q.x - x, q.z - z) < q.r + 1) return q.foil ? ['foil', 'crinkle', 1.15] : ['crumbs', 'crumbs', 1];
    if (!own) return null;
    const a = own.get(cell(x, z)); if (!a) return null;
    for (const [b, k] of a) if (x > b.x0 - 1.5 && x < b.x1 + 1.5 && z > b.z0 - 1.5 && z < b.z1 + 1.5 && y > b.y0 - 0.5 && y < b.y1 + 1) return ['own', k[1], k[2]];
    return null;
  }
  let stepN = 0;
  on('update', () => {
    if (!hunting() || state !== 'play' || (p.stepN || 0) === stepN) return;
    stepN = p.stepN || 0;                          // (a footfall: js/player.js)
    if (p.creep || !p.onGround) return;            // (crouched he feels his way: not a sound)
    const u = under(p.x, p.y, p.z); if (!u) return;
    const loud = p.run ? T.run : T.walk;
    Snd.at(u[1], p.x, p.y, p.z, p.run ? 1 : 0.7, u[2] * (0.9 + 0.2 * rnd()));
    LD.last = { kind: u[0], loud, t: time };
    fire('noise', p.x, p.y, p.z, loud, 'underfoot');
    if (window.Stealth && Stealth.on) Stealth.tell('underfoot', 'THAT CRUNCHED', 'Crumbs and foil give you away. Go round them, or crouch (C) and creep over.');
  });

  // ---- the patches: put down at the start of a Hunt ----
  // a floor at (x, z), looking down from y: its height, or null
  function floorAt(x, y, z) {
    if (pointSolid(x, y, z)) return null;
    const h = raycast(x, y, z, 0, -1, 0, 60);
    return h && h.ax === 1 && h.b.mat !== 'H' && !h.b.planes ? y - h.t : null;
  }
  function lay(x, y, z, foil) {
    if (Math.hypot(x - L.spawn.x, y - L.spawn.y, z - L.spawn.z) < T.clear) return false;
    if (LD.patches.some(q => Math.hypot(q.x - x, q.y - y, q.z - z) < 40)) return false;
    const r = T.radius[0] + rnd() * (T.radius[1] - T.radius[0]), bits = [], n = foil ? 5 : T.bits;
    for (let i = 0; i < n * 3 && bits.length < n; i++) {
      const a = rnd() * 6.283, d = r * Math.sqrt(rnd()) * (foil ? 0.7 : 1), bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d;
      if (!pointSolid(bx, y - 0.3, bz) || pointSolid(bx, y + 0.6, bz)) continue;      // (on the same floor, not in or under something)
      const s = foil ? 1.6 + 1.6 * rnd() : 0.25 + 0.5 * rnd() * rnd();
      bits.push({ x: bx, y: y + (foil ? 0.12 : s * 0.4), z: bz, M: M4.yaw(new Float32Array(16), bx, y + (foil ? 0.12 : s * 0.4), bz, rnd() * 6.283, s), c: foil ? (rnd() < 0.7 ? FOIL : WRAP) : CRUMB[rnd() * 3 | 0], lit: null });
    }
    if (bits.length < n * 0.6) return false;
    LD.patches.push({ x, y, z, r, foil: !!foil, bits });
    return true;
  }
  const area = z => (z.x1 - z.x0) * (z.z1 - z.z0);
  function litter() {
    LD.patches = [];
    seed = 20261222 + Math.floor((window.performance && performance.now ? performance.now() : 0) * 1000) >>> 0;
    if (params.get('litter') === 'off') return;
    const zs = L.zones || [], rooms = zs.filter(z => area(z) > 40000 && z.y1 - z.y0 > 100 && !/inside|attic|crawl|cellar|wall/i.test(z.name)), doors = zs.filter(z => /door$|archway/i.test(z.name) && z.y1 - z.y0 > 100);
    let n = Math.round(pick3(T.patches) * (rooms.length > 2 ? 1 : T.small));
    const at = (x, y, z) => { const f = floorAt(x, y, z); if (f !== null && lay(x, f, z, rnd() < T.foil)) n--; };
    for (const f of L.food || []) if (n > 0 && rnd() < 0.3) at(f.x + (rnd() - 0.5) * 30, f.y + 5, f.z + (rnd() - 0.5) * 30);
    for (const d of doors) if (n > 0 && rnd() < 0.5) at(d.x0 + (d.x1 - d.x0) * (0.25 + 0.5 * rnd()), d.y0 + 5, (d.z0 + d.z1) / 2);
    for (let i = 0; i < 200 && n > 0 && rooms.length; i++) { const r = rooms[i % rooms.length]; at(r.x0 + (r.x1 - r.x0) * rnd(), r.y0 + 5, r.z0 + (r.z1 - r.z0) * rnd()); }
  }
  on('reset', () => { LD.rings = []; LD.patches = []; LD.last = null; ringT = -9; ringR = 0; stepN = 0; });
  on('start', () => { if (hunting()) { index(); litter(); } });

  // ---- drawn ----
  const CRUMB = [[0.80, 0.60, 0.32], [0.68, 0.46, 0.22], [0.88, 0.72, 0.46]], FOIL = [0.78, 0.79, 0.82], WRAP = [0.74, 0.16, 0.18];
  const BIT = R.addMesh(MeshKit.warp(MeshKit.ellipsoid(1, 0.7, 0.9, { around: 6, along: 4 }), q => { const s = 1 + 0.25 * Math.sin(q[0] * 5 + q[2] * 7); q[0] *= s; q[2] *= s; }, 0.4));
  const SHEET = R.addMesh(MeshKit.warp(MeshKit.ellipsoid(1.3, 0.1, 1, { around: 10, along: 8 }), q => { q[1] += 0.09 * Math.sin(q[0] * 9 + q[2] * 4) * Math.cos(q[2] * 8); }, 0.3));
  const O = { tex: 0, tint: null, lit: null, gloss: 0, glow: false, alpha: 1 };
  on('draw', () => {
    for (const q of LD.patches) {
      if (!R.visible(q.x, q.y, q.z, q.r, 320)) continue;
      O.gloss = q.foil ? 0.9 : 0.05;
      for (const b of q.bits) { O.tint = b.c; O.lit = b.lit || (b.lit = R.lightAt(b.x, b.y + 0.5, b.z).slice()); R.mesh(q.foil ? SHEET : BIT, b.M, O); }
    }
  });
  on('light', () => { for (const q of LD.patches) for (const b of q.bits) b.lit = null; });
})();
