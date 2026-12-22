// The worksite's models (js/props.js: how this is written): the table saw and its foot switch, the nail gun, the breaker box, the shop
// vac with its hose, the compressor and its air jet, the stepladder, buckets, the toolbox (Greg 12-21: "I'd like for these to look more
// like the items they're intended to be or else it's hard to tell that they can be used"). The round buttons themselves are js/worksite.js's
// (`button`, js/usables.js). Looks only: the boxes in levels/worksite.js are what is walked on and hit.
(function () {
  'use strict';
  const L0 = window.LEVELS && window.LEVELS.worksite; if (!L0) return;
  L0.models = K => {
    const { M, p: P, bx, cyl, cylX, cylZ, turned, pipe, PLAIN, WOOD, METAL, GLOW } = K, PI = Math.PI;
    const YEL = [0.95, 0.72, 0.08], BLK = [0.11, 0.11, 0.12], GREY = [0.62, 0.64, 0.67], LITE = [0.82, 0.84, 0.86], RED = [0.80, 0.10, 0.07], ORANGE = [0.96, 0.42, 0.06], BLUE = [0.12, 0.28, 0.62], WHITE = [0.92, 0.92, 0.90], BRASS = [0.80, 0.64, 0.26];

    // ---- the table saw: a cast top with its slots, a cabinet with the motor and the crank, splayed tube legs, the fence on its rail ----
    K.skin({ hide: [[20, 86, 196, 100, 90, 250], [38, 40, 206, 82, 86, 240], [20, 0, 196, 24, 86, 200], [96, 0, 196, 100, 86, 200], [20, 0, 246, 24, 86, 250], [96, 0, 246, 100, 86, 250], [48, 90, 222, 72, 97, 224], [20, 90, 244, 100, 95, 248]], parts: [
      P(M.join(bx(20, 87.4, 196, 100, 90, 250, 0.4), bx(22, 86, 198, 98, 87.6, 248, 0.2)), GREY, METAL),
      P(M.join(bx(20, 89.7, 210, 100, 90.06, 211.6, 0), bx(20, 89.7, 234, 100, 90.06, 235.6, 0), bx(46.5, 89.8, 221.2, 73.5, 90.05, 224.8, 0)), [0.2, 0.2, 0.22]),
      P(M.join(bx(42, 89.8, 219, 78, 90.08, 221.2, 0), bx(42, 89.8, 224.8, 78, 90.08, 227, 0), bx(42, 89.8, 221.2, 46.5, 90.08, 224.8, 0), bx(73.5, 89.8, 221.2, 78, 90.08, 224.8, 0)), RED),
      P(M.join(bx(38, 52, 206, 82, 86.4, 240, 1.4), M.move(M.warp(M.box(44, 12, 34, 0.6), q => { if (q[1] < 0) { q[0] *= 0.6; q[2] *= 0.6; } }), 60, 46, 223)), BLUE, METAL),
      P(M.join(cylX(82, 90, 66, 223, 6.5), cylX(90, 91.4, 66, 223, 5)), BLK), P(M.join(...[0, 1, 2, 3, 4].map(i => bx(83 + i * 1.4, 59, 222.3, 83.6 + i * 1.4, 73, 223.7, 0))), GREY),
      P(M.move(M.join(M.tube(Array.from({ length: 17 }, (_, i) => [Math.cos(i * PI / 8) * 5, Math.sin(i * PI / 8) * 5, 0]), 0.55, { caps: 0 }), M.box(9.6, 1, 0.8, 0.2), M.box(1, 9.6, 0.8, 0.2), M.move(M.turn(M.lathe([[1, 0], [1, 3], [0.7, 3.6]], { sides: 10 }), 0, PI / 2, 0), 3.6, 3.4, 0)), 60, 66, 241.6), LITE, METAL),
      P(bx(44, 76, 240, 60, 82, 240.4, 0), WHITE),
      ...[[22, 198, -1, -1], [98, 198, 1, -1], [22, 248, -1, 1], [98, 248, 1, 1]].map(([x, z]) => P(M.join(cyl(x, z, 1.9, 1.5, 87, 1.9, 0), cyl(x, z, 2.7, 0, 2, 2.2, 0.3)), GREY, METAL)),
      P(M.join(pipe([[22, 22, 198], [98, 22, 198]], 1), pipe([[22, 22, 248], [98, 22, 248]], 1), pipe([[22, 22, 198], [22, 22, 248]], 1)), GREY, METAL),
      P(M.join(bx(20, 90, 244.4, 100, 94.6, 247.6, 0.3), bx(18, 88, 243, 22, 95.4, 249, 0.6)), YEL), P(bx(20, 91.4, 244.2, 100, 93.2, 244.5, 0), BLK), P(M.move(M.ellipsoid(1.5, 1.5, 1.5), 17.6, 92.4, 246), RED)
    ] });
    // its blade, toothed: it stands still, or spins (24 wide where it comes out of the table)
    const N = 30, tooth = []; for (let i = 0; i < N; i++) { const a = i * 2 * PI / N, b = a + 2 * PI / N * 0.62; tooth.push([Math.cos(a) * 14, Math.sin(a) * 14], [Math.cos(b) * 12.2, Math.sin(b) * 12.2]); }
    const BLADE = M.turn(M.extrude(tooth, 0.34), 0, PI / 2, 0), HUB = M.turn(M.lathe([[3.2, -0.35], [3.2, 0.35]], { sides: 14 }), 0, PI / 2, 0), BLUR = M.turn(M.lathe([[14.2, -0.3], [14.2, 0.3]], { sides: 28 }), 0, PI / 2, 0);
    let spin = 0;
    K.live({ at: [60, 94, 223], r: 14, draw(q) {
      const on = window.Use && Use.on('saw') > 0, m = R.mat(); if (on) spin = time * 31;
      const c = Math.cos(spin), s = Math.sin(spin); M4.basis(m, 60, 83, 223, [c, s, 0], [-s, c, 0], [0, 0, 1]);
      q(BLADE, m, [0.86, 0.88, 0.92], { pat: METAL, gloss: 1 }); q(HUB, m, [0.5, 0.1, 0.08]); if (on) q(BLUR, m, [0.95, 0.97, 1], { alpha: 0.35, glow: true });
    } });
    // the foot switch: a cast base with a hood at its back, the button in its middle (js/worksite.js), its cord to the saw's motor
    K.skin({ hide: [[104, 0, 252, 114, 3, 260]], parts: [
      P(M.join(bx(103.6, 0, 251.4, 114.4, 1.6, 260.6, 0.5), M.move(M.warp(M.box(9.6, 1.5, 8.4, 0.3), q => { if (q[1] > 0) { q[0] *= 0.88; q[2] *= 0.88; } }), 109, 2.2, 256)), YEL), P(M.join(...[[104.6, 252.2], [113.4, 252.2], [104.6, 259.8], [113.4, 259.8]].map(([x, z]) => cyl(x, z, 0.5, 1.5, 1.9))), BLK),
      P(M.join(pipe(K.curve([[103.8, 0.8, 256], [100, 0.5, 257.5], [92, 0.45, 254], [84, 0.45, 246], [76, 0.45, 236], [72, 0.6, 226], [72, 6, 222], [71, 30, 222], [70, 43, 222]], 4), 0.45), cylX(101.8, 104, 0.9, 256, 0.8)), BLK) ] });

    // ---- the nail gun, lying on its back: the driver along the floor aimed east, the handle up with the trigger in front of it, the
    // battery on its end, the magazine of nails from the nose up to it ----
    K.skin({ hide: [[92, 0, 405, 116, 16, 415]], parts: [
      P(M.join(cylX(94, 109, 4.2, 410, 4.2, 4), cylX(92.4, 94.6, 4.2, 410, 3.4, 4.2), bx(96, 6.2, 407.4, 106, 9.4, 412.6, 0.8)), YEL),
      P(M.join(cylX(108.6, 113, 4, 410, 3.2, 2), bx(112, 2.4, 408.8, 116.6, 5.4, 411.2, 0.4), ...[0, 1, 2].map(i => cylX(97 + i * 3.4, 97.8 + i * 3.4, 4.2, 410, 4.4)), bx(99.4, 14.4, 407, 109, 17, 413, 0.6)), BLK),
      P(M.move(M.turn(M.box(3.4, 8, 3, 0.9), 0, 0, 0.12), 102, 11, 410), BLK),
      P(M.aim(M.box(1.5, 2.8, 13, 0.2), [109.6, 9.8, 410], [115, 5, 410]), GREY, METAL),
      P(M.join(...[0, 1, 2, 3, 4, 5, 6].map(i => M.move(M.box(0.5, 2.6, 1.7, 0), 106.2 + i * 1.15, 12.4 - i * 1.02, 410))), BRASS, METAL),
      P(M.join(cylX(116.4, 117, 3.9, 410, 0.6), bx(97, 1.6, 405.7, 105, 6.4, 406.1, 0.1), bx(97, 1.6, 413.9, 105, 6.4, 414.3, 0.1)), LITE, METAL),
      P(M.move(M.turn(M.box(0.9, 3, 1.6, 0.35), 0, 0, -0.25), 105, 10.6, 410), [1, 0.25, 0.08], GLOW), P(bx(101, 15, 413, 107, 16.2, 413.1, 0), [0.35, 1, 0.45], GLOW)
    ] });

    // ---- the spider box (temporary power): a ribbed yellow case on rubber feet, a panel with its row of breakers under a flap, the main
    // switch (its button is js/worksite.js's), sockets with their lids on the south side, a carrying bar over it ----
    K.skin({ hide: [[517, 8, 80, 520, 16, 90], [520, 0, 70, 550, 30, 100], [519.5, 20, 76, 520, 24, 80]], parts: [
      P(M.join(bx(520, 2, 70, 550, 29, 100, 2), ...[0, 1, 2].map(i => bx(525 + i * 8, 1.4, 69.4, 529 + i * 8, 29.4, 100.6, 0.6))), YEL),
      P(M.join(...[[522, 72], [548, 72], [522, 98], [548, 98]].map(([x, z]) => cyl(x, z, 3, 0, 3.4)), bx(519.2, 4, 73, 520.6, 27.6, 97, 0.5), pipe([[524, 28.6, 74], [524, 31.6, 74], [524, 31.6, 96], [524, 28.6, 96]], 0.9), pipe([[546, 28.6, 74], [546, 31.6, 74], [546, 31.6, 96], [546, 28.6, 96]], 0.9)), BLK),
      P(M.move(M.turn(M.lathe([[4.6, 0], [4.6, 1.5], [4.1, 2]], { sides: 22 }), 0, 0, -PI / 2), 519.4, 11.6, 85), LITE, METAL),
      P(M.join(...[0, 1, 2, 3, 4].map(i => bx(518.6, 19.4, 75.6 + i * 4, 519.6, 25.4, 78.8 + i * 4, 0.2))), WHITE), P(M.join(...[0, 1, 2, 3, 4].map(i => M.move(M.turn(M.box(1.5, 1.1, 1.6, 0.2), 0, 0, -0.5), 518.3, 23.2, 77.2 + i * 4))), BLK),
      P(M.join(...[0, 1].map(i => M.move(M.turn(M.lathe([[3.4, 0], [3.4, 1.4], [2.8, 1.8]], { sides: 16 }), 0, PI / 2, 0), 529 + i * 11, 14, 100))), BLK), P(M.join(...[0, 1].map(i => M.move(M.turn(M.lathe([[2.4, 0], [2.4, 0.4]], { sides: 14 }), 0, PI / 2, 0), 529 + i * 11, 14, 101.6))), BLUE),
      P(M.move(M.turn(M.turn(M.extrude([[-3, 2.4], [3, 2.4], [0, -2.8]], 0.12), 0, PI / 2, 0), PI / 2, 0, 0), 519, 6.5, 94), [1, 0.85, 0.1]), P(M.join(cylX(518.4, 519.4, 17.6, 85, 0.6)), [0.35, 1, 0.45], GLOW)
    ] });
    // its breakers' lever: up, and down while the lights are out
    const LEVER = M.join(M.move(M.box(1.2, 7, 1.4, 0.3), 0, 3.4, 0), M.move(M.ellipsoid(1.3, 1.3, 1.3), 0, 7.2, 0));
    K.live({ at: [518, 12, 94], r: 8, draw(q) { const a = window.Use && Use.on('breaker') > 0 ? -2.2 : -0.35, s = Math.sin(a), c = Math.cos(a); q(LEVER, M4.basis(R.mat(), 518.8, 12, 94, [c, -s, 0], [s, c, 0], [0, 0, 1]), RED, { gloss: 0.6 }); } });

    // ---- the shop vac: drum, head, casters, and a switch box low on its north side; its hose along the floor, through the wall, to a
    // wide nozzle in the hall. Off, a mote or two drifts in; on, dust streaks in and the hose shakes. ----
    K.skin({ hide: [[338, 6, 110, 374, 50, 146], [344, 50, 116, 368, 58, 140], [342, 0, 114, 346, 6, 118], [366, 0, 114, 370, 6, 118], [342, 0, 138, 346, 6, 142], [366, 0, 138, 370, 6, 142], [352, 10, 108, 360, 18, 110], [322, 0, 124, 338, 1.5, 126]], parts: [
      K.vac(356, 128, 18, 6, 50, 58, [0.13, 0.13, 0.14], RED),
      P(M.join(bx(350, 7.5, 107.6, 362, 18.6, 114, 1), M.move(M.turn(M.lathe([[3.6, 0], [3.6, 2], [3, 2.6]], { sides: 14 }), 0, 0, -PI / 2), 340, 20, 128)), [0.24, 0.24, 0.26]),
      P(M.join(...[0, 1, 2].map(i => bx(345, 28 + i * 2.6, 109.4, 367, 29.4 + i * 2.6, 110.4, 0.1))), YEL)
    ] });
    K.skin({ hide: [[296, 0, 124, 310, 7, 131]], parts: [
      P(M.move(M.turn(M.loft([[-7.4, 5.4, 3, 3], [-5.4, 5.2, 3, 3], [-1.6, 2.7, 2.7, 2.7], [6, 2.5, 2.5, 2.5]], { square: 3.2, around: 18, cap: false }), -PI / 2, 0, 0), 303, 3.4, 127.5), ORANGE),
      P(M.move(M.turn(M.loft([[-7.35, 4.9, 2.5, 2.5], [-5.4, 4.7, 2.5, 2.5], [-1.6, 2.2, 2.2, 2.2]], { square: 3.2, around: 18 }), -PI / 2, 0, 0), 303, 3.4, 127.5), [0.02, 0.02, 0.02])
    ] });
    const HOSE = K.hose(K.curve([[338.4, 20, 128], [333, 19.4, 128.4], [328.6, 12, 128.6], [326, 4.6, 128], [320, 2.7, 127], [314, 3, 127.3], [307, 3.4, 127.5]], 5), 2.5, 0.8), RIMM = M.move(M.turn(M.loft([[-0.5, 5.7, 3.3, 3.3], [0.3, 5.7, 3.3, 3.3]], { square: 3.2, around: 18, cap: false }), -PI / 2, 0, 0), 0, 0, 0);
    K.live({ at: [320, 8, 128], r: 22, draw(q) {
      const j = window.Use && Use.on('vac') > 0 ? 0.35 : 0;
      q(HOSE, M4.basis(R.mat(), Math.sin(time * 61) * j * 0.4, Math.abs(Math.sin(time * 47)) * j, Math.sin(time * 53) * j, [1, 0, 0], [0, 1, 0], [0, 0, 1]), [0.16, 0.16, 0.17], { gloss: 0.3 });
    } });
    K.suction({ name: 'vac', at: [295.6, 3.4, 127.5], d: [-1, 0], rim: RIMM });

    // ---- the compressor: a tank on wheels and a foot, the pump and motor on it, a gauge, a handle; its blue hose to the air jet ----
    K.skin({ hide: [[200, 8, 176, 244, 34, 196], [204, 0, 178, 210, 8, 194], [234, 0, 178, 240, 8, 194], [214, 34, 180, 230, 46, 192]], near: [[236, 0, 196, 237.5, 1.5, 256]], parts: [
      P(M.move(M.scale(M.turn(M.lathe([[0, -22], [6, -21.4], [9.6, -18.6], [10.4, -15], [10.4, 15], [9.6, 18.6], [6, 21.4], [0, 22]], { axis: 'z', sides: 22 }), PI / 2, 0, 0), 1, 1.22, 0.96), 222, 21.4, 186), RED), P(M.join(...[-1, 1].map(s => M.move(M.scale(M.turn(M.lathe([[10.6, -0.5], [10.6, 0.5]], { axis: 'z', sides: 22 }), PI / 2, 0, 0), 1, 1.22, 0.96), 222 + s * 14, 21.4, 186))), [0.5, 0.05, 0.04]),
      P(M.join(...[177.2, 194.8].map(z => M.move(M.turn(M.lathe([[4.6, -1.3], [5, -0.6], [5, 0.6], [4.6, 1.3]], { axis: 'z', sides: 16 }), 0, 0, 0), 207, 5, z)), bx(234, 0, 180, 238, 9, 192, 0.6), bx(217.6, 44, 182.6, 226.4, 46.6, 189.4, 0.5)), BLK), P(M.join(...[175.8, 196.2].map(z => M.move(M.lathe([[2, -0.3], [2, 0.3]], { axis: 'z', sides: 12 }), 207, 5, z))), LITE, METAL),
      P(M.join(cylX(214, 223, 40, 186, 6), ...[0, 1, 2, 3].map(i => cylX(215 + i * 2.1, 216 + i * 2.1, 40, 186, 6.7, 6.7, 0)), bx(223.4, 34, 181, 230.6, 45.6, 191, 0.8)), GREY, METAL), P(M.join(...[0, 1, 2, 3].map(i => bx(223, 36.6 + i * 2.2, 180.4, 231, 37.6 + i * 2.2, 191.6, 0.2))), [0.4, 0.42, 0.44], METAL),
      P(M.join(pipe([[199.6, 28, 179.6], [196, 33, 179.6], [196, 33, 192.4], [199.6, 28, 192.4]], 0.9), pipe([[236, 33, 186], [236, 37.6, 186], [236, 37.6, 192.6]], 0.8)), LITE, METAL),
      P(M.move(M.turn(M.lathe([[2.4, 0], [2.4, 1.2], [2.1, 1.4]], { sides: 16 }), 0, PI / 2, 0), 236, 38.6, 192.4), BLK), P(M.move(M.turn(M.lathe([[1.95, 0], [1.95, 0.1]], { sides: 16 }), 0, PI / 2, 0), 236, 38.6, 193.7), WHITE), P(M.move(M.turn(M.box(0.25, 1.6, 0.1, 0), 0, 0, 0.7), 236.4, 39, 193.9), RED)
    ] });
    K.skin({ hide: [[236, 0, 196, 237.5, 1.5, 256]], parts: [P(pipe(K.curve([[236, 37.6, 193], [237.4, 30, 198], [238, 8, 201], [237, 0.9, 208], [233.6, 0.8, 220], [239, 0.8, 232], [241, 0.8, 244], [236.4, 0.8, 255]], 5), 0.75), [0.10, 0.34, 0.85])] });
    // the air jet: a round brass-rimmed plate with holes in it, an arrow of light up from it, and the air rising
    K.skin({ hide: [[230, 0, 254, 242, 1.5, 266]], parts: [P(turned(236, 0, 260, [[7, 0], [7, 0.7], [6.3, 1.5], [4.9, 1.5]], { sides: 26 }), YEL), P(turned(236, 0, 260, [[4.9, 1.3], [4.9, 1.45], [0, 1.45]], { sides: 22, cap: false }), [0.16, 0.16, 0.17], METAL), P(M.join(turned(236, 1.4, 260, [[1.6, 0], [1.4, 1], [0.9, 1.5]], { sides: 12 }), ...[0, 1, 2, 3, 4, 5].map(i => cyl(236 + Math.cos(i * PI / 3) * 3.3, 260 + Math.sin(i * PI / 3) * 3.3, 0.55, 1.4, 1.9))), BRASS, METAL)] });
    K.live({ at: [236, 14, 260], r: 18, far: 350, draw() { const lit = [0.75, 0.85, 0.95]; for (let i = 0; i < 14; i++) { const u = (time * 1.6 + i * 0.618) % 1, a = i * 2.399, r = 1 + (i % 4) * 0.9 + u * 2.5; R.box(236 + Math.cos(a) * r, 2 + u * 26, 260 + Math.sin(a) * r, 0.07, 1.5 * (1 - u) + 0.2, 0.07, 1, 0, [0.6 * (1 - u) + 0.1, 0.75 * (1 - u) + 0.1, 0.9 * (1 - u) + 0.1], 0, lit); } } });

    // ---- the stepladder, standing and lying: yellow rails, ribbed treads, a red top with its tool holes, spreaders, rubber feet ----
    const s = L.site.ladder;
    if (s) {
      const rail = (x0, z0) => M.join(bx(x0, 1.6, z0, x0 + 3, 186.4, z0 + 0.9, 0.2), bx(x0, 1.6, z0 + 2.1, x0 + 3, 186.4, z0 + 3, 0.2), bx(x0 + 1.05, 1.6, z0, x0 + 1.95, 186.4, z0 + 3, 0)), tread = y => M.join(bx(190.6, y - 0.4, 287.6, 209.4, y + 2.06, 293.4, 0.3), ...[0, 1, 2, 3].map(i => bx(191, y + 2, 288.4 + i * 1.3, 209, y + 2.35, 289 + i * 1.3, 0)));
      const ys = [30, 60, 90, 120, 150];
      K.skin({ boxes: s.up, parts: [P(M.join(rail(188, 288), rail(209, 288)), ORANGE), P(M.join(rail(188, 309), rail(209, 309), ...[40, 100, 156].map(y => bx(191, y, 310, 209, y + 2, 311.4, 0.3))), LITE, METAL), P(M.join(...ys.map(tread), ...[190.4, 209.6].map(x => pipe([[x, 100, 291], [x, 94, 300.5], [x, 100, 310]], 0.6))), LITE, METAL),
        P(M.join(bx(187, 185.6, 287, 213, 190, 313, 1)), RED), P(M.join(cyl(194, 306, 2, 189.8, 190.1), cyl(200, 306, 1.4, 189.8, 190.1), cyl(206, 306, 2, 189.8, 190.1), bx(192, 189.8, 291, 208, 190.08, 299, 0)), BLK), P(M.join(...[[189.5, 289.5], [210.5, 289.5], [189.5, 310.5], [210.5, 310.5]].map(([x, z]) => bx(x - 2.1, 0, z - 2.1, x + 2.1, 3, z + 2.1, 0.5))), BLK)] });
      const lie = z => M.join(bx(15, 0, z, 200, 0.9, z + 3, 0.2), bx(15, 2.1, z, 200, 3, z + 3, 0.2), bx(15, 0.8, z + 1.05, 200, 2.2, z + 1.95, 0)), xs = []; for (let x = 30; x < 180; x += 30) xs.push(x);
      K.skin({ boxes: s.down, parts: [P(M.join(lie(288), lie(309)), ORANGE), P(M.join(...xs.map(x => bx(x - 0.3, 0, 291, x + 2.3, 5.2, 309, 0.3))), LITE, METAL), P(bx(9.6, 0, 287, 14.4, 24, 313, 1), RED), P(M.join(bx(197, 0, 287.6, 201, 3.6, 291.6, 0.5), bx(197, 0, 308.6, 201, 3.6, 312.6, 0.5)), BLK)] });
    }

    // ---- buckets of mud, the work light, the toolbox, the tape measure ----
    const bucket = (x, z, mud) => K.skin({ hide: [[x - 14, 0, z - 14, x + 14, 37, z + 14]].concat(mud ? [[32, 37, 332, 48, 37.5, 348]] : []), parts: [P(turned(x, 0, z, [[12, 0], [12.4, 0.6], [14, 30], [14.6, 30.2], [14.7, 32], [14.1, 32.2], [14.3, 36], [14.9, 36.2], [14.9, 37.2], [13.9, 37.2]], { sides: 26, cap: false }), WHITE), P(turned(x, 0, z, [[14, 36], [0, 36.4]], { sides: 22, cap: false }), mud ? [0.82, 0.82, 0.78] : [0.3, 0.3, 0.3]), P(M.join(pipe(Array.from({ length: 9 }, (_, i) => { const a = PI * i / 8; return [x + Math.cos(a) * 15, 31 - Math.sin(a) * 15, z - 0.6 - Math.sin(a) * 15.2]; }), 0.3), cylX(x - 3, x + 3, 16, z - 15.8, 0.9)), GREY, METAL), P(turned(x, 9, z, [[13.05, 0], [13.9, 15]], { sides: 26, cap: false }), [0.16, 0.42, 0.66])] });
    bucket(40, 340, true); bucket(72, 352, false);
    K.skin({ hide: [[28, 0, 392, 32, 140, 396], [18, 0, 393, 42, 2, 395], [29, 0, 382, 31, 2, 406], [20, 140, 388, 40, 158, 394]], near: [[22, 142, 387.5, 38, 156, 388]], parts: [
      P(M.join(bx(19, 139.6, 388.2, 41, 158.4, 394, 1), pipe([[30, 134, 394], [30, 134, 394.1]], 1.4)), YEL), P(M.join(...[0, 1, 2, 3, 4].map(i => bx(21 + i * 3.8, 141, 394, 22.6 + i * 3.8, 157, 396, 0.2)), cyl(30, 394, 2, 126, 136), bx(27.6, 78, 391.6, 32.4, 83, 396.4, 0.8)), BLK),
      P(M.join(cyl(30, 394, 1.2, 22, 140), cyl(30, 394, 1.7, 14, 82), pipe([[17.6, 143, 392], [17.6, 137, 394], [42.4, 137, 394], [42.4, 143, 392]], 0.7)), YEL, METAL), P(M.join(pipe([[30, 26, 394], [18, 0.9, 394]], 0.9), pipe([[30, 26, 394], [42, 0.9, 394]], 0.9), pipe([[30, 26, 394], [30, 0.9, 382.6]], 0.9), pipe([[30, 26, 394], [30, 0.9, 405.4]], 0.9)), YEL, METAL),
      P(M.join(...[0, 1, 2, 3].map(i => pipe([[21.4, 144 + i * 3.4, 387], [38.6, 144 + i * 3.4, 387]], 0.22)), ...[0, 1, 2].map(i => pipe([[25 + i * 5, 141.6, 387], [25 + i * 5, 156.6, 387]], 0.22))), LITE, METAL)] });
    K.skin({ hide: [[200, 90, 4, 216, 100, 16]], parts: [P(M.join(bx(200, 90, 4, 216, 96.4, 16, 0.6), M.move(M.warp(M.box(16.4, 3.6, 12.4, 0.5), q => { if (q[1] > 0) { q[0] *= 0.9; q[2] *= 0.7; } }), 208, 98.2, 10)), RED), P(M.join(pipe([[203.6, 99.6, 10], [203.6, 102.4, 10], [212.4, 102.4, 10], [212.4, 99.6, 10]], 0.6), bx(207, 94.4, 16, 209, 97.6, 16.5, 0.1)), LITE, METAL)] });
    K.skin({ hide: [[150, 0, 386, 158, 5, 394]], parts: [P(turned(154, 0, 390, [[3.6, 0], [4.2, 0.5], [4.2, 4.4], [3.6, 4.9]], { sides: 18 }), YEL), P(M.join(cyl(154, 390, 2.9, 4.8, 5.05), bx(150, 0, 392.6, 151.4, 2.8, 394.6, 0.2)), BLK), P(bx(138, 0.02, 392.9, 151, 0.16, 394.4, 0), [0.98, 0.9, 0.2]), P(bx(137.6, 0, 392.8, 138.1, 1, 394.5, 0), LITE, METAL)] });
    K.skin({ hide: [[60, 0, 272, 79, 0.8, 273.6]], parts: [P(cylX(61, 76.4, 0.6, 272.8, 0.7, 0.7, 0, 6), RED), P(cylX(76.4, 78.4, 0.6, 272.8, 0.7, 0.25, 0, 6), [0.85, 0.68, 0.45]), P(cylX(78.4, 79.2, 0.6, 272.8, 0.25, 0.05, 0, 6), BLK), P(cylX(59.6, 61, 0.6, 272.8, 0.72, 0.72, 0, 8), LITE, METAL)] });
  };
})();
