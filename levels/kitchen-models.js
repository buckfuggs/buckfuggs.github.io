// The kitchen's models (js/props.js: how this is written): the tap, the toaster, the stove's coils and oven door, the dishes, the fruit,
// the bin, the jars and tins; and what the Use key works in the Deathmatch (levels/kitchen-use.js), drawn only there: the light switch,
// the stove's knobs and its flames, the pantry door's hinges. Looks only: the boxes are levels/kitchen.js's.
(function () {
  'use strict';
  const L0 = window.LEVELS && window.LEVELS.kitchen; if (!L0) return;
  L0.models = K => {
    const { M, p: P, bx, cyl, cylX, cylZ, turned, pipe, ell, METAL, GLASS, GLOW, WOOD, CLOTH } = K, PI = Math.PI, J = (...a) => M.join(...a), n = (k, f) => Array.from({ length: k }, (_, i) => f(i));
    const CHROME = [0.80, 0.82, 0.85], BLK = [0.10, 0.10, 0.11], WHITE = [0.94, 0.93, 0.90], BLUE = [0.24, 0.38, 0.66], RED = [0.80, 0.14, 0.10];

    // the tap: a turned post, the spout's lip bent down over the sink, a cross handle on top
    K.skin({ hide: [[186, 90, 3, 192, 114, 8], [187, 110, 8, 191, 114, 30]], parts: [P(J(turned(189, 90, 5.5, [[4.4, 0], [4.4, 0.8], [3, 2], [2.4, 4], [2.4, 17], [3, 18.6], [3, 23.4], [2.2, 24.4], [1.3, 24.8], [1.3, 26]], { sides: 20 }), M.tube(K.curve([[189, 111, 6], [189, 112.2, 12], [189, 112.2, 22], [189, 111.6, 27], [189, 108.6, 28.4]], 4), 1.8, { sides: 14 }), cyl(189, 28.4, 2.2, 107.4, 109.4), ...n(4, i => M.move(M.turn(J(M.tube([[0, 0, 0], [0, 0, 4.4]], 0.6, { sides: 8 }), M.move(M.ellipsoid(1, 1, 1), 0, 0, 4.8)), i * PI / 2 + PI / 4, 0, 0), 189, 115.4, 5.5))), CHROME, METAL)] });
    // the toaster: a round-shouldered case, its lever and dial at the west end, two slots glowing
    K.skin({ hide: [[124, 90, 38, 148, 102, 52]], parts: [P(J(M.move(M.warp(M.box(23.4, 10.8, 14, 2.6), q => { if (q[1] < -3) q[2] *= 1.02; }), 136.1, 96.6, 45)), CHROME, METAL), P(J(bx(124, 90, 38.4, 148, 92, 51.6, 0.6), bx(123.6, 92.6, 44.2, 124.6, 100, 45.8, 0.2), bx(122, 98, 42.8, 124.6, 99.6, 47.2, 0.5), cylX(123.4, 124.6, 94, 49, 1.3), bx(126.4, 101.8, 44.4, 145.6, 102.7, 45.6, 0.2), bx(126.2, 101.7, 41.2, 145.8, 102.5, 42.1, 0.2), bx(126.2, 101.7, 47.9, 145.8, 102.5, 48.8, 0.2)), BLK)] });
    K.skin({ hide: [[100, 90, 14, 112, 104, 26]], parts: [K.mug(106, 90, 20, 6.1, 14, K.col([100, 90, 14, 112, 104, 26]), 1.1)] });
    K.skin({ hide: [[225, 90, 6, 247, 95, 28]], parts: n(5, i => K.dish(236 + (i % 2) * 0.3, 90 + i * 0.95, 17 - (i % 3) * 0.2, 11, WHITE, i === 4 && BLUE)) });

    // ================= the stove =================
    // coils in their pans, the oven's window and bar
    const coil = (x, z) => { const P0 = []; for (let i = 0; i <= 62; i++) { const a = i * PI / 10, r = 1.4 + i * 0.112; P0.push([x + Math.cos(a) * r, 88.55, z + Math.sin(a) * r]); } P0.push([x + 8.6, 88.3, z + 4]); return M.tube(P0, 0.42, { sides: 6 }); };
    for (const [x, z] of [[306, 8], [336, 8], [306, 34], [336, 34]]) { const b = K.in([x, 88, z, x + 18, 88.6, z + 18])[0]; if (b) K.skin({ boxes: [b], parts: [P(coil(x + 9, z + 9), b.color, b.pat), P(turned(x + 9, 87.9, z + 9, [[9.6, 0], [9.6, 0.35], [8.9, 0.4], [8.4, 0.16], [0, 0.12]], { sides: 28, cap: false }), [0.16, 0.16, 0.17], METAL)] }); }
    K.skin({ hide: [[308, 28, 60, 352, 62, 60.5]], parts: [P(J(bx(303, 20, 59.9, 357, 70, 60.8, 0.4)), [0.86, 0.87, 0.88], METAL), P(bx(311, 30, 60.4, 349, 58, 61, 0.3), [0.05, 0.05, 0.06]), P(J(cylX(308, 352, 65.4, 62.6, 0.9), ...[311, 349].map(x => cylZ(60.4, 62.8, x, 65.4, 0.8))), CHROME, METAL)] });

    // ================= the table, the floor =================
    K.skin({ hide: [[310, 76, 215, 338, 84, 243]], parts: [K.bowl(324, 76, 229, 14, 8, K.col([310, 76, 215, 338, 84, 243]), WHITE), P(ell(315.6, 84.4, 226, 4.2), [0.95, 0.52, 0.10]), P(M.tube(K.curve([[329, 84.6, 218.6], [333.4, 85.6, 224], [334.6, 86, 231], [331.6, 85.4, 238]], 4), n(13, i => 0.5 + 1.5 * Math.sin(PI * (0.08 + i / 12 * 0.86))), { sides: 8 }), [0.95, 0.80, 0.20])] });
    K.skin({ hide: [[317, 84, 222, 331, 96, 236]], parts: [P(turned(324, 83, 229, [[2.6, 0.2], [5, 0.6], [7, 4.6], [7.3, 7.8], [6, 11.2], [3.6, 12.6], [1.2, 11.6], [0, 11]], { sides: 22 }), [0.78, 0.10, 0.09]), P(M.tube([[324, 94, 229], [324.3, 96.4, 229], [325.2, 98.4, 229.2]], [0.3, 0.3, 0.45], { sides: 6 }), [0.32, 0.20, 0.10]), P(M.move(M.turn(M.warp(M.ellipsoid(2.4, 0.18, 1.1), q => { q[1] += q[0] * q[0] * -0.08; }), 0.4, 0, 0.3), 327, 97.4, 229.6), [0.28, 0.52, 0.16])] });
    K.skin({ hide: [[170, 0, 268, 196, 7, 290]], parts: [P(M.move(M.scale(J(M.lathe([[12, 0], [12.4, 0.5], [10.4, 6.6], [10, 7], [9.4, 6.8], [8.6, 3]], { sides: 28, cap: false })), 1.05, 1, 0.9), 183, 0, 279), K.col([170, 0, 268, 196, 7, 290])), P(M.move(M.scale(M.lathe([[8.9, 4.4], [5, 5.6], [0, 6]], { sides: 22, cap: false }), 1.05, 1, 0.9), 183, 0, 279), [0.46, 0.26, 0.12]), P(J(...n(26, i => ell(183 + Math.cos(i * 2.4) * Math.sqrt(i) * 1.6, 5.9 - i * 0.05, 279 + Math.sin(i * 2.4) * Math.sqrt(i) * 1.36, 0.9, 0.5, 0.8))), [0.58, 0.34, 0.16])] });
    // the bin: a pedal, a domed lid
    K.skin({ hide: [[20, 0, 230, 60, 60, 270], [18, 60, 228, 62, 63, 272]], parts: [P(J(bx(20, 2, 230, 60, 60, 270, 5)), [0.62, 0.63, 0.65], METAL), P(J(bx(19, 0, 229, 61, 3.4, 271, 5), bx(60, 0.6, 246, 65, 2, 254, 0.5)), BLK), P(J(bx(18, 59.4, 228, 62, 63, 272, 1.6), bx(60.6, 58, 245, 62.6, 61.4, 255, 0.5)), [0.80, 0.81, 0.83], METAL)] });

    // ================= jars, tins, the pot =================
    const jar = (cx, y, cz, r, h, lid, fill) => [P(turned(cx, y, cz, [[r * 0.94, 0], [r, h * 0.04], [r, h * 0.74], [r * 0.8, h * 0.84]], { sides: 20 }), fill), P(turned(cx, y + h * 0.83, cz, [[r * 0.88, 0], [r * 0.88, h * 0.15], [r * 0.8, h * 0.17]], { sides: 20 }), lid, METAL), P(turned(cx, y, cz, [[r * 1.02, h * 0.24], [r * 1.02, h * 0.54]], { sides: 20, cap: false }), WHITE)];
    const tin = (cx, y, cz, r, h, c) => [P(J(turned(cx, y, cz, [[r * 0.97, 0], [r, 0.3], [r, 0.8], [r * 0.96, 1]], { sides: 20 }), turned(cx, y + h - 1, cz, [[r * 0.96, 0], [r, 0.2], [r, 0.8], [r * 0.93, 1], [r * 0.9, 0.6], [0, 0.6]], { sides: 20 })), CHROME, METAL), P(turned(cx, y, cz, [[r * 0.975, 0.9], [r * 0.975, h - 0.9]], { sides: 20, cap: false }), c), P(turned(cx, y, cz, [[r * 0.985, h * 0.42], [r * 0.985, h * 0.66]], { sides: 20, cap: false }), WHITE)];
    K.skin({ hide: [[370, 176, 44, 378, 188, 52]], parts: jar(374, 176, 48, 4, 12, BLK, [0.78, 0.36, 0.10]) }); K.skin({ hide: [[382, 176, 44, 390, 186, 52]], parts: jar(386, 176, 48, 4, 10, BLK, [0.40, 0.46, 0.18]) });
    K.skin({ hide: [[526, 82, 240, 540, 102, 254]], parts: jar(533, 82, 247, 7, 20, [0.80, 0.62, 0.20], [0.86, 0.70, 0.40]) }); K.skin({ hide: [[240, 20, 280, 256, 40, 294]], parts: jar(248, 20, 287, 7.4, 20, [0.80, 0.62, 0.20], [0.70, 0.30, 0.16]) });
    K.skin({ hide: [[528, 42, 190, 540, 58, 202]], parts: tin(534, 42, 196, 6, 16, [0.20, 0.46, 0.26]) }); K.skin({ hide: [[528, 42, 206, 540, 58, 218]], parts: tin(534, 42, 212, 6, 16, RED) });
    K.skin({ hide: [[290, 82, 280, 304, 104, 294]], parts: tin(297, 82, 287, 7, 22, RED) });
    K.skin({ hide: [[236, 116, 280, 256, 130, 296]], parts: [P(J(turned(246, 116, 288, [[7.6, 0], [8.3, 0.8], [8.4, 10], [8.9, 10.4], [8.9, 11], [8, 11]], { sides: 26 }), ...[-1, 1].map(s => pipe(K.curve([[246 + s * 8, 124.6, 285.4], [246 + s * 11, 125.4, 286], [246 + s * 11, 125.4, 290], [246 + s * 8, 124.6, 290.6]], 3), 0.6))), K.col([236, 116, 280, 256, 130, 296])), P(turned(246, 126.8, 288, [[8.6, 0], [8.2, 0.7], [2, 1.9]], { sides: 26 }), CHROME, METAL), P(turned(246, 128.4, 288, [[0.8, 0], [0.8, 0.8], [1.8, 1.4], [1.4, 2.2], [0, 2.4]], { sides: 14 }), BLK)] });

    // ================= what the Use key works =================
    // the light switch: a plate with its two screws, the lever up (on) or down, a neon in it
    {
      const plate = J(bx(261, 92.4, 0.4, 269, 104.6, 1.1, 0.4), bx(263.4, 95.6, 1, 266.6, 101.4, 1.5, 0.2)), screws = J(...[93.8, 103.4].map(y => cylZ(1, 1.3, 265, y, 0.45))), lever = M.move(M.turn(M.lathe([[0.7, -0.4], [0.75, 0.4], [0.95, 2.8], [0.5, 3.3]], { sides: 10 }), 0, PI / 2, 0), 0, 0, 0), neon = M.ellipsoid(0.55, 0.4, 0.3), IV = [1.25, 1.22, 1.10], IV2 = [1.0, 0.97, 0.86], NE = [1, 0.5, 0.15];
      K.using('lights', { at: [265, 98, 4], draw(q, on) { const a = on ? -0.6 : 0.6, s = Math.sin(a), c = Math.cos(a), h = K.HERE(); q(plate, h, IV); q(screws, h, CHROME, { pat: METAL }); q(lever, M4.basis(R.mat(), 265, 98.5, 1.2, [1, 0, 0], [0, c, -s], [0, s, c]), IV2, { gloss: 0.4 }); q(neon, M4.basis(R.mat(), 265, 102.4, 1.2, [1, 0, 0], [0, 1, 0], [0, 0, 1]), NE, { glow: true }); } });
    }
    // the stove's knobs, turned up while it burns; a ring of flames on each coil, never still
    {
      const knob = M.lathe([[2.5, 0], [2.5, 0.35], [2, 0.6], [1.8, 1.5], [1.5, 1.7]], { sides: 20 }), grip = M.move(M.box(0.9, 1.1, 3.8, 0.25), 0, 1.7, 0), line = M.move(M.box(0.4, 0.2, 1.7, 0), 0, 2.3, -1), D = [0.12, 0.12, 0.13], RL = [1, 0.25, 0.12];
      K.using('stove', { at: [330, 90, 57], r: 34, draw(q, on) { for (const x of [308, 320, 340, 352]) { const a = on ? 2.2 : 0, s = Math.sin(a), c = Math.cos(a), m = () => M4.basis(R.mat(), x, 88, 57.2, [c, 0, -s], [0, 1, 0], [s, 0, c]); q(knob, m(), D, { gloss: 0.5 }); q(grip, m(), D, { gloss: 0.5 }); q(line, m(), RL, { glow: true }); } } });
      const tongue = M.warp(M.lathe([[0.3, 0], [0.85, 0.14], [0.95, 0.3], [0.6, 0.62], [0, 1]], { sides: 7 }), q => { q[0] += 0.25 * q[1] * q[1]; }), B1 = [0.30, 0.50, 1], O1 = [1, 0.55, 0.12];
      K.using('stove', { at: [330, 98, 30], r: 34, draw(q, on, t) {
        if (!on || Use.on('stove') > t.secs) return;
        [[315, 17], [345, 17], [315, 43], [345, 43]].forEach(([x, z], j) => { for (let i = 0; i < 12; i++) {
          const h = 5 + 2 * Math.sin(time * 23 + i * 2.4 + j * 1.7) + 1.5 * Math.sin(time * 41 + i * 5.1 + j), a = i * PI / 6, s = Math.sin(a + time), c = Math.cos(a + time), X = x + Math.cos(a) * 6.5, Z = z + Math.sin(a) * 6.5;
          q(tongue, M4.basis(R.mat(), X, 88.6, Z, [c, 0, s], [0, h * 1.15, 0], [-s, 0, c]), B1, { glow: true }); q(tongue, M4.basis(R.mat(), X, 88.6 + h * 0.75, Z, [c * 0.62, 0, s * 0.62], [0, h * 1.1, 0], [-s * 0.62, 0, c * 0.62]), O1, { glow: true });
        } }); } });
    }
    // the pantry door's hinge on each side: two leaves with their screws, the barrel with a ball at each end
    {
      const side = s => { const x = s < 0 ? 404 : 410, o = v => x + s * v; return J(bx(Math.min(o(0), o(0.6)), 9, 262, Math.max(o(0), o(0.6)), 17, 269, 0.2), turned(o(0.9), 8.6, 269.4, [[0.6, -0.8], [1.1, 0], [1.1, 2.7], [0.95, 2.8], [1.1, 2.9], [1.1, 5.7], [0.95, 5.8], [1.1, 5.9], [1.1, 8.8], [0.6, 9.6]], { sides: 12 }), ...[[264, 11], [264, 15], [267, 13]].map(([z, y]) => cylX(Math.min(o(0.5), o(0.9)), Math.max(o(0.5), o(0.9)), y, z, 0.5))); };
      const both = J(side(-1), side(1)), BR = [0.80, 0.63, 0.26];
      K.using('door', { at: [407, 13, 266], draw(q) { q(both, K.HERE(), BR, { pat: METAL, gloss: 0.8 }); } });
    }
  };
})();
