// The Roach Kingdom's things for the Use key in the Deathmatch (levels/kingdom-use.js, js/usables.js): the checks every arena gets
// (tools/use-kit.js), and what each thing does to a body.
// Run:  node tools/test-use-kingdom.js
'use strict';
const { arena } = require('./use-kit');
const K = arena('kingdom', {
  count: 7,
  prey: { board: [110, -100, 356], rat: [262, 0, 215], gaslift: [100, 56, 122], pizza: [268, 0, 272], ramp: [262, 30, 150] },
  hear: ['board', 'gaslift'],
  key: { board: [217, 0, 356, -90, -62] }      // (its second spot is down below, for standing it up)
});
// inside a solid where he (or an exterminator) is now
const STUCK = `var stuck = b => { var q = { x: b.x, y: b.y + 0.05, z: b.z, r: b.r - 0.05, h: b.h - 0.1 }; return L.boxes.some(k => k.mat !== 'D' && overlap(q, k)); };
var one = s => { var [e] = keep(1); quiet(); e.brain = 'still'; setB(e, s); return e; };
var hold = (e, s, n, f) => { for (var i = 0; i < n; i++) { e.x = s[0]; e.y = s[1]; e.z = s[2]; e.vx = e.vy = e.vz = 0; st(1); if (f && f()) return i; } return n; };
var frags = () => G().you.frags;
`;
const test = (name, body, ok) => K.test(name, STUCK + body, ok);

test('the towel: from the floor by its cord the room goes dark for a while, then it is morning again; it cannot be pulled again at once', `
  keep(1); quiet(); gone(); st(2); var was = R.dim, did = Use.act('towel'); st(3); var dim = R.dim, dark = Use.dark; sec(5); var mid = R.dim; sec(6);
  return { was, did, dim, dark, mid, after: R.dim, again: Use.act('towel'), err: ERRORS };`,
  v => v.was === 1 && v.did && v.dim < 0.15 && v.dark && v.mid < 0.15 && v.after === 1 && !v.again);

test('the board kicked down with him on it: he falls to the room below with it, hurt, not stuck; an exterminator under it is hurt too', `
  again(); put(150, -60, 356); st(20); var a = pos(); Use.act('board'); st(1); var hp = p.hp; sec(3); var b = pos(), s = stuck(p);
  var e = (reset(), state = 'play', st(2), one([200, -206, 356])); put(20, 0, 300); st(5); var h0 = e.hp; setB(e, [200, -206, 356]); Use.act('board'); st(1);
  return { a, hp, b, s, h0, h1: e.hp, es: stuck(e), y: e.y, err: ERRORS };`,
  v => v.a.y > -70 && v.hp < 6 && v.b.y < -200 && v.b.g && !v.s && v.h1 < v.h0 && !v.es);

test('with the board down nobody walks up out of the room below; the key at it down there stands it up, and he walks up again; or it is put back by itself', `
  again(); var up = () => { put(3, -206, 356); p.yaw = Math.PI / 2; walk(330); return pos(); };
  var a = up(); again(); Use.act('board'); st(5); var b = up(), down = Use.state('board');
  put(120, -206, 344); aim(120, -204, 353); J.use = true; st(1); J.use = false; st(2); var stood = Use.state('board'), c = up();
  again(); Use.act('board'); put(280, -206, 420); sec(21); var self = Use.state('board'), d = up();
  return { a, b, down, stood, c, self, d, err: ERRORS };`,
  v => v.a.y > -3 && v.b.y < -200 && v.down === 2 && v.stood === 0 && v.c.y > -3 && v.self === 0 && v.d.y > -3);

test('an exterminator down below with no one to fight stands the board up again; one backing off from him across the hole kicks it down, and does him no harm there', `
  var [e] = keep(1); quiet(); gone(); st(2); setB(e, node([226, -206, 338])); Use.act('board'); st(2); var down = Use.state('board'), f = 0;
  for (; f < 900 && Use.state('board') === 2; f++) { G().you.down = true; st(1); }
  var up = Use.state('board'), secs = +(f / 60).toFixed(1), s = job('board').spots[0]; setB(e, s); f = 0;
  for (; f < 300 && Use.state('board') === 0; f++) { himAt(60, 0, 356); e.hp = 4; e.flee = time; e.hurtBy = { who: p, t: time }; e.x = s[0]; e.y = 0; e.z = s[2]; e.vx = e.vz = 0; st(1); }
  return { down, up, secs, shut: Use.state('board'), him: p.hp, err: ERRORS };`, v => v.down === 2 && v.up === 0 && v.secs < 14 && v.shut === 2 && v.him === 6);

test('the rat: the cloud hurts an exterminator that stays in it, to the death, and the frag is his; it spares him who kicked it, and hurts him when it was theirs', `
  again(); var e = (reset(), state = 'play', st(2), one([262, 0, 215])), f0 = frags(), r = e.bot; put(246, 0, 238); e.hp = 9; Use.act('rat');
  for (var i = 0; i < 240 && r.body === e && e.hp > 0; i++) { setB(e, [262, 0, 215]); e.hp = i ? hp1 : 9; st(1); var hp1 = e.hp; if (i % 20 === 0) himAt(246, 0, 238); }
  var mine = { hp: p.hp, dead: e.hp <= 0 || r.body !== e, frags: frags() - f0 };
  reset(); state = 'play'; st(2); var [w] = keep(1); quiet(); w.brain = 'still'; setB(w, [246, 0, 238]); himAt(262, 0, 215); Use.act('rat', null, w); hold(w, [246, 0, 238], 60);
  return { mine, his: p.hp, itself: w.hp === w.maxhp, err: ERRORS };`,
  v => v.mine.hp === 6 && v.mine.dead && v.mine.frags === 1 && v.his < 6 && v.itself);

test('one at the very foot of the board as it is kicked is hurt once, not twice', `
  var [e] = keep(1); quiet(); e.brain = 'still'; setB(e, [14, -205, 356]); var h0 = e.hp; Use.act('board'); return { h: h0 - e.hp, y: e.y, err: ERRORS };`, v => v.h === 10);

test('the alarm clock rings for a while, over and over, loud; an exterminator backing off by it sets it off', `
  again(); var n = 0, loud = 0; on('noise', (x, y, z, l) => { if (Math.hypot(x - 181, y - 82, z - 54) < 3) { n++; loud = Math.max(loud, l); } }); Use.act('alarm'); sec(7); var rang = n, off = Use.on('alarm');
  reset(); state = 'play'; st(2); var [e] = keep(1), s = job('alarm').spots[0]; quiet(); setB(e, s); var f = 0;
  for (; f < 300 && !Use.on('alarm'); f++) { himAt(20, 76, 80); e.hp = 4; e.flee = time; e.hurtBy = { who: p, t: time }; e.x = s[0]; e.y = s[1]; e.z = s[2]; e.vx = e.vz = 0; st(1); }
  return { rang, loud, off, bot: Use.on('alarm') > 0, err: ERRORS };`, v => v.rang >= 9 && v.loud >= 0.8 && v.off === 0 && v.bot);

test('the gas lift throws him from anywhere on the seat onto the window sill, for a heart, not stuck, and by the lever at the seat himself too; an exterminator (it steers in the air) there or onto the desk', `
  var out = []; for (const s of [[100, 122], [84, 100], [116, 100], [84, 136], [116, 136], [72, 98, 74], [128, 98, 74]]) { again(); put(s[0], s[2] || 56, s[1]); var y0 = p.y; Use.act('gaslift'); st(1); var hp = p.hp, top = 0; for (var i = 0; i < 240; i++) { st(1); top = Math.max(top, p.y); } out.push([s.join(), Math.round(y0), hp, Math.round(top), Math.round(p.x), Math.round(p.y), Math.round(p.z), p.hp, stuck(p)].join(' ')); }
  reset(); state = 'play'; st(2); var [e] = keep(1); quiet(); gone(); setB(e, [100, 56, 122]); e.siteCd = time + 99; var h0 = e.hp; Use.act('gaslift'); st(3); for (var i = 0; i < 240 && !e.onGround; i++) st(1);
  var bot = [Math.round(e.x), Math.round(e.y), Math.round(e.z), h0 - e.hp, stuck(e)].join(' ');
  again(); put(82, 56, 118); aim(74, 61.7, 114); J.use = true; st(1); J.use = false; sec(3.5); return { out, ride: Math.round(p.y), bot, err: ERRORS };`,
  v => v.ride === 120 && v.out.every(o => { const q = o.split(' '); return +q[2] === 5 && +q[5] >= 119 && +q[6] < 17 && q[8] === 'false'; }) && (q => +q[1] >= 75 && +q[2] < 66 && +q[3] === 4 && q[4] === "false")(v.bot.split(" ")));

test('the pizza boxes come down on whoever is under them, him or an exterminator, and leave them beside the heap; the frag is his; him on top of them they let down, not stuck', `
  again(); put(268, 0, 272); Use.act('pizza'); sec(1); var a = pos(), s = stuck(p), top = Math.max(...Use.thing('pizza').boxes.map(b => b.y1));
  again(); put(268, 28, 314); Use.act('pizza'); sec(2); var on = pos(), os = stuck(p);
  reset(); state = 'play'; st(2); var e = one([268, 0, 272]), r = e.bot, f0 = frags(); put(246, 0, 316); setB(e, [268, 0, 272]); e.hp = 10; Use.act('pizza'); hold(e, [268, 0, 272], 45, () => e.hp <= 0 || r.body !== e);
  return { a, s, top, on, os, dead: e.hp <= 0 || r.body !== e, frags: frags() - f0, err: ERRORS };`,
  v => v.a.hp < 6 && !v.s && v.on.y < 18 && v.on.g && !v.os && v.top === 12 && (v.a.z < 256 || v.a.z > 292 || v.a.x < 250 || v.a.x > 288) && v.dead && v.frags === 1);

test('the blanket pulled down takes him down with it for a heart; the way up is shut (the bed still climbed with the gloves), then open again; an exterminator up there backing off from him pulls it down', `
  again(); var up = () => { put(222, 0, 150); p.yaw = Math.PI / 2; walk(180); return pos(); };
  var a = up(); again(); put(270, 36, 150); st(10); var on = pos(); Use.act('ramp'); sec(1); var b = pos(), s = stuck(p), c = up(); put(222, 0, 150);
  Use.act('ramp'); st(2); var back = Use.state('ramp'), d = up();
  again(); Use.act('ramp'); st(5); put(284, 9, 150); p.yaw = Math.PI / 2; K.w = true; K.grab = true; J.grab = true; st(1); J.grab = false; for (var f = 0; f < 600 && p.y < 52; f++) st(1); st(20); K.w = K.grab = false; st(20); var bed = pos();
  reset(); state = 'play'; st(2); var [e] = keep(1), q = job('ramp').spots[0]; quiet(); setB(e, q);
  for (f = 0; f < 300 && Use.state('ramp') === 0; f++) { himAt(200, 0, 150); e.hp = 4; e.flee = time; e.hurtBy = { who: p, t: time }; e.x = q[0]; e.y = q[1]; e.z = q[2]; e.vx = e.vz = 0; st(1); }
  return { a, on, b, s, c, back, d, bed, shut: Use.state('ramp'), him: p.hp, err: ERRORS };`,
  v => v.a.y > 50 && v.on.y > 25 && v.b.y < 12 && v.b.hp === 5 && !v.s && v.c.y < 12 && v.back === 0 && v.d.y > 50 && v.bed.y > 49 && v.bed.x > 289 && v.shut === 2 && v.him === 6);

K.done();
