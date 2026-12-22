// The den's models (js/props.js: how this is written): the chair, the things on the desk, the pizza boxes, the bags of rubbish, the trash
// can on its side, the closet. Looks only: the boxes are levels/den.js's. The cans and the like are made round by themselves.
(function () {
  'use strict';
  const L0 = window.LEVELS && window.LEVELS.den; if (!L0) return;
  L0.models = K => {
    const { M, p: P, bx, cyl, cylX, cylZ, turned, pipe, ell, METAL, CLOTH } = K, PI = Math.PI, J = (...a) => M.join(...a), n = (k, f) => Array.from({ length: k }, (_, i) => f(i));
    const BLK = [0.09, 0.09, 0.10], GR = [0.24, 0.24, 0.26], WHITE = [0.86, 0.86, 0.84], STEEL = [0.72, 0.74, 0.77], RED = [0.80, 0.14, 0.10];
    K.gamer(150, 125);

    // ================= the desk =================
    K.skin({ hide: [[110, 76, 36, 170, 78.5, 52]], parts: [P(bx(110, 76, 36, 170, 77.7, 52, 0.5), BLK), K.caps(111, 169, 37, 51, 78.6, [0.17, 0.17, 0.19])] });
    K.skin({ hide: [[196, 76.4, 44, 203, 79.8, 56]], parts: [K.stand(K.mouse(7, 3.4, 12, [0.13, 0.13, 0.14]), 199.5, 76.4, 50, 0), P(pipe(K.curve([[199.5, 77, 44], [202, 76.8, 38], [208, 76.5, 30], [206, 76.4, 12], [207, 76.4, 0]], 4), 0.3), BLK)] });
    // the headset, lying on its side: the band over the two cups, the microphone
    K.skin({ hide: [[40, 76, 30, 70, 80, 40], [52, 80, 30, 58, 86, 40]], parts: [P(J(M.move(M.tube(n(15, i => { const a = PI * i / 14; return [Math.cos(a) * 12.4, Math.sin(a) * 9 + 0.6, 0]; }), 0.9, { sides: 8 }), 55, 76, 35), M.move(M.tube(n(9, i => { const a = PI * (0.22 + 0.56 * i / 8); return [Math.cos(a) * 12, Math.sin(a) * 8.6 + 0.2, 0]; }), [1.2, 1.7, 1.9, 2, 2, 2, 1.9, 1.7, 1.2], { sides: 8 }), 55, 76, 35)), GR),
      P(J(...[-1, 1].map(s => M.move(M.turn(M.lathe([[3.4, 0], [4.4, 0.8], [4.4, 2.4], [3, 3.2]], { sides: 18 }), 0, 0, s * PI / 2), 55 + s * 11.6, 80.2, 35))), BLK), P(J(...[-1, 1].map(s => M.move(M.turn(M.lathe([[2.6, 0], [4.2, 0.2], [4.4, 1.4], [3.2, 2.2]], { sides: 18 }), 0, 0, -s * PI / 2), 55 + s * 11.6, 80.2, 35))), [0.20, 0.20, 0.22], CLOTH), P(J(...[-1, 1].map(s => cylX(55 + s * 14.6 - 0.2, 55 + s * 14.6 + 0.2, 80.2, 35, 1.9))), [0.75, 0.16, 0.85]),
      P(J(pipe(K.curve([[42, 78.4, 37], [42.6, 77, 42], [46, 76.8, 45], [50, 77, 46]], 4), 0.3), ell(50.4, 77.1, 46.1, 1.1, 0.8, 0.8)), BLK)] });
    // noodles in a folded carton, chopsticks in it; a burger on its wrapper
    K.skin({ hide: [[46, 76, 48, 58, 88, 60]], parts: [P(J(M.move(M.warp(M.box(10, 11.4, 10, 0.2), q => { const t = (q[1] + 5.7) / 11.4, k = 0.86 + 0.32 * t; q[0] *= k; q[2] *= k; }), 52, 81.7, 54), ...[-1, 1].map(s => M.move(M.turn(M.box(11, 0.3, 5, 0.1), 0, s * 0.9, 0), 52, 88.4, 54 + s * 7))), K.col([46, 76, 48, 58, 88, 60])), P(M.move(M.warp(M.ellipsoid(4.8, 1.7, 4.8, { around: 14 }), q => { q[1] += 0.4 * Math.sin(q[0] * 3) * Math.cos(q[2] * 3); }), 52, 87, 54), [0.90, 0.72, 0.36]), P(J(pipe([[50, 86, 53], [44, 97, 47]], 0.35), pipe([[51.4, 86, 53], [47, 97.6, 46]], 0.35)), [0.72, 0.52, 0.30])] });
    K.skin({ hide: [[163, 76.2, 60, 173, 80, 68]], parts: [P(J(M.move(M.warp(M.ellipsoid(4.8, 2.2, 4.4, { around: 18, along: 10 }), q => { if (q[1] < 0) q[1] *= 0.2; }), 168, 78.6, 64), turned(168, 76.2, 64, [[4.2, 0], [4.7, 0.4], [4.6, 1]], { sides: 18 })), [0.80, 0.54, 0.26]), P(turned(168, 77.1, 64, [[4.5, 0], [4.9, 0.4], [4.6, 0.9]], { sides: 18 }), [0.30, 0.16, 0.09]), P(M.move(M.turn(M.box(8, 0.2, 8, 0), 0.6, 0, 0), 168, 78.1, 64), [0.98, 0.72, 0.15]), P(M.warp(turned(168, 78.2, 64, [[4.6, 0], [5.4, 0.1], [4.6, 0.3]], { sides: 22 }), q => { q[1] += 0.25 * Math.sin(Math.atan2(q[2] - 64, q[0] - 168) * 7); }), [0.35, 0.62, 0.18]), P(J(...n(9, i => ell(168 + Math.cos(i * 2.4) * (0.8 + i * 0.32), 80.75 - i * 0.12, 64 + Math.sin(i * 2.4) * (0.8 + i * 0.3), 0.32, 0.18, 0.2))), [0.95, 0.88, 0.70])] });

    // ================= under it =================
    // the power strip; the computer's fans and feet; the subwoofer's cone
    K.skin({ hide: [[150, 0, 3, 186, 3.5, 9]], parts: [K.strip(150, 3, 186, 9, 3.5, 154, 178)] });
    K.skin({ hide: [], near: [[220, 0, 6, 244, 48, 52]], parts: [P(J(bx(220.6, 1, 51.8, 243.4, 47.4, 52.6, 0.4)), [0.13, 0.13, 0.14]), P(J(...[19.5, 38].map(y => M.move(M.turn(M.lathe([[7.4, 0], [8.4, 0], [8.4, 0.9], [7.4, 0.9]], { sides: 26, cap: false }), 0, PI / 2, 0), 232, y, 52.4))), [0.75, 0.35, 1.0], K.GLOW), P(J(...[19.5, 38].flatMap(y => [cylZ(52.4, 53, 232, y, 2), ...n(7, i => M.move(M.turn(M.move(M.turn(M.box(2.2, 5.6, 0.2, 0), 0.5, 0, 0), 0, 4.4, 0), 0, 0, i * PI * 2 / 7), 232, y, 52.8))])), GR)] });
    K.skin({ hide: [], near: [[40, 0, 10, 76, 36, 46]], parts: [P(M.move(M.turn(M.lathe([[14.6, 0], [14.6, 0.7], [13.4, 1.1], [12.8, 0.4]], { sides: 30, cap: false }), 0, PI / 2, 0), 58, 18, 45.9), STEEL, METAL), P(M.move(M.turn(M.lathe([[12.9, 0.9], [12, 1.5], [10.8, 0.9], [4, 0.2]], { sides: 30, cap: false }), 0, PI / 2, 0), 58, 18, 45.9), BLK), P(M.move(M.turn(M.lathe([[4.4, 0.2], [3.4, 1.2], [0, 1.7]], { sides: 20 }), 0, PI / 2, 0), 58, 18, 45.9), GR, METAL)] });

    // ================= the floor =================
    K.skin({ hide: [[258, 0, 110, 266, 8, 128]], parts: [K.lay(K.bottle(4.1, 19, [0.42, 0.66, 0.74], [0.90, 0.30, 0.16], [0.90, 0.40, 0.14]), 'z', 110, 4.1, 262)] });
    // a pizza box lying open, what is left of the pizza in it
    K.skin({ hide: [[52, 0, 240, 90, 4, 278], [54, 4, 242, 88, 4.2, 276]], parts: [P(J(bx(52, 0, 240, 90, 2.6, 278, 0.2), bx(52, 2, 240, 53, 4, 278, 0.2), bx(89, 2, 240, 90, 4, 278, 0.2), bx(52, 2, 240, 90, 4, 241, 0.2), bx(52, 2, 277, 90, 4, 278, 0.2)), [0.86, 0.78, 0.62]),
      // (the half that is left: a round one, its near half folded flat against the cut)
      ...[[[0.80, 0.52, 0.24], [[15.6, 0], [16.4, 0.5], [16, 1.2], [14.6, 1.3], [14, 0.6]]], [[0.93, 0.70, 0.28], [[14.6, 0.2], [14.4, 0.85], [0, 0.95]]]].map(([c, o]) => P(M.warp(turned(71, 2.7, 259, o, { sides: 32 }), q => { if (q[2] > 259) q[2] = 259; }), c)), P(J(...[[0.35, 9], [0.8, 5], [1.1, 11], [1.7, 7], [2.2, 11.4], [2.75, 7]].map(([a, r]) => turned(71 + Math.cos(a) * r, 3.6, 259 - Math.sin(a) * r, [[1.7, 0], [1.6, 0.25]], { sides: 12 }))), [0.68, 0.14, 0.08])] });
    for (const b of K.in([95, 0, 351, 135, 28, 392])) K.pizza(b);
    { const c = K.in([29, 0, 300, 76, 30, 330]).filter(b => b.color === K.col([30, 0, 304, 76, 1, 326])); K.skin({ boxes: c, parts: K.tipped(30, 76, 15, 315, 14.2, [0.30, 0.31, 0.34]) }); }
    K.skin({ hide: [[50, 1, 305, 60, 7, 311]], parts: [P(M.move(M.warp(M.ellipsoid(4.6, 3.1, 3.4, { around: 12, along: 8 }), q => { const k = 1 + 0.16 * Math.sin(q[0] * 4 + q[1] * 5) * Math.sin(q[2] * 5); q[0] *= k; q[1] *= k; q[2] *= k; }), 55, 4, 308), [0.88, 0.86, 0.80])] });
    // the bags; one more on the full can
    const G = [0.10, 0.10, 0.11], G2 = [0.32, 0.33, 0.35];
    for (const [q, c, s, t] of [[[0, 0, 340, 40, 46, 400], G, 1, false], [[40, 0, 350, 96, 40, 400], G, 2], [[0, 0, 400, 40, 50, 460], G, 3], [[60, 0, 400, 110, 36, 444], G2, 4], [[40, 12, 400, 60, 30, 420], G, 5, false], [[40, 0, 420, 60, 32, 458], G2, 6], [[10, 50, 360, 70, 84, 420], G, 7], [[116, 60, 435, 132, 70, 451], G2, 8]]) K.skin({ hide: [q], parts: K.bag(...q, c, s, t) });
    K.skin({ hide: [[112, 0, 431, 136, 60, 455]], parts: [P(turned(124, 0, 443, [[10.4, 0], [10.8, 1], [12, 56], [12.8, 56.4], [12.8, 58], [12.2, 60], [11, 60]], { sides: 24 }), K.col([112, 0, 431, 136, 60, 455]), METAL)] });
    // the shoes, and what is on the bed: pillows, clothes, a bowl, a plate under it
    for (const [x, z, s] of [[400, 350, 1], [404, 366, 0], [394, 380, 1]]) K.skin({ hide: [[x, 0, z, x + 12, 8, z + 10]], parts: [K.stand(K.shoe(13, 7.6, 7.6, s ? [0.80, 0.80, 0.78] : [0.62, 0.12, 0.12]), x + 6, 0, z + 5, s ? 1.4 : -1.7)] });
    for (const x of [300, 360]) K.skin({ hide: [[x, 50, 104, x + 50, 60, 120]], parts: [P(K.pad(x - 1, 50, 103, x + 51, 60.6, 121, { square: 3.6, lump: 0.02, around: 24, along: 14 }), [0.70, 0.70, 0.74], CLOTH)] });
    K.skin({ hide: [[370, 53, 260, 404, 60, 300]], parts: [K.heap(369, 53, 259, 405, 60, 301, [0.14, 0.14, 0.17], 3)] });
    K.skin({ hide: [[294, 53, 266, 306, 58, 278]], parts: [K.bowl(300, 53, 272, 6.2, 5, [0.86, 0.86, 0.90], [0.25, 0.40, 0.75], [0.92, 0.86, 0.70])] });
    K.skin({ hide: [[304, 0, 238, 320, 1.2, 254]], parts: [K.dish(312, 0, 246, 8.4, [0.86, 0.86, 0.90], [0.25, 0.40, 0.75])] });
    K.skin({ hide: [[190, 0, 160, 206, 3, 172]], parts: [P(M.warp(K.pad(189.6, 0, 160, 206.4, 3.6, 172.6, { square: 5, lump: 0.05, seed: 4 }), q => { const e = Math.max(0, Math.abs(q[2] - 166.3) - 4.2); q[1] *= 1 - e * 0.36; }), [0.95, 0.70, 0.12]), P(turned(198, 3.2, 166.3, [[3, 0], [2.6, 0.3]], { sides: 16 }), RED)] });
    // the plant in the window, dead
    K.skin({ hide: [[3, 110, 273, 13, 118, 283], [5, 118, 275, 11, 132, 281]], parts: [P(turned(8, 110, 278, [[3.4, 0], [4.4, 6], [5.1, 6.1], [5.2, 8], [4.6, 8], [4.4, 7.2]], { sides: 18, cap: false }), [0.66, 0.34, 0.20]), P(turned(8, 117, 278, [[4.5, 0], [0, 0.3]], { sides: 14, cap: false }), [0.20, 0.14, 0.10]), P(J(...n(7, i => { const a = i * 0.9, r = 2.4 + (i % 3); return M.tube(K.curve([[8, 117, 278], [8 + Math.cos(a) * r * 0.4, 124 + (i % 3) * 2, 278 + Math.sin(a) * r * 0.4], [8 + Math.cos(a) * r, 129 + (i % 2) * 2, 278 + Math.sin(a) * r], [8 + Math.cos(a) * r * 1.5, 126 + (i % 3), 278 + Math.sin(a) * r * 1.5]], 3), 0.3, { sides: 5 }); }), ...n(7, i => { const a = i * 0.9, r = (2.4 + (i % 3)) * 1.5; return ell(8 + Math.cos(a) * r, 124.8 + (i % 3), 278 + Math.sin(a) * r, 0.8, 1.7, 0.5); })), [0.42, 0.30, 0.16])] });

    // ================= the closet =================
    K.skin({ hide: [[326, 0, 344, 352, 10, 366], [334, 10, 350, 342, 100, 358]], parts: K.upright(338, 353.5, 26, 366, 12, 66, 100, [0.52, 0.10, 0.12], [0.20, 0.20, 0.24]) });
    // shirts on hangers
    for (const z of [348, 362, 378, 394, 410, 426, 442]) { const c = K.col([380, 100, z, 398, 170, z + 4]); K.skin({ hide: [[380, 100, z, 398, 170, z + 4]], parts: [
      P(M.warp(K.pad(379.6, 100, z - 0.4, 398.4, 170, z + 4.4, { square: 6, around: 20, along: 10 }), q => { const u = q[0] - 389, t = Math.max(0, q[1] - 150) / 20; q[1] -= t * Math.abs(u) * 0.5; if (q[1] < 150) q[2] += 0.5 * Math.sin(q[0] * 1.3 + z); }), c, CLOTH), P(J(...[-1, 1].map(s => K.pad(389 + s * 7.6 - 2.6, 118, z - 0.2, 389 + s * 7.6 + 2.6, 165, z + 4.2, { square: 3 }))), c.map(v => v * 0.86), CLOTH), P(pipe(K.curve([[389, 168, z + 2], [389, 171, z + 2], [391, 173, z + 2], [389, 175, z + 2], [387.2, 173.6, z + 2]], 4), 0.3), STEEL, METAL)] }); }
  };
})();
