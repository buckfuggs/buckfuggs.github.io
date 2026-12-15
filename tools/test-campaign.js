// Regression tests for the campaign (the kitchen): the routes a player needs, the tools, the bugs, the difficulty levels.
// Run:  node tools/test-campaign.js
'use strict';
const { test, done } = require('./harness');
const C = '?mode=campaign';

// ---- getting around ----
test('toaster throws you over the sink', C + '&at=136,110,45', `NOE(); st(140); pos()`, v => v.g && v.y === 90 && v.x > 215);
test('climb the gap by the stove to the counter', C + '&all&at=295,0,30', `NOE(); deg(-90); K.grab = true; K.w = true; var top = null; for (let i = 0; i < 400 && !top; i++) { st(1); if (p.onGround && p.y >= 89) top = pos(); } K.w = false; top`, v => v && v.y === 90);
test('hood to the wall cabinet top', C + '&all&at=305,168,17', `NOE(); deg(-90); K.grab = true; K.w = true; st(3); J.jump = true; var top = null; for (let i = 0; i < 200 && !top; i++) { st(1); if (p.onGround && p.y >= 199) top = pos(); } top`, v => v && v.y === 200);
test('hook up into the wall cabinet door crack', C + '&all&at=240,90,50', `NOE(); deg(0, 77); J.hook = true; K.hook = true; st(50); K.w = true; st(4); K.hook = false; deg(0, 0); K.d = true; st(80); K.d = false; K.w = false; st(40); pos()`, v => v.z < 33 && v.y >= 142 && v.x > 222 && v.x < 288);
test('cabinet shelf down to the jetpack', C + '&at=265,170,3', `NOE(); p.gloves = true; deg(180); K.w = true; st(24); K.w = false; st(40); var got = false; for (let i = 0; i < 200 && !got; i++) { p.yaw = Math.atan2(240 - p.x, -(14 - p.z)); K.w = true; st(1); got = p.jet; } got`, v => v === true);
test('sink drain drops under the sink', C + '&at=189,70,30', `NOE(); st(90); pos()`, v => v.y === 10 && v.g);
test('mouse hole into the wall', C + '&at=390,0,125', `NOE(); deg(90); K.w = true; st(40); K.w = false; pos()`, v => v.x > 404 && v.x < 414);
test('inside the wall to the foot of the shaft', C + '&at=409,0,125', `NOE(); deg(0); K.w = true; st(90); K.w = false; pos()`, v => v.z < 64 && v.x > 404);
test('climb the lath and come out on the spice shelf', C + '&all&at=409,0,65', `NOE(); deg(-90); K.grab = true; K.w = true; var out = null; for (let i = 0; i < 700 && !out; i++) { st(1); if (p.onGround && p.y >= 175 && p.x < 400) out = pos(); } K.w = false; out`, v => v && v.y === 176);
test('under the pantry door', C + '&at=395,0,230', `NOE(); deg(90); K.w = true; st(60); K.w = false; pos()`, v => v.x > 420);
test('pantry shelving to the top shelf', C + '&all&at=510,0,181.5', `NOE(); deg(90); K.grab = true; K.w = true; var top = null; for (let i = 0; i < 600 && !top; i++) { st(1); if (p.onGround && p.y >= 169) top = pos(); } K.w = false; top`, v => v && v.y === 170);
// the gloves climb only while grab (Shift, the pad's L1) is held (Greg 12-15: "it should be a deliberate action")
test('walking into a wooden wall with the gloves and no grab does not climb it', C + '&all&at=295,0,30', `NOE(); deg(-90); K.w = true; var held = false; for (let i = 0; i < 60; i++) { st(1); held = held || !!p.cling; } K.w = false; [held, pos()]`, v => v[0] === false && v[1].y === 0);
test('grab held by the wall grabs it standing still; letting go drops him', C + '&all&at=295,0,30', `NOE(); deg(-90); K.w = true; st(20); K.w = false; K.grab = true; st(3); var on = !!p.cling; K.w = true; st(20); K.w = false; var up = p.y; K.grab = false; st(2); var off = !p.cling; st(60); K.grab = false; [on, +up.toFixed(0), off, pos()]`, v => v[0] === true && v[1] > 5 && v[2] && v[3].g && v[3].y === 0);
test('turning away while holding grab does not let go; jumping off does', C + '&all&at=295,0,30', `NOE(); deg(-90); K.grab = true; K.w = true; st(30); var was = !!p.cling; deg(90); st(20); var still = !!p.cling; J.jump = true; st(2); var off = !p.cling; K.w = false; K.grab = false; [was, still, off]`, v => String(v) === 'true,true,true');
test('a jump up by the wall, grab pressed in the air, catches it there', C + '&all&at=292,0,30', `NOE(); deg(-90); st(5); J.jump = true; st(14); var air = [!p.onGround, !p.cling]; K.grab = true; st(2); var got = pos(); st(30); var held = pos(); K.grab = false; [air, got, held]`, v => v[0][0] && v[0][1] && v[1].cl && v[1].y > 6 && v[2].cl && v[2].y === v[1].y);
test('grab held does not undo the hook fired at the wall; a fresh press of grab takes the wall from the hook', C + '&all&at=292,0,30', `NOE(); deg(-90, 40); K.grab = true; st(2); var g0 = !!p.cling; K.grab = false; st(5); var g1 = !!p.cling; K.grab = true; J.hook = true; K.hook = true; st(3); var hooked = [!!p.hook, !!p.cling, g0, g1]; J.grab = true; st(2); var took = [!!p.hook, !!p.cling]; K.hook = false; K.grab = false; [hooked, took]`, v => String(v) === 'true,false,true,false,false,true');
test('climbing down to the floor with S lets go, and he stays down with grab still held', C + '&all&at=295,0,30', `NOE(); deg(-90); K.grab = true; K.w = true; st(25); K.w = false; var hi = p.y; K.s = true; st(60); K.s = false; st(10); var r = [+hi.toFixed(0), !!p.cling, p.onGround]; K.grab = false; r`, v => v[0] > 5 && v[1] === false && v[2] === true);
test('jetpack carries you up', C + '&all&at=200,0,200', `NOE(); J.jump = true; K.jump = true; st(2); K.jump = false; st(4); K.jump = true; var top = 0; for (let i = 0; i < 120; i++) { st(1); top = Math.max(top, p.y); } +top.toFixed(0)`, v => v > 60);
test('hook pulls you to wood', C + '&all&at=240,90,50', `NOE(); deg(0, 77); J.hook = true; K.hook = true; var y0 = p.y; st(30); [!!p.hook, p.y > y0 + 10]`, v => v[0] && v[1]);

// ---- fighting ----
test('zapper kills a roach', C + '&all&at=200,0,200', `enemies.length = 0; var e = spawn('roach', 200, 0, 170); deg(0); K.fire = true; var t = 0; while (!e.dead && t < 600) { p.x = 200; p.z = 200; p.vx = p.vz = 0; p.hp = p.maxhp; st(1); t++; } +(t / 60).toFixed(2)`, v => v < 3);
test('bug spray kills a roach quickly', C + '&all&at=200,0,200', `enemies.length = 0; var e = spawn('roach', 200, 0, 180); deg(0); p.wi = 3; K.fire = true; var t = 0; while (!e.dead && t < 600) { p.x = 200; p.z = 200; p.vx = p.vz = 0; p.hp = p.maxhp; st(1); t++; } +(t / 60).toFixed(2)`, v => v < 1.5);
test('hot sauce splash kills a group', C + '&all&at=200,0,200', `enemies.length = 0; for (const o of [-6, 0, 6]) spawn('ant', 200 + o, 0, 150); deg(0, -5); p.wi = 2; J.fire = true; K.fire = true; st(2); K.fire = false; for (let i = 0; i < 200; i++) { p.hp = p.maxhp; st(1); } enemies.length`, v => v === 0);
test('a spider reaches and hits you', C + '&all&at=200,0,200', `enemies.length = 0; var e = spawn('spider', 200, 0, 150); var hit = false; for (let i = 0; i < 500 && !hit; i++) { st(1); if (p.hp < p.maxhp) hit = true; } hit`, v => v === true);
test('a roach bite costs a heart and knocks you back', C + '&at=200,0,200', `enemies.length = 0; spawn('roach', 200, 0, 196); var h0 = p.hp; st(30); [h0, p.hp]`, v => v[1] < v[0]);
test('the queen can be beaten', C + '&all&at=100,182,40', `var q = enemies.find(e => e.type === 'queen'); var t = 0; while (state !== 'win' && t < 3600) { p.x = 100; p.y = 182; p.z = 40; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp; p.inv = 1; var dx = q.x - p.x, dy = q.y + q.h / 2 - (p.y + 5.2), dz = q.z - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); K.fire = true; st(1); t++; } [state, +(t / 60).toFixed(1)]`, v => v[0] === 'win');
test('a minute with every bug awake: none lost, no bad numbers', C + '&all&at=200,0,150', `var n0 = enemies.length; for (let i = 0; i < 3600; i++) { p.hp = p.maxhp; st(1); } var bad = enemies.filter(e => !isFinite(e.x + e.y + e.z) || e.y < -40).length; [n0, enemies.length >= n0 - 12, bad, isFinite(p.x + p.y + p.z)]`, v => v[1] && v[2] === 0 && v[3]);

// ---- difficulty ----
test('difficulty sets hearts and bug toughness', C, `var out = {}; for (const d of ['easy', 'normal', 'hard']) { setDifficulty(d); reset(); out[d] = [p.maxhp, enemies.find(e => e.type === 'roach').maxhp, enemies.find(e => e.type === 'queen').maxhp]; } out`,
  v => String(v.easy) === '12,3,56' && String(v.normal) === '8,4,80' && String(v.hard) === '6,6,120');
test('on easy every hit costs one heart', C + '&at=200,0,200', `setDifficulty('easy'); reset(); state = 'play'; enemies.length = 0; var h0 = p.hp; hurt(2, 190, 190); [h0, p.hp]`, v => v[0] - v[1] === 1);
test('pickups: gloves behind the fridge', C + '&at=45,0,20', `NOE(); deg(0); K.w = true; st(60); K.w = false; p.gloves`, v => v === true);
test('crumbs are counted', C + '&at=45,0,46', `NOE(); deg(0); K.w = true; st(30); K.w = false; [p.crumbs, crumbTotal]`, v => v[0] >= 1 && v[1] === 20);

done();
