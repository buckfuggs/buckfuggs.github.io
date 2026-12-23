// Tiny Bug Hunter — Rig: what a modelled creature needs to stand and walk anywhere. It works out, for one bug and
// one frame, where the body is (smoothly, on a floor, a wall or a ceiling) and where every foot and knee is, with feet
// that stay planted on their spot in the world while the body moves on and then step to a new one.
// It only watches the bug (where it is, which way it faces, bug.moving, .ground, .leap, .flash, .corpse), so it works
// with any thinking. Time is the bug's own clock (bug.t, then bug.corpse): the same game gives the same poses, and
// drawing twice, or not at all, between two steps of the game does no harm (a frame that covers several steps, on a
// slow machine, is walked through in pieces). Nothing here allocates while drawing.
// A bug drawn for the first time, or not drawn for 0.12 s or more, or moved further than 12 + 2 r at once, starts
// afresh: body and feet are simply put in place. A smaller hop is taken up smoothly over a few frames.
//
// SPACE: a model is built facing -z, with +x its right, +y its back (up), feet at y = 0, in centimetres (the same
// space as MeshKit). Angles are radians: yaw turns the nose right, pitch lifts it, roll dips the right side.
//
//   const LEGS = Rig.legs([                       // once, at load: the legs of the RIGHT side, front to back
//     { hip: [1, 1.3, -2.9], foot: [3.4, 0, -4.2], a: 2, b: 2.3 }, ...     // (the left side is their mirror image)
//   ], { step: 3, back: 3.6 });
//   draw(bug) {
//     const lod = Rig.lod(bug, 12);               // 0 off screen: draw nothing. 1 far away. 2 near.
//     if (!lod) return;
//     Rig.solid(O, bug, TEX);                     // O: the one options object you hand to every R.mesh call
//     if (lod === 1) { R.mesh(FAR, Rig.place(R.mat(), bug, 3.6), O); return; }
//     const rg = Rig.update(bug, LEGS);           // once a frame, before anything below
//     R.mesh(BODY, rg.M, O);
//     const HM = Rig.at(R.mat(), rg.M, 0, 2, -4, yaw, pitch, 0);
//     R.mesh(HEAD, HM, O);
//     for (let i = 0; i < 6; i++) {               // leg 2k is pair k's right leg, 2k + 1 its left
//       const J = Rig.leg(rg, i), side = LEGS.side[i];
//       R.mesh(THIGH, Rig.bone(R.mat(), J, 0, side), O); R.mesh(SHIN, Rig.bone(R.mat(), J, 1, side), O);
//     }
//     Rig.eyes(O, bug, HM, [0.5, 0.3, -0.6, 0.1], [1, 0.4, 0.1]);
//   }
//
// Rig.legs(rightLegs, o) -> the description of a creature's legs (keep it; one for all bugs of that kind).
//   A leg: hip [x,y,z] where it joins the body; foot [x,y,z] where the foot rests when standing (y = 0 is the
//   ground); a and b, the lengths of thigh and shin. Keep the hip-to-foot distance under about 0.8 of a + b, with
//   room for half a step forward and back. ph (0..1) sets when in the cycle that leg steps, if the gait below is
//   not what you want.
//   o.step    how far a foot reaches in one step (default about half a leg). Legs take quicker steps as the bug
//             speeds up, down to o.tMin (0.1 s) a cycle; faster than that the feet slide a little. tMax (0.5 s) is
//             the slowest cycle. swing (0.45) is the part of a cycle a foot spends in the air.
//   o.gait    'alt' (default): legs step in two alternating sets, each leg opposite to its neighbours (three and
//             three for six legs, four and four for eight). 'wave': a ripple runs along the body, o.wave (0.15) of
//             a cycle between one pair and the next: for many legs.
//   o.lift    how high a stepping foot rises.       o.knee  [up, out] (default [1, 0.4]): the way knees point.
//   o.bob, o.sway   a little rise and fall (cm) and roll (radians) of the body with the steps.
//   o.back    the height of the top of the body: a dead bug is turned over onto it (0, the default: it stays upright).
//   o.air     [out, up] (default [1.15, 0.8]): in the air the feet go out to `out` times their resting distance and
//             up to `up` of the hips' height: over 1 and high splays the legs, [0.5, 0.2] folds them under.
//   o.curl    [x, y, z] (default [0.3, 0.25, 0.3]): where the feet end up when dead, as parts of the hip's x, the
//             hip's height, and the way from hip to resting foot along the body.
//   o.flinch  how far (cm) the body jolts back when hit.      o.turn  how fast the body turns to a new heading (14).
//   o.spin    the fastest it may turn while on its feet, radians a second (default: as fast as its legs can step
//             round, worked out from step, swing, tMin and the furthest foot).
//   Rig.legs([], o) describes a creature with no legs (a grub, a fly): it still gets the body frame below.
//   The description holds what you gave it (legs.n feet, legs.hip, legs.foot, legs.a, legs.b, legs.side, legs.step ...).
//
// Rig.update(bug, legs, scale) -> rg (kept as bug.rig; made on first use). Call once per drawn frame.
//   rg.M       the body's matrix, model space to world: give it to R.mesh for the body, and to Rig.at for parts.
//              It turns smoothly to a new heading or surface, bobs, flinches when hit, rolls over when dead.
//              You may move it yourself right after update, before drawing (a shiver, a crouch for something asleep:
//              shift M[12..14] along its own up, M[4..6]): the legs follow, the feet stay where they are planted.
//   rg.T       seconds on this bug's clock (it starts at a different moment for every bug): drive idle motion with
//              it. rg.dt: the seconds since the last drawn frame (0 if the game did not step).
//   rg.seed    0..1, different for every bug and always the same for the same game: for small differences.
//   rg.speed   cm/s.  rg.walk  0 standing .. 1 walking.  rg.ph  0..1, where in the stepping cycle.
//   rg.turn    how fast it is turning, radians/s, positive to its right.
//   rg.mode    0 on its feet, 1 in the air (bug.ground === false; or, if its brain sets no .ground, bug.leap > 0), 2 dead.
//   rg.curl    0..1 as a dead bug's legs fold in.  rg.hit  1 just after a hit, fading to 0.
//   rg.squirm  0..1, how hard a dead bug with bug.squirm (seconds) is still writhing: it fades out over those seconds.
//   rg.tx, rg.ty, rg.tz   where the player's head is, in the model's own space (so atan2(tx, -tz) is the yaw that
//              turns a head or antenna towards the player); rg.td: how far away, cm.
//   rg.f       8 numbers a foot: f[i * 8 .. + 2] is where foot i is in the world, f[i * 8 + 6] is under 1 while it
//              is in the air on its way to a new spot (for dust, or a sound, when it comes down).
//   scale (default 1) draws the whole creature bigger or smaller, legs and steps included (rg.s holds it).
//   Without legs (Rig.update(bug)) you get the body frame only.
// Rig.leg(rg, i) -> J: hip, knee and foot of leg i in the world (9 numbers; shared, use them before the next call).
// Rig.bone(out, J, k, side, w)   the matrix for a rigid bone mesh: k = 0 hip to knee, k = 1 knee to foot.
//              Build such a mesh from its joint at the origin along -z, as long as the bone; +y is the outside of
//              the knee (the top of the leg), +x the side towards the bug's tail. side (LEGS.side[i]: 1 right,
//              -1 left) mirrors it for the left legs. w scales it (default 1).
// Rig.toe(out, rg, J, side, w)   the same for a foot piece lying on the surface from the end of the shin, pointing
//              away from the hip (hanging in line with the leg when the bug is in the air or dead).
// Rig.elbow(out, J, side, w)     the matrix for a whole two-bone limb drawn as ONE mesh made with MeshKit.skew: the
//              mesh bends at the knee by being slanted. Good for small or many legs; thick parts look pinched when
//              the knee is far from the angle it was modelled at. w scales its thickness across the bend.
//              J need not come from Rig.leg: any 9 numbers (root, joint, tip) will do, e.g. an elbowed antenna.
// Rig.at(out, parent, x, y, z, yaw, pitch, roll, scale)   the matrix of a part fixed to `parent` (rg.M, or another
//              part's matrix: chains are fine) at the spot (x, y, z) in the parent's space, turned by yaw, pitch
//              and roll (roll first). out may be the parent itself.
// Rig.mirror(M)                  flips a part's matrix left for right, in place: the left-hand twin of a part made for
//              the right is Rig.mirror(Rig.at(out, parent, -x, y, z, -yaw, pitch, -roll)), with the same mesh.
// Rig.aim(out, px,py,pz, fx,fy,fz, ux,uy,uz, sx, sy, sz)   a matrix at p whose -z points along f and whose +y leans
//              towards u, each axis scaled.
// Rig.pt(out, o, M, x, y, z)     the point (x, y, z) of a matrix's space, in the world, written to out[o .. o + 2].
// Rig.lod(bug, radius, far)      0 if a ball of that radius round the bug is off screen (and in no flashlight's beam: R.casts), 1 if it is further than
//              far (250) from the camera, else 2. Rig.dist is then that distance.
// Rig.place(out, bug, back, scale)   where the bug stands, with no memory and no smoothing: the matrix for the cheap
//              far-away version. A dead bug is turned onto its back if back (its height there) is given.
// Rig.glint(bug)                 0 in good light .. 1 in the dark: how strongly its eyes should shine (from bug.lit).
// Rig.solid(o, bug, tex, shade)  makes o, your R.mesh options, ready for the bug's solid parts: its texture, its own
//              shade of it (default 1) and the light where it stands; or white-hot for a tenth of a second after a
//              hit; frozen (bug.ice, js/canair.js), that light made pale and cold. Sets tex, tint, lit, glow and alpha:
//              gloss is yours. Call it again after Rig.eyes.
// Rig.eyes(o, bug, M, eye, color, grow)   two points of light where its eyes are, drawn only while it is alive and
//              the light on it is low (2 R.mesh calls then, else none). eye: [x, y, z, size] of the right eye in
//              the space of M (the head's matrix, or rg.M); the left is its mirror image. color [r,g,b]. Further
//              off than grow (40) cm they are drawn bigger, so that the eyes show before the body does: by the square
//              root of how many times further, at most Rig.EYE_MOST times (12-16, Greg: in proportion; they used to grow
//              with the distance itself, ten times over for an ant across a room, and spread apart). Call it
//              after Rig.lod. (For other numbers of eyes draw your own mesh with o.glow = true, o.alpha = Rig.glint(bug).)
// Rig.knee(hip, foot, a, b, side, knee) -> [x,y,z]: the knee of a leg in the model's own space, for building a
//              posed leg into a mesh (the far-away version). knee: [up, out] as above.
(function () {
  'use strict';
  const sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt, abs = Math.abs, exp = Math.exp, atan2 = Math.atan2, min = Math.min, max = Math.max, floor = Math.floor, PI = Math.PI;
  const J = new Float32Array(9);
  let V = new Float32Array(36);                 // how fast each foot's resting spot is moving (scratch)
  let hux, huy, huz, hfx, hfy, hfz;             // the heading last worked out by heading()
  const pick = (v, d) => v === undefined ? d : v;
  const hash = (a, b) => { const h = sin(a * 12.9898 + b * 78.233) * 43758.5453; return h - floor(h); };

  function legs(right, o) {
    o = o || {};
    const n = right.length * 2, sp = { n, hip: new Float32Array(n * 3), foot: new Float32Array(n * 3), a: new Float32Array(n), b: new Float32Array(n), ph: new Float32Array(n), side: new Float32Array(n) };
    let reach = 0, out = 1e-9;
    right.forEach((leg, k) => {
      for (let s = 0; s < 2; s++) {
        const i = k * 2 + s, sg = s ? -1 : 1, ph = leg.ph !== undefined ? leg.ph + s * 0.5 : o.gait === 'wave' ? k * (o.wave || 0.15) + s * 0.5 : (k + s) % 2 * 0.5;
        sp.hip.set([leg.hip[0] * sg, leg.hip[1], leg.hip[2]], i * 3); sp.foot.set([leg.foot[0] * sg, leg.foot[1], leg.foot[2]], i * 3);
        sp.a[i] = leg.a; sp.b[i] = leg.b; sp.side[i] = sg; sp.ph[i] = ph - floor(ph); reach += (leg.a + leg.b) / n; out = max(out, sqrt(leg.foot[0] * leg.foot[0] + leg.foot[2] * leg.foot[2]));
      }
    });
    sp.step = pick(o.step, reach * 0.5); sp.lift = pick(o.lift, reach * 0.12); sp.swing = pick(o.swing, 0.45); sp.tMin = pick(o.tMin, 0.1); sp.tMax = pick(o.tMax, 0.5);
    sp.spin = pick(o.spin, n ? 0.8 * sp.step / ((1 - sp.swing) * sp.tMin * out) : 1e9);      // radians a second: the outermost foot is then at 0.8 of the fastest it can step
    sp.bob = o.bob || 0; sp.sway = o.sway || 0; sp.turn = pick(o.turn, 14); sp.back = o.back || 0; sp.flinch = o.flinch || 0;
    sp.ku = o.knee ? o.knee[0] : 1; sp.ko = o.knee ? o.knee[1] : 0.4; sp.airOut = o.air ? o.air[0] : 1.15; sp.airUp = o.air ? o.air[1] : 0.8; sp.curl = o.curl || [0.3, 0.25, 0.3];
    return sp;
  }
  const BODY = legs([]);

  // which way the bug's back and nose point right now: its up and fwd if it has them, else upright and facing yaw
  function heading(b) {
    const up = b.up, fw = up && b.fwd, yaw = b.yaw || 0;
    hux = 0; huy = 1; huz = 0;
    if (up) { const l = sqrt(up[0] * up[0] + up[1] * up[1] + up[2] * up[2]); if (l > 1e-6) { hux = up[0] / l; huy = up[1] / l; huz = up[2] / l; } }
    if (fw) { hfx = fw[0]; hfy = fw[1]; hfz = fw[2]; } else { hfx = sin(yaw); hfy = 0; hfz = -cos(yaw); }
    const d = hfx * hux + hfy * huy + hfz * huz;
    hfx -= hux * d; hfy -= huy * d; hfz -= huz * d;
    let l = sqrt(hfx * hfx + hfy * hfy + hfz * hfz);
    if (l < 1e-4) { hfx = -hux * huy; hfy = 1 - huy * huy; hfz = -huz * huy; l = sqrt(hfx * hfx + hfy * hfy + hfz * hfz); }     // nose straight into the surface: head up the wall instead
    if (l < 1e-4) { hfx = 0; hfy = 0; hfz = -1; l = 1; }
    hfx /= l; hfy /= l; hfz /= l;
  }

  function make(b, sp) {
    const seed = hash(b.x + b.z * 0.37, b.y + b.z);
    return { sp, M: new Float32Array(16), f: new Float32Array(sp.n * 8), seed, T: seed * 30, ph: seed, bt: NaN, s: 1, dt: 0,
      x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: -1,
      speed: 0, pace: 0, walk: 0, turn: 0, mode: 0, mt: 0, curl: 0, hit: 0, hop: false, busy: false, fresh: true, tx: 0, ty: 0, tz: -1, td: 1e9 };
  }
  // the few kicks of a dying leg: 0 most of the time, a short fading shake now and then, none after about 4 s
  function twitch(t, k) {
    let v = 0;
    for (let e = 0; e < 4; e++) {
      const tau = t - (0.7 + e * 0.8 + hash(k, e) * 0.4);
      if (tau > 0 && tau < 0.6 && hash(e, k) > 0.3) v += sin(tau * 38) * exp(-tau * 9) * (1 - e * 0.2);
    }
    return v;
  }

  // A foot's 8 numbers in rg.f: where it is now (world), where its step began (world; or, off the ground, where it was
  // on the body when it left), how far through the step it is (1 = planted), and the step's speed (1 / seconds).
  function update(b, spec, scale) {
    const sp = spec || BODY, s = scale || 1, n = sp.n;
    let rg = b.rig;
    if (!rg || rg.sp !== sp) rg = b.rig = make(b, sp);
    const f = rg.f, M = rg.M, HP = sp.hip, FT = sp.foot;
    const bt = (b.t || 0) + (b.corpse || 0), dead = b.corpse !== undefined, mode = dead ? 2 : b.ground === false || (b.ground === undefined && b.leap > 0) ? 1 : 0;
    let dt = bt - rg.bt, snap = !(dt >= 0 && dt < 0.12);                 // first time, or not drawn for a while: start afresh
    const mx = b.x - rg.x, my = b.y - rg.y, mz = b.z - rg.z, moved = sqrt(mx * mx + my * my + mz * mz);
    if (moved > 12 + 2 * (b.r || 2)) snap = true;
    if (snap) dt = 0;
    rg.bt = bt; rg.dt = dt; rg.T += dt; rg.x = b.x; rg.y = b.y; rg.z = b.z;

    // leaving the ground (or dying): note where each foot is on the body, so that it moves on from there
    if (mode && mode !== rg.mode && !snap) {
      const k = 1 / (rg.s * rg.s);
      for (let i = 0; i < n; i++) {
        const o = i * 8, qx = f[o] - M[12], qy = f[o + 1] - M[13], qz = f[o + 2] - M[14];
        f[o + 3] = (qx * M[0] + qy * M[1] + qz * M[2]) * k; f[o + 4] = (qx * M[4] + qy * M[5] + qz * M[6]) * k; f[o + 5] = (qx * M[8] + qy * M[9] + qz * M[10]) * k;
      }
    }
    rg.mt = mode === rg.mode && !snap ? rg.mt + dt : 0;
    rg.s = s;

    // ---- the body's frame: turned towards the bug's heading a part of the way each frame ----
    heading(b);
    const pox = rg.dx, poy = rg.dy, poz = rg.dz, pux = rg.ux, puy = rg.uy, puz = rg.uz, pfx = rg.fx, pfy = rg.fy, pfz = rg.fz;     // the frame as last drawn
    if (snap) { rg.ux = hux; rg.uy = huy; rg.uz = huz; rg.fx = hfx; rg.fy = hfy; rg.fz = hfz; rg.ox = rg.oy = rg.oz = 0; rg.speed = rg.pace = rg.turn = 0; rg.hop = false; rg.fresh = true; }
    else if (dt > 0) {
      // a hop too big for its speed (stepping from a floor onto a wall, say; or pushed off a wall as it dies) is taken up over a few frames
      if (dead ? rg.mode !== 2 && moved > 1 : !rg.hop && moved > max(rg.speed * 3, 90) * dt + 0.25 * (b.r || 2)) { rg.ox -= mx; rg.oy -= my; rg.oz -= mz; rg.hop = true; }
      else { rg.speed += (moved / dt - rg.speed) * min(1, dt * 15); rg.hop = false; }
      const kd = exp(-dt * 12), k = 1 - exp(-dt * sp.turn), lim = mode ? 7 : sp.spin * dt;      // on its feet it turns no faster than its legs can step round
      rg.ox *= kd; rg.oy *= kd; rg.oz *= kd;
      // its back: tipped towards the way it should point, by a part of the angle between the two
      let d = pux * hux + puy * huy + puz * huz, tx = hux - pux * d, ty = huy - puy * d, tz = huz - puz * d, l = sqrt(tx * tx + ty * ty + tz * tz), full = atan2(l, d);
      if (l < 1e-4) { tx = pfx; ty = pfy; tz = pfz; l = 1; full = d < 0 ? PI : 0; }                 // right over: it tips forward
      let ang = min(full * k, lim), ca = cos(ang), sa = sin(ang) / l, ax = pux * ca + tx * sa, ay = puy * ca + ty * sa, az = puz * ca + tz * sa;
      l = sqrt(ax * ax + ay * ay + az * az);
      ax /= l; ay /= l; az /= l;
      // the old nose direction and the wanted one, both laid on the new surface; then turn one towards the other about up
      d = pfx * ax + pfy * ay + pfz * az;
      let ex = pfx - ax * d, ey = pfy - ay * d, ez = pfz - az * d;
      l = sqrt(ex * ex + ey * ey + ez * ez);
      if (l < 1e-4) { ex = hfx; ey = hfy; ez = hfz; l = 1; }
      ex /= l; ey /= l; ez /= l;
      d = hfx * ax + hfy * ay + hfz * az;
      tx = hfx - ax * d; ty = hfy - ay * d; tz = hfz - az * d;
      l = sqrt(tx * tx + ty * ty + tz * tz);
      if (l < 1e-4) { tx = ex; ty = ey; tz = ez; l = 1; }
      const cx = ay * ez - az * ey, cy = az * ex - ax * ez, cz = ax * ey - ay * ex;
      ang = atan2(tx * cx + ty * cy + tz * cz, tx * ex + ty * ey + tz * ez) * k;
      ang = ang > lim ? lim : ang < -lim ? -lim : ang;
      ca = cos(ang); sa = sin(ang);
      rg.fx = ex * ca + cx * sa; rg.fy = ey * ca + cy * sa; rg.fz = ez * ca + cz * sa; rg.ux = ax; rg.uy = ay; rg.uz = az;
      rg.turn = -ang / dt;
    }
    const Yx = rg.ux, Yy = rg.uy, Yz = rg.uz, Fx = rg.fx, Fy = rg.fy, Fz = rg.fz;
    const Xx = Fy * Yz - Fz * Yy, Xy = Fz * Yx - Fx * Yz, Xz = Fx * Yy - Fy * Yx;                    // right = forward x up
    const ox = b.x + rg.ox, oy = b.y + rg.oy, oz = b.z + rg.oz;
    rg.dx = ox; rg.dy = oy; rg.dz = oz;

    // ---- the pace of the legs, from how fast the feet's resting spots are moving over the ground ----
    const stance = 1 - sp.swing, step = sp.step * s;
    let T = sp.tMax, slip = 0, lead = 0, moving = false, adv = 0;
    if (n && !mode) {
      if (V.length < n * 3) V = new Float32Array(n * 3);
      const pXx = pfy * puz - pfz * puy, pXy = pfz * pux - pfx * puz, pXz = pfx * puy - pfy * pux;
      let pace = 0;
      for (let i = 0; i < n; i++) {
        const q = i * 3, rx = FT[q] * s, ry = FT[q + 1] * s, rz = FT[q + 2] * s, k = dt > 0 && !snap ? 1 / dt : 0;
        const vx = (ox - pox + (Xx - pXx) * rx + (Yx - pux) * ry - (Fx - pfx) * rz) * k, vy = (oy - poy + (Xy - pXy) * rx + (Yy - puy) * ry - (Fy - pfy) * rz) * k, vz = (oz - poz + (Xz - pXz) * rx + (Yz - puz) * ry - (Fz - pfz) * rz) * k;
        V[q] = vx; V[q + 1] = vy; V[q + 2] = vz; pace = max(pace, vx * vx + vy * vy + vz * vz);
      }
      pace = sqrt(pace);                                                 // the legs keep time with the foot that has furthest to go
      // quick to speed up, slower to settle (the first frame after a fresh start has nothing to smooth)
      if (dt > 0 && !snap) { rg.pace = rg.fresh ? pace : rg.pace + (pace - rg.pace) * min(1, dt * (pace > rg.pace ? 40 : 10)); rg.fresh = false; }
      moving = rg.pace > 0.8 * s;
      T = step / (max(rg.pace, 1e-3) * stance);
      T = T < sp.tMin ? sp.tMin : T > sp.tMax ? sp.tMax : T;
      const hold = step / (stance * T);                                  // the fastest the feet can keep up with at this pace
      if (rg.pace > hold * 1.05) slip = 1 - hold / rg.pace;
      lead = (1 - slip) * stance * T * 0.5;
      if (moving || rg.busy) { adv = 1 / T; rg.ph += dt * adv; rg.ph -= floor(rg.ph); }
      rg.walk = min(1, rg.pace * T / step);
    } else rg.walk = 0;

    // ---- the body's matrix: bobbing with the steps, jolted by a hit, rolled onto its back when dead ----
    let roll = mode ? 0 : sp.sway * rg.walk * sin(rg.ph * 2 * PI), rise = mode ? 0 : sp.bob * rg.walk * sin(rg.ph * 4 * PI), cu = 0;
    let sq = 0;                                   // how hard a dying bug still squirms (bug.squirm: seconds it goes on, js/rifle.js), 1 .. 0
    if (dead) {
      const q = min(1, b.corpse / 0.3), c = min(1, b.corpse / 0.55);
      if (sp.back) { roll = PI * q * q * (3 - 2 * q) * (rg.seed < 0.5 ? 1 : -1); rise = sin(PI * q) * sp.back * 0.6; }
      cu = c * c * (3 - 2 * c);
      if (b.squirm > 0 && b.corpse < b.squirm) {
        // it writhes in fits, each weaker than the last: the body rocks about its length, the legs half open and pedal
        const t = b.corpse, k = 1 - t / b.squirm, fit = 0.55 + 0.45 * sin(t * 1.7 + rg.seed * 20) * sin(t * 0.9 + rg.seed * 7);
        sq = k * k * min(1, t / 0.4) * max(0, fit);
        roll += sq * 0.32 * sin(t * 8.5 + rg.seed * 30) * (0.6 + 0.4 * sin(t * 3.1));
        cu *= 1 - 0.55 * sq;
      }
    }
    rg.squirm = sq; rg.curl = cu; rg.hit = max(0, min(1, (b.flash - (b.corpse || 0)) * 10)) || 0;      // (nothing counts a corpse's flash down: its time dead does)
    const cr = cos(roll), sr = sin(roll), mid = sp.back * 0.5, fl = sp.flinch * rg.hit, up2 = mid + rise - fl * 0.4;
    const Ax = Xx * cr - Yx * sr, Ay = Xy * cr - Yy * sr, Az = Xz * cr - Yz * sr, Bx = Xx * sr + Yx * cr, By = Xy * sr + Yy * cr, Bz = Xz * sr + Yz * cr;
    M[0] = Ax * s; M[1] = Ay * s; M[2] = Az * s; M[3] = 0; M[4] = Bx * s; M[5] = By * s; M[6] = Bz * s; M[7] = 0; M[8] = -Fx * s; M[9] = -Fy * s; M[10] = -Fz * s; M[11] = 0;
    M[12] = ox + (Yx * up2 - Bx * mid - Fx * fl) * s; M[13] = oy + (Yy * up2 - By * mid - Fy * fl) * s; M[14] = oz + (Yz * up2 - Bz * mid - Fz * fl) * s; M[15] = 1;

    const pl = typeof p !== 'undefined' && p;
    if (pl) {
      const qx = pl.x - ox, qy = pl.y + 4.5 - oy, qz = pl.z - oz;
      rg.tx = (qx * Xx + qy * Xy + qz * Xz) / s; rg.ty = (qx * Yx + qy * Yy + qz * Yz) / s; rg.tz = -(qx * Fx + qy * Fy + qz * Fz) / s; rg.td = sqrt(qx * qx + qy * qy + qz * qz);
    }

    // ---- the feet ----
    if (!snap && !dt && mode === rg.mode) return rg;                     // drawn again before the game moved on: they are where they were
    if (mode) {
      // off the ground or dead: each foot goes to a spot on the body and travels with it
      const e = dead ? cu : min(1, rg.mt / 0.12), cv = sp.curl;
      for (let i = 0; i < n; i++) {
        const o = i * 8, q = i * 3, hx = HP[q], hy = HP[q + 1], hz = HP[q + 2], rx = FT[q], rz = FT[q + 2];
        let gx, gy, gz;
        if (dead) {
          const tw = twitch(b.corpse, i + rg.seed * 9) * 0.3 + sq * 0.6 * sin(b.corpse * (11 + 4 * hash(i, rg.seed)) + i * 1.9);      // (and its pedalling, squirming)
          gx = hx * cv[0]; gy = hy * cv[1]; gz = hz + (rz - hz) * cv[2];
          gx += (rx - gx) * tw; gz += (rz - gz) * tw; gy += sq * 0.5 * abs(hy) * sin(b.corpse * 9 + i * 2.3);
        } else { gx = hx + (rx - hx) * sp.airOut; gy = hy * sp.airUp + sin(rg.T * 21 + i * 2.4) * hy * 0.12; gz = hz + (rz - hz) * sp.airOut; }
        if (snap) { f[o + 3] = dead ? rx : gx; f[o + 4] = dead ? FT[q + 1] : gy; f[o + 5] = dead ? rz : gz; }
        gx = f[o + 3] + (gx - f[o + 3]) * e; gy = f[o + 4] + (gy - f[o + 4]) * e; gz = f[o + 5] + (gz - f[o + 5]) * e;
        f[o] = M[12] + M[0] * gx + M[4] * gy + M[8] * gz; f[o + 1] = M[13] + M[1] * gx + M[5] * gy + M[9] * gz; f[o + 2] = M[14] + M[2] * gx + M[6] * gy + M[10] * gz; f[o + 6] = 1;
      }
    } else if (n) {
      const land = rg.mode === 1, PH = sp.ph, lift = sp.lift * s, sw = sp.swing, cap = step * 0.55;
      // A long frame (a slow machine draws once for several steps of the game) is walked through in pieces of 1/60 s or
      // less, each with the body where it was at that moment: otherwise feet miss their moment to step and get dragged.
      const m = snap ? 1 : min(8, max(1, Math.ceil(dt * 60 - 0.01))), h = dt / m;
      let busy = false;
      for (let j = 1; j <= m; j++) {
        const ago = dt - j * h, ph = rg.ph - adv * ago;
        for (let i = 0; i < n; i++) {
          const o = i * 8, q = i * 3, rx = FT[q] * s, ry = FT[q + 1] * s, rz = FT[q + 2] * s, vx = V[q] * (1 - slip), vy = V[q + 1] * (1 - slip), vz = V[q + 2] * (1 - slip);
          const wx = ox + Xx * rx + Yx * ry - Fx * rz - V[q] * ago, wy = oy + Xy * rx + Yy * ry - Fy * rz - V[q + 1] * ago, wz = oz + Xz * rx + Yz * ry - Fz * rz - V[q + 2] * ago;     // its resting spot
          let lp = ph + PH[i];
          lp -= floor(lp);
          if (snap) {
            // set down in the middle of a stride if it is on the move, so that it looks caught mid-walk
            let off = 0, hgt = 0;
            f[o + 6] = 1;
            if (b.moving) {
              if (lp < sw) { off = lp / sw - 0.5; hgt = lift * sin(PI * lp / sw); f[o + 6] = lp / sw; f[o + 7] = 1 / ((sw - lp) * sp.tMin * 2 + 0.03); f[o + 3] = wx - Fx * step * 0.4; f[o + 4] = wy - Fy * step * 0.4; f[o + 5] = wz - Fz * step * 0.4; }
              else off = 0.5 - (lp - sw) / stance;
            }
            f[o] = wx + Fx * off * step * 0.8 + Yx * hgt; f[o + 1] = wy + Fy * off * step * 0.8 + Yy * hgt; f[o + 2] = wz + Fz * off * step * 0.8 + Yz * hgt;
            continue;
          }
          // where it should come down: ahead of its resting spot (never much more than half a step), so that the spot passes over it in mid-stance
          const vv = vx * vx + vy * vy + vz * vz, ld = vv * lead * lead > cap * cap ? cap / sqrt(vv) : lead, gx = wx + vx * ld, gy = wy + vy * ld, gz = wz + vz * ld;
          if (f[o + 6] < 1) {
            const s2 = f[o + 6] + h * f[o + 7];
            if (s2 >= 1) { f[o] = gx; f[o + 1] = gy; f[o + 2] = gz; f[o + 6] = 1; }
            else {
              const e = s2 * s2 * (3 - 2 * s2), rem = (1 - s2) / f[o + 7], ax = gx + vx * rem - f[o + 3], ay = gy + vy * rem - f[o + 4], az = gz + vz * rem - f[o + 5];
              const hgt = lift * sin(PI * s2) * min(1, sqrt(ax * ax + ay * ay + az * az) / (step * 0.5));
              f[o] = f[o + 3] + ax * e + Yx * hgt; f[o + 1] = f[o + 4] + ay * e + Yy * hgt; f[o + 2] = f[o + 5] + az * e + Yz * hgt; f[o + 6] = s2;
              busy = true;
            }
          } else {
            if (slip) { f[o] += V[q] * h * slip; f[o + 1] += V[q + 1] * h * slip; f[o + 2] += V[q + 2] * h * slip; }
            const ex = gx - f[o], ey = gy - f[o + 1], ez = gz - f[o + 2], err = sqrt(ex * ex + ey * ey + ez * ez), need = err > (moving ? 0.3 : 0.45) * step;
            const hx = HP[q], hy = HP[q + 1], hz = HP[q + 2], kx = M[12] + M[0] * hx + M[4] * hy + M[8] * hz - V[q] * ago - f[o], ky = M[13] + M[1] * hx + M[5] * hy + M[9] * hz - V[q + 1] * ago - f[o + 1], kz = M[14] + M[2] * hx + M[6] * hy + M[10] * hz - V[q + 2] * ago - f[o + 2];
            const far = sqrt(kx * kx + ky * ky + kz * kz) > (sp.a[i] + sp.b[i]) * s * 0.97 || err > 2.2 * step, due = need && lp < sw * 0.5;
            if (need) busy = true;
            if (due || far || (land && j === 1)) {                        // lift off; a foot left out of reach, or one just landed, steps at once
              f[o + 3] = f[o]; f[o + 4] = f[o + 1]; f[o + 5] = f[o + 2]; f[o + 6] = 0;
              f[o + 7] = 1 / max(0.035, (due ? sw - lp : sw * 0.45) * T);
              busy = true;
            }
          }
        }
      }
      rg.busy = busy;
    }
    rg.mode = mode;
    return rg;
  }

  // the knee: the hip, the foot (pulled back within reach if need be) and two lengths leave it a circle to lie on;
  // (px, py, pz) says which way along that circle it points
  function solve(ax, ay, az, bx, by, bz, a, c, px, py, pz, fbx, fby, fbz) {
    let dx = bx - ax, dy = by - ay, dz = bz - az, d = sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1e-6) { dx = -px; dy = -py; dz = -pz; d = sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= d; dy /= d; dz /= d; d = 0; } else { dx /= d; dy /= d; dz /= d; }
    const L = (a + c) * 0.999, lo = abs(a - c) + (a + c) * 0.02;
    d = d > L ? L : d < lo ? lo : d;
    let t = px * dx + py * dy + pz * dz;
    px -= dx * t; py -= dy * t; pz -= dz * t;
    let l = sqrt(px * px + py * py + pz * pz);
    if (l < 1e-5) { t = fbx * dx + fby * dy + fbz * dz; px = fbx - dx * t; py = fby - dy * t; pz = fbz - dz * t; l = sqrt(px * px + py * py + pz * pz) || 1; }
    const al = (a * a - c * c + d * d) / (2 * d), h = sqrt(max(0, a * a - al * al)) / l;
    J[0] = ax; J[1] = ay; J[2] = az; J[3] = ax + dx * al + px * h; J[4] = ay + dy * al + py * h; J[5] = az + dz * al + pz * h; J[6] = ax + dx * d; J[7] = ay + dy * d; J[8] = az + dz * d;
    return J;
  }
  function leg(rg, i) {
    const sp = rg.sp, M = rg.M, f = rg.f, o = i * 8, q = i * 3, s = rg.s, hx = sp.hip[q], hy = sp.hip[q + 1], hz = sp.hip[q + 2];
    // knees point up and out from the body; when it lies dead they fold the other way, over the belly
    const ku = sp.ku * (1 - 2 * rg.curl), ko = sp.ko * sp.side[i];
    return solve(M[12] + M[0] * hx + M[4] * hy + M[8] * hz, M[13] + M[1] * hx + M[5] * hy + M[9] * hz, M[14] + M[2] * hx + M[6] * hy + M[10] * hz, f[o], f[o + 1], f[o + 2], sp.a[i] * s, sp.b[i] * s,
      M[4] * ku + M[0] * ko, M[5] * ku + M[1] * ko, M[6] * ku + M[2] * ko, M[0] * sp.side[i], M[1] * sp.side[i], M[2] * sp.side[i]);
  }
  function knee(hip, foot, a, b, side, kn) {
    const P = solve(hip[0], hip[1], hip[2], foot[0], foot[1], foot[2], a, b, (kn ? kn[1] : 0.4) * side, kn ? kn[0] : 1, 0, side, 0, 0);
    return [P[3], P[4], P[5]];
  }

  function aim(out, px, py, pz, fx, fy, fz, ux, uy, uz, sx, sy, sz) {
    let l = sqrt(fx * fx + fy * fy + fz * fz) || 1;
    fx /= l; fy /= l; fz /= l;
    let xx = fy * uz - fz * uy, xy = fz * ux - fx * uz, xz = fx * uy - fy * ux;
    l = sqrt(xx * xx + xy * xy + xz * xz);
    if (l < 1e-6) {                                                        // up runs along the way it points: any side will do
      if (abs(fx) < 0.9) { xx = 0; xy = fz; xz = -fy; } else { xx = -fz; xy = 0; xz = fx; }
      l = sqrt(xx * xx + xy * xy + xz * xz);
    }
    xx /= l; xy /= l; xz /= l;
    out[0] = xx * sx; out[1] = xy * sx; out[2] = xz * sx; out[3] = 0;
    out[4] = (xy * fz - xz * fy) * sy; out[5] = (xz * fx - xx * fz) * sy; out[6] = (xx * fy - xy * fx) * sy; out[7] = 0;
    out[8] = -fx * sz; out[9] = -fy * sz; out[10] = -fz * sz; out[11] = 0; out[12] = px; out[13] = py; out[14] = pz; out[15] = 1;
    return out;
  }
  function bone(out, P, k, side, w) {
    const o = k * 3, s = w || 1;
    // its top side: the way the knee stands off the line from hip to foot
    return aim(out, P[o], P[o + 1], P[o + 2], P[o + 3] - P[o], P[o + 4] - P[o + 1], P[o + 5] - P[o + 2], P[3] - (P[0] + P[6]) / 2, P[4] - (P[1] + P[7]) / 2, P[5] - (P[2] + P[8]) / 2, side < 0 ? -s : s, s, s);
  }
  function toe(out, rg, P, side, w) {
    const M = rg.M, s = w || 1, ux = M[4], uy = M[5], uz = M[6], k = (rg.mode ? 0.3 : 1) / (ux * ux + uy * uy + uz * uz);
    let dx = P[6] - P[0], dy = P[7] - P[1], dz = P[8] - P[2];
    const d = (dx * ux + dy * uy + dz * uz) * k;
    dx -= ux * d; dy -= uy * d; dz -= uz * d;
    return aim(out, P[6], P[7], P[8], dx, dy, dz, ux, uy, uz, side < 0 ? -s : s, s, s);
  }
  function elbow(out, P, side, w) {
    const ax = P[0] - P[3], ay = P[1] - P[4], az = P[2] - P[5], bx = P[6] - P[3], by = P[7] - P[4], bz = P[8] - P[5];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const k = (w || 1) * (side < 0 ? -1 : 1) / (sqrt(nx * nx + ny * ny + nz * nz) || 1);
    out[0] = ax; out[1] = ay; out[2] = az; out[3] = 0; out[4] = bx; out[5] = by; out[6] = bz; out[7] = 0; out[8] = nx * k; out[9] = ny * k; out[10] = nz * k; out[11] = 0;
    out[12] = P[3]; out[13] = P[4]; out[14] = P[5]; out[15] = 1;
    return out;
  }
  function at(out, P, x, y, z, yaw, pitch, roll, scale) {
    const cy = cos(yaw || 0), sy = sin(yaw || 0), cp = cos(pitch || 0), sp = sin(pitch || 0), cr = cos(roll || 0), sr = sin(roll || 0), k = scale === undefined ? 1 : scale;
    const a0 = (cy * cr + sy * sr * sp) * k, a1 = -sr * cp * k, a2 = (sy * cr - cy * sr * sp) * k, b0 = (cy * sr - sy * cr * sp) * k, b1 = cr * cp * k, b2 = (sy * sr + cy * cr * sp) * k, c0 = -sy * cp * k, c1 = -sp * k, c2 = cy * cp * k;
    const p0 = P[0], p1 = P[1], p2 = P[2], p4 = P[4], p5 = P[5], p6 = P[6], p8 = P[8], p9 = P[9], p10 = P[10];
    out[12] = P[12] + p0 * x + p4 * y + p8 * z; out[13] = P[13] + p1 * x + p5 * y + p9 * z; out[14] = P[14] + p2 * x + p6 * y + p10 * z; out[15] = 1;
    out[0] = p0 * a0 + p4 * a1 + p8 * a2; out[1] = p1 * a0 + p5 * a1 + p9 * a2; out[2] = p2 * a0 + p6 * a1 + p10 * a2; out[3] = 0;
    out[4] = p0 * b0 + p4 * b1 + p8 * b2; out[5] = p1 * b0 + p5 * b1 + p9 * b2; out[6] = p2 * b0 + p6 * b1 + p10 * b2; out[7] = 0;
    out[8] = p0 * c0 + p4 * c1 + p8 * c2; out[9] = p1 * c0 + p5 * c1 + p9 * c2; out[10] = p2 * c0 + p6 * c1 + p10 * c2; out[11] = 0;
    return out;
  }
  function mirror(M) { M[0] = -M[0]; M[1] = -M[1]; M[2] = -M[2]; return M; }
  function pt(out, o, M, x, y, z) {
    out[o] = M[12] + M[0] * x + M[4] * y + M[8] * z; out[o + 1] = M[13] + M[1] * x + M[5] * y + M[9] * z; out[o + 2] = M[14] + M[2] * x + M[6] * y + M[10] * z;
    return out;
  }

  function lod(b, rad, far) {
    const u = b.up, k = b.h / 2, mx = u ? b.x + u[0] * k : b.x, my = u ? b.y + u[1] * k : b.y + k, mz = u ? b.z + u[2] * k : b.z;
    if (!R.visible(mx, my, mz, rad) && !R.casts(mx, my, mz, rad)) return 0;      // (casts: off screen, but its shadow may not be)
    const E = R.cam.E, dx = mx - E[0], dy = my - E[1], dz = mz - E[2], d = sqrt(dx * dx + dy * dy + dz * dz);
    Rig.dist = d;
    b.rigFar = d > (far || 250) * (b.rigFar ? 0.94 : 1.06);            // a little slack, so that a bug right at the edge does not flicker between the two
    return b.rigFar ? 1 : 2;
  }
  function place(out, b, back, scale) {
    heading(b);
    const s = scale || 1, flip = b.corpse !== undefined && back ? -1 : 1, lift = flip < 0 ? back * s : 0;
    const xx = (hfy * huz - hfz * huy) * flip * s, xy = (hfz * hux - hfx * huz) * flip * s, xz = (hfx * huy - hfy * hux) * flip * s;
    out[0] = xx; out[1] = xy; out[2] = xz; out[3] = 0; out[4] = hux * flip * s; out[5] = huy * flip * s; out[6] = huz * flip * s; out[7] = 0; out[8] = -hfx * s; out[9] = -hfy * s; out[10] = -hfz * s; out[11] = 0;
    out[12] = b.x + hux * lift; out[13] = b.y + huy * lift; out[14] = b.z + huz * lift; out[15] = 1;
    return out;
  }
  function glint(b) {
    const l = b.lit;
    if (!l) return 0;
    const v = (l[0] + l[1] + l[2]) / 3;
    return v < 0.2 ? 1 : v > 0.5 ? 0 : (0.5 - v) / 0.3;
  }

  // ---- the same flash when hit and the same glint in the eyes for every creature ----
  const TINT = [1, 1, 1], HIT_TINT = [2.6, 2.4, 2.2], HIT_LIT = [1.7, 1.7, 1.7];
  const ICE = [1.45, 1.7, 2.1], ICE_LIT = [0, 0, 0];                   // frozen solid (bug.ice, js/canair.js): its light made pale and cold
  const SPARK = R.addMesh(MeshKit.ellipsoid(1, 1.2, 0.7, { lo: true }));
  function solid(o, b, tex, shade) {
    const hit = b.flash > (b.corpse || 0);                             // (nothing counts a corpse's flash down: its time dead does)
    TINT[0] = TINT[1] = TINT[2] = shade === undefined ? 1 : shade;
    o.tex = tex; o.tint = hit ? HIT_TINT : TINT; o.lit = hit ? HIT_LIT : b.lit; o.glow = false; o.alpha = 1;
    if (b.ice && !hit && b.lit) { for (let i = 0; i < 3; i++) ICE_LIT[i] = b.lit[i] * ICE[i]; o.lit = ICE_LIT; }      // (on the light, not the tint: a kind's own look.tint, js/models-crawlers.js, still shows through)
    return o;
  }
  // how much bigger eyes are drawn this far off, for one that start to grow at `grow` cm (also js/models-crawlers.js's shine)
  const eyeGrow = (grow, most) => min(most || Rig.EYE_MOST, max(1, Math.sqrt(Rig.dist / grow)));
  function eyes(o, b, M, eye, color, grow) {
    const k = glint(b);
    if (!(k > 0) || b.corpse !== undefined) return;
    const s = eyeGrow(grow || 40), x = eye[0];
    o.tex = 4; o.tint = color; o.glow = true; o.alpha = k;            // (texture 4 is the renderer's plain white)
    R.mesh(SPARK, at(R.mat(), M, x, eye[1], eye[2], 0, 0, 0, eye[3] * s), o);
    R.mesh(SPARK, at(R.mat(), M, -x, eye[1], eye[2], 0, 0, 0, eye[3] * s), o);
  }

  Object.assign(Rig, { legs, update, leg, knee, bone, toe, elbow, at, mirror, aim, pt, lod, place, glint, solid, eyes, eyeGrow, SPARK, EYE_MOST: 2.5, dist: 0 });      // (SPARK: the eyes' mesh, for other points of light)
})();
