// Tests for the crawlers and the big ones (js/models-crawlers.js): the wolf spider, the black widow, the house centipede,
// the roach queen and the egg sac, each in every state it can be in.
// Run:  node tools/test-crawlers.js
'use strict';
process.env.TBH_ONLY = 'rig,models-crawlers';
const fs = require('fs'), path = require('path');
const { test, boot, done, ROOT } = require('./harness');

// What every test below starts with. It counts every R.mesh call (and any number in a matrix that is not finite), keeps
// the calls of each bug's last drawn frame (LAST), and the most calls one bug of each kind made in a frame. The models
// draw their parts in a fixed order, so a test can find a part's matrix by its place in the list:
//   spider     chest, eyes, hind body, jaw + fang twice, two feelers, then thigh, shin, foot of each leg (from FIRST)
//   widow      chest, hind body, then the legs, then her thread if she hangs
//   queen      chest, head, two jaws, five lengths of feeler, four of hind body, then the legs
//   centipede  head, then for each plate: its two legs (or the four lengths of the trailing pair), then the plate
//   nest       mat, what is in the eggs, the eggs, the ties
// (a glint mesh comes last, in the dark only).
const PRE = `
var N = { calls: 0, bad: 0, hot: 0, glow: 0 }, mesh0 = R.mesh, CALLS = null, LAST = new Map();
R.mesh = (id, M, o) => { N.calls++; for (let i = 0; i < 16; i++) if (!isFinite(M[i])) N.bad++; if (o.tint[0] > 2) N.hot++; if (o.glow) N.glow++; if (CALLS) CALLS.push({ id, M: Array.from(M), glow: o.glow, alpha: o.alpha }); mesh0(id, M, o); };
var KINDS = ['spider', 'widow', 'centipede', 'queen', 'nest'], PER = {}, DREW = {}, FIRST = { spider: 9, widow: 2, queen: 13 };
for (const t of KINDS) { const d0 = MODELS[t].draw; PER[t] = DREW[t] = 0; MODELS[t].draw = b => { const c = N.calls; CALLS = []; d0(b); LAST.set(b, CALLS); CALLS = null; if (N.calls > c) DREW[t]++; PER[t] = Math.max(PER[t], N.calls - c); }; }
var org = c => [c.M[12], c.M[13], c.M[14]], axis = (c, k) => { const M = c.M, l = Math.hypot(M[k], M[k + 1], M[k + 2]); return [M[k] / l, M[k + 1] / l, M[k + 2] / l]; }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
var nose = c => axis(c, 8).map(v => -v), back = c => axis(c, 4);
var LEG = { len: 0, stretch: 0, off: 0, sunk: 0, bone: 0, low: 9 };
// the Rig's own feet (as tools/test-kit.js checks them), and the bones as they were really drawn: hip to knee to foot, each its own length
var legs = b => {
  const rg = b.rig; if (!rg || !rg.sp.n) return;
  const sp = rg.sp, f = rg.f, u = b.up || [0, 1, 0], c = LAST.get(b), k0 = FIRST[b.type];
  for (let i = 0; i < sp.n; i++) {
    const J = Rig.leg(rg, i), o = i * 8, a = Math.hypot(J[3] - J[0], J[4] - J[1], J[5] - J[2]), d = Math.hypot(J[6] - J[3], J[7] - J[4], J[8] - J[5]);
    LEG.len = Math.max(LEG.len, Math.abs(a - sp.a[i] * rg.s), Math.abs(d - sp.b[i] * rg.s));
    LEG.sunk = Math.min(LEG.sunk, (f[o] - b.x) * u[0] + (f[o + 1] - b.y) * u[1] + (f[o + 2] - b.z) * u[2]);
    if (c && c.length >= k0 + sp.n * 3) {
      const h = org(c[k0 + i * 3]), kn = org(c[k0 + i * 3 + 1]), ft = org(c[k0 + i * 3 + 2]);
      LEG.bone = Math.max(LEG.bone, Math.abs(far(h, kn) - sp.a[i] * rg.s), Math.abs(far(kn, ft) - sp.b[i] * rg.s));
      LEG.low = Math.min(LEG.low, (ft[0] - b.x) * u[0] + (ft[1] - b.y) * u[1] + (ft[2] - b.z) * u[2]);        // the drawn foot, above the surface the bug's own place is on
    }
    if (f[o + 6] < 1) continue;
    LEG.stretch = Math.max(LEG.stretch, Math.hypot(f[o] - J[0], f[o + 1] - J[1], f[o + 2] - J[2]) / ((sp.a[i] + sp.b[i]) * rg.s));
    LEG.off = Math.max(LEG.off, Math.hypot(J[6] - f[o], J[7] - f[o + 1], J[8] - f[o + 2]));
  }
};
// n drawn frames of bug b, watching k feet in f (8 numbers a foot, as the Rig keeps them; the centipede keeps its own the same
// way): for the foot that does it least, how often it stood still (4 frames or more) and how often it left such a spot;
// and the share of the time feet spent standing
var gait = (b, n, f, k) => {
  stDraw(1);
  if (!f) { f = b.rig.f; k = b.rig.sp.n; }
  const A = [], hold = [], plants = [], steps = [];
  let still = 0;
  for (let i = 0; i < k; i++) { A.push([f[i * 8], f[i * 8 + 1], f[i * 8 + 2]]); hold.push(0); plants.push(0); steps.push(0); }
  for (let j = 0; j < n; j++) {
    stDraw(1); legs(b);
    for (let i = 0; i < k; i++) {
      const o = i * 8, a = A[i];
      if (Math.hypot(f[o] - a[0], f[o + 1] - a[1], f[o + 2] - a[2]) < 0.1) { if (++hold[i] === 4) plants[i]++; if (hold[i] >= 4) still++; }
      else { if (hold[i] >= 4) steps[i]++; hold[i] = 0; a[0] = f[o]; a[1] = f[o + 1]; a[2] = f[o + 2]; }
    }
  }
  return { plants: Math.min(...plants), steps: Math.min(...steps), still: +(still / n / k).toFixed(2) };
};
// the centipede's joints (the head, then fifteen plates): the least and most between neighbours, how far it reaches, and how far its line turns from head to tail
var joints = b => {
  const q = b.anim.q, P = j => [q[j * 3], q[j * 3 + 1], q[j * 3 + 2]], d = (a, c) => { const A = P(a), C = P(c), l = far(A, C) || 1; return [(A[0] - C[0]) / l, (A[1] - C[1]) / l, (A[2] - C[2]) / l]; };
  let lo = 9, hi = 0, span = 0;
  for (let j = 1; j < 16; j++) { const l = far(P(j), P(j - 1)); lo = Math.min(lo, l); hi = Math.max(hi, l); }
  for (let j = 0; j < 16; j++) for (let i = 0; i < j; i++) span = Math.max(span, far(P(i), P(j)));
  const a = d(0, 1), c = d(14, 15);
  return { lo: +lo.toFixed(2), hi: +hi.toFixed(2), span: +span.toFixed(1), turn: +Math.acos(Math.max(-1, Math.min(1, a[0] * c[0] + a[1] * c[1] + a[2] * c[2]))).toFixed(2) };
};
var sum = extra => Object.assign({ errors: ERRORS.length, bad: N.bad, broken: KINDS.filter(t => MODELS[t].broken).join(), per: Math.max(...KINDS.map(t => PER[t])), drew: KINDS.reduce((s, t) => s + DREW[t], 0),
  len: +LEG.len.toFixed(4), bone: +LEG.bone.toFixed(4), stretch: +LEG.stretch.toFixed(3), off: +LEG.off.toFixed(4), sunk: +LEG.sunk.toFixed(3), low: +LEG.low.toFixed(2) }, extra);
`;
const run = code => PRE + '(() => {' + code + '})()';
const fine = v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.bone < 1e-3 && v.stretch <= 1 && v.off < 1e-3;
const Q = (bugs, at = '300,0,250', look = '0,-5') => `?play&noe&god&at=${at}&look=${look}&bugs=${bugs}`;
const SRC = fs.readFileSync(path.join(ROOT, 'js/models-crawlers.js'), 'utf8');

// ---- what the file builds ----
test('the five models are there; every mesh is whole triangles of real numbers; every texture is painted inside 0..1', '?play&noe', `
  var PAINTS = [], MESHES = []; { const add0 = R.addTexture, mesh0 = R.addMesh; R.addTexture = (paint, size) => { PAINTS.push([paint, size || 256]); return add0(paint, size); }; R.addMesh = m => { MESHES.push(m); return mesh0(m); }; }
  ${SRC}
  ({ kinds: ['spider', 'widow', 'centipede', 'queen', 'nest'].map(t => typeof MODELS[t].draw + ' ' + MODELS[t].corpse).join(), globals: typeof LEGS + typeof shine + typeof ik,
    meshes: MESHES.length, odd: MESHES.filter(m => m.length % 24 || !m.length).length, nan: MESHES.filter(m => MeshKit.check(m).bad).length, tris: Math.max(...MESHES.map(m => m.length / 24)),
    paints: PAINTS.map(([paint, n]) => {
      let lo = 1, hi = 0, bad = 0;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = paint(x / n, y / n, x, y), a = typeof c === 'number' ? [c] : c; for (let k = 0; k < a.length; k++) { if (!isFinite(a[k])) bad++; lo = Math.min(lo, a[k]); hi = Math.max(hi, a[k]); } }
      return { size: n, lo: +lo.toFixed(3), hi: +hi.toFixed(3), bad };
    }) })`,
  v => v.kinds === 'function 7,function 7,function 8,function 12,function 9' && v.globals === 'undefinedundefinedundefined' && v.meshes > 40 && !v.odd && !v.nan && v.tris < 1500 && v.paints.length === 5 && v.paints.every(t => !t.bad && t.lo >= 0 && t.hi <= 1));

// ---- the three that walk on the Rig's legs: most and least R.mesh calls near, the circle walked, how far off the cheap version is certain ----
for (const [type, most, least, walk, feet, far] of [['spider', 34, 33, '15', 8, 330], ['widow', 27, 26, '15', 8, 330], ['queen', 32, 31, '40@speed=14', 6, 0]]) {
  test(type + ': standing', Q(type + '@300,0,195@yaw=90'), run(`
    const e = enemies[0]; stDraw(90); const g = gait(e, 180); return sum({ g, frames: 271 });`),
    v => fine(v) && v.drew === v.frames && v.per <= most && v.per >= least && v.g.steps === 0 && v.g.still > 0.97 && v.sunk >= 0 && v.low > -0.01);

  // (the queen starts asleep: as she gets up her folded feet go along with the sway of her body, a hair into the floor)
  test(type + ': walking a circle on the floor', Q(type + '@300,0,195@walk=' + walk), run(`
    const e = enemies[0], g = gait(e, 400); return sum({ g, frames: 401 });`),
    v => fine(v) && v.drew === v.frames && v.per <= most && v.g.plants >= 5 && v.g.steps >= 5 && v.g.still > 0.25 && v.g.still < 0.9 && v.sunk >= 0 && v.low > (type === 'queen' ? -0.3 : -0.01));

  if (far) test(type + ': walking on a wall', Q(type + '@0,60,150@up=1,0,0@walk=' + walk, '70,0,150', '-90,38'), run(`
    const e = enemies[0], g = gait(e, 300); return sum({ g, frames: 301, out: +(e.rig.M[4] / e.rig.s).toFixed(2) });`),
    v => fine(v) && v.drew === v.frames && v.g.plants >= 5 && v.g.steps >= 5 && v.sunk >= 0 && v.low > -0.01 && v.out > 0.95);

  if (far) test(type + ': walking on a ceiling', Q(type + '@300,60,195@up=0,-1,0@walk=' + walk, '300,0,250', '0,43'), run(`
    const e = enemies[0], g = gait(e, 300); return sum({ g, frames: 301, down: +(e.rig.M[5] / e.rig.s).toFixed(2) });`),
    v => fine(v) && v.drew === v.frames && v.g.plants >= 5 && v.g.steps >= 5 && v.sunk >= 0 && v.low > -0.01 && v.down < -0.95);

  if (far) test(type + ': far away, one cheap mesh', Q(type + `@${390 - far},0,150@walk=${walk};${type}@${390 - far},0,170`, '390,0,150', '-90,-1'), run(`
    stDraw(120); return sum({ frames: 240, rigs: enemies.filter(e => e.rig).length });`),
    v => fine(v) && v.drew === v.frames && v.per === 1 && v.rigs === 0);

  test(type + ': just hit', Q(type + '@300,0,195@yaw=90'), run(`
    const e = enemies[0]; stDraw(60); const f0 = Array.from(e.rig.f), m0 = Array.from(e.rig.M);
    e.flash = 0.1; N.hot = 0; stDraw(1); const hot = N.hot, hit = e.rig.hit, jolt = Math.hypot(e.rig.M[12] - m0[12], e.rig.M[13] - m0[13], e.rig.M[14] - m0[14]);
    const moved = Math.max(...Array.from(e.rig.f).map((v, i) => i % 8 < 3 ? Math.abs(v - f0[i]) : 0));
    stDraw(20); legs(e); N.hot = 0; stDraw(1); return sum({ hot, hit: +hit.toFixed(2), jolt: +jolt.toFixed(2), moved, after: N.hot });`),
    v => fine(v) && v.hot >= least && v.hit > 0.5 && v.jolt > 0.05 && v.moved === 0 && v.after === 0);

  test(type + ': eyes glint in the dark only' + (far ? ', near and far' : ''), Q(type + '@300,0,195@yaw=180' + (far ? `;${type}@300,0,${250 - far}@yaw=180` : '')), run(`
    stDraw(5); const lit = N.glow; lightAt = () => [0.1, 0.1, 0.1]; N.glow = 0; stDraw(1); return sum({ lit, dark: N.glow });`),
    v => fine(v) && v.lit === 0 && v.dark === (far ? 2 : 1) && v.per <= most);

  test(type + ': dies, turns over, curls up, twitches, lies still, is gone', Q(type + '@300,0,195@yaw=90'), run(`
    const e = enemies[0], n = ${feet}, T = MODELS.${type}.corpse; e.awake = true; stDraw(150);
    // how far each foot is from its hip, as drawn, as a share of the leg's length
    const fold = () => { let s = 0; const rg = e.rig, c = LAST.get(e), k0 = FIRST[e.type]; for (let i = 0; i < n; i++) s += far(org(c[k0 + i * 3]), org(c[k0 + i * 3 + 2])) / (rg.sp.a[i] + rg.sp.b[i]) / rg.s / n; return s; };
    const open = fold(); dmgEnemy(e, 999);
    let shut = 0, over = 0, frames = 0, small = 1, flashed = 0, glowing = 0, glints = 0;
    lightAt = () => [0.1, 0.1, 0.1];
    while (frames < 900) {
      N.hot = N.glow = 0; stDraw(1); if (!corpses.length) break; frames++; legs(e);
      if (N.hot) { if (e.corpse < 0.11) flashed++; else glowing++; }
      glints += N.glow; small = Math.min(small, e.rig.s);
      if (e.corpse > 0.9 && e.corpse < 1) { shut = fold(); over = e.rig.M[5] / e.rig.s; }
    }
    return sum({ open: +open.toFixed(2), shut: +shut.toFixed(2), over: +over.toFixed(2), frames, want: T * 60, small: +small.toFixed(2), flashed, glowing, glints, left: corpses.length + enemies.length });`),
    v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.bone < 1e-3 && v.per <= most && v.open > 0.45 && v.shut < 0.45 && v.over < -0.95 && Math.abs(v.frames - v.want) <= 2 && v.small < 0.2 && v.flashed >= 3 && v.glowing === 0 && v.glints === 0 && v.left === 0);

  test(type + ': turning on the spot, the feet step round; in the air the legs let go and plant again', Q(type + '@300,0,195@yaw=0'), run(`
    const e = enemies[0]; stDraw(30); BRAINS.spin = b => { b.yaw += 1.2 / 60; }; e.brain = 'spin'; const g = gait(e, 300);
    e.ground = false; BRAINS.fly = b => { b.y += 0.5; b.moving = true; }; e.brain = 'fly'; for (let j = 0; j < 30; j++) { stDraw(1); legs(e); } const mode = e.rig.mode;
    e.ground = true; e.brain = 'pose'; e.hy = e.y; for (let j = 0; j < 40; j++) { stDraw(1); legs(e); }
    return sum({ g, mode, landed: e.rig.mode });`),
    v => fine(v) && v.g.steps >= 2 && v.g.plants >= 2 && v.mode === 1 && v.landed === 0);
}

// ---- the spider's leap ----
test('spider: it rears in the last half second before it may leap, facing the player within reach, and not otherwise', Q('spider@300,0,195@yaw=180;spider@330,0,195@yaw=0;spider@300,0,100@yaw=180'), run(`
  const [a, away, off] = enemies; for (const e of enemies) e.cd = 3;
  stDraw(60); legs(a);
  const pose = e => { const c = LAST.get(e); return { rear: +e.anim.rear.toFixed(2), nose: +nose(c[0])[1].toFixed(2), front: +Math.min(org(c[11])[1], org(c[14])[1]).toFixed(2), second: +Math.min(org(c[17])[1], org(c[20])[1]).toFixed(2), hind: +Math.max(org(c[23])[1], org(c[26])[1], org(c[29])[1], org(c[32])[1]).toFixed(2) }; };
  const down = pose(a), f0 = Array.from(a.rig.f);
  for (const e of enemies) e.cd = 0.4;
  BRAINS.wait = b => { b.cd -= 1 / 60; b.noTouch = true; }; for (const e of enemies) e.brain = 'wait';
  for (let j = 0; j < 30; j++) { stDraw(1); legs(a); }
  const up = pose(a), planted = Math.max(...Array.from(a.rig.f).map((v, i) => i % 8 < 3 && i >= 32 ? Math.abs(v - f0[i]) : 0));
  const others = [pose(away).rear, pose(off).rear];
  for (const e of enemies) e.cd = 3; for (let j = 0; j < 40; j++) { stDraw(1); legs(a); }
  return sum({ down, up, planted, others, after: pose(a) });`),
  v => fine(v) && v.down.rear === 0 && v.down.front < 0.3 && v.up.rear > 0.9 && v.up.nose > 0.25 && v.up.front > 4 && v.up.second > 2.5 && v.up.hind < 0.3 && v.planted === 0 && v.others[0] === 0 && v.others[1] === 0 && v.after.rear < 0.02 && v.after.front < 0.3 && v.per <= 34);

test('spider: the Campaign\'s spider rears, leaps (nose up, legs gathered), comes down (nose down, legs spread) and lands on its feet', '?mode=campaign&god&at=500,0,250', run(`
  deg(0, -5);
  const e = enemies.filter(q => q.type === 'spider').sort((a, b) => Math.hypot(a.x - 500, a.z - 190) - Math.hypot(b.x - 500, b.z - 190))[0];
  enemies.length = 0; enemies.push(e); Object.assign(e, { aware: true, mad: true });      // (it alone, already after him: js/bugs.js would have the ants come first, and none of them in the level's first seconds)
  const reach = () => { const c = LAST.get(e); let s = 0; for (let i = 0; i < 8; i++) s += far(org(c[9 + i * 3]), org(c[11 + i * 3])) / (e.rig.sp.a[i] + e.rig.sp.b[i]) / 8; return s; };
  let leaps = 0, rearAtLeap = [], air = 0, noseUp = 0, noseDown = 0, tight = 9, wide = 0, landed = 0, was = 0, frames = 0, stood = 0;
  while (frames < 900 && leaps < 3) {
    p.x = 500; p.z = 250; p.vx = p.vz = 0; const rearBefore = e.anim ? e.anim.rear : 0;
    stDraw(1); frames++; if (!LAST.get(e) || LAST.get(e).length < 33) continue; legs(e);
    const mode = e.rig.mode, n = nose(LAST.get(e)[0])[1];
    if (mode === 1) { air++; if (!was) { leaps++; rearAtLeap.push(+rearBefore.toFixed(2)); } if (e.vy > 20) { noseUp = Math.max(noseUp, n); tight = Math.min(tight, reach()); } if (e.vy < -25) { noseDown = Math.min(noseDown, n); wide = Math.max(wide, reach()); } }
    else { if (was === 1) landed++; stood = reach(); }
    was = mode;
  }
  return sum({ leaps, rearAtLeap, air, noseUp: +noseUp.toFixed(2), noseDown: +noseDown.toFixed(2), tight: +tight.toFixed(2), wide: +wide.toFixed(2), stood: +stood.toFixed(2), landed, frames });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.bone < 1e-3 && v.leaps === 3 && v.rearAtLeap.slice(1).every(r => r > 0.8) && v.air > 60 && v.noseUp > 0.2 && v.noseDown < -0.15 && v.tight < v.wide - 0.1 && v.landed >= 2 && v.per <= 34);

test('spider, widow: killed on a wall and on a ceiling, it drops and ends on its back on the floor', Q('spider@0,40,150@up=1,0,0@walk=15;widow@40,50,150@up=0,-1,0@walk=15', '70,0,150', '-90,20'), run(`
  stDraw(60); const es = enemies.slice(), backs = [];
  for (const e of es) dmgEnemy(e, 999);
  for (let j = 0; j < 200; j++) { stDraw(1); es.forEach(legs); }
  return sum({ fell: es.map(e => e.y), backs: es.map(e => +(e.rig.M[5] / e.rig.s).toFixed(2)) });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.bone < 1e-3 && v.fell.every(y => y === 0) && v.backs.every(b => b < -0.95));

// ---- the widow on her thread ----
test('widow: on a thread she hangs head down under her place, belly to the player, the line running from her to where it is fixed; she hauls herself up and stands on the ceiling again', Q('widow@300,120,195@up=0,-1,0', '300,0,250', '0,25'), run(`
  const e = enemies[0]; stDraw(30); legs(e);
  const top = [e.x, e.y, e.z], calls0 = LAST.get(e).length;
  e.thread = top.slice(); BRAINS.drop = b => { b.y = Math.max(30, b.y - 150 / 60); b.moving = b.y > 30; b.noTouch = true; }; e.brain = 'drop';
  let worst = 0, perMax = 0;
  const line = () => { const c = LAST.get(e).filter(q => q.alpha === 0.8 && !q.glow); if (c.length !== 1) return 99; const M = c[0].M; worst = Math.max(worst, far([M[12] - M[8], M[13] - M[9], M[14] - M[10]], top)); return far(org(c[0]), [e.x, e.y, e.z]); };
  for (let j = 0; j < 36; j++) { stDraw(1); line(); }                                     // falling
  const falling = { hang: +e.anim.hang.toFixed(2), mode: e.rig.mode };
  for (let j = 0; j < 80; j++) { stDraw(1); line(); }                                     // hanging still
  const c = LAST.get(e), M = e.rig.M, away = [e.x - p.x, 0, e.z - p.z], al = Math.hypot(away[0], away[2]), bk = back(c[0]);
  const hung = { y: e.y, calls: c.length, off: +line().toFixed(2), nose: +nose(c[0])[1].toFixed(2), waist: +(org(c[1])[1] - e.y).toFixed(2), belly: +((bk[0] * away[0] + bk[2] * away[2]) / al).toFixed(2),
    low: +(Math.min(...c.slice(0, 26).map(q => q.M[13])) - e.y).toFixed(1), haul: +e.anim.haul.toFixed(2) };
  BRAINS.climb = b => { b.noTouch = true; if (b.thread) { b.y += 45 / 60; b.moving = true; if (b.y >= b.thread[1]) { b.y = b.thread[1]; b.thread = undefined; b.moving = false; } } }; e.brain = 'climb';
  // (No foot is drawn up in the ceiling, at y = 120, on the way up. When she lets go of the thread the Rig sets her feet
  // down while her body is still turning to the ceiling: some end a few mm into it, until she next steps.)
  let haul = 0, high = 0, after = 0; const feet = () => { const c = LAST.get(e); let h = 0; for (let i = 0; i < 8; i++) h = Math.max(h, org(c[4 + i * 3])[1]); return h; };
  while (e.thread) { stDraw(1); line(); high = Math.max(high, feet()); haul = Math.max(haul, e.anim.haul); }
  for (let j = 0; j < 90; j++) { stDraw(1); legs(e); after = Math.max(after, feet()); }
  return sum({ calls0, falling, hung, worst: +worst.toFixed(4), haul: +haul.toFixed(2), high: +high.toFixed(2), after: +after.toFixed(2), home: { down: +(e.rig.M[5] / e.rig.s).toFixed(2), hang: +e.anim.hang.toFixed(2), calls: LAST.get(e).length, mode: e.rig.mode } });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.bone < 1e-3 && v.calls0 === 26 && v.falling.mode === 1 && v.falling.hang > 0.9 && v.hung.y === 30 && v.hung.calls === 27 && v.hung.off < 1 && v.hung.nose < -0.95
    && v.hung.waist < -3 && v.hung.waist > -6 && v.hung.belly > 0.6 && v.hung.low > -13 && v.hung.haul < 0.05 && v.worst < 1e-3 && v.haul > 0.8 && v.high < 120 && v.high > 119.8 && v.after < 120.7
    && v.home.down < -0.95 && v.home.hang < 0.02 && v.home.calls === 26 && v.home.mode === 0 && v.per <= 28);

test('widow: with her out of sight below, the thread overhead is still drawn; far away she hangs as one mesh and a line', Q('widow@300,10,150@up=0,-1,0;widow@300,60,-80@up=0,-1,0', '300,0,250', '0,62'), run(`
  const [a, b] = enemies; a.thread = [300, 200, 150]; b.thread = [300, 200, -80]; stDraw(3);
  const up = LAST.get(a).length, upAlpha = LAST.get(a)[0].alpha; deg(0, 5); stDraw(3);
  return sum({ up, upAlpha, level: LAST.get(a).length, farCalls: LAST.get(b).length, farNose: +nose(LAST.get(b)[0])[1].toFixed(2) });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.up === 1 && v.upAlpha === 0.8 && v.level === 27 && v.farCalls === 2 && v.farNose < -0.99);

// ---- the centipede ----
test('centipede: standing', Q('centipede@300,0,195@yaw=90'), run(`
  const e = enemies[0]; stDraw(90); const g = gait(e, 180, e.anim.f, 28); return sum({ g, j: joints(e), frames: 271 });`),
  v => fine(v) && v.drew === v.frames && v.per === 54 && v.g.steps === 0 && v.g.still > 0.97 && v.j.lo > 1.1 && v.j.hi < 1.2 && v.j.turn < 0.01 && v.j.span > 17 && v.j.span < 17.5);

test('centipede: walking a circle, every foot is planted and steps on, the body bends along its path', Q('centipede@300,0,195@walk=15@speed=10'), run(`
  const e = enemies[0]; stDraw(240); const g = gait(e, 400, e.anim.f, 28), f = e.anim.f; let low = 9, high = 0; for (let i = 0; i < 28; i++) { low = Math.min(low, f[i * 8 + 1]); high = Math.max(high, f[i * 8 + 1]); }
  return sum({ g, j: joints(e), low: +low.toFixed(3), high: +high.toFixed(3), frames: 641 });`),
  v => fine(v) && v.drew === v.frames && v.per === 54 && v.g.plants >= 8 && v.g.steps >= 8 && v.g.still > 0.3 && v.g.still < 0.9 && v.j.lo > 0.9 && v.j.hi < 1.4 && v.j.turn > 0.8 && v.j.turn < 1.4 && v.low > -0.01 && v.high < 0.01);

// (the head end, ahead of the bug's own place, is carried straight on: the rest of it lies along the circle)
test('centipede: turning a tight circle (walk=6) it bends round it, no joint pulled apart or pushed together', Q('centipede@300,0,195@walk=6'), run(`
  const e = enemies[0]; let lo = 9, hi = 0; for (let j = 0; j < 300; j++) { stDraw(1); if (j > 120) { const q = joints(e); lo = Math.min(lo, q.lo); hi = Math.max(hi, q.hi); } }
  return sum({ j: joints(e), lo, hi, frames: 300 });`),
  v => fine(v) && v.drew === v.frames && v.per === 54 && v.lo > 0.8 && v.hi < 1.5 && v.j.turn > 1.9 && v.j.span < 13.5);

test('centipede: on a wall and on a ceiling, the plates lie against the surface and the feet stand on it', Q('centipede@0,60,150@up=1,0,0@walk=12;centipede@40,90,150@up=0,-1,0@walk=12', '70,0,150', '-90,40'), run(`
  stDraw(300); const [w, c] = enemies, out = [], feet = [];
  for (const [e, k, at] of [[w, 0, 0], [c, 1, 90]]) {
    const L = LAST.get(e), f = e.anim.f, sg = k ? -1 : 1; let lo = 9, hi = -9, tilt = 1;
    for (let j = 1; j <= 14; j++) tilt = Math.min(tilt, back(L[j * 3])[k] * sg);
    for (let i = 0; i < 28; i++) { lo = Math.min(lo, (f[i * 8 + k] - at) * sg); hi = Math.max(hi, (f[i * 8 + k] - at) * sg); }
    out.push(+tilt.toFixed(2)); feet.push(+lo.toFixed(2), +hi.toFixed(2));
  }
  return sum({ out, feet, jw: joints(w), jc: joints(c) });`),
  v => fine(v) && v.per === 54 && v.out.every(t => t > 0.95) && v.feet.every(d => d > -0.01 && d < 1) && v.jw.lo > 0.9 && v.jc.lo > 0.9 && v.jw.hi < 1.4 && v.jc.hi < 1.4);

test('centipede: over the edge from a floor onto a wall, the body follows the path its head took', Q('centipede@40,0,150@yaw=-90', '70,0,190', '-60,5'), run(`
  const e = enemies[0]; stDraw(20);
  // along the floor to the wall at x = 0, then straight up it
  BRAINS.edge = (b, dt) => { b.noTouch = true; b.moving = true; b.s = (b.s || 0) + 30 * dt; if (b.s < 39.5) { b.x = 40 - b.s; b.y = 0; b.up = [0, 1, 0]; b.fwd = [-1, 0, 0]; } else { b.x = 0.5; b.y = b.s - 39.5; b.up = [1, 0, 0]; b.fwd = [0, 1, 0]; } };
  e.brain = 'edge';
  let offPath = 0, lo = 9, hi = 0, both = 0;
  for (let j = 0; j < 150; j++) {
    stDraw(1); const q = e.anim.q, u = e.anim.u; let onFloor = 0, onWall = 0;
    for (let k = 3; k < 16; k++) {                                                          // (the head end is carried straight ahead of the bug's own place)
      const x = q[k * 3], y = q[k * 3 + 1];
      offPath = Math.max(offPath, Math.min(Math.hypot(Math.max(0, -x), y), Math.hypot(x - 0.5, Math.max(0, -y))), Math.abs(q[k * 3 + 2] - 150));
      if (u[k * 3 + 1] > 0.9) onFloor++; if (u[k * 3] > 0.9) onWall++;
    }
    if (onFloor >= 3 && onWall >= 3) both++;
    const jn = joints(e); lo = Math.min(lo, jn.lo); hi = Math.max(hi, jn.hi);
  }
  return sum({ offPath: +offPath.toFixed(2), lo, hi, both, y: +e.y.toFixed(1), j: joints(e) });`),
  v => fine(v) && v.per === 54 && v.offPath < 1.2 && v.lo > 0.6 && v.hi < 1.5 && v.both > 10 && v.y > 30 && v.j.turn < 0.1);

test('centipede: further off than 150 cm it is five stiff lengths, near it is every plate and leg', Q('centipede@300,0,60@walk=10;centipede@300,0,120@walk=10'), run(`
  stDraw(120); const [farOne, nearOne] = enemies, a = LAST.get(farOne).length, b = LAST.get(nearOne).length;
  lightAt = () => [0.1, 0.1, 0.1]; stDraw(1);
  return sum({ far: a, near: b, farDark: LAST.get(farOne).length, nearDark: LAST.get(nearOne).length, glow: N.glow, turn: joints(farOne).turn });`),
  v => fine(v) && v.far === 5 && v.near === 54 && v.farDark === 7 && v.nearDark === 56 && v.glow === 4 && v.turn > 0.8 && v.per <= 110);

test('centipede: just hit, every part flashes', Q('centipede@300,0,195@yaw=90'), run(`
  const e = enemies[0]; stDraw(30); e.flash = 0.1; N.hot = 0; stDraw(1); const hot = N.hot; stDraw(20); N.hot = 0; stDraw(1); return sum({ hot, after: N.hot });`),
  v => fine(v) && v.hot === 54 && v.after === 0);

test('centipede: dies running: it curls up on its back, its legs fold over it, it lies still and is gone', Q('centipede@300,0,195@walk=15'), run(`
  const e = enemies[0]; stDraw(120); const alive = joints(e); dmgEnemy(e, 999);
  const reach = () => { const L = LAST.get(e), f = e.anim.f; let s = 0; for (let i = 0; i < 28; i++) s += far([f[i * 8], f[i * 8 + 1], f[i * 8 + 2]], org(L[3 + (i >> 1) * 3])) / 28; return s; };
  let frames = 0, curled = null, over = 0, folded = 0, late = 0, was = null, jump = 0, prev = null;
  while (frames < 900) {
    stDraw(1); if (!corpses.length) break; frames++;
    const q = Array.from(e.anim.q);
    if (prev && e.corpse < 0.6) jump = Math.max(jump, ...q.map((v, i) => Math.abs(v - prev[i])));
    prev = q;
    if (e.corpse > 1 && e.corpse < 1.05) { curled = joints(e); over = Math.max(...[1, 5, 10, 14].map(j => back(LAST.get(e)[j * 3])[1])); folded = reach(); }
    if (e.corpse > 5 && e.corpse < 7) { if (was && q.some((v, i) => Math.abs(v - was[i]) > 1e-4)) late++; was = q; }
  }
  return sum({ alive, curled, over: +over.toFixed(2), folded: +folded.toFixed(2), late, jump: +jump.toFixed(2), frames, left: corpses.length + enemies.length });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.per === 54 && v.alive.span > 14 && v.curled.span < 12.5 && v.curled.lo > 0.9 && v.curled.hi < 1.3 && v.over < -0.95 && v.folded < 2.2 && v.late === 0 && v.jump < 1.2 && Math.abs(v.frames - 480) <= 2 && v.left === 0);

test('centipede: killed on a ceiling it falls and lies on the floor; one first seen coming out of a hole has its body down the hole', Q('centipede@300,60,195@up=0,-1,0@walk=12;centipede@320,0,195@yaw=0', '300,0,250', '0,30'), run(`
  const [a, b] = enemies; b.emerging = 1; stDraw(1); const hole = Math.min(...[5, 10, 15].map(j => b.anim.q[j * 3 + 1])), holeTop = b.anim.q[1];
  stDraw(60); dmgEnemy(a, 999); for (let j = 0; j < 200; j++) stDraw(1);
  const q = a.anim.q; let lo = 9, hi = -9; for (let j = 0; j < 16; j++) { lo = Math.min(lo, q[j * 3 + 1]); hi = Math.max(hi, q[j * 3 + 1]); }
  return sum({ y: a.y, lo: +lo.toFixed(2), hi: +hi.toFixed(2), hole: +hole.toFixed(1), holeTop });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.y === 0 && v.lo > -0.01 && v.hi < 0.01 && v.hole < -1 && v.holeTop === 0);

// ---- the queen ----
test('queen: asleep she lies folded on the ground and breathes; woken she rises on her legs, feet where they stood', Q('queen@300,0,170@yaw=180', '300,0,250', '0,-5'), run(`
  const e = enemies[0]; let lo = 9, hi = -9, lowFoot = 9;
  for (let j = 0; j < 240; j++) { stDraw(1); legs(e); const y = org(LAST.get(e)[0])[1]; lo = Math.min(lo, y); hi = Math.max(hi, y); }
  const c = LAST.get(e), asleep = { lo: +lo.toFixed(2), hi: +hi.toFixed(2), rise: +e.anim.rise.toFixed(2), calls: c.length, knee: +Math.max(...[0, 1, 2, 3, 4, 5].map(i => org(c[14 + i * 3])[1])).toFixed(1), foot: +Math.max(...[0, 1, 2, 3, 4, 5].map(i => Math.hypot(org(c[15 + i * 3])[0] - 300, org(c[15 + i * 3])[2] - 170))).toFixed(1) };
  const f0 = Array.from(e.rig.f);
  e.awake = true; let top = 0; for (let j = 0; j < 200; j++) { stDraw(1); legs(e); top = Math.max(top, org(LAST.get(e)[0])[1]); }
  const d = LAST.get(e), awake = { y: +org(d[0])[1].toFixed(2), rise: +e.anim.rise.toFixed(2), foot: +Math.max(...[0, 1, 2, 3, 4, 5].map(i => far(org(d[15 + i * 3]), [e.rig.f[i * 8], e.rig.f[i * 8 + 1], e.rig.f[i * 8 + 2]]))).toFixed(3),
    moved: Math.max(...Array.from(e.rig.f).map((v, i) => i % 8 < 3 ? Math.abs(v - f0[i]) : 0)), tail: +Math.min(...d.slice(9, 13).map(q => q.M[13])).toFixed(1) };
  e.awake = false; for (let j = 0; j < 240; j++) { stDraw(1); legs(e); }
  return sum({ asleep, awake, top: +top.toFixed(2), again: +org(LAST.get(e)[0])[1].toFixed(2) });`),
  v => fine(v) && v.per === 31 && v.asleep.lo > -0.35 && v.asleep.hi < 0.35 && v.asleep.hi - v.asleep.lo > 0.3 && v.asleep.rise === 0 && v.asleep.knee < 9.5 && v.asleep.foot < 17.5 && v.awake.y > 6 && v.awake.y < 7 && v.awake.rise > 0.99 && v.awake.foot < 1e-3 && v.awake.moved === 0
    && v.awake.tail > 3 && v.awake.tail < 6 && v.again < 0.35 && v.low > -0.01);

test('queen: her sandbox brain\'s own word (bug.ai.awake) wakes her too; walking, she is awake', Q('queen@300,0,170@yaw=180;queen@360,0,150@walk=30@speed=10', '320,0,260', '0,-5'), run(`
  const [a, b] = enemies; a.ai = { awake: true }; stDraw(200); return sum({ a: +a.anim.rise.toFixed(2), b: +b.anim.rise.toFixed(2), ya: +org(LAST.get(a)[0])[1].toFixed(1) });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.a > 0.99 && v.b > 0.99 && v.ya > 6);

// The Campaign moves her place about in the air (y = 196, give or take 5) over the fridge (its top at 180) and the glass
// cupboard beside it (its top at 200, 10 cm on), and tests shots against a box from her place up to 18 above it.
test('queen: in the Campaign she sleeps on top of the fridge; woken she stands on it over the player, her body in the box shots are tested on; she follows him onto the cupboard beside it, every foot on something solid', '?mode=campaign&god&at=300,0,215', run(`
  const e = enemies.find(q => q.type === 'queen'); deg(-55.5, 31); stDraw(30);
  const c = LAST.get(e), asleep = { calls: c.length, y: +org(c[0])[1].toFixed(2), feet: [0, 1, 2, 3, 4, 5].map(i => +org(c[15 + i * 3])[1].toFixed(2)), bugY: e.y, awake: !!e.awake };
  // n frames with the player standing at (x, y, z) and looking at her, the first skip of them not measured
  const watch = (x, y, z, n, skip) => {
    const r = { drawn: 0, x: [1e9, -1e9], belly: [1e9, -1e9], inBox: 0, raised: 0, planted: 0, holding: 0, onTop: 0, inSolid: 0, feetY: [1e9, -1e9] };
    for (let j = 0; j < n; j++) {
      p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.onGround = true;
      deg(Math.atan2(e.x - x, z - e.z) * 180 / Math.PI, Math.atan2(e.y - y, Math.hypot(e.x - x, e.z - z)) * 180 / Math.PI);
      stDraw(1); const d = LAST.get(e); if (!d || d.length < 31) continue;
      r.drawn++;
      for (let i = 0; i < 6; i++) { const h = org(d[13 + i * 3]), k = org(d[14 + i * 3]), f = org(d[15 + i * 3]); LEG.bone = Math.max(LEG.bone, Math.abs(far(h, k) - e.rig.sp.a[i]), Math.abs(far(k, f) - e.rig.sp.b[i])); }
      if (j < skip) continue;
      const belly = org(d[0])[1] - e.y;                                       // her belly, above her place
      r.x[0] = Math.min(r.x[0], e.x); r.x[1] = Math.max(r.x[1], e.x); r.belly[0] = Math.min(r.belly[0], belly); r.belly[1] = Math.max(r.belly[1], belly);
      if (pointSolid(e.x, org(d[0])[1] - 0.3, e.z)) r.inBox++;                // (her belly inside something solid)
      for (let i = 0; i < 6; i++) {
        const f = org(d[15 + i * 3]);
        if (pointSolid(f[0], f[1] + 0.1, f[2])) r.inSolid++;
        if (i < 2 && f[1] > org(d[0])[1] + 4) { r.raised++; continue; }      // (reared up: a front foot held high)
        if (e.rig.f[i * 8 + 6] < 1) continue;
        r.planted++; r.feetY[0] = Math.min(r.feetY[0], f[1]); r.feetY[1] = Math.max(r.feetY[1], f[1]);
        // a planted foot stands on top of something, or (out past its edge) holds on to the side of it
        let top = !!pointSolid(f[0], f[1] - 0.6, f[2]), side = false;
        for (let a = 0; a < 8; a++) side = side || !!pointSolid(f[0] + Math.cos(a * Math.PI / 4) * 0.7, f[1], f[2] + Math.sin(a * Math.PI / 4) * 0.7);
        if (!pointSolid(f[0], f[1] + 0.1, f[2])) { if (top) r.onTop++; if (top || side) r.holding++; }
      }
    }
    for (const k of ['x', 'belly', 'feetY']) r[k] = r[k].map(v => +v.toFixed(2));
    return r;
  };
  const fridge = watch(30, 180, 62, 480, 240), awake = !!e.awake, rise = +e.anim.rise.toFixed(2);
  const crossing = watch(125, 200, 18, 300, 0), cupboard = watch(125, 200, 18, 420, 0);
  return sum({ asleep, awake, rise, fridge, crossing, cupboard, per: PER.queen });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.bone < 1e-3 && v.asleep.calls === 31 && !v.asleep.awake && v.asleep.y > 179.6 && v.asleep.y < 180.4 && v.asleep.feet.every(y => Math.abs(y - 180.25) < 0.01) && v.awake && v.rise > 0.99
    && v.fridge.drawn === 480 && v.fridge.x[0] >= 22 && v.fridge.x[1] < 62 && v.fridge.belly[0] > -3.6 && v.fridge.belly[1] < 1.5 && v.fridge.inBox === 0 && v.fridge.inSolid === 0 && v.fridge.raised === 480 && v.fridge.holding === v.fridge.planted
    && v.fridge.onTop > 0.7 * v.fridge.planted && v.fridge.feetY[1] < 180.3
    && v.crossing.drawn === 300 && v.crossing.x[1] > 90 && v.crossing.inBox === 0
    && v.cupboard.drawn === 420 && v.cupboard.x[0] > 92 && v.cupboard.belly[0] > -0.5 && v.cupboard.belly[1] < 11.5 && v.cupboard.inBox === 0 && v.cupboard.holding > 0.98 * v.cupboard.planted && v.cupboard.inSolid < 0.01 * 6 * 420
    && v.cupboard.raised === 0 && v.cupboard.onTop > 0.4 * v.cupboard.planted && v.cupboard.feetY[1] < 200.3 && v.per <= 32);

// ---- the egg sac ----
test('nest: on a floor it is tied down all round; it pulses faster with the player near; hit, it shudders', Q('nest@300,0,195', '300,0,250', '0,-5'), run(`
  const e = enemies[0]; stDraw(30); const c = LAST.get(e), A = e.anim, ties = c.filter(q => q.alpha === 0.85), eggs = c.filter(q => q.alpha === 0.5), inside = c.length - 1 - ties.length - eggs.length;
  const ends = ties.map(q => [q.M[12] - q.M[8], q.M[13] - q.M[9], q.M[14] - q.M[10]]), reach = ends.map(q => Math.hypot(q[0] - 300, q[2] - 195));
  const beat = n => { const a = A.ph; stDraw(n); return A.ph - a; };
  const near = beat(60); p.z = 400; const farBeat = beat(60); p.z = 250;
  const egg0 = () => org(LAST.get(e).filter(q => q.alpha === 0.5)[0]); let still = 0, shaken = 0, a = egg0();
  for (let j = 0; j < 20; j++) { stDraw(1); const b = egg0(); still = Math.max(still, far(a, b)); a = b; }
  e.flash = 0.1; N.hot = 0; stDraw(1); const hot = N.hot, shake = A.shake;
  for (let j = 0; j < 10; j++) { stDraw(1); const b = egg0(); shaken = Math.max(shaken, far(a, b)); a = b; }
  stDraw(120);
  return sum({ calls: c.length, ties: ties.length, eggs: eggs.length, inside, tieY: ends.map(q => +q[1].toFixed(2)).join(), reach: [+Math.min(...reach).toFixed(1), +Math.max(...reach).toFixed(1)], near: +near.toFixed(2), farBeat: +farBeat.toFixed(2),
    still: +still.toFixed(3), shaken: +shaken.toFixed(3), hot, shake, settled: +A.shake.toFixed(3) });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.calls === 25 && v.ties === 6 && v.eggs === 9 && v.inside === 9 && v.tieY === '0.05,0.05,0.05,0.05,0.05,0.05' && v.reach[0] > 4.5 && v.reach[1] < 12.5 && v.near > 2.5 * v.farBeat && v.farBeat > 1
    && v.shaken > 4 * v.still && v.hot === 19 && v.shake > 0.8 && v.settled < 0.01 && v.per <= 50);          // (hit, all of it flashes but the ties)

// (the wall at x = 0; the underside of the kitchen table, at y = 72)
test('nest: on a wall and under a table its ties hold on to them; shot to pieces its eggs burst from the top', Q('nest@0,60,150@up=1,0,0;nest@300,72,210@up=0,-1,0', '70,0,150', '-90,38'), run(`
  const [w, c] = enemies; stDraw(20); const cw = LAST.get(w).slice();
  p.x = 300; p.z = 290; deg(0, 40); stDraw(20); const cc = LAST.get(c).slice();
  const ends = L => L.filter(q => q.alpha === 0.85).map(q => [q.M[12] - q.M[8], q.M[13] - q.M[9], q.M[14] - q.M[10]]);
  const onWall = ends(cw).map(q => +q[0].toFixed(2)), onTop = ends(cc).map(q => +(72 - q[1]).toFixed(2));
  const out = +back(cw[0])[0].toFixed(2), down = +back(cc[0])[1].toFixed(2), full = cc.length;
  c.hp = c.hp * 0.5; stDraw(2); const half = LAST.get(c), flat = half.filter(q => q.alpha === 0.9).length, round = half.filter(q => q.alpha === 0.5).length;
  return sum({ onWall, onTop, out, down, wallCalls: cw.length, full, halfCalls: half.length, flat, round });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.onWall.length === 6 && v.onTop.length === 6 && v.onWall.every(d => d === 0.05) && v.onTop.every(d => d === 0.05) && v.out === 1 && v.down === -1
    && v.wallCalls === 25 && v.full === 25 && v.flat === 3 && v.round === 6 && v.halfCalls === v.full - 3 && v.per <= 50);

test('nest: far away it is one mesh; killed, it is a husk that falls in and a pool that spreads, then it is gone', Q('nest@300,0,195;nest@300,0,-80', '300,0,250', '0,-5'), run(`
  const [e, f] = enemies; stDraw(10); const farCalls = LAST.get(f).length; dmgEnemy(e, 999);
  let frames = 0, calls = [], tall = [], wide = [];
  while (frames < 900) { stDraw(1); if (!corpses.length) break; frames++; const c = LAST.get(e); calls.push(c.length); if (frames === 2 || frames === 60 || frames === 300) { tall.push(+Math.hypot(c[0].M[4], c[0].M[5], c[0].M[6]).toFixed(2)); wide.push(+Math.hypot(c[1].M[0], c[1].M[1], c[1].M[2]).toFixed(2)); } }
  return sum({ farCalls, frames, calls: [Math.min(...calls), Math.max(...calls)], tall, wide, left: corpses.length });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.farCalls === 1 && Math.abs(v.frames - 540) <= 2 && v.calls[0] === 2 && v.calls[1] === 2 && v.tall[0] > 1.8 && v.tall[1] === 1 && v.wide[0] < 0.4 && v.wide[2] === 1 && v.left === 0);

// ---- all five together ----
const ALL = 'spider@280,0,195@walk=10;widow@300,0,190@walk=12;centipede@320,0,195@walk=12;queen@300,0,140@walk=40;nest@340,0,205';
test('nothing is drawn of a bug that is off the screen', Q(ALL, '300,0,250', '180,-5'), run(`
  stDraw(60); const behind = N.calls; deg(0, -5); stDraw(1); return sum({ behind, ahead: N.calls });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.behind === 0 && v.ahead > 150);

const POSES = `stDraw(200); enemies.map(e => LAST.get(e).map(c => c.M.map(v => +v.toFixed(4)).join()).join('|'))`;
test('the same game twice gives the same poses', Q(ALL), PRE + POSES, v => { const w = boot(Q(ALL)).run(PRE + POSES); return v.length === 5 && v.every((s, i) => s.length > 500 && s === w[i]); });

test('drawn twice, or only every 2nd, 3rd or 6th step of the game, or not at all for a while', Q(ALL), run(`
  stDraw(30); const es = enemies.slice(), same = [];
  const snap = () => es.map(e => LAST.get(e).map(c => c.M.map(v => v.toFixed(4)).join()).join('|')).join('#'), a = snap(); draw(); same.push(a === snap());
  for (const k of [2, 3, 6]) for (let j = 0; j < 180 / k; j++) { st(k - 1); stDraw(1); es.forEach(legs); }
  st(30); stDraw(30); es.forEach(legs);
  return sum({ same, j: joints(es[2]) });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.bone < 1e-3 && v.same[0] && v.j.lo > 0.8 && v.j.hi < 1.5);

test('rough handling: sudden turns, jumps, surfaces, air, threads, hits, odd up and fwd, slow and skipped frames, death', Q(ALL + ';spider@290,0,215@yaw=0;widow@310,0,215@yaw=0;centipede@300,0,225@yaw=0;nest@270,0,215'), run(`
  const es = enemies.slice(), rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
  const ups = [undefined, [0, 1, 0], [1, 0, 0], [0, -1, 0], [0, 0, 1], [0.6, 0.8, 0], [0, 2, 0], [0, 0, 0], [-1, 0, 0]], fws = [undefined, [0, 0, -1], [0, 1, 0], [1, 0, 0], [0, 0, 0], [0.3, 0.3, 0.3], [0, -1, 0]];
  let n = 0, died = 0;
  for (let j = 0; j < 2500; j++) {
    for (const e of es) {
      const k = rnd();
      if (k < 0.02) e.yaw = rnd() * 20 - 10;
      else if (k < 0.04) { e.up = pick(ups); e.fwd = e.up ? pick(fws) : undefined; }
      else if (k < 0.06) { const d = pick([0.5, 3, 9, 30, 200]); e.x += (rnd() - 0.5) * d; e.y += (rnd() - 0.5) * d; e.z += (rnd() - 0.5) * d; e.hx = e.x; e.hy = e.y; e.hz = e.z; }
      else if (k < 0.08) e.ground = pick([true, false, undefined]);
      else if (k < 0.09) { e.leap = pick([0, 0.3]); e.vy = pick([60, -80, 0, undefined]); }
      else if (k < 0.1) e.flash = 0.1;
      else if (k < 0.11) e.walk = pick([0, 3, 15]);
      else if (k < 0.115) e.speed = pick([5, 20, 60, 150]);
      else if (k < 0.13) e.cd = pick([3, 0.3, -1, undefined]);
      else if (k < 0.14) e.thread = pick([undefined, [e.x, e.y + 40, e.z], [e.x, e.y, e.z], [e.x + 5, e.y - 9, e.z], []]);
      else if (k < 0.15) e.awake = pick([true, false]);
      else if (k < 0.155) e.emerging = pick([1, 0]);
      else if (k < 0.16) e.hp = pick([1, 5, 50]);
      else if (j > 1500 && k < 0.162 && !e.dead && e.corpse === undefined) { dmgEnemy(e, 9999); died++; }
    }
    const steps = pick([0, 1, 1, 1, 2, 3, 6, 9]);
    for (let s = 0; s < steps; s++) update(1 / 60);
    if (rnd() < 0.9) draw();
    n++;
  }
  return { errors: ERRORS.slice(0, 2), bad: N.bad, broken: KINDS.filter(t => MODELS[t].broken).join(), n, died, per: KINDS.map(t => PER[t]).join() };`),
  v => v.errors.length === 0 && v.bad === 0 && !v.broken && v.died >= 5);

test('sixty at once: twelve of each kind, standing and walking', Q(Array.from({ length: 60 }, (_, i) => `${['spider', 'widow', 'centipede', 'queen', 'nest'][i % 5]}@${200 + i % 10 * 22},0,${30 + (i / 10 | 0) * 38}@${i % 2 ? 'walk=' + (8 + i % 5) : 'yaw=' + i * 37}`).join(';'), '300,0,290', '0,-8'), run(`
  const t0 = Date.now(); for (let j = 0; j < 120; j++) stDraw(1);
  return sum({ calls: Math.round(N.calls / 120), per: KINDS.map(t => PER[t]).join(), ms: +((Date.now() - t0) / 120).toFixed(2) });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.calls > 300 && v.calls < 2400);

done();
