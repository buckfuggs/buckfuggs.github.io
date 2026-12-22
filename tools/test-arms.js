// Tests for the Deathmatch's own gun numbers (js/deathmatch.js `tune.arms`, read by js/core.js tuned()): the Zapper, the Bug Spray,
// the Salt Rifle, the Hot Sauce, the rocket's blast, its maker's share of it, its kill on a body it lands on and its straight flight, the poison's time; the fast shots tested along their whole way, his shots in the head, what kills from full life; and that the
// Campaign and the Hunt keep the numbers they had.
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

T('the Deathmatch: the Zapper 2 a bolt at 900 cm/s (the same reach), the spray 0.75, a Salt Rifle or Salt Shaker grain 1.5, the Hot Sauce 10 on the body and 6 of splash out to 24 cm; the rocket\'s blast stops at 30 cm and his own at his feet costs 2 hearts; the poison lasts 18 s',
  DM, v => clean(v) && v.zap === 2 && v.salt === 1.5 && v.spray === 0.75 && v.sauce === 16 && v.grain === 1.5 && v.splash20 === 6 && !v.blast36 && v.own === 2 && v.poison === 18 && v.bolt === 900 && v.reach >= 380 && v.reach <= 400);

T('the Campaign keeps its numbers: 1, 0.5, 1, a splash of 6 within 16 cm, a blast out to 42 cm, one heart for his own rocket, 30 s of poison, a bolt at 320',
  CAMP, v => clean(v) && v.zap === 1 && v.salt === 1 && v.spray === 0.5 && v.sauce === 6 && v.grain === 1 && v.splash20 === 0 && v.blast36 && v.own === 1 && v.poison === 30 && v.bolt === 320 && v.reach >= 380 && v.reach <= 392);

// (the Hunt's damage tilt, js/tilt.js, scales a hit by the kind of bug, so here only what it does not touch)
T('the Hunt keeps its numbers: a splash within 16 cm, a blast out to 42 cm, one heart for his own rocket, 30 s of poison, a bolt at 320',
  HUNT, v => clean(v) && v.splash20 === 0 && v.blast36 && v.own === 1 && v.poison === 30 && v.bolt === 320);

test('an exterminator takes half of its own rocket\'s blast, another all of it; a bot\'s Zapper bolt goes at 900 and does 2, its Hot Sauce 10 on the body, its Salt Rifle grain 1.5, its spray 0.75, its Salt Shaker 1.5',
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
})()`, v => clean(v) && v.other > 19 && v.other <= 20 && Math.abs(v.own * 2 - v.other) < 0.01 && v.bolt === 900 && v.dmg === 2 && v.sauce === 10 && v.grain === 1.5 && v.spray === 0.75 && v.salt === 1.5);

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
  R.err = ERRORS; return R; })()`, v => clean(v) && v.full === 24 && v.beside && v.botDead && v.himBeside && v.himDead && v.frag === 1);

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

// ---- Greg 12-22: faster shots tested along their whole way, shots in the head, nothing but the named three kills from full life ----
// the first exterminator alone, a body that only stands (no brain), where it is put; him with one gun in hand, on a stage in the open air
// (at 500 up, a floor under them), aimed at height h of the body `d` cm in front of him (-z)
const RANGE = `
BRAINS.stand = () => {};
var stage = () => addBox({ x0: 0, y0: 490, z0: 0, x1: 300, y1: 500, z1: 300, mat: 'P' });
var wall = (z0, z1) => addBox({ x0: 0, y0: 500, z0: z0, x1: 300, y1: 560, z1: z1, mat: 'P' });
var bot = d => { var e = enemies.find(e => e.bot && !e.dead); enemies = [e]; e.brain = 'stand'; e.x = 150; e.y = 500; e.z = 250 - d; e.vx = e.vy = e.vz = 0; e.hp = e.maxhp; return e; };
var him = () => { p.x = 150; p.y = 500; p.z = 250; p.vx = p.vy = p.vz = 0; p.onGround = true; p.inv = 0; p.hp = p.maxhp; p.fireCd = 0; EYE = MOVE.tall.eye; };
var gun = k => { if (!p.weapons.includes(k)) p.weapons.push(k); p.wi = p.weapons.indexOf(k); if (p.ammo) p.ammo[ammoOf(k)] = 99; };
var aim = (d, h, dx) => { p.yaw = Math.atan2(dx || 0, d); p.pitch = Math.atan2(h - EYE, d); };
var once = (d, h, dx) => { him(); aim(d, h, dx); K.fire = true; st(1); K.fire = false; for (var i = 0; i < 40; i++) { him(); p.fireCd = 9; st(1); } };
`;
const DMT = (name, body, ok) => test(name, '?mode=deathmatch', PRE + RANGE + '(() => { stage();' + body + '})()', ok);

DMT('a fast shot skips nothing: 40 Zapper bolts at a body 3 cm wide, from 20 to 98 cm off, all land; and none, nor a Salt Shaker grain, goes through a wall 0.5 cm thick, his or an exterminator\'s',
  `var R = { hit: 0, n: 0 }; gun('blaster');
  for (var d = 20; d < 100; d += 2) { var e = bot(d); once(d, 3); R.n++; if (e.hp < e.maxhp) R.hit++; }
  var w = wall(200, 200.5), e; R.through = 0; R.him = 0;
  for (var k of ['blaster', 'scatter']) { gun(k); for (var d = 55; d < 75; d += 1.3) { e = bot(d); once(d, 3); if (e.hp < e.maxhp) R.through++;
    him(); e.weapons = [k]; e.weapon = k; e.ammo = { blaster: 5, scatter: 5 }; e.aimYaw = Math.PI; Bots.shoot(e, [0, 0, 1], d); for (var i = 0; i < 20; i++) { him(); st(1); if (p.hp < p.maxhp) R.him++; } } }
  R.err = ERRORS; return R;`,
  v => clean(v) && v.n === 40 && v.hit === 40 && v.through === 0 && v.him === 0);

DMT('an exterminator\'s fast shots skip nothing either: 30 Zapper bolts dead on him from 20 to 78 cm off all hit him, for half a heart each, in the head no more than in the body',
  `var R = { hit: 0, n: 0, cost: [] }, D = MODES.deathmatch;
  for (var d = 20; d < 80; d += 2) for (var h of [3]) { var e = bot(d); him(); e.eye = MOVE.tall.eye; e.weapons = ['blaster']; e.weapon = 'blaster'; e.ammo = { blaster: 5 }; e.aimYaw = Math.PI;
    var y = d % 4 ? 5.5 : 3, dy = y - 5.2, l = Math.hypot(dy, d); Bots.shoot(e, [0, dy / l, d / l], d);
    var low = p.maxhp; for (var i = 0; i < 20; i++) { him(); p.hp = low; st(1); low = Math.min(low, p.hp); } R.n++; if (low < p.maxhp) R.hit++; R.cost.push(+(p.maxhp - low).toFixed(2)); }
  R.cost = [...new Set(R.cost)]; R.err = ERRORS; return R;`,
  v => clean(v) && v.n === 30 && v.hit === 30 && v.cost.length === 1 && v.cost[0] === 0.5);

DMT('his shots in an exterminator\'s head: the Zapper 4 (2 in the body), a Salt Rifle or Salt Shaker grain 2.25 (1.5); each marks the hit (Kills\' amber mark, by e.headshot) and calls nothing out till one kills, then HEADSHOT; a kill in the body does not say it',
  `var R = {}, tags = () => Shots.last ? Shots.last.tags.join() : '', e;
  gun('blaster'); e = bot(40); once(40, 3); R.body = e.maxhp - e.hp; R.bodyMark = e.headshot || 0; e.hp = e.maxhp; once(40, 5.6); R.head = e.maxhp - e.hp; R.headMark = e.headshot > 0; R.said = tags();
  e.h = 3.4; e.hp = e.maxhp; once(40, 3); R.crouched = e.maxhp - e.hp; e.h = 6;      // (crouched, its head is lower)
  var g = (k, y) => { e.hp = e.maxhp; if (k === 'saltrifle') { SaltRifle.grains.push({ x: e.x, y: e.y + y, z: e.z + 8, d: [0, 0, -1], left: 30, t: 0 }); } else shots.push({ x: e.x, y: e.y + y, z: e.z + 8, vx: 0, vy: 0, vz: -900, life: 0.05, dmg: 1, kind: k, g: 0 }); him(); st(3); return e.maxhp - e.hp; };
  R.grains = [g('scatter', 3), g('scatter', 5.6), g('saltrifle', 3), g('saltrifle', 5.6)]; R.saidNone = tags();
  e.hp = 2; once(40, 5.6); R.dead = !!e.dead; R.kill = tags(); R.frag = GAME.game.you.frags;
  reset(); state = 'play'; stage(); gun('blaster'); e = bot(40); e.hp = 1; once(40, 3); R.dead2 = !!e.dead; R.kill2 = tags();
  R.err = ERRORS; return R;`,
  v => clean(v) && v.body === 2 && !v.bodyMark && v.head === 4 && v.headMark && !/HEADSHOT/.test(v.said) && v.crouched === 4 && v.grains.join() === '1.5,2.25,1.5,2.25' && !/HEADSHOT/.test(v.saidNone)
    && v.dead && /HEADSHOT/.test(v.kill) && v.frag === 1 && v.dead2 && !/HEADSHOT/.test(v.kill2));

DMT('the head is where the crosshair is: a Zapper bolt aimed at the lower and upper head (5.2 and 5.7) from 10 to 80 cm off does 4, at the chest (4.5) 2; and shot from above, 20 to 60 degrees, a bolt or a grain at the chest is no headshot and one at the head is',
  `var R = { head: [], chest: [], up: [] }, e; gun('blaster');
  for (var d of [10, 15, 25, 40, 60, 80]) { for (var h of [5.2, 5.7]) { e = bot(d); once(d, h); R.head.push(e.maxhp - e.hp); } e = bot(d); once(d, 4.5); R.chest.push(e.maxhp - e.hp); }
  for (var k of ['blaster', 'scatter', 'saltrifle']) for (var a of [20, 35, 45, 60]) for (var y of [3, 5.5]) { e = bot(40); var c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), o = { x: e.x, y: e.y + y + 12 * s, z: e.z + 12 * c };
    if (k === 'saltrifle') SaltRifle.grains.push({ x: o.x, y: o.y, z: o.z, d: [0, -s, -c], left: 30, t: 0 }); else shots.push({ x: o.x, y: o.y, z: o.z, vx: 0, vy: -900 * s, vz: -900 * c, life: 0.05, dmg: 1, kind: k, g: 0 });
    him(); st(3); R.up.push((e.maxhp - e.hp) / tuned(k, 'dmg', 1)); }
  R.err = ERRORS; return R;`,
  v => clean(v) && v.head.every(x => x === 4) && v.chest.every(x => x === 2) && v.up.every((x, i) => x === (i % 2 ? i < 8 ? 2 : 1.5 : 1)));

// pinAt(e, y, a, d, o): his Pin Rifle, d cm off e, a degrees above it (below: less than 0), the crosshair on height y of its middle line, or o.z cm this
// side of it (its face: 0.5; its chest: 0.6); what it lost. o.hip: from the hip (at random within its spread), else through the scope. o.by: another's pin
const PIN = `
var pinAt = (e, y, a, d, o) => { o = o || {}; var c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); e.dead = false; e.hp = e.maxhp; e.headshot = 0;
  var ex = e.x, ey = e.y + y + d * s, ez = e.z + (o.z || 0) + d * c, l = [0, -s, -c];
  if (o.by) { var b = o.by; b.x = ex; b.z = ez; b.y = ey - 5.2; b.eye = 5.2; b.scoped = true; b.weapon = 'rifle'; b.ammo = { rifle: 9 }; b.aimYaw = 0; Bots.shoot(b, l, d); b.x = b.z = 20; b.y = 500; }
  else { p.zoom = o.hip ? 1 : Rifle.tune.zoom; Rifle.shoot({ ex, ey, ez, look: l, Rx: 1, Rz: 0 }); }
  return e.maxhp - e.hp; };
`;
DMT('the Pin Rifle: from 30 to 65 degrees above and 12 to 60 cm off, the crosshair on the chest (3) or the belly (2), and from 65 below to 65 above on the front of the chest up to the shoulders (3, 4 and 4.5), it takes 12 of an exterminator\'s 24 and is no headshot, his or another exterminator\'s; from the floor of a shelf over it too, the trigger pulled',
  PIN + `st(5); var R = { his: [], theirs: [], marks: 0 }, e = bot(40), o = spawn('exterminator', 20, 500, 20, { brain: 'stand', bot: { name: 'Test' }, noTouch: true });
  for (var a of [30, 45, 55, 65]) for (var d of [12, 30, 60]) for (var y of [2, 3]) { R.his.push(pinAt(e, y, a, d)); if (e.headshot) R.marks++; R.theirs.push(pinAt(e, y, a, d, { by: o })); }
  for (var a of [-65, -55, -45, -20, 0, 20, 45, 65]) for (var y of [3, 4, 4.5]) { e.y = a < 0 ? 530 : 500; R.his.push(pinAt(e, y, a, 25, { z: 0.6 })); if (e.headshot) R.marks++; R.theirs.push(pinAt(e, y, a, 25, { z: 0.6, by: o })); e.y = 500; }
  enemies = [e]; e.dead = false; e.hp = e.maxhp; e.headshot = 0; addBox({ x0: 140, y0: 520, z0: 228, x1: 160, y1: 522, z1: 262, mat: 'P' }); gun('rifle'); him(); p.y = 522; p.z = 230; p.zoom = 1; p.yaw = 0; p.pitch = Math.atan2(500 + 3 - 522 - EYE, 230 - e.z); K.fire = true; st(1); K.fire = false; R.pulled = e.maxhp - e.hp;
  R.err = ERRORS; return R;`,
  v => clean(v) && v.his.every(x => x === 12) && v.theirs.every(x => x === 12) && !v.marks && v.pulled === 12);

DMT('the Pin Rifle in the head kills from full life: level, from 20 to 65 degrees above and below, 12 to 280 cm off, on its face, and from level and above on the middle of the head; from the hip up close; crouched too; his and another exterminator\'s; and an exterminator\'s in his head does 12 (3 hearts)',
  PIN + `var R = { his: [], theirs: [], hip: [], low: [], lowChest: [] }, e = bot(40), o = spawn('exterminator', 20, 500, 20, { brain: 'stand', bot: { name: 'Test' }, noTouch: true });
  him(); MODES.deathmatch.safe = 0; o.scoped = true; o.weapon = 'rifle'; o.ammo = { rifle: 9 }; o.eye = 5.5; o.x = p.x; o.z = p.z - 30; var h0 = p.hp; Bots.shoot(o, [0, 0, 1], 30); R.him = h0 - p.hp; o.x = o.z = 20; p.x = 280; p.z = 280;      // (first: enough frags below end the match)
  for (var a of [0, 20, 45, 65, -20, -45, -65]) for (var d of [12, 40, 280]) for (var q of [a < 0 ? [5.6, 0.5] : [5.5, 0], [5.3, 0.5]]) { if (a < 0) e.y = 500 + d; R.his.push(pinAt(e, q[0], a, d, { z: q[1] })); R.theirs.push(pinAt(e, q[0], a, d, { z: q[1], by: o })); e.y = 500; }
  for (var i = 0; i < 20; i++) { R.hip.push(pinAt(e, 5.5, 0, 15, { hip: true }), pinAt(e, 5.5, 40, 15, { hip: true })); }
  e.h = MOVE.low.h; for (var a of [0, 30, 60, -30]) { e.y = a < 0 ? 520 : 500; R.low.push(pinAt(e, e.h - 0.5, a, 20), pinAt(e, e.h - 0.5, a, 20, { by: o })); R.lowChest.push(pinAt(e, 1.6, a, 20), pinAt(e, 1.6, a, 20, { by: o })); } e.h = 6; e.y = 500;
  R.err = ERRORS; return R;`,
  v => clean(v) && [v.his, v.theirs, v.hip, v.low].every(l => l.length && l.every(x => x === 24)) && v.lowChest.every(x => x === 12) && v.him === 3);

DMT('his Salt Shaker grains count an exterminator 1.6 cm bigger all round, his Zapper and an exterminator\'s own grains 0.8; a roach 0.8 to all',
  `var e = bot(40), o = spawn('exterminator', 20, 500, 20, { brain: 'stand', bot: { name: 'Test' }, noTouch: true }), R = {};
  var pass = (t, k, off, by) => { var h = t.hp = t.maxhp = 24; shots.push({ x: t.x + t.r + off, y: t.y + t.h / 2, z: t.z + 12, vx: 0, vy: 0, vz: -900, life: 0.05, dmg: 1, kind: k, g: 0, by: by }); him(); st(3); return t.hp < h; };
  R.salt = [pass(e, 'scatter', 1.5), pass(e, 'scatter', 1.7)]; R.zap = [pass(e, 'blaster', 0.7), pass(e, 'blaster', 1)]; R.theirs = [pass(e, 'scatter', 0.7, o), pass(e, 'scatter', 1, o)];
  var r = spawn('roach', 60, 500, 60, { brain: 'stand' }); R.roach = [pass(r, 'scatter', 0.7), pass(r, 'scatter', 1)];
  R.err = ERRORS; return R;`,
  v => clean(v) && [v.salt, v.zap, v.theirs, v.roach].every(a => a[0] === true && a[1] === false));

DMT('from full life (24, his 6 hearts) only a pin in the head, a rocket landing on a body and a poisoned punch kill: a rocket\'s blast right beside one or him takes 20 at most, as does the Cherry Bomb',
  `var R = {}, e = bot(60), o = spawn('exterminator', 20, 500, 20, { brain: 'stand', bot: { name: 'Test' }, noTouch: true }); him();
  R.life = [e.maxhp, p.maxhp]; var m = mid(e); Rocket.blast(m[0], m[1], m[2]); R.blast = e.maxhp - e.hp; R.left = e.hp > 0;
  him(); Rocket.blast(p.x, p.y + 3, p.z, o); R.him = (p.maxhp - p.hp) * Bots.tune.heart; R.punch = Hands.tune.poison.dmg; R.cherry = Cherry.dmg(0); R.pin = Rifle.tune.dmg;
  R.err = ERRORS; return R;`,
  v => clean(v) && v.life.join() === '24,6' && v.blast === 20 && v.left && Math.abs(v.him - 20) < 0.01 && v.punch >= 24 && v.cherry < 24 && v.pin < 24);

DMT('a punch does 6, his and an exterminator\'s (a heart and a half), and a leg pulled off a roach no less; the Hunt\'s and the Campaign\'s 2 (below)',
  `var R = {}, e = bot(5); gun('hands'); once(5, 4); R.his = e.maxhp - e.hp;
  e.hp = e.maxhp; Hands.leg = { type: 'roach', n: 8, t: 30, dmg: 4, reach: 12, k: 1, col: [1, 1, 1] }; once(5, 4); R.leg = e.maxhp - e.hp; Hands.leg = null;
  e = bot(5); him(); e.weapon = 'hands'; Bots.shoot(e, [0, -0.3, 0.954], 5); R.theirs = p.maxhp - p.hp; R.err = ERRORS; return R;`,
  v => clean(v) && v.his === 6 && v.leg === 6 && v.theirs === 1.5);
for (const q of [CAMP, HUNT]) test('elsewhere (' + q + ') a punch does 2, the Salt Shaker\'s 8 grains go at 240 to 300 cm/s for 0.3 s and do 1, and nothing is tested or marked as in the Deathmatch',
  q, `(() => { p.wi = p.weapons.indexOf('scatter'); p.fireCd = 0; K.fire = true; shots.length = 0; update(1 / 60); K.fire = false;
  var v = shots.map(s => Math.hypot(s.vx, s.vy, s.vz)), dt = 1 / 60;
  return { n: shots.length, slow: v.every(x => x > 200 && x < 340), step: v.every(x => x * dt / 3 <= SWEEP), life: shots.every(s => Math.abs(s.life - 0.3 + dt) < 1e-6), dmg: shots.every(s => shotDmg(s) === 1), punch: tuned('hands', 'dmg', Hands.tune.dmg), head: tuned('blaster', 'head', 0), err: ERRORS }; })()`,
  v => clean(v) && v.n === 8 && v.slow && v.step && v.life && v.dmg && v.punch === 2 && v.head === 0);

done();
