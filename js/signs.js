// Tiny Bug Hunter — a nest gives itself away, for those who look and listen. Round every live nest (a bug run by BRAINS.nest,
// however it was put there: the Hunt's, and any other) the moment it is first seen in play:
//   maggots     a few grubs (type larva, brain 'maggot', bug.maggot = true) crawl slowly about near it, never far from it, never
//               biting, squirming off when the player comes close. More of them nearer the nest. Kept off the tracker, and not
//               counted as bugs by the modes (js/modes.js) or by a nest's own brood (js/ai.js).
//   droppings   specks of dark frass on the floors round it, thicker the nearer it is, and a few pale shed skins.
//   the throb   every few seconds a wet throb from the nest, heard through walls (placed sound: it fades with distance and is
//               muffled by anything solid); quicker with the player close.
// The numbers are in Signs.tune. Signs.groups: for each nest, what was put round it (for tests). Sound: Snd 'throb'.
(function () {
  'use strict';
  const SG = {
    maggots: [8, 6, 5],                           // round each nest: easy / normal / hard
    reach: 110, near: 1.8,                        // cm round a nest the signs spread over; how much more of them near it (1: even)
    droppings: 40, skins: 5,
    speed: 3, shy: [18, 2.5], roam: 110,          // a maggot's crawl, cm/s; within shy[0] cm of the player it squirms off shy[1] times as fast; never further than roam from its nest
    throb: [3.4, 1.7, 150],                       // seconds between throbs: with the player far off, and within throb[2] cm
    draw: 260                                     // cm away beyond which droppings and skins are not drawn (they are specks by then)
  };
  const G = { tune: SG, groups: [] };
  window.Signs = G;
  let seen = new WeakSet();
  const rnd = () => Math.random();
  const level = a => a[S.diff === 'easy' ? 0 : S.diff === 'hard' ? 2 : 1];

  // a spot on a floor within reach of the nest, more often close to it: [x, y, z], or null (inside something, or no floor). It looks
  // down from 20 cm over the nest, or from lower where that is inside something (a nest under a sofa, high in a wall, in a duct).
  // `k` shrinks the reach: where a nest has little floor round it (a ledge in a wall), the later tries look closer in.
  function surface(n, k) {
    const d = SG.reach * (k || 1) * (0.1 + 0.9 * Math.pow(rnd(), SG.near)), a = rnd() * 6.283, x = n.x + Math.cos(a) * d, z = n.z + Math.sin(a) * d;
    const top = [20, 8, 3].map(h => n.y + h).find(y => !pointSolid(x, y, z));
    if (top === undefined) return null;
    const f = raycast(x, top, z, 0, -1, 0, 140);
    return f && f.ax === 1 && f.t > 0 ? [x, top - f.t, z] : null;
  }
  function fits(r, h, x, y, z) {
    const e = { x, y, z, r, h }, q = nearQ(x - r, y, z - r, x + r, y + h, z + r);
    for (let i = 0; i < q.length; i++) if (overlap(e, q[i])) return false;
    return true;
  }
  const DROP = R.addMesh(MeshKit.ellipsoid(1, 0.7, 2.2, { lo: true }));
  const SKIN = R.addMesh(MeshKit.warp(MeshKit.ellipsoid(0.55, 0.42, 1.5, { around: 8, along: 7 }), q => { const s = 1 + 0.13 * Math.sin(q[2] * 10); q[0] *= s; q[1] *= s * 0.8; }, 0.6));
  const FRASS = [[0.09, 0.06, 0.04], [0.13, 0.09, 0.05], [0.06, 0.05, 0.04]], HUSK = [0.86, 0.68, 0.4];

  function mark(n) {
    seen.add(n);
    const g = { nest: n, maggots: [], bits: [], t: 0.5 + rnd() * SG.throb[0], pitch: 0.85 + rnd() * 0.3 };
    const near = (i, of) => i < of / 2 ? 1 : 0.35;
    for (let i = 0, tries = 0, k = level(SG.maggots); i < k && tries < k * 12; tries++) {
      const s = surface(n, near(tries, k * 12)); if (!s || !fits(DEFS.larva.r, DEFS.larva.h, s[0], s[1], s[2])) continue;
      const e = spawn('larva', s[0], s[1], s[2], { brain: 'maggot', yaw: rnd() * 6.283 });
      e.maggot = true; e.noTouch = true; e.nest = n; e.turnT = rnd() * 2;
      g.maggots.push(e); i++;
    }
    const put = (kind, s, size) => {
      g.bits.push({ kind, x: s[0], y: s[1], z: s[2], M: M4.yaw(new Float32Array(16), s[0], s[1] + size * 0.5, s[2], rnd() * 6.283, size), lit: R.lightAt(s[0], s[1] + 0.5, s[2]), col: kind === 'skin' ? HUSK : FRASS[rnd() * 3 | 0] });
    };
    for (let i = 0; i < SG.droppings * 4 && g.bits.length < SG.droppings; i++) { const s = surface(n, near(i, SG.droppings * 4)); if (s && !pointSolid(s[0], s[1] + 0.3, s[2])) put('drop', s, 0.08 + rnd() * 0.06); }
    for (let i = 0, k = 0; i < SG.skins * 8 && k < SG.skins; i++) { const s = surface(n, near(i, SG.skins * 8)); if (s && !pointSolid(s[0], s[1] + 0.6, s[2])) { put('skin', s, 0.6 + rnd() * 0.4); k++; } }
    G.groups.push(g);
  }

  // A maggot: crawls on, turning now and then, stopping now and then; turns back at an edge, a wall, or too far from its nest;
  // squirms away from the player close by (twisting quickly, and aside along a wall when straight away is blocked). It does not climb.
  BRAINS.maggot = (e, dt) => {
    e.noTouch = true;
    const n = e.nest, dx = e.x - p.x, dz = e.z - p.z, dp = Math.hypot(dx, dz), shy = dp < SG.shy[0] && Math.abs(p.y - e.y) < 8;
    let sp = SG.speed;
    if (shy) {
      const away = Math.atan2(dx, -dz), q = e.r + 2; e.want = away; e.pause = 0; sp *= SG.shy[1];
      for (const o of [0, 0.8, -0.8, 1.6, -1.6, 2.3, -2.3]) {
        const a = away + o, x = e.x + Math.sin(a) * q, z = e.z - Math.cos(a) * q;
        if (!pointSolid(x, e.y + 1, z) && pointSolid(x, e.y - 0.3, z)) { e.want = a; break; }
      }
    }
    else if ((e.turnT -= dt) <= 0 || (n && !e.homing && Math.hypot(e.x - n.x, e.z - n.z) > SG.roam)) {      // (past roam: it turns for home at once)
      e.turnT = 1 + rnd() * 3;
      e.pause = rnd() < 0.3 ? 1 + rnd() * 2.5 : 0;
      e.homing = !!n && Math.hypot(e.x - n.x, e.z - n.z) > SG.roam;
      e.want = e.homing ? Math.atan2(n.x - e.x, -(n.z - e.z)) : e.yaw + (rnd() - 0.5) * 2.4;
    }
    if (e.want !== undefined) { let d = e.want - e.yaw; d -= Math.round(d / 6.283) * 6.283; const t = shy ? 5 : 2; e.yaw += clamp(d, -t * dt, t * dt); }
    if (e.pause > 0) { e.pause -= dt; e.moving = false; return; }
    const fx = Math.sin(e.yaw), fz = -Math.cos(e.yaw), st = sp * dt;
    if (!pointSolid(e.x + fx * (e.r + st), e.y - 0.3, e.z + fz * (e.r + st))) { e.want = e.yaw + Math.PI * (0.6 + 0.8 * rnd()); e.turnT = 1.2; e.moving = false; return; }      // an edge ahead
    const m = moveEnt(e, fx * st, 0, fz * st);
    if (m.bx || m.bz) { e.want = e.yaw + Math.PI * (0.6 + 0.8 * rnd()); e.turnT = 1.5; }
    e.moving = true;
  };

  on('update', dt => {
    if (state !== 'play') return;
    for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (e.brain === 'nest' && !e.dead && !seen.has(e)) mark(e); }
    for (const g of G.groups) {
      const n = g.nest; if (n.dead) continue;
      const m = mid(n), close = Math.hypot(m[0] - p.x, m[1] - p.y, m[2] - p.z) < SG.throb[2];
      if ((g.t -= dt) > 0) continue;
      g.t = (close ? SG.throb[1] : SG.throb[0]) * (0.8 + 0.4 * rnd()) * (0.6 + 0.4 * n.hp / n.maxhp);
      Snd.at('throb', m[0], m[1], m[2], 1, g.pitch);
    }
  });
  const O = { tex: 4, tint: null, lit: null, gloss: 0, glow: false, alpha: 1 };
  on('draw', () => {
    const E = R.cam.E, far = SG.draw + SG.reach;
    for (const g of G.groups) {
      const n = g.nest; if (Math.hypot(n.x - E[0], n.y - E[1], n.z - E[2]) > far) continue;
      for (const b of g.bits) {
        if (!R.visible(b.x, b.y, b.z, 1, SG.draw)) continue;
        O.tint = b.col; O.lit = b.lit;
        if (b.kind === 'skin') { O.alpha = 0.55; O.gloss = 0.9; R.mesh(SKIN, b.M, O); }
        else { O.alpha = 1; O.gloss = 0.3; R.mesh(DROP, b.M, O); }
      }
    }
  });
  on('light', () => { for (const g of G.groups) for (const b of g.bits) b.lit = R.lightAt(b.x, b.y + 0.5, b.z); });      // (put down before the lightmap came)
  on('reset', () => { G.groups = []; seen = new WeakSet(); });
})();
