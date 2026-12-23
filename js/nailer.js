// Buck Fuggs — the Brad Nailer (Greg 12-21, the worksite's own gun: "Brad nailer pickup"). A cordless finish nailer: fast,
// straight, light. The big framing nail gun on the worksite's floor is another thing (js/worksite.js: a fixed toy for the Use key).
//   WEAPONS.nailer   held down it fires a brad every P.cd seconds, one brad of ammo each ('nailer': its own packs, strips of brads).
//                    A brad flies dead straight at P.speed, P.range cm at most, and does P.dmg to the first body it meets.
//                    A body it hits is pinned: for P.pin seconds it walks at P.slow of its speed (p.pinT, p.pinK: js/player.js
//                    reads them for him and for the exterminators alike), and cannot be pinned again for P.again seconds.
//                    A brad that meets a wall, a floor or a stud stays standing in it for P.stay seconds (P.most of them at most).
//   here()           only where there is a worksite (L.site): there it adds itself to the Deathmatch's guns lying about (js/deathmatch.js
//                    tune.guns), and the exterminators fire it (js/bots.js GUN.nailer, shoot -> Nailer.shoot).
//   Nailer.brads     the brads in flight: { x, y, z, d: [dx, dy, dz], left, by: null (his) or the exterminator who fired it }
//   Nailer.stuck     the brads standing in things: { x, y, z, d, t }
//   Nailer.tune      the numbers below (every one a guess for Greg to tune).   Nailer.shoot(by, mx, my, mz, ax, ay, az) fires one.
// Sounds: 'pin' pitched up (the shot), 'stick' (a brad in a wall, quietly). tools/test-worksite.js tests it.
(function () {
  'use strict';
  const P = {
    dmg: 3, cd: 0.16,                             // an exterminator has 24: eight brads, about 1.3 s of every one landing
    speed: 900, range: 420,                       // cm a second; cm it reaches
    spread: 0.012,                                // radians off the aim at most
    pin: 0.4, slow: 0.3, again: 1.5,              // a hit body walks at `slow` of its speed for `pin` s; not pinned again for `again` s
    pad: 0.5,                                     // how much bigger than a body a brad counts as hitting it
    noise: 0.45,                                  // how loud a shot is (the Zapper: 0.6)
    found: 30, max: 90, pack: 20,                 // brads that come with it; the most carried; a strip
    stay: 14, most: 50,                           // seconds a brad stays standing in what it hit; how many stand at once
    wild: 1.3                                     // the exterminators' aim error with it, times their skill's (js/bots.js)
  };
  const STEEL = [0.86, 0.87, 0.9], YEL = [0.98, 0.78, 0.1];
  const brads = [], stuck = [];
  const F = window.Nailer = { tune: P, brads, stuck, shoot };

  WEAPONS.nailer = { name: 'Brad Nailer', found: P.found, cd: P.cd, color: YEL, here: () => !!L.site,
    custom(dt, c) {
      if (!(K.fire && p.fireCd <= 0 && spend('nailer'))) return;
      p.fireCd = P.cd;
      const l = c.look, mx = c.ex + l[0] * 2 + c.Rx * 0.8, my = c.ey + l[1] * 2 - 0.6, mz = c.ez + l[2] * 2 + c.Rz * 0.8;
      // aimed at what the crosshair is on, as the other guns are (from the muzzle, low and to the right of the eye)
      const far = raycast(c.ex, c.ey, c.ez, l[0], l[1], l[2], 600), ft = far ? Math.max(far.t, 12) : 600;
      const ax = c.ex + l[0] * ft - mx, ay = c.ey + l[1] * ft - my, az = c.ez + l[2] * ft - mz, al = Math.hypot(ax, ay, az);
      shoot(null, mx, my, mz, ax / al, ay / al, az / al);
      Snd.ui('pin', 0.55, 1.7 + Math.random() * 0.15);
      fire('noise', c.ex, c.ey, c.ez, P.noise, 'nailer');
      shake = Math.max(shake, 0.02);
    } };
  SLOT.nailer = 7;                                // with the Pin Rifle
  PICK_COLOR.nailer = YEL; PICK_COLOR['ammo-nailer'] = [0.9, 0.86, 0.6];
  PICKUP_TEXT.nailer = ['BRAD NAILER', 'Fast and straight. A brad pins whoever it hits for a moment.'];
  if (window.Ammo) { Ammo.tune.guns.nailer = { max: P.max, found: P.found, pack: P.pack, what: 'brads' }; Ammo.tune.weight.nailer = 0; }
  { const dm = MODES.deathmatch; if (L.site && dm && dm.tune && !dm.tune.guns.includes('nailer')) dm.tune.guns.push('nailer'); }      // one of the worksite's guns lying about (the level is fixed once the page is up)
  if (window.Bots) Bots.GUN.nailer = { want: 4, at: [15, 320], speed: P.speed, wild: P.wild };

  function shoot(by, mx, my, mz, ax, ay, az) {
    const j = () => (Math.random() - 0.5) * 2 * P.spread;
    let dx = ax + j(), dy = ay + j(), dz = az + j(); const n = Math.hypot(dx, dy, dz);
    brads.push({ x: mx, y: my, z: mz, d: [dx / n, dy / n, dz / n], left: P.range, by: by || null });
    if (by) Snd.at('pin', mx, my, mz, 0.5, 1.7);
  }
  function pinDown(b) { if (!(time < (b.pinFree || 0))) { b.pinT = time + P.pin; b.pinK = P.slow; b.pinFree = time + P.again; } }

  on('update', dt => {
    if (state !== 'play') return;
    for (let i = brads.length - 1; i >= 0; i--) {
      const g = brads[i], d = g.d, s = Math.min(P.speed * dt, g.left);
      const wall = raycast(g.x, g.y, g.z, d[0], d[1], d[2], s), max = wall ? wall.t : s;
      const hit = rayBug(g.x, g.y, g.z, d, max, P.pad, g.by);
      const u = g.by && window.Bots ? Bots.rayHim(g.x, g.y, g.z, d[0], d[1], d[2], hit ? hit.t : max, P.pad) : -1;
      const dmg = tuned('nailer', 'dmg', P.dmg);
      if (u >= 0) {
        Bots.hurtHim(g.by, dmg, g.x, g.z, 'nailer'); pinDown(p);
        brads.splice(i, 1); continue;
      }
      if (hit) {
        const t = hit.t;
        if (hit.e.bot) pinDown(hit.e);
        if (g.by) Bots.blame(hit.e, g.by); else Hit.by = 'nailer';
        dmgEnemy(hit.e, dmg);
        puff(g.x + d[0] * t, g.y + d[1] * t, g.z + d[2] * t, 3, STEEL, 14, 0.2, 40, 0.3);
        brads.splice(i, 1); continue;
      }
      if (wall) {
        const t = wall.t - 0.5, x = g.x + d[0] * t, y = g.y + d[1] * t, z = g.z + d[2] * t;
        stuck.push({ x, y, z, d, t: 0 }); if (stuck.length > P.most) stuck.shift();
        puff(x, y, z, 2, [0.85, 0.85, 0.82], 8, 0.2, 30, 0.2);
        Snd.at('stick', x, y, z, 0.25, 1.6);
        brads.splice(i, 1); continue;
      }
      g.x += d[0] * s; g.y += d[1] * s; g.z += d[2] * s; g.left -= s;
      if (g.left <= 0.01) brads.splice(i, 1);
    }
    for (const n of stuck) n.t += dt;
    while (stuck.length && stuck[0].t > P.stay) stuck.shift();
  });
  on('reset', () => { brads.length = 0; stuck.length = 0; p.pinT = 0; });
  on('world', () => { stuck.length = 0; });        // (what they stood in may be gone)

  // ---- drawn: a brad in flight is a bright speck with a streak behind it; one standing in a wall, two specks of steel ----
  on('draw', () => {
    for (const g of brads) { const d = g.d; R.box(g.x, g.y, g.z, 0.2, 0.2, 0.2, 1, 0, STEEL, 4); R.box(g.x - d[0] * 2, g.y - d[1] * 2, g.z - d[2] * 2, 0.14, 0.14, 0.14, 1, 0, STEEL, 4); }
    for (const n of stuck) { const d = n.d; R.box(n.x, n.y, n.z, 0.11, 0.11, 0.11, 1, 0, STEEL, 0); R.box(n.x - d[0] * 0.5, n.y - d[1] * 0.5, n.z - d[2] * 0.5, 0.14, 0.14, 0.14, 1, 0, STEEL, 0); }
  });

  // ---- its model: a yellow body over the grip, a black nose, a long magazine of brads slanting back under it ----
  const Gr = window.Gear;
  if (!Gr || typeof R === 'undefined' || !R.addMesh) return;
  try {
    const Kk = Gr.K, put = Gr.put, at = Gr.at, G = Gr.G;
    const BODY = R.addMesh(Gr.enamel(Kk.join(
      Kk.move(Kk.box(1.5, 2.2, 5.2, 0.35), 0, 3.3, -2.6),                              // the motor housing
      Kk.move(Kk.box(1.3, 1.5, 1.6, 0.3), 0, 3.0, 0.9))));                             // its back cap
    const DARK = R.addMesh(Kk.join(
      Gr.black(Kk.join(
        Kk.move(Kk.box(0.7, 2.6, 1.0, 0.1), 0, 2.6, -5.6),                             // the nose
        Kk.move(Kk.turn(Kk.box(0.5, 0.9, 6.4, 0.08), 0.32, 0, 0), 0, 0.7, -2.9),       // the magazine, slanting back
        Gr.trigger())),
      Gr.gripOf(Gr.rubberC)));
    const TIP = R.addMesh(Gr.chrome(Kk.move(Kk.box(0.3, 0.5, 0.9, 0.05), 0, 1.6, -6.2)));      // the driver's tip
    Gr.gun('nailer', { pose: Gr.POSE, mid: [0, 2.4, -2.8], size: 0.24, draw(M) {
      const kick = Math.sin((G.k || 0) * Math.PI) * 0.25, N = kick ? at(R.mat(), M, 0, 0, kick, 0, 0, 0, 1) : M;
      put(BODY, N, 0.35, YEL); put(DARK, N, 0.3); put(TIP, N, 0.9);
    } });
    const STRIP = R.addMesh(Gr.chrome(Kk.box(2.6, 1.0, 0.25, 0.03)));
    Gr.pickup('ammo-nailer', 3, 0.2, (x, y, z, spin) => { put(STRIP, at(R.mat(), null, x, y - 1.2, z, spin, 0, 0.2, 1), 0.8); });
  } catch (e) { oops('nailer model', e); }
})();
