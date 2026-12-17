// Tests for Buck Fuggs's kit C: the Bug Bomb (js/bugbomb.js), the Bouncy Ball (js/ball.js), the Magnifying Glass
// (js/glass.js) and their models (js/models-kit-c.js).
// Run:  node tools/test-kit-c.js          (TBH_SEED=n: the same tests with other random numbers; KITC_ONLY=words: only those tests)
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,kills,ammo,rig,models-,nav,ai,huddles,bugbomb,ball,glass';
const { test, done } = require('./harness');
const OPT = process.env.TBH_SEED ? { seed: +process.env.TBH_SEED } : undefined;
const FIND = '?mode=hunt&noe&god', ALL = '?mode=hunt&noe&god&all', KINGDOM = '?mode=hunt&level=kingdom&noe&god&all';

// helpers that run inside the page, in front of each test's own code
const PRE = `
var at = (x, y, z, yaw, pitch) => { enemies.length = 0; corpses.length = 0; p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; deg(yaw || 0, pitch || 0); st(2); };
var still = (type, x, y, z) => { const s = Nav.nearest(x, y, z, 20, Nav.sizeOf({ type })); return spawn(type, s.x, s.y, s.z, { brain: 'pose', yaw: 0 }); };
var own = (type, x, y, z, r) => { const s = Nav.nearest(x, y, z, r || 6, Nav.sizeOf({ type })); return s && AI.spawn(type, s.x, s.y, s.z); };
var aimAt = q => { const m = q.type ? mid(q) : q, dx = m[0] - p.x, dy = m[1] - (p.y + EYE), dz = m[2] - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
var hold = k => { if (!p.weapons.includes(k)) p.weapons.push(k); p.wi = p.weapons.indexOf(k); };
var click = () => { K.fire = true; st(1); K.fire = false; };
var heard = []; on('noise', (x, y, z, l) => heard.push({ x, y, z, l }));
var dry = 0; on('dry', () => dry++);
// the bedroom (the can thrown at his feet from its middle) and what the fog is doing
var BED = [0, 0, 0, 393, 240, 213];
var bedBomb = () => { at(200, 0, 150, 0, -50); hold('bomb'); click(); return BugBomb.bombs[BugBomb.bombs.length - 1]; };
var cubes = c => c.cells.map(q => [c.cx + (q % c.N - c.K) * 20, c.cy + ((q / c.N | 0) % c.N - c.K) * 20, c.cz + ((q / (c.N * c.N) | 0) - c.K) * 20]);
var until = (f, most) => { let n = 0; while (!f() && n++ < most) st(1); return n; };
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;
const T = (name, query, body, ok) => (!process.env.KITC_ONLY || name.includes(process.env.KITC_ONLY)) && test(name, query, run(body), ok, OPT);      // (KITC_ONLY=words: only the tests named so)

// ================= dealt =================
T('a Hunt with everything handed out (?all): the bug bomb and the bouncy ball, full; no magnifying glass in the house (no sun in it)', ALL, `
  return { w: p.weapons.slice(), bomb: p.ammo.bomb, ball: p.ammo.ball, max: [Ammo.tune.guns.bomb.max, Ammo.tune.guns.ball.max], here: WEAPONS.glass.here(), err: ERRORS };`,
  v => clean(v) && v.w.includes('bomb') && v.w.includes('ball') && !v.w.includes('glass') && v.bomb === v.max[0] && v.ball === v.max[1] && v.here === false);

T('a Hunt in the bungalow where the guns are found: the bomb and the ball lie at places of the house, game after game; the glass never', FIND, `
  const n = { bomb: 0, ball: 0, glass: 0 }, places = new Set();
  for (let i = 0; i < 6; i++) {
    reset();
    for (const k in n) { const f = pickups.find(q => q.kind === k && q.find && !q.taken); if (f) { n[k]++; places.add(k + Math.round(f.x) + ',' + Math.round(f.z)); if (!L.finds.some(s => s.x === f.x && s.z === f.z)) n.off = 1; } }
  }
  return { n, places: places.size, w: p.weapons.join(), err: ERRORS };`,
  v => clean(v) && v.n.bomb === 6 && v.n.ball === 6 && v.n.glass === 0 && !v.n.off && v.places >= 4 && v.w === 'hands');

T('the glass is dealt only where the level has a sun: the Roach Kingdom hands it out', KINGDOM, `
  return { w: p.weapons.slice(), here: WEAPONS.glass.here(), suns: (L.lights || []).filter(l => l.type === 'sun').length, err: ERRORS };`,
  v => clean(v) && v.w.includes('glass') && v.here === true && v.suns > 0);

T('the garage has a sun too: the glass is some use there', '?mode=hunt&level=garage&noe&god&all', `
  return { w: p.weapons.slice(), here: WEAPONS.glass.here(), err: ERRORS };`,
  v => clean(v) && v.here === true && v.w.includes('glass'));

// ================= the bug bomb =================
T('the bug bomb: thrown down it lands at his feet; after its fuse it hisses and fogs the bedroom, walls and doors ajar bounding it; it lasts, thins and is gone; he only coughs', '?mode=hunt&noe&all', `
  const b = bedBomb(), a1 = p.ammo.bomb, hp0 = p.hp, P = BugBomb.tune;
  until(() => b.phase !== 'fly', 120);
  const landed = { phase: b.phase, d: Math.hypot(b.x - 200, b.z - 150), y: b.y };
  const tFog = until(() => b.phase === 'fog', 300) / 60;
  let choke = 0, frames = 0; heard.length = 0;
  const tFull = until(() => { if (BugBomb.choking) choke++; frames++; return b.cloud.done; }, 60 * 20) / 60;
  const c = b.cloud, cs = cubes(c), out = cs.filter(m => m[0] < BED[0] || m[0] > BED[3] || m[1] < BED[1] || m[1] > BED[4] || m[2] < BED[2] || m[2] > BED[5]).length;
  until(() => b.phase === 'fade', 60 * 25); const tLast = c.t;
  until(() => !BugBomb.bombs.length, 60 * 5);
  const coughs = heard.filter(h => Math.abs(h.l - P.coughNoise) < 1e-6 && Math.hypot(h.x - p.x, h.z - p.z) < 1).length;
  return { a1, landed, tFog: +tFog.toFixed(2), tFull: +tFull.toFixed(2), cells: c.cells.length, out, exits: c.exits.length, tLast: +tLast.toFixed(1), choke: +(choke / frames).toFixed(2),
    coughs, gone: BugBomb.clouds.length + BugBomb.bombs.length, chokeAfter: BugBomb.choking, hurt: hp0 - p.hp, err: ERRORS };`,
  v => clean(v) && v.a1 === 3 && v.landed.phase === 'fuse' && v.landed.d < 15 && v.landed.y < 2 && Math.abs(v.tFog - 1.5) < 0.1 && v.tFull > 3 && v.tFull < 12
    && v.cells > 1000 && v.out === 0 && v.exits > 0 && Math.abs(v.tLast - 20) < 0.1 && v.choke > 0.9 && v.coughs >= 2 && v.gone === 0 && !v.chokeAfter && v.hurt === 0);

T('the bug bomb: a small bug held in the fog dies of it, a big one is weakened, a nest loses a little', ALL, `
  const b = bedBomb(); p.x = 700; p.z = 450; st(1);
  // (on open floor: under the bed on the west side and by the furniture the fog does not get in)
  const r = still('roach', 120, 0, 120), br = still('brute', 280, 0, 100), n = DEFS.nest && still('nest', 150, 0, 100);
  const h0 = [r.hp, br.hp, n ? n.hp : 0];
  until(() => !BugBomb.bombs.length, 60 * 30);
  return { roach: r.dead, brute: { dead: br.dead, lost: +(h0[1] - br.hp).toFixed(2) }, nest: n ? { dead: n.dead, lost: +(h0[2] - n.hp).toFixed(2) } : null, err: ERRORS };`,
  v => clean(v) && v.roach === true && !v.brute.dead && v.brute.lost > 5 && v.brute.lost < 9 && (!v.nest || (!v.nest.dead && v.nest.lost > 2 && v.nest.lost < v.brute.lost * 0.7)));

T('the bug bomb: bugs in the fog run for the way out (the fogged brain), and go back to their own ways after', ALL, `
  const b = bedBomb(); p.x = 700; p.z = 450; st(1);
  const bs = [own('roach', 140, 0, 60, 20), own('roach', 300, 0, 120, 20), own('spider', 170, 0, 80, 20), AI.spawn('fly', 250, 80, 120)].filter(Boolean);
  // (a bug of its own may run off before the fog gets to it: each one that was in it a second or more ran)
  const fled = bs.map(() => false), inFog = bs.map(() => 0);
  until(() => {
    const c = BugBomb.clouds[0];
    bs.forEach((e, i) => { if (e.brain === 'fogged' && e.fog.mode === 'flee') fled[i] = true; if (c && !e.dead && BugBomb.where(c, ...mid(e)) === 1) inFog[i]++; });
    return !BugBomb.bombs.length;
  }, 60 * 30);
  st(2);
  return { n: bs.length, fled, inFog, left: bs.filter(e => !e.dead && e.brain === 'fogged').length, own: bs.filter(e => !e.dead).every(e => e.brain === AI.brainFor(e.type) || e.brain === e.brain0), err: ERRORS };`,
  v => clean(v) && v.n === 4 && v.fled.every((f, i) => f || v.inFog[i] < 60) && v.fled.filter(Boolean).length >= 2 && v.left === 0 && v.own);

T('the bug bomb: once the fog is full, bugs hidden near it come out (in the wall behind an outlet, in the duct under a floor register)', ALL, `
  const b = bedBomb(); p.x = 330; p.z = 250; st(1);
  const wall = own('roach', 400, 30, 185), duct = own('roach', 140, -10, 192, 8);
  const ok0 = wall && duct && wall.x > 395 && duct.y < -5;
  const seen = { wall: [false, false], duct: [false, false] };
  until(() => {
    if (wall.fog && wall.fog.mode === 'emerge') seen.wall[0] = true;
    if (duct.fog && duct.fog.mode === 'emerge') seen.duct[0] = true;
    if (seen.wall[0] && (wall.x < 393 || wall.dead)) seen.wall[1] = true;
    if (seen.duct[0] && (duct.y > -1 || duct.dead)) seen.duct[1] = true;
    return !BugBomb.bombs.length || (seen.wall[1] && seen.duct[1]);
  }, 60 * 30);
  return { ok0, seen, err: ERRORS };`,
  v => clean(v) && v.ok0 && v.seen.wall.every(Boolean) && v.seen.duct.every(Boolean));

T('the bug bomb: a huddle by the fog bursts out; in a Hunt the vents in the fog send out a few small bugs, once', ALL + '&huddles=all', `
  p.x = 700; p.y = 0; p.z = 450; st(2);
  const hd = Huddles.list.find(h => h.h.pocket[0] > 120 && h.h.pocket[3] < 260 && h.h.pocket[5] < 213);
  const before = new Set(enemies);
  BugBomb.toss({ ex: 220, ey: 30, ez: 120, look: [0, -1, 0], Rx: 1, Rz: 0 });
  until(() => !BugBomb.bombs.length, 60 * 30);
  const nw = enemies.filter(e => !before.has(e));
  return { hd: !!hd, woke: hd && hd.awake, n: nw.length, kinds: nw.every(e => BugBomb.tune.kinds.includes(e.type)),
    near: nw.every(e => Math.hypot(e.x - 220, e.z - 120) < BugBomb.tune.radius + BugBomb.tune.vent + 60), err: ERRORS };`,
  v => clean(v) && v.hd && v.woke === 'fog' && v.n >= 2 && v.n <= 6 && v.kinds && v.near);

T('the bug bomb: each throw takes one; with none left, fire only clicks dry', ALL, `
  at(576, 0, 252, -90, -30); hold('bomb'); p.ammo.bomb = 1;
  click(); const one = { n: BugBomb.bombs.length, left: p.ammo.bomb };
  st(90); click(); st(2);
  return { one, n: BugBomb.bombs.length, left: p.ammo.bomb, dry, err: ERRORS };`,
  v => clean(v) && v.one.n === 1 && v.one.left === 0 && v.n === 1 && v.left === 0 && v.dry >= 1);

// ================= the bouncy ball =================
T('the bouncy ball: thrown fast along his look down the hall, it bounces on and on, slower each time, and lies still on the floor as a ball to pick up; each bounce a noise', ALL, `
  at(576, 0, 252, -90, 0); hold('ball'); heard.length = 0;
  click(); const b = Ball.balls[0], a1 = p.ammo.ball, v0 = Math.hypot(b.vx, b.vy, b.vz), x0 = b.x;
  let worse = 0, n = 0, most = 0;
  until(() => {
    const before = Math.hypot(b.vx, b.vy, b.vz), n0 = b.n; st(1);
    if (b.n > n0) { n += b.n - n0; if (Math.hypot(b.vx, b.vy, b.vz) > before + 3) worse++; }
    most = Math.max(most, x0 - b.x);
    return !Ball.balls.length;
  }, 60 * 20);
  const k = pickups.find(q => q.kind === 'ball-loose' && !q.taken), floor = k && raycast(k.x, k.y, k.z, 0, -1, 0, 5);
  return { a1, v0: Math.round(v0), n, worse, most: Math.round(most), lies: !!k, on: floor && +floor.t.toFixed(2), noise: heard.length, loud: heard.every(h => h.l >= 0.12 && h.l <= 0.35), err: ERRORS };`,
  v => clean(v) && v.a1 === 4 && v.v0 >= 280 && v.n >= 5 && v.worse === 0 && v.most > 150 && v.lies && v.on > 0.5 && v.on < 0.9 && v.noise >= 2 && v.loud);

T('the bouncy ball: a bank shot glances off the wall as off a mirror (a little steeper: it keeps more speed along the wall than into it)', ALL, `
  at(576, 0, 252, -135, 0); hold('ball'); click();
  const b = Ball.balls[0], v0 = [b.vx, b.vz];
  until(() => b.n > 0, 60);
  return { v0: v0.map(Math.round), v1: [b.vx, b.vz].map(Math.round), z: Math.round(b.z), err: ERRORS };`,
  v => clean(v) && v.v0[0] < 0 && v.v0[1] > 0 && v.v1[0] < 0 && v.v1[1] < 0 && Math.abs(Math.abs(v.v1[0] / v.v1[1]) - Math.abs(v.v0[0] / v.v0[1])) < 0.4 && v.z > 280);

T('the bouncy ball: a bug it meets is hit, harder the faster it goes, and it bounces off', ALL, `
  at(576, 0, 252, -90, 0); heard.length = 0;
  const r = still('roach', 520, 0, 252), lift = Ball.tune.lift;
  // thrown straight at the bug's middle from a few cm east of it, level (his look tipped down by the ball's own lift), at this speed
  const throwAt = (e, from, speed) => { const m = mid(e); const b = Ball.toss({ ex: m[0] + from, ey: m[1] + 0.5, ez: m[2], look: [-1, -lift, 0], Rx: 0, Rz: 0 }); const s = speed / Math.hypot(b.vx, b.vy, b.vz); b.vx *= s; b.vy *= s; b.vz *= s; return b; };
  const h0 = r.hp, b = throwAt(r, 12, 300); until(() => b.hits > 0, 30);
  const fast = { lost: +(h0 - r.hp).toFixed(2), hits: b.hits, back: b.vx > 0, noise: heard.length };
  const br = still('brute', 470, 0, 250), h1 = br.hp, b2 = throwAt(br, 14, 60); until(() => b2.hits > 0, 40);
  return { fast, slow: { lost: +(h1 - br.hp).toFixed(2), hits: b2.hits }, err: ERRORS };`,
  v => clean(v) && v.fast.hits >= 1 && v.fast.lost > 2.5 && v.fast.lost <= 3.01 && v.fast.back && v.fast.noise >= 1 && v.slow.hits >= 1 && v.slow.lost >= 0.6 && v.slow.lost < 1.2);

T('the bouncy ball: lying, walked onto, it is one more ball; full up, it stays lying; with none left, fire clicks dry', ALL, `
  at(576, 0, 252, -90, 0); hold('ball'); p.ammo.ball = 2;
  const k = Ball.lie({ x: 540, y: 0.7, z: 252, yaw: 0, spin: 0 }); p.x = 540; st(3);
  const took = { taken: k.taken, n: p.ammo.ball };
  p.ammo.ball = Ammo.tune.guns.ball.max; const k2 = Ball.lie({ x: 510, y: 0.7, z: 252, yaw: 0, spin: 0 }); p.x = 510; st(3);
  const full = { taken: k2.taken, n: p.ammo.ball };
  p.x = 576; st(2); p.ammo.ball = 1; click(); const one = { n: Ball.balls.length, left: p.ammo.ball };
  st(60); click(); st(2);
  return { took, full, one, n: Ball.balls.length + pickups.filter(q => q.kind === 'ball-loose' && !q.taken && q !== k2).length, dry, err: ERRORS };`,
  v => clean(v) && v.took.taken && v.took.n === 3 && !v.full.taken && v.full.n === 5 && v.one.n === 1 && v.one.left === 0 && v.n === 1 && v.dry >= 1);

// ================= the magnifying glass =================
T('the magnifying glass, in the Roach Kingdom: on a bug in the sunbeam, a small one burns dead in about two seconds, a big one steadily; in the shade only a faint dot', KINGDOM, `
  const KC = { hot: 0, dim: 0 }, s0 = KitC.spot; KitC.spot = (x, y, z, s, hot) => { KC[hot > 0.05 ? 'hot' : 'dim']++; s0(x, y, z, s, hot); };
  at(249, 0, 320, 0, 0); hold('glass');
  const r = still('roach', 249, 0, 250); aimAt(r); st(1);
  const sun = Glass.sunAt(...mid(r)); K.fire = true;
  const t = until(() => { draw(); return r.dead; }, 60 * 5) / 60; K.fire = false; st(10);
  const br = still('brute', 249, 0, 250); aimAt(br); st(1); const h0 = br.hp; K.fire = true;
  for (let i = 0; i < 120; i++) st(1); K.fire = false; const lost = h0 - br.hp; st(10);
  // the shade: south of the beam
  at(249, 0, 380, 0, 0); const sh2 = still('roach', 249, 0, 345); hold('glass'); aimAt(sh2); st(1);
  const sunS = Glass.sunAt(...mid(sh2)); K.fire = true; const hs = sh2.hp, d0 = KC.dim;
  for (let i = 0; i < 120; i++) { st(1); draw(); } K.fire = false;
  return { sun, t: +t.toFixed(2), lost: +lost.toFixed(2), shade: { sun: sunS, on: !!(Glass.at && Glass.at.e === sh2), lost: hs - sh2.hp, dim: KC.dim - d0 }, hot: KC.hot, err: ERRORS };`,
  v => clean(v) && v.sun && v.t > 1.5 && v.t < 3 && v.lost > 2.4 && v.lost < 3.6 && !v.shade.sun && v.shade.on && v.shade.lost === 0 && v.shade.dim > 60 && v.hot > 30);

// ================= the models =================
T('the models: each of the three in the hand (with ammo and without), as finds, as packs of ammo, the ball lying and flying, the can fogging and the glass\'s spot, with no errors', ALL, `
  const N = { view: 0, world: 0, bad: 0 }; let CUR = null; const by = new Map();
  for (const fn of ['viewMesh', 'mesh']) { const f0 = R[fn]; R[fn] = (id, M, o) => { N[fn === 'viewMesh' ? 'view' : 'world']++; for (let i = 0; i < 16; i++) if (!isFinite(M[i])) N.bad++; if (CUR) by.set(CUR, (by.get(CUR) || 0) + 1); f0(id, M, o); }; }
  for (const kind in PICKMODELS) { const d0 = PICKMODELS[kind].draw; PICKMODELS[kind].draw = (k, y, a) => { CUR = k; d0(k, y, a); CUR = null; }; }
  const kc = {}; for (const f of ['can', 'ball', 'puff', 'spot']) { const f0 = KitC[f]; KitC[f] = (...a) => { kc[f] = (kc[f] || 0) + 1; f0(...a); }; }
  at(576, 0, 252, -90, 0);
  const hand = {};
  for (const k of ['bomb', 'ball', 'glass']) for (const n of [3, 0]) { hold(k); if (k !== 'glass') p.ammo[k] = n; stDraw(20); const v0 = N.view; stDraw(1); hand[k + n] = N.view - v0; if (k === 'glass') break; }
  p.ammo.bomb = 4; p.ammo.ball = 5;
  const look = (k, dz) => { p.x = k.x; p.z = k.z + dz; p.y = k.y - 3; p.yaw = 0; p.pitch = 0; by.set(k, 0); draw(); return by.get(k); };
  const items = [['bomb', { kind: 'bomb', x: 500, y: 5, z: 252, taken: false, find: true }], ['ball', { kind: 'ball', x: 500, y: 5, z: 252, taken: false, find: true }], ['glass', { kind: 'glass', x: 500, y: 5, z: 252, taken: false, find: true }],
    ['ammo-bomb', Ammo.pack('bomb', 500, 3, 252)], ['ammo-ball', Ammo.pack('ball', 500, 3, 252)], ['ball-loose', Ball.lie({ x: 500, y: 0.7, z: 252, yaw: 0, spin: 0 })]];
  const pick = {};
  for (const [name, k] of items) { if (!pickups.includes(k)) pickups.push(k); pick[name] = look(k, 12); k.taken = true; }
  at(200, 0, 150, 0, -50); hold('bomb'); click(); for (let i = 0; i < 240; i++) { st(1); draw(); }
  at(576, 0, 252, -90, 0); hold('ball'); click(); stDraw(20);
  hold('glass'); deg(-90, -40); K.fire = true; stDraw(10); K.fire = false;
  const broken = Object.keys(VIEWMODELS).concat(Object.keys(PICKMODELS)).filter(k => (VIEWMODELS[k] || {}).broken || (PICKMODELS[k] || {}).broken).join();
  return { hand, pick, kc, bad: N.bad, broken, err: ERRORS };`,
  v => clean(v) && v.bad === 0 && v.broken === '' && Object.values(v.hand).every(n => n > 0) && v.hand.bomb3 > v.hand.bomb0 && v.hand.ball3 > v.hand.ball0
    && Object.values(v.pick).every(n => n >= 2) && Object.keys(v.pick).length === 6 && v.kc.can > 0 && v.kc.puff > 0 && v.kc.ball > 0 && v.kc.spot > 0);

done();
