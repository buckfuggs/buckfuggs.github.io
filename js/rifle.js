// Tiny Bug Hunter — the Pin Rifle: a long gun that shoots one steel insect pin, straight and far, with a scope on top.
//   WEAPONS.rifle   fire: one pin every P.cd seconds. It strikes at once (a ray) the first bug or solid thing on its line,
//                   up to P.range cm off; from the hip it wanders a little (P.spread), through the scope not at all. P.dmg off a bug.
//   the scope       the hook's button (right mouse, or E; pressed once with the toggle setting) with the rifle in hand: the view
//                   closes in P.zoom times and the mouse turns that much slower. p.zoom is how far in it is now (1: not at all);
//                   js/render.js narrows the view by it and hides the gun, js/core.js and js/player.js slow the turning.
//   a pinned kill   a bug killed with a wall, floor, ceiling or piece of furniture no more than P.carry cm behind it is carried
//                   there by the pin and left on it, on its back (bug.pinned: js/main.js leaves it where it is, js/kills.js does not
//                   throw it). A pin that hits something solid stays in it. The last P.keep pins stay. A bug a pin kills, pinned
//                   or not, goes on squirming for a while (bug.squirm, P.squirm seconds: js/rig.js rocks it and works its legs).
//   Rifle.pins: the pins stuck about, for tests: { x, y, z (its point), d (the way it flew), len, bug (the bug on it, or null) }.
//   Rifle.tune: the numbers below.
// Sounds: Snd 'pin' (the shot: a spring's whack and the pin's whine), 'bolt' (the bolt worked: the next pin in), 'tick' where one lands.
(function () {
  'use strict';
  const P = {
    dmg: 12, cd: 1.0, range: 1200,                // damage (a roach has 4, a brute 16), seconds between shots, cm it reaches
    pad: 0.4,                                     // how much bigger than a bug's body it counts as hit (the fists: 1.1)
    spread: 0.02,                                 // from the hip, how far off the line it may go (about this many radians)
    zoom: 4, zoomRate: 14,                        // the scope: how far in, and how fast it gets there (per second)
    carry: 45, keep: 60,                          // cm behind a bug a surface may be for the pin to carry the body to it; pins kept
    squirm: [16, 26],                             // seconds a bug killed by a pin goes on squirming (between these), weaker and weaker
    noise: 0.45, strike: 0.15,                    // how loud the shot is to the bugs (the Zapper is 0.6), and the pin striking
    bolt: 0.42,                                   // seconds after a shot that the bolt is worked
    len: 3.6                                      // cm a pin is long (a bigger one through a bigger bug)
  };
  const HEADS = [[0.9, 0.12, 0.1], [1, 0.85, 0.2], [0.95, 0.95, 0.92], [0.2, 0.45, 0.95], [0.25, 0.75, 0.3]];
  const F = { pins: [], tune: P, shoot, scope: 0 };
  window.Rifle = F;
  let tracers = [], boltT = 0, want = false, heads = 0;

  WEAPONS.rifle = { name: 'Pin Rifle', cd: P.cd, color: [0.86, 0.9, 0.96], scope: true, custom(dt, c) { if (K.fire && p.fireCd <= 0 && spend('rifle')) shoot(c); } };
  PICK_COLOR.rifle = [0.95, 0.75, 0.35];
  PICKUP_TEXT.rifle = ['PIN RIFLE', 'One pin, straight and far. Hold right-click (or E) to look through the scope.'];

  // how far through the scope the player is looking, 0..1
  const scoped = () => clamp(((p.zoom || 1) - 1) / (P.zoom - 1), 0, 1);

  function shoot(c) {
    p.fireCd = P.cd; boltT = time + P.bolt;
    const s = P.spread * (1 - scoped()), l = c.look;
    let dx = l[0] + (Math.random() - 0.5) * 2 * s, dy = l[1] + (Math.random() - 0.5) * 2 * s, dz = l[2] + (Math.random() - 0.5) * 2 * s;
    const n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n;
    const d = [dx, dy, dz], ex = c.ex, ey = c.ey, ez = c.ez;
    const wall = raycast(ex, ey, ez, dx, dy, dz, P.range), tw = wall ? wall.t : P.range, hit = rayBug(ex, ey, ez, d, tw, P.pad);
    const t = hit ? hit.t : tw, hx = ex + dx * t, hy = ey + dy * t, hz = ez + dz * t;
    tracers.push({ x0: ex + l[0] * 2 + c.Rx * 0.8, y0: ey + l[1] * 2 - 0.6, z0: ez + l[2] * 2 + c.Rz * 0.8, x1: hx, y1: hy, z1: hz, t: time });
    Snd.ui('pin', 0.9, 0.95 + Math.random() * 0.1);
    fire('noise', ex, ey, ez, P.noise);
    shake = Math.max(shake, 0.05);
    if (hit) {
      // a head (DEFS[type].head: the Deathmatch's exterminators, Greg 12-18: "a good headshot with the pin rifle") hit is a kill
      const e = hit.e, d0 = DEFS[e.type], head = d0 && d0.head !== undefined && hy >= e.y + e.h - (d0.h - d0.head);
      if (head) e.headshot = time;
      Hit.by = 'rifle'; dmgEnemy(e, head ? Math.max(P.dmg, e.hp) : P.dmg);
      if (e.dead) e.squirm = P.squirm[0] + Math.random() * (P.squirm[1] - P.squirm[0]);
      if (e.dead && !e.bot && wall && wall.ax >= 0 && tw - t < P.carry) e.carried = tw - t, pin(e, d, wall, ex + dx * tw, ey + dy * tw, ez + dz * tw);
      else puff(hx, hy, hz, 6, [0.5, 0.58, 0.12], 25, 0.35, 60, 0.4);
    } else if (wall) {
      stick(hx, hy, hz, d, P.len, null);
      puff(hx, hy, hz, 5, [0.7, 0.66, 0.6], 12, 0.3, 40, 0.3);
      Snd.at('tick', hx, hy, hz, 0.5, 1.6); fire('noise', hx, hy, hz, P.strike);
    }
  }
  // the bug is carried to the surface behind it and left there on the pin: its back to the surface (the models turn a corpse over)
  function pin(e, d, wall, wx, wy, wz) {
    const u = [0, 0, 0]; u[wall.ax] = wall.s;
    e.x = wx + u[0] * 0.05; e.y = wy + u[1] * 0.05; e.z = wz + u[2] * 0.05;
    e.up = u[1] > 0.9 ? undefined : u;
    e.fwd = wall.ax === 1 ? undefined : [0, 1, 0];               // on a wall its head is up (on a floor or ceiling it keeps its heading)
    e.pinned = true;
    // the pin goes in through the middle of the body: its point in the surface, its head out past the body
    stick(wx, wy, wz, d, P.len + e.h * 0.9, e);
    Snd.at('tick', wx, wy, wz, 0.7, 1.3); fire('noise', wx, wy, wz, P.strike);
  }
  function stick(x, y, z, d, len, bug) {
    F.pins.push({ x: x + d[0] * 0.3, y: y + d[1] * 0.3, z: z + d[2] * 0.3, d, len, bug, head: HEADS[heads++ % HEADS.length], lit: R.lightAt ? R.lightAt(x - d[0], y - d[1], z - d[2]) : null });
    if (F.pins.length > P.keep) F.pins.shift();
  }

  // ---- the scope ----
  on('update', dt => {
    const inHand = p.weapons[p.wi] === 'rifle' && state === 'play';
    if (!inHand) want = false;
    else if (S.hookToggle) { if (J.hook) want = !want; }
    else want = !!K.hook;
    const z = p.zoom || 1, to = want ? P.zoom : 1;
    p.zoom = Math.abs(to - z) < 0.01 ? to : z + (to - z) * Math.min(1, dt * P.zoomRate);
    F.scope = scoped();
    if (boltT && time >= boltT) { boltT = 0; if (p.weapons[p.wi] === 'rifle') Snd.ui('bolt', 0.7); }
    if (tracers.length) tracers = tracers.filter(q => time - q.t < 0.15);
  });
  // a black ring round a round view, a fine cross with dots along it, posts in from the edge, a red dot in the middle
  on('lens', (c, w, h) => {
    const f = scoped();
    if (!(f > 0.01)) return;
    const cx = w / 2, cy = h / 2, r = Math.min(w, h) * (0.3 + 0.16 * f), TAU = Math.PI * 2;
    c.save(); c.globalAlpha = f;
    c.fillStyle = '#000'; c.beginPath(); c.rect(0, 0, w, h); c.arc(cx, cy, r, 0, TAU, true); c.fill();
    const g = c.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.8)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(160,120,50,0.9)'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.9)'; c.lineWidth = 1.5; c.beginPath();
    c.moveTo(cx - r, cy); c.lineTo(cx - 6, cy); c.moveTo(cx + 6, cy); c.lineTo(cx + r, cy); c.moveTo(cx, cy - r); c.lineTo(cx, cy - 6); c.moveTo(cx, cy + 6); c.lineTo(cx, cy + r); c.stroke();
    c.lineWidth = 5; c.beginPath();
    c.moveTo(cx - r, cy); c.lineTo(cx - r * 0.5, cy); c.moveTo(cx + r, cy); c.lineTo(cx + r * 0.5, cy); c.moveTo(cx, cy + r); c.lineTo(cx, cy + r * 0.5); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.9)';
    for (let i = 1; i <= 3; i++) for (const [sx, sy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.beginPath(); c.arc(cx + sx * r * 0.12 * i, cy + sy * r * 0.12 * i, 2.2, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,40,30,0.95)'; c.beginPath(); c.arc(cx, cy, 2, 0, TAU); c.fill();
    c.restore();
  });

  // ---- drawing: the streak a shot leaves for a moment, and the pins stuck about ----
  const SHAFT = R.addMesh(MeshKit.tube([[0, 0, 0], [0, 0, 1]], [0.012, 0.055], { sides: 5, caps: 0 }));      // a pin along +z, its point at 0 (stretched to its length)
  const HEAD = R.addMesh(MeshKit.ellipsoid(0.28, 0.28, 0.28, { lo: true }));
  const O = { tex: 4, tint: null, lit: null, gloss: 0.8, glow: false, alpha: 1 }, STEEL = [0.78, 0.8, 0.85], UP = [0, 1, 0], SIDE = [1, 0, 0], STREAK = [0.95, 0.95, 1];
  on('draw', () => {
    for (const q of tracers) {
      const k = 1 - (time - q.t) / 0.15, dx = q.x1 - q.x0, dy = q.y1 - q.y0, dz = q.z1 - q.z0, n = clamp(Math.hypot(dx, dy, dz) / 3 | 0, 2, 60), s = 0.07 * k;
      for (let i = 1; i <= n; i++) { const t = i / n; R.box(q.x0 + dx * t, q.y0 + dy * t, q.z0 + dz * t, s, s, s, 1, 0, STREAK, 4); }
    }
    for (const q of F.pins) {
      if (!R.visible(q.x, q.y, q.z, q.len + 1)) continue;
      const M = M4.frame(R.mat(), q.x, q.y, q.z, q.d, Math.abs(q.d[1]) > 0.9 ? SIDE : UP, 1);
      O.lit = q.lit; O.tint = STEEL; O.gloss = 0.8;
      M[8] *= q.len; M[9] *= q.len; M[10] *= q.len;
      R.mesh(SHAFT, M, O);
      const H = M4.frame(R.mat(), q.x - q.d[0] * q.len, q.y - q.d[1] * q.len, q.z - q.d[2] * q.len, q.d, UP, 1);
      O.tint = q.head; O.gloss = 0.5;
      R.mesh(HEAD, H, O);
    }
  });
  on('reset', () => { F.pins = []; tracers = []; boltT = 0; want = false; p.zoom = 1; F.scope = 0; });
})();
