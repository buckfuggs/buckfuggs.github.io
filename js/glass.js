// Buck Fuggs — the Magnifying Glass (12-17). Held on a spot within `reach` while fire is held: if sunlight falls on that spot,
// the glass gathers it to a white-hot point there (it takes `focus` seconds to come to a point). A bug under the point
// smoulders: a small one dies in about `smallT` seconds, a big one loses `big` hearts' worth of shell a second. The floor or
// whatever else it is on smokes a little. Out of the sun it does nothing but show a faint dot.
// Sunlight is read from the level's own lights (L.lights): a light of type 'sun' bright enough to be the sun (the moons are dim
// ones of the same type) shines on a spot when a line from the spot towards it leaves through one of its windows with nothing
// solid on the way: the same test the lightmap baker (bake.js) uses, so the burning spots are the bright patches on the floor.
// The weapon is only dealt in a level with such a sun (here(): the kitchen, the garage, the Roach Kingdom; not the night houses).
// It never runs out. Glass.hot: how hot the point is now (0..1, for the glint on the lens, js/models-kit-c.js); Glass.at: the
// spot it is on this frame ({ x, y, z, sun, e: the bug or null }, or null); Glass.sunAt(x, y, z); Glass.tune. Sound: Snd 'sizzle'.
(function () {
  'use strict';
  const P = {
    reach: 120,                       // cm: the spot it is held on, at most this far from his eye
    sun: 0.8,                         // a 'sun' light whose brightest color is at least this is the sun (the moons are 0.1 to 0.4)
    focus: 0.35,                      // seconds held on sunlit spots before the point is hot
    small: 5,                         // a kind with this many hearts of shell or fewer (js/core.js DEFS, before the difficulty) is a small one
    smallT: 2,                        // seconds a small one lasts under the point
    big: 1.5,                         // what a big one loses under it, a second
    tick: 0.25,                       // seconds between burns: each is a hit (the mark on the crosshair)
    smoke: 0.15,                      // seconds between wisps of smoke where it burns
    spot: 0.35                        // cm: the size of the point of light
  };
  const G0 = { tune: P, hot: 0, at: null, sunAt };
  WEAPONS.glass = { name: 'Magnifying Glass', cd: 0.2, color: [1, 0.85, 0.45], here: () => suns().length > 0, custom: aim };
  PICKUP_TEXT.glass = ['MAGNIFYING GLASS', 'In a beam of sunlight, hold it on a bug and it burns.'];
  const SMOKE = [0.36, 0.34, 0.32], EMBER = [1, 0.55, 0.15];
  let focus = 0, burnT = 0, smokeT = 0, atT = -1, heldT = -1;

  // ---- the level's suns, made plain as the baker makes them: { back: towards the sun (unit), wins: [[axis, plane, b0, b1, c0, c1], ...] }
  let cacheL = null, cache = [];
  function suns() {
    if (cacheL === L) return cache;
    cacheL = L; cache = [];
    for (const t of L.lights || []) {
      if (t.type !== 'sun' || !t.dir || !t.color || Math.max(t.color[0], t.color[1], t.color[2]) < P.sun) continue;
      const ws = t.windows || (t.window ? [t.window] : []), dl = Math.hypot(t.dir[0], t.dir[1], t.dir[2]) || 1, wins = [];
      for (let w of ws) {
        if (w.length === 4) w = [w[0], w[1], 0, w[2], w[3], 0];
        if (w.length !== 6) continue;
        const ext = [0, 1, 2].map(a => Math.abs(w[a + 3] - w[a])), a = ext.indexOf(Math.min(...ext)), b = (a + 1) % 3, c = (a + 2) % 3;
        wins.push([a, (w[a] + w[a + 3]) / 2, Math.min(w[b], w[b + 3]), Math.max(w[b], w[b + 3]), Math.min(w[c], w[c + 3]), Math.max(w[c], w[c + 3])]);
      }
      if (wins.length) cache.push({ back: [-t.dir[0] / dl, -t.dir[1] / dl, -t.dir[2] / dl], wins });
    }
    return cache;
  }
  // is the point in sunlight: from it towards the sun, out through a window, with nothing solid on the way?
  // (start the point a little off whatever it lies on: a ray that starts on a surface meets that surface)
  function sunAt(x, y, z) {
    const Q = [x, y, z];
    for (const s of suns()) {
      const B = s.back;
      for (const w of s.wins) {
        const a = w[0], b = (a + 1) % 3, c = (a + 2) % 3, gap = w[1] - Q[a], da = B[a];
        if (Math.abs(da) < 1e-6 || da * gap <= 0) continue;           // not heading for that window's wall
        const t = Math.abs(gap) / Math.abs(da), pb = Q[b] + B[b] * t, pc = Q[c] + B[c] * t;
        if (pb < w[2] || pb > w[3] || pc < w[4] || pc > w[5]) continue;
        const end = Math.max(0, (Math.abs(gap) - 0.05) / Math.abs(da));      // (stopping just short of the window's wall, as the baker does)
        if (!raycast(x, y, z, B[0], B[1], B[2], end)) return true;
      }
    }
    return false;
  }

  // ---- held: where it is aimed, whether the sun is on it, and the burning ----
  function aim(dt, c) {
    if (time - heldT > 0.25) { focus = 0; G0.hot = 0; }               // (put away and taken out again: it comes to a point anew)
    heldT = time;
    if (!K.fire) { focus = Math.max(0, focus - dt * 3); G0.hot = 0; return; }
    const l = c.look, hw = raycast(c.ex, c.ey, c.ez, l[0], l[1], l[2], P.reach), hb = rayBug(c.ex, c.ey, c.ez, l, hw ? hw.t : P.reach, 0.3);
    if (!hw && !hb) { focus = 0; G0.hot = 0; return; }              // nothing near enough to bring it to a point on
    const t = Math.max(0, (hb ? hb.t : hw.t) - 0.15), x = c.ex + l[0] * t, y = c.ey + l[1] * t, z = c.ez + l[2] * t;      // (just this side of it)
    const sun = sunAt(x, y, z), e = hb ? hb.e : null;
    G0.at = { x, y, z, sun, e }; atT = time;
    if (!sun) { focus = Math.max(0, focus - dt * 4); G0.hot = 0; return; }
    focus = Math.min(1, focus + dt / P.focus); G0.hot = focus;
    if (focus < 1) { burnT = 0; return; }
    if ((smokeT -= dt) <= 0) { smokeT = P.smoke; puff(x, y, z, 1, SMOKE, 4, 1.1, -14, 0.45); if (e) puff(x, y, z, 1, EMBER, 10, 0.25, 30, 0.25); }
    if ((burnT -= dt) > 0) return;
    burnT = P.tick;
    Snd.at('sizzle', x, y, z, e ? 0.8 : 0.45, 0.9 + Math.random() * 0.2);
    if (e && !e.dead) {
      const small = (DEFS[e.type] ? DEFS[e.type].hp : e.maxhp) <= P.small;
      dmgEnemy(e, small ? e.maxhp * P.tick / P.smallT : P.big * P.tick);
    }
  }

  on('draw', () => {
    if (atT !== time || !G0.at || !window.KitC) return;
    const a = G0.at;
    KitC.spot(a.x, a.y, a.z, P.spot, a.sun ? G0.hot : 0);
  });
  on('reset', () => { focus = 0; heldT = -1; G0.hot = 0; G0.at = null; atT = -1; cacheL = null; });

  window.Glass = G0;
})();
