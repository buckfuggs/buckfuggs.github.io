// Buck Fuggs — the Flyswatter (12-17): a plastic swatter on a wire handle (its model: js/models-kit-a.js). It never runs out.
//   WEAPONS.swatter   fire: one swat (held: one every P.cd seconds, slower than a punch). A wide flat swing across the view: every
//                     bug whose body comes within P.reach of his eye, no more than P.arc degrees to either side of where he looks
//                     and P.band above or below it, with nothing solid between, is hit at once. A small one (P.small: ants, grubs,
//                     silverfish, roaches...) takes P.dmg.small, which kills it or nearly; a fly or a moth takes P.dmg.flyer and is
//                     swatted out of the air; anything bigger takes P.dmg.big. A small bug killed so is squashed: js/kills.js lays it
//                     flat as a stomp kill and does not throw it. One that lives is shoved back a little, as a punch shoves.
//                     Nothing in reach: a swish, or a slap on the wall or floor in front of him.
//   Swatter.swing     the swing now, for the view model: { t: seconds since the last swat (large at rest), hit: bugs it hit }
//   Swatter.tune      the numbers below.   Swatter.swat(ctx) swats once (ctx as a weapon's custom gets it): the bugs it hit.
// Sounds (their def lines are in js/audio.js): 'swat' (a flat slap). Also 'swish' (js/hands.js's, lower) for one that meets nothing.
(function () {
  'use strict';
  const P = {
    cd: 0.55,                                     // seconds between swats (a punch: 0.36)
    reach: 12,                                    // cm from the eye the head reaches (a punch: 8.5)
    arc: 55, band: 45,                            // degrees to either side of the look the swing sweeps; above and below the look it still catches
    pad: 1,                                       // cm more than a bug's body that counts as hit
    dmg: { small: 4, flyer: 6, big: 2 },          // damage: a small one (a roach has 4: dead), a fly or a moth (2: dead), anything bigger (a wolf spider has 7)
    small: { ant: 1, larva: 1, silverfish: 1, roach: 1, fly: 1, moth: 1, spiderling: 1 },      // the small kinds
    flyer: { fly: 1, moth: 1 },
    shove: 5,                                     // cm a bug of half width 4 that lives is shoved back (smaller ones further, at most 7)
    noise: 0.25,                                  // how loud a swat that lands is to the bugs (a punch: 0.15; a huddle wakes at 0.4)
    shake: 0.07                                   // how hard the view shakes when it lands
  };
  const SW = { swing: { t: 9, hit: 0 }, tune: P, swat };
  window.Swatter = SW;

  WEAPONS.swatter = { name: 'Flyswatter', cd: P.cd, color: [0.3, 0.6, 1],
    custom(dt, c) { if (K.fire && p.fireCd <= 0) swat(c); } };
  PICK_COLOR.swatter = [0.35, 0.65, 1];
  PICKUP_TEXT.swatter = ['FLYSWATTER', 'Swing it: a wide swat that flattens the small ones together, and knocks flies out of the air.'];

  const RAD = Math.PI / 180, HIT = [];
  // shoved back along the floor, the smaller the further (only a bug standing upright: one on a wall keeps its hold)
  function shove(e, dx, dz) {
    if (e.up && e.up[1] < 0.9) return;
    const l = Math.hypot(dx, dz); if (l < 1e-6) return;
    const s = clamp(P.shove * 4 / Math.max(e.r, 1), 0.5, 7);
    moveEnt(e, dx / l * s, 0, dz / l * s);
  }
  // the bugs in the swing: each one's body (its middle, or the nearest of a long bug's segs) within reach, inside the arc, in the
  // open. HIT is filled with them (one list, used again)
  function inSwing(ex, ey, ez, F, Rx, Rz) {
    const ux = -F[1] * Rz, uy = Rz * F[0] - Rx * F[2], uz = F[1] * Rx;      // the view's up (his right, crossed with his look)
    HIT.length = 0;
    for (const e of enemies) {
      if (e.dead || e.emerging > 0) continue;
      let m = mid(e), mx = m[0], my = m[1], mz = m[2], k = Math.max(e.r, e.h / 2);
      if (e.segs) for (const q of e.segs) if (Math.hypot(q[0] - ex, q[1] - ey, q[2] - ez) - e.segR < Math.hypot(mx - ex, my - ey, mz - ez) - k) { mx = q[0]; my = q[1]; mz = q[2]; k = e.segR; }
      const dx = mx - ex, dy = my - ey, dz = mz - ez, d = Math.hypot(dx, dy, dz);
      if (d - k > P.reach + P.pad) continue;
      const f = dx * F[0] + dy * F[1] + dz * F[2], r = dx * Rx + dz * Rz, u = dx * ux + dy * uy + dz * uz;
      if (d > k + 1 && (f <= 0 || Math.abs(Math.atan2(r, f)) > P.arc * RAD || Math.abs(Math.atan2(u, Math.hypot(f, r))) > P.band * RAD)) continue;
      if (d > k + 0.5 && raycast(ex, ey, ez, dx / d, dy / d, dz / d, d - k - 0.5)) continue;      // behind something
      HIT.push(e);
    }
    return HIT;
  }
  function swat(c) {
    p.fireCd = P.cd; SW.swing.t = 0;
    const F = c.look, ex = c.ex, ey = c.ey, ez = c.ez, hits = inSwing(ex, ey, ez, F, c.Rx, c.Rz).slice();
    SW.swing.hit = hits.length;
    if (!hits.length) {                           // nothing: a slap on what is in front of him, or a swish through the air
      const w = raycast(ex, ey, ez, F[0], F[1], F[2], P.reach);
      if (w) {
        const x = ex + F[0] * w.t, y = ey + F[1] * w.t, z = ez + F[2] * w.t;
        puff(x, y, z, 5, [0.6, 0.55, 0.5], 12, 0.3, 40, 0.3);
        Snd.at('swat', x, y, z, 0.55, 0.9); fire('noise', x, y, z, P.noise * 0.6, 'swatter');
      } else Snd.ui('swish', 0.9, 0.7);
      return hits;
    }
    let sx = 0, sy = 0, sz = 0;
    for (const e of hits) {
      const small = !!P.small[e.type], fly = !!P.flyer[e.type], m = mid(e), mx = m[0], my = m[1], mz = m[2];
      sx += mx; sy += my; sz += mz;
      e.struck = [mx, my, mz, time];
      Hit.by = 'swatter'; dmgEnemy(e, fly ? P.dmg.flyer : small ? P.dmg.small : P.dmg.big);
      if (e.dead) { if (small) e.squashed = true; }       // flattened where it was (out of the air it drops, flat)
      else shove(e, mx - p.x, mz - p.z);
      puff(mx, my, mz, 6, [0.6, 0.8, 0.2], 20, 0.3, 90, 0.35);
    }
    const n = hits.length; sx /= n; sy /= n; sz /= n;
    Snd.at('swat', sx, sy, sz, Math.min(1, 0.75 + 0.1 * n), 1);
    fire('noise', sx, sy, sz, P.noise, 'swatter');
    shake = Math.max(shake, P.shake);
    if (Pad.rumble) Pad.rumble(0.5, 0.3, 90);
    return hits;
  }

  on('update', dt => { SW.swing.t += dt; });
  on('reset', () => { SW.swing.t = 9; SW.swing.hit = 0; });
})();
