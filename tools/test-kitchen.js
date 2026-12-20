// Tests for the kitchen's Deathmatch pieces (levels/kitchen.js, Greg 12-19: "I want it to be a deathmatch arena, too"): the plank
// from the counter to the table, the one climb from the stove gap to the wall cabinet's top, the baker's rack shelf by shelf, the
// chair on the table's north side, the corridor in the right wall on into the pantry, and none of them a way off the floor
// without the gloves (the Campaign's order of tools stays). Its bots' map is tools/test-ways.js's; the match, test-deathmatch.js's.
// Run:  node tools/test-kitchen.js
'use strict';
const { test, done } = require('./harness');
const C = '?mode=campaign&noe&god', G = C + '&all';
const PRE = `var hop = (yaw, n) => { deg(yaw); K.w = true; st(4); J.jump = true; st(n || 30); K.w = false; st(25); return pos().y; };
var walk = (yaw, n) => { deg(yaw); K.w = true; st(n); K.w = false; st(10); };
var climb = (yaw, y) => { deg(yaw); K.grab = true; K.w = true; var top = null; for (let i = 0; i < 900 && !top; i++) { st(1); if (p.onGround && p.y >= y) top = pos(); } K.w = false; K.grab = false; return top; };`;
const T = (name, q, body, ok) => test(name, q, PRE + body, ok);

T('the plank: along it from the counter down onto the table, and back up', G + '&at=268,90,50',
  `walk(180, 140); var down = pos(); walk(0, 140); [down, pos(), ERRORS.length]`, v => v[0].y >= 76 && v[0].y < 78 && v[0].z > 170 && v[1].y === 90 && v[1].z < 60 && v[2] === 0);
T('under the plank: the floor stays open', G + '&at=268,0,150', `walk(0, 100); pos()`, v => v.y === 0 && v.z < 62);
T('the stove gap: one climb, with the gloves, from the floor to the wall cabinet\'s top (by the back wall); further out, onto the counter', G + '&at=295,0,10',
  `var a = climb(-90, 199); p.x = 295; p.y = 0; p.z = 30; p.cling = null; st(20); var b = climb(-90, 89); [a, b]`, v => v[0] && v[0].y === 200 && v[1] && v[1].y === 90);
T('the north chair: up a front leg onto the seat (the gloves)', G + '&at=286.5,0,166', `climb(0, 40)`, v => v && v.y === 45);
T('  from the seat up the two cookbooks stacked on it', G + '&at=300,55,140', `st(10); deg(180); K.w = true; st(30); J.jump = true; st(14); K.w = false; st(30); pos()`, v => v.y === 65);
T('  and from the top one onto the table', G + '&at=300,65,152', `st(10); deg(180); K.w = true; st(4); J.jump = true; st(30); K.w = false; st(30); pos()`, v => v.y === 76);
T('the rack: from the table onto the shelf at 82, then shelf by shelf: steps up to the top, and down to the bottom', G + '&at=290,76,245',
  `var a = hop(180, 60); p.z = 276; walk(90, 90); var up = [hop(90), hop(180, 20), hop(-90, 30)];
   p.x = 236; p.y = 116; p.z = 276; p.vy = 0; st(5); walk(90, 120); var down = pos().y;
   [a, up, down]`, v => v[0] === 82 && String(v[1]) === '93,104,116' && v[2] < 116);
T('the rack: from shelf 48 up its steps to 82', G + '&at=300,48,276', `walk(-90, 90); [hop(-90), hop(180, 20), hop(90, 30)]`, v => String(v) === '59,70,82');
T('the rack: walk under its bottom shelf', G + '&at=300,0,255', `walk(180, 60); pos()`, v => v.y === 0 && v.z > 290);
T('the corridor in the right wall: from the mouse hole on past the filling, out on the pantry side of the door', G + '&at=390,0,125',
  `walk(90, 40); walk(180, 150); walk(90, 60); pos()`, v => v.x > 420 && v.y === 0);
T('no gloves: from the floor, not onto the rack, the north chair, the stove gap\'s climb or the plank', C,
  `var r = [];
   for (const [x, z, yaw] of [[300, 255, 180], [286.5, 125, 180], [295, 10, -90], [268, 160, 0]]) { p.x = x; p.y = 0; p.z = z; p.vx = p.vz = 0; p.cling = null; st(5);
     deg(yaw); K.grab = true; K.w = true; for (let i = 0; i < 4; i++) { J.jump = true; st(40); } K.w = false; K.grab = false; st(40); r.push(p.y); }
   [p.gloves, r]`, v => v[0] === false && v[1].every(y => y < 5));
T('the arena\'s find places: in the room, each over something to stand on, none inside a box', C,
  `var F = L.arena.finds; [F.length, F.filter(f => !pointSolid(f.x, f.y - 3 - 0.5, f.z) || pointSolid(f.x, f.y, f.z)).map(f => [f.x, f.y, f.z].join())]`,
  v => v[0] >= 16 && v[1].length === 0);
done();
