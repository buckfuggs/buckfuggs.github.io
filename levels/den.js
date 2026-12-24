// The gamer's den: a Hunt map of one room, a gamer's bedroom at night that has not been cleaned in a long time, and the
// Megaroach that grew up on it (js/megaroach.js). An original room: no real person, no logos, no screens with anything real on them.
// Units are centimetres; x runs left to right, z from the back wall towards the door, y up. You are 6 tall.
//
//          x 0      30                    270   290   340 356   420
//    z   0 +--------[======= DESK =======]------[fridge]-[boxes]--+     the desk: top at 76, three monitors on it (their glow is the
//          | outlet |  sub  case   PC    |      |      |         |     room's light), the PC tower under its right end
//       75 |        +--------------------+                        |
//       86 | box A  |    the CHAIR         [headboard, z 96-100] |     the bed: x 282-420, z 100-320, mattress top 53; the blanket
//          | box B  |   (x 120-180,     +=========================+     pooled on the floor down its west side is a ramp up onto it
//      160 | SHIP-  |    z 96-162)      |                         |
//          | PING   |                 /|        THE BED          |
//          | BOX    |      (open       /|    (under it: 12 high    |
//      240 | boxes  |       floor)    / |     from the west)       |
//          | D E F  |                   |                         |
//      300 |  can on|                   +=========================+
//          |  its   |  [delivery bag]               +---w--d-----+     the closet: x 322-420, z 342-460, its doorway in its west
//      330 +--side--+  (x 160-202)        hoodie    | CLOSET      |     wall at z 370-420; shelf and rail along its east side
//          | TRASH  | pizza                heap     d  gym bag    |
//          | MOUNT- | boxes              (x 236-296)|      shoes  |
//      460 +--AIN---+-------[ door ]----------------+-------------+
//                         start (200, 446)
// Walls: drywall skins 2 thick (the cutter's, fast) on studs every 40 (wood, slow), a 10 cm cavity behind every outer wall, the studs
//   notched 11 up so the cavity is a corridor along the foot of every wall; the outer sheathing does not cut. The closet's two walls are
//   two skins with a 10 cm hollow between, open to the den by a mouse hole on the bed side; the stretch south of its doorway is shut.
// Ways that need no cutter: the mouse holes (back wall under the desk, left wall by the trash, right wall under the bed, front wall by
//   the closet, the closet's north wall from the bed's foot) and the two outlets without covers (back wall between desk and fridge, left
//   wall by the desk). Up: a desk leg (wood: the gloves), the hoodie hung over the chair's front, the blanket's slope onto the bed, the
//   shipping boxes (cardboard) up to the window sill, the box stack in the back corner.
// Six hollow things to get into (L.huddles; js/huddles.js packs roaches asleep in their pockets): the shipping box on its side, the
//   takeout delivery bag, the hoodie heap, the trash can on its side, the gym bag in the closet, the empty case of energy drinks under
//   the desk.
// The Megaroach (L.stalker, js/prowler.js and js/megaroach.js): loose in the room all game; it cannot be killed while a nest lives.
//   When the last nest goes, it comes out of the trash mountain (L.megaroach.from) and the Hunt is won when it dies.
// After changing boxes or lights:  node bake.js den        Checks:  node tools/test-den.js
(function () {
  'use strict';
  const W0 = 420, D0 = 460, H0 = 250;          // the room inside its walls
  // patterns: the renderer's own, the bungalow's (its painted textures are used here too: 11-23), then this room's (24 on)
  const T = { plain: 0, tiles: 1, wood: 2, walltiles: 3, glow: 4, glass: 5, metal: 6, plaster: 7, counter: 8, weave: 9,
    carpet: 11, planks: 12, brick: 13, pink: 14, dirt: 15, boards: 16, block: 17, popcorn: 18, timber: 19, beam: 20, ladder: 21, mosaic: 22, lino: 23,
    card: 24, bag: 25, knit: 26 };
  const C = {}, AUTO = {}, CUT = {}, NOISE = {};
  // a new colour: its rgb, its pattern, what the cutter makes of it (1 fast, 2 slow wood), the noise it makes run into (js/clutter-noise.js)
  const paint = (name, rgb, pat, cut, noise) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; if (noise) NOISE[name] = noise; };
  paint('wall', [0.52, 0.54, 0.62], T.plaster, 1); paint('wallBed', [0.50, 0.52, 0.60], T.plaster, 1); paint('wallCloset', [0.76, 0.74, 0.70], T.plaster, 1);
  paint('ceil', [0.80, 0.80, 0.80], T.popcorn); paint('carpet', [0.42, 0.40, 0.44], T.carpet); paint('sheath', [0.46, 0.37, 0.26], T.boards);
  paint('stud', [0.74, 0.60, 0.40], T.timber, 2); paint('plate', [0.68, 0.54, 0.36], T.beam, 2);
  paint('trim', [0.82, 0.80, 0.74], T.wood, 2); paint('door', [0.72, 0.66, 0.58], T.wood, 2); paint('knob', [0.72, 0.70, 0.62], T.metal);
  paint('desk', [0.20, 0.19, 0.20], T.wood, 2); paint('deskLeg', [0.22, 0.21, 0.22], T.wood, 2);
  paint('monitor', [0.07, 0.07, 0.08], T.metal); paint('scrA', [0.40, 0.62, 1.0], T.glow); paint('scrB', [0.45, 0.95, 0.60], T.glow); paint('scrC', [1.0, 0.62, 0.40], T.glow);
  paint('keys', [0.10, 0.10, 0.11], T.metal); paint('rgb', [0.95, 0.30, 1.0], T.glow); paint('pad', [0.12, 0.12, 0.16], T.weave); paint('pc', [0.09, 0.09, 0.10], T.metal);
  paint('pcGlow', [0.75, 0.35, 1.0], T.glow); paint('strip', [0.86, 0.86, 0.84], T.plain); paint('red', [1.0, 0.15, 0.1], T.glow); paint('cable', [0.08, 0.08, 0.09], T.plain);
  paint('speaker', [0.10, 0.10, 0.11], T.weave); paint('headset', [0.14, 0.14, 0.16], T.weave, 1);
  paint('carton', [0.92, 0.90, 0.84], T.card, 1, 'crinkle'); paint('cartonRed', [0.80, 0.16, 0.12], T.plain, 1);
  paint('canA', [0.55, 0.85, 0.20], T.metal, 0, 'clank'); paint('canB', [0.15, 0.35, 0.80], T.metal, 0, 'clank'); paint('canC', [0.85, 0.15, 0.12], T.metal, 0, 'clank'); paint('canD', [0.12, 0.12, 0.13], T.metal, 0, 'clank');
  paint('bottle', [0.55, 0.75, 0.80], T.glass, 0, 'rattle'); paint('wrapper', [0.86, 0.80, 0.62], T.plain); paint('bun', [0.80, 0.56, 0.28], T.weave);
  paint('chips', [0.95, 0.70, 0.12], T.plain, 1, 'crinkle'); paint('crumbs', [0.85, 0.62, 0.25], T.plain);
  paint('chairBase', [0.10, 0.10, 0.11], T.metal); paint('chrome', [0.70, 0.72, 0.75], T.metal); paint('wheel', [0.08, 0.08, 0.08], T.plain);
  paint('seat', [0.12, 0.12, 0.13], T.weave, 1); paint('seatRed', [0.66, 0.08, 0.10], T.weave, 1);
  paint('hoodie', [0.36, 0.36, 0.38], T.knit, 1); paint('hoodieB', [0.12, 0.12, 0.14], T.knit, 1); paint('hoodieG', [0.22, 0.34, 0.24], T.knit, 1); paint('sock', [0.86, 0.86, 0.82], T.knit, 1);
  paint('bedLeg', [0.38, 0.28, 0.20], T.wood, 2); paint('bedWood', [0.40, 0.30, 0.22], T.wood, 2); paint('mattress', [0.84, 0.84, 0.86], T.weave, 1);
  paint('blanket', [0.24, 0.26, 0.40], T.weave, 1); paint('pillow', [0.70, 0.70, 0.74], T.weave, 1); paint('laptop', [0.18, 0.18, 0.20], T.metal); paint('bowl', [0.86, 0.86, 0.90], T.plain, 0, 'rattle');
  paint('fridge', [0.10, 0.10, 0.11], T.metal); paint('fridgeGlow', [0.75, 0.88, 1.0], T.glow); paint('micro', [0.80, 0.80, 0.82], T.metal); paint('clock', [0.3, 1.0, 0.45], T.glow);
  paint('pizza', [0.86, 0.78, 0.62], T.card, 1, 'crinkle'); paint('slice', [0.92, 0.70, 0.30], T.weave);
  paint('card', [0.72, 0.58, 0.40], T.card, 1); paint('cardDark', [0.62, 0.48, 0.32], T.card, 1); paint('tape', [0.84, 0.78, 0.62], T.plain); paint('peanut', [0.92, 0.92, 0.88], T.weave, 1);
  paint('bag', [0.06, 0.06, 0.07], T.bag, 1, 'crinkle'); paint('bagGrey', [0.30, 0.30, 0.32], T.bag, 1, 'crinkle'); paint('can', [0.30, 0.32, 0.34], T.plain, 1);
  paint('paper', [0.92, 0.88, 0.80], T.card, 1, 'crinkle'); paint('delivery', [0.62, 0.46, 0.30], T.card, 1, 'crinkle'); paint('box', [0.20, 0.20, 0.22], T.plain, 0, 'crinkle');
  paint('case', [0.20, 0.55, 0.20], T.card, 1, 'crinkle');
  paint('sill', [0.84, 0.82, 0.76], T.wood, 2); paint('blind', [0.88, 0.86, 0.80], T.plain); paint('night', [0.12, 0.17, 0.30], T.glow); paint('pot', [0.62, 0.32, 0.20], T.plain); paint('dead', [0.40, 0.34, 0.18], T.plain);
  paint('gym', [0.12, 0.16, 0.30], T.weave, 1); paint('towel', [0.76, 0.24, 0.20], T.weave, 1); paint('shoe', [0.92, 0.92, 0.94], T.weave, 1); paint('shoeB', [0.14, 0.14, 0.16], T.weave, 1);
  paint('vac', [0.62, 0.12, 0.62], T.plain); paint('ramen', [0.88, 0.30, 0.16], T.card, 1, 'crinkle'); paint('shelf', [0.80, 0.78, 0.72], T.wood, 2); paint('shirtA', [0.20, 0.30, 0.55], T.knit, 1); paint('shirtB', [0.55, 0.20, 0.20], T.knit, 1);
  paint('led', [0.95, 0.25, 0.85], T.glow); paint('dome', [0.92, 0.92, 0.90], T.plain); paint('artA', [0.18, 0.12, 0.40], T.plain); paint('artB', [0.85, 0.40, 0.10], T.plain);
  paint('slime', [0.30, 0.24, 0.10], T.plain);

  const boxes = [];
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => { const b = { x0, y0, z0, x1, y1, z1, mat, color: C[color], pat: pat || AUTO[color] || 0, cut: CUT[color] || 0 }; boxes.push(b); return b; };
  const B = (x, y, z, w, h, d, mat, color, pat) => box(x, y, z, x + w, y + h, z + d, mat, color, pat);
  // a round thing standing up: a plus of three boxes, none overlapping, r its radius (the arms reach in to 0.6 r)
  const round = (cx, cz, r, y0, y1, mat, color) => { const a = r * 0.6; box(cx - r, y0, cz - a, cx + r, y1, cz + a, mat, color); box(cx - a, y0, cz + a, cx + a, y1, cz + r, mat, color); box(cx - a, y0, cz - r, cx + a, y1, cz - a, mat, color); };
  // a round thing lying along x from x0 to x1 (a can, a bottle), its middle at (cy, cz)
  const lyingX = (x0, x1, cy, cz, r, mat, color) => { const a = r * 0.6; box(x0, cy - a, cz - r, x1, cy + a, cz + r, mat, color); box(x0, cy + a, cz - a, x1, cy + r, cz + a, mat, color); box(x0, cy - r, cz - a, x1, cy - a, cz + a, mat, color); };
  // the same lying along z
  const lyingZ = (z0, z1, cx, cy, r, mat, color) => { const a = r * 0.6; box(cx - r, cy - a, z0, cx + r, cy + a, z1, mat, color); box(cx - a, cy + a, z0, cx + a, cy + r, z1, mat, color); box(cx - a, cy - r, z0, cx + a, cy - a, z1, mat, color); };
  // A flat plate with holes in it: thin along ax ('x', 'y' or 'z'), from t0 to t1; across it a0..a1 and b0..b1 (a z plate: x then y;
  // an x plate: z then y; a y plate: x then z). holes: [[a0, a1, b0, b1], ...] left open. As few boxes as it takes.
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

  // ---- what the Hunt and the other parts read, filled in as the room is built ----
  const keep = [], vents = [], nests = [], pickups = [], finds = [], food = [], warm = [], huddles = [], zones = [];
  const Z = (name, x0, y0, z0, x1, y1, z1) => zones.push({ name, x0, y0, z0, x1, y1, z1 });
  const vent = (x, y, z, zone) => vents.push({ x, y, z, zone });
  const nest = (x, y, z, zone) => nests.push({ x, y, z, zone });
  const heart = (x, y, z) => pickups.push({ kind: 'health', x, y, z });
  const find = (x, y, z, tier, foot) => finds.push(foot ? { x, y, z, tier, foot: true } : { x, y, z, tier });
  const meal = (x, y, z, zone, what) => food.push({ x, y, z, zone, what });
  // a hollow thing (js/huddles.js): its box, the pocket a huddle packs in (y0 its floor), the way out of its mouth, the way the mouth faces
  const hollow = (what, zone, thing, pocket, way, out) => huddles.push({ what, zone, thing, pocket, way, out });

  // ================= the shell: floor, ceiling, four hollow walls =================
  box(-14, -10, -14, W0 + 14, 0, D0 + 14, 'S', 'carpet');                  // the floor (the carpet over it: does not cut)
  box(-14, H0, -14, W0 + 14, H0 + 10, D0 + 14, 'S', 'ceil');
  box(-14, 0, -14, W0 + 14, H0, -12, 'S', 'sheath'); box(-14, 0, D0 + 12, W0 + 14, H0, D0 + 14, 'S', 'sheath');      // the outer sheathing, back and front
  box(-14, 0, -12, -12, H0, D0 + 12, 'S', 'sheath'); box(W0 + 12, 0, -12, W0 + 14, H0, D0 + 12, 'S', 'sheath');      // west and east
  // the skins, with their openings: mouse holes (8 wide, 10 high) at the floor, outlets with their covers gone (8 wide, 9 high)
  plate('z', -2, 0, -2, W0 + 2, 0, H0, [[100, 108, 0, 10], [274, 282, 30, 39]], 'S', 'wall');                        // back: a mouse hole under the desk, an outlet by the fridge
  plate('z', D0, D0 + 2, -2, W0 + 2, 0, H0, [[300, 308, 0, 10]], 'S', 'wall');                                       // front: a mouse hole by the closet
  plate('x', -2, 0, 0, D0, 0, H0, [[60, 68, 30, 39], [320, 328, 0, 10]], 'S', 'wall');                                 // west: an outlet by the desk, a mouse hole by the trash
  plate('x', W0, W0 + 2, 0, D0, 0, H0, [[200, 208, 0, 10]], 'S', 'wallBed');                                          // east: a mouse hole under the bed
  // the studs (every 40, notched 11 up: a way along the foot of the wall) and the top plates; the corners are left open
  for (let g = 40; g < W0; g += 40) { box(g - 2, 11, -12, g + 2, H0 - 4, -2, 'W', 'stud'); box(g - 2, 11, D0 + 2, g + 2, H0 - 4, D0 + 12, 'W', 'stud'); }
  for (let g = 40; g < D0; g += 40) { box(-12, 11, g - 2, -2, H0 - 4, g + 2, 'W', 'stud'); box(W0 + 2, 11, g - 2, W0 + 12, H0 - 4, g + 2, 'W', 'stud'); }
  box(-12, H0 - 4, -12, W0 + 12, H0, -2, 'W', 'plate'); box(-12, H0 - 4, D0 + 2, W0 + 12, H0, D0 + 12, 'W', 'plate');
  box(-12, H0 - 4, -2, -2, H0, D0 + 2, 'W', 'plate'); box(W0 + 2, H0 - 4, -2, W0 + 12, H0, D0 + 2, 'W', 'plate');
  // in front of each opening: room to come and go, and a place bugs come out of
  keep.push([97, 0, 0, 111, 14, 18], [271, 26, 0, 285, 43, 18], [297, 0, D0 - 18, 308, 14, D0], [0, 26, 57, 18, 43, 71], [0, 0, 317, 18, 14, 331], [W0 - 18, 0, 197, W0, 14, 211]);
  vent(104, 0, 9, 'Under the desk'); vent(278, 0, 9, 'The den'); vent(304, 0, D0 - 9, 'The den'); vent(9, 0, 64, 'The den'); vent(9, 0, 324, 'The trash'); vent(W0 - 9, 0, 204, 'Under the bed');
  // inside the walls, a few spots bugs come out of, and two nests
  vent(-7, 0, 20, 'Inside the walls'); vent(200, 0, -7, 'Inside the walls'); vent(W0 + 7, 0, 300, 'Inside the walls'); vent(100, 0, D0 + 7, 'Inside the walls');
  nest(220, 0, -7, 'Inside the walls'); nest(-7, 0, 260, 'Inside the walls');
  find(-7, 3, 100, 3, true);
  // the door to the hall: shut, painted, standing a little proud of the wall
  box(160, 0.6, D0 - 3, 240, 204, D0, 'W', 'door'); box(154, 0, D0 - 4, 160, 210, D0, 'W', 'trim'); box(240, 0, D0 - 4, 246, 210, D0, 'W', 'trim'); box(154, 210, D0 - 4, 246, 216, D0, 'W', 'trim');
  box(228, 98, D0 - 6, 234, 104, D0 - 3, 'S', 'knob');
  vent(176, 0, D0 - 9, 'The den'); vent(224, 0, D0 - 9, 'The den');
  keep.push([186, 0, 432, 214, 12, 456]);                                   // where the game starts: in under the door

  // ================= the window on the west wall, its blinds shut =================
  box(0, 106, 166, 14, 110, 294, 'W', 'sill');
  box(0, 214, 166, 3, 218, 294, 'W', 'trim'); box(0, 110, 166, 3, 214, 170, 'W', 'trim'); box(0, 110, 290, 3, 214, 294, 'W', 'trim');
  box(0, 110, 170, 0.4, 214, 290, 'D', 'night');                           // the night behind them
  for (let y = 113; y < 212; y += 5) box(1.2, y, 170, 2, y + 3.6, 290, 'D', 'blind');
  round(8, 278, 5, 110, 118, 'S', 'pot'); box(5, 118, 275, 11, 132, 281, 'D', 'dead');                 // a pot, and what was in it
  round(8, 182, 3.3, 110, 122, 'S', 'canA');
  nest(8, 110, 210, 'The window sill'); heart(8, 113, 240); find(8, 113, 256, 3);
  vent(8, 110, 230, 'The window sill');
  Z('The window sill', 0, 106, 166, 16, 218, 294);

  // ================= the desk against the back wall: x 30-270, top at 76 =================
  box(30, 72, 0, 270, 76, 75, 'W', 'desk');
  for (const x of [30, 265]) for (const z of [0, 70]) box(x, 0, z, x + 5, 72, z + 5, 'W', 'deskLeg');      // the front legs stand flush with its edge: climb one
  // three monitors on their stands; behind them a gap to the wall
  for (const [c, w, y0, y1, scr] of [[72, 30, 92, 128, 'scrA'], [150, 38, 88, 134, 'scrB'], [228, 30, 92, 128, 'scrC']]) {
    box(c - 10, 76, 12, c + 10, 77.5, 30, 'S', 'monitor'); box(c - 2, 77.5, 14, c + 2, y0, 18, 'S', 'monitor');
    box(c - w, y0, 18, c + w, y1, 22, 'S', 'monitor'); box(c - w + 1.5, y0 + 1.5, 22, c + w - 1.5, y1 - 1.5, 22.3, 'D', scr);
  }
  // on it: the keyboard and its glow, the mouse on its pad, a headset, cans, a carton of noodles, half a burger
  box(110, 76, 36, 170, 78.5, 52, 'S', 'keys'); box(110, 76, 52, 170, 77.4, 52.3, 'D', 'rgb');
  box(182, 76, 34, 222, 76.4, 66, 'W', 'pad'); box(196, 76.4, 44, 203, 79.8, 56, 'S', 'keys');
  box(40, 76, 30, 70, 80, 40, 'W', 'headset'); box(52, 80, 30, 58, 86, 40, 'W', 'headset');
  round(240, 40, 3.3, 76, 88, 'S', 'canA'); round(250, 54, 3.3, 76, 88, 'S', 'canB'); round(236, 62, 3.3, 76, 88, 'S', 'canD');
  box(46, 76, 48, 58, 88, 60, 'W', 'carton'); box(46, 84, 60, 58, 86, 60.4, 'D', 'cartonRed');
  box(38, 76, 58, 45, 76.3, 68, 'D', 'crumbs');
  box(160, 76, 58, 176, 76.2, 70, 'D', 'wrapper'); box(163, 76.2, 60, 173, 80, 68, 'W', 'bun');
  meal(42, 76, 64, 'On the desk', 'a spilled carton of noodles'); meal(168, 76, 64, 'On the desk', 'half a burger');
  nest(150, 76, 7, 'On the desk');                                          // in the gap behind the monitors
  heart(80, 79, 50); find(255, 79, 30, 3); find(150, 137, 20, 3);          // on the desk; on the middle monitor
  warm.push({ x: 150, y: 76, z: 8, zone: 'On the desk', what: 'the backs of the monitors' });
  vent(110, 76, 7, 'On the desk');
  Z('On the desk', 30, 76, 0, 270, H0, 75);
  // under it: the computer and its glow, a power strip, cables, a subwoofer, an empty case of energy drinks
  box(220, 0, 6, 244, 48, 52, 'S', 'pc'); box(219.6, 6, 10, 220, 44, 48, 'D', 'pcGlow');
  box(150, 0, 3, 186, 3.5, 9, 'S', 'strip'); box(180, 3.5, 5, 183, 4, 7, 'D', 'red');
  box(186, 0, 20, 220, 1.2, 21.2, 'W', 'cable'); box(130, 0, 12, 150, 1.2, 13.2, 'W', 'cable'); box(140, 0, 28, 141.2, 1.2, 66, 'W', 'cable'); box(196, 0, 30, 197.2, 1.2, 64, 'W', 'cable');
  box(150, 3.5, 0.2, 151.2, 72, 1.4, 'D', 'cable'); box(76, 0, 60, 136, 1.2, 61.2, 'W', 'cable');
  box(40, 0, 10, 76, 36, 46, 'S', 'speaker');
  heart(232, 51, 30); find(60, 3, 64, 2, true);
  nest(255, 0, 30, 'Under the desk');
  warm.push({ x: 232, y: 48, z: 30, zone: 'Under the desk', what: 'the top of the computer' }, { x: 168, y: 0, z: 12, zone: 'Under the desk', what: 'the power strip' });
  vent(256, 0, 60, 'Under the desk');
  // the case: a 24-can case on its side, its open end to the south, torn at the back
  {
    const c = 'case';
    box(86, 0, 30, 126, 1, 58, 'W', c); box(86, 13, 30, 126, 14, 58, 'W', c);                              // its sides, now floor and roof
    box(86, 1, 30, 87, 13, 58, 'W', c); box(125, 1, 30, 126, 13, 58, 'W', c);                             // its ends
    plate('z', 30, 31, 87, 125, 1, 13, [[100, 112, 1, 10]], 'W', c);                                      // its bottom, now the back, torn
    lyingX(88, 100, 4.3, 50, 3.3, 'S', 'canB');                                                            // two cans left in it
    heart(95, 4, 38);
    hollow('the energy drink case', 'In the energy drink case', [86, 0, 30, 126, 14, 58], [104, 1, 33, 124, 6, 50], [[117, 1, 40], [117, 1, 56], [117, 0, 66]], [0, 1]);
    Z('In the energy drink case', 86, 0, 30, 126, 14, 58);
  }
  Z('Under the desk', 30, 0, 0, 270, 72, 75);

  // ================= the streaming chair, pushed back from the desk =================
  box(122, 3, 122, 147, 7, 128, 'S', 'chairBase'); box(147, 3, 122, 153, 7, 128, 'S', 'chairBase'); box(153, 3, 122, 178, 7, 128, 'S', 'chairBase');
  box(147, 3, 97, 153, 7, 122, 'S', 'chairBase'); box(147, 3, 128, 153, 7, 153, 'S', 'chairBase');
  for (const [x, z] of [[122, 123], [174, 123], [148, 97], [148, 149]]) box(x, 0, z, x + 4, 3, z + 4, 'S', 'wheel');
  box(146, 7, 121, 154, 44, 129, 'S', 'chrome');
  box(120, 44, 96, 180, 56, 152, 'W', 'seat'); box(122, 50, 152, 178, 150, 162, 'W', 'seat');
  box(128, 70, 151, 172, 148, 152, 'D', 'seatRed');                         // a red stripe down its back
  box(136, 126, 147.4, 164, 140, 151, 'W', 'seatRed');                     // the headrest pillow
  box(120, 56, 120, 124, 70, 128, 'S', 'chairBase'); box(176, 56, 120, 180, 70, 128, 'S', 'chairBase');
  box(118, 70, 104, 126, 74, 140, 'W', 'seat'); box(174, 70, 104, 182, 74, 140, 'W', 'seat');
  // a hoodie hung over the seat's front edge down to the base: cloth, the gloves climb it
  box(128, 6, 93, 172, 57, 96, 'W', 'hoodie'); box(128, 56, 96, 172, 57, 104, 'W', 'hoodie');
  heart(150, 59, 130);
  Z('The chair', 116, 0, 90, 184, 160, 164);
  // the floor round it: a bag of chips spilled, a can, a sock
  box(190, 0, 160, 206, 3, 172, 'W', 'chips'); box(192, 0, 172, 204, 0.4, 180, 'D', 'crumbs');
  meal(198, 0, 186, 'The den', 'a spilled bag of chips');
  lyingX(200, 212, 3.3, 148, 3.3, 'S', 'canC'); box(120, 0, 290, 130, 2.5, 296, 'W', 'sock');
  lyingX(252, 264, 3.3, 300, 3.3, 'S', 'canA'); lyingZ(110, 128, 262, 4, 4, 'S', 'bottle');
  box(52, 0, 240, 90, 4, 278, 'W', 'pizza'); box(54, 4, 242, 88, 4.2, 276, 'D', 'slice');               // a pizza box, crusts in it
  meal(70, 4, 258, 'The den', 'the crusts in a pizza box');

  // ================= the bed against the east wall: x 282-420, z 100-320 =================
  box(282, 0, 96, W0, 100, 100, 'W', 'bedWood');                            // the headboard
  for (const z of [200, 314]) box(282, 0, z, 288, 12, z + 6, 'W', 'bedLeg');
  box(414, 0, 314, W0, 12, 320, 'W', 'bedLeg');
  box(282, 12, 100, 286, 28, 316, 'W', 'bedWood'); box(282, 12, 316, W0, 28, 320, 'W', 'bedWood');      // the west rail and the foot rail: 12 high under them
  box(286, 24, 100, W0, 28, 316, 'W', 'bedWood');                           // the slats
  box(284, 28, 100, W0, 50, 318, 'W', 'mattress');
  box(284, 50, 120, W0, 53, 318, 'W', 'blanket');
  box(300, 50, 104, 350, 60, 120, 'W', 'pillow'); box(360, 50, 104, 410, 60, 120, 'W', 'pillow');
  // the blanket pooled on the floor down the west side: a slope up onto the bed
  { const b = box(222, 0, 170, 282, 52, 250, 'W', 'blanket'); b.planes = [MeshKit.slope(0, 222, 0, 282, 52, true)]; }
  box(350, 53, 200, 380, 54.5, 222, 'S', 'laptop'); box(350, 54.5, 200, 380, 74, 201.5, 'S', 'laptop');
  round(300, 272, 6, 53, 58, 'S', 'bowl'); meal(310, 53, 286, 'On the bed', 'a spilled bowl of cereal');
  box(370, 53, 260, 404, 60, 300, 'W', 'hoodieB');                         // more clothes, on the bed's foot
  heart(390, 63, 280); find(330, 56, 240, 2);
  nest(340, 0, 170, 'Under the bed'); nest(400, 0, 290, 'Under the bed');
  heart(350, 3, 150); find(350, 3, 262, 3, true); find(395, 3, 130, 2, true);
  meal(320, 0, 240, 'Under the bed', 'a plate with a crust on it'); round(312, 246, 8, 0, 1.2, 'S', 'bowl');
  vent(300, 0, 300, 'Under the bed'); vent(390, 0, 110, 'Under the bed'); vent(320, 53, 160, 'On the bed');
  Z('Under the bed', 282, 0, 100, W0, 28, 320); Z('On the bed', 222, 28, 100, W0, H0, 320);

  // ================= the mini fridge and the microwave on it, the box stack in the corner =================
  box(290, 0, 4, 340, 86, 54, 'S', 'fridge'); box(293, 6, 54, 337, 80, 54.3, 'D', 'fridgeGlow');
  box(292, 86, 8, 338, 112, 44, 'S', 'micro'); box(326, 100, 44, 334, 104, 44.3, 'D', 'clock');
  box(300, 112, 14, 316, 113, 26, 'W', 'slice'); meal(320, 112, 30, 'On the fridge', 'a cold slice of pizza');
  heart(315, 89, 49);
  warm.push({ x: 296, y: 112, z: 30, zone: 'On the fridge', what: 'the top of the microwave' }, { x: 348, y: 0, z: 48, zone: 'Beside the fridge', what: 'the fridge\'s coil' });
  box(356, 0, 2, 418, 40, 62, 'W', 'card'); box(362, 40, 8, 412, 72, 56, 'W', 'cardDark'); box(368, 72, 14, 406, 100, 50, 'W', 'card');
  box(382, 26, 62, 392, 40, 62.4, 'D', 'tape'); box(368, 100, 31, 406, 100.4, 33, 'D', 'tape');
  find(387, 103, 32, 3);
  nest(348, 0, 30, 'Beside the fridge'); vent(348, 0, 70, 'Beside the fridge');
  Z('On the fridge', 290, 86, 4, 340, H0, 54); Z('Beside the fridge', 340, 0, 0, 356, 100, 62);

  // ================= along the west wall: shipping boxes, the shipping box on its side, a stair of boxes up to the sill =================
  box(2, 0, 86, 62, 46, 150, 'W', 'card');                                  // box A, and on it box B: sealed, something inside it (the cutter)
  box(6, 46, 92, 56, 47, 144, 'W', 'cardDark'); box(6, 79, 92, 56, 80, 144, 'W', 'cardDark');
  box(6, 47, 92, 7, 79, 144, 'W', 'cardDark'); box(55, 47, 92, 56, 79, 144, 'W', 'cardDark');
  box(7, 47, 92, 55, 79, 93, 'W', 'cardDark'); box(7, 47, 143, 55, 79, 144, 'W', 'cardDark');
  box(6, 80, 117, 56, 80.2, 119, 'D', 'tape');
  nest(31, 47, 118, 'Inside a sealed box');
  Z('Inside a sealed box', 6, 46, 92, 56, 80, 144);
  // the shipping box on its side, its open end to the east, torn low on its south side; packing peanuts in its back corner
  {
    const c = 'card';
    box(6, 0, 160, 66, 1, 226, 'W', c); box(6, 39, 160, 66, 40, 226, 'W', c);
    box(6, 1, 160, 7, 39, 226, 'W', c);
    box(7, 1, 160, 66, 39, 161, 'W', c); plate('z', 225, 226, 7, 66, 1, 39, [[30, 42, 1, 10]], 'W', c);
    box(66, 0, 160, 96, 0.6, 178, 'W', 'cardDark'); box(66, 0, 208, 96, 0.6, 226, 'W', 'cardDark');      // its flaps, flat on the floor
    box(8, 1, 200, 26, 7, 222, 'W', 'peanut');
    find(17, 10, 211, 2, true);
    hollow('the shipping box', 'In the shipping box', [6, 0, 160, 66, 40, 226], [8, 1, 162, 30, 6, 190], [[19, 1, 176], [40, 1, 193], [62, 1, 193], [80, 0, 193]], [1, 0]);
    Z('In the shipping box', 6, 0, 160, 66, 40, 226);
  }
  box(2, 0, 240, 50, 36, 300, 'W', 'card'); box(4, 36, 246, 40, 66, 294, 'W', 'cardDark'); box(4, 66, 252, 30, 92, 288, 'W', 'card');      // the stair of boxes
  heart(20, 95, 270);
  Z('The boxes', 0, 0, 80, 80, 106, 300);
  // the trash can on its side, its mouth to the east, a crack in its bottom; crumpled paper in it, an old taco
  {
    const c = 'can', cy = 15, cz = 315, x0 = 30, x1 = 76;
    box(x0, cy - 15, cz - 11, x1, cy - 14, cz + 11, 'S', c); box(x0, cy + 14, cz - 11, x1, cy + 15, cz + 11, 'S', c);
    box(x0, cy - 11, cz - 15, x1, cy + 11, cz - 14, 'S', c); box(x0, cy - 11, cz + 14, x1, cy + 11, cz + 15, 'S', c);
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) box(x0, Math.min(cy + sy * 10, cy + sy * 14), Math.min(cz + sz * 10, cz + sz * 14), x1, Math.max(cy + sy * 10, cy + sy * 14), Math.max(cz + sz * 10, cz + sz * 14), 'S', c);
    plate('x', x0 - 1, x0, cz - 15, cz + 15, cy - 15, cy + 15, [[cz - 6, cz + 6, cy - 14, cy - 5]], 'S', c);      // its bottom, cracked low
    box(50, 1, 305, 60, 7, 311, 'W', 'paper'); box(78, 0, 309, 88, 0.3, 317, 'D', 'slime');
    meal(62, 1, 320, 'In the trash can', 'an old taco');
    hollow('the trash can', 'In the trash can', [x0 - 1, 0, cz - 15, x1, 30, cz + 15], [32, 1, 305, 49, 6, 325], [[39, 1, 316], [66, 1, 318], [88, 0, 318]], [1, 0]);
    Z('In the trash can', x0 - 1, 0, cz - 15, x1, 30, cz + 15);
  }

  // ================= the trash mountain in the front west corner =================
  // black bags heaped up; one of them shut over a pocket where something has nested (the cutter)
  box(0, 0, 340, 40, 46, 400, 'S', 'bag'); box(40, 0, 350, 96, 40, 400, 'S', 'bag'); box(0, 0, 400, 40, 50, 460, 'S', 'bag');
  box(60, 0, 400, 110, 36, 444, 'S', 'bagGrey'); box(40, 12, 400, 60, 30, 420, 'S', 'bag'); box(40, 0, 420, 60, 32, 458, 'S', 'bagGrey');
  box(10, 50, 360, 70, 84, 420, 'S', 'bag');
  nest(50, 0, 410, 'The trash');                                            // (in the shut pocket under the bags: x 40-60, z 400-420, 12 high)
  // an overflowing can, a step off the front wall: the way out of the corner between the bags and the door (Greg, 12-16: no spot without a way out)
  round(124, 443, 12, 0, 60, 'S', 'canD'); box(116, 60, 435, 132, 70, 451, 'S', 'bagGrey');
  // a tower of pizza boxes
  for (let k = 0; k < 7; k++) box(96 + (k & 1) * 2, k * 4, 352 + (k % 3), 132 + (k & 1) * 2, k * 4 + 4, 388 + (k % 3), 'W', 'pizza');
  box(60, 0, 328, 92, 0.4, 338, 'D', 'slime'); meal(76, 0, 334, 'The trash', 'a burst bag of leftovers');
  heart(40, 87, 390); find(150, 3, 405, 1, true);
  vent(110, 0, 330, 'The trash'); vent(8, 0, 336, 'The trash');
  Z('The trash', 0, 0, 328, 140, H0, D0);

  // ================= the takeout delivery bag on its side, mouth to the east (away from the door: his light does not fall in it from there) =================
  {
    const c = 'delivery';
    box(160, 0, 326, 202, 0.6, 368, 'W', c); box(160, 21.4, 326, 202, 22, 368, 'W', c);
    box(160.6, 0.6, 326, 202, 21.4, 326.6, 'W', c); box(160.6, 0.6, 367.4, 202, 21.4, 368, 'W', c);
    plate('x', 160, 160.6, 326, 368, 0.6, 21.4, [[340, 352, 0.6, 9.6]], 'W', c);                           // its bottom, now its back, torn
    box(162, 0.6, 350, 180, 5.6, 366, 'S', 'box');                         // a takeout box in it
    box(164, 0.6, 336, 172, 1.2, 342, 'D', 'chips');                       // fries
    meal(168, 0.6, 340, 'In the delivery bag', 'cold fries');
    find(171, 8.6, 358, 2, true);
    hollow('the delivery bag', 'In the delivery bag', [160, 0, 326, 202, 22, 368], [164, 0.6, 328, 184, 5.6, 348], [[174, 0.6, 338], [196, 0.6, 338], [212, 0, 338]], [1, 0]);
    Z('In the delivery bag', 160, 0, 326, 202, 22, 368);
  }

  // ================= the hoodie heap on the floor: in from the west, a hollow in the middle, out to the north =================
  {
    plate('x', 236, 242, 380, 440, 0, 14, [[402, 416, 0, 10]], 'W', 'hoodie');
    plate('z', 380, 386, 242, 290, 0, 14, [[260, 274, 0, 10]], 'W', 'hoodieB');
    box(290, 0, 380, 296, 14, 440, 'W', 'hoodieG'); box(242, 0, 434, 290, 14, 440, 'W', 'hoodieG');
    box(236, 14, 380, 296, 22, 440, 'W', 'hoodie'); box(250, 22, 390, 290, 26, 398, 'W', 'hoodieB');
    box(278, 0, 416, 286, 5, 424, 'W', 'sock');
    find(282, 8, 420, 2, true);
    hollow('the hoodie heap', 'In the hoodie heap', [236, 0, 380, 296, 26, 440], [244, 0, 418, 264, 5, 432], [[254, 0, 425], [254, 0, 409], [226, 0, 409]], [-1, 0]);
    Z('In the hoodie heap', 236, 0, 380, 296, 26, 440);
  }
  find(240, 3, 360, 1, true); find(280, 3, 300, 1, true); find(200, 3, 250, 2, true); find(100, 3, 140, 2, true);
  heart(290, 3, 450);

  // ================= the closet: x 322-420, z 342-460, two hollow walls, its doorway on the west at z 370-420 =================
  plate('x', 308, 310, 328, D0, 0, H0, [[366, 424, 0, 208]], 'S', 'wall');                                 // the west wall's skins
  plate('x', 320, 322, 342, D0, 0, H0, [[366, 424, 0, 208]], 'S', 'wallCloset');
  plate('z', 328, 330, 310, W0, 0, H0, [[360, 368, 0, 10]], 'S', 'wallBed');                              // the north wall's: a mouse hole on the bed side
  box(320, 0, 340, W0, H0, 342, 'S', 'wallCloset');
  box(308, 0, 366, 322, 208, 370, 'W', 'trim'); box(308, 0, 420, 322, 208, 424, 'W', 'trim'); box(308, 204, 370, 322, 208, 420, 'W', 'trim');      // the doorway: jambs and header
  box(310, 208, 366, 320, H0, 424, 'S', 'wallCloset');                     // over it, the hollow is shut
  keep.push([357, 0, 320, 371, 14, 328], [304, 0, 370, 326, 204, 420]);
  vent(364, 0, 335, 'Inside the closet wall'); nest(315, 0, 442, 'Inside the closet wall');      // (the stretch south of the doorway: shut, the cutter's)
  Z('Inside the closet wall', 308, 0, 328, 322, H0, D0); Z('Inside the closet wall', 308, 0, 328, W0, H0, 342);
  // inside: a shelf and a rail along the east side, clothes hung on it, a vacuum, a case of ramen, shoes
  box(372, 190, 342, W0, 193, D0, 'W', 'shelf'); box(388, 172, 342, 390, 174, D0, 'S', 'chrome');
  for (const [z, c] of [[348, 'shirtA'], [362, 'hoodieB'], [378, 'shirtB'], [394, 'hoodie'], [410, 'shirtA'], [426, 'hoodieG'], [442, 'shirtB']]) box(380, 100, z, 398, 170, z + 4, 'W', c);
  box(380, 196, 360, 412, 216, 400, 'W', 'card'); box(384, 193, 420, 416, 205, 450, 'W', 'cardDark');
  nest(400, 193, 410, 'The closet'); find(396, 196, 352, 3); heart(400, 208, 435);
  box(326, 0, 344, 352, 10, 366, 'S', 'vac'); box(334, 10, 350, 342, 100, 358, 'S', 'vac');
  box(356, 0, 346, 384, 18, 366, 'W', 'ramen'); meal(370, 0, 376, 'The closet', 'a split case of ramen');
  for (const [x, z, c] of [[400, 350, 'shoe'], [404, 366, 'shoeB'], [394, 380, 'shoe']]) box(x, 0, z, x + 12, 8, z + 10, 'W', c);
  find(400, 3, 400, 3, true);
  nest(410, 0, 448, 'The closet');
  // the gym bag on the floor, its mouth to the north, a tear low on its east side; a towel in it
  {
    const c = 'gym';
    box(340, 0, 390, 376, 1, 456, 'W', c); box(340, 17, 390, 376, 18, 456, 'W', c);
    box(340, 1, 390, 341, 17, 456, 'W', c); plate('x', 375, 376, 390, 456, 1, 17, [[430, 442, 1, 10]], 'W', c);
    box(341, 1, 455, 375, 17, 456, 'W', c);
    box(342, 1, 400, 352, 6, 420, 'W', 'towel');
    heart(366, 4, 410);
    hollow('the gym bag', 'In the gym bag', [340, 0, 390, 376, 18, 456], [344, 1, 436, 372, 6, 454], [[358, 1, 445], [358, 1, 400], [358, 0, 378]], [0, -1]);
    Z('In the gym bag', 340, 0, 390, 376, 18, 456);
  }
  vent(330, 0, 440, 'The closet'); vent(410, 0, 420, 'The closet');
  Z('The closet', 322, 0, 342, W0, H0, D0);

  // ================= up high: the ceiling light (off), a strip of coloured light round the top of the walls, two prints =================
  box(190, H0 - 6, 210, 230, H0, 250, 'S', 'dome');
  box(0, H0 - 10, 0, W0, H0 - 8, 0.4, 'D', 'led'); box(0, H0 - 10, D0 - 0.4, 308, H0 - 8, D0, 'D', 'led');      // (it stops at the closet)
  box(0, H0 - 10, 0.4, 0.4, H0 - 8, D0 - 0.4, 'D', 'led'); box(W0 - 0.4, H0 - 10, 0.4, W0, H0 - 8, 328, 'D', 'led');
  box(300, 130, 0, 352, 196, 0.3, 'D', 'artA'); box(306, 136, 0.3, 346, 190, 0.5, 'D', 'artB');
  box(W0 - 0.3, 120, 160, W0, 186, 230, 'D', 'artA');

  Z('Inside the walls', -12, 0, -12, 0, H0, D0 + 12); Z('Inside the walls', W0, 0, -12, W0 + 12, H0, D0 + 12);
  Z('Inside the walls', 0, 0, -12, W0, H0, 0); Z('Inside the walls', 0, 0, D0, W0, H0, D0 + 12);
  Z('The den', 0, 0, 0, W0, H0, D0);

  // the plan for the blueprint (js/blueprint.js)
  const plan = { rooms: {
    den: { name: 'The den', box: [0, 0, 0, W0, H0, D0] },
    closet: { name: 'Closet', box: [322, 0, 342, W0, H0, D0] } },
    edge: [-14, -14, W0 + 14, D0 + 14], floors: [{ name: 'The den', cut: 120, lo: -0.5, hi: H0 }] };

  const fr = v => v - Math.floor(v);
  const HT = ((window.LEVELS && window.LEVELS.house && window.LEVELS.house.textures) || []).slice(0, 13);      // (not there when the baker or a test runs this file alone)
  while (HT.length < 13) HT.push({ rep: 32, size: 16, paint: () => 0.7 });
  (window.LEVELS = window.LEVELS || {}).den = {
    name: 'The gamer\'s den',
    // the Hunt's words (js/modes.js)
    where: 'under the bed, behind the desk, in the trash and inside the walls',
    heading: 'THE DEN AT NIGHT', scene: 'A gamer\'s bedroom at night, months since anyone cleaned it.', quiet: 'THE DEN IS QUIET.',
    boxes,
    square: ['wall', 'wallBed', 'wallCloset', 'ceil', 'carpet', 'sheath', 'stud', 'plate', 'night', 'blind', 'led', 'artA', 'artB', 'scrA', 'scrB', 'scrC'].map(k => C[k]),
    sky: [0.02, 0.02, 0.05],
    real: { pats: { 24: 'card', 26: { on: 'fluff' } } },      // the realistic look: js/real.js
    spawn: { x: 200, y: 0, z: 446, yaw: 0 },
    killY: -40,
    floors: [-1, 400],            // one storey
    storeys: ['under the floor', 'the den', 'the ceiling'],
    rooms: [[-12, 0, -12, W0 + 12, H0, D0 + 12]],
    textures: HT.concat([
      { rep: 24, size: 64, paint: (u, v, x, y) => {                                                                                        // 24 cardboard: fine flutes, scuffs
        const c = 0.86 + 0.05 * Math.sin(u * 6.2832 * 24) + 0.1 * (fbm(u, v, 3, 3, 211, 3) - 0.5) + 0.04 * (h2(x, y, 213) - 0.5);
        return [c, c * 0.97, c * 0.9]; } },
      { rep: 40, size: 128, paint: (u, v, x, y) => {                                                                                       // 25 a trash bag: wrinkles and a shine along them
        const w = fbm(u, v, 5, 5, 341, 4), crease = Math.abs(fr(w * 6) - 0.5);
        return 0.55 + 0.35 * PK.ss(0.38, 0.5, crease) + 0.12 * (h2(x, y, 343) - 0.5); } },
      { rep: 16, size: 64, paint: (u, v, x, y) => {                                                                                        // 26 knit: rows of stitches, a little fuzz
        const row = fr(v * 10), st = Math.abs(fr(u * 12 + (Math.floor(v * 10) & 1) * 0.5) - 0.5);
        return 0.78 + 0.14 * (1 - st * 2) * Math.sin(row * Math.PI) + 0.08 * (h2(x, y, 351) - 0.5) + 0.05 * (fbm(u, v, 4, 4, 353, 2) - 0.5); } }
    ]),
    // the night: the three monitors are the room's light; the computer's glow, the fridge's, a strip of coloured light near the
    // ceiling, and the moon through the blinds
    lights: [
      { name: 'moon', type: 'sun', dir: [0.80, -0.45, 0.12], color: [0.10, 0.13, 0.22], windows: [[0.5, 110, 170, 0.5, 214, 290]] },
      { name: 'monA', type: 'point', x: 72, y: 110, z: 40, color: [0.55, 0.70, 1.0], power: 700, r: 3 },
      { name: 'monB', type: 'point', x: 150, y: 110, z: 42, color: [0.60, 1.0, 0.72], power: 900, r: 3 },
      { name: 'monC', type: 'point', x: 228, y: 110, z: 40, color: [1.0, 0.72, 0.52], power: 700, r: 3 },
      { name: 'pc', type: 'point', x: 212, y: 26, z: 30, color: [0.85, 0.40, 1.0], power: 260, r: 1 },
      { name: 'fridge', type: 'point', x: 315, y: 44, z: 64, color: [0.80, 0.92, 1.0], power: 420, r: 2 },
      { name: 'ledW', type: 'point', x: 20, y: 236, z: 230, color: [0.90, 0.25, 0.85], power: 260, r: 1 },
      { name: 'ledE', type: 'point', x: 400, y: 236, z: 230, color: [0.90, 0.25, 0.85], power: 260, r: 1 }
    ],
    skylight: { color: [0.05, 0.07, 0.12], windows: [[0.5, 110, 170, 0.5, 214, 290]] },
    sounds: [
      { name: 'drip', at: [315, 2, 30], every: [6, 14], vol: 0.5 },
      { name: 'shift', at: [60, 40, 400], every: [30, 70] },
      { name: 'creak', along: [[300, 30, 120], [400, 30, 300]], every: [40, 90] }
    ],
    bake: { lm: 5, rays: 32, tight: true },
    pickups, finds, nests, vents, food, warm, zones, huddles, keep, plan, NOISE, C, T, AUTO, CUT,
    // where the big one has its lair (js/prowler.js): one floor, so no ways down or up
    lairs: [{ x: 380, y: 0, z: 150, zone: 'Under the bed' }, { x: 395, y: 0, z: 420, zone: 'The closet' }, { x: 120, y: 0, z: 320, zone: 'The trash' }],
    // the big one here is always the Megaroach (js/prowler.js reads L.stalker), and the Hunt ends with it (js/megaroach.js):
    // from: where it bursts out of the trash when the last nest goes, on the floor in front of the bags
    stalker: 'megaroach',
    // from: where it bursts out; piles: where it calls its roaches out from in a rage (the trash, the hoodie heap, the delivery bag)
    megaroach: { from: { x: 104, y: 0, z: 316 }, piles: [[60, 24, 390], [266, 26, 410], [180, 22, 347], [104, 0, 300]] }
  };
})();
