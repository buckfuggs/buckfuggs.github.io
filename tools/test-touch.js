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

done();
