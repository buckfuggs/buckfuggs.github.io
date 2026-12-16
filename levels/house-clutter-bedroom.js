// Tiny Bug Hunter — levels/house-clutter-bedroom.js: the household things lying about the bedroom and its closet, a part of
// levels/house.js (its header has the recipe; levels/house-bedroom.js has the furniture). Real sizes, in cm: to the 6 cm hunter a
// cord is a ridge to step over, a sneaker a wall, a broom a pole up into the dark.
//
//   by the nightstand  a power strip on the floor against the hall wall (x 172-194, its switch lit red), plugged into an outlet
//                      at x 198-204; from it the lamp's brown cord runs along the wall and up the nightstand's west side to the
//                      lamp, and a phone charger's white cord hangs up its east side to a phone lying on the top.
//   the wall shelves   two boards on iron brackets on the east wall over the reading chair. The low one (x 378-393, z 157-210,
//                      top 106) is a hop from the chair's back: a cold mug and a plate of toast crusts (old food), books at
//                      its south end. The high one (z 114-153, top 118) is a hop up from the low one: a jar of coins and two
//                      trophies, room to land at its south end.
//   on the floor       a cereal bowl on the rug by the bed (hollow: dried milk and soggy flakes in it, the spoon beside it),
//                      cookie crumbs and a candy wrapper; an open pizza box with two crusts (its lid flat beside it) and a soda
//                      can on its side in a sticky spill; a heap of laundry by the basket; sneakers kicked off by the hall
//                      wall; a sock; a backpack slumped against the east wall.
//   under the bed      an apple core standing on end (old food).
//   the closet         a broom standing against the front wall in the west end; a sleeve of crackers torn open on the floor
//                      by the mouse hole (old food that draws silverfish, moths and larvae).
// Old food registers its feeding spot in L.food (levels/house.js says what the fields are).
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  // colors, with their pattern and what the cutter makes of them (1 soft, 2 wood, none: it cannot cut it)
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('bedroomPlastic', [0.88, 0.87, 0.82], T.plain); paint('bedroomCord', [0.90, 0.89, 0.85], T.plain); paint('bedroomCordBrown', [0.24, 0.16, 0.10], T.plain);
  paint('bedroomSwitch', [1, 0.26, 0.16], T.glow); paint('bedroomLed', [0.30, 1, 0.45], T.glow); paint('bedroomPhone', [0.08, 0.08, 0.09], T.plain);
  paint('bedroomScreen', [0.07, 0.09, 0.13], T.glass); paint('bedroomShelf', [0.60, 0.44, 0.28], T.wood, 2); paint('bedroomBracket', [0.15, 0.15, 0.16], T.metal);
  paint('bedroomMug', [0.78, 0.30, 0.22], T.plain); paint('bedroomCoffee', [0.18, 0.11, 0.06], T.plain); paint('bedroomMould', [0.56, 0.62, 0.46], T.plain);
  paint('bedroomPlate', [0.92, 0.92, 0.88], T.plain); paint('bedroomToast', [0.66, 0.44, 0.22], T.weave, 1); paint('bedroomCrumb', [0.74, 0.56, 0.32], T.plain);
  paint('bedroomJar', [0.70, 0.80, 0.78], T.glass); paint('bedroomCoins', [0.80, 0.66, 0.34], T.metal); paint('bedroomJarLid', [0.62, 0.18, 0.14], T.metal);
  paint('bedroomTrophy', [0.88, 0.70, 0.26], T.metal); paint('bedroomTrophyBase', [0.22, 0.15, 0.10], T.wood);
  paint('bedroomBowl', [0.40, 0.54, 0.68], T.plain); paint('bedroomMilk', [0.92, 0.90, 0.80], T.plain); paint('bedroomCereal', [0.86, 0.64, 0.28], T.weave, 1);
  paint('bedroomSteel', [0.72, 0.74, 0.76], T.metal); paint('bedroomCookie', [0.76, 0.56, 0.30], T.weave, 1); paint('bedroomWrapper', [0.86, 0.22, 0.46], T.metal);
  paint('bedroomPizzaBox', [0.76, 0.64, 0.46], T.plaster, 1); paint('bedroomGrease', [0.50, 0.38, 0.22], T.plain); paint('bedroomPizzaPrint', [0.66, 0.14, 0.10], T.plain);
  paint('bedroomCrust', [0.80, 0.56, 0.28], T.weave, 1); paint('bedroomCan', [0.72, 0.10, 0.12], T.metal); paint('bedroomSpill', [0.30, 0.18, 0.09], T.plain);
  paint('bedroomApple', [0.72, 0.56, 0.32], T.weave, 1); paint('bedroomAppleSkin', [0.60, 0.12, 0.10], T.plain, 1); paint('bedroomStem', [0.30, 0.20, 0.10], T.wood, 1);
  paint('bedroomBristle', [0.82, 0.68, 0.36], T.weave, 1); paint('bedroomBroomBand', [0.22, 0.36, 0.60], T.weave, 1); paint('bedroomHandle', [0.64, 0.46, 0.26], T.wood, 2);
  paint('bedroomSleeve', [0.90, 0.88, 0.82], T.plain, 1); paint('bedroomCracker', [0.88, 0.72, 0.42], T.weave, 1);
  paint('bedroomSole', [0.86, 0.84, 0.80], T.plain, 1); paint('bedroomSneaker', [0.30, 0.36, 0.48], T.weave, 1); paint('bedroomStripe', [0.86, 0.26, 0.18], T.plain);
  paint('bedroomPack', [0.18, 0.30, 0.46], T.weave, 1); paint('bedroomPackPocket', [0.64, 0.22, 0.18], T.weave, 1);
  // what clatters when he walks into it fast or lands on it (js/clutter-noise.js): colour name, sound
  Object.assign(L.NOISE || (L.NOISE = {}), {
    bedroomCoins: 'clank', bedroomJarLid: 'clank', bedroomTrophy: 'clank', bedroomSteel: 'clank', bedroomCan: 'clank', bedroomMug: 'rattle', bedroomPlate: 'rattle', bedroomJar: 'rattle', bedroomBowl: 'rattle', bedroomPizzaBox: 'crinkle'
  });
  // something soft (clothes, books) in a color of its own: grippy, and the cutter goes through it fast
  const soft = (x0, y0, z0, x1, y1, z1, rgb, pat) => { const b = box(x0, y0, z0, x1, y1, z1, 'W', rgb, pat || T.weave); b.cut = 1; return b; };
  const DARK = [0.10, 0.09, 0.08];
  L.food = L.food || [];

  // ================= by the nightstand: the power strip and its cords =================
  box(198, 26, 212.6, 204, 36, 213, 'S', 'bedroomPlastic'); box(200.2, 32, 212.55, 201.8, 34, 212.6, 'D', DARK);          // the outlet, its top socket empty
  box(199.4, 27.4, 209.6, 202.6, 31, 212.6, 'S', 'bedroomPlastic');                                                       // the strip's plug in the bottom one
  box(200.6, 0.8, 209.9, 201.4, 27.4, 210.7, 'D', 'bedroomCord'); box(194, 0, 209.9, 201.4, 0.8, 210.7, 'S', 'bedroomCord');   // its cord, down and along to the strip
  box(172, 0, 206.5, 194, 3.2, 211.5, 'S', 'bedroomPlastic'); box(189.6, 3.2, 207.6, 192.6, 3.6, 210.4, 'D', 'bedroomSwitch');  // the strip, its switch lit
  // the lamp: its plug at the strip's west end, the cord along the wall under the nightstand and up its west side to the lamp
  box(172, 3.2, 208.4, 175, 6, 211.2, 'S', 'bedroomPlastic'); box(171.3, 0.7, 208.5, 172, 4.6, 209.2, 'D', 'bedroomCordBrown');
  box(130.3, 0, 208.5, 172, 0.7, 209.2, 'S', 'bedroomCordBrown'); box(130.3, 0.7, 208.5, 131, 62.3, 209.2, 'D', 'bedroomCordBrown');
  box(130.3, 62, 208.5, 139.1, 62.3, 209.2, 'D', 'bedroomCordBrown'); box(138.4, 62, 207, 139.1, 62.3, 208.5, 'D', 'bedroomCordBrown');
  // the phone charger: the brick on the strip, its cord hanging up the nightstand's east side to the phone on top
  box(177, 3.2, 207, 180.6, 6.8, 210.8, 'S', 'bedroomPlastic'); box(171.2, 3.2, 207.4, 177, 3.9, 208.1, 'D', 'bedroomCord');
  box(171.2, 3.9, 207.4, 171.9, 62.35, 208.1, 'D', 'bedroomCord'); box(165.4, 62, 207.4, 171.9, 62.35, 208.1, 'D', 'bedroomCord');
  box(151.4, 62, 204.4, 165.4, 62.9, 211.4, 'S', 'bedroomPhone'); box(152, 62.9, 205, 164.8, 62.95, 210.8, 'D', 'bedroomScreen');
  box(163.6, 62.95, 209.6, 164.2, 63, 210.2, 'D', 'bedroomLed');                                                          // a message waiting

  // ================= the wall shelves over the reading chair =================
  const bracket = (z, top) => { box(391.6, top - 12, z, 393, top - 1.4, z + 1.4, 'S', 'bedroomBracket'); box(381, top - 1.4, z, 393, top, z + 1.4, 'S', 'bedroomBracket'); };
  box(378, 104, 157, 393, 106, 210, 'W', 'bedroomShelf'); bracket(163, 104); bracket(203, 104);                         // the low board, a hop from the chair's back
  box(378, 116, 114, 393, 118, 153, 'W', 'bedroomShelf'); bracket(118, 116); bracket(147, 116);                         // the high board, a hop up from the low one
  // on the low one: a cold mug, mould on the coffee, and a plate of toast crusts (old food); books at the south end
  box(382.6, 106, 169.6, 389.4, 115.5, 175.4, 'S', 'bedroomMug'); box(383.2, 106, 169, 388.8, 115.4, 176, 'S', 'bedroomMug');
  box(380.8, 108.5, 171.6, 382.6, 113.5, 173.4, 'S', 'bedroomMug');
  box(383.3, 115.5, 170.2, 388.7, 115.55, 174.8, 'D', 'bedroomCoffee'); box(384.5, 115.55, 171, 386.6, 115.6, 173.2, 'D', 'bedroomMould');
  box(379.5, 106, 176.5, 391.5, 106.6, 186.5, 'S', 'bedroomPlate');
  box(381, 106.6, 178, 390, 107.8, 179.2, 'W', 'bedroomToast'); box(388.8, 106.6, 179.2, 390, 107.8, 185, 'W', 'bedroomToast');
  box(382, 106.6, 181, 386, 106.65, 184.5, 'D', 'bedroomCrumb');
  L.food.push({ x: 385.5, y: 106, z: 178, zone: 'On the bedroom shelf', what: 'toast crusts' });
  { let z = 198.5; for (const [t, h, d, rgb] of [[2.8, 20, 13, [0.56, 0.16, 0.14]], [2.2, 17, 12, [0.16, 0.22, 0.38]], [3.4, 21, 14, [0.22, 0.38, 0.26]], [2.6, 18.5, 12.5, [0.80, 0.66, 0.30]]]) { soft(392.5 - d, 106, z, 392.5, 106 + h, z + t, rgb, T.plain); z += t; } }
  // on the high one: a jar half full of coins, coins by it, two trophies
  box(381, 118, 115.5, 389, 124, 123.5, 'S', 'bedroomCoins'); box(381, 124, 115.5, 389, 130, 123.5, 'S', 'bedroomJar'); box(380.6, 130, 115.1, 389.4, 131.6, 123.9, 'S', 'bedroomJarLid');
  box(379, 118, 125, 381, 118.25, 127, 'D', 'bedroomCoins'); box(379.4, 118, 128.4, 381.2, 118.25, 130.2, 'D', 'bedroomCoins');
  box(382, 118, 127.5, 390, 121, 135.5, 'W', 'bedroomTrophyBase'); box(381.95, 118.8, 129.5, 382, 120.2, 133.5, 'D', 'bedroomTrophy');        // a cup, a plate on its base
  box(385.2, 121, 130.7, 386.8, 125.5, 132.3, 'S', 'bedroomTrophy'); box(383.5, 125.5, 129, 388.5, 127.5, 134, 'S', 'bedroomTrophy'); box(382.5, 127.5, 128, 389.5, 133, 135, 'S', 'bedroomTrophy');
  box(385.3, 128.5, 126.4, 386.7, 132, 128, 'S', 'bedroomTrophy'); box(385.3, 128.5, 135, 386.7, 132, 136.6, 'S', 'bedroomTrophy');
  box(382, 118, 138.5, 390, 120.5, 145.5, 'W', 'bedroomTrophyBase'); box(384, 120.5, 140, 388, 129, 144, 'S', 'bedroomTrophy');                 // a figure on a column, an arm up
  box(385, 129, 141, 387, 134, 143, 'S', 'bedroomTrophy'); box(385.3, 134, 141.3, 386.7, 135.6, 142.7, 'S', 'bedroomTrophy'); box(385.6, 132.5, 143, 386.4, 137, 143.8, 'S', 'bedroomTrophy');

  // ================= on the floor =================
  // a cereal bowl on the rug by the bed (old food): hollow, the corners cut, dried milk and soggy flakes in it, the spoon beside it
  box(146, 0.6, 104, 154, 1.4, 112, 'S', 'bedroomBowl'); box(144.4, 1.4, 102.4, 155.6, 2.2, 113.6, 'S', 'bedroomBowl');
  box(145.4, 1.4, 101.6, 154.6, 6.6, 102.4, 'S', 'bedroomBowl'); box(145.4, 1.4, 113.6, 154.6, 6.6, 114.4, 'S', 'bedroomBowl');
  box(143.6, 1.4, 103.4, 144.4, 6.6, 112.6, 'S', 'bedroomBowl'); box(155.6, 1.4, 103.4, 156.4, 6.6, 112.6, 'S', 'bedroomBowl');
  for (const [x, z] of [[144.2, 102.2], [154.6, 102.2], [144.2, 112.6], [154.6, 112.6]]) box(x, 2.2, z, x + 1.2, 6.5, z + 1.2, 'S', 'bedroomBowl');
  box(144.6, 2.2, 102.6, 155.4, 2.25, 113.4, 'D', 'bedroomMilk');
  box(146, 2.2, 104, 150, 3, 108, 'W', 'bedroomCereal'); box(151, 2.2, 109, 154, 2.8, 112, 'W', 'bedroomCereal');
  box(156.6, 0.6, 109.4, 160, 1.3, 111.8, 'S', 'bedroomSteel'); box(160, 0.6, 110, 171, 1, 111.2, 'S', 'bedroomSteel');
  L.food.push({ x: 150, y: 0.6, z: 108, zone: 'Bedroom', what: 'cereal bowl' });
  // half a cookie and its crumbs; a candy wrapper on the carpet by the duvet's hem
  box(161, 0.6, 95.5, 166.5, 1.5, 100, 'W', 'bedroomCookie'); box(161.6, 0.6, 94.6, 165.9, 1.4, 101, 'W', 'bedroomCookie');
  for (const [x, z, s] of [[158, 102, 1.2], [167, 104, 1], [160, 90, 1.4]]) box(x, 0.6, z, x + s, 0.6 + s * 0.25, z + s, 'D', 'bedroomCrumb');
  box(133, 0, 118, 138.5, 0.12, 121.5, 'D', 'bedroomWrapper'); box(131.8, 0, 118.9, 133, 0.2, 120.6, 'D', 'bedroomWrapper'); box(138.5, 0, 118.9, 139.7, 0.2, 120.6, 'D', 'bedroomWrapper');
  // an open pizza box (old food): the tray with two crusts and grease, its lid flat beside it; a soda can on its side in a spill
  box(290, 0, 124, 326, 0.5, 160, 'W', 'bedroomPizzaBox');
  box(290, 0.5, 124, 326, 4, 124.5, 'W', 'bedroomPizzaBox'); box(290, 0.5, 159.5, 326, 4, 160, 'W', 'bedroomPizzaBox');
  box(290, 0.5, 124.5, 290.5, 4, 159.5, 'W', 'bedroomPizzaBox'); box(325.5, 0.5, 124.5, 326, 4, 159.5, 'W', 'bedroomPizzaBox');
  box(254.5, 0, 124, 290, 0.5, 160, 'W', 'bedroomPizzaBox'); box(262, 0.5, 134, 278, 0.55, 150, 'D', 'bedroomGrease');
  box(326, 1, 132, 326.05, 3.5, 152, 'D', 'bedroomPizzaPrint');
  box(296, 0.5, 128, 310, 0.55, 140, 'D', 'bedroomGrease'); box(310, 0.5, 144, 318, 0.55, 152, 'D', 'bedroomGrease');
  box(298, 0.5, 145, 301.5, 2.6, 152, 'W', 'bedroomCrust'); box(301.5, 0.5, 150.5, 307, 2.6, 154.5, 'W', 'bedroomCrust'); box(307, 0.5, 152.5, 313, 2.6, 156, 'W', 'bedroomCrust');
  box(314, 0.5, 129, 320, 2.4, 132.5, 'W', 'bedroomCrust'); box(320, 0.5, 131, 323.5, 2.4, 137, 'W', 'bedroomCrust'); box(320.5, 0.5, 137, 324, 2.4, 143, 'W', 'bedroomCrust');
  L.food.push({ x: 311, y: 0.5, z: 142, zone: 'Bedroom', what: 'pizza crusts' });
  box(330, 0.8, 166.4, 342, 5.8, 173.2, 'S', 'bedroomCan'); box(330.05, 0, 167.2, 341.95, 6.6, 172.4, 'S', 'bedroomCan');
  box(342, 1.2, 167.6, 342.08, 5.4, 172, 'D', 'bedroomSteel'); box(342.1, 0, 164.5, 351, 0.05, 176, 'D', 'bedroomSpill');
  // laundry heaped by the basket: jeans (a leg trailing), a towel, a T-shirt, a sleeve hanging off, a balled sock on top
  soft(229, 0, 123, 251, 2.4, 145, [0.22, 0.32, 0.52]); soft(232, 0, 145, 240, 2, 158, [0.22, 0.32, 0.52]);
  soft(231.5, 2.4, 125.5, 248, 4.8, 142, [0.30, 0.52, 0.42]); soft(233, 4.8, 127.5, 247.5, 6.8, 139, [0.84, 0.84, 0.82]);
  soft(248, 0, 131, 253, 4.2, 135, [0.66, 0.20, 0.20]); soft(237, 6.8, 131, 241, 10, 135, [0.88, 0.86, 0.80]);
  // a sock dropped on the way to bed
  soft(206, 0, 171, 220, 1.3, 177.5, [0.80, 0.78, 0.74]); soft(217.5, 0, 177.5, 224, 1.3, 187, [0.80, 0.78, 0.74]);
  // sneakers kicked off by the hall wall: one upright, one on its side
  box(236, 0, 180, 246, 1.6, 207, 'W', 'bedroomSole'); box(236.6, 1.6, 189, 245.4, 8.5, 206.4, 'W', 'bedroomSneaker'); box(237, 1.6, 180.6, 245, 5, 189, 'W', 'bedroomSneaker');
  box(238.2, 8.5, 196, 243.8, 8.55, 205.2, 'D', DARK); box(238.6, 5, 188.95, 243.4, 8.2, 189, 'D', 'bedroomSole'); box(236.55, 3, 192, 236.6, 6.5, 202, 'D', 'bedroomStripe');
  box(258.4, 0, 178, 260, 10, 205, 'W', 'bedroomSole'); box(249.5, 0.5, 186, 258.4, 9.4, 204.4, 'W', 'bedroomSneaker'); box(253, 1, 178.6, 258.4, 9, 186, 'W', 'bedroomSneaker');
  box(249.45, 2, 194, 249.5, 8, 203.6, 'D', DARK); box(251, 9.4, 190, 257, 9.45, 201, 'D', 'bedroomStripe');
  box(260, 1, 179.5, 260.05, 9, 190.5, 'D', [0.46, 0.45, 0.43]); box(260, 1.5, 193.5, 260.05, 8.5, 203.5, 'D', [0.46, 0.45, 0.43]);    // its tread, forefoot and heel
  // a backpack slumped against the east wall: its body, the rounded top, a front pocket and its zip, the handle loop
  box(378, 0, 86, 392, 30, 110, 'W', 'bedroomPack'); box(379, 30, 88, 391.5, 34, 108, 'W', 'bedroomPack');
  box(374.5, 3, 90, 378, 17, 106, 'W', 'bedroomPackPocket'); box(374.45, 15, 91, 374.5, 15.6, 105, 'D', 'bedroomSteel');
  box(384, 34, 95, 386, 37, 101, 'W', 'bedroomPack');

  // ================= under the bed: an apple core standing on end (old food) =================
  box(48, 0, 178, 54, 2, 184, 'W', 'bedroomAppleSkin'); box(48.5, 2, 178.5, 53.5, 3, 183.5, 'W', 'bedroomApple');
  box(49.5, 3, 179.5, 52.5, 6, 182.5, 'W', 'bedroomApple'); box(48.5, 6, 178.5, 53.5, 7.5, 183.5, 'W', 'bedroomApple');
  box(48, 7.5, 178, 54, 8.5, 184, 'W', 'bedroomAppleSkin'); box(50.7, 8.5, 180.7, 51.3, 10.5, 181.3, 'W', 'bedroomStem');
  box(38, 0.06, 170, 44, 0.16, 173, 'D', 'bedroomWrapper');
  L.food.push({ x: 51, y: 0, z: 181, zone: 'Under the bed', what: 'apple core' });

  // ================= the closet =================
  // a broom standing against the front wall in the west end, its bristles on the floor
  box(249, 0, 60.5, 275, 6, 65.5, 'W', 'bedroomBristle'); box(251, 6, 60.8, 273, 11, 65.2, 'W', 'bedroomBristle');
  box(252, 11, 61, 272, 14, 65, 'W', 'bedroomBroomBand'); box(259, 14, 61.5, 265, 17, 64.5, 'W', 'bedroomHandle');
  box(260.7, 17, 61.7, 263.3, 132, 64.3, 'W', 'bedroomHandle'); box(260.5, 132, 61.5, 263.5, 134.5, 64.5, 'S', 'bedroomSteel');
  // a sleeve of crackers torn open by the mouse hole, crackers spilt from its end (old food: silverfish, moths and larvae come to it)
  box(248.5, 0.4, 33.1, 258.5, 2.8, 38.4, 'W', 'bedroomSleeve'); box(248.55, 0, 33.6, 258.45, 3.2, 37.9, 'W', 'bedroomSleeve');
  box(259, 0, 34, 263.6, 0.5, 38.6, 'W', 'bedroomCracker'); box(260.5, 0, 39, 265.1, 0.5, 43.6, 'W', 'bedroomCracker'); box(255, 0, 39.5, 257.4, 0.5, 42, 'W', 'bedroomCracker');
  box(263.6, 0, 35, 268, 0.05, 38, 'D', 'bedroomCrumb');
  L.food.push({ x: 257, y: 0, z: 37, zone: 'Closet', what: 'crackers', kinds: ['silverfish', 'moth', 'larva'] });

  // ================= what the game needs to know =================
  L.zones.unshift({ name: 'On the bedroom shelf', x0: 376, y0: 104, z0: 112, x1: 393, y1: 140, z1: 211 });
})();
