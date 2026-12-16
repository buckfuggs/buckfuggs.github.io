// Hollow things lying about the bungalow, to crawl into: a part of levels/house.js (its header has the recipe). Real sizes, in cm
// (the player is 6 tall and 3 wide, a roach 10 long). Each has a way in he walks through, a way out the other side or a turn,
// something to climb or step onto, and a place the Hunt deals loot to (a find, a heart or old food). Deep inside each is a
// pocket where a huddle of roaches may be packed asleep (js/huddles.js deals them, the Hunt only).
//
//   the cardboard box   bedroom, x 156-202, z 168-200, 30 high: a moving box tipped on its side, its open top to the north, one flap
//                       out flat over it and one swung open. Paperbacks stacked inside along the west side (10 high: a find on
//                       them); the back east corner torn open low (13 wide, 9 high): a way out east. Pocket: the back east corner.
//   the grocery bag     living room, x 84-127, z 490-520, 17 high: a paper grocery bag on its side, its mouth to the east, the
//                       top edge folded in. A box of cereal flat inside (a step of 5), a heel of bread by the mouth (old food),
//                       a tear in the bottom (12 wide): a way out west. Pocket: the back south corner, past the cereal.
//   the work boot       living room by the boot tray, x 40-72, z 538-577, 12 high (a boot's width, on its side): in at the top of
//                       the shaft (12 wide, 9 high, facing south), along the shaft, and round the turn into the foot to the toe,
//                       where a sock is balled and a heart may lie. The laces pulled out: the tongue's gap on the instep (9
//                       wide, 7.5 high) is a way out. Pocket: the heel and up the shaft.
//   the laundry pile    utility room, x 822-902, z 72-132, up to 21 high: jeans, a towel, a hoodie, a T-shirt and socks
//                       heaped up, a burrow under the towel: in from the north (13 wide), into a hollow in the middle (a balled
//                       sock in it, a step of 5), out to the east (13 wide). A find in the north burrow. Pocket: the hollow's
//                       south-west side.
//   the guitar amp      workshop, against the east wall, x 928-950, z 430-480, 42 high: a combo amp turned to the wall with its
//                       back off (the panel lies on the floor in front): the speaker on the baffle (its magnet in the way),
//                       the chassis overhead with its tubes hanging down. A corner chewed through low on the north side (12
//                       wide): a way out. A find by the south side. Pocket: the north floor, under the tubes.
//   the keyboard bag    workshop, x 782-890, z 372-406, 14 high: a 61-key gig bag, empty, half unzipped: the front open from x
//                       840 (its flap down on the floor), a long low tunnel west to the padded end pocket, round its divider;
//                       the east end unzipped too (18 wide). The sustain pedal and the power brick inside; a find by the east
//                       end. Pocket: the end pocket, behind the divider.
//   the trash can       workshop, x 512-552, z 409-439, 26 high: a kitchen can on its side, its mouth to the east, the liner
//                       half pulled out; crumpled paper, coffee grounds and a banana peel (old food) inside; a crack in the
//                       bottom (12 wide): a way out west. Pocket: the back, behind the paper.
// L.huddles (js/huddles.js reads it): for each, { what, zone, thing (its box), pocket (the box roaches pack in, y0 its floor),
// way (the points a roach runs by from the pocket out of the mouth, the last just outside), out ([x, z] the way the mouth faces) }.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  // A flat plate with holes in it: thin along ax ('x', 'y' or 'z'), from t0 to t1; across it a0..a1 and b0..b1 (a z plate: x
  // then y; an x plate: z then y; a y plate: x then z). holes: [[a0, a1, b0, b1], ...] left open. As few boxes as it takes.
  function plate(ax, t0, t1, a0, a1, b0, b1, holes, mat, color) {
    const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), uniq = l => [...new Set(l)].sort((p, q) => p - q);
    const as = uniq([a0, a1].concat(...holes.map(h => [cl(h[0], a0, a1), cl(h[1], a0, a1)])));
    const bs = uniq([b0, b1].concat(...holes.map(h => [cl(h[2], b0, b1), cl(h[3], b0, b1)])));
    const open = (a, b) => holes.some(h => a > h[0] && a < h[1] && b > h[2] && b < h[3]);
    const rows = [];
    for (let j = 0; j + 1 < bs.length; j++) {
      const bm = (bs[j] + bs[j + 1]) / 2, runs = [];
      for (let i = 0; i + 1 < as.length; i++) {
        if (open((as[i] + as[i + 1]) / 2, bm)) continue;
        const r = runs[runs.length - 1];
        if (r && r[1] === as[i]) r[1] = as[i + 1]; else runs.push([as[i], as[i + 1]]);
      }
      const key = runs.join(';'), last = rows[rows.length - 1];
      if (last && last.key === key) last.b1 = bs[j + 1]; else rows.push({ key, runs, b0: bs[j], b1: bs[j + 1] });
    }
    for (const r of rows) for (const [u0, u1] of r.runs) {
      if (ax === 'z') box(u0, r.b0, t0, u1, r.b1, t1, mat, color);
      else if (ax === 'x') box(t0, r.b0, u0, t1, r.b1, u1, mat, color);
      else box(u0, t0, r.b0, u1, t1, r.b1, mat, color);
    }
  }
  L.food = L.food || [];
  L.huddles = L.huddles || [];
  const zone = (name, b) => L.zones.unshift({ name, x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] });
  const hollow = (what, name, thing, pocket, way, out) => { zone(name, thing); L.huddles.push({ what, zone: name, thing, pocket, way, out }); };

  paint('holCard', [0.70, 0.54, 0.34], T.plain, 1); paint('holTape', [0.80, 0.72, 0.50], T.plain); paint('holBookA', [0.60, 0.20, 0.16], T.plain, 1);
  paint('holBookB', [0.20, 0.36, 0.52], T.plain, 1); paint('holBookC', [0.86, 0.80, 0.62], T.plain, 1); paint('holShirt', [0.30, 0.44, 0.32], T.weave, 1);
  paint('holPaper', [0.66, 0.50, 0.32], T.plain, 1); paint('holCereal', [0.88, 0.64, 0.16], T.plain, 1); paint('holBread', [0.74, 0.52, 0.26], T.plain, 1);
  paint('holCrumb', [0.82, 0.66, 0.40], T.plain, 1); paint('holReceipt', [0.94, 0.93, 0.90], T.plain, 1); paint('holLeather', [0.30, 0.18, 0.10], T.plain, 1); paint('holEyelet', [0.66, 0.62, 0.52], T.metal);
  paint('holSole', [0.13, 0.11, 0.10], T.plain); paint('holLace', [0.78, 0.68, 0.48], T.plain, 1); paint('holSock', [0.86, 0.84, 0.80], T.weave, 1);
  paint('holJeans', [0.24, 0.32, 0.50], T.weave, 1); paint('holTowel', [0.80, 0.38, 0.30], T.weave, 1); paint('holHoodie', [0.40, 0.42, 0.46], T.weave, 1);
  paint('holSockDark', [0.20, 0.20, 0.22], T.weave, 1); paint('holTee', [0.92, 0.88, 0.70], T.weave, 1);
  paint('holTolex', [0.10, 0.10, 0.11], T.weave, 2); paint('holGrille', [0.62, 0.58, 0.48], T.weave, 1); paint('holBaffle', [0.32, 0.25, 0.18], T.wood, 2);
  paint('holCone', [0.16, 0.15, 0.14], T.plain, 1); paint('holMagnet', [0.40, 0.40, 0.42], T.metal); paint('holChassis', [0.72, 0.73, 0.75], T.metal);
  paint('holTube', [0.72, 0.78, 0.80], T.glass); paint('holIron', [0.16, 0.16, 0.18], T.metal);
  paint('holNylon', [0.12, 0.13, 0.15], T.weave, 1); paint('holZip', [0.55, 0.55, 0.58], T.metal); paint('holPedal', [0.16, 0.16, 0.17], T.plain);
  paint('holBrick', [0.09, 0.09, 0.10], T.plain); paint('holSheet', [0.92, 0.91, 0.86], T.plain, 1);
  paint('holBin', [0.84, 0.85, 0.82], T.plain); paint('holLiner', [0.10, 0.10, 0.12], T.plain, 1); paint('holPeel', [0.92, 0.80, 0.26], T.plain, 1);
  paint('holGrounds', [0.20, 0.14, 0.10], T.plain);
  // what clatters when he walks into it fast or lands on it (js/clutter-noise.js): colour name, sound
  Object.assign(L.NOISE || (L.NOISE = {}), {
    holPaper: 'crinkle', holCereal: 'crinkle', holLiner: 'crinkle', holReceipt: 'crinkle'
  });

  // ================= the cardboard box (bedroom) =================
  {
    const c = 'holCard';
    box(156, 0, 168, 202, 1, 200, 'W', c); box(156, 29, 168, 202, 30, 200, 'W', c);                   // its sides: now floor and roof
    box(156, 1, 168, 157, 29, 200, 'W', c); box(157, 1, 199, 201, 29, 200, 'W', c);                   // the west side, the bottom (now the back)
    plate('x', 201, 202, 168, 200, 1, 29, [[186, 199, 1, 10]], 'W', c);                                  // the east side, torn open low at the back
    box(156, 29.5, 154, 202, 30, 168, 'W', c); box(141, 1, 167.5, 156, 29, 168, 'W', c);               // a flap out flat over the mouth, one swung open
    box(156, 30, 181, 202, 30.1, 185, 'D', 'holTape'); box(202, 14, 181, 202.1, 30, 185, 'D', 'holTape');   // the tape, split
    box(202, 1, 186, 202.5, 8, 191, 'D', c);                                                            // the torn piece, hanging
    box(158, 1, 176, 176, 4, 196, 'W', 'holBookA'); box(158.5, 4, 177, 175, 7, 195, 'W', 'holBookB'); box(159, 7, 178, 174.5, 10, 194.5, 'W', 'holBookC');
    box(162, 1, 170, 190, 2, 176, 'W', 'holShirt');                                                     // an old T-shirt, folded
    L.finds.push({ x: 166.5, y: 13, z: 186, tier: 3, foot: true });                                       // on the books
    hollow('the cardboard box', 'In the cardboard box', [156, 0, 168, 202, 30, 200], [179, 1, 178, 200, 11, 198],
      [[189, 1, 188], [189, 1, 172], [189, 0, 162]], [0, -1]);
  }

  // ================= the grocery bag (living room) =================
  {
    const c = 'holPaper';
    box(84, 0, 490, 127, 0.5, 520, 'W', c); box(84, 16.5, 490, 127, 17, 520, 'W', c);
    box(84, 0.5, 490, 127, 16.5, 490.5, 'W', c); box(84, 0.5, 519.5, 127, 16.5, 520, 'W', c);
    plate('x', 84, 84.5, 490.5, 519.5, 0.5, 16.5, [[500, 512, 0.5, 8]], 'W', c);                          // its bottom, torn
    box(124, 13, 490.5, 127, 16.5, 519.5, 'W', c);                                                       // the top edge, folded in
    box(89, 0.5, 491, 117, 5.5, 503, 'W', 'holCereal');                                                  // a box of cereal, flat
    box(118.5, 0.5, 493, 124, 3.5, 499, 'W', 'holBread');                                                // the heel of a loaf
    for (const [x, z] of [[120, 501], [125.5, 496], [125, 503]]) box(x, 0.5, z, x + 1.5, 1.5, z + 1.5, 'W', 'holCrumb');
    box(129, 0, 497, 135, 2, 503, 'W', 'holReceipt');                                                     // the receipt, crumpled
    L.food.push({ x: 121, y: 0.5, z: 496, zone: 'In the grocery bag', what: 'a heel of bread' });
    hollow('the grocery bag', 'In the grocery bag', [84, 0, 490, 127, 17, 520], [85, 0.5, 503.5, 108, 10.5, 519],
      [[97, 0.5, 512], [122, 0.5, 512], [133, 0, 512]], [1, 0]);
  }

  // ================= the work boot (living room) =================
  {
    const c = 'holLeather', s = 'holSole';
    box(40, 0, 540, 72, 12, 543, 'W', s); box(40, 0, 538.5, 51, 12, 540, 'W', s);                       // the sole, and the heel
    for (const x of [54, 58, 62, 66]) box(x, 1, 539.6, x + 2, 11, 540, 'D', s);                           // its tread
    box(40, 0, 543, 41.5, 12, 575, 'W', c);                                                              // the back of the heel and shaft
    box(41.5, 0, 543, 70, 1.5, 551.5, 'W', c); box(41.5, 0, 551.5, 54, 1.5, 575, 'W', c);                // its outer side: the floor
    box(41.5, 10.5, 543, 70, 12, 551.5, 'W', c); box(41.5, 10.5, 551.5, 54, 12, 575, 'W', c);            // its inner side: the roof
    box(70, 0, 543, 72, 12, 551.5, 'W', c);                                                              // the toe
    box(54, 0, 551.5, 55.5, 12, 575, 'W', c);                                                            // the front of the shaft
    plate('z', 551.5, 553, 55.5, 72, 0, 12, [[58, 67, 2, 9.5]], 'W', c);                                  // the instep, the laces out of it
    box(39.5, 0, 575, 41.5, 12.5, 577, 'W', c); box(54, 0, 575, 56, 12.5, 577, 'W', c); box(41.5, 10.5, 575, 54, 12.5, 577, 'W', c);   // the padded collar
    box(37, 4, 570, 39.5, 8, 574, 'D', c);                                                               // the pull tab
    for (const y of [3, 5.5, 8]) { box(56.5, y, 553, 57.5, y + 1, 553.3, 'D', 'holEyelet'); box(67.5, y, 553, 68.5, y + 1, 553.3, 'D', 'holEyelet'); }   // eyelets
    for (const z of [557, 562, 567, 572]) { box(55.5, 2.5, z, 55.8, 3.5, z + 1, 'D', 'holEyelet'); box(55.5, 8.5, z, 55.8, 9.5, z + 1, 'D', 'holEyelet'); }   // hooks up the shaft
    box(58, 0, 553, 67, 1, 559, 'W', c);                                                                 // the tongue, flopped out
    box(60.5, 0, 559, 61, 0.4, 590, 'D', 'holLace'); box(61, 0, 589.5, 70, 0.4, 590, 'D', 'holLace');    // a lace, trailing
    box(65, 1.5, 544, 69.5, 6, 550.5, 'W', 'holSock');                                                   // a sock, balled in the toe
    L.pickups.push({ kind: 'health', x: 61, y: 4.5, z: 547 });                                          // (in the foot, short of the sock)
    hollow('the work boot', 'In the work boot', [39.5, 0, 538.5, 72, 12.5, 577], [42, 1.5, 546, 53.5, 6.5, 572],
      [[48, 1.5, 560], [48, 1.5, 574], [48, 0, 585]], [0, 1]);
  }

  // ================= the laundry pile (utility room) =================
  {
    // under the towel (y 10-12.5): the north burrow x 840-853 (z 72-92), the hollow x 840-872 (z 92-120), the east burrow z 100-113 (x 872-902)
    box(822, 0, 72, 840, 10, 132, 'W', 'holJeans'); box(853, 0, 72, 902, 10, 92, 'W', 'holTee');
    box(872, 0, 92, 902, 10, 100, 'W', 'holHoodie'); box(872, 0, 113, 902, 10, 132, 'W', 'holTowel'); box(840, 0, 120, 872, 10, 132, 'W', 'holJeans');
    box(832, 10, 78, 898, 12.5, 128, 'W', 'holTowel');                                                   // the towel over it all
    box(842, 12.5, 88, 880, 19, 118, 'W', 'holHoodie'); box(850, 19, 94, 872, 21, 112, 'W', 'holTee');   // a hoodie and a T-shirt on top
    box(822, 10, 84, 832, 13, 124, 'W', 'holJeans'); box(886, 12.5, 84, 894, 16, 92, 'W', 'holSockDark'); box(898, 10, 116, 902, 13, 128, 'W', 'holSockDark');
    box(812, 0, 96, 822, 4, 108, 'W', 'holJeans');                                                       // a leg of the jeans out on the floor
    box(862, 0, 94, 870, 5, 100, 'W', 'holSock');                                                        // a sock, balled, in the hollow
    L.finds.push({ x: 846.5, y: 3, z: 84, tier: 2, foot: true });                                         // in the north burrow
    hollow('the laundry pile', 'In the laundry pile', [822, 0, 72, 902, 21, 132], [841, 0, 104, 861, 6, 119],
      [[851, 0, 111], [866, 0, 106.5], [900, 0, 106.5], [912, 0, 106.5]], [1, 0]);
  }

  // ================= the guitar amp (workshop) =================
  {
    const t = 'holTolex';
    box(928, 0, 430, 950, 2, 480, 'W', t); box(928, 40, 430, 950, 42, 480, 'W', t);                      // its bottom and top
    plate('z', 430, 432, 928, 950, 2, 40, [[932, 944, 2, 9.5]], 'W', t);                                  // the north side, a corner chewed through
    box(928, 2, 478, 950, 40, 480, 'W', t);                                                              // the south side
    box(946, 2, 432, 948, 40, 478, 'W', 'holBaffle'); box(948, 2, 432, 950, 40, 478, 'W', 'holGrille');   // the baffle and the grille, to the wall
    box(928, 36, 432, 930, 40, 478, 'W', 'holBaffle');                                                   // the rail the back panel was screwed to
    box(938, 6, 452, 946, 26, 466, 'W', 'holCone'); box(938, 9, 446, 946, 23, 452, 'W', 'holCone'); box(938, 9, 466, 946, 23, 472, 'W', 'holCone');   // the speaker
    box(932, 12, 455, 938, 20, 463, 'S', 'holMagnet');                                                   // its magnet
    box(930, 32, 434, 945, 36, 476, 'S', 'holChassis'); box(930, 36, 434, 945, 40, 436, 'S', 'holChassis'); box(930, 36, 474, 945, 40, 476, 'S', 'holChassis');   // the chassis, on its brackets
    for (const z of [435, 440.5]) box(937, 22, z, 941, 32, z + 4, 'S', 'holTube');                       // the power tubes, hanging down
    for (const z of [451, 456, 461]) box(937.5, 26, z, 940, 32, z + 2.5, 'S', 'holTube');                // the small ones
    box(933, 30, 466, 942, 32, 474, 'S', 'holIron');                                                     // a transformer
    box(900, 0, 434, 926, 1.5, 476, 'W', 'holBaffle');                                                   // the back panel, on the floor
    L.finds.push({ x: 933, y: 5, z: 475, tier: 3, foot: true });                                          // by the south side
    hollow('the guitar amp', 'Inside the amp', [928, 0, 430, 950, 42, 480], [930, 2, 432.5, 946, 8, 450],
      [[938, 2, 440], [931, 2, 440], [920, 0, 440]], [-1, 0]);
  }

  // ================= the keyboard bag (workshop) =================
  {
    const n = 'holNylon';
    box(782, 0, 372, 890, 1.5, 406, 'W', n); box(782, 12.5, 372, 890, 14, 406, 'W', n);                   // padded bottom and top
    box(782, 1.5, 372, 890, 12.5, 373.5, 'W', n); box(782, 1.5, 373.5, 783.5, 12.5, 404.5, 'W', n);       // the back, the west end
    plate('x', 888.5, 890, 373.5, 404.5, 1.5, 12.5, [[380, 398, 1.5, 10]], 'W', n);                         // the east end, unzipped
    box(782, 1.5, 404.5, 840, 12.5, 406, 'W', n);                                                        // the front, still zipped
    box(840, 0, 406, 888.5, 1, 416, 'W', n);                                                             // the rest of the front, down on the floor
    box(782, 12.5, 406, 840, 13, 406.4, 'D', 'holZip'); box(838, 11, 406.4, 840, 13, 406.8, 'D', 'holZip');      // the zip, and its pull
    box(805, 1.5, 373.5, 806.5, 12.5, 390, 'W', n);                                                      // the divider of the end pocket
    box(815, 1.5, 377, 831, 5, 385, 'W', 'holPedal');                                                    // the sustain pedal
    box(831, 1.5, 387.6, 860, 1.9, 388.4, 'D', 'holPedal');                                              // its cable
    box(860, 1.5, 376, 868, 5.5, 383, 'W', 'holBrick');                                                  // the power brick
    box(836, 1.5, 374, 856, 2, 386, 'W', 'holSheet');                                                    // music, left in it
    L.finds.push({ x: 878, y: 4.5, z: 395, tier: 2, foot: true });                                        // by the east end
    hollow('the keyboard bag', 'In the keyboard bag', [782, 0, 372, 890, 14, 406], [784, 1.5, 374, 804, 7.5, 389],
      [[794, 1.5, 381], [794, 1.5, 397], [860, 1.5, 397], [862, 0, 416]], [0, 1]);
  }

  // ================= the trash can (workshop) =================
  {
    const b = 'holBin';
    box(512, 0, 409, 552, 1.5, 439, 'S', b); box(512, 24.5, 409, 552, 26, 439, 'S', b);
    box(512, 1.5, 409, 552, 24.5, 410.5, 'S', b); box(512, 1.5, 437.5, 552, 24.5, 439, 'S', b);
    plate('x', 512, 513.5, 410.5, 437.5, 1.5, 24.5, [[418, 430, 1.5, 9]], 'S', b);                         // its bottom, cracked
    box(530, 1.5, 410.5, 552, 2, 437.5, 'W', 'holLiner'); box(552, 0, 413, 566, 0.5, 435, 'W', 'holLiner');   // the liner, half out
    box(515, 1.5, 411.5, 522, 7.5, 418.5, 'W', 'holReceipt'); box(522, 1.5, 411, 528, 5, 417, 'W', 'holReceipt');   // crumpled paper
    box(524, 1.5, 421, 530, 1.6, 431, 'D', 'holGrounds'); box(530, 2, 420, 536, 2.1, 427, 'D', 'holGrounds');      // coffee grounds
    box(536, 2, 411.5, 546, 3, 417, 'W', 'holPeel');                                                     // a banana peel
    L.food.push({ x: 541, y: 2, z: 414, zone: 'In the trash can', what: 'a banana peel' });
    hollow('the trash can', 'In the trash can', [512, 0, 409, 552, 26, 439], [514, 1.5, 420, 529, 7.5, 436],
      [[522, 1.5, 428], [548, 2, 431], [562, 0.5, 431]], [1, 0]);
  }
})();
