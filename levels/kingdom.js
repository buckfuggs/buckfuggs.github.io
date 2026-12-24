// The Roach Kingdom: a Hunt map of an attic bedroom at dawn, a gamer's loft that has gone past messy into rot, and the Megaroach
// that rules it (js/megaroach.js). An original room after the meme of a famously filthy streamer's bedroom: no real person, no logos,
// no screens with anything real on them. Its lore: the dead rat on the floor in the patch of morning sun that wakes him every day (the sun cooks it and
// the smell does the rest), the hole in the ceiling where someone came through from the attic hunting a dead animal, and the hole in
// the floor below it where he kept going; rotten burritos lying about; a flag tacked up on the sloping ceiling; an L-shaped corner desk.
// Units are centimetres; x runs left to right, z from the back wall (the window) towards the door, y up. You are 6 tall.
//
//   A cut across the roof, looking from the door (x across, y up):
//                                  ridge (200, 300)
//                                   /  the attic \            the attic: over the flat ceiling (230), under the roof
//              roof  y = 100 + x   /--------------\  y = 500 - x
//                                 /   the loft     \          the loft: x 0-400 between the knee walls (100 high)
//       knee space  |  knee wall |                  | knee wall |  knee space    (behind them, x -100-0 and 400-500, low and dark)
//      ====================================================================  the floor (0), the joists under it (-24 to -4)
//                          |      the room below (x 0-320, z 240-480, floor -206)      |
//
//   Seen from above (x across, z down the page):
//          x 0      65         150  220|      400
//    z   0 +--------[=====DESK=====]--W--------+    W: the window (x 170-230), its sill out to x 150-250 at 116-120; the rat in the sun on the floor at x 236-258, z 228
//          | DESK  |  monitors  PC  |          |    the desk: an L, top at 76, one leg along the back wall, one along the west knee wall
//       65 | (leg  +---------------+  [bed,    |    the bed: x 290-400, z 36-236, its head to the north; the blanket a ramp up its west side
//          |  B)   CHAIR          blanket head |
//      200 +--+                    ramp  north) |
//          |  | FLAG (on the slope up here)     |
//      240 | shipping                 [takeout] |    the takeout bag x 300-342, z 250-292, its mouth east
//          | box      pizza  .------.     bag   |
//      330 |          tower  | HOLE |  trash    |    the holes: the floor x 150-214, z 330-390; the ceiling over it
//          | hoodie          |      |  bags     |    the trash bags: x 300-400, z 340-480 (a nest shut in a pocket of them)
//      440 | heap            '------'           |
//      480 +-----------[ door ]-----------------+    start (196, 466)
// Walls: the two knee walls are drywall (the cutter's, fast) with mouse holes at their foot into the knee spaces; the gable walls (back and
//   front) do not cut. Gaps in the knee spaces' floorboards go down between the joists, a crawl under the whole loft (the joists notched
//   at their foot under the gaps' line, bay to bay), and the broken ceiling below it opens into the room below: the way back up is
//   through the hole, by the broken board.
// Ways that need no cutter: the mouse holes, the floor's gaps behind the knee walls, the holes. Up: a desk leg (wood: the gloves), the
//   hoodie hung over the chair's front, the blanket's slope onto the bed, two boxes on the desk to the sill; down in the room below, the
//   broken board leaning up through the hole (a slope to walk up). The attic needs the hook or the jetpack.
// Six hollow things (L.huddles; js/huddles.js packs roaches asleep in their pockets): the shipping box on its side, the takeout bag, the
//   hoodie heap, the empty case of energy drinks under the desk; down in the room below, a duffel bag and a trash can on its side.
// The Megaroach (L.stalker, js/prowler.js and js/megaroach.js): loose all game; it cannot be killed while a nest lives. When the last
//   nest goes it comes out of the trash bags (L.megaroach.from) and the Hunt is won when it dies.
// After changing boxes or lights:  node bake.js kingdom        Checks:  node tools/test-kingdom.js
(function () {
  'use strict';
  const W0 = 400, D0 = 480, LOW = -206;        // the loft between its knee walls and its gable walls; the room below's floor
  const T = { plain: 0, tiles: 1, wood: 2, walltiles: 3, glow: 4, glass: 5, metal: 6, plaster: 7, counter: 8, weave: 9,
    carpet: 11, planks: 12, brick: 13, pink: 14, dirt: 15, boards: 16, block: 17, popcorn: 18, timber: 19, beam: 20, ladder: 21, mosaic: 22, lino: 23,
    card: 24, bag: 25, knit: 26, stars: 27 };
  const C = {}, AUTO = {}, CUT = {}, NOISE = {};
  const paint = (name, rgb, pat, cut, noise) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; if (noise) NOISE[name] = noise; };
  // the shell: old and yellowed, water-stained
  paint('wall', [0.50, 0.46, 0.38], T.plaster, 1); paint('slope', [0.56, 0.52, 0.43], T.plaster, 1); paint('ceil', [0.58, 0.54, 0.45], T.popcorn, 1);
  paint('gable', [0.48, 0.44, 0.37], T.plaster); paint('sheath', [0.40, 0.32, 0.22], T.boards); paint('roof', [0.36, 0.28, 0.19], T.boards);
  paint('boards', [0.34, 0.26, 0.18], T.planks, 2); paint('joist', [0.62, 0.50, 0.34], T.beam, 2); paint('rafter', [0.56, 0.44, 0.30], T.timber, 2);
  paint('pink', [0.78, 0.50, 0.52], T.pink, 1); paint('ceilLow', [0.52, 0.50, 0.46], T.popcorn, 1); paint('wallLow', [0.38, 0.40, 0.36], T.plaster); paint('floorLow', [0.30, 0.28, 0.26], T.lino);
  paint('trim', [0.66, 0.62, 0.54], T.wood, 2); paint('door', [0.56, 0.48, 0.38], T.wood, 2); paint('knob', [0.62, 0.58, 0.48], T.metal);
  paint('stain', [0.36, 0.28, 0.16], T.plain); paint('mold', [0.16, 0.20, 0.12], T.plain); paint('drywall', [0.70, 0.68, 0.62], T.plaster, 1); paint('plank', [0.50, 0.40, 0.28], T.wood);
  // the window at dawn, the sill and what is on it
  paint('sill', [0.62, 0.56, 0.46], T.wood, 2); paint('dawn', [1.0, 0.66, 0.38], T.glow); paint('pane', [0.30, 0.24, 0.16], T.plain); paint('towel', [0.42, 0.20, 0.18], T.weave);
  paint('rat', [0.36, 0.31, 0.27], T.knit); paint('ratPink', [0.78, 0.52, 0.50], T.plain); paint('clockBody', [0.08, 0.08, 0.09], T.metal); paint('clockRed', [1.0, 0.12, 0.08], T.glow);
  // the desk and the chair
  paint('desk', [0.16, 0.15, 0.15], T.wood, 2); paint('deskLeg', [0.18, 0.17, 0.17], T.wood, 2);
  paint('monitor', [0.07, 0.07, 0.08], T.metal); paint('scrA', [0.36, 0.52, 0.85], T.glow); paint('scrB', [0.50, 0.80, 0.55], T.glow);
  paint('keys', [0.10, 0.10, 0.11], T.metal); paint('rgb', [0.85, 0.30, 0.95], T.glow); paint('pad', [0.12, 0.12, 0.15], T.weave); paint('pc', [0.09, 0.09, 0.10], T.metal);
  paint('pcGlow', [0.70, 0.32, 0.95], T.glow); paint('laptop', [0.18, 0.18, 0.20], T.metal); paint('cable', [0.08, 0.08, 0.09], T.plain);
  paint('chairBase', [0.10, 0.10, 0.11], T.metal); paint('chrome', [0.62, 0.64, 0.66], T.metal); paint('wheel', [0.08, 0.08, 0.08], T.plain);
  paint('seat', [0.12, 0.12, 0.13], T.weave, 1); paint('seatRed', [0.55, 0.08, 0.10], T.weave, 1);
  // the food: the burritos in their foil, the chili cup, cans
  paint('foil', [0.70, 0.70, 0.68], T.metal, 0, 'crinkle'); paint('tortilla', [0.80, 0.66, 0.42], T.weave); paint('rot', [0.26, 0.32, 0.12], T.plain);
  paint('cup', [0.86, 0.82, 0.72], T.card, 1, 'crinkle'); paint('chili', [0.42, 0.16, 0.08], T.plain);
  paint('canA', [0.55, 0.85, 0.20], T.metal, 0, 'clank'); paint('canB', [0.15, 0.35, 0.80], T.metal, 0, 'clank'); paint('canD', [0.12, 0.12, 0.13], T.metal, 0, 'clank');
  paint('crumbs', [0.70, 0.52, 0.24], T.plain); paint('slime', [0.28, 0.22, 0.08], T.plain);
  // the bed, clothes, boxes and bags
  paint('bedLeg', [0.30, 0.22, 0.16], T.wood, 2); paint('bedWood', [0.32, 0.24, 0.17], T.wood, 2); paint('mattress', [0.70, 0.66, 0.56], T.weave, 1);
  paint('blanket', [0.26, 0.24, 0.20], T.weave, 1); paint('pillow', [0.62, 0.58, 0.48], T.weave, 1);
  paint('hoodie', [0.34, 0.34, 0.36], T.knit, 1); paint('hoodieB', [0.12, 0.12, 0.14], T.knit, 1); paint('hoodieG', [0.22, 0.30, 0.22], T.knit, 1); paint('sock', [0.72, 0.70, 0.62], T.knit, 1);
  paint('card', [0.66, 0.52, 0.36], T.card, 1); paint('cardDark', [0.56, 0.43, 0.29], T.card, 1); paint('peanut', [0.84, 0.82, 0.76], T.weave, 1);
  paint('bag', [0.06, 0.06, 0.07], T.bag, 1, 'crinkle'); paint('bagGrey', [0.28, 0.28, 0.30], T.bag, 1, 'crinkle');
  paint('pizza', [0.78, 0.70, 0.54], T.card, 1, 'crinkle'); paint('delivery', [0.56, 0.42, 0.28], T.card, 1, 'crinkle'); paint('box', [0.20, 0.20, 0.22], T.plain, 0, 'crinkle');
  paint('chips', [0.88, 0.62, 0.12], T.plain, 1, 'crinkle'); paint('case', [0.20, 0.50, 0.20], T.card, 1, 'crinkle'); paint('can', [0.28, 0.30, 0.32], T.plain, 1);
  paint('paper', [0.84, 0.80, 0.72], T.card, 1, 'crinkle'); paint('gym', [0.12, 0.16, 0.28], T.weave, 1);
  // the flag, the bulb, the attic's dead thing, the room below's night light
  paint('flagRed', [0.56, 0.10, 0.11], T.weave); paint('flagWhite', [0.80, 0.77, 0.68], T.weave); paint('flagBlue', [1.0, 1.0, 1.0], T.stars);
  paint('cord', [0.10, 0.10, 0.10], T.plain); paint('socket', [0.70, 0.66, 0.58], T.plain); paint('bulb', [0.84, 0.82, 0.74], T.glass);
  paint('possum', [0.52, 0.50, 0.46], T.knit); paint('vent', [0.40, 0.36, 0.30], T.wood); paint('night', [1.0, 0.62, 0.30], T.glow);

  const boxes = [];
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => { const b = { x0, y0, z0, x1, y1, z1, mat, color: C[color], pat: pat || AUTO[color] || 0, cut: CUT[color] || 0 }; boxes.push(b); return b; };
  const round = (cx, cz, r, y0, y1, mat, color) => { const a = r * 0.6; box(cx - r, y0, cz - a, cx + r, y1, cz + a, mat, color); box(cx - a, y0, cz + a, cx + a, y1, cz + r, mat, color); box(cx - a, y0, cz - r, cx + a, y1, cz - a, mat, color); };
  const lyingX = (x0, x1, cy, cz, r, mat, color) => { const a = r * 0.6; box(x0, cy - a, cz - r, x1, cy + a, cz + r, mat, color); box(x0, cy + a, cz - a, x1, cy + r, cz + a, mat, color); box(x0, cy - r, cz - a, x1, cy - a, cz + a, mat, color); };
  const lyingZ = (z0, z1, cx, cy, r, mat, color) => { const a = r * 0.6; box(cx - r, cy - a, z0, cx + r, cy + a, z1, mat, color); box(cx - a, cy + a, z0, cx + a, cy + r, z1, mat, color); box(cx - a, cy - r, z0, cx + a, cy - a, z1, mat, color); };
  // a flat plate with holes in it (as levels/den.js): thin along ax, from t0 to t1; across it a0..a1 and b0..b1; holes [[a0, a1, b0, b1], ...]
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
  // ---- the roof: its underside y = 100 + x on the west, 500 - x on the east, the ridge at x 200, 300 high; 14 thick ----
  const S = MeshKit.slope;
  const UNDER_W = S(0, -100, 0, 200, 300, true), UNDER_E = S(0, 500, 0, 200, 300, true);          // keep what is under its underside
  const TOP_W = S(0, -114, 0, 200, 314, true), TOP_E = S(0, 514, 0, 200, 314, true);              // keep what is under its top
  // a band just under a slope: between y = k + x (west) or k - x (east), lo and hi above that line; for drywall, rafters, decals
  const bandW = (lo, hi) => [S(0, 0, lo, 100, lo + 100, false), S(0, 0, hi, 100, hi + 100, true)];
  const bandE = (lo, hi) => [S(0, 400, lo, 300, lo + 100, false), S(0, 400, hi, 300, hi + 100, true)];
  // the roof's lines over [x0, x1]: the planes a box needs to stay under them (none when it is under them already)
  const capTo = (b, kw, ke) => { const pl = []; if (b.x0 < 200 && b.y1 > b.x0 + kw) pl.push(S(0, -kw, 0, 200, 200 + kw, true)); if (b.x1 > 200 && b.y1 > ke - b.x1) pl.push(S(0, ke, 0, 200, ke - 200, true)); if (pl.length) b.planes = pl; return b; };

  // ---- what the Hunt and the other parts read, filled in as the room is built ----
  const keep = [], vents = [], nests = [], pickups = [], finds = [], food = [], warm = [], huddles = [], zones = [];
  const Z = (name, x0, y0, z0, x1, y1, z1) => zones.push({ name, x0, y0, z0, x1, y1, z1 });
  const vent = (x, y, z, zone) => vents.push({ x, y, z, zone });
  const nest = (x, y, z, zone) => nests.push({ x, y, z, zone });
  const heart = (x, y, z) => pickups.push({ kind: 'health', x, y, z });
  const find = (x, y, z, tier, foot) => finds.push(foot ? { x, y, z, tier, foot: true } : { x, y, z, tier });
  const meal = (x, y, z, zone, what) => food.push({ x, y, z, zone, what });
  const hollow = (what, zone, thing, pocket, way, out) => huddles.push({ what, zone, thing, pocket, way, out });

  // ================= the shell =================
  // the roof, its two slopes; under them in the loft the sloping ceiling (drywall, 2 thick), and over the middle the flat ceiling at 230
  box(-114, 0, 0, 200, 314, D0, 'S', 'roof').planes = [S(0, -100, 0, 200, 300, false), TOP_W];
  box(200, 0, 0, 514, 314, D0, 'S', 'roof').planes = [S(0, 500, 0, 200, 300, false), TOP_E];
  box(0, 98, 0, 132, 232, D0, 'S', 'slope').planes = bandW(98, 100);
  box(268, 98, 0, W0, 232, D0, 'S', 'slope').planes = bandE(98, 100);
  // the knee walls: drywall, mouse holes at their foot (8 wide, 10 high); their tops run up under the slope
  plate('x', -2, 0, 0, D0, 0, 90, [[100, 108, 0, 10], [330, 338, 0, 10]], 'S', 'wall');
  box(-2, 90, 0, 0, 100, D0, 'S', 'wall').planes = [UNDER_W];
  plate('x', W0, W0 + 2, 0, D0, 0, 90, [[150, 158, 0, 10], [300, 308, 0, 10]], 'S', 'wall');
  box(W0, 90, 0, W0 + 2, 100, D0, 'S', 'wall').planes = [UNDER_E];
  keep.push([0, 0, 97, 18, 14, 111], [0, 0, 327, 18, 14, 341], [W0 - 18, 0, 147, W0, 14, 161], [W0 - 18, 0, 297, W0, 14, 311]);
  keep.push([-18, 0, 97, -2, 14, 111], [-18, 0, 327, -2, 14, 341], [W0 + 2, 0, 147, W0 + 20, 14, 161], [W0 + 2, 0, 297, W0 + 20, 14, 311]);
  vent(9, 0, 104, 'Under the desk'); vent(9, 0, 334, 'The loft'); vent(W0 - 9, 0, 154, 'Under the bed'); vent(W0 - 9, 0, 304, 'The loft');
  vent(-9, 0, 104, 'Behind the west knee wall'); vent(-9, 0, 334, 'Behind the west knee wall'); vent(W0 + 9, 0, 154, 'Behind the east knee wall'); vent(W0 + 9, 0, 304, 'Behind the east knee wall');
  // the gable walls, back and front: drywall over boards, up to the roof's top
  for (const [z0, z1, c] of [[-2, 0, 'gable'], [-14, -2, 'sheath'], [D0, D0 + 2, 'gable'], [D0 + 2, D0 + 14, 'sheath']]) capTo(box(-114, -26, z0, 514, 314, z1, 'S', c), 114, 514);
  // the floor: old boards, a hole in them (x 150-214, z 330-390) and four gaps behind the knee walls; the joists under it, every 40;
  // the ceiling of the rooms below under those, broken open under the hole
  const HOLE = [150, 214, 330, 390];
  plate('y', -4, 0, -114, 514, 0, D0, [HOLE, [-40, -30, 140, 150], [-40, -30, 380, 390], [430, 440, 100, 110], [430, 440, 300, 310]], 'S', 'boards');
  // each joist notched at its foot (10 wide, 10 high) under the gaps' line on both sides, so the crawl runs from bay to bay to the hole
  // (12-16, Greg: "I'm able to get stuck under the floor": a bay was 24 deep under a gap he could not jump back up through)
  const NOTCH = [[-40, -30], [430, 440]];
  const joist = (x0, x1, g) => {
    let a = x0;
    for (const [n0, n1] of NOTCH) if (n0 > x0 && n1 < x1) { box(a, -24, g - 2, n0, -4, g + 2, 'W', 'joist'); box(n0, -14, g - 2, n1, -4, g + 2, 'W', 'joist'); a = n1; }
    box(a, -24, g - 2, x1, -4, g + 2, 'W', 'joist');
  };
  for (let g = 40; g < D0; g += 40) {
    if (g === 360) { joist(-110, HOLE[0], g); joist(HOLE[1], 510, g); box(HOLE[0], -14, g - 1, HOLE[0] + 8, -4, g + 1, 'W', 'joist'); }
    else joist(-110, 510, g);
  }
  box(-114, -24, 0, -110, -4, D0, 'W', 'joist'); box(510, -24, 0, 514, -4, D0, 'W', 'joist');
  plate('y', -26, -24, -114, 514, 0, D0, [[146, 218, 326, 394]], 'S', 'ceilLow');
  // the rafters, every 40, in the knee spaces and the attic (in the loft they are behind the drywall)
  for (let g = 40; g < D0; g += 40) {
    box(-100, 0, g - 2, -2, 98, g + 2, 'W', 'rafter').planes = [S(0, -100, -10, 200, 290, false), UNDER_W];
    box(W0 + 2, 0, g - 2, 500, 98, g + 2, 'W', 'rafter').planes = [S(0, 500, -10, 200, 290, false), UNDER_E];
    box(136, 236, g - 2, 200, 300, g + 2, 'W', 'rafter').planes = [S(0, -100, -10, 200, 290, false), UNDER_W];
    box(200, 236, g - 2, 264, 300, g + 2, 'W', 'rafter').planes = [S(0, 500, -10, 200, 290, false), UNDER_E];
  }
  // the flat ceiling (x 132-268, its hole over the floor's) and the insulation over it, the attic's floor (pulled back further round the hole)
  plate('y', 230, 232, 132, 268, 0, D0, [HOLE], 'S', 'ceil');
  plate('y', 232, 236, 136, 264, 0, D0, [[146, 218, 326, 394]], 'W', 'pink');
  // the torn edges hanging: a flap of drywall, a tuft of insulation
  box(152, 216, 330, 170, 230, 330.6, 'D', 'drywall'); box(213.4, 212, 352, 214, 230, 374, 'D', 'drywall'); box(180, 222, 389.4, 198, 230, 390, 'D', 'pink');
  box(154, -14, 389.4, 176, -4, 390, 'D', 'boards');                          // a broken board hanging into the hole
  // splintered ends of the floorboards sticking out over its edges
  for (const q of [[150, 162, 340, 346], [150, 157, 372, 380], [200, 214, 330, 336], [180, 192, 384, 390], [204, 214, 376, 386], [166, 172, 330, 334]]) box(q[0], -4, q[2], q[1], -0.5, q[3], 'W', 'boards');
  // water stains and mould on the slopes (on the drywall's underside, just under it)
  box(300, 157.6, 296, 340, 198, 352, 'D', 'stain').planes = bandE(97.6, 98);
  box(110, 110 + 97.6, 18, 128, 128 + 98, 64, 'D', 'mold').planes = bandW(97.6, 98);
  box(50, 50 + 97.6, 400, 80, 80 + 98, 452, 'D', 'stain').planes = bandW(97.6, 98);

  // ================= the door to the stairs, in the front gable: shut =================
  box(170, 0.6, D0 - 3, 250, 200, D0, 'W', 'door'); box(164, 0, D0 - 4, 170, 206, D0, 'W', 'trim'); box(250, 0, D0 - 4, 256, 206, D0, 'W', 'trim'); box(164, 206, D0 - 4, 256, 212, D0, 'W', 'trim');
  box(236, 96, D0 - 6, 242, 102, D0 - 3, 'S', 'knob');
  vent(176, 0, D0 - 10, 'The loft'); vent(244, 0, D0 - 10, 'The loft');
  keep.push([184, 0, 452, 208, 12, 474]);                                      // where the game starts

  // ================= the window in the back gable at dawn, half hung with a towel, and its sill =================
  box(170, 120, 0, 230, 200, 0.4, 'D', 'dawn');                                // the low sun through dirty glass
  box(198, 120, 0.4, 202, 200, 0.8, 'D', 'pane'); box(170, 158, 0.4, 198, 162, 0.8, 'D', 'pane'); box(202, 158, 0.4, 230, 162, 0.8, 'D', 'pane');
  box(170, 132, 0.8, 196, 200, 1.2, 'D', 'towel');                             // tacked over the left half
  box(166, 200, 0, 234, 204, 3, 'W', 'trim'); box(166, 120, 0, 170, 200, 3, 'W', 'trim'); box(230, 120, 0, 234, 200, 3, 'W', 'trim');
  box(150, 116, 0, 250, 120, 16, 'W', 'sill');
  nest(240, 120, 9, 'The window sill'); heart(157, 123, 9);
  warm.push({ x: 160, y: 120, z: 12, zone: 'The window sill', what: 'the sunny sill' });
  Z('The window sill', 150, 116, 0, 250, 230, 20);
  // the alarm clock: a dead rat on its back in the patch of sun the window throws on the floor past the desk, cooking; the smell
  // wakes him every morning. Its feet in the air, its tail out behind it.
  lyingX(236, 252, 2.6, 228, 2.6, 'W', 'rat'); box(252, 0.6, 226, 257, 4, 230, 'W', 'rat'); box(257, 1.4, 227.2, 258.4, 2.8, 228.8, 'D', 'ratPink');
  for (const x of [239, 247]) for (const z of [226, 229.2]) box(x, 5.2, z, x + 0.8, 7.4, z + 0.8, 'D', 'ratPink');
  box(224, 0, 227.6, 236, 0.4, 228.4, 'D', 'ratPink');
  meal(246, 0, 234, 'The patch of sun', 'a dead rat, cooking in the sun');
  Z('The patch of sun', 222, 0, 200, 270, 40, 300);

  // ================= the L-shaped desk in the back west corner: along the back wall (x 0-220, z 0-65), along the knee wall (x 0-65, z 65-200) =================
  box(0, 72, 0, 220, 76, 65, 'W', 'desk'); box(0, 72, 65, 65, 76, 200, 'W', 'desk');
  for (const [x, z] of [[215, 0], [215, 60], [60, 60], [0, 195], [60, 195]]) box(x, 0, z, x + 5, 72, z + 5, 'W', 'deskLeg');
  // two monitors on the back leg (low enough for the slope over the west end)
  for (const [c, w, y0, y1, scr] of [[54, 24, 88, 124, 'scrA'], [118, 28, 86, 130, 'scrB']]) {
    box(c - 10, 76, 12, c + 10, 77.5, 30, 'S', 'monitor'); box(c - 2, 77.5, 14, c + 2, y0, 18, 'S', 'monitor');
    box(c - w, y0, 18, c + w, y1, 22, 'S', 'monitor'); box(c - w + 1.5, y0 + 1.5, 22, c + w - 1.5, y1 - 1.5, 22.3, 'D', scr);
  }
  box(70, 76, 34, 120, 78.5, 50, 'S', 'keys'); box(70, 76, 50, 120, 77.4, 50.3, 'D', 'rgb');
  box(130, 76, 32, 165, 76.4, 62, 'W', 'pad'); box(144, 76.4, 42, 151, 79.8, 54, 'S', 'keys');
  // an alarm clock, ignored (the rat does that job), blinking 6:00
  box(172, 76, 50, 190, 86, 58, 'S', 'clockBody');
  { const seg = { a: [0, 4, 2.4, 4.4], b: [1.9, 2.4, 2.4, 4], c: [1.9, 0.4, 2.4, 2], d: [0, 0, 2.4, 0.4], e: [0, 0.4, 0.5, 2], f: [0, 2.4, 0.5, 4], g: [0, 2, 2.4, 2.4] };      // (seven segments, none over another)
    for (const [x, on] of [[175, 'acdefg'], [179.6, 'abcdef'], [183.2, 'abcdef']]) for (const k of on) { const q = seg[k]; box(x + q[0], 78.8 + q[1], 58, x + q[2], 78.8 + q[3], 58.3, 'D', 'clockRed'); }
    box(178.2, 79.8, 58, 178.8, 80.4, 58.3, 'D', 'clockRed'); box(178.2, 81.6, 58, 178.8, 82.2, 58.3, 'D', 'clockRed'); }
  round(156, 20, 3.3, 76, 88, 'S', 'canA'); round(170, 22, 3.3, 76, 88, 'S', 'canD'); round(214, 58, 3.3, 76, 88, 'S', 'canB');
  // two boxes up to the sill
  box(176, 76, 18, 206, 98, 48, 'W', 'card'); box(180, 98, 18, 200, 108, 34, 'W', 'cardDark');
  find(190, 111, 26, 3); heart(100, 79, 57);
  // the west leg: a closed laptop, the chili cup, the first burrito
  box(20, 76, 90, 50, 78, 120, 'S', 'laptop');
  round(40, 160, 4, 76, 86, 'W', 'cup'); box(37.6, 86, 157.6, 42.4, 86.3, 162.4, 'D', 'chili');
  meal(40, 76, 152, 'On the desk', 'a cup of chili gone hard');
  lyingZ(170, 188, 28, 79.5, 3.5, 'W', 'foil'); lyingZ(188, 192, 28, 79.5, 3.2, 'W', 'tortilla'); box(26.5, 83, 180, 29.5, 83.2, 184, 'D', 'rot');
  meal(28, 76, 194, 'On the desk', 'a rotten burrito');
  vent(40, 76, 136, 'On the desk'); nest(54, 76, 6, 'On the desk');                   // (in the gap behind the first monitor)
  warm.push({ x: 100, y: 76, z: 8, zone: 'On the desk', what: 'the backs of the monitors' });
  Z('On the desk', 0, 76, 0, 220, 230, 65); Z('On the desk', 0, 76, 65, 65, 230, 200);
  // under it: the computer (the second burrito on top of it, warm), cables, cans
  box(180, 0, 6, 204, 48, 52, 'S', 'pc'); box(179.6, 6, 10, 180, 44, 48, 'D', 'pcGlow');
  lyingX(184, 200, 51.5, 30, 3.5, 'W', 'foil'); box(190, 55, 28, 194, 55.2, 32, 'D', 'rot');
  meal(192, 48, 40, 'Under the desk', 'a burrito left on the computer');
  box(130, 0, 20, 180, 1.2, 21.2, 'W', 'cable'); box(204, 0, 30, 214, 1.2, 31.2, 'W', 'cable');
  lyingX(80, 92, 3.3, 30, 3.3, 'S', 'canA'); lyingZ(170, 182, 40, 3.3, 3.3, 'S', 'canB');
  heart(192, 51, 46);
  nest(120, 0, 30, 'Under the desk'); vent(110, 0, 50, 'Under the desk');
  warm.push({ x: 192, y: 48, z: 44, zone: 'Under the desk', what: 'the top of the computer' });
  // under the west leg: an empty case of energy drinks on its side, its open end to the south, torn at the back
  {
    const c = 'case';
    box(20, 0, 112, 60, 1, 140, 'W', c); box(20, 13, 112, 60, 14, 140, 'W', c);
    box(20, 1, 112, 21, 13, 140, 'W', c); box(59, 1, 112, 60, 13, 140, 'W', c);
    plate('z', 112, 113, 21, 59, 1, 13, [[34, 46, 1, 10]], 'W', c);
    lyingX(22, 34, 4.3, 132, 3.3, 'S', 'canB');
    heart(29, 4, 120);
    hollow('the energy drink case', 'In the energy drink case', [20, 0, 112, 60, 14, 140], [38, 1, 115, 58, 6, 132], [[51, 1, 122], [51, 1, 138], [51, 0, 148]], [0, 1]);
    Z('In the energy drink case', 20, 0, 112, 60, 14, 140);
  }
  Z('Under the desk', 0, 0, 0, 220, 72, 65); Z('Under the desk', 0, 0, 65, 65, 72, 200);

  // ================= the chair, pushed back into the corner of the L =================
  { const dx = -50, dz = -10, cb = (x0, y0, z0, x1, y1, z1, m, c) => box(x0 + dx, y0, z0 + dz, x1 + dx, y1, z1 + dz, m, c);
    cb(122, 3, 122, 147, 7, 128, 'S', 'chairBase'); cb(147, 3, 122, 153, 7, 128, 'S', 'chairBase'); cb(153, 3, 122, 178, 7, 128, 'S', 'chairBase');
    cb(147, 3, 97, 153, 7, 122, 'S', 'chairBase'); cb(147, 3, 128, 153, 7, 153, 'S', 'chairBase');
    for (const [x, z] of [[122, 123], [174, 123], [148, 97], [148, 149]]) cb(x, 0, z, x + 4, 3, z + 4, 'S', 'wheel');
    cb(146, 7, 121, 154, 44, 129, 'S', 'chrome');
    cb(120, 44, 96, 180, 56, 152, 'W', 'seat'); cb(122, 50, 152, 178, 150, 162, 'W', 'seat');
    cb(128, 70, 151, 172, 148, 152, 'D', 'seatRed'); cb(136, 126, 147.4, 164, 140, 151, 'W', 'seatRed');
    cb(120, 56, 120, 124, 70, 128, 'S', 'chairBase'); cb(176, 56, 120, 180, 70, 128, 'S', 'chairBase');
    cb(118, 70, 104, 126, 74, 140, 'W', 'seat'); cb(174, 70, 104, 182, 74, 140, 'W', 'seat');
    cb(128, 6, 93, 172, 57, 96, 'W', 'hoodie'); cb(128, 56, 96, 172, 57, 104, 'W', 'hoodie'); }
  heart(100, 59, 120);
  Z('The chair', 66, 0, 80, 134, 160, 154);
  // the third burrito, dropped on the floor by the chair; crumbs
  lyingX(150, 168, 3.5, 175, 3.5, 'W', 'foil'); lyingX(168, 172, 3.5, 175, 3.2, 'W', 'tortilla'); box(152, 7, 173, 156, 7.2, 177, 'D', 'rot');
  box(140, 0, 186, 160, 0.3, 198, 'D', 'crumbs');
  meal(160, 0, 186, 'The loft', 'a burrito on the floor');

  // ================= the flag, tacked up on the west slope, south of the desk: 13 stripes, its stars to the north-east (top left from below) =================
  { const top = 104, sw = 4.9, z0 = 214, z1 = 366, zc = 305;
    for (let i = 0; i < 13; i++) {
      const xa = top - sw * (i + 1), xb = top - sw * i, c = i & 1 ? 'flagWhite' : 'flagRed';
      box(xa, xa + 97.6, z0, xb, xb + 98, i < 7 ? zc : z1, 'D', c).planes = bandW(97.6, 98);
    }
    box(top - sw * 7, top - sw * 7 + 97.6, zc, top, top + 98, z1, 'D', 'flagBlue').planes = bandW(97.6, 98);
  }

  // ================= the bed under the east slope: x 290-400, z 36-236, its head to the north =================
  box(290, 0, 36, W0, 80, 40, 'W', 'bedWood');
  box(290, 0, 130, 296, 12, 136, 'W', 'bedLeg'); box(290, 0, 230, 296, 12, 236, 'W', 'bedLeg'); box(394, 0, 230, W0, 12, 236, 'W', 'bedLeg');
  box(290, 12, 40, 294, 28, 232, 'W', 'bedWood'); box(290, 12, 232, W0, 28, 236, 'W', 'bedWood');
  box(294, 24, 40, W0, 28, 232, 'W', 'bedWood');
  box(292, 28, 40, W0, 50, 234, 'W', 'mattress');
  box(292, 50, 60, W0, 53, 234, 'W', 'blanket');
  box(300, 50, 42, 346, 60, 58, 'W', 'pillow'); box(352, 50, 42, 396, 60, 58, 'W', 'pillow');
  { const b = box(230, 0, 110, 290, 52, 190, 'W', 'blanket'); b.planes = [S(0, 230, 0, 290, 52, true)]; }
  // the fourth burrito, in the bed; a hoodie at its foot
  lyingZ(150, 168, 340, 56.5, 3.5, 'W', 'foil'); lyingZ(168, 172, 340, 56.5, 3.2, 'W', 'tortilla'); box(338.5, 60, 154, 341.5, 60.2, 160, 'D', 'rot');
  meal(330, 53, 176, 'On the bed', 'a burrito slept on');
  box(360, 53, 200, 394, 60, 230, 'W', 'hoodieB');
  heart(380, 56, 120); find(320, 56, 100, 2);
  nest(340, 0, 120, 'Under the bed'); nest(380, 0, 200, 'Under the bed');
  heart(350, 3, 80); find(320, 3, 190, 3, true);
  vent(300, 0, 200, 'Under the bed'); vent(320, 53, 210, 'On the bed');
  Z('Under the bed', 290, 0, 40, W0, 28, 236); Z('On the bed', 230, 28, 36, W0, 230, 236);

  // ================= the takeout bag on its side by the bed's foot, its mouth to the east =================
  {
    const c = 'delivery';
    box(300, 0, 250, 342, 0.6, 292, 'W', c); box(300, 21.4, 250, 342, 22, 292, 'W', c);
    box(300.6, 0.6, 250, 342, 21.4, 250.6, 'W', c); box(300.6, 0.6, 291.4, 342, 21.4, 292, 'W', c);
    plate('x', 300, 300.6, 250, 292, 0.6, 21.4, [[264, 276, 0.6, 9.6]], 'W', c);
    box(302, 0.6, 274, 320, 5.6, 290, 'S', 'box');
    box(304, 0.6, 260, 312, 1.2, 266, 'D', 'chips');
    meal(308, 0.6, 264, 'In the takeout bag', 'cold fries');
    find(311, 8.6, 282, 2, true);
    hollow('the takeout bag', 'In the takeout bag', [300, 0, 250, 342, 22, 292], [304, 0.6, 252, 324, 5.6, 272], [[314, 0.6, 262], [336, 0.6, 262], [352, 0, 262]], [1, 0]);
    Z('In the takeout bag', 300, 0, 250, 342, 22, 292);
  }

  // ================= the trash bags heaped in the front east corner; one pocket in them shut, something nested in it (the cutter) =================
  box(340, 0, 340, W0, 46, 420, 'S', 'bag'); box(300, 0, 370, 340, 40, 420, 'S', 'bagGrey'); box(340, 0, 420, W0, 50, D0, 'S', 'bag');
  box(300, 0, 440, 340, 36, D0, 'S', 'bagGrey'); box(320, 12, 420, 340, 30, 440, 'S', 'bag'); box(300, 0, 420, 320, 32, 440, 'S', 'bag');
  box(350, 46, 360, 390, 76, 410, 'S', 'bag');
  nest(330, 0, 430, 'The trash');                                              // (in the shut pocket: x 320-340, z 420-440, 12 high)
  // a tower of pizza boxes
  for (let k = 0; k < 7; k++) box(250 + (k & 1) * 2, k * 4, 296 + (k % 3), 286 + (k & 1) * 2, k * 4 + 4, 330 + (k % 3), 'W', 'pizza');
  box(272, 0, 340, 296, 0.3, 352, 'D', 'slime'); meal(284, 0, 346, 'The trash', 'a burst bag of leftovers');
  heart(370, 79, 385); find(260, 3, 420, 1, true);
  vent(290, 0, 380, 'The trash'); vent(390, 0, 332, 'The trash');
  Z('The trash', 286, 0, 330, W0, 230, D0);

  // ================= the shipping box on its side by the west knee wall, its mouth to the east =================
  {
    const c = 'card';
    box(6, 0, 240, 66, 1, 306, 'W', c); box(6, 39, 240, 66, 40, 306, 'W', c);
    box(6, 1, 240, 7, 39, 306, 'W', c);
    box(7, 1, 240, 66, 39, 241, 'W', c); plate('z', 305, 306, 7, 66, 1, 39, [[30, 42, 1, 10]], 'W', c);
    box(66, 0, 240, 96, 0.6, 258, 'W', 'cardDark'); box(66, 0, 288, 96, 0.6, 306, 'W', 'cardDark');
    box(8, 1, 280, 26, 7, 302, 'W', 'peanut');
    find(17, 10, 291, 2, true);
    hollow('the shipping box', 'In the shipping box', [6, 0, 240, 66, 40, 306], [8, 1, 242, 30, 6, 270], [[19, 1, 256], [40, 1, 273], [62, 1, 273], [80, 0, 273]], [1, 0]);
    Z('In the shipping box', 6, 0, 240, 66, 40, 306);
  }

  // ================= the hoodie heap by the west knee wall: in from the west, a hollow in the middle =================
  {
    plate('x', 40, 46, 380, 440, 0, 14, [[402, 416, 0, 10]], 'W', 'hoodie');
    plate('z', 380, 386, 46, 94, 0, 14, [[64, 78, 0, 10]], 'W', 'hoodieB');
    box(94, 0, 380, 100, 14, 440, 'W', 'hoodieG'); box(46, 0, 434, 94, 14, 440, 'W', 'hoodieG');
    box(40, 14, 380, 100, 22, 440, 'W', 'hoodie'); box(54, 22, 390, 94, 26, 398, 'W', 'hoodieB');
    box(82, 0, 416, 90, 5, 424, 'W', 'sock');
    find(86, 8, 420, 2, true);
    hollow('the hoodie heap', 'In the hoodie heap', [40, 0, 380, 100, 26, 440], [48, 0, 418, 68, 5, 432], [[58, 0, 425], [58, 0, 409], [30, 0, 409]], [-1, 0]);
    Z('In the hoodie heap', 40, 0, 380, 100, 26, 440);
  }
  find(150, 3, 440, 1, true); find(230, 3, 300, 1, true); find(120, 3, 230, 2, true); find(100, 3, 40, 2, true);
  heart(240, 3, 456);
  // the hole in the floor: the broken edge keeps nothing, but the space over it is kept clear
  keep.push([HOLE[0], 0.5, HOLE[2], HOLE[1], 60, HOLE[3]]);
  vent(240, 0, 260, 'The patch of sun'); vent(120, 0, 440, 'The loft');

  // ================= the bare bulb on its cord, off =================
  box(199.6, 214, 239.6, 200.4, 230, 240.4, 'D', 'cord'); box(197, 208, 237, 203, 214, 243, 'S', 'socket'); round(200, 240, 3, 202, 208, 'S', 'bulb');

  // ================= behind the knee walls: low, dark, the roof coming down to the floor; old boxes =================
  box(-50, 0, 205, -10, 34, 235, 'W', 'card'); box(430, 0, 365, 470, 24, 395, 'W', 'cardDark');
  nest(-40, 0, 60, 'Behind the west knee wall'); nest(-30, 0, 420, 'Behind the west knee wall');
  nest(440, 0, 260, 'Behind the east knee wall'); nest(450, 0, 460, 'Behind the east knee wall');
  heart(-50, 3, 170); heart(450, 3, 220);
  find(-20, 3, 250, 3, true); find(430, 3, 420, 3, true);
  Z('Behind the west knee wall', -114, 0, 0, -2, 100, D0); Z('Behind the east knee wall', W0 + 2, 0, 0, 514, 100, D0);
  // under the floor, between the joists
  nest(260, -24, 140, 'Under the floor'); vent(-35, -24, 145, 'Under the floor'); vent(435, -24, 305, 'Under the floor');
  Z('Under the floor', -114, -26, 0, 514, 0, D0);

  // ================= the attic, over the flat ceiling: the insulation underfoot, the board he walked out on, the dead thing he was after =================
  box(150, 236, 296, 250, 238, 306, 'W', 'boards');
  box(206, 236, 30, 226, 244, 52, 'W', 'possum'); box(210, 237, 22, 222, 243, 30, 'W', 'possum'); box(214, 236, 52, 216, 236.6, 72, 'D', 'ratPink');
  meal(216, 236, 60, 'The attic', 'something dead, long ago');
  box(186, 250, 0, 214, 274, 0.4, 'D', 'dawn');                                // the louvred vent in the back gable: dawn through it
  for (const y of [252, 258, 264, 270]) box(186, y, 0.4, 214, y + 2, 1, 'D', 'vent');
  nest(180, 236, 100, 'The attic'); nest(225, 236, 420, 'The attic');
  vent(200, 236, 200, 'The attic'); vent(170, 236, 440, 'The attic');
  heart(200, 239, 260); find(200, 239, 150, 3);
  Z('The attic', 136, 236, 0, 264, 300, D0);

  // ================= the room below: dark, a night light; what came down with him; the board up =================
  box(-10, LOW - 10, 230, 330, LOW, 490, 'S', 'floorLow');
  box(-10, LOW, 230, 0, -26, 490, 'S', 'wallLow'); box(320, LOW, 230, 330, -26, 490, 'S', 'wallLow');
  box(0, LOW, 230, 320, -26, 240, 'S', 'wallLow'); box(0, LOW, 480, 320, -26, 490, 'S', 'wallLow');
  box(130, LOW + 0.6, 477, 200, LOW + 160, 480, 'W', 'door');
  // the broken board: from the floor at the west up through the hole, its top on the hole's east edge (a slope to walk up, 44 degrees)
  box(6, LOW, 350, HOLE[1], 0, 362, 'S', 'plank').planes = [S(0, HOLE[1], 0, 6, -204, true), S(0, HOLE[1], -2.8, 6, -206.8, false)];
  // what came down: chunks of drywall, insulation, a board; the fifth burrito on top
  box(160, LOW, 372, 186, LOW + 4, 392, 'W', 'drywall'); box(190, LOW, 328, 210, LOW + 3, 346, 'W', 'drywall'); box(150, LOW, 368, 160, LOW + 6, 380, 'W', 'pink');
  box(130, LOW, 394, 200, LOW + 2, 400, 'W', 'boards'); box(186, LOW, 376, 200, LOW + 2.4, 384, 'W', 'drywall');
  lyingX(166, 182, LOW + 7.5, 382, 3.5, 'W', 'foil'); box(170, LOW + 11, 380, 174, LOW + 11.2, 384, 'D', 'rot');
  meal(174, LOW + 4, 378, 'The room below', 'a burrito that fell through');
  // old boxes in the corner
  box(240, LOW, 250, 310, LOW + 40, 310, 'W', 'card'); box(250, LOW + 40, 256, 300, LOW + 66, 300, 'W', 'cardDark');
  box(296, LOW + 10, 479.4, 304, LOW + 18, 480, 'D', 'night');
  // a duffel bag on the floor, its mouth to the north, a tear low on its east side; a towel in it
  {
    const c = 'gym';
    box(30, LOW, 400, 66, LOW + 1, 466, 'W', c); box(30, LOW + 17, 400, 66, LOW + 18, 466, 'W', c);
    box(30, LOW + 1, 400, 31, LOW + 17, 466, 'W', c); plate('x', 65, 66, 400, 466, LOW + 1, LOW + 17, [[440, 452, LOW + 1, LOW + 10]], 'W', c);
    box(31, LOW + 1, 465, 65, LOW + 17, 466, 'W', c);
    box(32, LOW + 1, 410, 42, LOW + 6, 430, 'W', 'towel');
    heart(56, LOW + 4, 420);
    hollow('the duffel bag', 'In the duffel bag', [30, LOW, 400, 66, LOW + 18, 466], [34, LOW + 1, 446, 62, LOW + 6, 464], [[48, LOW + 1, 455], [48, LOW + 1, 410], [48, LOW, 388]], [0, -1]);
    Z('In the duffel bag', 30, LOW, 400, 66, LOW + 18, 466);
  }
  // a trash can on its side, its mouth to the east, a crack in its bottom; old noodles in it
  {
    const c = 'can', cy = LOW + 15, cz = 265, x0 = 60, x1 = 106;
    box(x0, cy - 15, cz - 11, x1, cy - 14, cz + 11, 'S', c); box(x0, cy + 14, cz - 11, x1, cy + 15, cz + 11, 'S', c);
    box(x0, cy - 11, cz - 15, x1, cy + 11, cz - 14, 'S', c); box(x0, cy - 11, cz + 14, x1, cy + 11, cz + 15, 'S', c);
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) box(x0, Math.min(cy + sy * 10, cy + sy * 14), Math.min(cz + sz * 10, cz + sz * 14), x1, Math.max(cy + sy * 10, cy + sy * 14), Math.max(cz + sz * 10, cz + sz * 14), 'S', c);
    plate('x', x0 - 1, x0, cz - 15, cz + 15, cy - 15, cy + 15, [[cz - 6, cz + 6, cy - 14, cy - 5]], 'S', c);
    box(80, LOW + 1, 255, 90, LOW + 7, 261, 'W', 'paper'); box(108, LOW, 259, 118, LOW + 0.3, 267, 'D', 'slime');
    meal(92, LOW + 1, 270, 'In the trash can', 'old noodles');
    hollow('the trash can', 'In the trash can', [x0 - 1, LOW, cz - 15, x1, LOW + 30, cz + 15], [62, LOW + 1, 255, 79, LOW + 6, 275], [[69, LOW + 1, 266], [96, LOW + 1, 268], [118, LOW, 268]], [1, 0]);
    Z('In the trash can', x0 - 1, LOW, cz - 15, x1, LOW + 30, cz + 15);
  }
  nest(280, LOW, 420, 'The room below'); heart(120, LOW + 3, 450); find(100, LOW + 3, 300, 3);
  vent(20, LOW, 260, 'The room below'); vent(300, LOW, 460, 'The room below');
  Z('The room below', 0, LOW, 240, 320, -26, D0);
  Z('The loft', 0, 0, 0, W0, 236, D0);

  // the plan for the blueprint (js/blueprint.js)
  const plan = { rooms: {
    loft: { name: 'The loft', box: [0, 0, 0, W0, 230, D0] },
    below: { name: 'The room below', box: [0, LOW, 240, 320, -26, D0] },
    attic: { name: 'The attic', box: [136, 236, 0, 264, 300, D0] } },
    edge: [-114, -14, 514, D0 + 14], floors: [{ name: 'The room below', cut: LOW + 100, lo: LOW - 0.5, hi: -26 }, { name: 'The loft', cut: 60, lo: -0.5, hi: 230 }, { name: 'The attic', cut: 250, lo: 235.5, hi: 300 }] };

  // the spaces a player or a bug can be in: the loft and the knee spaces under the roof, a step at a time; under the floor; the room below
  const rooms = [];
  for (let y = 0; y < 300; y += 20) rooms.push([Math.max(-114, y - 100), y, 0, Math.min(514, 500 - y), y + 21, D0]);      // (a little over each other: nothing falls between)
  rooms.push([-114, -26, 0, 514, 0, D0], [0, LOW, 240, 320, -26, D0]);

  const HT = ((window.LEVELS && window.LEVELS.house && window.LEVELS.house.textures) || []).slice(0, 13);      // (not there when the baker or a test runs this file alone)
  while (HT.length < 13) HT.push({ rep: 32, size: 16, paint: () => 0.7 });
  const DEN = window.LEVELS && window.LEVELS.den && window.LEVELS.den.textures;
  const fr = v => v - Math.floor(v);
  (window.LEVELS = window.LEVELS || {}).kingdom = {
    name: 'The Roach Kingdom',
    where: 'under the bed, behind the knee walls, in the trash, up in the attic and down in the room below',
    heading: 'THE ROACH KINGDOM', scene: 'A gamer\'s attic bedroom at dawn. The dead rat in the sun is the alarm clock.', quiet: 'THE KINGDOM HAS FALLEN.',
    boxes,
    square: ['wall', 'slope', 'ceil', 'gable', 'sheath', 'roof', 'boards', 'joist', 'rafter', 'ceilLow', 'wallLow', 'floorLow', 'dawn', 'scrA', 'scrB'].map(k => C[k]),
    sky: [0.02, 0.02, 0.03],
    real: { pats: { 24: 'card', 26: { on: 'fluff' } },      // the realistic look: js/real.js
      more: [[-114, 0, 0, -2, 100, 480], [402, 0, 0, 514, 100, 480], [-114, -26, 0, 514, 0, 480]] },      // behind the two knee walls; under the floor
    spawn: { x: 196, y: 0, z: 466, yaw: 0 },
    killY: LOW - 60,
    floors: [-30, 233],           // the room below, the loft, the attic
    storeys: ['the room below', 'the loft', 'the attic'],
    rooms,
    textures: HT.concat(DEN && DEN.length >= 16 ? DEN.slice(13, 16) : [0, 1, 2].map(() => ({ rep: 32, size: 16, paint: () => 0.8 })), [
      { rep: 8, size: 64, paint: (u, v) => {                                                                                               // 27 stars on blue, a row each 8 cm
        const a = fr(u) - 0.5, b = fr(v) - 0.5, d = Math.hypot(a, b);
        return d < 0.2 ? [0.78, 0.76, 0.68] : [0.12, 0.15, 0.34]; } }
    ]),
    // dawn: the low sun through the half-hung window (and the attic's vent), the two monitors, the computer's glow, the clock on the desk; below, a night light
    lights: [
      { name: 'sun', type: 'sun', dir: [0.12, -0.55, 0.83], color: [2.0, 1.2, 0.55], windows: [[196, 120, 0.5, 230, 200, 0.5], [186, 250, 0.5, 214, 274, 0.5]] },
      { name: 'monA', type: 'point', x: 54, y: 106, z: 40, color: [0.50, 0.62, 0.95], power: 420, r: 3 },
      { name: 'monB', type: 'point', x: 118, y: 108, z: 42, color: [0.55, 0.90, 0.62], power: 520, r: 3 },
      { name: 'pc', type: 'point', x: 172, y: 26, z: 30, color: [0.80, 0.36, 1.0], power: 200, r: 1 },
      { name: 'clock', type: 'point', x: 181, y: 82, z: 62, color: [1.0, 0.15, 0.08], power: 30, r: 0.5 },
      { name: 'night', type: 'point', x: 300, y: LOW + 14, z: 470, color: [1.0, 0.62, 0.30], power: 120, r: 1 }
    ],
    skylight: { color: [0.06, 0.045, 0.035], windows: [[170, 120, 0.5, 230, 200, 0.5]] },
    sounds: [
      { name: 'clock', at: [181, 80, 56], every: [8, 16], vol: 0.6 },
      { name: 'shift', at: [210, 240, 60], every: [30, 70] },
      { name: 'creak', along: [[150, 240, 40], [150, 240, 440]], every: [40, 90] },
      { name: 'drip', at: [320, 2, 320], every: [7, 15], vol: 0.5 }
    ],
    bake: { lm: 5, rays: 32, tight: true },
    pickups, finds, nests, vents, food, warm, zones, huddles, keep, plan, NOISE, C, T, AUTO, CUT,
    // where the big one has its lair (js/prowler.js): behind each knee wall, and down in the room below
    lairs: [{ x: -40, y: 0, z: 300, zone: 'Behind the west knee wall' }, { x: 450, y: 0, z: 100, zone: 'Behind the east knee wall' }, { x: 60, y: LOW, z: 300, zone: 'The room below' }],
    stalker: 'megaroach',
    // the end fight (js/megaroach.js): from: where it bursts out, on the floor in front of the trash bags (a fall down the hole brings it back here); piles: where it calls its roaches from in a rage;
    // ceiling: how high it flies (the slopes come lower than the den's ceiling)
    megaroach: { from: { x: 262, y: 0, z: 362 }, piles: [[290, 0, 350], [110, 0, 410], [352, 0, 262], [262, 0, 340]], ceiling: 200 }
  };
})();
