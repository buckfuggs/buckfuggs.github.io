// Tests for js/stealth.js and the moods it gives the big one loose in the house (js/prowler.js): it sees him by the light on him,
// how he moves and whether it faces him; it hears him by how loud he is; it works from what it believes, so he can hide; the
// states alert, investigate, search, camp and giveup; the hollow things it never enters; the places it remembers; ?stealth=off.
// Run:  node tools/test-stealth.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,ammo,rig,models-,nav,ai,kills,huddles,prowler,stealth';
const { test, done } = require('./harness');
const Q = '?mode=hunt&noe&god&stalker=longone', NOW = Q + ',now';

const PRE = `
var e = Prowler.bug, a = e && e.ai;
var secs = s => st(Math.round(s * 60));
var putB = (x, y, z, r) => { const s = Nav.nearest(x, y + 2, z, r || 80, 2); e.x = s.x; e.y = s.y; e.z = s.z; e.up = s.up.slice(); e.nv = null; e.trail = null; Nav.attach(e); return s; };
var putP = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.onGround = true; };
var far = (q, r) => Math.round(Math.hypot(q.x - r.x, q.y - r.y, q.z - r.z));
// the moods it goes through in s seconds (until it reaches 'stop', if given)
// he goes off through the walls to (x, z), a step at a time (a jump of 60 cm in one frame reads as his being sent back to the start)
var slip = (x, z) => { for (let i = 0; i < 400 && Math.hypot(x - p.x, z - p.z) > 1; i++) { const d = Math.hypot(x - p.x, z - p.z), k = Math.min(1, 30 / d); p.x += (x - p.x) * k; p.z += (z - p.z) * k; p.vx = p.vz = 0; st(1); } };
var moods = (s, stop) => { const seen = [e.mood]; for (let i = 0; i < s * 60; i++) { st(1); if (seen[seen.length - 1] !== e.mood) seen.push(e.mood); if (stop && e.mood === stop) break; } return seen; };
// a floor spot d cm from him with a clear line to his chest
var clearAt = (d, i0) => { for (let i = i0 || 0; i < (i0 || 0) + 24; i++) { const an = i * 0.2618, dx = Math.cos(an), dz = Math.sin(an); if (raycast(p.x, p.y + 3, p.z, dx, 0, dz, d + 10)) continue;
  const s = Nav.nearest(p.x + dx * d, p.y + 2, p.z + dz * d, 14, 2); if (s && s.up[1] > 0.7) return s; } return null; };
var look = () => { e.mood = 'search'; a.places = [{ x: e.x, y: e.y, z: e.z, fav: false, hollow: -1 }]; a.srT = time + 30; a.pi = 0; a.look = 9; a.menace = 0; };      // it stands searching where it is
var hidden = () => { p.torch = false; AI.dark = true; };      // standing still in the dark with the light off
var hold = () => { e.ai.hunger = 9999; };                       // it is not sent to look
// a stand-in stalker for the senses alone: d cm in front of him, turned by 'turn' radians away from facing him
var fake = (d, turn, los) => { const f = [Math.sin(turn || 0), 0, Math.cos(turn || 0)]; return { e: { x: p.x, y: p.y, z: p.z - d, r: 6, h: 5, fwd: f, yaw: 0, ai: null }, a: { los: los !== false, d: d } }; };
var grow = (d, turn, s, los) => { const q = fake(d, turn, los); q.e.ai = q.a; for (let i = 0; i < s * 60; i++) { time += 1 / 60; Stealth.watch(q.e, q.a, 1 / 60); } return q.a; };
`;
const run = body => PRE + '(() => {' + body + '})()';
const T = (name, q, body, ok, opts) => test(name, q, run(body), ok, opts);
const near = (a, b, e) => Math.abs(a - b) <= (e === undefined ? 0.02 : e);

// ---------------- 3a: the senses ----------------
T('how visible he is: the light on him plus his flashlight, times how he moves, halved crouched', Q,
  `hold(); putP(576, 0, 252); AI.dark = false; st(2); var lit = Stealth.visibility(); p.torch = false; time += 1; var litOff = Stealth.visibility();
   AI.dark = true; time += 1; var dark = Stealth.visibility(); p.torch = true; time += 1; var torch = Stealth.visibility();
   p.vx = 55; time += 1; var walk = Stealth.visibility(); p.run = true; time += 1; var ran = Stealth.visibility(); p.run = false; p.creep = true; time += 1; var creep = Stealth.visibility();
   return [lit, litOff, dark, torch, walk, ran, creep].map(v => +v.toFixed(3));`,
  v => near(v[0], 0.3) && near(v[1], 0.24) && near(v[2], 0.015) && near(v[3], 0.135) && near(v[4], 0.45) && near(v[5], 0.81) && near(v[6], 0.225));

T('sight: walking in the light it has him in about a second from 150 cm; still in the dark with the light off it never does, not at 150, and at 70 not in 10 s; within 26 cm at once; walking in the dark at 100 cm it is his flashlight that gives him away', Q,
  `hold(); putP(576, 0, 252); AI.dark = false; p.vx = 55; var lit = grow(150, 0, 1.2); p.vx = 0;
   hidden(); var dark = grow(150, 0, 10), close = grow(70, 0, 10), touch = grow(20, 0, 0.05);
   p.vx = 55; var walkDark = grow(100, 0, 6).aware; p.torch = true; var walkTorch = grow(100, 0, 4).aware; p.vx = 0; var stillTorch = grow(100, 0, 4).aware;
   return [lit.aware, lit.sees, lit.know && lit.know.sure, dark.aware, dark.know, close.aware, touch.aware, walkDark, walkTorch, stillTorch < 0.3];`,
  v => v[0] === 1 && v[1] === true && v[2] === true && v[3] === 0 && v[4] === null && v[5] < 0.5 && v[6] === 1 && v[7] < 0.3 && v[8] === 1);

T('its cone: far off it must be facing him (turned away it sees nothing); close up it sees nearly all round; no clear line, nothing', Q,
  `hold(); putP(576, 0, 252); AI.dark = false; p.vx = 55;
   var facing = grow(300, 0, 1).aware, side = grow(300, 1.7, 3).aware, away = grow(300, 3.1, 3).aware, nearSide = grow(60, 1.6, 2).aware, nearBack = grow(60, 3.1, 3).aware, wall = grow(100, 0, 3, false).aware;
   return [facing > 0.2, side, away, nearSide, nearBack, wall];`,
  v => String(v) === 'true,0,0,1,0,0');

T('awareness falls again out of its sight; at 0.35 it believes he is there but is not sure', Q,
  `hold(); putP(576, 0, 252); AI.dark = false; p.vx = 55; var q = fake(300, 0); q.e.ai = q.a; var f = 0;
   while (!(q.a.aware >= 0.35) && f++ < 600) { time += 1 / 60; Stealth.watch(q.e, q.a, 1 / 60); } time += 1 / 60; Stealth.watch(q.e, q.a, 1 / 60);
   var k = q.a.know && [q.a.know.sure, q.a.know.by, q.a.sees]; q.a.los = false; var up = q.a.aware; for (var i = 0; i < 60; i++) { time += 1 / 60; Stealth.watch(q.e, q.a, 1 / 60); }
   return [k, +(up - q.a.aware).toFixed(2)];`,
  v => String(v[0]) === 'false,sight,false' && near(v[1], 0.2, 0.02));

T('hearing: running carries 275 cm (137 through a wall), walking 110, a crouched shuffle 55; a shot 330; and it then believes something is there', Q,
  `hold(); putP(576, 0, 252); hidden();
   var hears = (d, n, los) => { p.noise = n; var q = fake(d, 0, los); q.e.ai = q.a; time += 1; Stealth.watch(q.e, q.a, 1 / 60); return !!q.a.hn; };
   var out = [hears(270, 0.5), hears(280, 0.5), hears(130, 0.5, false), hears(145, 0.5, false), hears(105, 0.2), hears(115, 0.2), hears(50, 0.1), hears(60, 0.1)]; p.noise = 0;
   st(4); var s = clearAt(190); putB(s.x, s.y, s.z, 6); var shot = Stealth.heard(e, p.x, p.y + 3, p.z, 0.6), k = [a.know.sure, a.know.by, far(a.know, { x: p.x, y: p.y + 3, z: p.z })]; a.know = null; a.hn = false;
   var faint = Stealth.heard(e, p.x, p.y + 3, p.z, 0.3), none = a.know;
   return [out.join(), shot, k.join(), faint, none];`,
  v => v[0] === 'true,false,true,false,true,false,true,false' && v[1] === true && v[2] === 'false,noise,0' && v[3] === false && v[4] === null);

T('in the house: he walks in the light 150 cm from it and it comes for him; he stands in the dark with his light off and it does not', Q,
  `hold(); putP(576, 0, 252); AI.dark = false; st(4); var s = clearAt(150); putB(s.x, s.y, s.z, 10); st(8);
   var lit = [e.mood]; for (var f = 0; f < 480 && !/stalk|strike|fight/.test(e.mood); f++) { K.d = f % 40 < 20; K.a = !K.d; st(1); if (lit[lit.length - 1] !== e.mood) lit.push(e.mood); } K.d = K.a = false; var knows = a.know && a.know.sure && far(a.know, p) < 60;
   reset(); state = 'play'; e = Prowler.bug; a = e.ai; hold(); putP(576, 0, 252); hidden(); st(4); s = clearAt(150); putB(s.x, s.y, s.z, 10);
   var dark = [e.mood], least = 1e9; for (var f = 0; f < 480; f++) { st(1); least = Math.min(least, a.d); if (least < 30) break; if (dark[dark.length - 1] !== e.mood) dark.push(e.mood); }
   return { lit, knows, dark, least, aware: a.aware, err: ERRORS };`,
  v => v.err.length === 0 && /stalk|strike|fight/.test(v.lit[v.lit.length - 1]) && v.knows && (v.least < 30 || (v.dark.join() === 'roam' && v.aware === 0)));

T('?stealth=off: the old stalker, which always knows where he is', NOW + '&stealth=off',
  `putP(576, 0, 252); hidden(); var ms = moods(3), d0 = a.d; secs(6); return { on: Stealth.on, ms, nearer: a.d < d0 || a.d < 120, know: a.know, err: ERRORS };`,
  v => v.err.length === 0 && v.on === false && v.ms.includes('stalk') && v.nearer && v.know === undefined);

// ---------------- 3b: the states ----------------
T('the hunger sends it to look at a place 150 to 300 cm from him, not at him: roam, investigate, search, giveup, roam; hidden, he is never found', Q,
  `putP(576, 0, 252); hidden(); st(4); a.hunger = 0.1; var ms = moods(1, 'investigate'), k = a.know, off = far(k, p), by = k.by;
   var rest = moods(120, 'roam'), n = a.places ? a.places.length : 0;
   return { ms, off, by, rest, n, hp: p.hp === p.maxhp, hunger: a.hunger, aware: a.aware, err: ERRORS };`,
  v => v.err.length === 0 && v.ms.join() === 'roam,investigate' && v.off >= 150 && v.off <= 310 && v.by === 'hint' && v.rest.join() === 'investigate,search,giveup,roam' && v.n >= 4 && v.n <= 6 && v.hp && v.hunger >= 25 * 0.3);

T('a noise near it: it stops and turns to it (alert, a sting), goes to look, searches round there, gives up; "IT HEARD YOU" is said once', Q,
  `hold(); putP(576, 0, 252); hidden(); st(8); var m = mid(e), at = { x: m[0] + 60, y: m[1], z: m[2] }; fire('noise', at.x, at.y, at.z, 0.6);
   var ms = moods(2.5, 'investigate'), k = { x: a.know.x, y: a.know.y, z: a.know.z }, by = a.know.by, said = msg && msg.title;
   var rest = moods(90, 'roam'); msg = null; fire('noise', e.x + 30, e.y, e.z, 0.6); moods(3, 'investigate');
   return { ms, off: far(k, at), by, said, rest, again: msg, err: ERRORS };`,
  v => v.err.length === 0 && v.ms.join() === 'roam,alert,investigate' && v.off === 0 && v.by === 'noise' && v.said === 'IT HEARD YOU' && v.rest.join() === 'investigate,search,giveup,roam' && v.again === null);

T('half seen (awareness over 0.35, then nothing more): it looks, and goes back to what it was doing', Q,
  `hold(); putP(576, 0, 252); hidden(); st(8); a.aware = 0.4; Stealth.know(a, e.x + 40, e.y, e.z, false, 'sight'); var ms = moods(4, 'roam');
   return { ms, hunger: a.hunger > 1000, err: ERRORS };`,
  v => v.err.length === 0 && v.ms.join() === 'roam,alert,roam' && v.hunger);

T('hunting, he gets out of its sight: it runs to where it last had him, not to him, then searches', NOW,
  `putP(576, 0, 252); AI.dark = false; st(4); var s = clearAt(140); putB(s.x, s.y, s.z, 10); secs(1.3); var m0 = e.mood, had = a.know && a.know.sure;
   var last = { x: p.x, y: p.y, z: p.z }; var t = clearAt(250, 10); hidden(); slip(t.x, t.z); var ms = moods(40, 'search'), k = a.know && far(a.know, last), him = far(e, p);
   return { m0, had, ms, k, him, err: ERRORS };`,
  v => v.err.length === 0 && /stalk|strike|fight/.test(v.m0) && v.had && v.ms[v.ms.length - 1] === 'search' && v.k < 80 && v.him > 120);

T('menace: looking for him near him too long, it backs off; a fresh hunt starts with none', Q,
  `hold(); putP(576, 0, 252); hidden(); st(8); var s = clearAt(120); putB(s.x, s.y, s.z, 10); Stealth.know(a, e.x + 50, e.y, e.z, false, 'noise'); a.hn = true;
   moods(3, 'investigate'); var m1 = e.mood; a.menace = 1; var ms = moods(1, 'giveup'); var after = [a.menace, a.aware];
   return { m1, ms, after, err: ERRORS };`,
  v => v.err.length === 0 && v.m1 === 'investigate' && v.ms[v.ms.length - 1] === 'giveup' && String(v.after) === '0,0');

T('?stalker=..,now: it starts out knowing where he is and comes', NOW,
  `putP(576, 0, 252); hidden(); var ms = moods(2.5), k = a.know && [a.know.sure, far(a.know, p) < 40];
   return { ms, k, err: ERRORS };`,
  v => v.err.length === 0 && v.ms.includes('stalk') && String(v.k) === 'true,true');

T('hurt while it looks for him: it knows where that came from', Q,
  `hold(); putP(576, 0, 252); hidden(); st(8); var s = clearAt(120); putB(s.x, s.y, s.z, 10); st(8); dmgEnemy(e, 5); st(2);
   return { mood: e.mood, sure: a.know && a.know.sure, off: a.know && far(a.know, p), err: ERRORS };`,
  v => v.err.length === 0 && /strike|fight/.test(v.mood) && v.sure && v.off < 30);

T('the hint goes to his dropped things or his body half the time, while there are any', Q,
  `hold(); putP(576, 0, 252); st(4); window.Remains = { bait: () => ({ x: 100, y: 0, z: 100 }) }; var r = Math.random;
   Math.random = () => 0.1; var a1 = Stealth.hint(); Math.random = () => 0.9; var n = 0; for (var i = 0; i < 5; i++) { Math.random = () => 0.6 + i * 0.05; var h = Stealth.hint(); if (h.bait) n++; }
   Math.random = r; delete window.Remains; return [a1.bait, a1.x, n];`,
  v => String(v) === 'true,100,0');

// ---------------- 3c: hiding ----------------
T('the hollow things: Stealth.hollowAt knows them; a search looks at their mouths from outside; the three big ones would otherwise fit on the map', Q,
  `hold(); var n = L.huddles.length, inBox = Stealth.hollowAt(189, 4, 188), out = Stealth.hollowAt(189, 4, 150), m = Stealth.mouth(inBox);
   var pl = Stealth.places(e, { x: 189, y: 0, z: 150 }), mouths = pl.filter(q => q.hollow >= 0), inside = pl.filter(q => Stealth.hollowAt(q.x, q.y + 2, q.z) >= 0).length;
   return { n, name: L.huddles[inBox].what, out, m: m.map(Math.round).join(), places: pl.length, mouths: mouths.length, inside, err: ERRORS };`,
  v => v.err.length === 0 && v.n >= 7 && v.name === 'the cardboard box' && v.out === -1 && v.m === '189,0,150' && v.places >= 4 && v.places <= 6 && v.mouths >= 1 && v.inside === 0);

T('he hides deep in the cardboard box with it on him: it camps at the mouth and never comes in, never touches him, then gives up', NOW,
  `putP(189, 1, 190); AI.dark = false; st(4); putB(189, 0, 120, 30); st(6); var ms = [], worst = Infinity, inside = 0, hp = p.hp;
   for (var i = 0; i < 60 * 50 && !(ms.includes('giveup') && e.mood === 'roam'); i++) { st(1); if (ms[ms.length - 1] !== e.mood) ms.push(e.mood); if (Stealth.hollowAt(e.x, e.y + 2, e.z) >= 0) inside++; for (var q of e.segs) if (Stealth.hollowAt(q[0], q[1], q[2]) >= 0 && q[2] > 172) inside++; worst = Math.min(worst, a.d); }
   var m = Stealth.mouth(Stealth.hiding());
   return { ms, inside, worst: Math.round(worst), hurt: hp - p.hp, heard: e.heardT > 0, err: ERRORS };`,
  v => v.err.length === 0 && v.ms.includes('camp') && v.ms.indexOf('giveup') > v.ms.indexOf('camp') && v.inside === 0 && v.worst > 15 && v.hurt === 0 && v.heard);

T('the Mother and the Jumper do not pounce into a hollow thing either', Q.replace('longone', 'mother') + ',now',
  `var out = {}; for (var kind of ['mother', 'jumper']) { if (kind === 'jumper') { reset(); state = 'play'; enemies.splice(enemies.indexOf(Prowler.bug), 1); } e = Prowler.bug; a = e.ai;
     putP(189, 1, 190); AI.dark = false; st(4); putB(189, 0, 110, 30); a.hunger = 0.01; a.now = true; var inside = 0, ms = [];
     for (var i = 0; i < 60 * 25; i++) { st(1); if (ms[ms.length - 1] !== e.mood) ms.push(e.mood); if (Stealth.hollowAt(e.x, e.y + 2, e.z) >= 0) inside++; }
     out[e.type] = [inside, ms.includes('camp'), p.hp === p.maxhp].join(); break; }
   return { out, err: ERRORS };`,
  v => v.err.length === 0 && v.out.mother === '0,true,true');
T('the Jumper does not leap into a hollow thing', Q.replace('longone', 'jumper') + ',now',
  `putP(189, 1, 190); AI.dark = false; st(4); putB(189, 0, 110, 30); var inside = 0, ms = [];
   for (var i = 0; i < 60 * 25; i++) { st(1); if (ms[ms.length - 1] !== e.mood) ms.push(e.mood); if (Stealth.hollowAt(e.x, e.y + 2, e.z) >= 0) inside++; }
   return { inside, camp: ms.includes('camp'), hp: p.hp === p.maxhp, err: ERRORS };`,
  v => v.err.length === 0 && v.inside === 0 && v.camp && v.hp);

T('he comes out the other way while it camps: it has lost him and looks about', NOW,
  `putP(189, 1, 190); AI.dark = false; st(4); putB(189, 0, 120, 30); moods(20, 'camp'); var was = e.mood; secs(2); hidden(); secs(0.5); slip(189, 330); var ms = moods(15, 'search');      // (it may catch a glimpse of him going, 55 cm off: then it goes to where that was first)
   return { was, ms, err: ERRORS };`,
  v => v.err.length === 0 && v.was === 'camp' && /search|giveup/.test(v.ms.join()) && !v.ms.includes('strike') && !v.ms.includes('fight'));
T('he comes out past it in the light: it sees him go and is after him', NOW,
  `putP(189, 1, 190); AI.dark = false; st(4); putB(189, 0, 120, 30); moods(20, 'camp'); var was = e.mood; secs(1); slip(189, 148); K.d = true; var ms = moods(3); K.d = false;
   return { was, ms, err: ERRORS };`,
  v => v.err.length === 0 && v.was === 'camp' && /stalk|strike|fight/.test(v.ms.join()));

T('it learns his hiding spots: hidden 3 s in the box and searched for there, the box counts; the next search goes to its mouth first, and says so once', Q,
  `hold(); hidden(); putP(189, 1, 190); p.creep = true; p.h = 4.2; secs(3.5); Stealth.searched(189, 0, 150); var n1 = Stealth.spots.get('h' + Stealth.hiding()).n;
   Stealth.searched(189, 0, 150); var r = Math.random; Math.random = () => 0.3; var pl = Stealth.places(e, { x: 250, y: 0, z: 110 }); Math.random = () => 0.95; var pl2 = Stealth.places(e, { x: 250, y: 0, z: 110 }); Math.random = r;
   putB(189, 0, 130, 30); Stealth.know(a, 250, 0, 110, false, 'noise'); a.hn = true; var ms = moods(60, 'giveup'), said = Stealth.told.remembers === true;
   var faded = (time += 600, Stealth.places(e, { x: 250, y: 0, z: 110 })[0].fav);
   return { n1, first: [pl[0].hollow === Stealth.hiding(), pl[0].fav], chance: pl2[0].hollow === Stealth.hiding() && pl2[0].v < 0, ms, said, faded, err: ERRORS };`,
  v => v.err.length === 0 && v.n1 === 1 && String(v.first) === 'true,true' && v.chance === false && v.ms.includes('search') && v.said && v.faded === false);

T('a huddle bursting out is a noise of 0.5 that it hears; one huddle\'s rush does not wake the next', Q + '&huddles=all',
  `hold(); hidden(); putP(576, 0, 252); st(4); var got = []; on('noise', (x, y, z, l) => got.push(l)); var hd = Huddles.list[0], m = Stealth.mouth(L.huddles.indexOf(hd.h));
   putB(m[0], m[1], m[2] , 60); st(8); var woke0 = Huddles.list.filter(h => h.awake).length; Huddles.wake(hd, 'test'); var ms = moods(3, 'investigate');
   return { got, woke: Huddles.list.filter(h => h.awake).length - woke0, ms, by: a.know && a.know.by, err: ERRORS };`,
  v => v.err.length === 0 && v.got[0] === 0.5 && v.woke === 1 && v.ms.includes('alert') && v.by === 'noise');

T('the motion tracker shows it only while it moves or for 2 s after he hears it, and its colour says its mood', Q,
  `hold(); hidden(); putP(576, 0, 252); st(4); var s = clearAt(120); putB(s.x, s.y, s.z, 10); BRAINS.prowler0 = BRAINS.prowler; BRAINS.prowler = () => {}; e.mood = 'giveup'; secs(3);
   var TR = GAME.tracker, still = TR.list.includes(e); e.heardT = time; secs(0.5); var heard = TR.list.includes(e); secs(3.6); var later = TR.list.includes(e);      // (in 'giveup' it makes no sound of its own)
   var colour = mood => { e.mood = mood; e.heardT = time; secs(0.3); var cols = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'arc' ? ((x, y, r) => { if (r > 4.5 && r < 8.5) cols.push(t.fillStyle); }) : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', c, 960, 540); return cols.find(q => /^#(aab2c0|ffb84a|ff4a36)$/.test(q)); };
   var cols = ['roam', 'search', 'stalk', 'camp'].map(colour);
   return { still, heard, later, cols, err: ERRORS };`,
  v => v.err.length === 0 && v.still === false && v.heard === true && v.later === false && v.cols.join() === '#aab2c0,#ffb84a,#ff4a36,#ff4a36');

T('how frightening it is (the heartbeat, the pulse): by its mood and how near; the HUD draws its eye, the light gem and the red edge', NOW,
  `putP(576, 0, 252); AI.dark = false; st(4); var s = clearAt(100); putB(s.x, s.y, s.z, 10); secs(1.3); var hunt = Stealth.dread(), m = e.mood; stDraw(2);
   e.mood = 'search'; var look = Stealth.dread(); e.mood = 'roam'; var roam = Stealth.dread(); a.d = 400; var farOff = Stealth.dread(); e.mood = m;
   return { hunt: hunt > 0.6, look: look > 0.4 && look < hunt, roam: roam < look, farOff, err: ERRORS };`,
  v => v.err.length === 0 && v.hunt && v.look && v.roam && v.farOff === 0);

// ---------------- 12-16: the moment it sees him ----------------
T('it sees him while it looks about: it freezes for a beat (spotted), facing him, before it comes; the HUD flashes, the eye jumps with a "!", "IT SEES YOU" once', Q,
  `hold(); putP(576, 0, 252); AI.dark = false; st(4); var s = clearAt(100); putB(s.x, s.y, s.z, 10); st(4); a.aware = 0.9; Stealth.know(a, p.x, p.y, p.z, false, 'noise'); look();
   var ms = moods(4, 'spotted'), t0 = time, x0 = e.x, z0 = e.z, said = msg && msg.title, flash = time - Stealth.spotT;
   var texts = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'fillText' ? (x => texts.push(x)) : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', c, 960, 540);
   var held = 0; while (e.mood === 'spotted' && held < 120) { st(1); held++; } var moved = Math.round(Math.hypot(e.x - x0, e.z - z0)), after = e.mood;
   return { ms, said, flash, bang: texts.includes('!'), held, moved, after, err: ERRORS };`,
  v => v.err.length === 0 && v.ms[v.ms.length - 1] === 'spotted' && v.said === 'IT SEES YOU' && v.flash < 0.05 && v.bang && v.held >= 36 && v.held <= 46 && v.moved < 3 && /stalk|strike/.test(v.after));

T('walked right into it, the beat is shorter; seen again soon after, shorter too; hurt during the beat, it comes at once', Q,
  `hold(); putP(576, 0, 252); AI.dark = false; st(4); var s = clearAt(20); putB(s.x, s.y, s.z, 4); st(2); var n = 0; for (; n < 60 && e.mood !== 'spotted'; n++) st(1); var close = 0; while (e.mood === 'spotted' && close < 120) { st(1); close++; }
   s = clearAt(100); putB(s.x, s.y, s.z, 10); look(); a.aware = 0.9; for (n = 0; n < 120 && e.mood !== 'spotted'; n++) st(1); var again = 0; while (e.mood === 'spotted' && again < 120) { st(1); again++; }
   look(); a.spotAt = -99; a.aware = 0.9; for (n = 0; n < 120 && e.mood !== 'spotted'; n++) st(1); var was = e.mood; dmgEnemy(e, 1); st(2);
   return { close, again, was, hurt: e.mood, err: ERRORS };`,
  v => v.err.length === 0 && v.close >= 24 && v.close <= 30 && v.again >= 18 && v.again <= 24 && v.was === 'spotted' && /strike|fight/.test(v.hurt));

T('searching, it sniffs him out within 40 cm in the dark (spotted), not at 60; in the box with it at the mouth, it camps', Q,
  `hold(); putP(576, 0, 252); hidden(); p.creep = true; p.h = 4.2; st(4); var s = clearAt(33); putB(s.x, s.y, s.z, 4); st(2); look(); var near = moods(2, 'spotted');
   reset(); state = 'play'; e = Prowler.bug; a = e.ai; hold(); putP(576, 0, 252); hidden(); p.creep = true; p.h = 4.2; st(4); s = clearAt(62); putB(s.x, s.y, s.z, 4); st(2); look(); var farOff = moods(3), aw = a.aware;
   reset(); state = 'play'; e = Prowler.bug; a = e.ai; hold(); hidden(); putP(189, 1, 175); st(4); putB(189, 0, 148, 10); st(2); look(); var box = moods(2, 'camp'), said = msg && msg.title;
   return { near, d: Math.round(a.d), farOff, aw, box, said, err: ERRORS };`,
  v => v.err.length === 0 && v.near[v.near.length - 1] === 'spotted' && v.farOff.join() === 'search' && v.box[v.box.length - 1] === 'camp' && v.said === 'IT SNIFFED YOU OUT');

T('it loses him as he runs: now and then it goes through the walls and comes out ahead of him, out of his sight, and makes for where he is going', Q,
  `hold(); putP(576, 0, 252); hidden(); st(4); var ahead = clearAt(200), ux = (ahead.x - p.x) / 200, uz = (ahead.z - p.z) / 200; var back = clearAt(150, 12); putB(back.x, back.y, back.z, 10); st(2);
   e.mood = 'stalk'; a.pt = time; a.sees = false; a.aware = 0.9; Stealth.know(a, p.x, p.y, p.z, true, 'sight'); a.know.vx = ux * 100; a.know.vz = uz * 100; a.los = false;
   var r = Math.random; Math.random = () => 0.1; var x0 = e.x, z0 = e.z; BRAINS.prowler(e, 1 / 60); Math.random = r;
   var jumped = Math.round(Math.hypot(e.x - x0, e.z - z0)), on = Math.round((e.x - p.x) * ux + (e.z - p.z) * uz), said = msg && msg.title, k = a.know.pred, again = a.cutT > time;
   Math.random = () => 0.1; a.know.pred = false; a.know.t = time; x0 = e.x; BRAINS.prowler(e, 1 / 60); Math.random = r; var twice = e.x !== x0 && Math.abs(e.x - x0) > 30;
   return { jumped, on, said, k, again, twice, mood: e.mood, err: ERRORS };`,
  v => v.err.length === 0 && v.jumped > 100 && v.on > 50 && v.said === 'IT WENT THROUGH THE WALLS' && v.k === true && v.again && !v.twice && v.mood === 'stalk');

T('it does not cut him off when he was walking slowly, or by chance two times in three, or while it still has a clear line to him', Q,
  `hold(); putP(576, 0, 252); hidden(); st(4); var back = clearAt(150, 12); putB(back.x, back.y, back.z, 10); st(2);
   var go = (v, rnd, los) => { e.mood = 'stalk'; a.pt = time; a.cutT = 0; a.sees = false; Stealth.know(a, p.x, p.y, p.z, true, 'sight'); a.know.vx = v; a.know.vz = 0; a.los = !!los; var x0 = e.x, z0 = e.z, r = Math.random; Math.random = () => rnd; BRAINS.prowler(e, 1 / 60); Math.random = r; return Math.hypot(e.x - x0, e.z - z0) > 30; };
   return { slow: go(30, 0.1), unlucky: go(100, 0.5), inView: go(100, 0.1, true), err: ERRORS };`,
  v => v.err.length === 0 && v.slow === false && v.unlucky === false && v.inView === false);

T('after a hunt in which it saw him it gives up but patrols near where it last had him; after a hunt on a noise, or backing off for menace, it roams the house', Q,
  `hold(); putP(576, 0, 252); hidden(); st(4); var s = clearAt(150); putB(s.x, s.y, s.z, 10); st(2); var at = { x: p.x, y: p.y, z: p.z };
   var goals = () => { var out = []; for (var i = 0; i < 60 * 40 && out.length < 4; i++) { a.hunger = 9999; st(1); if (e.mood === 'roam' && a.has && (!out.length || out[out.length - 1] !== a.gx + ',' + a.gz)) out.push(a.gx + ',' + a.gz); } return out.map(q => q.split(',').map(Number)); };
   var near = g => g.every(q => Math.hypot(q[0] - at.x, q[1] - at.z) <= 310);
   e.mood = 'search'; Stealth.know(a, at.x, at.y, at.z, true, 'sight'); a.menace = 0; a.aware = 0;
   a.places = []; a.srT = time; st(1); var m1 = e.mood, patrol = a.patrol > time, g1 = goals();
   e.mood = 'search'; Stealth.know(a, at.x, at.y, at.z, false, 'noise'); a.places = []; a.srT = time; st(1); var p2 = a.patrol > time;
   putB(s.x, s.y, s.z, 10); e.mood = 'search'; Stealth.know(a, at.x, at.y, at.z, true, 'sight'); a.menace = 1; a.places = []; a.srT = time; st(1); var p3 = a.patrol > time;      // (near him again: menace held at 1 is falling off once it is 200 cm away)
   return { m1, patrol, g1: g1.length, near1: near(g1), p2, p3, err: ERRORS };`,
  v => v.err.length === 0 && v.m1 === 'giveup' && v.patrol && v.g1 >= 2 && v.near1 && v.p2 === false && v.p3 === false);

T('Hard sharpens its wits, Easy dulls them: running heard from 300 cm only on Hard; walking in the light seen from a tenth past its Normal sight only on Hard; the beat before it comes shorter on Hard', Q,
  `hold(); putP(576, 0, 252); AI.dark = false; var d0 = S.diff, out = {};
   for (var dv of ['easy', 'normal', 'hard']) { S.diff = dv; p.noise = 0.5; var q = fake(300, 0); q.e.ai = q.a; time += 1; Stealth.watch(q.e, q.a, 1 / 60); var heard = !!q.a.hn; p.noise = 0;
     p.vx = 55; time += 1; var v = Math.min(1, Stealth.visibility()), far = (110 + 440 * v) * 1.1; var seen = grow(far, 0, 8).sees; p.vx = 0; out[dv] = [heard, seen, Stealth.diff('spot')].join(); }
   S.diff = d0; return { out, err: ERRORS };`,
  v => v.err.length === 0 && v.out.easy === 'false,false,1.4' && v.out.normal === 'false,false,1' && v.out.hard === 'true,true,0.6');

// ---------------- from the fresh-eyes review ----------------
T('the Mother gathers herself to pounce and he gets into a hollow thing meanwhile: she does not leap in, she camps', Q.replace('longone', 'mother') + ',now',
  `putP(189, 0, 140); AI.dark = false; st(4); putB(189, 0, 95, 20); st(4); e.mood = 'strike'; a.aware = 1; a.wu = 0.3; a.wq = null; putP(189, 1, 190); var hp = p.hp, inside = 0, ms = [];
   for (var i = 0; i < 180; i++) { st(1); if (ms[ms.length - 1] !== e.mood) ms.push(e.mood); if (Stealth.hollowAt(e.x, e.y + 2, e.z) >= 0) inside++; }
   return { ms, inside, hurt: hp - p.hp, air: !!a.air, err: ERRORS };`,
  v => v.err.length === 0 && v.ms.join() === 'strike,camp' && v.inside === 0 && v.hurt === 0);

T('hurt far off with no clear line to him (a glue board the other side of the house): it does not learn where he is; hurt near, it does', Q,
  `hold(); hidden(); putP(576, 0, 252); st(4); putB(189, 0, 150, 40); st(8); var d = Math.round(a.d), los = a.los; a.hurt = time; st(2); var far = [e.mood, a.know];
   var s = clearAt(120); putB(s.x, s.y, s.z, 10); st(8); a.los = false; a.hurt = time; st(1); var near = [e.mood, a.know && a.know.sure];
   return { d, los, far, near, err: ERRORS };`,
  v => v.err.length === 0 && v.d > 300 && String(v.far) === 'roam,' && /strike|fight/.test(v.near[0]) && v.near[1] === true);

T('a noise during a fight is not held over: when the fight is done it roams, it does not stop to look at an old noise', NOW,
  `putP(576, 0, 252); AI.dark = false; st(4); var s = clearAt(60); putB(s.x, s.y, s.z, 10); a.aware = 1; e.mood = 'fight'; a.ft = time + 0.5; a.hn = true; a.los = false; st(40);
   var ms = moods(1.5); return { ms, hn: a.hn, err: ERRORS };`,
  v => v.err.length === 0 && v.ms[0] === 'roam' && !v.ms.includes('alert') && v.hn === false);

T('a bottle cap thrown out of the box draws a camping stalker off, unless it has him in sight', NOW,
  `putP(189, 1, 190); AI.dark = false; st(4); putB(189, 0, 120, 30); moods(20, 'camp'); secs(1); hidden(); p.creep = true; secs(1); var sees = a.sees;
   window.Lure = { landing: true, tune: { huddle: 0.35 } }; fire('noise', e.x - 90, e.y + 1, e.z - 20, 0.55); a.know.by = 'lure'; window.Lure.landing = false; var ms = moods(3);
   delete window.Lure; return { sees, ms, to: a.know && Math.round(Math.hypot(a.know.x - e.x, a.know.z - e.z)) < 140, by: a.know && a.know.by, err: ERRORS };`,
  v => v.err.length === 0 && (v.sees || (v.ms.includes('investigate') && v.by === 'lure')));

T('?stealth=off: its own sounds are placed as before (not all round the head), and no state is kept for the senses', NOW + '&stealth=off',
  `var big = 0, at = 0, b0 = Snd.big, a0 = Snd.at; Snd.big = function () { big++; return b0.apply(this, arguments); }; Snd.at = function () { at++; return a0.apply(this, arguments); };
   putP(576, 0, 252); secs(8); Snd.big = b0; Snd.at = a0; return { big, at: at > 0, heardT: e.heardT, aware: a.aware, err: ERRORS };`,
  v => v.err.length === 0 && v.big === 0 && v.at && v.heardT === undefined && v.aware === undefined);

T('a minute of each kind hunting him as he walks about the house: nothing breaks, and it is never inside a hollow thing', Q.replace('longone', 'mother') + ',now',
  `var out = []; AI.dark = false; var way = [[576, 252], [500, 300], [430, 250], [189, 150], [300, 200]], wi = 0, inside = 0;
   for (var f = 0; f < 60 * 60; f++) { var w = way[wi]; if (Math.hypot(w[0] - p.x, w[1] - p.z) < 14 || f % 600 === 599) wi = (wi + 1) % way.length; K.w = f % 500 < 380; K.run = f % 900 > 700; p.yaw = Math.atan2(w[0] - p.x, -(w[1] - p.z)); st(1);
     if (Prowler.bug && Stealth.hollowAt(Prowler.bug.x, Prowler.bug.y + 2, Prowler.bug.z) >= 0) inside++; if (!out.includes(e.mood)) out.push(e.mood); }
   stDraw(3); return { out, inside, err: ERRORS };`,
  v => v.err.length === 0 && v.inside === 0 && v.out.length >= 3);

done();
