// The household things lying about the utility room, a part of levels/house.js (its header has the recipe); the furniture (furnace,
// water heater, washer and dryer, sink, the shelf unit, the mop and bucket) is in levels/house-utility.js. Real sizes, in cm: to the
// player, 6 cm tall, a broom is a tower, a cord a ridge he steps over, a kibble a rock.
//
//   the wall shelf     two pine boards on steel brackets on the south wall east of the door (x 890-946). The lower (top 26, got onto
//                      from the toolbox in front of it): bleach, paint thinner, a box of rags, a jar. The upper (top 108, got onto by
//                      climbing the broom): duct tape, a flashlight, a bag of birdseed torn open, its seed spilled (old food).
//   the broom          standing in front of the shelf: climb its bristles and its handle, and at the top you go over onto the upper board
//   the toolbox        on the floor in front of the lower board, a screwdriver on its lid; the dustpan by it
//   under the shelf    a stack of old newspapers, a gallon of paint
//   the dehumidifier   in the middle of the floor, on an orange extension cord from the outlet on the east wall: a ridge 1.5 high
//                      across the floor
//   the dryer's cord   from behind the dryer along the back wall to its outlet
//   the cat's corner   between the washer and the laundry basket: the bag of cat food torn open, kibble spilled (old food), her bowls
//                      on a mat; the detergent jug by the washer
//   the recycling bin  west of the door; the soda bottle fallen out of it, its sticky puddle (old food)
//   the mousetrap      by the mouse hole in the back wall, sprung, its cheese knocked onto the floor (old food)
// L.food gets the four old foods: where the small bugs gather to feed.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  // colors, with their pattern and what the cutter makes of them (1 soft, 2 wood, none: it cannot cut it). All named utility...
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  const LOUVER = T.uLouver || T.plain;      // slots in a panel (levels/house-utility.js's)
  paint('utilityPine', [0.80, 0.66, 0.46], T.wood, 2); paint('utilityBracket', [0.24, 0.24, 0.26], T.metal);
  paint('utilityWhite', [0.92, 0.92, 0.89], T.plain); paint('utilityBlueCap', [0.16, 0.34, 0.72], T.plain); paint('utilityBlueLabel', [0.22, 0.46, 0.82], T.plain);
  paint('utilityTin', [0.70, 0.71, 0.70], T.metal); paint('utilityRedLabel', [0.78, 0.20, 0.14], T.plain); paint('utilityBlack', [0.09, 0.09, 0.10], T.plain);
  paint('utilityCard', [0.66, 0.50, 0.32], T.plaster, 1); paint('utilityRag', [0.64, 0.30, 0.22], T.weave, 1); paint('utilityRagBlue', [0.30, 0.42, 0.62], T.weave, 1);
  paint('utilityJar', [0.62, 0.68, 0.64], T.glass); paint('utilityTape', [0.66, 0.68, 0.70], T.metal); paint('utilityTorch', [0.88, 0.66, 0.10], T.plain);
  paint('utilityLens', [0.86, 0.88, 0.80], T.glass); paint('utilitySeedBag', [0.84, 0.76, 0.54], T.weave, 1); paint('utilitySeedPrint', [0.30, 0.56, 0.74], T.plain);
  paint('utilitySeed', [0.74, 0.60, 0.34], T.carpet, 1); paint('utilityDark', [0.06, 0.05, 0.05], T.plain);
  paint('utilityBristle', [0.80, 0.64, 0.30], T.timber, 1); paint('utilityStitch', [0.72, 0.14, 0.12], T.plain, 1); paint('utilityHandle', [0.58, 0.40, 0.22], T.timber, 2);
  paint('utilityToolRed', [0.74, 0.12, 0.10], T.metal); paint('utilityToolLid', [0.60, 0.09, 0.07], T.metal); paint('utilitySteel', [0.72, 0.74, 0.76], T.metal);
  paint('utilityYellow', [0.92, 0.76, 0.10], T.plain); paint('utilityPan', [0.20, 0.48, 0.30], T.plain); paint('utilityDust', [0.48, 0.46, 0.43], T.plain);
  paint('utilityNews', [0.80, 0.78, 0.70], T.plaster, 1); paint('utilityNewsTop', [0.86, 0.84, 0.78], T.plain, 1); paint('utilityString', [0.66, 0.56, 0.40], T.plain);
  paint('utilityPaint', [0.34, 0.52, 0.36], T.metal); paint('utilityDrip', [0.88, 0.86, 0.80], T.plain);
  paint('utilityCord', [0.96, 0.50, 0.10], T.plain); paint('utilityCordGrey', [0.32, 0.32, 0.34], T.plain); paint('utilityPlate', [0.90, 0.88, 0.82], T.plain);
  paint('utilityDehum', [0.86, 0.85, 0.80], T.plain); paint('utilityDehumTank', [0.78, 0.78, 0.74], T.plain); paint('utilityGrille', [0.30, 0.31, 0.32], LOUVER);
  paint('utilityLed', [0.35, 1, 0.45], T.glow);
  paint('utilityBin', [0.16, 0.36, 0.72], T.plain); paint('utilityBinFill', [0.50, 0.52, 0.56], T.metal); paint('utilityCanRed', [0.80, 0.12, 0.12], T.metal);
  paint('utilityCanGreen', [0.22, 0.50, 0.26], T.metal); paint('utilityBottle', [0.36, 0.62, 0.42], T.glass); paint('utilitySoda', [0.26, 0.15, 0.07], T.glass);
  paint('utilityCatBag', [0.52, 0.22, 0.46], T.plain, 1); paint('utilityCatBagEnd', [0.40, 0.16, 0.36], T.plain, 1); paint('utilityCatPrint', [0.95, 0.86, 0.40], T.plain);
  paint('utilityCatFace', [0.90, 0.52, 0.18], T.plain); paint('utilityKibble', [0.56, 0.36, 0.20], T.carpet, 1); paint('utilityMat', [0.34, 0.34, 0.40], T.plain);
  paint('utilityBowl', [0.82, 0.30, 0.28], T.plain); paint('utilityBowlBlue', [0.30, 0.54, 0.80], T.plain); paint('utilityWater', [0.34, 0.42, 0.46], T.glass);
  paint('utilityWetFood', [0.40, 0.25, 0.15], T.plain, 1);
  paint('utilityDetergent', [0.96, 0.52, 0.08], T.plain); paint('utilityDetCap', [0.16, 0.26, 0.66], T.plain); paint('utilityDetLabel', [0.96, 0.86, 0.20], T.plain);
  paint('utilityTrap', [0.80, 0.68, 0.48], T.wood, 2); paint('utilityCopper', [0.78, 0.48, 0.28], T.metal); paint('utilityCheese', [0.98, 0.80, 0.26], T.plain, 1);
  paint('utilityLint', [0.68, 0.66, 0.70], T.weave); paint('utilityPaper', [0.94, 0.93, 0.90], T.plain);
  // what clatters when he walks into it fast or lands on it (js/clutter-noise.js): colour name, sound
  Object.assign(L.NOISE || (L.NOISE = {}), {
    utilityTin: 'clank', utilityToolRed: 'clank', utilityToolLid: 'clank', utilitySteel: 'clank', utilityPan: 'clank', utilityPaint: 'clank', utilityCanRed: 'clank', utilityCanGreen: 'clank', utilityJar: 'rattle', utilityBottle: 'rattle', utilityBowl: 'rattle', utilityBowlBlue: 'rattle', utilityKibble: 'rattle',
    utilityNews: 'crinkle', utilityNewsTop: 'crinkle', utilityCatBag: 'crinkle', utilityCatBagEnd: 'crinkle', utilitySeedBag: 'crinkle'
  });
  // Faces the player can touch are kept on whole or half centimetres (see levels/house-utility.js): js/core.js's moveEnt puts him
  // exactly against a face, and on a value a float cannot hold he can end up a hair inside it.
  const half = v => Math.round(v * 2) / 2;
  // a round thing standing up, stepped: three slabs side by side along x, each as deep as the circle is there (none overlaps another)
  const drum = (cx, cz, r, y0, y1, mat, color) => {
    for (const [a, b] of [[-1, -1 / 3], [-1 / 3, 1 / 3], [1 / 3, 1]]) { const m = (a + b) / 2, h = half(r * Math.sqrt(1 - m * m)); box(half(cx + a * r), y0, cz - h, half(cx + b * r), y1, cz + h, mat, color); }
  };
  // a round thing lying along z (its middle cy over the floor), stepped the same way
  const roll = (cx, cy, r, z0, z1, mat, color) => {
    for (const [a, b] of [[-1, -1 / 3], [-1 / 3, 1 / 3], [1 / 3, 1]]) { const m = (a + b) / 2, h = half(r * Math.sqrt(1 - m * m)); box(half(cx + a * r), cy - h, z0, half(cx + b * r), cy + h, z1, mat, color); }
  };
  // a hollow box with an open top: a floor t thick and four walls
  const tub = (x0, y0, z0, x1, y1, z1, t, mat, color) => {
    box(x0, y0, z0, x1, y0 + t, z1, mat, color);
    box(x0, y0 + t, z0, x1, y1, z0 + t, mat, color); box(x0, y0 + t, z1 - t, x1, y1, z1, mat, color);
    box(x0, y0 + t, z0 + t, x0 + t, y1, z1 - t, mat, color); box(x1 - t, y0 + t, z0 + t, x1, y1, z1 - t, mat, color);
  };
  let seed = 977;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const food = (x, y, z, what, kinds) => { const f = { x, y, z, zone: 'Utility room', what }; if (kinds) f.kinds = kinds; (L.food = L.food || []).push(f); };

  // ================= the wall shelf, on the south wall east of the door (the wall's face at z 213) =================
  box(890, 24, 189, 946, 26, 213, 'W', 'utilityPine');                // the lower board, 24 deep
  box(890, 106, 183, 946, 108, 213, 'W', 'utilityPine');              // the upper board, 30 deep
  for (const y of [24, 106]) for (const x of [894, 940]) {             // the brackets under them, stepped down the wall
    box(x, y - 12, 211, x + 2, y, 213, 'S', 'utilityBracket'); box(x, y - 7, 205, x + 2, y, 211, 'S', 'utilityBracket'); box(x, y - 3, 199, x + 2, y, 205, 'S', 'utilityBracket');
  }
  // the lower board (26): bleach, a can of paint thinner, a box of rags, a jar of screws; the front 9 kept clear to land on
  box(891, 26, 200, 903, 48, 211.5, 'S', 'utilityWhite'); box(892.5, 48, 201.5, 901.5, 51, 210, 'S', 'utilityWhite');
  box(894.5, 51, 203.5, 898.5, 55, 207.5, 'S', 'utilityBlueCap'); box(899, 51, 206.5, 902, 54.5, 209.5, 'S', 'utilityWhite');
  box(893, 30, 199.8, 901, 42, 200, 'D', 'utilityBlueLabel');
  box(907, 26, 201, 917, 46, 211, 'S', 'utilityTin'); box(908.5, 46, 202.5, 911.5, 49, 205.5, 'S', 'utilityBlack'); box(908, 30, 200.8, 916, 42, 201, 'D', 'utilityRedLabel');
  box(921, 26, 198, 939, 38, 212, 'W', 'utilityCard'); box(921, 38, 211.5, 939, 45, 212, 'W', 'utilityCard');      // the box, its back flap up
  box(922, 38, 199, 938, 41, 211, 'W', 'utilityRag'); box(925, 41, 201, 935, 43, 209, 'W', 'utilityRagBlue');      // rags heaped in it
  box(921, 30, 197.8, 939, 38, 198, 'D', 'utilityCard'); box(927, 31, 197.6, 933, 41, 197.8, 'D', 'utilityRag');    // its front flap folded down, a rag hanging over
  box(940.5, 26, 202, 945.5, 33, 207, 'S', 'utilityJar'); box(940.5, 33, 202, 945.5, 34.5, 207, 'S', 'utilityTin');
  // the upper board (108): duct tape, a flashlight, the birdseed torn open at the end of its bag and spilled
  drum(895.5, 189.5, 4.5, 108, 113, 'S', 'utilityTape'); box(894, 113, 188, 897, 113.1, 191, 'D', 'utilityDark');
  box(890.5, 108, 206, 892, 110.5, 208, 'S', 'utilityBlack'); box(892, 108, 205.5, 903, 111, 208.5, 'S', 'utilityTorch');
  box(903, 108, 205, 907, 112, 209, 'S', 'utilityTorch'); box(907, 108.5, 205.5, 907.2, 111.5, 208.5, 'D', 'utilityLens');
  box(926, 108, 199, 944, 116, 212, 'W', 'utilitySeedBag'); box(927, 116, 200.5, 943, 119, 210.5, 'W', 'utilitySeedBag');
  box(925.8, 109, 201, 926, 115, 210, 'D', 'utilityDark'); box(930, 109.5, 198.8, 940, 115, 199, 'D', 'utilitySeedPrint');
  box(914, 108, 196, 926, 109.5, 208, 'W', 'utilitySeed');                                          // a heap of seed out of the bag
  box(904, 108, 187, 926, 108.2, 196, 'D', 'utilitySeed'); box(907, 108, 196, 914, 108.2, 204, 'D', 'utilitySeed');      // and spread about
  food(917, 108, 198, 'birdseed', ['moth', 'larva', 'ant']);
  // under the lower board: old newspapers, tied; a gallon of paint
  box(893, 0, 193, 923, 12, 211, 'W', 'utilityNews'); box(894, 12, 194, 922, 13, 210, 'W', 'utilityNewsTop');
  box(894, 13, 201.5, 922, 13.1, 202.5, 'D', 'utilityString'); box(907.5, 13.1, 194, 908.5, 13.2, 210, 'D', 'utilityString');
  drum(933.5, 204, 8, 0, 16, 'S', 'utilityPaint'); box(933, 5, 195.8, 934.5, 16, 196, 'D', 'utilityDrip');

  // ================= the broom, standing in front of the shelf: its bristles a flat fan, its handle to 124 =================
  // Climb its north face (bristles, stitching and handle are all one face at z 179.5 from 8 up), and at the top you go over onto the upper board.
  box(895, 0, 178.5, 925, 8, 183.5, 'W', 'utilityBristle'); box(897, 8, 179.5, 923, 18, 182.5, 'W', 'utilityBristle');
  box(901, 18, 179.5, 919, 26, 182.5, 'W', 'utilityBristle'); box(904, 26, 179.5, 916, 30, 182.5, 'W', 'utilityStitch');
  box(908.5, 30, 179.5, 911.5, 124, 182.5, 'W', 'utilityHandle');
  box(897, 13, 179.3, 923, 14, 179.5, 'D', 'utilityStitch');                                       // a row of stitching
  // ================= the toolbox in front of the lower board (step up on it, then onto the board), the dustpan =================
  box(926, 0, 175, 952, 12, 189, 'S', 'utilityToolRed'); box(925.5, 12, 174.5, 952.5, 14, 189.5, 'S', 'utilityToolLid');
  box(932, 14, 181, 934, 17, 183, 'S', 'utilityBlack'); box(944, 14, 181, 946, 17, 183, 'S', 'utilityBlack'); box(932, 17, 181, 946, 18.5, 183, 'S', 'utilityBlack');
  box(929, 9, 174.8, 932, 12, 175, 'D', 'utilitySteel'); box(946, 9, 174.8, 949, 12, 175, 'D', 'utilitySteel');
  box(927, 14, 185.5, 933, 16, 187.5, 'S', 'utilityYellow'); box(933, 14.5, 186, 941, 15.5, 187, 'S', 'utilitySteel');      // a screwdriver on the lid
  box(930, 0, 160, 946, 0.4, 170.5, 'D', 'utilityPan'); box(930, 0, 170.5, 946, 4, 172, 'S', 'utilityPan');               // the dustpan: its pan, its hood
  box(936.5, 0, 156.5, 939.5, 1.5, 160, 'S', 'utilityPan'); box(933, 0.4, 162, 943, 0.6, 169, 'D', 'utilityDust');       // its handle, the dust in it

  // ================= the dehumidifier, on the orange extension cord from the outlet on the east wall =================
  box(847, 0, 141, 871, 2, 163, 'S', 'utilityBlack'); box(846, 2, 140, 872, 46, 164, 'S', 'utilityDehum'); box(847, 46, 141, 871, 48, 163, 'S', 'utilityDehum');
  box(848.5, 48, 142.5, 869.5, 48.1, 161.5, 'D', 'utilityGrille'); box(872, 10, 144, 872.2, 40, 160, 'D', 'utilityGrille');      // the grilles on its top and its side
  box(849, 5, 164, 869, 24, 164.2, 'D', 'utilityDehumTank'); box(850, 39, 164, 868, 44, 164.2, 'D', 'utilityBlack'); box(851.5, 41, 164.2, 853, 42.5, 164.4, 'D', 'utilityLed');     // its front, to the door
  box(959.8, 28, 151, 960, 40, 158, 'D', 'utilityPlate'); box(957, 30, 152.5, 960, 35, 156.5, 'S', 'utilityCord');    // the outlet, the plug
  box(957.5, 0, 153.5, 959, 30, 155, 'S', 'utilityCord'); box(898.5, 0, 153.5, 957.5, 1.5, 155, 'S', 'utilityCord');       // down the wall, along the floor
  box(898.5, 0, 149.5, 900, 1.5, 153.5, 'S', 'utilityCord'); box(884, 0, 148, 900, 1.5, 149.5, 'S', 'utilityCord');
  box(880, 0, 147.5, 884, 2, 150, 'S', 'utilityBlack'); box(872, 0, 148, 880, 1, 149.5, 'S', 'utilityCordGrey');        // plugged into its own cord

  // ================= the dryer's cord, from behind the dryer along the back wall to its outlet =================
  box(801, 8, 0, 813, 22, 0.2, 'D', 'utilityPlate'); box(803.5, 11, 0, 810.5, 17, 3, 'S', 'utilityCordGrey');
  box(806.5, 0, 1, 808, 11, 2.5, 'S', 'utilityCordGrey'); box(790, 0, 1, 806.5, 1.5, 2.5, 'S', 'utilityCordGrey'); box(790, 0, 2.5, 791.5, 1.5, 14, 'S', 'utilityCordGrey');

  // ================= the cat's corner, between the washer and the laundry basket =================
  // the bag of cat food, lying on its side, torn open at its east end; kibble spilled out of it
  box(654, 0, 99, 682, 8, 117, 'W', 'utilityCatBag'); box(656, 8, 101, 680, 10, 115, 'W', 'utilityCatBag'); box(653, 0.5, 100, 654, 7.5, 116, 'W', 'utilityCatBagEnd');
  box(662, 10, 103, 674, 10.1, 113, 'D', 'utilityCatPrint'); box(665, 10.1, 105.5, 671, 10.2, 110.5, 'D', 'utilityCatFace');
  box(660, 1.5, 117, 676, 7, 117.2, 'D', 'utilityCatPrint'); box(665, 2.5, 117.2, 671, 6, 117.4, 'D', 'utilityCatFace');      // the same on its side
  box(682, 1, 101, 682.2, 7.5, 115, 'D', 'utilityDark'); box(682, 0, 99, 686, 0.3, 102.5, 'D', 'utilityCatBag'); box(682, 0, 114, 687, 0.3, 117.5, 'D', 'utilityCatBag');
  box(682, 0, 103, 692, 2, 113, 'W', 'utilityKibble'); box(682, 2, 105, 687, 3, 111, 'W', 'utilityKibble');
  for (let i = 0; i < 10; i++) {                                                                   // loose kibble, one to a cell of 5.5 by 4 so none overlap
    const x = 693 + (i % 2) * 5.5 + rnd() * 3.5, z = 99 + (i >> 1) * 4 + rnd() * 2.5;
    box(x, 0, z, x + 0.9 + rnd() * 0.5, 0.9, z + 0.8 + rnd() * 0.4, 'D', 'utilityKibble');
  }
  food(694, 0, 108, 'cat food');
  // her bowls on a rubber mat: dried food in one, water in the other
  box(705, 0, 99, 735, 0.15, 115, 'D', 'utilityMat');
  tub(707, 0, 101, 719, 4, 113, 1, 'S', 'utilityBowl'); box(709, 1, 103, 716, 2.5, 110, 'W', 'utilityWetFood');
  tub(721, 0, 101, 733, 4, 113, 1, 'S', 'utilityBowlBlue'); box(722, 1, 102, 732, 3, 112, 'D', 'utilityWater');
  // the detergent jug by the washer: body, shoulder, its cap, the handle
  box(704, 0, 85, 720, 24, 96, 'S', 'utilityDetergent'); box(705, 24, 86, 713, 27, 95, 'S', 'utilityDetergent'); box(707, 27, 88.5, 711, 30, 92.5, 'S', 'utilityDetCap');
  box(714, 24, 88, 719, 29, 93, 'S', 'utilityDetergent'); box(715, 25, 93, 718, 27.5, 93.2, 'D', 'utilityDark'); box(706, 5, 96, 718, 19, 96.2, 'D', 'utilityDetLabel');

  // ================= the recycling bin west of the door; the soda bottle fallen out of it =================
  box(774, 0, 182, 800, 34, 183, 'S', 'utilityBin'); box(774, 0, 207, 800, 34, 208, 'S', 'utilityBin');
  box(774, 0, 183, 775, 34, 207, 'S', 'utilityBin'); box(799, 0, 183, 800, 34, 207, 'S', 'utilityBin');
  box(775, 0, 183, 799, 26, 207, 'S', 'utilityBinFill');                                            // full of cans and cartons
  box(777, 26, 185, 787, 40, 195, 'S', 'utilityWhite'); box(780, 40, 188, 784, 42, 192, 'S', 'utilityBlueCap');      // a milk jug
  drum(794, 189, 3, 26, 38, 'S', 'utilityCanRed'); box(777, 26, 198, 786, 29, 204, 'S', 'utilityCanGreen');            // a can standing, one crushed
  box(782, 12, 181.8, 792, 24, 182, 'D', 'utilityWhite');                                           // the recycling sign
  roll(787, 5, 5, 152, 176, 'S', 'utilityBottle'); box(784.5, 2, 146, 789.5, 8, 152, 'S', 'utilityBottle');           // a two-litre bottle lying, its shoulder
  box(785.5, 3.5, 142, 788.5, 6.5, 146, 'S', 'utilityCanRed');                                      // its cap
  box(785.5, 10, 158, 788.5, 10.1, 170, 'D', 'utilityCanRed'); box(781.9, 1.5, 158, 782, 8.5, 170, 'D', 'utilityCanRed'); box(792, 1.5, 158, 792.1, 8.5, 170, 'D', 'utilityCanRed');
  box(775, 0, 130, 801, 0.1, 146, 'D', 'utilitySoda'); box(780, 0, 122, 796, 0.1, 130, 'D', 'utilitySoda');           // the sticky puddle
  food(788, 0, 134, 'spilled soda', ['ant', 'fly']);

  // ================= the mousetrap by the mouse hole in the back wall: sprung, its cheese knocked off =================
  box(863, 0, 1, 873, 1, 6, 'W', 'utilityTrap'); box(863.5, 1, 1.5, 864, 1.5, 5.5, 'S', 'utilitySteel');
  box(867, 1, 2, 869, 2, 5, 'S', 'utilitySteel'); box(869.5, 1, 2.5, 872, 1.2, 4.5, 'D', 'utilityCopper');
  box(866, 0, 8, 870, 2, 11, 'W', 'utilityCheese'); box(871, 0, 9, 872, 0.6, 10, 'D', 'utilityCheese'); box(864, 0, 12, 865, 0.5, 13, 'D', 'utilityCheese');
  food(868, 0, 10, 'cheese');

  // ================= odds and ends: lint, a dryer sheet =================
  box(788, 0, 86, 792, 0.6, 89, 'D', 'utilityLint'); box(800, 0, 72, 808, 0.1, 79, 'D', 'utilityPaper');
})();
