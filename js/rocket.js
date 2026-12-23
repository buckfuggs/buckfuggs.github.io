// Tiny Bug Hunter — the Bottle Rocket Launcher: a cardboard tube that sends off one bottle rocket at a time (its model is in
// js/models-gear.js; its ammo, a few rockets, in js/ammo.js). The rocket hisses off, gathers speed, wobbles a little and trails
// smoke and sparks, and goes off against the first thing it meets (a wall, a bug, or nothing after `life` seconds). The blast
// (blast()):
//   * hurts every bug within `radius` that nothing solid shields: `dmg[0]` at the middle down to `dmg[1]` at the edge, so
//     it kills nearly anything it lands on (a stag beetle, a black widow) and the small ones well off;
//   * throws the bodies away from it (bug.blastAt: js/kills.js throws from there), and those already lying near;
//   * shoves the player away from it: one at his feet throws him up (a rocket jump), and close in costs a heart;
//   * is a loud noise (every bug near hears it) and shakes the view.
// Rocket.rockets: the ones in flight; Rocket.tune: the numbers; Rocket.launch(ctx), Rocket.blast(x, y, z, by, hit) (for tests).
// Sounds: Snd 'launch', 'bang'.
(function () {
  'use strict';
  const P = { cd: 1.1, v0: 110, v1: 290, accel: 420, g: 14, life: 3, wob: 0.6, radius: 42, dmg: [26, 3], push: 115, hurt: 0.45, noise: 1, shake: 0.35, smoke: 0.03, fling: 3 };
  const rockets = [];
  WEAPONS.rocket = { name: 'Bottle Rocket Launcher', cd: P.cd, color: [1, 0.45, 0.2], custom(dt, c) { if (K.fire && p.fireCd <= 0 && spend('rocket')) launch(c); } };
  PICK_COLOR.rocket = [1, 0.5, 0.22];
  PICKUP_TEXT.rocket = ['BOTTLE ROCKET LAUNCHER', 'One rocket at a time, and a blast that clears a room. Mind your feet.'];
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

  function launch(c) {
    p.fireCd = P.cd;
    const l = c.look, mx = c.ex + l[0] * 2 + c.Rx * 0.8, my = c.ey + l[1] * 2 - 0.6, mz = c.ez + l[2] * 2 + c.Rz * 0.8;
    // aimed at what the crosshair is on, as the other guns are
    const far = raycast(c.ex, c.ey, c.ez, l[0], l[1], l[2], 600), ft = far ? Math.max(far.t, 12) : 600;
    let dx = c.ex + l[0] * ft - mx, dy = c.ey + l[1] * ft - my, dz = c.ez + l[2] * ft - mz; const n = len(dx, dy, dz); dx /= n; dy /= n; dz /= n;
    let sx = mx, sy = my, sz = mz;
    // (a mode's `straight`: where the tube's way there is shut and his eye's is not, the top of a low thing he looks over, it leaves along his look)
    if (tuned('rocket', 'straight', 0) && raycast(mx, my, mz, dx, dy, dz, n - 1) && !raycast(c.ex, c.ey, c.ez, l[0], l[1], l[2], 2.5)) { sx = c.ex + l[0] * 2; sy = c.ey + l[1] * 2; sz = c.ez + l[2] * 2; dx = l[0]; dy = l[1]; dz = l[2]; }
    rockets.push({ x: sx, y: sy, z: sz, dx, dy, dz, v: P.v0, t: 0, sm: 0, seed: Math.random() * 6.283 });
    Snd.ui('launch', 1, 0.95 + Math.random() * 0.1);
    fire('noise', c.ex, c.ey, c.ez, 0.5, 'launch');
    puff(mx, my, mz, 6, [0.7, 0.68, 0.65], 12, 0.5, -6, 0.6);
  }

  // by: the exterminator whose rocket it was (js/bots.js): the hits are its, and it hurts him as it does them
  // hit: what the rocket itself met, a bug or exterminator, or 'him' (an exterminator's on him): where the mode has `direct`, that one takes it
  function blast(x, y, z, by, hit) {
    // (a mode's own, js/deathmatch.js `arms`: the reach, and `self`, the share of the blast its own maker takes, he or an exterminator)
    const R0 = tuned('rocket', 'radius', P.radius), self = tuned('rocket', 'self', 0), direct = tuned('rocket', 'direct', 0);
    const top = tuned('rocket', 'dmg', P.dmg[0]), dmgAt = k => P.dmg[1] + (top - P.dmg[1]) * k;      // (and what it does at the middle)
    puff(x, y, z, 60, [1, 0.55, 0.15], 140, 0.42, 0, 1.5); puff(x, y, z, 28, [1, 0.92, 0.45], 80, 0.3, 0, 1.2); puff(x, y, z, 30, [0.34, 0.32, 0.31], 40, 1.8, -12, 2);
    Snd.at('bang', x, y, z, 1, 0.95 + Math.random() * 0.1);
    fire('noise', x, y, z, P.noise, 'bang');
    const pd = len(p.x - x, p.y + 3 - y, p.z - z);
    shake = Math.max(shake, P.shake * Math.max(0.25, 1 - pd / 300));
    const hidden = (tx, ty, tz, r) => { const dx = tx - x, dy = ty - y, dz = tz - z, d = len(dx, dy, dz); return d > r + 2 && !!raycast(x, y, z, dx / d, dy / d, dz / d, d - r - 0.5); };
    for (const e of enemies.slice()) {
      if (e.dead) continue;
      let m = mid(e), r = e.r, d = len(m[0] - x, m[1] - y, m[2] - z) - r;
      if (e.segs) for (const q of e.segs) { const dq = len(q[0] - x, q[1] - y, q[2] - z) - e.segR; if (dq < d) { d = dq; m = q; r = e.segR; } }      // a long bug (js/prowler.js): its nearest part
      d = Math.max(0, d);
      if (d > R0 || hidden(m[0], m[1], m[2], r)) continue;
      const k = 1 - d / R0;
      e.blastAt = [x, y, z]; e.blow = 1 + P.fling * k;
      if (by) Bots.blame(e, by); else Hit.by = 'rocket';
      let dd = dmgAt(k);
      if (direct && e === hit) dd = Math.max(dd, direct);
      dmgEnemy(e, self && by && e === by ? dd * self : dd);
      if (e.hp > 0) e.blastAt = undefined;
    }
    // the bodies already lying near are thrown about
    for (const c of corpses) {
      if (c.pinned) continue;
      const dx = c.x - x, dz = c.z - z, d = len(dx, c.y - y, dz);
      if (d > R0 || hidden(c.x, c.y + 0.5, c.z, 0.5)) continue;
      const k = 1 - d / R0, l = Math.hypot(dx, dz) || 1, s = Math.min(140, 110 * k * Math.pow(3 / Math.max(c.r, 1.2), 1.2));
      c.fling = [dx / l * s, 0, dz / l * s]; c.slid = false; c.vy = 30 + 70 * k; c.y += 0.5; c.corpseT = Math.max(c.corpseT, c.corpse + 30);
    }
    // and the player is shoved: up and away, the harder the nearer
    if (pd < R0 && !(by && !Bots.himUp()) && !hidden(p.x, p.y + 3, p.z, 2)) {      // (a bot's: not while he is down, or the match is over)
      const k = 1 - pd / R0, l = pd || 1, ux = (p.x - x) / l, uy = (p.y + 3 - y) / l, uz = (p.z - z) / l;
      if (by) Bots.hurtHim(by, direct && hit === 'him' ? direct : dmgAt(k), x, z, 'rocket');
      else if (self) { const n = Math.floor(dmgAt(k) * self / ((window.Bots && Bots.tune.heart) || 4)); if (n >= 1) hurt(n, x, z); }      // (whole hearts, rounded down: at his feet 2, a rocket jump; from about 19 cm out none)
      else if (pd < R0 * P.hurt) hurt(1, x, z);
      p.vx += ux * P.push * k; p.vz += uz * P.push * k; p.vy = Math.max(p.vy, 0) + Math.max(0.6, uy) * P.push * k;
      p.onGround = false; p.cling = null; p.coyote = 0; p.launchT = Math.max(p.launchT || 0, 0.8);
      if (GAME.noKnock) p.hook = null;      // (the Deathmatch: there only this shove and a punch break his hook, not hurt())
    }
  }

  on('update', dt => {
    if (state !== 'play') return;
    const straight = tuned('rocket', 'straight', 0);      // (a mode's own, js/deathmatch.js `arms`: it goes where it was aimed)
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.t += dt; r.v = Math.min(P.v1, r.v + P.accel * dt);
      // a little wobble across its way, and a little droop under its own weight (less the faster it goes)
      const w = P.wob * dt;
      if (straight) {      // no droop, and the wobble is about the line it was sent along (as below it drifts off it: some cm at a room's length, a body's width)
        const b = r.aim || (r.aim = [r.dx, r.dy, r.dz]), a = P.wob / 23;
        r.dx = b[0] + Math.sin(r.t * 23 + r.seed) * a; r.dy = b[1] + Math.sin(r.t * 19 + r.seed * 2) * a * 0.6; r.dz = b[2] + Math.sin(r.t * 17 + r.seed * 3) * a;
      } else {
        r.dx += Math.sin(r.t * 23 + r.seed) * w; r.dy += Math.cos(r.t * 19 + r.seed * 2) * w * 0.6 - P.g * dt / Math.max(r.v, 1); r.dz += Math.sin(r.t * 17 + r.seed * 3) * w;
      }
      const n = len(r.dx, r.dy, r.dz); r.dx /= n; r.dy /= n; r.dz /= n;
      const s = r.v * dt, h = raycast(r.x, r.y, r.z, r.dx, r.dy, r.dz, s + 0.4), b = rayBug(r.x, r.y, r.z, [r.dx, r.dy, r.dz], s + 0.4, 0.6, r.by);
      let t = b && (!h || b.t < h.t) ? b.t : h ? h.t : -1, hit = t >= 0 && b && t === b.t ? b.e : null;
      if (r.by) { const u = Bots.rayHim(r.x, r.y, r.z, r.dx, r.dy, r.dz, s + 0.4, 0.6); if (u >= 0 && (t < 0 || u < t)) { t = u; hit = 'him'; } }      // (an exterminator's: js/bots.js)
      if (t >= 0 || r.t > P.life || r.y < KILLY) {
        const k = Math.max(0, t - 0.4);
        rockets.splice(i, 1);
        blast(r.x + r.dx * k, r.y + r.dy * k, r.z + r.dz * k, r.by, hit);
        continue;
      }
      r.x += r.dx * s; r.y += r.dy * s; r.z += r.dz * s;
      if ((r.sm -= dt) <= 0) {
        r.sm = P.smoke;
        puff(r.x - r.dx * 1.4, r.y - r.dy * 1.4, r.z - r.dz * 1.4, 1, [0.62, 0.6, 0.58], 3, 0.9, -8, 0.55);
        puff(r.x - r.dx * 1.2, r.y - r.dy * 1.2, r.z - r.dz * 1.2, 1, [1, 0.75, 0.25], 14, 0.15, 40, 0.22);
      }
    }
  });

  // ---- drawn: a red paper body with a gold band and a cone of a nose, and its long stick trailing; fire at its tail ----
  const MK = MeshKit;
  const BODY = R.addMesh(MK.lathe([[0.3, -1.0], [0.3, 1.0], [0, 1.0]], { axis: 'z', sides: 10 }));
  const NOSE = R.addMesh(MK.lathe([[0.31, -1.0], [0.22, -1.35], [0, -1.7]], { axis: 'z', sides: 10 }));
  const BAND = R.addMesh(MK.lathe([[0.32, -0.55], [0.32, -0.25]], { axis: 'z', sides: 10, cap: false }));
  const STICK = R.addMesh(MK.tube([[0.26, 0, 0.6], [0.3, 0, 7.5]], 0.07, { sides: 4 }));
  const FLAME = R.addMesh(MK.ellipsoid(0.3, 0.3, 0.9, { lo: true }));
  const O = { tex: 4, tint: null, lit: null, gloss: 0.3, glow: false, alpha: 1 }, RED = [0.85, 0.1, 0.08], GOLD = [1, 0.78, 0.25], WOOD = [0.72, 0.55, 0.32], FIRE = [1, 0.7, 0.25];
  const UP = [0, 1, 0], SIDE = [1, 0, 0], SZ = 1.4;
  on('draw', () => {
    for (const r of rockets) {
      if (!R.visible(r.x, r.y, r.z, 9)) continue;
      const f = [r.dx, r.dy, r.dz], u = Math.abs(r.dy) > 0.9 ? SIDE : UP, M = M4.frame(R.mat(), r.x, r.y, r.z, f, u, SZ);      // (the meshes' noses are at -z)
      O.lit = R.lightAt(r.x, r.y, r.z); O.glow = false;
      O.tint = RED; O.gloss = 0.35; R.mesh(BODY, M, O); R.mesh(NOSE, M, O);
      O.tint = GOLD; O.gloss = 0.9; R.mesh(BAND, M, O);
      O.tint = WOOD; O.gloss = 0.1; R.mesh(STICK, M, O);
      O.tint = FIRE; O.glow = true; O.gloss = 0;
      const fl = 0.8 + 0.4 * Math.sin(r.t * 60 + r.seed);
      const F = M4.frame(R.mat(), r.x - r.dx * 1.5 * SZ, r.y - r.dy * 1.5 * SZ, r.z - r.dz * 1.5 * SZ, f, u, SZ);       // (behind the rocket)
      for (let k = 8; k < 11; k++) F[k] *= fl;
      R.mesh(FLAME, F, O);
      O.glow = false;
    }
  });
  on('reset', () => { rockets.length = 0; });

  window.Rocket = { rockets, tune: P, launch, blast };
})();
