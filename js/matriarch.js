'use strict';
// Tiny Bug Hunter — the Widow: the boss of the Campaign's garage (levels/garage.js), and her young.
// She is the black widow of js/models-crawlers.js at 2.5 times (MODELS.matriarch), and lives on a ceiling. The level says where:
//   L.widow = { anchors: [[x, y, z], ...],     places on the ceiling her thread may hang from; she sleeps at the first
//               floor: y,                      the floor under them
//               wake: [x0, y0, z0, x1, y1, z1] }   the space that is hers: the player coming into it wakes her (so does a shot)
// and puts her in with  ['matriarch', x, y, z, { brain: 'matriarch', boss: true }].
// Awake she goes round and round: across the ceiling to a place over the player; a hiss, and down her thread, onto him if he is still
// there; hanging, she swings at him and spits; hurt enough, or after a while, she hauls herself up, lets a few of her young fall, and
// moves on. Under half her life: faster, more spit, more young. With the player out of her space she hangs high and spits when she can see him.
// For the model: up [0, -1, 0] always; thread [x, y, z] while she hangs (her own place is then where the thread meets her, her body below).
(function () {
  const W = {
    hp: 150, crawl: [60, 90],          // her life; cm/s across the ceiling [calm, in a rage]
    warn: [0.55, 0.4],                 // s she waits over him, hissing, before she lets go
    fall: 170, haul: [42, 62],         // cm/s down the thread and back up it
    hang: [4.5, 3.4], flinch: 0.16,    // s she hangs; hurt by this much of her life in one hang she goes up early
    swing: [30, 2.6, 1.0],             // how far she swings (cm), how fast (rad/s), s to get going
    spit: [1.15, 0.7], volley: [3, 5], spread: 0.16, speed: [85, 130], reach: 460,      // s between volleys, shots in one, rad between them, cm/s near and far
    brood: [2, 3], young: 8, rest: [0.9, 0.4],      // young let fall at the top of each climb, the most alive at once, s she rests after
    kid: { speed: 30, see: 420, hop: [40, 46] }     // a spiderling: cm/s, how far off it comes for him, when it hops at him (cm off) and how hard
  };
  DEFS.matriarch = { r: 11, h: 22, hp: W.hp, dmg: 2 }; BUGNAME.matriarch = 'The Widow';
  DEFS.spiderling = { r: 2, h: 2.4, hp: 1, dmg: 1 }; BUGNAME.spiderling = 'Spiderling';

  const SLEEP = 0, REST = 1, CRAWL = 2, WARN = 3, DROP = 4, HANG = 5, HAUL = 6;
  const snd = (name, e, vol, pitch) => { const m = mid(e); Snd.at(name, m[0], m[1], m[2], vol, pitch); };
  const inside = (b, x, y, z) => x > b[0] && x < b[3] && y > b[1] && y < b[4] && z > b[2] && z < b[5];
  // where she is to go next: one of the two anchors nearest the player, never the one she is at
  function pick(e, a, K) {
    const o = K.map((k, i) => [Math.hypot(k[0] - p.x, k[2] - p.z), i]).filter(q => q[1] !== a.at || K.length === 1).sort((u, v) => u[0] - v[0]);
    return o[o.length > 1 && Math.random() < 0.3 ? 1 : 0][1];
  }
  function spit(e, n) {
    const m = mid(e), x = m[0], y = m[1] - e.h * 0.3, z = m[2], dx = p.x - x, dy = p.y + 3 - y, dz = p.z - z, dh = Math.hypot(dx, dz), d = Math.hypot(dh, dy);
    if (d > W.reach || d < 1 || raycast(x, y, z, dx / d, dy / d, dz / d, d - 2)) return false;
    const v = W.speed[d > 150 ? 1 : 0], yaw = Math.atan2(dx, -dz), hs = v * dh / d;
    for (let i = 0; i < n; i++) { const o = yaw + (i - (n - 1) / 2) * W.spread; spits.push({ x, y, z, vx: Math.sin(o) * hs, vy: v * dy / d, vz: -Math.cos(o) * hs, g: 0, life: d / v + 1 }); }
    snd('spit', e, 1, 0.7); if (!Snd.names) sfx(200, 0.15, 'sawtooth', 0.04, 100);
    return true;
  }
  BRAINS.matriarch = (e, dt) => {
    const G = L.widow || e.wdG || (e.wdG = { anchors: [[e.hx, e.hy, e.hz]], floor: e.hy - 80, wake: [e.hx - 150, e.hy - 90, e.hz - 150, e.hx + 150, e.hy + 1, e.hz + 150] });
    const K = G.anchors, wk = G.wake, rage = e.hp < e.maxhp / 2 ? 1 : 0, here = inside(wk, p.x, p.y + 3, p.z);
    let a = e.wd;
    if (!a) {
      a = e.wd = { st: SLEEP, at: 0, to: 0, t: 0, v: 0, cd: 1, ph: 0, amp: 0, dx: 0, dz: 1, low: 0, hp0: e.hp, raged: false };
      e.x = K[0][0]; e.y = K[0][1]; e.z = K[0][2]; e.up = [0, -1, 0]; e.fwd = [0, 0, 1]; e.thread = undefined;
    }
    if (a.st === SLEEP) {
      e.moving = false;
      if (!here && e.hp >= e.maxhp) return;
      e.awake = true; a.st = REST; a.t = 1.2;
      say('THE WIDOW', 'She has been waiting for something your size.', 3.5); snd('screech', e, 1, 0.6);
      return;
    }
    if (rage && !a.raged) { a.raged = true; snd('screech', e, 1, 0.75); shake = Math.max(shake, 0.2); }
    const T = e.thread;
    if (a.st === REST) {
      e.moving = false;
      if ((a.t -= dt) <= 0) { a.to = pick(e, a, K); a.st = CRAWL; }
    } else if (a.st === CRAWL) {
      const k = K[a.to], dx = k[0] - e.x, dz = k[2] - e.z, d = Math.hypot(dx, dz), s = W.crawl[rage] * D.espd * dt;
      e.moving = true;
      if (d <= s) { e.x = k[0]; e.y = k[1]; e.z = k[2]; a.at = a.to; a.st = WARN; a.t = W.warn[rage]; snd('hiss', e, 1, 0.6); }
      else { e.x += dx / d * s; e.z += dz / d * s; e.y += (k[1] - e.y) * Math.min(1, s / d); e.fwd = [dx / d, 0, dz / d]; e.yaw = Math.atan2(dx, -dz); }
    } else if (a.st === WARN) {
      e.moving = false;
      if ((a.t -= dt) <= 0) {
        // onto him if he is in her space; otherwise she only lets herself down a little way, to look
        a.low = here ? G.floor + e.h + 0.6 : Math.max(G.floor + e.h + 0.6, e.y - 30);
        e.thread = [e.x, e.y, e.z]; a.st = DROP; a.v = 0; a.amp = 0; a.ph = 0;
      }
    } else if (a.st === DROP) {
      a.v = Math.min(a.v + 600 * dt, W.fall);
      e.y = Math.max(a.low, e.y - a.v * dt); e.moving = true;
      if (e.y <= a.low) { a.st = HANG; a.t = W.hang[rage]; a.cd = 0.5; a.hp0 = e.hp; }
    } else if (a.st === HANG) {
      // she swings towards him: further the longer she hangs, never out of her space or lower than the floor lets her
      const len = T[1] - a.low, ox = p.x - T[0], oz = p.z - T[2], od = Math.hypot(ox, oz) || 1, turn = Math.min(1, dt * 1.5);
      a.dx += (ox / od - a.dx) * turn; a.dz += (oz / od - a.dz) * turn;
      const want = here ? Math.min(W.swing[0], od, len * 0.8) : 0;
      a.amp += (want - a.amp) * Math.min(1, dt / W.swing[2]); a.ph += W.swing[1] * dt;
      const o = a.amp * Math.sin(a.ph), dl = Math.hypot(a.dx, a.dz) || 1;
      e.x = clamp(T[0] + a.dx / dl * o, wk[0] + e.r, wk[3] - e.r); e.z = Math.max(wk[2] + e.r, T[2] + a.dz / dl * o);
      e.y = T[1] - Math.sqrt(Math.max(1, len * len - o * o));
      e.moving = false;
      if ((a.cd -= dt) <= 0) a.cd = spit(e, W.volley[rage]) ? W.spit[rage] * D.spit : 0.3;
      if ((a.t -= dt) <= 0 || a.hp0 - e.hp > e.maxhp * W.flinch) { a.st = HAUL; if (a.t > 0) snd('hiss', e, 0.8, 0.9); }
    } else if (a.st === HAUL) {
      const k = Math.min(1, dt * 4);
      e.x += (T[0] - e.x) * k; e.z += (T[2] - e.z) * k; e.y += W.haul[rage] * D.espd * dt; e.moving = true;
      if (e.y >= T[1]) {
        e.x = T[0]; e.y = T[1]; e.z = T[2]; e.thread = undefined; a.st = REST; a.t = W.rest[rage];
        // her young: let fall round her, a few at a time
        let n = Math.min(W.brood[rage], W.young - enemies.filter(q => q.type === 'spiderling' && !q.dead).length);
        for (; n > 0; n--) { const o = Math.random() * 6.283; spawn('spiderling', clamp(e.x + Math.cos(o) * 9, wk[0] + 3, wk[3] - 3), e.y - e.h - 4, Math.max(wk[2] + 3, e.z + Math.sin(o) * 9), { brain: 'spiderling', vy: -20 }); }
      }
    }
  };
  // one of her young: straight at him by the shortest line, with a hop when it is close. It falls off edges without a thought.
  BRAINS.spiderling = (e, dt) => {
    const k = W.kid, dx = p.x - e.x, dz = p.z - e.z, dh = Math.hypot(dx, dz) || 1, on = dh < k.see * D.aggro;
    let sp = 0;
    if (on) { e.yaw = Math.atan2(dx, -dz); sp = k.speed * D.espd; }
    if (on && e.ground && (e.cd -= dt) <= 0 && dh < k.hop[0]) { e.cd = 1.2 + Math.random(); e.vy = k.hop[1]; e.ground = false; }
    e.vy = Math.max(e.vy - GRAV * dt, -200);
    const f = moveEnt(e, dx / dh * sp * dt, e.vy * dt, dz / dh * sp * dt);
    e.ground = !!(f.by && f.sy < 0); if (f.by) e.vy = 0;
    e.moving = sp > 0 || !e.ground;
    if (e.y < KILLY) e.dead = true;
  };
  // she dies: a great burst, and her young with her
  on('died', e => {
    if (e.type !== 'matriarch' || e.hp > 0) return;
    const m = mid(e), x = m[0], y = m[1], z = m[2];
    puff(x, y, z, 150, [0.6, 0.8, 0.2], 90, 0.9, 120, 1.4); puff(x, y, z, 40, [0.1, 0.1, 0.12], 60, 0.8, 120, 1);
    for (const q of enemies) if (q.type === 'spiderling' && !q.dead) { Hit.by = 'script'; dmgEnemy(q, 99); }
  });
})();
