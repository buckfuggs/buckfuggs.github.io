// Tests for the Deathmatch's timed power-ups (js/powerups.js): Extra Strength, the Sugar Cube, the Tinfoil Suit, Cling Wrap.
// Run:  node tools/test-powerups.js
'use strict';
const { test, done } = require('./harness');
const DM = '?mode=deathmatch&level=den', ALONE = DM + '&noe';
const PRE = `
var P3 = Powerups.tune, power = k => GAME.slots.find(s => s.sort === 'power' && s.kind === k), sec = n => st(Math.round(n * 60));
var goTo = s => { p.x = s.at.x; p.y = s.at.y - 3; p.z = s.at.z; p.vx = p.vy = p.vz = 0; p.onGround = true; };
var heard = []; var u0 = Snd.ui; Snd.ui = function (n) { heard.push(n); return u0.apply(this, arguments); };
var bot = i => GAME.game.rows[i || 0].body, still = () => { for (const e of enemies) if (e.bot) { e.gunCd = 999; e.stunT = 999; } };
var r2 = v => +v.toFixed(2);
`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, opts);
const clean = v => v.err && !v.err.length;

for (const lv of ['den', 'kingdom', 'workshop', 'kitchen', 'worksite'])
  T(lv + ': each lies flat with its ring\'s room round it, in no solid, on no thing that moves, by the bots\' map with a way there and back, clear of everything else dealt', '?mode=deathmatch&noe&level=' + lv,
    `st(2); var bad = [], s0 = Ways.near(L.spawn.x, L.spawn.y, L.spawn.z), at = Powerups.SPOTS[LEVELNAME], places = [];
     var floor = (x, y, z) => { var h = raycast(x, y + 3, z, 0, -1, 0, 6); return h ? y + 3 - h.t : -999; };
     for (var k of ['strength', 'sugar', 'foil', 'wrap']) {
       var [x, y, z, where] = at[k], i = Ways.near(x, y, z), v = Ways.nodes[i], h = raycast(x, y + 1, z, 0, -1, 0, 3);
       for (var a = 0; a < 8; a++) if (Math.abs(floor(x + Math.sin(a * Math.PI / 4) * 3.9, y, z + Math.cos(a * Math.PI / 4) * 3.9) - y) > 0.5) bad.push(k + ' ring');
       for (var up of [1, 3, 5]) if (pointSolid(x, y + up, z)) bad.push(k + ' in a solid');
       if (Math.hypot(v[0] - x, v[2] - z) > 20 || Math.abs(v[1] - y) > 3) bad.push(k + ' off the map');
       if (!Ways.route(s0, i) || !Ways.route(i, s0)) bad.push(k + ' no way');
       if (window.Use && h && Use.things.some(t => (t.boxes || []).includes(h.b))) bad.push(k + ' on a thing that moves');
       if (GAME.slots.some(s => s.sort !== 'power' && Math.hypot(s.at.x - x, s.at.y - y - 3, s.at.z - z) < 25)) bad.push(k + ' too near another');
       if (!where) bad.push(k + ' no words');
       places.push(where);
     }
     return { bad, places, n: GAME.slots.filter(s => s.sort === 'power').length, err: ERRORS };`,
    v => clean(v) && !v.bad.length && v.n === 4);

T('first out: the foil at the start, the sugar at 0:30, the strength at 1:00, the wrap at 1:30, each with a sound and a line that says where; the same places next match', ALONE,
  `st(2); var out = () => ['strength', 'sugar', 'foil'].filter(k => power(k).k && !power(k).k.taken).join(), a = out(), n0 = heard.filter(h => h === 'power').length;
   sec(29); var b = out(); sec(1.5); var c = out(), call = Powerups.call && Powerups.call.kind + ' ' + Powerups.call.where, n1 = heard.filter(h => h === 'power').length;
   sec(5); var gone = !Powerups.call; sec(23); var d = out(); sec(2.5); var e = out(); sec(30); var w = !!power('wrap').k;
   var at = JSON.stringify(GAME.slots.filter(s => s.sort === 'power').map(s => s.at)); reset(); state = 'play'; st(2);
   return { w, a, b, c, call, n0, n1, gone, d, e, same: at === JSON.stringify(GAME.slots.filter(s => s.sort === 'power').map(s => s.at)), again: out(), err: ERRORS };`,
  v => clean(v) && v.w && v.a === 'foil' && v.b === 'foil' && v.c === 'sugar,foil' && v.call === 'sugar on the bed' && v.n0 === 0 && v.n1 === 1 && v.gone && v.d === 'sugar,foil' && v.e === 'strength,sugar,foil' && v.same && v.again === 'foil');

T('back again after it is taken: foil 45 s, sugar 60 s, strength and wrap 90 s', ALONE,
  `S.frags = 0; S.mins = 10; reset(); state = 'play'; sec(91); var got = {}; for (var k of ['foil', 'sugar', 'strength', 'wrap']) { goTo(power(k)); st(3); var t0 = time; p.x = L.spawn.x; p.y = L.spawn.y; p.z = L.spawn.z; if (power(k).k) got[k] = 'not taken'; else { for (var i = 0; i < 6000 && !power(k).k; i++) st(1); got[k] = Math.round(time - t0); } }
   return { got, err: ERRORS };`,
  v => clean(v) && v.got.foil === 45 && v.got.sugar === 60 && v.got.strength === 90 && v.got.wrap === 90);

T('they come with Health pickups off as well as on', ALONE,
  `S.dmHearts = false; reset(); state = 'play'; var a = GAME.slots.filter(s => s.sort === 'power').length; S.dmHearts = true; reset(); state = 'play'; return { a, b: GAME.slots.filter(s => s.sort === 'power').length, err: ERRORS };`,
  v => clean(v) && v.a === 4 && v.b === 4);

T('Extra Strength doubles what he deals for 15 s, then no more', DM,
  `sec(1); still(); var e = bot(), hit = () => { e.hp = 20; dmgEnemy(e, 3); return r2(20 - e.hp); }; var plain = hit(); Powerups.give(p, 'strength'); var strong = hit(); time += 14.9; var late = hit(); time += 0.2; var over = hit();
   return { plain, strong, late, over, err: ERRORS };`,
  v => clean(v) && v.plain === 3 && v.strong === 6 && v.late === 6 && v.over === 3);

T('and what an exterminator deals: to him, and to another; not to itself; a lamp or a wire is nobody\'s', DM,
  `sec(1); still(); var a = bot(0), b = bot(1); b.foil = 0; p.inv = 0; var him = () => { p.inv = 0; p.hp = 6; Bots.hurtHim(a, 4, a.x, a.z); st(2); return r2(6 - p.hp); };
   var plain = him(); st(60); Powerups.give(a, 'strength'); var strong = him();
   b.hp = 20; b.lastBy = a.bot; Hit.by = 'bot'; dmgEnemy(b, 3); var other = r2(20 - b.hp);
   a.hp = 20; a.lastBy = a.bot; Hit.by = 'bot'; dmgEnemy(a, 3); var self = r2(20 - a.hp);
   Powerups.give(p, 'strength'); b.hp = 20; Hit.by = 'wire'; dmgEnemy(b, 3); var wire = r2(20 - b.hp);
   return { plain, strong, other, self, wire, err: ERRORS };`,
  v => clean(v) && v.plain === 1 && v.strong === 2 && v.other === 6 && v.self === 3 && v.wire === 3);

T('the Tinfoil Suit takes half of each hit on him till it has soaked up 3 hearts, then it is gone; a second one is a whole one again', DM,
  `sec(1); still(); Powerups.give(p, 'foil'); var log = []; for (var i = 0; i < 5; i++) { p.inv = 0; p.hp = 6; hurt(2, p.x + 1, p.z); log.push([r2(6 - p.hp), r2(p.foil)]); }
   Powerups.give(p, 'foil'); p.foil = 5; Powerups.give(p, 'foil'); return { log, whole: p.foil, err: ERRORS };`,
  v => clean(v) && JSON.stringify(v.log) === '[[1,8],[1,4],[1,0],[2,0],[2,0]]' && v.whole === 12);

T('and of each hit on an exterminator', DM,
  `sec(1); still(); var e = bot(); Powerups.give(e, 'foil'); var log = []; for (var i = 0; i < 4; i++) { e.hp = 24; dmgEnemy(e, 10); log.push([r2(24 - e.hp), r2(e.foil)]); } return { log, err: ERRORS };`,
  v => clean(v) && JSON.stringify(v.log) === '[[5,7],[5,2],[8,0],[10,0]]');

T('the Sugar Cube fills his hearts and 6 over; those melt one every 4 s, down to his own 6 and no lower; an exterminator\'s the same', DM,
  `sec(1); still(); for (const e of enemies) e.hp = 24; p.inv = 999; p.hp = 2; Powerups.give(p, 'sugar'); var full = p.hp, e = bot(1); e.hp = 5; Powerups.give(e, 'sugar'); var eFull = e.hp; e.x = e.x; for (var i = 0; i < 480; i++) { still(); st(1); }
   var at8 = r2(p.hp), e8 = r2(e.hp); for (i = 0; i < 1200; i++) { still(); p.inv = 999; st(1); } return { full, at8, end: p.hp, eFull, e8, err: ERRORS };`,
  v => clean(v) && v.full === 12 && Math.abs(v.at8 - 10) < 0.1 && v.end === 6 && v.eFull === 48 && Math.abs(v.e8 - 40) < 0.4);

T('a poison bottle\'s cure or a heart does not take the extra hearts away', ALONE,
  `st(5); Powerups.give(p, 'sugar'); var a = p.hp; if (window.Hands && Hands.drink) Hands.drink(); return { a, b: r2(p.hp), err: ERRORS };`,
  v => clean(v) && v.b > 11);

T('a death ends all four, his and an exterminator\'s', DM,
  `sec(1); still(); for (var k of ['strength', 'sugar', 'foil', 'wrap']) Powerups.give(p, k); p.inv = 0; hurt(99, p.x + 1, p.z); sec(4); var him = [p.strong || 0, p.foil || 0, p.hp, p.wrap || 0];
   var r = GAME.game.rows[0], e = r.body; for (k of ['strength', 'sugar', 'foil']) Powerups.give(e, k); e.hp = 0.1; e.foil = 0; dmgEnemy(e, 50); for (var i = 0; i < 900 && (!r.body || r.body === e); i++) st(1);
   return { him, bot: [r.body !== e, r.body && (r.body.strong || 0), r.body && (r.body.foil || 0), r.body && r.body.hp <= r.body.maxhp], err: ERRORS };`,
  v => clean(v) && v.him[0] === 0 && v.him[1] === 0 && v.him[2] <= 6 && v.him[3] === 0 && v.bot[0] && v.bot[1] === 0 && v.bot[2] === 0 && v.bot[3]);

T('an exterminator wants each, less when it has it or is well; and takes one it stands on', DM,
  `sec(61); var e = bot(), w = k => r2(Powerups.worth(e, { kind: k })); e.hp = 24; var well = ['strength', 'sugar', 'foil'].map(w); e.hp = 6; var hurtS = w('sugar'); Powerups.give(e, 'strength'); Powerups.give(e, 'foil'); var has = [w('strength'), w('foil')];
   e = bot(1); e.strong = 0; var s = power('strength'); if (!s.k) return { taken: 'gone', well, hurtS, has, err: ERRORS }; e.x = s.at.x; e.y = s.at.y - 3; e.z = s.at.z; e.vx = e.vz = 0; for (var i = 0; i < 30 && !(e.strong > time); i++) st(1);
   return { well, hurtS, has, taken: e.strong > time, slot: !s.k, err: ERRORS };`,
  v => clean(v) && v.well.every(x => x > 1) && v.hurtS > v.well[1] && v.has[0] === 0 && v.has[1] === 0 && (v.taken === true || v.taken === 'gone'));

for (const lv of ['den', 'worksite'])
  T(lv + ': three and a quarter minutes of a match left to the exterminators: they fetch at least three of the four kinds, and nothing breaks', '?mode=deathmatch&god&level=' + lv,
    `S.frags = 0; S.mins = 10; reset(); state = 'play'; p.y = L.spawn.y; var n = { strength: 0, sugar: 0, foil: 0, wrap: 0 }, g0 = Powerups.give; var had = {}; for (var i = 0; i < 11700; i++) { update(1 / 60); for (const s of GAME.slots) if (s.sort === 'power') { if (had[s.kind] && !s.k) n[s.kind]++; had[s.kind] = !!s.k; } } return { n, state, err: ERRORS };`,
    v => clean(v) && Object.values(v.n).filter(x => x > 0).length >= 3);

T('drawn: the rings, all four lying there, his bars, the line, an exterminator with all four on', DM,
  `sec(91); stDraw(2); for (var k of ['strength', 'sugar', 'foil', 'wrap']) { Powerups.give(p, k); Powerups.give(bot(), k); } stDraw(20); return { broken: Object.values(MODELS).some(m => m && m.broken), models: ['strength', 'sugar', 'foil', 'wrap'].every(k => !!PICKMODELS[k]), err: ERRORS };`,
  v => clean(v) && !v.broken && v.models);

T('Cling Wrap: the flashlight of one that wears it lights nothing in the room, and does again after', DM,
  `sec(1); var e = bot(0), lit = () => { for (var b of enemies) if (b.bot) { b.torch = b === e; b.torchT = time + 99; b.stunT = 99; } p.inv = 9; st(1); return R.lamps.n; }; for (var b of enemies) if (b.bot) { b.torch = false; }
   e.bot.style = 'rusher'; var before = lit(); Powerups.give(e, 'wrap'); var worn = lit(); e.wrap = 0; var after = lit(); return { before, worn, after, err: ERRORS };`,
  v => clean(v) && v.before >= 1 && v.worn === v.before - 1 && v.after === v.before);

T('Cling Wrap: an exterminator that looks straight at him loses him, but not from close by, nor for good; the same for another one that wears it', DM,
  `sec(1); var e = bot(0), o = bot(1); var put = (b, x, z) => { b.x = x; b.y = 0; b.z = z; b.vx = b.vy = b.vz = 0; }, look = (t, d) => { e.seen.clear(); for (var i = 0; i < 12; i++) { e.gunCd = 99; p.inv = 9; for (var q of enemies) if (q !== e && q !== t) put(q, 20, 440); put(e, 218, 440); put(t, 218, 440 - d); if (t !== p) put(p, 20, 440); e.aimYaw = e.yaw = 0; e.aimPitch = 0; st(1); } return e.seen.has(t); };
   p.torch = true; o.torch = true; var out = { far: look(p, 110), other: look(o, 110) }; Powerups.give(p, 'wrap'); Powerups.give(o, 'wrap'); out.wrapped = look(p, 110); out.near = look(p, 40); out.otherW = look(o, 110); time += 21; out.after = look(p, 110); out.err = ERRORS; return out;`,
  v => clean(v) && v.far && v.other && !v.wrapped && v.near && !v.otherW && v.after);

T('no other mode has them', '?mode=hunt&noe', `st(5); return { n: pickups.filter(k => k.power).length, d: GAME.dealt === undefined, err: ERRORS };`, v => clean(v) && v.n === 0 && v.d);
done();
