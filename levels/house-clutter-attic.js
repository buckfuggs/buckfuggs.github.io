// The household things lying about the attic and the crawl space, a part of levels/house.js (its header has the recipe), after
// their furniture (levels/house-attic.js, levels/house-crawl.js). Things put up there and forgotten, and what the bugs live on.
//
//   the attic (on the deck of boards, top 254)
//     an old bookcase, its back gone, north of the hatch (x 284-344, z 236-262): jars of preserves, a paint can, books, a shoebox;
//       on its second shelf (top 280) a jar of jam fallen on its side, the jam run out of it, its lid down on the boards; a stack of
//       magazines in front to climb onto the shelves from
//     a broken broom stood on its bristles by the middle post, the snapped-off end of its handle lying by the hatch's lid
//     a carton of Christmas lights, open, the tangle hanging over its side and one strand across the boards to its plug
//     an old table lamp with its shade still on, its cloth cord run out to the plug
//     a box of crackers chewed open by mice, crackers and crumbs out through the hole; a mouse trap set beside it
//     a sack of birdseed fallen over and torn at the bottom, the seed run out across the boards
//     old wiring run along the ridge, with a bare bulb on a pull string; down the east post through a junction box to the boards
//   the crawl space (on the dirt, top -68)
//     a workman's lunch left by the drain pipes: the bag, the fries spilled, the wrapper, a cup with its straw
//     an apple core going rotten
//     a shelf against the back foundation, its middle board snapped and half of it down on the dirt: cans, jars, nails
//     old wiring along a joist, come loose and down to the dirt, on to a junction box with its cover gone
// The old food is in L.food: the places the small bugs gather to feed (the crackers, the birdseed, the jam, the fries, the apple core).
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('atticPine', [0.62, 0.47, 0.30], T.wood, 2); paint('atticOldPine', [0.46, 0.37, 0.25], T.wood, 2); paint('atticSplinter', [0.84, 0.70, 0.48], T.timber, 2);
  paint('atticPickles', [0.40, 0.54, 0.26], T.glass); paint('atticPeaches', [0.86, 0.52, 0.18], T.glass); paint('atticBeets', [0.42, 0.10, 0.18], T.glass);
  paint('atticJam', [0.46, 0.06, 0.10], T.glass); paint('atticJamSpill', [0.52, 0.08, 0.12], T.glass); paint('atticJarClear', [0.66, 0.72, 0.68], T.glass);
  paint('atticLid', [0.76, 0.64, 0.34], T.metal); paint('atticPaint', [0.40, 0.50, 0.60], T.metal); paint('atticRust', [0.50, 0.27, 0.13], T.metal);
  paint('atticBooks', [0.30, 0.18, 0.12], T.plain, 1); paint('atticBooksB', [0.20, 0.30, 0.42], T.plain, 1); paint('atticShoebox', [0.80, 0.74, 0.62], T.plain, 1);
  paint('atticShoeLid', [0.66, 0.20, 0.16], T.plain, 1); paint('atticMags', [0.90, 0.76, 0.20], T.plain, 1); paint('atticMagsB', [0.86, 0.68, 0.16], T.plain, 1);
  paint('atticPages', [0.95, 0.93, 0.86], T.plain); paint('atticPhoto', [0.24, 0.34, 0.30], T.plaster);
  paint('atticBristle', [0.80, 0.65, 0.34], T.weave, 1); paint('atticThread', [0.64, 0.12, 0.10], T.plain); paint('atticBroomCap', [0.22, 0.42, 0.30], T.metal);
  paint('atticHandle', [0.68, 0.22, 0.14], T.wood, 2);
  paint('atticCarton', [0.66, 0.51, 0.32], T.plain, 1); paint('atticTangle', [0.14, 0.32, 0.16], T.weave, 1); paint('atticWire', [0.12, 0.30, 0.14], T.plain, 1);
  paint('atticPlug', [0.10, 0.26, 0.12], T.plain); paint('atticProng', [0.80, 0.76, 0.62], T.metal);
  paint('atticBulbR', [0.95, 0.20, 0.16], T.glass); paint('atticBulbG', [0.22, 0.80, 0.32], T.glass); paint('atticBulbB', [0.24, 0.40, 0.96], T.glass);
  paint('atticBulbY', [0.98, 0.82, 0.24], T.glass); paint('atticBulbO', [0.98, 0.52, 0.14], T.glass);
  paint('atticBrass', [0.72, 0.58, 0.30], T.metal); paint('atticGlaze', [0.50, 0.64, 0.68], T.plain); paint('atticShade', [0.86, 0.80, 0.62], T.weave, 1);
  paint('atticCord', [0.42, 0.29, 0.18], T.weave, 1); paint('atticBakelite', [0.28, 0.16, 0.10], T.plain);
  paint('atticCrackerBox', [0.78, 0.16, 0.12], T.plain, 1); paint('atticLabel', [0.94, 0.90, 0.78], T.plain); paint('atticHole', [0.05, 0.04, 0.03], T.plain);
  paint('atticSleeve', [0.90, 0.88, 0.80], T.plaster, 1); paint('atticSaltine', [0.88, 0.72, 0.44], T.plaster); paint('atticCrumb', [0.82, 0.66, 0.40], T.plain);
  paint('atticTrapWood', [0.82, 0.70, 0.50], T.wood, 2); paint('atticSteel', [0.62, 0.62, 0.60], T.metal);
  paint('atticSack', [0.70, 0.57, 0.38], T.plaster, 1); paint('atticSackTop', [0.62, 0.50, 0.33], T.plaster, 1); paint('atticSackPrint', [0.22, 0.40, 0.64], T.plain);
  paint('atticSeed', [0.64, 0.54, 0.34], T.dirt); paint('atticSunflower', [0.16, 0.14, 0.12], T.plain);
  paint('atticCable', [0.16, 0.15, 0.13], T.weave, 1); paint('atticStaple', [0.66, 0.66, 0.64], T.metal); paint('atticJBox', [0.46, 0.48, 0.48], T.metal);
  paint('atticJBoxCover', [0.56, 0.58, 0.58], T.metal); paint('atticPorcelain', [0.90, 0.88, 0.82], T.plain); paint('atticBulbDead', [0.80, 0.78, 0.70], T.glass);
  paint('atticString', [0.82, 0.78, 0.66], T.plain); paint('atticCopper', [0.86, 0.50, 0.26], T.metal);
  paint('atticBag', [0.68, 0.52, 0.33], T.plaster, 1); paint('atticLogo', [0.82, 0.14, 0.10], T.plain); paint('atticFryBox', [0.86, 0.13, 0.10], T.plain, 1);
  paint('atticFries', [0.96, 0.80, 0.36], T.plain); paint('atticWrapper', [0.90, 0.84, 0.62], T.plaster, 1); paint('atticCup', [0.92, 0.92, 0.88], T.plain, 1);
  paint('atticCupLid', [0.96, 0.96, 0.94], T.plain); paint('atticStraw', [0.90, 0.32, 0.30], T.plain);
  paint('atticApple', [0.50, 0.14, 0.08], T.plain, 1); paint('atticCore', [0.60, 0.40, 0.20], T.plaster, 1); paint('atticStem', [0.24, 0.16, 0.08], T.plain);
  paint('atticRot', [0.15, 0.10, 0.05], T.plain); paint('atticNail', [0.50, 0.50, 0.50], T.metal);
  // what clatters when he walks into it fast or lands on it (js/clutter-noise.js): colour name, sound
  Object.assign(L.NOISE || (L.NOISE = {}), {
    atticLid: 'clank', atticPaint: 'clank', atticRust: 'clank', atticSteel: 'clank', atticJarClear: 'rattle', atticPickles: 'rattle', atticPeaches: 'rattle', atticBeets: 'rattle', atticJam: 'rattle', atticCup: 'rattle', atticBulbDead: 'rattle',
    atticMags: 'crinkle', atticMagsB: 'crinkle', atticCrackerBox: 'crinkle', atticSleeve: 'crinkle', atticBag: 'crinkle', atticWrapper: 'crinkle', atticFryBox: 'crinkle'
  });
  L.food = L.food || [];
  const D = 254, G = -68;                                          // the deck's top; the dirt's top

  // a jar standing: glass (its color is what is in it) and a lid
  const jar = (x, z, w, y, h, c) => { box(x, y, z, x + w, y + h, z + w, 'S', c); box(x + 0.5, y + h, z + 0.5, x + w - 0.5, y + h + 1.5, z + w - 0.5, 'S', 'atticLid'); };
  // a can standing, round: two boxes crossed (the second a hair lower, so their tops do not lie in one plane)
  const can = (x, z, w, y, h, c) => { const k = w * 0.15; box(x, y, z + k, x + w, y + h, z + w - k, 'S', c); box(x + k, y, z, x + w - k, y + h - 0.1, z + w, 'S', c); };
  // a can or cup lying along x, round across: two boxes crossed, its middle at (y, z), d across
  const rollX = (x0, x1, y, z, d, mat, c) => { const r = d / 2, q = d * 0.32; box(x0, y - r, z - q, x1, y + r, z + q, mat, c); box(x0 + 0.1, y - q, z - r, x1 - 0.1, y + q, z + r, mat, c); };
  const bulb = (x0, y0, z0, x1, y1, z1, i) => box(x0, y0, z0, x1, y1, z1, 'D', ['atticBulbR', 'atticBulbG', 'atticBulbB', 'atticBulbY', 'atticBulbO'][i % 5]);

  // ================= the attic =================
  // ---- the old bookcase, north of the hatch: shelves at 257, 280 and 304, the top at 334 (the roof is 346 over it) ----
  box(284, D, 236, 286, 331, 262, 'W', 'atticPine'); box(342, D, 236, 344, 331, 262, 'W', 'atticPine');
  box(283, 331, 235, 345, 334, 263, 'W', 'atticPine');
  for (const y of [D, 277, 301]) box(286, y, 236, 342, y + 3, 262, 'W', 'atticPine');
  can(290, 242, 11, 257, 12, 'atticPaint'); box(291, 269, 243, 300, 269.3, 252, 'D', 'atticLid');                 // a quart of paint
  box(318, 257, 241, 338, 263, 256, 'W', 'atticBooks'); box(320, 263, 242, 335, 266.5, 254.5, 'W', 'atticBooksB');   // old books lying
  jar(287.5, 245, 8, 280, 12, 'atticPickles');
  box(321, 280, 245.5, 329.5, 286.5, 252.5, 'S', 'atticJam'); box(319.8, 280.8, 246.5, 321, 285.7, 251.5, 'S', 'atticJam');   // a jar of jam on its side, its mouth west
  box(309, 280, 243, 320, 280.35, 255, 'D', 'atticJamSpill');                                                      // the jam run out over the shelf
  box(330, D, 265, 337, D + 0.8, 272, 'D', 'atticLid');                                                            // its lid, fallen to the boards
  for (const [x, c] of [[288, 'atticBeets'], [298.5, 'atticPeaches'], [309, 'atticPickles']]) jar(x, 245, 8, 304, 12, c);
  box(300, 334, 242, 330, 340, 256, 'W', 'atticShoebox'); box(299.5, 340, 241.5, 330.5, 342.5, 256.5, 'W', 'atticShoeLid');
  box(298, D, 264, 316, 262, 280, 'W', 'atticMags'); box(299, 262, 264.5, 315, 266, 278.5, 'W', 'atticMagsB');        // magazines stacked in front: a step up
  box(298, 257, 280, 316, 257.6, 280.15, 'D', 'atticPages'); box(298, 259.8, 280, 316, 260.4, 280.15, 'D', 'atticPages');
  box(299, 263.6, 278.5, 315, 264.2, 278.65, 'D', 'atticPages'); box(301.5, 266, 266.5, 312.5, 266.12, 276.5, 'D', 'atticPhoto');   // the top one's cover
  L.food.push({ x: 315, y: 280, z: 249, zone: 'Attic', what: 'jam' });

  // ---- a broken broom stood on its bristles by the middle post; the end of its handle lies by the hatch's lid ----
  box(467, D, 305, 477.5, 262, 335, 'W', 'atticBristle'); box(468.5, 262, 307, 476.5, 270, 333, 'W', 'atticBristle');
  box(468.3, 265, 306.8, 476.7, 266.2, 333.2, 'D', 'atticThread');                                                 // a row of stitching across them
  box(469.5, 270, 310, 475.5, 274, 330, 'S', 'atticBroomCap');
  box(471.3, 274, 318.8, 473.7, 336, 321.2, 'W', 'atticHandle');
  box(471.3, 336, 318.8, 472.4, 341, 320.2, 'W', 'atticSplinter'); box(472.4, 336, 319.6, 473.7, 338.5, 321.2, 'W', 'atticSplinter');
  box(418, D, 286, 462, D + 2, 288.4, 'W', 'atticHandle'); box(462, D, 286.3, 465.5, D + 1.4, 287.8, 'W', 'atticSplinter');

  // ---- a carton of Christmas lights, open: the tangle in it, over its side, and one strand across the boards to the plug ----
  box(738, D, 348, 772, 272, 348.8, 'W', 'atticCarton'); box(738, D, 381.2, 772, 272, 382, 'W', 'atticCarton');
  box(738, D, 348.8, 738.8, 272, 381.2, 'W', 'atticCarton'); box(771.2, D, 348.8, 772, 272, 381.2, 'W', 'atticCarton');
  box(772, D, 348, 788, D + 0.4, 382, 'D', 'atticCarton');                                                         // a flap folded out
  box(739.5, D, 349.5, 770.5, 266, 380.5, 'W', 'atticTangle'); box(746, 266, 354, 764, 271.5, 374, 'W', 'atticTangle');
  box(747, 270, 346, 759, 274, 352, 'W', 'atticTangle'); box(748.5, 259, 346, 757.5, 270, 347.9, 'W', 'atticTangle');   // over the rim and down the outside
  box(752.7, D + 0.6, 346.6, 753.3, 259, 347.2, 'D', 'atticWire');
  box(752.7, D, 300, 753.3, D + 0.6, 347.2, 'S', 'atticWire'); box(718, D, 300, 752.7, D + 0.6, 300.6, 'S', 'atticWire');
  box(713, D, 297.8, 718, D + 3, 302.8, 'S', 'atticPlug');
  box(710.5, D + 1, 298.8, 713, D + 1.8, 299.3, 'D', 'atticProng'); box(710.5, D + 1, 301.3, 713, D + 1.8, 301.8, 'D', 'atticProng');
  // the bulbs: lying on the tangle, sticking out of its side; along the strand each on its socket, pointing off to one side and the other
  [[741, 266, 351.3, 743.6, 267.4, 352.7], [766.3, 266, 358, 767.7, 267.4, 360.6], [741.8, 266, 375, 743.2, 267.4, 377.6], [765, 266, 377.3, 767.6, 267.4, 378.7],
    [749, 271.5, 357.3, 751.6, 272.9, 358.7], [759.3, 271.5, 368, 760.7, 272.9, 370.6], [750, 274, 348.3, 752.6, 275.4, 349.7],
    [750.3, 262.3, 343.4, 751.7, 263.7, 346], [754.8, 266.3, 343.4, 756.2, 267.7, 346]].forEach((b, i) => bulb(...b, i));
  [[338, 1], [326, -1], [314, 1]].forEach(([z, s], i) => { const x = 753 + s * 0.3; box(Math.min(x, x + s), D, z - 0.5, Math.max(x, x + s), D + 1.1, z + 0.5, 'D', 'atticPlug');
    bulb(Math.min(x + s, x + s * 3.6), D + 0.05, z - 0.7, Math.max(x + s, x + s * 3.6), D + 1.45, z + 0.7, i + 2); });
  [[744, 1], [734, -1], [724, 1]].forEach(([x, s], i) => { const z = 300.3 + s * 0.3; box(x - 0.5, D, Math.min(z, z + s), x + 0.5, D + 1.1, Math.max(z, z + s), 'D', 'atticPlug');
    bulb(x - 0.7, D + 0.05, Math.min(z + s, z + s * 3.6), x + 0.7, D + 1.45, Math.max(z + s, z + s * 3.6), i + 4); });

  // ---- an old table lamp, its shade on, its cloth cord run out to the plug ----
  box(303, D, 347, 321, D + 3, 361, 'S', 'atticBrass'); box(305, D, 345, 319, D + 2.9, 363, 'S', 'atticBrass');
  box(307, 257, 349, 317, 279, 359, 'S', 'atticGlaze'); box(308.5, 279, 350.5, 315.5, 283, 357.5, 'S', 'atticGlaze');
  box(310.8, 283, 352.8, 313.2, 292, 355.2, 'S', 'atticBrass');
  box(298, 288, 340, 326, 299, 368, 'W', 'atticShade'); box(301, 299, 343, 323, 305, 365, 'W', 'atticShade');
  box(321, D, 354, 346, D + 1, 355, 'W', 'atticCord'); box(345, D, 355, 346, D + 1, 384, 'W', 'atticCord');
  box(343, D, 384, 348.5, D + 3.2, 389, 'S', 'atticBakelite');
  box(344.4, D + 1, 389, 345, D + 2.2, 391.4, 'D', 'atticProng'); box(346.6, D + 1, 389, 347.2, D + 2.2, 391.4, 'D', 'atticProng');

  // ---- a box of crackers chewed open: the sleeve dragged out through the hole, crackers and crumbs; a mouse trap set by it ----
  box(650, D, 296, 676, 261, 317, 'W', 'atticCrackerBox'); box(656, 261, 299.5, 670, 261.15, 313.5, 'D', 'atticLabel');
  box(649.85, 255.4, 300, 650, 260, 312, 'D', 'atticHole');
  box(642, D, 301.5, 650, 258.5, 310.5, 'W', 'atticSleeve');
  for (const [x, z, w] of [[632, 303, 5.5], [636.5, 311.5, 5.5], [626, 296.5, 3]]) box(x, D, z, x + w, D + 0.6, z + 5.5, 'D', 'atticSaltine');
  for (const [x, z, s] of [[628, 307, 1.2], [630.5, 313, 0.8], [623.5, 303.5, 1], [640, 298.5, 0.7], [626.5, 318, 1.3], [643, 314.5, 0.9], [620.5, 310, 0.6], [638.5, 306, 0.8]])
    box(x, D, z, x + s, D + 0.2 + s * 0.6, z + s * 0.9, 'D', 'atticCrumb');
  L.food.push({ x: 633, y: D, z: 308, zone: 'Attic', what: 'crackers', kinds: ['silverfish', 'roach', 'ant'] });
  box(684, D, 322, 694, D + 1, 326.6, 'W', 'atticTrapWood');
  box(684.5, D + 1, 322.3, 685, D + 1.5, 326.3, 'D', 'atticSteel'); box(685, D + 1.4, 324.1, 691, D + 1.7, 324.5, 'D', 'atticSteel');   // the bar, set; the arm holding it
  box(688, D + 1, 322.7, 689.6, D + 2.3, 325.9, 'S', 'atticSteel'); box(690.8, D + 1, 323.3, 693.2, D + 1.3, 325.3, 'S', 'atticBrass');   // the spring; the bait pedal, licked clean

  // ---- a sack of birdseed fallen over, torn at the bottom, the seed run out (the moths have found it) ----
  box(168, D, 244, 200, 264, 268, 'W', 'atticSack'); box(172, 264, 247, 196, 267.5, 265, 'W', 'atticSack');
  box(200, D, 246, 205, 262, 266, 'W', 'atticSackTop');                                                            // its top, rolled over
  box(174, 256, 268, 194, 262.5, 268.15, 'D', 'atticSackPrint');
  box(167.85, 254.3, 252, 168, 257.5, 259, 'D', 'atticHole'); box(167.85, 257.5, 254, 168, 259.2, 257, 'D', 'atticHole');      // the tear, ragged
  box(146, D, 247, 168, D + 0.7, 266, 'D', 'atticSeed'); box(156, D + 0.7, 250, 167.9, D + 2.2, 262, 'D', 'atticSeed');
  for (const [x, z] of [[148, 250], [151.5, 263], [142.5, 256.5], [160, 245], [165, 264.5]]) box(x, D, z, x + 1.8, D + 0.9, z + 0.9, 'D', 'atticSunflower');
  L.food.push({ x: 157, y: D, z: 256, zone: 'Attic', what: 'birdseed', kinds: ['moth', 'larva', 'ant'] });

  // ---- old wiring run along the ridge, a bare bulb on it; down the east post through a junction box, along the boards and off their end ----
  box(122, 373.4, 315, 796, 374.2, 316, 'D', 'atticCable');
  box(557, 366, 315, 563, 375, 321, 'S', 'atticPorcelain'); box(558.5, 361, 316.5, 561.5, 366, 319.5, 'S', 'atticBulbDead');
  box(559.9, 318, 317.9, 560.2, 361, 318.2, 'D', 'atticString');
  box(796, 340, 315, 797, 373.4, 316, 'D', 'atticCable');
  box(791, 330, 312, 798, 340, 320, 'S', 'atticJBox'); box(790.6, 330.6, 312.6, 791, 339.4, 319.4, 'D', 'atticJBoxCover');
  box(796, D + 0.9, 315, 797, 330, 316, 'D', 'atticCable');
  box(796, D, 315, 880, D + 0.9, 316, 'S', 'atticCable'); box(880, 252, 315, 881, D + 0.9, 316, 'D', 'atticCable');

  // ================= the crawl space =================
  // ---- a workman's lunch left by the drain pipes: the bag on its side, the fries spilled out of it, the wrapper, the cup ----
  box(572, G, 124, 602, G + 9, 139, 'W', 'atticBag');
  box(571.85, G + 1, 125.5, 572, G + 8, 137.5, 'D', 'atticHole'); box(579, G + 9, 126.5, 595, G + 9.15, 136.5, 'D', 'atticLogo');
  box(558, G, 129, 568, G + 6, 138, 'W', 'atticFryBox');
  for (const [x, z, w, d] of [[548, 133, 8, 1], [551, 139, 1, 8], [543, 128, 8, 1], [557, 141, 8, 1], [544, 135, 1, 8], [553, 124, 8, 1]]) box(x, G, z, x + w, G + 1, z + d, 'D', 'atticFries');
  box(606, G, 146, 613, G + 5.5, 153, 'W', 'atticWrapper'); box(607.5, G + 4, 144.5, 612, G + 7, 154.5, 'W', 'atticWrapper');      // the wrapper, balled up
  box(580, G, 150, 588, G + 8, 165, 'S', 'atticCup'); box(578.8, G + 1.2, 150.1, 589.2, G + 6.8, 164.9, 'S', 'atticCup');          // the cup on its side
  box(579.5, G + 0.5, 165, 588.5, G + 7.5, 165.6, 'D', 'atticCupLid'); box(583.5, G + 3.5, 165.6, 584.5, G + 4.5, 173, 'D', 'atticStraw');
  L.food.push({ x: 553, y: G, z: 136, zone: 'Crawl space', what: 'fries' });

  // ---- an apple core going rotten, lying on its side ----
  // its two ends: skin outside, the bitten flesh (gone brown) facing the core; round across, two boxes crossed
  for (const [x0, x1, c, k] of [[846, 847.6, 'atticApple', 0], [847.6, 848.6, 'atticCore', 0.5], [851.4, 852.4, 'atticCore', 0.5], [852.4, 854, 'atticApple', 0]]) {
    box(x0, G, 124.5 + k, x1, G + 6 - k, 128.5 - k, 'W', c); box(x0 + 0.05, G + 1 + k, 123.5 + k, x1 - 0.05, G + 5 - k, 129.5 - k, 'W', c);
  }
  box(848.6, G + 1.6, 125, 851.4, G + 4.4, 128, 'W', 'atticCore'); box(854, G + 2.7, 126.2, 856, G + 3.3, 126.8, 'D', 'atticStem');
  box(842, G, 120, 859, G + 0.07, 133, 'D', 'atticRot');
  L.food.push({ x: 850.25, y: G, z: 126.5, zone: 'Crawl space', what: 'apple core', kinds: ['fly', 'larva', 'ant'] });

  // ---- a shelf against the back foundation: its middle board snapped, one half still on its cleat, the other down on the dirt ----
  box(430, G, -12, 432, -32, 2, 'W', 'atticOldPine'); box(488, G, -12, 490, -32, 2, 'W', 'atticOldPine');
  box(430, -32, -12, 490, -30, 2.5, 'W', 'atticOldPine'); box(432, -64, -12, 488, -62, 2, 'W', 'atticOldPine');
  box(432, -48, -12, 458, -46, 2, 'W', 'atticOldPine'); box(458, -47.6, -10, 461, -46.4, 0, 'D', 'atticSplinter');
  box(486, -50, -10, 488, -48, 0, 'W', 'atticOldPine');                                                            // the cleat the other half sat on
  box(462, G, 8, 490, G + 2, 22, 'W', 'atticOldPine'); box(458.5, G, 10, 462, G + 1.4, 19, 'W', 'atticSplinter');
  can(436, -10, 10, -62, 12, 'atticRust'); jar(452, -8, 8, -62, 10, 'atticJarClear');                             // a coffee can of screws, a jar of washers
  jar(440, -8, 7, -46, 9, 'atticJarClear');
  can(438, -9.5, 11, -30, 11, 'atticPaint'); box(439, -19, -7.5, 448, -18.8, -0.5, 'D', 'atticLid');
  rollX(462, 473, -26.5, -3, 7, 'S', 'atticRust');                                                                 // a soup can on its side
  rollX(440, 452, G + 5, 19, 10, 'S', 'atticRust'); box(452, G + 1.5, 15.5, 452.15, G + 8.5, 22.5, 'D', 'atticHole');   // a coffee can fallen, nails out of it
  box(452.5, G, 17.8, 458, G + 0.5, 18.3, 'D', 'atticNail'); box(455, G, 21, 455.5, G + 0.5, 29, 'D', 'atticNail');

  // ---- old wiring stapled along the joist at x 600: a staple gave and it sags to the dirt; on to a junction box without its cover ----
  box(599.4, -14, 262, 600.6, -13, 438, 'D', 'atticCable'); box(599.4, -14, 446, 600.6, -13, 512, 'D', 'atticCable');
  box(599.4, G + 1, 512, 600.6, -14, 513, 'D', 'atticCable'); box(599.4, G, 512, 600.6, G + 1, 540, 'S', 'atticCable');
  box(599.4, G + 1, 539, 600.6, -14, 540, 'D', 'atticCable'); box(599.4, -14, 540, 600.6, -13, 596, 'D', 'atticCable');
  for (const z of [300, 380, 470, 570]) box(599, -14.3, z, 601, -13, z + 0.5, 'D', 'atticStaple');
  box(596, -19, 596, 604, -13, 604, 'S', 'atticJBox'); box(596.5, -19.15, 596.5, 603.5, -19, 603.5, 'D', 'atticHole');
  box(598, -23, 599, 598.6, -19.15, 599.6, 'D', 'atticCopper'); box(601.2, -22, 600.4, 601.8, -19.15, 601, 'D', 'atticCopper');
})();
