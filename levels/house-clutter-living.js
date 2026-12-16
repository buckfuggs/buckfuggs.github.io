// The household things lying about in the living room and the hall, a part of levels/house.js (its header has the recipe). Real
// sizes, in cm: the player is 6 tall, so a broom is a tower, a cord a ridge he steps over, a crumb a rock.
//
//   the hall          the broom stood on its bristles in the north-west corner, the dustpan beside it with the sweepings still in
//                     it; slippers by the bedroom door; a shelf on the south wall (x 410-510, its top at 100): a key bowl, the mail,
//                     a photo, a candle, and a tote bag hung from a rail on its front edge, the bag down to 18 over the floor and its
//                     straps up to the shelf (climb them); the cat's bowls by the mouse hole near the start, kibble spilt round them;
//                     the vacuum cleaner in the north-east corner, its orange cord across to an outlet on the east wall
//   by the front door a boot tray on the west wall (rain boots, sneakers) under a row of coat hooks: an umbrella, a scarf, a long coat
//                     (its hem at 48: from the second boot's top jump at it and climb), a shelf over them (156) with the mail basket,
//                     a hat and the keys. A snake plant under the west window: its leaves climbed to 80, the window sill is a jump.
//   the sofa          a shelf over it on the east wall (top at 102.5, a jump from the sofa's back at 90): books, a radio, a dish of
//                     candy with some fallen out, a photo; a bag of chips open on the middle cushion
//   the floor         an open pizza box between the coffee table and the hearth, two crusts in it, one dropped by it; a bowl of popcorn tipped over by
//                     the sofa's end, a can of soda spilt beside it; magazines by the armchair; a power strip on the front wall with
//                     the lamp's cord and the cable of a phone left charging on the armchair's arm
// Old food (L.food: the small bugs gather there to feed): the sweepings in the dustpan, the cat's kibble, the pizza crusts, the
// popcorn, the candy on the shelf over the sofa.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  // colors, with their pattern and what the cutter makes of them (1 soft, 2 wood, none: it cannot cut it)
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('livingHandle', [0.66, 0.46, 0.24], T.timber, 2); paint('livingBristle', [0.80, 0.64, 0.32], T.timber, 1); paint('livingStock', [0.22, 0.38, 0.60], T.plain);
  paint('livingCap', [0.72, 0.16, 0.12], T.plain); paint('livingPan', [0.86, 0.34, 0.16], T.plain); paint('livingSweep', [0.46, 0.44, 0.40], T.weave);
  paint('livingCrumb', [0.78, 0.60, 0.34], T.plain, 1); paint('livingSlipper', [0.66, 0.36, 0.46], T.weave, 1); paint('livingSlipSole', [0.30, 0.22, 0.18], T.plain, 1);
  paint('livingShelf', [0.88, 0.86, 0.80], T.wood, 2); paint('livingBracket', [0.18, 0.18, 0.20], T.metal); paint('livingKeyBowl', [0.28, 0.46, 0.54], T.plain);
  paint('livingKeys', [0.80, 0.74, 0.56], T.metal); paint('livingMail', [0.92, 0.90, 0.84], T.plain, 1); paint('livingEnvelope', [0.72, 0.58, 0.38], T.plain);
  paint('livingFrame', [0.38, 0.24, 0.13], T.wood, 2); paint('livingPhoto', [0.46, 0.52, 0.58], T.plain); paint('livingCandle', [0.92, 0.88, 0.76], T.plain, 1);
  paint('livingTote', [0.80, 0.74, 0.58], T.weave, 1); paint('livingCatBowl', [0.66, 0.68, 0.70], T.metal); paint('livingCatBowl2', [0.30, 0.50, 0.72], T.plain);
  paint('livingKibble', [0.50, 0.32, 0.17], T.plain, 1); paint('livingWater', [0.42, 0.54, 0.62], T.glass); paint('livingMat', [0.24, 0.36, 0.30], T.plain);
  paint('livingVac', [0.68, 0.14, 0.12], T.plain); paint('livingVacDark', [0.15, 0.15, 0.16], T.plain); paint('livingVacBag', [0.46, 0.50, 0.56], T.weave, 1);
  paint('livingOrange', [0.92, 0.46, 0.12], T.plain); paint('livingCord', [0.10, 0.10, 0.11], T.plain); paint('livingPlug', [0.12, 0.12, 0.12], T.plain);
  paint('livingPlate', [0.90, 0.88, 0.82], T.plain); paint('livingTray', [0.13, 0.13, 0.13], T.plain); paint('livingBoot', [0.88, 0.70, 0.12], T.plain);
  paint('livingBootSole', [0.20, 0.17, 0.14], T.plain); paint('livingSneaker', [0.22, 0.32, 0.56], T.weave, 1); paint('livingSole', [0.90, 0.90, 0.86], T.plain);
  paint('livingCoat', [0.24, 0.26, 0.32], T.weave, 1); paint('livingScarf', [0.68, 0.18, 0.14], T.weave, 1); paint('livingUmbrella', [0.10, 0.12, 0.17], T.plain);
  paint('livingCrook', [0.38, 0.22, 0.11], T.wood); paint('livingBasket', [0.70, 0.56, 0.34], T.uBasket || T.weave, 1); paint('livingHat', [0.32, 0.25, 0.18], T.weave, 1);
  paint('livingPot', [0.72, 0.40, 0.24], T.plain); paint('livingSnake', [0.22, 0.40, 0.18], T.timber, 1); paint('livingSnake2', [0.40, 0.54, 0.22], T.timber, 1);
  paint('livingRadio', [0.84, 0.78, 0.62], T.plain); paint('livingGrille', [0.34, 0.28, 0.22], T.weave); paint('livingDial', [0.95, 0.86, 0.56], T.glass);
  paint('livingKnob', [0.20, 0.16, 0.12], T.plain); paint('livingAntenna', [0.78, 0.78, 0.80], T.metal); paint('livingDish', [0.70, 0.82, 0.78], T.glass);
  paint('livingCandy', [0.86, 0.20, 0.24], T.plain, 1); paint('livingCandy2', [0.95, 0.84, 0.30], T.plain, 1); paint('livingWrapper', [0.82, 0.82, 0.92], T.plain);
  paint('livingPizzaBox', [0.84, 0.76, 0.60], T.plain, 1); paint('livingGrease', [0.60, 0.48, 0.30], T.plain); paint('livingCrust', [0.78, 0.52, 0.22], T.plain, 1);
  paint('livingPopBowl', [0.74, 0.16, 0.14], T.plain); paint('livingPopcorn', [0.96, 0.92, 0.76], T.plain, 1); paint('livingKernel', [0.70, 0.44, 0.16], T.plain);
  paint('livingCan', [0.72, 0.10, 0.10], T.metal); paint('livingCanEnd', [0.80, 0.80, 0.82], T.metal); paint('livingSoda', [0.22, 0.11, 0.05], T.glass);
  paint('livingChipBag', [0.92, 0.62, 0.12], T.plain); paint('livingChip', [0.92, 0.78, 0.40], T.plain); paint('livingMagazine', [0.86, 0.84, 0.80], T.plain, 1);
  paint('livingCover', [0.30, 0.52, 0.66], T.plain); paint('livingCover2', [0.80, 0.36, 0.30], T.plain); paint('livingStrip', [0.92, 0.92, 0.90], T.plain);
  paint('livingSwitch', [0.95, 0.22, 0.12], T.glow); paint('livingSocket', [0.22, 0.22, 0.22], T.plain); paint('livingPhone', [0.08, 0.08, 0.09], T.plain);
  paint('livingScreen', [0.16, 0.24, 0.38], T.glow);
  // what clatters when he walks into it fast or lands on it (js/clutter-noise.js): colour name, sound
  Object.assign(L.NOISE || (L.NOISE = {}), {
    livingPan: 'clank', livingTray: 'clank', livingCan: 'clank', livingKeyBowl: 'rattle', livingCatBowl: 'rattle', livingKibble: 'rattle', livingDish: 'rattle', livingPopBowl: 'rattle', livingPot: 'rattle',
    livingPizzaBox: 'crinkle', livingChipBag: 'crinkle', livingMagazine: 'crinkle', livingMail: 'crinkle'
  });
  // a round thing standing up: a plus of three boxes, none overlapping, r its radius (the arms reach in to 0.6 r)
  const round = (cx, cz, r, y0, y1, mat, color) => {
    const a = r * 0.6;
    box(cx - r, y0, cz - a, cx + r, y1, cz + a, mat, color); box(cx - a, y0, cz + a, cx + a, y1, cz + r, mat, color); box(cx - a, y0, cz - r, cx + a, y1, cz - a, mat, color);
  };
  // a round thing lying along x from x0 to x1: the same plus across y and z, its centre at (cy, cz)
  const lying = (x0, x1, cy, cz, r, mat, color) => {
    const a = r * 0.6;
    box(x0, cy - a, cz - r, x1, cy + a, cz + r, mat, color); box(x0, cy + a, cz - a, x1, cy + r, cz + a, mat, color); box(x0, cy - r, cz - a, x1, cy - a, cz + a, mat, color);
  };
  // small lumps on a surface: [x, z, size] each, y the surface
  const lumps = (list, y, mat, color) => { for (const [x, z, s] of list) box(x, y, z, x + s, y + s * 0.8, z + s * 0.9, mat, color); };
  L.food = L.food || [];
  const food = (x, y, z, zone, what, kinds) => L.food.push(kinds ? { x, y, z, zone, what, kinds } : { x, y, z, zone, what });

  // ================= the hall =================
  // the broom, stood on its bristles in the north-west corner
  box(2, 0, 228, 32, 5, 236.5, 'W', 'livingBristle'); box(3.5, 5, 228.6, 30.5, 11, 235.9, 'W', 'livingBristle');
  box(2.5, 11, 228.2, 31.5, 16, 236.2, 'W', 'livingStock');
  box(15.5, 16, 230.5, 18.5, 138, 233.5, 'W', 'livingHandle'); box(15.2, 138, 230.2, 18.8, 142, 233.8, 'S', 'livingCap');
  // the dustpan beside it, its mouth to the hall, its handle up against the wall, the sweepings still in it
  box(38, 0, 230, 66, 8, 232.5, 'S', 'livingPan'); box(49, 8, 228.5, 55, 24, 230.5, 'S', 'livingPan');              // its back and its handle
  box(38, 0, 232.5, 66, 0.4, 258, 'S', 'livingPan');
  for (const x of [38, 64.6]) { box(x, 0.4, 232.5, x + 1.4, 6, 242, 'S', 'livingPan'); box(x, 0.4, 242, x + 1.4, 3, 250, 'S', 'livingPan'); }      // its sides, sloping to the lip
  box(41, 0.4, 236, 63, 0.9, 252, 'D', 'livingSweep');
  lumps([[44, 240, 2], [51, 246, 1.6], [47.5, 243, 2.4], [58, 249, 1.8]], 0.4, 'W', 'livingCrumb');
  food(52, 0.4, 245, 'Hall', 'sweepings in the dustpan', ['roach', 'ant', 'silverfish']);
  // slippers by the bedroom door
  for (const [x, z] of [[249, 230], [261, 233]]) { box(x, 0, z, x + 9, 1.2, z + 24, 'W', 'livingSlipSole'); box(x + 0.6, 1.2, z + 11, x + 8.4, 5.5, z + 23, 'W', 'livingSlipper'); }
  // a shelf on the south wall: a key bowl, the mail, a photo, a candle; a tote bag hung from a rail on its front edge
  box(410, 97.5, 279, 510, 100, 293, 'W', 'livingShelf');
  for (const x of [420, 498]) box(x, 87, 284, x + 2, 97.5, 293, 'S', 'livingBracket');
  round(424, 286, 5, 100, 103.5, 'S', 'livingKeyBowl'); box(421, 103.5, 284, 427, 104.2, 288, 'D', 'livingKeys');
  box(436, 100, 281.5, 458, 102.4, 291.5, 'W', 'livingMail'); box(437.5, 102.4, 282.5, 456, 102.55, 290, 'D', 'livingEnvelope');
  box(466, 100, 290, 482, 114, 292.5, 'W', 'livingFrame'); box(467.5, 101.5, 289.8, 480.5, 112.5, 290, 'D', 'livingPhoto');
  box(490, 100, 283, 496, 110, 289, 'W', 'livingCandle');
  box(452, 18, 275, 474, 60, 280, 'W', 'livingTote');
  for (const x of [456, 467.5]) box(x, 60, 276.5, x + 2.5, 99.5, 278.5, 'W', 'livingTote');
  box(455, 99.5, 276.5, 471, 101.5, 279, 'S', 'livingBracket');
  // the cat's bowls on a mat by the mouse hole, kibble spilt round them
  box(560, 0, 276, 606, 0.12, 292.5, 'D', 'livingMat');
  round(572, 284.5, 6.5, 0, 4.5, 'S', 'livingCatBowl'); box(567, 4.5, 280.6, 577, 5.3, 288.4, 'D', 'livingKibble');
  round(594, 284.5, 6.5, 0, 4.5, 'S', 'livingCatBowl2'); box(589, 4.5, 281, 599, 4.55, 288, 'D', 'livingWater');
  lumps([[558.5, 281, 1.3], [562.5, 286.5, 1.2], [555.5, 284.5, 1.4], [580.5, 278.5, 1.2]], 0, 'W', 'livingKibble');
  food(562, 0, 284, 'Hall', 'cat food');
  // the vacuum cleaner in the north-east corner, its orange cord across the floor to the outlet on the east wall
  box(902, 0, 232, 936, 8, 264, 'S', 'livingVacDark'); box(908, 8, 232, 930, 30, 252, 'S', 'livingVac');
  box(910, 30, 233, 928, 98, 249, 'W', 'livingVacBag'); box(912, 98, 236, 926, 104, 246, 'S', 'livingVac');
  box(917.5, 104, 239.5, 920.5, 124, 242.5, 'S', 'livingVacDark'); box(913, 124, 238, 925, 128, 244, 'S', 'livingVacDark');
  box(936, 0, 248, 951, 1, 249, 'S', 'livingOrange'); box(950, 0, 249, 951, 1, 285, 'S', 'livingOrange'); box(950, 0, 285, 958.6, 1, 286, 'S', 'livingOrange');
  box(958.6, 0, 285, 959.6, 30, 286, 'D', 'livingOrange'); box(956.6, 30, 283, 959.6, 35.5, 288, 'S', 'livingOrange');
  box(959.7, 26, 281.5, 960, 40, 289.5, 'D', 'livingPlate');

  // ================= by the front door =================
  // a boot tray on the west wall: rain boots, sneakers
  box(2, 0, 572, 30, 0.6, 636, 'S', 'livingTray');
  box(2, 0.6, 572, 30, 2, 573.4, 'S', 'livingTray'); box(2, 0.6, 634.6, 30, 2, 636, 'S', 'livingTray');
  box(2, 0.6, 573.4, 3.4, 2, 634.6, 'S', 'livingTray'); box(28.6, 0.6, 573.4, 30, 2, 634.6, 'S', 'livingTray');
  for (const z of [576, 590]) { box(3.5, 0.6, z, 28.5, 2.6, z + 11, 'W', 'livingBootSole'); box(4, 2.6, z + 0.5, 27, 9, z + 10.5, 'W', 'livingBoot'); box(4, 9, z + 0.5, 15, 36, z + 10.5, 'W', 'livingBoot'); }
  for (const z of [606, 621]) { box(4, 0.6, z, 28.5, 2.2, z + 9.5, 'W', 'livingSole'); box(5, 2.2, z + 0.5, 27, 6.5, z + 9, 'W', 'livingSneaker'); box(5, 6.5, z + 1, 12, 9, z + 8.5, 'W', 'livingSneaker'); }
  // the coat hooks over it: an umbrella, a scarf, a long coat
  box(0, 138, 572, 2.5, 150, 634, 'W', 'walnut');
  for (const z of [579, 596, 615]) box(2.5, 141, z, 7, 146, z + 2, 'S', 'brass');
  box(3, 146, 579, 8.5, 148, 581, 'S', 'livingCrook'); box(7, 128, 579.25, 8.5, 146, 580.75, 'S', 'livingCrook');
  box(4.5, 76, 576.5, 11, 128, 583.5, 'S', 'livingUmbrella'); box(7, 68, 579.25, 8.5, 76, 580.75, 'S', 'livingUmbrella');
  box(2.5, 146, 593, 9, 147.5, 601, 'W', 'livingScarf'); box(7, 64, 593.5, 9, 146, 600.5, 'W', 'livingScarf');
  box(0.5, 48, 602, 13, 134, 630, 'W', 'livingCoat'); box(2.5, 134, 606, 11, 141, 626, 'W', 'livingCoat');
  // and a shelf over them: the mail basket, a hat, the keys
  box(0, 156, 570, 22, 158.5, 636, 'W', 'walnut');
  for (const z of [584, 624]) box(0, 150, z, 14, 156, z + 2, 'W', 'walnut');
  box(3, 158.5, 574, 19, 167, 594, 'W', 'livingBasket'); box(4.5, 167, 576, 17.5, 171, 592, 'D', 'livingMail');
  box(2, 158.5, 603, 20, 159.5, 621, 'W', 'livingHat'); box(5, 159.5, 606, 17, 166.5, 618, 'W', 'livingHat');
  box(10, 158.5, 626, 14, 158.8, 631, 'D', 'livingKeys');
  // a snake plant under the west window
  round(18, 518, 11, 0, 22, 'S', 'livingPot'); box(8, 22, 512, 28, 22.3, 524, 'D', 'soil');
  for (const [x0, z0, x1, z1, top, c] of [[15, 511, 17, 520, 80, 'livingSnake'], [9, 521, 15, 523, 66, 'livingSnake2'], [19, 513, 21, 524, 72, 'livingSnake'],
    [12, 525, 18, 527, 54, 'livingSnake2'], [23, 516, 27, 518, 60, 'livingSnake']]) box(x0, 22, z0, x1, top, z1, 'W', c);

  // ================= the sofa =================
  // a shelf over it on the east wall: books, a radio, a dish of candy, a photo
  box(455, 100, 404, 473, 102.5, 536, 'W', 'livingShelf');
  for (const z of [414, 524]) box(462, 92, z, 473, 100, z + 2, 'S', 'livingBracket');
  let z = 407;
  for (const [t, h, c] of [[3, 22, [0.55, 0.12, 0.10]], [2.5, 25, [0.16, 0.24, 0.45]], [4, 20, [0.18, 0.36, 0.22]], [3, 23, [0.70, 0.58, 0.36]], [2.5, 19, [0.42, 0.18, 0.36]], [3.5, 24, [0.80, 0.76, 0.66]]]) {
    box(458, 102.5, z, 471, 102.5 + h, z + t, 'W', c).cut = 1; z += t + 0.2;
  }
  box(459, 102.5, 427, 470, 115, 428.5, 'S', 'livingBracket');                                                          // a bookend
  box(460, 102.5, 436, 472, 115, 462, 'S', 'livingRadio'); box(459.8, 104.5, 438, 460, 113, 449, 'D', 'livingGrille'); box(459.8, 107, 451, 460, 113, 459, 'D', 'livingDial');
  box(458.5, 103.5, 453, 460, 106.5, 456, 'S', 'livingKnob'); box(469.5, 115, 459.5, 470.5, 142, 460.5, 'S', 'livingAntenna');
  box(471, 102.5, 404, 472, 103.3, 436, 'D', 'livingCord'); box(471, 0, 403, 472, 103.3, 404, 'D', 'livingCord');      // its cord, along the shelf and down behind the sofa
  round(465, 519, 6, 102.5, 106.5, 'S', 'livingDish');
  lumps([[462, 515, 2], [465.5, 519.5, 1.8]], 106.5, 'W', 'livingCandy2');
  lumps([[461, 486, 2], [467, 491, 1.8]], 102.5, 'W', 'livingCandy'); box(459, 102.5, 494, 464, 102.6, 498, 'D', 'livingWrapper');
  food(465, 102.5, 489, 'Living room', 'candy dish', ['ant', 'fly']);
  box(470, 102.5, 527, 472.5, 118, 535, 'W', 'livingFrame'); box(469.8, 104, 528.5, 470, 116.5, 533.5, 'D', 'livingPhoto');
  // a bag of chips open on the middle cushion
  box(404, 46, 458, 426, 49.5, 480, 'S', 'livingChipBag'); box(426, 46, 459, 429, 48, 479, 'S', 'livingChipBag');
  for (const [x, z] of [[398, 462], [394, 470], [400, 475], [396, 456]]) box(x, 46, z, x + 3.5, 46.4, z + 2.5, 'D', 'livingChip');

  // ================= the floor =================
  // an open pizza box, its lid folded back flat, two crusts left in it
  box(262, 0, 518, 298, 0.4, 554, 'W', 'livingPizzaBox');
  box(262, 0.4, 518, 298, 4, 519, 'W', 'livingPizzaBox'); box(262, 0.4, 553, 298, 4, 554, 'W', 'livingPizzaBox');
  box(262, 0.4, 519, 263, 4, 553, 'W', 'livingPizzaBox'); box(297, 0.4, 519, 298, 4, 553, 'W', 'livingPizzaBox');
  box(226, 0, 518, 262, 0.4, 554, 'D', 'livingPizzaBox'); box(237, 0.4, 529, 251, 0.45, 543, 'D', 'livingGrease');
  box(265, 0.4, 521, 295, 0.45, 551, 'D', 'livingGrease');
  for (const c of [[266, 527, 269, 537], [268, 522, 274, 527], [274, 520.5, 282, 523.5], [284, 547.5, 292, 550.5], [292, 541, 295.5, 548], [293, 533, 296, 541]]) box(c[0], 0.4, c[1], c[2], 2.8, c[3], 'W', 'livingCrust');
  box(282, 0.4, 539, 283.5, 0.9, 540.5, 'D', 'livingCrust');
  box(301, 0, 540, 311, 2.4, 543, 'W', 'livingCrust'); box(311, 0, 542.5, 315, 2.4, 548, 'W', 'livingCrust');     // and one dropped outside it
  food(280, 0.4, 536, 'Living room', 'pizza crusts');
  // a bowl of popcorn tipped over by the sofa's end, its mouth to the west, the popcorn spilt out of it
  lying(358, 364, 12, 531, 12, 'S', 'livingPopBowl');
  box(364, 5, 524, 370, 19, 538, 'S', 'livingPopBowl'); box(370, 7, 526, 372, 17, 536, 'S', 'livingPopBowl');
  box(357.8, 6, 520.5, 358, 18, 541.5, 'D', 'livingPopcorn');
  lumps([[352, 525, 2.4], [348.5, 531, 2.6], [354, 536, 2.2], [344, 527.5, 2.4], [340.5, 534, 2], [346, 539, 2.2]], 0, 'W', 'livingPopcorn');
  box(349, 2.08, 531.4, 350.8, 3.5, 533, 'W', 'livingPopcorn');
  box(337, 0, 529, 338.2, 0.9, 530.2, 'D', 'livingPopcorn'); box(350.5, 0, 543, 351.1, 0.5, 543.6, 'D', 'livingKernel');
  food(348, 0, 532, 'Living room', 'spilt popcorn');
  // a can of soda on its side, spilt
  lying(368, 380, 3.3, 553.3, 3.3, 'S', 'livingCan'); box(367.8, 1.5, 551.5, 368, 5.1, 555.1, 'D', 'livingCanEnd');
  box(355, 0, 549, 367.8, 0.08, 560, 'D', 'livingSoda');
  // magazines by the armchair
  box(289, 0, 585, 310, 1.8, 603, 'W', 'livingMagazine'); box(288, 1.8, 586.5, 308, 1.9, 605, 'D', 'livingCover');
  box(290, 0, 608, 316, 0.1, 626, 'D', 'livingMagazine'); box(292, 0.1, 610, 302, 0.12, 624, 'D', 'livingCover2');
  // a power strip on the front wall, plugged in over it; the lamp's cord to it, and the cable of a phone left charging on the armchair's arm
  box(296, 0, 633.5, 326, 3.5, 638.5, 'S', 'livingStrip'); box(300, 3.5, 634.8, 314, 3.55, 637.2, 'D', 'livingSocket'); box(297, 3.5, 635, 299.5, 3.7, 637, 'D', 'livingSwitch');
  box(316, 3.5, 634, 320.5, 6.5, 638, 'S', 'livingPlug'); box(321.5, 3.5, 634.2, 325, 6, 637.8, 'S', 'livingStrip');
  box(299, 0, 638.6, 300, 30.5, 639.6, 'D', 'livingStrip'); box(297.5, 30.5, 637, 301.5, 35.5, 639.7, 'S', 'livingStrip'); box(296, 28, 639.7, 303, 40, 640, 'D', 'livingPlate');
  box(318.5, 0, 578, 319.5, 1, 633.5, 'S', 'livingCord');
  box(338.5, 58, 592, 345.5, 58.9, 607, 'S', 'livingPhone'); box(339.2, 58.9, 593, 344.8, 58.95, 606, 'D', 'livingScreen');
  box(335.2, 58, 607, 342.5, 58.5, 608, 'D', 'livingStrip'); box(335.2, 1, 607, 336, 58, 608, 'D', 'livingStrip');
  box(323, 0, 607, 336, 1, 608, 'S', 'livingStrip'); box(323, 0, 608, 324, 1, 633.5, 'S', 'livingStrip');
})();
