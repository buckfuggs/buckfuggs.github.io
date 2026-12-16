// Buck Fuggs: playing on a phone or tablet (a touch screen). Step 1 of the phone plan: the game starts and runs there.
//
// A finger tapping Play (or Restart), or any tap on a phone, sets Touch.inUse: the game then runs without the pointer lock, as it does for a controller
// (Pad.inUse), since a phone has no mouse to lock. The same tap asks for full screen and turns the screen sideways (Android
// Chrome does both; where the browser refuses, nothing breaks). Held sideways is the only way it plays: upright, a card says to
// turn the phone and the game waits (Touch.wait, read by js/main.js).
// It pauses (the menu is back) on the pause button at the top (#tpause), a tap on the turn-sideways card, leaving full screen
// (Android's back gesture), the page hidden or the window left (another app, the screen off, split screen), Esc, or the mouse's
// lock lost on a laptop with a touch screen. A controller's Start pauses it too (js/pad.js).
// No touch controls yet (step 2): for now a paired controller plays it.
// Touch (made in js/core.js, with phone: no mouse at all, so js/render.js draws fewer pixels and no antialiasing): inUse, wait,
// poll() (js/main.js, once a frame), tap(event) and pause() (what the page's listeners call). tools/test-touch.js
(function () {
  'use strict';
  Touch.inUse = false;
  Touch.wait = false;
  let card = null, btn = null;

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
  function pause() { Touch.inUse = false; }
  Touch.tap = tapped; Touch.pause = pause;      // (for tools/test-touch.js)

  for (const id of ['play', 'restart']) { const b = $(id); if (b && b.addEventListener) b.addEventListener('click', tapped, true); }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) pause(); });
  document.addEventListener('webkitfullscreenchange', () => { if (!document.webkitFullscreenElement) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  addEventListener('keydown', e => { if (e.code === 'Escape') pause(); }, true);      // (Esc: as it frees the mouse; it also leaves full screen)
  addEventListener('blur', pause);
  // a laptop with a touch screen and a mouse: a finger on Play took the lock too, and losing it pauses as it always did
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !Touch.phone) pause(); });

  // the card that says to turn the phone, over the game while it waits
  function show(on) {
    if (!card) {
      if (!on) return;
      card = document.createElement('div');
      card.id = 'turn';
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
      btn = document.createElement('div');
      btn.id = 'tpause';
      btn.textContent = 'II';
      btn.addEventListener('click', pause);
      document.body.appendChild(btn);
    }
    btn.style.display = on ? 'flex' : 'none';
  }
  let btnOn = false;

  Touch.poll = function () {
    if (Touch.inUse && state !== 'play') Touch.inUse = false;      // (won, lost, or back to the title: the next tap on Play starts it again)
    const wait = Touch.inUse && innerHeight > innerWidth;
    if (wait !== Touch.wait) { Touch.wait = wait; show(wait); }
    const b = Touch.inUse && !wait;
    if (b !== btnOn) { btnOn = b; pauseButton(b); }
  };
})();
