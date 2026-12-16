// Tests for js/touch.js, playing from a touch screen (a phone): a finger's tap on Play lets the game run without the pointer
// lock, held upright it waits, and the ways it pauses. Driven through the real loop (js/main.js's frame).
// Run:  node tools/test-touch.js
'use strict';
process.env.TBH_ONLY = '';
const { test, done } = require('./harness');
const C = '?mode=campaign&all&noe&at=200,0,200';
// go(n) runs n frames of 20 ms; tapPlay(kind) is a tap on Play by that kind of pointer (the capture listener, then core.js's own)
const KIT = `var T = 0; var go = n => { for (let i = 0; i < n; i++) frame(T += 20); };
var tapPlay = kind => { Touch.tap({ pointerType: kind }); if (state === 'win' || state === 'over') reset(); state = 'play'; };
`;
function touchTest(name, body, ok) {
  return test(name, C, KIT + `var A = (function () { ${body} })(); [A, ERRORS.slice(0, 3)]`, v => v[1].length === 0 && ok(v[0]));
}

touchTest('under the harness there is no phone: full antialiasing and pixels as before, nothing in use',
  `go(3); return [Touch.phone, Touch.inUse, Touch.wait];`,
  v => v[0] === false && v[1] === false && v[2] === false);
touchTest('a finger on Play: the game runs without the pointer lock, the menu goes',
  `state = 'title'; go(3); tapPlay('touch'); var t0 = time; go(30); return [Touch.inUse, locked, +(time - t0).toFixed(2), menuMode];`,
  v => v[0] === true && v[1] === false && v[2] > 0.4 && v[3] === '');
touchTest('a mouse click on Play without the lock: the game does not run (the mouse still needs its lock)',
  `state = 'title'; go(3); tapPlay('mouse'); var t0 = time; go(30); return [Touch.inUse, time - t0, menuMode];`,
  v => v[0] === false && v[1] === 0 && v[2] === 'pause');
touchTest('held upright the game waits; turned sideways it runs again',
  `tapPlay('touch'); go(5); window.innerWidth = 390; window.innerHeight = 844; go(2); var t0 = time; go(20);
   var held = [Touch.wait, time === t0, menuMode]; window.innerWidth = 844; window.innerHeight = 390; go(2); var t1 = time; go(20);
   return [held, Touch.wait, time > t1];`,
  v => v[0][0] === true && v[0][1] && v[0][2] === '' && v[1] === false && v[2]);
touchTest('leaving full screen, hiding the page or Esc pauses: the menu is back and the game holds',
  `tapPlay('touch'); go(5); Touch.pause(); go(2); var t0 = time; go(20); return [Touch.inUse, menuMode, time === t0];`,
  v => v[0] === false && v[1] === 'pause' && v[2]);
touchTest('the game over or won: touch play ends, the next tap on Play starts again',
  `tapPlay('touch'); go(5); state = 'over'; go(2); var after = [Touch.inUse, menuMode]; tapPlay('touch'); go(5); return [after, Touch.inUse, state, menuMode];`,
  v => v[0][0] === false && v[0][1] === 'over' && v[1] === true && v[2] === 'play' && v[3] === '');
// a controller's Start pauses touch play too (js/pad.js)
test('a controller\'s Start in touch play pauses it', C, KIT + `
  var pad = { id: 'x (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [] };
  for (let i = 0; i < 17; i++) pad.buttons.push({ pressed: false, value: 0 });
  window.navigator = { getGamepads: () => [pad] };
  tapPlay('touch'); go(5); pad.buttons[9].pressed = true; go(1); pad.buttons[9].pressed = false; go(2);
  var t0 = time; go(10); [Touch.inUse, Pad.inUse, menuMode, time === t0, ERRORS.length]`,
  v => v[0] === false && v[1] === false && v[2] === 'pause' && v[3] && v[4] === 0);

// ---- step 2: the controls. d(id, x, y, act) a finger down, m(id, x, y) it moves, u(id) it lifts (the screen is 960 x 540) ----
const F = `var d = (i, x, y, act) => Touch.down({ pointerId: i, clientX: x, clientY: y, act }); var m = (i, x, y) => Touch.move({ pointerId: i, clientX: x, clientY: y });
var u = i => Touch.up({ pointerId: i }); tapPlay('touch'); go(3);
`;
touchTest('the left thumb walks him: pushed forward he goes forward, let go he stops',
  F + `var z0 = G.p.z, x0 = G.p.x; d(1, 100, 400); m(1, 100, 340); go(30); var moved = Math.hypot(G.p.x - x0, G.p.z - z0);
   var during = [K.moveF, K.moveR, K.run]; u(1); go(1); return [moved, during, K.moveF, K.moveR];`,
  v => v[0] > 5 && v[1][0] > 0.9 && Math.abs(v[1][1]) < 0.01 && !v[1][2] && v[2] === 0 && v[3] === 0);
touchTest('pushed half way, half speed; out past the ring, he runs (and stops running when the thumb comes back)',
  F + `d(1, 100, 400); m(1, 100 + 0.56 * Touch.tune.ring, 400); go(1); var half = [K.moveF, K.moveR, !!K.run];
   m(1, 100 + 1.5 * Touch.tune.ring, 400); go(1); var far = [K.moveR, !!K.run]; m(1, 110, 400); go(1); var back = !!K.run; u(1); go(1);
   return [half, far, back, !!K.run];`,
  v => Math.abs(v[0][0]) < 0.01 && v[0][1] > 0.4 && v[0][1] < 0.6 && !v[0][2] && v[1][0] === 1 && v[1][1] && !v[2] && !v[3]);
touchTest('the right thumb looks: a drag turns him, the menu\'s speed counts, a drag up looks up',
  F + `var y0 = G.p.yaw, p0 = G.p.pitch; d(2, 700, 200); m(2, 750, 200); m(2, 750, 180); var t = [G.p.yaw - y0, G.p.pitch - p0];
   S.sens = 2; var y1 = G.p.yaw; m(2, 800, 180); var t2 = G.p.yaw - y1; u(2); S.sens = 1; return [t, t2];`,  // (the look is 0.006 a pixel: 50 px, 0.3)
  v => (v[0][0] > 0.29 && v[0][0] < 0.31 && v[0][1] > 0.11 && v[0][1] < 0.13 && v[1] > 0.59 && v[1] < 0.61));
touchTest('FIRE: down presses fire (K and J, as a key does), it looks as the thumb drags, up lets it go',
  F + `var y0 = G.p.yaw; d(3, 880, 480, 'fire'); var pressed = [!!K.fire, !!J.fire]; m(3, 900, 480); var turned = G.p.yaw - y0; go(2);
   var held = !!K.fire; u(3); return [pressed, turned, held, !!K.fire];`,
  v => v[0][0] && v[0][1] && v[1] > 0.1 && v[2] && !v[3]);
touchTest('the buttons: JUMP, HOOK, GRAB, DUCK, NEXT and the small row press what their keys press; a drag on JUMP does not look',
  F + `var out = {}; for (const a of ['jump', 'hook', 'grab', 'creep', 'next', 'torch', 'use', 'map', 'trap']) { for (const k in J) J[k] = false; d(9, 800, 400, a); out[a] = !!K[a] && !!J[a]; u(9); out[a] = out[a] && !K[a]; }
   var y0 = G.p.yaw; d(9, 800, 400, 'jump'); m(9, 860, 400); var t = G.p.yaw - y0; u(9); return [out, t, Touch.buttons.length];`,
  v => Object.values(v[0]).length === 9 && Object.values(v[0]).every(Boolean) && v[1] === 0 && v[2] === 10);
touchTest('two thumbs at once: walking with the left while firing with the right',
  F + `d(1, 100, 400); m(1, 100, 340); d(3, 880, 480, 'fire'); go(2); var both = [K.moveF > 0.9, !!K.fire]; u(3); go(1); var walk = [K.moveF > 0.9, !!K.fire];
   u(1); go(1); return [both, walk, K.moveF];`,
  v => v[0][0] && v[0][1] && v[1][0] && !v[1][1] && v[2] === 0);
touchTest('paused, or turned upright, with thumbs down: everything they held is let go, and the controls take no fingers',
  F + `d(1, 100, 400); m(1, 100 + 2 * Touch.tune.ring, 400); d(3, 880, 480, 'fire'); go(1); var before = [!!K.fire, !!K.run, K.moveR];
   Touch.pause(); go(1); var after = [!!K.fire, !!K.run, K.moveF, K.moveR]; d(4, 880, 480, 'fire'); var dead = !!K.fire;
   tapPlay('touch'); go(2); d(1, 100, 400); m(1, 100, 300); go(1); window.innerWidth = 390; window.innerHeight = 844; go(2);
   var upright = [K.moveF, Touch.wait]; window.innerWidth = 960; window.innerHeight = 540; return [before, after, dead, upright];`,
  v => v[0][0] && v[0][1] && v[0][2] === 1 && !v[1][0] && !v[1][1] && v[1][2] === 0 && v[1][3] === 0 && !v[2] && v[3][0] === 0 && v[3][1] === true);
touchTest('a mouse on a laptop with a touch screen is not a thumb: its press on the layer does nothing there',
  F + `Touch.down({ pointerId: 5, clientX: 100, clientY: 400, pointerType: 'mouse' }); Touch.move({ pointerId: 5, clientX: 100, clientY: 300 }); go(1);
   var mouse = K.moveF; Touch.down({ pointerId: 6, clientX: 100, clientY: 400, pointerType: 'touch' }); Touch.move({ pointerId: 6, clientX: 100, clientY: 300 }); go(1);
   var finger = K.moveF; Touch.up({ pointerId: 6 }); return [mouse, finger];`,
  v => !v[0] && v[1] > 0.9);
test('the thumb on the stick wins over a controller that is connected but not touched', C, KIT + F.replace("tapPlay('touch'); go(3);", '') + `
  var pad = { id: 'x (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [] };
  for (let i = 0; i < 17; i++) pad.buttons.push({ pressed: false, value: 0 });
  window.navigator = { getGamepads: () => [pad] };
  tapPlay('touch'); go(3); d(1, 100, 400); m(1, 100, 340); go(3); var f = K.moveF; u(1); go(1); [f, K.moveF, Touch.inUse, ERRORS.length]`,
  v => v[0] > 0.9 && v[1] === 0 && v[2] === true && v[3] === 0);

done();
