// Tiny Bug Hunter — levels/house-clutter-workshop.js: the household things lying about the workshop (x 487-960, z 307-640), a part
// of levels/house.js (its header has the recipe; levels/house-workshop.js has the furniture). Real sizes, in cm: at 6 cm tall the
// player finds a broom a tower, a cord a ridge to step over, a crust a log.
//
//   the shelves        a wooden shelf unit in the south-west corner (x 489-517, z 562-634), boards at 4, 38, 72, 106 and a top at
//                      140 (the gloves climb its posts): a paint can and service manuals, a row of parts bins, a cookie tin of
//                      resistors and a spool of solder, a box of crackers torn open (old food), a carton of old cables on top
//   brooms             a corn broom stood on its bristles in the corner by the door; a push broom leaning on the east wall, its
//                      dustpan and a heap of sweepings (dust, sawdust, a dead bug, a blob of solder) beside it
//   the shop vac       in the south-east, its hose looped across the floor along the front wall
//   cords              an orange extension cord from the power strip under the bench out to the keyboard on its stand, the
//                      keyboard's own cord hanging down to it; a patch cable coiled on the floor, another hung over the stand
//   old food           a pizza box on the floor by the door (crusts and a slice), half a sandwich on a paper plate by the stool,
//                      an apple core that missed the bin, cold coffee and half a donut on the bench, the crackers on the shelf:
//                      each a feeding spot in L.food
//   and the rest       empty energy drink cans, a rag on the stool, paper balls by the bin, wire offcuts and solder blobs
// Clear of: the register (x 530-550, z 312-344), the door (x 642-718), the three mouse holes, the vents, the finds and hearts, the
// ants' trail to the loose board and the board's slide (x 682-718, z 512-532), the shop light course's climb (898, 372), the zapper.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  const half = v => Math.round(v * 2) / 2;
  // a round thing standing up, stepped: three slabs side by side along x, the middle one as deep as the circle (none overlaps another)
  const drum = (cx, cz, r, y0, y1, mat, color) => {
    const a = half(cx - r), b = half(cx - r / 3), c = half(cx + r / 3), d = half(cx + r), h = half(r * 0.75);
    box(a, y0, cz - h, b, y1, cz + h, mat, color); box(b, y0, cz - r, c, y1, cz + r, mat, color); box(c, y0, cz - h, d, y1, cz + h, mat, color);
  };
  // the same lying on its side, its axis along z
  const wheel = (cx, cy, r, z0, z1, mat, color) => {
    const a = half(cx - r), b = half(cx - r / 3), c = half(cx + r / 3), d = half(cx + r), h = half(r * 0.75);
    box(a, cy - h, z0, b, cy + h, z1, mat, color); box(b, cy - r, z0, c, cy + r, z1, mat, color); box(c, cy - h, z0, d, cy + h, z1, mat, color);
  };
  // and with its axis along x
  const disc = (x0, x1, cy, cz, r, mat, color) => {
    const a = half(cz - r), b = half(cz - r / 3), c = half(cz + r / 3), d = half(cz + r), h = half(r * 0.75);
    box(x0, cy - h, a, x1, cy + h, b, mat, color); box(x0, cy - r, b, x1, cy + r, c, mat, color); box(x0, cy - h, c, x1, cy + h, d, mat, color);
  };
  const bit = (x, y, z, w, h, d, rgb) => box(x, y, z, x + w, y + h, z + d, 'D', rgb);          // a crumb, a blob, an offcut: looks only
  const zoneAt = (x, y, z) => { for (const q of L.zones) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) return q.name; return 'Workshop'; };
  const food = (x, y, z, what, kinds) => { const f = { x, y, z, zone: zoneAt(x, y + 3, z), what }; if (kinds) f.kinds = kinds; (L.food = L.food || []).push(f); };

  paint('workshopShelf', [0.62, 0.48, 0.30], T.beam, 2); paint('workshopPost', [0.56, 0.42, 0.26], T.timber, 2);
  paint('workshopStraw', [0.82, 0.68, 0.34], T.timber, 1); paint('workshopBroomStick', [0.70, 0.52, 0.30], T.timber, 2);
  paint('workshopPushBlock', [0.44, 0.30, 0.18], T.beam, 2); paint('workshopPushBristle', [0.14, 0.12, 0.11], T.timber, 1);
  paint('workshopPan', [0.20, 0.46, 0.32], T.plain); paint('workshopDust', [0.52, 0.49, 0.44], T.plain); paint('workshopSawdust', [0.80, 0.66, 0.44], T.plain);
  paint('workshopVac', [0.86, 0.66, 0.12], T.plain); paint('workshopVacTop', [0.14, 0.14, 0.15], T.plain); paint('workshopHose', [0.22, 0.22, 0.23], T.uFoil || T.metal);
  paint('workshopCord', [0.94, 0.46, 0.10], T.plain); paint('workshopCordBlack', [0.09, 0.09, 0.10], T.plain); paint('workshopPlug', [0.86, 0.85, 0.80], T.plain);
  paint('workshopPatch', [0.78, 0.12, 0.10], T.plain); paint('workshopPatchY', [0.92, 0.78, 0.12], T.plain); paint('workshopJack', [0.72, 0.74, 0.76], T.metal);
  paint('workshopPaper', [0.93, 0.91, 0.86], T.plain, 1); paint('workshopCarton', [0.68, 0.52, 0.34], T.plaster, 1); paint('workshopWax', [0.92, 0.88, 0.76], T.plain, 1);
  paint('workshopManual', [0.18, 0.26, 0.42], T.plain, 1); paint('workshopManualB', [0.50, 0.16, 0.14], T.plain, 1);
  paint('workshopBinBlue', [0.18, 0.36, 0.66], T.plain); paint('workshopBinRed', [0.70, 0.16, 0.12], T.plain); paint('workshopBinYellow', [0.90, 0.72, 0.12], T.plain);
  paint('workshopTin', [0.30, 0.42, 0.62], T.metal); paint('workshopSpool', [0.12, 0.12, 0.13], T.plain); paint('workshopSolder', [0.76, 0.78, 0.80], T.metal);
  paint('workshopPaint', [0.80, 0.80, 0.78], T.metal); paint('workshopCan', [0.14, 0.56, 0.30], T.metal); paint('workshopCanTop', [0.74, 0.76, 0.78], T.metal);
  paint('workshopBread', [0.88, 0.74, 0.48], T.plaster, 1); paint('workshopCrust', [0.60, 0.38, 0.16], T.plaster, 1); paint('workshopHam', [0.88, 0.52, 0.50], T.plain, 1);
  paint('workshopCheese', [0.94, 0.74, 0.30], T.plaster, 1); paint('workshopDonut', [0.78, 0.52, 0.26], T.plaster, 1); paint('workshopApple', [0.84, 0.70, 0.44], T.plaster, 1);
  paint('workshopCracker', [0.90, 0.72, 0.38], T.plaster, 1); paint('workshopCrackerBox', [0.80, 0.20, 0.14], T.plain, 1);
  paint('workshopMug', [0.80, 0.18, 0.14], T.plain); paint('workshopCoffee', [0.16, 0.09, 0.05], T.plain); paint('workshopRag', [0.62, 0.30, 0.24], T.weave, 1);
  // what clatters when he walks into it fast or lands on it (js/clutter-noise.js): colour name, sound
  Object.assign(L.NOISE || (L.NOISE = {}), {
    workshopPan: 'clank', workshopTin: 'clank', workshopPaint: 'clank', workshopCan: 'clank', workshopMug: 'rattle', workshopBinBlue: 'rattle', workshopBinRed: 'rattle', workshopBinYellow: 'rattle', workshopPaper: 'crinkle', workshopCrackerBox: 'crinkle', workshopManual: 'crinkle', workshopManualB: 'crinkle'
  });
  const COPPER = [0.86, 0.50, 0.26], SILVER = [0.80, 0.82, 0.84], CRUMB = [0.84, 0.66, 0.40], RED = [0.80, 0.16, 0.12];

  // ================= the shelf unit, south-west corner =================
  for (const x of [489, 514]) for (const z of [562, 631]) box(x, 0, z, x + 3, 140, z + 3, 'W', 'workshopPost');
  for (const y of [2, 36, 70, 104, 138]) box(489, y, 565, 517, y + 2, 631, 'W', 'workshopShelf');
  // the bottom board (4): a gallon of paint, a drip down its side; three service manuals
  drum(503, 578, 8, 4, 23, 'S', 'workshopPaint');
  box(495.5, 23, 572.5, 510.5, 23.3, 583.5, 'D', [0.56, 0.57, 0.58]);
  box(511, 8, 574, 511.1, 18, 582, 'D', [0.28, 0.46, 0.70]); box(511, 17, 579, 511.1, 23, 580.5, 'D', [0.36, 0.56, 0.78]);
  box(492, 4, 592, 513, 7.5, 619, 'W', 'workshopManual'); box(493, 7.5, 590, 514, 10, 616, 'W', 'workshopPaper'); box(491, 10, 594, 512, 13, 620, 'W', 'workshopManualB');
  // the second (38): a row of parts bins, open at the front, what is in them showing over the lip
  [['workshopBinBlue', [0.62, 0.62, 0.64]], ['workshopBinRed', [0.86, 0.80, 0.62]], ['workshopBinYellow', [0.30, 0.30, 0.32]], ['workshopBinBlue', COPPER], ['workshopBinRed', [0.70, 0.72, 0.74]]].forEach((q, i) => {
    const z0 = 566 + 13 * i;
    box(492, 38, z0, 510, 48, z0 + 12, 'S', q[0]); box(510, 38, z0, 515, 43, z0 + 12, 'S', q[0]);
    box(509.5, 43, z0 + 1, 514.5, 44.5, z0 + 11, 'D', q[1]);
  });
  // the third (72): a cookie tin of resistors, a spool of solder on its side
  drum(502, 578, 9.5, 72, 81, 'S', 'workshopTin');
  box(511.5, 74, 573, 511.6, 79, 583, 'D', [0.86, 0.70, 0.40]);
  wheel(502, 77.5, 5.5, 594, 595, 'S', 'workshopSpool'); wheel(502, 77.5, 5.5, 603, 604, 'S', 'workshopSpool');
  box(498, 73.5, 595, 506, 81.5, 603, 'S', 'workshopSolder');
  // the fourth (106): a box of crackers torn open, a sleeve of them out on the board and two loose, crumbs (old food)
  box(505, 106, 566, 512, 131, 580, 'W', 'workshopCrackerBox'); box(506, 131, 567, 511, 134, 579, 'D', 'workshopWax'); box(512, 112, 568, 512.1, 122, 578, 'D', [0.90, 0.74, 0.40]);
  box(498, 106, 594, 504, 111, 608, 'W', 'workshopWax'); box(498.5, 106.5, 608, 503.5, 110.5, 608.1, 'D', 'workshopCracker');
  box(500, 106, 610.5, 504.5, 106.5, 615, 'W', 'workshopCracker'); box(506, 106, 612, 510.5, 106.5, 616.5, 'W', 'workshopCracker');
  bit(496.5, 106, 617, 0.8, 0.5, 0.8, CRUMB); bit(508.5, 106, 607.5, 0.6, 0.4, 0.6, CRUMB); bit(502.5, 106, 619.5, 0.5, 0.3, 0.5, CRUMB);
  food(502, 106, 606, 'crackers', ['silverfish', 'roach', 'ant']);
  // on top (140): a carton of old cables, some hanging out over the front
  box(492, 140, 598, 514, 154, 628, 'W', 'workshopCarton');
  box(495, 154, 601, 511, 155, 625, 'D', 'workshopCordBlack'); box(514, 128, 606, 514.4, 154.5, 606.5, 'D', 'workshopCordBlack'); box(514, 136, 615, 514.4, 154.5, 615.5, 'D', [0.70, 0.70, 0.72]);

  // ================= brooms =================
  // a corn broom stood on its bristles in the corner between the north wall and the door's frame
  box(611, 0, 308.5, 635, 12, 315.5, 'W', 'workshopStraw'); box(614, 12, 309, 632, 24, 315, 'W', 'workshopStraw'); box(618, 24, 309.5, 628, 33, 314.5, 'W', 'workshopStraw');
  box(613.8, 16, 308.8, 632.2, 17, 315.2, 'D', RED); box(613.8, 20, 308.8, 632.2, 21, 315.2, 'D', RED);      // its stitching
  box(619.5, 33, 310, 626.5, 37, 314, 'S', [0.20, 0.38, 0.24]);                                                 // the cap
  box(621.5, 37, 310.5, 624.5, 150, 313.5, 'W', 'workshopBroomStick');
  // a push broom, its head on the floor and its handle leaning on the east wall; the dustpan beside it, and what was swept up
  box(939.5, 0, 520.5, 947.5, 5, 561.5, 'W', 'workshopPushBristle'); box(940, 5, 520, 947, 10, 562, 'W', 'workshopPushBlock');
  box(941, 10, 539, 946, 13, 543, 'S', 'workshopJack');                                                         // the bracket
  for (let i = 0; i < 7; i++) box(942 + 2.5 * i, i ? 9 + 18 * i : 10, 539.5, 945 + 2.5 * i, 28 + 18 * i, 542.5, 'W', 'workshopBroomStick');
  box(912, 0, 532, 930, 0.5, 552, 'S', 'workshopPan'); box(930, 0, 532, 932, 6, 552, 'S', 'workshopPan');
  box(914, 0.5, 532, 930, 3.5, 533, 'S', 'workshopPan'); box(914, 0.5, 551, 930, 3.5, 552, 'S', 'workshopPan'); box(932, 3, 540, 939, 5, 544, 'S', 'workshopPan');
  box(898, 0, 534, 911, 0.4, 550, 'D', 'workshopDust'); box(900, 0.4, 537, 909, 0.9, 547, 'D', 'workshopDust'); box(902, 0.9, 539, 907, 1.2, 545, 'D', 'workshopSawdust');
  bit(904, 1.2, 541, 2.5, 1, 2.5, [0.22, 0.14, 0.08]); bit(899, 0.4, 548, 1, 0.6, 1, SILVER);                    // a dead bug's husk, a blob of solder

  // ================= the shop vac, south-east, its hose looped on the floor =================
  box(884, 0, 599, 910, 2.5, 625, 'S', 'workshopVacTop');                                                       // its dolly
  drum(897, 612, 17, 2.5, 42, 'S', 'workshopVac'); drum(897, 612, 17.5, 42, 50, 'S', 'workshopVacTop');
  box(889, 50, 610, 905, 55, 614, 'S', 'workshopVacTop'); box(875, 26, 608, 880, 34, 616, 'S', 'workshopVacTop');      // the handle; the inlet
  box(892, 14, 594.9, 902, 30, 595, 'D', [0.92, 0.90, 0.84]);                                                     // its label
  box(870, 0, 609.5, 875, 32, 614.5, 'S', 'workshopHose'); box(836, 0, 609.5, 870, 5, 614.5, 'S', 'workshopHose');
  box(831, 0, 609.5, 836, 5, 632, 'S', 'workshopHose'); box(836, 0, 627, 862, 5, 632, 'S', 'workshopHose');
  box(862, 0.5, 628, 878, 3, 631, 'S', 'workshopJack');                                                         // the crevice tool on its end

  // ================= cords =================
  // the orange extension cord: plugged into the power strip under the bench, out under it, round the stool's foot, to a socket by
  // the keyboard on its stand; the keyboard's own cord hangs from its back down into it
  box(690, 2.5, 626, 694, 4.5, 629, 'S', 'workshopPlug'); box(691.5, 2.5, 623, 692.5, 3.5, 626, 'S', 'workshopCord'); box(691.5, 0, 622, 692.5, 3.5, 623, 'S', 'workshopCord');
  box(651, 0, 622, 691.5, 1, 623, 'S', 'workshopCord'); box(650, 0, 482, 651, 1, 623, 'S', 'workshopCord'); box(634, 0, 482, 650, 1, 483, 'S', 'workshopCord');
  box(628, 0, 479.5, 634, 3.5, 485.5, 'S', 'workshopCord');
  box(629.5, 3.5, 480, 632.5, 6, 483, 'S', 'workshopCordBlack'); box(630.5, 6, 481, 631.5, 77, 482, 'S', 'workshopCordBlack'); box(630.5, 76, 477, 631.5, 77, 481, 'S', 'workshopCordBlack');
  // a patch cable coiled on the floor by the stand, its jack out to one side
  box(572, 0, 487, 588, 1, 488, 'S', 'workshopPatch'); box(572, 0, 502, 588, 1, 503, 'S', 'workshopPatch');
  box(572, 0, 488, 573, 1, 502, 'S', 'workshopPatch'); box(587, 0, 488, 588, 1, 502, 'S', 'workshopPatch');
  box(588, 0, 494.5, 596, 1, 495.5, 'S', 'workshopPatch'); box(596, 0, 494, 600, 1.5, 496, 'S', 'workshopJack');
  // another hung over the stand's crossbar, its two jacks dangling
  box(592, 63, 455.2, 593, 63.8, 459.8, 'D', 'workshopPatchY'); box(592, 38, 455.2, 593, 63, 456, 'D', 'workshopPatchY'); box(592, 44, 459, 593, 63, 459.8, 'D', 'workshopPatchY');
  box(591.7, 34, 455, 593.3, 38, 456.2, 'D', 'workshopJack'); box(591.7, 40, 458.8, 593.3, 44, 460, 'D', 'workshopJack');

  // ================= old food =================
  // a pizza box on the floor by the door, its lid flipped back flat, its front torn down: a slice left, and the crusts
  box(566, 0, 372, 602, 0.3, 408, 'D', 'workshopCarton');
  box(566, 0, 372, 566.5, 3, 408, 'W', 'workshopCarton'); box(566.5, 0, 372, 602, 3, 372.5, 'W', 'workshopCarton'); box(566.5, 0, 407.5, 602, 3, 408, 'W', 'workshopCarton');
  box(602, 0, 372.5, 606, 0.3, 407.5, 'D', 'workshopCarton');
  box(530, 0, 372, 566, 0.4, 408, 'D', 'workshopCarton'); box(538, 0.4, 380, 558, 0.45, 400, 'D', RED);
  // (all at the box's south end, so bugs have its north half and the torn front to stand on)
  box(585, 0, 396, 597, 1.5, 400, 'W', 'workshopCheese'); box(588, 0, 400, 597, 1.5, 403.5, 'W', 'workshopCheese'); box(592, 0, 403.5, 597, 1.5, 407, 'W', 'workshopCheese');
  box(597, 0, 395.5, 600, 2.5, 407, 'W', 'workshopCrust');
  box(589, 1.5, 397, 591.5, 1.6, 399.5, 'D', RED); box(593.5, 1.5, 401, 596, 1.6, 403.5, 'D', RED);
  box(570, 0, 402, 581, 2.5, 404.5, 'W', 'workshopCrust'); box(567.5, 0, 397.5, 570, 2.5, 402, 'W', 'workshopCrust'); box(580.5, 0, 398, 583, 2.5, 402, 'W', 'workshopCrust');
  box(575, 0, 390, 587, 2.5, 392.5, 'W', 'workshopCrust');
  box(568, 0.3, 380, 578, 0.35, 390, 'D', [0.46, 0.34, 0.18]); box(586, 0.3, 380, 594, 0.35, 388, 'D', [0.46, 0.34, 0.18]);
  food(584, 0, 398, 'pizza crusts');
  // half a sandwich on a paper plate by the stool, and a crust off it
  drum(614, 547, 10, 0, 0.3, 'D', 'workshopPaper');
  for (const [x0, x1, z0, z1] of [[607, 619, 541, 546.5], [607, 613.5, 546.5, 552]]) {
    box(x0, 0, z0, x1, 1.5, z1, 'W', 'workshopBread'); box(x0, 1.5, z0, x1, 2.5, z1, 'W', 'workshopHam'); box(x0, 2.5, z0, x1, 4, z1, 'W', 'workshopBread');
    box(x0 - 0.4, 1.4, z0 - 0.4, x1 + 0.4, 1.7, z1 + 0.4, 'D', [0.40, 0.62, 0.22]);                              // the lettuce
  }
  box(615, 0, 549, 623, 1.5, 551, 'W', 'workshopCrust');
  bit(621, 0.3, 543, 0.8, 0.5, 0.8, CRUMB); bit(610, 0.3, 555, 0.6, 0.4, 0.6, CRUMB);
  food(613, 0, 547, 'half a sandwich');
  // an apple core that missed the bin, on its side: the two ends, the core between, the stem, the seeds
  disc(534, 537, 3, 594, 3, 'W', 'workshopApple'); box(537, 1, 592.5, 542, 4.5, 595.5, 'W', [0.90, 0.82, 0.60]); disc(542, 545, 2.5, 594, 2.5, 'W', 'workshopApple');
  box(533.9, 0.5, 592, 534, 5.5, 596, 'D', [0.62, 0.12, 0.10]); box(545, 1, 592, 545.1, 4, 596, 'D', [0.62, 0.12, 0.10]);
  box(545, 2.5, 593.7, 547, 3.1, 594.3, 'D', [0.34, 0.22, 0.12]); box(539, 4.5, 593.2, 540.5, 4.6, 594.2, 'D', [0.20, 0.12, 0.06]);
  food(540, 0, 594, 'apple core', ['fly', 'ant', 'larva']);
  // on the bench behind the synth: a mug of cold coffee, half a donut on a napkin, a ring where a mug stood before
  drum(666, 618, 4, 76, 85.5, 'S', 'workshopMug'); box(663, 85.5, 615, 669, 85.6, 621, 'D', 'workshopCoffee');
  box(670, 78, 617.5, 672.5, 79, 618.5, 'S', 'workshopMug'); box(671.5, 79, 617.5, 672.5, 83, 618.5, 'S', 'workshopMug'); box(670, 83, 617.5, 672.5, 84, 618.5, 'S', 'workshopMug');
  box(675, 76, 613, 689, 76.1, 627, 'D', 'workshopPaper');
  box(677, 76, 614, 687, 79.5, 617.5, 'W', 'workshopDonut'); box(677, 76, 617.5, 680.5, 79.5, 622, 'W', 'workshopDonut'); box(683.5, 76, 617.5, 687, 79.5, 622, 'W', 'workshopDonut');
  box(677, 79.5, 614, 687, 79.8, 617.5, 'D', [0.40, 0.22, 0.12]);                                                // its chocolate
  bit(690, 76, 622, 0.7, 0.4, 0.7, CRUMB); bit(673, 76, 625.5, 0.5, 0.3, 0.5, CRUMB);
  box(655, 76, 625, 661, 76.05, 631, 'D', [0.42, 0.30, 0.20]);
  food(675, 76, 618, 'coffee and a donut');

  // ================= the rest =================
  // empty energy drink cans: one on the bench, one crushed on the floor by the pizza box
  drum(725, 617, 3.5, 76, 88.5, 'S', 'workshopCan'); box(722, 88.5, 615, 728, 88.6, 619, 'D', 'workshopCanTop');
  box(606, 0, 413, 617, 3, 419, 'S', 'workshopCan'); box(617, 0.3, 413.5, 617.1, 2.7, 418.5, 'D', 'workshopCanTop');
  // a rag left on the stool, hanging over its edge
  box(646, 54, 532, 662, 54.3, 548, 'D', 'workshopRag'); box(648, 40, 528.6, 660, 54, 529, 'D', 'workshopRag');
  // two balls of paper by the bin
  for (const [x, z] of [[557, 612], [523, 600]]) { box(x - 2, 0.5, z - 2, x + 2.5, 4, z + 2.5, 'W', 'workshopPaper'); box(x - 1.5, 0, z - 1.5, x + 2, 4.5, z + 2, 'W', 'workshopPaper'); }
  // snipped leads and blobs of solder dropped in front of the bench
  bit(602, 0, 566, 4, 0.15, 0.3, COPPER); bit(612, 0, 558, 0.3, 0.15, 3, COPPER); bit(588, 0, 562, 3.5, 0.15, 0.3, SILVER);
  bit(598, 0, 569, 0.6, 0.4, 0.6, SILVER); bit(620, 0, 565, 0.5, 0.35, 0.5, SILVER); bit(585, 0, 557, 0.6, 0.4, 0.6, SILVER);
})();
