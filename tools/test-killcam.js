// Tests for the killcam (js/killcam.js). The harness turns the death beat, and the killcam with it, off in every other test: these name death=on.
// Run:  node tools/test-killcam.js
'use strict';
const { test, done } = require('./harness');
const DM = '?mode=deathmatch&level=den&death=on';
const PRE = `
var sec = n => st(Math.round(n * 60)), r2 = v => +v.toFixed(2), bot = i => GAME.game.rows[i || 0].body;
var still = () => { for (const e of enemies) if (e.bot) { e.gunCd = 999; e.stunT = 999; } };
var safe = n => { for (var i = 0; i < n * 60; i++) { p.inv = 1; st(1); } };      // (sec, but none of them can frag him before the test does, nor for a second after: a shot on its way)
var fragged = (e, what) => { p.inv = 0; Bots.hurtHim(e, 99, e.x, e.z, what); };      // (one hit that takes all his hearts)
var untilOn = () => { var n = 0; while (Death.on && !Killcam.on && n < 200) { st(1); n++; } return r2(n / 60); };
var untilOver = f => { var n = 0; while (Death.on && n < 600) { st(1); if (f) f(n); n++; } return r2(n / 60); };
`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, opts);
const clean = v => v.err && !v.err.length;

T('a frag: he drops for a second, then 3.7 s of it through the killer\'s eyes with its name and weapon, then he is back with his hearts', DM,
  `safe(8); still(); var e = bot(1), name = GAME.game.rows[1].name; fragged(e, 'rocket'); var a = { on: Death.on, armed: Killcam.armed, len: Death.len, deaths: GAME.game.you.deaths };
   var drop = untilOn(), shot = Killcam.shot && { name: Killcam.shot.name === name, what: Killcam.shot.what }; var ran = untilOver();
   return { a, drop, shot, ran, back: !GAME.game.you.down, hp: p.hp, on: Killcam.on, shotGone: Killcam.shot === null, frags: GAME.game.rows[1].frags, err: ERRORS };`,
  v => clean(v) && v.a.on && v.a.armed && v.a.len === 1 && v.a.deaths === 1 && Math.abs(v.drop - 1) < 0.05 && v.shot.name && v.shot.what === 'rocket' && Math.abs(v.ran - 3.7) < 0.1 && v.back && v.hp === 6 && !v.on && v.shotGone && v.frags === 1);

T('its picture is the killer\'s view: the eye where it was, him in the scene as it was, the killer not in it; and everything is put back after each picture', DM,
  `safe(8); still(); var e = bot(0), was = { x: p.x, y: p.y, z: p.z }, seen = []; fragged(e, 'blaster'); untilOn();
   var d0 = window.draw, own = [p, EYE, enemies, corpses, shots, parts, shake]; var real = drawBug, bodies = [];
   var spy = null; on('draw', () => { if (Killcam.drawing) seen.push({ eye: [r2(R.cam.E[0]), r2(R.cam.E[2])], him: enemies.concat(corpses).filter(b => b.bot && b.bot.name === 'You').map(b => [r2(b.x), r2(b.z)])[0], killer: enemies.some(b => b.bot && b.bot.name === Killcam.shot.name), gun: p.weapons[p.wi], n: enemies.length }); });
   var kept = true; for (var i = 0; i < 160; i++) { st(1); own = [p, EYE, enemies, corpses, shots, parts, shake]; var rk = Rocket.rockets.length; Killcam.draw(); var now = [p, EYE, enemies, corpses, shots, parts, shake]; if (now.some((v, k) => v !== own[k]) || Rocket.rockets.length !== rk || Killcam.drawing) kept = false; }
   var s = seen[80]; return { kept, n: seen.length, s, eyeOff: r2(Math.hypot(s.eye[0] - e.x, s.eye[1] - e.z)), himOff: r2(Math.hypot(s.him[0] - was.x, s.him[1] - was.z)), killer: seen.some(q => q.killer), err: ERRORS };`,
  v => clean(v) && v.kept && v.n === 160 && v.himOff < 1 && !v.killer);

T('what it shows is what happened: his place and the killer\'s at each moment of the replay, to a few cm', DM,
  `var path = []; for (var i = 0; i < 480; i++) { K.w = i % 120 < 80; p.yaw += 0.02; p.inv = 9; st(1); path.push([time, p.x, p.z, bot(2) && bot(2).x, bot(2) && bot(2).z, bot(2) && !bot(2).dead]); } K.w = false;
   if (!bot(2) || bot(2).dead) return { skip: true, err: ERRORS }; still(); var id = bot(2); fragged(id, 'blaster'); untilOn(); var worst = 0, worstK = 0, n = 0;
   on('draw', () => { if (!Killcam.drawing) return; var u = Killcam.shot.u, q = path.reduce((a, b) => Math.abs(b[0] - u) < Math.abs(a[0] - u) ? b : a); if (Math.abs(q[0] - u) > 0.02 || !q[5]) return; var h = enemies.find(b => b.bot && b.bot.name === 'You'); if (!h) return; n++; worst = Math.max(worst, Math.hypot(h.x - q[1], h.z - q[2])); worstK = Math.max(worstK, Math.hypot(p.x - q[3], p.z - q[4])); });
   for (i = 0; i < 170; i++) { st(1); Killcam.draw(); } return { worst: r2(worst), worstK: r2(worstK), n, err: ERRORS };`,
  v => clean(v) && (v.skip || (v.n > 100 && v.worst < 3 && v.worstK < 3)));

T('jump or fire skips it, but not a button held from before, and not in its first quarter second', DM,
  `safe(8); still(); K.fire = true; st(2); still(); fragged(bot(0)); untilOn(); sec(0.5); var held = Killcam.on; K.fire = false; st(2); K.fire = true; st(1); K.fire = false; var fire = !Death.on && p.hp === 6;
   safe(4); still(); fragged(bot(1)); untilOn(); J.jump = true; st(1); var early = Killcam.on; J.jump = false; sec(0.4); J.jump = true; st(1); var jump = !Death.on; J.jump = false;
   safe(4); still(); fragged(bot(0)); sec(0.85); J.jump = true; st(1); J.jump = false; var n = 0; while (Death.on && n < 200) { if (Killcam.on) n = 999; st(1); n++; } return { held, fire, early, jump, drop: n < 200, err: ERRORS };`,
  v => clean(v) && v.held && v.fire && v.early && v.jump && v.drop);

T('his own doing (a fall, his own rocket) has the usual death beat and no killcam', DM,
  `safe(8); still(); p.inv = 0; hurt(99, p.x + 1, p.z); var a = [Death.on, Killcam.armed, Death.len]; var n = untilOver(() => { if (Killcam.on) a.push('cam'); }); return { a, n, hp: p.hp, err: ERRORS };`,
  v => clean(v) && v.a.length === 3 && v.a[0] && !v.a[1] && v.a[2] === 1.6 && Math.abs(v.n - 1.6) < 0.05 && v.hp === 6);

T('the switches: Killcam off, the usual beat; the Death scene off and it on, it plays at once; both off, back at once', DM,
  `safe(8); still(); S.killcam = false; fragged(bot(0)); var a = [Death.on, Killcam.armed, Death.len]; untilOver();
   S.killcam = true; S.deathScene = false; safe(6); still(); fragged(bot(1)); var b = [Death.on, Killcam.armed]; st(1); b.push(Killcam.on); untilOver(); var hp = p.hp;
   S.killcam = false; safe(4); still(); fragged(bot(0)); var c = [Death.on, p.hp]; S.deathScene = true; S.killcam = true; return { a, b, hp, c, err: ERRORS };`,
  v => clean(v) && v.a[0] && !v.a[1] && v.a[2] === 1.6 && v.b.join() === 'true,true,true' && v.hp === 6 && !v.c[0] && v.c[1] === 6);

T('the address: killcam=off has none; death=off has neither', '?mode=deathmatch&level=den&death=on&killcam=off',
  `safe(5); still(); fragged(bot(0)); return { a: [Death.on, Killcam.armed], err: ERRORS };`, v => clean(v) && v.a[0] && !v.a[1]);

T('fragged again as soon as he is back, or by one just come in: it starts no earlier than both were there', DM,
  `safe(8); still(); fragged(bot(0)); untilOver(); safe(1); still(); var came = time - 1; fragged(bot(1)); untilOn(); var from = Killcam.shot && Killcam.shot.from, t = Killcam.shot && Killcam.shot.t; Killcam.draw(); return { late: from >= came - 0.1 || t - from <= 0.71, len: r2(t - from), err: ERRORS };`,
  v => clean(v) && v.late && v.len >= 0.69);

T('a killer that was down, or down and back again, when its rocket got him: its last life is shown, the view stays where it fell and turns to him', DM,
  `S.frags = 0; S.mins = 10; reset(); state = 'play'; safe(8); still(); var r = GAME.game.rows[0], e = r.body, at = [e.x, e.z]; dmgEnemy(e, 999); sec(0.4); p.inv = 0; Bots.hurtHim(e, 99, e.x, e.z, 'rocket'); untilOn(); var q = Killcam.shot, far = 0, n = 0;
   on('draw', () => { if (Killcam.drawing) { n++; if (Killcam.shot.u >= Killcam.shot.cut) far = Math.max(far, Math.hypot(p.x - at[0], p.z - at[1])); } }); var a = { still: !!q.still, cut: r2(q.t - q.cut) }; untilOver(() => Killcam.on && Killcam.draw()); a.far = r2(far); a.n = n;
   safe(3); still(); r = GAME.game.rows[1]; e = r.body; at = [e.x, e.z]; dmgEnemy(e, 999); for (var i = 0; i < 400 && (r.body === e || !r.body || r.body.dead); i++) { p.inv = 9; st(1); } st(6); p.inv = 0; Bots.hurtHim(r.body, 99, e.x, e.z, 'rocket'); far = 0; untilOn(); q = Killcam.shot; var b = { waited: i, still: q && !!q.still }; untilOver(() => Killcam.on && Killcam.draw()); b.far = r2(far); return { a, b, err: ERRORS };`,
  v => clean(v) && v.a.still && v.a.far < 3 && v.a.n > 100 && (v.b.waited > 170 || (v.b.still && v.b.far < 3)));

T('one just back that shoots him: the life it did it in is shown, no view left where it fell before', DM,
  `S.frags = 0; S.mins = 10; reset(); state = 'play'; safe(8); still(); var r = GAME.game.rows[1], e = r.body; dmgEnemy(e, 999); for (var i = 0; i < 400 && (r.body === e || !r.body || r.body.dead); i++) { p.inv = 9; st(1); } var back = r.body !== e; still(); for (i = 0; i < 12; i++) { p.inv = 9; st(1); } p.inv = 0; Bots.hurtHim(r.body, 99, r.body.x, r.body.z, 'scatter'); untilOn(); var q = Killcam.shot; return { back, what: q && q.what, still: q && !!q.still, err: ERRORS };`,
  v => clean(v) && v.back && v.what === 'scatter' && v.still === false);

T('its fists are its own: no poison or leg of his on them, a punch as it threw one; his are put back', DM,
  `safe(8); still(); Hands.poison = 5; var pu = Hands.punch, e = bot(0); e.weapons = ['hands']; e.weapon = 'hands'; st(10); e.gunCd = 0.3; st(3); var seen = []; fragged(e, 'hands'); untilOn(); var h = [Hands.punch, Hands.poison, Hands.leg]; on('draw', () => { if (Killcam.drawing) seen.push([Hands.poison, Hands.leg, Hands.punch.t < 5]); });
   for (var i = 0; i < 200 && Killcam.on; i++) { st(1); var q = [Hands.punch, Hands.poison, Hands.leg]; if (Killcam.on) Killcam.draw(); if (q.some((x, k) => x !== [Hands.punch, Hands.poison, Hands.leg][k])) seen.push('left'); } return { n: seen.length, clean: seen.every(s => s[0] === 0 && s[1] === null), punched: seen.some(s => s[2]), err: ERRORS };`,
  v => clean(v) && v.n > 100 && v.clean && v.punched);

T('fire pressed in the drop before it may be skipped, and held: no skip; pressed anew: a skip', DM,
  `safe(8); still(); fragged(bot(0)); sec(0.3); K.fire = true; untilOn(); sec(0.8); var held = Killcam.on; K.fire = false; st(1); K.fire = true; st(1); K.fire = false; return { held, gone: !Death.on, err: ERRORS };`,
  v => clean(v) && v.held && v.gone);

T('the match ends under it: it stops, and the board is up; a new match starts clean', DM,
  `S.frags = 0; S.mins = 5; reset(); state = 'play'; safe(8); still(); fragged(bot(0)); untilOn(); var on = Killcam.on; time += 400; for (var i = 0; i < 30 && Killcam.on; i++) st(1); var off = !Killcam.on && !Death.on; reset(); state = 'play'; stDraw(5); return { on, off, armed: Killcam.armed, err: ERRORS };`,
  v => clean(v) && v.on && v.off && !v.armed);

T('a cherry bomb thrown from behind something: the view turns to him before the hit', DM,
  `safe(8); still(); var e = bot(0); e.aimYaw += 2.5; sec(0.2); still(); e.aimYaw = Math.atan2(p.x - e.x, -(p.z - e.z)) + 2; sec(0.1); e.aimYaw = Math.atan2(p.x - e.x, -(p.z - e.z)) + 2; st(3); fragged(e, 'cherry'); untilOn(); var aim = !!Killcam.shot.aim, off = null;
   on('draw', () => { if (Killcam.drawing && Killcam.shot.u >= Killcam.shot.t - 0.1 && Killcam.shot.u < Killcam.shot.t) { var h = enemies.find(b => b.bot && b.bot.name === 'You'), y = Math.atan2(h.x - p.x, -(h.z - p.z)) - p.yaw; off = Math.abs(Math.atan2(Math.sin(y), Math.cos(y))); } });
   untilOver(() => Killcam.on && Killcam.draw()); return { aim, off: off === null ? null : r2(off), err: ERRORS };`,
  v => clean(v) && v.aim && v.off !== null && v.off < 0.3);

for (const lv of ['den', 'kingdom', 'workshop', 'kitchen', 'worksite'])
  T(lv + ': forty seconds of him being fragged, every picture drawn: nothing throws, he always comes back', '?mode=deathmatch&death=on&level=' + lv,
    `S.frags = 0; S.mins = 10; reset(); state = 'play'; var cams = 0, was = false, stuck = 0, down = 0; for (var i = 0; i < 2400; i++) { update(1 / 60); if (i % 3 === 0) { if (Killcam.on) Killcam.draw(); else if (i % 12 === 0) draw(); } if (Killcam.on && !was) cams++; was = Killcam.on; down = Death.on ? down + 1 : 0; stuck = Math.max(stuck, down); if (!Death.on && i % 240 === 0) { var e = bot(i / 240 % 3 | 0); if (e && !e.dead) fragged(e, ['rocket', 'cherry', 'rifle', 'trap', undefined][i / 240 % 5 | 0]); } } return { cams, stuck, state, broken: Object.keys(MODELS).filter(k => MODELS[k] && MODELS[k].broken), err: ERRORS };`,
    v => clean(v) && v.cams > 3 && v.stuck < 300 && !v.broken.length);
done();
