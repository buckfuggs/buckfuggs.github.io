// 3D level for Tiny Bug Hunter. Units are roughly centimetres; you are about 6 tall.
// x runs left to right along the back wall, y is up, z comes out from the back wall into the room.
// Every solid thing is a box: B(x, y, z, width, height, depth, material, color, pattern)
// Materials: 'W' grippy (gloves and hook hold), 'S' slick (nothing holds), 'H' hot (burns), 'D' looks only (not solid).
// Patterns (textures): 0 plain, 1 floor tiles, 2 wood, 3 small wall tiles, 4 glowing, 5 glass, 6 metal, 7 plaster, 8 counter, 9 weave.
// After changing the boxes or lights, re-bake the lighting:  node bake.js kitchen
// A box can also carry .launch = [vx, vy, vz]: stepping on it throws you.
// A new room is a new file like this one.
(function () {
  const C = {
    floor: [0.62, 0.55, 0.45], wall: [0.86, 0.82, 0.70], ceil: [0.93, 0.92, 0.89], tile: [0.88, 0.90, 0.88],
    wood: [0.60, 0.38, 0.19], woodDark: [0.42, 0.26, 0.13], shelf: [0.52, 0.33, 0.16], counter: [0.80, 0.78, 0.72],
    steel: [0.58, 0.62, 0.66], steelDark: [0.30, 0.33, 0.36], fridge: [0.84, 0.87, 0.89], glass: [0.55, 0.80, 0.88],
    hot: [1.0, 0.35, 0.1], sky: [0.62, 0.84, 0.95], white: [0.95, 0.94, 0.90], door: [0.70, 0.50, 0.30], chair: [0.72, 0.30, 0.22],
    plaster: [0.50, 0.47, 0.42], rug: [0.35, 0.45, 0.60], mug: [0.85, 0.30, 0.25], book: [0.25, 0.45, 0.35], bowl: [0.90, 0.85, 0.60],
    apple: [0.80, 0.15, 0.12], cereal: [0.95, 0.75, 0.15], can: [0.75, 0.20, 0.20], spice: [0.75, 0.45, 0.15], toast: [1.0, 0.8, 0.3],
    plank: [0.68, 0.52, 0.32], board: [0.74, 0.58, 0.36], rack: [0.36, 0.24, 0.14]
  };
  const boxes = [];
  // surfaces with no pattern given get one from their color
  const AUTO = { steel: 6, steelDark: 6, fridge: 6, wall: 7, ceil: 7, plaster: 7, white: 7, counter: 8, rug: 9 };
  // what the sandbox's cutter makes of a surface, by its color: 1 cuts fast (drywall, card), 2 slowly (wood); anything else it cannot cut
  const CUT = { wall: 1, plaster: 1, cereal: 1, book: 1, wood: 2, woodDark: 2, shelf: 2, door: 2, chair: 2, board: 2, rack: 2 };      // (the plank is a slope: never cut)
  const B = (x, y, z, w, h, d, mat, color, pat = 0) => { const b = { x0: x, y0: y, z0: z, x1: x + w, y1: y + h, z1: z + d, mat, color: C[color], pat: pat || AUTO[color] || 0, cut: CUT[color] || 0 }; boxes.push(b); return b; };

  // ---- kitchen: 400 wide, 300 deep, 240 high ----
  B(-20, -10, -20, 440, 10, 340, 'S', 'floor', 1);
  B(-20, 240, -20, 440, 10, 340, 'S', 'ceil');
  B(-20, 0, -20, 440, 240, 20, 'S', 'wall');
  B(-20, 0, 300, 440, 240, 20, 'S', 'wall');
  B(-20, 0, 0, 20, 240, 300, 'S', 'wall');
  B(90, 90, 0, 200, 50, 0.5, 'S', 'tile', 3);            // backsplash
  B(152, 142, 0, 66, 70, 0.6, 'D', 'white');             // window
  B(156, 146, 0.6, 58, 62, 0.3, 'D', 'sky', 4);
  B(170, 236, 120, 60, 4, 60, 'S', 'white', 4);          // ceiling light
  B(322, 149.4, 18, 16, 0.6, 14, 'S', 'toast', 4);       // lamp under the hood
  B(483, 234, 228, 4, 6, 4, 'S', 'toast', 4);            // bare bulb in the pantry
  B(120, 0, 120, 120, 0.3, 70, 'D', 'rug');             // rug: looks only
  B(20, 0, 230, 40, 60, 40, 'S', 'steelDark');           // bin
  B(18, 60, 228, 44, 3, 44, 'S', 'steel');
  B(170, 0, 268, 26, 7, 22, 'S', 'bowl');                // pet bowl

  // ---- right wall, with a mouse hole, a crawl space inside it, and the pantry door ----
  B(414, 0, 0, 6, 240, 190, 'S', 'plaster');             // far side of the wall
  B(400, 0, 0, 4, 240, 60, 'S', 'wall');                 // room-side skin, in strips around the two openings
  B(400, 0, 60, 4, 176, 10, 'S', 'wall'); B(400, 190, 60, 4, 50, 10, 'S', 'wall');   // way out, high up
  B(400, 0, 70, 4, 240, 50, 'S', 'wall');
  B(400, 9, 120, 4, 231, 10, 'S', 'wall');               // mouse hole at the floor
  B(400, 0, 130, 4, 240, 60, 'S', 'wall');
  B(404, 0, 0, 10, 240, 60, 'S', 'plaster');             // wall filling, leaving a corridor and a shaft
  B(404, 190, 60, 10, 50, 10, 'S', 'plaster');
  B(404, 10, 70, 10, 230, 60, 'S', 'plaster');
  B(404, 10, 130, 10, 230, 60, 'S', 'plaster');           // (over the corridor: it runs on under this to the doorway, on the pantry side of the door)
  B(404, 0, 60, 1, 176, 10, 'W', 'wood', 2);             // a lath to climb up the shaft
  B(400, 200, 190, 20, 40, 80, 'S', 'wall');             // above the door
  B(404, 7, 190, 6, 193, 80, 'W', 'door', 2);            // the door, with a gap under it
  B(400, 0, 270, 20, 240, 30, 'S', 'wall');
  B(366, 174, 40, 34, 2, 40, 'W', 'shelf', 2);           // spice shelf by the way out
  B(370, 176, 44, 8, 12, 8, 'S', 'glass', 5); B(382, 176, 44, 8, 10, 8, 'S', 'spice');

  // ---- pantry, behind the door ----
  B(420, -10, 160, 140, 10, 150, 'S', 'floor', 1);
  B(420, 240, 160, 140, 10, 150, 'S', 'ceil');
  B(420, 0, 160, 140, 240, 10, 'S', 'wall');
  B(420, 0, 290, 140, 240, 10, 'S', 'wall');
  B(550, 0, 170, 10, 240, 120, 'S', 'wall');
  B(520, 0, 180, 30, 170, 3, 'W', 'wood', 2); B(520, 0, 277, 30, 170, 3, 'W', 'wood', 2);   // shelving: climb the front edges
  for (const sy of [40, 80, 120, 168]) B(520, sy, 183, 30, 2, 94, 'W', 'shelf', 2);
  B(528, 42, 190, 12, 16, 12, 'S', 'steel'); B(528, 42, 206, 12, 16, 12, 'S', 'can');
  B(526, 82, 240, 14, 20, 14, 'S', 'glass', 5); B(524, 122, 186, 20, 30, 12, 'W', 'cereal');
  B(470, 0, 230, 26, 14, 20, 'W', 'white');              // sugar bag
  B(440, 0, 276, 24, 36, 10, 'W', 'cereal');

  // ---- fridge: on feet, with a gap behind ----
  B(10, 8, 8, 70, 172, 64, 'S', 'fridge');
  for (const [fx, fz] of [[12, 10], [74, 10], [12, 66], [74, 66]]) B(fx, 0, fz, 4, 8, 4, 'S', 'steelDark');
  B(74, 30, 72, 2, 60, 2, 'S', 'steel'); B(74, 110, 72, 2, 50, 2, 'S', 'steel');
  B(10, 98, 72, 70, 1, 0.4, 'S', 'steelDark');

  // ---- lower cabinets (hollow) and counter ----
  B(90, 0, 4, 200, 8, 50, 'W', 'woodDark', 2);            // plinth, toe-kick at the front
  B(90, 8, 0, 200, 2, 60, 'W', 'wood', 2);                // cabinet floor
  B(90, 10, 0, 2, 76, 60, 'W', 'wood', 2);                // left side
  B(288, 10, 0, 2, 76, 60, 'W', 'wood', 2);               // right side
  B(158, 10, 0, 2, 76, 48, 'W', 'wood', 2);               // dividers stop short of the doors: a way through
  B(218, 10, 0, 2, 76, 48, 'W', 'wood', 2);
  // doors, each pair with a crack you fit through and the roaches do not
  B(92, 10, 58, 29, 76, 2, 'W', 'wood', 2); B(129, 10, 58, 31, 76, 2, 'W', 'wood', 2);
  B(160, 10, 58, 25, 76, 2, 'W', 'wood', 2); B(193, 10, 58, 27, 76, 2, 'W', 'wood', 2);
  B(220, 10, 58, 30, 76, 2, 'W', 'wood', 2); B(258, 10, 58, 30, 76, 2, 'W', 'wood', 2);
  B(92, 46, 0, 66, 2, 40, 'W', 'shelf', 2);               // shelves
  B(220, 46, 0, 68, 2, 40, 'W', 'shelf', 2);
  // counter, with the sink cut out
  B(90, 86, 0, 76, 4, 60, 'W', 'counter');
  B(212, 86, 0, 78, 4, 60, 'W', 'counter');
  B(166, 86, 0, 46, 4, 12, 'W', 'counter');
  B(166, 86, 48, 46, 4, 12, 'W', 'counter');
  // sink basin (steel: no way out but the drain)
  B(166, 66, 12, 46, 20, 2, 'S', 'steel'); B(166, 66, 46, 46, 20, 2, 'S', 'steel');
  B(166, 66, 14, 2, 20, 32, 'S', 'steel'); B(210, 66, 14, 2, 20, 32, 'S', 'steel');
  B(168, 66, 14, 16, 2, 32, 'S', 'steel'); B(194, 66, 14, 16, 2, 32, 'S', 'steel');
  B(184, 66, 14, 10, 2, 11, 'S', 'steel'); B(184, 66, 35, 10, 2, 11, 'S', 'steel');   // 10 x 10 drain hole
  // faucet (hookable)
  B(186, 90, 3, 6, 24, 5, 'W', 'steel'); B(187, 110, 8, 4, 4, 22, 'W', 'steel');
  // things on the counter
  B(124, 90, 38, 24, 12, 14, 'S', 'steel');               // toaster
  B(127, 102, 42, 18, 0.4, 6, 'S', 'toast', 4).launch = [95, 92, 0];   // step on the slot: it throws you over the sink
  B(100, 90, 14, 12, 14, 12, 'S', 'mug');
  B(225, 90, 6, 22, 5, 22, 'S', 'white');                 // plates
  B(250, 90, 2, 6, 30, 18, 'W', 'book', 0);

  // ---- stove, hood ----
  B(300, 8, 0, 60, 80, 60, 'S', 'steel');
  for (const [fx, fz] of [[302, 2], [354, 2], [302, 54], [354, 54]]) B(fx, 0, fz, 4, 8, 4, 'S', 'steelDark');
  for (const [bx, bz] of [[306, 8], [336, 8], [306, 34], [336, 34]]) B(bx, 88, bz, 18, 0.6, 18, 'H', 'hot', 4);
  B(308, 28, 60, 44, 34, 0.5, 'S', 'steelDark');
  B(300, 150, 0, 60, 18, 50, 'S', 'steel'); B(320, 168, 0, 20, 72, 20, 'S', 'steel');

  // ---- wall cabinets: glass on the left, hollow wood on the right ----
  B(90, 140, 0, 60, 60, 35, 'S', 'glass', 5);
  B(220, 140, 0, 70, 2, 35, 'W', 'wood', 2); B(220, 198, 0, 70, 2, 35, 'W', 'wood', 2);
  B(220, 142, 0, 2, 56, 35, 'W', 'wood', 2); B(288, 142, 0, 2, 56, 35, 'W', 'wood', 2);
  B(222, 142, 33, 29, 56, 2, 'W', 'wood', 2); B(259, 142, 33, 29, 56, 2, 'W', 'wood', 2);
  B(222, 168, 0, 66, 2, 20, 'W', 'shelf', 2);

  // ---- table and chair ----
  B(250, 72, 170, 100, 4, 80, 'W', 'wood', 2);
  for (const [lx, lz] of [[252, 172], [343, 172], [252, 243], [343, 243]]) B(lx, 0, lz, 5, 72, 5, 'W', 'woodDark', 2);
  B(215, 42, 195, 30, 3, 30, 'W', 'chair', 2);            // seat
  B(215, 0, 195, 3, 100, 3, 'W', 'chair', 2); B(215, 0, 222, 3, 100, 3, 'W', 'chair', 2);   // back posts: climb these
  B(215, 70, 198, 2, 25, 24, 'W', 'chair', 2);
  B(242, 0, 195, 3, 42, 3, 'W', 'chair', 2); B(242, 0, 222, 3, 42, 3, 'W', 'chair', 2);
  B(310, 76, 215, 28, 8, 28, 'S', 'bowl'); B(317, 84, 222, 14, 12, 14, 'S', 'apple');

  // ---- for the Deathmatch too (Greg 12-19: "I want it to be a deathmatch arena, too"): more to climb, cross and hide behind,
  // in the spirit of the giant-kitchen maps, its own layout. Nothing here is a way off the floor without the gloves, so the
  // Campaign keeps its order (gloves, then the hook into the wall cabinet, then the jetpack to the fridge top).
  // A second chair on the table's north side, its back to the counter
  B(285, 42, 130, 30, 3, 30, 'W', 'chair', 2);            // seat
  B(285, 0, 130, 3, 100, 3, 'W', 'chair', 2); B(312, 0, 130, 3, 100, 3, 'W', 'chair', 2);   // back posts
  B(288, 70, 130, 24, 25, 2, 'W', 'chair', 2);
  B(285, 0, 157, 3, 42, 3, 'W', 'chair', 2); B(312, 0, 157, 3, 42, 3, 'W', 'chair', 2);
  B(288, 45, 136, 24, 10, 22, 'W', 'book', 2); B(290, 55, 146, 20, 10, 13, 'W', 'book', 2);    // cookbooks stacked on its seat: steps up to the table
  // a third knocked over on its back by the left wall: the seat a wall to hide behind, its legs sticking out over the floor
  B(35, 0, 110, 3, 3, 100, 'W', 'chair', 2); B(62, 0, 110, 3, 3, 100, 'W', 'chair', 2);   // back posts, lying
  B(38, 0, 115, 24, 2, 25, 'W', 'chair', 2);
  B(35, 0, 165, 30, 30, 3, 'W', 'chair', 2);              // seat, on edge
  B(35, 27, 168, 3, 3, 42, 'W', 'chair', 2); B(62, 27, 168, 3, 3, 42, 'W', 'chair', 2);     // legs, in the air
  // a loose shelf plank laid from the counter to the table: a bridge, a gentle slope, the floor under it open
  { const b = B(262, 74, 56, 12, 20, 122, 'W', 'plank', 2); b.planes = [MeshKit.slope(2, 60, 91, 170, 77, true), MeshKit.slope(2, 60, 90, 170, 76, false)]; }
  // a cutting board stood on end at the counter's right end, flush with the cabinet sides: the gap by the stove is one climb
  // from the floor to the wall cabinet's top
  B(286, 90, 4, 4, 52, 12, 'W', 'board', 2);
  // a baker's rack against the front wall: walk under it; each shelf has a gap at one end (east, west, east in turn) with two
  // cookbooks there as steps up to the next (the low one at the front, the tall one behind it, then a hop sideways onto the
  // shelf over); the shelf at 82 is a hop from the table; its top looks over the room
  B(225, 0, 268, 3, 116, 32, 'W', 'rack', 2); B(342, 0, 268, 3, 116, 32, 'W', 'rack', 2);    // ends
  B(228, 18, 268, 114, 2, 32, 'W', 'shelf', 2);           // bottom shelf, its top 20: open under it, too high to jump to (the gloves: climb an end)
  B(320, 20, 270, 22, 11, 14, 'W', 'book', 2); B(320, 20, 284, 22, 22, 14, 'W', 'book', 2);   // steps 31, 42 to the next
  B(228, 46, 268, 92, 2, 32, 'W', 'shelf', 2);            // 48, gap at the east end
  B(228, 48, 270, 22, 11, 14, 'W', 'book', 2); B(228, 48, 284, 22, 22, 14, 'W', 'book', 2);   // steps 59, 70
  B(250, 80, 268, 92, 2, 32, 'W', 'shelf', 2);            // 82, gap at the west end
  B(320, 82, 270, 22, 11, 14, 'W', 'book', 2); B(320, 82, 284, 22, 22, 14, 'W', 'book', 2);   // steps 93, 104
  B(228, 114, 268, 92, 2, 32, 'W', 'shelf', 2);           // top, 116, gap at the east end
  B(240, 20, 280, 16, 20, 14, 'S', 'glass', 5); B(262, 48, 284, 26, 18, 14, 'W', 'cereal');      // a jar, a bread box
  B(290, 82, 280, 14, 22, 14, 'S', 'can'); B(236, 116, 280, 20, 14, 16, 'S', 'mug');            // a can, a pot

  const crumb = (x, y, z) => ({ kind: 'crumb', x, y, z });
  (window.LEVELS = window.LEVELS || {}).kitchen = {
    name: 'The Kitchen',
    boxes,
    // the Deathmatch's places for things (js/deathmatch.js: in place of L.finds, which the kitchen leaves out so its test Hunt
    // still hands out every weapon): y 3 over what it lies on; foot: reached on foot with the gloves
    arena: { finds: [
      [60, 3, 40], [125, 13, 30], [125, 51, 20], [250, 13, 30], [150, 93, 50], [235, 93, 50], [330, 3, 30], [330, 171, 30],
      [255, 203, 18], [285, 79, 225], [330, 3, 185], [300, 68, 152], [409, 3, 160], [490, 3, 205], [535, 173, 200],
      [270, 119, 284], [300, 3, 284], [272, 85, 284], [50, 3, 190], [90, 3, 280], [380, 3, 280]
    ].map(([x, y, z]) => ({ x, y, z, tier: 1, foot: true })),
      // the snipers' perches (js/bots.js perches(); Greg 12-19: "put more sniper perches up high in the kitchen"): spots 6 cm in from
      // the front edges of the wall cabinet, the hood, the spice shelf and the rack's top, the counter's lip, the plank; one on the floor
      perches: [[255, 200, 29], [330, 168, 44], [385, 176, 74], [285, 116, 274], [150, 90, 54], [266, 82, 130], [106, 0, 221]] },
    // boxes of these colors stay square; the renderer bevels the rest (js/render.js, bevOf)
    square: [C.floor, C.wall, C.ceil, C.tile, C.plaster, C.sky, C.glass],
    sky: [0.86, 0.82, 0.70],
    // the realistic look (js/real.js; the photos: textures/CREDITS.md)
    real: {
      photos: 'kitchen', lamp: [200, 228, 150], room: [0, 0, 0, 400, 240, 300], from: [205, 105, 165],
      mats: {
        floor: { rep: 97, rough: 0.62, relief: 1.1 }, wall: { rep: 110, relief: 0.4 }, teak: { rep: 90, rough: 0.72, grain: true }, mahogany: { rep: 100, rough: 1.3, grain: true },
        splash: { rep: 50, rough: 1.6 }, steel: { rep: 60, metal: 0.85, rough: 1, relief: 0.6 }, granite: { rep: 48, rough: 3, coat: 0.02 }, rug: { rep: 40, relief: 1.2 }, cloth: { rep: 30 }
      },
      pats: { 1: 'floor', 2: 'teak', 3: 'splash', 6: 'steel', 7: 'wall', 8: 'granite', 9: 'rug' },
      looks: [
        [C.floor, 'floor', [0.98, 1, 1.06]], [C.wall, 'wall', [1.24, 1.2, 1.08]], [C.ceil, 'wall', [1.36, 1.38, 1.4]], [C.plaster, 'wall', [0.75, 0.72, 0.68]],
        [C.wood, 'teak', [0.9, 0.88, 0.84]], [C.shelf, 'teak', [0.78, 0.74, 0.7]], [C.door, 'teak', [1, 0.98, 0.94]], [C.plank, 'teak', [1.05, 1.05, 1.02]], [C.board, 'teak', [1.1, 1.1, 1.1]],
        [C.woodDark, 'mahogany', [1.9, 2.2, 2.4]], [C.rack, 'mahogany', [1.6, 1.8, 2]], [C.chair, 'mahogany', [2.4, 2.2, 2.4]],
        [C.counter, 'granite', [1, 1, 1]], [C.tile, 'splash', [0.92, 0.94, 0.93]], [C.steel, 'steel', [1.15, 1.15, 1.15]], [C.steelDark, 'steel', [0.5, 0.5, 0.52]], [C.fridge, 'steel', [1.35, 1.36, 1.38]],
        [C.book, 'cloth', [0.7, 2.4, 1.7]], [C.glass, 5, [0.10, 0.14, 0.14]]
      ]
    },
    spawn: { x: 300, y: 0, z: 215, yaw: 0 },
    // where the playable space is, so the light baker skips surfaces nobody can see: [x0, y0, z0, x1, y1, z1]
    rooms: [[0, 0, 0, 400, 240, 300], [400, 0, 0, 420, 240, 300], [420, 0, 170, 550, 240, 290]],
    // lights for the baker. area: a glowing rectangle on the ceiling. sun: comes in through a window on the back wall. point: a bulb.
    lights: [
      { type: 'area', x0: 170, x1: 230, z0: 120, z1: 180, y: 235.8, color: [1, 0.93, 0.80], power: 50000 },
      { type: 'sun', dir: [0.28, -0.62, 0.73], color: [1.6, 1.45, 1.15], window: [156, 146, 214, 208] },
      { type: 'point', x: 330, y: 148.5, z: 25, color: [1, 0.85, 0.6], power: 2900 },
      { type: 'point', x: 485, y: 232, z: 230, color: [1, 0.85, 0.65], power: 6500 }
    ],
    skylight: { color: [0.75, 0.95, 1.35], window: [156, 146, 214, 208] },
    pickups: [
      { kind: 'gloves', x: 45, y: 3, z: 4 },
      { kind: 'grapple', x: 110, y: 51, z: 15 },
      { kind: 'scatter', x: 270, y: 93, z: 30 },
      { kind: 'plasma', x: 290, y: 79, z: 190 },
      { kind: 'jet', x: 240, y: 145, z: 14 },
      { kind: 'spray', x: 535, y: 173, z: 230 },
      { kind: 'health', x: 5, y: 3, z: 40 }, { kind: 'health', x: 190, y: 13, z: 30 },
      { kind: 'health', x: 380, y: 3, z: 20 }, { kind: 'health', x: 140, y: 203, z: 10 },
      { kind: 'health', x: 110, y: 93, z: 50 }, { kind: 'health', x: 390, y: 179, z: 65 },
      { kind: 'health', x: 430, y: 3, z: 180 },
      crumb(45, 2, 40), crumb(20, 2, 4), crumb(140, 12, 30), crumb(150, 50, 10), crumb(200, 12, 10),
      crumb(270, 50, 20), crumb(100, 92, 52), crumb(240, 92, 30), crumb(330, 90, 30), crumb(300, 78, 235),
      crumb(230, 47, 210), crumb(255, 202, 17), crumb(120, 202, 25), crumb(340, 170, 40), crumb(375, 178, 70),
      crumb(409, 2, 95), crumb(483, 16, 240), crumb(535, 123, 260), crumb(60, 182, 60), crumb(380, 2, 285)
    ],
    enemies: [
      ['roach', 200, 0, 150], ['roach', 120, 0, 220], ['roach', 360, 0, 110], ['roach', 60, 0, 160],
      ['larva', 30, 0, 40], ['larva', 60, 0, 30],
      ['roach', 250, 10, 25], ['larva', 190, 10, 40], ['spitter', 140, 48, 15],
      ['roach', 130, 90, 30], ['fly', 200, 115, 40], ['fly', 260, 118, 30], ['spitter', 282, 90, 14],
      ['spitter', 335, 76, 190], ['brute', 268, 142, 16],
      ['fly', 180, 215, 25], ['fly', 60, 205, 45], ['fly', 320, 120, 200],
      ['spider', 409, 0, 78], ['spider', 340, 168, 38], ['spider', 500, 0, 190],
      ['ant', 380, 0, 228], ['ant', 372, 0, 240], ['ant', 455, 0, 225], ['ant', 462, 0, 250], ['ant', 480, 0, 262],
      ['ant', 500, 0, 240], ['ant', 495, 0, 222], ['ant', 476, 14, 238], ['ant', 510, 0, 265],
      ['queen', 45, 190, 40]
    ],
    boss: { minX: 22, maxX: 138, z: 34, y: 196, wakeX: 160, wakeY: 170 },
    // for the sandbox modes: where bugs breed (hidden places), other spots they can pour out of, and names for places
    nests: [{ x: 45, y: 0, z: 40, zone: 'Under the fridge' }, { x: 409, y: 0, z: 100, zone: 'Inside the wall' }, { x: 535, y: 170, z: 260, zone: 'Pantry top shelf' }, { x: 120, y: 10, z: 20, zone: 'Under the sink' }],
    vents: [{ x: 189, y: 68, z: 30 }, { x: 402, y: 1, z: 125 }, { x: 407, y: 1, z: 230 }, { x: 395, y: 180, z: 65 }, { x: 255, y: 150, z: 45 }, { x: 5, y: 1, z: 5 }],
    zones: [{ name: 'Kitchen', x0: 0, y0: 0, z0: 0, x1: 400, y1: 240, z1: 300 }, { name: 'Inside the wall', x0: 400, y0: 0, z0: 0, x1: 420, y1: 240, z1: 190 }, { name: 'Pantry', x0: 420, y0: 0, z0: 160, x1: 560, y1: 240, z1: 300 }],
    hints: [
      { x0: 230, x1: 400, z0: 150, z1: 300, y0: 0, y1: 20, need: 'gloves', text: 'Everything is miles overhead. Something is rustling behind the fridge, far left.' },
      { x0: 286, x1: 302, z0: 0, z1: 70, y0: 0, y1: 20, need: 'gloves', text: 'A gap between the cabinets and the stove. No way up without some grip.' },
      { x0: 212, x1: 290, z0: 0, z1: 60, y0: 88, y1: 110, need: 'grapple', text: 'The wall cabinets are way overhead. Grip could take you up the board by the stove, or a hook could reach them. Try inside the lower cabinets.' },
      { x0: 218, x1: 292, z0: 0, z1: 40, y0: 198, y1: 230, need: 'jet', text: 'Too far to jump, and nothing sticks to glass.' },
      { x0: 404, x1: 414, z0: 58, z1: 72, y0: 0, y1: 12, need: 'gloves', text: 'A wooden lath runs up inside the wall. You would need grip to climb it.' },
      { x0: 385, x1: 400, z0: 110, z1: 140, y0: 0, y1: 12, text: 'A mouse hole.' },
      { x0: 385, x1: 400, z0: 190, z1: 270, y0: 0, y1: 12, text: 'There is a gap under the door. You would fit.' }
    ]
  };
})();
