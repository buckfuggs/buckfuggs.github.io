// More to do behind the walls (Greg 12-17: "more places ... more things to climb on ... go up some slopes"), a part of
// levels/house.js (its header has the recipe). It loads last, after levels/house-secrets.js, and cuts its holes with L.cutOut.
// Units are cm; x runs west to east, z from the back wall (z 0, north) to the front (z 640, south), y up.
//
//   over the tub      "Over the tub": a framed soffit over the tub (inside x 477-629, y 202-240, z 0-78), carrying the bath fan.
//                     Its floor is the soffit's bottom (202). The fan's housing is a ledge 14 up; a foil flex duct runs from it
//                     west and up through a hole in the ceiling (x 522-558, z 36-58) into the attic: walk up it (west) and jump
//                     onto the insulation (250). A builder's lunch bag lies on its side, the crust spilled from it (old food); a
//                     soda can (it clanks). A cut in the back wall's drywall (x 526-554, y 202-230) lets you drop 8 into the
//                     bay over the bathroom window (its head at 194): a mouse has a cache there, shredded paper and seed hulls.
//   the wet wall      "Along the wet wall": a bulkhead over the towel rail and the vanity (inside x 591-629, y 202-240, z 80-213),
//                     joined to the soffit at z 78-80. A batt stuffed in for sound has sagged into a slope at its south end
//                     (up 14 over z 165-213): walk up it south, through a cut in the hall wall's drywall (x 604-626, y 212-234),
//                     onto the old conduit. A cigarette pack (it crinkles).
//   the chase         a plumber's board nailed flat on the back of the bathroom's drywall in the chase's bay z 42-78 (x 631-633,
//                     y 1-202): with the gloves, face west and climb; at its top he goes over west through a cut (y 202-234)
//                     onto the soffit's floor. Low down, a plumber's cut behind the tub (z 60-74, y 0-20) joins the tall slot under
//                     the tub's drain end to the chase: in on foot by the missing access panel.
//   the conduit       an old conduit (x 360-678, y 212-216, z 216-220) along the hall wall's cavity, over both door headers,
//                     through holes drilled in the studs at 560 and 600 (y 212-226), from the stud at 680 to the bedroom door's
//                     header, where a nest may be (320, 212, 220). Walk it like a beam (4 wide). Fallen off, you land at the bottom
//                     of the bays, and walk out by the chase.
//   shelf to shelf    the bedroom/bathroom wall's bay z 162-198 (x 395-405): a cut behind the bedroom's low shelf (106) onto a
//                     block at the same height (A, z 184-198), a fire block 11 down (C, 95, z 174-190) and the bath shelf's
//                     backing 12 under that (B, 83, z 162-188), level with the bathroom's wall shelf through a cut behind it
//                     (z 176-186). On foot both ways; a tape measure the builders lost lies on B. Off B's end you drop to the
//                     outlet's block (30) and out through the bedroom outlet.
//   up the 2x4        the living room/workshop wall's bay z 482-518 (x 475-485): a cut behind the sofa's shelf (102.5, z 505-513)
//                     onto a 2x4 leaning in the bay (wood, slick: up 34 over 36), up it north to 126 at the stud; a jump south
//                     onto a fire block (136, z 494-518), a jump north onto a second one (148, z 482-500), and east through a
//                     cut over the drawer cabinet (150) in the workshop.
// Wall dwellers: twelve vents inside the walls (wall: true), where js/modes.js has silverfish and centipedes come out.
//
// The pieces (the design's numbers: docs in the session notes, fuggs-bungalow-walls-design.md). Every face he can touch is on a
// whole or half cm. Box: x0-x1; y0-y1; z0-z1.
//   #  what                            box                              mat colour          cut
//   1  soffit bottom                   475-629; 200-202; 0-80           S   ceil            1
//   2  soffit, south face              475-591; 202-240; 78-80          S   wallBath        1
//   3  soffit, west end                475-477; 202-240; 0-78           S   wallBath        1
//   4  bath fan housing                576-598; 202-216; 32-56          S   duct            0
//   5  its grille (looks only)         578-596; 199.5-200; 34-54        D   bathroomGrille
//   6  foil flex duct (a wedge)        528-576; 202-244; 40-52          S   uFoil           1   top 244 at x 528 to 202 at x 576
//   7  cut: ceiling and insulation     522-558; 240-250; 36-58              ceil, pink
//   8  cut: chase into the soffit      629-631; 202-234; 44-76              wallBath
//   9  plumber's board                 631-633; 1-202; 46-58            W   ladder          2
//  10  cut: soffit into the window bay 526-554; 202-230; -2-0               wallBath
//  11  mouse cache (looks only)        527-553; 194-195; -11.5 to -2.5  D   mouseCache
//  12  lunch bag on its side           482-508; 202-210; 58-73          S   kraft           1
//  13  crust spilled from it           509-515; 202-203.5; 61-68        W   crust           1
//  14  soda can on its side            606-618; 202-208.5; 60-66.5      S   sodaCan         0
//  15  cut: under the tub into chase   629-631; 0-20; 60-74                 wallBath
//  16  bulkhead bottom                 589-629; 200-202; 80-213         S   ceil            1
//  17  bulkhead, west face             589-591; 202-240; 80-213         S   wallBath        1
//  18  the sagged batt (a wedge)       591-629; 202-216; 165-213        S   pink            1   202 at z 165 to 216 at z 213
//  19  cut: bulkhead into hall wall    604-626; 212-234; 213-215            wallBath
//  20  cigarette pack                  600-609; 202-204; 128-133.5      S   cigPack         1
//  21  old conduit                     360-678; 212-216; 216-220        S   pipe            0
//  22  cut: drilled stud at 560        558-562; 212-226; 215-225            stud
//  23  cut: drilled stud at 600        598-602; 212-226; 215-225            stud
//  24  cut: behind the bedroom shelf   393-395; 106-118; 187-197            wallBed
//  25  cut: behind the bath shelf      405-407; 83-95; 176-186              wallBath
//  26  block B                         395-405; 79-83; 162-188          W   plate           2
//  27  block C                         395-405; 91-95; 174-190          W   plate           2
//  28  block A                         395-405; 102-106; 184-198        W   plate           2
//  29  lost tape measure               396-404; 83-87; 162-167          S   tapeCase        0
//  30  cut: behind the sofa shelf      473-475; 102.5-114.5; 505-513        wallLiv
//  31  the fallen 2x4 (a slab, 4 up)   475-485; 88-126; 482-518         S   stud            2   top 92 at z 518 to 126 at z 482
//  32  fire block 1                    475-485; 132-136; 494-518        W   plate           2
//  33  fire block 2                    475-485; 144-148; 482-500        W   plate           2
//  34  cut: over the drawer cabinet    485-487; 148-160; 488-498            wallShop
// The new colours: mouseCache [0.80, 0.72, 0.56] weave; kraft [0.64, 0.50, 0.32] weave; crust [0.72, 0.52, 0.28]; sodaCan
// [0.72, 0.10, 0.12] metal; cigPack [0.92, 0.90, 0.86]; tapeCase [0.94, 0.76, 0.10] metal.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  const slope = MeshKit.slope;
  paint('mouseCache', [0.80, 0.72, 0.56], T.weave); paint('kraft', [0.64, 0.50, 0.32], T.weave, 1); paint('crust', [0.72, 0.52, 0.28], 0, 1);
  paint('sodaCan', [0.72, 0.10, 0.12], T.metal); paint('cigPack', [0.92, 0.90, 0.86], 0, 1); paint('tapeCase', [0.94, 0.76, 0.10], T.metal);
  // what clatters when he walks into it fast or lands on it (js/clutter-noise.js)
  Object.assign(L.NOISE || (L.NOISE = {}), { sodaCan: 'clank', cigPack: 'crinkle' });
  // the holes: each cuts only the boxes of one colour (the drywall, the stud), so the tiles, trim and studs beside it stay whole
  const cut = (h, ...colors) => L.cutOut(h, b => colors.some(c => b.color === C[c]));
  // a hole on a room's plan, so tools/test-house.js checks it stays open
  const mark = (key, box, note) => { const r = L.plan.rooms[key]; (r.holes || (r.holes = [])).push({ box, note }); };

  // ================= the cuts (before the new boxes go in, so none of them is cut) =================
  cut([522, 240, 36, 558, 250, 58], 'ceil', 'pink');        // 7: the ceiling over the soffit, and the insulation over it, between two joists
  cut([629, 202, 44, 631, 234, 76], 'wallBath');            // 8: the chase into the soffit, between the studs at z 40 and 80
  cut([526, 202, -2, 554, 230, 0], 'wallBath');             // 10: the soffit into the bay over the bathroom window
  cut([629, 0, 60, 631, 20, 74], 'wallBath');               // 15: a plumber's cut behind the tub, into the chase
  cut([604, 212, 213, 626, 234, 215], 'wallBath');          // 19: the bulkhead into the hall wall, over the conduit
  cut([558, 212, 215, 562, 226, 225], 'stud');              // 22: a hole drilled in the stud at 560
  cut([598, 212, 215, 602, 226, 225], 'stud');              // 23: and in the stud at 600
  cut([393, 106, 187, 395, 118, 197], 'wallBed');           // 24: behind the bedroom's low shelf, between the plate and the books
  cut([405, 83, 176, 407, 95, 186], 'wallBath');            // 25: behind the bathroom's wall shelf, between the lotion and the saucer
  cut([473, 102.5, 505, 475, 114.5, 513], 'wallLiv');       // 30: behind the sofa's shelf, between the candy wrapper and the dish
  cut([485, 148, 488, 487, 160, 498], 'wallShop');          // 34: over the drawer cabinet, between the tube tester and the tubes
  mark('bathroom', [629, 0, 60, 631, 20, 74], 'a plumber\'s cut behind the tub, into the chase');
  mark('bedroom', [393, 106, 187, 395, 118, 197], 'a hole behind the shelf, into the wall');
  mark('bathroom', [405, 83, 176, 407, 95, 186], 'a hole behind the wall shelf, into the wall');
  mark('living', [473, 102.5, 505, 475, 114.5, 513], 'a hole behind the sofa shelf, into the wall');
  mark('workshop', [485, 148, 488, 487, 160, 498], 'a hole over the drawer cabinet, into the wall');

  // ================= over the tub: the soffit =================
  box(475, 200, 0, 629, 202, 80, 'S', 'ceil');                                   // 1: its bottom, the floor of the hollow
  box(475, 202, 78, 591, 240, 80, 'S', 'wallBath');                              // 2: its south face (the bulkhead's west face goes on from 591)
  box(475, 202, 0, 477, 240, 78, 'S', 'wallBath');                               // 3: its west end, over the tub's end panel
  box(576, 202, 32, 598, 216, 56, 'S', 'duct');                                  // 4: the bath fan's housing: a ledge 14 up
  box(578, 199.5, 34, 596, 200, 54, 'D', 'bathroomGrille');                      // 5: its grille, seen from the tub
  // 6: the foil duct from the fan up through the ceiling, dumping in the attic, up 42 over 48 going west. A wedge down to the
  // floor, not a slab 10 thick (the design's): under a slab's high end he could walk, and a jump there with the slab's underside
  // over him pushed him down into the floor, and the next step threw him 83 cm west through the soffit's end (js/core.js moveEnt)
  box(528, 202, 40, 576, 244, 52, 'S', 'uFoil').planes = [slope(0, 528, 244, 576, 202, true)];
  box(482, 202, 58, 508, 210, 73, 'S', 'kraft');                                 // 12: a builder's lunch bag on its side
  box(509, 202, 61, 515, 203.5, 68, 'W', 'crust');                               // 13: a sandwich crust spilled from it
  box(606, 202, 60, 618, 208.5, 66.5, 'S', 'sodaCan');                           // 14: a soda can on its side
  box(631, 1, 46, 633, 202, 58, 'W', 'ladder');                                  // 9: the plumber's board on the back of the drywall, in the chase
  box(527, 194, -11.5, 553, 195, -2.5, 'D', 'mouseCache');                       // 11: the mouse's cache, over the window's head

  // ================= along the wet wall: the bulkhead =================
  box(589, 200, 80, 629, 202, 213, 'S', 'ceil');                                 // 16: its bottom
  box(589, 202, 80, 591, 240, 213, 'S', 'wallBath');                             // 17: its west face
  box(591, 202, 165, 629, 216, 213, 'S', 'pink').planes = [slope(2, 165, 202, 213, 216, true)];      // 18: the batt, sagged: up 14 going south
  box(600, 202, 128, 609, 204, 133.5, 'S', 'cigPack');                           // 20: a cigarette pack

  // ================= in the hall wall: the conduit =================
  box(360, 212, 216, 678, 216, 220, 'S', 'pipe');                                // 21: on the bedroom door's header at its west end, against the stud at 680

  // ================= the bedroom/bathroom wall, bay z 162-198: shelf to shelf =================
  box(395, 79, 162, 405, 83, 188, 'W', 'plate');                                 // 26: B, the backing for the bath shelf (83)
  box(395, 91, 174, 405, 95, 190, 'W', 'plate');                                 // 27: C, a fire block offcut: 8 clear over B
  box(395, 102, 184, 405, 106, 198, 'W', 'plate');                               // 28: A, the backing for the bedroom shelf (106): 7 clear over C
  box(396, 83, 162, 404, 87, 167, 'S', 'tapeCase');                              // 29: a tape measure the builders lost, on B
  // (the bath shelf is now reached on foot, and from it the toilet's tank and the rim of the laundry hamper (levels/house-bathroom.js):
  // the hamper's laundry lies 22 under its rim, too deep to jump out of without the gloves. A heap of jeans in its west end, 14 over
  // the laundry and 12 under the rim, is the way out)
  box(413.5, 36, 22, 425, 50, 32, 'W', 'bathLaundry');

  // ================= the living room/workshop wall, bay z 482-518: up the 2x4 =================
  // 31: a 2x4 fallen across the bay, wedged between the studs: a slab 4 thick, up 34 going north (wood slopes are slick)
  box(475, 88, 482, 485, 126, 518, 'S', 'stud').planes = [slope(2, 518, 92, 482, 126, true), slope(2, 518, 88, 482, 122, false)];
  box(475, 132, 494, 485, 136, 518, 'W', 'plate');                               // 32: fire block 1
  box(475, 144, 482, 485, 148, 500, 'W', 'plate');                               // 33: fire block 2, staggered: 8 clear over block 1

  // ================= what the game needs to know =================
  const Z = (name, x0, y0, z0, x1, y1, z1) => ({ name, x0, y0, z0, x1, y1, z1 });
  L.zones.unshift(Z('Over the tub', 477, 200, 0, 629, 242, 78), Z('Along the wet wall', 591, 200, 78, 629, 242, 213), Z('Over the bathroom window', 522, 194, -12, 558, 236, -2));
  // y 3 over the surface. foot: only where tools/test-house.js's flood on foot reaches it
  L.finds.push({ x: 540, y: 197, z: -7, tier: 3 },          // the mouse's cache (only by the soffit)
    { x: 400, y: 86, z: 171, tier: 2 },                     // on block B, by the tape measure
    { x: 480, y: 139, z: 512, tier: 2 });                   // on fire block 1
  L.food.push({ x: 517, y: 202, z: 64.5, zone: 'Over the tub', what: 'builder\'s lunch', kinds: ['silverfish', 'roach', 'ant'] });
  L.nests.push({ x: 500, y: 202, z: 30, zone: 'Over the tub' }, { x: 610, y: 202, z: 110, zone: 'Along the wet wall' });
  // vents inside the walls, at a bay's bottom or a hollow's floor, each reached without cutting: wall: true (js/modes.js sends the
  // wall kinds out of these, and no other kind)
  for (const [x, y, z, zone] of [[620, 202, 20, 'Over the tub'], [610, 202, 150, 'Along the wet wall'],
    [60, 1, 220, 'Inside the hall wall'], [500, 1, 300, 'Inside the hall wall'], [480, 1, 420, 'Inside the living room wall'], [967, 1, 590, 'Inside the east wall'],
    [780, 1, 647, 'Inside the front wall'], [-7, 1, 380, 'Inside the west wall'], [400, 1, 140, 'Inside the bedroom wall'], [640, 1, 100, 'Plumbing chase'],
    [860, 1, -7, 'Inside the back wall'], [240, 1, 12, 'Inside the closet wall']]) L.vents.push({ x, y, z, zone, wall: true });
  L.keep.push([383, 107, 187, 393, 118, 197],               // the bedroom shelf in front of 24
    [407, 83.5, 176, 417, 95, 186],                         // the bath shelf in front of 25
    [463, 103, 505, 473, 114.5, 513],                       // the sofa shelf in front of 30
    [489, 150.5, 488, 499, 160, 498],                       // the cabinet's top in front of 34
    [619, 202.5, 44, 629, 234, 76],                         // the soffit's floor where the board's top lets him off, at 8
    [620, 0.5, 60, 629, 20, 74]);                           // the slot under the tub in front of 15
})();
