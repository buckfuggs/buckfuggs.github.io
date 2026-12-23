// The Campaign's second level: the garage, on a bright afternoon. Units are centimetres; you are 6 tall.
// x runs left to right along the back wall (the house's side), y is up, z comes out from the back wall towards the garage door.
//
//         x 0                                   560
//   z   0 +-----[ workbench, pegboard ]--[door]--+      the LOFT hangs over z 0-150, its deck at y 196-200: the Widow's
//         | heater                        start  |      (js/matriarch.js)
//     150 |- - - - - - loft's edge - - - - - - - |
//         |             +--------+               |
//     230 | shelves     | hood   |             w |      w  side window
//         | (x 0-46,    |  CAR   |               |
//         |  z 230-430) | x 250- |   skateboard  |      the car stands nose in: x 250-420, z 166-560; roof at y 140
//     430 |             |  420   |               |      the door opener hangs over it at x 262-298, z 286-336, y 244-262
//         | mower       |        |   bins        |
//     600 +=========== garage door ==============+
//
// What the player comes in with (kit): gloves, hook, Zapper, Salt Shaker. So wood, rubber, cardboard and cloth ('W') are his
// to climb and hook; steel, paint, glass and concrete ('S') are not. To be found: the Bug Spray (the bench), the Pin Rifle (top
// of the shelves), gas for the jetpack (the mower's tank), the Hot Sauce Launcher (the car's glovebox), the Bottle Rocket
// Launcher (on the door opener). The ways:
//   the bench       its front legs stand flush with its top's edge: climb a leg and you are on it. The pegboard over it is climbed too.
//   the shelves     wooden posts and boards: up a front post, sideways onto a board's edge, up and over.
//   the mower       up the grass bag at its back, a jump from the bag onto the engine.
//   into the car    up the front left tyre, into the wheel arch, through a gap onto the air box, over the engine (not its hot
//                   side), down behind it and through a hole in the firewall: a drop into the driver's footwell. Out again by
//                   the rust hole in the floor behind the driver's seat.
//   onto the car    the jetpack from the floor reaches the hood (84); the windscreen is a ramp up to the roof (140).
//   the opener      the jetpack from the roof.         the loft   the jetpack from the hood, at its edge.
// After changing the boxes or lights:  node bake.js garage        Checks:  node tools/test-garage.js
(function () {
  'use strict';
  const C = {
    floor: [0.60, 0.60, 0.58], wall: [0.80, 0.80, 0.74], ceil: [0.86, 0.86, 0.82], gdoor: [0.84, 0.84, 0.80], sky: [0.62, 0.84, 0.95], white: [0.93, 0.92, 0.88],
    door: [0.56, 0.38, 0.24], trim: [0.88, 0.86, 0.80], step: [0.66, 0.66, 0.63],
    ply: [0.70, 0.56, 0.36], bench: [0.62, 0.44, 0.24], benchLeg: [0.54, 0.38, 0.20], shelf: [0.64, 0.50, 0.30], post: [0.72, 0.58, 0.38], peg: [0.66, 0.52, 0.36],
    steel: [0.58, 0.61, 0.65], steelDark: [0.26, 0.28, 0.30], iron: [0.20, 0.22, 0.25], chrome: [0.80, 0.82, 0.85],
    paint: [0.70, 0.11, 0.08], paintDark: [0.46, 0.07, 0.06], under: [0.13, 0.13, 0.14], glass: [0.42, 0.58, 0.66], tyre: [0.11, 0.11, 0.12], hub: [0.70, 0.72, 0.75],
    seat: [0.34, 0.30, 0.26], dash: [0.15, 0.15, 0.17], vinyl: [0.22, 0.21, 0.21], engine: [0.34, 0.35, 0.37], airbox: [0.12, 0.12, 0.13], battery: [0.16, 0.20, 0.30],
    radiator: [0.24, 0.25, 0.27], manifold: [0.46, 0.20, 0.10], exhaust: [0.40, 0.24, 0.16], gauge: [0.55, 1.0, 0.75], lamp: [0.95, 0.93, 0.80], tail: [0.85, 0.12, 0.10],
    mower: [0.86, 0.42, 0.10], tankRed: [0.78, 0.12, 0.10], bag: [0.30, 0.34, 0.30], tube: [0.72, 0.74, 0.76],
    card: [0.72, 0.58, 0.40], cardDark: [0.58, 0.45, 0.30], tape: [0.84, 0.78, 0.62], canA: [0.90, 0.90, 0.86], canB: [0.24, 0.42, 0.62], canC: [0.82, 0.68, 0.20], canLid: [0.72, 0.74, 0.76],
    toolRed: [0.74, 0.14, 0.10], handle: [0.72, 0.56, 0.30], grip: [0.90, 0.62, 0.10], gripBlue: [0.16, 0.34, 0.70], jar: [0.70, 0.84, 0.86], screw: [0.52, 0.54, 0.56],
    radio: [0.20, 0.20, 0.22], mug: [0.85, 0.30, 0.25], rag: [0.66, 0.30, 0.28], cord: [0.92, 0.46, 0.12], soil: [0.86, 0.80, 0.42], cooler: [0.20, 0.44, 0.70], coolerLid: [0.92, 0.92, 0.90],
    pot: [0.72, 0.40, 0.24], rope: [0.80, 0.72, 0.50], roll: [0.28, 0.44, 0.30], lantern: [0.24, 0.40, 0.26], heater: [0.90, 0.90, 0.86], pipe: [0.72, 0.50, 0.30],
    bin: [0.16, 0.36, 0.20], binLid: [0.12, 0.28, 0.16], tub: [0.18, 0.34, 0.68], sodaCan: [0.78, 0.14, 0.12], bottle: [0.30, 0.52, 0.30], pizza: [0.84, 0.76, 0.60],
    deck: [0.20, 0.50, 0.56], wheel: [0.92, 0.88, 0.50], ball: [0.84, 0.44, 0.14], opener: [0.84, 0.84, 0.80], lens: [1, 0.95, 0.8], pull: [0.86, 0.12, 0.10],
    tote: [0.30, 0.42, 0.62], toteLid: [0.20, 0.28, 0.44], toteRed: [0.66, 0.20, 0.18], toteGrey: [0.56, 0.58, 0.60], xmas: [0.20, 0.46, 0.24], rug: [0.50, 0.24, 0.22],
    silk: [0.90, 0.92, 0.95], sac: [0.86, 0.84, 0.74], toast: [1.0, 0.8, 0.3], food: [0.74, 0.20, 0.14], paper: [0.80, 0.66, 0.44], cup: [0.92, 0.92, 0.90], mat: [0.10, 0.10, 0.11]
  };
  const T = { plain: 0, tiles: 1, wood: 2, walltiles: 3, glow: 4, glass: 5, metal: 6, plaster: 7, counter: 8, weave: 9, concrete: 11, peg: 12, tread: 13, card: 14, ply: 15, panels: 16 };
  // surfaces with no pattern given get one from their color
  const AUTO = { floor: T.concrete, step: T.concrete, wall: T.plaster, ceil: T.plaster, white: T.plaster, gdoor: T.panels, door: T.wood, trim: T.wood, ply: T.ply, bench: T.wood, benchLeg: T.wood,
    shelf: T.wood, post: T.wood, peg: T.peg, steel: T.metal, steelDark: T.metal, iron: T.metal, chrome: T.metal, under: T.metal, glass: T.glass, tyre: T.tread, hub: T.metal, seat: T.weave,
    engine: T.metal, radiator: T.metal, manifold: T.metal, exhaust: T.metal, bag: T.weave, tube: T.metal, card: T.card, cardDark: T.card, canLid: T.metal, handle: T.wood, jar: T.glass,
    screw: T.metal, rag: T.weave, soil: T.weave, rope: T.weave, roll: T.weave, pipe: T.metal, deck: T.wood, tote: T.plain, rug: T.weave, xmas: T.card, paper: T.card, pizza: T.card, heater: T.metal,
    mower: T.metal, tankRed: T.metal, opener: T.metal, sodaCan: T.metal, bottle: T.glass };
  // what the sandbox's cutter makes of a surface, by its color: 1 cuts fast, 2 slowly (wood)
  const CUT = { wall: 1, card: 1, cardDark: 1, xmas: 1, pizza: 1, paper: 1, soil: 1, rag: 1, bag: 1, seat: 1, rug: 1, ply: 2, bench: 2, benchLeg: 2, shelf: 2, post: 2, peg: 2, door: 2, handle: 2, deck: 2 };
  const boxes = [];
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => { const b = { x0, y0, z0, x1, y1, z1, mat, color: C[color], pat: pat || AUTO[color] || 0, cut: CUT[color] || 0 }; boxes.push(b); return b; };
  const B = (x, y, z, w, h, d, mat, color, pat) => box(x, y, z, x + w, y + h, z + d, mat, color, pat);
  // a round thing standing up: a plus of three boxes, none overlapping, r its radius (the arms reach in to 0.6 r)
  const round = (cx, cz, r, y0, y1, mat, color, pat) => { const a = r * 0.6; box(cx - r, y0, cz - a, cx + r, y1, cz + a, mat, color, pat); box(cx - a, y0, cz + a, cx + a, y1, cz + r, mat, color, pat); box(cx - a, y0, cz - r, cx + a, y1, cz - a, mat, color, pat); };
  // a round thing lying along x from x0 to x1 (a wheel, a roll): the same plus across y and z, its middle at (cy, cz)
  const lying = (x0, x1, cy, cz, r, mat, color, pat) => { const a = r * 0.6; box(x0, cy - a, cz - r, x1, cy + a, cz + r, mat, color, pat); box(x0, cy + a, cz - a, x1, cy + r, cz + a, mat, color, pat); box(x0, cy - r, cz - a, x1, cy - a, cz + a, mat, color, pat); };
  // a slab leaning along z: between the line (z0, y0) -> (z1, y1) and the same line t higher
  const lean = (x0, x1, z0, y0, z1, y1, t, mat, color, pat) => { const b = box(x0, Math.min(y0, y1), Math.min(z0, z1), x1, Math.max(y0, y1) + t, Math.max(z0, z1), mat, color, pat);
    b.planes = [MeshKit.slope(2, z0, y0 + t, z1, y1 + t, true), MeshKit.slope(2, z0, y0, z1, y1, false)]; return b; };
  // everything under the line (z0, y0) -> (z1, y1), down to yb: a wedge
  const wedge = (x0, x1, yb, z0, y0, z1, y1, mat, color, pat) => { const b = box(x0, yb, Math.min(z0, z1), x1, Math.max(y0, y1), Math.max(z0, z1), mat, color, pat); b.planes = [MeshKit.slope(2, z0, y0, z1, y1, true)]; return b; };

  // ================= the room: 560 wide, 600 deep, 280 high =================
  B(-20, -10, -20, 600, 10, 640, 'S', 'floor');
  B(-20, 280, -20, 600, 10, 640, 'S', 'ceil');
  B(-20, 0, -20, 600, 280, 20, 'S', 'wall');                    // back (the house)
  B(-20, 0, 0, 20, 280, 600, 'S', 'wall');                      // left
  B(560, 0, 0, 20, 280, 600, 'S', 'wall');                      // right
  B(-20, 0, 600, 600, 280, 20, 'S', 'wall');                    // front, behind the big door
  // the garage door: a gap under it the daylight comes through, a row of panes, tracks up the sides and back along the ceiling
  B(40, 2, 597, 480, 250, 3, 'S', 'gdoor');
  B(40, 0, 598.5, 480, 2, 0.5, 'D', 'sky', T.glow);
  for (let k = 0; k < 4; k++) B(58 + k * 116, 188, 596.4, 96, 28, 0.6, 'D', 'sky', T.glow);
  for (const x of [34, 522]) { B(x, 0, 592, 4, 254, 4, 'S', 'steel'); B(x, 250, 340, 4, 4, 252, 'S', 'steel'); B(x + 1, 254, 344, 2, 26, 2, 'S', 'steel'); }
  // the side window, on the right wall
  B(558, 116, 250, 2, 4, 80, 'W', 'trim'); B(558, 192, 250, 2, 4, 80, 'W', 'trim'); B(559.4, 120, 254, 0.6, 72, 72, 'D', 'sky', T.glow);
  B(558.6, 120, 289, 0.8, 72, 2, 'S', 'trim'); B(556, 114, 248, 4, 2, 84, 'W', 'trim');                       // glazing bar; the sill
  // the door to the house, two steps up
  B(440, 0, 0, 100, 9, 40, 'S', 'step'); B(446, 9, 0, 88, 9, 20, 'S', 'step');
  B(452, 18, 0, 76, 204, 1.5, 'W', 'door'); B(448, 18, 0, 4, 208, 2.5, 'W', 'trim'); B(528, 18, 0, 4, 208, 2.5, 'W', 'trim'); B(448, 222, 0, 84, 4, 2.5, 'W', 'trim');
  B(519, 112, 1.5, 4, 4, 5, 'S', 'chrome');                                                                   // its knob
  // ceiling lights: two tube fittings over the car
  for (const z of [250, 450]) { B(160, 275, z, 240, 5, 16, 'S', 'white'); B(166, 274, z + 4, 228, 1, 8, 'S', 'lamp', T.glow); }

  // ================= the loft: a deck hung under the ceiling over the back of the garage =================
  B(0, 196, 0, 560, 4, 150, 'W', 'ply');
  B(0, 194, 150, 560, 12, 2, 'S', 'steel');                                                                    // its steel rim, standing 6 over the deck
  for (const x of [20, 190, 368, 537]) B(x, 206, 150, 3, 74, 2, 'S', 'steel');                                 // the rods it hangs by
  // things stored up there. Plastic totes along the front; cardboard, an old rug, a tree in its box further back (cover in a fight)
  for (const [x, c] of [[24, 'tote'], [150, 'toteRed'], [404, 'toteGrey']]) { B(x, 200, 112, 58, 30, 34, 'S', c); B(x - 1, 230, 111, 60, 3, 36, 'S', 'toteLid'); }
  B(236, 200, 12, 48, 38, 40, 'W', 'card'); B(240, 238, 16, 40, 22, 32, 'W', 'xmas'); B(238, 200, 54, 2, 38, 0.4, 'D', 'tape');
  B(300, 200, 6, 130, 22, 24, 'W', 'xmas'); B(300, 222, 16, 130, 0.3, 4, 'D', 'tape');                         // the tree's long box
  lying(60, 180, 212, 30, 12, 'W', 'rug');                                                                     // a rolled rug
  B(130, 200, 62, 40, 26, 32, 'W', 'cardDark'); B(20, 200, 56, 34, 44, 30, 'W', 'card'); B(350, 200, 70, 30, 18, 26, 'W', 'cardDark');
  B(196, 200, 10, 26, 30, 20, 'S', 'canA'); B(450, 200, 96, 40, 20, 30, 'W', 'card');
  // her web: sheets and strands in the east corner, wrapped things hanging, egg sacs on the deck, and silk let down over the edge
  for (const [x, z, h] of [[470, 30, 80], [520, 14, 80], [545, 64, 80], [486, 78, 80], [536, 110, 80], [430, 16, 80], [552, 28, 80]]) B(x, 200, z, 0.4, h, 0.4, 'D', 'silk');
  B(470, 262, 4, 88, 0.3, 60, 'D', 'silk'); B(500, 240, 2, 58, 0.3, 40, 'D', 'silk'); B(540, 218, 30, 18, 0.3, 70, 'D', 'silk');
  for (const [x, y, z] of [[482, 236, 22], [526, 226, 52], [548, 244, 90], [452, 250, 10]]) { B(x, y, z, 5, 10, 5, 'D', 'sac'); B(x + 2.3, y + 10, z + 2.3, 0.4, 280 - y - 10, 0.4, 'D', 'silk'); }
  round(530, 80, 6, 200, 209, 'S', 'sac'); round(548, 44, 5, 200, 208, 'S', 'sac'); round(466, 50, 5, 200, 207, 'S', 'sac');
  for (const [x, h] of [[462, 52], [488, 30], [506, 70], [431, 22], [540, 40]]) B(x, 194 - h, 152.2, 0.4, h, 0.4, 'D', 'silk');
  B(487, 158, 151.4, 4, 7, 4, 'D', 'sac');
  B(278, 266, 72, 4, 6, 4, 'S', 'toast', T.glow); B(279.6, 272, 73.6, 0.8, 8, 0.8, 'S', 'steelDark');         // a bare bulb

  // ================= the workbench against the back wall, under the loft =================
  B(40, 86, 0, 260, 4, 64, 'W', 'bench');
  for (const x of [40, 167, 294]) { B(x, 0, 58, 6, 86, 6, 'W', 'benchLeg'); B(x, 0, 0, 6, 86, 6, 'W', 'benchLeg'); }      // the front legs stand flush with the top's edge: climb one and you are up
  B(46, 22, 6, 248, 3, 52, 'W', 'shelf'); B(46, 76, 60, 121, 10, 2, 'W', 'benchLeg'); B(173, 76, 60, 121, 10, 2, 'W', 'benchLeg');
  // under it: a tool box, paint, a coiled cord
  B(60, 25, 12, 50, 20, 26, 'S', 'toolRed'); B(62, 45, 14, 46, 3, 22, 'S', 'toolRed'); B(80, 48, 22, 10, 2, 6, 'S', 'chrome');
  round(140, 28, 9, 25, 44, 'S', 'canA'); round(162, 30, 9, 25, 44, 'S', 'canB'); round(151, 30, 8, 44, 60, 'S', 'canC');
  B(200, 25, 14, 30, 6, 30, 'W', 'cord'); B(206, 31, 20, 18, 5, 18, 'W', 'cord'); B(250, 25, 10, 30, 34, 36, 'W', 'card');
  // on it: the vise, jars of screws, a radio, a mug, an open can of paint, a rag
  B(52, 90, 28, 22, 5, 26, 'S', 'iron'); B(55, 95, 32, 16, 14, 6, 'S', 'iron'); B(55, 95, 46, 16, 14, 6, 'S', 'iron'); B(61, 100, 52, 4, 4, 10, 'S', 'chrome'); B(58, 100, 62, 10, 1.5, 1.5, 'S', 'chrome');
  for (const [x, c] of [[92, 'jar'], [104, 'jar'], [116, 'jar']]) { round(x, 9, 4.5, 90, 101, 'S', c); B(x - 3, 90.2, 6, 6, 5, 6, 'D', 'screw'); round(x, 9, 4.8, 101, 102.5, 'S', 'canLid'); }
  B(196, 90, 5, 44, 24, 14, 'S', 'radio'); B(200, 96, 19, 20, 12, 0.3, 'D', 'steelDark'); B(226, 100, 19, 8, 8, 0.3, 'D', 'gauge', T.glow); B(236, 114, 10, 1, 30, 1, 'S', 'chrome');
  round(160, 40, 4, 90, 99, 'S', 'mug'); round(140, 16, 9, 90, 108, 'S', 'canB'); B(134, 108, 15, 12, 0.6, 2, 'D', 'handle');
  B(266, 90, 30, 24, 2, 18, 'W', 'rag'); B(176, 90, 46, 34, 2.5, 5, 'W', 'handle'); B(210, 90, 46, 12, 4, 5, 'S', 'iron');      // a rag; a hammer left lying
  // the pegboard, and what hangs on it (each a ledge)
  B(40, 100, 0, 260, 88, 1.5, 'W', 'peg');
  B(70, 112, 1.5, 3, 38, 2.5, 'W', 'handle'); B(63, 150, 1.5, 17, 6, 4.5, 'S', 'iron');                        // a hammer
  B(98, 124, 1.5, 56, 16, 0.8, 'S', 'steel'); B(154, 120, 1.5, 14, 22, 3, 'W', 'handle');                      // a saw
  for (const [x, h] of [[188, 30], [197, 36], [206, 42]]) B(x, 112, 1.5, 4, h, 1.2, 'S', 'chrome');            // wrenches
  for (const [x, c] of [[226, 'grip'], [236, 'gripBlue'], [246, 'grip'], [256, 'toolRed']]) { B(x, 140, 1.5, 3, 12, 3, 'S', c); B(x + 1, 118, 2, 1, 22, 1, 'S', 'chrome'); }      // screwdrivers
  B(268, 146, 1.5, 22, 3, 3, 'S', 'steel'); B(268, 124, 1.5, 3, 22, 3, 'S', 'steel');                          // a square
  B(110, 160, 1.5, 44, 2.5, 6, 'W', 'shelf'); round(124, 5, 3.5, 162.5, 176, 'S', 'canC'); round(140, 5, 3.5, 162.5, 178, 'S', 'toolRed');      // a little shelf of spray cans
  // the shop light over it, hung under the loft
  B(110, 168, 24, 120, 5, 14, 'S', 'white'); B(114, 166.5, 28, 112, 1.5, 6, 'S', 'lamp', T.glow);
  B(120, 173, 30, 1, 23, 1, 'S', 'steelDark'); B(219, 173, 30, 1, 23, 1, 'S', 'steelDark');
  // the water heater in the corner
  round(18, 22, 16, 10, 150, 'S', 'heater'); round(18, 22, 12, 0, 10, 'S', 'steelDark'); B(15, 150, 19, 4, 46, 4, 'S', 'pipe'); B(24, 150, 26, 3, 46, 3, 'S', 'pipe');

  // ================= the shelves on the left wall: wooden posts and boards =================
  for (const z of [230, 328, 426]) { B(42, 0, z, 4, 178, 4, 'W', 'post'); B(0, 0, z, 4, 178, 4, 'W', 'post'); }
  for (const y of [40, 84, 128, 172]) B(0, y, 230, 46, 3, 200, 'W', 'shelf');
  // on the floor under them: potting soil, a cooler, flower pots
  B(5, 0, 240, 34, 20, 50, 'W', 'soil'); B(5, 0, 336, 36, 28, 60, 'S', 'cooler'); B(4, 28, 335, 38, 5, 62, 'S', 'coolerLid');
  round(22, 310, 9, 0, 14, 'S', 'pot'); round(22, 310, 7, 14, 24, 'S', 'pot'); round(24, 410, 8, 0, 20, 'S', 'bottle');
  // first board (43): paint
  round(14, 250, 9, 43, 62, 'S', 'canA'); round(34, 262, 9, 43, 62, 'S', 'canC'); round(16, 274, 9, 43, 62, 'S', 'canB'); round(24, 262, 8.5, 62, 80, 'S', 'canA');
  B(6, 43, 350, 34, 26, 40, 'W', 'card'); round(22, 404, 9, 43, 62, 'S', 'canB');
  // second (87): jars, spray cans, rope
  for (const z of [244, 256, 268]) round(12, z, 4.5, 87, 99, 'S', 'jar');
  for (const [z, c] of [[300, 'toolRed'], [309, 'canC'], [318, 'canB']]) round(34, z, 3.5, 87, 106, 'S', c);
  B(6, 87, 350, 32, 8, 32, 'W', 'rope'); B(11, 95, 355, 22, 7, 22, 'W', 'rope'); B(8, 87, 396, 30, 18, 24, 'S', 'toolRed');
  // third (131): boxes, a lantern
  B(4, 131, 240, 36, 30, 44, 'W', 'card'); B(6, 131, 300, 30, 22, 30, 'W', 'cardDark'); round(22, 372, 7, 131, 150, 'S', 'lantern'); B(20, 150, 370, 4, 6, 4, 'S', 'chrome');
  B(8, 131, 392, 28, 14, 30, 'S', 'steelDark');
  // the top (175): a sleeping bag, a box
  lying(4, 40, 187, 262, 12, 'W', 'roll'); B(6, 175, 300, 32, 24, 40, 'W', 'card');

  // ================= the mower, by the garage door =================
  for (const x of [30, 108]) for (const z of [462, 528]) lying(x, x + 6, 10, z, 10, 'W', 'tyre');
  B(36, 7, 452, 72, 10, 86, 'S', 'mower');
  B(54, 17, 474, 36, 22, 36, 'S', 'engine'); B(58, 39, 478, 16, 7, 14, 'S', 'tankRed'); round(66, 485, 3, 46, 48, 'S', 'steelDark');
  B(76, 39, 482, 12, 4, 22, 'S', 'steelDark');
  for (const x of [38, 103]) lean(x, x + 3, 538, 12, 592, 98, 4, 'S', 'tube');
  B(38, 99, 589, 68, 3, 3, 'S', 'tube');
  B(44, 4, 540, 56, 44, 34, 'W', 'bag');                                                                      // the grass bag: climb it, and jump from it onto the engine
  B(120, 0, 548, 22, 30, 16, 'S', 'tankRed'); B(126, 30, 552, 8, 4, 8, 'S', 'steelDark'); B(138, 22, 554, 10, 3, 3, 'S', 'steelDark');      // a gas can, empty

  // ================= the car, nose in: x 250-420, z 166-560 =================
  const TY = (x, z) => { lying(x, x + 20, 30, z, 30, 'W', 'tyre'); };
  for (const z of [235, 500]) { TY(250, z); TY(400, z); B(249.6, 18, z - 12, 0.4, 24, 24, 'D', 'hub'); B(420, 18, z - 12, 0.4, 24, 24, 'D', 'hub'); }
  // -- the sides: fenders, the strips over the wheel arches (which stand open to y 70), the doors --
  for (const x of [250, 412]) {
    const f = x === 250 ? 250 : 414;
    B(f, 20, 176, 6, 60, 27, 'S', 'paint'); B(f, 70, 203, 6, 10, 64, 'S', 'paint');                           // front fender; over the front arch
    B(x, 20, 267, 8, 60, 201, 'S', 'paint');                                                                   // the doors
    B(f, 70, 468, 6, 10, 64, 'S', 'paint'); B(f, 20, 532, 6, 60, 22, 'S', 'paint');                           // over the rear arch; rear fender
    wedge(f, f + 6, 80, 290, 84, 334, 140, 'S', 'paint'); wedge(f, f + 6, 80, 540, 84, 470, 140, 'S', 'paint');      // the pillars
  }
  B(252, 80, 334, 3, 56, 136, 'S', 'glass'); B(415, 80, 334, 3, 56, 136, 'S', 'glass');                       // side windows
  // -- nose --
  B(250, 18, 166, 170, 16, 10, 'S', 'chrome'); B(256, 20, 176, 158, 60, 2, 'S', 'paintDark');
  B(262, 56, 175.6, 30, 14, 0.4, 'D', 'lamp'); B(378, 56, 175.6, 30, 14, 0.4, 'D', 'lamp'); B(300, 40, 175.6, 70, 26, 0.4, 'D', 'under');
  B(250, 80, 176, 170, 4, 114, 'S', 'paint');                                                                  // the hood
  // -- under the hood: side walls (the left one open over the tyre), the air box inside that gap, the engine, a box behind it --
  B(270, 20, 178, 2, 60, 45, 'S', 'under'); B(270, 20, 223, 2, 40, 24, 'S', 'under'); B(270, 70, 223, 2, 10, 24, 'S', 'under'); B(270, 20, 247, 2, 60, 43, 'S', 'under');
  B(398, 20, 178, 2, 60, 112, 'S', 'under');
  B(256, 16, 176, 124, 4, 114, 'S', 'under'); B(392, 16, 176, 22, 4, 24, 'S', 'under'); B(392, 16, 260, 22, 4, 30, 'S', 'under');      // the tray under it, with a slot to drop out by (x 380-392, z 200-260)
  B(272, 20, 205, 26, 40, 60, 'S', 'airbox');                                                                  // the air box: its top (60) is level with the tyre's
  B(300, 20, 200, 62, 44, 60, 'S', 'engine'); B(304, 64, 204, 54, 6, 52, 'S', 'steelDark');                    // the engine, and its cover (70)
  B(362, 44, 204, 10, 16, 52, 'H', 'manifold');                                                                // the exhaust manifold: still hot
  B(280, 20, 180, 112, 54, 8, 'S', 'radiator'); B(376, 20, 262, 18, 26, 24, 'S', 'battery'); B(380, 46, 266, 3, 3, 3, 'S', 'chrome'); B(388, 46, 266, 3, 3, 3, 'S', 'chrome');
  B(272, 20, 265, 74, 40, 25, 'S', 'steelDark');                                                               // the heater box behind the engine (60): the way to the hole
  // (it reaches the side wall: a slot 14 wide between it and the air box was 40 deep, slick, and no way out of it. Greg, 12-16)
  // -- the firewall, with a hole (x 300-310, y 60-68) --
  B(256, 20, 290, 44, 64, 4, 'S', 'under'); B(310, 20, 290, 104, 64, 4, 'S', 'under'); B(300, 20, 290, 10, 40, 4, 'S', 'under'); B(300, 68, 290, 10, 16, 4, 'S', 'under');
  // -- the windscreen (a ramp up to the roof), the roof, the hatch's glass --
  lean(256, 414, 290, 80, 334, 136, 4, 'S', 'glass');                                                          // (its top runs from the hood's to the roof's)
  B(252, 136, 334, 166, 4, 136, 'S', 'paint');
  wedge(256, 414, 84, 540, 84, 470, 140, 'S', 'glass');
  // -- the tail: solid, hollowed for the rear wheels --
  B(272, 16, 470, 126, 68, 62, 'S', 'paint'); B(256, 16, 532, 158, 68, 22, 'S', 'paint');
  B(250, 18, 554, 170, 16, 8, 'S', 'chrome'); B(258, 58, 554, 26, 12, 0.5, 'D', 'tail'); B(386, 58, 554, 26, 12, 0.5, 'D', 'tail');
  // -- the floor of the cabin, with the rust hole behind the driver's seat (x 300-312, z 413-424) --
  B(258, 16, 294, 154, 4, 119, 'S', 'under'); B(258, 16, 424, 154, 4, 46, 'S', 'under'); B(258, 16, 413, 42, 4, 11, 'S', 'under'); B(312, 16, 413, 100, 4, 11, 'S', 'under');
  B(306, 20, 300, 16, 0.3, 40, 'D', 'mat'); B(350, 20, 300, 46, 0.3, 40, 'D', 'mat');
  // -- inside: the dashboard (hollow behind), the glovebox open, the wheel, seats, the console --
  B(258, 78, 294, 154, 6, 32, 'S', 'dash'); B(258, 56, 322, 92, 22, 4, 'S', 'dash'); B(392, 56, 322, 20, 22, 4, 'S', 'dash'); B(350, 74, 322, 42, 4, 4, 'S', 'dash');
  B(350, 54, 296, 44, 2, 30, 'S', 'dash'); B(350, 56, 296, 2, 18, 26, 'S', 'dash'); B(392, 56, 296, 2, 18, 26, 'S', 'dash');      // the glovebox: floor and sides
  B(352, 52, 326, 40, 2, 14, 'S', 'dash');                                                                     // its door, hanging open
  B(280, 62, 326, 34, 12, 0.4, 'D', 'gauge', T.glow);                                                          // the dials
  B(295, 64, 326, 5, 5, 12, 'S', 'vinyl'); B(284, 78, 338, 27, 3, 3, 'S', 'vinyl'); B(284, 52, 338, 27, 3, 3, 'S', 'vinyl'); B(284, 55, 338, 3, 23, 3, 'S', 'vinyl'); B(308, 55, 338, 3, 23, 3, 'S', 'vinyl');
  for (const x of [270, 345]) { B(x, 20, 345, 55, 28, 55, 'W', 'seat'); B(x, 48, 400, 55, 62, 12, 'W', 'seat'); B(x + 15, 110, 402, 25, 15, 8, 'W', 'seat'); }
  B(325, 20, 300, 20, 26, 110, 'S', 'vinyl'); B(333, 46, 352, 4, 14, 4, 'S', 'chrome'); round(335, 384, 4, 46, 60, 'S', 'cup');
  B(262, 20, 425, 146, 28, 37, 'W', 'seat'); B(262, 48, 462, 146, 58, 8, 'W', 'seat');                        // the back seat
  B(290, 20, 304, 4, 9, 2, 'S', 'steelDark'); B(300, 20, 304, 4, 9, 2, 'S', 'steelDark'); B(311, 20, 304, 4, 12, 2, 'S', 'steelDark');      // pedals
  B(356, 48, 356, 22, 24, 16, 'W', 'paper'); B(380, 48, 362, 14, 3, 10, 'W', 'food'); B(360, 48, 380, 3, 1, 9, 'D', 'canC'); B(368, 48, 384, 8, 1, 2.5, 'D', 'canC');      // a fast-food bag, a box of fries
  // -- under the car: the exhaust --
  B(350, 8, 250, 5, 5, 228, 'H', 'exhaust'); B(340, 5, 478, 26, 11, 46, 'H', 'exhaust'); B(350, 8, 524, 5, 5, 38, 'H', 'exhaust');

  // ================= the door opener, hung over the car =================
  B(262, 244, 286, 36, 18, 50, 'S', 'opener'); B(277, 256, 336, 6, 6, 261, 'S', 'steel');
  for (const [x, z] of [[264, 290], [294, 290], [264, 330], [294, 330]]) B(x, 262, z, 2, 18, 2, 'S', 'steelDark');
  B(266, 243.4, 292, 28, 0.6, 20, 'D', 'lens', T.glow); B(279.6, 214, 430, 0.8, 42, 0.8, 'D', 'pull'); B(278, 208, 428.4, 4, 6, 4, 'D', 'pull');

  // ================= the right side: bins, a skateboard, a ball, tools on the wall =================
  B(504, 0, 520, 44, 70, 44, 'S', 'bin'); B(502, 70, 518, 48, 4, 48, 'S', 'binLid');
  B(496, 0, 452, 52, 3, 46, 'S', 'tub'); B(496, 3, 452, 52, 27, 3, 'S', 'tub'); B(496, 3, 495, 52, 27, 3, 'S', 'tub'); B(496, 3, 455, 3, 27, 40, 'S', 'tub'); B(545, 3, 455, 3, 27, 40, 'S', 'tub');
  round(512, 470, 3.3, 3, 15, 'S', 'sodaCan'); round(524, 480, 3.3, 3, 15, 'S', 'sodaCan'); round(534, 466, 3.5, 3, 25, 'S', 'bottle');
  B(470, 0, 556, 30, 4, 30, 'W', 'pizza'); B(472, 4, 558, 30, 4, 30, 'W', 'pizza');
  B(468, 5, 296, 20, 1.5, 78, 'W', 'deck'); for (const z of [306, 358]) { B(468, 1, z, 4, 4, 5, 'S', 'wheel'); B(484, 1, z, 4, 4, 5, 'S', 'wheel'); }
  round(520, 380, 12, 0, 20, 'S', 'ball'); round(520, 380, 8, 20, 24, 'S', 'ball');
  for (const [z, c, top] of [[400, 'steel', 10], [420, 'iron', 14], [440, 'handle', 8]]) { B(556.5, 20, z, 3.5, 150, 3, 'W', 'handle'); B(554, 6, z - 9, 6, top, 21, 'S', c); }      // a rake, a shovel, a broom: their handles climb
  B(555, 168, 394, 5, 3, 56, 'W', 'shelf');

  const crumb = (x, y, z) => ({ kind: 'crumb', x, y, z });
  (window.LEVELS = window.LEVELS || {}).garage = {
    name: 'The garage',
    boxes,
    // boxes of these colors stay square; the renderer bevels the rest
    square: [C.floor, C.wall, C.ceil, C.gdoor, C.sky, C.glass, C.ply, C.peg, C.step, C.silk, C.under],
    sky: [0.80, 0.80, 0.74],
    real: { pats: { 11: { on: 'concrete' }, 12: { on: 'ply' }, 13: null, 14: 'card', 15: 'ply', 16: { on: 'wall', rough: 0.5 } } },      // the realistic look: js/real.js
    spawn: { x: 490, y: 0, z: 66, yaw: Math.PI },
    rooms: [[0, 0, 0, 560, 280, 600]],
    // patterns 11 and up. paint(u, v, x, y) is called by the renderer only: its noise (h2, fbm) and painter's kit (PK) are in scope there.
    textures: [
      { rep: 200, size: 256, paint: (u, v, x, y) => {                                                          // 11 concrete: speckled, joints every 200, oil stains
        let c = 0.80 + 0.14 * (fbm(u, v, 6, 6, 201, 4) - 0.5) + 0.07 * (h2(x, y, 203) - 0.5);
        if (Math.min(u, 1 - u) < 0.006 || Math.min(v, 1 - v) < 0.006) c *= 0.6;
        const s = fbm(u, v, 3, 3, 205, 3); if (s > 0.62) c *= 1 - Math.min(0.45, (s - 0.62) * 2.4);
        return c; } },
      { rep: 20, size: 64, paint: (u, v, x, y) => {                                                            // 12 pegboard: a hole every 2.5
        const fu = (u * 8) % 1, fv = (v * 8) % 1, d = Math.hypot(fu - 0.5, fv - 0.5);
        return d < 0.17 ? 0.18 : 0.86 + 0.08 * (h2(x, y, 207) - 0.5) + (d < 0.24 ? -0.12 : 0); } },
      { rep: 16, size: 64, paint: (u, v, x, y) => {                                                            // 13 tyre: tread blocks
        const fu = (u * 4) % 1, fv = (v * 8 + (Math.floor(u * 4) & 1) * 0.5) % 1;
        return fu < 0.14 || fv < 0.22 ? 0.42 : 0.86 + 0.1 * (h2(x, y, 209) - 0.5); } },
      { rep: 24, size: 64, paint: (u, v, x, y) => {                                                            // 14 cardboard: fine flutes, scuffs
        const c = 0.86 + 0.05 * Math.sin(u * 6.2832 * 24) + 0.1 * (fbm(u, v, 3, 3, 211, 3) - 0.5) + 0.04 * (h2(x, y, 213) - 0.5);
        return [c, c * 0.97, c * 0.9]; } },
      { rep: 60, size: 128, paint: (u, v) => {                                                                 // 15 plywood: wide wandering grain
        const w = fbm(u, v, 2, 5, 215, 3), line = PK.ss(0.6, 0.95, (v * 7 + w * 2.2) % 1), c = 0.84 + 0.16 * (fbm(u, v, 12, 2, 217, 3) - 0.5) - 0.12 * line;
        return [c, c * 0.96, c * 0.88]; } },
      { rep: 62, size: 128, paint: (u, v, x, y) => {                                                           // 16 the garage door: four raised panels across, a seam under each row
        const fu = (u * 2) % 1, e = Math.min(fu, 1 - fu, v, 1 - v);
        let c = 0.9 + 0.05 * (fbm(u, v, 8, 8, 219, 2) - 0.5);
        if (v > 0.975) c *= 0.55; else if (e > 0.1 && e < 0.13) c *= v < 0.5 === fu < 0.5 ? 1.08 : 0.8;
        return c; } }
    ],
    // an afternoon: the sun comes in low through the door's panes, the sky through them and the side window; the tubes over the car
    // are on, and the shop light over the bench, and a bare bulb in the loft
    lights: [
      { type: 'sun', dir: [-0.18, -0.50, -0.85], color: [1.6, 1.42, 1.1], windows: [0, 1, 2, 3].map(k => [58 + k * 116, 188, 596, 154 + k * 116, 216, 596.2]) },
      { type: 'area', x0: 166, x1: 394, z0: 254, z1: 262, y: 273.8, color: [0.95, 0.98, 1], power: 30000 },
      { type: 'area', x0: 166, x1: 394, z0: 454, z1: 462, y: 273.8, color: [0.95, 0.98, 1], power: 30000 },
      { type: 'area', x0: 114, x1: 226, z0: 28, z1: 34, y: 166.3, color: [1, 0.95, 0.85], power: 9000 },
      { type: 'point', x: 280, y: 264, z: 74, color: [1, 0.82, 0.55], power: 5200 }
    ],
    skylight: { color: [0.75, 0.95, 1.35], windows: [0, 1, 2, 3].map(k => [58 + k * 116, 188, 596, 154 + k * 116, 216, 596.2]).concat([[559, 120, 254, 559.2, 192, 326], [40, 0, 596, 520, 2, 596.2]]) },
    bake: { lm: 5, rays: 32, tight: true },
    // what the player comes in with, and this level's words
    kit: { gloves: true, grapple: true, weapons: ['blaster', 'scatter'] },
    story: {
      title: 'The kitchen is clear. Under the door and down two steps: the garage. You are Buck Fuggs, you still have your gloves, your hook and two guns, and your jetpack is out of gas. Something has let silk down from the loft overhead. Gas up, find something with more punch, and go and see what lives up there.',
      win: 'THE WIDOW IS DEAD. Garage cleared'
    },
    pickups: [
      { kind: 'spray', x: 250, y: 93, z: 40 },
      { kind: 'rifle', x: 23, y: 178, z: 400 },
      { kind: 'jet', x: 62, y: 42, z: 500 },
      { kind: 'plasma', x: 372, y: 59, z: 312 },
      { kind: 'rocket', x: 280, y: 265, z: 310 },
      { kind: 'health', x: 100, y: 28, z: 40 }, { kind: 'health', x: 36, y: 90, z: 338 }, { kind: 'health', x: 335, y: 3, z: 300 }, { kind: 'health', x: 290, y: 63, z: 280 },
      { kind: 'health', x: 335, y: 143, z: 440 }, { kind: 'health', x: 520, y: 3, z: 506 }, { kind: 'health', x: 335, y: 51, z: 444 }, { kind: 'health', x: 140, y: 203, z: 120 },
      { kind: 'health', x: 380, y: 203, z: 40 }, { kind: 'health', x: 72, y: 159, z: 4 },
      crumb(470, 2, 120), crumb(120, 2, 100), crumb(200, 27, 40), crumb(82, 92, 52), crumb(290, 92, 12), crumb(132, 164.5, 5), crumb(20, 45, 300), crumb(22, 89, 330),
      crumb(22, 133, 350), crumb(22, 177, 350), crumb(72, 50, 556), crumb(72, 19, 462), crumb(310, 2, 440), crumb(285, 62, 235), crumb(390, 50, 372), crumb(300, 22, 320),
      crumb(335, 86, 200), crumb(335, 142, 350), crumb(280, 205, 110), crumb(478, 8.5, 334), crumb(520, 6, 474), crumb(90, 202, 90)
    ],
    enemies: [
      ['roach', 380, 0, 100], ['roach', 150, 0, 140], ['roach', 200, 0, 330], ['roach', 470, 0, 420], ['roach', 170, 0, 560],
      ['larva', 480, 0, 500], ['larva', 470, 0, 540], ['larva', 540, 0, 440],
      ['ant', 300, 0, 585], ['ant', 330, 0, 588], ['ant', 360, 0, 584], ['ant', 392, 0, 586], ['ant', 425, 0, 582], ['ant', 452, 0, 576], ['ant', 462, 0, 548], ['ant', 484, 8, 572],
      ['spitter', 124, 90, 34], ['roach', 234, 90, 34], ['roach', 110, 25, 44],
      ['fly', 170, 130, 40], ['fly', 520, 90, 500], ['fly', 500, 110, 540], ['fly', 300, 180, 300], ['fly', 80, 70, 500], ['fly', 420, 246, 100],
      ['spitter', 24, 87, 284], ['roach', 24, 43, 316], ['spider', 22, 131, 292], ['spitter', 22, 175, 284],
      ['brute', 320, 0, 380], ['spider', 285, 60, 232], ['spider', 330, 70, 230], ['roach', 335, 84, 240],
      ['larva', 372, 48, 384], ['larva', 386, 48, 392], ['larva', 290, 20, 334], ['spitter', 300, 84, 308], ['roach', 335, 48, 444], ['spitter', 335, 140, 400],
      ['roach', 72, 17, 520], ['brute', 170, 0, 470],
      ['spider', 120, 200, 86], ['spider', 330, 200, 104],
      ['matriarch', 500, 280, 60, { brain: 'matriarch', boss: true }]
    ],
    // the Widow (js/matriarch.js): where her thread may hang from (the ceiling over the loft; the first is where she sleeps), the deck under
    // her, and the space that wakes her when the player comes into it
    widow: { anchors: [[500, 280, 60], [400, 280, 92], [290, 280, 104], [210, 280, 60], [100, 280, 96], [40, 280, 110]], floor: 200, wake: [0, 198, 0, 560, 280, 152] },
    // for the sandbox modes, should one be played here: where bugs breed, where else they come out, and names for places
    nests: [{ x: 500, y: 200, z: 30, zone: 'The loft' }, { x: 335, y: 0, z: 440, zone: 'Under the car' }, { x: 380, y: 20, z: 440, zone: 'In the car' }, { x: 100, y: 25, z: 30, zone: 'Under the bench' }, { x: 24, y: 131, z: 350, zone: 'The shelves' }],
    vents: [{ x: 300, y: 1, z: 592 }, { x: 5, y: 1, z: 590 }, { x: 555, y: 1, z: 5 }, { x: 5, y: 201, z: 5 }, { x: 335, y: 1, z: 300 }, { x: 22, y: 1, z: 300 }, { x: 550, y: 201, z: 140 }],
    zones: [{ name: 'The loft', x0: 0, y0: 196, z0: 0, x1: 560, y1: 280, z1: 152 }, { name: 'In the car', x0: 250, y0: 16, z0: 166, x1: 420, y1: 136, z1: 562 }, { name: 'Under the car', x0: 250, y0: 0, z0: 166, x1: 420, y1: 16, z1: 562 },
      { name: 'Under the bench', x0: 40, y0: 0, z0: 0, x1: 300, y1: 86, z1: 64 }, { name: 'The shelves', x0: 0, y0: 0, z0: 230, x1: 46, y1: 200, z1: 430 }, { name: 'The garage', x0: 0, y0: 0, z0: 0, x1: 560, y1: 280, z1: 600 }],
    hints: [
      { x0: 430, x1: 560, z0: 0, z1: 150, y0: 0, y1: 20, need: 'jet', text: 'Silk hangs down from the loft overhead. No way up there without the jetpack, and it is out of gas.' },
      { x0: 0, x1: 240, z0: 430, z1: 600, y0: 0, y1: 20, need: 'jet', text: 'A lawnmower. There is gas in that tank: the grass bag at its back is cloth, and cloth can be climbed.' },
      { x0: 215, x1: 250, z0: 190, z1: 280, y0: 0, y1: 20, text: 'Rubber. The gloves grip a tyre, and there is a gap over this one.' },
      { x0: 258, x1: 412, z0: 400, z1: 440, y0: 0, y1: 16, text: 'Daylight through the floor of the car: a rust hole, straight overhead. A way out of it, if not in.' },
      { x0: 250, x1: 420, z0: 176, z1: 290, y0: 84, y1: 100, need: 'jet', text: 'The hood. The windscreen is a ramp from here to the roof.' },
      { x0: 250, x1: 420, z0: 176, z1: 290, y0: 84, y1: 100, text: 'The loft is straight overhead from the front of the hood. The jetpack will do it.' },
      { x0: 252, x1: 418, z0: 334, z1: 470, y0: 140, y1: 160, text: 'The door opener hangs right over you, and there is something lying on it.' },
      { x0: 0, x1: 46, z0: 230, z1: 430, y0: 175, y1: 200, text: 'The top shelf. From up here a rifle would reach the whole garage.' }
    ]
  };
})();
