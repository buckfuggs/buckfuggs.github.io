// Buck Fuggs — an exterminator seen from outside: the Deathmatch's bots (js/bots.js), MODELS.exterminator. Built as the bugs are
// (js/models-insects.js's HOW TO), but put together by hand: a body that walks on two legs is not what Rig's legs are for.
// 6 tall as he is: work boots, coveralls in the exterminator's own colour (Rusty rust, Mags teal, Nails plum, Grub ochre, Dusty slate, Moss green, Flint red), a hard hat, goggles
// that glow in the dark and a respirator over the face, a sprayer tank on the back, rubbered gauntlets; the weapon in hand is the
// player's own model (window.Gear), the fists bare.
// It reads off the bug (js/bots.js sets them): yaw, pitch (where it looks), moving, ground, cling, creep, speed, ph (its stride),
// weapon (a WEAPONS key; none or 'hands': fists up), flash (just hit), corpse (dead: it falls over backwards and lies there),
// torch (its flashlight on: a lamp at the front of the hard hat, brighter the straighter it points at the eye that sees it; its
// beam on the room is js/render.js's R.lamps).
// The head is its own part from the neck up (above DEFS.exterminator.head): what the Pin Rifle kills outright (js/rifle.js).
(function () {
  'use strict';
  if (typeof R === 'undefined' || !R.addTexture) return;
  const K = MeshKit, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, abs = Math.abs, floor = Math.floor, PI = Math.PI;
  const fr = v => v - floor(v), sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const step = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const O = { tex: 0, tint: null, lit: null, gloss: 0, glow: false, alpha: 1 };

  // ---- the texture: (0,0) coverall cloth, pale (tinted the exterminator's colour); (1,0) rubber; (0,1) the hard hat's shell, pale
  // with a dark ridge down the middle (tinted lighter); (1,1) in four: goggle glass, steel, the tank's hazard yellow, Buck's badge
  const TEX = R.addTexture((u, v, px, py) => {
    const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, grain = R.h2(px, py, 5) - 0.5;
    if (!cx && !cy) {                                                   // cloth: a twill, darker seams every so often
      const tw = fr((x + y) * 40) < 0.5 ? 0.04 : -0.04, seam = abs(fr(x * 3) - 0.5) > 0.48 || abs(fr(y * 4) - 0.5) > 0.48 ? -0.18 : 0;
      const t = 0.82 + tw + seam + grain * 0.08 + (R.fbm(x, y, 4, 4, 61) - 0.5) * 0.12;
      return [t, t, t];
    }
    if (!cy) { const t = 0.16 + grain * 0.06 + (R.fbm(x, y, 6, 6, 63) - 0.5) * 0.06; return [t, t, t * 1.05]; }      // rubber
    if (!cx) {                                                          // the hat: u round it (0.5 the top of the crown)
      const ridge = step(0.06, 0.03, abs(x - 0.5)), t = 0.88 + grain * 0.05 - ridge * 0.5 - step(0.85, 1, y) * 0.1;
      return [t, t, t];
    }
    const a = fr(x * 2), b = fr(y * 2);
    if (y < 0.5 && x < 0.5) { const s = 0.08 + 0.5 * step(0.62, 0.8, a + b * 0.3) * step(0.95, 0.85, a + b * 0.3); return [s * 0.7, s * 0.9 + 0.03, s + 0.06]; }   // glass, a streak of sheen
    if (y < 0.5) { const t = 0.55 + grain * 0.12 + (R.fbm(a, b, 5, 5, 65) - 0.5) * 0.15; return [t, t, t * 1.04]; }                                            // steel
    if (x < 0.5) { const chev = fr(a * 3 + b * 1.5) < 0.5; return chev && b > 0.75 ? [0.1, 0.1, 0.1] : [0.92 + grain * 0.05, 0.72, 0.1]; }                  // the tank
    const r = Math.hypot(a - 0.5, b - 0.5);                                                                                                                  // the badge: a red splat on yellow
    return r < 0.26 + 0.06 * sin(Math.atan2(b - 0.5, a - 0.5) * 7) ? [0.75, 0.1, 0.08] : [0.95, 0.78, 0.12];
  }, 128);
  const clothC = m => K.cell(m, 0, 0, 2), rubberC = m => K.cell(m, 1, 0, 2), hatC = m => K.cell(m, 0, 1, 2);
  const glassC = m => K.cell(m, 2, 2, 4), steelC = m => K.cell(m, 3, 2, 4), tankC = m => K.cell(m, 2, 3, 4), badgeC = m => K.cell(m, 3, 3, 4);

  // ---- the parts. Model space: feet at y 0, facing -z, +x its right. Each limb hangs down -y from its joint at the origin.
  const HIP = [0.4, 3.0, 0], SHOULDER = [0.82, 4.62, 0.02], NECK = 5.02;
  const THIGH_L = 1.45, SHIN_L = 1.3, SOLE = 0.26, UPPER_L = 1.0, FORE_L = 0.78;
  const LEG_L = THIGH_L + SHIN_L + SOLE;                               // 3.01: the hips' height, legs straight
  const TORSO = R.addMesh(clothC(K.scale(K.lathe([[0.56, 2.72], [0.7, 3.0], [0.66, 3.4], [0.72, 3.85], [0.84, 4.3], [0.86, 4.58], [0.68, 4.84], [0.32, 4.98], [0.24, 5.08]], { sides: 12 }), 1, 1, 0.72)));
  const GEAR = R.addMesh(K.join(                                        // (not tinted: the colour is the coveralls' only)
    rubberC(K.scale(K.lathe([[0.7, 3.3], [0.7, 3.5]], { sides: 12, cap: false }), 1, 1, 0.74)),                       // the belt
    steelC(K.move(K.box(0.3, 0.2, 0.08, 0.03), 0, 3.4, -0.52)),                                                       // its buckle
    badgeC(K.uvFlat(K.move(K.box(0.34, 0.34, 0.06, 0.04), -0.36, 4.32, -0.6), 'z')),                                  // Buck's badge on the chest
    K.both(rubberC(K.move(K.ellipsoid(0.34, 0.26, 0.34, { lo: true }), SHOULDER[0], SHOULDER[1] + 0.06, 0))),          // shoulder pads
    tankC(K.move(K.turn(K.capsule(0.4, 1.8, { around: 10 }), 0, PI / 2, 0), 0, 4.0, 0.78)),                           // the sprayer tank
    steelC(K.move(K.lathe([[0.16, 0], [0.16, 0.16], [0.1, 0.22], [0, 0.22]], { sides: 8 }), 0, 4.86, 0.78)),          // its pump cap
    K.both(rubberC(K.tube([[0.42, 4.25, -0.5], [0.52, 4.78, -0.12], [0.46, 4.7, 0.42]], 0.07, { sides: 4, sub: 2 }))),  // the straps
    rubberC(K.tube([[0.12, 3.15, 0.95], [0.5, 2.95, 0.7], [0.82, 3.1, 0.1]], 0.07, { sides: 5, sub: 2 }))));         // the hose, round to the right hip
  const PELVIS = R.addMesh(clothC(K.move(K.ellipsoid(0.66, 0.34, 0.5, { around: 10, along: 5 }), 0, 2.86, 0)));
  const HEAD = R.addMesh(K.join(                                        // from the neck (the origin) up
    clothC(K.lathe([[0.24, -0.08], [0.22, 0.24]], { sides: 8, cap: false })),
    hatC(K.uvFlat(K.move(K.ellipsoid(0.5, 0.46, 0.55, { around: 12, along: 6 }), 0, 0.54, 0.02), 'x')),               // the hard hat's crown
    hatC(K.move(K.ellipsoid(0.6, 0.07, 0.66, { around: 12, along: 4 }), 0, 0.36, -0.02)),                             // its brim
    clothC(K.move(K.ellipsoid(0.4, 0.36, 0.4, { lo: true }), 0, 0.3, 0.04)),                                         // a balaclava under it
    glassC(K.move(K.ellipsoid(0.42, 0.15, 0.2, { around: 10, along: 4 }), 0, 0.42, -0.34)),                         // goggles
    rubberC(K.move(K.lathe([[0.44, 0.32], [0.44, 0.5]], { sides: 12, cap: false }), 0, 0, 0.02)),                    // their strap
    steelC(K.move(K.lathe([[0.1, -0.36], [0.19, -0.24], [0.2, 0]], { axis: 'z', sides: 8 }), 0, 0.15, -0.3)),        // the respirator
    K.both(rubberC(K.move(K.turn(K.lathe([[0.13, -0.06], [0.13, 0.06]], { axis: 'z', sides: 8 }), 0.7, 0, 0), 0.24, 0.12, -0.36)))));      // its filters
  const THIGH = R.addMesh(clothC(K.tube([[0, 0.12, 0], [0, -THIGH_L * 0.5, -0.03], [0, -THIGH_L, 0]], [0.34, 0.32, 0.27], { sides: 8, sub: 2 })));
  const SHIN = R.addMesh(K.join(
    clothC(K.tube([[0, 0.05, 0], [0, -SHIN_L, 0]], [0.27, 0.24], { sides: 8 })),
    rubberC(K.move(K.lathe([[0.27, -0.2], [0.29, 0.12]], { sides: 8, cap: false }), 0, -SHIN_L + 0.05, 0)),           // the boot's top
    rubberC(K.move(K.box(0.5, SOLE + 0.12, 0.86, 0.12), 0, -SHIN_L - SOLE / 2 + 0.06, -0.16))));                       // the boot
  const UPPER = R.addMesh(clothC(K.tube([[0, 0, 0], [0, -UPPER_L, 0]], [0.25, 0.21], { sides: 7 })));
  const FORE = R.addMesh(K.join(
    clothC(K.tube([[0, 0.02, 0], [0, -0.3, 0]], [0.21, 0.21], { sides: 7, caps: 0 })),
    rubberC(K.lathe([[0.2, -0.3], [0.25, -FORE_L + 0.1], [0.22, -FORE_L]], { sides: 8, cap: false })),               // the gauntlet's cuff
    rubberC(K.move(K.ellipsoid(0.2, 0.24, 0.17, { lo: true }), 0, -FORE_L - 0.16, 0))));                              // the fist
  const EYE = [0.16, 0.42, -0.52, 0.07], GLOW = [0.45, 1, 0.85];
  const COLORS = { Rusty: [0.78, 0.36, 0.16], Mags: [0.16, 0.56, 0.56], Nails: [0.5, 0.36, 0.62], Grub: [0.66, 0.54, 0.14], Dusty: [0.44, 0.5, 0.6], Moss: [0.3, 0.52, 0.22], Flint: [0.66, 0.18, 0.24], You: [0.86, 0.86, 0.82] }, PLAIN = [0.6, 0.55, 0.45];
  const ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const CLOTH = [0, 0, 0], HAT = [0, 0, 0], PLAIN_T = [1, 1, 1], GLINT = [1, 0.97, 0.85], LAMP = [1, 0.9, 0.62], LAMP_AT = [0, 0.66, -0.6], at = Rig.at, SHEEN = [0, 0.2, 0.4], HOT = [1.6, 0.6, 0.1];

  // a leg's height from hip to sole with the thigh swung forward by th and the knee bent back by kn
  const legY = (th, kn) => THIGH_L * cos(th) + (SHIN_L + SOLE) * cos(th - kn);

  // how big a point of light at q on the head (matrix H) is drawn: s, but no bigger than the room there is before the wall ahead of it (the way
  // u, towards the eye that sees it): grown with the distance, it stood out of the far side of a thin wall
  function fits(H, q, ux, uy, uz, least, s) {
    if (s <= least) return least;
    const x = H[0] * q[0] + H[4] * q[1] + H[8] * q[2] + H[12], y = H[1] * q[0] + H[5] * q[1] + H[9] * q[2] + H[13], z = H[2] * q[0] + H[6] * q[1] + H[10] * q[2] + H[14], h = raycast(x, y, z, ux, uy, uz, s * 1.2);
    return h ? max(least, min(s, h.t / 1.2)) : s;
  }

  function draw(b) {
    if (!Rig.lod(b, 5, 900)) return;
    const dead = b.corpse !== undefined, k = dead ? sat(b.corpse / 0.45) : 0, end = dead ? b.corpseT - b.corpse : 1;
    const sc = end < 0.4 ? max(0.02, end / 0.4) : 1;
    // the legs: a stride while it walks (ph), tucked in the air, climbing on the gloves, low when crouched; straight once down
    const w = b.moving && b.ground && !b.cling ? min(1.3, (b.speed || 0) / SPEED) : 0, ph = (b.ph || 0) * 2 * PI, T = b.t || 0;
    const th = [0, 0], kn = [0, 0];
    for (let i = 0; i < 2; i++) {
      const a = ph + i * PI;
      if (dead) { th[i] = 0.1 * (i ? 1 : -1) * k; kn[i] = 0.1; }
      else if (b.cling) { th[i] = 0.9 + 0.45 * sin(a); kn[i] = 1.5 + 0.4 * sin(a); }
      else if (!b.ground) { th[i] = i ? 0.35 : 0.8; kn[i] = i ? 0.7 : 1.2; }
      else if (b.creep) { th[i] = 1.15 + 0.3 * sin(a) * min(1, w * 3); kn[i] = 2.1 - 0.15 * sin(a) * min(1, w * 3); }
      else { th[i] = 0.55 * w * sin(a); kn[i] = 0.08 + w * (0.25 + 0.75 * max(0, cos(a - 0.3))); }
    }
    // the hips as high as the longer leg reaches (so the planted foot stays on the floor), the body leaning into a run or a crouch
    const hipY = b.ground && !b.cling && !dead ? max(legY(th[0], kn[0]), legY(th[1], kn[1])) : LEG_L - 0.2;
    const lean = dead ? 0 : b.creep ? 0.45 : 0.12 * w + (b.flash > 0 ? -0.15 : 0);
    // the body: at its feet, turned to its heading; dead, it goes over backwards and lies there
    const BM = at(R.mat(), ID, b.x, b.y + 1.1 * k * sc, b.z, b.yaw || 0, PI / 2 * k, 0, sc);
    const HM0 = at(R.mat(), at(R.mat(), BM, 0, hipY, 0, 0, -lean, 0), 0, -LEG_L, 0, 0, 0, 0);     // everything above the hips: lowered, leant at the hips
    Rig.solid(O, b, TEX);
    const col = COLORS[b.bot && b.bot.name] || PLAIN, flashing = b.flash > (b.corpse || 0);
    for (let i = 0; i < 3; i++) { CLOTH[i] = col[i]; HAT[i] = min(1, col[i] * 1.2 + 0.12); }
    // the timed power-ups (js/powerups.js): in the Tinfoil Suit its coveralls are silver; on Extra Strength it throbs orange;
    // in Cling Wrap it is all but clear, with no eyes, lamp or gun to see (a hit shows it for a moment)
    const wrap = !dead && b.wrap > time; if (wrap) O.alpha = flashing ? 0.6 : 0.13 + 0.05 * sin(T * 5);
    const foil = !dead && b.foil > 0, hot = !dead && b.strong > time ? 0.55 + 0.35 * sin(T * 9) : 0;
    if (foil) for (let i = 0; i < 3; i++) CLOTH[i] = 0.95 + 0.3 * SHEEN[i];
    if (hot) for (let i = 0; i < 3; i++) { CLOTH[i] += (HOT[i] - CLOTH[i]) * hot; HAT[i] += (HOT[i] - HAT[i]) * hot; }
    const tint = c => { if (!flashing) O.tint = c; };
    tint(CLOTH); O.gloss = foil ? 0.95 : 0.15;
    R.mesh(PELVIS, HM0, O);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, TM = at(R.mat(), BM, HIP[0] * s, hipY, HIP[2], 0, th[i], 0);
      R.mesh(THIGH, TM, O);
      R.mesh(SHIN, at(R.mat(), TM, 0, -THIGH_L, 0, 0, -kn[i], 0), O);
    }
    R.mesh(TORSO, HM0, O);
    tint(PLAIN_T); O.gloss = 0.45; R.mesh(GEAR, HM0, O);
    // the head: where it looks (pitch), a little look about while it stands
    const look = dead ? 0 : (b.pitch || 0), idle = b.moving || dead ? 0 : sin(T * 0.7 + (b.bot ? b.bot.name.length : 0)) * 0.25;
    const HM = at(R.mat(), HM0, 0, NECK, 0, idle, clamp(look + lean, -0.7, 0.6), 0);
    tint(HAT); O.gloss = 0.6; R.mesh(HEAD, HM, O);
    // the arms: holding the weapon up and ahead (or fists up), swinging a little with the stride; up the wall while climbing
    const fists = !b.weapon || b.weapon === 'hands', g = !fists && window.Gear && Gear.GUNS[b.weapon];
    tint(CLOTH); O.gloss = foil ? 0.95 : 0.15;
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, a = ph + i * PI;
      let up, inward, fo;                                               // (up: the arm swung forward; inward: across the chest; fo: the elbow)
      if (dead) { up = 0.4 + 0.6 * k; inward = -0.7 * k; fo = 0.3; }
      else if (b.cling) { up = 2.7 + 0.35 * sin(a); inward = -0.1; fo = 0.25; }
      else if (fists) { up = 0.45 + 0.1 * sin(a) * w; inward = 0.25; fo = 1.9; }
      else { up = (i ? 0.75 : 0.5) + look * 0.8 + 0.05 * sin(a) * w; inward = i ? 0.55 : 0.2; fo = i ? 1.05 : 1.25; }
      const UM = at(R.mat(), HM0, SHOULDER[0] * s, SHOULDER[1], SHOULDER[2], -inward * s, up, 0);
      R.mesh(UPPER, UM, O);
      R.mesh(FORE, at(R.mat(), UM, 0, -UPPER_L, 0, 0, fo, 0), O);
    }
    if (!wrap) Rig.eyes(O, b, HM, EYE, GLOW, 60);
    // through the scope (js/bots.js e.scoped): a glint at its right goggle, the brighter the straighter it looks at the eye
    // that sees it, and seen from across the room (Greg 12-19: a sniper that holds still is fair; this tells him one is on him)
    if (b.scoped && !dead) {
      const E = R.cam.E, cp = cos(b.aimPitch || 0), fx = sin(b.aimYaw || 0) * cp, fy = sin(b.aimPitch || 0), fz = -cos(b.aimYaw || 0) * cp;
      const dx = E[0] - b.x, dy = E[1] - (b.y + 5), dz = E[2] - b.z, dl = Math.hypot(dx, dy, dz) || 1, f = (fx * dx + fy * dy + fz * dz) / dl;
      if (f > 0.7) {
        O.tex = 4; O.tint = GLINT; O.glow = true; O.alpha = min(1, (f - 0.7) / 0.25) * (0.75 + 0.25 * sin(T * 25));
        R.mesh(Rig.SPARK, at(R.mat(), HM, EYE[0], EYE[1], EYE[2] - 0.12, 0, 0, 0, fits(HM, EYE, dx / dl, dy / dl, dz / dl, 0.3, dl * 0.006)), O);      // (the size grows with the distance: a few pixels across from anywhere)
      }
    }
    // its flashlight on (js/bots.js e.torch): the lamp on the hat's front, a dim warm dot from the side, a blaze straight on, seen
    // from across the room as the glint is (Greg 12-20: their flashlights, so he can see them coming)
    if (b.torch && !dead && !wrap) {
      const E = R.cam.E, cp = cos(b.aimPitch || 0), fx = sin(b.aimYaw || 0) * cp, fy = sin(b.aimPitch || 0), fz = -cos(b.aimYaw || 0) * cp;
      const dx = E[0] - b.x, dy = E[1] - (b.y + 6), dz = E[2] - b.z, dl = Math.hypot(dx, dy, dz) || 1, f = (fx * dx + fy * dy + fz * dz) / dl;
      if (f > -0.2) {
        const k = step(-0.2, 0.9, f);
        O.tex = 4; O.tint = LAMP; O.glow = true; O.alpha = 0.35 + 0.65 * k;
        R.mesh(Rig.SPARK, at(R.mat(), HM, LAMP_AT[0], LAMP_AT[1], LAMP_AT[2], 0, 0, 0, fits(HM, LAMP_AT, dx / dl, dy / dl, dz / dl, 0.22, dl * (0.002 + 0.006 * k))), O);
      }
    }
    // the weapon: the player's own model, held at the chest, pointing where it looks
    if (g && !dead && !b.cling && !wrap) {
      Gear.world(b.x, b.y + 4, b.z); Gear.G.k = 0; Gear.G.fire = false; Gear.G.t = T;
      g.draw(at(R.mat(), HM0, 0.34, 3.95, -1.0, 0, look, 0, g.size * 0.65));
    }
  }
  MODELS.exterminator = { corpse: 2.5, draw };
  window.BuckModel = { HEAD_Y: NECK, COLORS };
})();
