// Tests for how he moves (js/player.js, MOVE): running on Z with its stamina and getting winded, crouching on C, how loud he is
// (p.noise, what the stalker hears), and the flashlight switch on X. The same in the Campaign.
// Run:  node tools/test-run.js
'use strict';
process.env.TBH_ONLY = 'audio';
const { test, done } = require('./harness');
const C = '?mode=campaign&noe&at=200,0,200', H = '?mode=hunt&noe&stalker=off';
const run = body => '(() => {' + body + '})()';
// his speed over the floor after n steps of holding what is held
const PRE = `var speed = n => { st(n || 40); return +Math.hypot(p.vx, p.vz).toFixed(1); };
var press = a => { J[a] = true; st(1); };
`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + run(body + '; '), v => ok(v), opts);
const near = (a, b, e) => Math.abs(a - b) <= (e === undefined ? 0.01 : e);

T('walking is 55 cm a second, running (Z held) half as fast again, and letting go walks again', C,
  `NOE(); deg(0); K.w = true; var walk = speed(); K.run = true; var ran = speed(), on = p.run, fov = p.fovK; K.run = false; var after = speed();
   return [walk, ran, on, fov, after, p.run, ERRORS.length];`,
  v => v[0] === 55 && near(v[1], 82.5, 0.1) && v[2] === true && v[3] === 5 && v[4] === 55 && v[5] === false && v[6] === 0);

T('a run lasts 3.5 seconds: then he is winded for 3 (slower than a walk, cannot run, loud), and the stamina comes back', C,
  `NOE(); deg(0); K.w = true; K.run = true; var f = 0; while (p.run !== false || f < 2) { st(1); f++; if (f > 400) break; }
   var secs = f / 60, w = p.winded; deg(180); var slow = speed(30), stillWinded = p.winded > 0, noRun = p.run, nz = p.noise;
   st(170); var over = p.winded <= 0; K.run = false; K.w = false; st(60 * 8);
   return [+secs.toFixed(2), +w.toFixed(1), slow, stillWinded, noRun, +nz.toFixed(2), over, +p.stam.toFixed(2)];`,
  v => near(v[0], 3.5, 0.1) && near(v[1], 3, 0.1) && near(v[2], 44, 0.1) && v[3] && v[4] === false && v[5] >= 0.3 && v[6] && v[7] === 1);

T('stamina waits a second before coming back, then comes back at half the rate it went; under 15% a new run will not start', C,
  `NOE(); deg(0); K.w = true; K.run = true; st(120); K.run = false; var a = p.stam; st(55); var held = p.stam; st(65); var b = p.stam;
   p.stam = 0.1; K.run = true; st(5); var low = p.run; p.stam = 0.2; st(5); var ok = p.run;
   return [+a.toFixed(2), held === a, b > a, +(b - a).toFixed(3), low, ok];`,
  v => near(v[0], 1 - 2 / 3.5, 0.02) && v[1] && v[2] && v[3] < 0.2 && v[4] === false && v[5] === true);

T('no running standing still or in the air (any way he walks, he can run); a running jump keeps its speed, a walking jump stays a walk', C,
  `NOE(); deg(0); K.run = true; st(20); var still = [p.run, p.stam]; K.s = true; st(30); var back = p.run; K.s = false; K.run = false; st(240); K.run = true;
   K.w = true; st(40); J.jump = true; st(8); var air = [p.run, p.onGround, +Math.hypot(p.vx, p.vz).toFixed(0)];
   K.run = false; st(90); J.jump = true; st(8); var air2 = +Math.hypot(p.vx, p.vz).toFixed(0);
   return [still.join(), back, air.join(), air2];`,
  v => v[0] === 'false,1' && v[1] === true && v[2] === 'false,false,83' && v[3] === 55);

T('crouching (C): a lower box and a lower eye, under half speed; C again stands; running stands him up', C,
  `NOE(); deg(0); press('creep'); st(20); var low = [p.creep, p.h, +EYE.toFixed(2)]; K.w = true; var sp = speed();
   press('creep'); st(30); var up = [p.creep, p.h, +EYE.toFixed(2)]; press('creep'); st(10); K.run = true; st(30);
   return [low.join(), sp, up.join(), p.creep, p.run, p.h];`,
  v => v[0] === 'true,4.2,3.6' && near(v[1], 55 * 0.45, 0.1) && v[2] === 'false,6,5.2' && v[3] === false && v[4] === true && v[5] === 6);

T('no standing up, running or climbing where there is no headroom: he stays crouched under a low shelf', C,
  `NOE(); deg(0); press('creep'); st(10); addBox({ x0: p.x - 60, x1: p.x + 60, y0: 4.6, y1: 5.6, z0: p.z - 60, z1: p.z + 60, mat: 'W' }); var q0 = 0;
   press('creep'); st(5); var a = [p.creep, p.h]; K.w = true; K.run = true; st(10); var b = [p.creep, p.run, p.h];
   return [a.join(), b.join(), q0];`,
  v => v[0] === 'true,4.2' && v[1] === 'true,false,4.2');

T('how loud he is: still 0, crouched walk 0.04, walk 0.2, run 0.5, a landing 0.3 for a moment', C,
  `NOE(); deg(0); st(10); var still = p.noise; K.w = true; st(40); var walk = p.noise; K.run = true; st(30); var ran = p.noise; K.run = false; K.w = false; st(40);
   press('creep'); K.w = true; st(40); var creep = p.noise; K.w = false; press('creep'); st(30);
   p.y = 40; p.onGround = false; p.vy = 0; var f = 0; while (!p.onGround && f++ < 200) st(1); var land = p.noise; st(40);
   return [still, walk, ran, creep, land, p.noise];`,
  v => v[0] === 0 && near(v[1], 0.2) && near(v[2], 0.5) && near(v[3], 0.04) && near(v[4], 0.3) && v[5] === 0);

T('X switches the flashlight off and on; off, a bug in front of him is not lit by it (AI.beam)', '?mode=campaign&noe&at=200,0,200',
  `NOE(); deg(0); spawn('ant', p.x + 80, 0, p.z); st(8); var on = AI.beam(p.x, 5, p.z - 40, 0); press('torch'); var off = [p.torch, AI.beam(p.x, 5, p.z - 40, 0)]; press('torch');
   return [on, off[0], off[1], p.torch];`,
  v => v[0] > 0.5 && v[1] === false && v[2] === 0 && v[3] === true, { only: 'audio,ai,nav,rig,models-' });

T('a new game starts him standing, rested, with the light on', H,
  `NOE(); press('creep'); press('torch'); K.w = true; K.run = true; st(100); K.w = K.run = false; reset();
   return [p.creep, p.h, EYE, p.torch, p.stam, p.winded, p.run];`,
  v => String(v) === 'false,6,5.2,true,1,0,false', { only: 'audio,modes,house,nav,ai' });

T('the Hunt runs and crouches the same', H,
  `NOE(); deg(0); var a = Math.atan2(0, 0); K.w = true; K.run = true; st(40); var ran = p.run, sp = Math.hypot(p.vx, p.vz) > 60 || Math.hypot(p.vx, p.vz) === 0; K.run = false; K.w = false; st(30);
   press('creep'); st(10); return [ran, p.creep, p.h, ERRORS.length];`,
  v => v[0] === true && v[1] === true && v[2] === 4.2 && v[3] === 0, { only: 'audio,modes,house,nav,ai' });

done();
