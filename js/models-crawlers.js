// Tiny Bug Hunter — how the crawlers and the big ones look: the wolf spider (and the Mother, one of js/prowler.js's big ones: the
// same spider 2.4 times as big, greyer, her eyes shining), the black widow, the house centipede (and the Long One, another: the
// same centipede, 2.6 times as big and darker), the roach queen and the egg sac. Meshes built with MeshKit, walked by Rig, drawn with R.mesh: js/models-insects.js has the
// worked example (the roach) and the steps of making a model; this file follows them.
//
// Beyond what the Rig reads from a bug, these models read:
//   spider      cd (its brain's seconds until it may leap again: in the last half second it rears), vy (rising or falling in the air)
//   widow       thread [x, y, z]: where her thread is fixed. She then hangs head down from her own place (x, y, z).
//   centipede   emerging (when first drawn: its body still lies down the hole it is coming out of)
//   queen       awake (or moving, or its sandbox brain's own awake)
// and they keep what needs a memory in bug.anim: smoothed poses, the centipede's trail and feet, the queen's footing.
(function () {
  'use strict';
  const K = MeshKit, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, atan2 = Math.atan2, hypot = Math.hypot, floor = Math.floor, sqrt = Math.sqrt, exp = Math.exp, PI = Math.PI;
  const fr = v => v - floor(v), sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const step = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };       // 0 at a, 1 at b, eased
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const ramp = (cols, t) => { const k = sat(t) * (cols.length - 1), i = min(cols.length - 2, floor(k)); return mix(cols[i], cols[i + 1], k - i); };
  const rnd = k => fr(sin(k * 12.9898) * 43758.5453);                                                // the same "random" number for the same k
  // the one bag of options handed to R.mesh, a leg's three joints (hip, knee, foot), and room for a few points
  const O = { tex: 0, tint: null, lit: null, gloss: 0, glow: false, alpha: 1 }, J = new Float32Array(9), S = new Float32Array(12), M0 = new Float32Array(16);

  // The knee of a leg from a hip to a foot with bones a and c long, bent towards (px, py, pz); the foot is pulled back
  // within reach if need be. Fills J (hip, knee, foot) for Rig.bone, as Rig.leg does for a leg the Rig poses itself.
  function ik(ax, ay, az, bx, by, bz, a, c, px, py, pz) {
    let dx = bx - ax, dy = by - ay, dz = bz - az, d = sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1e-6) { dx = 0; dy = -1; dz = 0; d = 0; } else { dx /= d; dy /= d; dz /= d; }
    const L = (a + c) * 0.999, lo = abs(a - c) + (a + c) * 0.02;
    d = d > L ? L : d < lo ? lo : d;
    const t = px * dx + py * dy + pz * dz;
    px -= dx * t; py -= dy * t; pz -= dz * t;
    let l = sqrt(px * px + py * py + pz * pz);
    if (l < 1e-5) { px = dy; py = -dx; pz = 0; l = sqrt(px * px + py * py); if (l < 1e-5) { px = 1; l = 1; } }      // bent along the leg itself: any side will do
    const al = (a * a - c * c + d * d) / (2 * d), h = sqrt(max(0, a * a - al * al)) / l;
    J[0] = ax; J[1] = ay; J[2] = az; J[3] = ax + dx * al + px * h; J[4] = ay + dy * al + py * h; J[5] = az + dz * al + pz * h; J[6] = ax + dx * d; J[7] = ay + dy * d; J[8] = az + dz * d;
    return J;
  }
  // a foot piece at the end of the shin of leg P, pointing away from the hip: flat on the surface the body M stands on
  // (flat 1), or carried in line with the leg (flat 0)
  function toe(out, M, P, side, w, flat) {
    const ux = M[4], uy = M[5], uz = M[6];
    let dx = P[6] - P[0], dy = P[7] - P[1], dz = P[8] - P[2];
    const d = (dx * ux + dy * uy + dz * uz) * flat / (ux * ux + uy * uy + uz * uz);
    dx -= ux * d; dy -= uy * d; dz -= uz * d;
    return Rig.aim(out, P[6], P[7], P[8], dx, dy, dz, ux, uy, uz, side < 0 ? -w : w, w, w);
  }
  // turn a matrix about the point (x, y, z) of its own space, in place
  function pivot(M, x, y, z, yaw, pitch, roll) {
    Rig.at(M, M, x, y, z, yaw, pitch, roll);
    M[12] -= M[0] * x + M[4] * y + M[8] * z; M[13] -= M[1] * x + M[5] * y + M[9] * z; M[14] -= M[2] * x + M[6] * y + M[10] * z;
    return M;
  }
  // the point (x, y, z) of the world, which was fixed to a body when its matrix was A, now that its matrix is B
  function carry(out, o, A, B, x, y, z) {
    const qx = x - A[12], qy = y - A[13], qz = z - A[14], k = 1 / (A[0] * A[0] + A[1] * A[1] + A[2] * A[2]);
    return Rig.pt(out, o, B, (qx * A[0] + qy * A[1] + qz * A[2]) * k, (qx * A[4] + qy * A[5] + qz * A[6]) * k, (qx * A[8] + qy * A[9] + qz * A[10]) * k);
  }
  // Rig.update for a bug that is drawn somewhere other than where its brain has it (hanging under its thread; standing
  // on the ground under where it hovers): at (x, y, z), its back towards up, its nose towards fwd, on its feet or not.
  function held(b, spec, scale, x, y, z, up, fwd, ground) {
    const x0 = b.x, y0 = b.y, z0 = b.z, u0 = b.up, f0 = b.fwd, g0 = b.ground;
    b.x = x; b.y = y; b.z = z; b.up = up; b.fwd = fwd; b.ground = ground;
    try { return Rig.update(b, spec, scale); } finally { b.x = x0; b.y = y0; b.z = z0; b.up = u0; b.fwd = f0; b.ground = g0; }
  }
  // a strand of silk from one point to another: mesh runs from the origin to z = -1, and is w times as thick as built
  function strand(mesh, x0, y0, z0, x1, y1, z1, w) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    R.mesh(mesh, Rig.aim(R.mat(), x0, y0, z0, dx, dy, dz, 0, 1, 0, w, w, sqrt(dx * dx + dy * dy + dz * dz)), O);
  }
  // short hairs standing on a mesh, one on every nth triangle, about len long, leaning the way of lean [x, y, z],
  // where keep(point, normal) allows
  function bristles(m, nth, len, r, lean, keep) {
    const out = [];
    for (let i = 0, k = 0; i < m.length; i += 24 * nth, k++) {
      const p = [m[i], m[i + 1], m[i + 2]], n = [m[i + 3], m[i + 4], m[i + 5]], l = len * (0.55 + 0.9 * rnd(k + m.length));
      if (!keep || keep(p, n)) out.push(K.spike(p, [p[0] + (n[0] + lean[0]) * l, p[1] + (n[1] + lean[1]) * l, p[2] + (n[2] + lean[2]) * l], r));
    }
    return out;
  }
  // Eyes that shine back out of the dark, however many: mesh holds the points of light round (x, y, z) of M. Like
  // Rig.eyes they are drawn only alive and in low light, and bigger when further off than grow, so they show first; but the
  // whole cluster grows, spacing and all, so at most CLUSTER times (more and they float off the face).
  const CLUSTER = 1.8;
  function shine(b, mesh, M, x, y, z, color, grow, dim, least) {
    const k = max(Rig.glint(b), least || 0) * dim;                   // (least: they shine that much even in light)
    if (!(k > 0.01) || b.corpse !== undefined) return;
    O.tex = 4; O.tint = color; O.glow = true; O.alpha = min(1, k);    // (texture 4 is the renderer's plain white)
    R.mesh(mesh, Rig.at(R.mat(), M, x, y, z, 0, 0, 0, Rig.eyeGrow(grow, CLUSTER)), O);
  }

  // ================= the wolf spider: body 9.5 long, 15 across the legs, knees at 5 =================
  {
    const DARK = [0.055, 0.045, 0.04], BROWN = [0.24, 0.17, 0.11], GREY = [0.45, 0.40, 0.33], PALE = [0.72, 0.66, 0.54], RUST = [0.5, 0.2, 0.05], FUR = [DARK, BROWN, GREY, PALE];
    // The texture: (0,0) the front body's back, (1,0) the hind body, (0,1) legs, and (1,1) cut in four: the jaws' rusty
    // fur, an eye, a fang, the pale underside.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, grain = R.h2(px, py, 71) - 0.5, side = abs(x - 0.5) * 2;
      const hair = R.fbm(x, y, 40, 5, 73, 3) - 0.5;                                    // fine streaks running front to back
      if (!cx && !cy) {                                          // front body: a pale band down the middle, a pale band above the legs cut by dark rays
        const wide = 0.1 + 0.09 * sin(y * PI), band = step(wide + 0.05, wide - 0.02, side + hair * 0.1), ray = abs(fr(atan2(side, y - 0.62) * 2.2) - 0.5) < 0.17 ? 0.25 : 1;
        const rim = step(0.46, 0.56, side) * step(0.8, 0.7, side) * ray;
        let t = 0.26 + hair * 0.5 + grain * 0.12 + band * 0.5 + rim * 0.42 - step(0.24, 0.08, y) * 0.16;
        if (side > 0.84) t = 0.2 + hair * 0.3;
        return ramp(FUR, t);
      }
      if (!cy) {                                                 // hind body: a dark spear edged with pale down the front of the back, dark chevrons behind it
        const hw = 0.12 * sat(1 - ((y - 0.27) / 0.25) ** 2), hd = side - hw, cv = fr((y + side * 0.34) * 7.5);
        let t = 0.4 + (R.fbm(x, y, 5, 5, 75) - 0.5) * 0.55 + hair * 0.6 + grain * 0.12;
        if (y > 0.03 && y < 0.52) t += hd < 0 ? -0.3 : hd < 0.06 ? 0.34 : 0;
        if (y > 0.5 && side < 0.5) t += cv < 0.3 ? -0.24 : cv > 0.78 && side > 0.18 && side < 0.4 ? 0.3 : 0;
        return ramp(FUR, t + step(0.72, 0.95, side) * 0.22);
      }
      if (!cx) return ramp(FUR, 0.42 + (R.fbm(x, y, 24, 3, 79, 3) - 0.5) * 0.7 + grain * 0.14 - (fr(y * 3 + 0.12) < 0.3 ? 0.2 : 0) - (y < 0.05 || y > 0.95 ? 0.22 : 0));      // legs: hairy, with darker rings
      const a = fr(x * 2), c = fr(y * 2);
      if (y < 0.5 && x < 0.5) return mix(DARK, RUST, sat(0.1 + R.fbm(a, c, 30, 4, 77, 3) * 1.5 - c * 0.3 + grain * 0.2));      // jaws: rust-red fur on black
      if (y < 0.5) return [0.02, 0.02, 0.03];                                                                                // eye
      if (x < 0.5) return mix([0.4, 0.09, 0.03], [0.03, 0.015, 0.015], sat(c * 1.4));                                       // fang: dark red to a black point
      return ramp(FUR, 0.5 + hair * 0.5 + grain * 0.1);                                                                      // underside
    }, 256);
    const carC = m => K.cell(m, 0, 0, 2), abdC = m => K.cell(m, 1, 0, 2), legC = m => K.cell(m, 0, 1, 2), jawC = m => K.cell(m, 2, 2, 4), eyeC = m => K.cell(m, 3, 2, 4), fangC = m => K.cell(m, 2, 3, 4), belC = m => K.cell(m, 3, 3, 4);

    // the legs of the right side, front to back: hip, resting foot (the end of the shin), thigh, shin, foot piece, thickness
    const LEG = [
      { hip: [1.15, 1.9, -3.15], foot: [3.3, 0.08, -6.9], a: 3.3, b: 3.9, toe: 1.5, w: 1 },
      { hip: [1.5, 1.9, -2.4], foot: [5.8, 0.08, -4.0], a: 3.2, b: 3.8, toe: 1.4, w: 0.95 },
      { hip: [1.5, 1.9, -1.55], foot: [5.9, 0.08, 0.7], a: 3.1, b: 3.7, toe: 1.4, w: 0.9 },
      { hip: [1.2, 1.9, -0.75], foot: [4.2, 0.08, 5.5], a: 4.4, b: 5.2, toe: 1.7, w: 1.05 }];
    const KNEE = [1, 0.35], BACK = 3.9, WAIST = [0, 2.08, -0.2];
    const LEGS = Rig.legs(LEG, { step: 3.4, lift: 1.1, bob: 0.1, sway: 0.025, back: BACK, flinch: 0.6, knee: KNEE, air: [0.5, 0.3], curl: [0.4, 0.3, 0.22] });

    // ---- the front body: high in front where the eyes sit, widest between the second and third legs ----
    const car = [[-4.5, 0, 0, 0, 2.45], [-4.42, 0.72, 0.62, 0.5, 2.5], [-3.9, 1.0, 0.92, 0.62, 2.55], [-3.1, 1.3, 1.0, 0.7, 2.5], [-2.0, 1.75, 0.95, 0.75, 2.35], [-1.0, 1.6, 0.75, 0.7, 2.2], [-0.35, 0.95, 0.5, 0.5, 2.1], [-0.1, 0, 0, 0, 2.05]];
    const front = lo => {
      const shell = carC(K.loft(car, lo ? { lo } : { around: 12 }));
      return K.join(shell, lo ? [] : [jawC(K.join(bristles(shell, 5, 0.3, 0.035, [0, 0.2, 0.7], (p, n) => n[1] > 0.1))),
        LEG.map(l => K.both(belC(K.move(K.ellipsoid(0.42, 0.36, 0.4, { lo: true }), l.hip[0] - 0.15, l.hip[1] - 0.05, l.hip[2]))))]);      // hair on its back, and the hip joints
    };
    // eight eyes: four small in a row low on the face, two big above them looking ahead, two more set back on top
    const EYES = [[0.16, 2.33, -4.47, 0.12], [0.47, 2.36, -4.4, 0.12], [0.34, 2.82, -4.36, 0.31], [0.64, 3.22, -3.72, 0.2]];
    const eyes = K.both(K.join(EYES.map(e => eyeC(K.move(K.ellipsoid(e[3], e[3], e[3] * 0.8, e[3] > 0.15 ? { around: 8, along: 5 } : { lo: true }), e[0], e[1], e[2])))));
    const EYE_AT = [0, 2.8, -4.4], GLOW = [0.75, 1, 0.82];
    const glints = K.both(K.join(EYES.map(e => K.move(K.ellipsoid(e[3] * 0.62, e[3] * 0.62, e[3] * 0.3, { lo: true }), e[0] - EYE_AT[0], e[1] - EYE_AT[1], e[2] - e[3] * 0.62 - EYE_AT[2]))));
    // the hind body, built round the waist it hangs from: egg-shaped, bristling, two spinnerets at the tip
    const abd = [[0, 0, 0, 0, 0], [0.25, 0.8, 0.75, 0.6, 0.1], [1.1, 1.6, 1.4, 1.05, 0.3], [2.5, 1.95, 1.6, 1.3, 0.38], [3.8, 1.7, 1.4, 1.2, 0.3], [4.7, 1.0, 0.85, 0.8, 0.12], [5.15, 0, 0, 0, 0.05]];
    const hind = lo => {
      const shell = abdC(K.loft(abd, lo ? { lo } : { around: 12 }));
      return K.join(shell, lo ? [] : [legC(K.join(bristles(shell, 3, 0.42, 0.04, [0, 0.1, 0.8], (p, n) => n[1] > -0.3 && p[2] > 0.5))),
        K.both(legC(K.tube([[0.22, -0.15, 4.9], [0.3, -0.3, 5.5]], [0.14, 0.05], { sides: 4 })))]);
    };
    // a jaw for the right side, hanging from the face (its root at the origin), and the fang that folds across under it
    const JAW_AT = [0.38, 1.98, -4.2], FANG_AT = [0.02, -1.22, -0.3];
    const jaw = jawC(K.tube([[0, 0.1, 0.05], [0.04, -0.65, -0.3], [0.02, -1.25, -0.28]], [0.33, 0.36, 0.2], { sides: 6, sub: 2 }));
    const fang = fangC(K.tube([[0, 0, 0], [-0.24, -0.16, -0.04], [-0.52, -0.06, -0.06]], [0.15, 0.1, 0], { sides: 5, sub: 2, caps: 0 }));
    // a feeler-leg (palp) in one piece for the right side: root, elbow and tip as modelled, in the front body's space
    const P0 = [0.72, 2.05, -4.05], P1 = [1.0, 2.5, -4.75], P2 = [0.7, 1.45, -5.45];
    const palp = legC(K.join(K.tube([P0, P1], [0.17, 0.15], { sides: 5 }), K.tube([P1, P2], [0.15, 0.2], { sides: 5 })));
    // bones: a thigh thickest in the middle, a shin with a knee-cap and spines, a foot piece with two claws
    const thigh = (l, lo) => {
      const parts = [K.tube([[0, 0, 0.12], [0, 0.2 * l.w, -l.a * 0.5], [0, 0, -l.a]], [0.3 * l.w, 0.4 * l.w, 0.27 * l.w], { sides: lo ? 4 : 6, sub: lo ? 1 : 2 })];
      if (!lo) for (let i = 1; i <= 6; i++) { const z = -l.a * (0.08 + i * 0.14), s = i & 1 ? 1 : -1; parts.push(K.spike([0.1 * s, 0.25 * l.w, z], [0.3 * s, 0.75 * l.w, z - 0.45], 0.05), K.spike([0.28 * s * l.w, 0, z + 0.2], [0.7 * s * l.w, -0.05, z - 0.25], 0.045)); }
      return legC(K.join(parts));
    };
    const shin = (l, lo) => {
      const parts = [K.tube([[0, 0, 0.1], [0, 0.17, -l.b * 0.3], [0, 0.1, -l.b * 0.65], [0, 0, -l.b]], [0.3 * l.w, 0.25 * l.w, 0.19 * l.w, 0.12 * l.w], { sides: lo ? 4 : 6, sub: lo ? 1 : 2 })];
      if (!lo) for (let i = 1; i <= 7; i++) { const z = -l.b * (0.04 + i * 0.125), s = i & 1 ? 1 : -1; parts.push(K.spike([0.08 * s, 0.2 * l.w, z], [0.26 * s, 0.7 * l.w, z - 0.5], 0.045), K.spike([0.2 * s * l.w, -0.05, z + 0.15], [0.62 * s * l.w, -0.2, z - 0.35], 0.04)); }
      return legC(K.join(parts));
    };
    const foot = l => legC(K.join(K.tube([[0, 0, 0.05], [0, -0.03, -l.toe * 0.5], [0, -0.06, -l.toe]], [0.12 * l.w, 0.1 * l.w, 0.06], { sides: 4, caps: [0, 2] }),
      K.spike([0.02, -0.06, -l.toe], [0.13, -0.14, -l.toe - 0.22], 0.035), K.spike([-0.02, -0.06, -l.toe], [-0.13, -0.14, -l.toe - 0.22], 0.035)));

    const FRONT = R.addMesh(front(false)), EYEBALLS = R.addMesh(eyes), GLINTS = R.addMesh(glints), HIND = R.addMesh(hind(false)), JAW = R.addMesh(jaw), FANG = R.addMesh(fang);
    const PALP = R.addMesh(K.skew(palp, P0, P1, P2));
    const THIGH = LEG.map(l => R.addMesh(thigh(l))), SHIN = LEG.map(l => R.addMesh(shin(l))), TOE = LEG.map(l => R.addMesh(foot(l)));
    // the far-away version: one coarse mesh, legs and all, in two poses that are swapped to make it scuttle
    const FAR = [0, 1].map(k => R.addMesh(K.join(front(true), K.move(hind(true), WAIST[0], WAIST[1], WAIST[2]), K.both(eyeC(K.move(K.ellipsoid(0.3, 0.3, 0.25, { lo: true }), 0.34, 2.82, -4.36))),
      LEG.map((l, i) => [1, -1].map(s => {
        const hip = [l.hip[0] * s, l.hip[1], l.hip[2]], ft = [l.foot[0] * s, 0.08, l.foot[2] + ((i + (s < 0) + k) & 1 ? 1 : -1)], out = hypot(ft[0] - hip[0], ft[2] - hip[2]);
        return legC(K.tube([hip, Rig.knee(hip, ft, l.a, l.b, s, KNEE), ft, [ft[0] + (ft[0] - hip[0]) / out * l.toe, 0.04, ft[2] + (ft[2] - hip[2]) / out * l.toe]], [0.34 * l.w, 0.3 * l.w, 0.14, 0.05], { sides: 3, caps: 0 }));
      })))));
    // where the lifted front legs are held when it rears (right side, in the body's space), and where the feet reach as it comes down from a leap
    const REAR = [[2.5, 5.3, -6.3], [4.9, 3.7, -5.2]];

    // make(Z, look): the spider at Z times the size (its reach and the distances it reacts at too); look (null for the wolf spider)
    // its own colours: look.tint over the texture (not while it flashes, hit), look.glow its eyes, look.shine how much they
    // shine even in light. The Mother (js/prowler.js's big one) is this spider at 2.4 times.
    const make = (Z, look) => {
    const paint = (b, shade) => { Rig.solid(O, b, TEX, shade); if (look && !(b.flash > (b.corpse || 0))) O.tint = look.tint; };
    const GL = look ? look.glow : GLOW, LEAST = look ? look.shine : 0;
    return {
      corpse: look ? look.corpse : 7,
      draw(b) {
        const lod = Rig.lod(b, 16 * Z, 250 * Z);
        if (!lod) return;
        if (lod === 1) {
          const M = Rig.place(R.mat(), b, BACK, Z);
          paint(b); O.gloss = 0.25;
          R.mesh(FAR[b.corpse === undefined && b.moving && (b.t * 9 & 1) ? 1 : 0], M, O);
          shine(b, GLINTS, M, EYE_AT[0], EYE_AT[1], EYE_AT[2], GL, 40, 1, LEAST);
          return;
        }
        const left = b.corpseT - b.corpse, rg = Rig.update(b, LEGS, Z * (left < 0.4 ? max(0.02, left / 0.4) : 1)), M = rg.M, T = rg.T, s = rg.s, live = 1 - rg.curl, air = rg.mode === 1;
        const A = b.anim || (b.anim = { rear: 0, pitch: 0 }), ease = 1 - exp(-rg.dt * 11);
        // It rears before it leaps: in the last half second before its brain lets it, while it faces you within reach.
        // In the air its nose follows its flight, up and then down.
        const toYou = atan2(rg.tx, -rg.tz), near = step(115 * Z, 80 * Z, rg.td) * live, vy = b.vy || 0;
        A.rear += ((rg.mode || !(b.cd < 0.5) ? 0 : sat((0.5 - b.cd) / 0.22) * near * step(1, 0.5, abs(toYou))) - A.rear) * ease;
        A.pitch += ((air ? max(-0.45, min(0.5, vy / 130)) : A.rear * 0.4) - A.pitch) * ease;
        const rear = A.rear, breath = sin(T * 2.3);
        M0.set(M);
        pivot(M, 0, 1.2, -0.6, 0, A.pitch * live, 0);
        const lift = (breath * 0.05 - rear * 0.25) * live * s;      // (as it rears it sinks on its hind legs)
        M[12] += M[4] * lift; M[13] += M[5] * lift; M[14] += M[6] * lift;

        paint(b, 0.9 + rg.seed * 0.2); O.gloss = 0.22;
        R.mesh(FRONT, M, O);
        O.gloss = 1; R.mesh(EYEBALLS, M, O);
        // the hind body rises and falls as it breathes, lifts when it rears, and hangs behind in the air
        O.gloss = 0.18;
        R.mesh(HIND, Rig.at(R.mat(), M, WAIST[0], WAIST[1], WAIST[2], sin(T * 0.7) * 0.04 * live, (breath * 0.035 - A.pitch * 0.75) * live - rg.curl * 0.25, 0), O);
        // jaws: they work slowly all the time; rearing (and dying) they spread and the fangs swing out
        const bare = max(rear, step(30 * Z, 14 * Z, rg.td) * live, rg.curl * 0.7), chew = (0.5 + 0.5 * sin(T * 3.1)) * 0.1 * live;
        for (let sd = -1; sd <= 1; sd += 2) {
          const JM = Rig.at(R.mat(), M, sd * JAW_AT[0], JAW_AT[1], JAW_AT[2], sd * (chew + bare * 0.3), bare * 0.55, 0);
          const FM = Rig.at(R.mat(), JM, sd * FANG_AT[0], FANG_AT[1], FANG_AT[2], 0, 0, -sd * (0.15 + bare * 1.25 + chew));
          if (sd < 0) { Rig.mirror(JM); Rig.mirror(FM); }
          O.gloss = 0.3; R.mesh(JAW, JM, O);
          O.gloss = 1; R.mesh(FANG, FM, O);
        }
        // the feeler-legs drum, one after the other; rearing, they are thrown up
        O.gloss = 0.22;
        for (let sd = -1; sd <= 1; sd += 2) {
          const dr = max(0, sin(T * 9 + (sd > 0 ? 0 : PI))) * (0.4 + 0.6 * step(0.3, 0.7, sin(T * 0.6 + rg.seed * 6))) * live;
          Rig.pt(S, 0, M, sd * P0[0], P0[1], P0[2]);
          Rig.pt(S, 3, M, sd * (P1[0] + rear * 0.3), P1[1] + rear * 0.7 - rg.curl * 0.4, P1[2] + rear * 0.2);
          Rig.pt(S, 6, M, sd * (P2[0] + rear * 0.5 - rg.curl * 0.3), P2[1] + dr * 0.45 + rear * 1.9 - rg.curl * 0.2, P2[2] + rg.curl * 0.6);
          R.mesh(PALP, Rig.elbow(R.mat(), S, sd, s), O);
        }

        // Legs. The Rig walks all eight; on top of that the front two pairs are lifted and spread when it rears, one front
        // foot taps the ground now and then while it stands, and coming down from a leap all eight reach out for the ground.
        const land = air ? step(5, -45, vy) : 0, tapT = fr(T * 0.23 + rg.seed * 7), tapLeg = rg.seed < 0.5 ? 0 : 1;
        const tap = !rg.mode && rg.walk < 0.1 && rear < 0.05 && tapT < 0.16 ? sin(tapT / 0.16 * PI) * (0.6 + 0.4 * sin(T * 26)) * live : 0;
        for (let i = 0; i < 8; i++) {
          const k = i >> 1, sd = LEGS.side[i], l = LEG[k], up = k < 2 ? rear * (k ? 0.8 : 1) : 0, tp = i === tapLeg ? tap : 0;
          let P = Rig.leg(rg, i), flat = rg.mode ? 0.3 : 1;
          if (air || up > 0.01 || tp) {
            let fx = P[6], fy = P[7], fz = P[8], w = up;
            if (air) {              // (the Rig put the feet where the body was before it was tipped)
              carry(S, 0, M0, M, fx, fy, fz); fx = S[0]; fy = S[1]; fz = S[2];
              Rig.pt(S, 0, M, l.foot[0] * sd * 1.2, -0.5, l.foot[2] * 1.15 - 0.6); w = land; flat = 0.3 + 0.5 * land;
            } else if (tp) { S[0] = fx + M[4] * 1.3; S[1] = fy + M[5] * 1.3; S[2] = fz + M[6] * 1.3; w = tp; flat = 1 - tp * 0.5; }
            else { const q = REAR[k], wv = sin(T * 5 + i * 2) * 0.35; Rig.pt(S, 0, M, sd * (q[0] + wv * 0.4), q[1] + wv, q[2]); flat = 1 - up; }
            fx += (S[0] - fx) * w; fy += (S[1] - fy) * w; fz += (S[2] - fz) * w;
            P = ik(P[0], P[1], P[2], fx, fy, fz, l.a * s, l.b * s, M[4] + M[0] * sd * 0.35, M[5] + M[1] * sd * 0.35, M[6] + M[2] * sd * 0.35);
          }
          O.gloss = 0.3;
          R.mesh(THIGH[k], Rig.bone(R.mat(), P, 0, sd, s), O); R.mesh(SHIN[k], Rig.bone(R.mat(), P, 1, sd, s), O); R.mesh(TOE[k], toe(R.mat(), M, P, sd, s, flat), O);
        }
        shine(b, GLINTS, M, EYE_AT[0], EYE_AT[1], EYE_AT[2], GL, 40, 0.45 + 0.55 * step(1.6, 0.5, abs(toYou)), LEAST);
      }
    };
    };
    MODELS.spider = make(1, null);
    MODELS.mother = make(2.4, { corpse: 120, tint: [0.78, 0.7, 0.66], glow: [0.6, 1, 0.55], shine: 0.35 });
    MODELS.spiderling = make(0.4, { corpse: 4, tint: [0.5, 0.48, 0.5], glow: [1, 0.35, 0.25], shine: 0 });      // the Widow's young (js/matriarch.js)
  }

  // ================= the black widow: body 8 long, 13 across the legs, the globe of her hind body 5 across =================
  {
    const BLACK = [0.014, 0.014, 0.018], SHEEN = [0.07, 0.08, 0.11], RED = [0.92, 0.07, 0.02], JOINT = [0.1, 0.025, 0.015];
    // The texture: (0,0) the globe of the hind body, with the hourglass under it (at the picture's left and right edges,
    // which meet under the belly), a red spot over the spinnerets and three smaller ones down the back; (1,0) the front
    // body; (0,1) legs; (1,1) silk above, eyes below.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = (u * 2 - cx - 0.04) / 0.92, y = (v * 2 - cy - 0.04) / 0.92, side = abs(x - 0.5) * 2;      // (x, y: the mesh's own spots, before MeshKit.cell squeezed them into the square)
      const base = mix(BLACK, SHEEN, sat(R.fbm(u * 2 - cx, v * 2 - cy, 5, 3, 31) * 1.4 - 0.45));
      if (!cx && !cy) {
        const d = abs(y - 0.5);
        let red = (d < 0.2 && 1 - side < 0.016 + d * 0.7) || hypot(side * 7.8, (y - 0.87) * 5.4) < 0.55;
        for (let k = 0; k < 3; k++) red = red || hypot(side * 7.8, (y - 0.3 - k * 0.17) * 5.4) < 0.36 - k * 0.04;
        return red ? mix(RED, [1, 0.32, 0.04], R.h2(px, py, 5) * 0.35) : base;
      }
      if (!cy) return base;
      if (!cx) return y < 0.07 || y > 0.93 ? JOINT : base;
      return v < 0.75 ? [0.86, 0.88, 0.93] : [0.02, 0.02, 0.025];
    }, 256);
    const abC = m => K.cell(m, 0, 0, 2), blC = m => K.cell(m, 1, 0, 2), lgC = m => K.cell(m, 0, 1, 2), skC = m => K.cell(m, 2, 2, 4), eyC = m => K.cell(m, 2, 3, 4);

    // the legs of the right side, front to back: the first pair is the longest, the third the shortest
    const LEG = [
      { hip: [0.75, 2.5, -2.9], foot: [3.0, 0.06, -7.4], a: 5.0, b: 5.5, toe: 2.2, w: 1 },
      { hip: [0.9, 2.5, -2.35], foot: [5.7, 0.06, -3.6], a: 4.2, b: 4.6, toe: 1.8, w: 0.9 },
      { hip: [0.9, 2.5, -1.8], foot: [5.2, 0.06, 0.8], a: 3.4, b: 3.7, toe: 1.5, w: 0.85 },
      { hip: [0.75, 2.5, -1.3], foot: [3.6, 0.06, 5.6], a: 4.8, b: 5.3, toe: 2.0, w: 0.95 }];
    const KNEE = [1, 0.3], BACK = 5.8, WAIST = [0, 2.7, -0.85], SPIN = [0, -0.5, 5.4], HOLD = [0, 2.2, 4.55];      // the spinnerets: in the hind body's space, and in the whole body's
    const LEGS = Rig.legs(LEG, { step: 3.8, lift: 1.4, bob: 0.08, sway: 0.02, back: BACK, flinch: 0.5, knee: KNEE, air: [0.7, 0.45], curl: [0.5, 0.3, 0.2] });

    // eight small eyes in two rows of four
    const EYES = [[0.12, 3.0, -3.27], [0.38, 2.95, -3.2], [0.14, 3.13, -3.0], [0.45, 3.05, -2.93]], EYE_AT = [0, 3.05, -3.2], GLOW = [1, 0.5, 0.4];
    const front = lo => K.join(blC(K.loft([[-3.4, 0, 0, 0, 2.45], [-3.3, 0.5, 0.4, 0.38, 2.5], [-2.7, 0.85, 0.6, 0.5, 2.55], [-1.9, 1.0, 0.65, 0.55, 2.6], [-1.15, 0.7, 0.5, 0.45, 2.65], [-0.75, 0.25, 0.25, 0.25, 2.7]], lo ? { lo } : { around: 10 })),
      lo ? [] : [LEG.map(l => K.both(blC(K.move(K.ellipsoid(0.3, 0.28, 0.3, { lo: true }), l.hip[0] - 0.1, l.hip[1] - 0.05, l.hip[2])))),
        K.both(K.join(EYES.map(e => eyC(K.move(K.ellipsoid(0.075, 0.075, 0.075, { lo: true }), e[0], e[1], e[2]))))),
        K.both(blC(K.tube([[0.25, 2.3, -3.25], [0.28, 1.75, -3.5], [0.2, 1.5, -3.4]], [0.2, 0.2, 0.06], { sides: 5 }))),            // jaws
        K.both(lgC(K.tube([[0.5, 2.4, -3.2], [0.75, 2.5, -3.9], [0.6, 2.1, -4.4]], [0.1, 0.09, 0.11], { sides: 4 })))]);         // feelers
    const glints = K.both(K.join(EYES.map(e => K.move(K.ellipsoid(0.07, 0.07, 0.04, { lo: true }), e[0] - EYE_AT[0], e[1] - EYE_AT[1], e[2] - 0.06 - EYE_AT[2]))));
    // the hind body, built round the waist it hangs from
    const globe = [[0, 0.25, 0.25, 0.25, 0], [0.45, 1.5, 1.45, 1.2, 0.3], [1.6, 2.4, 2.4, 2.0, 0.75], [2.9, 2.6, 2.6, 2.25, 0.95], [4.2, 2.2, 2.2, 1.95, 0.75], [5.1, 1.15, 1.2, 1.05, 0.3], [5.45, 0, 0, 0, 0.05]];
    const hind = lo => K.join(abC(K.loft(globe, lo ? { lo } : { around: 16, sub: 3 })), lo ? [] : K.both(blC(K.tube([[0.14, -0.35, 5.15], [0.2, -0.6, 5.5]], [0.13, 0.04], { sides: 4 }))));
    const thigh = (l, lo) => lgC(K.tube([[0, 0, 0.08], [0, 0.1, -l.a * 0.5], [0, 0, -l.a]], [0.2 * l.w, 0.17 * l.w, 0.15 * l.w], { sides: lo ? 3 : 5, sub: lo ? 1 : 2 }));
    const shin = (l, lo) => lgC(K.tube([[0, 0, 0.06], [0, 0.08, -l.b * 0.4], [0, 0, -l.b]], [0.16 * l.w, 0.12 * l.w, 0.085 * l.w], { sides: lo ? 3 : 5, sub: lo ? 1 : 2 }));
    const foot = l => lgC(K.tube([[0, 0, 0.04], [0, -0.03, -l.toe]], [0.085 * l.w, 0.03], { sides: 4 }));

    const FRONT = R.addMesh(front(false)), HIND = R.addMesh(hind(false)), GLINTS = R.addMesh(glints), THREAD = R.addMesh(skC(K.tube([[0, 0, 0], [0, 0, -1]], 1, { sides: 4, caps: 0 })));
    const THIGH = LEG.map(l => R.addMesh(thigh(l))), SHIN = LEG.map(l => R.addMesh(shin(l))), TOE = LEG.map(l => R.addMesh(foot(l)));
    const FAR = [0, 1].map(k => R.addMesh(K.join(front(true), K.move(K.turn(hind(true), 0, 0.12, 0), WAIST[0], WAIST[1], WAIST[2]),
      LEG.map((l, i) => [1, -1].map(s => {
        const hip = [l.hip[0] * s, l.hip[1], l.hip[2]], ft = [l.foot[0] * s, 0.06, l.foot[2] + ((i + (s < 0) + k) & 1 ? 1 : -1)], out = hypot(ft[0] - hip[0], ft[2] - hip[2]);
        return lgC(K.tube([hip, Rig.knee(hip, ft, l.a, l.b, s, KNEE), ft, [ft[0] + (ft[0] - hip[0]) / out * l.toe, 0.03, ft[2] + (ft[2] - hip[2]) / out * l.toe]], [0.22 * l.w, 0.19 * l.w, 0.11, 0.04], { sides: 3, caps: 0 }));
      })))));
    // Hanging: where the feet of the right side are held, in the body's space (its nose points down). The last hind
    // leg holds the thread above her; HANG[4] is where the other one is spread.
    const HANG = [[1.7, 0.7, -8.0], [5.6, 1.5, -4.9], [5.3, 3.0, -0.3], [0.2, 2.2, 7.3], [3.7, 4.0, 5.2]], DOWN = [0, -1, 0], SILK = [1, 1, 1];
    // her thread, from (x, y, z) up to where it is fixed: no thinner than a dot on the screen
    function thread(b, th, x, y, z) {
      const E = R.cam.E;
      Rig.solid(O, b, TEX); O.gloss = 0.7; O.tint = SILK; O.alpha = 0.8;
      strand(THREAD, x, y, z, th[0], th[1], th[2], max(0.035, hypot(x - E[0], y - E[1], z - E[2]) * 0.0011) * max(1, b.r / 6));
    }

    // make(Z, look): the widow at Z times the size; look (null for the black widow herself): look.corpse, the seconds her body lies.
    // The Widow (js/matriarch.js, the garage's boss) is this spider at 2.5 times.
    const make = (Z, look) => ({
      corpse: look ? look.corpse : 7,
      draw(b) {
        const th = b.corpse === undefined && b.thread && b.thread.length === 3 ? b.thread : null, lod = Z === 1 ? Rig.lod(b, 18) : Rig.lod(b, 18 * Z, 250 * Z);
        if (!lod) {              // she is out of sight herself: her thread may not be
          if (th && R.visible(b.x, (b.y + th[1]) / 2, b.z, abs(th[1] - b.y) / 2 + 1)) thread(b, th, b.x, b.y, b.z);
          return;
        }
        const A = b.anim || (b.anim = { hang: 0, haul: 0, y: b.y, top: 0, up: [0, 0, 1] }), U = A.up;
        const left = b.corpseT - b.corpse, sc = Z * (left < 0.4 ? max(0.02, left / 0.4) : 1), HY = HOLD[1] * Z, HZ = HOLD[2] * Z;
        if (th) {
          A.top = th[1];
          // hanging, her back is turned away from the player (so he sees the hourglass), and she turns a little on the thread
          const dx = b.x - p.x, dz = b.z - p.z, d = hypot(dx, dz), tw = sin((b.t || 0) * 0.7) * 0.6, c = cos(tw), sn = sin(tw), k = A.hang < 0.02 ? 1 : 0.04;
          if (d > 3) { U[0] += ((dx * c - dz * sn) / d - U[0]) * k; U[2] += ((dx * sn + dz * c) / d - U[2]) * k; }
          const l = hypot(U[0], U[2]) || 1;
          U[0] /= l; U[1] = 0; U[2] /= l;
        }
        if (lod === 1) {
          const M = th ? Rig.aim(R.mat(), b.x - U[0] * HY, b.y - HZ, b.z - U[2] * HY, 0, -1, 0, U[0], 0, U[2], Z, Z, Z) : Rig.place(R.mat(), b, BACK, Z);
          Rig.solid(O, b, TEX); O.gloss = 0.8;
          R.mesh(FAR[!th && b.corpse === undefined && b.moving && (b.t * 8 & 1) ? 1 : 0], M, O);
          if (th) thread(b, th, b.x, b.y, b.z);
          shine(b, GLINTS, M, EYE_AT[0], EYE_AT[1], EYE_AT[2], GLOW, 25, 0.8);
          return;
        }
        const rg = th ? held(b, LEGS, sc, b.x - U[0] * HY, b.y - HZ, b.z - U[2] * HY, U, DOWN, false) : Rig.update(b, LEGS, sc);
        const M = rg.M, T = rg.T, s = rg.s, live = 1 - rg.curl, ease = 1 - exp(-rg.dt * 8);
        A.hang += ((th ? 1 : 0) - A.hang) * ease;
        if (rg.dt > 0) { A.haul += ((th && b.y - A.y > rg.dt * 5 ? 1 : 0) - A.haul) * ease; A.y = b.y; }       // going up her thread: she hauls herself in
        const hang = A.hang, haul = A.haul, near = step(60 * Z, 20 * Z, rg.td) * live;
        // under a ceiling she hangs a little way off it; on her thread she swings
        const sag = (max(0, -M[5] / s) * 0.6 * (1 - hang) + sin(T * 2.1) * 0.05) * live * s;
        M[12] += M[4] * sag; M[13] += M[5] * sag; M[14] += M[6] * sag;
        if (hang > 0.01) pivot(M, HOLD[0], HOLD[1], HOLD[2], 0, sin(T * 1.7) * 0.07 * hang, sin(T * 1.3 + 1) * 0.06 * hang);

        Rig.solid(O, b, TEX); O.gloss = 0.75;
        R.mesh(FRONT, M, O);
        const AM = Rig.at(R.mat(), M, WAIST[0], WAIST[1], WAIST[2], sin(T * 0.6) * 0.03 * live, (0.12 + sin(T * 1.9) * 0.03) * live * (1 - hang) - rg.curl * 0.2, 0);
        O.gloss = 1; R.mesh(HIND, AM, O);
        O.gloss = 0.7;
        // one front leg feels the air ahead now and then; with the player close she lifts both
        const feelT = fr(T * 0.17 + rg.seed * 5), feel = !rg.mode && rg.walk < 0.1 && feelT < 0.3 ? sin(feelT / 0.3 * PI) : 0, feelLeg = rg.seed < 0.5 ? 0 : 1;
        for (let i = 0; i < 8; i++) {
          const k = i >> 1, sd = LEGS.side[i], l = LEG[k], up = rg.mode || k ? 0 : max(i === feelLeg ? feel : 0, near * 0.8) * (1 - hang);
          let P = Rig.leg(rg, i), flat = rg.mode ? 0.3 : 1;
          if (hang > 0.01 || up > 0.01) {
            let fx = P[6], fy = P[7], fz = P[8], w = hang, px = M[4] + M[0] * sd * 0.3, py = M[5] + M[1] * sd * 0.3, pz = M[6] + M[2] * sd * 0.3;
            if (hang > 0.01) {
              const q = HANG[k], q2 = i === 7 ? HANG[4] : q, on = k < 3 ? 0 : i === 6 ? 1 : haul, wv = sin(T * 1.3 + i * 1.7) * 0.35 * (1 - on), grab = k < 2 ? near : 0;
              const pull = k === 3 ? haul * (1.1 + 1.3 * sin(T * 11 + i * PI)) : 0;       // hand over hand up the thread
              Rig.pt(S, 0, M, sd * (q2[0] + (q[0] - q2[0]) * on) * (1 + grab * 0.35), q2[1] + (q[1] - q2[1]) * on + wv, q2[2] + (q[2] - q2[2]) * on + wv * 0.6 - grab + pull);
              px = M[4] * 0.6 + M[0] * sd; py = M[5] * 0.6 + M[1] * sd; pz = M[6] * 0.6 + M[2] * sd; flat = 0;
            } else { Rig.pt(S, 0, M, sd * (l.foot[0] + 0.4), 2.6 + sin(T * 3.3 + i) * 0.5, l.foot[2] - 1.4); w = up; flat = 1 - up; }
            fx += (S[0] - fx) * w; fy += (S[1] - fy) * w; fz += (S[2] - fz) * w;
            if (hang > 0.01 && fy > A.top - 0.05) fy = A.top - 0.05;       // (no foot goes up into the ceiling her thread is fixed to)
            P = ik(P[0], P[1], P[2], fx, fy, fz, l.a * s, l.b * s, px, py, pz);
          }
          R.mesh(THIGH[k], Rig.bone(R.mat(), P, 0, sd, s), O); R.mesh(SHIN[k], Rig.bone(R.mat(), P, 1, sd, s), O); R.mesh(TOE[k], toe(R.mat(), M, P, sd, s, flat), O);
        }
        if (th) { Rig.pt(S, 0, AM, SPIN[0], SPIN[1], SPIN[2]); thread(b, th, S[0], S[1], S[2]); }
        shine(b, GLINTS, M, EYE_AT[0], EYE_AT[1], EYE_AT[2], GLOW, 25, 0.8);
      }
    });
    MODELS.widow = make(1, null);
    MODELS.matriarch = make(2.5, { corpse: 60 });
  }

  // ================= the house centipede: 20 long with its feelers, 1.3 wide, 10 across the legs =================
  // Its body is a row of joints (the head, then fifteen plates) laid along the trail the bug has left: the bug's own
  // place is 3.4 behind the head. Fourteen pairs of legs step in a wave that runs along the body; the last pair trails.
  {
    const NJ = 16, SP = 1.15, LEAD = 3.4, PAIRS = 14, NL = PAIRS * 2, NS = 44, GAP = 0.6, STEP = 3.4, SWING = 0.4, LIFT = 0.9, HIGH = 1.15, FAR = 150;
    const TAN = [0.66, 0.54, 0.3], PALE = [0.88, 0.82, 0.62], DARK = [0.17, 0.1, 0.12], AMBER = [0.5, 0.25, 0.06];
    // The texture: (0,0) a plate of the back, with three dark stripes along it and a pale hind edge; (1,0) the head and its
    // big dark eyes; (0,1) legs and feelers, banded; (1,1) the poison claws.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, side = abs(x - 0.5) * 2, grain = R.h2(px, py, 51) - 0.5;
      if (!cx && !cy) {
        if (side > 0.62) return mix(PALE, TAN, 0.3 + grain * 0.2);
        const stripe = max(step(0.1, 0.04, side), step(0.09, 0.03, abs(side - 0.36)));
        return mix(mix(TAN, PALE, sat(step(0.8, 0.95, y) * 0.7 + grain * 0.15)), DARK, stripe * (0.85 - step(0.85, 0.95, y) * 0.4));
      }
      if (!cy) return hypot((side - 0.5) * 1.6, (y - 0.42) * 2.2) < 0.3 ? [0.03, 0.02, 0.03] : mix(TAN, AMBER, sat(0.35 + grain * 0.2 + step(0.2, 0, side) * 0.3));
      if (!cx) return mix(PALE, DARK, sat(step(0.42, 0.5, abs(fr(y * 3.5) - 0.5) * 2) * 0.85 + grain * 0.1));
      return mix(AMBER, [0.1, 0.03, 0.02], sat(y * 1.2 + grain * 0.2));
    }, 256);
    const sgC = m => K.cell(m, 0, 0, 2), hdC = m => K.cell(m, 1, 0, 2), lgC = m => K.cell(m, 0, 1, 2), clC = m => K.cell(m, 1, 1, 2);
    // every part is built round the middle of the body's own line, which runs HIGH above the ground
    const plate = lo => sgC(K.loft([[-0.8, 0, 0, 0, 0], [-0.7, 0.34, 0.22, 0.2, 0.02], [-0.42, 0.6, 0.36, 0.3, 0.05], [0.2, 0.66, 0.4, 0.3, 0.06], [0.62, 0.54, 0.33, 0.27, 0.1], [0.8, 0, 0, 0, 0.12]], lo ? { lo } : { around: 10 }));
    const head = lo => K.join(hdC(K.loft([[-0.95, 0, 0, 0, 0], [-0.82, 0.42, 0.28, 0.24, 0], [-0.3, 0.7, 0.42, 0.32, 0.02], [0.3, 0.6, 0.4, 0.3, 0.04], [0.6, 0, 0, 0, 0.05]], lo ? { lo } : { around: 10 })),
      lo ? [] : K.both(clC(K.tube([[0.42, -0.18, 0], [0.62, -0.34, -0.75], [0.14, -0.3, -1.12]], [0.17, 0.13, 0.02], { sides: 5, sub: 2 }))));
    // a leg of the right side as it stands (hip, knee, foot), drawn in one piece and bent at the knee by Rig.elbow
    const LH = [0.5, -0.05, 0], LK = [2.1, 1.35, 0], LF = [4.3, -1.15, 0.2];
    const limb = (hip, knee, ft, lo) => lgC(K.join(K.tube([hip, knee], [0.115, 0.09], { sides: lo ? 3 : 4 }), K.tube([knee, mix(knee, ft, 0.5), ft], [0.09, 0.06, 0.025], { sides: lo ? 3 : 4, caps: [2, 0] })));
    // a length of feeler, from the origin forward: the next length joins on at its end, a little smaller
    const WL = 3.2, whip = lo => lgC(K.tube([[0, 0, 0], [0, 0, -WL]], [0.07, 0.052], { sides: lo ? 3 : 4, caps: 0 }));
    const SEG = R.addMesh(plate(false)), HEAD = R.addMesh(head(false)), LEGM = R.addMesh(K.skew(limb(LH, LK, LF, false), LH, LK, LF)), WHIP = R.addMesh(whip(false));
    // each pair of legs, front to back: thigh, shin, how far out and how far back its feet rest; they get longer towards the tail
    const LA = [], LB = [], OUT = [], ALONG = [];
    for (let j = 0; j < PAIRS; j++) { LA.push(1.9 + 0.06 * j); LB.push(3.3 + 0.17 * j); OUT.push(3.5 + 0.1 * j); ALONG.push(-0.9 + 0.17 * j); }
    // The cheap version, for further off than FAR: five stiff lengths of three plates each, legs and all (in two poses,
    // swapped as it runs); the first carries the head and feelers, the last the trailing legs.
    const CHUNK = [0, 1, 2, 3, 4].map(c => [0, 1].map(k => {
      const parts = [];
      for (let q = -1; q <= 1; q++) {
        const j = 2 + c * 3 + q, pj = j - 1, z0 = q * SP;
        parts.push(K.move(plate(true), 0, 0, z0));
        if (pj < PAIRS) for (const s of [1, -1]) {
          const hip = [0.5 * s, -0.05, z0], ft = [OUT[pj] * s, -HIGH, z0 + ALONG[pj] + ((pj + (s < 0) + k) & 1 ? 0.8 : -0.8)];
          parts.push(limb(hip, Rig.knee(hip, ft, LA[pj], LB[pj], s, [1, 0.3]), ft, true));
        } else parts.push(K.both(K.turn(K.join(whip(true), K.move(whip(true), 0, -0.3, -WL)), PI - 0.4, 0.15, 0)));
      }
      if (!c) parts.push(K.move(head(true), 0, 0, -2 * SP), K.both(K.move(K.turn(K.join(whip(true), K.move(K.turn(whip(true), 0.2, -0.5, 0), 0, 0, -WL)), 0.5, 0.4, 0), 0.32, 0.22, -2 * SP - 0.75)));
      return R.addMesh(K.join(parts));
    }));
    const EYE = [0.5, 0.18, -0.45, 0.13], EYE_FAR = [0.5, 0.18, -0.45 - 2 * SP, 0.13], GLOW = [0.85, 1, 0.55];

    // the trail: NS places where the bug has been, the newest at A.n0: place, the way up there, and how far to the one before
    function lay(A, x, y, z, dx, dy, dz, ux, uy, uz, Z) {
      const t = A.tr;
      for (let k = 0; k < NS; k++) { const o = k * 7; t[o] = x - dx * GAP * Z * k; t[o + 1] = y - dy * GAP * Z * k; t[o + 2] = z - dz * GAP * Z * k; t[o + 3] = ux; t[o + 4] = uy; t[o + 5] = uz; t[o + 6] = GAP * Z; }
      A.n0 = 0;
    }

    // make(Z, look): the model at Z times the size (its trail, steps and reach too); look (null for the house centipede) its own colours:
    // { corpse: seconds a body lies, tint [r, g, b] over the texture, eye and glow for its eyes, eyeFar for the far version }
    const make = (Z, look) => {
    // the colours: the texture's own, a little lighter or darker by the bug; look.tint over that (not while it flashes, hit)
    const paint = (b, rg) => { Rig.solid(O, b, TEX, 0.92 + rg.seed * 0.16); if (look && !(b.flash > (b.corpse || 0))) O.tint = look.tint; };
    return {
      corpse: look ? look.corpse : 8,
      draw(b) {
        const dead = b.corpse !== undefined, left = b.corpseT - b.corpse, rg = Rig.update(b, undefined, Z * (left < 0.4 ? max(0.02, left / 0.4) : 1)), M = rg.M, s = rg.s, T = rg.T;
        const A = b.anim || (b.anim = { bt: NaN, ft: NaN, n0: 0, tr: new Float32Array(NS * 7), q: new Float32Array(NJ * 3), u: new Float32Array(NJ * 3), f: new Float32Array(NL * 8), rel: null, ph: rg.seed, busy: false });
        const P0 = M[12], P1 = M[13], P2 = M[14], ux = M[4] / s, uy = M[5] / s, uz = M[6] / s, fx = -M[8] / s, fy = -M[9] / s, fz = -M[10] / s, t = A.tr, Q = A.q, U = A.u;
        const bt = (b.t || 0) + (b.corpse || 0);
        let dt = bt - A.bt, o = A.n0 * 7;
        // the first time, or after a while unseen by this code, or moved at one go: the body is laid out straight behind the head (down its hole, if it is just coming out of one)
        const fresh = !(dt >= 0 && dt < 0.12) || (!dead && abs(P0 - t[o]) + abs(P1 - t[o + 1]) + abs(P2 - t[o + 2]) > 9 * Z);
        A.bt = bt;
        if (fresh) {
          dt = o = 0;
          if (b.emerging > 0) lay(A, P0, P1, P2, ux, uy, uz, ux, uy, uz, Z); else lay(A, P0, P1, P2, fx, fy, fz, ux, uy, uz, Z);
          for (let j = 0; j < NJ; j++) { const d = (j * SP - LEAD) * Z, q = j * 3; Q[q] = P0 - fx * d; Q[q + 1] = P1 - fy * d; Q[q + 2] = P2 - fz * d; U[q] = ux; U[q + 1] = uy; U[q + 2] = uz; }
        }
        const spd = dead ? 0 : rg.speed, walk = min(1, spd / (15 * Z)), live = 1 - rg.curl;
        let Tc = STEP * Z / (max(spd, 1e-3) * (1 - SWING));
        Tc = Tc < 0.085 ? 0.085 : Tc > 0.4 ? 0.4 : Tc;
        if (spd > 1.5 || A.busy) A.ph = fr(A.ph + dt / Tc);
        const wig = A.ph * 2 * PI;

        if (!dead) {
          // ---- alive: where the joints are, along the trail ----
          const d0 = hypot(P0 - t[o], P1 - t[o + 1], P2 - t[o + 2]);
          if (d0 >= GAP * Z) { A.n0 = (A.n0 + NS - 1) % NS; o = A.n0 * 7; t[o] = P0; t[o + 1] = P1; t[o + 2] = P2; t[o + 3] = ux; t[o + 4] = uy; t[o + 5] = uz; t[o + 6] = d0; }
          let acc = 0, k = 0, ax = P0, ay = P1, az = P2, bx = ux, by = uy, bz = uz, seg = hypot(t[o] - P0, t[o + 1] - P1, t[o + 2] - P2);
          for (let j = 0; j < NJ; j++) {
            const d = (j * SP - LEAD) * Z, q = j * 3;
            let x, y, z, vx = ux, vy = uy, vz = uz, wx = fx, wy = fy, wz = fz;       // the place, the way up, and the way the body runs there
            if (d <= 0) { x = P0 - fx * d; y = P1 - fy * d; z = P2 - fz * d; }
            else {
              while (acc + seg < d && k < NS - 1) { acc += seg; ax = t[o]; ay = t[o + 1]; az = t[o + 2]; bx = t[o + 3]; by = t[o + 4]; bz = t[o + 5]; seg = t[o + 6]; k++; o = (A.n0 + k) % NS * 7; }
              const e = seg > 1e-6 ? min(1, (d - acc) / seg) : 0;
              x = ax + (t[o] - ax) * e; y = ay + (t[o + 1] - ay) * e; z = az + (t[o + 2] - az) * e; vx = bx + (t[o + 3] - bx) * e; vy = by + (t[o + 4] - by) * e; vz = bz + (t[o + 5] - bz) * e;
              if (seg > 1e-6) { wx = (ax - t[o]) / seg; wy = (ay - t[o + 1]) / seg; wz = (az - t[o + 2]) / seg; }
            }
            // running, it snakes a little from side to side
            const wv = sin(wig - j * 0.85) * 0.2 * Z * walk * (j ? 1 : 0.5);
            Q[q] = x + (wy * vz - wz * vy) * wv; Q[q + 1] = y + (wz * vx - wx * vz) * wv; Q[q + 2] = z + (wx * vy - wy * vx) * wv; U[q] = vx; U[q + 1] = vy; U[q + 2] = vz;
          }
          A.rel = null;
        } else {
          // ---- dead: from where it lay it curls up, on the ground where the corpse is ----
          let rel = A.rel;
          if (!rel) { rel = A.rel = new Float32Array(NJ * 3); for (let q = 0; q < NJ * 3; q += 3) { rel[q] = Q[q] - P0; rel[q + 1] = Q[q + 1] - P1; rel[q + 2] = Q[q + 2] - P2; } }
          const e = rg.curl, kap = (rg.seed < 0.5 ? 0.17 : -0.17), rx = M[0] / s, ry = M[1] / s, rz = M[2] / s, sz = s / Z;
          for (let j = 0; j < NJ; j++) {
            const a = j * SP - LEAD, q = j * 3, cf = -sin(kap * a) / kap, cr = -(1 - cos(kap * a)) / kap;
            Q[q] = P0 + rel[q] * sz + ((fx * cf + rx * cr) * s - rel[q] * sz) * e; Q[q + 1] = P1 + rel[q + 1] * sz + ((fy * cf + ry * cr) * s - rel[q + 1] * sz) * e; Q[q + 2] = P2 + rel[q + 2] * sz + ((fz * cf + rz * cr) * s - rel[q + 2] * sz) * e;
            U[q] += (ux - U[q]) * e; U[q + 1] += (uy - U[q + 1]) * e; U[q + 2] += (uz - U[q + 2]) * e;
          }
        }

        const lod = Rig.lod(b, 22 * Z, FAR * Z);
        if (!lod) return;
        paint(b, rg);
        const hgt = (HIGH - 0.6 * rg.curl) * s, over = PI * rg.curl * (rg.seed < 0.5 ? 1 : -1);       // dead, it lies on its back
        if (lod === 1) {
          O.gloss = 0.3;
          for (let c = 0; c < 5; c++) {
            const q = (2 + c * 3) * 3, G = Rig.aim(R.mat(), Q[q] + U[q] * hgt, Q[q + 1] + U[q + 1] * hgt, Q[q + 2] + U[q + 2] * hgt, Q[q - 3] - Q[q + 3], Q[q - 2] - Q[q + 4], Q[q - 1] - Q[q + 5], U[q], U[q + 1], U[q + 2], s, s, s);
            if (dead) Rig.at(G, G, 0, 0, 0, 0, 0, over);
            R.mesh(CHUNK[c][!dead && spd > 3 && (b.t * 12 & 1) ? 1 : 0], G, O);
            if (!c) { Rig.eyes(O, b, G, look ? look.eyeFar : EYE_FAR, look ? look.glow : GLOW); paint(b, rg); O.gloss = 0.3; }
          }
          return;
        }

        // ---- near: every plate and every leg ----
        const lead = (1 - SWING) * Tc * 0.5, cap = STEP * Z * 0.55, ld = spd * lead > cap ? cap / spd : lead, f = A.f, tw = dead ? sin(b.corpse * 9) * exp(-b.corpse * 1.2) * 0.35 : 0;
        const ripple = (1 - walk) * live * step(0.75, 1, sin(T * 0.9 + rg.seed * 6));      // standing, a wave of lifted feet runs down it now and then
        const stand = fresh || !(bt - A.ft < 0.12);       // its legs were not drawn a moment ago (it was far off, or out of sight): the feet start where they would be standing
        A.ft = bt;
        let busy = false, HM = null;
        for (let j = 0; j < NJ; j++) {
          const q = j * 3, qa = j ? q - 3 : q, qb = j < NJ - 1 ? q + 3 : q, bob = j && !dead ? (sin(wig - j * 0.85 + 1) * 0.07 * walk + sin(T * 2 + j * 0.5) * 0.02) * Z : 0;
          const G = Rig.aim(R.mat(), Q[q] + U[q] * (hgt + bob), Q[q + 1] + U[q + 1] * (hgt + bob), Q[q + 2] + U[q + 2] * (hgt + bob), Q[qa] - Q[qb], Q[qa + 1] - Q[qb + 1], Q[qa + 2] - Q[qb + 2], U[q], U[q + 1], U[q + 2], s, s, s);
          if (dead) Rig.at(G, G, 0, 0, 0, 0, 0, over);
          if (!j) { O.gloss = 0.45; R.mesh(HEAD, G, O); HM = G; continue; }
          const pj = j - 1;
          if (pj < PAIRS) for (let sd = 1; sd >= -1; sd -= 2) {
            const i = pj * 2 + (sd < 0 ? 1 : 0), fo = i * 8, a = LA[pj] * s, c = LB[pj] * s;
            Rig.pt(S, 0, G, sd * LH[0], LH[1], LH[2]);
            let lift = 0, px = G[4] + G[0] * sd * 0.3, py = G[5] + G[1] * sd * 0.3, pz = G[6] + G[2] * sd * 0.3;
            if (dead) {        // the legs fold in over the belly
              const e = rg.curl, k = tw * sin(i * 1.3);
              Rig.pt(f, fo, G, sd * (OUT[pj] + (0.85 + k - OUT[pj]) * e), -HIGH + (HIGH - 1.45) * e, ALONG[pj] + (0.25 - ALONG[pj]) * e);
              px = G[0] * sd - G[4] * 0.5 * e + G[4] * (1 - e); py = G[1] * sd - G[5] * 0.5 * e + G[5] * (1 - e); pz = G[2] * sd - G[6] * 0.5 * e + G[6] * (1 - e);
            } else {
              // its resting spot goes along with the body; the foot stays where it is planted until it is its turn to step
              // on ahead of the spot (the same steps as the Rig's legs take, only with a wave from front to back)
              Rig.pt(S, 3, G, sd * OUT[pj], -hgt / s - bob / s, ALONG[pj]);
              const wx = -G[8] / s * spd, wy = -G[9] / s * spd, wz = -G[10] / s * spd, gx = S[3] + wx * ld, gy = S[4] + wy * ld, gz = S[5] + wz * ld;
              let lp = A.ph + pj * 0.13 + (sd < 0 ? 0.5 : 0);
              lp -= floor(lp);
              if (stand) {
                const off = spd > 1.5 ? (lp < SWING ? lp / SWING - 0.5 : 0.5 - (lp - SWING) / (1 - SWING)) * STEP * Z * 0.8 / max(spd, 1e-3) : 0;
                f[fo] = S[3] + wx * off; f[fo + 1] = S[4] + wy * off; f[fo + 2] = S[5] + wz * off; f[fo + 6] = 1;
              } else if (f[fo + 6] < 1) {
                const s2 = f[fo + 6] + dt * f[fo + 7];
                if (s2 >= 1) { f[fo] = gx; f[fo + 1] = gy; f[fo + 2] = gz; f[fo + 6] = 1; }
                else {
                  const e = s2 * s2 * (3 - 2 * s2), rem = (1 - s2) / f[fo + 7], dx = gx + wx * rem - f[fo + 3], dy = gy + wy * rem - f[fo + 4], dz = gz + wz * rem - f[fo + 5];
                  f[fo] = f[fo + 3] + dx * e; f[fo + 1] = f[fo + 4] + dy * e; f[fo + 2] = f[fo + 5] + dz * e; f[fo + 6] = s2;
                  lift = LIFT * s * sin(PI * s2) * min(1, hypot(dx, dy, dz) / (STEP * Z * 0.5));
                  busy = true;
                }
              } else {
                const err = hypot(gx - f[fo], gy - f[fo + 1], gz - f[fo + 2]), need = err > (spd > 1.5 ? 0.3 : 0.45) * STEP * Z, due = need && lp < SWING * 0.5;
                if (need) busy = true;
                if (due || err > 2.2 * STEP * Z || hypot(S[0] - f[fo], S[1] - f[fo + 1], S[2] - f[fo + 2]) > (a + c) * 0.97) {
                  f[fo + 3] = f[fo]; f[fo + 4] = f[fo + 1]; f[fo + 5] = f[fo + 2]; f[fo + 6] = 0; f[fo + 7] = 1 / max(0.03, (due ? SWING - lp : SWING * 0.45) * Tc);
                  busy = true;
                }
                lift = ripple * 0.7 * s * step(0.8, 1, sin(T * 7 - pj * 0.9 + (sd < 0 ? 2 : 0)));
              }
            }
            ik(S[0], S[1], S[2], f[fo] + U[q] * lift, f[fo + 1] + U[q + 1] * lift, f[fo + 2] + U[q + 2] * lift, a, c, px, py, pz);
            O.gloss = 0.3;
            R.mesh(LEGM, Rig.elbow(R.mat(), J, sd, s), O);
          } else for (let sd = 1; sd >= -1; sd -= 2) {
            // the last pair of legs trails behind, as long as the feelers in front
            const W1 = Rig.at(R.mat(), G, sd * 0.3, 0, 0.5, PI - sd * (0.4 + sin(T * 2.3 + sd) * 0.1 * live), 0.2 - rg.curl * 0.5 + sin(T * 3.1 + sd * 2) * 0.06 * live, 0, 1.25);
            O.gloss = 0.3;
            R.mesh(WHIP, W1, O); R.mesh(WHIP, Rig.at(R.mat(), W1, 0, 0, -WL, sd * 0.15, -0.5 + rg.curl * 0.9, 0, 0.9), O);
          }
          const wd = (j === 1 ? 0.8 : j > 12 ? 1 - (j - 12) * 0.13 : 1);      // (narrower at the neck and towards the tail)
          G[0] *= wd; G[1] *= wd; G[2] *= wd;
          O.gloss = 0.5; R.mesh(SEG, G, O);
        }
        A.busy = busy;
        // the feelers: long, never still, swept back as it runs, reaching for the player when he is near
        const reach = step(70 * Z, 25 * Z, rg.td) * live, toYou = max(-0.7, min(0.7, atan2(rg.tx, -rg.tz)));
        O.gloss = 0.3;
        for (let sd = 1; sd >= -1; sd -= 2) {
          const w1 = sin(T * 3.3 + sd * 1.3) * live, w2 = sin(T * 4.7 + sd * 2.9) * live;
          const W1 = Rig.at(R.mat(), HM, sd * 0.32, 0.22, -0.75, sd * (0.55 + 0.3 * walk - reach * 0.3) + w1 * 0.16 + toYou * reach * 0.6, 0.45 + w2 * 0.1 - rg.curl * 0.9, 0);
          const W2 = Rig.at(R.mat(), W1, 0, 0, -WL, sd * (0.25 + 0.2 * walk) + w2 * 0.2, -0.45 + w1 * 0.15 + rg.curl * 0.3, 0, 0.85);
          R.mesh(WHIP, W1, O); R.mesh(WHIP, W2, O); R.mesh(WHIP, Rig.at(R.mat(), W2, 0, 0, -WL, sd * 0.2 + w1 * 0.25, -0.4 + w2 * 0.2 + rg.curl * 0.5, 0, 0.85), O);
        }
        Rig.eyes(O, b, HM, look ? look.eye : EYE, look ? look.glow : GLOW);
      }
    };
    };
    MODELS.centipede = make(1, null);
    // The Long One (js/prowler.js): a house centipede grown 2.6 times over, about 48 long and 70 with its feelers, darker, its eyes a dull red.
    MODELS.longone = make(2.6, { corpse: 120, tint: [0.62, 0.42, 0.36], eye: [0.5, 0.18, -0.45, 0.2], eyeFar: [0.5, 0.18, -0.45 - 2 * SP, 0.2], glow: [1, 0.3, 0.12] });
  }

  // ================= the roach queen: 28 long, 18 high when she stands =================
  // She is built lying down, belly on the ground (y = 0). Awake she is lifted on her legs: STAND cm where her brain walks
  // her over a floor, or up to where the Campaign has her hover, with her feet on whatever is solid below.
  {
    const SHELL = [0.2, 0.085, 0.04], EDGE = [0.5, 0.24, 0.08], BLACK = [0.035, 0.018, 0.014], FLESH = [0.88, 0.76, 0.6], PINK = [0.74, 0.4, 0.34], SCAR = [0.7, 0.58, 0.5], STAND = 6.5;
    const SCARS = [[0.5, 0.34, 0.7, 0.2], [0.41, 0.6, -0.5, 0.16], [0.61, 0.72, 1.25, 0.11], [0.33, 0.25, 0.25, 0.1], [0.66, 0.42, -1.1, 0.13]];      // [round, along, angle, half length]
    // The texture: (0,0) the shell of chest and crown, scarred; (1,0) a length of the hind body: pale stretched skin, a dark
    // plate across its back; (0,1) legs and feelers; (1,1) in four: head, eye, jaws, wing.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, side = abs(x - 0.5) * 2, grain = R.h2(px, py, 11) - 0.5;
      if (!cx && !cy) {
        let c = mix(mix(BLACK, SHELL, sat(R.fbm(x, y, 6, 6, 13) * 1.7 - 0.25 + grain * 0.15)), EDGE, step(0.5, 0.95, side) * 0.55 + step(0.8, 1, y) * 0.3);
        for (const q of SCARS) {
          const ca = cos(q[2]), sa = sin(q[2]), along = ((x - q[0]) * ca + (y - q[1]) * sa) / q[3], off = abs((x - q[0]) * sa - (y - q[1]) * ca);
          if (abs(along) < 1 && off < 0.004 + 0.012 * (1 - abs(along)) + R.vnoise(x, y, 40, 40, 17) * 0.006) c = mix(SCAR, PINK, off * 50);
        }
        return c;
      }
      if (!cy) {
        const vein = step(0.03, 0.006, abs(R.fbm(x, y, 5, 4, 19, 3) - 0.5)), skin = mix(mix(FLESH, [0.97, 0.9, 0.78], R.fbm(x, y, 3, 3, 23, 2)), PINK, sat(vein * 0.5 + step(0.6, 1, side) * 0.25 + grain * 0.06));
        const plate = step(0.27, 0.2, side + R.vnoise(x, y, 9, 3, 29) * 0.06) * step(0.16, 0.2, y) * step(0.42, 0.37, y);       // (the plates of her back, pulled far apart by the swelling)
        return mix(mix(skin, PINK, step(0.1, 0, y) * 0.35 + step(0.9, 1, y) * 0.35), mix(BLACK, SHELL, sat(R.fbm(x, y, 8, 3, 27) + grain * 0.2)), plate * 0.95);
      }
      if (!cx) return mix(mix(BLACK, SHELL, sat(R.fbm(x, y, 10, 3, 33, 3) * 1.5 - 0.1 + grain * 0.2)), EDGE, y < 0.06 || y > 0.94 ? 0.5 : 0);
      const a = fr(x * 2), c = fr(y * 2);
      if (y < 0.5 && x < 0.5) return mix(mix(BLACK, SHELL, sat(R.fbm(a, c, 5, 5, 37) * 1.5)), EDGE, step(0.25, 0, abs(a - 0.5)) * step(0.5, 0.2, c) * 0.5);      // head: a redder face
      if (y < 0.5) return mix([0.02, 0.012, 0.012], [0.1, 0.03, 0.02], (R.h2(px >> 2, py >> 2, 39) > 0.5 ? 1 : 0));                                              // eye: facets
      if (x < 0.5) return mix(BLACK, [0.45, 0.06, 0.03], sat(c * 1.3 - 0.4));                                                                                      // jaws: black, red at the tips
      return mix([0.5, 0.3, 0.1], [0.2, 0.09, 0.04], sat(step(0.06, 0.02, abs(fr(a * 6) - 0.5)) + grain * 0.3 + c * 0.4));                                         // wing: amber, veined
    }, 512);
    const shC = m => K.cell(m, 0, 0, 2), abC = m => K.cell(m, 1, 0, 2), lgC = m => K.cell(m, 0, 1, 2), hdC = m => K.cell(m, 2, 2, 4), eyC = m => K.cell(m, 3, 2, 4), jwC = m => K.cell(m, 2, 3, 4), wgC = m => K.cell(m, 3, 3, 4);

    const LEG = [
      { hip: [3.4, 2.6, -7.2], foot: [10.5, 0.25, -13], a: 11.5, b: 14 },
      { hip: [3.9, 2.6, -4.6], foot: [13.5, 0.25, -4.2], a: 12.5, b: 15 },
      { hip: [3.5, 2.6, -2], foot: [11.5, 0.25, 7], a: 13.5, b: 16 }];
    const BACK = 9.5, NECK = [0, 3.9, -9.2], TAIL = [0, 4, -0.2], SEGL = 4.2, DEPTH = [5, 5.2, 4.5, 2.4], WAG = [0.4, 0.3, 0.25, 0.2], TOEL = 4.2, QWL = 5.5;
    const FOLD = [[5.5, -15.5, 0.6], [10.5, 6.5, 0.15], [7.5, 13, 0.15]];       // asleep: where the foot of each pair lies (x, z), and how far up its knee points
    const LEGS = Rig.legs(LEG, { step: 9, lift: 3.2, bob: 0.3, sway: 0.03, back: BACK, flinch: 1.2, knee: [1, 0.45], curl: [0.45, 0.25, 0.25], tMin: 0.25, tMax: 0.8 });

    // ---- the chest, and over its front the crown: a shield flaring up and back to a rim of spikes (one broken off) ----
    const rim = a => [6.6 * sin(a), 5.6 + 4.6 * cos(a), -5.4];
    const spikes = [-1.3, -0.98, -0.66, -0.33, 0, 0.33, 0.66, 0.98, 1.3].map((a, k) => {
      const p = rim(a), len = k === 6 ? 1.1 : 4.3 - abs(a) * 1.1;
      return K.spike([p[0] - sin(a) * 0.3, p[1] - cos(a) * 0.3, p[2]], [p[0] + sin(a) * len, p[1] + cos(a) * len, p[2] + len * 0.5], k === 6 ? 0.6 : 0.52, 5);
    });
    const wing = K.move(K.turn(K.extrude([[0.3, -2.6], [3.3, -2.3], [4.4, 0.4], [3.5, 2.1], [3.9, 3.7], [2.5, 3], [2.1, 5], [1.1, 3.5], [0.4, 4.4]], 0.16), 0, -0.1, 0.28), 0.3, 7.75, 0.6);
    const CHEST = R.addMesh(K.join(
      shC(K.loft([[-9.4, 0, 0, 0, 4.2], [-9, 2.2, 1.6, 1.6, 4.2], [-7, 4.2, 3.2, 2.8, 4.3], [-4.5, 5, 3.8, 3.2, 4.4], [-2, 4.6, 3.4, 3, 4.2], [-0.5, 3.4, 2.6, 2.4, 4], [0.4, 0, 0, 0, 3.9]], { around: 14 })),
      shC(K.loft([[-10.8, 2.6, 1, 1, 5], [-9.5, 4.6, 2.2, 2.2, 5], [-7.5, 6, 3.6, 3, 5.2], [-5.4, 6.6, 4.6, 3.4, 5.6]], { around: 16, arc: [0.2, 0.8] })),
      lgC(K.join(spikes)), K.both(wgC(wing)),
      LEG.map(l => K.both(lgC(K.move(K.ellipsoid(1.3, 1.2, 1.3, { lo: true }), l.hip[0] - 0.3, l.hip[1], l.hip[2]))))));
    // ---- the head, built round the neck it hangs from: one eye is blind ----
    const EYE_AT = [1.55, 0.35, -1.7], eye = K.move(K.ellipsoid(0.75, 1.05, 0.95, { around: 8, along: 5 }), EYE_AT[0], EYE_AT[1], EYE_AT[2]);
    const HEADM = R.addMesh(K.join(hdC(K.loft([[-3.3, 0, 0, 0, -0.6], [-3, 1.3, 1.2, 1.2, -0.7], [-2, 2, 1.9, 1.9, -0.5], [-0.8, 2.1, 2, 1.9, -0.2], [0.5, 1.4, 1.3, 1.3, 0], [0.9, 0, 0, 0, 0]], { around: 12 })),
      eyC(eye), abC(K.mirror(eye)), K.both(lgC(K.tube([[0.6, -1.5, -2.7], [0.7, -2.3, -3], [0.5, -2.9, -2.6]], [0.22, 0.18, 0.2], { sides: 4 })))));
    const GLINT = R.addMesh(K.ellipsoid(0.55, 0.8, 0.4, { lo: true })), GLOW = [1, 0.3, 0.1];
    // a jaw of the right side, from its hinge: a hook with two teeth
    const JAW_AT = [1.05, -1.3, -2.6];
    const JAW = R.addMesh(jwC(K.join(K.tube([[0, 0, 0.2], [0.55, -0.3, -1.3], [-0.35, -0.55, -2.4]], [0.6, 0.48, 0.04], { sides: 6, sub: 3 }), K.spike([0.2, -0.3, -1.1], [-0.5, -0.5, -1.3], 0.2), K.spike([0.05, -0.4, -1.7], [-0.55, -0.6, -1.8], 0.16))));
    const WHIP = R.addMesh(lgC(K.tube([[0, 0, 0], [0, 0, -QWL]], [0.24, 0.17], { sides: 5, caps: 0 })));
    // ---- the hind body in four lengths, each built from the joint at its front: swollen, then tapering to the egg tube ----
    const ABD = [
      [[-1, 0, 0, 0, 0], [-0.4, 4, 3.2, 3.5, 0], [1.5, 6, 4.6, 4.9, -0.2], [3.6, 6.4, 4.9, 5.1, -0.3], [5, 5.4, 4.1, 4.3, -0.3], [5.5, 0, 0, 0, -0.3]],
      [[-1.1, 0, 0, 0, 0], [-0.5, 5.2, 4, 4.2, 0], [1.5, 6.7, 5, 5.2, -0.1], [3.6, 6.5, 4.8, 5.1, -0.1], [5, 5.1, 3.9, 4.1, 0], [5.5, 0, 0, 0, 0]],
      [[-1.1, 0, 0, 0, 0], [-0.5, 4.9, 3.8, 4, 0], [1.5, 6, 4.5, 4.6, 0], [3.5, 5.3, 4, 4.1, 0], [4.9, 4, 3.1, 3.2, 0], [5.4, 0, 0, 0, 0]],
      [[-1, 0, 0, 0, 0], [-0.4, 3.9, 3, 3.2, 0], [1.4, 4.3, 3.3, 3.4, 0], [3.2, 3, 2.3, 2.4, 0], [4.6, 1.3, 1, 1.1, 0], [5.6, 0.5, 0.45, 0.45, 0], [6.3, 0, 0, 0, 0]]
    ].map(secs => R.addMesh(abC(K.loft(secs, { around: 14 }))));
    // ---- legs: broad flat spiny thighs, spinier shins, a long foot with two claws ----
    const THIGH = LEG.map(l => {
      const parts = [K.tube([[0, 0, 0.5], [0, 0.5, -l.a * 0.45], [0, 0, -l.a]], [1.45, 1.6, 0.85], { sides: 8, sub: 3, oval: 0.6 })];
      for (let i = 1; i <= 5; i++) parts.push(K.spike([0, -0.7, -l.a * (0.2 + i * 0.13)], [0.3 * (i & 1 ? 1 : -1), -2.1, -l.a * (0.2 + i * 0.13) - 0.9], 0.22));
      return R.addMesh(lgC(K.join(parts)));
    });
    const SHIN = LEG.map(l => {
      const parts = [K.tube([[0, 0, 0.3], [0, 0.2, -l.b * 0.5], [0, 0, -l.b]], [0.85, 0.68, 0.4], { sides: 6, sub: 2 })];
      for (let i = 1; i <= 9; i++) { const z = -l.b * (0.06 + i * 0.095), sg = i & 1 ? 1 : -1; parts.push(K.spike([0.3 * sg, 0.4, z], [0.9 * sg, 1.9, z - 1.2], 0.17), K.spike([0.45 * sg, -0.1, z + 0.4], [1.9 * sg, -0.5, z - 0.6], 0.15)); }
      return R.addMesh(lgC(K.join(parts)));
    });
    const TOE = R.addMesh(lgC(K.join(K.tube([[0, 0, 0.1], [0, -0.05, -TOEL * 0.5], [0, -0.1, -TOEL]], [0.3, 0.24, 0.13], { sides: 5 }),
      K.spike([0.05, -0.1, -TOEL], [0.4, -0.3, -TOEL - 0.7], 0.1), K.spike([-0.05, -0.1, -TOEL], [-0.4, -0.3, -TOEL - 0.7], 0.1))));

    // the first solid thing under (x, y, z), looking 36 cm down (one that stands more than 6 above the point does not count); null if there is none
    function below(x, y, z) {
      for (let k = 0; k < 24; k++) { const box = pointSolid(x, y - k * 1.5, z); if (box) return box.y1 < y + 6 ? box : null; }
      return null;
    }
    const UNDER = [0, 0, 13, 0, -13, 0, 0, 13, 0, -13], FACE = new Float32Array(16);        // where under her the ground is looked for; a matrix with only its way up filled in

    MODELS.queen = {
      corpse: 12,
      draw(b) {
        if (!Rig.lod(b, 38, 1e9)) return;
        const dead = b.corpse !== undefined, left = b.corpseT - b.corpse, sc = left < 0.4 ? max(0.02, left / 0.4) : 1;
        const A = b.anim || (b.anim = { rise: 0, wag: 0, sl: new Float32Array(4), y0: NaN, box: null, ge: 0, fg: new Float32Array(12) });
        // The Campaign's queen has no brain to walk her over the ground: her place hovers, above the fridge and the cupboard
        // beside it. She is drawn standing on the highest thing that is solid below her, her body where her place is (her
        // belly never lower than just off that ground), each foot on what is under it. (The Rig walks her feet on a level
        // plane, at the height of the first ground found: A.y0.)
        const hover = !b.brain && !dead;
        let rg, g = b.y;
        if (hover) {
          let box = null;
          for (let k = 0; k < 10; k += 2) { const q = below(b.x + UNDER[k], b.y + 9, b.z + UNDER[k + 1]); if (q && (!box || q.y1 > box.y1)) box = q; }
          if (box) A.box = box;
          if (A.box) g = A.box.y1;
          if (A.y0 !== A.y0) { A.y0 = A.ge = g; for (let i = 0; i < 12; i += 2) A.fg[i] = g; }
          rg = held(b, LEGS, sc, b.x, A.y0, b.z, b.up, b.fwd, b.ground);
          A.ge += (g - A.ge) * (1 - exp(-rg.dt * 5));
        } else rg = Rig.update(b, LEGS, sc);
        const M = rg.M, T = rg.T, s = rg.s, live = 1 - rg.curl, ez = 1 - exp(-rg.dt * 6);
        // asleep she lies folded down and breathes; awake (her brain's word, or she is on the move) she heaves herself up
        A.rise += ((!dead && (b.awake || b.moving || (b.ai && b.ai.awake)) ? 1 : 0) - A.rise) * (1 - exp(-rg.dt * 2.4));
        const rise = A.rise * A.rise * (3 - 2 * A.rise), near = step(130, 45, rg.td) * rise * live, breath = sin(T * (1.1 + 1.5 * rise));
        const base = hover ? A.ge - A.y0 : 0, clear = (hover ? max(1.5, min(19, b.y + 0.8 - A.ge)) : STAND) * rise;      // the ground under her, above the Rig's plane; her belly above that ground
        // standing as high as the Campaign has her over the fridge, she rears: chest up, front legs off the ground and reaching
        const tall = hover ? step(7, 13, clear) : 0, L = (base + clear + breath * (0.3 - 0.12 * rise)) * live, pitch = (sin(PI * A.rise) * 0.22 * (1 - tall) + 0.05 * rise + 0.38 * tall) * live;
        M0.set(M);
        M[12] += M[4] * L; M[13] += M[5] * L; M[14] += M[6] * L;
        pivot(M, 0, 4, -3, 0, pitch, 0);

        Rig.solid(O, b, TEX); O.gloss = 0.55;
        R.mesh(CHEST, M, O);
        // her head follows the player; her jaws work, and gape at him when he is close
        const yaw = max(-0.6, min(0.6, atan2(rg.tx, -rg.tz))) * rise * live, HM = Rig.at(R.mat(), M, NECK[0], NECK[1], NECK[2], yaw, (-0.45 + 0.4 * rise - 0.3 * tall + sin(T * 0.9) * 0.05 * rise) * live - rg.curl * 0.3, yaw * -0.3);
        R.mesh(HEADM, HM, O);
        const gape = (0.12 + near * 0.5 + (0.5 + 0.5 * sin(T * (2 + 5 * near))) * 0.14 * rise + sin(PI * A.rise) * 0.4) * live + rg.curl * 0.45;
        O.gloss = 0.85;
        R.mesh(JAW, Rig.at(R.mat(), HM, JAW_AT[0], JAW_AT[1], JAW_AT[2], gape, 0, 0), O);
        R.mesh(JAW, Rig.mirror(Rig.at(R.mat(), HM, -JAW_AT[0], JAW_AT[1], JAW_AT[2], -gape, 0, 0)), O);
        // feelers: laid back along her while she sleeps, whipping forward when she is up. The left one is broken short.
        O.gloss = 0.45;
        for (let sd = 1; sd >= -1; sd -= 2) {
          const w1 = sin(T * 2.6 + sd * 1.4) * rise * live, w2 = sin(T * 3.7 + sd * 2.2) * rise * live;
          const W1 = Rig.at(R.mat(), HM, sd * 0.9, 1.3, -2.1, sd * (2.3 - 1.75 * rise + rg.curl * 0.8) + w1 * 0.2, 0.12 + 0.55 * rise + w2 * 0.12 - rg.curl * 0.5, 0);
          const W2 = Rig.at(R.mat(), W1, 0, 0, -QWL, sd * 0.2 + w2 * 0.25, -0.35 * rise + w1 * 0.2 - 0.05, 0, sd > 0 ? 0.85 : 0.45);
          R.mesh(WHIP, W1, O); R.mesh(WHIP, W2, O);
          if (sd > 0) R.mesh(WHIP, Rig.at(R.mat(), W2, 0, 0, -QWL, 0.15 + w1 * 0.3, -0.3 * rise + w2 * 0.25, 0, 0.85), O);
        }
        // the hind body hangs from the chest and lies along the ground behind her, swinging wide as she turns
        A.wag += (max(-0.45, min(0.45, -rg.turn * 0.4)) - A.wag) * ez;
        let hy = TAIL[1] + L - base, prev = pitch, ps = 1, PM = M;
        O.gloss = 0.7;
        for (let k = 0; k < 4; k++) {
          A.sl[k] += ((dead ? -0.07 : Math.asin(max(-0.1, min(0.93, (hy - DEPTH[k]) / SEGL)))) - A.sl[k]) * ez;
          const sl = A.sl[k], pulse = 1 + 0.035 * sin(T * (1.2 + 1.8 * rise) - k * 1.3) * live;
          const AM = Rig.at(R.mat(), PM, 0, k ? 0 : TAIL[1], k ? SEGL : TAIL[2], A.wag * WAG[k] * live, sl - prev, 0, pulse / ps);
          R.mesh(ABD[k], AM, O);
          hy -= SEGL * sin(sl); prev = sl; ps = pulse; PM = AM;
        }
        O.gloss = 0.5;
        for (let i = 0; i < 6; i++) {
          const k = i >> 1, sd = LEGS.side[i], l = LEG[k];
          let P = Rig.leg(rg, i), G = M0, flat = rg.mode ? 0.3 : 1;            // (G: the surface its foot lies flat on)
          if (!rg.mode) {
            // asleep, her legs lie folded beside her, knees out (the front pair's forward, the others' back along her); as
            // she rises the feet go out to where they stand and the knees come up
            Rig.pt(S, 0, M0, FOLD[k][0] * sd, 0.25, FOLD[k][1]);
            const up = FOLD[k][2] + (1 - FOLD[k][2]) * rise, out = sd * (1 - 0.5 * rise), f = rg.f, o = i * 8;
            let fx = S[0] + (f[o] - S[0]) * rise, fy = S[1] + (f[o + 1] - S[1]) * rise, fz = S[2] + (f[o + 2] - S[2]) * rise;
            if (hover) {
              // This foot's own ground: it steps up or down to what is under it. With nothing there (or only something too
              // far down to reach) it takes hold of what her body is over instead: on its edge, or as far down its side
              // as the foot is out past the edge. A.fg: the height of its ground, and how far it has gone over to holding on.
              const q = below(fx, b.y + 9, fz), gb = A.box, own = q && q.y1 > A.y0 + L - 19.5, e = 1 - exp(-rg.dt * 16), hgt = fy - A.y0;
              A.fg[i * 2] += ((own ? q.y1 : gb ? gb.y1 : g) - A.fg[i * 2]) * e; A.fg[i * 2 + 1] += ((own || !gb ? 0 : 1) - A.fg[i * 2 + 1]) * e;
              const w = A.fg[i * 2 + 1];
              fy = A.fg[i * 2] + hgt;
              if (w > 0.001 && gb) {
                const cx = max(gb.x0, min(gb.x1, fx)), cz = max(gb.z0, min(gb.z1, fz)), d = hypot(fx - cx, fz - cz), nx = d > 0.01 ? (fx - cx) / d : 0, nz = d > 0.01 ? (fz - cz) / d : 0;
                fx += (cx + nx * hgt - fx) * w; fy += (gb.y1 + (d > 0.01 ? -min(d, 16) : hgt) - fy) * w; fz += (cz + nz * hgt - fz) * w;
                FACE[4] = M0[4] * (1 - w) + nx * w * s; FACE[5] = M0[5] * (1 - w) + (d > 0.01 ? 0 : w * s); FACE[6] = M0[6] * (1 - w) + nz * w * s; G = FACE;
              }
              if (!k && tall > 0.01) {         // reared up, her front legs reach out over the player, and sway
                Rig.pt(S, 3, M, sd * (8.5 + near), 8.5 + sin(T * 1.9 + sd * 1.3) * 1.5, -21 - near * 2 + sin(T * 2.6 + sd) * 1.3);
                fx += (S[3] - fx) * tall; fy += (S[4] - fy) * tall; fz += (S[5] - fz) * tall; flat = 1 - tall;
              }
            }
            P = ik(P[0], P[1], P[2], fx, fy, fz, l.a * s, l.b * s, M0[4] * up + M0[0] * out, M0[5] * up + M0[1] * out, M0[6] * up + M0[2] * out);
          }
          R.mesh(THIGH[k], Rig.bone(R.mat(), P, 0, sd, s), O); R.mesh(SHIN[k], Rig.bone(R.mat(), P, 1, sd, s), O); R.mesh(TOE, toe(R.mat(), G, P, sd, s, flat), O);
        }
        shine(b, GLINT, HM, EYE_AT[0], EYE_AT[1], EYE_AT[2] - 0.75, GLOW, 60, 0.25 + 0.75 * rise);
      }
    };
  }

  // ================= the egg sac: a heap of eggs 9 across and 8 high, tied down with silk =================
  {
    const SHELL = [0.88, 0.82, 0.6], PALE = [0.99, 0.96, 0.84], VEIN = [0.55, 0.13, 0.1], GRUB = [0.03, 0.015, 0.015], OOZE = [0.45, 0.5, 0.1];
    // The texture: (0,0) an egg's skin, thin and veined; (1,0) silk; (0,1) what is inside an egg; (1,1) what runs out of it.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, grain = R.h2(px, py, 91) - 0.5;
      if (!cx && !cy) {
        const a = abs(R.fbm(x, y, 4, 4, 93, 3) - 0.5), c = abs(R.fbm(x, y, 9, 9, 97, 2) - 0.5);
        return mix(mix(SHELL, PALE, R.fbm(x, y, 3, 3, 95, 2)), VEIN, max(step(0.022, 0.004, a) * 0.8, step(0.012, 0.003, c) * 0.4));
      }
      if (!cy) return mix([0.62, 0.62, 0.6], [0.98, 0.98, 0.95], sat(step(0.14, 0.01, abs(R.fbm(x, y, 14, 2, 99, 3) - 0.5)) * 0.8 + 0.25 + grain * 0.2));
      if (!cx) return mix(GRUB, [0.2, 0.07, 0.04], sat((fr(y * 8) < 0.3 ? 0.7 : 0) + grain * 0.3));
      return mix(OOZE, [0.72, 0.78, 0.3], R.fbm(x, y, 4, 4, 101, 3));
    }, 256);
    const egC = m => K.cell(m, 0, 0, 2), skC = m => K.cell(m, 1, 0, 2), grC = m => K.cell(m, 0, 1, 2), ozC = m => K.cell(m, 1, 1, 2);

    // where the eggs lie: [x, y, z, size, and how it is turned]. Five on the surface, three on those, one on top.
    const EGGS = [];
    for (let k = 0; k < 9; k++) {
      const a = k < 5 ? k * 1.2566 + 0.3 : k * 2.0944 + 0.9, r = k < 5 ? 2.45 : k < 8 ? 1.3 : 0.1;
      EGGS.push([cos(a) * r, k < 5 ? 1.9 : k < 8 ? 4.3 : 6.2, sin(a) * r, (k < 5 ? 1.75 : k < 8 ? 1.65 : 1.5) + rnd(k) * 0.25, rnd(k + 9) * 6.3, (rnd(k + 18) - 0.5) * 0.7, (rnd(k + 27) - 0.5) * 0.7]);
    }
    const N = EGGS.length, TIES = 9;
    const egg = lo => egC(K.turn(K.ellipsoid(1, 1, 1.25, lo ? { lo } : { around: 10, along: 7 }), 0, PI / 2, 0));       // (standing on end)
    const EGG = R.addMesh(egg(false));
    // the thing inside: curled up, with a head
    const GRUBM = R.addMesh(grC(K.join(K.tube([[0.42, -0.25, 0], [0.2, -0.5, 0.05], [-0.25, -0.42, 0], [-0.48, 0, -0.05], [-0.3, 0.42, 0], [0.1, 0.5, 0.05]], [0.1, 0.2, 0.26, 0.27, 0.24, 0.17], { sides: 5, sub: 2 }),
      K.move(K.ellipsoid(0.23, 0.2, 0.22, { lo: true }), 0.33, 0.42, 0.05))));
    // the pad of silk under the heap, ragged at the edge
    const MAT = R.addMesh(skC(K.warp(K.ellipsoid(3.5, 0.7, 3.5, { around: 18, along: 6, arc: [0.25, 0.75] }), q => { const a = atan2(q[2], q[0]), k = 1 + (0.25 * sin(a * 5 + 1) + 0.12 * sin(a * 9 + 2)) * sat(1 - q[1] * 2); q[0] *= k; q[2] *= k; })));
    // a tie: three threads from one point on the heap, parting towards where they hold (the mesh runs from the origin to z = -1, see strand)
    const TIE = R.addMesh(skC(K.join([[0, 0], [0.9, 0.05], [-0.7, 0.15]].map(e => K.tube([[0, 0, 0], [e[0], e[1], -1]], [0.07, 0.045], { sides: 3, caps: 0 })))));
    const FAR = R.addMesh(K.join(skC(K.ellipsoid(4.4, 0.9, 4.4, { lo: true, arc: [0.25, 0.75] })), EGGS.map(e => K.move(K.scale(egg(true), e[3]), e[0], e[1], e[2]))));
    // burst: the skins lie open and flat where the eggs were
    const HUSK = R.addMesh(K.join(skC(K.ellipsoid(4.4, 0.7, 4.4, { lo: true, arc: [0.25, 0.75] })), EGGS.map((e, k) => {
      const flat = K.scale(K.turn(K.ellipsoid(1, 1, 1.2, { around: 9, along: 5, arc: [-0.32, 0.32] }), rnd(k + 40) * 6, PI / 2 + (rnd(k + 50) - 0.5) * 1.2, 0), e[3] * 1.15, e[3] * 0.5, e[3] * 1.15);
      return egC(K.move(flat, e[0] * 1.25, 0.75 + (k < 5 ? 0 : k < 8 ? 0.7 : 1.2), e[2] * 1.25));
    })));
    const POOL = R.addMesh(ozC(K.panel([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => { const a = k * 0.5236, r = 5.2 + 1.9 * sin(k * 2.3) + 1.1 * sin(k * 5.1); return [cos(a) * r, sin(a) * r]; }), { y: 0.06 })));
    const SILK = [1.5, 1.5, 1.5], WET = [1, 1, 1];

    // Where a tie holds on: the first six run out over the surface the sac sits on (as far as it goes), the rest up and
    // out to whatever is near enough. A.tie: 4 numbers each (the place, and whether it found a hold).
    function tie(A, j, M, s) {
      const t = A.tie, o = j * 4, a = j * 2.3 + A.turn, ca = cos(a), sa = sin(a), ux = M[4] / s, uy = M[5] / s, uz = M[6] / s;
      const dx = (M[0] * ca + M[8] * sa) / s, dy = (M[1] * ca + M[9] * sa) / s, dz = (M[2] * ca + M[10] * sa) / s;
      t[o + 3] = 0;
      if (j < 6) {
        for (let d = 7.5 + 4.5 * rnd(j + A.turn); d > 4.6; d *= 0.75) {
          const x = M[12] + dx * d, y = M[13] + dy * d, z = M[14] + dz * d;
          if (pointSolid(x - ux * 0.7, y - uy * 0.7, z - uz * 0.7) && !pointSolid(x + ux * 0.7, y + uy * 0.7, z + uz * 0.7)) { t[o] = x + ux * 0.05; t[o + 1] = y + uy * 0.05; t[o + 2] = z + uz * 0.05; t[o + 3] = 1; return; }
        }
      } else {
        const el = 0.5 + 0.9 * rnd(j + 3 + A.turn), ce = cos(el), se = sin(el), fx = dx * ce + ux * se, fy = dy * ce + uy * se, fz = dz * ce + uz * se;
        for (let d = 6; d < 30; d++) {
          const x = M[12] + ux * 4 + fx * d, y = M[13] + uy * 4 + fy * d, z = M[14] + uz * 4 + fz * d;
          if (pointSolid(x, y, z)) { t[o] = x - fx * 0.6; t[o + 1] = y - fy * 0.6; t[o + 2] = z - fz * 0.6; t[o + 3] = 1; return; }
        }
      }
    }

    MODELS.nest = {
      corpse: 9,
      draw(b) {
        const lod = Rig.lod(b, 16);
        if (!lod) return;
        const dead = b.corpse !== undefined, left = b.corpseT - b.corpse;
        Rig.solid(O, b, TEX, 1.2);
        if (lod === 1 && !dead) { O.gloss = 0.5; R.mesh(FAR, Rig.place(R.mat(), b), O); return; }
        const rg = Rig.update(b, undefined, left < 0.4 ? max(0.02, left / 0.4) : 1), M = rg.M, T = rg.T, s = rg.s;
        if (dead) {
          // the husk: it falls in on itself in a moment, and what was in it runs out over the ground
          const c = b.corpse, fall = 1 + 1.3 * (1 - step(0, 0.3, c)), HM = Rig.at(R.mat(), M, 0, 0, 0, 0, 0, 0);
          HM[4] *= fall; HM[5] *= fall; HM[6] *= fall;
          O.gloss = 0.35; R.mesh(HUSK, HM, O);
          O.tint = WET; O.gloss = 1; O.alpha = 0.82;
          R.mesh(POOL, Rig.at(R.mat(), M, 0, 0, 0, rg.seed * 6, 0, 0, 0.3 + 0.7 * step(0.1, 3.5, c)), O);
          return;
        }
        const A = b.anim || (b.anim = { ph: rg.seed * 6, shake: 0, hp: b.hp || 1, tie: new Float32Array(TIES * 4), turn: rg.seed * 6, n: -1, x: 1e9, y: 0, z: 0, t: 0, ord: new Uint8Array(N), far: new Float32Array(N) });
        // it pulses slowly, faster as the player comes near; a hit sets it shaking
        A.ph += rg.dt * (1.5 + 6.5 * step(140, 30, rg.td));
        A.shake = max(A.shake * exp(-rg.dt * 5), rg.hit);
        A.hp = max(A.hp, b.hp || 0);
        const beat = sin(A.ph), sh = A.shake, gone = floor((1 - sat((b.hp || 0) / A.hp)) * 6.99);       // as it is shot to pieces, eggs burst one by one, from the top
        // its ties: all found when first drawn (or if it has been moved), then one looked at again every quarter second, in case the world was cut
        if (abs(M[12] - A.x) + abs(M[13] - A.y) + abs(M[14] - A.z) > 1) { A.x = M[12]; A.y = M[13]; A.z = M[14]; for (let j = 0; j < TIES; j++) tie(A, j, M, s); }
        else if ((A.t += rg.dt) > 0.25) { A.t = 0; A.n = (A.n + 1) % TIES; tie(A, A.n, M, s); }
        O.gloss = 0.3; O.alpha = 0.7; R.mesh(MAT, M, O);
        O.alpha = 1;
        const B = Rig.at(R.mat(), M, sin(T * 61) * 0.22 * sh, 0, cos(T * 47) * 0.22 * sh, 0, 0, 0, 1 + 0.03 * beat + 0.05 * sh * sin(T * 80));
        // what is inside each egg (solid: drawn first, to show through the skins)
        const E = R.cam.E;
        for (let k = 0; k < N; k++) {
          const e = EGGS[k], wr = A.ph * (0.35 + 0.2 * rnd(k)) + k * 2.1;
          Rig.pt(S, 0, B, e[0], e[1], e[2]);
          A.far[k] = hypot(S[0] - E[0], S[1] - E[1], S[2] - E[2]); A.ord[k] = k;
          if (k >= N - gone) continue;
          O.gloss = 0.6;
          R.mesh(GRUBM, Rig.at(R.mat(), B, e[0], e[1] - 0.1 * e[3], e[2], wr * 0.5 + sin(wr * 2.3) * 0.5, sin(wr) * 0.6, e[4] + wr * 0.3, e[3] * (1.25 + 0.09 * sin(wr * 3.1))), O);
        }
        // the skins, furthest first (they are see-through)
        for (let i = 1; i < N; i++) { const k = A.ord[i]; let j = i; while (j && A.far[A.ord[j - 1]] < A.far[k]) { A.ord[j] = A.ord[j - 1]; j--; } A.ord[j] = k; }
        O.gloss = 0.9;
        for (let i = 0; i < N; i++) {
          const k = A.ord[i], e = EGGS[k], EM = Rig.at(R.mat(), B, e[0], e[1], e[2], e[4], e[5] + sin(T * 53 + k) * 0.15 * sh, e[6], e[3] * (1 + 0.06 * sin(A.ph + k * 1.9)));
          if (k >= N - gone) { EM[4] *= 0.3; EM[5] *= 0.3; EM[6] *= 0.3; O.alpha = 0.9; } else O.alpha = 0.5;
          R.mesh(EGG, EM, O);
        }
        O.tint = SILK; O.gloss = 0.5; O.alpha = 0.85;
        for (let j = 0; j < TIES; j++) {
          const o = j * 4, a = j * 2.3 + A.turn;
          if (!A.tie[o + 3]) continue;
          Rig.pt(S, 0, B, cos(a) * (j < 6 ? 3 : 1.4), j < 6 ? 2.4 : 5.6, sin(a) * (j < 6 ? 3 : 1.4));
          strand(TIE, S[0], S[1], S[2], A.tie[o], A.tie[o + 1], A.tie[o + 2], 1);
        }
      }
    };
  }
})();
