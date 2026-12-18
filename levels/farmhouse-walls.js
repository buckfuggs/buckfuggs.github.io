// More to do behind the farmhouse's walls (Greg 12-18: "build behind-the-wall variety into the farmhouse", as the bungalow got in
// levels/house-walls.js), a part of levels/farmhouse.js (see there). It loads last and cuts its holes with L.cutOut
// (levels/farmhouse-secrets.js). Units are cm; x runs west to east, z from the back wall (z 0) to the front, y up.
//
//   behind the bookcase   the parlour's bookcase stands against the wall between parlour and kitchen, its top (194) under the
//                         ceiling. A hole behind its top (x 324-338, y 194-206) goes south through the hall wall's plaster into
//                         the bay x 322-358, onto a fire block at the same height. Old newspapers were stuffed in there against
//                         the draught and have slumped into a slope: up it east (up 24 over 28, they crinkle), a jump west onto a
//                         second block (228), and a jump north up through a hole in the top plate and the ceiling's plaster
//                         onto the floor of the joist bay above (242).
//   between the floors    that joist bay (x 322-358) runs north under the bedroom: a builder's whiskey bottle, a mouse's hoard
//                         of seed corn (old food), and at z 160-200 a heap of sawdust and plaster swept in by the plasterers
//                         against its east side (the way north goes by it), up 22 going north to two floorboards that are up in
//                         the bedroom (x 336-356, z 160-184), between the wardrobe and the chest of drawers. On foot both ways.
//   the mouse road        the mouse has gnawed through the bottoms of the three joists east of that bay (x 360, 400, 440; holes
//                         10 high and 16 wide at z 206-222): on foot from bay to bay to the bay x 442-478, where a hole in the
//                         plaster (x 448-462, z 228-240) looks down on the long-case clock. Old ledgers were stacked on its top
//                         and forgotten (232, the clock's whole top, back to the hall wall, which stops him as he drops in): down
//                         onto them for a find, and a jump back up through the hole (10). Off them to the floor is a long drop.
//   the stair hole        from the ninth stair (198) a hole north into the hall wall's bay x 242-278, onto a fire block where a
//                         mouse keeps its cache (a find), and on north through the kitchen's plaster onto the top of the
//                         dresser (200). On foot both ways: the stairs and the kitchen, joined.
// Wall dwellers: ten vents inside the walls (wall: true), where js/modes.js has silverfish and centipedes come out.
//
// The pieces. Box: x0-x1; y0-y1; z0-z1.
//   #  what                               box                              mat colour     cut
//   1  cut: behind the bookcase's top     324-338; 194-206; 246-248            wallPar
//   2  cut: the top plate                 322-358; 236-240; 248-258            plate
//   3  cut: the ceiling's plaster         322-358; 240-242; 248-256            ceil
//   4  fire block 1                       322-358; 190-194; 248-258        W   plate      2
//   5  the newspapers (a wedge)           330-358; 194-218; 248-258        S   fwNews     0    194 at x 330 to 218 at x 358
//   6  fire block 2                       322-348; 224-228; 248-258        W   plate      2
//   7  cut: the bedroom's floorboards     336-356; 261-264; 160-184            subfloor, boards
//   8  the heap of sawdust (a wedge)      336-356; 242-264; 160-200        S   fwDust     0    242 at z 200 to 264 at z 162
//   9  the whiskey bottle, on its side    330-350; 242-248.4; 66.8-73.2    S   fwBottle   0    (and its neck to x 356)
//  10  the mouse's hoard (looks only)     330-350; 242-242.6; 96-110       D   fwCorn
//  11  cut: gnawed through 3 joists      358-442; 242-252; 206-222            joist
//  13  cut: the plaster over the clock    448-462; 240-242; 228-240            ceil
//  12  5 ledgers on the clock's top       444-466; 202-232; 228-244        W   fwLedger   0    (6 each, every other fwLedger2)
//  14  cut: by the ninth stair            244-260; 198-210; 258-260            wallHall
//  15  fire block 3                       242-278; 194-198; 248-258        W   plate      2
//  16  cut: over the dresser              244-260; 200-212; 246-248            wallKit
//  17  the mouse's cache (looks only)     264-277; 198-198.6; 249-257      D   fwHulls
(function () {
  'use strict';
  const L = LEVELS.farmhouse, box = L.put, C = L.C, T = L.T, K = L.kit, paint = L.paint, U = L.UP;
  const slope = MeshKit.slope, fr = v => v - Math.floor(v);
  // newsprint, for the newspapers: three columns of print, a headline now and then; pattern 11 + its place in L.textures. paint() is
  // called by the renderer only (its h2 and fbm are in scope there)
  const NEWS = 11 + L.textures.length;
  L.textures.push({ rep: 16, size: 64, paint: (v, u) => {      // (u and v swapped: the lines run across a slope that rises along x)
    const col = fr(u * 3), line = Math.floor(v * 24), row = fr(v * 24), inCol = col > 0.07 && col < 0.93;
    let c = 0.9 + 0.05 * (fbm(u, v, 4, 4, 341, 2) - 0.5);
    if (inCol && line % 12 === 0) { if (row > 0.1 && row < 0.9 && h2(Math.floor(u * 9), line, 343) > 0.2) c -= 0.42; }      // a headline
    else if (inCol && row > 0.3 && row < 0.7 && h2(Math.floor(u * 30), line, 347) > 0.22) c -= 0.3;                         // a line of print
    return [c, c * 0.97, c * 0.88]; } });
  paint('fwNews', [0.84, 0.82, 0.74], NEWS);paint('fwDust', [0.80, 0.75, 0.64], T.plaster); paint('fwBottle', [0.52, 0.32, 0.12], T.glass);
  paint('fwCorn', [0.86, 0.68, 0.28]); paint('fwHulls', [0.80, 0.72, 0.56], T.weave);
  paint('fwLedger', [0.40, 0.19, 0.14]); paint('fwLedger2', [0.20, 0.24, 0.18]);
  // what clatters when he walks into it fast or lands on it (js/clutter-noise.js)
  Object.assign(L.NOISE || (L.NOISE = {}), { fwNews: 'crinkle', fwBottle: 'clank' });
  // the holes: each cuts only the boxes of the colours named, so what is beside it stays whole
  if (!L.cutOut) throw new Error('levels/farmhouse-walls.js: levels/farmhouse-secrets.js must load first (L.cutOut)');
  const cut = (h, ...colors) => L.cutOut(h, b => colors.some(c => b.color === C[c]));
  // a hole on a room's plan (tools/test-farmhouse.js checks it stays open)
  const mark = (key, kind, b, note) => { const r = L.plan.rooms[key]; (r[kind] || (r[kind] = [])).push({ box: b, note }); };

  // ================= the cuts (before the new boxes go in, so none of them is cut) =================
  cut([324, 194, 246, 338, 206, 248], 'wallPar');               // 1: behind the bookcase's top
  cut([322, 236, 248, 358, 240, 258], 'plate');                 // 2: the hall wall's top plate over the bay
  cut([322, 240, 248, 358, 242, 256], 'ceil');                  // 3: and the plaster over it, into the joist bay
  cut([336, 261, 160, 356, 264, 184], 'subfloor', 'boards');    // 7: two floorboards up in the bedroom
  cut([358, 242, 206, 442, 252, 222], 'joist');                 // 11: the mouse road, gnawed through the bottoms of three joists
  cut([448, 240, 228, 462, 242, 240], 'ceil');                  // 13: the plaster over the clock
  cut([244, 198, 258, 260, 210, 260], 'wallHall');              // 14: by the ninth stair
  cut([244, 200, 246, 260, 212, 248], 'wallKit');               // 16: over the dresser
  mark('parlour', 'holes', [324, 194, 246, 338, 206, 248], 'a hole behind the bookcase\'s top, into the hall wall');
  mark('between', 'holes', [322, 236, 248, 358, 242, 256], 'a hole in the hall wall\'s top plate and the plaster, from the bay behind the bookcase up into the joists');
  mark('bedroom', 'hatches', [336, 261, 160, 356, U, 184], 'two floorboards are up between the wardrobe and the chest of drawers: down a heap of sawdust into a joist bay');
  mark('parlour', 'hatches', [448, 240, 228, 462, 242, 240], 'a hole in the ceiling over the clock: down onto the ledgers stacked on its top, and back up');
  mark('hall', 'holes', [244, 198, 258, 260, 210, 260], 'a hole by the ninth stair, into the hall wall');
  mark('kitchen', 'holes', [244, 200, 246, 260, 212, 248], 'a hole over the dresser, into the hall wall');

  // ================= behind the bookcase: the hall wall's bay x 322-358 =================
  box(322, 190, 248, 358, 194, 258, 'W', 'plate');                                          // 4: fire block 1, level with the bookcase's top
  box(330, 194, 248, 358, 218, 258, 'S', 'fwNews').planes = [slope(0, 330, 194, 358, 218, true)];      // 5: the newspapers, slumped: up 24 going east
  box(322, 224, 248, 348, 224 + 4, 258, 'W', 'plate');                                      // 6: fire block 2: 10 over the newspapers' top

  // ================= between the floors: the joist bay x 322-358 =================
  box(336, 242, 160, 356, 264, 200, 'S', 'fwDust').planes = [slope(2, 200, 242, 162, 264, true)];      // 8: the heap, up 22 going north into the hole
  K.lying(330, 350, 245.2, 70, 3.2, 'S', 'fwBottle'); K.lying(350, 356, 245.2, 70, 1.4, 'S', 'fwBottle');      // 9: a whiskey bottle the builders left, and its neck
  box(330, 242, 96, 350, 242.6, 110, 'D', 'fwCorn');                                         // 10: a mouse's hoard of seed corn

  // ================= on top of the long-case clock (202), under the hole =================
  for (let i = 0; i < 5; i++) box(444, 202 + 6 * i, 228, 466, 208 + 6 * i, 244, 'W', i % 2 ? 'fwLedger2' : 'fwLedger');      // 12: five old ledgers, 10 under the bay's floor

  // ================= the stair hole: the hall wall's bay x 242-278 =================
  box(242, 194, 248, 278, 198, 258, 'W', 'plate');                                          // 15: fire block 3, level with the ninth stair
  box(264, 198, 249, 277, 198.6, 257, 'D', 'fwHulls');                                      // 17: the mouse's cache, seed hulls and paper

  // ================= what the game needs to know =================
  // y 3 over the surface; none of these is on foot (the stairs and the bookcase are not)
  L.finds.push({ x: 331, y: 231, z: 253, tier: 3 },          // on fire block 2, behind the bookcase
    { x: 270, y: 201, z: 253, tier: 2 },                     // on the mouse's cache, by the ninth stair
    { x: 455, y: 235, z: 236, tier: 3 });                    // on the ledgers on the clock's top
  L.food.push({ x: 340, y: 242, z: 103, zone: 'Between the floors', what: 'a mouse\'s hoard of seed corn', kinds: ['roach', 'ant', 'silverfish'] });
  L.nests.push({ x: 340, y: 242, z: 30, zone: 'Between the floors' }, { x: 420, y: 242, z: 150, zone: 'Between the floors' });
  // vents inside the walls, at a bay's bottom (or a block), each reached without cutting: wall: true (js/modes.js sends the wall
  // kinds out of these, and no other kind)
  for (const [x, y, z, zone] of [[128, 1, 253, 'Inside the hall wall'], [28, 1, 253, 'Inside the hall wall'], [326, 194, 253, 'Inside the hall wall'],
    [-7, 1, 220, 'Inside the west wall'], [313, 1, 12, 'Inside the kitchen wall'], [313, 1, 230, 'Inside the kitchen wall'],
    [260, U + 1, -7, 'Inside the back wall'], [647, U + 1, 15, 'Inside the east wall'], [625, U + 1, 407, 'Inside the front wall'], [313, U + 1, 100, 'Inside the bedroom wall']])
    L.vents.push({ x, y, z, zone, wall: true });
  L.keep.push([324, 194.5, 236, 338, 206, 246],              // the bookcase's top in front of 1
    [322, 228.5, 248, 348, 236, 258],                        // over fire block 2, under the hole
    [320, U + 0.5, 150, 360, U + 20, 194],                   // the bedroom's floor round the floorboards
    [444, 232.5, 228, 466, 240, 240],                        // over the ledgers, under the hole
    [244, 198.5, 260, 260, 210, 280],                        // the ninth stair in front of 14
    [244, 200.5, 230, 260, 212, 246]);                       // the dresser's top in front of 16
})();
