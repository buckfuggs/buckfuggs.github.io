// The workshop's models (js/props.js: how this is written): the console organ with its two manuals, drawbars and pedals (its layout from
// a spinet organ's service manual: the upper manual to the right, the drawbars left of it, the tablets under them, twelve bass pedals;
// Greg 12-21: "doesn't really look anything at all like they should"), the grand piano's action lying on it, the reed organ's keys, stops
// and treadles, the vise, the soldering iron, drills, tools, the shop vac, the spools. Looks only: the boxes are levels/workshop.js's.
(function () {
  'use strict';
  const L0 = window.LEVELS && window.LEVELS.workshop; if (!L0) return;
  L0.models = K => {
    const { M, p: P, bx, cyl, cylX, cylZ, turned, pipe, WOOD, METAL, GLOW, CLOTH } = K, PI = Math.PI, J = (...a) => M.join(...a), n = (k, f) => Array.from({ length: k }, (_, i) => f(i));
    const OAK = [0.50, 0.30, 0.15], DARKW = [0.30, 0.17, 0.09], BLK = [0.09, 0.09, 0.10], STEEL = [0.66, 0.68, 0.70], LITE = [0.84, 0.85, 0.87], RED = [0.78, 0.10, 0.07], WHITE = [0.93, 0.92, 0.88], BRASS = [0.80, 0.64, 0.28], YEL = [0.95, 0.71, 0.05], BROWN = [0.36, 0.18, 0.08], FELT = [0.90, 0.88, 0.82];

    // ---- the console organ: he sits at its east side, so the bass is at the south end (z 599) ----
    const post = z => turned(73.4, 1.5, z, [[2.1, 0], [2.3, 2], [1.4, 4], [1.7, 7], [2.5, 12], [2.3, 17], [1.3, 23], [1.8, 28], [2.5, 30], [2.5, 32], [1.5, 34], [2.3, 36], [2.3, 38.6]], { sides: 14 });
    const lower = K.keys(61, 77, 79, 509, 570, 26, 3, true, 2.2), upper = K.keys(54.5, 69, 83.6, 497.5, 558.5, 26, 3, true, 2.2), BARS = [BROWN, BROWN, WHITE, WHITE, BLK, WHITE, BLK, BLK, WHITE], OUT = [7, 7, 7, 1, 2, 0, 0, 1, 3, 5, 6, 7, 5, 3, 2, 1, 0, 2];
    const tab = (x, y, z, w) => M.move(M.turn(M.box(1.1, 3, w, 0.35), 0, 0, -0.35), x, y, z);
    K.skin({ hide: [[8, 0, 491, 75, 100, 494], [8, 0, 602, 75, 100, 605], [8, 0, 494, 10, 96, 602], [10, 0, 494, 73, 1.5, 602], [10, 96, 494, 75, 100, 602], [70, 40, 494, 75, 76, 602], [60, 76, 497, 75, 79, 599], [56, 80, 497, 71, 83, 599], [54, 83, 494, 60, 96, 602]], near: [[10, 38, 494, 70, 40, 602]], parts: [
      // its case: ends with a rounded nose, the lid out over the keys, the rail under them, the bottom, the back
      P(J(bx(8, 0, 491, 74, 76.5, 494, 0.4), bx(8, 0, 602, 74, 76.5, 605, 0.4), bx(8, 76, 490.6, 77.6, 97, 494.2, 0.7), bx(8, 76, 601.8, 77.6, 97, 605.4, 0.7), bx(8, 0.2, 494, 10, 96, 602, 0), bx(10, 0, 494, 73, 1.5, 602, 0.1)), OAK, WOOD, 2),
      P(J(bx(7.4, 96, 490, 78, 100, 606, 1), bx(70, 68, 494, 76, 76, 602, 0.6), bx(71, 40, 494, 74.6, 68.4, 602, 0.3)), OAK, WOOD, 2),
      P(J(bx(74.2, 43.5, 499, 75, 44.3, 597, 0.2), bx(74.2, 64, 499, 75, 64.8, 597, 0.2), bx(74.2, 43.5, 499, 75, 64.8, 499.8, 0.2), bx(74.2, 43.5, 596.2, 75, 64.8, 597, 0.2), post(496.4), post(599.6)), DARKW, WOOD, 2),
      // the panel behind the manuals, leaning back, and the blocks at the ends of the keys
      P(J(M.move(M.turn(M.box(1.4, 14, 108, 0.2), 0, 0, 0.2), 55.2, 90, 548), bx(58, 76, 494, 77, 79.6, 508.6, 0.5), bx(58, 76, 570.4, 77, 79.6, 602, 0.5), bx(54, 80, 494, 69, 84, 497.2, 0.5), bx(54, 80, 559, 69, 84, 602, 0.5), bx(54, 79.4, 494, 62, 81.6, 602, 0)), DARKW, WOOD, 2),
      lower, upper, P(J(bx(60.4, 79, 509, 61.2, 80.2, 570, 0), bx(53.6, 83.6, 497.5, 54.6, 84.8, 558.5, 0)), RED, CLOTH),
      // nine drawbars for each manual, pulled out by all lengths, two for the pedals between them; the tablets under them; four for the percussion
      P(J(bx(56, 83.9, 560, 68.4, 84.3, 600.6, 0.1), bx(68.7, 80.4, 560, 69.3, 83.6, 600.6, 0.1), bx(76.8, 76.6, 571.6, 77.3, 79.4, 600.6, 0.1)), BLK),
      ...n(18, i => { const c = BARS[i % 9], z = 599 - i * 2.2, x = 60.5 + OUT[i] * 0.95; return [P(bx(56, 84.3, z - 0.45, x, 84.9, z + 0.45, 0), WHITE), P(M.move(M.box(1.7, 1.5, 1.8, 0.4), x, 85.1, z), c === BLK ? [0.15, 0.15, 0.16] : c)]; }),
      ...n(7, i => P(tab(70, 82, 597.6 - i * 5.6, 4.6), [BROWN, WHITE, WHITE, BROWN, [0.62, 0.14, 0.08], WHITE, BROWN][i])), ...n(4, i => P(tab(78, 78, 596.8 - i * 6.6, 5.4), i & 1 ? WHITE : [0.62, 0.14, 0.08])),
      P(J(cylX(69, 70.4, 82, 555.8 - 60, 1.2), cylX(56.6, 58, 92, 505, 1.8), cylX(56.6, 58, 92, 512, 1.8)), BLK), P(bx(56, 90.4, 590, 57, 93.4, 597, 0), [1.0, 0.62, 0.2], GLOW), P(M.move(M.turn(M.box(0.2, 3.4, 26, 0), 0, 0, 0.2), 56.1, 90.5, 548), BRASS, METAL),
      // twelve bass pedals: seven long, five short and raised; the swell pedal in its iron frame, to the right
      P(J(...n(7, i => bx(60, 1.7, 599 - i * 7 - 4.6, 82, 3.2, 599 - i * 7 - 0.4 - 0.6, 0.4))), [0.62, 0.42, 0.22], WOOD), P(J(...n(7, i => [2, 6].includes(i) ? null : bx(60, 2.6, 599 - i * 7 - 6.4, 72.6, 5.4, 599 - i * 7 - 4.2, 0.5)).filter(Boolean)), [0.13, 0.09, 0.07], WOOD), P(bx(59, 1.5, 549, 62, 7, 600, 0.4), DARKW, WOOD),
      P(M.move(M.turn(M.box(15, 1, 8, 0.4), 0, 0, -0.42), 69, 5.4, 502.5), [0.16, 0.16, 0.17]), P(J(...n(6, i => M.move(M.turn(M.box(1, 0.4, 7, 0), 0, 0, -0.42), 63.4 + i * 2.2, 8.4 - i * 0.98, 502.5)), bx(62, 1.5, 497.6, 76, 3, 498.6, 0.2), bx(62, 1.5, 506.4, 76, 3, 507.4, 0.2)), STEEL, METAL)
    ] });

    // ---- the grand piano's action, lying on the organ: the key frame, 88 keys, the stack of whippens, a hammer for each on its shank ----
    {
      const HZ = i => 497.6 + (i + 0.5) * 101 / 88;
      K.skin({ hide: [[12, 100, 494, 66, 103, 602], [40, 103, 497, 66, 106, 599], [14, 103, 497, 40, 112, 599], [16, 112, 497, 30, 117, 599]], parts: [
        P(J(bx(12, 100, 494, 66.4, 102.4, 497.4, 0.3), bx(12, 100, 598.6, 66.4, 102.4, 602, 0.3), bx(12, 100, 497, 17, 102.4, 599, 0.3), bx(36, 100, 497, 42, 102.6, 599, 0.3), bx(61, 100, 497, 66.4, 102.2, 599, 0.3), ...n(5, i => bx(17, 100, 499 + i * 24.6, 61, 101.6, 502 + i * 24.6, 0))), [0.78, 0.60, 0.38], WOOD),
        P(J(...n(88, i => bx(15, 103, HZ(i) - 0.42, 47, 104.8, HZ(i) + 0.42, 0))), [0.80, 0.64, 0.42], WOOD), K.keys(47, 66, 106, 497, 599, 52, 5, true, 2),
        P(J(...n(88, i => bx(19, 106.4, HZ(i) - 0.3, 37, 107.6, HZ(i) + 0.3, 0)), ...n(88, i => M.move(M.box(17, 0.5, 0.5, 0), 28.6, 112.2, HZ(i))), ...n(88, i => bx(19.2, 110.6, HZ(i) - 0.35, 20.6, 114, HZ(i) + 0.35, 0))), [0.86, 0.70, 0.46], WOOD),
        P(J(...n(88, i => M.move(M.warp(M.box(2.8, 3.6, 0.8, 0), q => { if (q[1] > 0) q[0] *= 0.45; }), 19.9, 115.3, HZ(i)))), FELT, CLOTH), P(J(bx(35.6, 110.6, 497, 38, 113, 599, 0.3), bx(33, 105.4, 497, 36, 107.4, 599, 0.3), bx(17, 107.6, 497, 18.6, 109.4, 599, 0.2)), [0.55, 0.36, 0.2], WOOD),
        P(J(...n(5, i => J(bx(18, 102.4, 497.2 + i * 25.3, 38, 104, 498 + i * 25.3, 0.1), bx(34.6, 103, 497.2 + i * 25.3, 37, 113, 498 + i * 25.3, 0.1), bx(17.4, 103, 497.2 + i * 25.3, 19, 109.4, 498 + i * 25.3, 0.1)))), BRASS, METAL) ] });
    }

    // ---- the reed organ behind the piano: its keys, a row of stop knobs over them, its two treadles with carpet on them ----
    K.skin({ hide: [[32, 78, 238, 48, 80, 344]], near: [[26, 80, 240, 27, 92, 342]], parts: [K.keys(33, 48, 80.4, 243, 339, 36, 3, true, 2), P(J(bx(32, 78, 237, 48.4, 82, 242.6, 0.4), bx(32, 78, 339.4, 48.4, 82, 345, 0.4), bx(47.6, 77.4, 242, 48.6, 79.6, 340, 0.2)), OAK, WOOD), P(J(...n(11, i => J(cylX(27, 30, 87, 251 + i * 8, 0.6), cylX(29.6, 31.6, 87, 251 + i * 8, 1.9)))), BLK), P(J(...n(11, i => cylX(31.6, 31.8, 87, 251 + i * 8, 1.4))), WHITE)] });
    const treadle = z => [P(M.move(M.turn(M.box(11, 1.1, 24, 0.3), 0, 0, -0.32), 50.2, 11, z), [0.42, 0.10, 0.10], CLOTH), P(J(...[-1, 1].map(s => M.move(M.turn(M.box(11.4, 1.7, 0.9, 0.2), 0, 0, -0.32), 50.2, 11, z + s * 12)), ...[-1, 1].map(s => M.move(M.turn(M.box(0.9, 1.7, 24.9, 0.2), 0, 0, -0.32), 50.2 + s * 5.4, 11 - s * 1.8, z))), BRASS, METAL)];
    K.skin({ hide: [[47, 8.5, 255, 53, 10.5, 279], [47, 8.5, 304, 53, 10.5, 328]], parts: [treadle(267), treadle(316)] });

    // ---- the vise on its board: its foot, the jaws, the slide between them, the screw and its bar ----
    K.skin({ hide: [[491, 92.5, 130, 506, 103, 142]], parts: [
      P(J(turned(498.5, 92.5, 135, [[6.6, 0], [6.6, 1.2], [4.6, 2.2], [4, 3.4]], { sides: 18 }), bx(494.4, 95, 129.6, 502.6, 99.6, 136, 0.9), bx(491, 98.6, 131, 506, 103, 134.4, 0.7), bx(491, 98, 138, 506, 103, 141.6, 0.7), M.move(M.warp(M.box(9, 6, 4, 0.8), q => { if (q[1] < 0) q[0] *= 0.7; }), 498.5, 97, 140.4), bx(496.2, 95.4, 130, 500.8, 97.6, 142, 0.4), bx(494.6, 100, 126.4, 502.4, 103, 131.4, 0.6)), [0.12, 0.32, 0.66]),
      P(J(bx(491.4, 100.4, 134.3, 505.6, 103.1, 134.9, 0.1), bx(491.4, 100.4, 137.5, 505.6, 103.1, 138.1, 0.1), cylZ(140, 146.4, 498.5, 96.4, 1), cylZ(144, 146.6, 498.5, 96.4, 1.5), M.move(M.turn(cyl(0, 0, 0.55, -7, 7), 0, 0, 0.7), 498.5, 96.4, 145.4), ...[-1, 1].map(s => M.move(M.ellipsoid(1, 1, 1), 498.5 - s * 4.5, 96.4 + s * 5.4, 145.4)), ...[0, 1, 2].map(i => cyl(498.5 + Math.cos(i * 2.1 + 0.5) * 5.4, 135 + Math.sin(i * 2.1 + 0.5) * 5.4, 0.8, 93.4, 94.4, 0.8, 0.1, 6))), LITE, METAL)] });
    // ---- the soldering iron in its spring, a wet sponge at its foot; knobs and posts on the supply and the scope ----
    K.skin({ hide: [[596, 91, 108, 608, 93, 120], [601, 93, 113, 603, 106, 115]], parts: [P(J(bx(596, 91, 108, 608, 92.6, 120, 0.6), M.move(M.turn(M.box(2.4, 7, 2.4, 0.4), 0, 0.35, 0), 602, 95.4, 112)), [0.2, 0.2, 0.21]), P(bx(597.4, 92.4, 114.6, 606.6, 93.4, 119, 0.3), [0.90, 0.78, 0.25], CLOTH),
      P(M.tube(n(61, i => { const a = i * 2 * PI / 9, u = i / 60; return [602 + Math.cos(a) * (1.3 + u * 0.7), 96 + u * 6 + Math.sin(a) * 0.9, 111 + u * 6 - Math.sin(a) * 1.4]; }), 0.22, { sides: 5 }), LITE, METAL), P(M.aim(M.lathe([[0.5, -9], [0.5, 0], [1.2, 0.4], [1.4, 3], [1.1, 5], [1.3, 9], [0.7, 10]], { axis: 'z', sides: 10 }), [602, 102.4, 117.4], [602, 108, 123]), [0.10, 0.34, 0.66]), P(pipe(K.curve([[602, 109, 124], [604, 107, 127], [609, 95, 126], [612, 91.4, 118], [608, 91.4, 104]], 5), 0.4), BLK)] });
    K.skin({ hide: [], near: [[573, 91, 104, 594, 102, 120]], parts: [P(J(cylZ(119.9, 121.6, 588, 98.6, 1.2), cylZ(119.9, 121.6, 591.6, 98.6, 1.2)), BLK), P(cylZ(119.9, 121.4, 586.4, 93.4, 0.8), RED), P(cylZ(119.9, 121.4, 590, 93.4, 0.8), BLK), P(pipe([[577, 101.8, 112], [577, 104.4, 112], [590, 104.4, 112], [590, 101.8, 112]], 0.6), STEEL, METAL)] });
    K.skin({ hide: [], near: [[521, 127.5, 78, 562, 149, 96]], parts: [P(J(...n(6, i => cylZ(95.9, 97.4, 551.4 + (i % 2) * 6, 145 - (i >> 1) * 4.6, 1.3)), ...n(4, i => bx(549.6 + i * 3, 130.6, 95.9, 551.6 + i * 3, 131.8, 96.5, 0.1))), [0.88, 0.88, 0.86]), P(J(...n(4, i => cylZ(95.9, 97.6, 526 + i * 6.4, 128.7, 0.7))), BRASS, METAL), P(pipe([[527, 148.6, 87], [527, 152.4, 87], [556, 152.4, 87], [556, 148.6, 87]], 0.9), BLK)] });

    // ---- the drills in their slots, handles down; the tools on their board ----
    const drill = x => [P(J(M.move(M.turn(M.lathe([[3, 0], [3.6, 1], [3.6, 9], [3, 10.6]], { sides: 14 }), 0, PI / 2, 0), x, 56.6, 5), M.move(M.turn(M.box(3.4, 11, 4.2, 1), 0, 0.16, 0), x, 49, 9.6), bx(x - 3.6, 43.6, 5.6, x + 3.6, 45, 14.6, 0.5)), YEL), P(J(M.move(M.turn(M.lathe([[2.8, 0], [2.9, 1.6], [2.2, 2], [2.4, 4.6], [1.3, 6]], { sides: 14 }), 0, PI / 2, 0), x, 56.6, 15.4), bx(x - 3.8, 40, 5, x + 3.8, 43.8, 15.4, 0.7), M.move(M.box(1.6, 3, 1.4, 0.4), x, 51.6, 12.6)), BLK), P(M.move(M.turn(M.lathe([[0.5, 0], [0.5, 4], [0.1, 5]], { sides: 8 }), 0, PI / 2, 0), x, 56.6, 21), LITE, METAL)];
    for (const x of [105, 123, 142]) K.skin({ hide: [[x, 40, 6, x + 9, 61, 17]], parts: drill(x + 4.5) });
    const Z0 = 3.3, hung = (hide, parts) => K.skin({ hide: [hide], parts });
    hung([96, 150, 1.8, 100, 178, 4.8], [P(J(cyl(98, Z0, 1.1, 150, 171, 0.9), cylX(94, 99.4, 175, Z0, 1.7), cylX(93.4, 94.4, 175, Z0, 2)), LITE, METAL), P(cyl(98, Z0, 1.5, 150, 161, 1.3), RED), P(J(M.aim(M.box(1, 1.5, 6, 0.2), [99, 175.4, Z0 - 0.7], [104, 172.6, Z0 - 0.7]), M.aim(M.box(1, 1.5, 6, 0.2), [99, 175.4, Z0 + 0.7], [104, 172.6, Z0 + 0.7])), LITE, METAL)]);      // a claw hammer
    hung([114, 126, 1.8, 118, 152, 4.8], [P(J(bx(115, 130, 2.8, 117, 148, 3.8, 0.3), M.move(M.turn(J(bx(-3, 0, -0.6, -0.9, 6, 0.6, 0.3), bx(0.9, 0, -0.6, 3, 6, 0.6, 0.3), bx(-3, -1.4, -0.6, 3, 1, 0.6, 0.3)), 0, 0, 0.3), 116, 147, Z0), turned(116, 126, Z0, [[2, 0], [2.6, 1.5], [2.6, 3.4], [2, 5]], { sides: 12 })), LITE, METAL)]);      // a spanner
    hung([132, 156, 1.8, 136, 184, 4.8], [P(cyl(134, Z0, 0.55, 156, 173), LITE, METAL), P(turned(134, 171, Z0, [[0.9, 0], [1.7, 1.5], [1.4, 4], [1.8, 8], [1.7, 12], [0.8, 13]], { sides: 10 }), [0.95, 0.42, 0.05])]);      // a screwdriver
    hung([150, 135, 1.8, 154, 160, 4.8], [P(J(M.move(M.turn(bx(-0.9, -14, -0.8, 0.9, 1, 0.8, 0.5), 0, 0, -0.16), 151.4, 149.6, Z0), M.move(M.turn(bx(-0.9, -14, -0.8, 0.9, 1, 0.8, 0.5), 0, 0, 0.16), 152.6, 149.6, Z0)), RED), P(J(turned(152, 149, Z0, [[1.9, 0], [2.2, 1.6], [1.9, 3]], { sides: 12 }), M.move(M.warp(M.box(3.2, 9, 1.6, 0.3), q => { if (q[1] > 0) q[0] *= 0.35; }), 152, 155.6, Z0)), STEEL, METAL)]);      // pliers
    hung([166, 146, 1.8, 170, 174, 4.8], [P(J(bx(166.8, 146, 2.8, 169.2, 168, 3.8, 0.4), bx(165.4, 167, 2.6, 170.4, 170, 4, 0.4), bx(165.2, 169.6, 2.6, 167, 174, 4, 0.4), bx(169, 169.6, 2.8, 170.6, 173, 3.8, 0.3), cylX(165.6, 170, 166.6, Z0, 0.8)), [0.34, 0.35, 0.37], METAL)]);      // an adjustable spanner
    hung([100, 106, 1.8, 160, 112, 4.2], [P(M.move(M.turn(M.extrude([[100, 106], [100, 109.6], [146, 114], [146, 105]], 0.5), 0, -PI / 2, 0), 0, 0, 3), LITE, METAL), P(J(bx(145, 104.6, 2, 148.6, 114.4, 4, 0.7), bx(155, 104.6, 2, 159, 113.6, 4, 0.9), bx(145, 111.6, 2, 158, 114.6, 4, 0.8), bx(145, 104.4, 2, 158, 107, 4, 0.8)), [0.60, 0.36, 0.17], WOOD)]);      // a handsaw

    // ---- the shop vac: its button on the south side (levels/workshop-use.js), the hose out to the east ----
    K.skin({ hide: [[184, 0, 234, 216, 46, 266], [192, 46, 242, 208, 52, 258]], parts: [K.vac(200, 250, 16, 4, 39, 52, YEL, [0.13, 0.13, 0.14]), P(bx(193.4, 5, 260, 206.6, 17.4, 266.4, 1.2), [0.2, 0.2, 0.22]), P(M.move(M.turn(M.lathe([[3.8, 0], [3.8, 2.4], [3.2, 3]], { sides: 14 }), 0, 0, PI / 2), 214.4, 30, 250), BLK), P(turned(200, 24, 250, [[15.75, 0], [15.75, 5]], { sides: 24, cap: false }), WHITE)] });
    K.skin({ hide: [[216, 0, 247, 248, 6, 253]], parts: [P(K.hose(K.curve([[216, 30, 250], [222, 29, 250], [226.4, 20, 251], [228, 8, 251], [232, 3.4, 250.4], [238, 3.2, 250], [242, 3.2, 250]], 5), 2.5, 0.8), [0.17, 0.17, 0.18]),
      P(M.move(M.turn(M.loft([[-6, 5.6, 3, 3], [-4, 5.4, 3, 3], [0, 2.8, 2.8, 2.8], [4, 2.6, 2.6, 2.6]], { square: 3.2, around: 18, cap: false }), PI / 2, 0, 0), 243.6, 3.2, 250), [0.20, 0.20, 0.21]), P(M.move(M.turn(M.loft([[-5.9, 5, 2.5, 2.5], [-4, 4.8, 2.5, 2.5], [0, 2.3, 2.3, 2.3]], { square: 3.2, around: 18 }), PI / 2, 0, 0), 243.6, 3.2, 250), [0.02, 0.02, 0.02])] });
    K.suction({ name: 'vac', at: [250, 3.2, 250], d: [1, 0], rim: M.turn(M.loft([[-0.4, 5.9, 3.3, 3.3], [0.3, 5.9, 3.3, 3.3]], { square: 3.2, around: 18, cap: false }), PI / 2, 0, 0) });
    // ---- the jump starter: its case, the handle, the clamps on their hooks at its ends, its gauge ----
    K.skin({ hide: [[58, 0, 98, 82, 30, 116], [64, 30, 104, 76, 33, 110]], parts: [P(J(bx(58, 0.6, 98.6, 82, 30, 115.4, 2.4), bx(57.4, 0, 98, 82.6, 6, 116, 1.4)), YEL), P(J(M.tube([[60.6, 28, 107], [61.4, 33.4, 107], [66, 36, 107], [74, 36, 107], [78.6, 33.4, 107], [79.4, 28, 107]], 1.7, { sides: 10 }), M.move(M.turn(M.lathe([[4.4, 0], [4.4, 0.8]], { sides: 18 }), 0, 0, PI / 2), 81.8, 19, 107), bx(81.8, 8, 101, 82.7, 12.6, 113, 0.3)), BLK), P(M.move(M.turn(M.lathe([[3.7, 0], [3.7, 0.2]], { sides: 18 }), 0, 0, PI / 2), 82.5, 19, 107), WHITE), P(M.move(M.turn(M.box(0.2, 3.4, 0.4, 0), 0, 0.6, 0), 82.9, 19.8, 107), RED),
      ...[[96.6, RED], [117.4, [0.16, 0.16, 0.17]]].map(([z, c]) => P(J(bx(66.6, 12, z - 1, 69, 26, z + 1, 0.5), bx(70.8, 12, z - 1, 73.2, 26, z + 1, 0.5), bx(66.6, 17, z - 1.2, 73.2, 20, z + 1.2, 0.5), pipe(K.curve([[68, 12, z], [64, 5, z], [60, 3, z < 107 ? 99 : 115]], 4), 0.8)), c))] });
    // ---- filament spools over the printer: two flanges and what is wound on them ----
    [[236, [0.94, 0.42, 0.05]], [248, [0.14, 0.60, 0.26]], [260, [0.95, 0.78, 0.06]], [272, [0.80, 0.12, 0.12]]].forEach(([z, c]) => K.skin({ hide: [[641, 163, z, 663, 185, z + 8]], parts: [P(M.move(M.turn(M.lathe([[3, 0], [11, 0], [11, 0.8], [6, 0.8], [6, 7.2], [11, 7.2], [11, 8], [3, 8], [3, 0]], { sides: 24, cap: false }), 0, PI / 2, 0), 652, 174, z), [0.13, 0.13, 0.14]), P(M.move(M.turn(M.lathe([[9.8, 0], [9.8, 6.4]], { sides: 24, cap: false }), 0, PI / 2, 0), 652, 174, z + 0.8), c)] }));

    // ---- small things: mugs, the donut, the spray can, the strip under the desk, the mouse, bottles of glue ----
    K.skin({ hide: [[305.8, 77, 25.8, 314.2, 87, 34.2]], parts: [K.mug(310, 77, 30, 4.3, 10, [0.16, 0.36, 0.60], 2.2)] });
    K.skin({ hide: [[525.8, 91, 160.8, 534.2, 101, 169.2]], parts: [K.mug(530, 91, 165, 4.3, 10, [0.70, 0.16, 0.12], -2.2)] });
    { const ring = (r, y, R0) => M.tube(n(20, i => { const a = 0.5 + i / 19 * 5.0; return [595 + Math.cos(a) * R0, y, 179 + Math.sin(a) * R0]; }), r, { sides: 10, oval: 0.85 }), plate = (x, y, z, r) => P(turned(x, y, z, [[r * 0.7, 0], [r, 0.7], [r * 0.99, 0.85], [r * 0.68, 0.25], [0, 0.25]], { sides: 24 }), WHITE);
      K.skin({ hide: [[586, 91, 170, 604, 91.4, 188], [590, 91.4, 174, 600, 94, 184]], parts: [plate(595, 91, 179, 9.6), P(ring(2, 93.2, 3.7), [0.80, 0.54, 0.26], CLOTH), P(ring(1.75, 94, 3.7), [0.94, 0.45, 0.62]), P(J(...n(22, i => { const a = 0.7 + (i * 2.399) % 4.6, r = 2.8 + (i * 0.37) % 1.8; return M.move(M.turn(M.box(0.25, 0.25, 0.8, 0), i, 0, 0), 595 + Math.cos(a) * r, 95.5, 179 + Math.sin(a) * r); })), WHITE)] }); }
    K.skin({ hide: [[95.8, 197, 7.8, 104.2, 227, 16.2]], parts: [K.spray(100, 197, 12, 4.4, 30, RED)] });
    K.skin({ hide: [[298, 0, 3, 334, 3.5, 9]], parts: [K.strip(298, 3, 334, 9, 3.5, 304, 324)] });
    K.skin({ hide: [[390, 77, 36, 396, 79, 46]], parts: [K.stand(K.mouse(6, 2.6, 10, [0.14, 0.14, 0.15]), 393, 77, 41, 0), P(pipe(K.curve([[393, 77.6, 36], [391, 77.3, 30], [384, 77.3, 22], [381, 77.3, 10]], 4), 0.25), BLK)] });
    // ---- the orange bucket on its side: a round one, a wedge gone from its bottom ----
    K.skin({ hide: [[91, 0, 545, 128, 30, 575]], parts: K.tipped(91, 128, 15, 560, 14.8, [0.96, 0.42, 0.06]) });
  };
})();
