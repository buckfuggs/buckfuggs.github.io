// Buck Fuggs — the Bouncy Ball (12-17). Fire throws a hard rubber ball fast along his look. It bounces off everything (walls,
// floors, slopes, round a corner, through a hole into a wall), keeping most of its speed each time, and falls as everything
// does. Every bug it meets is hit (harder the faster it goes) and it bounces off that too. Each bounce is a 'boing' and a small
// noise the bugs hear (the 'noise' hook, too quiet to burst a huddle). Once it has slowed to a stop it lies there as a pickup,
// kind 'ball-loose', that gives the ball back (one ball of ammo; full up, it stays lying).
// Balls are ammo (Ammo.tune.guns.ball, js/ammo.js): a few come with the find, more in packs; bugs leave them seldom.
// Ball.balls: the ones on the move ({ x, y, z, vx, vy, vz, t, rolling, n: bounces, hits }); Ball.tune: the numbers; Ball.toss(ctx).
// Sound: Snd 'boing' (js/audio.js). Its models (in the hand, flying, lying, the pack) are in js/models-kit-c.js.
(function () {
  'use strict';
  const P = {
    cd: 0.6,                          // seconds between throws
    v: 300, lift: 0.06,               // thrown at this speed (cm/s) along his look, tipped up a little by `lift`
    g: 160,                           // gravity, as for everything else (cm/s²)
    r: 0.7,                           // the ball's radius (cm)
    bounce: 0.8,                      // of its speed into a surface, this much comes back out of it at each bounce
    slide: 0.94,                      // of its speed along the surface, this much is kept at each bounce
    settle: 12,                       // cm/s: a bounce off a floor slower than this and it stays down, rolling
    roll: 1.4,                        // rolling, it slows by this much a second (of its speed)
    rest: 4,                          // cm/s: rolling slower than this it stops, and lies there to be picked up
    life: 15,                         // seconds it may keep moving at most; then it lies where it is
    dmg: [0.6, 3], hitMin: 30,        // a hit on a bug: damage from dmg[0] (at hitMin cm/s) to dmg[1] (at full speed v); slower than hitMin it does none
    off: 0.6,                         // bouncing off a bug, this much of its speed is kept
    again: 0.2,                       // seconds before the same bug can be hit again (it is still touching it)
    noise: [0.12, 0.35], quiet: 25,   // a bounce's noise: from noise[0] (soft) to noise[1] (at full speed); softer than `quiet` cm/s none, and no sound
    most: 16                          // balls lying about at most; past that the oldest goes
  };
  WEAPONS.ball = { name: 'Bouncy Ball', cd: P.cd, color: [1, 0.3, 0.68], custom(dt, c) { if (K.fire && p.fireCd <= 0 && spend('ball')) toss(c); } };
  PICKUP_TEXT.ball = ['BOUNCY BALL', 'Throw it hard: it bounces round the room and hits whatever it meets, again and again. Pick it up after.'];
  const balls = [], D3 = [0, 0, 0], N3 = [0, 0, 0];
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

  function toss(c) {
    p.fireCd = P.cd;
    const l = c.look;
    let dx = l[0], dy = l[1] + P.lift, dz = l[2]; const n = len(dx, dy, dz); dx /= n; dy /= n; dz /= n;
    let x = c.ex + l[0] * 2 + c.Rx * 0.8, y = c.ey + l[1] * 2 - 0.5, z = c.ez + l[2] * 2 + c.Rz * 0.8;
    const hx = x - c.ex, hy = y - c.ey, hz = z - c.ez, hd = len(hx, hy, hz);
    if (pointSolid(x, y, z) || raycast(c.ex, c.ey, c.ez, hx / hd, hy / hd, hz / hd, hd + P.r)) { x = c.ex; y = c.ey; z = c.ez; }      // (his hand is in a wall: from his eye)
    const b = { x, y, z, vx: dx * P.v + p.vx * 0.5, vy: dy * P.v, vz: dz * P.v + p.vz * 0.5, t: 0, rolling: false, n: 0, hits: 0, last: null, lastT: -9, heard: -9, yaw: 0, spin: 0 };
    balls.push(b);
    Snd.ui('swish', 0.5, 1.4);
    return b;
  }

  // a bounce off a surface of normal n (unit), going in at speed vn (< 0): sound and noise if it was hard enough
  function boing(b, vn) {
    const k = Math.min(1, -vn / P.v);
    b.n++;
    if (-vn < P.quiet) return;
    Snd.at('boing', b.x, b.y, b.z, 0.35 + 0.65 * k, 0.9 + 0.25 * k + Math.random() * 0.1);
    if (time - b.heard > 0.15) { b.heard = time; fire('noise', b.x, b.y, b.z, P.noise[0] + (P.noise[1] - P.noise[0]) * k); }
  }
  // v off a surface of normal n: what goes into it comes back out at `keep`, what runs along it is kept at `along`
  function reflect(b, n, keep, along) {
    const vn = b.vx * n[0] + b.vy * n[1] + b.vz * n[2];
    if (vn >= 0) return vn;
    const tx = b.vx - vn * n[0], ty = b.vy - vn * n[1], tz = b.vz - vn * n[2];
    b.vx = tx * along - vn * n[0] * keep; b.vy = ty * along - vn * n[1] * keep; b.vz = tz * along - vn * n[2] * keep;
    return vn;
  }
  // it hits a bug: damage by its speed, and it bounces off the bug's body (away from the bug's middle)
  function hitBug(b, e, sp) {
    if (sp >= P.hitMin) dmgEnemy(e, P.dmg[0] + (P.dmg[1] - P.dmg[0]) * Math.min(1, (sp - P.hitMin) / (P.v - P.hitMin)));
    b.hits++; b.last = e; b.lastT = time;
    const m = mid(e); let nx = b.x - m[0], ny = b.y - m[1], nz = b.z - m[2], nl = len(nx, ny, nz);
    if (nl < 1e-3) { nx = -b.vx; ny = -b.vy; nz = -b.vz; nl = len(nx, ny, nz) || 1; }
    N3[0] = nx / nl; N3[1] = ny / nl; N3[2] = nz / nl;
    boing(b, reflect(b, N3, P.off, P.off));
    b.rolling = false;
  }
  // move it for dt seconds: along its way until it meets something, bounce, and on with the time that is left (a few times at most)
  function fly(b, dt) {
    let left = dt;
    for (let i = 0; i < 4 && left > 1e-5; i++) {
      const sp = len(b.vx, b.vy, b.vz); if (sp < 1e-4) return;
      D3[0] = b.vx / sp; D3[1] = b.vy / sp; D3[2] = b.vz / sp;
      const s = sp * left, hw = raycast(b.x, b.y, b.z, D3[0], D3[1], D3[2], s + P.r);
      if (hw && hw.ax < 0) { b.vx = b.vy = b.vz = 0; return; }      // (inside something: it stops there)
      const hb = rayBug(b.x, b.y, b.z, D3, hw ? hw.t : s + P.r, P.r);
      if (hb && !(hb.e === b.last && time - b.lastT < P.again)) {
        const k = Math.max(0, Math.min(s, hb.t - P.r * 0.5));
        b.x += D3[0] * k; b.y += D3[1] * k; b.z += D3[2] * k; left -= k / sp;
        hitBug(b, hb.e, sp);
        continue;
      }
      if (!hw) { b.x += D3[0] * s; b.y += D3[1] * s; b.z += D3[2] * s; return; }
      if (hw.n) { const nl = len(hw.n[0], hw.n[1], hw.n[2]) || 1; N3[0] = hw.n[0] / nl; N3[1] = hw.n[1] / nl; N3[2] = hw.n[2] / nl; }      // a slope: its own normal
      else { N3[0] = N3[1] = N3[2] = 0; N3[hw.ax] = hw.s; }
      // where it touches: its middle a radius off the surface (or, wedged where that is inside something, a radius back along its way)
      const cx = b.x + D3[0] * hw.t, cy = b.y + D3[1] * hw.t, cz = b.z + D3[2] * hw.t, ox = cx + N3[0] * P.r, oy = cy + N3[1] * P.r, oz = cz + N3[2] * P.r;
      if (!pointSolid(ox, oy, oz)) { b.x = ox; b.y = oy; b.z = oz; } else { const k = Math.max(0, hw.t - P.r); b.x += D3[0] * k; b.y += D3[1] * k; b.z += D3[2] * k; }
      left -= Math.max(0, hw.t - P.r) / sp;
      const vn = reflect(b, N3, P.bounce, P.slide);
      if (N3[1] > 0.7 && -vn * P.bounce < P.settle) {           // on a floor, hardly bouncing now: it stays down and rolls
        const into = b.vx * N3[0] + b.vy * N3[1] + b.vz * N3[2];
        b.vx -= into * N3[0]; b.vy -= into * N3[1]; b.vz -= into * N3[2];
        b.rolling = true;
      }
      boing(b, vn);
    }
  }
  // it has stopped: it lies there for him to pick up
  function lie(b) {
    const k = { kind: 'ball-loose', x: b.x, y: b.y, z: b.z, r: P.r, yaw: b.yaw, roll: b.spin, taken: false, take: takeBall };
    pickups.push(k);
    const lying = pickups.filter(q => q.kind === 'ball-loose' && !q.taken);
    for (let i = 0; i < lying.length - P.most; i++) lying[i].taken = true;
    return k;
  }
  function takeBall(k) {
    if (!p.ammo || !window.Ammo) { Snd.ui('ammo', 0.6, 1.2); return true; }      // (the Campaign counts no ammo: it is simply picked up)
    const A = Ammo.tune.guns.ball, had = p.ammo.ball || 0, got = Ammo.give('ball', 1);
    if (!got) return false;                                                         // full up: it stays where it is
    if (window.Toast) Toast.add({ key: 'ammo-ball', title: A.what.toUpperCase(), color: PICK_COLOR['ball-loose'], n: got, bar: [had / A.max, (had + got) / A.max],
      sub: c => '+' + c.n + '  (' + (p.ammo.ball || 0) + ' of ' + A.max + ')' });
    Snd.ui('ammo', 0.7, 1.2);
    return true;
  }

  on('update', dt => {
    if (state !== 'play') return;
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.t += dt;
      if (b.y < KILLY) { balls.splice(i, 1); continue; }
      if (b.rolling) {
        const f = Math.exp(-P.roll * dt); b.vx *= f; b.vz *= f;
        if (!raycast(b.x, b.y, b.z, 0, -1, 0, P.r + 0.6)) b.rolling = false;       // rolled off an edge: it falls
      }
      if (!b.rolling) b.vy -= P.g * dt;
      fly(b, dt);
      const sp = len(b.vx, b.vy, b.vz);
      if (sp > 1) b.yaw = Math.atan2(b.vx, -b.vz);
      b.spin -= sp * dt / P.r;
      if ((b.rolling && sp < P.rest) || b.t > P.life || sp < 1e-4) { balls.splice(i, 1); lie(b); }
    }
  });
  on('draw', () => { if (window.KitC) for (const b of balls) KitC.ball(b.x, b.y, b.z, b.yaw, b.spin, P.r); });
  on('reset', () => { balls.length = 0; });

  window.Ball = { tune: P, balls, toss, lie };
})();
