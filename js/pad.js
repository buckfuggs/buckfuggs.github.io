// Tiny Bug Hunter — js/pad.js: playing with a game controller (the browser's Gamepad API).
// Made for an 8BitDo SN30 Pro. Paired over Bluetooth on Linux it comes in its own order, which LAYOUTS below puts right; in its
// X-input mode (hold Start+X while turning it on) the browser may see it in the standard layout (mapping 'standard'), its buttons
// numbered by where they sit. Any other pad in the standard layout plays the same.
//
//   R2 (7)   fire                                L2 (6)   grapple hook; with the Pin Rifle in hand its scope (as right-click)
//   R1 (5)   next weapon (d-pad right, 15, too)  L1 (4)   held: the suction gloves grab the wood in front (d-pad left, 14: previous weapon)
//   left stick    move: pushed half way, half speed (a dead zone in the middle); its click (10, L3) held: run
//   right stick   look: a dead zone, then slow near the middle for fine aim and fast at the edge; the menu's mouse speed and
//                 its invert setting count, and through a scope it turns slower, as the mouse does (p.zoom)
//   (that is Mode 4; the menu's Controller sticks picks one of the four stick modes, as on an RC transmitter: see MODES below)
//   bottom (0, B on the SN30)   jump; held in the air, the jetpack
//   left   (2, Y)   use, as G: pull, lift, knock on walls; a dead bug: pull a leg off, squish it
//   right  (1, A)   lay a glue board, as T
//   top    (3, X)   the blueprint, as M                            (d-pad up, 12, the same)
//   d-pad down (13) crouch and creep, or stand again, as C         the right stick's click (11, R3): the flashlight on and off, as X
//   Select (8)      the controls page, as H (the game waits while it is open). A mode may give a button another job (GAME.pad, by
//                   action): in the Deathmatch Select held is the scoreboard, as Tab.
//   Start  (9)      from the title, the pause menu or the end of a game: play, as the Play button does. In play: pause, as Esc.
//   Home (16) is the system's. No button is left over. (Greg 12-15: L3 was a second use, Select a second blueprint, d-pad down a
//   second glue board; they were given to run, the controls page and crouch.)
// Rumble: Pad.rumble(strong, weak, ms) shakes the pad in hand (the browser's vibrationActuator, 'dual-rumble': a heavy and a light
// motor, each 0..1) when the menu's Controller rumble is on (S.rumble), the game is played from the pad and the pad has one; else it
// does nothing. A weaker shake does not cut a stronger one short. Pad.canRumble: the pad in hand has an actuator. NOT VERIFIED on
// Greg's SN30 Pro (2026-12-15: the pad was not connected; Chrome on Linux needs the kernel driver to offer force feedback, likely
// only in its X-input mode).
// The letters are the SN30 Pro's own: in X-input it goes by where a button sits, so its B is where an Xbox pad has A.
//
// Without the pointer lock: the game runs only while the mouse is locked to it (js/main.js), or while Pad.inUse is true, which
// Start sets. The mouse is then free (hidden over the game). A key, a mouse button, or the mouse moved more than a little sets
// it false again: the game pauses and the menu is back, so the mouse and keys work as they always did. Leaving the window, or
// the pad going away, pauses too.
// A pad whose mapping is not 'standard' sends its buttons in its own order. Those listed in LAYOUTS (by vendor and product) are put
// right: Greg's SN30 Pro on Linux is one, over Bluetooth (2dc8:6101) and plugged in (2dc8:6001): Chrome knows other 8BitDo pads, not those. Any other is read
// with the same numbers, as best it can be, and the menu's line says some buttons may be in the wrong places. The line (made here,
// under the menu's buttons) names the pad and says which button plays; in a menu it also names the last button pressed and what
// it does, so a layout can be checked by pressing round the pad.
// Sound: a browser plays sound only after a click or a key press, and Chrome does not count a controller's button as one. Start
// makes the AudioContext or wakes it, but before any click it stays asleep: the line says so, and the first click or key wakes it.
//
// What js/player.js reads: K and J as for keys (K.fire, K.jump, K.hook, K.next, K.prev, K.use, K.map, K.trap, K.run, K.creep,
// K.torch, K.controls: held, and J for the press), and the sticks as K.moveF, K.moveR (-1..1, forward and right) and K.turnX, K.turnY (radians a second, right and up).
// Pad (made empty in js/core.js): poll() (js/main.js, once a frame), inUse, name (the pad in hand, '' for none), standard,
// line (the menu's line), tune (the numbers below), other(event) (what a key or the mouse does to inUse: the page's listeners
// call it; tests call it with { type, movementX, movementY }), acts (each action's buttons, by standard number) and names (each
// button's name): js/controls.js lists the bindings from those; down (the standard buttons held now, for its picture of the pad).
(function () {
  'use strict';
  const T = {
    dead: 0.18, full: 0.92,        // the left stick: still within dead of the way out, full speed from full
    lookDead: 0.14, lookFull: 0.95, // the right stick's
    fine: 0.3,                     // the right stick's curve: fine * push + (1 - fine) * push³ of the fastest turn
    yaw: 3.4, pitch: 2.2,          // the fastest turn, radians a second at mouse speed 1 (the arrow keys: 2.4 and 1.8)
    press: 0.35,                   // how far an analog button (a trigger on some pads) goes down to count
    mouse: 40, settle: 0.97        // pixels the mouse moves, quickly, to take over again (what it moved shrinks by settle a frame)
  };
  // what each button does, by its number in the standard layout
  const ACT = { jump: [0], trap: [1], use: [2], map: [3, 12], prev: [14], next: [5, 15], grab: [4], hook: [6], fire: [7], run: [10], torch: [11], creep: [13], controls: [8] };
  const START = 9;
  // Pads in their own order: for each standard number, the pad's own button, or ['hat', axis, -1 or 1] for a d-pad sent as a hat
  // (two axes, -1, 0 or 1; an axis below 0 counts from the last, -1 being the last). The sticks are the pad's axes 0 to 3, as in
  // the standard layout.
  // The 8BitDo SN30 Pro in its own (D-input) mode, as Linux gives it: over Bluetooth (2dc8:6101) 16 buttons, and plugged in over
  // USB (2dc8:6001, "8Bitdo SF30 Pro   8Bitdo SN30 Pro", what it is while charging) 15, in the same order. The d-pad is a hat on
  // the last two axes: over Bluetooth 8 axes (the triggers' two unused, the hat on 6 and 7); plugged in, on firmware 1.37, only
  // 6 (the hat on 4 and 5: the kernel's joystick list, 2026-12-19, when the d-pad did nothing wired). From SDL's controller
  // database (Linux: 05000000c82d00000161000000010000 and 03000000c82d00000160000011010000, the same layout), and each device's
  // own list of buttons and axes on Greg's laptop (2026-12-14).
  const SN30 = { 0: 1, 1: 0, 2: 4, 3: 3, 4: 6, 5: 7, 6: 8, 7: 9, 8: 10, 9: 11, 10: 13, 11: 14, 12: ['hat', -1, -1], 13: ['hat', -1, 1], 14: ['hat', -2, -1], 15: ['hat', -2, 1], 16: 2 };
  const LAYOUTS = { '2dc8:6101': SN30, '2dc8:6001': SN30 };
  // The stick modes (S.sticks, the menu's Controller sticks), as an RC transmitter's, read the way Greg reads them (2026-12-14):
  // throttle walks forward and back, pitch looks up and down, yaw turns, roll sidesteps. Mode 1: the left stick pitch and yaw,
  // the right throttle and roll; 2: left throttle and yaw, right pitch and roll; 3: left pitch and roll, right throttle and yaw;
  // 4: left throttle and roll, right pitch and yaw (the usual shooter's sticks, and the default).
  // Each is [throttle, roll, yaw, pitch] as the pad's axes: 0 the left stick across, 1 up and down, 2 the right across, 3 up and down.
  const MODES = { 1: [3, 2, 0, 1], 2: [1, 2, 0, 3], 3: [3, 0, 2, 1], 4: [1, 0, 2, 3] };
  // what the menu's line calls each standard button, and each action
  const NAMES = ['B (bottom)', 'A (right)', 'Y (left)', 'X (top)', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'the left stick\'s click', 'the right stick\'s click',
    'd-pad up', 'd-pad down', 'd-pad left', 'd-pad right', 'Home'];
  const DOES = { jump: 'jump (held in the air: the jetpack)', trap: 'lay a glue board', use: 'use', map: 'the blueprint', prev: 'previous weapon', next: 'next weapon', grab: 'grab wood (held: climb it)',
    hook: 'grapple hook (with the rifle: its scope)', fire: 'fire', run: 'run (held)', torch: 'flashlight on and off', creep: 'crouch, or stand again', controls: 'the controls page' };
  Object.assign(Pad, { tune: T, poll, other, rumble, inUse: false, name: '', standard: true, known: true, line: '', layouts: LAYOUTS, acts: ACT, names: NAMES, start: START, down: [], canRumble: false });

  let cur = -1, had = false, held = {}, startHeld = false, moved = 0, hidden = false;
  let line = null, shown = null, labelFor, label = '', lastPressed = -1, wasDown = Pad.down;
  let inHand = null, shakeEnd = 0, shakeMag = 0;      // the pad read last; when the shake now playing ends (ms), and how strong it is

  // shake the pad: strong and weak 0..1 (its heavy and its light motor), for ms milliseconds. True if it was sent.
  function rumble(strong, weak, ms) {
    const a = inHand && inHand.vibrationActuator;
    if (!S.rumble || !Pad.inUse || !a || typeof a.playEffect !== 'function') return false;
    const now = performance.now(), mag = (strong || 0) + (weak || 0);
    if (now < shakeEnd && mag < shakeMag) return false;
    shakeEnd = now + ms; shakeMag = mag;
    try { const r = a.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: clamp(strong || 0, 0, 1), weakMagnitude: clamp(weak || 0, 0, 1) }); if (r && r.catch) r.catch(() => {}); } catch (e) { return false; }
    return true;
  }

  // the line in the menu, under its buttons
  try {
    line = document.createElement('p');
    line.style.color = '#9fd6a8'; line.style.display = 'none';
    const b = menu.querySelector('.buttons');
    if (b && b.parentNode) b.parentNode.insertBefore(line, b.nextSibling); else menu.appendChild(line);
  } catch (e) { line = null; }

  // the pads the browser lists now (null without the Gamepad API)
  function pads() {
    const n = window.navigator;
    if (!n || typeof n.getGamepads !== 'function') return null;
    try { return n.getGamepads() || null; } catch (e) { return null; }
  }
  function down(g, i) {
    const b = g.buttons && g.buttons[i];
    if (b == null) return false;
    if (typeof b === 'number') return b > T.press;
    return typeof b.value === 'number' && b.value > 0 ? b.value > T.press : !!b.pressed;
  }
  function anyDown(g) { const n = g.buttons ? g.buttons.length : 0; for (let i = 0; i < n; i++) if (down(g, i)) return true; return false; }
  // the pad in hand: the one a button was last pressed on (a laptop may list other things as pads), else the first in the
  // standard layout, else the first
  function pick(gs) {
    const live = [];
    for (let i = 0; i < gs.length; i++) { const g = gs[i]; if (g && g.connected !== false) live.push([g.index != null ? g.index : i, g]); }
    for (const [k, g] of live) if (k !== cur && anyDown(g)) { if (cur >= 0) letGo(); cur = k; break; }
    for (const [k, g] of live) if (k === cur) return g;
    const s = live.find(x => x[1].mapping === 'standard') || live[0];
    if (cur >= 0) letGo();
    cur = s ? s[0] : -1;
    return s ? s[1] : null;
  }
  // the pad's own layout, when it is not in the standard one and is listed in LAYOUTS (else null)
  function layoutOf(g) {
    if (g.mapping === 'standard') return null;
    const id = String(g.id || ''), m = id.match(/Vendor:\s*([0-9a-f]{4})\s+Product:\s*([0-9a-f]{4})/i) || id.match(/^([0-9a-f]{4})-([0-9a-f]{4})-/i);
    return m && LAYOUTS[(m[1] + ':' + m[2]).toLowerCase()] || null;
  }
  // is the button at standard number i down, on this pad with this layout
  function on(g, lay, i) {
    const r = lay ? lay[i] : i;
    if (r === undefined) return false;
    if (Array.isArray(r)) { const ax = g.axes || []; return (+ax[r[1] < 0 ? ax.length + r[1] : r[1]] || 0) * r[2] > 0.5; }
    return down(g, r);
  }
  // the job a button's action has in the mode in play: GAME.pad maps an action to another (the Deathmatch: Select is the scoreboard)
  const swap = a => (window.Controls && Controls.open) ? a : (typeof GAME !== 'undefined' && GAME && GAME.pad && GAME.pad[a]) || a;      // (the controls page open: Select closes it, as anywhere)
  Pad.swap = swap;
  // a stick pushed past its dead zone: [x, y] of the way it points, and how far, 0..1 (1 from `full` out). null inside the dead zone.
  function stick(x, y, dead, full) {
    x = +x || 0; y = +y || 0;
    const m = Math.hypot(x, y);
    return m <= dead ? null : [x / m, y / m, Math.min(1, (m - dead) / (full - dead))];
  }
  // everything the pad holds down is let go (another pad took over, or it went away)
  function letGo() {
    for (const a in held) if (held[a]) K[held[a]] = false;
    held = {}; startHeld = false;
    K.moveF = K.moveR = K.turnX = K.turnY = 0;
  }

  function poll() {
    const gs = pads(), g = gs ? pick(gs) : null;
    moved *= T.settle;
    inHand = g; Pad.canRumble = !!(g && g.vibrationActuator && typeof g.vibrationActuator.playEffect === 'function');
    if (!g) {
      if (had) { had = false; letGo(); Pad.name = ''; Pad.inUse = false; }      // it went away: the game pauses, as for Esc
    } else {
      had = true;
      const lay = layoutOf(g);
      Pad.name = nameOf(g); Pad.standard = g.mapping === 'standard'; Pad.known = Pad.standard || !!lay;
      for (let i = 0; i < NAMES.length; i++) { const d = on(g, lay, i); if (d && !wasDown[i]) lastPressed = i; wasDown[i] = d; }
      let busy = false;
      for (const a in ACT) {
        const ids = ACT[a]; let d = false;
        for (let i = 0; i < ids.length; i++) if (on(g, lay, ids[i])) d = true;
        if (d) busy = true;
        const k = held[a] || swap(a);                                // (a mode may give a button another job: GAME.pad; kept while it is held)
        if (d && !held[a]) press(k); else if (d) K[k] = true; else if (held[a]) K[k] = false;      // (held: kept down every frame, though a mouse button let go or the lock changing cleared it)
        held[a] = d ? k : false;
      }
      const s = on(g, lay, START);
      if (s && !startHeld) start();
      startHeld = s;
      const ax = g.axes || [], m = MODES[S.sticks] || MODES[4];
      const mv = stick(ax[m[1]], ax[m[0]], T.dead, T.full), lk = stick(ax[m[2]], ax[m[3]], T.lookDead, T.lookFull);
      K.moveF = mv ? -mv[1] * mv[2] : 0; K.moveR = mv ? mv[0] * mv[2] : 0;
      if (lk) {
        const c = (T.fine + (1 - T.fine) * lk[2] * lk[2]) * lk[2] * S.sens;
        K.turnX = lk[0] * c * T.yaw; K.turnY = -lk[1] * c * T.pitch * (S.invert ? -1 : 1);
      } else K.turnX = K.turnY = 0;
      if (busy || s || mv || lk) moved = 0;
    }
    const hide = Pad.inUse && state === 'play';
    if (hide !== hidden) { hidden = hide; try { hud.style.cursor = hide ? 'none' : ''; } catch (e) {} }
    show(g ? say(g) : '');
  }

  // Start: from a menu, play (a game over or won starts again, as the Play button does; a Campaign level won that has one after it
  // goes on to that, as the Next level button does); in play, pause
  const onward = () => state === 'win' && GAME.next && GAME.next();
  function start() {
    wake(true);
    if (onward()) return goLevel({ mode: 'campaign', campaign: onward() });
    if (state === 'play' && (locked || Pad.inUse || Touch.inUse)) {
      Pad.inUse = Touch.inUse = false;
      if (locked && document.exitPointerLock) document.exitPointerLock();
      return;
    }
    if (state === 'win' || state === 'over') reset();
    state = 'play'; Pad.inUse = true; moved = 0;
  }
  // a key, a mouse button or the mouse moved: the game is the mouse's again (it pauses until the menu's button locks the mouse)
  function other(e) {
    if (e.type !== 'mousemove') wake(false);
    if (!Pad.inUse) return;
    if (e.type === 'mousemove') { moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); if (moved <= T.mouse) return; }
    Pad.inUse = false; moved = 0;
  }
  addEventListener('keydown', other, true);
  addEventListener('mousedown', other, true);
  addEventListener('mousemove', other, true);
  addEventListener('blur', () => { Pad.inUse = false; });

  // the sound: made (make) or woken. The browser may keep it asleep until a click or a key (see the top).
  function wake(make) {
    try {
      if (!ac && make) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); }
      if (ac && ac.state === 'suspended' && ac.resume) { const r = ac.resume(); if (r && r.catch) r.catch(() => {}); }
    } catch (e) {}
  }
  function quiet() {
    if (!(S.vol > 0)) return false;
    if (ac) return ac.state === 'suspended';
    const u = window.navigator && window.navigator.userActivation;
    return !!u && u.hasBeenActive === false;
  }

  // the menu's line
  function nameOf(g) {
    const id = String(g.id || ''), s = id.replace(/\s*\([^)]*\)\s*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').replace(/\s+/g, ' ').trim();
    return s || id || 'a controller';
  }
  function say(g) {
    if (menuMode !== labelFor) {
      labelFor = menuMode;
      try { label = menuMode ? (GAME.text || MODES.campaign.text)(menuMode)[1] : ''; } catch (e) { label = 'Play'; }
    }
    let t = 'Controller: ' + Pad.name + '.';
    if (!Pad.known) t += ' Its buttons are in a layout this game does not know, so some may be in the wrong places.';
    if (label) t += onward() ? ' Press Start for the next level.' : ' Press Start to ' + String(label).toLowerCase() + '.';
    if (label && lastPressed >= 0) t += ' You pressed ' + NAMES[lastPressed] + ': ' + (lastPressed === START ? 'play and pause' : DOES[Object.keys(ACT).find(a => ACT[a].includes(lastPressed))] || 'nothing') + '.';
    if (quiet()) t += ' The sound starts after a click or a key press (the browser wants one first).';
    return t;
  }
  function show(t) {
    Pad.line = t;
    if (t === shown || !line) return;
    shown = t;
    try { line.textContent = t; line.style.display = t ? '' : 'none'; } catch (e) {}
  }
})();
