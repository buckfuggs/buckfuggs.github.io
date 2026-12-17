// Buck Fuggs — Canned Air (12-17): a can of computer duster held upside down, so that what comes out of its straw is the
// liquid, cold enough to freeze a bug solid. Then anything breaks it. (Greg 12-17: "do it all, bungalow first".)
//   WEAPONS.air   hold the trigger: a short cone of frosty spray from the straw, T.reach cm long, using T.use of the can's
//                 'air' ammo a second (js/ammo.js has its row; core's spend() takes it). The Campaign has no ammo: it never runs out.
//   frost         a bug in the cone gathers frost (bug.frost, seconds of spray: less towards the far end of the cone). With
//                 T.need[0] + T.need[1] x its most hp of it, it freezes. Off the spray its frost melts at T.melt a second.
//   frozen        bug.ice = { t: seconds left, brain, noTouch, fall, fell, vy }. Its brain is swapped for 'frozen' (the way
//                 js/traps.js swaps in 'glued') and given back when it thaws. It stops where it is: a bug on a wall or a ceiling
//                 stays stuck there; a fly, or a bug in the middle of a leap, drops onto whatever is under it. It cannot bite and
//                 does not move a leg (its clock is held, so js/rig.js keeps every leg where it was). Frozen for T.time seconds,
//                 fewer for a big one; the spray on it keeps it frozen. Drawn pale: a see-through shell of ice round it (here),
//                 and a cold light on its shell (a hook in js/rig.js's Rig.solid reads bug.ice).
//                 Never frozen: the prowlers and the Megaroach (bug.prowler), the roach queen, the matriarch, a level's boss, a bug
//                 still coming out of a wall (bug.emerging) and one in the Hand Vac's pull (bug.vac): the frost puffs off them.
//                 (The prowlers are not slowed either: their speed is worked out in js/prowler.js from nothing this file could set.)
//   shatter       any damage to a frozen bug (a punch, a swat, a stomp, any shot or blast) kills it at once, in a burst of ice
//                 chips that melt away: no body left, no splat (js/kills.js's are taken back the same frame). It counts as a kill
//                 like any other. A frozen nest does not shatter: it only hatches nothing while it is frozen.
//   other brains  a part that takes a frozen bug over (a glue board under it, the bait, a lure, its huddle woken) finds its brain
//                 under the ice: the new one waits there and runs when it thaws. So a bug frozen on a glue board thaws stuck to it,
//                 and one glued and then frozen is still glued after.
//   CanAir.tune: the numbers below. CanAir.frozen: the frozen bugs. CanAir.chips: the ice chips flying and lying.
//   CanAir.mist: the frost puffs of the spray in the air (drawn here: soft see-through balls that grow as they slow).
//   CanAir.freeze(bug), CanAir.thaw(bug): for tests.
// Sounds: Snd 'duster' (the spray's hiss) and 'shatter' (ice breaking), both new in js/audio.js; 'crinkle' (a bug freezing,
// pitched up; thawing, down) and 'clink' (a frozen bug dropping onto something). Out of ammo: js/ammo.js's 'click'.
(function () {
  'use strict';
  const T = {
    reach: 45,                                    // cm the spray reaches (the Bug Spray's mist reaches about as far)
    cone: [1.5, 0.25],                            // the cone: half its width at the straw, and how much wider each cm out (at 45 cm: 13 cm)
    use: 10,                                      // ammo a second while it sprays (a full can, 300: half a minute of spray)
    need: [0.3, 0.06],                            // seconds of spray that freeze a bug: this, and this much more for each hp it has at most (ant 0.36, roach 0.54, stag beetle 1.26)
    melt: 0.5,                                    // seconds of frost a bug loses a second when the spray is off it
    time: [8, 0.7, 2.5],                          // seconds frozen: time[0] for a small bug, time[1] fewer for each cm of half width past 2, never under time[2] (ant 8, roach 5.9, stag beetle 3.1)
    warn: 1,                                      // its last seconds frozen: the ice thins and drips
    noise: 0.2, every: 0.3,                       // how loud the hiss is to the bugs (the Bug Spray 0.25, the Zapper 0.6), and how often they hear it
    puffs: 2, speed: 150,                         // frost puffs a frame from the straw, and cm/s they fly (they die out at the reach)
    mist: [0.12, 5, 0.3],                         // a puff: cm across (half) as it leaves the straw, cm it grows a second, how see-through (alpha) at first
    chips: [8, 20],                               // ice chips in a shatter: for the smallest bug, and at most
    chipLife: [2.5, 4],                           // seconds an ice chip lasts, between these (it melts away in its last second)
    keep: 160,                                    // ice chips kept at most (the oldest go first)
    cd: 0.05                                      // seconds a grain of the spray holds the trigger (the small kick in the hand while it sprays)
  };
  const FLY = { fly: 1, moth: 1 };                // kinds that fly: frozen, they drop
  const FROST = [[0.86, 0.93, 1], [0.74, 0.86, 1], [0.96, 0.98, 1]], ICE = [0.8, 0.9, 1], WATER = [0.6, 0.75, 0.95];
  const iced = [], cold = [], chips = [], gone = [], mist = [];      // frozen bugs; bugs with frost on them; ice chips; bugs shattered this frame; frost puffs in the air
  const A = { tune: T, frozen: iced, chips, mist, freeze, thaw };
  window.CanAir = A;
  const rnd = () => Math.random();
  let pay = 0, hissT = 0, noiseT = 0;

  WEAPONS.air = { name: 'Canned Air', cd: T.cd, color: [0.55, 0.8, 1], custom: spray };
  PICK_COLOR.air = [0.6, 0.85, 1];
  PICKUP_TEXT.air = ['CANNED AIR', 'Held upside down it sprays cold. Freeze a bug solid, then punch, stomp or shoot it to shatter it.'];

  // a bug it does not freeze
  const never = e => e.prowler || e.mr || e.boss || e.type === 'queen' || e.type === 'matriarch' || e.emerging > 0 || e.vac || e.brain === 'reeled';      // (on the tape or dazed by it: js/tape.js keeps its bite to give back)
  const need = e => T.need[0] + T.need[1] * (e.maxhp || e.hp || 1);
  const hold = e => clamp(T.time[0] - Math.max(0, e.r - 2) * T.time[1], T.time[2], T.time[0]);

  // ================= the spray =================
  function spray(dt, c) {
    if (!K.fire || p.fireCd > T.cd + 0.01) return;
    pay -= T.use * dt;                            // paid for before it sprays: an empty can gives nothing
    while (pay < 0) { if (!spend('air')) { pay = 0; return; } pay += 1; }
    p.fireCd = T.cd;
    const F = c.look, ex = c.ex, ey = c.ey, ez = c.ez;
    // the frost: out of the straw, low on the right, towards the point the crosshair is on at the reach
    const nx = ex + F[0] * 2 + c.Rx * 0.8, ny = ey + F[1] * 2 - 0.6, nz = ez + F[2] * 2 + c.Rz * 0.8;
    let ax = ex + F[0] * T.reach - nx, ay = ey + F[1] * T.reach - ny, az = ez + F[2] * T.reach - nz; const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    const lit = R.lightAt ? R.lightAt(nx, ny, nz) : [0.8, 0.8, 0.8];
    for (let i = 0; i < T.puffs; i++) {
      const s = T.speed * (0.8 + 0.4 * rnd()), j = () => (rnd() - 0.5) * 0.4;
      mist.push({ x: nx, y: ny, z: nz, vx: (ax + j()) * s, vy: (ay + j()) * s, vz: (az + j()) * s, t: 0, life: al / T.speed * (0.7 + 0.5 * rnd()), c: FROST[(mist.length + i) % 3], lit: [lit[0] * 1.4 + 0.35, lit[1] * 1.4 + 0.35, lit[2] * 1.4 + 0.35] });      // (frost is white even in poor light)
    }
    if ((hissT -= dt) <= 0) { hissT = 0.1; Snd.ui('duster', 0.8, 0.95 + 0.1 * rnd()); }
    if ((noiseT -= dt) <= 0) { noiseT = T.every; fire('noise', ex, ey, ez, T.noise); }
    // every bug in the cone, with nothing solid between: frost on it, more the nearer it is
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.dead) continue;
      const m = mid(e), vx = m[0] - ex, vy = m[1] - ey, vz = m[2] - ez, a = vx * F[0] + vy * F[1] + vz * F[2];
      if (a < 0 || a > T.reach + e.r) continue;
      const qx = vx - F[0] * a, qy = vy - F[1] * a, qz = vz - F[2] * a;
      if (qx * qx + qy * qy + qz * qz > Math.pow(T.cone[0] + a * T.cone[1] + e.r, 2)) continue;
      const d = Math.hypot(vx, vy, vz);
      if (d > e.r + 0.5 && raycast(ex, ey, ez, vx / d, vy / d, vz / d, d - e.r)) continue;
      chill(e, dt * (1 - 0.5 * Math.min(1, a / T.reach)), m);
    }
  }
  function chill(e, k, m) {
    if (never(e)) { if (rnd() < 0.25) puff(m[0], m[1], m[2], 2, FROST[0], 15, 0.3, 0, 0.4); return; }
    if (e.ice) { e.ice.t = Math.max(e.ice.t, hold(e)); return; }
    e.frost = (e.frost || 0) + k; e.frostT = time;
    if (!cold.includes(e)) cold.push(e);
    if (rnd() < 0.15) puff(m[0], m[1], m[2], 1, FROST[2], 8, 0.4, 0, 0.35);
    if (e.frost >= need(e)) freeze(e);
  }

  // ================= frozen, and thawed =================
  function freeze(e) {
    if (e.ice || e.dead) return e;
    const a = e.ai;
    e.ice = { t: hold(e), brain: e.brain, noTouch: e.noTouch, fall: !!(FLY[e.type] || e.ground === false || (a && a.air)), fell: false, vy: 0, rouse: false };
    e.brain = 'frozen'; e.noTouch = true; e.moving = false; e.frost = 0;
    if (a) { a.tok = false; a.ht = false; }      // (it presses no attack and hunts no one: js/ai.js counts them afresh)
    iced.push(e);
    const m = mid(e);
    Snd.at('crinkle', m[0], m[1], m[2], 0.9, 1.8);
    puff(m[0], m[1], m[2], 8 + e.r * 2, FROST[2], 20, 0.4, 0, 0.5);
    return e;
  }
  // its own brain back, and its bite; one that dropped while frozen finds its footing again (js/ai.js's wrapper does it)
  function thaw(e) {
    const c = e.ice;
    if (!c) return e;
    e.ice = null; e.frost = 0;
    if (e.brain === 'frozen') e.brain = c.brain;
    e.noTouch = c.noTouch;
    if (c.fell && !FLY[e.type]) {
      e.nv = null; e.vy = 0;
      if (e.up) { e.up = [0, 1, 0]; e.fwd = [Math.sin(e.yaw || 0), 0, -Math.cos(e.yaw || 0)]; }
      if (e.ai) { e.ai.air = e.ai.off = false; e.ai.lg = 0; }
    }
    if (c.rouse && window.AI && e.brain === AI.brainFor(e.type) && !e.dead && e.hp > 0) AI.rouse(e);
    return e;
  }
  // frozen: nothing moves. Its clock is held (the leg rig reads it), but for a little while it drops, so that its legs go with it.
  BRAINS.frozen = (e, dt) => {
    const c = e.ice;
    if (!c) { e.brain = undefined; return; }      // (never left so: thaw gives the brain back)
    e.moving = false; e.vx = e.vz = 0;
    if (!c.fall) { e.t -= dt; return; }
    e.t -= dt * 0.98;
    if (pointSolid(e.x, e.y - 0.3, e.z)) { c.fall = false; e.ground = true; return; }
    c.vy = Math.max(c.vy - GRAV * dt, -300); c.fell = true; e.ground = false;
    const ny = e.y + c.vy * dt, b = pointSolid(e.x, ny, e.z);
    if (b) { e.y = topAt(b, e.x, e.z); c.vy = 0; c.fall = false; e.ground = true; Snd.at('clink', e.x, e.y, e.z, 0.6, 0.7); }
    else e.y = ny;
    if (e.y < KILLY) e.dead = true;
  };

  // ================= shattered =================
  // Hurt while frozen: a nest takes it as ever; anything else is killed by it, whatever it was (core's dmgEnemy, which asked,
  // then finds no hp left). Killed, frozen or not, it has its brain back first, so the 'died' hooks see what it was (a nest's
  // burst, js/ai.js). This runs before js/kills.js's own 'hit'.
  on('hit', (e, d) => {
    if (!e.ice || e.dead) return;
    if (e.type !== 'nest' && d > 0) { e.hp = Math.min(e.hp, 0); e.shattered = true; }
    if (e.hp <= 0) thaw(e);
  });
  on('died', e => {
    if (!e.shattered || e.shatterT !== undefined) return;
    e.shatterT = time;
    const m = mid(e), x = m[0], y = m[1], z = m[2], n = Math.min(T.chips[1], T.chips[0] + (e.r | 0) * 2), s0 = clamp(e.r * 0.12, 0.2, 1.1);
    gone.push({ e, x, y, z, fx: e.x, fy: e.y, fz: e.z });
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, sp = 25 + 45 * rnd();
      chips.push({ x, y, z, vx: Math.cos(a) * sp, vy: 15 + 50 * rnd(), vz: Math.sin(a) * sp, s: s0 * (0.5 + 0.7 * rnd()), a: rnd() * 6.283, life: T.chipLife[0] + (T.chipLife[1] - T.chipLife[0]) * rnd(), rest: false, lit: null });
    }
    if (chips.length > T.keep) chips.splice(0, chips.length - T.keep);
    puff(x, y, z, 14 + e.r * 2, FROST[2], 40, 0.5, 120, 0.6); puff(x, y, z, 8, FROST[1], 25, 0.7, 60, 0.4);
    // the ichor core's dmgEnemy just threw out of it comes out frozen too: white
    for (let i = parts.length - 1, k = 0; i >= 0 && k < 400; i--, k++) {
      const q = parts[i], c = q.color;
      if (c && (c[0] === 0.6 && c[1] === 0.8 || c[0] === 0.3 && c[1] === 0.18) && Math.abs(q.x - x) < 3 && Math.abs(q.y - y) < 3 && Math.abs(q.z - z) < 3) q.color = FROST[i % 3];
    }
    Snd.at('shatter', x, y, z, clamp(0.5 + e.r * 0.08, 0.5, 1), clamp(1.4 - e.r * 0.05, 0.8, 1.3));
    shake = Math.max(shake, 0.02);
  });
  // the same frame, after js/kills.js has had its say: its body, splat and shell chips for a shattered bug are taken back
  function sweepShattered() {
    const KL = window.Kills;
    for (const g of gone) {
      const i = corpses.indexOf(g.e); if (i >= 0) corpses.splice(i, 1);
      if (!KL) continue;
      for (let j = KL.chips.length - 1; j >= 0; j--) { const q = KL.chips[j]; if (!q.rest && q.x === g.x && q.y === g.y && q.z === g.z) KL.chips.splice(j, 1); }
      for (let j = KL.splats.length - 1; j >= 0 && j >= KL.splats.length - 12; j--) {
        const c = KL.splats[j][0].c;
        if (Math.abs(c[0] - g.x) < 0.05 && Math.abs(c[2] - g.z) < 0.05 || Math.abs(c[0] - g.fx) < 0.05 && Math.abs(c[1] - g.fy) < 0.05 && Math.abs(c[2] - g.fz) < 0.05) { KL.splats.splice(j, 1); break; }
      }
    }
    gone.length = 0;
  }

  // ================= each frame =================
  on('update', dt => {
    sweepShattered();
    // frost melting off the bugs the spray has left
    for (let i = cold.length - 1; i >= 0; i--) {
      const e = cold[i];
      if (e.dead || e.ice || !(e.frost > 0)) { cold.splice(i, 1); continue; }
      if (time - e.frostT > 0.1) e.frost = Math.max(0, e.frost - T.melt * dt);
    }
    for (let i = iced.length - 1; i >= 0; i--) {
      const e = iced[i], c = e.ice;
      if (e.dead || !c) { if (c && !e.shattered) thaw(e); iced.splice(i, 1); continue; }
      // Another part's brain swapped in under the ice (it saved 'frozen' as the one to give back): the new brain waits under the
      // ice, and the one it saved is the bug's own.
      if (e.brain !== 'frozen') {
        if (e.brain0 === 'frozen') { e.brain0 = c.brain; if (e.glued) { e.noTouch0 = c.noTouch; c.noTouch = true; } }
        c.brain = e.brain; e.brain = 'frozen';
      }
      if (!e.noTouch) { c.noTouch = false; e.noTouch = true; }                  // (let loose from its huddle: it bites once thawed)
      if (c.brain === 'huddle' && e.huddled === false && window.AI) { c.brain = AI.brainFor(e.type); c.rouse = true; }      // (its huddle woke while it was frozen: js/huddles.js)
      if (c.t < T.warn && rnd() < dt * 4) { const m = mid(e); puff(m[0], m[1], m[2], 1, WATER, 6, 0.5, 120, 0.3); }
      if ((c.t -= dt) <= 0) {
        thaw(e); iced.splice(i, 1);
        const m = mid(e); Snd.at('crinkle', m[0], m[1], m[2], 0.6, 0.8); puff(m[0], m[1], m[2], 6, WATER, 15, 0.4, 120, 0.35);
      }
    }
    // the frost puffs: slowing, growing, gone at the reach; stopped by what they meet
    for (let i = mist.length - 1; i >= 0; i--) {
      const q = mist[i];
      if ((q.t += dt) >= q.life) { mist.splice(i, 1); continue; }
      const k = Math.exp(-1.5 * dt), nx = q.x + q.vx * dt, ny = q.y + q.vy * dt, nz = q.z + q.vz * dt;
      if (pointSolid(nx, ny, nz)) { q.vx = q.vy = q.vz = 0; continue; }
      q.x = nx; q.y = ny; q.z = nz; q.vx *= k; q.vy *= k; q.vz *= k;
    }
    // the ice chips: fall till they meet something, lie there, melt
    for (let i = chips.length - 1; i >= 0; i--) {
      const q = chips[i];
      if ((q.life -= dt) <= 0) { chips.splice(i, 1); continue; }
      if (q.rest) continue;
      q.vy -= GRAV * dt;
      const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt, nz = q.z + q.vz * dt, b = pointSolid(nx, ny, nz);
      if (b) { q.rest = true; const top = topAt(b, q.x, q.z); if (ny < top && q.y >= top - 0.01) q.y = top + q.s * 0.3; q.lit = R.lightAt ? R.lightAt(q.x, q.y + 0.5, q.z) : null; }
      else if (ny < KILLY) chips.splice(i, 1);
      else { q.x = nx; q.y = ny; q.z = nz; }
    }
  });
  on('reset', () => { iced.length = 0; cold.length = 0; chips.length = 0; gone.length = 0; mist.length = 0; pay = 0; });

  // ================= looks =================
  // A frozen bug is drawn by its own model as ever (pale: js/rig.js); round it here a lump of ice, faceted and see-through, as
  // wide as the bug and longer than it is wide, lying the way it lies; fainter as it thaws. The ice chips are flat shards.
  const LUMP = R.addMesh(MeshKit.flat(MeshKit.ellipsoid(1, 1, 1, { around: 9, along: 5 }))), SHARD = R.addMesh(MeshKit.flat(MeshKit.ellipsoid(1, 0.4, 0.75, { lo: true })));
  const PUFF = R.addMesh(MeshKit.ellipsoid(1, 1, 1, { lo: true }));
  const O = { tex: 4, tint: ICE, lit: null, gloss: 1, glow: false, alpha: 0.5 }, LT = [0, 0, 0], UP = [0, 1, 0], FW = [0, 0, -1];
  on('draw', () => {
    for (const e of iced) {
      if (e.dead || !e.ice) continue;
      const m = mid(e), w = e.r * 1.05 + 0.3, h = e.h * 0.55 + 0.3, l = Math.max(e.r * 1.35, e.h * 0.7) + 0.3;
      if (!R.visible(m[0], m[1], m[2], l + w)) continue;
      const u = e.up || UP; let f = e.fwd;
      if (!f) { FW[0] = Math.sin(e.yaw || 0); FW[1] = 0; FW[2] = -Math.cos(e.yaw || 0); f = FW; }
      const M = M4.frame(R.mat(), m[0], m[1], m[2], f, u, 1);
      for (let r = 0; r < 3; r++) { M[r] *= w; M[4 + r] *= h; M[8 + r] *= l; }
      const L = e.lit || R.lightAt(m[0], m[1], m[2]); for (let i = 0; i < 3; i++) LT[i] = L[i] * 1.3 + 0.18;      // (ice catches what light there is)
      O.lit = LT; O.alpha = 0.5 * (e.ice.t < T.warn ? 0.35 + 0.65 * Math.max(0, e.ice.t) / T.warn : 1);
      R.mesh(LUMP, M, O);
    }
    O.alpha = 0.8;
    for (const q of chips) {
      if (!R.visible(q.x, q.y, q.z, 2, 300)) continue;
      O.lit = q.lit || R.lightAt(q.x, q.y, q.z);
      R.mesh(SHARD, M4.yaw(R.mat(), q.x, q.y, q.z, q.rest ? q.a : q.a + time * 9, q.s * Math.min(1, q.life)), O);
    }
    O.gloss = 0;                                  // the frost puffs: soft, thinning as they grow
    for (const q of mist) {
      const f = q.t / q.life;
      O.tint = q.c; O.lit = q.lit; O.alpha = T.mist[2] * (1 - f) * (1 - f);
      R.mesh(PUFF, M4.yaw(R.mat(), q.x, q.y, q.z, q.t * 3, T.mist[0] + T.mist[1] * q.t), O);
    }
    O.tint = ICE; O.gloss = 1; O.alpha = 0.5;
  });
})();
