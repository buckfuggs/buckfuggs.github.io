// Tests for js/pad.js, the game controller: a pretend 8BitDo SN30 Pro (the Gamepad API's standard layout) put on the page's
// navigator, driven through the real loop (js/main.js's frame: the pad is read there, then the game runs if it may).
// Run:  node tools/test-pad.js
'use strict';
process.env.TBH_ONLY = '';
const { test, done } = require('./harness');
const C = '?mode=campaign&all&noe&at=200,0,200';
// pad: the pretend pad (pad.axes, pad.mapping), btn(i, on) presses or lets go of button i, go(n) runs n frames of 20 ms (about 1.2
// steps of the game each), tap(i) presses button i for a frame and lets it go for one, play() taps Start
const PAD = `var T = 0, pad = { id: '8BitDo SN30 Pro (STANDARD GAMEPAD Vendor: 045e Product: 028e)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [] };
for (let i = 0; i < 17; i++) pad.buttons.push({ pressed: false, value: 0 });
window.navigator = { getGamepads: () => [pad, null, null, null] };
var btn = (i, on) => { pad.buttons[i].pressed = !!on; pad.buttons[i].value = on ? 1 : 0; };
var go = n => { for (let i = 0; i < n; i++) frame(T += 20); };
var tap = i => { btn(i, 1); go(1); btn(i, 0); go(1); };
var play = () => tap(9);
`;
// each test's code is a function body (return its answer); it also fails if anything landed in ERRORS
function padTest(name, query, body, ok, opts, bare) {
  return test(name, query, (bare ? '' : PAD) + `var A = (function () { ${body} })(); [A, ERRORS.slice(0, 3)]`, v => v[1].length === 0 && ok(v[0]), opts);
}

// ---- no controller ----
padTest('no navigator at all: the loop runs, nothing breaks, the game waits for the mouse', C,
  `var T = 0; for (let i = 0; i < 30; i++) frame(T += 20); return [typeof navigator, Pad.name, Pad.inUse, Pad.line, time];`,
  v => v[0] === 'undefined' && v[1] === '' && v[2] === false && v[3] === '' && v[4] === 0, undefined, true);
padTest('a navigator with no getGamepads, one that throws, one with only empty places', C,
  `window.navigator = {}; go(5); window.navigator = { getGamepads() { throw new Error('not allowed'); } }; go(5);
   window.navigator = { getGamepads: () => [null, null, null, null] }; go(5); return [Pad.name, Pad.inUse, time];`,
  v => v[0] === '' && v[1] === false && v[2] === 0);

// ---- Start, and the game running without the pointer lock ----
padTest('Start plays from the title, and the game runs without the pointer lock', C,
  `state = 'title'; go(3); var line = Pad.line; btn(9, 1); go(1); var s = [state, Pad.inUse, locked]; btn(9, 0);
   var t0 = time; go(30); return [line, s, +(time - t0).toFixed(2), menuMode];`,
  v => /SN30 Pro\. Press Start to play\./.test(v[0]) && String(v[1]) === 'play,true,false' && v[2] > 0.4 && v[3] === '');
padTest('Start in play pauses (the menu shows), and again carries on', C,
  `play(); go(10); tap(9); var paused = [Pad.inUse, menuMode, Pad.line]; var t1 = time; go(20); var still = time === t1;
   tap(9); go(10); return [paused, still, Pad.inUse, time > t1, menuMode];`,
  v => v[0][0] === false && v[0][1] === 'pause' && /Press Start to carry on\./.test(v[0][2]) && v[1] && v[2] === true && v[3] && v[4] === '');
padTest('Start after a game is lost starts a new one', C,
  `play(); go(5); state = 'over'; p.hp = 1; go(2); var line = Pad.line; tap(9); return [line, state, Pad.inUse, p.hp === p.maxhp];`,
  v => /Press Start to try again\./.test(v[0]) && v[1] === 'play' && v[2] === true && v[3]);
padTest('Start after the kitchen is won goes on to the garage; after the last level it plays again', '?mode=campaign&level=kitchen&all&noe&at=200,0,200',
  `play(); go(5); state = 'win'; go(2); var line = Pad.line, was = location.href; tap(9); var went = [S.campaign, S.mode, location.href !== was];
   return [line, went];`, v => /Press Start for the next level\./.test(v[0]) && String(v[1]) === 'garage,campaign,true');
padTest('Start after the garage is won plays it again', '?mode=campaign&level=garage&all&noe&at=490,0,66',
  `play(); go(5); state = 'win'; go(2); var line = Pad.line; tap(9); return [line, state, S.campaign];`, v => !/next level/.test(v[0]) && v[1] === 'play');

// ---- the sticks ----
padTest('the left stick walks forward and sideways; half way out walks slower', C,
  `play(); go(20); deg(0); var z0 = p.z; pad.axes[1] = -1; go(30); var full = z0 - p.z; pad.axes[1] = 0; go(20);
   deg(0); z0 = p.z; pad.axes[1] = -0.55; go(30); var half = z0 - p.z; pad.axes[1] = 0; go(20);
   deg(0); var x0 = p.x; pad.axes[0] = 1; go(20); var side = p.x - x0; pad.axes[0] = 0;
   return [+full.toFixed(1), +half.toFixed(1), +side.toFixed(1)];`,
  v => v[0] > 25 && v[1] > 6 && v[1] < v[0] * 0.7 && v[2] > 15);
padTest('the right stick turns: slowly near the middle, up and down by the invert setting, slower through a scope', C,
  `play(); go(5); deg(0); pad.axes[2] = 1; go(30); var full = p.yaw; deg(0); pad.axes[2] = 0.35; go(30); var small = p.yaw;
   pad.axes[2] = 0; deg(0); pad.axes[3] = -1; go(10); var up = p.pitch; deg(0); S.invert = true; go(10); var inv = p.pitch; S.invert = false;
   pad.axes[3] = 0; deg(0); p.zoom = 4; pad.axes[2] = 1; go(30); var zoomed = p.yaw; pad.axes[2] = 0; p.zoom = 1;
   deg(0); S.sens = 2; pad.axes[2] = 1; go(30); var fast = p.yaw;
   return [full, small, up, inv, zoomed, fast].map(x => +x.toFixed(3));`,
  v => v[0] > 1.5 && v[1] > 0 && v[1] < v[0] * 0.2 && v[2] > 0.2 && v[3] < -0.2 && v[4] > v[0] * 0.18 && v[4] < v[0] * 0.32 && v[5] > v[0] * 1.7);
padTest('a dead zone holds still: a stick a little off the middle neither moves nor turns', C,
  `play(); go(20); deg(0); var a = [p.x, p.z, p.yaw, p.pitch]; pad.axes = [0.12, -0.1, 0.08, 0.07]; go(40);
   var b = [p.x, p.z, p.yaw, p.pitch]; return [a.every((x, i) => Math.abs(x - b[i]) < 1e-6), K.moveF, K.moveR, K.turnX, K.turnY];`,
  v => v[0] === true && v.slice(1).every(x => x === 0));

// ---- the buttons ----
padTest('R2 fires, and letting go stops', C,
  `play(); go(5); var n = shots.length; btn(7, 1); go(3); var m = shots.length; btn(7, 0); go(40); return [n, m, K.fire, shots.length];`,
  v => v[0] === 0 && v[1] > 0 && v[2] === false && v[3] === 0);
padTest('the bottom button jumps; held in the air, the jetpack lifts', C,
  `play(); go(20); var g0 = p.onGround, y0 = p.y; btn(0, 1); go(4); var y1 = p.y; btn(0, 0); go(3); btn(0, 1); var top = 0;
   for (let i = 0; i < 60; i++) { go(1); top = Math.max(top, p.y); } btn(0, 0); return [g0, +(y1 - y0).toFixed(1), +top.toFixed(0)];`,
  v => v[0] === true && v[1] > 2 && v[2] > 40);
padTest('R1 and the d-pad change weapons, round and round; L1 is the gloves\' grab, held, and changes nothing', C,
  `play(); go(2); var w = [p.wi]; tap(5); w.push(p.wi); tap(5); w.push(p.wi); tap(14); w.push(p.wi); tap(14); tap(14); w.push(p.wi);
   tap(15); w.push(p.wi); tap(14); w.push(p.wi); btn(4, 1); go(3); var g = [K.grab, p.wi]; btn(4, 0); go(1); g.push(K.grab);
   return [w.join(','), p.weapons.length, g.join(',')];`,
  v => v[0] === '0,1,2,1,3,0,3' && v[1] === 4 && v[2] === 'true,3,false');
padTest('L2 holds the hook, and with the Pin Rifle looks through its scope', C,
  `play(); go(2); btn(6, 1); go(1); var hk = K.hook; btn(6, 0); go(1); var off = K.hook;
   p.weapons.push('rifle'); p.wi = p.weapons.length - 1; btn(6, 1); go(30); var z = p.zoom; btn(6, 0); go(30); return [hk, off, +z.toFixed(2), +p.zoom.toFixed(2)];`,
  v => v[0] === true && v[1] === false && v[2] > 3.5 && v[3] < 1.1, { only: 'rifle' });
padTest('use, the blueprint and a glue board on the face buttons and d-pad up; L3 runs, d-pad down crouches, Select is the controls page, R3 the flashlight', C,
  `play(); var out = [];
   for (const [i, a] of [[2, 'use'], [10, 'run'], [1, 'trap'], [13, 'creep'], [3, 'map'], [8, 'controls'], [12, 'map'], [11, 'torch'], [16, 'none']]) {
     btn(i, 1); Pad.poll(); var on = a === 'none' ? !Object.keys(J).some(k => J[k]) : J[a] && K[a]; btn(i, 0); Pad.poll(); out.push(i + (on && !K[a] ? '' : '?'));
     for (const k in J) J[k] = false;
   }
   return out.join(' ');`,
  v => !v.includes('?'));
padTest('d-pad up opens the house\'s blueprint, and again puts it away', '?mode=hunt&noe',
  `play(); go(2); tap(12); var a = Blueprint.open; tap(12); return [a, Blueprint.open];`,
  v => v[0] === true && v[1] === false, { only: 'house,blueprint' });
padTest('Select opens the controls page and the game waits; Select again and it goes on', C,
  `play(); go(5); tap(8); var a = Controls.open, t0 = time; go(20); var held = time === t0; tap(8); go(10); return [a, held, Controls.open, time > t0, Pad.inUse];`,
  v => String(v) === 'true,true,false,true,true');
padTest('in the Deathmatch, Select held is the scoreboard (Tab\'s job) and the game goes on; the controls page stays shut; its picture says so', '?mode=deathmatch&noe',
  `play(); go(5); btn(8, 1); go(3); var held = [K.scores, !!K.controls, Controls.open], t0 = time; go(10); var goes = time > t0; btn(8, 0); go(2);
   return [held.join(), goes, !!K.scores, Pad.swap('controls'), Pad.swap('fire')];`,
  v => String(v) === 'true,false,false,true,false,scores,fire');
padTest('in the Deathmatch, the controls page opened with H: Select closes it, as anywhere', '?mode=deathmatch&noe',
  `play(); go(5); J.controls = true; go(1); var a = Controls.open, sw = Pad.swap('controls'); tap(8); go(2); return [a, sw, Controls.open, !!K.scores];`,
  v => String(v) === 'true,controls,false,false');
padTest('L3 held runs (faster than a walk, and it uses stamina); R3 switches the flashlight; d-pad down crouches and stands', C,
  `play(); go(20); deg(0); pad.axes[1] = -1; var z0 = p.z; go(30); var walk = z0 - p.z; btn(10, 1); z0 = p.z; go(30); var run = z0 - p.z, st = p.stam; btn(10, 0); pad.axes[1] = 0; go(10);
   tap(11); var off = p.torch; tap(11); tap(13); go(10); var low = [p.creep, p.h, +EYE.toFixed(1)]; tap(13); go(20);
   return [+walk.toFixed(0), +run.toFixed(0), st < 0.9, off, p.torch, low.join(), p.creep, p.h, +EYE.toFixed(1)];`,
  v => v[1] > v[0] * 1.3 && v[2] && v[3] === false && v[4] === true && v[5] === 'true,4.2,3.6' && v[6] === false && v[7] === 6 && v[8] === 5.2);
padTest('rumble: a pad with an actuator is shaken by a shot and by a hurt, weaker ones do not cut a stronger one short; off in the menu, or without an actuator, nothing', C,
  `var calls = [], now = 0; window.performance = { now: () => now };
   play(); go(3); var none = Pad.rumble(1, 1, 100), can0 = Pad.canRumble;
   pad.vibrationActuator = { playEffect(kind, o) { calls.push([kind, o.duration, o.strongMagnitude, o.weakMagnitude]); return { catch() {} }; } };
   go(1); var can = Pad.canRumble; btn(7, 1); go(3); btn(7, 0); var shot = calls.length; now += 1000;
   var a = Pad.rumble(0.9, 0.6, 200), b = Pad.rumble(0.1, 0.1, 50); now += 300; var c = Pad.rumble(0.1, 0.1, 50); now += 300;
   S.rumble = false; var d = Pad.rumble(1, 1, 100); S.rumble = true; Pad.other({ type: 'keydown' }); var e = Pad.rumble(1, 1, 100);
   return [none, can0, can, shot > 0, calls[0][0], a, b, c, d, e];`,
  v => String(v) === 'false,false,true,true,dual-rumble,true,false,true,false,false');

// ---- handing back to the mouse ----
padTest('a key, a click, or a real move of the mouse hands the game back to the mouse: it waits for the lock again', C,
  `play(); go(5); Pad.other({ type: 'mousemove', movementX: 3, movementY: 2 }); var a = Pad.inUse;
   Pad.other({ type: 'mousemove', movementX: 50, movementY: 10 }); var b = Pad.inUse; var t0 = time; go(10); var c = time === t0, m = menuMode;
   play(); var d = Pad.inUse; Pad.other({ type: 'keydown' }); var e = Pad.inUse; play(); Pad.other({ type: 'mousedown' });
   return [a, b, c, m, d, e, Pad.inUse];`,
  v => String(v) === 'true,false,true,pause,true,false,false');
padTest('the pad going away in play pauses the game and lets go of everything', C,
  `play(); btn(7, 1); pad.axes[1] = -1; go(5); window.navigator.getGamepads = () => [null]; go(3);
   return [Pad.inUse, Pad.name, menuMode, K.moveF, K.fire, Pad.line];`,
  v => String(v) === 'false,,pause,0,false,');

// ---- not the standard layout, and the sound ----
padTest('a pad in a layout the game does not know still plays with the same numbers, and the line says some may be wrong', C,
  `pad.mapping = ''; pad.id = 'Generic USB Joystick (Vendor: 0079 Product: 0011)'; state = 'title'; go(3); var line = Pad.line;
   tap(9); btn(7, 1); go(3); return [line, state, Pad.standard, Pad.known, shots.length > 0];`,
  v => /^Controller: Generic USB Joystick\. .*a layout this game does not know.*Press Start to play\./.test(v[0]) && v[1] === 'play' && v[2] === false && v[3] === false && v[4]);

// Greg's SN30 Pro paired over Bluetooth, as Chrome gives it on Linux (2026-12-14): its own order, 16 buttons, 8 axes, the triggers'
// axes resting at -1, the d-pad a hat on axes 6 and 7. Every button of the menu's layout must land where the menu says.
var SN30BT = `pad.mapping = ''; pad.id = '8Bitdo SN30 Pro (Vendor: 2dc8 Product: 6101)'; pad.axes = [0, 0, 0, 0, -1, -1, 0, 0]; pad.buttons.length = 16;`;
padTest('the SN30 Pro over Bluetooth: Start (its 11) plays, and the line names it without a warning', C, SN30BT + `
  state = 'title'; go(3); var line = Pad.line; tap(9); var a = state; tap(11); return [line, a, state, Pad.inUse, Pad.known];`,
  v => /^Controller: 8Bitdo SN30 Pro\. Press Start to play\.$/.test(v[0]) && v[1] === 'title' && v[2] === 'play' && v[3] === true && v[4] === true);
padTest('the SN30 Pro over Bluetooth: every button does what the menu says', C, SN30BT + `
  btn(11, 1); go(1); btn(11, 0); go(2);
  var watch = ['jump', 'trap', 'use', 'map', 'prev', 'next', 'grab', 'hook', 'fire', 'run', 'creep', 'controls', 'torch'], out = {};
  var hit = (what) => { for (const k of watch) if (K[k]) out[what] = (out[what] ? out[what] + '+' : '') + k; };
  // its own numbers: 1 bottom, 0 right, 4 left, 3 top, 6 L1, 7 R1, 8 L2, 9 R2, 10 Select, 13 left stick's click
  for (const [raw, what] of [[1, 'bottom'], [0, 'right'], [4, 'left'], [3, 'top'], [6, 'L1'], [7, 'R1'], [8, 'L2'], [9, 'R2'], [10, 'select'], [13, 'L3'], [14, 'R3']]) { btn(raw, 1); go(1); hit(what); btn(raw, 0); go(2); if (Controls.open) { btn(raw, 1); go(1); btn(raw, 0); go(2); } }
  for (const [axis, v, what] of [[7, -1, 'up'], [7, 1, 'down'], [6, -1, 'left pad'], [6, 1, 'right pad']]) { pad.axes[axis] = v; go(1); hit(what); pad.axes[axis] = 0; go(2); }
  pad.axes[0] = 1; go(1); var mv = [K.moveR, K.moveF]; pad.axes[0] = 0; pad.axes[2] = 1; go(1); var tn = K.turnX; pad.axes[2] = 0; go(1);
  return [out, mv, tn > 0, state];`,
  v => JSON.stringify(v[0]) === JSON.stringify({ bottom: 'jump', right: 'trap', left: 'use', top: 'map', L1: 'grab', R1: 'next', L2: 'hook', R2: 'fire', select: 'controls', L3: 'run', R3: 'torch', up: 'map', down: 'creep', 'left pad': 'prev', 'right pad': 'next' })
    && v[1][0] > 0.9 && v[1][1] === 0 && v[2] && v[3] === 'play');
padTest('in the menu, the line names the button pressed and what it does', C, SN30BT + `
  state = 'title'; go(2); btn(1, 1); go(1); btn(1, 0); go(1); var a = Pad.line; pad.axes[6] = 1; go(1); pad.axes[6] = 0; go(1); var b = Pad.line;
  btn(2, 1); go(1); btn(2, 0); go(1); return [a, b, Pad.line, state];`,
  v => /You pressed B \(bottom\): jump \(held in the air: the jetpack\)\.$/.test(v[0]) && /You pressed d-pad right: next weapon\.$/.test(v[1]) && /You pressed Home: nothing\.$/.test(v[2]) && v[3] === 'title');
padTest('Start makes the sound, or wakes it; until a click the line says the browser keeps it quiet', C,
  `var made = 0, woke = 0, allow = false;
   window.AudioContext = function () { made++; this.state = 'suspended'; this.resume = () => { woke++; if (allow) this.state = 'running'; return { catch() {} }; }; };
   state = 'title'; go(2); btn(9, 1); Pad.poll(); btn(9, 0); Pad.poll(); var a = [made, woke, ac.state, state], line = Pad.line;
   allow = true; Pad.other({ type: 'mousedown' }); Pad.poll(); var b = [woke, ac.state, /sound/.test(Pad.line)]; ac = null;
   return [a, /The sound starts after a click/.test(line), b];`,
  v => String(v[0]) === '1,1,suspended,play' && v[1] === true && String(v[2]) === '2,running,false');

// (the fresh-eyes review: a mouse button let go, or the pointer lock changing, cleared the pad's held trigger until it was pressed again)
padTest('R2 held stays held though something else clears the key (a mouse button let go, the lock changing); let go, it stops', C,
  `play(); btn(7, 1); go(2); var a = K.fire; K.fire = false; go(1); var b = K.fire; for (const k in K) K[k] = false; go(1); var c = K.fire; btn(7, 0); go(1);
   return [a, b, c, K.fire];`,
  v => v.join() === 'true,true,true,false');

// ---- the stick modes (the menu's Controller sticks; Greg's reading: throttle walks, pitch looks, yaw turns, roll sidesteps) ----
padTest('each stick mode sends each stick to the right job; no mode set is Mode 4, as before', C, `
  play(); go(2);
  var push = () => { var out = []; for (const [axis, v] of [[1, -1], [0, 1], [3, -1], [2, 1]]) {
      pad.axes[axis] = v; go(1);
      var got = []; if (K.moveF > 0.9) got.push('walk'); if (K.moveR > 0.9) got.push('side'); if (K.turnX > 1) got.push('turn'); if (K.turnY > 1) got.push('look');
      if (K.moveF < -0.1 || K.moveR < -0.1 || K.turnX < -0.1 || K.turnY < -0.1) got.push('backwards');
      out.push(got.join('+') || 'none'); pad.axes[axis] = 0; go(1); }
    return out.join(' '); };
  var r = {}; S.sticks = undefined; r.none = push();
  for (const m of [1, 2, 3, 4]) { S.sticks = m; r[m] = push(); }
  S.sticks = 7; r.odd = push();
  return r;`,
  // each: the left stick up, the left stick right, the right stick up, the right stick right
  v => v.none === 'walk side look turn' && v[4] === 'walk side look turn' && v[1] === 'look turn walk side' && v[2] === 'walk turn look side'
    && v[3] === 'look side walk turn' && v.odd === 'walk side look turn');
padTest('in Mode 1 the invert setting still flips looking up and down, now on the left stick', C, `
  play(); go(2); S.sticks = 1; S.invert = true; pad.axes[1] = -1; go(1); var a = K.turnY; S.invert = false; go(1); var b = K.turnY; pad.axes[1] = 0; go(1);
  return [a < -1, b > 1, K.turnY];`,
  v => String(v) === 'true,true,0');

// plugged in over USB (charging), the same pad comes as 2dc8:6001 with 15 buttons, in the same order (Greg's laptop, 2026-12-14),
// but on firmware 1.37 with 6 axes, the d-pad's hat on 4 and 5 (Greg's laptop, 2026-12-19: crouch, d-pad down, did nothing wired)
padTest('the SN30 Pro plugged in over USB: the same layout as over Bluetooth', C, SN30BT.replace('6101', '6001').replace("'8Bitdo SN30 Pro", "'8Bitdo SF30 Pro   8Bitdo SN30 Pro").replace('length = 16', 'length = 15').replace('[0, 0, 0, 0, -1, -1, 0, 0]', '[0, 0, 0, 0, 0, 0]') + `
  state = 'title'; go(2); var line = Pad.line; tap(11); var a = [state, Pad.known];
  var out = []; for (const [raw, k] of [[1, 'jump'], [0, 'trap'], [4, 'use'], [3, 'map'], [6, 'grab'], [7, 'next'], [8, 'hook'], [9, 'fire']]) { btn(raw, 1); go(1); out.push(K[k] ? k : 'missed ' + k); btn(raw, 0); go(2); }
  for (const [axis, v, k] of [[5, -1, 'map'], [5, 1, 'creep'], [4, -1, 'prev'], [4, 1, 'next']]) { pad.axes[axis] = v; go(1); out.push(K[k] ? k : 'missed ' + k); pad.axes[axis] = 0; go(2); }
  return [line, a, out.join(' '), pad.axes.length];`,
  v => /^Controller: 8Bitdo SF30 Pro 8Bitdo SN30 Pro\. Press Start to play\.$/.test(v[0]) && String(v[1]) === 'play,true' && v[2] === 'jump trap use map grab next hook fire map creep prev next' && v[3] === 6);

done();
