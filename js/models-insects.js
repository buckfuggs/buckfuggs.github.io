// Tiny Bug Hunter — how the insects look: roach, ant, brute (a stag beetle), spitter (a bombardier beetle), fly, larva,
// moth, silverfish, and the Jumper (a camel cricket, one of js/prowler.js's big ones). Meshes built with MeshKit, walked by Rig, drawn with R.mesh.
//
// HOW TO MAKE A MODEL (the roach below is the worked example; read it top to bottom)
//  1. Size. The bug's box is DEFS[type]: r is half its width, h its height, its feet are at y = 0 and it faces -z.
//     Shots are tested against that box, so fill it: body about 2 r long, legs out to about r, back near h.
//  2. Paint ONE texture for the whole creature with R.addTexture, cut into squares (an atlas): shell, belly, legs,
//     eyes... Each mesh part is sent to its square with MeshKit.cell. One texture means one R.mesh call can draw
//     many parts. Paint with R.fbm (soft blotches) and R.h2 (speckle); the comments on each MeshKit shape say where
//     u and v land, so bands and stripes come out where you paint them. Keep every number you return inside
//     0..1: the renderer does not clip them, and one over 1 comes out black. Under the test harness a texture is
//     a single pixel: the paint function is called once, with zeros.
//  3. Build the meshes ONCE, at load: one mesh for everything that moves together (the roach's trunk, wing cases,
//     shield, hip joints and tail prongs are a single mesh), one for each piece that moves on its own. A piece that
//     turns about a joint is built with that joint at the origin; a bone runs along -z from its joint (see Rig.bone).
//  4. Describe the legs with Rig.legs: hips, resting feet, lengths. Keep feet within reach (see rig.js).
//  5. draw(bug), every frame: Rig.lod first (off screen: return; far away: one cheap mesh placed with Rig.place).
//     Otherwise rg = Rig.update(bug, LEGS), then R.mesh for the body at rg.M, for parts at Rig.at(...), for legs
//     at Rig.bone / Rig.toe (or Rig.elbow for a one-piece leg, as the ant has). Use ONE options object, filled in by
//     Rig.solid (the bug's light, or the flash when it is hit), and change its gloss between calls; take matrices
//     from R.mat(). Nothing in draw should make a new array or object.
//  6. Life: drive every idle motion from rg.T (never from the wall clock, and not from bug.t, which starts at a
//     random moment), make the head and feelers follow rg.tx, rg.ty, rg.tz when rg.td is small, fade motions out with
//     rg.curl when it dies, and finish with Rig.eyes: two points of light when it stands in the dark. Give
//     MODELS[type] a `corpse` time in seconds and the game keeps the body lying there.
//  Count your R.mesh calls: about 40 at most for something the size of a roach, 15 for an ant.
(function () {
  'use strict';
  const K = MeshKit, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, atan2 = Math.atan2, hypot = Math.hypot, sqrt = Math.sqrt, floor = Math.floor, PI = Math.PI;
  const fr = v => v - floor(v), sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const step = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };       // 0 at a, 1 at b, eased
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const ramp = (cols, t) => { const k = sat(t) * (cols.length - 1), i = min(cols.length - 2, floor(k)); return mix(cols[i], cols[i + 1], k - i); };
  // the one bag of options handed to R.mesh (it reads them at once: Rig.solid fills it in), and room for three points
  const O = { tex: 0, tint: null, lit: null, gloss: 0, glow: false, alpha: 1 }, S = new Float32Array(9);

  // ================= the roach: 10 long, 9 across the legs, back at 3.4 =================
  {
    const DARK = [0.10, 0.035, 0.018], MAHOG = [0.36, 0.13, 0.05], AMBER = [0.66, 0.34, 0.11], PALE = [0.80, 0.60, 0.30], SHELL = [DARK, MAHOG, AMBER];
    // The texture: four squares. (0,0) wing cases, (1,0) the shield behind the head, (0,1) belly plates,
    // and (1,1) cut in four again: legs, face, eye, feeler rings.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, grain = R.h2(px, py, 7) - 0.5;
      if (!cx && !cy) {                                          // wing cases: x across both wings (0.5 the seam), y from shoulder to tip
        const side = abs(x - 0.5) * 2, rib = abs(fr(side * 9 + R.fbm(x, y, 3, 2, 23) * 1.2 - y * 0.6) - 0.5);
        let t = 0.24 + 0.5 * R.fbm(x, y, 4, 3, 21) + grain * 0.1 - (rib < 0.07 ? 0.14 : 0) - step(0.6, 1, y) * 0.22;
        if (side < 0.035) t -= 0.3;
        return mix(ramp(SHELL, t), PALE, step(0.72, 0.95, side) * (1 - step(0.15, 0.5, y)) * 0.5);       // a pale streak along each shoulder
      }
      if (!cy) {                                                 // the shield, seen from above: dark, a pale band inside its rim, two smeared pale sockets
        const dx = (x - 0.5) * 2, dy = (y - 0.5) * 2, blot = R.fbm(x, y, 5, 5, 31) - 0.5, r = hypot(dx, dy) + blot * 0.35;
        const band = step(0.64, 0.76, r) * step(1.0, 0.9, r), socket = step(0.2, 0.08, hypot(abs(dx) - 0.25 + dy * 0.15, (dy + 0.02) * 1.7) + blot * 0.2);
        return mix(mix(ramp(SHELL, 0.12 + 0.4 * R.fbm(x, y, 6, 6, 33) + grain * 0.12), AMBER, band * 0.85), AMBER, socket * 0.4);
      }
      if (!cx) {                                                 // belly: x 0.5 is the middle of the belly, y runs back; a dark edge to every plate
        const seg = fr(y * 10), flank = abs(x - 0.5) * 2;
        const t = 0.5 + 0.25 * R.fbm(x, y, 6, 8, 41) + grain * 0.1 - flank * 0.3 - (seg > 0.85 ? 0.3 : (seg - 0.4) * 0.12);
        return mix(ramp(SHELL, t), PALE, (1 - flank) * 0.18);
      }
      const a = fr(x * 2), b = fr(y * 2);
      if (y < 0.5 && x < 0.5) return ramp(SHELL, 0.4 + 0.25 * R.fbm(a, b, 4, 6, 51) + grain * 0.12 - (b < 0.1 || b > 0.9 ? 0.2 : 0));       // legs: darker at the joints
      if (y < 0.5) {                                             // face, seen from the front: a pale band over the mouth, two pale spots between the feelers
        const c = ramp(SHELL, 0.2 + 0.3 * R.fbm(a, b, 5, 5, 53) + grain * 0.1);
        return mix(mix(c, PALE, step(0.1, 0.16, b) * step(0.36, 0.28, b) * 0.6), PALE, step(0.06, 0.035, hypot(abs(a - 0.5) - 0.15, b - 0.66)));
      }
      if (x < 0.5) { const f = (floor(a * 14) + floor(b * 14)) & 1; return [0.06 + f * 0.035, 0.018, 0.014]; }                                // eye: near black, faceted
      return fr(b * 30) < 0.5 ? DARK : mix(DARK, MAHOG, 0.7);                                                                               // feelers: fine rings
    }, 256);
    const wingC = m => K.cell(m, 0, 0, 2), shieldC = m => K.cell(m, 1, 0, 2), bellyC = m => K.cell(m, 0, 1, 2);
    const legC = m => K.cell(m, 2, 2, 4), faceC = m => K.cell(m, 3, 2, 4), eyeC = m => K.cell(m, 2, 3, 4), feelC = m => K.cell(m, 3, 3, 4);

    // the legs of the right side: hip, resting foot (the end of the shin, just off the ground), thigh, shin, foot piece, thickness
    const LEG = [
      { hip: [0.95, 1.2, -2.9], foot: [3.0, 0.1, -4.2], a: 2.0, b: 2.3, toe: 1.3, w: 0.85 },
      { hip: [1.15, 1.15, -1.6], foot: [4.4, 0.1, -1.3], a: 2.5, b: 2.9, toe: 1.5, w: 1 },
      { hip: [1.1, 1.15, -0.3], foot: [3.5, 0.1, 3.4], a: 3.1, b: 3.9, toe: 1.8, w: 1.15 }];
    const KNEE = [0.8, 0.7], BACK = 3.4;
    const LEGS = Rig.legs(LEG, { step: 3, lift: 0.7, bob: 0.07, sway: 0.03, back: BACK, flinch: 0.5, knee: KNEE });

    // ---- the body: everything that never moves against the rest, in one mesh ----
    // each row: [z, half width, height above the middle, depth below it, the middle's y]
    const trunk = [[-3.7, 0.7, 0.5, 0.55, 1.85], [-3.0, 1.5, 0.9, 0.85, 1.9], [-1.6, 1.95, 1.1, 0.95, 1.95], [0.2, 2.15, 1.15, 1.0, 1.95], [2.0, 2.1, 1.1, 0.95, 1.9], [3.5, 1.5, 0.8, 0.7, 1.8], [4.4, 0.7, 0.45, 0.4, 1.7], [4.75, 0, 0, 0, 1.7]];
    const wings = [[-2.0, 1.9, 1.2, 1.2, 2.05], [-1.0, 2.3, 1.33, 1.33, 2.05], [1.0, 2.4, 1.33, 1.33, 2.0], [3.0, 2.05, 1.15, 1.15, 1.9], [4.4, 1.3, 0.8, 0.8, 1.8], [5.1, 0.6, 0.45, 0.45, 1.75], [5.4, 0, 0, 0, 1.75]];
    const shield = [[-4.6, 0, 0, 0, 2.1], [-4.45, 0.85, 0.3, 0.12, 2.13], [-3.9, 1.6, 0.8, 0.3, 2.1], [-3.0, 2.1, 1.2, 0.45, 2.05], [-2.2, 2.2, 1.33, 0.5, 2.05], [-1.7, 2.05, 1.3, 0.42, 2.05]];
    const body = lo => K.join(
      bellyC(K.loft(trunk, { arc: [-0.32, 0.32], around: lo ? 5 : 9, lo })),                       // open on top: the wing cases cover it
      wingC(K.loft(wings, { arc: [0.2, 0.8], around: lo ? 5 : 9, square: 2.4, lo })),            // a shell over the back
      shieldC(K.uvFlat(K.loft(shield, { around: lo ? 6 : 12, lo }), 'y')));                       // a lens, hooding the head
    const head = lo => K.join(
      faceC(K.uvFlat(K.warp(K.ellipsoid(0.9, 1.0, 0.62, lo ? { lo } : { around: 10, along: 5 }), q => { if (q[1] < 0) q[0] *= 1 + 0.3 * q[1]; }, 3), 'z')),      // narrower towards the mouth
      K.both(eyeC(K.move(K.turn(K.ellipsoid(0.3, 0.5, 0.42, lo ? { lo } : { around: 8, along: 4 }), 0.3, 0, 0.25), 0.66, 0.3, -0.15))));
    const HEAD_AT = [0, 1.3, -4.0];
    const TORSO = R.addMesh(K.join(body(false),
      LEG.map(l => K.both(legC(K.move(K.ellipsoid(0.5, 0.36, 0.7, { lo: true }), l.hip[0] - 0.25, l.hip[1] - 0.05, l.hip[2])))),             // hip joints
      K.both(feelC(K.tube([[0.45, 1.75, 4.3], [0.8, 1.9, 5.1], [1.15, 1.95, 5.9]], [0.15, 0.11, 0], { sides: 4, caps: 0 })))));              // the two prongs at the tail
    const HEAD = R.addMesh(K.join(head(false), legC(K.move(K.ellipsoid(0.38, 0.28, 0.3, { lo: true }), 0, -0.9, -0.18))));
    // a jaw and a pair of mouth feelers, made for the right side with their joints at the origin
    const JAW = R.addMesh(legC(K.join(K.tube([[0, 0, 0], [0.1, -0.26, -0.24], [-0.14, -0.5, -0.34]], [0.17, 0.12, 0], { sides: 4, caps: 0 }), K.spike([0, -0.3, -0.26], [-0.18, -0.36, -0.36], 0.06))));
    const PALP = R.addMesh(feelC(K.join(K.tube([[0, 0, 0], [0.22, -0.3, -0.12], [0.16, -0.62, -0.34]], [0.07, 0.055, 0.035], { sides: 3 }), K.tube([[-0.12, 0.02, 0.05], [-0.02, -0.25, -0.05], [-0.06, -0.45, -0.22]], [0.06, 0.045, 0.03], { sides: 3 }))));
    // a feeler: four thin pieces, each hinged to the one before
    const FEEL_LEN = 2.5, FEEL = [[0.085, 0.07], [0.07, 0.055], [0.055, 0.04], [0.04, 0.016]].map(r => R.addMesh(feelC(K.tube([[0, 0, 0.04], [0, 0, -FEEL_LEN]], r, { sides: 4, caps: 0 }))));
    // bones, three sizes: a flattened thigh, a shin with spines, a thin foot piece ending in two claws
    const THIGH = LEG.map(l => R.addMesh(legC(K.tube([[0, 0, 0.1], [0, 0.1 * l.w, -l.a * 0.45], [0, 0, -l.a]], [0.3 * l.w, 0.36 * l.w, 0.2 * l.w], { sides: 5, oval: 0.72, sub: 2 }))));
    const SHIN = LEG.map(l => {
      const parts = [K.tube([[0, 0, 0], [0, 0, -l.b]], [0.2 * l.w, 0.1 * l.w], { sides: 5 })];
      for (let i = 1; i <= 5; i++) {
        const z = -l.b * (0.1 + i * 0.15), s = i & 1 ? 1 : -1;
        parts.push(K.spike([0.08 * s, 0.1, z], [0.2 * s, 0.5 * l.w, z - 0.3], 0.055 * l.w), K.spike([0.1 * s, -0.08, z + 0.1], [0.42 * s * l.w, -0.15, z - 0.2], 0.05 * l.w));
      }
      return R.addMesh(legC(K.join(parts)));
    });
    const TOE = LEG.map(l => R.addMesh(legC(K.join(K.tube([[0, 0, 0], [0, -0.04, -l.toe * 0.5], [0, -0.05, -l.toe]], [0.09, 0.075, 0.05], { sides: 4, caps: [0, 2] }),
      K.spike([0.02, -0.05, -l.toe], [0.16, -0.1, -l.toe - 0.28], 0.04), K.spike([-0.02, -0.05, -l.toe], [-0.16, -0.1, -l.toe - 0.28], 0.04)))));
    // where the right eye shines in the dark, and how big: in the head's space, and (for the far-away version) in the body's
    const EYE = [0.76, 0.36, -0.5, 0.13], EYE_FAR = [0.76, 1.66, -4.5, 0.13], GLOW = [1, 0.42, 0.12];
    // The far-away version: the whole roach in one coarse mesh, legs and all, in two poses that are swapped to make it scuttle.
    const FAR = [0, 1].map(k => R.addMesh(K.join(body(true), K.move(head(true), HEAD_AT[0], HEAD_AT[1], HEAD_AT[2]),
      K.both(feelC(K.tube([[0.33, 1.65, -4.5], [1.5, 2.5, -7], [3, 2.3, -9.5]], [0.09, 0.07, 0.03], { sides: 3, caps: 0 }))),
      LEG.map((l, i) => [1, -1].map(s => {
        const hip = [l.hip[0] * s, l.hip[1], l.hip[2]], foot = [l.foot[0] * s, 0.1, l.foot[2] + ((i + (s < 0) + k) & 1 ? 0.9 : -0.9)], out = hypot(foot[0] - hip[0], foot[2] - hip[2]);
        return legC(K.tube([hip, Rig.knee(hip, foot, l.a, l.b, s, KNEE), foot, [foot[0] + (foot[0] - hip[0]) / out * l.toe, 0.05, foot[2] + (foot[2] - hip[2]) / out * l.toe]], [0.32 * l.w, 0.24 * l.w, 0.12, 0.05], { sides: 3, caps: 0 }));
      })))));

    // its hind wings, for the Megaroach in flight (js/megaroach.js sets bug.wings, 0..1): a thin clear leaf from a hinge at the origin, back along +z
    const WING = R.addMesh(wingC(K.move(K.ellipsoid(1.7, 0.05, 3.4, { lo: true }), 0, 0, 3.2)));
    // make(Z, look): the roach drawn Z times its size (Z 1: the roach). look: { corpse (seconds), shade (its darkness) } for a big one
    const make = (Z, look) => ({
      corpse: look ? look.corpse : 6,
      draw(b) {
        const lod = Rig.lod(b, 13 * Z, 250 * Math.sqrt(Z));
        if (!lod) return;
        if (lod === 1) {
          const M = Rig.place(R.mat(), b, BACK, Z);
          Rig.solid(O, b, TEX, look ? look.shade : undefined); O.gloss = 0.6;
          R.mesh(FAR[b.corpse === undefined && b.moving && (b.t * 9 & 1) ? 1 : 0], M, O);
          Rig.eyes(O, b, M, EYE_FAR, GLOW);
          return;
        }
        const left = b.corpseT - b.corpse, rg = Rig.update(b, LEGS, (left < 0.4 ? max(0.02, left / 0.4) : 1) * Z), M = rg.M, T = rg.T, live = 1 - rg.curl;      // it shrivels away at the very end
        // a shiver now and then while it stands: the body trembles on its planted legs
        const sh = fr(T * 0.29 + rg.seed * 5);
        if (!rg.mode && rg.walk < 0.2 && sh < 0.05) { const k = sin(T * 85) * sin(sh * 20 * PI) * 0.06; M[12] += M[4] * k; M[13] += M[5] * k; M[14] += M[6] * k; }
        Rig.solid(O, b, TEX, look ? look.shade : 0.88 + rg.seed * 0.24); O.gloss = 0.9;
        R.mesh(TORSO, M, O);

        // the head: it looks about, and turns to you when you are close
        const near = step(85 * Z, 45 * Z, rg.td) * live, toYou = atan2(rg.tx, -rg.tz);
        const HM = Rig.at(R.mat(), M, HEAD_AT[0], HEAD_AT[1], HEAD_AT[2], (max(-0.6, min(0.6, toYou)) * near + sin(T * 0.9) * 0.14 * (1 - near)) * live, -0.2 + sin(T * 1.7 + 1) * 0.05 * live, 0);
        O.gloss = 0.75; R.mesh(HEAD, HM, O);
        // the mouth never stops working: jaws open and shut (faster when it has you), the feelers under them paw the air
        const chew = (0.1 + (0.5 + 0.5 * sin(T * (6 + near * 9))) * 0.4) * live + rg.curl * 0.5, pw = 0.3 * live;
        O.gloss = 0.5;
        R.mesh(JAW, Rig.at(R.mat(), HM, 0.26, -0.76, -0.32, chew, 0, 0), O);
        R.mesh(JAW, Rig.mirror(Rig.at(R.mat(), HM, -0.26, -0.76, -0.32, -chew, 0, 0)), O);
        R.mesh(PALP, Rig.at(R.mat(), HM, 0.32, -0.8, -0.1, sin(T * 9) * pw, sin(T * 11 + 1) * pw, 0), O);
        R.mesh(PALP, Rig.mirror(Rig.at(R.mat(), HM, -0.32, -0.8, -0.1, sin(T * 8.3 + 2) * pw, sin(T * 12 + 3) * pw, 0)), O);

        // the feelers: always sweeping, each to its own rhythm, a wave running out along them; near you they both
        // swing round to point at you and quiver; dead, they fall out to the sides
        O.gloss = 0.25;
        for (let s = -1; s <= 1; s += 2) {
          const ph = s > 0 ? 0 : 1.9, droop = -0.16 * (1 - near * 0.6);
          let yaw = s * 0.5 + sin(T * 1.1 + ph) * 0.42 + sin(T * 2.7 + ph * 2) * 0.14, pitch = 0.42 + sin(T * 1.6 + ph) * 0.2;
          yaw += (max(-1.3, min(1.3, toYou)) + s * 0.12 + sin(T * 23 + ph) * 0.05 - yaw) * near;
          pitch += (atan2(rg.ty - 3.5, hypot(rg.tx, rg.tz)) + 0.2 - pitch) * near;                 // (rg.ty is your head; the droop along the feeler brings its tip to your chest)
          yaw += (s * 1.3 - yaw) * rg.curl; pitch += (0.2 - pitch) * rg.curl;
          Rig.pt(S, 0, HM, s * 0.33, 0.35, -0.5);
          let A = Rig.at(R.mat(), M, 0, 0, 0, yaw, pitch, 0);
          A[12] = S[0]; A[13] = S[1]; A[14] = S[2];
          R.mesh(FEEL[0], A, O);
          for (let j = 1; j < 4; j++) {
            A = Rig.at(R.mat(), A, 0, 0, -FEEL_LEN, (s * 0.06 + sin(T * 1.1 + ph - j * 0.6) * 0.2) * live, droop + sin(T * 1.6 + ph - j * 0.7) * 0.13 * live, 0);
            R.mesh(FEEL[j], A, O);
          }
        }

        O.gloss = 0.55;
        for (let i = 0; i < 6; i++) {
          const J = Rig.leg(rg, i), sd = LEGS.side[i], k = i >> 1;
          R.mesh(THIGH[k], Rig.bone(R.mat(), J, 0, sd, rg.s), O); R.mesh(SHIN[k], Rig.bone(R.mat(), J, 1, sd, rg.s), O); R.mesh(TOE[k], Rig.toe(R.mat(), rg, J, sd, rg.s), O);
        }
        // the hind wings, spread out from under the wing cases and beating, while it flies (bug.wings 0..1)
        const w = b.wings > 0 && b.corpse === undefined ? min(1, b.wings) : 0;
        if (w) {
          O.gloss = 0.9; O.alpha = 0.45;
          for (let s = -1; s <= 1; s += 2) {
            const A = Rig.at(R.mat(), M, s * 1.1, 3.2, -1.6, s * (0.25 + 0.75 * w), 0, s * (0.15 + sin(T * 38) * 0.55) * w);
            R.mesh(WING, s < 0 ? Rig.mirror(A) : A, O);
          }
          O.alpha = 1;
        }
        Rig.eyes(O, b, HM, EYE, GLOW);
      }
    });
    MODELS.roach = make(1);
    // the Megaroach (js/megaroach.js): the same roach four times over, darker, and slow to go away when it dies
    MODELS.megaroach = make(4, { corpse: 600, shade: 0.7 });
  }

  // ================= the ant: 3.6 long, 3.3 across the legs; cheap, because there are many =================
  {
    const BLACK = [0.05, 0.035, 0.03], DEEP = [0.17, 0.03, 0.02], RED = [0.5, 0.11, 0.05], GOLD = [0.75, 0.55, 0.25];
    // four squares: (0,0) head and chest, (1,0) the hind body, (0,1) legs, (1,1) black for eyes and jaws
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, grain = R.h2(px, py, 9) - 0.5;
      if (!cx && !cy) return mix(DEEP, RED, sat(0.4 + 0.4 * R.fbm(x, y, 6, 6, 61) + grain * 0.25));                    // dark blood red, pitted
      if (!cy) {                                                                                                       // almost black; a thin band of golden hairs at the back of each plate
        const c = mix(BLACK, DEEP, sat(0.3 + 0.4 * R.fbm(x, y, 5, 4, 63) + grain * 0.2));
        return fr(y * 4 + 0.15) > 0.84 ? mix(c, GOLD, 0.35 + grain * 0.4) : c;
      }
      if (!cx) return mix(DEEP, RED, sat(0.35 + grain * 0.3 + (y < 0.08 || (y > 0.45 && y < 0.55) ? 0.4 : 0)));       // legs: paler at the joints
      return [0.03, 0.02, 0.02];
    }, 128);
    const bodyC = m => K.cell(m, 0, 0, 2), hindC = m => K.cell(m, 1, 0, 2), legC = m => K.cell(m, 0, 1, 2), eyeC = m => K.cell(m, 1, 1, 2);

    const LEG = [
      { hip: [0.2, 0.72, -0.62], foot: [0.95, 0.05, -1.2], a: 0.9, b: 1.05 },
      { hip: [0.22, 0.7, -0.3], foot: [1.3, 0.05, -0.2], a: 1.0, b: 1.15 },
      { hip: [0.2, 0.7, 0.02], foot: [1.1, 0.05, 1.15], a: 1.2, b: 1.5 }];
    const KNEE = [0.7, 0.8], BACK = 1.3, NECK = [0, 0.95, -0.8], WAIST = [0, 0.82, 0.6];
    const LEGS = Rig.legs(LEG, { step: 1.2, lift: 0.3, bob: 0.03, sway: 0.04, back: BACK, flinch: 0.25, tMin: 0.085, knee: KNEE });

    const chest = lo => K.join(bodyC(K.loft([[-0.85, 0.12, 0.12, 0.12, 0.92], [-0.7, 0.27, 0.27, 0.22, 0.95], [-0.35, 0.3, 0.3, 0.24, 0.93], [0, 0.22, 0.22, 0.2, 0.86], [0.25, 0.2, 0.25, 0.18, 0.84], [0.42, 0.07, 0.1, 0.1, 0.8]], lo ? { lo } : { around: 8 })),
      bodyC(K.move(K.ellipsoid(0.1, 0.17, 0.1, { lo: true }), 0, 0.88, 0.5)));                                         // the knot of the waist
    // head and hind body are built round their joints (neck and waist), so that they can nod and wag
    const head = lo => K.move(K.join(bodyC(K.warp(K.ellipsoid(0.5, 0.4, 0.5, lo ? { lo } : { around: 8, along: 5 }), q => { q[0] *= 1 + 0.3 * q[2] / 0.5; }, 3)),         // wider at the back
      K.both(eyeC(K.move(K.ellipsoid(0.07, 0.1, 0.12, { lo: true }), 0.45, 0.05, -0.04)))), 0, 0.02, -0.4);
    const hind = lo => hindC(K.loft([[0, 0, 0, 0, 0], [0.12, 0.3, 0.28, 0.26, 0.02], [0.45, 0.5, 0.46, 0.42, 0.04], [0.8, 0.46, 0.42, 0.4, 0.02], [1.08, 0.24, 0.22, 0.22, -0.02], [1.2, 0, 0, 0, -0.04]], lo ? { lo } : { around: 8 }));
    // a jaw for the right side, its hinge at the origin: a flat black sickle with two teeth
    const jaw = K.join(K.tube([[0, 0, 0], [0.18, 0, -0.34], [0.03, -0.03, -0.7]], [0.12, 0.1, 0.012], { sides: 4, oval: 0.5, caps: 0, sub: 2 }), K.spike([0.13, 0, -0.22], [-0.03, 0, -0.25], 0.04), K.spike([0.11, 0, -0.38], [-0.06, 0, -0.45], 0.04));
    const JAW_AT = [0.17, -0.17, -0.76];
    // a leg in one piece (thigh, shin, a foot along the ground), posed as it stands and then skewed for Rig.elbow
    const limb = (l, s, lo) => {
      const hip = [l.hip[0] * s, l.hip[1], l.hip[2]], foot = [l.foot[0] * s, l.foot[1], l.foot[2]], knee = Rig.knee(hip, foot, l.a, l.b, s, KNEE), out = hypot(foot[0] - hip[0], foot[2] - hip[2]);
      const toe = [foot[0] + (foot[0] - hip[0]) / out * 0.36, 0.03, foot[2] + (foot[2] - hip[2]) / out * 0.36];
      return { hip, knee, foot, mesh: legC(K.join(K.tube([hip, knee], [0.085, 0.065], { sides: lo ? 3 : 4, caps: 0 }), K.tube([knee, foot, toe], [0.06, 0.045, 0.028], { sides: lo ? 3 : 4, caps: 0 }))) };
    };
    const CHEST = R.addMesh(chest(false)), HEAD = R.addMesh(head(false)), HIND = R.addMesh(hind(false)), JAW = R.addMesh(eyeC(jaw));
    const LIMB = LEG.map(l => { const q = limb(l, 1, false); return R.addMesh(K.skew(q.mesh, q.hip, q.knee, q.foot)); });
    // an elbowed feeler, in one piece too: root, elbow and tip as modelled (for the right side, in the head's space)
    const F0 = [0, 0, 0], F1 = [0.45, 0.3, -0.3], F2 = [0.55, 0.05, -1.15], FEEL_AT = [0.18, 0.22, -0.78];
    const FEEL = R.addMesh(K.skew(legC(K.join(K.tube([F0, F1], 0.045, { sides: 3, caps: 0 }), K.tube([F1, F2], [0.04, 0.06], { sides: 3, caps: [0, 2] }))), F0, F1, F2));
    const EYE = [0.5, 0.07, -0.46, 0.065], EYE_FAR = [0.5, 1.02, -1.26, 0.065], GLOW = [1, 0.25, 0.1];
    const FAR = [0, 1].map(k => R.addMesh(K.join(chest(true), K.move(head(true), NECK[0], NECK[1], NECK[2]), K.move(hind(true), WAIST[0], WAIST[1], WAIST[2]),
      LEG.map((l, i) => [1, -1].map(s => limb({ hip: l.hip, foot: [l.foot[0], l.foot[1], l.foot[2] + ((i + (s < 0) + k) & 1 ? 0.3 : -0.3)], a: l.a, b: l.b }, s, true).mesh)))));

    MODELS.ant = {
      corpse: 6,
      draw(b) {
        const lod = Rig.lod(b, 5, 160);
        if (!lod) return;
        if (lod === 1) {
          const M = Rig.place(R.mat(), b, BACK);
          Rig.solid(O, b, TEX); O.gloss = 0.6;
          R.mesh(FAR[b.corpse === undefined && b.moving && (b.t * 11 & 1) ? 1 : 0], M, O);
          Rig.eyes(O, b, M, EYE_FAR, GLOW, 20);
          return;
        }
        // ants come in slightly different sizes (by the seed the rig gave this one when it was first drawn)
        const left = b.corpseT - b.corpse, size = b.rig ? 0.92 + b.rig.seed * 0.16 : 1, rg = Rig.update(b, LEGS, left < 0.4 ? max(0.02, left / 0.4) * size : size), M = rg.M, T = rg.T, live = 1 - rg.curl;
        const near = step(45, 20, rg.td) * live;
        Rig.solid(O, b, TEX, 0.85 + rg.seed * 0.3); O.gloss = 0.85;
        R.mesh(CHEST, M, O);
        // the hind body bobs as it breathes, and curls under to sting when you are close
        R.mesh(HIND, Rig.at(R.mat(), M, WAIST[0], WAIST[1], WAIST[2], 0, (sin(T * 3.1) * 0.05 + near * 0.45) * live - rg.curl * 0.3, 0), O);
        // the head looks about; close up it turns to face you, wherever you are
        const face = max(-0.3, min(0.6, atan2(rg.ty - NECK[1], hypot(rg.tx, rg.tz))));
        const HM = Rig.at(R.mat(), M, NECK[0], NECK[1], NECK[2], (max(-0.7, min(0.7, atan2(rg.tx, -rg.tz))) * near + sin(T * 1.3) * 0.2 * (1 - near)) * live, (face * near - 0.12 * (1 - near) + sin(T * 2.1) * 0.06) * live, 0);
        R.mesh(HEAD, HM, O);
        // jaws: working all the time, gaping when you are close (and in death)
        const gape = ((0.5 + 0.5 * sin(T * (5 + near * 12))) * (0.2 + near * 0.3) - 0.06) * live + rg.curl * 0.4;
        R.mesh(JAW, Rig.at(R.mat(), HM, JAW_AT[0], JAW_AT[1], JAW_AT[2], gape, -0.35, 0), O);
        R.mesh(JAW, Rig.mirror(Rig.at(R.mat(), HM, -JAW_AT[0], JAW_AT[1], JAW_AT[2], -gape, -0.35, 0)), O);
        // feelers: root, elbow and tip are worked out in the head's space, the elbow and tip circling a little
        O.gloss = 0.4;
        for (let s = -1; s <= 1; s += 2) {
          const ph = s > 0 ? 0 : 2.3, wv = sin(T * 4.3 + ph) * live, wu = sin(T * 5.9 + ph) * live, droop = rg.curl * 0.5;
          Rig.pt(S, 0, HM, s * FEEL_AT[0], FEEL_AT[1], FEEL_AT[2]);
          Rig.pt(S, 3, HM, s * (FEEL_AT[0] + F1[0] + wv * 0.12), FEEL_AT[1] + F1[1] + wu * 0.1 - droop, FEEL_AT[2] + F1[2]);
          Rig.pt(S, 6, HM, s * (FEEL_AT[0] + F2[0] + wv * 0.3 - near * 0.3), FEEL_AT[1] + F2[1] + wu * 0.25 - droop, FEEL_AT[2] + F2[2]);
          R.mesh(FEEL, Rig.elbow(R.mat(), S, s, rg.s), O);
        }
        O.gloss = 0.6;
        for (let i = 0; i < 6; i++) R.mesh(LIMB[i >> 1], Rig.elbow(R.mat(), Rig.leg(rg, i), LEGS.side[i], rg.s), O);
        Rig.eyes(O, b, HM, EYE, GLOW, 20);
      }
    };
  }

  // ================= what the creatures below share =================
  // a corpse shrivels away in its last moments: the size to draw it at
  const wither = b => { const left = b.corpseT - b.corpse; return left < 0.4 ? max(0.02, left / 0.4) : 1; };
  // The body's matrix tipped about a point (0, y, z) on its middle line, nose up by `a` (and rolled, right side down, by
  // `roll`): rearing, squaring up, banking. Done right after Rig.update: the legs follow and the feet stay planted.
  const GROUND = new Float32Array(3);                            // the body's up as it was before the tipping (a flyer rises along it)
  const tip = (M, y, z, a, roll) => {
    GROUND[0] = M[4]; GROUND[1] = M[5]; GROUND[2] = M[6];
    Rig.at(M, M, 0, y, z, 0, a, roll);
    M[12] -= M[4] * y + M[8] * z; M[13] -= M[5] * y + M[9] * z; M[14] -= M[6] * y + M[10] * z;
    return M;
  };
  // Rig.toe for a body that tips and rolls: the foot piece lies on the surface the bug stands on, not in the plane of
  // its body (which would dig the hind claws of a rearing beetle into the floor).
  const toe = (out, b, rg, J, side) => {
    const u = b.up, ok = u && u[0] * u[0] + u[1] * u[1] + u[2] * u[2] > 1e-6, ux = ok ? u[0] : 0, uy = ok ? u[1] : 1, uz = ok ? u[2] : 0, s = rg.s, dx = J[6] - J[0], dy = J[7] - J[1], dz = J[8] - J[2];
    const d = (dx * ux + dy * uy + dz * uz) * (rg.mode ? 0.3 : 1) / (ux * ux + uy * uy + uz * uz);
    return Rig.aim(out, J[6], J[7], J[8], dx - ux * d, dy - uy * d, dz - uz * d, ux, uy, uz, side < 0 ? -s : s, s, s);
  };
  // a part's matrix made longer, taller or wider along its own axes (Rig.at only scales all three alike)
  const stretch = (M, sx, sy, sz) => {
    M[0] *= sx; M[1] *= sx; M[2] *= sx; M[4] *= sy; M[5] *= sy; M[6] *= sy; M[8] *= sz; M[9] *= sz; M[10] *= sz;
    return M;
  };
  // What a flyer's model keeps on its rig: rg.fl, 0 settled .. 1 in the air (a fifth of a second from one to the other:
  // taking off, landing, dropping dead), and rg.climb, how fast it is rising along its own up, cm/s, smoothed. A flyer
  // heads the way it flies, so rg.speed is its speed forward. Call it right after Rig.update; it returns rg.fl.
  // (A flyer coming out of a wall hangs in the air in front of it: that counts as flying.)
  const flight = (b, rg) => {
    const dt = rg.dt, M = rg.M, up = b.corpse === undefined && (b.moving || b.emerging > 0);
    if (rg.fl === undefined) { rg.fl = up ? 1 : 0; rg.climb = 0; }
    else if (dt > 0) {
      const v = ((b.x - rg.qx) * M[4] + (b.y - rg.qy) * M[5] + (b.z - rg.qz) * M[6]) / (rg.s * dt);
      rg.climb += (max(-90, min(90, v)) - rg.climb) * min(1, dt * 8);
      rg.fl = up ? min(1, rg.fl + dt * 5) : max(0, rg.fl - dt * 5);
    }
    rg.qx = b.x; rg.qy = b.y; rg.qz = b.z;
    return rg.fl;
  };

  // ================= the brute: a stag beetle. 18 long with its antlers, 16 across the legs, back at 8 =================
  {
    const BLACK = [0.03, 0.033, 0.045], TEAL = [0.03, 0.42, 0.36], BLUE = [0.05, 0.16, 0.46], PLUM = [0.25, 0.06, 0.34], HORN = [0.32, 0.07, 0.04], PITCH = [0.045, 0.02, 0.022], DUN = [0.13, 0.08, 0.07], SHEEN = [TEAL, BLUE, PLUM];
    // black armour with a shine laid on it: k how much of it, t its colour (blue-green, through blue, to plum)
    const armour = (k, t) => mix(BLACK, ramp(SHEEN, t), sat(k));
    // Four squares: (0,0) wing cases, (1,0) the shield over the chest seen from above, (0,1) belly plates, and (1,1) cut
    // in four again: legs, the head from above, antler, eye.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, grain = R.h2(px, py, 11) - 0.5, pit = R.h2(px >> 1, py >> 1, 13) > 0.88 ? 0.55 : 1;
      if (!cx && !cy) {                                          // wing cases: x across both (0.5 the seam), y from shoulder to tip. The shine lies along the crown of each; grooves run their length
        const side = abs(x - 0.5) * 2, blot = R.fbm(x, y, 3, 4, 71);
        if (side < 0.03) return PITCH;
        return armour((step(0.45, 0, abs(side - 0.45)) * (0.3 + 0.6 * blot) * (1 - 0.5 * step(0.25, 1, y)) + 0.06 + grain * 0.06) * (abs(fr(side * 7.5 + 0.25) - 0.5) < 0.07 ? 0.3 : pit), side * 0.35 + y * 0.4 + (blot - 0.5) * 0.5);
      }
      if (!cy) {                                                 // the shield: polished, the shine pooled on its top and running round inside its rim
        const r = hypot((x - 0.5) * 1.8, (y - 0.5) * 2), blot = R.fbm(x, y, 4, 4, 73);
        return armour((step(1, 0.1, r) * (0.25 + 0.5 * blot) + step(0.74, 0.84, r) * step(0.98, 0.9, r) * 0.4 + grain * 0.05) * pit, r * 0.45 + (blot - 0.5) * 0.4);
      }
      if (!cx) return mix(PITCH, DUN, sat(0.45 + 0.4 * R.fbm(x, y, 6, 8, 75) + grain * 0.2 - (fr(y * 7) > 0.86 ? 0.6 : 0)));                       // belly: dull dark plates, a black edge to each
      const a = fr(x * 2), c = fr(y * 2);
      if (y < 0.5 && x < 0.5) return armour(c < 0.08 || c > 0.92 ? 0 : 0.08 + 0.22 * R.fbm(a, c, 4, 6, 77) + grain * 0.08, 0.2);                  // legs: black at the joints
      if (y < 0.5) return armour((0.1 + 0.3 * R.fbm(a, c, 6, 6, 79) + grain * 0.08) * pit * pit, 0.2 + c * 0.3);                                  // the head: rough and pitted
      if (x < 0.5) return mix(HORN, PITCH, sat(0.15 + 0.75 * step(0.3, 1, c) + (abs(fr(a * 9) - 0.5) < 0.12 ? 0.25 : 0) + grain * 0.2));         // antler: oxblood at the root, black at the points, ridged
      return [0.02 + ((floor(a * 12) + floor(c * 12)) & 1) * 0.03, 0.02, 0.025];                                                                // eye: black, faceted
    }, 256);
    const wingC = m => K.cell(m, 0, 0, 2), shieldC = m => K.cell(m, 1, 0, 2), bellyC = m => K.cell(m, 0, 1, 2);
    const legC = m => K.cell(m, 2, 2, 4), headC = m => K.cell(m, 3, 2, 4), hornC = m => K.cell(m, 2, 3, 4), eyeC = m => K.cell(m, 3, 3, 4);

    // The legs of the right side: hip, resting foot, thigh, shin, foot piece, thickness. The "foot" here is the ankle, the
    // thick end of the shin, held ANKLE above the ground: the foot piece slopes down from it.
    const ANKLE = 0.7, LEG = [
      { hip: [2.0, 3.2, -2.2], foot: [6.6, ANKLE, -6.0], a: 4.0, b: 5.6, toe: 1.8, w: 1.3 },
      { hip: [2.3, 3.0, 0.6], foot: [8.0, ANKLE, 0.9], a: 3.6, b: 4.8, toe: 1.8, w: 1.35 },
      { hip: [2.2, 3.0, 2.6], foot: [7.0, ANKLE, 7.6], a: 4.6, b: 6.4, toe: 2.0, w: 1.45 }];
    const KNEE = [1, 0.5], BACK = 8.1, NECK = [0, 5.0, -3.4], JAW_AT = [1.6, -0.15, -2.1], FEEL_AT = [2.3, -0.25, -1.9];
    // heavy: long slow strides, a roll from side to side, and it cannot turn on the spot in a hurry
    const LEGS = Rig.legs(LEG, { step: 4.2, lift: 1.4, bob: 0.22, sway: 0.07, back: BACK, flinch: 0.5, tMin: 0.08, tMax: 0.85, turn: 7, spin: 3.5, knee: KNEE });

    // each row: [z, half width, height above the middle, depth below it, the middle's y]
    const belly = [[-3.3, 2.2, 1.0, 1.4, 4.4], [-1.5, 3.0, 1.2, 1.9, 4.4], [0.5, 3.4, 1.2, 2.2, 4.6], [3.0, 3.5, 1.2, 2.2, 4.6], [6.0, 2.9, 1.0, 1.8, 4.5], [7.8, 1.5, 0.7, 1.0, 4.3], [8.4, 0, 0, 0, 4.2]];
    const wings = [[-0.6, 3.0, 2.0, 1.2, 5.3], [0.4, 3.5, 2.6, 1.4, 5.3], [2.4, 3.7, 2.9, 1.5, 5.2], [4.8, 3.5, 2.7, 1.5, 5.0], [6.7, 2.6, 2.0, 1.2, 4.7], [7.8, 1.4, 1.1, 0.8, 4.4], [8.3, 0, 0, 0, 4.3]];
    const shield = [[-3.6, 2.2, 0.9, 1.0, 5.2], [-3.0, 3.1, 1.5, 1.3, 5.3], [-1.8, 3.5, 2.0, 1.6, 5.4], [-0.6, 3.3, 2.1, 1.5, 5.4], [-0.15, 2.8, 1.8, 1.3, 5.4]];
    const body = lo => K.join(
      bellyC(K.loft(belly, { arc: [-0.32, 0.32], around: lo ? 5 : 9, lo })),
      wingC(K.loft(wings, { arc: [0.18, 0.82], around: lo ? 5 : 11, square: 2.3, lo })),
      shieldC(K.uvFlat(K.loft(shield, { around: lo ? 6 : 12, square: 2.5, lo }), 'y')));
    // The head is built round the neck: broad and square, a ridge along each side of its crown, a lip between the
    // antlers. The eyes bulge at the front ends of the ridges, high above the antlers' roots: lower down, on the sides
    // of the head, the lifted antlers hide them from whoever it is coming for.
    const head = lo => K.join(
      headC(K.uvFlat(K.loft([[0.4, 2.0, 1.0, 0.9, 0], [-0.5, 2.8, 1.3, 1.0, 0.05], [-1.4, 3.0, 1.25, 1.0, 0.05], [-2.1, 2.7, 0.95, 0.9, 0], [-2.55, 1.6, 0.5, 0.6, -0.1]], { around: lo ? 6 : 12, square: 2.8, lo }), 'y')),
      lo ? [] : K.both(headC(K.move(K.turn(K.ellipsoid(0.6, 0.55, 1.1, { lo: true }), 0.35, 0, 0), 2.05, 1.0, -0.9))),
      K.both(eyeC(K.move(K.ellipsoid(0.45, 0.42, 0.5, { lo: true }), 2.3, 1.15, -1.8))),
      lo ? [] : hornC(K.uv(K.move(K.box(1.3, 0.45, 0.5, 0.15), 0, -0.3, -2.6), 0, 0.85, 1, 1)));       // (the lip: painted like the antlers' black points)
    // An antler for the right side, its hinge at the origin: out, forward and in again, flattened, a tooth half way
    // along its inner edge and a fork at the end.
    const jaw = lo => hornC(K.join(
      K.tube([[0, 0, 0.4], [0.8, 0.15, -1.3], [1.3, 0.4, -2.7], [1.2, 0.7, -4.0], [0.6, 0.95, -4.9]], [0.98, 0.9, 0.74, 0.6, 0.48], { sides: lo ? 4 : 7, oval: 0.62, sub: lo ? 1 : 2, caps: [0, 2] }),
      K.spike([0.6, 0.95, -4.7], [-0.4, 1.3, -5.8], 0.44, lo ? 3 : 5), K.spike([0.75, 0.95, -4.7], [1.1, 1.25, -6.0], 0.44, lo ? 3 : 5),
      K.spike([1.2, 0.45, -2.7], [0, 0.6, -3.5], 0.48, lo ? 3 : 5),
      lo ? [] : [K.spike([0.8, 0.2, -1.4], [0.2, 0.3, -1.85], 0.28, 4), K.spike([1.15, 0.75, -3.8], [0.5, 0.9, -4.2], 0.25, 4)]));
    const TORSO = R.addMesh(K.join(body(false), LEG.map(l => K.both(legC(K.move(K.ellipsoid(0.95, 0.7, 1.0, { lo: true }), l.hip[0] - 0.3, l.hip[1] + 0.1, l.hip[2]))))));
    const HEAD = R.addMesh(head(false)), JAW = R.addMesh(jaw(false));
    // a feeler for the right side: a long first joint, an elbow, and a comb at the end
    const FEEL = R.addMesh(legC(K.join(K.tube([[0, 0, 0], [1.3, 0.25, -0.5]], [0.15, 0.12], { sides: 4 }), K.tube([[1.3, 0.25, -0.5], [1.55, 0.2, -1.6]], 0.09, { sides: 4, caps: 0 }),
      [0, 1, 2, 3].map(i => K.move(K.ellipsoid(0.34, 0.1, 0.085, { lo: true }), 1.32, 0.2, -1.6 - i * 0.2)))));
    // bones: a club of a thigh, a shin that broadens to the foot with teeth along its outer edge, a jointed foot with two claws
    const THIGH = LEG.map(l => R.addMesh(legC(K.tube([[0, 0, 0.2], [0, 0.15 * l.w, -l.a * 0.5], [0, 0, -l.a]], [0.55 * l.w, 0.72 * l.w, 0.46 * l.w], { sides: 6, oval: 0.78, sub: 2 }))));
    const SHIN = LEG.map(l => {
      const parts = [K.tube([[0, 0, 0], [0, 0, -l.b * 0.6], [0, 0, -l.b]], [0.36 * l.w, 0.4 * l.w, 0.44 * l.w], { sides: 6, oval: 0.7 })];
      for (let i = 0; i < 3; i++) { const z = -l.b * (0.45 + i * 0.2); parts.push(K.spike([0, 0.2, z + 0.3], [0, 0.95 * l.w, z - 0.25], 0.2 * l.w, 4)); }
      parts.push(K.spike([0.2, 0, -l.b + 0.2], [0.5, -0.1, -l.b - 0.5], 0.13), K.spike([-0.2, 0, -l.b + 0.2], [-0.5, -0.1, -l.b - 0.5], 0.13));
      return R.addMesh(legC(K.join(parts)));
    });
    const TOE = LEG.map(l => R.addMesh(legC(K.join(K.tube([[0, 0, 0.1], [0, -0.3, -l.toe * 0.35], [0, -0.5, -l.toe * 0.7], [0, -0.54, -l.toe]], [0.3, 0.22, 0.19, 0.15], { sides: 5, caps: [0, 2] }),
      K.spike([0.05, -0.5, -l.toe], [0.32, -0.64, -l.toe - 0.55], 0.09), K.spike([-0.05, -0.5, -l.toe], [-0.32, -0.64, -l.toe - 0.55], 0.09)))));
    // where the right eye shines in the dark, and how big: on the eye's upper front, half sunk in it (deeper and it is hidden)
    const EYE = [2.4, 1.4, -2.15, 0.26], EYE_FAR = [2.4, 6.4, -5.55, 0.26], GLOW = [1, 0.3, 0.07];
    // far away: the whole beetle in one coarse mesh, in two poses that are swapped as it plods
    const FAR = [0, 1].map(k => R.addMesh(K.join(body(true), K.move(K.join(head(true), K.move(K.turn(jaw(true), 0.1, 0, 0), JAW_AT[0], JAW_AT[1], JAW_AT[2]), K.mirror(K.move(K.turn(jaw(true), 0.1, 0, 0), JAW_AT[0], JAW_AT[1], JAW_AT[2]))), NECK[0], NECK[1], NECK[2]),
      LEG.map((l, i) => [1, -1].map(s => {
        const hip = [l.hip[0] * s, l.hip[1], l.hip[2]], foot = [l.foot[0] * s, 0.3, l.foot[2] + ((i + (s < 0) + k) & 1 ? 1.4 : -1.4)], out = hypot(foot[0] - hip[0], foot[2] - hip[2]);
        return legC(K.tube([hip, Rig.knee(hip, foot, l.a, l.b, s, KNEE), foot, [foot[0] + (foot[0] - hip[0]) / out * l.toe, 0.08, foot[2] + (foot[2] - hip[2]) / out * l.toe]], [0.6 * l.w, 0.42 * l.w, 0.3, 0.1], { sides: 3, caps: 0 }));
      })))));

    MODELS.brute = {
      corpse: 8,
      draw(b) {
        const lod = Rig.lod(b, 22, 420);
        if (!lod) return;
        if (lod === 1) {
          const M = Rig.place(R.mat(), b, BACK);
          Rig.solid(O, b, TEX); O.gloss = 0.8;
          R.mesh(FAR[b.corpse === undefined && b.moving && (b.t * 4 & 1) ? 1 : 0], M, O);
          Rig.eyes(O, b, M, EYE_FAR, GLOW);
          return;
        }
        const rg = Rig.update(b, LEGS, wither(b)), M = rg.M, T = rg.T, live = 1 - rg.curl;
        // You coming near: it squares up, lifts its head and spreads its antlers wide; in reach it snaps them. Charging
        // (nothing else makes it run) it puts its head down and holds them open.
        const near = step(130, 45, rg.td) * live, run = step(50, 75, rg.speed) * live, bite = step(42, 28, rg.td) * live, toYou = atan2(rg.tx, -rg.tz);
        tip(M, 3, 2.6, (near * (1 - run) * 0.1 + sin(T * 1.3) * 0.012) * live, 0);
        Rig.solid(O, b, TEX, 0.9 + rg.seed * 0.2); O.gloss = 1;
        R.mesh(TORSO, M, O);
        const HM = Rig.at(R.mat(), M, NECK[0], NECK[1], NECK[2], (max(-0.35, min(0.35, toYou)) * near + sin(T * 0.6) * 0.1 * (1 - near)) * live,
          (near * 0.3 - run * 0.45 + sin(T * 1.3 + 1) * 0.03) * live - rg.curl * 0.3, 0);
        O.gloss = 0.7; R.mesh(HEAD, HM, O);
        const shut = max(0, sin(T * 7)), gape = (0.04 + sin(T * 0.9) * 0.06 + near * 0.5 + run * 0.15 - bite * 0.8 * shut * shut * shut * shut) * live + rg.curl * 0.3;
        O.gloss = 0.9;
        R.mesh(JAW, Rig.at(R.mat(), HM, JAW_AT[0], JAW_AT[1], JAW_AT[2], gape, 0, 0), O);
        R.mesh(JAW, Rig.mirror(Rig.at(R.mat(), HM, -JAW_AT[0], JAW_AT[1], JAW_AT[2], -gape, 0, 0)), O);
        // the feelers test the air, each to its own time; near you they are laid back out of the way
        O.gloss = 0.5;
        R.mesh(FEEL, Rig.at(R.mat(), HM, FEEL_AT[0], FEEL_AT[1], FEEL_AT[2], (sin(T * 2.3) * 0.25 + near * 0.5) * live + rg.curl * 0.6, sin(T * 3.1 + 1) * 0.2 * live - rg.curl * 0.5, 0), O);
        R.mesh(FEEL, Rig.mirror(Rig.at(R.mat(), HM, -FEEL_AT[0], FEEL_AT[1], FEEL_AT[2], -(sin(T * 1.9 + 2) * 0.25 + near * 0.5) * live - rg.curl * 0.6, sin(T * 2.7) * 0.2 * live - rg.curl * 0.5, 0)), O);
        O.gloss = 0.8;
        for (let i = 0; i < 6; i++) {
          const J = Rig.leg(rg, i), sd = LEGS.side[i], k = i >> 1;
          R.mesh(THIGH[k], Rig.bone(R.mat(), J, 0, sd, rg.s), O); R.mesh(SHIN[k], Rig.bone(R.mat(), J, 1, sd, rg.s), O); R.mesh(TOE[k], toe(R.mat(), b, rg, J, sd), O);
        }
        Rig.eyes(O, b, HM, EYE, GLOW);
      }
    };
  }

  // ================= the spitter: a bombardier beetle. 8 long, 8 across the legs, back at 3.5 (5 when it rears) =================
  {
    const ORANGE = [0.93, 0.4, 0.05], RUST = [0.62, 0.17, 0.03], GOLD = [0.98, 0.68, 0.14], JET = [0.035, 0.035, 0.045], INK = [0.07, 0.1, 0.17], ACID = [0.75, 1, 0.25];
    // Warning colours. Four squares: (0,0) wing cases, (1,0) the neck shield from above, (0,1) belly, and (1,1) cut in four
    // again: legs, the head from above, feeler, eye.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, grain = R.h2(px, py, 17) - 0.5;
      if (!cx && !cy) {                                          // wing cases: black and ridged; on each an orange shoulder patch, a ragged band across the middle, an orange tip and hem
        const side = abs(x - 0.5) * 2, j = (R.fbm(x, y, 7, 7, 81) - 0.5) * 0.12, groove = abs(fr(side * 8) - 0.5) < 0.1;
        if (side < 0.03) return JET;
        if (hypot((side - 0.6) * 0.9, (y - 0.17) * 1.5) + j < 0.17 || (abs(y - 0.53 - 0.06 * sin(side * 10)) + j < 0.075 && side > 0.1) || y + j > 0.9 || side + j * 0.5 > 0.95)
          return mix(mix(ORANGE, GOLD, 0.45 * R.fbm(x, y, 5, 5, 83)), RUST, (groove ? 0.35 : 0) + sat(grain * 0.3));
        return mix(JET, INK, groove ? 0 : sat(0.55 + grain * 0.4));
      }
      if (!cy) {                                                 // the neck shield: orange, a black heart in the middle, a darker rim
        const dx = (x - 0.5) * 2, dy = (y - 0.5) * 2, j = (R.fbm(x, y, 6, 6, 85) - 0.5) * 0.25;
        if (hypot(dx * 1.5, dy * 0.9 + 0.1) + j < 0.5) return JET;
        return mix(mix(ORANGE, GOLD, 0.3 * R.fbm(x, y, 4, 4, 87)), RUST, sat(step(0.7, 1, hypot(dx, dy)) * 0.8 + grain * 0.2));
      }
      if (!cx) {                                                 // belly: black plates, rusty along the flanks
        const flank = abs(x - 0.5) * 2;
        return mix(mix(JET, INK, sat(0.3 + grain * 0.3 - (fr(y * 8) > 0.85 ? 0.3 : 0))), RUST, step(0.55, 0.9, flank) * 0.8);
      }
      const a = fr(x * 2), c = fr(y * 2);
      if (y < 0.5 && x < 0.5) return c < 0.1 || c > 0.88 ? JET : mix(ORANGE, RUST, sat(0.15 + 0.3 * R.fbm(a, c, 4, 6, 89) + grain * 0.2));       // legs: orange, black at the joints
      if (y < 0.5) return hypot(a - 0.5, (c - 0.3) * 1.2) < 0.2 ? JET : mix(ORANGE, RUST, sat(0.1 + 0.3 * R.fbm(a, c, 5, 5, 91) + grain * 0.2));   // the head: orange, a black spot on its crown
      if (x < 0.5) return mix(mix(ORANGE, RUST, 0.3), JET, sat(step(0.2, 1, c) * 0.8 + (fr(c * 11) < 0.25 ? 0.25 : 0)));                             // feeler: orange at the root, darkening, ringed
      return [0.02 + ((floor(a * 12) + floor(c * 12)) & 1) * 0.03, 0.02, 0.02];                                                                  // eye
    }, 256);
    const wingC = m => K.cell(m, 0, 0, 2), shieldC = m => K.cell(m, 1, 0, 2), bellyC = m => K.cell(m, 0, 1, 2);
    const legC = m => K.cell(m, 2, 2, 4), headC = m => K.cell(m, 3, 2, 4), feelC = m => K.cell(m, 2, 3, 4), eyeC = m => K.cell(m, 3, 3, 4);

    const LEG = [
      { hip: [0.75, 1.55, -2.0], foot: [2.6, 0.1, -3.4], a: 1.9, b: 2.5, toe: 0.9, w: 0.9 },
      { hip: [0.95, 1.4, -0.6], foot: [3.7, 0.1, -0.6], a: 2.0, b: 2.6, toe: 1.0, w: 1 },
      { hip: [0.95, 1.4, 0.5], foot: [3.0, 0.1, 3.2], a: 2.4, b: 3.2, toe: 1.1, w: 1.1 }];
    const KNEE = [1, 0.5], BACK = 3.5, NECK = [0, 2.2, -2.9], JAW_AT = [0.33, -0.2, -1.2], FEEL_AT = [0.45, 0.25, -1.0];
    const LIFT = [2.7, 2.0, -3.3];                               // where a front foot is held when it rears, on the body
    const LEGS = Rig.legs(LEG, { step: 2.6, lift: 0.6, bob: 0.06, sway: 0.03, back: BACK, flinch: 0.4, knee: KNEE });

    const belly = [[-2.9, 0.7, 0.5, 0.6, 2.0], [-1.6, 1.2, 0.6, 0.8, 2.0], [0, 1.7, 0.7, 1.0, 2.05], [2.0, 1.85, 0.7, 1.0, 2.0], [3.2, 1.4, 0.6, 0.8, 1.9], [3.9, 0.7, 0.35, 0.4, 1.85], [4.1, 0, 0, 0, 1.85]];
    const wings = [[-1.5, 1.2, 0.75, 0.5, 2.3], [-0.9, 1.6, 1.0, 0.6, 2.35], [0.6, 1.95, 1.2, 0.7, 2.3], [2.2, 2.05, 1.15, 0.7, 2.2], [3.0, 1.8, 0.95, 0.6, 2.1], [3.35, 1.25, 0.6, 0.45, 2.05]];
    const shield = [[-3.0, 0.75, 0.45, 0.4, 2.2], [-2.6, 1.15, 0.7, 0.55, 2.25], [-2.0, 1.2, 0.8, 0.6, 2.3], [-1.5, 0.95, 0.7, 0.55, 2.3], [-1.3, 0.8, 0.6, 0.5, 2.3]];
    const body = lo => K.join(
      bellyC(K.loft(belly, { arc: [-0.32, 0.32], around: lo ? 5 : 9, lo })),
      wingC(K.loft(wings, { arc: [0.18, 0.82], around: lo ? 5 : 11, square: 2.3, lo })),                       // cut off square at the back: the tail shows beyond them
      bellyC(K.loft([[2.6, 1.3, 0.55, 0.5, 2.0], [3.5, 1.0, 0.45, 0.45, 1.95], [4.0, 0.55, 0.3, 0.3, 1.9], [4.2, 0, 0, 0, 1.9]], { around: lo ? 5 : 8, lo })),
      shieldC(K.uvFlat(K.loft(shield, { around: lo ? 6 : 10, square: 2.4, lo }), 'y')));
    const head = lo => K.join(
      headC(K.uvFlat(K.loft([[0.25, 0.55, 0.45, 0.4, 0], [-0.4, 0.85, 0.55, 0.45, 0], [-0.9, 0.8, 0.5, 0.45, -0.02], [-1.3, 0.5, 0.3, 0.35, -0.08], [-1.42, 0, 0, 0, -0.1]], { around: lo ? 6 : 10, lo }), 'y')),
      K.both(eyeC(K.move(K.ellipsoid(0.27, 0.3, 0.33, { lo: true }), 0.8, 0.12, -0.55))));
    const TORSO = R.addMesh(K.join(body(false), LEG.map(l => K.both(legC(K.move(K.ellipsoid(0.4, 0.3, 0.45, { lo: true }), l.hip[0] - 0.15, l.hip[1] + 0.05, l.hip[2]))))));
    const HEAD = R.addMesh(head(false));
    // a sickle jaw for the right side, hinge at the origin
    const JAW = R.addMesh(eyeC(K.join(K.tube([[0, 0, 0], [0.3, -0.03, -0.35], [0.05, -0.06, -0.75]], [0.14, 0.11, 0.01], { sides: 4, oval: 0.6, caps: 0, sub: 2 }), K.spike([0.22, -0.02, -0.3], [-0.02, -0.03, -0.4], 0.05))));
    const FEEL_LEN = 1.7, FEEL = [[0.085, 0.065], [0.065, 0.02]].map((r, i) => R.addMesh(feelC(K.uv(K.tube([[0, 0, 0.03], [0, 0, -FEEL_LEN]], r, { sides: 4, caps: 0 }), 0, i * 0.5, 1, 0.5 + i * 0.5))));
    const THIGH = LEG.map(l => R.addMesh(legC(K.tube([[0, 0, 0.06], [0, 0.06 * l.w, -l.a * 0.45], [0, 0, -l.a]], [0.2 * l.w, 0.27 * l.w, 0.15 * l.w], { sides: 5, oval: 0.8, sub: 2 }))));
    const SHIN = LEG.map(l => R.addMesh(legC(K.join(K.tube([[0, 0, 0], [0, 0, -l.b]], [0.14 * l.w, 0.09 * l.w], { sides: 5 }),
      [0.35, 0.55, 0.75, 0.93].map((q, i) => K.spike([0, 0.05, -l.b * q], [(i & 1 ? 0.16 : -0.16), 0.3 * l.w, -l.b * q - 0.22], 0.04 * l.w))))));
    const TOE = LEG.map(l => R.addMesh(legC(K.join(K.tube([[0, 0, 0], [0, -0.03, -l.toe * 0.5], [0, -0.04, -l.toe]], [0.075, 0.06, 0.045], { sides: 4, caps: [0, 2] }),
      K.spike([0.02, -0.04, -l.toe], [0.13, -0.08, -l.toe - 0.22], 0.035), K.spike([-0.02, -0.04, -l.toe], [-0.13, -0.08, -l.toe - 0.22], 0.035)))));
    const DROP = R.addMesh(K.ellipsoid(1, 1, 1));                // the charge that gathers in its mouth
    const EYE = [1.0, 0.16, -0.72, 0.15], EYE_FAR = [1.0, 2.36, -3.62, 0.15], GLOW = [0.85, 1, 0.2];
    const FAR = [0, 1].map(k => R.addMesh(K.join(body(true), K.move(head(true), NECK[0], NECK[1], NECK[2]),
      K.both(feelC(K.tube([[0.45, 2.45, -3.9], [1.2, 3.2, -5.4], [2.2, 3.0, -6.8]], [0.08, 0.06, 0.02], { sides: 3, caps: 0 }))),
      LEG.map((l, i) => [1, -1].map(s => {
        const hip = [l.hip[0] * s, l.hip[1], l.hip[2]], foot = [l.foot[0] * s, 0.1, l.foot[2] + ((i + (s < 0) + k) & 1 ? 0.8 : -0.8)], out = hypot(foot[0] - hip[0], foot[2] - hip[2]);
        return legC(K.tube([hip, Rig.knee(hip, foot, l.a, l.b, s, KNEE), foot, [foot[0] + (foot[0] - hip[0]) / out * l.toe, 0.05, foot[2] + (foot[2] - hip[2]) / out * l.toe]], [0.22 * l.w, 0.15 * l.w, 0.08, 0.04], { sides: 3, caps: 0 }));
      })))));

    MODELS.spitter = {
      corpse: 6,
      draw(b) {
        const lod = Rig.lod(b, 11);
        if (!lod) return;
        if (lod === 1) {
          const M = Rig.place(R.mat(), b, BACK);
          Rig.solid(O, b, TEX); O.gloss = 0.6;
          R.mesh(FAR[b.corpse === undefined && b.moving && (b.t * 8 & 1) ? 1 : 0], M, O);
          Rig.eyes(O, b, M, EYE_FAR, GLOW);
          return;
        }
        const rg = Rig.update(b, LEGS, wither(b)), M = rg.M, T = rg.T, f = rg.f, dt = rg.dt, live = 1 - rg.curl;
        // How far it is into winding up a spit, 0..1: a brain says so (bug.aim); the original thinking spits when
        // bug.cd runs out with you in range. The model follows that smoothly (rg.wind). It knows it has just spat
        // (rg.kick, 1 fading to 0) when that number drops all at once, or when bug.cd jumps back up: the original
        // thinking spits with no warning at all the moment you come in range.
        const dead = b.corpse !== undefined, cd = b.brain ? 0 : b.cd || 0, raw = dead ? 0 : b.brain ? b.aim || 0 : rg.td < 122 * D.aggro && cd < 0.75 ? step(0.75, 0.05, cd) : 0;
        if (rg.wind === undefined) { rg.wind = raw; rg.kick = 0; rg.raw = raw; rg.cd = cd; }
        if (!dead && (rg.raw - raw > 0.5 || cd - rg.cd > 1)) rg.kick = 1;
        rg.raw = raw; rg.cd = cd; rg.kick = max(0, rg.kick - dt * 3.5); rg.wind += (raw - rg.wind) * min(1, dt * (raw > rg.wind ? 12 : 4.5));
        const w = rg.wind * rg.wind * (3 - 2 * rg.wind), kick = rg.kick * rg.kick;
        // it rears: tail down, chest and head up, and throws itself forward as it lets go
        tip(M, 1, 2.5, w * 0.42 - kick * 0.22 + sin(T * 2.1) * 0.012 * live, 0);
        Rig.solid(O, b, TEX, 0.92 + rg.seed * 0.16); O.gloss = 0.8;
        R.mesh(TORSO, M, O);

        const near = step(110, 50, rg.td) * live, toYou = atan2(rg.tx, -rg.tz), aim = max(near, w);
        const HM = Rig.at(R.mat(), M, NECK[0], NECK[1], NECK[2], (max(-0.6, min(0.6, toYou)) * aim + sin(T * 0.8) * 0.2 * (1 - aim)) * live,
          (-0.12 + w * 0.3 - kick * 0.6 + sin(T * 1.9) * 0.05) * live - rg.curl * 0.3, 0);
        O.gloss = 0.7; R.mesh(HEAD, HM, O);
        // the jaws work all the time; winding up they open wide
        const gape = (0.12 + (0.5 + 0.5 * sin(T * 5)) * 0.2 + w * 0.7 + kick * 0.4) * live + rg.curl * 0.5;
        R.mesh(JAW, Rig.at(R.mat(), HM, JAW_AT[0], JAW_AT[1], JAW_AT[2], gape, 0, 0), O);
        R.mesh(JAW, Rig.mirror(Rig.at(R.mat(), HM, -JAW_AT[0], JAW_AT[1], JAW_AT[2], -gape, 0, 0)), O);
        // feelers: sweeping; laid back along the body while it aims
        O.gloss = 0.3;
        for (let s = -1; s <= 1; s += 2) {
          const ph = s > 0 ? 0 : 2.1, yaw = s * (0.55 + w * 1.5) + sin(T * 1.3 + ph) * 0.3 * live * (1 - w) + s * rg.curl * 0.6, pitch = 0.3 + w * 0.25 + sin(T * 1.9 + ph) * 0.18 * live - rg.curl * 0.3;
          let A = Rig.at(R.mat(), HM, s * FEEL_AT[0], FEEL_AT[1], FEEL_AT[2], yaw, pitch, 0);
          R.mesh(FEEL[0], A, O);
          A = Rig.at(R.mat(), A, 0, 0, -FEEL_LEN, (s * 0.25 + sin(T * 1.3 + ph - 0.8) * 0.3) * live, (-0.35 + sin(T * 1.9 + ph - 0.9) * 0.2) * live, 0);
          R.mesh(FEEL[1], A, O);
        }

        O.gloss = 0.5;
        for (let i = 0; i < 6; i++) {
          const sd = LEGS.side[i], k = i >> 1, o = i * 8;
          if (i < 2 && rg.wind > 0.03 && !rg.mode) {
            // a front foot comes off the ground and is held up and out. The rig is told it is in mid-step, from where
            // it is now: when the spit is done it finishes that step back to the ground by itself.
            Rig.pt(S, 0, M, LIFT[0] * sd * w, 0.1 + (LIFT[1] - 0.1) * w, LEG[0].foot[2] + (LIFT[2] - LEG[0].foot[2]) * w + sin(T * 9 + i * 2) * 0.15 * w);
            Rig.pt(S, 3, M, LEG[0].foot[0] * sd, 0, 0);
            S[0] += (S[3] - S[0]) * (1 - w); S[2] += (S[5] - S[2]) * (1 - w);
            const q = min(1, dt * 14);
            f[o] += (S[0] - f[o]) * q; f[o + 1] += (S[1] - f[o + 1]) * q; f[o + 2] += (S[2] - f[o + 2]) * q;
            f[o + 3] = f[o]; f[o + 4] = f[o + 1]; f[o + 5] = f[o + 2]; f[o + 6] = 0; f[o + 7] = 7;
          }
          const J = Rig.leg(rg, i);
          R.mesh(THIGH[k], Rig.bone(R.mat(), J, 0, sd, rg.s), O); R.mesh(SHIN[k], Rig.bone(R.mat(), J, 1, sd, rg.s), O); R.mesh(TOE[k], toe(R.mat(), b, rg, J, sd), O);
        }
        if (w > 0.05) {                                            // the charge glows in its jaws, brighter and bigger as it comes, with a haze round it
          const g = w * w, size = 0.14 + g * 0.26 + sin(T * 31) * 0.03;
          O.tex = 4; O.tint = ACID; O.glow = true; O.alpha = g * 0.95;
          R.mesh(DROP, Rig.at(R.mat(), HM, 0, -0.3, -1.45, 0, 0, 0, size), O);
          O.alpha = g * 0.22;
          R.mesh(DROP, Rig.at(R.mat(), HM, 0, -0.3, -1.45, 0, 0, 0, size * 2.6), O);
        }
        Rig.eyes(O, b, HM, EYE, GLOW);
      }
    };
  }

  // ================= the fly: a bluebottle. 5 long, a wing 3.3; it sits 2.2 high and flies in the middle of its box =================
  {
    const SOOT = [0.03, 0.035, 0.05], STEEL = [0.05, 0.17, 0.45], SKY = [0.22, 0.52, 0.82], ASH = [0.34, 0.37, 0.42], BLOOD = [0.42, 0.02, 0.02], RUBY = [0.95, 0.14, 0.05], FILM = [0.72, 0.76, 0.78], VEIN = [0.1, 0.09, 0.09];
    // Four squares: (0,0) chest, (1,0) hind body, (0,1) an eye, and (1,1) cut in four again: legs and bristles, the face,
    // a wing, the blur of two beating wings.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, grain = R.h2(px, py, 23) - 0.5;
      if (!cx && !cy) {                                          // chest: blue-black, dusted grey in stripes along the back
        const side = abs(x - 0.5) * 2, c = mix(SOOT, STEEL, sat(0.2 + 0.4 * R.fbm(x, y, 5, 5, 93) + grain * 0.3));
        return side < 0.56 && fr(side * 4.2 + 0.25) < 0.5 ? mix(c, ASH, sat(0.5 + grain * 0.6)) : c;
      }
      if (!cy) {                                                 // hind body: metal blue in shifting patches, a black hem to each plate, a black line down the middle
        const side = abs(x - 0.5) * 2;
        if (fr(y * 3.3 + 0.12) > 0.86 || side < 0.04) return SOOT;
        return mix(mix(STEEL, SKY, sat((R.fbm(x * 2, y, 4, 3, 95) - 0.3) * 1.7 + grain * 0.25) * (1 - side * 0.5)), SOOT, step(0.65, 1, side) * 0.8);
      }
      if (!cx) {                                                 // eye: hundreds of red lenses, and a dark spot that seems to look back
        const fx = fr(x * 22 + (floor(y * 25) & 1) * 0.5) - 0.5, fy = fr(y * 25) - 0.5;
        return mix(mix(RUBY, BLOOD, sat(hypot(fx, fy) * 2.4 + grain * 0.3)), [0.1, 0.01, 0.01], step(0.2, 0.04, hypot(x - 0.3, y - 0.42)) * 0.75);
      }
      const a = fr(x * 2), c = fr(y * 2);
      if (y < 0.5 && x < 0.5) return mix(SOOT, STEEL, sat(0.08 + grain * 0.3));                                                        // legs and bristles
      if (y < 0.5) return mix(SOOT, [0.6, 0.62, 0.64], step(0.62, 0.25, c) * sat(0.55 + 0.45 * R.fbm(a, c, 6, 6, 97) + grain * 0.3));   // the face: silver in front, black behind
      if (x < 0.5) {                                             // a wing, its root at the left edge: smoky glass, dark veins fanning out from the root, two struts across
        const vn = k => abs(c - 0.38 - k * a) < 0.02;
        if (vn(-0.33) || vn(-0.16) || vn(0) || vn(0.24) || vn(0.5) || (abs(a - 0.45) < 0.014 && c > 0.31 && c < 0.38) || (abs(a - 0.62) < 0.014 && c > 0.38 && c < 0.53)) return VEIN;
        return mix(FILM, [0.5, 0.42, 0.3], step(0.35, 0, a) * 0.6);
      }
      return mix(FILM, [1, 1, 1], sat(0.3 + 0.7 * R.fbm(a * 2, c * 2, 3, 3, 99)));                                                     // the blur
    }, 256);
    const chestC = m => K.cell(m, 0, 0, 2), tailC = m => K.cell(m, 1, 0, 2), eyeC = m => K.cell(m, 0, 1, 2);
    const legC = m => K.cell(m, 2, 2, 4), faceC = m => K.cell(m, 3, 2, 4), wingC = m => K.cell(m, 2, 3, 4), blurC = m => K.cell(m, 3, 3, 4);
    const BACK = 2.5, HOVER = 0.75, NECK = [0, 1.4, -1.3], ROOT = [0.5, 1.95, -0.5], FOLD = 1.17;      // (BACK: the tips of its bristles: dead, it lies on them)
    const LEGS = Rig.legs([], { back: BACK, flinch: 0.4 });

    // bristles: rows of them leaning back on the chest, a ruff of them round the tail
    const top = (x, z) => 1.38 + 0.76 * sqrt(max(0, 1 - x * x / 0.72)) * (z < -0.5 ? 0.55 + 0.45 * (z + 1.35) / 0.85 : z > 0.2 ? 1 - 0.45 * (z - 0.2) / 0.5 : 1);
    const hairs = [];
    for (const z of [-0.95, -0.55, -0.15, 0.25]) for (const x of [-0.55, -0.22, 0.22, 0.55]) hairs.push(K.spike([x, top(x, z) - 0.08, z], [x * 1.25, top(x, z) + 0.42, z + 0.36], 0.035));
    for (const z of [1.75, 2.2]) for (let i = 0; i < 7; i++) {
      const t = (i / 6 - 0.5) * 2.6, w = z < 2 ? 0.9 : 0.7, h = z < 2 ? 0.68 : 0.5, cy = z < 2 ? 1.2 : 1.1;
      hairs.push(K.spike([sin(t) * w * 0.9, cy + cos(t) * h * 0.9, z], [sin(t) * w * 1.45, cy + cos(t) * h * 1.5, z + 0.5], 0.035));
    }
    const body = lo => K.join(
      chestC(K.loft([[-1.35, 0, 0, 0, 1.32], [-1.1, 0.55, 0.5, 0.42, 1.36], [-0.5, 0.85, 0.78, 0.6, 1.4], [0.2, 0.85, 0.74, 0.6, 1.38], [0.7, 0.5, 0.45, 0.42, 1.35], [0.85, 0, 0, 0, 1.32]], { around: lo ? 6 : 10, lo })),
      chestC(K.move(K.ellipsoid(0.42, 0.22, 0.32, { lo: true }), 0, 1.93, 0.62)),                                   // the little shield behind the chest
      tailC(K.loft([[0.6, 0, 0, 0, 1.3], [0.8, 0.6, 0.5, 0.45, 1.3], [1.4, 0.95, 0.74, 0.6, 1.25], [2.1, 0.8, 0.6, 0.5, 1.15], [2.5, 0.4, 0.3, 0.3, 1.05], [2.65, 0, 0, 0, 1.0]], { around: lo ? 6 : 10, lo })),
      lo ? [] : legC(K.join(hairs)));
    // the head, built round the neck: mostly eyes; a soft trunk of a mouth with a pad at its end, two stubs of feelers
    const head = lo => K.join(
      faceC(K.move(K.ellipsoid(0.6, 0.6, 0.42, lo ? { lo } : { around: 10, along: 5 }), 0, 0, -0.42)),
      K.both(eyeC(K.move(K.turn(K.ellipsoid(0.45, 0.6, 0.52, lo ? { lo } : { around: 10, along: 6 }), 0.3, 0, 0), 0.48, 0.1, -0.5))),
      lo ? [] : [legC(K.tube([[0, -0.4, -0.55], [0, -0.78, -0.72], [0, -0.98, -0.62]], [0.13, 0.1, 0.17], { sides: 5 })), K.both(legC(K.spike([0.12, 0.1, -0.8], [0.22, -0.12, -1.08], 0.05)))]);
    // The legs of the right side, front to back. q: knee and foot (x, y, z each) as it stands, then trailing under it
    // in flight, then folded over the belly in death. Each leg is one mesh, modelled standing (MeshKit.skew).
    const LEG = [
      { hip: [0.35, 0.82, -0.95], q: [0.95, 1.3, -1.5, 1.25, 0, -2.05, 0.8, 0.45, -1.25, 0.7, -0.4, -1.0, 0.85, 0.3, -1.1, 0.22, -0.05, -0.75] },
      { hip: [0.4, 0.78, -0.4], q: [1.3, 1.4, -0.45, 1.95, 0, -0.3, 1.1, 0.4, -0.3, 1.0, -0.65, 0.25, 0.95, 0.25, -0.35, 0.25, -0.1, -0.2] },
      { hip: [0.38, 0.78, 0.15], q: [1.15, 1.35, 0.9, 1.5, 0, 2.0, 0.9, 0.45, 0.75, 0.8, -0.75, 1.7, 0.9, 0.3, 0.6, 0.22, -0.05, 0.55] }];
    const RUB = [0.7, 1.05, -1.85, 0.1, 0.6, -2.6];             // knee and foot of a front leg while it rubs the two together
    const LIMB = LEG.map(l => {
      const q = l.q, knee = [q[0], q[1], q[2]], foot = [q[3], q[4], q[5]], out = hypot(foot[0] - l.hip[0], foot[2] - l.hip[2]), end = [foot[0] + (foot[0] - l.hip[0]) / out * 0.5, 0.02, foot[2] + (foot[2] - l.hip[2]) / out * 0.5];
      return R.addMesh(K.skew(legC(K.join(K.tube([l.hip, knee], [0.1, 0.07], { sides: 4, caps: 0 }), K.tube([knee, foot, end], [0.06, 0.04, 0.025], { sides: 4, caps: 0 }),
        [0.3, 0.55, 0.8].map(t => { const p = [knee[0] + (foot[0] - knee[0]) * t, knee[1] + (foot[1] - knee[1]) * t, knee[2] + (foot[2] - knee[2]) * t]; return K.spike(p, [p[0] + 0.22, p[1] - 0.12, p[2] + 0.12], 0.025); }))), l.hip, knee, foot));
    });
    // all six as they trail in flight, in one mesh: what a fly in the air is drawn with
    const dangle = K.join(LEG.map(l => { const q = l.q, knee = [q[6], q[7], q[8]], foot = [q[9], q[10], q[11]]; return K.both(legC(K.join(K.tube([l.hip, knee], [0.1, 0.07], { sides: 3, caps: 0 }), K.tube([knee, foot, [foot[0] - 0.05, foot[1] - 0.4, foot[2] + 0.25]], [0.06, 0.04, 0.025], { sides: 3, caps: 0 })))); }));
    const BODY = R.addMesh(body(false)), HEAD = R.addMesh(head(false)), DANGLE = R.addMesh(dangle);
    // the right wing, spread: its root at the origin, its tip out along +x, its leading edge forward
    const WING = R.addMesh(wingC(K.panel([[0, 0], [0.5, -0.28], [1.5, -0.5], [2.5, -0.5], [3.05, -0.32], [3.3, 0.05], [3.1, 0.45], [2.4, 0.75], [1.5, 0.8], [0.7, 0.6], [0.2, 0.28]], { double: true })));
    // the blur of both wings beating: the part of a disc each one sweeps, tips a little raised
    const sweep = [[0, 0]];
    for (let i = 0; i <= 8; i++) { const a = -0.75 + i * 1.75 / 8; sweep.push([cos(a) * 3.3, sin(a) * 3.3]); }
    const FAN = R.addMesh(K.both(blurC(K.move(K.turn(K.panel(sweep, { double: true }), 0, 0, -0.3), ROOT[0], ROOT[1], ROOT[2]))));
    const FAR = R.addMesh(K.join(body(true), K.move(head(true), NECK[0], NECK[1], NECK[2]), dangle));
    const EYE = [0.76, 0.2, -0.8, 0.14], EYE_FAR = [0.76, 1.6, -2.1, 0.14], GLOW = [1, 0.1, 0.04];

    MODELS.fly = {
      corpse: 5,
      draw(b) {
        const lod = Rig.lod(b, 6, 170);
        if (!lod) return;
        if (lod === 1) {
          const M = Rig.place(R.mat(), b, BACK), up = b.corpse === undefined && (b.moving || b.emerging > 0);
          if (up) { M[12] += M[4] * HOVER; M[13] += M[5] * HOVER; M[14] += M[6] * HOVER; }      // (sitting, its trailing legs are out of sight in the floor)
          Rig.solid(O, b, TEX); O.gloss = 0.7;
          R.mesh(FAR, M, O);
          if (up) { O.alpha = 0.25; R.mesh(FAN, M, O); }
          Rig.eyes(O, b, M, EYE_FAR, GLOW);
          return;
        }
        const rg = Rig.update(b, LEGS, wither(b)), M = rg.M, T = rg.T, cu = rg.curl, live = 1 - cu, fl = flight(b, rg);
        // in the air: nose down as it speeds up, nose up as it climbs, banking into its turns, and never quite still
        const lift = fl * (HOVER + sin(T * 11) * 0.1 + sin(T * 4.7) * 0.18), sway = fl * min(1, rg.speed / 40);
        tip(M, 1.3, 0, fl * (max(-0.4, min(0.4, rg.climb / 60)) - 0.28 * sway + sin(T * 37) * 0.04), fl * (max(-0.7, min(0.7, rg.turn * 0.15)) + sin(T * 23) * 0.05));
        M[12] += GROUND[0] * lift; M[13] += GROUND[1] * lift; M[14] += GROUND[2] * lift;
        Rig.solid(O, b, TEX, 0.9 + rg.seed * 0.2); O.gloss = 0.9;
        R.mesh(BODY, M, O);
        // the head turns in sudden little jerks
        const jerk = floor(T * 2.6), HM = Rig.at(R.mat(), M, NECK[0], NECK[1], NECK[2], (R.h2(jerk, 3, 41) - 0.5) * 0.7 * live, (R.h2(jerk, 7, 41) - 0.5) * 0.3 * live - cu * 0.4, (R.h2(jerk, 11, 41) - 0.5) * 0.6 * live);
        R.mesh(HEAD, HM, O);

        O.gloss = 0.5;
        const back = sway * 0.5;                                   // legs in the air are swept back by its speed: slanted about the hips
        if (fl === 1) {
          const A = R.mat();
          A.set(M);
          A[4] -= back * M[8]; A[5] -= back * M[9]; A[6] -= back * M[10]; A[12] += back * 0.8 * M[8]; A[13] += back * 0.8 * M[9]; A[14] += back * 0.8 * M[10];
          R.mesh(DANGLE, A, O);
        } else {
          // settled, it rubs its front legs together every few seconds; dying, the legs kick and fold
          const rub = (1 - fl) * live * step(0.1, 0.45, sin(T * 0.8 + rg.seed * 6));
          for (let i = 0; i < 6; i++) {
            const L = LEG[i >> 1], q = L.q, s = i & 1 ? -1 : 1, kq = max(0, sin(b.corpse * 19 + i * 2.1)), fold = cu * (1 - (b.corpse < 3 ? 0.5 * kq * kq * kq * kq * (1 - b.corpse / 3) : 0));
            for (let j = 0; j < 6; j += 3) {                       // knee, then foot
              let x = q[j] + (q[j + 6] - q[j]) * fl, y = q[j + 1] + (q[j + 7] - q[j + 1]) * fl, z = q[j + 2] + (q[j + 8] - q[j + 2]) * fl;
              if (i < 2 && rub) { x += (RUB[j] - x) * rub; y += (RUB[j + 1] - y) * rub; z += (RUB[j + 2] - z) * rub + (j ? s * sin(T * 26) * 0.2 * rub : 0); }
              x += (q[j + 12] - x) * fold; y += (q[j + 13] - y) * fold; z += (q[j + 14] - z) * fold;
              Rig.pt(S, j + 3, M, s * x, y, z + back * (0.8 - y));
            }
            Rig.pt(S, 0, M, s * L.hip[0], L.hip[1], L.hip[2]);
            R.mesh(LIMB[i >> 1], Rig.elbow(R.mat(), S, s, rg.s), O);
          }
        }

        // Wings: folded back over the body when it sits. In the air a blur, and in the blur each wing caught wherever
        // it happens to be this frame. Dead, one lies splayed and the other crumpled, and they buzz once or twice.
        O.gloss = 1.6;
        if (fl > 0.05) { O.alpha = 0.18 * fl; R.mesh(FAN, M, O); }
        O.alpha = 0.5 - 0.2 * fl;
        const buzz = b.corpse < 2.6 ? sin(b.corpse * 75) * max(0, sin(b.corpse * 4.3)) * 0.25 * cu : 0;
        for (let s = 1; s >= -1; s -= 2) {
          const odd = s > 0 === rg.seed < 0.5, beat = sin(T * (s > 0 ? 171.3 : 163.7));
          const W = Rig.at(R.mat(), M, s * ROOT[0], ROOT[1], ROOT[2], s * (FOLD + (0.12 + 0.85 * beat - FOLD) * fl + cu * (odd ? -0.75 : 0.25) + (odd ? buzz : 0)), -0.06 * (1 - fl), s * (0.1 - 0.4 * fl + cu * (odd ? -0.1 : 0.45)));
          if (!odd) stretch(W, 1 - 0.3 * cu, 1, 1);
          R.mesh(WING, s < 0 ? Rig.mirror(W) : W, O);
        }
        Rig.eyes(O, b, HM, EYE, GLOW);
      }
    };
  }

  // ================= the larva: a grub. 3.4 long, 1.2 across, 1 high: a dark head and five soft rings =================
  {
    const CREAM = [0.86, 0.76, 0.55], LARD = [0.98, 0.94, 0.8], GUT = [0.17, 0.07, 0.06], MILK = [0.95, 0.95, 0.88], AMBER = [0.5, 0.22, 0.05], TAR = [0.07, 0.035, 0.02];
    // Its insides, laid out along the whole body (u round it, `along` 0 at the front .. 1 at the tail): lumps of fat, the
    // dark gut showing along the back and filling the hind end, a breathing hole on each flank of every ring.
    const inside = (u, along, grain) => {
      const side = abs(u - 0.5) * 2, wide = 0.13 + 0.5 * along * along + 0.04 * sin(along * 31);
      if (hypot((abs(u - 0.5) - 0.25) / 0.022, (fr(along * 5) - 0.5) / 0.09) < 1) return TAR;
      return mix(mix(CREAM, LARD, sat(R.fbm(u, along, 9, 12, 101) * 1.5 - 0.25 + grain * 0.2)), GUT, step(wide + 0.08, wide - 0.03, side) * (0.7 + 0.3 * R.fbm(u, along, 14, 30, 103)));
    };
    // The top half of the picture is the insides. The bottom half: the skin on the left; then the head, and black for
    // jaws and eye spots; under those two the insides again as they look through the skin, for the far-away version.
    const TEX = R.addTexture((u, v, px, py) => {
      const grain = R.h2(px, py, 29) - 0.5;
      if (v < 0.5) return inside(u, v * 2, grain);
      if (u >= 0.5 && v >= 0.75) return mix(inside(u * 2 - 1, v * 4 - 3, grain), MILK, 0.42);
      const x = fr(u * 2), y = v * 2 - 1;
      if (u < 0.5) return R.h2(px >> 1, py >> 1, 31) > 0.985 ? [0.6, 0.5, 0.36] : mix(MILK, [0.82, 0.86, 0.72], sat(R.fbm(x, y, 6, 6, 105) * 0.8 + grain * 0.15));     // skin: milky, a few short hairs
      if (u < 0.75) return mix(AMBER, TAR, sat(step(0.55, 0.05, fr(y * 2)) * 0.8 + grain * 0.25));                                                                      // the head: amber, black round the mouth
      return TAR;
    }, 256);
    const N = 5, SP = 0.5, SIZE = [0.85, 1, 1.06, 1, 0.8], BACK = 1.05, RY = 0.52;
    const coreC = (m, i) => K.uv(m, 0.01, i / N * 0.5 + 0.004, 0.99, (i + 1) / N * 0.5 - 0.004), skinC = m => K.cell(m, 0, 1, 2), headC = m => K.cell(m, 2, 2, 4), blackC = m => K.cell(m, 3, 2, 4);
    // A ring is an egg twice as long as the rings are apart: they overlap by half, which leaves shallow creases between
    // them however each is squeezed. Its insides are a smaller egg of the same kind, drawn solid; the skin is see-through.
    // The first two rings carry the stubs of legs.
    const stub = z => K.both(K.spike([0.26, -0.2, z], [0.5, -0.46, z - 0.06], 0.08, 4));
    const CORE = SIZE.map((s, i) => R.addMesh(K.join(coreC(K.ellipsoid(0.44, 0.38, SP, { around: 9, along: 5 }), i), i < 2 ? headC(K.join(i ? stub(0) : [stub(-0.15), stub(0.2)])) : [])));
    const SKIN = R.addMesh(skinC(K.ellipsoid(0.6, RY, SP * 1.08, { around: 10, along: 5 })));
    // the head, built round the joint with the first ring, and its pair of jaws in one piece: they open by being drawn wider
    const HEAD = R.addMesh(K.join(headC(K.move(K.ellipsoid(0.36, 0.32, 0.34, { around: 8, along: 4 }), 0, 0, -0.2)), blackC(K.both(K.move(K.ellipsoid(0.055, 0.055, 0.055, { lo: true }), 0.22, 0.12, -0.38)))));
    const JAWS = R.addMesh(blackC(K.both(K.tube([[0.09, 0, 0.05], [0.2, 0, -0.14], [0.05, -0.02, -0.32]], [0.07, 0.06, 0.01], { sides: 4, oval: 0.6, caps: 0, sub: 2 }))));
    const FAR = R.addMesh(K.join(SIZE.map((s, i) => K.uv(K.move(K.ellipsoid(0.6 * s, RY * s, SP, { lo: true }), 0, RY * s, (i - 2) * SP + 0.2), 0.505, 0.754 + i / N * 0.25, 0.995, 0.746 + (i + 1) / N * 0.25)),
      headC(K.move(K.ellipsoid(0.36, 0.32, 0.34, { lo: true }), 0, 0.42, -1.5))));
    const EYE = [0.22, 0.12, -0.4, 0.05], EYE_FAR = [0.22, 0.54, -1.7, 0.05], GLOW = [0.7, 1, 0.55];
    const LEGS = Rig.legs([], { back: BACK, flinch: 0.3, turn: 6 });       // (a grub cannot whip round)
    const PX = new Float32Array(N), PZ = new Float32Array(N), PA = new Float32Array(N), LEN = new Float32Array(N);       // each ring this frame: where, which way, how long

    MODELS.larva = {
      corpse: 5,
      draw(b) {
        const lod = Rig.lod(b, 3, 80);
        if (!lod) return;
        if (lod === 1) {
          const M = Rig.place(R.mat(), b, BACK);
          if (b.corpse === undefined && b.moving) stretch(M, 1, 1, 1 + 0.1 * sin(b.t * 16));
          Rig.solid(O, b, TEX); O.gloss = 0.7;
          R.mesh(FAR, M, O);
          Rig.eyes(O, b, M, EYE_FAR, GLOW);
          return;
        }
        const rg = Rig.update(b, LEGS, wither(b)), M = rg.M, T = rg.T, cu = rg.curl, live = 1 - cu;
        const go = min(1, rg.speed / 6) * live, near = step(38, 14, rg.td) * live, toYou = max(-0.7, min(0.7, atan2(rg.tx, -rg.tz)));
        // standing about, it lifts its front end now and then and feels the air; with you close it rears at you
        const rear = max(near * 0.9, step(0.55, 0.9, sin(T * 0.45 + rg.seed * 6)) * live) * (1 - go), feel = sin(T * 2.1) * 0.3 * rear * (1 - near) + toYou * near;
        // A wave of squeezing runs up the body from the tail, faster the faster it goes: a ring that is squeezed short is
        // fat, one that is stretched is thin. A hit makes all of it flinch short. Turning, it bends; dead, it curls up,
        // and for a couple of seconds it clenches tighter in spasms.
        const spasm = b.corpse < 2.4 ? max(0, sin(b.corpse * 5.1)) * (0.6 + 0.4 * sin(b.corpse * 33)) * 0.22 : 0;
        const amp = (0.05 + 0.2 * go) * live, ph = T * (1 + min(3.2, rg.speed / 10)) * 2 * PI, bend = max(-0.4, min(0.4, rg.turn * 0.07)) * live + cu * (0.45 + spasm) * (rg.seed < 0.5 ? 1 : -1), flat = 1 - 0.35 * cu;
        for (let i = 0; i < N; i++) LEN[i] = (1 + amp * sin(ph + i * 1.15)) * (1 - 0.25 * rg.hit);
        // the rings in a row, from the middle one out to both ends
        PX[2] = 0; PZ[2] = 0.2; PA[2] = 0;
        for (let i = 1; i >= 0; i--) { const a = PA[i + 1], a2 = PA[i] = a + bend, h = SP * LEN[i + 1] * 0.5, h2 = SP * LEN[i] * 0.5; PX[i] = PX[i + 1] + sin(a) * h + sin(a2) * h2; PZ[i] = PZ[i + 1] - cos(a) * h - cos(a2) * h2; }
        for (let i = 3; i < N; i++) { const a = PA[i - 1], a2 = PA[i] = a - bend, h = SP * LEN[i - 1] * 0.5, h2 = SP * LEN[i] * 0.5; PX[i] = PX[i - 1] - sin(a) * h - sin(a2) * h2; PZ[i] = PZ[i - 1] + cos(a) * h + cos(a2) * h2; }
        Rig.solid(O, b, TEX, (0.9 + rg.seed * 0.2) * (1 - 0.3 * cu));
        for (let i = 0; i < N; i++) {
          // (dead, it is turned over about half of BACK: each ring's top is brought to BACK, so that it lies on the floor)
          const l = LEN[i], fat = SIZE[i] / sqrt(l), up = i < 2 ? rear * (i ? 0.3 : 0.75) : 0, y = RY * fat * flat + cu * (BACK - 2 * RY * fat * flat) + (i < 2 ? rear * (i ? 0.1 : 0.36) : 0), yaw = PA[i] + (i < 2 ? feel * (i ? 0.3 : 0.6) : 0);
          const beat = 1 + 0.07 * sin(T * 6 - i * 0.9) * live;       // the insides pulse inside the skin
          O.alpha = 1; O.gloss = 0.3;
          R.mesh(CORE[i], stretch(Rig.at(R.mat(), M, PX[i], y, PZ[i], yaw, up, 0), fat * beat, fat * beat * flat, l), O);
          O.alpha = 0.36 + 0.25 * cu; O.gloss = 1.7;
          R.mesh(SKIN, stretch(Rig.at(R.mat(), M, PX[i], y, PZ[i], yaw, up, 0), fat, fat * flat, l), O);
        }
        // the head rides on the front of the first ring
        const d = SP * LEN[0] * 0.5 + 0.1, a = PA[0] + feel * 0.6, up = rear * 0.75;
        const HM = Rig.at(R.mat(), M, PX[0] + sin(a) * cos(up) * d, RY * SIZE[0] * flat * 0.85 + cu * (BACK - 2 * RY * SIZE[0] * flat) + rear * 0.36 + sin(up) * d, PZ[0] - cos(a) * cos(up) * d, a + feel * 0.4 + sin(T * 1.7) * 0.15 * live, up + (sin(T * 2.6) * 0.1 - 0.1) * live, 0, SIZE[0]);
        O.alpha = 1; O.gloss = 0.9;
        R.mesh(HEAD, HM, O);
        const bite = 0.5 + 0.5 * sin(T * (4 + near * 14));
        R.mesh(JAWS, stretch(Rig.at(R.mat(), HM, 0, -0.1, -0.46), 0.7 + bite * (0.35 + near * 0.6) * live + cu * 0.5, 1, 1), O);
        Rig.eyes(O, b, HM, EYE, GLOW);
      }
    };
  }

  // ================= the moth: fat, furry, dusty. 3.5 long, 6.5 across its wings, an eye painted on each of the four =================
  {
    const DUST = [0.46, 0.4, 0.33], UMBER = [0.2, 0.15, 0.12], BONE = [0.74, 0.68, 0.57], OCHRE = [0.68, 0.42, 0.2], NIGHT = [0.03, 0.03, 0.04], IRIS = [0.92, 0.72, 0.18], CHILL = [0.36, 0.46, 0.58];
    // An eye on a wing: a black pupil with a cold glint in it, a ring of blue, a yellow iris, a black rim. (x, y) is the
    // spot on the wing in centimetres from the eye's middle, r its size; nothing (undefined) outside it.
    const eye = (x, y, r) => {
      const d = hypot(x, y) / r;
      if (d < 0.4) return hypot(x + r * 0.14, y + r * 0.14) < r * 0.11 ? [0.9, 0.95, 1] : NIGHT;
      if (d < 1) return d < 0.56 ? CHILL : d < 0.84 ? IRIS : NIGHT;
    };
    // Four squares: (0,0) a forewing and (1,0) a hind wing, each from root (left) to tip, leading edge at the top;
    // (0,1) fur, its lower half ringed for the hind body; (1,1) legs and feelers above, black for the eyes below.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, grain = R.h2(px, py, 37) - 0.5;
      if (!cy) {
        const spot = cx ? eye((x - 0.52) * 2.25, (y - 0.55) * 1.85, 0.52) : eye((x - 0.6) * 2.85, (y - 0.52) * 1.7, 0.33);
        if (spot) return spot;
        const wob = 0.04 * sin(y * 15 + cx * 2);
        let c = mix(cx ? OCHRE : DUST, cx ? DUST : BONE, sat(R.fbm(x, y, 7, 7, 107 + cx * 2) * 1.3 - 0.3 + grain * 0.3));
        if (abs(x - 0.33 - wob) < 0.028 || abs(x - 0.8 + wob) < 0.035) c = mix(c, UMBER, 0.8);       // two wavy dark lines across
        else if (abs(x - 0.87 + wob) < 0.03) c = mix(c, BONE, 0.6);                                   // and a pale one outside them
        return mix(c, UMBER, sat(step(0.92, 1, x) * 0.7 + step(0.25, 0, x) * 0.5 + grain * 0.15));     // dark at the hem, dark and furry at the root
      }
      if (!cx) {
        const c = mix(UMBER, BONE, sat(R.fbm(x * 3, y, 14, 3, 111) * 1.2 - 0.1 + grain * 0.4));
        return y > 0.5 && fr(y * 10) < 0.28 ? mix(c, UMBER, 0.6) : c;
      }
      return y < 0.5 ? mix(UMBER, DUST, sat(0.3 + grain)) : NIGHT;
    }, 256);
    const foreC = m => K.cell(m, 0, 0, 2), hindC = m => K.cell(m, 1, 0, 2), furC = m => K.cell(K.uv(m, 0, 0, 1, 0.5), 0, 1, 2), tailC = m => K.cell(K.uv(m, 0, 0.5, 1, 1), 0, 1, 2);
    const legC = m => K.cell(K.uv(m, 0, 0, 1, 0.5), 1, 1, 2), eyeC = m => K.cell(K.uv(m, 0, 0.5, 1, 1), 1, 1, 2);
    const BACK = 2.0, HOVER = 0.5, ROOT = [0.45, 1.7, -0.5], HROOT = [0.42, 1.62, 0.05], FOLD = 0.95;
    const LEGS = Rig.legs([], { back: BACK, flinch: 0.5 });

    // tufts of fur all over the chest, leaning back; a crest between the feelers; a brush at the tail
    const fur = [];
    for (let r = 0; r < 6; r++) for (let i = 0; i < 10; i++) {
      const z = -1 + r * 0.27, a = (i + (r & 1) * 0.5) / 10 * 2 * PI, q = (z + 0.35) / 0.85, k = sqrt(max(0.05, 1 - q * q)), x = sin(a) * 0.7 * k, y = cos(a) * 0.66 * k;
      fur.push(K.spike([x * 0.75, 1.25 + y * 0.75, z - 0.05], [x * 1.22, 1.25 + y * 1.22, z + 0.38], 0.2));
    }
    for (const x of [-0.2, 0, 0.2]) fur.push(K.spike([x, 1.45, -1.4], [x * 1.6, 1.85, -1.3], 0.09));
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; fur.push(K.spike([sin(a) * 0.2, 1 + cos(a) * 0.2, 1.6], [sin(a) * 0.32, 0.97 + cos(a) * 0.32, 2.15], 0.1)); }
    // a feeler for the right side: a stem with a comb of barbs along both sides, longest in the middle
    const comb = [K.tube([[0.16, 1.5, -1.5], [0.91, 1.92, -2.45]], [0.05, 0.015], { sides: 3, caps: 0 })];
    for (let i = 1; i <= 7; i++) for (const s of [-1, 1]) {
      const t = i / 8, l = 0.36 * sin(PI * (0.15 + 0.8 * t)) * s, p = [0.16 + 0.75 * t, 1.5 + 0.42 * t, -1.5 - 0.95 * t];
      comb.push(K.spike(p, [p[0] + 0.78 * l + 0.06, p[1] + 0.03, p[2] + 0.62 * l - 0.08], 0.022));
    }
    const body = lo => K.join(
      furC(K.join(K.move(K.ellipsoid(0.72, 0.68, 0.85, lo ? { lo } : { around: 10, along: 6 }), 0, 1.25, -0.35), K.move(K.ellipsoid(0.42, 0.4, 0.36, { lo: true }), 0, 1.2, -1.35), lo ? [] : fur)),
      tailC(K.loft([[0.2, 0.45, 0.42, 0.42, 1.2], [0.7, 0.62, 0.55, 0.5, 1.15], [1.2, 0.5, 0.45, 0.42, 1.05], [1.6, 0.3, 0.28, 0.26, 0.98], [1.85, 0, 0, 0, 0.95]], { around: lo ? 6 : 9, lo })),
      K.both(eyeC(K.move(K.ellipsoid(0.2, 0.22, 0.2, { lo: true }), 0.3, 1.27, -1.45))),
      lo ? [] : K.both(legC(K.join(comb))));
    // six thin legs in one mesh: standing, and folded under it (in the air, and in death)
    const legs = folded => K.join([-0.75, -0.3, 0.15].map((z, i) => K.both(legC(K.tube(folded ? [[0.3, 0.75, z], [0.6, 0.5, z + 0.1], [0.3, 0.32, z + 0.35]] : [[0.3, 0.75, z], [0.75 + i * 0.1, 0.95, z + (i - 1) * 0.45], [i === 1 ? 1.25 : 0.95, 0, z + (i - 1) * 0.95]], [0.06, 0.045, 0.02], { sides: 3, caps: 0 })))));
    // the wings of the right side, spread: root at the origin, tip out along +x, leading edge forward
    const fore = foreC(K.panel([[0, 0], [0.9, -0.75], [2.2, -1.25], [2.85, -1.2], [2.75, -0.55], [2.35, 0.15], [1.5, 0.45], [0.5, 0.35]], { double: true }));
    const hind = hindC(K.panel([[0, 0], [0.8, -0.25], [1.7, -0.15], [2.25, 0.4], [2.15, 1.1], [1.55, 1.6], [0.75, 1.5], [0.2, 0.8]], { double: true }));
    const BODY = R.addMesh(body(false)), STAND = R.addMesh(legs(false)), TUCK = R.addMesh(legs(true)), FORE = R.addMesh(fore), HIND = R.addMesh(hind);
    // far away: body and wings in one mesh, the wings up, down, or laid out flat (settled or dead)
    const FAR = [[-1, -0.9], [0.45, 0.4], [-0.1, -0.1]].map(r => R.addMesh(K.join(body(true), legs(true),
      K.both(K.move(K.turn(fore, -0.05, 0, r[0]), ROOT[0], ROOT[1], ROOT[2])), K.both(K.move(K.turn(hind, 0.2, 0, r[1]), HROOT[0], HROOT[1], HROOT[2])))));
    const EYE = [0.38, 1.3, -1.52, 0.12], GLOW = [1, 0.45, 0.25];

    MODELS.moth = {
      corpse: 6,
      draw(b) {
        const lod = Rig.lod(b, 7, 220);
        if (!lod) return;
        if (lod === 1) {
          const M = Rig.place(R.mat(), b, BACK), up = b.corpse === undefined && (b.moving || b.emerging > 0);
          const lift = up ? HOVER : b.corpse === undefined ? -0.3 : 0;       // (sitting, it is down on its folded legs)
          M[12] += M[4] * lift; M[13] += M[5] * lift; M[14] += M[6] * lift;
          Rig.solid(O, b, TEX); O.gloss = 0.15;
          R.mesh(FAR[up ? b.t * 9 & 1 : 2], M, O);
          Rig.eyes(O, b, M, EYE, GLOW);
          return;
        }
        const rg = Rig.update(b, LEGS, wither(b)), M = rg.M, T = rg.T, cu = rg.curl, live = 1 - cu, fl = flight(b, rg);
        // The wings beat about ten times a second, never quite evenly, the hind pair a little behind the front; the body
        // rides up as they come down. It hangs nose up in the air and levels out as it gets going.
        const ph = T * 62 + sin(T * 7.3) * 0.8, beat = sin(ph), flap = -(0.3 + 0.85 * beat), flap2 = -(0.25 + 0.75 * sin(ph - 0.5));
        const lift = fl * (HOVER - beat * 0.2 + sin(T * 3.1) * 0.2);
        tip(M, 1.25, 0, fl * (0.45 - 0.3 * min(1, rg.speed / 40) + max(-0.3, min(0.3, rg.climb / 80))), fl * (max(-0.6, min(0.6, rg.turn * 0.12)) + sin(T * 5.3) * 0.12));
        M[12] += GROUND[0] * lift; M[13] += GROUND[1] * lift; M[14] += GROUND[2] * lift;
        Rig.solid(O, b, TEX, 0.9 + rg.seed * 0.2); O.gloss = 0.2;
        R.mesh(BODY, M, O);
        R.mesh(fl > 0.5 || cu > 0.5 ? TUCK : STAND, M, O);
        // Settled, the forewings lie back over the hind ones like a roof. With you close it throws them forward to
        // show its eyes, and shivers. Dead, the wings lie spread and crumpled, one of them twitching for a while.
        const show = step(75, 40, rg.td) * (1 - fl) * (0.85 + 0.15 * sin(T * 31)), still = 1 - fl, twitch = b.corpse < 2.2 ? sin(b.corpse * 48) * max(0, sin(b.corpse * 3.9)) * 0.3 * (1 - b.corpse / 2.2) : 0;
        O.gloss = 0.1;
        for (let s = 1; s >= -1; s -= 2) {
          const odd = s > 0 === rg.seed < 0.5;
          let yf = (FOLD - 0.85 * show) * still + (0.12 * beat - 0.1) * fl, rf = 0.1 * (1 - show) * still + flap * fl, yh = (0.7 - 0.45 * show) * still + 0.2 * fl, rh = (0.28 - 0.2 * show) * still + flap2 * fl;
          yf += ((odd ? 0.6 : -0.15) - yf) * cu; rf += ((odd ? 0.45 + twitch : -0.1) - rf) * cu; yh += ((odd ? 0.9 : 0.25) - yh) * cu; rh += ((odd ? 0.3 : -0.1) - rh) * cu;
          let W = Rig.at(R.mat(), M, s * HROOT[0], HROOT[1], HROOT[2], s * yh, 0, s * rh);
          R.mesh(HIND, s < 0 ? Rig.mirror(W) : W, O);
          W = Rig.at(R.mat(), M, s * ROOT[0], ROOT[1], ROOT[2], s * yf, 0, s * rf);
          if (odd) stretch(W, 1 - 0.25 * cu, 1, 1);
          R.mesh(FORE, s < 0 ? Rig.mirror(W) : W, O);
        }
        Rig.eyes(O, b, M, EYE, GLOW);
      }
    };
  }

  // ================= the silverfish: a flat silver teardrop, 3.7 long; feelers in front and three bristles behind make it 8 =================
  {
    const SILVER = [0.76, 0.79, 0.84], STEELY = [0.24, 0.26, 0.32], PEARL = [0.6, 0.72, 0.88], SAND = [0.64, 0.6, 0.5];
    // (0,0) the scales of its back; (1,0) legs, feelers and bristles; the rest black, for the eyes
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, x = u * 2 - cx, y = v * 2, grain = R.h2(px, py, 43) - 0.5;
      if (y >= 1) return [0.03, 0.03, 0.035];
      if (cx) return mix(SAND, STEELY, sat((fr(y * 14) < 0.3 ? 0.45 : 0.1) + grain * 0.3));          // pale, ringed darker
      // scales in rows, each row half a scale along from the last: bright in the middle of a scale, dark where it tucks
      // under the next. Underneath the animal is pale and plain.
      const row = floor(y * 13), sx = fr(x * 18 + (row & 1) * 0.5) - 0.5, sy = fr(y * 13);
      const c = mix(mix(SILVER, PEARL, sat(R.fbm(x, y, 5, 5, 113) * 1.4 - 0.2)), STEELY, sat(step(0.3, 0.52, hypot(sx, (sy - 0.25) * 0.9)) * 0.65 + (sy > 0.88 ? 0.4 : 0) + grain * 0.2));
      return mix(c, SAND, step(0.72, 0.9, abs(x - 0.5) * 2));
    }, 256);
    const backC = m => K.cell(m, 0, 0, 2), limbC = m => K.cell(m, 1, 0, 2), eyeC = m => K.cell(m, 0, 1, 2);
    const LEG = [
      { hip: [0.35, 0.22, -1.0], foot: [1.3, 0.03, -1.35], a: 0.75, b: 0.95 },
      { hip: [0.38, 0.22, -0.7], foot: [1.5, 0.03, -0.65], a: 0.75, b: 0.95 },
      { hip: [0.35, 0.22, -0.4], foot: [1.35, 0.03, 0.1], a: 0.85, b: 1.05 }];
    const KNEE = [0.25, 1], BACK = 0.8;                          // knees out to the sides and low: it runs flat to the ground
    // short legs that must keep up with a dart of a metre a second: small quick steps
    const LEGS = Rig.legs(LEG, { step: 1.3, lift: 0.22, tMin: 0.025, tMax: 0.3, bob: 0.02, sway: 0.05, back: BACK, flinch: 0.3, turn: 20, knee: KNEE });

    // The body in four pieces, front to back, each tucked under the hem of the one before like a roof tile. The first
    // (head and chest) is fixed to the legs; the other three are each built round the joint with the piece before,
    // and swing on it. JOINT: where each joint is in the piece before; the last is where the bristles join the tail.
    const JOINT = [[0, 0.4, -0.3], [0, -0.02, 0.75], [0, -0.04, 0.75], [0, -0.07, 0.82]];
    const part = (i, lo) => backC(i ? K.uv(K.loft([
      [[-0.15, 0.58, 0.31, 0.19, 0], [0.3, 0.6, 0.32, 0.19, 0], [0.82, 0.54, 0.29, 0.17, -0.02]],
      [[-0.12, 0.47, 0.25, 0.15, 0], [0.35, 0.44, 0.24, 0.14, -0.02], [0.82, 0.37, 0.2, 0.12, -0.04]],
      [[-0.12, 0.31, 0.17, 0.1, 0], [0.4, 0.24, 0.14, 0.09, -0.03], [0.8, 0.12, 0.08, 0.06, -0.06], [0.9, 0, 0, 0, -0.07]]][i - 1], { around: lo ? 6 : 10, lo }), 0, 0, 1, 0.62)
      : K.loft([[-1.62, 0, 0, 0, 0.3], [-1.45, 0.36, 0.2, 0.16, 0.33], [-1.1, 0.6, 0.32, 0.2, 0.4], [-0.75, 0.72, 0.38, 0.22, 0.42], [-0.35, 0.68, 0.37, 0.22, 0.42], [-0.2, 0.66, 0.36, 0.22, 0.42]], { around: lo ? 6 : 10, lo }));
    const head = lo => K.join(part(0, lo), K.both(eyeC(K.move(K.ellipsoid(0.07, 0.07, 0.09, { lo: true }), 0.3, 0.44, -1.4))));
    const bristle = (x, lift, len) => K.tube([[x * 0.08, 0, 0], [x * 0.55, lift, len * 0.5], [x, lift * 0.3, len]], [0.04, 0.025, 0.004], { sides: 3, caps: 0 });
    const tail = limbC(K.join(bristle(0, 0.14, 1.8), bristle(1, 0.1, 1.35), bristle(-1, 0.1, 1.35)));
    // a leg in one piece (thigh, shin, a foot along the ground), posed as it stands and then skewed for Rig.elbow
    const limb = (l, s, lo) => {
      const hip = [l.hip[0] * s, l.hip[1], l.hip[2]], foot = [l.foot[0] * s, l.foot[1], l.foot[2]], knee = Rig.knee(hip, foot, l.a, l.b, s, KNEE), out = hypot(foot[0] - hip[0], foot[2] - hip[2]);
      const end = [foot[0] + (foot[0] - hip[0]) / out * 0.3, 0.02, foot[2] + (foot[2] - hip[2]) / out * 0.3];
      return { hip, knee, foot, mesh: limbC(K.join(K.tube([hip, knee], [0.12, 0.07], { sides: lo ? 3 : 4, oval: 0.5, caps: 0 }), K.tube([knee, foot, end], [0.05, 0.035, 0.015], { sides: lo ? 3 : 4, caps: 0 }))) };
    };
    // a feeler for the right side, in one piece too: root, bend and tip as modelled, from where it joins the head
    const F0 = [0, 0, 0], F1 = [0.5, 0.22, -0.95], F2 = [1.25, 0.05, -2.2], FEEL_AT = [0.2, 0.42, -1.5];
    const feeler = limbC(K.join(K.tube([F0, F1], [0.04, 0.03], { sides: 3, caps: 0 }), K.tube([F1, F2], [0.03, 0.006], { sides: 3, caps: 0 })));
    const P = [0, 1, 2, 3].map(i => R.addMesh(i ? part(i, false) : head(false))), TAIL = R.addMesh(tail), FEEL = R.addMesh(K.skew(feeler, F0, F1, F2));
    const LIMB = LEG.map(l => { const q = limb(l, 1, false); return R.addMesh(K.skew(q.mesh, q.hip, q.knee, q.foot)); });
    // far away: all of it in one mesh, its hind end bent one way or the other; the two are swapped as it runs
    const hung = (m, i, a) => K.move(K.turn(m, a, 0, 0), JOINT[i][0], JOINT[i][1], JOINT[i][2]);
    const FAR = [0.22, -0.22].map((a, k) => R.addMesh(K.join(head(true), hung(K.join(part(1, true), hung(K.join(part(2, true), hung(K.join(part(3, true), hung(tail, 3, a)), 2, a)), 1, a * 0.5)), 0, -a * 0.5),
      K.both(K.move(feeler, FEEL_AT[0], FEEL_AT[1], FEEL_AT[2])), LEG.map((l, i) => [1, -1].map(s => limb({ hip: l.hip, foot: [l.foot[0], l.foot[1], l.foot[2] + ((i + (s < 0) + k) & 1 ? 0.4 : -0.4)], a: l.a, b: l.b }, s, true).mesh)))));
    const EYE = [0.33, 0.46, -1.42, 0.05], GLOW = [0.6, 0.8, 1];

    MODELS.silverfish = {
      corpse: 5,
      draw(b) {
        const lod = Rig.lod(b, 5, 110);
        if (!lod) return;
        if (lod === 1) {
          const M = Rig.place(R.mat(), b, BACK);
          Rig.solid(O, b, TEX); O.gloss = 1;
          R.mesh(FAR[b.corpse === undefined && b.moving && (b.t * 12 & 1) ? 1 : 0], M, O);
          Rig.eyes(O, b, M, EYE, GLOW);
          return;
        }
        const rg = Rig.update(b, LEGS, wither(b)), M = rg.M, T = rg.T, cu = rg.curl, live = 1 - cu;
        // The wriggle: a wave runs down the body to the tail, wider the further back and the faster it goes. Standing, it
        // is stock still but for its feelers and a flick of the tail now and then. Turning it bends; dead it lies curled.
        const go = min(1, rg.speed / 30) * live, ph = T * 44, bend = max(-0.3, min(0.3, rg.turn * 0.03)) * live + cu * (rg.seed < 0.5 ? 0.4 : -0.4);
        const flick = step(0.93, 1, sin(T * 0.9 + rg.seed * 9)) * sin(T * 30) * 0.3 * live;
        Rig.at(M, M, 0, 0, 0, sin(ph + 1.2) * 0.07 * go, 0, 0);    // the front end swings a little against the tail
        Rig.solid(O, b, TEX, 0.9 + rg.seed * 0.2); O.gloss = 1.1;
        R.mesh(P[0], M, O);
        let A = M;
        for (let i = 1; i < 4; i++) {
          A = Rig.at(R.mat(), A, JOINT[i - 1][0], JOINT[i - 1][1], JOINT[i - 1][2], sin(ph - i * 1.2) * 0.15 * i * go - bend, 0, 0);
          R.mesh(P[i], A, O);
        }
        O.gloss = 0.4;
        R.mesh(TAIL, Rig.at(R.mat(), A, JOINT[3][0], JOINT[3][1], JOINT[3][2], sin(ph - 4.8) * 0.6 * go - bend + flick, (0.05 + sin(T * 2.3) * 0.05) * live, 0), O);
        // feelers: root, bend and tip worked out on the head, feeling about; in a dart they are laid back
        for (let s = -1; s <= 1; s += 2) {
          const k = s > 0 ? 0 : 2.6, wv = sin(T * 3.1 + k) * live, wu = sin(T * 4.3 + k) * live;
          Rig.pt(S, 0, M, s * FEEL_AT[0], FEEL_AT[1], FEEL_AT[2]);
          Rig.pt(S, 3, M, s * (FEEL_AT[0] + F1[0] + wv * 0.1 + go * 0.15), FEEL_AT[1] + F1[1] + wu * 0.06 - cu * 0.2, FEEL_AT[2] + F1[2] + go * 0.25);
          Rig.pt(S, 6, M, s * (FEEL_AT[0] + F2[0] + wv * 0.35 + go * 0.45), FEEL_AT[1] + F2[1] + wu * 0.2 + 0.1 * live, FEEL_AT[2] + F2[2] + go * 0.8);
          R.mesh(FEEL, Rig.elbow(R.mat(), S, s, rg.s), O);
        }
        O.gloss = 0.5;
        for (let i = 0; i < 6; i++) R.mesh(LIMB[i >> 1], Rig.elbow(R.mat(), Rig.leg(rg, i), LEGS.side[i], rg.s), O);
        Rig.eyes(O, b, M, EYE, GLOW);
      }
    };
  }

  // ================= the camel cricket (the Jumper, js/prowler.js's big one): built 10 long, drawn 2.2 times that =================
  // Humpbacked, wingless, pale brown banded darker; huge hind legs whose knees stand up over its back; feelers three times
  // its length and long mouth feelers that tap the ground. It reads bug.cd: in its last 0.4 s before a leap it crouches.
  {
    const Z = 2.2;
    const DARK = [0.2, 0.12, 0.07], BROWN = [0.45, 0.3, 0.17], TAN = [0.7, 0.55, 0.36], PALE = [0.86, 0.76, 0.58], HIDE = [DARK, BROWN, TAN, PALE];
    // The texture: (0,0) the back, front to back, a dark band at the hind edge of each plate; (1,0) the head; (0,1) legs,
    // ringed; (1,1) cut in four: eye, feeler rings, belly, claws.
    const TEX = R.addTexture((u, v, px, py) => {
      const cx = u * 2 | 0, cy = v * 2 | 0, x = u * 2 - cx, y = v * 2 - cy, grain = R.h2(px, py, 91) - 0.5, side = abs(x - 0.5) * 2;
      if (!cx && !cy) {
        const seg = fr(y * 9), mott = R.fbm(x, y, 7, 9, 93) - 0.5;
        return ramp(HIDE, 0.55 + mott * 0.6 + grain * 0.12 - (seg > 0.78 ? 0.35 : 0) - step(0.6, 1, side) * 0.15 + (1 - side) * 0.08);
      }
      if (!cy) return ramp(HIDE, 0.5 + (R.fbm(x, y, 5, 5, 95) - 0.5) * 0.6 + grain * 0.12);
      if (!cx) return ramp(HIDE, 0.6 + (R.fbm(x, y, 3, 16, 97) - 0.5) * 0.5 + grain * 0.1 - (fr(y * 5) < 0.18 ? 0.35 : 0));
      const a = fr(x * 2), c = fr(y * 2);
      if (y < 0.5 && x < 0.5) return [0.03, 0.02, 0.02];
      if (y < 0.5) return fr(c * 24) < 0.5 ? BROWN : TAN;
      if (x < 0.5) return mix(TAN, PALE, 0.5 + grain * 0.3);
      return DARK;
    }, 256);
    const backC = m => K.cell(m, 0, 0, 2), headC = m => K.cell(m, 1, 0, 2), legC = m => K.cell(m, 0, 1, 2), eyeC = m => K.cell(m, 2, 2, 4), feelC = m => K.cell(m, 3, 2, 4), bellyC = m => K.cell(m, 2, 3, 4), clawC = m => K.cell(m, 3, 3, 4);

    // the legs of the right side, front to back: the hind pair long and thick, knees high over the back
    const LEG = [
      { hip: [0.8, 1.9, -2.9], foot: [2.4, 0.1, -5.0], a: 2.0, b: 2.3, toe: 1.0, w: 0.7 },
      { hip: [1.0, 1.9, -1.6], foot: [3.6, 0.1, -1.0], a: 2.4, b: 2.7, toe: 1.1, w: 0.75 },
      { hip: [1.1, 2.0, -0.3], foot: [2.8, 0.1, 5.8], a: 4.8, b: 5.0, toe: 1.4, w: 1.3 }];
    const KNEE = [1, 0.25], BACK = 4.4, HEAD_AT = [0, 2.1, -3.7];
    const LEGS = Rig.legs(LEG, { step: 3.2, lift: 1.0, bob: 0.08, sway: 0.02, back: BACK, flinch: 0.6, knee: KNEE, air: [1.05, 0.5], curl: [0.4, 0.3, 0.3] });
    // the body, each row [z, half width, height above the middle, depth below, the middle's y]: a hump over the front legs
    const trunk = [[-3.6, 0, 0, 0, 2.3], [-3.4, 0.9, 0.9, 0.8, 2.4], [-2.6, 1.3, 1.3, 1.0, 2.6], [-1.4, 1.45, 1.55, 1.05, 2.75], [0, 1.5, 1.6, 1.1, 2.8],
      [1.5, 1.45, 1.45, 1.1, 2.7], [3.0, 1.2, 1.15, 0.95, 2.45], [4.3, 0.75, 0.75, 0.65, 2.1], [5.0, 0, 0, 0, 1.9]];
    const body = lo => K.join(backC(K.loft(trunk, { arc: [0.18, 0.82], around: lo ? 5 : 10, lo })), bellyC(K.loft(trunk, { arc: [-0.18, 0.18], around: lo ? 3 : 5, lo })),
      lo ? [] : K.both(legC(K.tube([[0.35, 2.2, 4.7], [0.7, 2.3, 5.9], [1.0, 2.2, 6.8]], [0.16, 0.1, 0], { sides: 4, caps: 0 }))));       // the two prongs at the tail
    // the head hangs face down under the front of the hump, built round its neck
    const head = lo => K.join(headC(K.uvFlat(K.move(K.ellipsoid(0.95, 1.15, 0.85, lo ? { lo } : { around: 10, along: 6 }), 0, -0.4, -0.15), 'z')),
      K.both(eyeC(K.move(K.ellipsoid(0.26, 0.36, 0.22, { lo: true }), 0.72, 0.2, -0.25))));
    const BODY = R.addMesh(K.join(body(false), LEG.map(l => K.both(legC(K.move(K.ellipsoid(0.5 * l.w, 0.4 * l.w, 0.6 * l.w, { lo: true }), l.hip[0] - 0.2, l.hip[1] - 0.1, l.hip[2]))))));
    const HEAD = R.addMesh(head(false));
    // a feeler: four long pieces hinged one to the next; a mouth feeler (palp) in two
    const FEEL_LEN = 3.8, FEEL = [[0.1, 0.08], [0.08, 0.06], [0.06, 0.04], [0.04, 0.015]].map(r => R.addMesh(feelC(K.tube([[0, 0, 0.04], [0, 0, -FEEL_LEN]], r, { sides: 3, caps: 0 }))));
    const PALP = R.addMesh(legC(K.join(K.tube([[0, 0, 0], [0.1, -0.6, -0.5]], [0.13, 0.11], { sides: 4 }), K.tube([[0.1, -0.6, -0.5], [0.15, -1.5, -0.4]], [0.11, 0.09], { sides: 4 }))));
    const THIGH = LEG.map((l, i) => R.addMesh(legC(K.tube([[0, 0, 0.1], [0, 0.12 * l.w, -l.a * (i === 2 ? 0.3 : 0.45)], [0, 0, -l.a]], i === 2 ? [0.45, 0.62, 0.22] : [0.22 * l.w, 0.26 * l.w, 0.16 * l.w], { sides: 6, sub: 2 }))));
    const SHIN = LEG.map(l => {
      const parts = [K.tube([[0, 0, 0], [0, 0, -l.b]], [0.16 * l.w, 0.1 * l.w], { sides: 5 })];
      for (let i = 1; i <= 6; i++) { const z = -l.b * (0.1 + i * 0.13), s = i & 1 ? 1 : -1; parts.push(K.spike([0.08 * s, 0.1, z], [0.25 * s, 0.45 * l.w, z - 0.3], 0.05 * l.w)); }
      return R.addMesh(legC(K.join(parts)));
    });
    const TOE = LEG.map(l => R.addMesh(clawC(K.join(K.tube([[0, 0, 0], [0, -0.04, -l.toe]], [0.09 * l.w, 0.05], { sides: 4 }), K.spike([0.02, -0.05, -l.toe], [0.14, -0.1, -l.toe - 0.25], 0.04), K.spike([-0.02, -0.05, -l.toe], [-0.14, -0.1, -l.toe - 0.25], 0.04)))));
    const EYE = [0.72, 0.2, -0.3, 0.16], EYE_FAR = [0.72, 2.3, -4.0, 0.16], GLOW = [1, 0.7, 0.3];
    const FAR = [0, 1].map(k => R.addMesh(K.join(body(true), K.move(head(true), HEAD_AT[0], HEAD_AT[1], HEAD_AT[2]),
      K.both(feelC(K.tube([[0.35, 2.6, -4.3], [2.5, 4.5, -9], [5, 4, -14]], [0.1, 0.06, 0.02], { sides: 3, caps: 0 }))),
      LEG.map((l, i) => [1, -1].map(s => {
        const hip = [l.hip[0] * s, l.hip[1], l.hip[2]], foot = [l.foot[0] * s, 0.1, l.foot[2] + ((i + (s < 0) + k) & 1 ? 0.9 : -0.9)], out = hypot(foot[0] - hip[0], foot[2] - hip[2]);
        return legC(K.tube([hip, Rig.knee(hip, foot, l.a, l.b, s, KNEE), foot, [foot[0] + (foot[0] - hip[0]) / out * l.toe, 0.05, foot[2] + (foot[2] - hip[2]) / out * l.toe]], [0.3 * l.w, 0.22 * l.w, 0.1, 0.05], { sides: 3, caps: 0 }));
      })))));

    MODELS.jumper = {
      corpse: 120,
      draw(b) {
        const lod = Rig.lod(b, 16 * Z, 250 * Z);
        if (!lod) return;
        if (lod === 1) {
          const M = Rig.place(R.mat(), b, BACK, Z);
          Rig.solid(O, b, TEX); O.gloss = 0.5;
          R.mesh(FAR[b.corpse === undefined && b.moving && (b.t * 7 & 1) ? 1 : 0], M, O);
          Rig.eyes(O, b, M, EYE_FAR, GLOW);
          return;
        }
        const left = b.corpseT - b.corpse, rg = Rig.update(b, LEGS, Z * (left < 0.4 ? max(0.02, left / 0.4) : 1)), M = rg.M, T = rg.T, live = 1 - rg.curl, air = rg.mode === 1;
        // the crouch before it leaps: down on its legs, the hind knees folding higher
        const A = b.anim || (b.anim = { cr: 0 }), ease = 1 - Math.exp(-rg.dt * 14);
        A.cr += ((!rg.mode && b.cd < 0.4 ? 1 : 0) - A.cr) * ease;
        const sink = -(A.cr * 0.9 + sin(T * 2.1) * 0.04 * live) * rg.s;
        M[12] += M[4] * sink; M[13] += M[5] * sink; M[14] += M[6] * sink;
        if (air) Rig.at(M, M, 0, 0, 0, 0, max(-0.4, min(0.4, (b.vy || 0) / 150)), 0);        // nose up rising, down falling
        Rig.solid(O, b, TEX, 0.9 + rg.seed * 0.2); O.gloss = 0.55;
        R.mesh(BODY, M, O);
        const near = step(90 * Z, 40 * Z, rg.td) * live, toYou = atan2(rg.tx, -rg.tz);
        const HM = Rig.at(R.mat(), M, HEAD_AT[0], HEAD_AT[1], HEAD_AT[2], max(-0.5, min(0.5, toYou)) * near * 0.6, -0.15 + sin(T * 1.3) * 0.05 * live, 0);
        O.gloss = 0.7; R.mesh(HEAD, HM, O);
        // the mouth feelers tap the ground in turn
        O.gloss = 0.4;
        for (let s = -1; s <= 1; s += 2) {
          const tp = max(0, sin(T * 4 + (s > 0 ? 0 : PI))) * 0.35 * live;
          const PM = Rig.at(R.mat(), HM, s * 0.4, -1.2, -0.6, s * 0.15, tp - rg.curl * 0.5, 0);
          if (s < 0) Rig.mirror(PM);
          R.mesh(PALP, PM, O);
        }
        // the feelers: long, slow sweeps, a wave running out along them; laid back in a leap; near you, they reach for you
        O.gloss = 0.3;
        for (let s = -1; s <= 1; s += 2) {
          const ph = s > 0 ? 0 : 2.3;
          let yaw = s * 0.45 + sin(T * 0.7 + ph) * 0.35, pitch = 0.5 + sin(T * 1.1 + ph) * 0.15;
          yaw += (max(-1.2, min(1.2, toYou)) + s * 0.15 - yaw) * near * 0.7;
          if (air) { yaw = s * 0.25; pitch = 0.35; }
          yaw += (s * 1.2 - yaw) * rg.curl; pitch += (0.1 - pitch) * rg.curl;
          Rig.pt(S, 0, HM, s * 0.35, 0.5, -0.7);
          let F = Rig.at(R.mat(), M, 0, 0, 0, yaw, pitch, 0);
          F[12] = S[0]; F[13] = S[1]; F[14] = S[2];
          R.mesh(FEEL[0], F, O);
          for (let j = 1; j < 4; j++) {
            F = Rig.at(R.mat(), F, 0, 0, -FEEL_LEN, (s * 0.05 + sin(T * 0.7 + ph - j * 0.5) * 0.18) * live, -0.12 + sin(T * 1.1 + ph - j * 0.6) * 0.1 * live, 0);
            R.mesh(FEEL[j], F, O);
          }
        }
        O.gloss = 0.45;
        for (let i = 0; i < 6; i++) {
          const J = Rig.leg(rg, i), sd = LEGS.side[i], k = i >> 1;
          R.mesh(THIGH[k], Rig.bone(R.mat(), J, 0, sd, rg.s), O); R.mesh(SHIN[k], Rig.bone(R.mat(), J, 1, sd, rg.s), O); R.mesh(TOE[k], Rig.toe(R.mat(), rg, J, sd, rg.s), O);
        }
        Rig.eyes(O, b, HM, EYE, GLOW);
      }
    };
  }
})();
