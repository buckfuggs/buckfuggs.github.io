// Buck Fuggs — the Hand Vac (12-17): a cordless hand vacuum with a see-through hopper. It sucks the small ones up, and fires
// them back out. (Greg 12-17: "do it all, bungalow first".)
//   WEAPONS.vacuum   hold the trigger: it whines (loud: the bugs hear it, fire('noise')) and pulls in every small bug in a cone
//                 T.reach cm long in front of it with nothing solid between: ants, grubs and maggots, silverfish, flies, moths,
//                 roaches, the matriarch's young (SMALL). Not spiders or anything bigger, not nests, not a bug stuck on a glue
//                 board, frozen (js/canair.js), still coming out of a wall, or one of the ant trails (js/secrets.js).
//   the pull      a bug caught gets brain 'sucked' (its own saved in bug.vac, as js/traps.js saves one for 'glued'): it is
//                 drawn in towards the nozzle, tumbling, legs going, faster the nearer it is, and cannot bite. At the nozzle it
//                 goes into the hopper: out of the game (bug.dead with its hp left: no body, no splat, no drop, as a bug taken
//                 away is), kept in Vacuum.load. The hopper holds T.most; full, it pulls nothing more. Let go of the trigger,
//                 put the vac away or let something come between, and a bug being pulled drops where it is: when it lands, its
//                 own brain is back (a fly flies off at once).
//   the burst     let go of the trigger with a load in it: every bug in the hopper is shot out at once, T.speed cm/s, spread
//                 a little, dead (they die as they go: each counts as a kill then, points in the Hunt and the Waves, the Hunt's
//                 tally; no drop). Each flies as a body (one of the `corpses`, pinned while it flies so that js/main.js leaves it
//                 alone), tumbling and falling; the first bug it meets takes T.hit damage, and it stops there or at the first
//                 thing solid, and drops to lie there T.lie seconds like any body.
//   litter        shell chips (js/kills.js) and droppings and shed skins (js/signs.js) in the cone go up the nozzle too (they
//                 are not load).
//   the count     where the ammo count is (js/ammo.js shows only guns with a row there): load / T.most, FULL when full.
//   Vacuum.tune: the numbers below. Vacuum.load: the bugs in the hopper. Vacuum.pulled: the bugs being pulled in now.
//   Vacuum.flying: the bodies of a burst still in the air. Vacuum.small: the kinds it takes.
// Sounds: Snd.hold 'vacuum' (the motor's whine, js/audio.js: one steady sound that spins up when the trigger is pressed and
// winds down when it is let go), Snd.ui 'tick' (one into the hopper), 'spit' and 'swish' (the burst).
(function () {
  'use strict';
  const T = {
    reach: 60,                                    // cm it pulls from
    cone: [2, 0.35],                              // the cone: half its width at the nozzle, and how much wider each cm out (at 60 cm: 23 cm)
    most: 12,                                     // bugs the hopper holds
    pull: [35, 160],                              // cm/s a bug is pulled at: at the far end of the reach, and at the nozzle
    catch: 2.5,                                   // cm from the nozzle a bug's middle is in at (and a third of its half width more)
    mouth: [4, 0.9, 0.8],                         // the nozzle: cm ahead of the eye, to the right of it, under it
    tumble: 9,                                    // rad/s a bug turns over as it is pulled
    noise: 0.55, every: 0.25,                     // how loud the whine is to the bugs (the Zapper 0.6), and how often they hear it again
    speed: 230, spread: 0.12, lift: 25,           // the burst: cm/s out; how far off the line each goes, at most (about so many radians); cm/s up
    hit: 2,                                       // damage one does to the bug it meets (a roach has 4, an ant 1)
    fly: 2,                                       // seconds one flies at most before it drops where it is
    lie: 6,                                       // seconds the bodies lie, after the flight, before they shrivel away
    spin: 6,                                      // rad/s they tumble in flight (js/rig.js turns a body at most 7)
    kick: 0.25,                                   // seconds of recoil after a burst (the gun jumps back in the hand)
    litter: 0.1                                   // seconds between looks for litter in the cone
  };
  const SMALL = { ant: 1, larva: 1, silverfish: 1, fly: 1, moth: 1, roach: 1, spiderling: 1 }, FLY = { fly: 1, moth: 1 };
  const V = { tune: T, load: [], pulled: [], flying: [], small: SMALL, on: -1 };
  window.Vacuum = V;
  const rnd = () => Math.random(), N = [0, 0, 0], DUST = [0.42, 0.38, 0.33];
  let held = false, whineT = 0, noiseT = 0, litterT = 0;
  const gone = [];                                // bugs gone into the hopper this frame: js/main.js laid out a body for each

  WEAPONS.vacuum = { name: 'Hand Vac', cd: T.kick, color: [0.95, 0.55, 0.15], custom };
  PICK_COLOR.vacuum = [1, 0.6, 0.2];
  PICKUP_TEXT.vacuum = ['HAND VAC', 'Hold the trigger to suck up the small ones. Let go to fire them all back out.'];

  // ================= in hand =================
  function custom(dt, c) {
    const F = c.look, ex = c.ex, ey = c.ey, ez = c.ez, Rx = c.Rx, Rz = c.Rz;
    // the camera's up: right x look
    const Ux = -Rz * F[1], Uy = Rz * F[0] - Rx * F[2], Uz = Rx * F[1];
    N[0] = ex + F[0] * T.mouth[0] + Rx * T.mouth[1] - Ux * T.mouth[2]; N[1] = ey + F[1] * T.mouth[0] - Uy * T.mouth[2]; N[2] = ez + F[2] * T.mouth[0] + Rz * T.mouth[1] - Uz * T.mouth[2];
    if (!K.fire) {
      if (held) Snd.hold('vacuum', 0);                                   // let go: the motor winds down
      if (held && V.load.length) burst(c, Ux, Uy, Uz);
      held = false; return;
    }
    if (!held) whineT = 0;                                               // pressed: it starts at once
    held = true; V.on = time;
    if ((whineT -= dt) <= 0) { whineT = 0.1; Snd.hold('vacuum', 0.9, 1 + 0.015 * V.load.length + (V.pulled.length ? 0.06 : 0)); }
    if ((noiseT -= dt) <= 0) { noiseT = T.every; fire('noise', ex, ey, ez, T.noise); }
    // the air going in: specks of dust drawn to the nozzle from round the cone
    for (let i = 0; i < 2; i++) {
      const a = T.reach * (0.3 + 0.7 * rnd()), w = (T.cone[0] + a * T.cone[1]) * Math.sqrt(rnd()), b = rnd() * 6.283, s = Math.cos(b) * w, u = Math.sin(b) * w;
      const x = ex + F[0] * a + Rx * s + Ux * u, y = ey + F[1] * a + Uy * u, z = ez + F[2] * a + Rz * s + Uz * u, l = 0.12 + 0.1 * rnd();
      parts.push({ x, y, z, vx: (N[0] - x) / l, vy: (N[1] - y) / l, vz: (N[2] - z) / l, life: l, color: DUST, size: 0.15, g: 0 });
    }
    if (V.load.length + V.pulled.length < T.most) {
      for (let i = 0; i < enemies.length && V.load.length + V.pulled.length < T.most; i++) {
        const e = enemies[i];
        if (!takes(e)) continue;
        const m = mid(e);
        if (inCone(c, m[0], m[1], m[2], e.r)) grab(e);
      }
    }
    if ((litterT -= dt) <= 0) { litterT = T.litter; litter(c); }
  }
  const takes = e => SMALL[e.type] && !e.dead && !e.vac && !e.ice && !e.glued && !e.prowler && !e.boss && !(e.emerging > 0) && e.brain !== 'trail' && e.brain !== 'sucked' && e.brain !== 'reeled';      // (on the tape or dazed by it: js/tape.js keeps its bite to give back)
  // is the point in the cone, with nothing solid between it and the eye? (pad: so much more room round it, a bug's half width)
  function inCone(c, x, y, z, pad) {
    const F = c.look, vx = x - c.ex, vy = y - c.ey, vz = z - c.ez, a = vx * F[0] + vy * F[1] + vz * F[2];
    if (a < 0 || a > T.reach + pad) return false;
    const qx = vx - F[0] * a, qy = vy - F[1] * a, qz = vz - F[2] * a, w = T.cone[0] + a * T.cone[1] + pad;
    if (qx * qx + qy * qy + qz * qz > w * w) return false;
    const d = Math.hypot(vx, vy, vz);
    return !(d > pad + 0.5 && raycast(c.ex, c.ey, c.ez, vx / d, vy / d, vz / d, d - pad - 0.3));
  }

  // ================= the pull =================
  function grab(e) {
    e.vac = { brain: e.brain, noTouch: e.noTouch, up: e.up, fwd: e.fwd, ground: e.ground, drop: false, vy: 0 };
    e.brain = 'sucked'; e.noTouch = true;
    e.up = e.up ? e.up.slice() : [0, 1, 0]; e.fwd = e.fwd ? e.fwd.slice() : [Math.sin(e.yaw || 0), 0, -Math.cos(e.yaw || 0)];
    e.tum = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5];
    if (e.ai) { e.ai.tok = false; e.ai.ht = false; }
    V.pulled.push(e);
  }
  // its own brain back, on its feet (js/ai.js's wrapper finds it a spot on its map again); a flyer is let go in the air
  function restore(e) {
    const s = e.vac;
    if (!s) return;
    e.vac = null;
    if (e.brain === 'sucked') e.brain = s.brain;
    e.noTouch = s.noTouch; e.ground = true; e.vy = 0; e.moving = false;
    if (s.up === undefined) e.up = e.fwd = undefined; else { e.up = [0, 1, 0]; e.fwd = [Math.sin(e.yaw || 0), 0, -Math.cos(e.yaw || 0)]; }
    if (FLY[e.type]) { e.up = s.up; e.fwd = s.fwd; e.ground = s.ground; }
    e.nv = null;
    if (e.ai) { e.ai.air = e.ai.off = false; e.ai.lg = 0; }
    const i = V.pulled.indexOf(e); if (i >= 0) V.pulled.splice(i, 1);
  }
  // let go: a flyer flies off; anything else drops, and has its brain back when it lands
  function letGo(e) {
    if (FLY[e.type]) { restore(e); return; }
    e.vac.drop = true; e.vac.vy = 0;
    const i = V.pulled.indexOf(e); if (i >= 0) V.pulled.splice(i, 1);
  }
  BRAINS.sucked = (e, dt) => {
    const s = e.vac;
    if (!s) { e.brain = undefined; return; }      // (never left so: restore gives the brain back)
    e.moving = true; e.ground = false;
    if (s.drop) {                                 // dropping: straight down onto whatever is under it, righting itself
      const u = e.up, b0 = pointSolid(e.x, e.y - 0.3, e.z);
      u[0] *= 0.85; u[2] *= 0.85; u[1] += (1 - u[1]) * 0.15; const l = Math.hypot(u[0], u[1], u[2]) || 1; u[0] /= l; u[1] /= l; u[2] /= l;
      if (b0) { restore(e); return; }
      s.vy = Math.max(s.vy - GRAV * dt, -300);
      const ny = e.y + s.vy * dt, b = pointSolid(e.x, ny, e.z);
      if (b) { e.y = topAt(b, e.x, e.z); restore(e); } else e.y = ny;
      if (e.y < KILLY) e.dead = true;
      return;
    }
    if (V.on !== time || state !== 'play') { letGo(e); return; }
    const m = mid(e), dx = N[0] - m[0], dy = N[1] - m[1], dz = N[2] - m[2], d = Math.hypot(dx, dy, dz) || 1e-3;
    if (d < T.catch + e.r / 3) { take(e); return; }
    const sp = T.pull[0] + (T.pull[1] - T.pull[0]) * clamp(1 - d / T.reach, 0, 1), st = Math.min(d, sp * dt), ux = dx / d, uy = dy / d, uz = dz / d;
    if (d > T.reach + e.r + 15 || raycast(m[0], m[1], m[2], ux, uy, uz, Math.min(d, st + 0.3))) { letGo(e); return; }      // out of the pull, or into something: it drops there
    e.x += ux * st; e.y += uy * st; e.z += uz * st;
    turn(e.up, e.fwd, e.tum, T.tumble * dt);
    e.yaw = Math.atan2(e.fwd[0], -e.fwd[2]);
  };
  // into the hopper: out of the game, without being killed (no body, no splat, no drop); full, it drops
  function take(e) {
    if (V.load.length >= T.most) { letGo(e); return; }
    const i = V.pulled.indexOf(e); if (i >= 0) V.pulled.splice(i, 1);
    const s = e.vac;
    e.vac = null; e.brain = s.brain; e.noTouch = s.noTouch;
    e.dead = true;
    V.load.push(e); gone.push(e);
    Snd.ui('tick', 0.6, 0.7 + 0.4 * rnd());
  }
  // turn u and f (unit vectors) together about the axis a, by angle w
  function turn(u, f, a, w) {
    const l = Math.hypot(a[0], a[1], a[2]) || 1, x = a[0] / l, y = a[1] / l, z = a[2] / l, c = Math.cos(w), s = Math.sin(w);
    for (const v of [u, f]) {
      const d = v[0] * x + v[1] * y + v[2] * z, cx = y * v[2] - z * v[1], cy = z * v[0] - x * v[2], cz = x * v[1] - y * v[0];
      const nx = v[0] * c + cx * s + x * d * (1 - c), ny = v[1] * c + cy * s + y * d * (1 - c), nz = v[2] * c + cz * s + z * d * (1 - c);
      v[0] = nx; v[1] = ny; v[2] = nz;
    }
  }

  // ================= litter =================
  // shell chips and droppings in the cone: up the nozzle in a blink
  function litter(c) {
    const KL = window.Kills, SG = window.Signs, r2 = T.reach * T.reach;
    const near = q => { const dx = q.x - c.ex, dy = q.y - c.ey, dz = q.z - c.ez; return dx * dx + dy * dy + dz * dz < r2; };
    const up = (q, col) => { const l = 0.1 + 0.08 * rnd(); parts.push({ x: q.x, y: q.y, z: q.z, vx: (N[0] - q.x) / l, vy: (N[1] - q.y) / l, vz: (N[2] - q.z) / l, life: l, color: col || [0.3, 0.2, 0.1], size: 0.35, g: 0 }); };
    if (KL) for (let i = KL.chips.length - 1; i >= 0; i--) { const q = KL.chips[i]; if (near(q) && inCone(c, q.x, q.y + 0.3, q.z, 0.5)) { KL.chips.splice(i, 1); up(q, q.col); } }
    if (SG) for (const g of SG.groups) for (let i = g.bits.length - 1; i >= 0; i--) { const q = g.bits[i]; if (near(q) && inCone(c, q.x, q.y + 0.3, q.z, 0.5)) { g.bits.splice(i, 1); up(q, q.col); } }
  }

  // ================= the burst =================
  function burst(c, Ux, Uy, Uz) {
    const F = c.look, n = V.load.length;
    p.fireCd = T.kick;
    for (let i = 0; i < n; i++) {
      const e = V.load[i], a = rnd() * 6.283, s = T.spread * Math.sqrt(rnd()), ox = Math.cos(a) * s, oy = Math.sin(a) * s;
      let dx = F[0] + c.Rx * ox + Ux * oy, dy = F[1] + Uy * oy, dz = F[2] + c.Rz * ox + Uz * oy;
      const l = Math.hypot(dx, dy, dz) || 1, sp = T.speed * (0.85 + 0.3 * rnd()); dx /= l; dy /= l; dz /= l;
      // a body now, flying from the nozzle: its middle is where it flies
      e.hp = 0; e.flash = 0; e.squashed = false; e.fling = null; e.slid = false; e.blastAt = null;
      e.corpse = 0; e.corpseT = T.fly + T.lie; e.pinned = true; e.vy = 0;
      e.up = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]; const ul = Math.hypot(e.up[0], e.up[1], e.up[2]) || 1; e.up[0] /= ul; e.up[1] /= ul; e.up[2] /= ul;
      e.fwd = [dx, dy, dz]; square(e.up, e.fwd);
      e.vf = { m: [N[0] + (rnd() - 0.5), N[1] + (rnd() - 0.5), N[2] + (rnd() - 0.5)], vx: dx * sp, vy: dy * sp + T.lift, vz: dz * sp, t: 0, ax: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], w: T.spin * (0.6 + 0.4 * rnd()) };
      place(e);
      corpses.push(e); V.flying.push(e);
      if (GAME.onKill) { try { GAME.onKill(e); } catch (err) { oops('mode onKill', err); } }
    }
    V.load.length = 0;
    Snd.ui('spit', 1, 0.55); Snd.ui('swish', 0.9, 0.6);
    fire('noise', c.ex, c.ey, c.ez, T.noise);
    shake = Math.max(shake, 0.04);
  }
  // keep f square to u (both unit vectors)
  function square(u, f) {
    const d = f[0] * u[0] + f[1] * u[1] + f[2] * u[2];
    let x = f[0] - u[0] * d, y = f[1] - u[1] * d, z = f[2] - u[2] * d, l = Math.hypot(x, y, z);
    if (l < 1e-3) { x = u[1]; y = -u[0]; z = 0; l = Math.hypot(x, y) || 1; if (l < 1e-3) { x = 1; l = 1; } }
    f[0] = x / l; f[1] = y / l; f[2] = z / l;
  }
  // its feet from its middle
  function place(e) { const m = e.vf.m, k = e.h / 2, u = e.up; e.x = m[0] - u[0] * k; e.y = m[1] - u[1] * k; e.z = m[2] - u[2] * k; }
  // the end of a flight: stopped at m (moving along d), it drops from there like any body (js/main.js)
  function land(e, d) {
    const f = e.vf, m = f.m;
    e.vf = null; e.pinned = false; e.up = e.fwd = undefined; e.vy = 0;
    e.x = m[0]; e.z = m[2]; e.y = m[1] - e.h / 2;
    if (pointSolid(e.x, e.y + 0.1, e.z)) e.y = m[1] - 0.4;          // (stopped by a floor: lying on it, not in it)
    if (d) e.fling = [f.vx * 0.12, 0, f.vz * 0.12];
    e.corpseT = e.corpse + T.lie;
  }
  function fly(e, dt) {
    const f = e.vf, m = f.m;
    if ((f.t += dt) > T.fly) { land(e, null); return; }
    for (let k = 0; k < 3; k++) {
      const h = dt / 3; f.vy -= GRAV * h;
      const sx = f.vx * h, sy = f.vy * h, sz = f.vz * h, l = Math.hypot(sx, sy, sz) || 1e-6, ux = sx / l, uy = sy / l, uz = sz / l, back = 0.5 + e.r * 0.5;
      const w = raycast(m[0], m[1], m[2], ux, uy, uz, l + back);
      if (w) { const t = Math.max(0, w.t - back); m[0] += ux * t; m[1] += uy * t; m[2] += uz * t; land(e, true); puff(m[0], m[1], m[2], 3, [0.5, 0.55, 0.15], 12, 0.3, 60, 0.35); Snd.at('tick', m[0], m[1], m[2], 0.5, 1.3); return; }
      m[0] += sx; m[1] += sy; m[2] += sz;
      for (let i = 0; i < enemies.length; i++) {
        const q = enemies[i];
        if (q.dead || q.vac || !inBug(q, m[0], m[1], m[2], e.r * 0.5)) continue;
        q.struck = [m[0], m[1], m[2], time]; dmgEnemy(q, T.hit);
        puff(m[0], m[1], m[2], 6, [0.5, 0.58, 0.12], 25, 0.35, 60, 0.4);
        land(e, false); return;
      }
      if (m[1] < KILLY) { e.corpse = e.corpseT; e.vf = null; return; }
    }
    turn(e.up, e.fwd, f.ax, f.w * dt);
    place(e);
  }

  // ================= each frame =================
  on('update', dt => {
    for (const e of gone) { const i = corpses.indexOf(e); if (i >= 0) corpses.splice(i, 1); }      // (no body for one gone into the hopper)
    gone.length = 0;
    if (p.weapons[p.wi] !== 'vacuum') { if (held) Snd.hold('vacuum', 0); held = false; }          // (put away with the trigger held: the motor winds down, and no burst when it comes back)
    for (let i = V.pulled.length - 1; i >= 0; i--) if (V.pulled[i].dead || !V.pulled[i].vac || V.pulled[i].brain !== 'sucked') V.pulled.splice(i, 1);      // (a glue board took it over: no longer pulled, and no room taken in the hopper)
    for (let i = V.flying.length - 1; i >= 0; i--) {
      const e = V.flying[i];
      if (!e.vf || corpses.indexOf(e) < 0) { e.vf = null; V.flying.splice(i, 1); continue; }
      fly(e, dt);
      if (!e.vf) V.flying.splice(i, 1);
    }
  });
  on('reset', () => { if (held) Snd.hold('vacuum', 0); V.load.length = 0; V.pulled.length = 0; V.flying.length = 0; gone.length = 0; held = false; V.on = -1; });

  // the load, where the ammo count is
  on('hud', (c, w, h) => {
    if (state === 'title' || !p || p.weapons[p.wi] !== 'vacuum') return;
    const n = V.load.length, full = n >= T.most;
    c.textAlign = 'right'; c.font = 'bold 14px monospace';
    c.fillStyle = full ? '#ffd23f' : n ? 'rgb(242, 140, 38)' : '#9a9a9a';
    c.fillText((full ? 'FULL  ' : '') + n + ' / ' + T.most, 290, 30);
    c.textAlign = 'left';
  });
})();
