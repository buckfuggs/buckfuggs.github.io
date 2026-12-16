// Tiny Bug Hunter — levels/house-clutter-bathroom.js: the household things lying about the bathroom (x 407-629, z 0-213), a part of
// levels/house.js (its header has the recipe; levels/house-bathroom.js has the furniture). Real sizes, in cm.
//
//   the shelves      a white open shelf unit on the west wall between the scale and the toilet (x 407-427, z 88-114, top at 61.5):
//                    toilet rolls on the bottom shelf (4.5), folded towels on the middle one (32.5), a jar of cotton balls and a
//                    fern on top. Its sides are wood: climb them.
//   the wall shelf   a board on two brackets over the roll and the brush, x 407-423, z 170-213, its top at 83: a hop south from the
//                    tank's lid. Hand lotion, a candle in a jar, and a saucer with a soggy cookie on it (food).
//   by the toilet    a plunger (its handle a pole to 52), a wastebasket full of tissues (20 high, slick; from the toilet's lid you
//                    can drop in and jump out), a chocolate bar on its torn wrapper by it (food), a spare roll that fell and
//                    unrolled, a magazine in the corner.
//   the middle       a cup of juice on its side and the puddle round it (food); a pair of slippers on the bath mat.
//   by the vanity    a hair dryer on the top, its cord down the front and across the tiles to the plug (1 high: step over it);
//                    a bath towel dropped in a heap by the towel rail (steps of 2: walk up it).
//   the north side   gummy bears spilled from their bag by the hamper (food), a sock, a bar of soap that shot out of the tub, two
//                    cotton swabs by the shelves.
// L.food: the four foods above, where the small bugs gather (the cookie draws silverfish too).
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  const soft = (x0, y0, z0, x1, y1, z1, rgb) => { const b = box(x0, y0, z0, x1, y1, z1, 'W', rgb); b.cut = 1; return b; };      // a color of its own, cut as soft
  // faces the player can touch stay on whole or half centimetres (see levels/house-utility.js)
  const half = v => Math.round(v * 2) / 2;
  // a round thing standing up, stepped: n slabs side by side along x, each as deep as the circle is there (none overlaps another)
  const drum = (cx, cz, r, y0, y1, n, mat, color) => {
    for (let i = 0; i < n; i++) {
      const a = half(cx - r + 2 * r * i / n), b = half(cx - r + 2 * r * (i + 1) / n), m = (a + b) / 2 - cx, h = half(Math.sqrt(Math.max(r * r - m * m, 0)));
      if (b > a && h > 0) box(a, y0, cz - h, b, y1, cz + h, mat, color);
    }
  };
  // a round thing lying on y0, its axis along x (from a0 to a1, centred on z = c) or along z (centred on x = c): n slabs side by side
  // across it, each as tall as the circle is there
  const log = (axis, a0, a1, c, y0, r, n, mat, color) => {
    for (let i = 0; i < n; i++) {
      const a = half(c - r + 2 * r * i / n), b = half(c - r + 2 * r * (i + 1) / n), m = (a + b) / 2 - c, h = half(Math.sqrt(Math.max(r * r - m * m, 0)));
      if (b > a && h > 0) { if (axis === 'x') box(a0, y0 + r - h, a, a1, y0 + r + h, b, mat, color); else box(a, y0 + r - h, a0, b, y0 + r + h, a1, mat, color); }
    }
  };
  paint('bathroomShelf', [0.92, 0.91, 0.87], T.wood, 2); paint('bathroomBracket', [0.34, 0.34, 0.36], T.metal);
  paint('bathroomPaper', [0.96, 0.96, 0.93], 0, 1); paint('bathroomCore', [0.56, 0.44, 0.30]);
  paint('bathroomTowelA', [0.46, 0.70, 0.66], T.bathTowel, 1); paint('bathroomTowelB', [0.92, 0.88, 0.80], T.bathTowel, 1); paint('bathroomTowelC', [0.94, 0.70, 0.56], T.bathTowel, 1);
  paint('bathroomJar', [0.94, 0.95, 0.96], T.glass); paint('bathroomLid', [0.80, 0.82, 0.84], T.metal);
  paint('bathroomPot', [0.72, 0.38, 0.24]); paint('bathroomSoil', [0.22, 0.15, 0.10]); paint('bathroomLeaf', [0.26, 0.52, 0.24]); paint('bathroomLeafB', [0.40, 0.64, 0.30]);
  paint('bathroomLotion', [0.80, 0.72, 0.90]); paint('bathroomPump', [0.95, 0.95, 0.93]);
  paint('bathroomCandle', [0.94, 0.86, 0.70], T.glass); paint('bathroomWick', [0.10, 0.08, 0.06]);
  paint('bathroomSaucer', [0.95, 0.95, 0.93]); paint('bathroomCookie', [0.62, 0.44, 0.24], T.weave, 1); paint('bathroomChips', [0.26, 0.14, 0.08]); paint('bathroomCrumbs', [0.70, 0.52, 0.30]);
  paint('bathroomRubber', [0.50, 0.10, 0.10]); paint('bathroomHandle', [0.72, 0.54, 0.32], T.wood, 2);
  paint('bathroomBin', [0.74, 0.84, 0.76]); paint('bathroomTissue', [0.97, 0.97, 0.96], T.weave, 1);
  paint('bathroomWrapper', [0.72, 0.12, 0.14]); paint('bathroomFoil', [0.82, 0.82, 0.84], T.metal); paint('bathroomChocolate', [0.36, 0.20, 0.12], 0, 1);
  paint('bathroomCup', [0.94, 0.46, 0.18]); paint('bathroomCupIn', [0.40, 0.18, 0.08]); paint('bathroomJuice', [0.90, 0.58, 0.12]);
  paint('bathroomBag', [0.88, 0.30, 0.52]);
  paint('bathroomDryer', [0.26, 0.26, 0.30]); paint('bathroomGrille', [0.56, 0.57, 0.60], T.metal); paint('bathroomCord', [0.09, 0.09, 0.10]); paint('bathroomPlug', [0.14, 0.14, 0.15]);
  paint('bathroomSlipper', [0.92, 0.62, 0.72], T.weave, 1); paint('bathroomSole', [0.60, 0.54, 0.48], 0, 1);
  paint('bathroomSoap', [0.78, 0.68, 0.88]); paint('bathroomSock', [0.40, 0.42, 0.52], T.weave, 1);
  paint('bathroomSwab', [0.98, 0.98, 0.96], T.weave, 1); paint('bathroomStick', [0.86, 0.88, 0.94]);
  paint('bathroomMagazine', [0.86, 0.84, 0.78]); paint('bathroomPhoto', [0.30, 0.48, 0.66]); paint('bathroomTitle', [0.82, 0.18, 0.16]);
  // what clatters when he walks into it fast or lands on it (js/clutter-noise.js): colour name, sound
  Object.assign(L.NOISE || (L.NOISE = {}), {
    bathroomLid: 'clank', bathroomJar: 'rattle', bathroomSaucer: 'rattle', bathroomCup: 'rattle', bathroomBag: 'crinkle'
  });
  L.food = L.food || [];
  const food = (x, y, z, what, kinds) => L.food.push(Object.assign({ x, y, z, zone: 'Bathroom', what }, kinds ? { kinds } : {}));

  // ================= the shelf unit on the west wall, between the scale and the toilet =================
  box(407, 0, 88.5, 427, 60, 90, 'W', 'bathroomShelf'); box(407, 0, 112, 427, 60, 113.5, 'W', 'bathroomShelf');      // its sides
  box(407, 3, 90, 427, 4.5, 112, 'W', 'bathroomShelf'); box(407, 31, 90, 427, 32.5, 112, 'W', 'bathroomShelf');      // the bottom and middle shelves
  box(407, 60, 88, 427.5, 61.5, 114, 'W', 'bathroomShelf');                                                           // the top
  for (const z of [95.5, 106.5]) { drum(416, z, 5, 4.5, 14.5, 3, 'W', 'bathroomPaper'); box(414.5, 14.5, z - 1.5, 417.5, 14.6, z + 1.5, 'D', 'bathroomCore'); }   // two rolls
  box(408.5, 32.5, 91.5, 425, 36.5, 110.5, 'W', 'bathroomTowelA'); box(409, 36.5, 92, 424.5, 40.5, 110, 'W', 'bathroomTowelB');       // folded towels
  drum(412.5, 93.5, 3.5, 61.5, 70, 3, 'S', 'bathroomJar'); box(410, 70, 91, 415, 71.5, 96, 'S', 'bathroomLid');      // a jar of cotton balls
  drum(419.5, 106, 4, 61.5, 68, 3, 'S', 'bathroomPot'); box(416.5, 68, 103, 422.5, 68.1, 109, 'D', 'bathroomSoil');  // a fern in a pot
  box(415, 68.1, 104.5, 424, 74, 107.5, 'D', 'bathroomLeaf'); box(418, 68.2, 101, 421, 76, 111, 'D', 'bathroomLeafB');

  // ================= the wall shelf over the roll and the brush =================
  box(407, 81.5, 170, 423, 83, 213, 'W', 'bathroomShelf');
  for (const z of [173, 208.5]) {                                                                  // its two brackets
    box(407, 71, z, 408.5, 81.5, z + 1.5, 'S', 'bathroomBracket'); box(408.5, 80, z, 419, 81.5, z + 1.5, 'S', 'bathroomBracket');
    box(408.5, 76, z, 412, 80, z + 1.5, 'S', 'bathroomBracket');
  }
  box(409, 83, 171, 415, 96, 176, 'S', 'bathroomLotion'); box(410.5, 96, 172.5, 413.5, 99, 174.5, 'S', 'bathroomPump'); box(413.5, 97.5, 173, 417, 99, 174, 'S', 'bathroomPump');   // hand lotion
  drum(414, 209.5, 3, 83, 90, 3, 'S', 'bathroomCandle'); box(413.75, 90, 209.25, 414.25, 91, 209.75, 'D', 'bathroomWick');                // a candle in a jar
  drum(415, 191, 4.5, 83, 83.5, 3, 'S', 'bathroomSaucer'); drum(415.5, 190.5, 3, 83.5, 84.5, 3, 'W', 'bathroomCookie');                    // a saucer, a soggy cookie on it
  box(414, 84.5, 189.5, 416.5, 84.55, 191.5, 'D', 'bathroomChips'); box(411.5, 83, 196.5, 414, 83.05, 198.5, 'D', 'bathroomCrumbs');
  food(415, 83, 191, 'soggy cookie', ['silverfish', 'roach', 'ant']);

  // ================= by the toilet =================
  drum(459, 167.5, 6.5, 0, 4.5, 3, 'W', 'bathroomRubber'); drum(459, 167.5, 4.5, 4.5, 7.5, 3, 'W', 'bathroomRubber');   // the plunger: its cup,
  box(457.5, 7.5, 166.5, 460, 52, 169, 'W', 'bathroomHandle');                                                          // and its handle
  // the wastebasket, full of tissues; one missed it
  box(476, 0, 127, 492, 20, 128, 'S', 'bathroomBin'); box(476, 0, 142, 492, 20, 143, 'S', 'bathroomBin');
  box(476, 0, 128, 477, 20, 142, 'S', 'bathroomBin'); box(491, 0, 128, 492, 20, 142, 'S', 'bathroomBin');
  box(477, 0, 128, 491, 11, 142, 'W', 'bathroomTissue');
  box(478, 11, 129, 484, 14, 135, 'W', 'bathroomTissue'); box(485, 11, 129.5, 490, 13.5, 134.5, 'W', 'bathroomTissue'); box(480, 11, 136.5, 488, 15.5, 141, 'W', 'bathroomTissue');
  box(493, 0, 130, 498, 2, 135, 'W', 'bathroomTissue'); box(494, 2, 131, 497, 3, 134, 'W', 'bathroomTissue');
  // a chocolate bar on its torn wrapper, broken
  box(477, 0, 147.5, 491, 0.1, 153.5, 'D', 'bathroomWrapper'); box(479, 0.1, 148.5, 488, 0.2, 152.5, 'D', 'bathroomFoil');
  box(480.5, 0, 149, 486, 1.5, 152, 'W', 'bathroomChocolate'); box(487.5, 0, 149.5, 489.5, 1, 151.5, 'W', 'bathroomChocolate');
  box(491.5, 0, 153.5, 493, 0.3, 155, 'D', 'bathroomChocolate');
  food(484, 0, 150.5, 'chocolate bar');
  // a spare roll that fell and rolled, unrolling as it went
  log('z', 165, 175, 494, 0, 5, 3, 'W', 'bathroomPaper'); box(492.5, 3.5, 164.9, 495.5, 6.5, 165, 'D', 'bathroomCore'); box(492.5, 3.5, 175, 495.5, 6.5, 175.1, 'D', 'bathroomCore');
  box(466, 0, 166, 489, 0.1, 174, 'D', 'bathroomPaper');
  box(421, 0, 185, 437, 0.2, 207, 'D', 'bathroomMagazine'); box(423, 0.2, 187, 435, 0.25, 199, 'D', 'bathroomPhoto'); box(423, 0.2, 201, 435, 0.25, 204, 'D', 'bathroomTitle');   // a magazine

  // ================= the middle of the floor =================
  // a cup of juice on its side, the puddle round its mouth
  log('x', 515, 522, 140, 0, 4, 3, 'S', 'bathroomCup'); log('x', 522, 526, 140, 0.5, 3.5, 3, 'S', 'bathroomCup');     // a tumbler, narrower at its bottom
  box(514.9, 1.5, 137.5, 515, 6.5, 142.5, 'D', 'bathroomCupIn');
  box(503, 0, 141, 515, 0.05, 152, 'D', 'bathroomJuice'); box(498, 0, 144, 503, 0.05, 155, 'D', 'bathroomJuice'); box(506, 0, 152, 512, 0.05, 157, 'D', 'bathroomJuice');
  box(519, 0, 147, 521, 0.05, 149, 'D', 'bathroomJuice');
  food(508, 0, 148, 'spilled juice');
  // slippers on the bath mat, their toes to the tub
  for (const [x, z] of [[538, 98], [550, 96]]) {
    box(x, 1, z, x + 9, 2, z + 23, 'W', 'bathroomSole'); box(x + 0.5, 2, z + 0.5, x + 8.5, 5.5, z + 11, 'W', 'bathroomSlipper');
    box(x + 2.5, 5.5, z + 2, x + 6.5, 7.5, z + 5, 'W', 'bathroomSlipper');
  }

  // ================= by the vanity =================
  // a hair dryer on the top, clear of the heart; its cord over the front edge and across the tiles to the plug
  log('x', 594, 610, 144, 87, 3.5, 3, 'S', 'bathroomDryer'); box(589, 88.5, 142, 594, 92.5, 146, 'S', 'bathroomDryer');
  box(610, 88, 141, 611.5, 93, 147, 'S', 'bathroomGrille'); box(602, 87, 147.5, 606, 91, 156.5, 'S', 'bathroomDryer'); box(603, 91, 149, 605, 91.1, 151.5, 'D', 'bathroomPump');
  box(573, 87, 156.5, 604, 88, 157.5, 'S', 'bathroomCord'); box(572, 0, 156.5, 573, 88, 157.5, 'S', 'bathroomCord');
  box(548, 0, 156.5, 572, 1, 157.5, 'S', 'bathroomCord'); box(548, 0, 157.5, 549, 1, 169, 'S', 'bathroomCord'); box(549, 0, 168, 560, 1, 169, 'S', 'bathroomCord');
  box(560, 0, 166.5, 564, 1.5, 170.5, 'S', 'bathroomPlug'); box(564, 0.5, 167.5, 565.5, 0.8, 168, 'D', 'bathroomLid'); box(564, 0.5, 169, 565.5, 0.8, 169.5, 'D', 'bathroomLid');
  // a bath towel dropped in a heap by the rail
  box(576, 0, 97, 605, 2, 129, 'W', 'bathroomTowelC'); box(577.5, 2, 101, 598, 4, 127.5, 'W', 'bathroomTowelC');
  box(583, 4, 103.5, 596, 6.5, 114, 'W', 'bathroomTowelC'); box(587, 4, 118, 594, 5.5, 125, 'W', 'bathroomTowelC');
  box(599, 2, 104, 604, 3.5, 114, 'W', 'bathroomTowelC'); box(586, 0, 129, 598, 1.5, 135, 'W', 'bathroomTowelC');

  // ================= the north side, by the hamper and the tub's end =================
  // gummy bears spilled from their bag
  box(448, 0, 58, 457, 1, 66, 'S', 'bathroomBag'); box(457, 0, 59, 459, 0.1, 65, 'D', 'bathroomBag');
  for (const [x, z, rgb, along] of [[459.5, 61, [0.86, 0.14, 0.14]], [461, 65.5, [0.30, 0.70, 0.20], 1], [456.5, 68.5, [0.96, 0.84, 0.20]], [462.5, 71, [0.96, 0.52, 0.12], 1], [459.5, 74, [0.92, 0.90, 0.86]], [465.5, 66.5, [0.86, 0.14, 0.14]]]) {
    soft(x, 0, z, x + 1.5, 1, z + 1.5, rgb);                                                       // a body and a head, lying along z or x
    if (along) soft(x + 1.5, 0, z + 0.5, x + 2.5, 1, z + 1.5, rgb); else soft(x + 0.5, 0, z + 1.5, x + 1.5, 1, z + 2.5, rgb);
  }
  food(460, 0, 67, 'gummy bears');
  box(425, 0, 48, 439.5, 1.5, 53.5, 'W', 'bathroomSock'); box(438.5, 0, 53.5, 444, 1.5, 60.5, 'W', 'bathroomSock');        // a sock
  box(461, 0, 28, 469, 2, 33.5, 'S', 'bathroomSoap'); box(462, 2, 29, 468, 2.5, 32.5, 'S', 'bathroomSoap');               // a bar of soap
  // two cotton swabs dropped by the shelves
  box(430, 0, 100, 431.5, 1, 101, 'W', 'bathroomSwab'); box(431.5, 0.3, 100.3, 436.5, 0.7, 100.7, 'D', 'bathroomStick'); box(436.5, 0, 100, 438, 1, 101, 'W', 'bathroomSwab');
  box(433, 0, 104, 434, 1, 105.5, 'W', 'bathroomSwab'); box(433.3, 0.3, 105.5, 433.7, 0.7, 110.5, 'D', 'bathroomStick'); box(433, 0, 110.5, 434, 1, 112, 'W', 'bathroomSwab');
})();
