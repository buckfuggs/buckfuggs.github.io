// The farmhouse's ground floor, cellar and the dirt under the parlour, furnished: a part of levels/farmhouse.js (see there).
//   Kitchen: the range against the back wall (its top is hot, its firebox glows), the sink and its pump under the window, the icebox,
//     the table and three chairs, the dresser on the hall wall (one door of its cupboard is open: a nest inside), a step stool,
//     and a mousetrap by the west wall: step on its pedal and it throws you onto the table.
//   Parlour: the settee under the back window (room to crawl under it), the wireless set stood out from the east wall with its back
//     off (a nest inside), an armchair by the lamp, the long-case clock with its door open (stand in with the pendulum), a bookcase,
//     the sewing machine, a rug.
//   Hall: the hall tree, an umbrella stand, a small table with the telephone, boots by the front door, a chest at the west end, a runner.
//   Cellar: the coal bin and its heap, shelves of preserves along the west wall, barrels, sacks, crates, the wash tub, a duct.
//   Under the parlour: what got lost down there.
// Wood here can be cut (slowly); cloth, sacks and paper fast; iron, tin, glass and china not at all.
(function () {
  'use strict';
  const L = LEVELS.farmhouse, box = L.put, T = L.T, K = L.kit, paint = L.paint, CE = L.CELLAR, SH = L.SHELF;
  paint('dGrille', [0.34, 0.28, 0.22], T.weave, 1); paint('dDial', [0.95, 0.80, 0.45], T.glow); paint('dBread', [0.74, 0.52, 0.26], 0, 1); paint('dCrumb', [0.84, 0.68, 0.40]);
  paint('dJar', [0.62, 0.16, 0.14], T.glass); paint('dJar2', [0.84, 0.64, 0.18], T.glass); paint('dJar3', [0.34, 0.46, 0.22], T.glass); paint('dCoal', [0.06, 0.06, 0.07]);
  paint('dBook', [0.46, 0.16, 0.14], 0, 1); paint('dBook2', [0.18, 0.28, 0.24], 0, 1); paint('dBook3', [0.62, 0.52, 0.34], 0, 1); paint('dBook4', [0.16, 0.20, 0.36], 0, 1);
  paint('dPotato', [0.56, 0.44, 0.28]); paint('dBinWood', [0.36, 0.28, 0.19], T.boards, 2);
  L.food = L.food || [];
  const food = (x, y, z, zone, what, kinds) => L.food.push({ x, y, z, zone, what, kinds });
  const lumps = (list, y, color) => { for (const [x, z, s] of list) box(x, y, z, x + s, y + s * 0.7, z + s * 0.9, 'W', color); };

  // ================= the kitchen =================
  // the range: cast iron on four feet, a hot top, the firebox door glowing, the pipe up through the ceiling, a warming shelf, a kettle and a pot
  for (const [x, z] of [[192, 6], [252, 6], [192, 48], [252, 48]]) box(x, 0, z, x + 6, 8, z + 6, 'S', 'fBlack');
  box(190, 8, 4, 260, 78, 56, 'S', 'fBlack'); box(188, 78, 2, 262, 80, 58, 'H', 'fBlack');
  box(215, 22, 56, 235, 38, 56.6, 'H', 'fire', T.glow); box(196, 46, 56, 254, 70, 57, 'S', 'fNickel'); box(240, 16, 56, 256, 40, 56.8, 'S', 'fNickel');
  box(218, 80, 6, 232, 240, 20, 'S', 'fBlack');
  box(190, 128, 2, 218, 131, 24, 'S', 'fBlack'); box(232, 128, 2, 260, 131, 24, 'S', 'fBlack'); box(190, 80, 2, 193, 128, 5, 'S', 'fBlack'); box(257, 80, 2, 260, 128, 5, 'S', 'fBlack');
  K.round(204, 34, 7, 80, 91, 'S', 'fTin'); box(211, 85, 32.5, 217, 88, 35.5, 'S', 'fTin'); K.round(245, 36, 8, 80, 90, 'S', 'fBlack');
  box(166, 0, 10, 186, 20, 30, 'S', 'fBlack'); box(169, 20, 13, 183, 24, 27, 'W', 'dCoal');                         // the scuttle
  // the sink on its stand under the window, the pump, a bucket under it
  for (const [x, z] of [[58, 6], [134, 6], [58, 44], [134, 44]]) box(x, 0, z, x + 4, 62, z + 4, 'W', 'fPine');
  box(56, 62, 4, 140, 68, 50, 'S', 'fWhite'); box(56, 68, 4, 140, 84, 7, 'S', 'fWhite'); box(56, 68, 47, 140, 84, 50, 'S', 'fWhite'); box(56, 68, 7, 59, 84, 47, 'S', 'fWhite'); box(137, 68, 7, 140, 84, 47, 'S', 'fWhite');
  box(61, 68, 9, 69, 118, 17, 'S', 'fBlack'); box(69, 104, 11, 86, 108, 15, 'S', 'fBlack'); box(69, 118, 11, 92, 121, 15, 'S', 'fBlack');
  K.round(100, 27, 12, 0, 26, 'S', 'fTin');
  // a step stool; the icebox, its drip pan under it, a bowl on top
  box(22, 0, 22, 52, 22, 52, 'W', 'fPine'); box(22, 22, 22, 52, 44, 37, 'W', 'fPine');
  for (const [x, z] of [[264, 2], [300, 2], [264, 40], [300, 40]]) box(x, 0, z, x + 4, 6, z + 4, 'W', 'fOak');
  box(264, 6, 2, 304, 110, 44, 'W', 'fOak'); box(272, 30, 44, 276, 36, 45.5, 'S', 'brass'); box(272, 76, 44, 276, 82, 45.5, 'S', 'brass'); box(270, 0, 8, 298, 3, 38, 'S', 'fTin');
  K.round(284, 22, 9, 110, 117, 'S', 'fWhite');
  // the table and its chairs; on it a plate, the bread on its board, the jam, a jug, yesterday's paper
  K.table(110, 112, 230, 188, 0, 76, 'fPine', 6);
  K.chair(150, 0, 78, 'n', 'fPine'); K.chair(72, 0, 132, 'w', 'fPine'); K.chair(234, 0, 132, 'e', 'fPine');
  box(124, 76, 124, 144, 77.2, 144, 'S', 'fWhite'); box(160, 76, 128, 198, 78, 156, 'W', 'fOak'); box(164, 78, 132, 186, 89, 150, 'W', 'dBread');
  lumps([[189, 134, 2], [192, 146, 1.6], [187, 151, 2.2], [152, 138, 1.8], [155, 147, 1.4]], 76, 'dCrumb');
  K.round(208, 138, 4, 76, 86, 'S', 'dJar'); K.round(212, 170, 6, 76, 93, 'S', 'fWhite'); box(124, 76, 158, 154, 76.8, 182, 'W', 'fPaper'); box(170, 76, 162, 192, 76.6, 164, 'S', 'fNickel');
  food(150, 76, 142, 'Kitchen', 'bread crumbs on the table', ['ant', 'roach', 'fly']);
  // the dresser on the hall wall: a cupboard below (its right door stands open), shelves of china above
  box(150, 0, 206, 260, 4, 244, 'W', 'fOak'); box(150, 4, 206, 153, 84, 244, 'W', 'fOak'); box(257, 4, 206, 260, 84, 244, 'W', 'fOak'); box(153, 4, 241, 257, 84, 244, 'W', 'fOak');
  box(148, 84, 204, 262, 88, 244, 'W', 'fOak'); box(203.5, 4, 208, 206.5, 84, 241, 'W', 'fOak'); box(153, 42, 210, 203.5, 44, 241, 'W', 'fOak');
  box(153, 4, 206, 205, 84, 208, 'W', 'fOak'); box(260, 4, 170, 262, 84, 206, 'W', 'fOak');
  box(212, 4, 224, 236, 16, 240, 'S', 'fBlack'); box(216, 16, 228, 232, 24, 238, 'S', 'fBlack');
  box(150, 88, 226, 153, 196, 244, 'W', 'fOak'); box(257, 88, 226, 260, 196, 244, 'W', 'fOak'); box(153, 88, 241, 257, 196, 244, 'W', 'fOak');
  box(153, 120, 226, 257, 122, 241, 'W', 'fOak'); box(153, 154, 226, 257, 156, 241, 'W', 'fOak'); box(148, 196, 224, 262, 200, 244, 'W', 'fOak');
  for (const [x, y] of [[160, 88], [182, 88], [228, 88], [166, 122], [206, 122], [232, 122], [176, 156], [220, 156]]) box(x, y, 238.5, x + 18, y + 18, 240, 'S', 'fWhite');
  box(196, 88, 230, 222, 100, 239, 'S', 'fWhite'); K.round(240, 232, 3.5, 156, 163, 'S', 'fWhite'); K.round(200, 232, 3.5, 122, 129, 'S', 'fWhite');
  L.nests.push({ x: 244, y: 4, z: 226, zone: 'Kitchen' });
  // the mousetrap by the west wall: its pedal throws whoever steps on it onto the table
  box(14, 0, 188, 42, 1.2, 206, 'W', 'fPine'); box(16, 1.2, 190, 40, 2, 191.4, 'S', 'fNickel'); box(25, 1.2, 191.4, 31, 2.6, 196, 'S', 'fNickel');
  box(23, 1.2, 198, 35, 1.7, 205, 'S', 'brass').launch = [72, 190, -28];
  L.plan.rooms.kitchen.builtin.push({ box: [14, 0, 188, 42, 2.6, 206], note: 'a mousetrap: its brass pedal (x 23-35, z 198-205) throws you onto the table' });
  L.keep.push([20, 1.7, 196, 38, 12, 208]);

  // ================= the parlour =================
  // the settee under the back window: 8 clear under it
  for (const [x, z] of [[432, 8], [554, 8], [432, 50], [554, 50]]) box(x, 0, z, x + 4, 8, z + 4, 'W', 'fDark');
  box(430, 8, 6, 560, 30, 56, 'W', 'fDark'); box(440, 30, 16, 550, 40, 56, 'W', 'fGreen'); box(430, 30, 6, 560, 92, 16, 'W', 'fGreen');
  box(430, 30, 16, 440, 58, 56, 'W', 'fGreen'); box(550, 30, 16, 560, 58, 56, 'W', 'fGreen'); box(444, 40, 20, 466, 56, 30, 'W', 'fQuilt');
  lumps([[492, 30, 2], [500, 36, 1.5], [506, 28, 2.2]], 0, 'dCrumb');
  food(500, 0, 34, 'Parlour', 'crumbs under the settee', ['roach', 'ant', 'silverfish']);
  // the wireless: a console set stood 12 out from the east wall, its back off
  box(590, 0, 20, 628, 10, 70, 'W', 'fDark'); box(590, 10, 20, 628, 96, 23, 'W', 'fDark'); box(590, 10, 67, 628, 96, 70, 'W', 'fDark'); box(588, 96, 18, 630, 100, 72, 'W', 'fDark');
  box(590, 10, 23, 593, 96, 67, 'W', 'fDark'); box(589.4, 70, 36, 590, 82, 54, 'S', 'dDial'); box(589.5, 18, 30, 590, 62, 60, 'W', 'dGrille');
  box(593, 50, 23, 624, 53, 67, 'S', 'fTin'); K.round(602, 34, 2.5, 53, 64, 'S', 'fGlass'); K.round(612, 46, 2.5, 53, 66, 'S', 'fGlass'); K.round(604, 58, 2.5, 53, 62, 'S', 'fGlass');
  box(593, 16, 32, 599, 46, 58, 'S', 'fBlack');
  L.nests.push({ x: 612, y: 10, z: 45, zone: 'Parlour' });
  L.finds.push({ x: 634, y: 3, z: 45, tier: 2, foot: true });
  // an armchair by the lamp
  for (const [x, z] of [[596, 124], [634, 124], [596, 172], [634, 172]]) box(x, 0, z, x + 4, 6, z + 4, 'W', 'fDark');
  box(596, 6, 124, 638, 34, 176, 'W', 'fBlue'); box(596, 34, 134, 628, 40, 166, 'W', 'fBlue'); box(596, 34, 124, 628, 58, 134, 'W', 'fBlue'); box(596, 34, 166, 628, 58, 176, 'W', 'fBlue'); box(628, 34, 124, 638, 96, 176, 'W', 'fBlue');
  // the long-case clock on the hall wall, its door standing open: room in the trunk beside the pendulum
  box(440, 0, 220, 470, 40, 244, 'W', 'fDark'); box(444, 40, 241, 466, 140, 244, 'W', 'fDark'); box(444, 40, 222, 447, 140, 241, 'W', 'fDark'); box(463, 40, 222, 466, 140, 241, 'W', 'fDark');
  box(440, 140, 220, 470, 196, 244, 'W', 'fDark'); box(444, 196, 224, 466, 202, 244, 'W', 'fDark'); box(446, 150, 219.4, 464, 186, 220, 'S', 'fWhite');
  box(454.4, 72, 233, 455.6, 140, 234, 'S', 'brass'); box(451, 64, 232, 459, 72, 235, 'S', 'brass'); box(448.5, 92, 237, 451.5, 112, 240, 'S', 'brass');      // (the other weight hangs low: levels/farmhouse-secrets.js)
  box(466, 40, 200, 468, 140, 222, 'W', 'fDark');
  L.finds.push({ x: 455, y: 43, z: 226, tier: 2 });
  // the bookcase by the kitchen door
  box(322, 0, 184, 350, 190, 187, 'W', 'fOak'); box(322, 0, 241, 350, 190, 244, 'W', 'fOak'); box(322, 0, 187, 325, 190, 241, 'W', 'fOak'); box(320, 190, 182, 352, 194, 244, 'W', 'fOak');
  for (const y of [0, 38, 76, 114, 152]) box(325, y, 187, 350, y + 3, 241, 'W', 'fOak');
  { const col = ['dBook', 'dBook2', 'dBook3', 'dBook4']; let n = 0;
    for (const [y, list] of [[3, [[188, 9, 28], [197, 6, 30], [203, 8, 26], [224, 12, 22]]], [41, [[190, 7, 30], [197, 7, 27], [204, 10, 31], [214, 6, 25], [228, 11, 29]]],
      [79, [[188, 12, 26], [206, 8, 30], [214, 7, 28]]], [117, [[196, 8, 28], [204, 9, 30], [213, 7, 24], [220, 10, 29], [231, 8, 27]]], [155, [[190, 10, 24], [226, 12, 27]]]])
      for (const [z, w, h] of list) box(327, y, z, 346, y + h, z + w, 'W', col[n++ % 4]); }
  L.finds.push({ x: 336, y: 197, z: 214, tier: 3 });
  // the sewing machine on its iron stand
  box(322, 72, 40, 360, 76, 92, 'W', 'fOak'); box(324, 0, 42, 358, 72, 45, 'S', 'fBlack'); box(324, 0, 87, 358, 72, 90, 'S', 'fBlack'); box(330, 4, 56, 352, 6, 76, 'S', 'fBlack');
  box(334, 76, 50, 350, 80, 82, 'S', 'fBlack'); box(338, 80, 52, 346, 96, 60, 'S', 'fBlack'); box(338, 92, 60, 346, 98, 80, 'S', 'fBlack'); box(338, 84, 76, 346, 92, 82, 'S', 'fBlack');
  // a rug, a basket of wool, two pictures
  box(440, 0, 70, 580, 0.6, 200, 'W', 'fRug'); K.round(570, 150, 9, 0.6, 15, 'W', 'fWicker'); box(566, 15, 146, 574, 20, 154, 'W', 'fBlue');
  box(566, 130, 0, 604, 168, 1, 'S', 'fDark'); box(360, 130, 0, 400, 160, 1, 'S', 'fDark');
  L.finds.push({ x: 545, y: 3, z: 208, tier: 1, foot: true });

  // ================= the hall =================
  // the hall tree on the front wall: a bench, a tall back with a shelf, a coat on it, a hat; the umbrella stand
  box(250, 0, 374, 330, 40, 398, 'W', 'fOak'); box(250, 40, 394, 330, 186, 398, 'W', 'fOak'); box(248, 186, 380, 332, 190, 398, 'W', 'fOak');
  box(250, 40, 374, 254, 60, 394, 'W', 'fOak'); box(326, 40, 374, 330, 60, 394, 'W', 'fOak'); box(262, 70, 386, 290, 170, 394, 'W', 'fBlue'); box(300, 190, 384, 322, 198, 396, 'W', 'fDark');
  K.round(346, 388, 7, 0, 46, 'S', 'brass'); box(343, 46, 386, 346, 88, 389, 'W', 'fBlack'); box(347.5, 46, 388, 350, 78, 390.5, 'W', 'fDark');
  L.finds.push({ x: 272, y: 193, z: 390, tier: 3 });
  // a small table under the front window: the telephone, a vase
  K.table(388, 378, 432, 398, 0, 70, 'fDark', 4);
  K.round(400, 388, 3.5, 70, 73, 'S', 'fBlack'); box(399, 73, 387, 401, 92, 389, 'S', 'fBlack'); box(398, 92, 384, 402, 96, 388, 'S', 'fBlack'); K.round(420, 388, 4, 70, 85, 'S', 'fWhite');
  // boots by the front door (one fallen over), a chest at the west end, a runner
  box(590, 0, 380, 598, 6, 398, 'W', 'fRubber'); box(590, 6, 390, 598, 30, 398, 'W', 'fRubber'); box(602, 0, 374, 610, 8, 398, 'W', 'fRubber');
  lumps([[600, 362, 2], [606, 358, 1.6], [611, 365, 2]], 0, 'dCrumb');
  food(606, 0, 366, 'Hall', 'what came in on the boots', ['ant', 'roach', 'silverfish']);
  L.finds.push({ x: 622, y: 3, z: 386, tier: 1, foot: true });
  box(4, 0, 304, 46, 34, 346, 'W', 'fDark'); box(3, 34, 303, 47, 38, 347, 'W', 'fDark');
  box(200, 0, 342, 480, 0.6, 370, 'W', 'fRug');

  // ================= the cellar =================
  // the coal bin in the north-east corner: board walls 60 high (one board is off the front), the heap against the back wall
  box(380, CE, -12, 384, CE + 60, 82, 'W', 'dBinWood'); box(384, CE, 78, 440, CE + 60, 82, 'W', 'dBinWood'); box(452, CE, 78, 480, CE + 60, 82, 'W', 'dBinWood');
  box(384, CE, -12, 440, CE + 30, 40, 'W', 'dCoal'); box(384, CE + 30, -12, 420, CE + 50, 20, 'W', 'dCoal');
  lumps([[444, 20, 5], [452, 44, 4], [430, 52, 6], [462, 8, 4]], CE, 'dCoal');
  L.finds.push({ x: 400, y: CE + 53, z: 0, tier: 3, foot: true });
  // shelves of preserves along the west wall; a jar has fallen and broken
  for (const z of [90, 168, 247]) box(-12, CE, z, 12, CE + 110, z + 3, 'W', 'fPine');
  for (const h of [8, 40, 72, 104]) { box(-12, CE + h, 93, 12, CE + h + 2, 168, 'W', 'fPine'); box(-12, CE + h, 171, 12, CE + h + 2, 247, 'W', 'fPine'); }
  { const col = ['dJar', 'dJar2', 'dJar3']; let n = 0;
    for (const h of [10, 42, 74]) for (const z of [98, 108, 118, 134, 150, 176, 186, 204, 214, 232]) if ((n++ * 7 + h) % 5) box(-6, CE + h, z, 1, CE + h + 10, z + 7, 'S', col[n % 3]); }
  box(18, CE, 144, 32, CE + 0.3, 158, 'D', 'dJar'); lumps([[20, 146, 2.5], [27, 152, 2]], CE, 'fGlass');
  food(24, CE, 150, 'Cellar', 'a broken jar of preserves', ['ant', 'fly', 'roach']);
  L.finds.push({ x: 0, y: CE + 109, z: 130, tier: 3, foot: true });      // (on foot: the drop out of the kitchen's west wall lands on these shelves)
  // barrels (one on its side on a cradle), sacks of potatoes, crates, the wash tub
  K.round(170, 30, 20, CE, CE + 58, 'W', 'fOak'); K.round(215, 34, 20, CE, CE + 58, 'W', 'fOak');
  K.lying(150, 208, CE + 26, 84, 20, 'W', 'fOak'); box(156, CE, 66, 162, CE + 8, 102, 'W', 'fPine'); box(196, CE, 66, 202, CE + 8, 102, 'W', 'fPine');
  L.finds.push({ x: 192, y: CE + 3, z: 4, tier: 3, foot: true });
  box(250, CE, -8, 290, CE + 26, 22, 'W', 'fSack'); box(256, CE + 26, -6, 284, CE + 44, 14, 'W', 'fSack'); lumps([[262, 26, 5], [272, 30, 4], [280, 25, 4.5]], CE, 'dPotato');
  food(270, CE, 34, 'Cellar', 'potatoes', ['larva', 'roach', 'fly']);
  box(300, CE, 350, 340, CE + 36, 390, 'W', 'fPine'); box(304, CE + 36, 354, 334, CE + 62, 384, 'W', 'fPine'); box(344, CE, 358, 366, CE + 22, 380, 'W', 'fPine');
  for (const [x, z] of [[112, 368], [146, 368], [129, 396]]) box(x, CE, z, x + 4, CE + 26, z + 4, 'W', 'fPine');
  K.round(131, 382, 24, CE + 26, CE + 54, 'S', 'fTin');
  // a duct from the furnace, hung under the joists
  K.lying(270, 384, -40, 162, 9, 'S', 'duct'); box(258, -49, 153, 270, -13, 171, 'S', 'duct');

  // ================= under the parlour =================
  box(536, SH, 300, 566, SH + 10, 316, 'W', 'fBrick'); box(540, SH + 10, 302, 562, SH + 18, 314, 'W', 'fBrick');
  K.lying(600, 622, SH + 3, 200, 3, 'S', 'fGlass'); K.round(520, 60, 5, SH, SH + 10, 'W', 'fToyR');
  box(500, SH, 120, 640, SH + 4, 132, 'W', 'fPine'); box(520, SH, 136, 640, SH + 4, 146, 'W', 'fPine'); box(610, SH, 240, 630, SH + 12, 256, 'S', 'fTin');
})();
