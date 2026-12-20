// Tests for the insects made after the roach and the ant (js/models-insects.js): brute, spitter, fly, larva, moth and
// silverfish. Every kind in every state it can be in, drawn for some hundreds of frames; then the Campaign with them in it.
// Run:  node tools/test-insects.js          (the kit itself, the roach and the ant: tools/test-kit.js)
'use strict';
process.env.TBH_ONLY = 'rig,models-insects';
const fs = require('fs'), path = require('path');
const { test, boot, done, ROOT } = require('./harness');
const SRC = fs.readFileSync(path.join(ROOT, 'js/models-insects.js'), 'utf8');

// What every test below starts with. It counts every R.mesh call: numbers that are not real, calls flashed white by a hit
// (hot), glowing ones (the eyes, the spitter's charge), see-through ones (clear); for each bug the calls of its last
// frame (bug.calls), and for each kind the most in any frame. SPY, when set, is shown every call (CUR: the bug it is for).
// legs() looks at every leg of a bug: bones keep their length, a foot on the ground stays in reach of its hip and is drawn
// on its spot, nothing sinks into the surface.
const PRE = `
var N = { calls: 0, bad: 0, hot: 0, glow: 0, clear: 0 }, mesh0 = R.mesh, SPY = null, CUR = null;
R.mesh = (id, M, o) => {
  N.calls++;
  for (let i = 0; i < 16; i++) if (!isFinite(M[i])) N.bad++;
  if (!(o.alpha >= 0 && o.alpha <= 1) || !(o.gloss >= 0) || !(o.tint[0] >= 0)) N.bad++;
  if (o.tint[0] > 2) N.hot++;
  if (o.glow) N.glow++; else if (o.alpha < 1) N.clear++;
  if (SPY) SPY(id, M, o);
  mesh0(id, M, o);
};
var PER = {}, DREW = {};
for (const t in MODELS) { const d0 = MODELS[t].draw; PER[t] = DREW[t] = 0; MODELS[t].draw = b => { const c = N.calls; CUR = b; d0(b); CUR = null; b.calls = N.calls - c; if (b.calls) DREW[t]++; PER[t] = Math.max(PER[t], b.calls); }; }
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
// every matrix a frame draws is kept, to compare with the frame before: moved() is the biggest change in any number of
// them (huge if the frame drew a different number of pieces)
var POSE = { now: [], was: [], k: 0, n: -1 };
var watch = () => { SPY = (id, M) => { (POSE.now[POSE.k] || (POSE.now[POSE.k] = new Float64Array(16))).set(M); POSE.k++; }; };
var moved = () => {
  let d = POSE.k === POSE.n ? 0 : 1e9;
  if (!d) for (let i = 0; i < POSE.k; i++) for (let j = 0; j < 16; j++) d = Math.max(d, Math.abs(POSE.now[i][j] - POSE.was[i][j]));
  const t = POSE.was; POSE.was = POSE.now; POSE.now = t; POSE.n = POSE.k; POSE.k = 0;
  return d;
};
var sum = extra => Object.assign({ errors: ERRORS.length, bad: N.bad, broken: Object.keys(MODELS).filter(t => MODELS[t].broken).join(),
  len: +LEG.len.toFixed(4), stretch: +LEG.stretch.toFixed(3), off: +LEG.off.toFixed(4), sunk: +LEG.sunk.toFixed(3) }, extra);
`;
// the test's own code runs inside a function, so that its names cannot clash with the game's
const run = code => PRE + '(() => {' + code + '})()';
// The same, with every mesh kept (MESH[id]) so that a test can measure what is drawn: the page's own meshes were made
// before any test code ran, so the model file is run once more here, with R.addMesh watched.
const measured = code => 'var MESH = {}; { const add0 = R.addMesh; R.addMesh = m => { const id = add0(m); MESH[id] = m; return id; }; }\n' + SRC + '\n' + PRE + '(() => {' + code + '})()';
const fine = v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.stretch <= 1 && v.off < 1e-3;
// the player stands at `at` looking along `look`, with one or more bugs placed in front (see "?bugs=" in main.js)
const Q = (bugs, at = '300,0,250', look = '0,-5') => `?play&noe&god&at=${at}&look=${look}&bugs=${bugs}`;

// For each kind: the most and the fewest R.mesh calls one near bug may make (the most is with its eyes shining in the
// dark, and for the spitter with its charge glowing too); the circle it moves in (the silverfish and the grub slowly: at
// the usual 20 cm/s their steps are too quick to see a foot stand still); beyond `far` cm it is one cheap mesh; how long
// its corpse lies; after `quiet` seconds dead nothing of it moves any more. legs: it walks on Rig legs (ankle: how high
// its resting foot spot is, if not on the ground). fly: it flies, at this height here. big: it is looked at from further off. snap: the most its body may turn in one frame, radians (0.35
// unless said: the flyers and the silverfish whip round). fit: the most it may reach from its own spot standing
// [sideways, forwards, backwards], the most it may dip under the floor while it turns over in death, the most
// triangles near and far. (Antlers, feelers, wings and tail bristles reach beyond the box of DEFS; bodies do not.)
const KIND = {
  brute: { most: 26, least: 24, walk: '30', far: 420, corpse: 8, quiet: 4.6, legs: true, big: true, ankle: 0.7, fit: [11.2, 11.8, 10.8, 2.5, 3300, 520] },
  spitter: { most: 30, least: 26, walk: '18', far: 250, corpse: 6, quiet: 4.6, legs: true, big: true, fit: [5.2, 7.5, 5, 1.4, 2700, 450] },
  fly: { most: 12, least: 6, walk: '14', far: 170, corpse: 5, quiet: 3.1, fly: 14, snap: 0.75, fit: [2.6, 3, 3.1, 0.7, 1100, 400] },
  larva: { most: 14, least: 12, walk: '8@speed=8', far: 80, corpse: 5, quiet: 2.5, fit: [0.8, 2, 2, 0.7, 1000, 230] },
  moth: { most: 8, least: 6, walk: '16', far: 220, corpse: 6, quiet: 2.3, fly: 16, snap: 0.75, fit: [3.7, 2.6, 2.7, 1.4, 800, 330] },
  silverfish: { most: 15, least: 13, walk: '8@speed=6', far: 110, corpse: 5, quiet: 4.6, legs: true, snap: 0.75, fit: [2, 4, 4, 0.8, 820, 420] } };

for (const type in KIND) {
  const k = KIND[type], walk = '@walk=' + k.walk, flying = `${type}@300,${k.fly || 0},195${walk}`, away = Math.round(k.far * 1.25);

  test(type + (k.fly ? ': settled' : ': standing'), Q(type + '@300,0,195@yaw=90'), run(`
    stDraw(90); const e = enemies[0], g = e.rig.sp.n ? gait(e, 180) : (stDraw(181), null);
    return sum({ g, frames: 271, drew: DREW.${type}, per: PER.${type}, fl: e.rig.fl });`),
    v => fine(v) && v.drew === v.frames && v.per <= k.most && v.per >= k.least && v.sunk >= 0 && (!k.legs || (v.g.steps === 0 && v.g.still > 0.97)) && (!k.fly || v.fl === 0));

  if (k.legs) test(type + ': walking a circle on the floor', Q(type + '@300,0,195' + walk), run(`
    const e = enemies[0], g = gait(e, 300); return sum({ g, frames: 301, drew: DREW.${type}, per: PER.${type}, speed: +e.rig.speed.toFixed(1) });`),
    v => fine(v) && v.drew === v.frames && v.per <= k.most && v.g.plants >= 8 && v.g.steps >= 8 && v.g.still > 0.25 && v.g.still < 0.85 && v.sunk >= 0);

  // the grub has no legs: it gets along by squeezing. The longest any one piece of it is drawn, over the shortest.
  if (type === 'larva') test('larva: crawling a circle, a squeeze runs along it', Q('larva@300,0,195' + walk), run(`
    const e = enemies[0], lo = [], hi = []; let c = 0; stDraw(20);
    SPY = (id, M) => { const l = Math.hypot(M[8], M[9], M[10]); lo[c] = Math.min(lo[c] === undefined ? 9 : lo[c], l); hi[c] = Math.max(hi[c] || 0, l); c++; };
    for (let j = 0; j < 300; j++) { c = 0; stDraw(1); }
    SPY = null;
    return sum({ frames: 320, drew: DREW.larva, per: PER.larva, speed: +e.rig.speed.toFixed(1), squeeze: +Math.max(...lo.map((v, i) => hi[i] / v)).toFixed(2), clear: N.clear / 320 });`),
    v => fine(v) && v.drew === v.frames && v.per <= k.most && v.speed > 5 && v.squeeze > 1.3 && v.clear === 5);

  // A flyer has no stepping legs. beat: the most any one piece swings against the body (the wings). bank: how far its
  // right side is lifted (the circle turns left). nose: how far its nose is up. bob: the rise and fall of the body.
  if (k.fly) test(type + ': flying a circle: the wings beat, it banks into the turn and bobs', Q(flying), run(`
    const e = enemies[0], sw = {}; stDraw(30);
    SPY = (id, M) => {
      const B = e.rig.M, l = Math.hypot(M[0], M[1], M[2]) * e.rig.s, q = sw[id] || (sw[id] = [9, -9, 9, -9, 9, -9]);
      for (let c = 0; c < 3; c++) { const v = (M[0] * B[c * 4] + M[1] * B[c * 4 + 1] + M[2] * B[c * 4 + 2]) / l; q[c * 2] = Math.min(q[c * 2], v); q[c * 2 + 1] = Math.max(q[c * 2 + 1], v); }
    };
    let bank = 0, nose = 0, lo = 1e9, hi = -1e9, fl = 1, clear = 0;
    for (let j = 0; j < 300; j++) { N.clear = 0; stDraw(1); const M = e.rig.M, s = e.rig.s; bank += M[1] / s / 300; nose -= M[9] / s / 300; lo = Math.min(lo, M[13] - e.y); hi = Math.max(hi, M[13] - e.y); fl = Math.min(fl, e.rig.fl); clear = Math.max(clear, N.clear); }
    SPY = null;
    const beat = Math.max(...Object.keys(sw).map(id => Math.max(sw[id][1] - sw[id][0], sw[id][3] - sw[id][2], sw[id][5] - sw[id][4])));
    return sum({ frames: 330, drew: DREW.${type}, per: PER.${type}, fl, bank: +bank.toFixed(2), nose: +nose.toFixed(2), bob: +(hi - lo).toFixed(2), low: +lo.toFixed(2), beat: +beat.toFixed(2), clear, speed: +e.rig.speed.toFixed(1) });`),
    v => fine(v) && v.drew === v.frames && v.per <= k.most && v.fl === 1 && v.bank > 0.03 && v.bob > 0.15 && v.low > 0 && v.beat > 1.2 && (type === 'fly' ? v.nose < 0 && v.clear === 3 : v.nose > 0.15 && v.clear === 0));

  if (k.fly) test(type + ': takes off and climbs nose up, lands and folds its wings; coming out of a wall it hangs in the air', Q(type + '@300,0,195@yaw=90'), run(`
    stDraw(60); const e = enemies[0], sat = e.rig.fl, calm = e.calls;
    BRAINS.rise = b => { b.moving = true; b.y += 0.4; b.x += 0.2; }; e.brain = 'rise';
    let steps = 0, mono = true, was = 0;
    for (let j = 0; j < 40; j++) { stDraw(1); const fl = e.rig.fl; if (fl < was) mono = false; if (fl > 0 && fl < 1) steps++; was = fl; }
    const up = e.rig.fl, climb = e.rig.climb, nose = -e.rig.M[9] / e.rig.s, air = e.calls;
    BRAINS.sink = b => { b.y = Math.max(0, b.y - 0.4); b.moving = b.y > 0; }; e.brain = 'sink'; stDraw(90); const down = e.rig.fl, fell = e.y;
    e.brain = 'pose'; e.emerging = 0.5; stDraw(30); const hang = e.rig.fl; e.emerging = 0; stDraw(30);
    return sum({ sat, steps, mono, up, climb: +climb.toFixed(1), nose: +nose.toFixed(2), calm, air, down, fell, hang, rest: e.rig.fl });`),
    v => fine(v) && v.sat === 0 && v.steps >= 8 && v.steps <= 13 && v.mono && v.up === 1 && v.climb > 15 && v.nose > 0.1 && v.down === 0 && v.fell === 0 && v.hang === 1 && v.rest === 0 && v.air <= k.most && v.calm <= k.most);

  // on a wall and on a ceiling: walkers and the grub go round a circle on it, a flyer sits on it
  const [wy, wd, wp] = k.big ? [60, 70, 38] : [30, 40, 31], [cy, cz] = k.big ? [60, 195] : [30, 225], onIt = k.fly ? '' : walk;
  test(type + (k.fly ? ': settled on a wall' : ': on a wall'), Q(`${type}@0,${wy},150@up=1,0,0${onIt}`, wd + ',0,150', '-90,' + wp), run(`
    stDraw(1); const e = enemies[0], g = e.rig.sp.n ? gait(e, 300) : (stDraw(301), null);
    return sum({ g, frames: 302, drew: DREW.${type}, out: +(e.rig.M[4] / e.rig.s).toFixed(2), fl: e.rig.fl });`),
    v => fine(v) && v.drew === v.frames && v.out > 0.95 && v.sunk >= 0 && (!k.legs || (v.g.plants >= 8 && v.g.steps >= 8)) && (!k.fly || v.fl === 0));

  test(type + (k.fly ? ': settled on a ceiling' : ': on a ceiling'), Q(`${type}@300,${cy},${cz}@up=0,-1,0${onIt}`, '300,0,250', '0,43'), run(`
    stDraw(1); const e = enemies[0], g = e.rig.sp.n ? gait(e, 300) : (stDraw(301), null);
    return sum({ g, frames: 302, drew: DREW.${type}, down: +(e.rig.M[5] / e.rig.s).toFixed(2), fl: e.rig.fl });`),
    v => fine(v) && v.drew === v.frames && v.down < -0.95 && v.sunk >= 0 && (!k.legs || (v.g.plants >= 8 && v.g.steps >= 8)) && (!k.fly || v.fl === 0));

  // (a fly in the air far away is two calls: itself, and the blur of its wings)
  test(type + ': far away, one cheap mesh', Q(`${type}@${390 - away},${k.fly || 0},150${walk};${type}@${390 - away},0,170`, '390,0,150', '-90,-1'), run(`
    stDraw(120); return sum({ frames: 240, drew: DREW.${type}, per: PER.${type}, rigs: enemies.filter(e => e.rig).length });`),
    v => fine(v) && v.drew === v.frames && v.per === (type === 'fly' ? 2 : 1) && v.rigs === 0);

  test(type + ': just hit', Q(type + '@300,0,195@yaw=90'), run(`
    stDraw(60); const e = enemies[0], f0 = Array.from(e.rig.f), m0 = Array.from(e.rig.M);
    e.flash = 0.1; N.hot = 0; stDraw(1); const hot = N.hot, calls = e.calls, hit = e.rig.hit, jolt = Math.hypot(e.rig.M[12] - m0[12], e.rig.M[13] - m0[13], e.rig.M[14] - m0[14]);
    const feet = Math.max(0, ...f0.map((v, i) => i % 8 < 3 ? Math.abs(e.rig.f[i] - v) : 0));
    stDraw(20); legs(e); N.hot = 0; stDraw(1); return sum({ hot, calls, hit: +hit.toFixed(2), jolt: +jolt.toFixed(2), feet, after: N.hot });`),
    v => fine(v) && v.hot === v.calls && v.calls >= k.least && v.hit > 0.5 && v.jolt > 0.05 && v.feet === 0 && v.after === 0);

  test(type + ': eyes glint in the dark only, near and far', Q(`${type}@300,0,195@yaw=180;${type}@300,0,${250 - away}@yaw=180`), run(`
    stDraw(5); const lit = N.glow; lightAt = () => [0.1, 0.1, 0.1]; N.glow = 0; stDraw(1); return sum({ lit, dark: N.glow, per: PER.${type} });`),
    v => fine(v) && v.lit === 0 && v.dark === 4 && v.per <= k.most);

  // early: frames between 0.7 and 2 s dead in which something of it still moved. late: the same after `quiet`, until it
  // starts to shrivel. drop: the furthest it fell in one frame. fell: where it came to rest (the game lets a falling
  // corpse stop anywhere in the last 0.3 cm above a floor).
  test(type + (k.fly ? ': killed in the air it drops, lands on its back, twitches, lies still, is gone' : ': dies, turns over, twitches, lies still, is gone'), Q(k.fly ? flying : type + '@300,0,195@yaw=90'), run(`
    stDraw(40); const e = enemies[0]; watch(); stDraw(1); moved(); dmgEnemy(e, 99);
    let frames = 0, back = 0, small = 1, flashed = 0, glowing = 0, early = 0, late = 0, drop = 0, curl = 0;
    while (frames < 700) {
      N.hot = 0; const y = e.y; stDraw(1); if (!corpses.length) break; frames++; legs(e);
      const c = e.corpse, mv = moved();
      if (N.hot) { if (c < 0.11) flashed++; else glowing++; }                                     // white-hot from the killing hit, for a tenth of a second and no longer
      small = Math.min(small, e.rig.s); drop = Math.max(drop, y - e.y); curl = Math.max(curl, e.rig.curl);
      if (c > 0.9 && c < 1) back = e.rig.M[5] / e.rig.s;
      if (c > 0.7 && c < 2 && mv > 0.002) early++;
      if (c > ${k.quiet} && c < ${k.corpse - 0.45} && mv > 1e-4) late++;
    }
    return sum({ frames, back: +back.toFixed(2), small: +small.toFixed(2), flashed, glowing, early, late, fell: e.y, drop: +drop.toFixed(2), curl, left: corpses.length + enemies.length });`),
    v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.frames >= k.corpse * 60 - 2 && v.frames <= k.corpse * 60 + 1 && v.back < -0.95 && v.small < 0.2 && v.flashed >= 3 && v.glowing === 0
      && v.early >= 5 && v.late === 0 && v.fell >= 0 && v.fell < 0.31 && v.drop < 4 && v.curl === 1 && v.left === 0);

  const [kw, kc, kcam, kr] = k.big ? ['0,40,150', '40,50,150', '70,0,150', 12] : ['0,25,150', '40,30,150', '60,0,150', 6], round = k.fly ? '' : '@walk=' + kr;
  test(type + ': killed on a wall and on a ceiling, it drops and ends on its back on the floor', Q(`${type}@${kw}@up=1,0,0${round};${type}@${kc}@up=0,-1,0${round}`, kcam, '-90,20'), run(`
    stDraw(60); const es = enemies.slice(), fell = [], backs = [];
    for (const e of es) dmgEnemy(e, 99);
    const was = es.map(e => [e.rig.M[12], e.rig.M[13], e.rig.M[14]]);
    let jump = 0;
    for (let j = 0; j < 200; j++) { stDraw(1); es.forEach((e, i) => { legs(e); const M = e.rig.M, d = Math.hypot(M[12] - was[i][0], M[13] - was[i][1], M[14] - was[i][2]); jump = Math.max(jump, d); was[i] = [M[12], M[13], M[14]]; }); }
    es.forEach(e => { fell.push(e.y); backs.push(+(e.rig.M[5] / e.rig.s).toFixed(2)); });
    return sum({ jump: +jump.toFixed(2), fell, backs });`),
    v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.jump < 4 && v.fell.every(y => y >= 0 && y < 0.31) && v.backs.every(b => b < -0.95));

  test(type + ': a sudden about-turn and a floor that becomes a wall do not snap; a jump far away does', Q(type + '@300,0,195@yaw=0'), run(`
    stDraw(30); const e = enemies[0];
    const axis = c => { const M = e.rig.M, l = Math.hypot(M[c], M[c + 1], M[c + 2]); return [M[c] / l, M[c + 1] / l, M[c + 2] / l]; }, ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    let worst = 0;
    const go = n => { for (let j = 0; j < n; j++) { const f0 = axis(8), u0 = axis(4); stDraw(1); legs(e); worst = Math.max(worst, ang(f0, axis(8)), ang(u0, axis(4))); } };
    e.yaw = Math.PI; go(120); const turned = +ang(axis(8), [0, 0, -1]).toFixed(2);              // it now faces +z: the matrix's z column (the way its tail points) is -z
    e.up = [1, 0, 0]; e.fwd = [0, 1, 0]; go(90); const onWall = +axis(4)[0].toFixed(2), noseUp = +(-axis(8)[1]).toFixed(2);
    e.up = undefined; e.fwd = undefined; go(90);
    const m0 = Array.from(e.rig.M); e.z += 40; stDraw(1); legs(e); const followed = Math.hypot(e.rig.M[12] - m0[12], e.rig.M[14] - m0[14]);
    return sum({ worst: +worst.toFixed(2), turned, onWall, noseUp, followed: +followed.toFixed(1) });`),
    v => fine(v) && v.worst < (k.snap || 0.35) && v.turned < 0.12 && v.onWall > 0.98 && v.noseUp > 0.98 && v.followed > 35 && v.followed < 45);

  if (k.legs) test(type + ': turning on the spot, the feet step round', Q(type + '@300,0,195@yaw=0'), run(`
    stDraw(30); const e = enemies[0]; BRAINS.spin = b => { b.yaw += 2 / 60; }; e.brain = 'spin'; const g = gait(e, 240); return sum({ g });`),
    v => fine(v) && v.g.steps >= 3 && v.g.plants >= 3 && v.sunk >= 0);

  if (k.legs) test(type + ': in the air the legs let go, on landing they plant again', Q(type + '@300,0,195' + walk), run(`
    stDraw(60); const e = enemies[0], f = e.rig.f, hgt = () => Math.min(...[0, 1, 2, 3, 4, 5].map(i => f[i * 8 + 1] - e.y));
    e.ground = false; BRAINS.lift = b => { b.y += 0.5; b.moving = true; }; e.brain = 'lift'; for (let j = 0; j < 30; j++) { stDraw(1); legs(e); } const mode = e.rig.mode, up = +hgt().toFixed(2);
    e.ground = true; e.brain = 'pose'; e.hy = e.y; for (let j = 0; j < 30; j++) { stDraw(1); legs(e); } const g = gait(e, 120);
    return sum({ mode, up, down: +hgt().toFixed(2), g });`),
    v => fine(v) && v.mode === 1 && v.up > 0.1 && v.down >= 0 && v.down < 0.25 + (k.ankle || 0) && v.g.plants >= 3 && v.g.steps >= 3);

  test(type + ': drawn twice, or not at all, between steps of the game', Q(flying), run(`
    stDraw(30); const e = enemies[0], all = () => Array.from(e.rig.M).concat(Array.from(e.rig.f), [e.rig.fl, e.rig.climb, e.rig.wind, e.rig.kick].map(v => v || 0));
    const a = all(); draw(); const b = all(), same = a.every((v, i) => v === b[i]);
    for (let j = 0; j < 240; j++) { update(1 / 60); if (j % 3 === 0) update(1 / 60); if (j % 4) draw(); if (j % 5 === 0) draw(); legs(e); }
    return sum({ same });`),
    v => fine(v) && v.same && v.sunk >= 0);

  // a slow machine: the game steps 2, 3 or 6 times for each picture. Every foot must still keep near its resting spot
  // (how far ahead of it and behind it along the body, in steps), none dragged along behind at the end of its reach.
  if (k.legs) test(type + ': drawn only every 2nd, 3rd or 6th step of the game, no foot is dragged', Q(type + '@300,0,195' + walk), run(`
    stDraw(1); const e = enemies[0];
    let behind = 0, ahead = 0;
    for (const n of [2, 3, 6]) for (let j = 0; j < 240 / n; j++) {
      st(n - 1); stDraw(1); legs(e);
      const rg = e.rig, M = rg.M, sp = rg.sp;
      for (let i = 0; i < sp.n; i++) {
        const o = i * 8, along = (sp.foot[i * 3 + 2] - ((rg.f[o] - M[12]) * M[8] + (rg.f[o + 1] - M[13]) * M[9] + (rg.f[o + 2] - M[14]) * M[10]) / (rg.s * rg.s)) / sp.step;
        behind = Math.min(behind, along); ahead = Math.max(ahead, along);
      }
    }
    return sum({ behind: +behind.toFixed(2), ahead: +ahead.toFixed(2) });`),
    v => fine(v) && v.stretch < 0.9 && v.behind > -0.9 && v.ahead < 0.7 && v.sunk >= 0);

  // What is drawn, measured corner by corner: one stands (a flyer sits), one goes round, one is killed at the start, one
  // is far off. Each: the lowest and highest it reaches from its own feet, and how far out; the triangles of its
  // costliest frame.
  test(type + ': fills its box and no more, nothing under the floor, triangles in budget', Q(`${type}@300,0,200@yaw=0;${type}@300,${k.fly || 0},200${walk};${type}@300,0,205@yaw=0@dead;${type}@300,0,${250 - away}@yaw=0`), measured(`
    const es = enemies.slice(), acc = b => b.acc || (b.acc = { lo: 9, hi: -9, x: 0, front: 0, rear: 0, now: 0, tris: 0 });
    SPY = (id, M) => {
      const m = MESH[id], b = CUR; if (!m || !b) return;
      const a = acc(b); a.now += m.length / 24;
      for (let i = 0; i < m.length; i += 8) {
        const x = M[0] * m[i] + M[4] * m[i + 1] + M[8] * m[i + 2] + M[12] - b.x, y = M[1] * m[i] + M[5] * m[i + 1] + M[9] * m[i + 2] + M[13] - b.y, z = M[2] * m[i] + M[6] * m[i + 1] + M[10] * m[i + 2] + M[14] - b.z;
        if (y < a.lo) a.lo = y; if (y > a.hi) a.hi = y; if (Math.abs(x) > a.x) a.x = Math.abs(x); if (-z > a.front) a.front = -z; if (z > a.rear) a.rear = z;
      }
    };
    const out = e => { const a = acc(e); return [a.lo, a.hi, a.x, a.front, a.rear].map(v => +v.toFixed(2)).concat(a.tris); };
    const go = n => { for (let j = 0; j < n; j++) { stDraw(1); for (const e of es) if (e.acc) { e.acc.tris = Math.max(e.acc.tris, e.acc.now); e.acc.now = 0; } } };
    go(150); const dying = out(es[2]); es[2].acc = null; go(50);        // the dead one: while it turns over and folds up, then as it lies
    SPY = null;
    return sum({ box: [DEFS.${type}.r, DEFS.${type}.h], stands: out(es[0]), goes: out(es[1]), dying, lies: out(es[2]), far: out(es[3]) });`),
    v => {
      const [r, h] = v.box, [lo, hi, x, front, rear, tris] = v.stands, f = k.fit;
      // (a flyer in the air trails its legs under the spot it flies at; far away its legs trail even when it sits, out of sight in the floor)
      return fine(v) && lo > -0.06 && hi <= h * 1.05 && hi >= h * 0.45 && x <= f[0] && x >= r * 0.35 && front <= f[1] && rear <= f[2] && Math.max(2 * x, front + rear) >= r * 1.7 && tris <= f[4]
        && (k.fly ? v.goes[0] > -0.75 : v.goes[0] > -0.06) && v.goes[5] <= f[4] && v.dying[0] > -f[3] && v.lies[0] > -0.06 && v.lies[1] <= h * 1.05 && v.far[5] <= f[5] && (type === 'fly' || v.far[0] > -0.06);
    });
}

// ---- the spitter's wind-up, both ways a bug can be told to spit ----
// peak: the furthest it wound up; lifted: how high its front feet were then; nose: how far its nose was up; glow: the
// charge and its haze; kicks: spits it was thrown forward by; rest, feet, planted: a second after a spit it is down again.
test('spitter, the original thinking: it rears as bug.cd runs out, front feet up, the charge glowing; spits; comes down', '?play&noe&god&at=300,0,250&look=0,-5', run(`
  const e = spawn('spitter', 300, 0, 190, { aware: true }); e.cd = 1.5; stDraw(2);      // (it knows he is there already: js/bugs.js would keep it quiet in the level's first seconds)
  const f = e.rig.f, front = () => Math.min(f[1], f[9]) - e.y;
  let peak = 0, lifted = 0, nose = 0, glow = 0, most = 0, spat = 0, kicks = 0, rest = 0, feet = 0, planted = true;
  for (let j = 0; j < 330; j++) {
    const cd = e.cd; N.glow = 0; stDraw(1); legs(e);
    const rg = e.rig;
    if (e.cd > cd) { spat++; if (rg.kick > 0.9) kicks++; }
    if (rg.wind > peak) { peak = rg.wind; lifted = front(); nose = -rg.M[9] / rg.s; }
    glow = Math.max(glow, N.glow); most = Math.max(most, e.calls);
    if (spat && e.cd > 1.1 && e.cd < 1.25) { rest = Math.max(rest, rg.wind); feet = Math.max(feet, front()); planted = planted && f[6] >= 1 && f[14] >= 1; }
  }
  return sum({ spat, kicks, peak: +peak.toFixed(2), lifted: +lifted.toFixed(2), nose: +nose.toFixed(2), glow, most, rest: +rest.toFixed(3), feet: +feet.toFixed(2), planted });`),
  v => fine(v) && v.spat === 2 && v.kicks === 2 && v.peak > 0.95 && v.lifted > 1 && v.nose > 0.3 && v.glow === 2 && v.most <= KIND.spitter.most && v.rest < 0.05 && v.feet < 0.2 && v.planted && v.sunk >= 0);

test('spitter with a brain: bug.aim winds it up the same way, and letting go throws it forward', Q('spitter@300,0,195@yaw=180'), run(`
  stDraw(30); const e = enemies[0], f = e.rig.f, front = () => Math.min(f[1], f[9]) - e.y;
  BRAINS.wind = b => { b.moving = false; b.aim = Math.min(1, (b.aim || 0) + 1 / 42); }; e.brain = 'wind';
  let glow = 0; for (let j = 0; j < 60; j++) { N.glow = 0; stDraw(1); legs(e); glow = Math.max(glow, N.glow); }
  const wind = e.rig.wind, lifted = front(), nose = -e.rig.M[9] / e.rig.s, calls = e.calls;
  e.brain = 'pose'; e.aim = 0; stDraw(1); legs(e); const kick = e.rig.kick;
  for (let j = 0; j < 60; j++) { stDraw(1); legs(e); }
  return sum({ wind: +wind.toFixed(2), lifted: +lifted.toFixed(2), nose: +nose.toFixed(2), glow, calls, kick: +kick.toFixed(2), rest: +e.rig.wind.toFixed(3), feet: +front().toFixed(2), planted: f[6] >= 1 && f[14] >= 1 });`),
  v => fine(v) && v.wind > 0.95 && v.lifted > 1 && v.nose > 0.3 && v.glow === 2 && v.calls <= KIND.spitter.most && v.kick > 0.9 && v.rest < 0.05 && v.feet < 0.2 && v.planted && v.sunk >= 0);

// ---- rough handling: whatever a brain does to a bug, the numbers stay real and the bones keep their length ----
const TYPES = Object.keys(KIND);
test('rough handling: sudden turns, jumps, surfaces, air, wind-ups, hits, deaths, slow and skipped frames',
  Q(TYPES.map((t, i) => `${t}@${280 + i * 8},${KIND[t].fly || 0},195@walk=${KIND[t].walk};${t}@${284 + i * 8},0,${210 + i % 2 * 8}@yaw=0`).join(';')), run(`
  const es = enemies.slice(), rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
  const ups = [undefined, [0, 1, 0], [1, 0, 0], [0, -1, 0], [0, 0, 1], [0.6, 0.8, 0], [0, 2, 0], [0, 0, 0], [-1, 0, 0]], fws = [undefined, [0, 0, -1], [0, 1, 0], [1, 0, 0], [0, 0, 0], [0.3, 0.3, 0.3]];
  let far = 0, n = 0, killed = 0;
  for (let j = 0; j < 1500; j++) {
    for (const e of es) {
      if (e.dead) continue;
      const q = rnd();
      if (q < 0.02) e.yaw = rnd() * 20 - 10;
      else if (q < 0.04) { e.up = pick(ups); e.fwd = e.up ? pick(fws) : undefined; }
      else if (q < 0.06) { const d = pick([0.5, 3, 9, 30, 200]); e.x += (rnd() - 0.5) * d; e.y += (rnd() - 0.5) * d; e.z += (rnd() - 0.5) * d; e.hx = e.x; e.hy = e.y; e.hz = e.z; }
      else if (q < 0.08) e.ground = pick([true, false, undefined]);
      else if (q < 0.09) e.leap = pick([0, 0.3]);
      else if (q < 0.1) e.flash = 0.1;
      else if (q < 0.11) e.walk = pick([0, 3, 15]);
      else if (q < 0.115) e.speed = pick([5, 20, 60, 150]);
      else if (q < 0.125) e.aim = pick([0, 0.3, 1, undefined]);
      else if (q < 0.13) e.emerging = pick([0, 0.5, undefined]);
      else if (q < 0.135) e.cd = pick([-1, 0, 0.4, 3, undefined]);
      else if (q < 0.136 && j > 500) { dmgEnemy(e, 999); killed++; }
      // one that has strayed out of sight is put back in front of the player (one more jump from far away)
      if (Math.hypot(e.x - 300, e.z - 205) > 45 || Math.abs(e.y - 8) > 22) { e.x = 280 + rnd() * 40; e.y = rnd() < 0.5 ? 0 : 10; e.z = 195 + rnd() * 20; e.hx = e.x; e.hy = e.y; e.hz = e.z; }
    }
    const steps = pick([0, 1, 1, 1, 2, 3, 6, 9]);
    for (let s = 0; s < steps; s++) update(1 / 60);
    if (rnd() < 0.9) draw();
    for (const e of es) if (e.rig) {
      legs(e); n++;
      for (let i = 0; i < e.rig.sp.n; i++) {                       // drawn feet never further from the body than its legs are long
        const JT = Rig.leg(e.rig, i); for (let c = 0; c < 9; c++) if (!isFinite(JT[c])) N.bad++;
        far = Math.max(far, Math.hypot(JT[6] - JT[0], JT[7] - JT[1], JT[8] - JT[2]) / ((e.rig.sp.a[i] + e.rig.sp.b[i]) * e.rig.s));
      }
    }
  }
  return { errors: ERRORS.length, bad: N.bad, broken: Object.keys(MODELS).filter(t => MODELS[t].broken).join(), len: +LEG.len.toFixed(4), far: +far.toFixed(3), n, killed, drew: DREW };`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.far <= 1 && v.n > 6000 && v.killed >= 2 && TYPES.every(t => v.drew[t] > 1000));

const TWICE = Q('brute@285,0,200@walk=12;spitter@312,0,205@walk=10;fly@300,12,215@walk=8;larva@296,0,222@walk=5;moth@306,14,218@walk=9;silverfish@303,0,226@walk=6'),
  POSES = `stDraw(150); enemies.map(e => Array.from(e.rig.M).concat(Array.from(e.rig.f), [e.rig.fl, e.rig.climb, e.rig.wind].map(v => v || 0)).map(v => +v.toFixed(4)).join())`;
test('the same game twice gives the same poses', TWICE, POSES, v => { const w = boot(TWICE).run(POSES); return v.length === 6 && v.every((s, i) => s === w[i]); });

test('sixty of them at once, standing and moving, near and far', Q(Array.from({ length: 60 }, (_, i) => {
  const t = TYPES[i % 6], going = (i / 6 | 0) % 2;
  return `${t}@${200 + i % 10 * 20},${going && KIND[t].fly ? KIND[t].fly : 0},${40 + (i / 10 | 0) * 35}@${going ? 'walk=' + (6 + i % 5) : 'yaw=' + i * 37}`;
}).join(';'), '300,0,290', '0,-8'), run(`
  const t0 = Date.now(); for (let j = 0; j < 120; j++) { stDraw(1); if (j % 20 === 0) enemies.forEach(legs); }
  return sum({ calls: Math.round(N.calls / 120), ms: +((Date.now() - t0) / 120).toFixed(2), per: PER, drew: DREW });`),
  v => fine(v) && v.calls > 60 && v.calls < 700 && TYPES.every(t => v.per[t] <= KIND[t].most && v.drew[t] === 1200));

// ---- the Campaign's own bugs, thinking as they always did ----
// 600 frames from two places in the room; then the player is put 30 cm in front of one bug of each kind in turn and
// kept there for two seconds (near: the frames in which that bug was drawn in full).
const CAMPAIGN = ['brute', 'spitter', 'fly', 'larva'];
test('the Campaign: 1080 drawn frames, each of its kinds seen close up', '?mode=campaign&god&at=200,0,190', run(`
  deg(0, -8); for (let j = 0; j < 300; j++) { stDraw(1); enemies.forEach(legs); }
  p.x = 350; p.y = 0; p.z = 235; p.vx = p.vy = p.vz = 0; deg(90, -5); for (let j = 0; j < 300; j++) { stDraw(1); enemies.forEach(legs); }
  const near = {}, most = {}, count = {};
  for (const t of ${JSON.stringify(CAMPAIGN)}) {
    const e = enemies.find(q => q.type === t); count[t] = enemies.filter(q => q.type === t).length; near[t] = 0; PER[t] = 0;
    if (!e) continue;
    for (let j = 0; j < 120; j++) {
      // (from the first side with a clear look at it: one in a corner behind the bin is looked at from the open side, not from inside the bin)
      const side = [[0, 30], [30, 0], [-30, 0], [0, -30]].find(([dx, dz]) => !raycast(e.x, e.y + 3, e.z, dx / 30, 0, dz / 30, 32)) || [0, 30];
      p.x = e.x + side[0]; p.y = e.y; p.z = e.z + side[1]; p.vx = p.vy = p.vz = 0; deg(0, -5); p.yaw = Math.atan2(-side[0], side[1]); e.calls = 0; stDraw(1); enemies.forEach(legs);
      if (e.rig && e.calls > 2) near[t]++;
    }
    most[t] = PER[t];
  }
  return sum({ count, near, most, drew: DREW, walked: enemies.filter(e => e.rig && e.rig.sp.n).length, spits: spits.length });`),
  v => fine(v) && CAMPAIGN.every(t => v.count[t] > 0 && v.near[t] >= 100 && v.most[t] >= KIND[t].least && v.most[t] <= KIND[t].most && v.drew[t] >= 120));

test('the Campaign: one of each of its kinds is killed, lies on its back, and is gone', '?mode=campaign&all&god&at=200,0,200&look=0,-10', run(`
  enemies.length = 0; const k = { aware: true, mad: true };      // (each after him from the start, as the Campaign's bugs all were before js/bugs.js's LEGACY)
  const es = [spawn('brute', 180, 0, 150, { ...k }), spawn('spitter', 205, 0, 155, { ...k }), spawn('fly', 222, 12, 160, { ...k }), spawn('larva', 212, 0, 172, { ...k })];
  for (let j = 0; j < 90; j++) { p.x = 200; p.y = 0; p.z = 200; p.vx = p.vy = p.vz = 0; stDraw(1); es.forEach(legs); }
  const rigs = es.filter(e => e.rig).length; for (const e of es) dmgEnemy(e, 999);
  stDraw(1);
  const backs = es.map(() => 0); let lay = 0;
  while (corpses.length && lay < 600) { p.x = 200; p.y = 0; p.z = 200; p.vx = p.vy = p.vz = 0; stDraw(1); lay++; es.forEach((e, i) => { legs(e); if (e.rig && e.corpse > 1 && e.corpse < 1.1) backs[i] = +(e.rig.M[5] / e.rig.s).toFixed(2); }); }
  return sum({ rigs, lay, backs, fell: es.map(e => +e.y.toFixed(1)), left: corpses.length });`),
  v => v.errors === 0 && v.bad === 0 && !v.broken && v.len < 1e-3 && v.rigs === 4 && v.lay >= 478 && v.lay <= 481 && v.backs.every(b => b < -0.95) && v.left === 0);

// ---- the paint ----
// The renderer does not clip what a texture's paint returns: a number over 1 comes out black. The page under test paints
// a single pixel, so the model file is run once more here with R.addTexture watched, and every pixel is painted.
test('all nine textures (the camel cricket too) are painted inside 0..1, every pixel', '?play&noe', `
  var PAINTS = []; { const add0 = R.addTexture; R.addTexture = (paint, size) => { PAINTS.push([paint, size || 256]); return add0(paint, size); }; }
  ${SRC}
  PAINTS.map(([paint, n]) => {
    let lo = 1, hi = 0, bad = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = paint(x / n, y / n, x, y), a = typeof c === 'number' ? [c] : c; if (!a) { bad++; continue; } for (let i = 0; i < a.length; i++) { if (!isFinite(a[i])) bad++; lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i]); } }
    return { size: n, lo: +lo.toFixed(3), hi: +hi.toFixed(3), bad };
  })`,
  v => v.length === 9 && v.every(t => !t.bad && t.lo >= 0 && t.hi <= 1));

done();
