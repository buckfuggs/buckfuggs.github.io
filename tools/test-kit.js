// Tests for the model kit (MeshKit shapes, the Rig that walks them) and the first two creatures made with it.
// Run:  node tools/test-kit.js
'use strict';
process.env.TBH_ONLY = 'rig,models-insects';
const fs = require('fs'), path = require('path');
const { test, boot, done, ROOT } = require('./harness');

// What every test below starts with. It counts every R.mesh call (and any number in a matrix that is not finite) and the
// most calls one bug made in a frame, and it can look at every leg of a bug: bones keep their length, a foot on the
// ground stays in reach of its hip and is drawn on its spot, nothing sinks into the surface.
const PRE = `
var N = { calls: 0, bad: 0, hot: 0, glow: 0 }, mesh0 = R.mesh;
R.mesh = (id, M, o) => { N.calls++; for (let i = 0; i < 16; i++) if (!isFinite(M[i])) N.bad++; if (o.tint[0] > 2) N.hot++; if (o.glow) N.glow++; mesh0(id, M, o); };
var PER = {}, DREW = {};
for (const t of ['roach', 'ant']) { const d0 = MODELS[t].draw; PER[t] = DREW[t] = 0; MODELS[t].draw = b => { const c = N.calls; d0(b); if (N.calls > c) DREW[t]++; PER[t] = Math.max(PER[t], N.calls - c); }; }
var LEG = { len: 0, stretch: 0, off: 0, sunk: 0 };
var legs = b => {
  const rg = b.rig; if (!rg || !rg.sp.n) return;
  const sp = rg.sp, f = rg.f, u = b.up || [0, 1, 0];
  for (let i = 0; i < sp.n; i++) {
    const J = Rig.leg(rg, i), o = i * 8, a = Math.hypot(J[3] - J[0], J[4] - J[1], J[5] - J[2]), c = Math.hypot(J[6] - J[3], J[7] - J[4], J[8] - J[5]);
    LEG.len = Math.max(LEG.len, Math.abs(a - sp.a[i] * rg.s), Math.abs(c - sp.b[i] * rg.s));                                        // a bone that changed its length
    LEG.sunk = Math.min(LEG.sunk, (f[o] - b.x) * u[0] + (f[o + 1] - b.y) * u[1] + (f[o + 2] - b.z) * u[2]);                         // below the surface it stands on
    if (f[o + 6] < 1) continue;                                                                                                     // (a foot in the air may trail: only planted ones must hold)
    LEG.stretch = Math.max(LEG.stretch, Math.hypot(f[o] - J[0], f[o + 1] - J[1], f[o + 2] - J[2]) / ((sp.a[i] + sp.b[i]) * rg.s)); // 1: the foot's spot is a whole leg away from the hip
    LEG.off = Math.max(LEG.off, Math.hypot(J[6] - f[o], J[7] - f[o + 1], J[8] - f[o + 2]));                                         // the drawn foot, pulled off its spot
  }
};
// n drawn frames of bug b: for the foot that does it least, how many times it stood still (within a millimetre, for 4 frames
// or more) and how many times it left such a spot for another; and the share of the time feet spent standing
var gait = (b, n) => {
  stDraw(1);
  const rg = b.rig, k = rg.sp.n, f = rg.f, A = [], hold = [], plants = [], steps = [];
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
var sum = extra => Object.assign({ errors: ERRORS.length, bad: N.bad, broken: !!(MODELS.roach.broken || MODELS.ant.broken), per: Math.max(PER.roach, PER.ant), drew: DREW.roach + DREW.ant,
  len: +LEG.len.toFixed(4), stretch: +LEG.stretch.toFixed(3), off: +LEG.off.toFixed(4), sunk: +LEG.sunk.toFixed(3) }, extra);
`;
// the test's own code runs inside a function, so that its names cannot clash with the game's
const run = code => PRE + '(() => {' + code + '})()';
const fine = v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.stretch <= 1 && v.off < 1e-3;
// the player stands at `at` looking along `look`, with one or more bugs placed in front (see "?bugs=" in main.js)
const Q = (bugs, at = '300,0,250', look = '0,-5') => `?play&noe&god&at=${at}&look=${look}&bugs=${bugs}`;

// ---- the shapes ----
test('MeshKit: every shape is closed, faces outwards and holds only real numbers', '?play&noe', run(`
  const MK = MeshKit, ell = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]], path = [[0, 0, 0], [0, 1, -2], [1, 2, -4], [1, 2, -6]];
  const solid = { ellipsoid: MK.ellipsoid(1, 2, 3), 'ellipsoid lo': MK.ellipsoid(1, 2, 3, { lo: true }), capsule: MK.capsule(1, 4), 'capsule cone': MK.capsule(1, 4, { r1: 0.3, oval: 0.6 }),
    loft: MK.loft([[-2, 0, 0, 0, 1], [-1, 1, 1, 0.5, 1], [1, 1.5, 1, 1, 1], [2, 0.5, 0.5, 0.5, 1]]), 'loft backwards': MK.loft([[2, 0.5, 0.5, 0.5, 1], [1, 1.5, 1, 1, 1], [-2, 0, 0, 0, 1]]),
    'loft square lo': MK.loft([[-2, 1, 1, 1], [2, 1, 1, 1]], { square: 4, lo: true }), lathe: MK.lathe([[0, 0], [1, 0.2], [1.2, 1.5], [0.4, 2], [0.4, 3]]), 'lathe top down': MK.lathe([[0.4, 3], [1.2, 1.5], [0, 0]]),
    'lathe z': MK.lathe([[1, 0], [1, 2]], { axis: 'z', sub: 2 }), tube: MK.tube(path, 0.3), 'tube pointed': MK.tube(path, [0.3, 0.3, 0.2, 0], { sub: 2 }), 'tube oval flat': MK.tube(path, 0.3, { oval: 0.5, caps: 1, lo: true }),
    cone: MK.cone(1, 2), 'cone cut': MK.cone(1, 2, { r1: 0.4 }), spike: MK.spike([0, 0, 0], [1, 2, 0], 0.2), box: MK.box(1, 2, 3), 'box bevel': MK.box(1, 2, 3, 0.2), 'box bevel hard': MK.box(1, 2, 3, 0.2, { hard: true }),
    extrude: MK.extrude(ell, 0.5), 'extrude clockwise': MK.extrude(ell.slice().reverse(), 0.5),
    moved: MK.move(MK.box(1, 1, 1), 5, 5, 5), scaled: MK.scale(MK.capsule(1, 4), 2, 0.5, 1), mirrored: MK.mirror(MK.move(MK.ellipsoid(1, 2, 3), 4, 0, 0)), both: MK.both(MK.move(MK.capsule(1, 4), 4, 0, 0)),
    turned: MK.turn(MK.box(1, 2, 3, 0.2), 0.7, 0.4, 0.2), aimed: MK.aim(MK.cone(1, 2), [1, 1, 1], [3, 2, 0]), smooth: MK.smooth(MK.box(1, 2, 3)), flat: MK.flat(MK.ellipsoid(1, 2, 3)),
    warped: MK.warp(MK.ellipsoid(1, 2, 3), q => { q[0] *= 1 + 0.2 * q[2]; }, 3), joined: MK.join(MK.box(1, 1, 1), [MK.move(MK.box(1, 1, 1), 3, 0, 0), [MK.move(MK.cone(1, 2), 6, 0, 0)]]) };
  const open = { 'ellipsoid shell': MK.ellipsoid(1, 2, 3, { arc: [0.25, 0.75] }), 'loft shell': MK.loft([[-2, 0, 0, 0], [0, 1, 1, 1], [2, 0, 0, 0]], { arc: [0.2, 0.8] }), 'tube open': MK.tube(path, 0.3, { caps: 0 }), panel: MK.panel(ell), 'panel double': MK.panel(ell, { double: true }) };
  const wrong = [];
  let most = 0;
  for (const k in solid) { const c = MK.check(solid[k]); most = Math.max(most, c.tris); if (c.bad || c.inward || !(c.volume > 0) || !c.tris) wrong.push(k + ' ' + JSON.stringify(c)); }
  for (const k in open) { const c = MK.check(open[k]); if (c.bad || !c.tris) wrong.push(k + ' ' + JSON.stringify(c)); }
  // texture spots: the middle of the back is u = 0.5, the right flank 0.25; an open shell runs 0..1 from edge to edge
  const e = MK.ellipsoid(1, 2, 3), sh = MK.ellipsoid(1, 2, 3, { arc: [0.25, 0.75] });
  let top = null, right = null, u0 = 1, u1 = 0;
  for (let i = 0; i < e.length; i += 8) { if (!top || e[i + 1] > top[1]) top = e.slice(i, i + 8); if (!right || e[i] > right[0]) right = e.slice(i, i + 8); }
  for (let i = 0; i < sh.length; i += 8) { u0 = Math.min(u0, sh[i + 6]); u1 = Math.max(u1, sh[i + 6]); }
  return { wrong, shapes: Object.keys(solid).length + Object.keys(open).length, most, topU: top[6], rightU: right[6], shell: [u0, u1], hi: MK.tris(MK.ellipsoid(1, 1, 1)), lo: MK.tris(MK.ellipsoid(1, 1, 1, { lo: true })) };`),
  v => !v.wrong.length && v.most < 400 && Math.abs(v.topU - 0.5) < 0.01 && Math.abs(v.rightU - 0.25) < 0.01 && v.shell[0] === 0 && v.shell[1] === 1 && v.lo < v.hi / 2);

test('MeshKit and Rig agree on angles; bones, elbows and knees land on their joints', '?play&noe', run(`
  const MK = MeshKit, ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], at = (M, x, y, z) => [M[12] + M[0] * x + M[4] * y + M[8] * z, M[13] + M[1] * x + M[5] * y + M[9] * z, M[14] + M[2] * x + M[6] * y + M[10] * z];
  let worst = 0;
  const far = (a, b) => { worst = Math.max(worst, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); };
  // a point turned and moved by MeshKit lands where Rig.at puts it
  const sp = MK.spike([0, 0, 0], [1, 2, -3], 0.2), m = MK.move(MK.turn(sp, 0.7, -0.4, 0.3), 5, 6, 7), A = Rig.at([], ID, 5, 6, 7, 0.7, -0.4, 0.3);
  for (let i = 0; i < m.length; i += 8) far(at(A, sp[i], sp[i + 1], sp[i + 2]), [m[i], m[i + 1], m[i + 2]]);
  // yaw turns the nose (-z) to the right (+x), pitch lifts it
  const nose = at(Rig.at([], ID, 0, 0, 0, 0.5, 0, 0), 0, 0, -1), lifted = at(Rig.at([], ID, 0, 0, 0, 0, 0.5, 0), 0, 0, -1);
  // a chain: a part on a part is both turns, one after the other
  const first = Rig.at([], ID, 1, 2, 3, 0.3, 0, 0), second = Rig.at([], first, 0, 0, -2, 0.4, 0, 0);
  far(at(second, 0, 0, 0), at(first, 0, 0, -2)); far(at(second, 0, 0, -1), [1 + Math.sin(0.3) * 2 + Math.sin(0.7), 2, 3 - Math.cos(0.3) * 2 - Math.cos(0.7)]);
  // a knee keeps both bone lengths; a bone's mesh end (0, 0, -length) lands on the next joint; a skewed limb's joints land on hip, knee and foot
  const hip = [1, 1.4, -1.5], foot = [3.6, 0.1, -1.2], kn = Rig.knee(hip, foot, 2.1, 2.4, 1, [1, 0.45]), JT = hip.concat(kn, foot);
  const lens = [Math.hypot(kn[0] - hip[0], kn[1] - hip[1], kn[2] - hip[2]) - 2.1, Math.hypot(kn[0] - foot[0], kn[1] - foot[1], kn[2] - foot[2]) - 2.4];
  far(at(Rig.bone([], JT, 0, 1), 0, 0, -2.1), kn); far(at(Rig.bone([], JT, 1, 1), 0, 0, -2.4), foot); far(at(Rig.bone([], JT, 1, -1), 0, 0, -2.4), foot);
  const limb = MK.join(MK.tube([hip, kn], 0.1), MK.tube([kn, foot], 0.1)), sk = MK.skew(limb, hip, kn, foot), EL = Rig.elbow([], JT, 1);
  for (let i = 0; i < limb.length; i += 8) far(at(EL, sk[i], sk[i + 1], sk[i + 2]), [limb[i], limb[i + 1], limb[i + 2]]);
  // a body frame with no legs; a far-away placing; a dead one is turned on its back; one on a wall
  const b = { x: 3, y: 4, z: 5, yaw: Math.PI / 2, t: 1, r: 2, h: 2 }, rg = Rig.update(b), PL = Rig.place([], b, 2);
  far(at(rg.M, 0, 0, -1), [4, 4, 5]); far(at(PL, 0, 0, -1), [4, 4, 5]); far(at(PL, 0, 1, 0), [3, 5, 5]);
  const DD = Rig.place([], { x: 0, y: 0, z: 0, yaw: 0, corpse: 1 }, 2); far(at(DD, 0, 2, 0), [0, 0, 0]); far(at(DD, 0, 0, -1), [0, 2, -1]);
  const WL = Rig.place([], { x: 0, y: 50, z: 0, yaw: 0, up: [1, 0, 0], fwd: [0, 1, 0] }); far(at(WL, 0, 1, -1), [1, 51, 0]);
  return { worst: +worst.toFixed(6), nose: nose.map(v => +v.toFixed(3)), lifted: lifted.map(v => +v.toFixed(3)), kneeUp: kn[1] > 1.4, kneeOut: kn[0] > 1, lens: lens.map(v => +v.toFixed(6)), mirror: Rig.mirror([1, 2, 3, 0, 5])[0] };`),
  v => v.worst < 1e-4 && v.nose[0] > 0.4 && v.nose[2] < 0 && v.lifted[1] > 0.4 && v.kneeUp && v.kneeOut && Math.abs(v.lens[0]) < 1e-4 && Math.abs(v.lens[1]) < 1e-4 && v.mirror === -1);

// ---- the two creatures, in every state ----
// most and least R.mesh calls for one near bug, the circle it walks (an ant at the usual 20 cm/s takes a step every 5 frames:
// too quick to see a foot stand still, so it is walked slower), and how far away the cheap version is certain
for (const [type, most, least, walk, far] of [['roach', 40, 25, '15', 330], ['ant', 15, 10, '8@speed=10', 200]]) {
  test(type + ': standing', Q(type + '@300,0,195@yaw=90'), run(`
    const e = enemies[0]; stDraw(90); const g = gait(e, 180); return sum({ g, frames: 271 });`),
    v => fine(v) && v.drew === v.frames && v.per <= most && v.per >= least && v.g.steps === 0 && v.g.still > 0.97 && v.sunk >= 0);

  test(type + ': walking a circle on the floor', Q(type + '@300,0,195@walk=' + walk), run(`
    const e = enemies[0], g = gait(e, 300); return sum({ g, frames: 301 });`),
    v => fine(v) && v.drew === v.frames && v.per <= most && v.g.plants >= 8 && v.g.steps >= 8 && v.g.still > 0.25 && v.g.still < 0.85 && v.sunk >= 0);

  test(type + ': walking on a wall', Q(type + '@0,60,150@up=1,0,0@walk=' + walk, '70,0,150', '-90,38'), run(`
    const e = enemies[0], g = gait(e, 300); return sum({ g, frames: 301, out: +(e.rig.M[4] / e.rig.s).toFixed(2) });`),
    v => fine(v) && v.drew === v.frames && v.g.plants >= 8 && v.g.steps >= 8 && v.sunk >= 0 && v.out > 0.95);

  test(type + ': walking on a ceiling', Q(type + '@300,60,195@up=0,-1,0@walk=' + walk, '300,0,250', '0,43'), run(`
    const e = enemies[0], g = gait(e, 300); return sum({ g, frames: 301, down: +(e.rig.M[5] / e.rig.s).toFixed(2) });`),
    v => fine(v) && v.drew === v.frames && v.g.plants >= 8 && v.g.steps >= 8 && v.sunk >= 0 && v.down < -0.95);

  test(type + ': far away, one cheap mesh', Q(type + `@${390 - far},0,150@walk=${walk};${type}@${390 - far},0,170`, '390,0,150', '-90,-1'), run(`
    stDraw(120); return sum({ frames: 240, rigs: enemies.filter(e => e.rig).length });`),
    v => fine(v) && v.drew === v.frames && v.per === 1 && v.rigs === 0);

  test(type + ': just hit', Q(type + '@300,0,195@yaw=90'), run(`
    const e = enemies[0]; stDraw(60); const f0 = Array.from(e.rig.f), m0 = Array.from(e.rig.M);
    e.flash = 0.1; N.hot = 0; stDraw(1); const hot = N.hot, hit = e.rig.hit, jolt = Math.hypot(e.rig.M[12] - m0[12], e.rig.M[13] - m0[13], e.rig.M[14] - m0[14]);
    const feet = Math.max(...[0, 1, 2, 3, 4, 5].map(i => Math.hypot(e.rig.f[i * 8] - f0[i * 8], e.rig.f[i * 8 + 1] - f0[i * 8 + 1], e.rig.f[i * 8 + 2] - f0[i * 8 + 2])));
    stDraw(20); legs(e); N.hot = 0; stDraw(1); return sum({ hot, hit: +hit.toFixed(2), jolt: +jolt.toFixed(2), feet, after: N.hot });`),
    v => fine(v) && v.hot >= least && v.hit > 0.5 && v.jolt > 0.05 && v.feet === 0 && v.after === 0);

  test(type + ': eyes glint in the dark only, near and far', Q(type + `@300,0,195@yaw=180;${type}@300,0,${250 - far}@yaw=180`), run(`
    stDraw(5); const lit = N.glow; lightAt = () => [0.1, 0.1, 0.1]; N.glow = 0; stDraw(1); return sum({ lit, dark: N.glow });`),
    v => fine(v) && v.lit === 0 && v.dark === 4 && v.per <= most);

  test(type + ': dies, turns over, curls up, twitches, lies still, is gone', Q(type + '@300,0,195@yaw=90'), run(`
    const e = enemies[0]; stDraw(40); dmgEnemy(e, 99);
    const fold = () => { let s = 0; const rg = e.rig; for (let i = 0; i < 6; i++) { const JT = Rig.leg(rg, i); s += Math.hypot(JT[6] - JT[0], JT[7] - JT[1], JT[8] - JT[2]) / (rg.sp.a[i] + rg.sp.b[i]) / rg.s / 6; } return s; };
    const body = i => { const rg = e.rig, M = rg.M, o = i * 8, k = 1 / (rg.s * rg.s), x = rg.f[o] - M[12], y = rg.f[o + 1] - M[13], z = rg.f[o + 2] - M[14]; return [(x * M[0] + y * M[1] + z * M[2]) * k, (x * M[4] + y * M[5] + z * M[6]) * k, (x * M[8] + y * M[9] + z * M[10]) * k]; };
    const open = fold();
    let shut = 0, back = 0, kicks = 0, late = 0, frames = 0, was = null, small = 1, flashed = 0, glowing = 0;
    while (frames < 500) {
      N.hot = 0; stDraw(1); if (!corpses.length) break; frames++; legs(e);
      if (N.hot) { if (e.corpse < 0.11) flashed++; else glowing++; }                              // white-hot from the killing hit, for a tenth of a second and no longer
      const now = [0, 1, 2, 3, 4, 5].map(body), c = e.corpse, mv = was ? Math.max(...now.map((q, i) => Math.hypot(q[0] - was[i][0], q[1] - was[i][1], q[2] - was[i][2]))) : 0;
      was = now; small = Math.min(small, e.rig.s);
      if (c > 0.9 && c < 1) { shut = fold(); back = e.rig.M[5] / e.rig.s; }
      if (c > 0.6 && c < 4.2 && mv > 0.01) kicks++;
      if (c > 4.6 && c < 5.5 && mv > 1e-4) late++;                                              // (after that it shrivels: too small to measure)
    }
    return sum({ open: +open.toFixed(2), shut: +shut.toFixed(2), back: +back.toFixed(2), kicks, late, frames, small: +small.toFixed(2), flashed, glowing, left: corpses.length + enemies.length });`),
    v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.per <= most && v.open > 0.5 && v.shut < 0.45 && v.back < -0.95 && v.kicks >= 5 && v.late === 0 && v.frames >= 358 && v.frames <= 361 && v.small < 0.2 && v.flashed >= 3 && v.glowing === 0 && v.left === 0);

  test(type + ': killed on a wall and on a ceiling, it drops and ends on its back on the floor', Q(type + `@0,40,150@up=1,0,0@walk=${walk};${type}@40,50,150@up=0,-1,0@walk=${walk}`, '70,0,150', '-90,20'), run(`
    stDraw(60); const es = enemies.slice(), fell = [], backs = [];
    for (const e of es) dmgEnemy(e, 99);
    const was = es.map(e => [e.rig.M[12], e.rig.M[13], e.rig.M[14]]);
    let jump = 0;
    for (let j = 0; j < 200; j++) { stDraw(1); es.forEach((e, i) => { legs(e); const M = e.rig.M, d = Math.hypot(M[12] - was[i][0], M[13] - was[i][1], M[14] - was[i][2]); jump = Math.max(jump, d); was[i] = [M[12], M[13], M[14]]; }); }
    es.forEach(e => { fell.push(e.y); backs.push(+(e.rig.M[5] / e.rig.s).toFixed(2)); });
    return sum({ jump: +jump.toFixed(2), fell, backs });`),
    v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.jump < 4 && v.fell.every(y => y === 0) && v.backs.every(b => b < -0.95));

  test(type + ': a sudden about-turn and a floor that becomes a wall do not snap; a jump far away does', Q(type + '@300,0,195@yaw=0'), run(`
    const e = enemies[0]; stDraw(30);
    const axis = c => { const M = e.rig.M, l = Math.hypot(M[c], M[c + 1], M[c + 2]); return [M[c] / l, M[c + 1] / l, M[c + 2] / l]; }, ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    let worst = 0;
    const go = n => { for (let j = 0; j < n; j++) { const f0 = axis(8), u0 = axis(4); stDraw(1); legs(e); worst = Math.max(worst, ang(f0, axis(8)), ang(u0, axis(4))); } };
    e.yaw = Math.PI; go(60); const turned = +ang(axis(8), [0, 0, -1]).toFixed(2);                // it now faces +z: the matrix's z column (the way its tail points) is -z
    e.up = [1, 0, 0]; e.fwd = [0, 1, 0]; go(60); const onWall = +axis(4)[0].toFixed(2), noseUp = +(-axis(8)[1]).toFixed(2);
    e.up = undefined; e.fwd = undefined; go(60);
    const f0 = Array.from(e.rig.f); e.z -= 60; stDraw(1); legs(e); const followed = Math.hypot(e.rig.f[0] - f0[0], e.rig.f[2] - f0[2]);
    return sum({ worst: +worst.toFixed(2), turned, onWall, noseUp, followed: +followed.toFixed(1) });`),
    v => fine(v) && v.worst < 0.35 && v.turned < 0.05 && v.onWall > 0.98 && v.noseUp > 0.98 && v.followed > 55 && v.followed < 65);

  test(type + ': turning on the spot, the feet step round', Q(type + '@300,0,195@yaw=0'), run(`
    const e = enemies[0]; stDraw(30); BRAINS.spin = b => { b.yaw += 2 / 60; }; e.brain = 'spin'; const g = gait(e, 240); return sum({ g });`),
    v => fine(v) && v.g.steps >= 3 && v.g.plants >= 3 && v.sunk >= 0);

  test(type + ': in the air the legs let go, on landing they plant again', Q(type + '@300,0,195@walk=' + walk), run(`
    const e = enemies[0]; stDraw(60); const f = e.rig.f, hgt = () => Math.min(...[0, 1, 2, 3, 4, 5].map(i => f[i * 8 + 1] - e.y));
    e.ground = false; BRAINS.fly = b => { b.y += 0.5; b.moving = true; }; e.brain = 'fly'; for (let j = 0; j < 30; j++) { stDraw(1); legs(e); } const mode = e.rig.mode, up = +hgt().toFixed(2);
    e.ground = true; e.brain = 'pose'; e.hy = e.y; for (let j = 0; j < 30; j++) { stDraw(1); legs(e); } const g = gait(e, 120);
    return sum({ mode, up, down: +hgt().toFixed(2), g });`),
    v => fine(v) && v.mode === 1 && v.up > 0.2 && v.down >= 0 && v.down < 0.2 && v.g.plants >= 3 && v.g.steps >= 3);

  test(type + ': drawn twice, or not at all, between steps of the game', Q(type + '@300,0,195@walk=' + walk), run(`
    const e = enemies[0]; stDraw(30); const m = Array.from(e.rig.M), f = Array.from(e.rig.f); draw(); const same = m.every((v, i) => v === e.rig.M[i]) && f.every((v, i) => v === e.rig.f[i]);
    for (let j = 0; j < 240; j++) { update(1 / 60); if (j % 3 === 0) update(1 / 60); if (j % 4) draw(); if (j % 5 === 0) draw(); legs(e); }
    return sum({ same });`),
    v => fine(v) && v.same && v.sunk >= 0);

  // a slow machine: the game steps 2, 3 or 6 times for each picture. Every foot must still keep near its resting spot
  // (how far ahead of it and behind it along the body, in steps), none dragged along behind at the end of its reach.
  test(type + ': drawn only every 2nd, 3rd or 6th step of the game, no foot is dragged', Q(type + '@300,0,195@walk=' + walk), run(`
    const e = enemies[0]; stDraw(1);
    let behind = 0, ahead = 0;
    for (const k of [2, 3, 6]) for (let j = 0; j < 240 / k; j++) {
      st(k - 1); stDraw(1); legs(e);
      const rg = e.rig, M = rg.M, sp = rg.sp;
      for (let i = 0; i < sp.n; i++) {
        const o = i * 8, along = (sp.foot[i * 3 + 2] - ((rg.f[o] - M[12]) * M[8] + (rg.f[o + 1] - M[13]) * M[9] + (rg.f[o + 2] - M[14]) * M[10]) / (rg.s * rg.s)) / sp.step;
        behind = Math.min(behind, along); ahead = Math.max(ahead, along);
      }
    }
    return sum({ behind: +behind.toFixed(2), ahead: +ahead.toFixed(2) });`),
    v => fine(v) && v.stretch < 0.9 && v.behind > -0.9 && v.ahead < 0.7 && v.sunk >= 0);
}

// ---- rough handling: whatever a brain does to a bug, the numbers stay real and the bones keep their length ----
test('rough handling: sudden turns, jumps, surfaces, air, odd up and fwd, slow and skipped frames', Q('roach@300,0,195@walk=15;ant@310,0,200@walk=8;roach@290,0,205@yaw=0;ant@305,0,190@yaw=0'), run(`
  const es = enemies.slice(), rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
  const ups = [undefined, [0, 1, 0], [1, 0, 0], [0, -1, 0], [0, 0, 1], [0.6, 0.8, 0], [0, 2, 0], [0, 0, 0], [-1, 0, 0]], fws = [undefined, [0, 0, -1], [0, 1, 0], [1, 0, 0], [0, 0, 0], [0.3, 0.3, 0.3]];
  let far = 0, n = 0;
  for (let j = 0; j < 1500; j++) {
    for (const e of es) {
      const k = rnd();
      if (k < 0.02) e.yaw = rnd() * 20 - 10;
      else if (k < 0.04) { e.up = pick(ups); e.fwd = e.up ? pick(fws) : undefined; }
      else if (k < 0.06) { const d = pick([0.5, 3, 9, 30, 200]); e.x += (rnd() - 0.5) * d; e.y += (rnd() - 0.5) * d; e.z += (rnd() - 0.5) * d; e.hx = e.x; e.hy = e.y; e.hz = e.z; }
      else if (k < 0.08) e.ground = pick([true, false, undefined]);
      else if (k < 0.09) e.leap = pick([0, 0.3]);
      else if (k < 0.1) e.flash = 0.1;
      else if (k < 0.11) e.walk = pick([0, 3, 15]);
      else if (k < 0.115) e.speed = pick([5, 20, 60, 150]);
    }
    const steps = pick([0, 1, 1, 1, 2, 3, 6, 9]);
    for (let s = 0; s < steps; s++) update(1 / 60);
    if (rnd() < 0.9) draw();
    for (const e of es) if (e.rig) {
      legs(e); n++;
      for (let i = 0; i < 6; i++) { const JT = Rig.leg(e.rig, i); for (let q = 0; q < 9; q++) if (!isFinite(JT[q])) N.bad++; }
      // drawn feet never further from the body than its legs are long
      const M = e.rig.M; for (let i = 0; i < 6; i++) { const JT = Rig.leg(e.rig, i); far = Math.max(far, Math.hypot(JT[6] - JT[0], JT[7] - JT[1], JT[8] - JT[2]) / ((e.rig.sp.a[i] + e.rig.sp.b[i]) * e.rig.s)); }
    }
  }
  return { errors: ERRORS.length, bad: N.bad, broken: !!(MODELS.roach.broken || MODELS.ant.broken), len: +LEG.len.toFixed(4), far: +far.toFixed(3), n };`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.far <= 1 && v.n > 4000);

// ---- other numbers of legs, on made-up creatures walked by the roach's stand-in brain ----
// Eight legs step four and four: no moment when feet of both sets are in the air. Twenty legs step in a wave: some are
// always in the air, never most of them, and each lifts a little after the leg behind it.
test('eight legs step four and four; twenty legs step in a wave from the back', Q('roach@300,0,195@walk=15;roach@340,0,195@walk=15;roach@320,0,225@yaw=90'), run(`
  const mk = (n, o) => Rig.legs(Array.from({ length: n }, (_, k) => ({ hip: [1, 1.2, -3 + k * 6 / (n - 1)], foot: [3.6, 0, -3.6 + k * 7.2 / (n - 1)], a: 2.2, b: 2.6 })), o);
  const S8 = mk(4, { step: 2.4 }), S20 = mk(10, { step: 2, gait: 'wave' }), spec = [S8, S20, S8], es = enemies.slice();
  MODELS.roach.draw = b => { Rig.update(b, spec[es.indexOf(b)]); };
  stDraw(60);
  const air = (e, i) => e.rig.f[i * 8 + 6] < 1, lifts = Array.from({ length: 20 }, () => []), up = new Array(20).fill(false);
  let both = 0, most = 0, least = 20, stood = 0;
  for (let j = 0; j < 360; j++) {
    stDraw(1); es.forEach(legs);
    let a = 0, b = 0, n = 0;
    for (let i = 0; i < 8; i++) if (air(es[0], i)) { if (S8.ph[i] < 0.25) a++; else b++; }
    if (a && b) both++;
    for (let i = 0; i < 20; i++) { const u = air(es[1], i); if (u) n++; if (u && !up[i]) lifts[i].push(j); up[i] = u; }
    most = Math.max(most, n); least = Math.min(least, n);
    for (let i = 0; i < 8; i++) if (air(es[2], i)) stood++;
  }
  // on the right side (even numbers), how many frames after leg k + 1 does leg k lift? (0.15 of a cycle: a frame or two here)
  let lag = 0, lags = 0;
  for (let k = 0; k < 9; k++) for (const t of lifts[(k + 1) * 2]) { const nx = lifts[k * 2].find(v => v >= t); if (nx !== undefined && nx - t < 8) { lag += nx - t; lags++; } }
  return sum({ both, most, least, stood, lag: +(lag / lags).toFixed(1), lags, fewest: Math.min(...lifts.map(l => l.length)), sets: Array.from(S8.ph).join(' ') });`),
  v => fine(v) && v.both === 0 && v.most <= 13 && v.least >= 4 && v.stood === 0 && v.lag > 0.5 && v.lag < 4 && v.lags > 100 && v.fewest >= 10 && v.sets === '0 0.5 0.5 0 0 0.5 0.5 0' && v.sunk >= 0);

const TWICE = Q('roach@300,0,195@walk=15;ant@310,0,200@walk=8'), POSES = `stDraw(150); enemies.map(e => Array.from(e.rig.M).concat(Array.from(e.rig.f)).map(v => +v.toFixed(4)).join())`;
test('the same game twice gives the same poses', TWICE, POSES, v => { const w = boot(TWICE).run(POSES); return v.length === 2 && v[0] === w[0] && v[1] === w[1]; });

test('sixty bugs at once, standing and walking, near and far', Q(Array.from({ length: 60 }, (_, i) => `${i % 3 ? 'ant' : 'roach'}@${200 + i % 10 * 20},0,${40 + (i / 10 | 0) * 35}@${i % 2 ? 'walk=' + (6 + i % 5) : 'yaw=' + i * 37}`).join(';'), '300,0,290', '0,-8'), run(`
  const t0 = Date.now(); for (let j = 0; j < 120; j++) { stDraw(1); if (j % 20 === 0) enemies.forEach(legs); }
  return sum({ calls: Math.round(N.calls / 120), ms: +((Date.now() - t0) / 120).toFixed(2) });`),
  v => fine(v) && v.per <= 40 && v.calls > 60 && v.calls < 1500);

// ---- the campaign's own bugs, thinking as they always did ----
test('campaign roaches and ants: 600 drawn frames', '?mode=campaign&god&at=200,0,190', run(`
  deg(0, -8); for (let j = 0; j < 300; j++) { stDraw(1); enemies.forEach(legs); }
  const roach = PER.roach, roaches = DREW.roach;
  p.x = 350; p.y = 0; p.z = 235; p.vx = p.vy = p.vz = 0; deg(90, -5); for (let j = 0; j < 300; j++) { stDraw(1); enemies.forEach(legs); }
  return sum({ roach, ant: PER.ant, roaches, ants: DREW.ant, walked: enemies.filter(e => e.rig && e.rig.sp.n).length });`),
  v => fine(v) && v.roach > 25 && v.roach <= 40 && v.ant >= 10 && v.ant <= 15 && v.roaches >= 300 && v.ants >= 300 && v.walked >= 3);

test('campaign: a zapped roach leaves a corpse that curls and goes', '?mode=campaign&all&god&at=200,0,200', run(`
  enemies.length = 0; const e = spawn('roach', 200, 0, 170); deg(0, -5); K.fire = true;
  let t = 0, lay = 0, curl = 0;
  while (!e.dead && t < 600) { p.x = 200; p.z = 200; p.vx = p.vz = 0; stDraw(1); legs(e); t++; }
  K.fire = false; stDraw(1);
  while (corpses.length && lay < 500) { stDraw(1); lay++; if (corpses.length) curl = Math.max(curl, e.rig.curl); }
  return sum({ dead: e.dead, lay, curl });`),
  v => fine(v) && v.dead && v.lay >= 356 && v.lay <= 361 && v.curl === 1);

// ---- a creature with no legs (a grub, a fly) gets the body frame alone ----
test('no legs: the body frame on a floor and a wall, in the air, dead', '?play&noe&god&at=300,0,215&look=0,-20&bugs=larva@300,0,195@walk=5;larva@310,0,195@yaw=40;larva@0,20,150@up=1,0,0@walk=4', `(() => {
  delete MODELS.larva;        // the grub has a model of its own now: without it, the rig calls below are the only ones in a frame
  const NO = Rig.legs([], { back: 1.8, bob: 0.05 }), out = { bad: 0, n: 0 };
  const look = e => { const rg = e === enemies[1] ? Rig.update(e) : Rig.update(e, NO); out.n++; for (let i = 0; i < 16; i++) if (!isFinite(rg.M[i])) out.bad++; };
  for (let j = 0; j < 120; j++) { stDraw(1); enemies.forEach(look); }
  const a = enemies[0], up = e => [e.rig.M[4], e.rig.M[5], e.rig.M[6]].map(v => +v.toFixed(2)).join();
  out.floor = up(a); out.wall = up(enemies[2]); out.speed = +a.rig.speed.toFixed(1); out.feet = a.rig.sp.n + enemies[1].rig.sp.n;
  a.ground = false; for (let j = 0; j < 10; j++) { stDraw(1); look(a); } out.air = a.rig.mode; a.ground = true;
  a.corpse = 0; for (let j = 0; j < 90; j++) { a.corpse += 1 / 60; look(a); }          // (dead as the game has it: seconds as a corpse)
  out.dead = a.rig.mode; out.back = +a.rig.M[5].toFixed(2); out.errors = ERRORS.length;
  return out;
})()`,
  v => !v.errors && !v.bad && v.floor === '0,1,0' && v.wall === '1,0,0' && v.speed > 15 && v.feet === 0 && v.air === 1 && v.dead === 2 && v.back === -1);

// ---- the paint ----
// The renderer does not clip what a texture's paint returns: a number over 1 comes out black. The page under test paints
// a single pixel, so the model file is run once more here with R.addTexture watched, and every pixel is painted.
test('the textures are painted inside 0..1, every pixel', '?play&noe', `
  var PAINTS = []; { const add0 = R.addTexture; R.addTexture = (paint, size) => { PAINTS.push([paint, size || 256]); return add0(paint, size); }; }
  ${fs.readFileSync(path.join(ROOT, 'js/models-insects.js'), 'utf8')}
  PAINTS.map(([paint, n]) => {
    let lo = 1, hi = 0, bad = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = paint(x / n, y / n, x, y), a = typeof c === 'number' ? [c] : c; for (let k = 0; k < a.length; k++) { if (!isFinite(a[k])) bad++; lo = Math.min(lo, a[k]); hi = Math.max(hi, a[k]); } }
    return { size: n, lo: +lo.toFixed(3), hi: +hi.toFixed(3), bad };
  })`,
  v => v.length >= 2 && v.every(t => !t.bad && t.lo >= 0 && t.hi <= 1));       // two when this was written (roach, ant); every insect since

done();
