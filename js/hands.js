// Tiny Bug Hunter — bare hands, and the bug poison. In the sandbox the player starts with nothing else: the weapons are found.
//   WEAPONS.hands   fists: a punch each press (held: one every cd), left and right in turn. It lands on the first bug within
//                   P.reach of the eye along the look, unless a wall or floor comes first: P.dmg off it, and a small bug is shoved back.
//   bug poison      a pickup, kind 'poison' (Hands.jar(x, y, z) makes one): full hearts, and for P.time seconds the gloves drip
//                   with it. A poisoned punch does P.poison.dmg, comes faster and throws bugs further. The fists come to hand.
//   Hands.poison    seconds of poison left (0: none).  Hands.punch: the punch now in flight, for the view model: { side: 1 right
//                   or -1 left, t: seconds since it was thrown } (t is large when the fists are at rest).
// Sounds: Snd 'swish' (a punch that meets nothing), 'punch' (one that lands), 'thump' (one that meets a wall), 'poison' (a jar).
(function () {
  'use strict';
  const P = {
    reach: 8.5, pad: 1.1,                         // cm from the eye a punch reaches; how much bigger than a bug's body it counts as hit
    dmg: 2, cd: 0.36, shove: 7,                   // damage, seconds between punches, cm a bug of half width 4 is shoved (smaller ones further, at most 8)
    noise: 0.15,                                  // how loud a landed punch is to the bugs (a shot is 0.6)
    time: 30,                                     // seconds a jar of poison lasts
    poison: { dmg: 30, cd: 0.24, shove: 2, reach: 1.5 }      // while it does: the damage, the seconds between punches, shoves this many times further, reach this much more
  };
  const GREEN = [0.45, 1, 0.3];
  const H = { poison: 0, punch: { side: -1, t: 9 }, tune: P, jar };
  window.Hands = H;

  // the first bug the punch meets: { e, t } (t: cm from the eye), or null. A bug's body is a box round mid(bug): r wide, h tall
  // standing; on a wall or ceiling (up set) as wide every way as the larger of the two.
  function aim(ex, ey, ez, d, reach) {
    const es = enemies; let best = null, bt = reach;
    for (let i = 0; i < es.length; i++) {
      const e = es[i]; if (e.dead) continue;
      const m = mid(e), w = (e.up ? Math.max(e.r, e.h / 2) : e.r) + P.pad, h = (e.up ? w - P.pad : e.h / 2) + P.pad;
      const lo = [m[0] - w, m[1] - h, m[2] - w], hi = [m[0] + w, m[1] + h, m[2] + w], o = [ex, ey, ez];
      let t0 = 0, t1 = bt;
      for (let a = 0; a < 3 && t0 <= t1; a++) {
        if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) t1 = -1; continue; }
        let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a]; if (ta > tb) { const s = ta; ta = tb; tb = s; }
        if (ta > t0) t0 = ta; if (tb < t1) t1 = tb;
      }
      if (t0 <= t1 && t0 < bt) { best = e; bt = t0; }
    }
    return best && { e: best, t: bt };
  }
  // shoved back along the floor, the smaller the further. Only a bug standing upright: one on a wall or ceiling keeps its hold.
  function shove(e, dx, dz, k) {
    if (e.up && e.up[1] < 0.9) return;
    const l = Math.hypot(dx, dz); if (l < 1e-6) return;
    const s = clamp(P.shove * 4 / Math.max(e.r, 1), 0.5, 8) * k;
    moveEnt(e, dx / l * s, 0, dz / l * s);
  }
  function punch(c) {
    const pz = H.poison > 0, Q = P.poison, d = c.look, ex = c.ex, ey = c.ey, ez = c.ez, reach = P.reach + (pz ? Q.reach : 0);
    H.punch.side = -H.punch.side; H.punch.t = 0;
    p.fireCd = pz ? Q.cd : P.cd;
    const hit = aim(ex, ey, ez, d, reach), wall = raycast(ex, ey, ez, d[0], d[1], d[2], hit ? hit.t : reach);
    if (wall) {                                   // a wall, floor or piece of furniture comes first
      const x = ex + d[0] * wall.t, y = ey + d[1] * wall.t, z = ez + d[2] * wall.t;
      puff(x, y, z, 4, [0.6, 0.55, 0.5], 10, 0.3, 40, 0.3);
      Snd.at('thump', x, y, z, 0.35, 1.6); fire('noise', x, y, z, P.noise * 0.6);
      return;
    }
    if (!hit) { Snd.ui('swish', 0.7, pz ? 0.8 : 1); return; }
    const e = hit.e, m = mid(e), x = ex + d[0] * hit.t, y = ey + d[1] * hit.t, z = ez + d[2] * hit.t;
    dmgEnemy(e, pz ? Q.dmg : P.dmg);
    if (!e.dead) shove(e, m[0] - p.x, m[2] - p.z, pz ? Q.shove : 1);
    puff(x, y, z, pz ? 14 : 6, pz ? GREEN : [0.6, 0.8, 0.2], pz ? 30 : 18, 0.35, 90, pz ? 0.5 : 0.35);
    shake = Math.max(shake, pz ? 0.14 : 0.06);
    Snd.at('punch', x, y, z, pz ? 1 : 0.8, pz ? 0.8 : 1);
    fire('noise', x, y, z, P.noise);
  }
  WEAPONS.hands = {
    name: 'Fists', cd: P.cd, color: [0.95, 0.86, 0.7],
    custom(dt, c) { if (K.fire && p.fireCd <= 0) punch(c); }
  };

  // ================= bug poison =================
  PICK_COLOR.poison = GREEN;
  // a jar of it lying somewhere, to be picked up (its y is 3 above what it stands on, as a heart's is)
  function jar(x, y, z) { return { kind: 'poison', x, y, z, taken: false, take: drink }; }
  function drink(k) {
    if (!p.weapons.includes('hands')) p.weapons.unshift('hands');
    p.wi = p.weapons.indexOf('hands');
    p.hp = p.maxhp; H.poison = P.time; p.fireCd = 0;
    say('BUG POISON', 'Your gloves drip with it: for ' + P.time + ' seconds a punch kills almost anything, and your hearts are full. Fists are key ' + (p.wi + 1) + '.', 5);
    puff(k.x, k.y, k.z, 30, GREEN, 30, 0.8, 0, 0.6);
    Snd.ui('poison');
  }
  on('reset', () => { H.poison = 0; H.punch.side = -1; H.punch.t = 9; });
  on('update', dt => {
    H.punch.t += dt;
    if (H.poison > 0 && state === 'play' && (H.poison -= dt) <= 0) { H.poison = 0; sfx(140, 0.4, 'sine', 0.04, -70); }
  });
  // while it lasts: the edges of the view go green, and a bar under the hearts runs down
  on('hud', (c, w, h) => {
    if (!(H.poison > 0) || state !== 'play') return;
    const f = H.poison / P.time, end = H.poison < 4 ? 0.5 + 0.5 * Math.sin(time * 14) : 1, g = c.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.85);
    g.addColorStop(0, 'rgba(90,255,70,0)'); g.addColorStop(1, 'rgba(90,255,70,' + (0.2 * end).toFixed(3) + ')');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(10,10,14,0.78)'; c.fillRect(10, 82, 250, 22); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.strokeRect(10.5, 82.5, 249, 21);
    c.fillStyle = '#1d3a18'; c.fillRect(16, 88, 238, 10); c.fillStyle = 'rgba(110,255,80,' + end.toFixed(2) + ')'; c.fillRect(16, 88, 238 * f, 10);
    c.font = 'bold 10px monospace'; c.textAlign = 'left'; c.fillStyle = '#0b1a08'; c.fillText('BUG POISON ' + Math.ceil(H.poison), 20, 97);
  });
})();
