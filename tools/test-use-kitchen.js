// The kitchen's things for the Use key (levels/kitchen-use.js, js/usables.js): node tools/test-use-kitchen.js
'use strict';
const { arena } = require('./use-kit');
const K = arena('kitchen', {
  count: 7,
  prey: { stove: [330, 88, 22], tap: [189, 68, 20], plank: [268, 84, 115], pot: [246, 0, 258], board: [320, 88, 10], door: [407, 0, 230] },
  hear: ['pot', 'tap', 'board', 'plank'],      // (under the rack's edge, down in the sink, behind the board, on or under the plank)
  key: { plank: [268, 90, 52, 180, -35] }      // (down at the plank's end where it lies on the counter's edge)
});

// free(b): not inside a solid thing; hold: a body kept where it is put, out of its own mind
const MORE = `
var free = b => !solids.some(q => q.mat !== 'D' && !q.planes && b.x + b.r > q.x0 + 0.05 && b.x - b.r < q.x1 - 0.05 && b.y + b.h > q.y0 + 0.05 && b.y < q.y1 - 0.05 && b.z + b.r > q.z0 + 0.05 && b.z - b.r < q.z1 - 0.05);
var me = () => ({ x: Math.round(p.x), y: Math.round(p.y), z: Math.round(p.z), hp: p.hp, free: free(p) });
var one = at => { var [e] = keep(1); quiet(); st(2); e.brain = 'still'; setB(e, at); return e; };
// can he walk off from where he is: the farthest he gets in any of 8 directions in a second and a half
var roam = () => { var c = [p.x, p.y, p.z], far = 0; for (var a = 0; a < 8; a++) { put(c[0], c[1], c[2]); p.yaw = a * Math.PI / 4; p.pitch = 0; walk(90); far = Math.max(far, Math.hypot(p.x - c[0], p.z - c[2])); } put(c[0], c[1], c[2]); return Math.round(far); };
`;
const t = (name, body, ok) => K.test(name, MORE + body, ok);

t('the light switch: the room goes dim, the lit panels are covered, and the light comes back', `
  again(); put(265, 90, 10); var did = Use.act('lights'); st(2); var dim = R.dim, dark = Use.dark, panels = Use.thing('lights').panels.length, twice = Use.act('lights');
  sec(Use.thing('lights').secs + 0.5); return { did, dim, dark, panels, twice, after: R.dim, over: Use.dark, err: ERRORS };`,
  v => v.did && v.dim > 0.1 && v.dim < 0.4 && v.dark && v.panels === 3 && !v.twice && v.after === 1 && !v.over);

t('the burners burn whoever is among them, not the one on the front rim by the knobs, and stop', `
  again(); put(330, 88, 22); Use.act('stove'); sec(0.3); var fuse = p.hp; sec(0.8); var in1 = p.hp;
  again(); put(330, 88, 57); Use.act('stove'); sec(4); var rim = p.hp; put(330, 88, 22); sec(1);
  return { fuse, in1, rim, after: p.hp, err: ERRORS };`, v => v.fuse === 6 && v.in1 < 5 && v.in1 > 0 && v.rim === 6 && v.after === 6);

t('an exterminator among the burners dies of them, and the frag is his who turned them up', `
  var e = one([330, 88, 22]), r = e.bot; himAt(330, 88, 57); G().you.frags = 0; e.hp = e.maxhp; Use.act('stove');
  for (var f = 0; f < 200 && r.body === e && !e.dead; f++) { himAt(330, 88, 57); e.x = 330; e.y = 88; e.z = 22; e.vx = e.vy = e.vz = 0; st(1); }
  return { dead: e.dead || r.body !== e, secs: +(f / 60).toFixed(1), frags: G().you.frags, err: ERRORS };`, v => v.dead && v.frags === 1);

t('the tap washes him down the drain from the basin and from its edges, and out onto the rug, free to walk; not the one who works it', `
  var out = {};
  for (const [k, at] of Object.entries({ corner: [172, 68, 16], far: [206, 68, 44], front: [189, 90, 51], side: [164.5, 90, 30], right: [213.5, 90, 30] })) { again(); put(...at); Use.act('tap'); sec(3.5); out[k] = Object.assign(me(), { roam: roam() }); }
  again(); put(202, 90, 5); Use.act('tap'); sec(6.5); var a = me(); again(); put(176, 90, 5); Use.act('tap'); sec(6.5); return { out, a, b: me(), err: ERRORS };`,
  v => Object.values(v.out).every(q => q.free && q.y < 1 && q.z > 90 && q.z < 180 && Math.abs(q.x - 189) < 8 && q.roam > 40 && q.hp === 6) && v.a.x === 202 && v.a.y === 90 && v.b.x === 176 && v.b.y === 90);

t('the tap washes an exterminator down too (it steers in the air: back under the counter as like as not), and it goes on its way', `
  var [e] = keep(1); quiet(); setB(e, [172, 68, 16]); gone(); Use.act('tap'); var out = 0, w = null;
  for (var f = 0; f < 240 && !w; f++) { st(1); if (!out && e.z > 62 && e.y < 30) out = f; if (out && f > out + 20 && e.onGround && e.y < 3) w = [e.x, e.y, e.z].map(Math.round); }
  var ok = free(e), was = w || [0, 0, 0]; sec(5); return { out, w, ok, on: Math.round(Math.hypot(e.x - was[0], e.z - was[2])), err: ERRORS };`, v => v.out > 0 && v.w && v.w[2] > 50 && v.ok && v.on > 10);

t('the plank kicked off: who is on it comes down with it hurt, who is under it is hurt and left on top of it, both free; the way over is gone, and back after', `
  again(); put(268, 84, 115); Use.act('plank'); sec(1.5); var on = Object.assign(me(), { roam: roam() });
  again(); put(268, 0, 115); Use.act('plank'); sec(1.5); var under = Object.assign(me(), { roam: roam() });
  var cross = () => { put(268, 90, 57); p.yaw = Math.PI; p.pitch = 0; walk(130); return me(); }, gone_ = cross();
  put(100, 0, 200); sec(Use.thing('plank').back + 1); var back = Use.state('plank'), over = cross();
  return { on, under, gone_, back, over, err: ERRORS };`,
  v => v.on.hp < 5 && v.on.hp > 0 && v.on.y < 3 && v.on.free && v.on.roam > 40 && v.under.hp < 6 && v.under.hp > 0 && v.under.free && v.under.roam > 40 && v.gone_.y < 60 && v.back === 0 && v.over.y > 70 && v.over.z > 150);

t('the pot lands on who is between the rack and the table: hurt, put out of its way, free; an exterminator with one blow left is his frag', `
  again(); put(246, 0, 258); Use.act('pot'); sec(1.5); var him = Object.assign(me(), { roam: roam() }), b = Use.thing('pot').boxes[0], at = [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1].map(Math.round).join();
  var clash = L.boxes.filter(q => q !== b && q.mat !== 'D' && q.x1 > b.x0 + 0.05 && q.x0 < b.x1 - 0.05 && q.y1 > b.y0 + 0.05 && q.y0 < b.y1 - 0.05 && q.z1 > b.z0 + 0.05 && q.z0 < b.z1 - 0.05).length;
  return { him, at, clash, err: ERRORS };`, v => v.him.hp === 2 && v.him.free && v.him.roam > 40 && v.at === '236,0,250,256,14,266' && v.clash === 0);
t('the frag by the pot is his', `
  var e = one([246, 0, 258]), r = e.bot; himAt(262, 116, 288); G().you.frags = 0; e.hp = 10; Use.act('pot'); for (var f = 0; f < 80; f++) { e.hp = Math.min(e.hp, 10); if (!e.dead) { e.x = 246; e.z = 258; } st(1); }
  return { dead: e.dead || r.body !== e, frags: G().you.frags, err: ERRORS };`, v => v.dead && v.frags === 1);

t('the board tipped over the gap: who is under it is hurt and stands on it, he walks across it from the counter to the stove, and one in the gap under it gets out', `
  again(); put(320, 88.6, 5.5); Use.act('board'); st(10); var hit = me();
  again(); put(100, 0, 200); Use.act('board'); sec(0.3); put(282, 90, 10); p.yaw = Math.PI / 2; p.pitch = 0; J.jump = true; walk(8); J.jump = false; walk(37); var over = me();
  put(295, 0, 10); var gap = Object.assign(me(), { roam: roam() });
  again(); put(282, 90, 8); p.yaw = Math.PI / 2; walk(60); var without = me();
  return { hit, over, gap, without, err: ERRORS };`,
  v => v.hit.hp < 6 && v.hit.y >= 93 && v.hit.free && v.over.x > 298 && v.over.y > 85 && v.gap.free && v.gap.roam > 40 && v.without.x < 290);

t('the pantry door dropped: on one in the gap under it, hurt and put out of it; then nobody walks under it, and after it is heaved up he does', `
  again(); put(407, 0, 230); Use.act('door'); sec(0.6); var hit = Object.assign(me(), { roam: roam() });
  again(); put(392, 0, 230); Use.act('door'); sec(0.5); var go = () => { put(392, 0, 230); p.yaw = Math.PI / 2; p.pitch = 0; walk(80); return me(); }, shut = go(); put(392, 0, 230); Use.act('door'); sec(0.5); var open = go();
  return { hit, shut, open, err: ERRORS };`,
  v => v.hit.hp < 6 && v.hit.hp > 0 && v.hit.free && v.hit.roam > 40 && v.shut.x < 404 && v.open.x > 425);

t('with the door down the mouse hole still leads into the pantry and out of it, on the exterminators\' map and on his feet', `
  again(); put(100, 0, 200); Use.act('door'); sec(0.5); var n = (x, y, z) => Ways.near(x, y, z), a = n(379, 0, 216), b = n(431, 0, 241), into = Ways.route(a, b), out = Ways.route(b, a);
  put(409, 0, 170); p.yaw = Math.PI; p.pitch = 0; K.d = false; K.a = true; walk(60); K.a = false; var past = me(); p.yaw = Math.PI / 2; walk(40);
  return { into: into && into.length, out: out && out.length, past, inside: me(), err: ERRORS };`, v => v.into > 0 && v.out > 0 && v.past.z > 192 && v.inside.x > 424);

t('with any one thing out of its place every node of their map but the plank\'s own still leads to every other', `
  var out = {}, N = Ways.nodes.length, on = i => { var q = Ways.nodes[i]; return q[0] > 262 && q[0] < 274 && q[2] > 60 && q[2] < 170 && q[1] > 76 && q[1] < 92; };
  for (const k of ['plank', 'pot', 'board', 'door']) { again(); put(100, 0, 200); Use.act(k); sec(1.2); 
    // (all it can get to from the start's node, and all that can get there)
    out[k] = [0, 1].map(back => { var seen = new Set([Ways.near(300, 0, 215)]), more = true; while (more) { more = false; Ways.links.forEach((q, i) => { if (!(Ways.shut && Ways.shut[i]) && seen.has(q[back]) && !seen.has(q[1 - back])) { seen.add(q[1 - back]); more = true; } }); } var left = 0; for (var i = 0; i < N; i++) if (!seen.has(i) && !(k === 'plank' && on(i))) left++; return left; }).join(); }
  return { out, err: ERRORS };`, v => Object.values(v.out).every(n => n === '0,0'));

t('backing off hurt from someone in the kitchen, an exterminator in the pantry drops the door between them; one standing about by it heaves it up again', `
  var [e] = keep(1); quiet(); var s = job('door').spots, f = 0; setB(e, s[1]);
  for (; f < 300 && Use.state('door') === 0; f++) { himAt(340, 0, 230); e.hp = 4; e.flee = time; e.hurtBy = { who: p, t: time }; e.x = s[1][0]; e.z = s[1][2]; e.vx = e.vz = 0; st(1); }
  sec(0.4); var shut = Use.state('door'), x = e.x; gone(); f = 0; for (; f < 600 && Use.state('door') === 2; f++) { e.hp = e.maxhp; e.flee = 0; e.fled = false; e.target = null; e.hurtBy = null; if (f % 90 === 0) setB(e, s[1]); st(1); }
  return { shut, x: Math.round(x), secs: +(f / 60).toFixed(1), state: Use.state('door'), err: ERRORS };`, v => v.shut === 2 && v.x > 410 && v.state !== 2 && v.secs < 9);

t('backing off hurt over the plank, an exterminator on the counter kicks it off between itself and him', `
  var [e] = keep(1); quiet(); var s = job('plank').spots[0], f = 0; setB(e, s);
  for (; f < 300 && Use.state('plank') === 0; f++) { himAt(300, 76, 200); e.hp = 4; e.flee = time; e.hurtBy = { who: p, t: time }; e.x = s[0]; e.z = s[2]; e.vx = e.vz = 0; st(1); }
  return { state: Use.state('plank'), secs: +(f / 60).toFixed(1), err: ERRORS };`, v => v.state === 2);

t('a camper switches the lights off when it thinks of it', `
  var [e] = keep(1, 'camper'), s = job('lights').spots[0]; quiet(); gone(); setB(e, s); e.perch = null; e.siteDark = time;
  for (var f = 0; f < 600 && !Use.dark; f++) { e.perchAgain = time + 99; st(1); } return { dark: Use.dark, secs: +(f / 60).toFixed(1), err: ERRORS };`, v => v.dark);

K.done();
