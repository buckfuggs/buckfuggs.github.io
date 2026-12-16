// Buck Fuggs: playing on a phone or tablet (a touch screen). Step 1 of the phone plan: the game starts and runs there; step 2:
// it plays there, with thumbs.
//
// A finger tapping Play (or Restart), or any tap on a phone, sets Touch.inUse: the game then runs without the pointer lock, as it does for a controller
// (Pad.inUse), since a phone has no mouse to lock. The same tap asks for full screen and turns the screen sideways (Android
// Chrome does both; where the browser refuses, nothing breaks). Held sideways is the only way it plays: upright, a card says to
// turn the phone and the game waits (Touch.wait, read by js/main.js).
// It pauses (the menu is back) on the pause button at the top (#tpause), a tap on the turn-sideways card, leaving full screen
// (Android's back gesture), the page hidden or the window left (another app, the screen off, split screen), Esc, or the mouse's
// lock lost on a laptop with a touch screen. A controller's Start pauses it too (js/pad.js).
//
// The controls (#tctl, over the game while it is played by touch):
//   left thumb, anywhere on the left of the screen (LEFT of its width): a stick that starts where the thumb lands. Pushed half way,
//     half speed; pushed out past RUN times its ring, he runs (the knob turns orange).
//   right thumb, anywhere else not on a button: drag to look, as the mouse does (the menu's mouse speed and invert count, and a
//     scope turns slower). A thumb on FIRE looks too as it drags, so he can aim while he shoots.
//   the big buttons, bottom right: FIRE, JUMP (held in the air: the jetpack), HOOK (the grapple; with the Pin Rifle, its scope),
//     GRAB (held by wood: the gloves climb), DUCK (crouch or stand); the small row, top right: NEXT weapon, LIGHT, USE, MAP, TRAP.
//   They go into K and J as the keys do (js/player.js reads them), and the stick as K.moveF and K.moveR, as a controller's.
// Everything held is let go when play stops (paused, upright, won or lost).
// Touch (made in js/core.js, with phone: no mouse at all, so js/render.js draws fewer pixels and no antialiasing): inUse, wait,
// tune (the numbers below), poll() (js/main.js, once a frame, after Pad.poll, so a thumb on the stick wins over an idle
// controller), tap(event) and pause() (what the page's listeners call), and down, move, up (a finger's pointer events on the
// controls: tests call them with { pointerId, clientX, clientY, act }). tools/test-touch.js
(function () {
  'use strict';
  const T = {
    left: 0.42,                    // the stick's side: the left part of the screen's width
    ring: 56,                      // how far the thumb goes for full speed, pixels
    dead: 0.12,                    // still within this much of the ring
    run: 1.3,                      // pushed out past ring * run: running
    look: 0.006                    // radians a pixel of drag turns, at mouse speed 1 (the mouse's is 0.0024: a thumb's drag is short)
  };
  // the buttons: what each presses in K and J, its label, its size and where (pixels from the right and bottom; the small row from
  // the right and top). look: a thumb on it looks too as it drags.
  const BUTTONS = [
    { act: 'fire', label: 'FIRE', size: 80, right: 22, bottom: 30, look: true },
    { act: 'jump', label: 'JUMP', size: 64, right: 118, bottom: 14 },
    { act: 'hook', label: 'HOOK', size: 56, right: 28, bottom: 126 },
    { act: 'grab', label: 'GRAB', size: 56, right: 110, bottom: 98 },
    { act: 'creep', label: 'DUCK', size: 50, right: 200, bottom: 18 },
    { act: 'next', label: 'NEXT', size: 44, right: 14, top: 50, small: true },
    { act: 'torch', label: 'LIGHT', size: 44, right: 64, top: 50, small: true },
    { act: 'use', label: 'USE', size: 44, right: 114, top: 50, small: true },
    { act: 'map', label: 'MAP', size: 44, right: 164, top: 50, small: true },
    { act: 'trap', label: 'TRAP', size: 44, right: 214, top: 50, small: true }
  ];
  Object.assign(Touch, { inUse: false, wait: false, tune: T, buttons: BUTTONS });
  let card = null, btn = null, pad = null, ring = null, knob = null;

  // a tap on Play or Restart, by a finger: full screen, sideways, and the game is the touch screen's. (Runs before core.js's own
  // click handler, which sets the state and asks for the pointer lock; that ask fails on a phone and does no harm.)
  function tapped(e) {
    // (a finger or a pen; on a phone with no mouse at all, Touch.phone, any tap: the pointer lock cannot work there anyway)
    if (!e || !(e.pointerType === 'touch' || e.pointerType === 'pen' || Touch.phone)) return;
    Touch.inUse = true;
    try {
      const el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen;
      if (fs && !(document.fullscreenElement || document.webkitFullscreenElement)) {
        const r = fs.call(el, { navigationUI: 'hide' });
        if (r && r.then) r.then(sideways, () => {}); else sideways();
      } else sideways();
    } catch (err) {}
  }
  function sideways() {
    try { const o = screen.orientation; if (o && o.lock) { const r = o.lock('landscape'); if (r && r.catch) r.catch(() => {}); } } catch (err) {}
  }
  function pause() { Touch.inUse = false; letGo(); }
  Touch.tap = tapped; Touch.pause = pause;      // (for tools/test-touch.js)

  for (const id of ['play', 'restart']) { const b = $(id); if (b && b.addEventListener) b.addEventListener('click', tapped, true); }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pause(); });
  document.addEventListener('webkitfullscreenchange', () => { if (!document.webkitFullscreenElement) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('keydown', e => { if (e.code === 'Escape') pause(); }, true);      // (Esc: as it frees the mouse; it also leaves full screen)
  addEventListener('blur', pause);
  // a laptop with a touch screen and a mouse: a finger on Play took the lock too, and losing it pauses as it always did
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !Touch.phone) pause(); });

  // ---- the fingers on the controls ----
  // each finger down, by its pointerId: { kind: 'stick' | 'look' | 'button', act, x, y (where it is), ox, oy (where the stick began) }
  const fingers = new Map();
  let stickRun = false;
  const playing = () => Touch.inUse && !Touch.wait && state === 'play' && !(window.Controls && Controls.open);
  function down(e) {
    // (a mouse on a laptop with a touch screen is not a thumb: it keeps its own clicks; on a phone, any pointer is)
    if (!playing() || (e.pointerType === 'mouse' && !Touch.phone)) return;
    const act = e.act !== undefined ? e.act : e.target && e.target.dataset && e.target.dataset.act;
    const f = { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, act: act || null };
    const b = act && BUTTONS.find(q => q.act === act);
    if (b) { f.kind = 'button'; f.look = !!b.look; press(act); light(act, true); }
    else f.kind = e.clientX < innerWidth * T.left && ![...fingers.values()].some(g => g.kind === 'stick') ? 'stick' : 'look';
    fingers.set(e.pointerId, f);
    if (f.kind === 'stick') showStick(f);
  }
  function move(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    f.x = e.clientX; f.y = e.clientY;
    if (!playing()) return;
    if (f.kind === 'look' || f.look) {
      const k = T.look * S.sens / (p.zoom || 1);
      p.yaw += dx * k; p.pitch = clamp(p.pitch - dy * k * (S.invert ? -1 : 1), -1.5, 1.5);
    } else if (f.kind === 'stick') showStick(f);
  }
  function up(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    fingers.delete(e.pointerId);
    if (f.kind === 'button' && ![...fingers.values()].some(g => g.act === f.act)) { K[f.act] = false; light(f.act, false); }
    if (f.kind === 'stick') { K.moveF = K.moveR = 0; if (stickRun) { K.run = false; stickRun = false; } showStick(null); }
  }
  Touch.down = down; Touch.move = move; Touch.up = up;
  // every finger let go: what they held is up again
  function letGo() {
    for (const f of fingers.values()) {
      if (f.kind === 'button') { K[f.act] = false; light(f.act, false); }
      if (f.kind === 'stick') { K.moveF = K.moveR = 0; showStick(null); }
    }
    if (stickRun) { K.run = false; stickRun = false; }
    fingers.clear();
  }
  // the stick's push now: forward and right, -1..1, and whether it is out far enough to run
  function stickNow(f) {
    const dx = f.x - f.ox, dy = f.y - f.oy, m = Math.hypot(dx, dy) / T.ring;
    if (m <= T.dead) return [0, 0, false];
    const k = Math.min(1, (m - T.dead) / (1 - T.dead)) / m / T.ring;
    return [-dy * k, dx * k, m >= T.run];
  }

  // ---- what is drawn ----
  function el(tag, id, css) {
    const d = document.createElement(tag);
    if (id) d.id = id;
    if (css) d.style.cssText = css;
    return d;
  }
  // the controls' layer, made the first time it is shown
  function build() {
    pad = el('div', 'tctl');
    for (const b of BUTTONS) {
      const d = el('div', null, 'width:' + b.size + 'px;height:' + b.size + 'px;right:' + b.right + 'px;' + (b.top != null ? 'top:' + b.top : 'bottom:' + b.bottom) + 'px');
      d.className = 'tb' + (b.small ? ' small' : '');
      d.dataset.act = b.act; d.textContent = b.label;
      pad.appendChild(d);
    }
    ring = el('div', null); ring.className = 'tring';
    knob = el('div', null); knob.className = 'tknob';
    pad.appendChild(ring); pad.appendChild(knob);
    // one finger is one pointer; a finger keeps sending to the layer once it is down (pointer capture), wherever it slides
    pad.addEventListener('pointerdown', e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (err) {} down(e); });
    pad.addEventListener('pointermove', e => { e.preventDefault(); move(e); });
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    pad.addEventListener('lostpointercapture', up);
    document.body.appendChild(pad);
    showStick(null);
  }
  function light(act, on) {
    if (!pad) return;
    try { const d = pad.querySelector('[data-act="' + act + '"]'); if (d) d.classList.toggle('on', on); } catch (err) {}
  }
  // the stick's ring and knob: where the thumb began and where it is; with no thumb on it, a faint ring where a thumb might go
  function showStick(f) {
    if (!ring) return;
    const r = T.ring, run = !!(f && stickNow(f)[2]);
    let cx = 40 + r, cy = innerHeight - 40 - r, kx = cx, ky = cy;
    if (f) {
      cx = f.ox; cy = f.oy;
      const dx = f.x - f.ox, dy = f.y - f.oy, m = Math.hypot(dx, dy), lim = r * T.run;
      kx = cx + (m > lim ? dx * lim / m : dx); ky = cy + (m > lim ? dy * lim / m : dy);
    }
    ring.style.cssText = 'left:' + (cx - r) + 'px;top:' + (cy - r) + 'px;width:' + 2 * r + 'px;height:' + 2 * r + 'px;opacity:' + (f ? 0.9 : 0.4);
    knob.style.cssText = 'left:' + (kx - 22) + 'px;top:' + (ky - 22) + 'px;opacity:' + (f ? 0.95 : 0.4) + (run ? ';background:rgba(255,150,40,0.85)' : '');
  }

  // the card that says to turn the phone, over the game while it waits
  function show(on) {
    if (!card) {
      if (!on) return;
      card = el('div', 'turn');
      card.textContent = 'Turn your phone sideways to play. (Tap to pause.)';
      card.addEventListener('click', pause);
      document.body.appendChild(card);
    }
    card.style.display = on ? 'flex' : 'none';
  }
  // the pause button, at the top in the middle while the game is played by touch (a click, so the tap ends on it, not on the menu)
  function pauseButton(on) {
    if (!btn) {
      if (!on) return;
      btn = el('div', 'tpause');
      btn.textContent = 'II';
      btn.addEventListener('click', pause);
      document.body.appendChild(btn);
    }
    btn.style.display = on ? 'flex' : 'none';
  }
  let shown = false;

  Touch.poll = function () {
    if (Touch.inUse && state !== 'play') Touch.inUse = false;      // (won, lost, or back to the title: the next tap on Play starts it again)
    const wait = Touch.inUse && innerHeight > innerWidth;
    if (wait !== Touch.wait) { Touch.wait = wait; show(wait); }
    const on = playing();
    if (on !== shown) {
      shown = on; pauseButton(on);
      if (on && !pad) build();
      if (pad) pad.style.display = on ? 'block' : 'none';
      if (!on) letGo();
    }
    // the stick, every frame (after js/pad.js, which sets these to 0 each frame while a controller is connected)
    for (const f of fingers.values()) if (f.kind === 'stick') {
      const [fw, rt, run] = stickNow(f);
      K.moveF = fw; K.moveR = rt;
      if (run !== stickRun) { stickRun = run; K.run = run; } else if (run) K.run = true;
    }
  };
})();
