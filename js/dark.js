// Tiny Bug Hunter — js/dark.js: the dark (the Hunt only; Greg 12-22: "dim areas, a torch with a limited battery, and muzzle flash
// that lights him up").
//   THE BATTERY   his flashlight runs T.batt.secs seconds of light and charges itself while it is switched off (X), full again in
//                 T.batt.charge: never lost for good (his pick, over finding batteries). Low, it dims and flickers; flat, it goes out and
//                 will not stay on till it has T.batt.start in it. The faint glow close round him is always there. p.batt 0..1; p.torchK
//                 how bright the beam is now (js/render.js, js/ai.js's beam(), js/stealth.js go by it). A ring round the HUD's
//                 flashlight dot shows it.
//   LAMPS OUT     each Hunt a room or two (T.rooms) has its light out: the baked light there is turned down to T.dim (Dark.rooms;
//                 js/render.js: the world's shader, and R.lightAt, so the bugs' and the stalker's eyes go by it too). It hides him, and
//                 them. Never the one he comes in by.
//   MUZZLE FLASH  a shot lights what is ahead of him for an instant (R.lamps, the Deathmatch's flashlight slots, empty in the Hunt)
//                 and makes him plain to see for T.flash.t seconds (Dark.flash(), in Stealth.visibility).
// Its dice are its own. The address: ?dark=off, all of it off (tools/harness.js adds that to every test's address that does not name
// dark=). tools/test-dark.js tests it.
(function () {
  'use strict';
  const T = {
    batt: { secs: 180, charge: 90, low: 0.2, start: 0.05, least: 0.4 },      // least: how bright it still is just before it goes out
    rooms: [1, 2, 2], one: 1, dim: 0.2,           // lamps out: how many rooms (easy, normal, hard), in a place of one room at most `one`; how much of the light is left
    area: [9000, 0.45],                           // a room for that: at least [0] cm2 of floor, and no more than [1] of the whole place
    // how plain a shot makes him (added to how visible he is, 0 to 1.8), and for how long; blast: a bang within `near` cm lights him so
    flash: { t: 0.35, show: 0.07, blaster: 0.4, scatter: 0.45, saltrifle: 0.5, rifle: 0.15, launch: 0.8, plasma: 0.35, blast: 0.6, near: 120 }
  };
  const OFF = params.get('dark') === 'off';
  let seed = 7;
  const rnd = () => (seed = seed * 1664525 + 1013904223 >>> 0) / 4294967296;
  const DK = window.Dark = { tune: T, on: !OFF, rooms: [], flash, at };
  const hunting = () => !OFF && GAME === MODES.hunt;

  // ---- the lamps out ----
  const NOT = /inside|duct|attic|crawl|cellar|chase|door|between|window|under|behind|over|^in |^on |stairs/i;
  function deal() {
    DK.rooms = [];
    seed = 7 + Math.floor((window.performance && performance.now ? performance.now() : 0) * 1000) >>> 0;
    const zs = L.zones || [], ar = z => (z.x1 - z.x0) * (z.z1 - z.z0), whole = Math.max(1, ...zs.map(ar)), s = L.spawn;
    const ok = zs.filter(z => !NOT.test(z.name) && z.y1 - z.y0 > 100 && ar(z) >= T.area[0] && ar(z) <= whole * T.area[1] && !(s.x > z.x0 && s.x < z.x1 && s.z > z.z0 && s.z < z.z1 && s.y + 3 > z.y0 && s.y < z.y1));
    let n = S.diff === 'easy' ? T.rooms[0] : S.diff === 'hard' ? T.rooms[2] : T.rooms[1];
    if (ok.length < 4) n = Math.min(n, T.one);
    while (n-- > 0 && ok.length) DK.rooms.push(ok.splice(rnd() * ok.length | 0, 1)[0]);
  }
  // how much of its light is left at a place: 1, or down to T.dim in a room whose lamp is out
  function at(x, y, z) { return R.unlitAt(x, y, z); }
  // the renderer told of it, and all that remembers the light there (the bugs' map, the droppings): at a game's start, and when it is over
  function tell() { R.unlit(DK.rooms, T.dim); fire('light'); }

  // ---- the muzzle flash ----
  let fT = -9, fK = 0, lit = false;
  function flash() { const k = 1 - (time - fT) / T.flash.t; return k > 0 && k <= 1 ? fK * k : 0; }
  on('noise', (x, y, z, loud, what) => {
    if (!what || !hunting()) return;
    const F = T.flash, blast = (what === 'bang' || what === 'mortar') && Math.hypot(x - p.x, y - p.y, z - p.z) < F.near, k = blast ? F.blast : typeof F[what] === 'number' && what !== 't' ? F[what] : 0;
    if (!k || k < flash()) return;
    fT = time; fK = k;
  });

  on('reset', () => { fT = -9; fK = 0; p.batt = 1; p.torchK = 1; if (DK.rooms.length) { DK.rooms = []; tell(); } });
  on('start', () => { if (!hunting()) return; deal(); tell(); });
  let was = true, inT = 0, told = 0;
  on('update', dt => {
    if (!hunting() || state !== 'play') return;
    const B = T.batt; if (p.batt === undefined) p.batt = 1;
    if (p.torch !== false) {
      if (!was && p.batt < B.start) { p.torch = false; Snd.ui('click', 0.4, 0.8); }      // switched on too soon: it only clicks
      else if ((p.batt = Math.max(0, p.batt - dt / (B.secs * (p.cell || 1)))      /* p.cell: the button battery of js/parts.js */) <= 0) {
        p.torch = false; Snd.ui('click', 0.7, 0.7);
        if (time > told) { told = time + 60; say('YOUR FLASHLIGHT IS FLAT', 'Leave it off (X) and it charges itself. The dark hides you too.', 4); }
      }
    } else p.batt = Math.min(1, p.batt + dt / B.charge);
    was = p.torch !== false;
    const low = p.batt < B.low ? p.batt / B.low : 1;
    p.torchK = low >= 1 ? 1 : (B.least + (1 - B.least) * low) * (Math.sin(time * 31) + Math.sin(time * 17.3) > 1.55 - 0.5 * (1 - low) ? 0.35 : 1);      // (low: dimmer, with a flicker, more of it the lower it is)
    // the shot's light ahead of him, for an instant
    const show = time - fT < T.flash.show && time >= fT, Q = R.lamps;
    if (show) { const l = lookDir(); Q.n = 1; Q.at[0] = p.x; Q.at[1] = p.y + EYE; Q.at[2] = p.z; Q.dir[0] = l[0]; Q.dir[1] = l[1]; Q.dir[2] = l[2]; lit = true; }
    else if (lit) { Q.n = 0; lit = false; }
    if (DK.rooms.length && !DK.told) {
      inT = at(p.x, p.y + 3, p.z) < T.dim * 1.5 ? inT + dt : 0;
      if (inT > 1.5 && !msg) { DK.told = true; say('THE LAMP IS OUT IN HERE', 'It is harder to see you in the dark. It is harder to see them too.', 4); }
    }
  });
  on('reset', () => { DK.told = false; inT = 0; told = 0; was = true; if (lit) { R.lamps.n = 0; lit = false; } });

  // ---- the HUD: a ring round the flashlight's dot (js/hud.js) ----
  on('hud', c => {
    if (!hunting() || state === 'title' || p.batt === undefined) return;
    const b = p.batt, low = b < T.batt.low;
    c.lineWidth = 2; c.beginPath(); c.arc(227, 45, 9, 0, 6.283); c.strokeStyle = 'rgba(255,255,255,0.15)'; c.stroke();
    if (b > 0.01) { c.beginPath(); c.arc(227, 45, 9, -1.571, -1.571 + 6.283 * b); c.strokeStyle = low ? (Math.sin(time * 8) > 0 || p.torch === false ? '#ff6a4a' : '#7a2a22') : p.torch === false ? '#7ab8e8' : '#fff2b0'; c.stroke(); }
    c.lineWidth = 1;
  });
})();
