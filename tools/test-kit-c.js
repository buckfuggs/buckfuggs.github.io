// Tests for Buck Fuggs's kit C: the Bug Bomb (js/bugbomb.js) and its model (js/models-kit-c.js).
// (The Bouncy Ball and the Tape Measure were cut 12-17; the Magnifying Glass is no longer loaded or dealt.)
// Run:  node tools/test-kit-c.js          (TBH_SEED=n: the same tests with other random numbers; KITC_ONLY=words: only those tests)
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,kills,ammo,rig,models-,nav,ai,huddles,bugbomb';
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
T('a Hunt with everything handed out (?all): the bug bomb, full', ALL, `
  return { w: p.weapons.slice(), bomb: p.ammo.bomb, max: Ammo.tune.guns.bomb.max, err: ERRORS };`,
  v => clean(v) && v.w.includes('bomb') && !v.w.includes('ball') && !v.w.includes('glass') && v.bomb === v.max);

T('a Hunt in the bungalow where the guns are found: the bomb lies at a place of the house, game after game', FIND, `
  let n = 0, off = 0; const places = new Set();
  for (let i = 0; i < 6; i++) {
    reset();
    const f = pickups.find(q => q.kind === 'bomb' && q.find && !q.taken);
    if (f) { n++; places.add(Math.round(f.x) + ',' + Math.round(f.z)); if (!L.finds.some(s => s.x === f.x && s.z === f.z)) off = 1; }
  }
  return { n, off, places: places.size, w: p.weapons.join(), err: ERRORS };`,
  v => clean(v) && v.n === 6 && !v.off && v.places >= 2 && v.w === 'hands');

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
    // out of the wall: in the bedroom past the drywall, or its middle into the fog (out at the outlet it may meet the fog and duck
    // back in: js/bugbomb.js turns its emerge to flee only once it is in the fog, and a flee may lead back through the outlet)
    if (seen.wall[0] && (wall.x < 393 || wall.dead || (wall.fog && wall.fog.mode === 'flee'))) seen.wall[1] = true;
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

// ================= the models =================
T('the models: the bomb in the hand (with ammo and without), as a find, as a pack of ammo, the can fogging, with no errors', ALL, `
  const N = { view: 0, world: 0, bad: 0 }; let CUR = null; const by = new Map();
  for (const fn of ['viewMesh', 'mesh']) { const f0 = R[fn]; R[fn] = (id, M, o) => { N[fn === 'viewMesh' ? 'view' : 'world']++; for (let i = 0; i < 16; i++) if (!isFinite(M[i])) N.bad++; if (CUR) by.set(CUR, (by.get(CUR) || 0) + 1); f0(id, M, o); }; }
  for (const kind in PICKMODELS) { const d0 = PICKMODELS[kind].draw; PICKMODELS[kind].draw = (k, y, a) => { CUR = k; d0(k, y, a); CUR = null; }; }
  const kc = {}; for (const f of ['can', 'puff']) { const f0 = KitC[f]; KitC[f] = (...a) => { kc[f] = (kc[f] || 0) + 1; f0(...a); }; }
  at(576, 0, 252, -90, 0);
  const hand = {};
  for (const n of [3, 0]) { hold('bomb'); p.ammo.bomb = n; stDraw(20); const v0 = N.view; stDraw(1); hand['bomb' + n] = N.view - v0; }
  p.ammo.bomb = 4;
  const look = (k, dz) => { p.x = k.x; p.z = k.z + dz; p.y = k.y - 3; p.yaw = 0; p.pitch = 0; by.set(k, 0); draw(); return by.get(k); };
  const items = [['bomb', { kind: 'bomb', x: 500, y: 5, z: 252, taken: false, find: true }], ['ammo-bomb', Ammo.pack('bomb', 500, 3, 252)]];
  const pick = {};
  for (const [name, k] of items) { if (!pickups.includes(k)) pickups.push(k); pick[name] = look(k, 12); k.taken = true; }
  at(200, 0, 150, 0, -50); hold('bomb'); click(); for (let i = 0; i < 240; i++) { st(1); draw(); }
  const broken = Object.keys(VIEWMODELS).concat(Object.keys(PICKMODELS)).filter(k => (VIEWMODELS[k] || {}).broken || (PICKMODELS[k] || {}).broken).join();
  return { hand, pick, kc, bad: N.bad, broken, err: ERRORS };`,
  v => clean(v) && v.bad === 0 && v.broken === '' && Object.values(v.hand).every(n => n > 0) && v.hand.bomb3 > v.hand.bomb0
    && Object.values(v.pick).every(n => n >= 2) && Object.keys(v.pick).length === 2 && v.kc.can > 0 && v.kc.puff > 0);

done();
