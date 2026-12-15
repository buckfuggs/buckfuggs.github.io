// Tests for the gear (js/models-gear.js): every weapon in the hand, idle, walking, firing and climbing, and every pickup.
// Run:  node tools/test-gear.js
'use strict';
process.env.TBH_ONLY = 'models-gear';
const fs = require('fs'), path = require('path');
const { test, done, ROOT } = require('./harness');
const SRC = fs.readFileSync(path.join(ROOT, 'js/models-gear.js'), 'utf8');
const GUNS = ['blaster', 'scatter', 'plasma', 'spray', 'cutter'], KINDS = [...GUNS, 'gloves', 'grapple', 'jet', 'health', 'crumb'];

// What every test below starts with. The cutter's tool is another file's (js/carve.js), so a plain weapon stands in for it.
// Every R.viewMesh and R.mesh call is counted and looked at (a number that is not real is `bad`), and the calls of the
// frame being drawn are kept in FRAME: where the mesh sits, its scale, whether it glows, its tint's red, the pickup it is for.
// watch(n) draws n frames and tells what the weapon in hand did in them; look(k, dz) stands the eye dz cm from pickup k.
const PRE = `
WEAPONS.cutter = WEAPONS.cutter || { name: 'Plasma Cutter', cd: 0.2, color: [1, 0.6, 0.2] };
var N = { view: 0, world: 0, bad: 0 }, FRAME = [], CUR = null;
for (const fn of ['viewMesh', 'mesh']) {
  const f0 = R[fn], view = fn === 'viewMesh';
  R[fn] = (id, M, o) => {
    N[view ? 'view' : 'world']++;
    for (let i = 0; i < 16; i++) if (!isFinite(M[i])) N.bad++;
    if (!(o.alpha >= 0 && o.alpha <= 1) || !(o.gloss >= 0 && o.gloss <= 1) || !(o.tint[0] >= 0 && o.tint[1] >= 0 && o.tint[2] >= 0) || !(o.lit[0] >= 0 && o.lit[1] >= 0 && o.lit[2] >= 0)) N.bad++;
    FRAME.push({ view, id, x: M[12], y: M[13], z: M[14], size: Math.hypot(M[0], M[1], M[2]), glow: !!o.glow, alpha: o.alpha, r: o.tint[0], k: CUR });
    f0(id, M, o);
  };
}
for (const kind in PICKMODELS) { const d0 = PICKMODELS[kind].draw; PICKMODELS[kind].draw = (k, y, a) => { CUR = k; d0(k, y, a); CUR = null; }; }
var hold = key => { if (p.weapons.indexOf(key) < 0) p.weapons.push(key); p.wi = p.weapons.indexOf(key); };
var watch = n => {
  // most, least: view calls in a frame; x, z: how far the weapon moved sideways and along the view; jit: the most it jumped
  // sideways from one frame to the next; part: the furthest its second mesh came from its first; glow: glowing meshes in a
  // frame; hot: the brightest glow's tint; big: the biggest glow's scale; hand: the tint of the hand that holds it
  const w = { most: 0, least: 99, x: 0, z: 0, jit: 0, part: 0, glow: 0, hot: 0, big: 0, hand: 0 };
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, px = null;
  for (let i = 0; i < n; i++) {
    update(1 / 60); FRAME.length = 0; draw();
    const v = FRAME.filter(c => c.view), a = v[0], g = v.filter(c => c.glow);
    w.most = Math.max(w.most, v.length); w.least = Math.min(w.least, v.length);
    if (v.length < 4) continue;
    x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); z0 = Math.min(z0, a.z); z1 = Math.max(z1, a.z);
    if (px !== null) w.jit = Math.max(w.jit, Math.abs(a.x - px));
    px = a.x;
    w.part = Math.max(w.part, Math.hypot(v[1].x - a.x, v[1].y - a.y, v[1].z - a.z));
    w.glow = Math.max(w.glow, g.length);
    for (const c of g) { w.hot = Math.max(w.hot, c.r); w.big = Math.max(w.big, c.size); }
    w.hand = v[v.length - (p.cling ? 4 : 2)].r;
  }
  w.x = x1 - x0; w.z = z1 - z0;
  for (const k in w) w[k] = +w[k].toFixed(4);
  return w;
};
var look = (k, dz) => { p.x = k.x; p.z = k.z + dz; p.y = k.y - 3; p.yaw = 0; p.pitch = 0; FRAME.length = 0; draw(); return FRAME.filter(c => c.k === k); };
var sum = extra => Object.assign({ errors: ERRORS.length, bad: N.bad, broken: Object.keys(VIEWMODELS).concat(Object.keys(PICKMODELS)).filter(k => (VIEWMODELS[k] || {}).broken || (PICKMODELS[k] || {}).broken).join() }, extra);
`;
// the test's own code runs inside a function, so that its names cannot clash with the game's
const run = code => PRE + '(() => {' + code + '})()';
const fine = v => v.errors === 0 && v.bad === 0 && v.broken === '';

test('a view model for every weapon and a pickup model for every kind', '?play&noe', run(`
  return sum({ view: ${JSON.stringify(GUNS)}.filter(k => !VIEWMODELS[k] || typeof VIEWMODELS[k].draw !== 'function').join(), pick: ${JSON.stringify(KINDS)}.filter(k => !PICKMODELS[k] || typeof PICKMODELS[k].draw !== 'function').join() });`),
  v => fine(v) && v.view === '' && v.pick === '');

// ---- in the hand ----
// What the moving part of each weapon must do while it fires, measured against standing still:
const FIRES = {
  blaster: (i, f) => f.most === i.most + 2 && f.hot > i.hot + 0.4,        // the coil brightens, and two blooms of light come on
  scatter: (i, f) => i.part === 0 && f.part > 0.05,                       // the shaker is pumped along its slide
  plasma: (i, f) => f.hot > i.hot + 0.4,                                  // the pilot light flares
  spray: (i, f) => f.jit > i.jit * 10,                                    // the can rattles
  cutter: (i, f) => i.glow === 3 && i.big > 0.05 && f.big > i.big * 1.5  // the flame, its root and the glow round them: half as big again, and more
};
for (const key of GUNS) test(key + ' in the hand: standing, walking, firing, climbing', '?play&all&noe&at=300,0,250', run(`
  NOE(); hold('${key}'); deg(0);
  const idle = watch(40);
  K.w = true; const walk = watch(40); K.w = false; st(20);
  K.fire = true; const fire = watch(60); K.fire = false; st(60);
  p.gloves = false; const bare = watch(2); p.gloves = true;
  p.x = 295; p.y = 0; p.z = 30; deg(-90); K.w = true; K.grab = true; st(30);              // into the wall by the stove, and up it
  const clung = !!p.cling, climb = watch(20);
  K.fire = true; const both = watch(30);
  return sum({ key: p.weapons[p.wi], idle, walk, fire, bare: bare.hand, clung, climb, both });`),
  v => fine(v) && v.key === key && v.idle.most === v.idle.least && v.idle.most >= 4 && v.idle.z < 0.01 && v.idle.x < 0.02 && v.walk.x > 0.03
    && v.fire.z > (key === 'spray' ? 0.02 : 0.1) && FIRES[key](v.idle, v.fire) && v.fire.most <= 25
    && v.idle.hand < 0.3 && v.bare > 0.9                                   // the green suction glove, the white suit glove
    && v.clung && v.climb.least === v.idle.most + 2 && v.both.most <= 25 && v.both.most === v.fire.most + 2);

test('?wi= puts a weapon in hand at the start, by number or by name', '?play&all&noe&wi=2', run(`stDraw(2); return sum({ w: p.weapons[p.wi] });`), v => fine(v) && v.w === 'plasma');
test('?wi=spray', '?play&all&noe&wi=spray', run(`stDraw(2); return sum({ w: p.weapons[p.wi] });`), v => fine(v) && v.w === 'spray');
test('?wi= of a weapon you do not have changes nothing', '?play&noe&wi=3', run(`stDraw(2); p.weapons.push('scatter', 'plasma', 'spray'); stDraw(2); return sum({ w: p.weapons[p.wi] });`), v => fine(v) && v.w === 'blaster');

// ---- pickups ----
test('the kitchen from where you start, 120 frames', '?play', run(`stDraw(120); return sum({ world: N.world, view: N.view });`), v => fine(v) && v.world > 120 && v.view >= 480);
test('every pickup of the kitchen, seen from 12 cm: 2 to 6 calls, the halo first', '?play&noe', run(`
  NOE();
  const n = {}; let wrong = 0, halo = 0;
  for (const k of pickups) {
    const c = look(k, 12), col = PICK_COLOR[k.kind];
    n[k.kind] = c.length;
    if (c.length < 2 || c.length > 6) wrong++;
    else if (c[0].glow && c[0].alpha < 0.1 && c[0].r === col[0] && c[1].alpha === 1) halo++;
  }
  return sum({ n, wrong, halo, of: pickups.length });`),
  v => fine(v) && v.wrong === 0 && v.halo === v.of && v.of >= 33 && ['gloves', 'grapple', 'scatter', 'plasma', 'jet', 'spray', 'health', 'crumb'].every(k => v.n[k] >= 2));
test('every kind of pickup: drawn near, only its halo far off, nothing behind you', '?play&noe', run(`
  NOE(); pickups.length = 0;
  const near = {}, far = {}, behind = {};
  for (const kind of ${JSON.stringify(KINDS)}) {
    const k = { kind, x: 200, y: 60, z: 420, taken: false };
    pickups.push(k);
    near[kind] = look(k, 12).length; far[kind] = look(k, 350).length; behind[kind] = look(k, -12).length;
    time += 1.7;                                                           // another moment of its turning, bobbing and flickering
    near[kind] = Math.max(near[kind], look(k, 9).length);
    pickups.length = 0;
  }
  return sum({ near, far, behind });`),
  v => fine(v) && KINDS.every(k => v.near[k] >= 2 && v.near[k] <= 6 && v.far[k] === 1 && v.behind[k] === 0));

// ---- what it is made of ----
// The file is run a second time with the renderer's addTexture and addMesh listening in.
test('the texture is paint from 0 to 1 everywhere, every mesh is whole', '?play&noe', run(`
  let paint = null, size = 0; const meshes = [], addT = R.addTexture, addM = R.addMesh;
  R.addTexture = (f, n) => { paint = f; size = n; return addT(f, n); };
  R.addMesh = v => { meshes.push(v); return addM(v); };
  (0, eval)(${JSON.stringify(SRC)});
  R.addTexture = addT; R.addMesh = addM;
  let off = 0; const colors = new Set();
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const c = paint((i + 0.5) / 256, (j + 0.5) / 256, i * 2, j * 2);
    if (!(c[0] >= 0 && c[0] <= 1 && c[1] >= 0 && c[1] <= 1 && c[2] >= 0 && c[2] <= 1)) off++;
    colors.add(c.map(x => Math.round(x * 6)).join());
  }
  let tris = 0, most = 0, nan = 0, normal = 0, uv = 0;
  for (const v of meshes) {
    tris += v.length / 24; most = Math.max(most, v.length / 24);
    if (!v.length || v.length % 24) nan++;
    for (let i = 0; i < v.length; i += 8) {
      for (let j = 0; j < 8; j++) if (!isFinite(v[i + j])) nan++;
      if (Math.abs(Math.hypot(v[i + 3], v[i + 4], v[i + 5]) - 1) > 0.02) normal++;
      if (v[i + 6] < 0 || v[i + 6] > 1 || v[i + 7] < 0 || v[i + 7] > 1) uv++;
    }
  }
  return sum({ size, off, colors: colors.size, meshes: meshes.length, tris, most, nan, normal, uv });`),
  v => fine(v) && v.size === 512 && v.off === 0 && v.colors > 60 && v.meshes >= 25 && v.nan === 0 && v.normal === 0 && v.uv === 0 && v.most < 4000);

test('the hand is drawn at its own field of view: the player\'s setting widens the room, not the hand', '?play&noe', run(`
  const at = fov => { S.fov = fov; draw(); return { room: +R.cam.tanY.toFixed(3), hand: +R.cam.handTan.toFixed(3) }; };
  const a = at(55), b = at(75), c = at(110); S.fov = 75;
  return sum({ a, b, c });`),
  v => fine(v) && v.a.room < v.b.room && v.b.room < v.c.room && v.a.hand === 0.7 && v.b.hand === 0.7 && v.c.hand === 0.7);

done();
