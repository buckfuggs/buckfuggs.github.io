// Hollow things lying about the farmhouse, to crawl into: a part of levels/farmhouse.js (see there). Real sizes, in cm (the player
// is 6 tall and 3 wide, a roach 10 long), things a farmhouse of its day would have. Each has a way in he walks through, a way out
// the other side or a turn, something to climb or step onto, and a place the Hunt deals loot to (a find, a heart or old food).
// Deep inside each is a pocket where a huddle of roaches may be packed asleep (js/huddles.js deals them, the Hunt only).
//
//   the apple crate     cellar, x 252-302, z 78-108, 30 high: a slatted bushel crate on its side, its open top to the south. Its
//                       middle board is broken low at the back (14 wide, 9 high); a board is nailed across the front of the east
//                       half, so the east half is got to only through the broken board, or from the back, where a slat is
//                       missing (18 wide, 9 high). Straw, and windfall apples by the front (old food). Pocket: the east half.
//   the coal scuttle    cellar, x 330-360, z 26-72, 30 high: a tin coal scuttle on its side, its spout to the south. Coal lumps
//                       inside, a big one by the mouth (7 high: a find on it); the bottom rusted through low (12 wide): a way out
//                       north. Pocket: the bottom end.
//   the flour sack      kitchen, x 12-52, z 120-176, 18 high: a sack of flour, half empty, fallen over, its neck open to the north
//                       (11 high), flour spilt out of it and in it (old food), a heap of flour at the far end (a step of 5, then
//                       3); a mouse has chewed a hole low in its east side (12 wide). Pocket: the far end, beside the heap.
//   the work boot       kitchen by the range, x 232-264, z 62-101, 12 high (a boot's width, on its side), set there to dry and
//                       fallen over: in at the top of the shaft (12 wide, 9 high, facing south), along it and round into the foot,
//                       where a wool sock is balled in the toe and a heart may lie. The laces out: the tongue's gap on the
//                       instep (9 wide, 7.5 high) is a way out. Pocket: the heel and up the shaft.
//   the hatbox          parlour, by the bookcase, x 392-432, z 186-212, 40 high: a round hatbox on its side, open to the south,
//                       its lid on the floor beside it. Tissue paper crumpled inside (7 high: a find on it); the bottom split low (12 wide): a
//                       way out north. Pocket: the west half of its floor.
//   the laundry basket  kids' room, x 175-225, z 46-77, 34 high: a wicker basket tipped on its side, open to the south, a shirt
//                       half out of it; a pair of overalls bunched in its west end (a heart on them); its two handle holes (12
//                       wide, 8 high, 6 up) a way out at each end. Pocket: the east half of its floor.
// L.huddles (js/huddles.js reads it): as in levels/house-hollows.js.
(function () {
  'use strict';
  const L = LEVELS.farmhouse, box = L.put, T = L.T, paint = L.paint, CE = L.CELLAR, UP = L.UP;
  // a flat plate with holes in it (levels/house-hollows.js says how)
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
  // a round tin lying along z, from z0 to z1, its middle at (cx, cy), radius 15 and 1 thick: an octagon of plates, the corner
  // pieces each sharing a strip of face with the plates either side (so it is shut all round)
  function tin(cx, cy, z0, z1, mat, color) {
    box(cx - 11, cy - 15, z0, cx + 11, cy - 14, z1, mat, color); box(cx - 11, cy + 14, z0, cx + 11, cy + 15, z1, mat, color);
    box(cx - 15, cy - 11, z0, cx - 14, cy + 11, z1, mat, color); box(cx + 14, cy - 11, z0, cx + 15, cy + 11, z1, mat, color);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) box(Math.min(cx + sx * 10, cx + sx * 14), Math.min(cy + sy * 10, cy + sy * 14), z0, Math.max(cx + sx * 10, cx + sx * 14), Math.max(cy + sy * 10, cy + sy * 14), z1, mat, color);
  }
  L.food = L.food || [];
  L.huddles = L.huddles || [];
  const zone = (name, b) => L.zones.unshift({ name, x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] });
  const hollow = (what, name, thing, pocket, way, out) => { zone(name, thing); L.huddles.push({ what, zone: name, thing, pocket, way, out }); };
  const apple = (cx, cz, y) => { box(cx - 3, y, cz - 2, cx + 3, y + 6, cz + 2, 'W', 'hfApple'); box(cx - 2, y, cz - 3, cx + 2, y + 6, cz - 2, 'W', 'hfApple'); box(cx - 2, y, cz + 2, cx + 2, y + 6, cz + 3, 'W', 'hfApple'); };

  paint('hfCrate', [0.72, 0.58, 0.38], T.wood, 2); paint('hfApple', [0.66, 0.16, 0.10], T.plain, 1); paint('hfStraw', [0.82, 0.70, 0.40], T.plain);
  paint('hfLabel', [0.30, 0.22, 0.16], T.plain); paint('hfTin', [0.30, 0.30, 0.32], T.metal); paint('hfCoal', [0.07, 0.07, 0.08], T.plain);
  paint('hfSack', [0.80, 0.74, 0.58], T.weave, 1); paint('hfFlour', [0.94, 0.92, 0.86], T.plain, 1); paint('hfStencil', [0.20, 0.32, 0.56], T.plain);
  paint('hfLeather', [0.30, 0.20, 0.12], T.plain, 1); paint('hfSole', [0.16, 0.12, 0.09], T.plain); paint('hfNail', [0.50, 0.50, 0.52], T.metal);
  paint('hfSock', [0.62, 0.58, 0.52], T.weave, 1); paint('hfLace', [0.36, 0.26, 0.16], T.plain);
  paint('hfHatbox', [0.80, 0.64, 0.68], T.paper, 1); paint('hfRibbon', [0.36, 0.16, 0.26], T.plain); paint('hfTissue', [0.94, 0.93, 0.90], T.plain, 1);
  paint('hfWicker', [0.70, 0.56, 0.32], T.weave, 1); paint('hfDenim', [0.26, 0.34, 0.50], T.weave, 1); paint('hfShirt', [0.86, 0.84, 0.78], T.weave, 1);
  // what clatters when he walks into it fast or lands on it (js/clutter-noise.js): colour name, sound
  Object.assign(L.NOISE || (L.NOISE = {}), {
    hfTin: 'clank', hfTissue: 'crinkle'
  });

  // ================= the apple crate (cellar) =================
  {
    const c = 'hfCrate', y = CE;
    box(252, y, 78, 302, y + 2, 108, 'W', c);                                                           // its side, now the floor
    for (const z of [78, 89, 100]) box(252, y + 28, z, 302, y + 30, z + 8, 'W', c);                     // the other side's slats, now the roof
    box(252, y + 2, 78, 254, y + 28, 108, 'W', c); box(300, y + 2, 78, 302, y + 28, 108, 'W', c);         // the end boards
    box(254, y + 2, 78, 280, y + 11, 80, 'W', c); box(298, y + 2, 78, 300, y + 11, 80, 'W', c);           // the bottom's slats, now the back: the low one half gone
    box(254, y + 14, 78, 300, y + 21, 80, 'W', c); box(254, y + 24, 78, 300, y + 28, 80, 'W', c);
    plate('x', 276, 278, 80, 108, y + 2, y + 28, [[80, 94, y + 2, y + 11]], 'W', c);                      // the middle board, broken low at the back
    box(278, y + 2, 106, 300, y + 28, 108, 'W', c);                                                     // a board nailed across the east half
    box(251.8, y + 10, 84, 252, y + 20, 102, 'D', 'hfLabel');                                            // the grower's mark
    box(254, y + 2, 80, 276, y + 2.2, 108, 'D', 'hfStraw'); box(278, y + 2, 80, 300, y + 2.2, 106, 'D', 'hfStraw');
    apple(258, 103, y + 2); apple(258, 95, y + 2);
    L.food.push({ x: 262, y: y + 2, z: 99, zone: 'In the apple crate', what: 'windfall apples' });
    hollow('the apple crate', 'In the apple crate', [252, y, 78, 302, y + 30, 108], [279, y + 2, 81, 299, y + 8, 105],
      [[289, y + 2, 93], [283.5, y + 2, 87], [268, y + 2, 87], [268, y + 2, 104], [268, y, 118]], [0, 1]);
  }

  // ================= the coal scuttle (cellar) =================
  {
    const t = 'hfTin', y = CE;
    tin(345, y + 15, 27, 66, 'S', t);
    box(334, y + 29, 66, 356, y + 30, 72, 'S', t);                                                       // the spout's lip
    plate('z', 26, 27, 331, 359, y + 1, y + 29, [[339, 351, y + 1, y + 9]], 'S', t);                      // the bottom, rusted through low
    box(329.6, y + 14, 44, 330, y + 16, 48, 'D', t); box(360, y + 14, 44, 360.4, y + 16, 48, 'D', t);     // the handle's lugs
    box(335.5, y + 1, 28, 338.5, y + 5, 34, 'W', 'hfCoal'); box(351, y + 1, 27.5, 354.5, y + 6, 33, 'W', 'hfCoal');
    box(349.5, y + 1, 57, 354.5, y + 8, 64, 'W', 'hfCoal');                                               // a big lump, by the mouth
    box(337, y, 66, 353, y + 0.1, 76, 'D', 'hfCoal');                                                    // coal dust, spilt
    L.finds.push({ x: 352, y: y + 11, z: 60.5, tier: 3, foot: true });                                    // on the big lump
    hollow('the coal scuttle', 'In the coal scuttle', [330, y, 26, 360, y + 30, 72], [336, y + 1, 36, 354, y + 7, 54],
      [[345, y + 1, 45], [343, y + 1, 55], [343, y + 1, 68], [343, y, 78]], [0, 1]);
  }

  // ================= the flour sack (kitchen) =================
  {
    const s = 'hfSack';
    box(12, 0, 120, 52, 1, 176, 'W', s);                                                                // its side, the floor
    box(12, 17, 126, 52, 18, 176, 'W', s); box(12, 12, 120, 52, 13, 126, 'W', s); box(12, 13, 125, 52, 17, 126, 'W', s);   // the top, and the neck
    box(12, 1, 120, 13, 12, 126, 'W', s); box(12, 1, 126, 13, 17, 176, 'W', s);                         // the west side
    box(51, 1, 120, 52, 12, 126, 'W', s); plate('x', 51, 52, 126, 176, 1, 17, [[130, 142, 1, 9]], 'W', s);   // the east side, chewed through low
    box(13, 1, 175, 51, 17, 176, 'W', s);                                                               // the end
    box(11.8, 11.5, 122, 52.2, 13.2, 123, 'D', 'hfLace');                                               // the string that tied it
    box(20, 18, 140, 44, 18.05, 162, 'D', 'hfStencil');                                                 // the mill's name
    box(34, 1, 150, 50, 6, 174, 'W', 'hfFlour'); box(38, 6, 156, 49, 9, 172, 'W', 'hfFlour');            // a heap of flour at the end
    box(16, 0, 108, 48, 0.5, 120, 'W', 'hfFlour');                                                      // spilt out of the neck
    box(16, 1, 128, 40, 1.2, 146, 'D', 'hfFlour');                                                      // and over the floor of it
    L.food.push({ x: 24, y: 1, z: 136, zone: 'In the flour sack', what: 'flour spilt in the sack' });
    hollow('the flour sack', 'In the flour sack', [12, 0, 120, 52, 18, 176], [14, 1, 150, 33, 7, 174],
      [[23.5, 1, 162], [23.5, 1, 128], [23.5, 0.5, 110]], [0, -1]);
  }

  // ================= the work boot (kitchen) =================
  {
    const c = 'hfLeather', s = 'hfSole';
    box(232, 0, 64, 264, 12, 67, 'W', s); box(232, 0, 62.5, 243, 12, 64, 'W', s);                        // the sole, and the heel
    for (const x of [246, 251, 256, 261]) for (const y of [3, 8]) box(x, y, 63.8, x + 1, y + 1, 64, 'D', 'hfNail');   // hobnails
    box(232, 0, 67, 233.5, 12, 99, 'W', c);                                                              // the back of the heel and shaft
    box(233.5, 0, 67, 262, 1.5, 75.5, 'W', c); box(233.5, 0, 75.5, 246, 1.5, 99, 'W', c);                // its outer side: the floor
    box(233.5, 10.5, 67, 262, 12, 75.5, 'W', c); box(233.5, 10.5, 75.5, 246, 12, 99, 'W', c);            // its inner side: the roof
    box(262, 0, 67, 264, 12, 75.5, 'W', c);                                                              // the toe
    box(246, 0, 75.5, 247.5, 12, 99, 'W', c);                                                            // the front of the shaft
    plate('z', 75.5, 77, 247.5, 264, 0, 12, [[250, 259, 2, 9.5]], 'W', c);                                // the instep, the laces out of it
    box(231.5, 0, 99, 233.5, 12.5, 101, 'W', c); box(246, 0, 99, 248, 12.5, 101, 'W', c); box(233.5, 10.5, 99, 246, 12.5, 101, 'W', c);   // the top of the shaft
    box(229, 4, 94, 231.5, 8, 98, 'D', c);                                                               // the pull strap
    for (const y of [3, 5.5, 8]) { box(248.5, y, 77, 249.5, y + 1, 77.3, 'D', 'hfNail'); box(259.5, y, 77, 260.5, y + 1, 77.3, 'D', 'hfNail'); }   // eyelets
    for (const z of [81, 86, 91, 96]) { box(247.5, 2.5, z, 247.8, 3.5, z + 1, 'D', 'hfNail'); box(247.5, 8.5, z, 247.8, 9.5, z + 1, 'D', 'hfNail'); }   // hooks up the shaft
    box(250, 0, 77, 259, 1, 83, 'W', c);                                                                 // the tongue, flopped out
    box(252.5, 0, 83, 253, 0.4, 104, 'D', 'hfLace');                                                     // a lace, trailing
    box(257, 1.5, 68, 261.5, 6, 74.5, 'W', 'hfSock');                                                    // a wool sock, balled in the toe
    L.pickups.push({ kind: 'health', x: 253, y: 4.5, z: 71 });                                          // (in the foot, short of the sock)
    hollow('the work boot', 'In the work boot', [231.5, 0, 62.5, 264, 12.5, 101], [234, 1.5, 70, 245.5, 6.5, 96],
      [[240, 1.5, 84], [240, 1.5, 98], [240, 0, 109]], [0, 1]);
  }

  // ================= the hatbox (parlour) =================
  {
    const h = 'hfHatbox';
    box(397, 0, 187, 427, 1, 212, 'W', h); box(397, 39, 187, 427, 40, 212, 'W', h);                     // round, on its side: an octagon of pieces
    box(392, 5, 187, 393, 35, 212, 'W', h); box(431, 5, 187, 432, 35, 212, 'W', h);
    for (const [x0, y0] of [[393, 1], [426, 1], [393, 34], [426, 34]]) box(x0, y0, 187, x0 + 5, y0 + 5, 212, 'W', h);
    plate('z', 186, 187, 393, 431, 1, 39, [[406, 418, 1, 9]], 'W', h);                                     // its bottom, split low
    L.kit.round(372, 222, 20, 0, 5, 'W', h);                                                             // the lid, on the floor
    box(370, 5, 202, 374, 5.1, 242, 'D', 'hfRibbon');
    box(414, 1, 190, 425.5, 8, 208, 'W', 'hfTissue'); box(416, 8, 193, 423, 9.5, 204, 'D', 'hfTissue');  // tissue paper, crumpled
    L.finds.push({ x: 420, y: 11, z: 199, tier: 2, foot: true });                                         // on the tissue
    hollow('the hatbox', 'In the hatbox', [392, 0, 186, 432, 40, 212], [398.5, 1, 188, 413, 7, 204],
      [[405.5, 1, 196], [405.5, 1, 210], [405.5, 0, 224]], [0, 1]);
  }

  // ================= the laundry basket (kids' room) =================
  {
    const w = 'hfWicker', y = UP;
    box(175, y, 46, 225, y + 1.5, 76, 'W', w); box(175, y + 32.5, 46, 225, y + 34, 76, 'W', w);          // its sides, now floor and roof
    box(176.5, y + 1.5, 46, 223.5, y + 32.5, 47.5, 'W', w);                                              // its bottom, now the back
    for (const x of [175, 223.5]) plate('x', x, x + 1.5, 46, 76, y + 1.5, y + 32.5, [[54, 66, y + 6, y + 14]], 'W', w);   // the ends, a handle hole in each
    box(175, y + 32.5, 76, 225, y + 34, 77, 'W', w);                                                     // the rim
    box(177, y + 1.5, 48, 196, y + 8, 70, 'W', 'hfDenim');                                               // overalls, bunched up
    box(196, y + 1.5, 66, 222, y + 2, 76, 'W', 'hfShirt'); box(196, y, 76, 222, y + 0.5, 92, 'W', 'hfShirt');   // a shirt, half out
    box(217, y + 2, 70, 221, y + 4, 74, 'W', 'hfSock');
    L.pickups.push({ kind: 'health', x: 186.5, y: y + 11, z: 59 });                                     // on the overalls
    hollow('the laundry basket', 'In the laundry basket', [175, y, 46, 225, y + 34, 77], [198, y + 1.5, 48, 222, y + 7.5, 64],
      [[210, y + 1.5, 55], [210, y + 2, 70], [210, y, 86]], [0, 1]);
  }
})();
