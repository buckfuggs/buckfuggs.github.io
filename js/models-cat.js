// Tiny Bug Hunter — js/models-cat.js: the house cat, drawn (js/cat.js is her mind). About 45 cm nose to rump and 26 to the shoulders'
// top, to Buck's 6. She faces -z, feet at y = 0. Every pose is worked out here from what js/cat.js keeps, each 0..1: Cat.sleep (curled
// down on her paws, eyes shut), low (creeping), sit, paw (the right forepaw up and out), ear, eyes, and Cat.walked (cm gone, so that a
// foot on the ground stays where it is), Cat.air (leaping). Her eyes shine in the dark, as the bugs' do.
(function () {
  'use strict';
  const K = MeshKit;
  // her coat: near black, with darker bars across; paler under the belly (u = 0)
  const COAT = R.addTexture((u, v) => {
    const n = R.fbm(u, v, 9, 14, 41), bar = Math.sin(v * 44 + 2.2 * R.fbm(u, v, 4, 4, 12)) > 0.35 ? 0.72 : 1, belly = Math.max(0, 1 - Math.min(u, 1 - u) * 7), hair = 0.8 + 0.4 * R.vnoise(u, v, 90, 24, 5);
    const k = (0.62 + 0.5 * n) * bar * hair + belly * 0.35;
    return [Math.min(1, k), Math.min(1, k * 0.93), Math.min(1, k * 0.86)];
  }, 128);
  const mesh = m => R.addMesh(m);
  const TORSO = mesh(K.loft([[-15, 0, 0], [-14, 3.4, 4], [-9, 5, 5.6, 6], [-2, 5.4, 5.4, 6.6], [6, 5.6, 5.8, 6.2], [12, 5.2, 5.8, 5], [16, 3, 3.6], [17.5, 0, 0]], { around: 16, sub: 3 }));
  const NECK = mesh(K.loft([[-6, 3.3, 3.4], [0, 3.6, 3.8], [6, 4.2, 4.6]], { around: 12, sub: 2 }));
  const SKULL = mesh(K.join(K.ellipsoid(4.5, 4, 4.6, { around: 16, along: 10 }), K.move(K.ellipsoid(2.5, 1.9, 2.3, { around: 12, along: 6 }), 0, -1.3, -3.6), K.move(K.ellipsoid(2.1, 1.1, 2, { around: 10, along: 6 }), 0, -2.6, -2.8)));
  const EAR = mesh(K.warp(K.lathe([[2, 0], [1.5, 1.8], [0, 4.4]], { sides: 8 }), q => { q[2] *= 0.42; }));
  const EARIN = mesh(K.move(K.warp(K.lathe([[1.3, 0.3], [0.9, 1.7], [0, 3.4]], { sides: 6 }), q => { q[2] *= 0.3; }), 0, 0, -0.45));
  const NOSE = mesh(K.move(K.ellipsoid(0.7, 0.45, 0.5, { around: 8, along: 4 }), 0, -0.7, -5.8));
  const WHISK = mesh(K.both(K.join(...[-0.5, 0, 0.5].map(a => K.spike([1.8, -1.6 + a * 0.6, -4.8], [8.6, -1.3 + a * 3.2, -4], 0.05, 3)))));
  const EYE = mesh(K.ellipsoid(1, 0.95, 0.5, { around: 12, along: 6 })), SLIT = mesh(K.ellipsoid(0.2, 0.85, 0.2, { around: 6, along: 4 }));
  const rod = (l, r0, r1) => mesh(K.capsule(r0, l + r0 + r1, { r1, around: 10 }));      // (its middle at the origin, -z end r0)
  const LEN = { arm: [10.5, 10], leg: [11, 11.5] };
  const UPPERF = rod(LEN.arm[0], 2.3, 2.9), LOWERF = rod(LEN.arm[1], 1.6, 2.1), UPPERH = rod(LEN.leg[0], 2.3, 4), LOWERH = rod(LEN.leg[1], 1.5, 2.2);
  const PAW = mesh(K.join(K.move(K.ellipsoid(2, 1.2, 2.6, { around: 10, along: 6 }), 0, 1.1, -0.8), ...[-1.1, 0, 1.1].map(x => K.move(K.ellipsoid(0.65, 0.7, 0.9, { around: 6, along: 4 }), x, 0.75, -3))));
  const CLAWS = mesh(K.join(...[-1.1, 0, 1.1].map(x => K.spike([x, 0.9, -3.5], [x * 1.15, 0.1, -5.2], 0.24, 4))));
  const TAIL = [0, 1, 2, 3, 4, 5, 6, 7].map(i => rod(3.6, 1.5 - i * 0.06, 1.55 - i * 0.06));
  const COLLAR = mesh(K.lathe([[4, -0.6], [4.5, -0.6], [4.5, 0.6], [4, 0.6]], { sides: 18, axis: 'z' })), BELL = mesh(K.ellipsoid(1, 1, 1, { around: 10, along: 6 }));

  const O = { tex: 0, tint: null, lit: [0, 0, 0], gloss: 0.12, glow: false, alpha: 1 };
  const DARK = [0.34, 0.32, 0.31], PAWS = [0.42, 0.4, 0.38], PINK = [0.6, 0.36, 0.36], WHITE = [0.85, 0.83, 0.8], RED = [0.62, 0.08, 0.1], BRASS = [0.86, 0.66, 0.24], SHINE = [0.72, 0.95, 0.3], BLACK = [0.02, 0.02, 0.02];
  const put = (id, X, tint, tex, gloss) => { O.tex = tex === undefined ? COAT : tex; O.tint = tint; O.gloss = gloss === undefined ? 0.12 : gloss; O.glow = false; O.alpha = 1; R.mesh(id, X, O); };
  const at = (P, x, y, z, yaw, pitch, roll, s) => Rig.at(R.mat(), P, x, y, z, yaw || 0, pitch || 0, roll || 0, s);
  const LM = new Float32Array(16), mix = (a, b, k) => a + (b - a) * k;
  // a rod from a to b (her own space)
  function bone(id, B, a, b, tint) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, f = [dx / l, dy / l, dz / l];
    M4.frame(LM, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, f, Math.abs(f[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]);
    put(id, M4.mul(R.mat(), B, LM), tint);
  }
  // a leg from its joint h to its foot f, the knee out towards k (-1 forward, 1 back); L2 the length of each half; fold 0..1: tucked under her asleep, the halves run into each other
  function leg(B, up, lo, h, f, L2, k, claws, fold) {
    let dx = f[0] - h[0], dy = f[1] + 1.4 - h[1], dz = f[2] - h[2], d = Math.hypot(dx, dy, dz) || 1; const q0 = 1 - 0.45 * (fold || 0), a = L2[0] * q0, b = L2[1] * q0, m = Math.min(d, (a + b) * 0.995);
    if (d > m) { dx *= m / d; dy *= m / d; dz *= m / d; d = m; }
    const t = Math.max(-a, Math.min(a, (a * a - b * b + d * d) / (2 * d))), q = Math.sqrt(Math.max(0, a * a - t * t)), nl = Math.hypot(dy, dz) || 1, ny = -dz / nl * -k, nz = dy / nl * -k;      // (square to the leg, in the plane it swings in)
    const kn = [h[0] + dx * t / d, h[1] + dy * t / d + ny * q, h[2] + dz * t / d + nz * q]; if (kn[1] < 2) kn[1] = 2;
    const e = [h[0] + dx, h[1] + dy, h[2] + dz];
    bone(up, B, h, kn, DARK); bone(lo, B, kn, e, DARK);
    const P = at(B, e[0], e[1] - 1.4, e[2], 0, claws ? 0.5 : 0, 0); put(PAW, P, PAWS); if (claws) put(CLAWS, P, WHITE, 0, 0.6);
  }
  const lit = [0, 0, 0], BM = new Float32Array(16);
  on('draw', () => {
    const C = window.Cat; if (!C || !C.on || C.x < -8e3 || !R.visible(C.x, C.y + 12, C.z, 34, 1000)) return;
    const l = R.lightAt(C.x, C.y + 6, C.z, lit); O.lit = l;
    const sl = C.sleep, low = C.low * (1 - sl), sit = C.sit * (1 - sl), air = C.air ? Math.min(1, C.air.t / C.air.T) : -1, t = time, sp = C.speed;
    const B = M4.yaw(BM, C.x, C.y, C.z, C.yaw);
    // the body: how high, and how it tips (sitting: her rump on the floor)
    let H = mix(mix(17.5, 11, low), 6.4, sl) + 0.35 * Math.sin(t * (sl > 0.5 ? 1.9 : 3)) * (sp > 6 ? 0 : 1), tip = sit * 0.72, zb = 0;
    if (sit > 0) H = mix(H, 14.5, sit);
    if (C.state === 'rise') { const s = Math.sin(Math.min(1, C.t / 1.7) * Math.PI); tip -= 0.28 * s; }      // the stretch: chest down, rump up
    if (air >= 0) tip = 0.5 - 1.0 * air;
    if (C.state === 'fright' && C.t < 0.35) H += 4;
    const wag = C.state === 'wind' ? Math.sin(t * 17) * 0.07 : 0;      // the wriggle
    const TM = at(B, 0, H, zb, wag, tip, 0);
    put(TORSO, TM, DARK);
    const cy = Math.cos(tip), sy = Math.sin(tip), on = (x, y, z) => [x + wag * z * 0.9, H + y * cy - z * sy, zb + z * cy + y * sy];      // a spot on the body, in her space
    // the legs: a foot on the ground goes back as fast as she goes on (Cat.walked), then swings forward again
    const run = sp > 60, S2 = run ? 26 : 15, ph = C.walked / (S2 * 1.6), go = Math.min(1, sp / 14);
    const foot = (o, home) => { let q = (ph + o) % 1; const st = 0.62; if (q < st) return [home - go * S2 * (0.5 - q / st), 0]; q = (q - st) / (1 - st); return [home + go * S2 * (0.5 - q), go * 4 * Math.sin(q * Math.PI)]; };
    const OFFS = run ? [0, 0.12, 0.5, 0.62] : [0, 0.5, 0.75, 0.25];
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, sh = on(3.6 * s, -1, -10), hp = on(3.8 * s, 0, 11.5);
      let a = foot(OFFS[i], mix(-10.5, -13, low)), b = foot(OFFS[2 + i], 12), fa = [3.6 * s, a[1], a[0]], fb = [4.2 * s, b[1], b[0]];
      if (sit) fb = [mix(fb[0], 6 * s, sit), 0, mix(fb[2], 4, sit)];
      if (air >= 0) { fa = [3.6 * s, H - 6 + 4 * air, -19 - 4 * (1 - air)]; fb = [4 * s, H - 9, 20 - 8 * air]; }
      if (sl > 0) { fa = [mix(fa[0], 2.6 * s, sl), 0, mix(fa[2], -14, sl)]; fb = [mix(fb[0], 5.4 * s, sl), 0, mix(fb[2], 7, sl)]; }
      let claws = air >= 0;
      if (i === 0 && C.paw > 0) {                   // the paw: up beside her head, then out at him
        const k = C.paw, dx = p.x - C.x, dz = p.z - C.z, lx = dx * Math.cos(C.yaw) + dz * Math.sin(C.yaw), lz = -dx * Math.sin(C.yaw) + dz * Math.cos(C.yaw), d = Math.hypot(lx, lz) || 1, m = Math.min(d, 30);
        const up = Math.min(1, k * 2), out = Math.max(0, k * 2 - 1); claws = true;
        fa = [mix(mix(fa[0], 5, up), lx / d * m, out), mix(mix(fa[1], 21, up), Math.max(0, p.y - C.y), out), mix(mix(fa[2], -15, up), lz / d * m, out)];
        const r = Math.hypot(fa[0] - sh[0], fa[1] - sh[1], fa[2] - sh[2]), mx = 27;      // (stretched, her shoulder goes with it)
        if (r > 20) { const q = Math.min(r, mx) - 20; sh[0] += (fa[0] - sh[0]) / r * q; sh[1] += (fa[1] - sh[1]) / r * q; sh[2] += (fa[2] - sh[2]) / r * q; }
      }
      if (sl > 0) { hp[1] -= 1.6 * sl; hp[0] += 0.8 * s * sl; }
      leg(B, UPPERF, LOWERF, sh, fa, LEN.arm, 1, claws, sl);
      leg(B, UPPERH, LOWERH, hp, fb, LEN.leg, -1, false, sl);
    }
    // the neck and the head: towards him when she knows where he is, down on her paws asleep
    const nk = on(0, 2.2, -13), aware = C.sees || stare(C), dx = p.x - C.x, dz = p.z - C.z, lx = dx * Math.cos(C.yaw) + dz * Math.sin(C.yaw), lz = -dx * Math.sin(C.yaw) + dz * Math.cos(C.yaw), clampA = (v, m) => Math.max(-m, Math.min(m, v));
    const hy = aware ? clampA(Math.atan2(lx, -lz), 1.2) : sp < 5 && sl < 0.5 ? 0.5 * Math.sin(t * 0.9) : 0;
    const hd = [nk[0] + Math.sin(hy) * 4, mix(nk[1] + mix(5.5, 0.6, low), 6, sl), nk[2] - mix(6.5, 5, sl)];
    const hp2 = aware ? clampA(Math.atan2(p.y + 3 - C.y - hd[1], Math.hypot(lx, lz)), 0.8) : 0;
    bone(NECK, B, on(0, 1, -10), hd, DARK);
    const HM = at(B, hd[0], hd[1], hd[2], hy, mix(hp2, sl > 0.5 && C.eyes < 0.2 ? -0.2 : hp2, sl), 0);
    put(SKULL, HM, DARK); put(NOSE, HM, PINK, 0, 0.5); put(WHISK, HM, WHITE, 0, 0);
    const CM = at(B, mix(nk[0], hd[0], 0.35), mix(nk[1], hd[1], 0.35) - 0.4, mix(nk[2], hd[2], 0.35), hy * 0.4, mix(0.5, 0.1, Math.max(sl, low)), 0); put(COLLAR, CM, RED, 0, 0.3); put(BELL, at(CM, 0, -4.9, -0.4), BRASS, 0, 0.9);
    // the ears: flat back when she is frightened or about to spring, one turning on its own as she wakes
    const back = C.state === 'fright' || C.state === 'pounce' || C.state === 'wind' ? 0.9 : 0, tw = sl > 0.5 && C.ear > 0.5 ? 0.5 * Math.sin(t * 5) : 0;
    for (const s of [1, -1]) { const E = at(HM, 2.7 * s, 2.7, 0.2, (s > 0 ? tw : 0) - 0.25 * s, -0.15 + back - (1 - C.ear) * 0.25, -0.32 * s); put(EAR, E, DARK); put(EARIN, E, PINK, 0); }
    // the eyes
    if (C.eyes > 0.05) {
      const v = (l[0] + l[1] + l[2]) / 3, glow = v < 0.45, op = C.eyes;
      for (const s of [1, -1]) {
        const E = at(HM, 1.95 * s, 0.75, -3.75, -0.38 * s, 0.05, 0), X = R.mat(); X.set(E); for (let q = 4; q < 7; q++) X[q] *= op;
        O.tex = 4; O.tint = SHINE; O.glow = glow; O.gloss = 0.8; O.alpha = 1; R.mesh(EYE, X, O);
        const Z = at(E, 0, 0, -0.42), wide = C.sees || C.state === 'wind' ? 3 : 1.2; for (let q = 0; q < 3; q++) Z[q] *= wide; for (let q = 4; q < 7; q++) Z[q] *= op; put(SLIT, Z, BLACK, 0, 0);
      }
    }
    // the tail: a chain, each piece on from the last. Asleep it lies round her; hunting its tip twitches
    let q = on(0, 2.4, 16), yaw = 0, pitch = mix(sit ? -0.7 : low ? -0.5 : 0.35, -0.5, sl);
    const lash = C.state === 'wind' || C.state === 'stalk' || C.state === 'gloat' || C.state === 'watch' ? 1 : 0.35;
    for (let i = 0; i < 8; i++) {
      yaw += mix(sit ? 0.32 : 0, 0.42, sl) + (1 - sl) * lash * 0.16 * Math.sin(t * (2.2 + lash * 2) - i * 0.6) * (0.4 + i * 0.14); pitch += q[1] < 2.2 ? Math.max(0, -pitch) : sl || sit || low ? 0.05 : 0.09;
      const c = Math.cos(pitch), n = [q[0] + Math.sin(yaw) * c * 3.6, Math.max(1.5, q[1] + Math.sin(pitch) * 3.6), q[2] + Math.cos(yaw) * c * 3.6];
      bone(TAIL[i], B, q, n, DARK); q = n;
    }
  });
  const STARE = { stalk: 1, wind: 1, pounce: 1, chase: 1, swat: 1, gloat: 1, watch: 1 };
  function stare(C) { return !!STARE[C.state] || (C.state === 'sleep' && C.eyes > 0.4 && C.d < 260); }
})();
