// Buck Fuggs — the Cherry Bomb (12-20): the Deathmatch's thrown explosive. A round red firecracker with a green fuse, out of the
// same drawer as the bottle rockets. Fire throws one in an arc, its fuse already lit: it bounces off walls, floors and bodies,
// rolls to a stop, and goes off `fuse` seconds after it left the hand, wherever it is then (in the air too). So it goes round a
// corner or up onto a perch, and a thing thrown too near comes back at him.
//   The tell while the fuse burns: sparks at the fuse (bright in the dark), a fizz from where it is that climbs in pitch, a knock
//   at every bounce, and for the last `warn` seconds it blinks white.
//   The blast (blast()): every bug and exterminator within `radius` that nothing solid shields takes `dmg[0]` at the middle down
//   to `dmg[1]` at the edge, and so does whoever threw it; it shoves him a little, shakes the view and is a loud noise.
//   Of the Deathmatch's 24 life it takes 20 at most: it finishes somebody hurt, or moves him, and never kills from full alone.
// Deathmatch only: its key is in js/deathmatch.js's T.thrown (one lies about each arena, 2 with it, 4 at most, back 20 s after it
// is taken); the Hunt does not deal it, and lays none of its packs (js/ammo.js, its weight 0). Key 8, with the rockets (SLOT).
// The exterminators take it, throw it and run from a lit one (js/bots.js, its `cherry` numbers): a bomb of theirs carries `by`
// (the one that threw it), as a rocket does: its hits are then that one's, and it hurts him by Bots.hurtHim.
// Cherry.end(x, y, z, vx, vy, vz): a dry run of a throw, where it would be when it goes off.
// Cherry.bombs: the ones out ({ x, y, z, vx, vy, vz, t, rest, by }); Cherry.tune: the numbers; Cherry.toss(ctx) (ctx as a
// weapon's custom gets it); Cherry.lob(x, y, z, vx, vy, vz, by); Cherry.blast(x, y, z, by); Cherry.dmg(d): what it does d cm off.
// Its models in the hand, as a find and as a pack are in js/models-kit-d.js; the one in flight is drawn here.
// Sounds: Snd 'fizz' (the fuse), 'crack' (the blast), and 'tick' low for a bounce (js/audio.js).
(function () {
  'use strict';
  const P = {
    cd: 0.8,                          // seconds between throws
    v: 170, lift: 0.3, g: 160,        // thrown at this speed (cm/s) along his look, tipped up by `lift`; gravity. About 1.6 m on the level before its first bounce
    r: 0.9,                           // its radius, cm
    fuse: 1.5,                        // seconds from the throw to the blast
    bounce: 0.45, grip: 0.7,          // of its speed into a surface, how much comes back out; and how much of its speed along the surface it keeps
    body: 0.25,                       // off a body it comes back with this much of its speed across the floor, and drops
    still: 18,                        // coming off a floor slower than this (cm/s) it stops bouncing and rolls
    roll: 2.2,                        // rolling, it loses this share of its speed a second
    radius: 30, dmg: [20, 4],         // the blast: how far it reaches, and the damage at the middle and at the edge
    push: 60,                         // how hard it shoves him (cm/s at the middle)
    hurt: 0.5,                        // outside the Deathmatch: within this share of the radius it costs him a heart
    noise: 0.9, shake: 0.25, fling: 2,
    spark: 0.035, fizz: 0.22,         // seconds between the fuse's sparks, and between its fizzes
    warn: 0.4                         // for this long before it goes off it blinks
  };
  const bombs = [];
  WEAPONS.cherry = { name: 'Cherry Bomb', cd: P.cd, color: [1, 0.25, 0.3], custom(dt, c) { if (K.fire && p.fireCd <= 0 && spend('cherry')) toss(c); } };
  PICK_COLOR.cherry = [1, 0.3, 0.35];
  PICKUP_TEXT.cherry = ['CHERRY BOMB', 'Throw it: it bounces, and goes off a second and a half after it leaves your hand. It does not care whose feet it is at.'];
  SLOT.cherry = 8;
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  const dmgAt = d => P.dmg[1] + (P.dmg[0] - P.dmg[1]) * Math.max(0, 1 - d / P.radius);

  // ---- the throw ----
  function lob(x, y, z, vx, vy, vz, by) {
    const b = { x, y, z, vx, vy, vz, t: 0, rest: false, spin: Math.random() * 6.283, sp: 0, fz: 0, by: by || null };
    bombs.push(b);
    return b;
  }
  function toss(c) {
    p.fireCd = P.cd;
    const l = c.look;
    let dx = l[0], dy = l[1] + P.lift, dz = l[2]; const n = len(dx, dy, dz); dx /= n; dy /= n; dz /= n;
    let x = c.ex + l[0] * 2 + c.Rx * 0.8, y = c.ey + l[1] * 2 - 0.5, z = c.ez + l[2] * 2 + c.Rz * 0.8;
    const hx = x - c.ex, hy = y - c.ey, hz = z - c.ez, hd = len(hx, hy, hz);
    if (pointSolid(x, y, z) || raycast(c.ex, c.ey, c.ez, hx / hd, hy / hd, hz / hd, hd + P.r)) { x = c.ex; y = c.ey; z = c.ez; }      // (his hand is in a wall: from his eye)
    Snd.ui('swish', 0.5, 1.1);
    fire('noise', c.ex, c.ey, c.ez, 0.2);
    return lob(x, y, z, dx * P.v + p.vx * 0.5, dy * P.v, dz * P.v + p.vz * 0.5, null);
  }

  // ---- in the air: it falls, and comes back off what it meets ----
  const D3 = [0, 0, 0], N3 = [0, 0, 0];
  function knock(b, v) { if (v > 15 && !b.dry) Snd.at('tick', b.x, b.y, b.z, Math.min(1, 0.3 + v / 160), 0.7); }
  function fly(b, dt) {
    b.vy -= P.g * dt;
    const sp = len(b.vx, b.vy, b.vz), s = sp * dt;
    if (s < 1e-6) return;
    const dx = b.vx / sp, dy = b.vy / sp, dz = b.vz / sp;
    b.spin += s / P.r * 0.5;
    D3[0] = dx; D3[1] = dy; D3[2] = dz;
    const h = raycast(b.x, b.y, b.z, dx, dy, dz, s + P.r * 3), e = b.dry ? null : rayBug(b.x, b.y, b.z, D3, s + P.r, 0, b.by);
    let u = -1;      // (an exterminator's: how far to him)
    if (b.by && !b.dry && window.Bots) u = Bots.rayHim(b.x, b.y, b.z, dx, dy, dz, s + P.r, 0);
    // a body first: it drops off it
    const bt = e && (u < 0 || e.t <= u) ? e.t : u;
    if (bt >= 0 && (!h || bt < h.t)) {
      const k = Math.max(0, bt - P.r);
      b.x += dx * k; b.y += dy * k; b.z += dz * k;
      knock(b, sp);
      b.vx *= -P.body; b.vz *= -P.body;
      if (dy < -0.5) {      // down onto its head: a small hop, and off to the side it is on (or it would hang there)
        const o = bt === u ? p : e.e, ox = b.x - o.x, oz = b.z - o.z, ol = Math.hypot(ox, oz);
        b.vy *= -P.body; b.vx += (ol > 0.05 ? ox / ol : 1) * 25; b.vz += (ol > 0.05 ? oz / ol : 0) * 25;
      } else if (b.vy > 0) b.vy *= P.body;
      return;
    }
    if (h && (h.n || h.ax >= 0)) {      // (ax under 0: it began inside something; it goes on out)
      // the surface's way out, and where the ball's side meets it
      if (h.n) { N3[0] = h.n[0]; N3[1] = h.n[1]; N3[2] = h.n[2]; } else { N3[0] = N3[1] = N3[2] = 0; N3[h.ax] = h.s; }
      const dn = dx * N3[0] + dy * N3[1] + dz * N3[2], k = h.t - Math.min(P.r / Math.max(-dn, 1e-3), P.r * 3);
      if (dn < 0 && k <= s) {
        const m = Math.max(0, k);
        b.x += dx * m; b.y += dy * m; b.z += dz * m;
        const vn = b.vx * N3[0] + b.vy * N3[1] + b.vz * N3[2];      // (into it: below 0)
        const tx = b.vx - vn * N3[0], ty = b.vy - vn * N3[1], tz = b.vz - vn * N3[2], out = -vn * P.bounce;
        b.vx = tx * P.grip + N3[0] * out; b.vy = ty * P.grip + N3[1] * out; b.vz = tz * P.grip + N3[2] * out;
        knock(b, -vn);
        if (N3[1] > 0.7 && out < P.still) { b.rest = true; b.vy = 0; }      // on top of something, slow: it rolls from here
        return;
      }
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  }
  // rolling: it slows, comes back off a wall, and falls off an edge
  function roll(b, dt) {
    const f = raycast(b.x, b.y, b.z, 0, -1, 0, P.r + 0.8);
    if (!f) { b.rest = false; return; }
    b.y += P.r - f.t;
    const k = Math.max(0, 1 - P.roll * dt); b.vx *= k; b.vz *= k;
    const sp = Math.hypot(b.vx, b.vz), s = sp * dt;
    if (sp < 2) { b.vx = b.vz = 0; return; }
    const dx = b.vx / sp, dz = b.vz / sp, h = raycast(b.x, b.y, b.z, dx, 0, dz, s + P.r);
    b.spin += s / P.r * 0.5;
    if (h) {
      const m = Math.max(0, h.t - P.r);
      b.x += dx * m; b.z += dz * m;
      if (h.ax === 0) b.vx *= -P.bounce; else if (h.ax === 2) b.vz *= -P.bounce; else { b.vx *= -P.bounce; b.vz *= -P.bounce; }
      knock(b, sp);
      return;
    }
    b.x += b.vx * dt; b.z += b.vz * dt;
  }

  // ---- the blast ----
  // by: the exterminator that threw it (none: him). Whoever threw it is hurt by it like anyone else.
  function blast(x, y, z, by) {
    const R0 = P.radius, bots = window.Bots;
    puff(x, y, z, 34, [1, 0.3, 0.2], 110, 0.3, 0, 1.2); puff(x, y, z, 18, [1, 0.95, 0.6], 70, 0.22, 0, 1); puff(x, y, z, 14, [0.5, 0.47, 0.45], 30, 1.1, -10, 1.5);
    puff(x, y, z, 12, [0.8, 0.12, 0.1], 50, 0.9, 120, 0.35);      // (scraps of red paper)
    Snd.at('crack', x, y, z, 1, 0.95 + Math.random() * 0.1);
    fire('noise', x, y, z, P.noise);
    const cd = len(p.x - x, p.y + 3 - y, p.z - z);
    shake = Math.max(shake, P.shake * Math.max(0.2, 1 - cd / 250));
    const hidden = (tx, ty, tz, r) => { const dx = tx - x, dy = ty - y, dz = tz - z, d = len(dx, dy, dz); return d > r + 2 && !!raycast(x, y, z, dx / d, dy / d, dz / d, d - r - 0.5); };
    for (const e of enemies.slice()) {
      if (e.dead) continue;
      let m = mid(e), r = e.r, d = len(m[0] - x, m[1] - y, m[2] - z) - r;
      if (e.segs) for (const q of e.segs) { const dq = len(q[0] - x, q[1] - y, q[2] - z) - e.segR; if (dq < d) { d = dq; m = q; r = e.segR; } }
      d = Math.max(0, d);
      if (d > R0 || hidden(m[0], m[1], m[2], r)) continue;
      e.struck = [x, y, z, time];
      e.blastAt = [x, y, z]; e.blow = 1 + P.fling * (1 - d / R0);
      if (by && bots) bots.blame(e, by); else Hit.by = 'cherry';
      dmgEnemy(e, dmgAt(d));
      if (e.hp > 0) e.blastAt = undefined;
    }
    // him: measured to his body as the others are (its half width off the distance to his middle)
    const pd = Math.max(0, cd - p.r);
    if (pd >= R0 || hidden(p.x, p.y + 3, p.z, 2)) return;
    if (by && !(bots && bots.himUp())) return;      // (an exterminator's: not while he is down, or the match is over)
    const k = 1 - pd / R0, l = cd || 1, ux = (p.x - x) / l, uy = (p.y + 3 - y) / l, uz = (p.z - z) / l;
    const px = p.x, pz = p.z;
    if (by) bots.hurtHim(by, dmgAt(pd), x, z, 'cherry');
    else if (GAME === MODES.deathmatch && bots) hurt(Math.max(1, Math.round(dmgAt(pd) / bots.tune.heart)), x, z);      // (his own: in hearts, at the exterminators' rate)
    else if (pd < R0 * P.hurt) hurt(1, x, z);
    // the shove, after the hit's own knock as the rocket's is (not if that took his last heart: he is down, or back in somewhere else)
    if (p.x !== px || p.z !== pz || (window.Death && Death.on)) return;
    p.vx += ux * P.push * k; p.vz += uz * P.push * k; p.vy = Math.max(p.vy, 0) + Math.max(0.4, uy) * P.push * k;
    p.onGround = false; p.cling = null; p.coyote = 0;
  }

  on('update', dt => {
    if (state !== 'play') return;
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i];
      b.t += dt;
      if (b.y < KILLY) { bombs.splice(i, 1); continue; }
      if (b.t >= P.fuse) { bombs.splice(i, 1); blast(b.x, b.y, b.z, b.by); continue; }
      if (b.rest) roll(b, dt); else fly(b, dt);
      // the fuse: sparks, and a fizz that climbs
      const ux = -Math.sin(b.spin), uy = Math.cos(b.spin), tx = b.x + ux * P.r * 1.9, ty = b.y + uy * P.r * 1.9;
      if ((b.sp -= dt) <= 0) { b.sp = P.spark; puff(tx, ty, b.z, 2, [1, 0.85, 0.35], 24, 0.16, 70, 0.22); if (Math.random() < 0.3) puff(tx, ty, b.z, 1, [0.6, 0.58, 0.56], 3, 0.6, -8, 0.4); }
      if ((b.fz -= dt) <= 0) { b.fz = P.fizz; Snd.at('fizz', b.x, b.y, b.z, 0.9, 1 + 0.7 * b.t / P.fuse); }
    }
  });
  on('reset', () => {
    bombs.length = 0;
    const tip = MODES.hunt && MODES.hunt.kit && MODES.hunt.kit.tip; if (tip) tip.cherry = 'bounces, 1.5 s fuse';      // (the pickup card's second line: js/modes.js)
  });

  // ---- drawn: a red ball of pasted paper, a green stub and fuse out of its top, a spark at the fuse's end ----
  const MK = MeshKit;
  const ball = () => MK.ellipsoid(1, 1, 1, { around: 14, along: 8 });
  const stub = () => MK.lathe([[0.3, 0.9], [0.24, 1.12], [0, 1.14]], { sides: 8 });
  const fuse = () => MK.tube([[0, 1.1, 0], [0.08, 1.5, 0], [-0.04, 1.9, 0]], 0.07, { sides: 5 });
  const tip = () => MK.ellipsoid(0.2, 0.2, 0.2, { lo: true });
  const BALL = R.addMesh(ball()), STEM = R.addMesh(MK.join(stub(), fuse())), TIP = R.addMesh(tip());
  const O = { tex: 4, tint: null, lit: null, gloss: 0.5, glow: false, alpha: 1 };
  const RED = [0.82, 0.08, 0.1], GREEN = [0.2, 0.5, 0.2], HOT = [1, 0.85, 0.4], WHITE = [1, 0.95, 0.85], FWD = [0, 0, -1], UP = [0, 1, 0];
  on('draw', () => {
    for (const b of bombs) {
      if (!R.visible(b.x, b.y, b.z, 4)) continue;
      UP[0] = -Math.sin(b.spin); UP[1] = Math.cos(b.spin);
      const M = M4.frame(R.mat(), b.x, b.y, b.z, FWD, UP, P.r), blink = b.t > P.fuse - P.warn && Math.sin(b.t * 50) > 0;
      O.lit = R.lightAt(b.x, b.y, b.z);
      O.tint = blink ? WHITE : RED; O.glow = blink; O.gloss = 0.5; R.mesh(BALL, M, O);
      O.tint = GREEN; O.glow = false; O.gloss = 0.1; R.mesh(STEM, M, O);
      O.tint = HOT; O.glow = true; O.gloss = 0;
      R.mesh(TIP, M4.frame(R.mat(), b.x + UP[0] * P.r * 1.95, b.y + UP[1] * P.r * 1.95, b.z, FWD, UP, P.r * (1 + 0.5 * Math.sin(b.t * 70))), O);      // (the spark, flickering)
      O.glow = false;
    }
  });

  // A dry run, for js/bots.js: where one thrown so would be when its fuse is out, bodies aside. One shared array comes back.
  const DRY = { dry: true, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rest: false, spin: 0 }, END = [0, 0, 0];
  function end(x, y, z, vx, vy, vz) {
    DRY.x = x; DRY.y = y; DRY.z = z; DRY.vx = vx; DRY.vy = vy; DRY.vz = vz; DRY.rest = false;
    for (let i = Math.round(P.fuse * 60); i > 0; i--) { if (DRY.rest) roll(DRY, 1 / 60); else fly(DRY, 1 / 60); }
    END[0] = DRY.x; END[1] = DRY.y; END[2] = DRY.z;
    return END;
  }

  window.Cherry = { bombs, tune: P, toss, lob, blast, end, dmg: dmgAt };
})();
