// The Roach Kingdom's models (js/props.js: how this is written): the chair, the desk, the burritos, the dead rat, the pizza boxes and the
// bags, the possum over the ceiling, the trash can in the room below. Looks only: the boxes are levels/kingdom.js's.
(function () {
  'use strict';
  const L0 = window.LEVELS && window.LEVELS.kingdom; if (!L0) return;
  L0.models = K => {
    const { M, p: P, bx, cyl, cylX, cylZ, turned, pipe, ell, METAL, CLOTH } = K, PI = Math.PI, J = (...a) => M.join(...a), n = (k, f) => Array.from({ length: k }, (_, i) => f(i));
    const BLK = [0.09, 0.09, 0.10], GR = [0.24, 0.24, 0.26], STEEL = [0.72, 0.74, 0.77], W0 = L0.boxes.find(b => b.x0 === 340 && b.z0 === 340 && b.y1 === 46).x1, D0 = L0.boxes.find(b => b.x0 === 340 && b.z0 === 420 && b.y1 === 50).z1, LOW = -206;
    K.gamer(100, 115);

    // ================= the desk =================
    K.skin({ hide: [[70, 76, 34, 120, 78.5, 50]], parts: [P(bx(70, 76, 34, 120, 77.7, 50, 0.5), BLK), K.caps(71, 119, 35, 49, 78.6, [0.17, 0.17, 0.19])] });
    K.skin({ hide: [[144, 76.4, 42, 151, 79.8, 54]], parts: [K.stand(K.mouse(7, 3.4, 12, [0.13, 0.13, 0.14]), 147.5, 76.4, 48, 0), P(pipe(K.curve([[147.5, 77, 42], [150, 76.8, 36], [152, 76.5, 28], [146, 76.4, 12], [147, 76.4, 0]], 4), 0.3), BLK)] });
    // the alarm clock: a case leaning back on two feet, its glass (the red figures stay as they are)
    K.skin({ hide: [[172, 76, 50, 190, 86, 58]], parts: [P(J(bx(172, 76.8, 50, 190, 86, 57.4, 1.6), bx(171.6, 76.6, 56.4, 190.4, 86.4, 58, 0.7), ...[174.5, 187.5].map(x => bx(x - 1.5, 76, 51, x + 1.5, 77, 57, 0.3))), [0.13, 0.13, 0.15]), P(bx(173.4, 78, 57.8, 188.6, 84.6, 58.08, 0), [0.05, 0.02, 0.02])] });
    K.skin({ hide: [[36, 76, 156, 44, 86, 164]], parts: [P(turned(40, 76, 160, [[3, 0], [3.2, 0.3], [4.1, 9.4], [4.4, 9.6], [4.4, 10], [3.9, 10]], { sides: 18 }), K.col([36, 76, 156, 44, 86, 164])), P(turned(40, 80, 160, [[3.66, 0], [3.9, 2.6]], { sides: 18, cap: false }), [0.75, 0.16, 0.12])] });
    // the burritos: two on the desk's level, one by the chair, one on the bed, one in the room below
    K.skin({ hide: [[24.5, 76, 170, 31.5, 83, 192]], parts: K.burrito('z', 170, 188, 79.5, 28, true) });
    K.skin({ hide: [[184, 48, 26.5, 200, 55, 33.5]], parts: K.burrito('x', 184, 200, 51.5, 30) });
    K.skin({ hide: [[150, 0, 171.5, 172, 7, 178.5]], parts: K.burrito('x', 150, 168, 3.5, 175, true) });
    K.skin({ hide: [[336.5, 53, 150, 343.5, 60, 172]], parts: K.burrito('z', 150, 168, 56.5, 340, true) });
    K.skin({ hide: [[166, LOW + 4, 378.5, 182, LOW + 11, 385.5]], parts: K.burrito('x', 166, 182, LOW + 7.5, 382) });
    K.skin({ hide: [], near: [[180, 0, 6, 204, 48, 52]], parts: [P(bx(180.6, 1, 51.8, 203.4, 47.4, 52.6, 0.4), [0.13, 0.13, 0.14]), P(J(...[19.5, 38].map(y => M.move(M.turn(M.lathe([[7.4, 0], [8.4, 0], [8.4, 0.9], [7.4, 0.9]], { sides: 26, cap: false }), 0, PI / 2, 0), 192, y, 52.4))), [0.75, 0.35, 1.0], K.GLOW), P(J(...[19.5, 38].flatMap(y => [cylZ(52.4, 53, 192, y, 2), ...n(7, i => M.move(M.turn(M.move(M.turn(M.box(2.2, 5.6, 0.2, 0), 0.5, 0, 0), 0, 4.4, 0), 0, 0, i * PI * 2 / 7), 192, y, 52.8))])), GR)] });

    // ================= the floor and the bed =================
    // the rat, on its back: the belly up, four feet in the air, the long tail
    {
      const F = K.col([236, 0, 225, 252, 6, 231]), PINK = [0.86, 0.56, 0.54], z = 228;
      K.skin({ hide: [[236, 0, 225, 252, 5.3, 231], [252, 0.6, 226, 257, 4, 230], [257, 1.4, 227.2, 258.4, 2.8, 228.8], [239, 5.2, 226, 247.8, 7.4, 230], [224, 0, 227.6, 236, 0.4, 228.4]], parts: [
        P(J(ell(243.6, 2.6, z, 8.2, 2.7, 3, { around: 16, along: 12 }), M.move(M.turn(M.lathe([[1.9, 0], [2.3, 1.6], [1.9, 4], [1, 6.2], [0.4, 7]], { sides: 12 }), 0, 0, PI / 2), 250.6, 2.3, z)), F, CLOTH), P(ell(243.4, 3.5, z, 6.6, 2.1, 2.2, { around: 14 }), F.map(v => Math.min(1, v * 1.5 + 0.08)), CLOTH),
        P(J(ell(257.7, 2.2, z, 0.7), ...[-1, 1].flatMap(s => [ell(251.8, 2, z + s * 2.3, 1.5, 1.4, 0.5), ...[[240, 1.6], [247.6, 1.4]].map(([x, d]) => J(M.tube([[x, 4.4, z + s * d], [x + 0.5, 5.8, z + s * (d + 0.5)], [x - 0.1, 7, z + s * (d + 0.3)]], [0.6, 0.4, 0.3], { sides: 6 }), ell(x - 0.4, 7.3, z + s * (d + 0.2), 0.8, 0.25, 0.5)))]), M.tube(K.curve([[236, 1.6, z], [232, 0.6, z + 0.8], [228, 0.4, z - 1], [224, 0.3, z + 0.6], [220, 0.3, z - 0.6]], 4), n(17, i => 0.75 - i * 0.036), { sides: 6 })), PINK),
        P(J(...[-1, 1].map(s => J(M.move(M.turn(M.box(1, 0.2, 0.2, 0), 0, 0, 0.8), 254.2, 3, z + s * 1.35), M.move(M.turn(M.box(1, 0.2, 0.2, 0), 0, 0, -0.8), 254.2, 3, z + s * 1.35)))), [0.05, 0.04, 0.04]), P(J(...[-1, 1].flatMap(s => [0, 1].map(i => pipe([[256.6, 2, z + s * 0.6], [257.4, 1.7 + i * 1, z + s * 3]], 0.07)))), [0.85, 0.85, 0.82])] });
    }
    for (const b of K.in([249, 0, 295, 289, 28, 334])) K.pizza(b);
    const G = [0.10, 0.10, 0.11], G2 = [0.32, 0.33, 0.35];
    for (const [q, c, s, t] of [[[340, 0, 340, W0, 46, 420], G, 1, false], [[300, 0, 370, 340, 40, 420], G2, 2], [[340, 0, 420, W0, 50, D0], G, 3], [[300, 0, 440, 340, 36, D0], G2, 4], [[320, 12, 420, 340, 30, 440], G, 5, false], [[300, 0, 420, 320, 32, 440], G, 6], [[350, 46, 360, 390, 76, 410], G, 7]]) K.skin({ hide: [q], parts: K.bag(...q, c, s, t) });
    for (const [a, b] of [[300, 346], [352, 396]]) K.skin({ hide: [[a, 50, 42, b, 60, 58]], parts: [P(K.pad(a - 1, 50, 41, b + 1, 60.6, 59, { square: 3.6, lump: 0.02, around: 24, along: 14 }), K.col([a, 50, 42, b, 60, 58]), CLOTH)] });
    K.skin({ hide: [[360, 53, 200, 394, 60, 230]], parts: [K.heap(359, 53, 199, 395, 60, 231, [0.14, 0.14, 0.17], 3)] });
    // the bare bulb
    K.skin({ hide: [[197, 202, 237, 203, 208, 243]], parts: [P(turned(200, 201.4, 240, [[0.6, 0], [2.4, 1.1], [3.1, 3], [2.6, 4.9], [1.5, 6.4], [1.4, 7]], { sides: 18 }), K.col([197, 202, 237, 203, 208, 243]), L0.boxes.find(b => b.y0 === 202 && b.y1 === 208 && b.x0 === 197).pat)] });

    // ================= over the ceiling, and the room below =================
    // the possum, curled asleep, its nose to the back
    K.skin({ hide: [[206, 236, 30, 226, 244, 52], [210, 237, 22, 222, 243, 30], [214, 236, 52, 216, 236.6, 72]], parts: [P(J(ell(216, 240.4, 42, 10.4, 6, 12, { around: 20, along: 14 }), ell(216, 240, 33, 7, 4.4, 6)), K.col([206, 236, 30, 226, 244, 52]), CLOTH), P(M.move(M.turn(M.lathe([[3.2, -2], [3.9, 0], [3.5, 3], [1.9, 7.4], [1, 10]], { sides: 14 }), 0, -PI / 2, 0), 216, 240, 31), [0.90, 0.88, 0.84], CLOTH),
      P(J(ell(216, 240, 20.8, 1.1), M.tube(K.curve([[215, 238.4, 53], [213, 236.8, 60], [216, 236.5, 66], [221, 236.5, 71], [225, 236.5, 70]], 5), n(21, i => 1.3 - i * 0.045), { sides: 8 }), ...[-1, 1].map(s => ell(216 + s * 6, 236.7, 29, 1.6, 0.6, 2.2))), [0.86, 0.58, 0.56]), P(J(...[-1, 1].flatMap(s => [ell(216 + s * 3.4, 243.7, 31.4, 1.6, 1.7, 0.6), ell(216 + s * 2.2, 241.7, 25.6, 0.7)])), [0.07, 0.06, 0.07])] });
    { const c = K.in([59, LOW, 250, 106, LOW + 30, 280]).filter(b => b.color === K.col([60, LOW, 254, 106, LOW + 1, 276])); K.skin({ boxes: c, parts: K.tipped(60, 106, LOW + 15, 265, 14.2, [0.30, 0.31, 0.34]) }); }
    K.skin({ hide: [[80, LOW + 1, 255, 90, LOW + 7, 261]], parts: [P(M.move(M.warp(M.ellipsoid(4.6, 3.1, 3.4, { around: 12, along: 8 }), q => { const k = 1 + 0.16 * Math.sin(q[0] * 4 + q[1] * 5) * Math.sin(q[2] * 5); q[0] *= k; q[1] *= k; q[2] *= k; }), 85, LOW + 4, 258), [0.88, 0.86, 0.80])] });
  };
})();
