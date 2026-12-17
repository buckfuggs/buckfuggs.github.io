// Tests for the Salt Rifle (js/saltrifle.js), the Flyswatter (js/swatter.js) and the Tape Measure (js/tape.js), their models
// (js/models-kit-a.js) and their sounds. Each test stands him in the bungalow's hall facing west (open for 300 cm), with bugs that
// stand still (brain 'pose') unless it says otherwise. Nothing here hangs on the random numbers: the Salt Rifle's kill tests turn
// its spread off, and the spread test checks every grain.
// Run:  node tools/test-kit-a.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,kills,rig,models-,ammo,saltrifle,swatter,tape';
const { test, done } = require('./harness');
const FIND = '?mode=hunt&noe&god', ALL = '?mode=hunt&noe&god&all';

// helpers that run inside the page, in front of each test's own code
const PRE = `
var stand = () => { enemies.length = 0; corpses.length = 0; p.x = 576; p.y = 0; p.z = 252; p.vx = p.vy = p.vz = 0; deg(-90, 0); st(2); };
var bug = (type, ahead, y, o) => spawn(type, 576 - ahead, y || 0, 252, Object.assign({ brain: 'pose', yaw: 0 }, o));
var box = (x0, y0, z0, x1, y1, z1) => { const b = { x0, y0, z0, x1, y1, z1, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(b); return b; };
var aimAt = q => { const m = q.type ? mid(q) : q, dx = m[0] - p.x, dy = m[1] - (p.y + EYE), dz = m[2] - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
var take = k => { if (!p.weapons.includes(k)) p.weapons.push(k); p.wi = p.weapons.indexOf(k); };
var shot = () => { K.fire = true; st(1); K.fire = false; };
var ready = () => { for (let i = 0; i < 300 && p.fireCd > 0; i++) st(1); };
var until = (f, n) => { for (let i = 0; i < (n || 300); i++) { if (f()) return i; st(1); } return -1; };
var flat = e => Math.hypot(e.x - p.x, e.z - p.z);
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

// ---- the Salt Rifle ----
test('Salt Rifle, aimed true (its spread off): one shot kills a roach across the hall; a wolf spider lives through one and dies of the second', FIND, run(`
  stand(); take('saltrifle'); p.ammo.scatter = 10; SaltRifle.tune.spread = 0;
  const r = bug('roach', 200); aimAt(r); shot(); st(30); const roach = !!r.dead;
  ready(); stand(); const s = bug('spider', 200); aimAt(s); shot(); st(30); const one = [s.dead ? 0 : s.hp, s.maxhp];
  ready(); shot(); st(30);
  return { roach, one, two: !!s.dead, left: p.ammo.scatter, err: ERRORS };`),
  v => clean(v) && v.roach === true && v.one[0] === v.one[1] - 6 && v.one[0] > 0 && v.two === true && v.left === 7);

test('Salt Rifle: six grains, none more than about 2 degrees off the aim, and none carries past 250 cm', FIND, run(`
  stand(); take('saltrifle'); p.ammo.scatter = 10; deg(-90, 3);
  const l = lookDir(), m = [p.x + l[0] * 2 + Math.cos(p.yaw) * 0.8, p.y + EYE + l[1] * 2 - 0.6, p.z + l[2] * 2 + Math.sin(p.yaw) * 0.8];
  shot(); const gs = SaltRifle.grains.slice(), far = gs.map(() => 0);
  const off = Math.max(...gs.map(g => Math.acos(Math.min(1, g.d[0] * l[0] + g.d[1] * l[1] + g.d[2] * l[2]))));
  for (let i = 0; i < 60; i++) { st(1); gs.forEach((g, j) => { far[j] = Math.max(far[j], Math.hypot(g.x - m[0], g.y - m[1], g.z - m[2])); }); }
  return { n: gs.length, ways: new Set(gs.map(g => g.d.join())).size, off: +(off * 180 / Math.PI).toFixed(2), far: Math.max(...far), near: Math.min(...far), gone: SaltRifle.grains.length, err: ERRORS };`),
  v => clean(v) && v.n === 6 && v.ways === 6 && v.off <= 2.3 && v.far <= 250.01 && v.near >= 249 && v.gone === 0);

test('Salt Rifle: past its reach a roach is not touched, and a wall in the way stops the salt', FIND, run(`
  stand(); take('saltrifle'); p.ammo.scatter = 10; SaltRifle.tune.spread = 0;
  const r = bug('roach', 262); aimAt(r); shot(); st(40); const far = [r.dead, r.hp, r.maxhp];
  ready(); stand(); const w = box(470, 0, 230, 480, 60, 275), q = bug('roach', 150); aimAt(q); shot(); st(40); removeBox(w);
  return { far, wall: q.hp === q.maxhp, err: ERRORS };`),
  v => clean(v) && !v.far[0] && v.far[1] === v.far[2] && v.wall === true);

test('Salt Rifle: it fires the Salt Shaker packets, one a shot, one shot each 0.8 s; out of them a click and the fists come to hand', FIND, run(`
  stand(); p.weapons = ['hands', 'scatter', 'saltrifle']; p.wi = 2; for (const k in p.ammo) p.ammo[k] = 0; p.ammo.scatter = 2;
  let dry = 0; on('dry', () => dry++);
  const seen = new Set(); K.fire = true;
  for (let i = 0; i < 60 * 2.5; i++) { st(1); for (const g of SaltRifle.grains) seen.add(g); }
  K.fire = false;
  return { grains: seen.size, left: p.ammo.scatter, dry, held: p.weapons[p.wi], err: ERRORS };`),
  v => clean(v) && v.grains === 12 && v.left === 0 && v.dry >= 1 && v.held === 'hands');

test('Salt Rifle: it is dealt in a Hunt on the bungalow; picked up it is in hand with 10 salt packets, which the Shaker shares', FIND, run(`
  const k = pickups.find(k => k.kind === 'saltrifle' && k.find); if (!k) return 'not dealt';
  stand(); p.x = k.x; p.y = k.y - 3; p.z = k.z; st(3);
  const got = { held: p.weapons[p.wi], n: p.ammo.scatter, ammoKeys: Object.keys(p.ammo).includes('saltrifle') };
  take('scatter'); p.ammo.scatter = 1; stand(); K.fire = true; st(1); K.fire = false;
  return { got, after: p.ammo.scatter, err: ERRORS };`),
  v => clean(v) && v.got.held === 'saltrifle' && v.got.n === 10 && v.got.ammoKeys === false && v.after === 0);

// ---- the Flyswatter ----
test('Flyswatter: one swat flattens every small bug in its arc at once (an ant, a grub, a silverfish, a roach): each dies squashed, none thrown', FIND, run(`
  stand(); take('swatter');
  const es = [spawn('ant', 569, 0, 252, { brain: 'pose' }), spawn('larva', 570, 0, 256, { brain: 'pose' }), spawn('silverfish', 570, 0, 247, { brain: 'pose' }), bug('roach', 10)];
  shot(); const now = es.map(e => !!e.dead);
  st(10);
  return { now, squashed: es.map(e => !!e.squashed), flung: es.filter(e => e.fling).length, hit: Swatter.swing.hit, err: ERRORS };`),
  v => clean(v) && v.now.every(d => d) && v.squashed.every(s => s) && v.flung === 0 && v.hit === 4);

test('Flyswatter: a wolf spider takes the smaller hit and is shoved back; one behind him, one behind a wall, one out of reach are not touched', FIND, run(`
  stand(); take('swatter');
  const w = box(568, 0, 255.5, 572, 60, 275);
  const sp = spawn('spider', 567, 0, 250, { brain: 'pose', yaw: 0 }), x0 = sp.x;
  const behind = spawn('ant', 583, 0, 252, { brain: 'pose' }), walled = spawn('ant', 566, 0, 261, { brain: 'pose' }), far = bug('ant', 16);
  shot(); st(2); removeBox(w);
  return { spider: [sp.maxhp - sp.hp, +(x0 - sp.x).toFixed(2), !!sp.squashed], others: [behind, walled, far].map(e => e.hp === e.maxhp && !e.dead), err: ERRORS };`),
  v => clean(v) && v.spider[0] === 2 && v.spider[1] > 1 && v.spider[2] === false && v.others.every(o => o));

test('Flyswatter: a fly in the air is swatted down: it dies squashed and lies flat on the floor', FIND, run(`
  stand(); take('swatter'); const f = bug('fly', 8, 8);
  shot(); const dead = !!f.dead; st(90);
  return { dead, squashed: !!f.squashed, lying: corpses.includes(f), y: +f.y.toFixed(2), err: ERRORS };`),
  v => clean(v) && v.dead && v.squashed && v.lying && Math.abs(v.y) < 0.6);

test('Flyswatter: slower than a punch; it never runs out; a swat at nothing still swings', FIND, run(`
  stand(); take('swatter'); for (const k in p.ammo) p.ammo[k] = 0;
  let swats = 0, t0 = Swatter.swing.t; K.fire = true;
  for (let i = 0; i < 180; i++) { st(1); if (Swatter.swing.t < t0) swats++; t0 = Swatter.swing.t; }
  K.fire = false;
  return { swats, held: p.weapons[p.wi], cd: WEAPONS.swatter.cd, punch: WEAPONS.hands.cd, err: ERRORS };`),
  v => clean(v) && v.swats >= 5 && v.swats <= 6 && v.held === 'swatter' && v.cd > v.punch);

// ---- the Tape Measure ----
test('Tape Measure: it hooks a roach across the hall and reels it in to his feet; it lands a little hurt, dazed a moment, then is itself again', FIND, run(`
  stand(); take('tape'); const r = bug('roach', 100); aimAt(r); shot();
  const hooked = until(() => Tape.st === 'reel'); const onIt = r.brain;
  const dazed = until(() => r.reel && r.reel.st === 'daze');
  const at = { d: +flat(r).toFixed(1), y: +r.y.toFixed(2), hp: r.maxhp - r.hp, brain: r.brain };
  st(60 * 1.4);
  return { hooked, onIt, dazed, at, after: { brain: r.brain, reel: r.reel, st: Tape.st, x: +r.x.toFixed(1) }, err: ERRORS };`),
  v => clean(v) && v.hooked >= 0 && v.hooked < 20 && v.onIt === 'reeled' && v.dazed > 0 && v.dazed < 60
    && v.at.d > 7 && v.at.d < 11 && Math.abs(v.at.y) < 0.6 && v.at.hp === 1 && v.at.brain === 'reeled'
    && v.after.brain === 'pose' && v.after.reel === null && v.after.st === 'home');

test('Tape Measure: a roach on the hall wall, and one under a shelf over his head, is pulled off and set down on the floor in front of him', FIND, run(`
  stand(); take('tape');
  const wr = spawn('roach', 546, 25, 227, { brain: 'pose', up: [0, 0, 1], yaw: 0 }); aimAt(wr); shot(); until(() => wr.brain === 'pose' && Tape.st === 'home', 400);
  const wall = { up: wr.up, y: +wr.y.toFixed(2), d: +flat(wr).toFixed(1), dead: !!wr.dead };
  ready(); stand(); const sh = box(540, 40, 240, 560, 42, 265), cr = spawn('roach', 550, 40, 252, { brain: 'pose', up: [0, -1, 0], yaw: 0 });
  aimAt(cr); shot(); until(() => cr.brain === 'pose' && Tape.st === 'home', 400); removeBox(sh);
  return { wall, ceil: { up: cr.up, y: +cr.y.toFixed(2), d: +flat(cr).toFixed(1), dead: !!cr.dead }, err: ERRORS };`),
  v => clean(v) && [v.wall, v.ceil].every(o => o.up === undefined && Math.abs(o.y) < 0.6 && o.d > 7 && o.d < 11 && !o.dead));

test('Tape Measure: a stag beetle and an egg sac hold fast: the hook bonks each, he is tugged toward it, the blade comes home', FIND, run(`
  const one = type => {
    ready(); stand(); take('tape'); const e = bug(type, 60), x0 = e.x; aimAt(e); shot();
    until(() => Tape.st !== 'out'); const vx = p.vx; until(() => Tape.st === 'home');
    return { hp: e.maxhp - e.hp, moved: e.x !== x0, brain: e.brain, vx: +vx.toFixed(1), went: +(576 - p.x).toFixed(1), st: Tape.st };
  };
  return { brute: one('brute'), nest: one('nest'), err: ERRORS };`),
  v => clean(v) && [v.brute, v.nest].every(o => o.hp === 1 && !o.moved && o.brain === 'pose' && o.vx < -40 && o.went > 2 && o.st === 'home'));

test('Tape Measure: a wall stops the blade, and it snaps back; nothing past 150 cm is caught', FIND, run(`
  stand(); take('tape'); const w = box(490, 0, 230, 500, 60, 275); shot();
  let tip = 576; until(() => { tip = Math.min(tip, Tape.tip[0]); return Tape.st === 'back'; }); const wall = +tip.toFixed(1); removeBox(w);
  until(() => Tape.st === 'home'); ready();
  stand(); const r = bug('roach', 200); aimAt(r); tip = 576; shot(); until(() => { tip = Math.min(tip, Tape.tip[0]); return Tape.st === 'home'; });
  return { wall, reach: +(576 - tip).toFixed(1), roach: r.brain === 'pose' && r.hp === r.maxhp, err: ERRORS };`),
  v => clean(v) && v.wall >= 499.9 && v.wall < 501 && v.reach > 145 && v.reach <= 152 && v.roach);

test('Tape Measure: a roach on the blade gets its own brain back if it dies there, or if he puts the tape away (it drops to the floor)', FIND, run(`
  stand(); take('tape'); let r = bug('roach', 120); aimAt(r); shot(); until(() => Tape.st === 'reel'); st(3);
  dmgEnemy(r, 99); st(3); const died = { brain: r.brain, st: Tape.st };
  until(() => Tape.st === 'home'); ready();
  stand(); take('tape'); r = bug('roach', 120); aimAt(r); shot(); until(() => Tape.st === 'reel'); st(8);
  take('hands'); st(2); const st0 = Tape.st; until(() => r.brain === 'pose', 120);
  return { died, away: { st: st0, brain: r.brain, d: +flat(r).toFixed(1), y: +r.y.toFixed(2), reel: r.reel }, err: ERRORS };`),
  v => clean(v) && v.died.brain === 'pose' && v.died.st !== 'reel' && v.away.st === 'home' && v.away.brain === 'pose' && v.away.d > 30 && Math.abs(v.away.y) < 0.6 && v.away.reel === null);

test('Tape Measure: a roach held by a glue board holds fast', FIND, run(`
  stand(); take('tape'); const r = bug('roach', 60, 0, { glued: { held: [] } }); aimAt(r); shot(); until(() => Tape.st !== 'out');
  return { st: Tape.st, brain: r.brain, x: r.x, hp: r.maxhp - r.hp, err: ERRORS };`),
  v => clean(v) && v.st === 'back' && v.brain === 'pose' && v.x === 516 && v.hp === 1);

test('Tape Measure: a real roach (its own AI) reeled in and dazed finds its footing again, and walks off', FIND, run(`
  stand(); take('tape'); const r = AI.spawn('roach', 576 - 80, 0, 252); st(1); aimAt(r); shot();
  const hooked = until(() => Tape.st !== 'out') >= 0 && r.brain === 'reeled';
  until(() => r.brain !== 'reeled', 300); const back = r.brain, d = flat(r);
  const at = [r.x, r.z]; st(60 * 4);
  return { hooked, back, kind: AI.brainFor('roach'), d: +d.toFixed(1), air: !!(r.ai && r.ai.air), dead: !!r.dead, moved: +Math.hypot(r.x - at[0], r.z - at[1]).toFixed(1), up: !!r.up, err: ERRORS };`),
  v => clean(v) && v.hooked && v.back === v.kind && v.d < 12 && !v.dead && v.up && v.moved > 2, { only: 'house,modes,audio,kills,rig,models-,ammo,saltrifle,swatter,tape,nav,ai' });

// ---- models, sounds, dealing ----
test('the three are drawn in hand (firing, mid-swing, the blade out) and lying as finds, without an error; their sounds are there', ALL, run(`
  stand(); const out = {};
  for (const k of ['saltrifle', 'swatter', 'tape']) { take(k); stDraw(2); K.fire = true; stDraw(1); K.fire = false; stDraw(6); out[k] = k === 'tape' ? Tape.st : k === 'swatter' ? +Swatter.swing.t.toFixed(2) : SaltRifle.grains.length; stDraw(40); }
  ['saltrifle', 'swatter', 'tape'].forEach((k, i) => pickups.push({ kind: k, x: p.x - 20, y: 3, z: p.z - 4 + i * 4, taken: false, find: true }));
  stDraw(3);
  const ok = ['saltrifle', 'swatter', 'tape'].map(k => !!VIEWMODELS[k] && !VIEWMODELS[k].broken && !!PICKMODELS[k] && !PICKMODELS[k].broken);
  return { out, ok, snd: ['saltgun', 'swat', 'zip'].filter(n => Snd.names.includes(n)).length, err: ERRORS };`),
  v => clean(v) && v.out.saltrifle === 6 && v.out.swatter < 0.2 && v.out.tape !== 'home' && v.ok.every(o => o) && v.snd === 3);

test('dealt: ?all hands over all three; every Hunt on the bungalow deals each of them to a find place', FIND, run(`
  const deals = [];
  for (let i = 0; i < 6; i++) {
    if (i) { reset(); st(1); }
    const ks = ['saltrifle', 'swatter', 'tape'].map(k => pickups.find(q => q.kind === k && q.find && !q.taken));
    deals.push(ks.every(q => q && L.finds.some(s => s.x === q.x && s.z === q.z)));
  }
  return { deals, err: ERRORS };`),
  v => clean(v) && v.deals.length === 6 && v.deals.every(d => d));

test('?all: the three are in hand from the start, on their keys', ALL, run(`
  return { have: ['saltrifle', 'swatter', 'tape'].filter(k => p.weapons.includes(k)).length, keys: ['saltrifle', 'swatter', 'tape'].map(keyOf).join(), err: ERRORS };`),
  v => clean(v) && v.have === 3 && v.keys === '3,1,1');

done();
