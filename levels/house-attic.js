// The attic's things and its secret, a part of levels/house.js (its header has the recipe). On the deck of boards (x 80-880,
// z 232-392, top 254): dust over everything, cartons, a steamer trunk with its lid up, a rocking horse, a box of decorations,
// an old fan, suitcases, picture frames against a post, an old wasp nest under the ridge, a rolled rug across the joists.
//
//   the hidden room   the west end of the attic (x -12-120, z 248-376) is walled off with boards from the deck to the roof:
//                     no door. Inside, somebody's hideaway: a rug, an armchair, a side table with a lamp left on and a radio,
//                     a camp bed, a shelf. The way in: a panel of the east wall (z 298-342) comes out and slides along it.
//                     Tells: a clean path through the dust from the hatch to that wall, and a clean strip along the wall where
//                     the panel slides; an extension cord comes up the hatch and runs along the path under the wall; knocking
//                     on the wall sounds hollow; the blueprint of the attic shows a room with no way into it.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('atDust', [0.46, 0.45, 0.42], T.plaster, 1); paint('atCord', [0.12, 0.11, 0.10], T.plain, 1);
  paint('atRug', [0.46, 0.16, 0.12], T.weave, 1); paint('atChair', [0.32, 0.40, 0.30], T.weave, 1); paint('atWood', [0.40, 0.26, 0.15], T.wood, 2);
  paint('atBrass', [0.72, 0.58, 0.30], T.metal); paint('atShade', [1.0, 0.86, 0.60], T.glow); paint('atRadio', [0.38, 0.22, 0.12], T.wood, 2);
  paint('atDial', [0.84, 0.74, 0.50], T.plain); paint('atCanvas', [0.52, 0.50, 0.36], T.weave, 1); paint('atSteel', [0.34, 0.36, 0.34], T.metal);
  paint('atBlanket', [0.30, 0.22, 0.38], T.weave, 1); paint('atPillow', [0.84, 0.82, 0.74], T.plaster, 1); paint('atBook', [0.30, 0.36, 0.52], T.plain, 1);
  paint('atJar', [0.66, 0.74, 0.68], T.glass); paint('atMagazine', [0.80, 0.34, 0.24], T.plain, 1); paint('atFrame', [0.62, 0.50, 0.28], T.wood, 2);
  paint('atPicture', [0.44, 0.52, 0.56], T.plaster, 1); paint('atCarton', [0.64, 0.49, 0.31], T.plain, 1); paint('atTape', [0.80, 0.68, 0.46], T.plain, 1);
  paint('atTrunk', [0.22, 0.32, 0.26], T.weave, 2); paint('atBand', [0.52, 0.42, 0.24], T.metal); paint('atCloth', [0.56, 0.48, 0.62], T.weave, 1);
  paint('atHorse', [0.88, 0.86, 0.80], T.wood, 2); paint('atRed', [0.66, 0.14, 0.12], T.plain, 2); paint('atPaperNest', [0.62, 0.58, 0.50], T.plaster, 1);
  paint('atWeb', [0.80, 0.80, 0.78], T.plain, 1); paint('atCase', [0.42, 0.26, 0.16], T.weave, 1); paint('atRolled', [0.50, 0.40, 0.30], T.weave, 1);
  L.secrets = L.secrets || []; L.movers = L.movers || [];
  const Z = (name, b) => L.zones.unshift({ name, x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] });
  const D = 254;                                                   // the deck's top

  // ================= the hidden room =================
  // the roof's underside over it (L.roofUnder): 351.3 at z 246, 375.9 at the ridge (z 320), 357.7 at z 376. Its walls go right up to it.
  const under = b => { b.y1 = Math.max(L.roofUnder(b.z0), L.roofUnder(b.z1), b.z0 < 320 && b.z1 > 320 ? L.roofUnder(320) : 0); b.planes = L.underRoof; return b; };
  box(-12, 252, 246, 80, D, 378, 'W', 'boards');                                       // its floor, west of the deck
  under(box(-12, D, 246, 122, 346, 248, 'W', 'boards')); under(box(-12, D, 376, 122, 346, 378, 'W', 'boards'));      // south and north walls
  for (const [z0, z1] of [[248, 268], [268, 298], [342, 372], [372, 376]]) under(box(120, D, z0, 122, 346, z1, 'W', 'boards'));
  for (const [z0, z1] of [[298, 308], [308, 332], [332, 342]]) under(box(120, 334, z0, 122, 346, z1, 'W', 'boards'));      // over the doorway
  const panel = box(120.1, D + 0.2, 298.1, 121.9, 333.9, 341.9, 'W', 'boards');
  const pull = box(122, 290, 300.5, 122.3, 296, 302.5, 'D', 'atWood');                  // a finger hold cut in its edge
  L.moving('the wall panel', [panel, pull]);
  L.movers.push({ name: 'the wall panel', verb: 'pull', sound: 'scrape', text: 'A piece of the wall comes away and slides along it.', secret: 'The hidden room',
    parts: [{ boxes: [panel, pull], steps: [[3.5, 0, 0, 0.35], [0, 0, 47, 0.9]] }],
    check: { use: [132, D, 320, -90, 10], enter: [132, D, 306, -90], frames: 50 } });
  // inside: a rug, an armchair facing the door, a side table with a lamp and a radio, a camp bed, a shelf, magazines
  box(8, D, 270, 104, D + 0.5, 344, 'W', 'atRug');
  for (const [x, z] of [[16, 268], [66, 268], [16, 312], [66, 312]]) box(x, D + 0.5, z, x + 4, 264, z + 4, 'W', 'atWood');
  box(16, 264, 268, 70, 290, 316, 'W', 'atChair'); box(26, 290, 276, 68, 296, 308, 'W', 'atChair');            // the seat and its cushion
  box(16, 290, 268, 26, 344, 316, 'W', 'atChair'); box(26, 290, 268, 70, 306, 276, 'W', 'atChair'); box(26, 290, 308, 70, 306, 316, 'W', 'atChair');   // back, arms
  for (const [x, z] of [[78, 320], [98, 320], [78, 340], [98, 340]]) box(x, D + 0.5, z, x + 2, 306, z + 2, 'W', 'atWood');
  box(78, 306, 320, 100, 309, 342, 'W', 'atWood');                                      // the side table
  box(84, 309, 326, 92, 311, 334, 'S', 'atBrass'); box(87.4, 311, 329.4, 88.6, 327, 330.6, 'S', 'atBrass');       // the lamp: base, stem
  box(81, 326, 323, 95, 338, 337, 'D', 'atShade');                                     // its shade (the bulb inside is lit: L.lights)
  box(90, 309, 334.5, 99, 316, 341, 'W', 'atRadio'); box(91, 310, 334.2, 98, 314.5, 334.5, 'D', 'atDial');
  for (const [x, z] of [[2, 348], [96, 348], [2, 368], [96, 368]]) box(x, D, z, x + 2, 284, z + 2, 'S', 'atSteel');
  box(0, 284, 346, 100, 286, 348, 'S', 'atSteel'); box(0, 284, 368, 100, 286, 370, 'S', 'atSteel');                // the camp bed's rails
  box(0, 286, 346, 100, 288, 370, 'W', 'atCanvas'); box(60, 288, 348, 96, 292, 368, 'W', 'atBlanket'); box(4, 288, 350, 22, 294, 366, 'W', 'atPillow');
  box(0, 296, 248, 72, 298, 262, 'W', 'boards'); box(10, 286, 248, 12, 296, 258, 'W', 'boards'); box(58, 286, 248, 60, 296, 258, 'W', 'boards');      // the shelf
  box(4, 298, 249, 22, 318, 260, 'W', 'atBook'); box(30, 298, 251, 38, 308, 259, 'S', 'atJar'); box(42, 298, 251, 50, 306, 259, 'S', 'atJar');
  box(96, D, 252, 112, 266, 268, 'W', 'atMagazine');
  box(30, 300, 375.6, 62, 326, 376, 'D', 'atPicture'); box(28, 298, 375.7, 64, 300, 376, 'D', 'atFrame'); box(28, 326, 375.7, 64, 328, 376, 'D', 'atFrame');
  L.lights.push({ name: 'den', type: 'point', x: 88, y: 331, z: 330, color: [1, 0.78, 0.48], power: 700, r: 1 });
  const room = [-12, D - 1, 248, 120, 376, 376];
  L.secrets.push({ name: 'The hidden room', box: room, loot: [{ kind: 'health', x: 46, y: 299, z: 292 }, { kind: 'ammo', x: 82, y: 312, z: 324 }, { kind: 'poison', x: 40, y: 291, z: 358 }] });
  Z('The hidden room', room);

  // ================= dust over the deck, but for the path from the hatch to the panel and where the panel slides =================
  for (const [x0, z0, x1, z1] of [[80, 232, 122, 246], [80, 378, 122, 392], [122, 232, 127, 298], [127, 232, 362, 298], [127, 314, 362, 392],
    [362, 232, 398, 240], [362, 352, 398, 392], [398, 232, 880, 392]]) box(x0, D, z0, x1, D + 0.1, z1, 'D', 'atDust');
  // the extension cord: up through the hatch (from the hall below), along the path, under the panel, to the lamp
  box(362.2, 200, 283, 362.8, D, 283.6, 'D', 'atCord'); box(362.2, D, 283, 362.8, D + 0.4, 306.6, 'D', 'atCord');
  box(92, D + 0.5, 306, 120, D + 0.9, 306.6, 'D', 'atCord'); box(120, D, 306, 362.8, D + 0.4, 306.6, 'D', 'atCord'); box(92, D + 0.5, 306, 92.6, D + 0.9, 320, 'D', 'atCord'); box(92, D + 0.5, 319.4, 99, D + 0.9, 320, 'D', 'atCord');

  // ================= what is stored on the deck =================
  // cartons by the middle post: two closed, an open one on top with a nest in it
  box(440, D, 344, 480, 284, 390, 'W', 'atCarton'); box(484, D, 350, 516, 278, 388, 'W', 'atCarton'); box(498, 278, 350, 502, 278.2, 388, 'D', 'atTape');
  box(446, 284, 350, 474, 284.6, 384, 'W', 'atCarton');
  box(446, 284.6, 350, 474, 304, 350.6, 'W', 'atCarton'); box(446, 284.6, 383.4, 474, 304, 384, 'W', 'atCarton');
  box(446, 284.6, 350.6, 446.6, 304, 383.4, 'W', 'atCarton'); box(473.4, 284.6, 350.6, 474, 304, 383.4, 'W', 'atCarton');
  box(448, 284.6, 352, 458, 290, 360, 'W', 'atRed'); box(462, 284.6, 374, 470, 296, 382, 'W', 'atBook');                // old toys, a book
  // the steamer trunk, its lid up, old clothes in it
  box(200, D, 350, 280, 298, 351.5, 'W', 'atTrunk'); box(200, D, 386.5, 280, 298, 388, 'W', 'atTrunk');
  box(200, D, 351.5, 201.5, 298, 386.5, 'W', 'atTrunk'); box(278.5, D, 351.5, 280, 298, 386.5, 'W', 'atTrunk'); box(201.5, D, 351.5, 278.5, 256, 386.5, 'W', 'atTrunk');
  box(200, 298, 387, 280, 340, 389.5, 'W', 'atTrunk');                                  // the lid, stood up
  for (const x of [214, 262]) box(x, D, 349.7, x + 4, 298, 350, 'D', 'atBand');
  box(237, 286, 349.7, 243, 292, 350, 'D', 'atBand');                                    // its lock
  box(203, 256, 354, 238, 266, 384, 'W', 'atCloth');
  // a rocking horse
  box(560, D, 252, 620, 258, 254, 'W', 'atHorse'); box(560, D, 272, 620, 258, 274, 'W', 'atHorse');
  for (const [x, z] of [[568, 254], [608, 254], [568, 268], [608, 268]]) box(x, 258, z, x + 4, 284, z + 4, 'W', 'atHorse');
  box(566, 284, 254, 612, 300, 272, 'W', 'atHorse'); box(598, 300, 257, 610, 322, 269, 'W', 'atHorse'); box(602, 316, 255, 624, 328, 271, 'W', 'atHorse');
  box(580, 300, 253.6, 596, 301, 272.4, 'D', 'atRed'); box(560, 290, 261, 566, 300, 265, 'D', 'atCloth');           // saddle, tail
  // a long carton of decorations, an old fan
  box(640, D, 344, 730, 274, 384, 'W', 'atCarton'); box(683, 274, 344, 687, 274.2, 384, 'D', 'atTape');
  box(704, D, 244, 720, 258, 258, 'S', 'atSteel'); box(711, 258, 250, 713, 290, 252, 'S', 'atSteel'); box(702, 290, 240, 722, 312, 256, 'S', 'atSteel');
  // suitcases at the east end
  box(820, D, 340, 868, 270, 378, 'W', 'atCase'); box(824, 270, 344, 862, 284, 374, 'W', 'atCase');
  // picture frames stood against the east post
  box(784, D, 322, 816, 294, 324, 'W', 'atFrame'); box(788, 258, 324, 812, 290, 324.3, 'D', 'atPicture');
  // an old wasp nest under the ridge, a rolled rug across the joists by the eaves, cobwebs
  box(632, 344, 312, 648, 376, 328, 'W', 'atPaperNest'); box(635, 336, 315, 645, 344, 325, 'W', 'atPaperNest');
  box(300, 252, 200, 500, 266, 214, 'W', 'atRolled');
  box(482, 300, 320, 498, 321, 320.2, 'D', 'atWeb'); box(162, 296, 320, 176, 321, 320.2, 'D', 'atWeb'); box(802, 304, 320, 814, 321, 320.2, 'D', 'atWeb');

  // ================= for the game =================
  L.nests.push({ x: 460, y: 284.6, z: 368, zone: 'In a carton' });
  L.finds.push({ x: 258, y: 259, z: 370, tier: 3 });                                   // in the trunk
  L.pickups.push({ kind: 'health', x: 843, y: 287, z: 359 });                           // on the suitcases
  Z('In a carton', [446, 284, 350, 474, 304, 384]); Z('In the trunk', [201.5, 256, 351.5, 278.5, 298, 386.5]);
})();
