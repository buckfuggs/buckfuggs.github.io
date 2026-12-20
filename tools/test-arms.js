// Tests for the Deathmatch's own gun numbers (js/deathmatch.js `tune.arms`, read by js/core.js tuned()): the Zapper, the Bug Spray,
// the Salt Rifle, the Hot Sauce, the rocket's blast and its maker's share of it, the poison's time; and that the Campaign and the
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

done();
