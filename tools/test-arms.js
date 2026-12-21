// Tests for the Deathmatch's own gun numbers (js/deathmatch.js `tune.arms`, read by js/core.js tuned()): the Zapper, the Bug Spray,
// the Salt Rifle, the Hot Sauce, the rocket's blast, its maker's share of it, its kill on a body it lands on and its straight flight, the poison's time; and that the Campaign and the
// Hunt keep the numbers they had.
// Run:  node tools/test-arms.js
'use strict';
const { test, done } = require('./harness');
const DM = '?mode=deathmatch&noe&all', CAMP = '?all&noe', HUNT = '?mode=hunt&noe&all';
// a thing that stands still and takes damage (an egg sac: no brain, 24 life, here given plenty), 20 cm in front of him in the open air
const PRE = `
var sac = () => { var e = spawn('nest', p.x, p.y + 40, p.z); e.hp = e.maxhp = 500; return e; };
var at = e => { var m = mid(e); return [m[0], m[1], m[2]]; };
var shot = (e, kind, dmg) => { var m = at(e), h = e.hp; shots.push({ x: m[0], y: m[1], z: m[2], vx: 0, vy: 0, vz: 0, life: 0.05, dmg: dmg, kind: kind, g: 0 }); st(2); return +(h - e.hp).toFixed(2); };
var grain = e => { var m = at(e), h = e.hp; SaltRifle.grains.push({ x: m[0] - e.r - 3, y: m[1], z: m[2], d: [1, 0, 0], left: 30, t: 0 }); st(2); return +(h - e.hp).toFixed(2); };
var all = () => { var e = sac(), R = {};
  R.zap = shot(e, 'blaster', 1); R.salt = shot(e, 'scatter', 1); R.spray = shot(e, 'spray', 0.5); R.sauce = shot(e, 'plasma', 0); R.grain = grain(e);
  // the splash alone: 20 cm from its skin (inside 24, outside 16)
  var m = at(e), h = e.hp; explode(m[0] + e.r + 20, m[1], m[2]); R.splash20 = +(h - e.hp).toFixed(2);
  // the rocket's blast 36 cm from its skin (inside 42, outside 30), and at his own feet
  h = e.hp; Rocket.blast(m[0] + e.r + 36, m[1], m[2]); R.blast36 = h - e.hp > 0;
  p.inv = 0; p.hp = p.maxhp; h = p.hp; Rocket.blast(p.x, p.y, p.z); R.own = h - p.hp;
  Hands.jar(p.x, p.y, p.z).take({ x: p.x, y: p.y, z: p.z }); R.poison = Hands.poison;
  // the Zapper fired: how fast its bolt goes and how far it reaches
  shots.length = 0; p.wi = p.weapons.indexOf('blaster'); p.fireCd = 0; K.fire = true; update(1 / 60); K.fire = false;
  var b = shots.find(s => s.kind === 'blaster'); R.bolt = b ? Math.round(Math.hypot(b.vx, b.vy, b.vz)) : 0; R.reach = b ? Math.round(R.bolt * (b.life + 1 / 60)) : 0;
  R.err = ERRORS; return R; };
`;
const T = (name, q, ok) => test(name, q, PRE + 'all()', ok);
const clean = v => v.err && !v.err.length;

T('the Deathmatch: the Zapper 2 a bolt at 500 cm/s (the same reach), the spray 0.75, a Salt Rifle grain 1.5, the Hot Sauce 10 on the body and 6 of splash out to 24 cm, the Salt Shaker as ever; the rocket\'s blast stops at 30 cm and his own at his feet costs 2 hearts; the poison lasts 18 s',
  DM, v => clean(v) && v.zap === 2 && v.salt === 1 && v.spray === 0.75 && v.sauce === 16 && v.grain === 1.5 && v.splash20 === 6 && !v.blast36 && v.own === 2 && v.poison === 18 && v.bolt === 500 && v.reach >= 380 && v.reach <= 392);

T('the Campaign keeps its numbers: 1, 0.5, 1, a splash of 6 within 16 cm, a blast out to 42 cm, one heart for his own rocket, 30 s of poison, a bolt at 320',
  CAMP, v => clean(v) && v.zap === 1 && v.salt === 1 && v.spray === 0.5 && v.sauce === 6 && v.grain === 1 && v.splash20 === 0 && v.blast36 && v.own === 1 && v.poison === 30 && v.bolt === 320 && v.reach >= 380 && v.reach <= 392);

// (the Hunt's damage tilt, js/tilt.js, scales a hit by the kind of bug, so here only what it does not touch)
T('the Hunt keeps its numbers: a splash within 16 cm, a blast out to 42 cm, one heart for his own rocket, 30 s of poison, a bolt at 320',
  HUNT, v => clean(v) && v.splash20 === 0 && v.blast36 && v.own === 1 && v.poison === 30 && v.bolt === 320);

test('an exterminator takes half of its own rocket\'s blast, another all of it; a bot\'s Zapper bolt goes at 500 and does 2, its Hot Sauce 10 on the body, its Salt Rifle grain 1.5, its spray 0.75, its Salt Shaker 1',
  '?mode=deathmatch&god', `(() => {
  var bs = enemies.filter(e => e.type === 'exterminator' && !e.dead), a = bs[0], b = bs[1];
  b.x = a.x; b.y = a.y; b.z = a.z;      // (the two in one place: the same blast for both)
  var m = mid(a), ha = a.hp, hb = b.hp; Rocket.blast(m[0], m[1], m[2], a);
  var own = +(ha - a.hp).toFixed(2), other = +(hb - b.hp).toFixed(2);
  shots.length = 0; a.weapon = 'blaster'; a.weapons = ['blaster']; a.ammo = { blaster: 5 }; a.aimYaw = 0;
  Bots.shoot(a, [0, 0, -1], 100);
  var s = shots.find(q => q.kind === 'blaster');
  var of = k => { shots.length = 0; a.weapon = k; a.weapons = [k]; a.ammo = { plasma: 5, scatter: 5, spray: 5 }; Bots.shoot(a, [0, 0, -1], 100); var q = shots.find(q => q.kind === k); return q ? shotDmg(q) : -1; };
  return { own, other, bolt: s ? Math.round(Math.hypot(s.vx, s.vy, s.vz)) : 0, dmg: s ? shotDmg(s) : 0, sauce: of('plasma'), grain: of('saltrifle'), spray: of('spray'), salt: of('scatter'), err: ERRORS };
})()`, v => clean(v) && v.other > 20 && Math.abs(v.own * 2 - v.other) < 0.01 && v.bolt === 500 && v.dmg === 2 && v.sauce === 10 && v.grain === 1.5 && v.spray === 0.75 && v.salt === 1);

// a rocket that lands on a body (js/rocket.js: flown into it, not Rocket.blast() called beside it)
const FLY = `
var fly = (x, y, z, by) => { Rocket.rockets.length = 0; Rocket.rockets.push({ x: x + 8, y: y, z: z, dx: -1, dy: 0, dz: 0, v: 200, t: 0, sm: 9, seed: 0, by: by }); for (var i = 0; i < 12 && Rocket.rockets.length; i++) st(1); };
`;
test('the Deathmatch: his rocket that lands on an exterminator kills it at full life, and one that goes off beside it does not; an exterminator\'s that lands on him kills him at full hearts, and its blast beside him does not',
  '?mode=deathmatch', FLY + `(() => {
  var bs = enemies.filter(e => e.type === 'exterminator' && !e.dead), a = bs[0], b = bs[1], G = MODES.deathmatch.game, R = {};
  for (var e of bs) if (e !== a && e !== b) { e.x += 900; }      // (the others out of the way)
  var m = mid(b); b.hp = b.maxhp; Rocket.blast(m[0] + b.r + 4, m[1], m[2]); R.beside = b.hp > 0 && !b.dead; R.full = b.maxhp;
  b.hp = b.maxhp; m = mid(b); fly(m[0] + b.r, m[1], m[2]); R.botDead = !!b.dead || b.hp <= 0;
  p.inv = 0; p.hp = p.maxhp; a.x = p.x + 300; var d0 = G.you.deaths;
  Rocket.blast(p.x + 6, p.y + 3, p.z, a); R.himBeside = G.you.deaths === d0 && p.hp > 0;
  st(30); p.inv = 0; p.hp = p.maxhp; fly(p.x, p.y + 3, p.z, a); st(2); R.himDead = G.you.deaths === d0 + 1; R.frag = a.bot.frags;
  R.err = ERRORS; return R; })()`, v => clean(v) && v.full === 32 && v.beside && v.botDead && v.himBeside && v.himDead && v.frag === 1);

test('the Campaign: a rocket that lands on a bug does the blast\'s 26 at most, as ever',
  CAMP, PRE + FLY + `(() => { var e = sac(), m = at(e), h = e.hp; fly(m[0] + e.r, m[1], m[2]); return { lost: h - e.hp, err: ERRORS }; })()`,
  v => clean(v) && v.lost > 20 && v.lost <= 26);

// a rocket sent off level in the open air: how far it has sunk and strayed from its line 0.6 s on (some 140 cm out)
const LINE = (X, Y, Z, lx, lz) => `(() => { enemies.length = 0; var X = ${X}, Y = ${Y}, Z = ${Z}, L = [${lx}, 0, ${lz}]; var worst = 0, sunk = 0;
  for (var i = 0; i < 12; i++) { Rocket.rockets.length = 0; p.x = X; p.y = Y; p.z = Z; Rocket.launch({ ex: X, ey: Y + 5.2, ez: Z, look: L, Rx: -L[2], Rz: L[0] }); var r = Rocket.rockets[0], x0 = r.x, y0 = r.y, ux = r.dx, uy = r.dy, uz = r.dz, z0 = r.z;
    for (var f = 0; f < 36 && Rocket.rockets.length; f++) { p.x = X; p.y = Y; p.z = Z; p.vy = 0; enemies.length = 0; st(1); }
    if (!Rocket.rockets.length) return { gone: true, err: ERRORS };
    var t = (r.x - x0) * ux + (r.y - y0) * uy + (r.z - z0) * uz, ox = r.x - x0 - ux * t, oy = r.y - y0 - uy * t, oz = r.z - z0 - uz * t;
    worst = Math.max(worst, Math.hypot(ox, oy, oz)); sunk = Math.min(sunk, oy); }
  return { worst: +worst.toFixed(2), sunk: +sunk.toFixed(2), err: ERRORS }; })()`;
test('the Deathmatch: a rocket goes where it was aimed: 140 cm out it is within 1 cm of its line (an exterminator is 3 cm across), no droop', DM, LINE(100, 20, 141, 0.5967, 0.8025), v => clean(v) && !v.gone && v.worst < 1);
test('the Campaign: a rocket droops and strays as ever: 140 cm out it has sunk more than 2 cm', CAMP, LINE(150, 60, 250, 0, -1), v => clean(v) && !v.gone && v.sunk < -2);

// dead on an exterminator's middle from across the room, and over the top of a low thing his eye clears and the tube does not
test('the Deathmatch: a rocket aimed dead on an exterminator 194 cm off kills it; so does one he aims past an edge that shuts the tube\'s way and not his eye\'s, and one with the tube\'s mouth in a wall beside him',
  '?mode=deathmatch&god', `(() => {
  var bot = enemies.find(e => e.type === 'exterminator' && !e.dead), R = {};
  var shot = (A, B) => { for (var k = enemies.length - 1; k >= 0; k--) if (enemies[k] !== bot) enemies.splice(k, 1);
    var pin = () => { bot.x = B[0]; bot.y = B[1]; bot.z = B[2]; bot.vx = bot.vy = bot.vz = 0; p.x = A[0]; p.y = A[1]; p.z = A[2]; p.vx = p.vy = p.vz = 0; };
    bot.hp = bot.maxhp; bot.dead = false; if (enemies.indexOf(bot) < 0) enemies.push(bot); pin();
    var ex = A[0], ey = A[1] + 5.2, ez = A[2], dx = B[0] - ex, dy = B[1] + 3 - ey, dz = B[2] - ez, d = Math.hypot(dx, dy, dz), l = [dx / d, dy / d, dz / d], yaw = Math.atan2(dx, -dz), Rx = Math.cos(yaw), Rz = Math.sin(yaw);
    var eye = !raycast(ex, ey, ez, l[0], l[1], l[2], d - 2), mx = ex + l[0] * 2 + Rx * 0.8, my = ey + l[1] * 2 - 0.6, mz = ez + l[2] * 2 + Rz * 0.8, tube = !raycast(mx, my, mz, l[0], l[1], l[2], d - 4);
    Rocket.rockets.length = 0; Rocket.launch({ ex, ey, ez, look: l, Rx, Rz });
    var dead = false; for (var f = 0; f < 240 && Rocket.rockets.length; f++) { pin(); st(1); if (bot.dead || bot.hp <= 0) dead = true; }
    return { eye, tube, dead }; };
  R.far = shot([100, 0, 141], [216, 0, 297]); R.over = shot([273, 0, 151], [324, 0, 252]); R.wall = shot([229, 0, 251], [130, 0, 211]);
  R.err = ERRORS; return R; })()`, v => clean(v) && v.far.eye && v.far.dead && v.over.eye && !v.over.tube && v.over.dead && v.wall.eye && !v.wall.tube && v.wall.dead);

done();
