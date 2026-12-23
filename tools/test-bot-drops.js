// Tests for what an exterminator drops in the Deathmatch (js/deathmatch.js dropAll, landing; Greg 12-22: "I want to be able to grab
// the jetpack off of the bots when they die"): the jetpack with its fuel, the gun in hand with its ammo, a small heart with Health
// pickups on; never its kit; gone after T.drop s; always somewhere he and they can walk to; the exterminators go for them too.
// Run:  node tools/test-bot-drops.js          (one arena's landings only: node tools/test-bot-drops.js kitchen)
'use strict';
const { test, done } = require('./harness');
const DM = '?mode=deathmatch', GOD = DM + '&god', ONLY = process.argv[2];
const PRE = `
var G = () => GAME.game, T = MODES.deathmatch.tune, sec = n => st(Math.round(n * 60));
var bots = () => enemies.filter(e => e.type === 'exterminator' && !e.dead);
var drops = () => pickups.filter(k => k.drop && !k.taken);
BRAINS.still = e => { e.vx = e.vz = 0; };
// the exterminators stood still at open places on the floor, nothing else in the room, him in a far corner
var still = () => { st(2); for (const e of enemies) if (!e.bot) e.dead = true; const bs = bots(), at = [[150, 250], [200, 300], [250, 250]];
  bs.forEach((e, i) => { e.brain = 'still'; e.jet = false; e.weapons = ['hands', 'scatter']; e.weapon = 'scatter'; e.x = at[i][0]; e.y = 0; e.z = at[i][1]; e.vx = e.vy = e.vz = 0; }); G().roachT = 1e9; return bs; };
var noItems = () => { for (const s of G().slots) { s.k = null; s.wait = 1e9; } pickups = []; };
var him = (x, z, y) => { p.x = x; p.y = y || 0; p.z = z; p.vx = p.vy = p.vz = 0; p.onGround = true; };
var frag = e => { Hit.by = 'scatter'; dmgEnemy(e, 999); };
var arm = (e, k, n) => { e.weapons.push(k); e.weapon = k; e.ammo[ammoOf(k)] = n; };
`;
const T = (name, q, body, ok) => { if (!ONLY) test(name, q, PRE + '(() => {' + body + '})()', ok); };
const clean = v => v.err && !v.err.length;
const near = (a, b, e) => Math.abs(a - b) < e;

T('its jetpack drops where it fell, with the fuel it had; he walks onto it and has it, with that fuel; the jetpack\'s place on the map keeps its own time',
  GOD, `var [a] = still(); him(300, 300); var s = G().slots.find(s => s.kind === 'jet'); s.k = null; s.wait = 12;
  pickups = pickups.filter(k => k.kind !== 'jet'); a.jet = true; a.fuel = 0.7; p.fuel = p.maxFuel; var at = { x: a.x, z: a.z };
  frag(a); st(1); var d = drops(), one = { kinds: d.map(k => k.kind).join(), at: d[0].x === at.x && d[0].z === at.z, y: d[0].y, wait: s.wait };
  him(at.x, at.z); update(1 / 60); return { one, jet: p.jet, fuel: p.fuel, left: drops().length, slot: !s.k, err: ERRORS };`,
  v => clean(v) && v.one.kinds === 'jet' && v.one.at && near(v.one.y, 3, 0.2) && near(v.one.wait, 12, 0.1) && v.jet && near(v.fuel, 0.7, 0.05) && v.left === 0 && v.slot);

T('he has a jetpack already: another one never leaves him with less fuel',
  GOD, `var [a] = still(); noItems(); p.jet = true; p.fuel = 2; a.jet = true; a.fuel = 0.3; him(300, 300); frag(a); him(a.x, a.z); update(1 / 60);
  return { fuel: p.fuel, left: drops().length, err: ERRORS };`, v => clean(v) && v.fuel >= 2 && v.left === 0);

T('the gun in its hand drops with the ammo left for it, not a new gun\'s: he gets that many; an empty one does not drop; its kit never does, nor a gun it was not holding',
  GOD, `var [a, b, c] = still(); noItems(); him(300, 300);
  arm(a, 'rocket', 1); frag(a); st(1); var one = drops().map(k => k.kind).join(); him(a.x, a.z); update(1 / 60);
  var got = { has: p.weapons.includes('rocket'), n: p.ammo.rocket, usual: Ammo.tune.guns.rocket.found }; him(300, 300);
  arm(b, 'rifle', 0); frag(b); st(1); var empty = drops().length;
  arm(c, 'blaster', 50); c.weapon = 'scatter'; frag(c); st(1); return { one, got, empty, kit: drops().length, err: ERRORS };`,
  v => clean(v) && v.one === 'rocket' && v.got.has && v.got.n === 1 && v.got.usual > 1 && v.empty === 0 && v.kit === 0);

T('Health pickups off (as at first): no heart; on: a small one, of T.heart hearts, for him and for them',
  GOD, `var [a] = still(); noItems(); frag(a); st(1); var off = drops().length;
  S.dmHearts = true; reset(); state = 'play'; var [b, c, d] = still(); noItems(); him(300, 300); frag(b); st(1); var on = drops().map(k => k.kind).join();
  p.hp = 2; him(b.x, b.z); update(1 / 60); var his = p.hp - 2; him(300, 300);
  frag(c); d.x = c.x; d.z = c.z; d.hp = 5; d.brain = 'exterminator'; st(2); S.dmHearts = false;
  return { off, on, his, size: T.heart, theirs: d.hp - 5, heart: Bots.tune.heart, left: drops().length, err: ERRORS };`,
  v => clean(v) && v.off === 0 && v.on === 'health' && near(v.his, v.size, 0.01) && near(v.theirs, v.size * v.heart, 0.1) && v.left === 0);

T('all of it at once: the jetpack where it fell, the rest beside it on the floor, apart from each other, all in reach from the middle; gone after T.drop s',
  GOD, `S.dmHearts = true; reset(); state = 'play'; var [a] = still(); noItems(); him(300, 300); a.jet = true; arm(a, 'plasma', 7); var at = { x: a.x, z: a.z }; frag(a); st(1); S.dmHearts = false;
  var d = drops(), one = { kinds: d.map(k => k.kind).join(), first: d[0].x === at.x && d[0].z === at.z, ys: d.every(k => Math.abs(k.y - 3) < 0.2),
    apart: Math.min(...d.flatMap((k, i) => d.slice(i + 1).map(o => Math.hypot(k.x - o.x, k.z - o.z)))), far: Math.max(...d.map(k => Math.hypot(k.x - at.x, k.z - at.z))), r: PICK.r };
  stDraw(2); for (var e of bots()) e.brain = 'still'; sec(T.drop - 1); var late = drops().length; sec(1.2);
  return { one, late, gone: drops().length, life: T.drop, err: ERRORS };`,
  v => clean(v) && v.one.kinds === 'jet,plasma,health' && v.one.first && v.one.ys && v.one.apart > 5 && v.one.far < v.one.r && v.late === 3 && v.gone === 0 && v.life >= 20 && v.life <= 30);

T('another exterminator goes for a jetpack dropped across the room and has it with its fuel; one that has a jetpack leaves it lying',
  GOD, `var [a, b, c] = still(); noItems(); G().you.down = true; c.dead = true; a.jet = true; a.fuel = 0.9; frag(a); st(1); G().rows.forEach(r => { r.wait = 1e9; });
  var k = drops()[0]; b.bot.style = 'rusher'; b.brain = 'exterminator'; b.jet = true; b.x = k.x; b.z = k.z; st(3); var leaves = !k.taken;
  b.jet = false; b.x = 250; b.z = 250; b.dest = null; b.go = null; b.route = null; b.itemT = 0;
  var t = 0; while (!k.taken && t < 20 * 60) { st(1); t++; }
  return { leaves, took: k.taken && !!b.jet, fuel: b.fuel, s: t / 60, life: T.drop, err: ERRORS };`,
  v => clean(v) && v.leaves && v.took && v.s < v.life && v.fuel < 2.5);

// Shot out of the sky, anywhere in any arena: 60 random places in the air. Each drop lies on a floor, near a node of the bots' map
// (every node is reached from every other one), and a body set down at that node and walked straight at it has it in its reach.
for (const lv of ['den', 'kingdom', 'workshop', 'kitchen', 'worksite']) if (!ONLY || ONLY === lv)
  test('fragged in the air over the ' + lv + ': the drop is always somewhere to be walked to', GOD + '&noe&level=' + lv, PRE + `(() => { st(2);
  var N = Ways.nodes, out = Ways.nodes.map(() => []), inn = out.map(() => []); Ways.links.forEach(k => { out[k[0]].push(k[1]); inn[k[1]].push(k[0]); });
  var all = A => { var S = new Set([0]), q = [0]; while (q.length) for (var v of A[q.pop()]) if (!S.has(v)) { S.add(v); q.push(v); } return S.size; };
  var whole = all(out) === N.length && all(inn) === N.length;
  var lo = [0, 1, 2].map(i => Math.min(...N.map(v => v[i]))), hi = [0, 1, 2].map(i => Math.max(...N.map(v => v[i]))), bad = [], n = 0, moved = 0;
  for (var i = 0; n < 60 && i < 2000; i++) {
    var x = lo[0] - 30 + Math.random() * (hi[0] - lo[0] + 60), y = Math.random() * (hi[1] + 40), z = lo[2] - 30 + Math.random() * (hi[2] - lo[2] + 60);
    if (pointSolid(x, y, z) || pointSolid(x, y + 5, z)) continue;
    n++; var a = MODES.deathmatch.landing(x, y, z); if (!a) { bad.push(['none', x, y, z]); continue; }
    if (Math.hypot(a.x - x, a.z - z) > 0.01) moved++;
    var f = raycast(a.x, a.y + 1, a.z, 0, -1, 0, 1.5); if (!f || Math.abs(f.t - 1) > 0.05) { bad.push(['floor', x, y, z]); continue; }
    var v = N[a.n], e = Object.assign(body(v[0], v[1], v[2], 0), { bot: {}, r: 1.5, h: 6, gloves: true }), t = 0, got = () => Math.hypot(a.x - e.x, a.z - e.z) < PICK.r && a.y + 3 > e.y - PICK.below && a.y + 3 < e.y + e.h + PICK.above;
    while (!got() && t++ < 240) Bots.move(e, { yaw: Math.atan2(a.x - e.x, -(a.z - e.z)), w: true, tap: {} }, 1 / 60);
    if (!got()) bad.push(['walk', x, y, z, a.x, a.y, a.z]);
  }
  return { whole, n, moved, bad, err: ERRORS }; })()`,
    v => clean(v) && v.whole && v.n === 60 && v.moved < 60 && !v.bad.length);

done();
