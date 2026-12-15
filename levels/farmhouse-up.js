// The farmhouse's upper floor, furnished: a part of levels/farmhouse.js (see there). Heights here are over the upper floor (U = 264).
//   Kids' room: two beds (20 clear under each), a toy chest with its lid up, a doll's house with its front open and a stair of
//     alphabet blocks up to its upper floor (a nest in there), a chest of drawers with two drawers pulled out, a toy train, a rug.
//   Bedroom: the iron bed under the back window (28 clear under it), a night table, the wardrobe on the west wall with one door open
//     (a nest among the clothes), a washstand, a chest of drawers with a mirror, a trunk, a rocking chair.
//   Landing: a blanket chest, trunks and a hat box at the west end, a chair by the window, a fern on a small table, a runner.
//   Linen closet: shelves of linen, a basket, a bucket.
(function () {
  'use strict';
  const L = LEVELS.farmhouse, box = L.put, T = L.T, K = L.kit, paint = L.paint, U = L.UP;
  paint('uDoll', [0.90, 0.84, 0.70], 0, 2); paint('uBear', [0.52, 0.36, 0.20], T.weave, 1); paint('uFern', [0.20, 0.40, 0.18]); paint('uCrumb', [0.78, 0.60, 0.34]);
  L.food = L.food || [];
  const food = (x, y, z, zone, what, kinds) => L.food.push({ x, y, z, zone, what, kinds });
  // a bed frame of wood: head and foot boards on short feet, rails, a mattress, a pillow at the head end ('w' low x or 'n' low z)
  const bed = (x0, z0, x1, z1, head, cover) => {
    const ax = head === 'w';
    for (const [x, z] of [[x0, z0], [x1 - 4, z0], [x0, z1 - 4], [x1 - 4, z1 - 4]]) box(x, U, z, x + 4, U + 6, z + 4, 'W', 'fPine');
    if (ax) { box(x0, U + 6, z0, x0 + 4, U + 92, z1, 'W', 'fPine'); box(x1 - 4, U + 6, z0, x1, U + 62, z1, 'W', 'fPine'); box(x0 + 4, U + 20, z0, x1 - 4, U + 26, z0 + 3, 'W', 'fPine'); box(x0 + 4, U + 20, z1 - 3, x1 - 4, U + 26, z1, 'W', 'fPine'); }
    else { box(x0, U + 6, z0, x1, U + 92, z0 + 4, 'W', 'fPine'); box(x0, U + 6, z1 - 4, x1, U + 62, z1, 'W', 'fPine'); box(x0, U + 20, z0 + 4, x0 + 3, U + 26, z1 - 4, 'W', 'fPine'); box(x1 - 3, U + 20, z0 + 4, x1, U + 26, z1 - 4, 'W', 'fPine'); }
    const m = ax ? [x0 + 4, z0 + 3, x1 - 4, z1 - 3] : [x0 + 3, z0 + 4, x1 - 3, z1 - 4];
    box(m[0], U + 22, m[1], m[2], U + 26, m[3], 'W', 'fPine'); box(m[0], U + 26, m[1], m[2], U + 40, m[3], 'W', 'fLinen');
    if (ax) { box(m[0] + 4, U + 40, m[1] + 8, m[0] + 28, U + 47, m[3] - 8, 'W', 'fLinen'); box(m[0] + 36, U + 40, m[1], m[2], U + 43, m[3], 'W', cover); }
    else { box(m[0] + 8, U + 40, m[1] + 4, m[2] - 8, U + 47, m[1] + 28, 'W', 'fLinen'); box(m[0], U + 40, m[1] + 36, m[2], U + 43, m[3], 'W', cover); }
  };

  // ================= the kids' room =================
  bed(4, 44, 154, 116, 'w', 'fQuilt'); bed(246, 76, 302, 226, 'n', 'fBlue');
  box(266, U + 43, 150, 280, U + 57, 160, 'W', 'uBear'); box(268, U + 57, 151, 278, U + 66, 159, 'W', 'uBear'); box(267, U + 66, 153, 270, U + 69, 157, 'W', 'uBear'); box(276, U + 66, 153, 279, U + 69, 157, 'W', 'uBear');
  box(66, U, 76, 74, U + 1.2, 84, 'W', 'uCrumb');
  food(70, U, 90, 'Kids\' room', 'a biscuit under the bed', ['ant', 'roach', 'fly']);
  L.finds.push({ x: 120, y: U + 3, z: 80, tier: 3 });
  // the toy chest, its lid up against the wall: a ball and blocks in it
  box(160, U, 4, 212, U + 3, 40, 'W', 'fToyB'); box(160, U + 3, 4, 212, U + 34, 7, 'W', 'fToyB'); box(160, U + 3, 37, 212, U + 34, 40, 'W', 'fToyB'); box(160, U + 3, 7, 163, U + 34, 37, 'W', 'fToyB'); box(209, U + 3, 7, 212, U + 34, 37, 'W', 'fToyB');
  box(160, U + 34, 4, 212, U + 70, 6.5, 'W', 'fToyB');
  K.round(176, 22, 6, U + 3, U + 15, 'W', 'fToyR'); box(188, U + 3, 10, 198, U + 13, 20, 'W', 'fToyY'); box(190, U + 13, 11, 198, U + 21, 19, 'W', 'fToyG');
  L.finds.push({ x: 202, y: U + 6, z: 30, tier: 3 });
  // the doll's house by the west wall, its front (the east side) open: two rooms up, two down; a stair of blocks up to its upper floor
  box(20, U, 150, 100, U + 2, 210, 'W', 'uDoll'); box(20, U + 2, 150, 22, U + 82, 210, 'W', 'uDoll'); box(22, U + 2, 150, 100, U + 82, 152, 'W', 'uDoll'); box(22, U + 2, 208, 100, U + 82, 210, 'W', 'uDoll');
  box(22, U + 40, 152, 100, U + 42, 208, 'W', 'uDoll'); box(22, U + 2, 179, 70, U + 40, 181, 'W', 'uDoll'); box(22, U + 42, 179, 70, U + 82, 181, 'W', 'uDoll');
  box(18, U + 82, 148, 102, U + 85, 212, 'W', 'fToyR'); box(18, U + 85, 168, 102, U + 92, 192, 'W', 'fToyR');
  box(40, U + 2, 160, 52, U + 9, 170, 'W', 'fPine'); box(30, U + 42, 186, 56, U + 48, 204, 'W', 'fQuilt'); box(30, U + 2, 190, 44, U + 12, 204, 'W', 'fGreen');
  { const col = ['fToyR', 'fToyY', 'fToyB', 'fToyG']; let n = 0;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) box(100 + 10 * i, U + 10 * j, 186, 110 + 10 * i, U + 10 * j + 10, 196, 'W', col[n++ % 4]);
    for (const [x, z] of [[214, 110], [228, 122], [176, 204], [214, 208]]) box(x, U, z, x + 10, U + 10, z + 10, 'W', col[n++ % 4]); }
  L.nests.push({ x: 50, y: U + 42, z: 165, zone: 'Kids\' room' });
  L.finds.push({ x: 84, y: U + 45, z: 196, tier: 3 });
  // the chest of drawers on the landing wall, two drawers pulled out; a globe on it
  box(130, U, 216, 200, U + 84, 244, 'W', 'fPine'); box(128, U + 84, 214, 202, U + 87, 244, 'W', 'fPine'); box(134, U + 4, 206, 196, U + 26, 216, 'W', 'fPine'); box(134, U + 30, 210, 196, U + 52, 216, 'W', 'fPine');
  box(146, U + 87, 226, 154, U + 90, 234, 'W', 'fDark'); K.round(150, 230, 7, U + 90, U + 104, 'S', 'fToyB');
  L.finds.push({ x: 180, y: U + 90, z: 232, tier: 3 });
  // a rug, the train on it
  box(110, U, 122, 200, U + 0.6, 180, 'W', 'fBlue');
  box(120, U + 0.6, 144, 138, U + 8, 152, 'S', 'fToyR'); box(123, U + 8, 146, 127, U + 13, 150, 'S', 'fBlack'); box(131, U + 8, 144, 138, U + 12, 152, 'S', 'fToyG');
  box(142, U + 0.6, 144, 160, U + 7, 152, 'S', 'fToyY'); box(164, U + 0.6, 144, 182, U + 7, 152, 'S', 'fToyB');

  // ================= the bedroom =================
  // the iron bed, its head under the back window; the quilt hangs down both sides
  for (const [x, z, h] of [[410, 6, 120], [546, 6, 120], [410, 202, 80], [546, 202, 80]]) box(x, U, z, x + 4, U + h, z + 4, 'S', 'fBlack');
  box(414, U + 116, 7, 546, U + 119, 9, 'S', 'fBlack'); box(414, U + 56, 7, 546, U + 59, 9, 'S', 'fBlack'); for (let x = 430; x < 540; x += 18) box(x, U + 59, 7.3, x + 1.4, U + 116, 8.7, 'S', 'fBlack');
  box(414, U + 76, 203, 546, U + 79, 205, 'S', 'fBlack'); box(414, U + 44, 203, 546, U + 47, 205, 'S', 'fBlack'); for (let x = 430; x < 540; x += 18) box(x, U + 47, 203.3, x + 1.4, U + 76, 204.7, 'S', 'fBlack');
  box(410.5, U + 28, 10, 413.5, U + 32, 202, 'S', 'fBlack'); box(546.5, U + 28, 10, 549.5, U + 32, 202, 'S', 'fBlack'); box(414, U + 28, 10, 546, U + 32, 202, 'S', 'fBlack');
  box(414, U + 32, 10, 546, U + 48, 202, 'W', 'fLinen'); box(424, U + 48, 14, 474, U + 56, 40, 'W', 'fLinen'); box(486, U + 48, 14, 536, U + 56, 40, 'W', 'fLinen');
  box(414, U + 48, 50, 546, U + 51, 202, 'W', 'fQuilt'); box(408.6, U + 14, 50, 410.4, U + 51, 200, 'W', 'fQuilt'); box(549.6, U + 14, 50, 551.4, U + 51, 200, 'W', 'fQuilt');
  K.round(520, 170, 9, U, U + 12, 'S', 'fWhite');
  L.finds.push({ x: 480, y: U + 3, z: 120, tier: 3 });
  // the night table: a candle, crumbs
  K.table(554, 6, 584, 36, U, 60, 'fDark', 4); box(566, U + 60, 12, 574, U + 61.5, 20, 'S', 'brass'); box(568.6, U + 61.5, 14.6, 571.4, U + 72, 17.4, 'S', 'fWhite'); box(560, U + 60, 26, 566, U + 61, 32, 'W', 'uCrumb');
  food(574, U + 60, 28, 'Bedroom', 'crumbs on the night table', ['ant', 'roach', 'moth']);
  // the wardrobe on the west wall: its right door is open; clothes on the rail, a box of shoes
  box(322, U, 20, 366, U + 6, 120, 'W', 'fDark'); box(322, U + 6, 20, 325, U + 196, 120, 'W', 'fDark'); box(325, U + 6, 20, 366, U + 196, 23, 'W', 'fDark'); box(325, U + 6, 117, 366, U + 196, 120, 'W', 'fDark');
  box(320, U + 196, 18, 368, U + 200, 122, 'W', 'fDark'); box(363, U + 6, 23, 366, U + 196, 70, 'W', 'fDark'); box(366, U + 6, 117, 396, U + 196, 119, 'W', 'fDark');
  box(325, U + 178, 23, 363, U + 180, 117, 'W', 'fDark'); box(343, U + 170, 23, 345, U + 172, 117, 'S', 'brass');
  box(330, U + 70, 30, 358, U + 170, 34, 'W', 'fBlue'); box(330, U + 92, 42, 358, U + 170, 46, 'W', 'fQuilt'); box(330, U + 60, 54, 358, U + 170, 58, 'W', 'fLinen'); box(330, U + 84, 98, 358, U + 170, 102, 'W', 'fGreen');
  box(325, U + 6, 26, 347, U + 16, 50, 'W', 'fPaper'); K.round(344, 44, 12, U + 200, U + 214, 'W', 'fPaper');
  L.nests.push({ x: 345, y: U + 6, z: 84, zone: 'Bedroom' });
  L.finds.push({ x: 352, y: U + 9, z: 110, tier: 3 });
  // the washstand, the chest of drawers with its mirror, a trunk, the rocking chair, a rug
  K.table(372, 4, 406, 36, U, 74, 'fOak', 4); K.round(389, 20, 10, U + 74, U + 81, 'S', 'fWhite'); K.round(389, 20, 5, U + 81, U + 100, 'S', 'fWhite');
  box(604, U, 178, 638, U + 84, 240, 'W', 'fDark'); box(602, U + 84, 176, 638, U + 87, 242, 'W', 'fDark'); box(594, U + 4, 182, 604, U + 26, 236, 'W', 'fDark'); box(598, U + 30, 182, 604, U + 52, 236, 'W', 'fDark');
  box(634, U + 87, 186, 638, U + 160, 232, 'W', 'fDark'); box(633.4, U + 92, 190, 634, U + 155, 228, 'S', 'fGlass'); box(612, U + 87, 196, 626, U + 94, 208, 'W', 'fOak'); K.round(616, 222, 3, U + 87, U + 97, 'S', 'fGlass');
  L.finds.push({ x: 620, y: U + 90, z: 232, tier: 3 });
  box(350, U, 208, 430, U + 40, 244, 'W', 'fOak'); box(349, U + 40, 207, 431, U + 46, 244, 'W', 'fOak');
  box(586, U, 112, 634, U + 2, 116, 'W', 'fDark'); box(586, U, 144, 634, U + 2, 148, 'W', 'fDark'); K.chair(592, U + 2, 112, 'e', 'fDark');
  box(556, U, 44, 584, U + 0.6, 170, 'W', 'fRug');

  // ================= the landing =================
  box(200, U, 372, 290, U + 40, 398, 'W', 'fPine'); box(199, U + 40, 371, 291, U + 44, 398, 'W', 'fPine'); box(210, U + 44, 376, 280, U + 52, 396, 'W', 'fQuilt');
  box(4, U, 300, 64, U + 40, 350, 'W', 'fDark'); box(10, U + 40, 306, 56, U + 66, 344, 'W', 'fOak'); K.round(34, 328, 11, U + 66, U + 80, 'W', 'fPaper');
  L.finds.push({ x: 30, y: U + 69, z: 311, tier: 3 });
  K.chair(100, U, 362, 's', 'fPine');
  K.table(610, 296, 636, 322, U, 66, 'fDark', 4); K.round(623, 309, 6, U + 66, U + 78, 'W', 'fBrick'); box(614, U + 78, 308, 632, U + 96, 310, 'D', 'uFern'); box(622, U + 78, 300, 624, U + 94, 318, 'D', 'uFern');
  box(200, U, 344, 460, U + 0.6, 368, 'W', 'fRug');

  // ================= the linen closet =================
  box(596, U, 340, 598, U + 162, 358, 'W', 'fPine'); for (const h of [40, 80, 120, 160]) box(598, U + h, 340, 636, U + h + 2, 358, 'W', 'fPine');
  box(602, U + 42, 342, 634, U + 56, 356, 'W', 'fLinen'); box(602, U + 82, 342, 620, U + 98, 356, 'W', 'fBlue'); box(622, U + 82, 342, 634, U + 92, 356, 'W', 'fLinen'); box(602, U + 122, 342, 634, U + 134, 356, 'W', 'fQuilt');
  box(600, U, 342, 634, U + 24, 356, 'W', 'fWicker'); K.round(626, 370, 7, U, U + 18, 'S', 'fTin');
  L.finds.push({ x: 616, y: U + 165, z: 349, tier: 3 });
})();
