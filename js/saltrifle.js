// Buck Fuggs — the Salt Rifle (12-17, Greg's own pick: the salt packets, a tighter spread, a longer reach).
// A glass salt shaker taped to the end of a length of copper pipe, a clothes-peg for a trigger (its model: js/models-kit-a.js).
//   WEAPONS.saltrifle (ammo: 'scatter')   it fires the Salt Shaker's packets: one pool of them (js/ammo.js), one packet a shot,
//                   a shot every P.cd seconds. A shot is P.grains grains of salt in a tight cone, P.spread radians off the aim
//                   at most and most of them near the middle (P.bunch). Each flies at P.speed and is gone after P.range cm.
//                   A grain does P.dmg to the first bug it meets and stops there; a wall, a floor or a piece of furniture stops it
//                   too. The grains are tested along the whole of each step, so a fast one cannot slip through a shelf.
//   Against the Salt Shaker (js/player.js: 8 grains, about 7 degrees off, about 80 cm): fewer grains, about 2 degrees, about
//   three times the reach, slower to work. A roach across a room dies of one good shot; a wolf spider takes two.
//   SaltRifle.grains   the grains in flight, for tests: { x, y, z, d: [dx, dy, dz] its way, left: cm still to go }
//   SaltRifle.tune     the numbers below.   SaltRifle.shoot(ctx) fires one shot (ctx as a weapon's custom gets it).
// Sounds (their def lines are in js/audio.js): 'saltgun' (the shot: a pop down the pipe, its ring, the salt hissing away).
(function () {
  'use strict';
  const P = {
    grains: 6, dmg: 1,                            // grains a shot, damage each (a roach has 4, a wolf spider 7)
    spread: 0.035, bunch: 1.5,                    // radians off the aim at most (about 2 degrees); how much the grains crowd the middle (1: evenly out to the edge)
    speed: 800, range: 250,                       // cm a second a grain flies; cm it reaches
    cd: 0.8,                                      // seconds between shots (the Salt Shaker: 0.55)
    pad: 0.6,                                     // how much bigger than a bug's body a grain counts as hitting it (the Salt Shaker's: 0.8)
    noise: 0.6,                                   // how loud the shot is to the bugs (the Zapper and the Salt Shaker: 0.6)
    found: 10,                                    // packets that come with it when it is found
    size: 0.22                                    // half the size of a grain as drawn, cm (the Salt Shaker's: 0.3)
  };
  const SALT = [0.96, 0.97, 1], DUST = [0.9, 0.9, 0.86];
  const grains = [];
  const F = { grains, tune: P, shoot };
  window.SaltRifle = F;

  WEAPONS.saltrifle = { name: 'Salt Rifle', ammo: 'scatter', found: P.found, cd: P.cd, color: [0.86, 0.92, 1],
    custom(dt, c) { if (K.fire && p.fireCd <= 0 && spend('saltrifle')) shoot(c); } };
  PICK_COLOR.saltrifle = [0.9, 0.95, 1];
  PICKUP_TEXT.saltrifle = ['SALT RIFLE', 'The Salt Shaker\'s packets, in a tight shot that carries across a room.'];

  function shoot(c) {
    p.fireCd = P.cd;
    const l = c.look, mx = c.ex + l[0] * 2 + c.Rx * 0.8, my = c.ey + l[1] * 2 - 0.6, mz = c.ez + l[2] * 2 + c.Rz * 0.8;
    // aimed at what the crosshair is on, as the other guns are (from the muzzle, low and to the right of the eye)
    const ft = aimFar('saltrifle', c.ex, c.ey, c.ez, l);
    let ax = c.ex + l[0] * ft - mx, ay = c.ey + l[1] * ft - my, az = c.ez + l[2] * ft - mz; const al = Math.hypot(ax, ay, az); ax /= al; ay /= al; az /= al;
    // two ways square to the aim, to spread the grains round it
    let ux = -az, uz = ax; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const vx = ay * uz, vy = az * ux - ax * uz, vz = -ay * ux;
    for (let i = 0; i < P.grains; i++) {
      const r = P.spread * Math.pow(Math.random(), P.bunch), a = Math.random() * 6.2832, cu = Math.cos(a) * r, cv = Math.sin(a) * r;
      let dx = ax + ux * cu + vx * cv, dy = ay + vy * cv, dz = az + uz * cu + vz * cv; const n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n;
      grains.push({ x: mx, y: my, z: mz, d: [dx, dy, dz], left: P.range, t: 0 });
    }
    Snd.ui('saltgun', 0.9, 0.95 + Math.random() * 0.1);
    fire('noise', c.ex, c.ey, c.ez, P.noise, 'saltrifle');
    puff(mx + ax, my + ay, mz + az, 6, DUST, 16, 0.3, 30, 0.3);
    shake = Math.max(shake, 0.045);
  }

  on('update', dt => {
    if (state !== 'play') return;
    for (let i = grains.length - 1; i >= 0; i--) {
      const g = grains[i], d = g.d, s = Math.min(P.speed * dt, g.left);
      g.t += dt;
      const wall = raycast(g.x, g.y, g.z, d[0], d[1], d[2], s), hit = rayBug(g.x, g.y, g.z, d, wall ? wall.t : s, P.pad);
      if (hit) {
        const t = hit.t, x = g.x + d[0] * t, y = g.y + d[1] * t, z = g.z + d[2] * t;
        const n = headDmg(hit.e, 'saltrifle', tuned('saltrifle', 'dmg', P.dmg), x, y, z, d[0], d[1], d[2]);      // (more in an exterminator's head: js/core.js)
        Hit.by = 'saltrifle'; dmgEnemy(hit.e, n);
        puff(x, y, z, 3, SALT, 14, 0.25, 40, 0.3);
        grains.splice(i, 1); continue;
      }
      if (wall) {
        const t = wall.t;
        puff(g.x + d[0] * t, g.y + d[1] * t, g.z + d[2] * t, 3, DUST, 10, 0.25, 40, 0.25);
        grains.splice(i, 1); continue;
      }
      g.x += d[0] * s; g.y += d[1] * s; g.z += d[2] * s; g.left -= s;
      if (g.left <= 0.01) grains.splice(i, 1);
    }
  });
  on('reset', () => { grains.length = 0; });

  // ---- drawn: each grain a white speck with a fainter one trailing it ----
  on('draw', () => {
    for (const g of grains) {
      const d = g.d;
      const s = P.size, q = s * 0.6;
      R.box(g.x, g.y, g.z, s, s, s, 1, 0, SALT, 4);
      if (g.t > 0.02) R.box(g.x - d[0] * 1.6, g.y - d[1] * 1.6, g.z - d[2] * 1.6, q, q, q, 1, 0, DUST, 4);
    }
  });
})();
