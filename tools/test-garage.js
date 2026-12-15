// Regression tests for the Campaign's second level (the garage): what the player comes in with, the routes, the finds, the Widow.
// Run:  node tools/test-garage.js
'use strict';
const { test, done } = require('./harness');
const G = '?mode=campaign&level=garage';
// walk forward (and climb) until standing at or over y, at most n frames
const UP = (y, n) => `var top = null; K.w = true; K.grab = true; for (let i = 0; i < ${n || 900} && !top; i++) { st(1); if (p.onGround && p.y >= ${y}) top = pos(); } K.w = false; K.grab = false; top`;
// fly: jump, then hold the jetpack, steering at (x, z), until standing at or over y
const FLY = (x, z, y, n) => `J.jump = true; K.jump = true; st(2); K.jump = false; st(4); K.jump = true; var top = null; for (let i = 0; i < ${n || 400} && !top; i++) { p.yaw = Math.atan2(${x} - p.x, -(${z} - p.z)); K.w = Math.hypot(${x} - p.x, ${z} - p.z) > 2 && p.y > ${y} + 1; st(1); if (p.onGround && p.y >= ${y}) top = pos(); } K.jump = K.w = false; top`;

// ---- the level ----
test('the garage loads: the kit, the bugs, the boss, nothing thrown', G, `[LEVELNAME, ERRORS.length, p.gloves, p.grapple, p.jet, p.weapons.join(), enemies.length, crumbTotal, !!queen && queen.type, GAME.next()]`,
  v => String(v) === 'garage,0,true,true,false,blaster,scatter,44,22,matriarch,');
test('the kitchen leads on to the garage', '?mode=campaign', `[LEVELNAME, GAME.next(), CAMPAIGN.join()]`, v => String(v) === 'kitchen,garage,kitchen,garage');
test('no solid box inside another, every find on something, every bug in free air', G, `var bad = [];
  var SB = L.boxes.filter(b => b.mat !== 'D' && !b.planes);
  for (let i = 0; i < SB.length; i++) for (let j = 0; j < SB.length; j++) { const a = SB[i], b = SB[j]; if (i !== j && a.x0 >= b.x0 && a.x1 <= b.x1 && a.y0 >= b.y0 && a.y1 <= b.y1 && a.z0 >= b.z0 && a.z1 <= b.z1) bad.push('box ' + i + ' in ' + j); }
  for (const k of L.pickups) { if (pointSolid(k.x, k.y, k.z) || pointSolid(k.x, k.y + 3, k.z)) bad.push(k.kind + ' in a box at ' + [k.x, k.y, k.z]); else { const h = raycast(k.x, k.y, k.z, 0, -1, 0, 6); if (!h) bad.push(k.kind + ' in the air at ' + [k.x, k.y, k.z]); else if (h.b.mat === 'H') bad.push(k.kind + ' on something hot'); } }
  for (const [t, x, y, z] of L.enemies) { if (t === 'matriarch') continue; const d = DEFS[t]; let hit = false; for (const b of solids) if (!b.planes && x + d.r > b.x0 + 0.01 && x - d.r < b.x1 - 0.01 && z + d.r > b.z0 + 0.01 && z - d.r < b.z1 - 0.01 && y + d.h > b.y0 + 0.01 && y < b.y1 - 0.01) hit = true;
    if (hit) bad.push(t + ' in a box at ' + [x, y, z]); else if (t !== 'fly' && !raycast(x, y + 0.5, z, 0, -1, 0, 1.5)) bad.push(t + ' in the air at ' + [x, y, z]); }
  bad`, v => v.length === 0);
test('the start is clear, and so is the way out of it', G, `NOE(); deg(180); K.w = true; st(60); K.w = false; pos()`, v => v.z > 100 && v.y === 0);

// ---- the routes ----
test('a leg of the bench, and over its edge', G + '&at=43,0,70', `NOE(); deg(0); ${UP(90)}`, v => v && v.y === 90);
test('the Bug Spray is on the bench', G + '&at=240,90,40', `NOE(); deg(90); K.w = true; st(30); K.w = false; p.weapons.includes('spray')`, v => v === true);
test('a post of the shelves to the top', G + '&at=52,0,232', `NOE(); deg(-90); ${UP(175, 1200)}`, v => v && v.y >= 175 && v.x < 46);
test('off the post onto a board in the middle', G + '&at=52,0,232', `NOE(); deg(-90); K.w = true; K.grab = true; for (let i = 0; i < 900 && p.y < 82; i++) st(1); K.w = false; K.a = true; for (let i = 0; i < 200 && p.z < 240; i++) st(1); K.a = false; var held = !!p.cling; ${UP(87, 300)}; [held, top]`,
  v => v[0] && v[1] && v[1].y === 87);
test('the Pin Rifle is on the top board', G + '&at=23,175,385', `NOE(); deg(180); K.w = true; st(40); K.w = false; p.weapons.includes('rifle')`, v => v === true);
test('the grass bag, a jump to the engine, and gas for the jetpack', G + '&at=72,0,580', `NOE(); deg(0); ${UP(48)}; var bag = top; deg(0); K.w = true; for (let i = 0; i < 60 && p.z > 545; i++) st(1); J.jump = true; var got = false; for (let i = 0; i < 300 && !got; i++) { p.yaw = Math.atan2(62 - p.x, -(500 - p.z)); st(1); got = p.jet; } K.w = false; [bag, got, pos()]`,
  v => v[0] && v[0].y === 48 && v[1] === true);
test('up the tyre into the wheel arch', G + '&at=244,0,235', `NOE(); deg(90); ${UP(60)}`, v => v && v.y === 60 && v.x > 250);
test('from the tyre through the gap onto the air box, and over the engine', G + '&at=260,60,235', `NOE(); deg(90); K.w = true; st(40); var box = pos(); J.jump = true; st(60); K.w = false; [box, pos()]`, v => v[0].x > 272 && v[0].y === 60 && v[1].x > 300 && v[1].y >= 64);
test('behind the engine, through the firewall, down into the footwell', G + '&at=290,60,255', `NOE(); deg(180); K.w = true; st(20); K.w = false; var hb = pos(); for (let i = 0; i < 120 && Math.hypot(305 - p.x, 284 - p.z) > 1; i++) { p.yaw = Math.atan2(305 - p.x, -(284 - p.z)); K.w = true; st(1); } deg(180); for (let i = 0; i < 90 && p.y > 20.5; i++) st(1); K.w = false; st(5); [hb, pos()]`,
  v => v[0].y === 60 && v[0].z > 266 && v[1].y === 20 && v[1].z > 294);
test('the seats, the console, the glovebox: the Hot Sauce Launcher', G + '&at=300,20,335', `NOE(); deg(180); ${UP(48)}; var seat = top; var got = false, way = [[335, 370], [350, 350], [372, 350]];
  for (const [x, z] of way) for (let i = 0; i < 200 && Math.hypot(x - p.x, z - p.z) > 2; i++) { p.yaw = Math.atan2(x - p.x, -(z - p.z)); K.w = true; st(1); }
  K.w = false; st(12); deg(0); K.w = true; J.jump = true; for (let i = 0; i < 200 && !got; i++) { st(1); got = p.weapons.includes('plasma'); } K.w = false; [seat, got, pos()]`, v => v[0] && v[1] === true);
test('out by the rust hole', G + '&at=264,20,340', `NOE(); deg(180); K.w = true; st(80); K.w = false; var back = pos(); p.yaw = Math.atan2(306 - p.x, -(418.5 - p.z)); K.w = true; st(50); K.w = false; st(40); [back, pos()]`, v => v[0].z > 400 && v[0].y === 20 && v[1].y === 0);
test('the jetpack: the floor to the hood', G + '&all&at=235,0,230', `NOE(); ${FLY(300, 230, 84)}`, v => v && v.y === 84);
test('the windscreen is a ramp to the roof', G + '&at=335,84,280', `NOE(); deg(180); ${UP(140, 400)}`, v => v && v.y === 140);
test('the jetpack: the hood to the loft', G + '&all&at=335,84,182', `NOE(); ${FLY(335, 120, 200)}`, v => v && v.y === 200 && v.z < 150);
test('not from the floor, though', G + '&all&at=335,0,160', `NOE(); ${FLY(335, 120, 200, 300)}; [top, pos()]`, v => !v[0] && v[1].y < 100);
test('the jetpack: the roof to the door opener, and the Bottle Rocket Launcher', G + '&all&at=290,140,345', `NOE(); p.weapons = ['blaster']; ${FLY(280, 310, 262)}; var got = false; K.w = true; for (let i = 0; i < 60 && !got; i++) { p.yaw = Math.atan2(280 - p.x, -(310 - p.z)); st(1); got = p.weapons.includes('rocket'); } K.w = false; [top, got]`, v => v[0] && v[1] === true);

// ---- the Widow ----
test('she sleeps until you come up, then wakes', G + '&all&at=335,84,182', `var w = queen; st(120); var a = [w.awake, w.wd.st]; p.x = 300; p.y = 200; p.z = 120; st(2); [a, w.awake, !!msg && msg.title]`,
  v => !v[0][0] && v[0][1] === 0 && v[1] === true && v[2] === 'THE WIDOW');
test('a shot wakes her too', G + '&all&at=335,84,182', `var w = queen; st(10); dmgEnemy(w, 5); st(2); w.awake`, v => v === true);
test('she comes down her thread on you, and it hurts', G + '&all&at=300,200,110', `var w = queen; enemies = [w]; var hung = false, low = 999, h0 = p.hp, hit = false; for (let i = 0; i < 1500 && !hit; i++) { p.x = 300; p.y = 200; p.z = 110; p.vx = p.vy = p.vz = 0; spits.length = 0; st(1); if (w.thread) { hung = true; low = Math.min(low, w.y - w.h); } if (p.hp < h0) hit = true; } [hung, +low.toFixed(1), hit]`,
  v => v[0] && v[1] < 207 && v[2]);
test('she spits, and her young fall', G + '&all&at=120,200,130', `var w = queen; enemies = [w]; var sp = 0, kids = 0; for (let i = 0; i < 2400; i++) { p.x = 120; p.y = 200; p.z = 130; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp; p.inv = 1; st(1); sp = Math.max(sp, spits.length); kids = Math.max(kids, enemies.filter(e => e.type === 'spiderling').length); } [sp, kids, enemies.filter(e => !isFinite(e.x + e.y + e.z)).length, ERRORS.length]`,
  v => v[0] >= 3 && v[1] >= 2 && v[1] <= 8 && v[2] === 0 && v[3] === 0);
test('her young come for you and bite', G + '&at=300,0,400', `enemies.length = 0; var k = spawn('spiderling', 300, 0, 440, { brain: 'spiderling' }); var h0 = p.hp; st(200); [h0, p.hp, k.dead]`, v => v[1] < v[0]);
test('the Widow can be beaten, and that wins the level', G + '&all&at=300,200,130', `var w = queen, t = 0; while (state !== 'win' && t < 7200) { p.x = 300; p.y = 200; p.z = 130; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp; p.inv = 1; var m = mid(w), dx = m[0] - p.x, dy = m[1] - (p.y + EYE), dz = m[2] - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); K.fire = true; st(1); t++; } K.fire = false; st(2); [state, +(t / 60).toFixed(0), w.dead, enemies.filter(e => e.type === 'spiderling' && !e.dead).length, MODES.campaign.text('win')[0].slice(0, 18)]`,
  v => v[0] === 'win' && v[2] === true && v[3] === 0 && v[4] === 'THE WIDOW IS DEAD.');
test('drawn through a whole fight: nothing thrown', G + '&all&at=300,200,130', `var w = queen; for (let i = 0; i < 900; i++) { p.x = 300; p.y = 200; p.z = 130; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp; stDraw(1); } dmgEnemy(w, 9999); stDraw(120); [ERRORS, state]`, v => v[0].length === 0 && v[1] === 'win');
test('a minute with every bug awake: none lost, no bad numbers', G + '&all&at=200,0,150', `var n0 = enemies.length; for (let i = 0; i < 3600; i++) { p.hp = p.maxhp; st(1); } var bad = enemies.filter(e => !isFinite(e.x + e.y + e.z) || e.y < -40).length; [n0, enemies.length >= n0 - 12, bad, ERRORS.length]`,
  v => v[0] === 44 && v[1] && v[2] === 0 && v[3] === 0);

done();
