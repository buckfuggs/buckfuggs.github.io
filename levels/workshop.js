// The Workshop: a Hunt map of one room, a repair workshop in a two-car garage at night, after a 3D plan of a real shop (its sizes
// measured where they were given, the rest estimated from photos). No shop name, no brands, no customers' things: the totes have no
// labels. The wolf spider (js/prowler.js's Mother) lives here.
// Units are centimetres; x runs from the house-door wall (west) to the east wall, z from the back wall (the fridge and the desk) to the
// garage door, y up. You are 6 tall. The plan's feet are x 30.48.
//
//          x 0  79   87   175 189  273 290          442 451 488   554   620  668
//    z   0  \door|[tool board]|FRIDGE|  [   DESK   ] |A |  B  |  C  | D |      the parts bays: planks at 110 to 234, over the bench;
//             \  | (drills)   |      |  TV over it   |       bays        |      the corner bay D turns down the east wall: E, F, G
//       79 +--+---------------+      |               |   +--------------+  E |
//          | W |cedar    [cable drawers 424-463]     |   |              |    |
//          | A |chest  toolbox                       |   |   BENCH      |  F |      the bench: x 475-615, z 73-213, its top at 91, the
//      198 | L |                                     |   | (tote under) |  G |      scope on the riser at its back
//          | L |                                     |   +--------------+    |216
//      218 |   +--+-----+                                  +------+    printer|      the cart: x 515-605, z 226-287
//          | reed |PIANO| (keys face east)                 | CART |    shelf  |
//          |organ | on its dolly, the                      +------+    weekly |
//      364 |      | e-piano on top                                     totes  |400
//      395 +--+---+                                                    instr- |
//          |  | laundry door (on a step)                               ument  |
//      489 +--+                                                        shelves|
//          | chem   console organ                                             |583
//          | corner (grand action on top)  bucket                             |
//      606 +-------+                                                +-------+
//          | built-in shelves       GARAGE DOOR (x 73-594)         built-ins  |
//      648 +--------+==================================================+------+
//
// Walls: drywall skins 2 thick (the cutter's, fast) on studs every 40 (wood, slow), a 10 cm cavity behind the back, west and east walls,
//   the studs notched 11 up so the cavity is a corridor along the foot of the wall. The house door stands in a corner wall at 45 degrees
//   (a solid block with a sloping face: `planes`). The garage door is metal (no cutting), its seal torn in two places.
// Ways that need no cutter: the mouse holes (back wall under the desk, west wall by the chemical corner, east wall under the printer
//   shelf and under the instrument shelves) and the outlets without covers (back wall under the bench, west wall by the piano, east wall under bay E); under the two doors and
//   the garage door's seal bugs come in.
// Up: the bench's wooden legs, the shop rag hung over its edge; the tool board and the wood board (slotted panels: the gloves); the
//   cedar chest, the piano's legs and case, the organs, the built-in shelves' sides (wood); boxes stacked up to the desk; a board
//   leaning up to the printer shelf; totes on the bays' planks, a step up each.
// Six hollow things (L.huddles): the cedar chest (its front broken at the bottom), the red toolbox (its bottom drawer gone), a big
//   tote on its side under the bench, a shipping box on its side under the desk, the console organ (its kick panel off), a bucket on
//   its side in the chemical corner.
// After changing boxes or lights:  node bake.js workshop        Checks:  node tools/test-workshop.js
(function () {
  'use strict';
  const W0 = 668, D0 = 648, H0 = 278;           // the room inside its walls (the plan's 21.9 by 21.2 ft, 9 ft 1 1/2 in high)
  const T = { plain: 0, tiles: 1, wood: 2, walltiles: 3, glow: 4, glass: 5, metal: 6, plaster: 7, counter: 8, weave: 9,
    carpet: 11, planks: 12, brick: 13, pink: 14, dirt: 15, boards: 16, block: 17, popcorn: 18, timber: 19, beam: 20, ladder: 21, mosaic: 22, lino: 23,
    card: 24, concrete: 25, peg: 26 };
  const C = {}, AUTO = {}, CUT = {}, NOISE = {};
  const paint = (name, rgb, pat, cut, noise) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; if (noise) NOISE[name] = noise; };
  paint('wall', [0.90, 0.87, 0.80], T.plaster, 1); paint('ceil', [0.84, 0.84, 0.82], T.plaster); paint('floor', [0.62, 0.61, 0.58], T.concrete);
  paint('sheath', [0.46, 0.37, 0.26], T.boards); paint('stud', [0.74, 0.60, 0.40], T.timber, 2); paint('plate', [0.68, 0.54, 0.36], T.beam, 2);
  paint('door', [0.92, 0.91, 0.88], T.wood, 2); paint('knob', [0.72, 0.70, 0.62], T.metal); paint('doorGlow', [1.0, 0.80, 0.52], T.glow); paint('step', [0.66, 0.66, 0.63], T.concrete);
  paint('gdoor', [0.66, 0.68, 0.70], T.metal); paint('gline', [0.48, 0.50, 0.52], T.plain); paint('night', [0.14, 0.18, 0.30], T.glow); paint('dark', [0.04, 0.04, 0.05], T.plain);
  paint('rail', [0.55, 0.56, 0.58], T.metal); paint('opener', [0.86, 0.86, 0.84], T.plain); paint('led', [1.0, 0.25, 0.15], T.glow); paint('tube', [0.92, 0.92, 0.90], T.plain);
  paint('fridge', [0.11, 0.11, 0.12], T.metal); paint('coil', [0.20, 0.20, 0.21], T.metal); paint('shelf', [0.65, 0.49, 0.31], T.wood, 2); paint('bracket', [0.30, 0.31, 0.32], T.metal);
  paint('tote', [0.12, 0.12, 0.14], T.plain, 0, 'clank'); paint('lid', [0.94, 0.77, 0.10], T.plain, 0, 'clank'); paint('tapeB', [0.24, 0.50, 0.84], T.plain); paint('tapeP', [0.61, 0.44, 0.84], T.plain); paint('tapeG', [0.18, 0.62, 0.42], T.plain);
  paint('canR', [0.75, 0.22, 0.17], T.metal, 0, 'clank'); paint('canG', [0.54, 0.56, 0.58], T.metal, 0, 'clank'); paint('canB', [0.18, 0.37, 0.70], T.metal, 0, 'clank'); paint('canY', [0.95, 0.78, 0.06], T.metal, 0, 'clank');
  paint('card', [0.78, 0.61, 0.42], T.card, 1, 'crinkle'); paint('cardDark', [0.68, 0.52, 0.34], T.card, 1, 'crinkle'); paint('tape', [0.84, 0.78, 0.62], T.plain); paint('mailer', [0.88, 0.84, 0.74], T.card, 1, 'crinkle');
  paint('desk', [0.95, 0.95, 0.94], T.plain); paint('deskLeg', [0.84, 0.84, 0.84], T.metal); paint('tv', [0.07, 0.07, 0.08], T.metal); paint('railWood', [0.71, 0.54, 0.35], T.wood, 2);
  paint('cblA', [0.17, 0.42, 0.69], T.plain); paint('cblB', [0.83, 0.33, 0.17], T.plain); paint('cblC', [0.18, 0.62, 0.42], T.plain); paint('cblD', [0.13, 0.13, 0.13], T.plain); paint('cblE', [0.79, 0.64, 0.15], T.plain);
  paint('laptop', [0.16, 0.18, 0.20], T.metal); paint('screen', [0.30, 0.42, 0.62], T.glow); paint('keys', [0.10, 0.10, 0.11], T.metal); paint('cable', [0.08, 0.08, 0.09], T.plain); paint('strip', [0.86, 0.86, 0.84], T.plain);
  paint('drawers', [0.85, 0.86, 0.86], T.plain, 0, 'rattle'); paint('drawerLine', [0.60, 0.63, 0.63], T.plain);
  paint('pipe', [0.17, 0.17, 0.17], T.metal); paint('plank', [0.85, 0.73, 0.54], T.wood, 2); paint('tin', [0.79, 0.66, 0.36], T.metal, 0, 'clank'); paint('kit', [0.78, 0.86, 0.92], T.glass, 0, 'rattle');
  paint('roll', [0.85, 0.56, 0.69], T.weave, 1); paint('white', [0.90, 0.87, 0.82], T.card, 1, 'crinkle'); paint('black', [0.09, 0.09, 0.09], T.metal); paint('bottleW', [0.96, 0.95, 0.91], T.plain, 0, 'rattle'); paint('bottleG', [0.18, 0.49, 0.31], T.plain, 0, 'rattle');
  paint('bench', [0.89, 0.78, 0.61], T.counter, 2); paint('benchLeg', [0.30, 0.22, 0.15], T.timber, 2); paint('hutch', [0.79, 0.68, 0.50], T.wood, 2);
  paint('scope', [0.55, 0.58, 0.59], T.metal); paint('scopeScr', [0.17, 0.55, 0.80], T.glow); paint('psu', [0.17, 0.35, 0.66], T.metal); paint('vise', [0.18, 0.31, 0.54], T.metal); paint('viseBoard', [0.69, 0.54, 0.35], T.wood, 2);
  paint('lamp', [0.82, 0.83, 0.84], T.metal); paint('lampGlow', [1.0, 0.94, 0.80], T.glow); paint('iron', [0.25, 0.25, 0.26], T.metal); paint('rag', [0.70, 0.15, 0.13], T.weave, 1); paint('mat', [0.30, 0.29, 0.27], T.weave);
  paint('cart', [0.13, 0.14, 0.14], T.metal, 0, 'clank'); paint('wheel', [0.07, 0.07, 0.07], T.plain); paint('binR', [0.85, 0.29, 0.24], T.plain); paint('binY', [0.94, 0.77, 0.10], T.plain); paint('binB', [0.18, 0.50, 0.82], T.plain); paint('binW', [0.91, 0.91, 0.91], T.plain); paint('binG', [0.23, 0.62, 0.36], T.plain);
  paint('peg', [0.62, 0.65, 0.67], T.peg); paint('tool', [0.27, 0.27, 0.27], T.metal); paint('drill', [0.95, 0.71, 0.0], T.plain); paint('pink', [0.88, 0.36, 0.54], T.plain); paint('glasses', [0.95, 0.95, 0.95], T.plain);
  paint('cedar', [0.60, 0.35, 0.20], T.wood, 2); paint('cedarLid', [0.69, 0.42, 0.24], T.wood, 2); paint('saw', [0.20, 0.36, 0.62], T.metal); paint('blade', [0.74, 0.75, 0.78], T.metal); paint('brass', [0.79, 0.64, 0.29], T.metal);
  paint('toolbox', [0.78, 0.18, 0.15], T.metal, 0, 'clank'); paint('chrome', [0.72, 0.74, 0.76], T.metal); paint('jump', [0.95, 0.71, 0.0], T.plain); paint('vac', [0.86, 0.68, 0.10], T.plain, 0, 'clank'); paint('hose', [0.15, 0.15, 0.16], T.plain);
  paint('lumber', [0.90, 0.78, 0.59], T.timber, 2); paint('board', [0.82, 0.70, 0.52], T.timber);
  paint('organ', [0.35, 0.23, 0.13], T.wood, 2); paint('piano', [0.17, 0.11, 0.09], T.wood, 2); paint('ivory', [0.95, 0.93, 0.86], T.plain); paint('ebony', [0.07, 0.06, 0.06], T.plain);
  paint('epiano', [0.54, 0.42, 0.29], T.wood, 2); paint('epianoTop', [0.43, 0.32, 0.22], T.wood, 2); paint('blanket', [0.34, 0.41, 0.54], T.weave, 1); paint('ply', [0.82, 0.71, 0.55], T.wood, 2);
  paint('dolly', [0.23, 0.24, 0.25], T.metal); paint('treadle', [0.20, 0.17, 0.14], T.weave);
  paint('console', [0.42, 0.27, 0.15], T.wood, 2); paint('hardboard', [0.36, 0.30, 0.24], T.plain, 1); paint('felt', [0.60, 0.55, 0.44], T.weave); paint('action', [0.66, 0.54, 0.36], T.wood, 2);
  paint('built', [0.61, 0.48, 0.32], T.wood, 2); paint('builtShelf', [0.69, 0.54, 0.37], T.wood, 2); paint('jug', [0.94, 0.94, 0.90], T.plain, 0, 'rattle'); paint('jugB', [0.23, 0.47, 0.76], T.plain, 0, 'rattle');
  paint('bucket', [0.93, 0.48, 0.12], T.plain); paint('slime', [0.30, 0.24, 0.10], T.plain);
  paint('printer', [0.14, 0.15, 0.15], T.metal); paint('pglass', [0.61, 0.78, 0.85], T.glass); paint('pglow', [0.94, 0.44, 0.13], T.glow); paint('pled', [0.95, 0.95, 0.90], T.glow);
  paint('spoolO', [0.94, 0.48, 0.07], T.plain); paint('spoolG', [0.18, 0.62, 0.28], T.plain); paint('spoolY', [0.95, 0.78, 0.06], T.plain); paint('spoolR', [0.82, 0.19, 0.19], T.plain);
  paint('synth', [0.11, 0.11, 0.11], T.metal); paint('synthKeys', [0.96, 0.95, 0.90], T.plain); paint('tag', [1.0, 0.55, 0.10], T.plain);
  paint('crumbs', [0.85, 0.62, 0.25], T.plain); paint('wrapper', [0.84, 0.22, 0.20], T.plain); paint('donut', [0.80, 0.56, 0.28], T.weave); paint('paperPlate', [0.95, 0.95, 0.92], T.plain); paint('mug', [0.24, 0.40, 0.58], T.plain, 0, 'rattle');
  paint('crackers', [0.98, 0.62, 0.10], T.plain); paint('chips', [0.95, 0.70, 0.12], T.plain, 1, 'crinkle'); paint('crust', [0.80, 0.60, 0.34], T.weave);

  const boxes = [];
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => { const b = { x0, y0, z0, x1, y1, z1, mat, color: C[color], pat: pat || AUTO[color] || 0, cut: CUT[color] || 0 }; boxes.push(b); return b; };
  // a round thing standing up: a plus of three boxes, none overlapping, r its radius (the arms reach in to 0.6 r)
  const round = (cx, cz, r, y0, y1, mat, color) => { const a = r * 0.6; box(cx - r, y0, cz - a, cx + r, y1, cz + a, mat, color); box(cx - a, y0, cz + a, cx + a, y1, cz + r, mat, color); box(cx - a, y0, cz - r, cx + a, y1, cz - a, mat, color); };
  // a round thing lying along x from x0 to x1, its middle at (cy, cz); and along z
  const lyingX = (x0, x1, cy, cz, r, mat, color) => { const a = r * 0.6; box(x0, cy - a, cz - r, x1, cy + a, cz + r, mat, color); box(x0, cy + a, cz - a, x1, cy + r, cz + a, mat, color); box(x0, cy - r, cz - a, x1, cy - a, cz + a, mat, color); };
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
  // a tote standing up: its middle (cx, cz), its floor y, along 'x' or 'z' (its long side), small or not, its lid on or not, a strip of tape
  function tote(cx, y, cz, along, small, lid, tape) {
    const w = small ? 20 : 30, h = small ? 13 : 15, d = small ? 14 : 21, ww = along === 'x' ? w : d, dd = along === 'x' ? d : w;
    box(cx - ww / 2, y, cz - dd / 2, cx + ww / 2, y + h, cz + dd / 2, 'S', 'tote');
    if (lid) box(cx - ww / 2, y + h, cz - dd / 2, cx + ww / 2, y + h + 2, cz + dd / 2, 'S', 'lid');
    if (tape && along === 'x') box(cx - 6, y + 5, cz + dd / 2, cx + 6, y + 8, cz + dd / 2 + 0.3, 'D', tape);
    if (tape && along === 'z') box(cx - ww / 2 - 0.3, y + 5, cz - 6, cx - ww / 2, y + 8, cz + 6, 'D', tape);
    return y + h + (lid ? 2 : 0);
  }

  // ---- what the Hunt and the other parts read, filled in as the room is built ----
  const keep = [], vents = [], nests = [], pickups = [], finds = [], food = [], warm = [], huddles = [], zones = [];
  const Z = (name, x0, y0, z0, x1, y1, z1) => zones.push({ name, x0, y0, z0, x1, y1, z1 });
  const vent = (x, y, z, zone) => vents.push({ x, y, z, zone });
  const nest = (x, y, z, zone) => nests.push({ x, y, z, zone });
  const heart = (x, y, z) => pickups.push({ kind: 'health', x, y, z });
  const find = (x, y, z, tier, foot) => finds.push(foot ? { x, y, z, tier, foot: true } : { x, y, z, tier });
  const meal = (x, y, z, zone, what) => food.push({ x, y, z, zone, what });
  const hollow = (what, zone, thing, pocket, way, out) => huddles.push({ what, zone, thing, pocket, way, out });
  const holes = { mouseholes: [], outlets: [] };
  const mark = (kind, b) => holes[kind].push({ box: b });

  // ================= the shell: the slab, the ceiling, three hollow walls and the garage door wall =================
  box(-14, -10, -14, W0 + 14, 0, D0 + 14, 'S', 'floor');
  box(-14, H0, -14, W0 + 14, H0 + 10, D0 + 14, 'S', 'ceil');
  box(-14, 0, -14, W0 + 14, H0, -12, 'S', 'sheath'); box(-14, 0, -12, -12, H0, D0 + 14, 'S', 'sheath'); box(W0 + 12, 0, -12, W0 + 14, H0, D0 + 14, 'S', 'sheath');
  // the house door's corner: a wall at 45 degrees across the corner, x + z = 79, solid behind its face (the cavities stop at it)
  { const s = Math.SQRT1_2, b = box(-12, 0, -12, 79, H0, 79, 'S', 'wall'); b.cut = 0; b.planes = [[s, 0, s, 79 * s]]; }
  // the skins and their openings: mouse holes (8 wide, 10 high) at the floor, outlets with their covers gone (8 wide, 9 high)
  plate('z', -2, 0, 79, W0, 0, H0, [[400, 408, 0, 10], [470, 478, 30, 39]], 'S', 'wall');             // back: a mouse hole under the desk, an outlet under the bench
  plate('x', -2, 0, 79, D0, 0, H0, [[205, 213, 30, 39], [560, 568, 0, 10]], 'S', 'wall');                  // west: an outlet by the piano, a mouse hole behind the organ
  plate('x', W0, W0 + 2, -2, D0, 0, H0, [[140, 148, 30, 39], [300, 308, 0, 10], [590, 598, 0, 10]], 'S', 'wall');      // east: an outlet under bay E, mouse holes under the printer shelf and the instrument shelves
  mark('mouseholes', [400, 0, -2, 408, 10, 0]); mark('outlets', [470, 30, -2, 478, 39, 0]); mark('outlets', [-2, 30, 205, 0, 39, 213]);
  mark('mouseholes', [-2, 0, 560, 0, 10, 568]); mark('outlets', [W0, 30, 140, W0 + 2, 39, 148]); mark('mouseholes', [W0, 0, 300, W0 + 2, 10, 308]); mark('mouseholes', [W0, 0, 590, W0 + 2, 10, 598]);
  // the studs (every 40, notched 11 up), the top plates
  for (let g = 120; g < W0; g += 40) box(g - 2, 11, -12, g + 2, H0 - 4, -2, 'W', 'stud');
  for (let g = 120; g < D0; g += 40) { box(-12, 11, g - 2, -2, H0 - 4, g + 2, 'W', 'stud'); box(W0 + 2, 11, g - 2, W0 + 12, H0 - 4, g + 2, 'W', 'stud'); }
  for (let g = 40; g < 120; g += 40) box(W0 + 2, 11, g - 2, W0 + 12, H0 - 4, g + 2, 'W', 'stud');
  box(79, H0 - 4, -12, W0 + 12, H0, -2, 'W', 'plate'); box(-12, H0 - 4, 79, -2, H0, D0, 'W', 'plate'); box(W0 + 2, H0 - 4, -2, W0 + 12, H0, D0, 'W', 'plate');
  // one bay of the east wall shut at both ends (blocking in the notches): something has nested in it, the cutter's
  box(W0 + 2, 0, 438, W0 + 12, 11, 442, 'W', 'stud'); box(W0 + 2, 0, 478, W0 + 12, 11, 482, 'W', 'stud');
  nest(W0 + 7, 0, 460, 'Inside the east wall');
  Z('Inside the east wall', W0 + 2, 0, 442, W0 + 12, H0, 478);
  // the ends of the cavities, where they meet the garage door wall: shut
  box(-12, 0, D0, -2, H0, D0 + 2, 'S', 'sheath'); box(W0 + 2, 0, D0, W0 + 12, H0, D0 + 2, 'S', 'sheath');
  // in front of each opening: room to come and go, and a place bugs come out of
  keep.push([397, 0, 0, 411, 14, 18], [467, 26, 0, 481, 43, 18], [0, 26, 202, 18, 43, 216], [0, 0, 557, 6, 14, 571], [W0 - 18, 26, 137, W0, 43, 151], [W0 - 18, 0, 297, W0, 14, 311], [W0 - 18, 0, 587, W0, 14, 601]);
  vent(404, 0, 9, 'Under the desk'); vent(474, 0, 9, 'Under the bench'); vent(9, 0, 209, 'The workshop'); vent(4, 0, 564, 'Behind the organ');
  vent(W0 - 9, 0, 144, 'The workshop'); vent(W0 - 9, 0, 304, 'Under the printer shelf'); vent(W0 - 9, 0, 594, 'The instrument shelves');
  // inside the walls: a few spots bugs come out of, two nests
  vent(200, 0, -7, 'Inside the walls'); vent(560, 0, -7, 'Inside the walls'); vent(-7, 0, 300, 'Inside the walls'); vent(-7, 0, 520, 'Inside the walls'); vent(W0 + 7, 0, 220, 'Inside the walls'); vent(W0 + 7, 0, 560, 'Inside the walls');
  nest(300, 0, -7, 'Inside the walls'); nest(-7, 0, 420, 'Inside the walls');
  find(W0 + 7, 3, 380, 3, true);
  Z('Inside the walls', -12, 0, 79, 0, H0, D0); Z('Inside the walls', 79, 0, -12, W0 + 12, H0, 0); Z('Inside the walls', W0, 0, 0, W0 + 12, H0, D0);

  // the garage door wall: the skin either side of the door and over it, solid behind; the door, x 73-594, 229 high, its seal torn twice
  plate('z', D0, D0 + 2, -2, W0 + 2, 0, H0, [[73, 594, 0, 229]], 'S', 'wall');
  box(-12, 0, D0 + 2, 73, H0, D0 + 12, 'S', 'sheath'); box(594, 0, D0 + 2, W0 + 12, H0, D0 + 12, 'S', 'sheath'); box(73, 229, D0 + 2, 594, H0, D0 + 12, 'S', 'sheath');
  plate('z', D0 - 1, D0 + 2, 73, 594, 0, 229, [[200, 212, 0, 5], [440, 452, 0, 5]], 'S', 'gdoor');
  box(73, 0, D0 + 2, 594, 229, D0 + 12, 'S', 'dark');                       // the night outside it
  for (const y of [57, 114, 171]) box(73, y - 1, D0 - 1.3, 594, y + 1, D0 - 1, 'D', 'gline');      // where its sections meet
  for (const x of [100, 220, 340, 460]) box(x, 188, D0 - 1.4, x + 104, 210, D0 - 1, 'D', 'night');  // its row of windows: a streetlight
  vent(206, 0, D0 - 7, 'The garage door'); vent(446, 0, D0 - 7, 'The garage door');
  keep.push([200, 0, D0 - 16, 212, 5, D0 + 2], [440, 0, D0 - 16, 452, 5, D0 + 2]);
  // its tracks up under the ceiling, and the opener hung in the middle; two shop lights (off)
  for (const x of [76, 587]) { box(x, 226, 360, x + 4, 232, D0 - 1.4, 'S', 'rail'); box(x, 0, D0 - 5, x + 4, 226, D0 - 1.4, 'S', 'rail'); }
  box(331, 252, 320, 335, 256, D0 - 1.4, 'S', 'rail');
  box(313, 238, 280, 353, 256, 320, 'S', 'opener'); box(331, 256, 296, 335, H0, 300, 'S', 'rail'); box(353, 244, 296, 353.4, 247, 299, 'D', 'led');
  find(320, 259, 305, 3);
  box(200, H0 - 8, 200, 444, H0, 214, 'S', 'tube'); box(200, H0 - 8, 430, 444, H0, 444, 'S', 'tube');
  Z('The garage door', 73, 0, 590, 594, H0, D0);

  // ================= the house door in the corner wall, and the start in front of it =================
  { const s = Math.SQRT1_2, b = box(11.7, 0.8, 11.7, 70.3, 204, 70.3, 'W', 'door'); b.planes = [[s, 0, s, 82 * s], [-s, 0, -s, -79 * s]]; }
  { const s = Math.SQRT1_2, b = box(11.7, 0, 11.7, 70.3, 0.8, 70.3, 'D', 'doorGlow'); b.planes = [[s, 0, s, 81 * s], [-s, 0, -s, -79 * s]]; }
  box(58, 98, 25, 61, 101, 28, 'S', 'knob');
  vent(48, 0, 48, 'By the house door');
  keep.push([84, 0, 84, 116, 12, 116]);                                      // where the game starts

  // ================= the back wall: the tool board, the fridge and its shelves, the desk and the TV =================
  // the tool board: a slotted panel standing off the wall (the gloves hold it), tools hung on it, a shelf over it, the drills under one
  box(87, 104, 0, 175, 189, 1.8, 'W', 'peg');
  for (const [x, y0, y1] of [[96, 150, 178], [114, 126, 152], [132, 156, 184], [150, 135, 160], [166, 146, 174]]) box(x, y0, 1.8, x + 4, y1, 4.8, 'S', 'tool');
  box(100, 106, 1.8, 160, 112, 4.2, 'S', 'tool');
  box(87, 195, 0, 175, 197, 27, 'W', 'shelf'); round(100, 12, 4.2, 197, 227, 'S', 'canR');
  box(99, 61, 0, 166, 63, 24, 'W', 'shelf');
  for (const x of [105, 123, 142]) box(x, 40, 6, x + 9, 61, 17, 'S', 'drill');
  find(150, 66, 14, 2); heart(160, 200, 14);
  Z('The tool board', 79, 0, 0, 189, H0, 60);
  // the fridge, its coil behind it (warm), a gap to the wall to get round behind it
  box(189, 0, 14, 273, 177, 95, 'S', 'fridge'); box(196, 6, 13.6, 266, 40, 14, 'D', 'coil');
  nest(231, 0, 7, 'Behind the fridge'); vent(200, 0, 8, 'Behind the fridge');
  warm.push({ x: 250, y: 0, z: 8, zone: 'Behind the fridge', what: 'the fridge\'s coil' });
  Z('Behind the fridge', 189, 0, 0, 273, 177, 14);
  box(196, 177, 30, 226, 189, 50, 'W', 'chips'); meal(240, 177, 60, 'On the fridge', 'a bag of chips left open');
  heart(255, 180, 80); find(205, 180, 75, 3);
  Z('On the fridge', 189, 177, 14, 273, 197, 95);
  // three shelves over it: solvents, guitar strings and cauls, eight small totes
  for (const y of [197, 226, 253]) box(189, y, 0, 273, y + 2.5, 30, 'W', 'shelf');
  for (const [x, c] of [[196, 'canR'], [221, 'canG'], [246, 'canB']]) box(x, 199.5, 9, x + 17, 223.5, 20, 'S', c);
  box(204, 228.5, 9, 219, 236, 21, 'S', 'canR'); box(224, 228.5, 9, 239, 234.5, 21, 'S', 'canB');
  box(244, 228.5, 4, 268, 232, 25, 'W', 'ply'); box(245, 232, 6, 267, 235.5, 23, 'W', 'ply');
  for (const z of [8, 23]) for (const x of [210, 231, 252]) tote(x, 255.5, z, 'x', true, true);
  nest(197, 228.5, 15, 'Over the fridge');
  Z('Over the fridge', 189, 197, 0, 273, H0, 30);
  // the desk: a white folding table, x 290-442, its top at 77; the TV on the wall over it, the cable rail under the TV
  box(290, 73, 0, 442, 77, 73, 'S', 'desk');
  for (const x of [293, 436]) for (const z of [3, 66]) box(x, 0, z, x + 4, 73, z + 4, 'S', 'deskLeg');
  box(302, 149, 0, 436, 229, 4, 'S', 'tv');
  box(311, 126, 0, 424, 132, 5, 'W', 'railWood');
  [['cblA', 319], ['cblB', 335], ['cblC', 351], ['cblD', 367], ['cblE', 383], ['cblA', 399], ['cblD', 415]].forEach(([c, x]) => { box(x - 1, 112, 5, x + 1, 126, 7, 'S', c); box(x - 5, 108, 4, x + 5, 112, 8, 'S', c); });
  // on it: the laptop left on, a mouse, a mug, a granola bar's wrapper and its crumbs
  box(344, 77, 24, 381, 78, 52, 'S', 'laptop'); box(344, 78, 22, 381, 103, 23.5, 'S', 'laptop'); box(346, 80, 23.5, 379, 101, 23.8, 'D', 'screen');
  box(390, 77, 36, 396, 79, 46, 'S', 'keys');
  round(310, 30, 4.2, 77, 87, 'S', 'mug');
  box(408, 77, 44, 422, 77.3, 52, 'D', 'wrapper'); box(402, 77, 52, 412, 77.2, 60, 'D', 'crumbs');
  meal(410, 77, 56, 'On the desk', 'granola bar crumbs');
  warm.push({ x: 362, y: 77, z: 60, zone: 'On the desk', what: 'the laptop' });
  heart(328, 80, 55); find(430, 80, 20, 2);
  vent(300, 77, 10, 'On the desk');
  Z('On the desk', 290, 77, 0, 442, 149, 73);
  // boxes stacked by it: a carton of mailers, and on it a box of bubble wrap, a step to the desk
  box(380, 0, 76, 420, 45, 116, 'W', 'mailer'); box(384, 45, 80, 414, 70, 110, 'W', 'card');
  box(392, 70, 95, 404, 70.3, 97, 'D', 'tape');
  // under it: the power strip, cables, the shipping box on its side
  box(298, 0, 3, 334, 3.5, 9, 'S', 'strip'); box(300, 3.5, 4, 302, 4, 6, 'D', 'led');
  box(334, 0, 5, 396, 1.2, 6.2, 'W', 'cable'); box(318, 3.5, 0.2, 319.2, 73, 1.4, 'D', 'cable');
  {
    const c = 'card';                                                       // its open end to the room (south), torn at the back
    box(330, 0, 12, 390, 1, 58, 'W', c); box(330, 39, 12, 390, 40, 58, 'W', c);
    box(330, 1, 12, 331, 39, 58, 'W', c); box(389, 1, 12, 390, 39, 58, 'W', c);
    plate('z', 12, 13, 331, 389, 1, 39, [[364, 376, 1, 10]], 'W', c);
    box(331, 0, 58, 350, 0.6, 76, 'W', 'cardDark'); box(370, 0, 58, 389, 0.6, 76, 'W', 'cardDark');      // its flaps, flat on the floor
    box(333, 1, 40, 345, 6, 56, 'W', 'mailer');
    find(339, 9, 48, 2, true);
    hollow('the shipping box', 'In the shipping box', [330, 0, 12, 390, 40, 58], [352, 1, 14, 386, 6, 32], [[360, 1, 23], [360, 1, 50], [360, 0, 82]], [0, 1]);
    Z('In the shipping box', 330, 0, 12, 390, 40, 58);
  }
  find(310, 3, 50, 1, true);
  Z('Under the desk', 290, 0, 0, 442, 73, 73);
  // the cable drawers: two plastic three-drawer chests beside the bench, stacked, their drawers to the west
  box(424, 0, 79, 463, 104, 131, 'S', 'drawers');
  for (const y of [34, 69]) box(423.6, y - 1, 81, 424, y + 1, 129, 'D', 'drawerLine');
  for (const y of [17, 52, 87]) box(423, y, 99, 424, y + 3, 111, 'S', 'drawerLine');
  find(443, 107, 105, 3);
  Z('The cable drawers', 424, 0, 79, 463, 130, 131);

  // ================= the parts bays: pipe uprights, planks at 110, 141, 172, 203 and 234; A-C over the bench, D in the corner, E-G =================
  const ROW = [234, 203, 172, 141, 110];                                    // rows 1 (top) to 5
  for (const y of ROW) { box(451, y, 0, 620, y + 2, 29, 'W', 'plank'); box(620, y, 0, 668, y + 2, 48, 'W', 'plank'); box(639, y, 48, 668, y + 2, 216, 'W', 'plank'); }
  // the pipes: in lengths between the planks, which they hold up
  const post = (x, z) => { let y0 = 0; for (const y of ROW.concat([]).reverse()) { box(x - 1.8, y0, z - 1.8, x + 1.8, y, z + 1.8, 'S', 'pipe'); y0 = y + 2; } box(x - 1.8, y0, z - 1.8, x + 1.8, H0, z + 1.8, 'S', 'pipe'); };
  for (const x of [451, 488, 554, 620]) post(x, 27);
  post(620, 46); for (const z of [114, 180, 214]) post(639, z);
  // A: small grabs (tins of business cards and tags, labels)
  for (const y of [203, 110]) { round(463, 14, 5.5, y + 2, y + 6, 'S', 'tin'); round(463, 14, 5.5, y + 6, y + 10, 'S', 'tin'); round(477, 14, 4.6, y + 2, y + 6, 'S', 'canG'); }
  box(456, 174, 6, 471, 185, 21, 'W', 'white'); box(473, 174, 6, 484, 183, 20, 'S', 'canR');
  round(466, 14, 4.8, 143, 149, 'S', 'bottleW'); box(475, 143, 9, 483, 151, 18, 'S', 'binB');
  // B: the daily totes, two to a row, two high on the top row
  for (const y of [203, 172, 141, 110]) { tote(506, y + 2, 14.5, 'x', false, true, 'tapeB'); tote(537, y + 2, 14.5, 'x', false, true, 'tapeB'); }
  for (const x of [506, 537]) { const t = tote(x, 236, 14.5, 'x', false, true, 'tapeB'); tote(x, t, 14.5, 'x', false, true, 'tapeB'); }
  // C: small totes on rows 2 and 3, shipping boxes and a roll of bubble wrap below
  for (const y of [203, 172]) for (const x of [566, 587, 608]) tote(x, y + 2, 14.5, 'x', true, true, 'tapeP');
  box(557, 143, 5, 584, 158, 26, 'W', 'card'); box(587, 143, 5, 614, 154, 26, 'W', 'cardDark'); box(589, 154, 7, 612, 161, 24, 'W', 'card');
  lyingX(564, 579, 119, 14.5, 7, 'W', 'roll'); box(586, 112, 5, 617, 121, 26, 'W', 'white'); box(586, 121, 5, 617, 129, 26, 'W', 'white');
  // D: the clear kit cases, stacked
  for (const y of [203, 172, 141, 110]) for (let i = 0; i < 4; i++) { box(625, y + 2 + i * 5, 4, 649, y + 6.6 + i * 5, 21, 'S', 'kit'); box(643, y + 2 + i * 5, 26, 660, y + 6.6 + i * 5, 44, 'S', 'kit'); }
  // E: a tote for each parked project, and on the bottom row the tagged boxes of things waiting
  for (const y of [203, 172, 141]) for (const z of [64.5, 97.5]) tote(652.5, y + 2, z, 'z', false, true, 'tapeG');
  box(643, 112, 52, 667, 129, 80, 'W', 'card'); box(643, 112, 84, 667, 124, 108, 'W', 'cardDark'); box(642.6, 119, 72, 643, 124, 78, 'D', 'tag');
  // F: instrument parts in boxes, two cans of oil, a black mixer
  round(653, 128, 7.8, 143, 158, 'S', 'canY'); round(653, 146, 7.8, 143, 158, 'S', 'canY'); box(643, 143, 158, 667, 155, 176, 'W', 'card');
  box(643, 112, 119, 667, 126, 146, 'W', 'card'); box(643, 112, 149, 667, 124, 174, 'W', 'cardDark');
  box(644, 174, 117, 665, 196, 131, 'S', 'black'); box(644, 174, 134, 667, 189, 163, 'S', 'black'); box(643.6, 183, 137, 644, 187, 160, 'D', 'led'); box(644, 174, 165, 665, 196, 178, 'S', 'black');
  box(643, 205, 120, 667, 220, 146, 'W', 'card'); box(643, 205, 150, 667, 217, 176, 'W', 'cardDark');
  // G: the glues, oils and cleaners
  for (const y of [203, 172, 141, 110]) { round(653, 189, 3, y + 2, y + 14, 'S', y === 203 ? 'canB' : y === 172 ? 'canR' : y === 141 ? 'bottleW' : 'canY'); round(653, 198, 3.6, y + 2, y + 12, 'S', 'bottleW'); round(653, 207, 2.7, y + 2, y + 10, 'S', 'bottleG'); }
  // the top row: big boxes up to the ceiling; one of them sealed with something nested in it (the cutter)
  box(587, 236, 2, 614, 263, 28, 'W', 'card'); box(622, 236, 2, 655, 270, 34, 'W', 'cardDark');
  box(643, 236, 52, 667, 266, 101, 'W', 'card'); box(643, 236, 119, 667, 271, 174, 'W', 'cardDark'); box(643, 236, 182, 667, 266, 212, 'W', 'card');
  box(557, 236, 2, 586, 237, 25, 'W', 'cardDark'); box(557, 271, 2, 586, 272, 25, 'W', 'cardDark');
  box(557, 237, 2, 558, 271, 25, 'W', 'cardDark'); box(585, 237, 2, 586, 271, 25, 'W', 'cardDark');
  box(558, 237, 2, 585, 271, 3, 'W', 'cardDark'); box(558, 237, 24, 585, 271, 25, 'W', 'cardDark');
  box(557, 272, 11, 586, 272.2, 15, 'D', 'tape');
  nest(571.5, 237, 13.5, 'Inside a sealed box');
  Z('Inside a sealed box', 557, 236, 2, 586, 272, 25);
  // what is lying about up there
  heart(471, 115, 22); find(537, 273, 14.5, 3); find(632, 239, 40, 3); find(662, 146, 200, 2); heart(660, 208, 186); find(575, 115, 25, 2);
  nest(470, 236, 14, 'The top row');
  vent(470, 143, 22, 'The parts bays'); vent(662, 112, 198, 'The parts bays');
  Z('The top row', 451, 234, 0, 668, H0, 29); Z('The top row', 620, 234, 29, 668, H0, 216); Z('The parts bays', 451, 110, 0, 668, 234, 29); Z('The parts bays', 620, 110, 29, 668, 234, 216);

  // ================= the bench: x 475-615, z 73-213, its top at 91; a riser at its back for the scope =================
  box(475, 87, 73, 615, 91, 213, 'W', 'bench');
  for (const x of [478, 608]) for (const z of [76, 206]) box(x, 0, z, x + 4, 87, z + 4, 'W', 'benchLeg');
  box(482, 6, 77, 608, 10, 79, 'W', 'benchLeg'); box(482, 6, 207, 608, 10, 209, 'W', 'benchLeg');      // the stretchers, low
  box(478, 91, 75, 612, 125, 77, 'W', 'hutch'); box(478, 91, 77, 481, 125, 98, 'W', 'hutch'); box(609, 91, 77, 612, 125, 98, 'W', 'hutch');
  box(478, 125, 75, 612, 127.5, 98, 'W', 'hutch');
  // the scope on the riser, its screen lit; the bench power supply, the soldering iron in its stand, the vise on its board
  box(521, 127.5, 78, 562, 149, 96, 'S', 'scope'); box(524, 130, 96, 547, 145, 96.3, 'D', 'scopeScr');
  box(573, 91, 104, 594, 102, 120, 'S', 'psu'); box(575, 95, 120, 583, 100, 120.3, 'D', 'led');
  box(596, 91, 108, 608, 93, 120, 'S', 'iron'); box(601, 93, 113, 603, 106, 115, 'S', 'iron');
  box(485, 91, 125, 512, 92.5, 149, 'W', 'viseBoard'); box(491, 92.5, 130, 506, 103, 142, 'S', 'vise');
  // the magnifier lamp, left on: its post at the back left, its arm out over the bench, its head lit underneath
  box(484, 91, 180, 496, 94, 192, 'S', 'lamp'); box(489, 94, 185, 491, 140, 187, 'S', 'lamp'); box(491, 138, 185, 530, 140, 187, 'S', 'lamp');
  box(525, 132, 175, 545, 136, 197, 'S', 'lamp'); box(527, 131.6, 177, 543, 132, 195, 'D', 'lampGlow');
  // a coffee mug and a donut on a paper plate; a shop rag hung over the front edge down to the floor (cloth: the gloves climb it)
  round(530, 165, 4.2, 91, 101, 'S', 'mug');
  box(586, 91, 170, 604, 91.4, 188, 'W', 'paperPlate'); box(590, 91.4, 174, 600, 94, 184, 'W', 'donut');
  meal(595, 91, 192, 'On the bench', 'half a donut');
  box(540, 1, 213, 566, 91, 216, 'W', 'rag'); box(540, 91, 196, 566, 91.6, 216, 'W', 'rag');
  warm.push({ x: 500, y: 91, z: 170, zone: 'On the bench', what: 'the lamp\'s base' }, { x: 584, y: 91, z: 128, zone: 'On the bench', what: 'the bench power supply' });
  heart(560, 94, 120); find(600, 94, 150, 2); find(500, 130.5, 90, 3);
  nest(590, 127.5, 87, 'The scope shelf');
  vent(590, 91, 200, 'On the bench');
  Z('The scope shelf', 478, 125, 75, 612, 160, 98); Z('On the bench', 475, 91, 73, 615, 160, 213);
  // under it: the floor, the big tote on its side (its open top to the east), a stack of boxes
  {
    const c = 'tote';
    box(486, 0, 120, 522, 1, 196, 'S', c); box(486, 50, 120, 522, 51, 196, 'S', c);
    box(486, 1, 120, 522, 50, 121, 'S', c); box(486, 1, 195, 522, 50, 196, 'S', c);
    box(486, 1, 121, 487, 50, 195, 'S', c);                                  // its bottom, now its back
    box(522, 47, 120, 525, 51, 196, 'S', 'lid');                             // the rim of its lip
    box(490, 1, 160, 512, 9, 190, 'W', 'card');
    heart(500, 4, 132);
    hollow('the big tote', 'In the big tote', [486, 0, 120, 525, 51, 196], [488, 1, 123, 506, 6, 157], [[497, 1, 140], [515, 1, 140], [534, 0, 140]], [1, 0]);
    Z('In the big tote', 486, 0, 120, 525, 51, 196);
  }
  box(560, 0, 90, 600, 30, 125, 'W', 'card'); box(564, 30, 94, 596, 50, 121, 'W', 'cardDark');
  find(580, 53, 108, 2, true);
  find(540, 3, 180, 1, true);
  Z('Under the bench', 475, 0, 73, 615, 87, 213);
  // the mats on the floor in front of the desk and at the bench
  box(326, 0, 165, 393, 0.8, 439, 'W', 'mat'); box(491, 0, 220, 601, 0.8, 222, 'W', 'mat');

  // ================= the service cart: x 515-605, z 226-287, three metal shelves; the bench kit on top =================
  for (const x of [515, 602]) for (const z of [226, 284]) { box(x, 3, z, x + 3, 92, z + 3, 'S', 'cart'); box(x - 0.5, 0, z - 0.5, x + 3.5, 3, z + 3.5, 'S', 'wheel'); }
  for (const y of [12, 50, 88]) box(518, y, 226, 602, y + 3, 287, 'S', 'cart');
  [['binR', 521], ['binY', 537], ['binB', 553], ['binW', 569], ['binG', 585]].forEach(([c, x]) => box(x, 91, 238, x + 10, 95, 262, 'S', c));
  box(572, 91, 268, 596, 92, 282, 'W', 'paperPlate'); box(578, 92, 271, 590, 94, 278, 'W', 'crust');
  meal(584, 91, 276, 'The cart', 'a sandwich crust');
  box(520, 53, 232, 560, 70, 280, 'W', 'card'); box(564, 53, 234, 598, 63, 278, 'S', 'black');
  box(522, 15, 232, 552, 33, 280, 'W', 'cardDark');
  nest(585, 0, 256, 'Under the cart'); heart(540, 94, 270); find(590, 66, 256, 2);
  Z('Under the cart', 515, 0, 226, 605, 12, 287); Z('The cart', 515, 12, 226, 605, 120, 287);

  // ================= the east wall past bay G: twin-track uprights, the printer shelf, the weekly totes, the instrument shelves =================
  for (const z of [238, 319, 400, 481, 563]) box(666, 40, z, 668, 218, z + 2, 'S', 'bracket');
  box(636, 79, 217, 666, 81, 400, 'W', 'shelf'); box(636, 120, 280, 666, 122, 400, 'W', 'shelf');
  box(636, 161, 217, 666, 163, 400, 'W', 'shelf'); box(636, 202, 217, 666, 204, 400, 'W', 'shelf');
  // the 3D printer, printing all night: its case, its glass door, its light; filament spools over it, spare boxes on top
  box(637, 81, 235, 666, 130, 277, 'S', 'printer'); box(636.6, 91, 239, 637, 122, 273, 'D', 'pglass');
  box(636.6, 84, 255, 637, 88, 270, 'D', 'pglow'); box(636.6, 124, 240, 637, 127, 272, 'D', 'pled');
  warm.push({ x: 642, y: 130, z: 256, zone: 'The printer shelf', what: 'the top of the printer' });
  [['spoolO', 236], ['spoolG', 248], ['spoolY', 260], ['spoolR', 272]].forEach(([c, z]) => lyingZ(z, z + 8, 652, 174, 11, 'S', c));
  for (const z of [235, 283, 332]) box(637, 204, z, 666, 216, z + 45, 'S', 'black');
  // the weekly totes, two high, on three shelves
  for (const y of [81, 122, 163]) for (const z of [297, 331, 364]) { if (!(y === 163 && z === 297)) { const t = tote(651.5, y, z, 'z', false, true, 'tapeB'); if (y !== 122 && y !== 81) tote(651.5, t, z, 'z', false, true, 'tapeB'); } }
  // a board leaning up from the floor onto the printer shelf (wood, slick to walk: the gloves do not catch on it)
  { const b = box(560, 0, 380, 636, 81, 392, 'S', 'board'); b.planes = [MeshKit.slope(0, 560, 0, 636, 81, true)]; }
  heart(645, 84, 225); find(645, 84, 390, 2); find(645, 207, 395, 3); find(645, 166, 392, 3);
  nest(643, 122, 391, 'The printer shelf');
  Z('Under the printer shelf', 600, 0, 217, W0, 79, 400); Z('The printer shelf', 600, 79, 217, W0, H0, 400);
  // the instrument shelves: deeper boards, keyboards on them waiting, tagged
  for (const y of [107, 152, 198]) box(625, y, 400, 666, y + 2, 583, 'W', 'shelf');
  for (const [y, z, l, tg] of [[109, 408, 110, 1], [154, 408, 104, 1], [200, 408, 110, 0], [154, 521, 55, 1], [200, 527, 49, 0]]) {
    box(631, y, z, 666, y + 11, z + l, 'S', 'synth'); box(628, y + 6, z + 3, 631, y + 8.5, z + l - 3, 'S', 'synthKeys');
    if (tg) box(630.6, y + 1, z + l - 9, 631, y + 6, z + l - 4, 'D', 'tag');
  }
  // under them, on the floor: two big totes stacked, and a stair of boxes
  box(616, 0, 470, 666, 37, 546, 'S', 'tote'); box(615.5, 37, 469.5, 666.5, 39, 546.5, 'S', 'lid');
  box(590, 0, 500, 616, 18, 530, 'W', 'card'); box(594, 18, 504, 614, 30, 526, 'W', 'cardDark');
  heart(640, 42, 520); find(645, 112, 560, 3); find(645, 157, 580, 3); find(640, 3, 430, 1, true);
  vent(640, 39, 480, 'The instrument shelves'); vent(630, 0, 575, 'The instrument shelves');
  Z('The instrument shelves', 600, 0, 400, W0, H0, 590);

  // ================= the west wall: the wood board, the cedar chest, the red toolbox, the lumber shelf =================
  box(0, 98, 88, 1.8, 183, 186, 'W', 'peg');
  for (const z of [101, 113, 125]) lyingX(1.8, 6, 162, z, 5, 'S', z === 101 ? 'tapeB' : z === 113 ? 'glasses' : 'canR');
  box(1.8, 110, 143, 5.5, 134, 154, 'S', 'pink'); box(1.8, 110, 162, 6, 140, 174, 'S', 'glasses');
  box(0, 189, 88, 27, 191, 186, 'W', 'shelf');
  find(14, 194, 150, 3);
  Z('The wood board', 0, 98, 79, 40, 200, 198);
  // the lumber shelf, high: boards across it
  for (const y of [222, 253]) box(0, y, 82, 37, y + 2.5, 271, 'W', 'shelf');
  for (let i = 0; i < 3; i++) box(3 + i * 9, 224.5, 88, 11 + i * 9, 230, 265, 'W', 'lumber');
  find(20, 233, 120, 3); nest(18, 255.5, 200, 'The lumber shelf');
  Z('The lumber shelf', 0, 222, 79, 40, H0, 271);
  // the cedar chest: power tools inside; a corner of its front broken out at the bottom, the way in
  {
    const c = 'cedar';
    box(0, 0, 79, 52, 2, 198, 'W', c);                                       // its bottom
    box(0, 2, 79, 50, 58, 81, 'W', c); box(0, 2, 196, 50, 58, 198, 'W', c); box(0, 2, 81, 2, 58, 196, 'W', c);
    plate('x', 50, 52, 79, 198, 2, 58, [[176, 188, 2, 12]], 'W', c);
    box(0, 58, 78, 53, 62, 199, 'W', 'cedarLid'); box(53, 50, 134, 54, 56, 144, 'S', 'brass');
    box(4, 2, 140, 30, 20, 170, 'S', 'saw'); box(8, 2, 176, 20, 8, 194, 'W', 'action');
    for (let i = 0; i < 3; i++) box(6, 2 + i, 118, 26, 3 + i, 134, 'S', 'blade');
    find(40, 5, 160, 2, true);
    hollow('the cedar chest', 'In the cedar chest', [0, 0, 79, 52, 62, 198], [4, 2, 84, 30, 7, 112], [[17, 2, 98], [40, 2, 118], [40, 2, 182], [60, 0, 182]], [1, 0]);
    Z('In the cedar chest', 0, 0, 79, 52, 62, 198);
  }
  heart(26, 65, 100);
  // the red toolbox on casters, out from the chest (its mouth to the east), its bottom drawer gone (the way in); the jump starter by
  // the chest
  {
    for (const z of [141, 167]) for (const x of [104, 129]) box(x, 0, z, x + 3, 1.5, z + 3, 'S', 'wheel');
    box(103, 1.5, 140, 133, 2, 171, 'S', 'toolbox');                        // its floor
    box(103, 2, 140, 133, 37, 141, 'S', 'toolbox'); box(103, 2, 170, 133, 37, 171, 'S', 'toolbox'); box(103, 2, 141, 104, 37, 170, 'S', 'toolbox');
    box(104, 13, 141, 133, 37, 170, 'S', 'toolbox');                        // the drawers over the gap
    for (const y of [20, 27, 33]) box(133, y, 145, 134, y + 1.2, 166, 'S', 'chrome');
    box(104, 37, 139, 134, 39, 172, 'S', 'toolbox');
    box(107, 2, 160, 119, 6, 168, 'S', 'tool');
    find(111, 5, 152, 2, true);
    hollow('the red toolbox', 'In the red toolbox', [103, 0, 140, 134, 39, 171], [105, 2, 142, 123, 7, 158], [[114, 2, 150], [129, 2, 150], [141, 0, 150]], [1, 0]);
    Z('In the red toolbox', 103, 0, 140, 134, 39, 171);
  }
  box(58, 0, 98, 82, 30, 116, 'S', 'jump'); box(64, 30, 104, 76, 33, 110, 'S', 'black');
  round(200, 250, 16, 0, 46, 'S', 'vac'); box(192, 46, 242, 208, 52, 258, 'S', 'black'); lyingX(216, 248, 3, 250, 3, 'S', 'hose');
  find(200, 55, 250, 3);
  Z('The cedar chest', 0, 0, 79, 56, 98, 214);

  // ================= the reed organ against the wall and the upright piano in front of it, on their dollies =================
  // the reed organ: x 0-48, z 234-348, its case from 9 up (the dolly under it), its keys at 80; the dolly's two rails along z
  for (const x of [2, 38]) { box(x, 2.4, 230, x + 8, 8.5, 352, 'S', 'dolly'); for (const z of [231, 346]) box(x + 1, 0, z, x + 7, 2.4, z + 5, 'S', 'wheel'); }
  box(0, 8.5, 234, 47, 78, 348, 'W', 'organ'); box(32, 78, 238, 48, 80, 344, 'S', 'ivory');
  box(0, 78, 234, 26, 177, 348, 'W', 'organ'); box(0, 177, 232, 29, 181, 350, 'W', 'organ');
  box(26, 80, 240, 27, 92, 342, 'W', 'organ');
  for (const z of [255, 304]) box(47, 8.5, z, 53, 10.5, z + 24, 'W', 'treadle');
  find(14, 184, 290, 3); heart(36, 83, 300);
  Z('The reed organ', 0, 8.5, 230, 48, H0, 352);
  // the piano: x 59-115, z 218-364, on its dolly; its keys face east (KZ0-KZ1), its legs wood (the gloves climb them)
  const PX0 = 59, PX1 = 115, PZ0 = 218, PZ1 = 364, KZ0 = 225, KZ1 = 357;
  for (const x of [61, 105]) { box(x, 2.4, PZ0 - 2, x + 8, 8.5, PZ1 + 2, 'S', 'dolly'); for (const z of [PZ0 - 1, PZ1 - 4]) box(x + 1, 0, z, x + 7, 2.4, z + 5, 'S', 'wheel'); }
  box(PX0, 8.5, PZ0, PX1, 155, PZ1, 'W', 'piano');
  box(PX1, 8.5, PZ0, 118, 62, PZ1, 'W', 'piano');                         // the kneeboard
  for (const z of [PZ0, KZ1]) box(118, 8.5, z, 125, 62, z + 7, 'W', 'piano');      // the legs, up to the keybed
  box(PX1, 62, PZ0, 129, 66, PZ1, 'W', 'piano');                          // the keybed
  for (const z of [PZ0, KZ1]) box(PX1, 66, z, 129, 80, z + 7, 'W', 'piano');        // the arms either side of the keys
  box(128.5, 66, KZ0, 130, 69.5, KZ1, 'W', 'piano');                      // the key slip
  const keys = [], WK = (KZ1 - KZ0) / 52;
  let note = 1;
  for (let i = 0; i < 52; i++) {                                           // the bass at the north end: the player faces west to play
    const z0 = KZ0 + i * WK;
    keys.push({ b: box(115.5, 66, z0 + 0.1, 128.5, 68.5, z0 + WK - 0.1, 'S', 'ivory'), n: note++ });
    if (i < 51 && 'ACDFG'.includes('ABCDEFG'[i % 7])) keys.push({ b: box(115.5, 68.5, z0 + WK - 0.7, 123.5, 70.5, z0 + WK + 0.7, 'S', 'ebony'), n: note++ });
  }
  box(PX1, 78, PZ0 + 7, 118, 82, KZ1, 'W', 'piano');                      // the fallboard, pushed back
  for (const z of [PZ0 + 8, PZ1 - 12]) box(118, 9, z, 128, 11, z + 4, 'S', 'brass');      // the pedals
  // on top: a moving blanket, a plywood cap board with a lip, the electric piano on it
  box(PX0, 155, PZ0, PX1 + 2, 156.5, PZ1, 'W', 'blanket');
  box(PX0, 156.5, PZ0, PX1 + 7, 158.5, PZ1, 'W', 'ply'); box(PX1 + 5, 158.5, PZ0, PX1 + 7, 160.5, PZ1, 'W', 'ply');
  box(PX0, 158.5, PZ0, PX1 + 5, 160.5, PZ0 + 2, 'W', 'ply'); box(PX0, 158.5, PZ1 - 2, PX1 + 5, 160.5, PZ1, 'W', 'ply');
  box(PX0 + 2, 158.5, 241, PX1 + 2, 178, 341, 'W', 'epiano'); box(PX0 + 1, 178, 240, PX1 + 3, 180, 342, 'W', 'epianoTop');
  box(PX1 + 2, 166, 248, PX1 + 2.4, 169, 334, 'D', 'ivory');
  const piano = { keys, box: [115.5, 66, KZ0, 128.5, 70.5, KZ1] };
  find(90, 183, 290, 3); heart(90, 161.5, 230); find(122, 72, 230, 2);
  // behind it, between it and the organ, a narrow way; under it, between the dolly's rails, a low space
  nest(53.5, 0, 300, 'Behind the piano'); vent(53.5, 0, 240, 'Behind the piano');
  nest(85, 0, 300, 'Under the piano'); find(85, 3, 335, 2, true);
  Z('Behind the piano', 47, 0, 230, 59, 181, 352); Z('Under the piano', 59, 0, PZ0 - 2, 115, 8.5, PZ1 + 2); Z('The piano', 59, 8.5, PZ0, 135, H0, PZ1);

  // ================= the laundry door on its step, the chemical corner and the console organ =================
  box(0, 0, 395, 43, 17, 489, 'S', 'step');
  box(0, 17.8, 399, 3, 225, 484, 'W', 'door'); box(0, 17, 399, 3, 17.8, 484, 'D', 'doorGlow'); box(3, 110, 470, 6, 113, 475, 'S', 'knob');
  box(0, 225, 395, 4, 231, 489, 'W', 'door'); box(0, 17, 395, 4, 225, 399, 'W', 'door'); box(0, 17, 484, 4, 225, 489, 'W', 'door');
  vent(20, 17, 441, 'By the laundry door'); heart(30, 20, 410);
  Z('By the laundry door', 0, 0, 380, 60, H0, 489);
  // the chemical corner: shelves on twin-track uprights, jugs and cans on them
  for (const z of [525, 565]) box(0, 117, z, 2, 239, z + 2, 'S', 'bracket');
  box(2, 140, 490, 30, 142, 605, 'W', 'shelf'); box(2, 192, 494, 30, 194, 567, 'W', 'shelf'); box(2, 232, 490, 30, 234, 605, 'W', 'shelf');
  for (const [z, c] of [[492, 'jug'], [508, 'jugB'], [524, 'jug']]) box(4, 142, z, 22, 166, z + 13, 'S', c);
  for (const z of [546, 560, 574]) round(12, z, 5.5, 142, 164, 'S', z === 560 ? 'canR' : 'canG');
  box(3, 194, 500, 27, 206, 530, 'W', 'card'); round(14, 588, 6, 234, 256, 'S', 'jug');
  find(15, 145, 596, 3); find(20, 197, 545, 3); nest(15, 234, 520, 'The chemical shelves');
  Z('The chemical shelves', 0, 117, 486, 30, H0, 605);
  // the console organ: x 8-75, z 491-605, its back 8 off the wall, its kick panel off (the way in); its tone generator sealed in hardboard
  {
    const c = 'console';
    box(8, 0, 491, 75, 100, 494, 'W', c); box(8, 0, 602, 75, 100, 605, 'W', c);      // its ends
    box(8, 0, 494, 10, 96, 602, 'W', c);                                     // its back
    box(10, 0, 494, 73, 1.5, 602, 'W', c);                                   // its bottom board
    box(10, 96, 494, 75, 100, 602, 'W', c);                                  // its top
    box(70, 40, 494, 75, 76, 602, 'W', c);                                   // its front under the keys
    box(60, 76, 497, 75, 79, 599, 'S', 'ivory'); box(56, 80, 497, 71, 83, 599, 'S', 'ivory'); box(54, 83, 494, 60, 96, 602, 'W', c);
    // the tone generator: a long box in hardboard on a shelf across the inside, something nested in it (the cutter)
    box(10, 38, 494, 70, 40, 602, 'W', c);
    box(12, 40, 500, 40, 41, 596, 'W', 'hardboard'); box(12, 69, 500, 40, 70, 596, 'W', 'hardboard');
    box(12, 41, 500, 13, 69, 596, 'W', 'hardboard'); box(39, 41, 500, 40, 69, 596, 'W', 'hardboard');
    box(13, 41, 500, 39, 69, 501, 'W', 'hardboard'); box(13, 41, 595, 39, 69, 596, 'W', 'hardboard');
    nest(26, 41, 548, 'Inside the tone generator');
    Z('Inside the tone generator', 12, 40, 500, 40, 70, 596);
    box(14, 1.5, 570, 40, 10.5, 596, 'W', 'card');                               // a box of spare tubes on its floor
    heart(55, 4.5, 585);
    hollow('the console organ', 'In the console organ', [8, 0, 491, 75, 100, 605], [12, 1.5, 500, 40, 6.5, 540], [[26, 1.5, 520], [60, 1.5, 520], [84, 0, 520]], [1, 0]);
    Z('In the console organ', 8, 0, 491, 75, 100, 605);
  }
  // the grand piano's action on top of it: the key frame, the keys, the hammers on their rail
  box(12, 100, 494, 66, 103, 602, 'W', 'action'); box(40, 103, 497, 66, 106, 599, 'S', 'ivory');
  box(14, 103, 497, 40, 112, 599, 'W', 'action'); box(16, 112, 497, 30, 117, 599, 'W', 'felt');
  find(50, 109, 520, 3);
  Z('The console organ', 8, 0, 491, 75, H0, 605); Z('Behind the organ', 0, 0, 489, 8, 117, 606);
  // the bucket on its side by the organ, its mouth to the east, cracked across its bottom; a crust of something in it
  {
    const c = 'bucket', cy = 15, cz = 560, x0 = 92, x1 = 128;
    box(x0, cy - 15, cz - 11, x1, cy - 14, cz + 11, 'S', c); box(x0, cy + 14, cz - 11, x1, cy + 15, cz + 11, 'S', c);
    box(x0, cy - 11, cz - 15, x1, cy + 11, cz - 14, 'S', c); box(x0, cy - 11, cz + 14, x1, cy + 11, cz + 15, 'S', c);
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) box(x0, Math.min(cy + sy * 10, cy + sy * 14), Math.min(cz + sz * 10, cz + sz * 14), x1, Math.max(cy + sy * 10, cy + sy * 14), Math.max(cz + sz * 10, cz + sz * 14), 'S', c);
    plate('x', x0 - 1, x0, cz - 15, cz + 15, cy - 15, cy + 15, [[cz - 6, cz + 6, cy - 14, cy - 5]], 'S', c);
    box(130, 0, 556, 140, 0.3, 566, 'D', 'slime');
    meal(115, 1, 566, 'In the bucket', 'an old crust of something');
    hollow('the bucket', 'In the bucket', [x0 - 1, 0, cz - 15, x1, 30, cz + 15], [94, 1, 551, 120, 6, 569], [[101, 1, 560], [118, 1, 562], [138, 0, 562]], [1, 0]);
    Z('In the bucket', x0 - 1, 0, cz - 15, x1, 30, cz + 15);
  }
  Z('The chemical corner', 0, 0, 489, 160, H0, 606);

  // ================= the built-in shelves either side of the garage door: five shelves floor to ceiling =================
  for (const [x0, x1] of [[0, 73], [594, 668]]) {
    box(x0, 0, 606, x0 + 2.4, H0, 646, 'W', 'built'); box(x1 - 2.4, 0, 606, x1, H0, 646, 'W', 'built');
    for (const y of [0, 55, 110, 165, 219]) box(x0 + 2.4, y, 606, x1 - 2.4, y + 2, 646, 'W', 'builtShelf');
  }
  // west: cleaners, paint, garden things; a spilled bag of crackers on the bottom
  for (const [y, c] of [[57, 'jug'], [112, 'canG'], [167, 'card']]) for (const x of [8, 27, 46]) box(x, y, 612, x + 15, y + 18, 636, 'S', c === 'card' ? 'jugB' : c);
  box(10, 2, 612, 30, 16, 638, 'W', 'card'); box(40, 2, 620, 50, 3, 630, 'D', 'crackers');
  meal(45, 2, 625, 'The built-in shelves', 'a spilled bag of crackers');
  nest(60, 2, 626, 'The built-in shelves'); heart(30, 115, 640); find(60, 170, 640, 3);
  // east: car things and the garden hose's nozzles
  for (const [y, c] of [[57, 'canB'], [112, 'jug'], [167, 'canR']]) for (const x of [604, 624, 644]) round(x + 6, 626, 5, y, y + 17, 'S', c);
  box(600, 2, 612, 640, 20, 640, 'W', 'card');
  find(650, 5, 630, 1, true); heart(615, 224, 625); find(640, 224, 630, 3);
  Z('The built-in shelves', 0, 0, 606, 73, H0, 646); Z('The built-in shelves', 594, 0, 606, 668, H0, 646);

  // ================= lying about on the floor =================
  find(180, 3, 180, 1, true); find(250, 3, 260, 1, true); find(330, 3, 520, 2, true); find(470, 3, 330, 2, true); find(220, 3, 450, 2, true);
  heart(200, 3, 380); heart(420, 3, 580); heart(160, 3, 120);
  lyingX(260, 290, 3.2, 300, 3.2, 'S', 'canG'); box(250, 0, 330, 262, 2.5, 336, 'W', 'rag');
  Z('By the house door', 0, 0, 0, 130, H0, 130);       // (after the rest: the things near the door keep their own names)
  Z('The workshop', 0, 0, 0, W0, H0, D0);

  // the plan for the blueprint (js/blueprint.js) and the holes the big one may wait inside (js/prowler.js)
  const plan = { rooms: {
    shop: Object.assign({ name: 'The workshop', box: [0, 0, 0, W0, H0, D0] }, holes) },
    edge: [-14, -14, W0 + 14, D0 + 14], floors: [{ name: 'The workshop', cut: 120, lo: -0.5, hi: H0 }] };

  const fr = v => v - Math.floor(v);
  const HT = ((window.LEVELS && window.LEVELS.house && window.LEVELS.house.textures) || []).slice(0, 13);      // (not there when the baker or a test runs this file alone)
  while (HT.length < 13) HT.push({ rep: 32, size: 16, paint: () => 0.7 });
  (window.LEVELS = window.LEVELS || {}).workshop = {
    name: 'The workshop',
    where: 'behind the fridge, under the bench, in the organ and inside the walls',
    heading: 'THE WORKSHOP AT NIGHT', scene: 'A repair shop in a garage at night, the 3D printer still running.', quiet: 'THE WORKSHOP IS QUIET.',
    boxes,
    square: ['wall', 'ceil', 'floor', 'sheath', 'stud', 'plate', 'gdoor', 'gline', 'night', 'dark', 'doorGlow', 'peg', 'screen', 'scopeScr', 'lampGlow', 'pglow', 'pled', 'led', 'mat'].map(k => C[k]),
    sky: [0.02, 0.02, 0.04],
    real: { pats: { 24: 'card', 25: { on: 'concrete' }, 26: { on: 'wall', rough: 0.6 } } },      // the realistic look: js/real.js
    spawn: { x: 100, y: 0, z: 100, yaw: 3 * Math.PI / 4 },
    killY: -40,
    floors: [-1, 400],
    storeys: ['under the floor', 'the workshop', 'the ceiling'],
    rooms: [[-12, 0, -12, W0 + 12, H0, D0 + 2]],
    textures: HT.concat([
      { rep: 24, size: 64, paint: (u, v, x, y) => {                                                                                        // 24 cardboard
        const c = 0.86 + 0.05 * Math.sin(u * 6.2832 * 24) + 0.1 * (fbm(u, v, 3, 3, 211, 3) - 0.5) + 0.04 * (h2(x, y, 213) - 0.5);
        return [c, c * 0.97, c * 0.9]; } },
      { rep: 120, size: 128, paint: (u, v, x, y) => {                                                                                      // 25 sealed concrete: mottled, specks, a saw cut
        const m = fbm(u, v, 6, 6, 421, 4), s = h2(x, y, 423), cut = Math.abs(fr(u + 0.5) - 0.5) < 0.004 ? 0.82 : 1;
        return (0.80 + 0.16 * (m - 0.5) + (s > 0.97 ? -0.12 : s < 0.03 ? 0.08 : 0)) * cut; } },
      { rep: 30, size: 64, paint: (u, v, x, y) => {                                                                                        // 26 a slotted wall panel: rows of slots
        const slot = Math.abs(fr(u * 6) - 0.5) < 0.34 && fr(v * 10) < 0.22;
        return slot ? 0.30 : 0.86 + 0.05 * (h2(x, y, 431) - 0.5); } }
    ]),
    // the night: the lamp left on over the bench, the printer printing, the laptop, light under the two doors, the streetlight through
    // the garage door's windows
    lights: [
      { name: 'street', type: 'sun', dir: [0.18, -0.42, -0.89], color: [0.16, 0.17, 0.20], windows: [[100, 188, D0 - 1, 564, 210, D0 - 1]] },
      { name: 'lamp', type: 'point', x: 535, y: 127, z: 186, color: [1.0, 0.92, 0.78], power: 1100, r: 3 },
      { name: 'printer', type: 'point', x: 630, y: 106, z: 256, color: [1.0, 0.72, 0.48], power: 520, r: 2 },
      { name: 'laptop', type: 'point', x: 362, y: 92, z: 34, color: [0.55, 0.68, 1.0], power: 380, r: 2 },
      { name: 'scope', type: 'point', x: 536, y: 138, z: 102, color: [0.45, 0.75, 1.0], power: 160, r: 1 },
      { name: 'house', type: 'point', x: 46, y: 3, z: 46, color: [1.0, 0.78, 0.50], power: 220, r: 1 },
      { name: 'laundry', type: 'point', x: 8, y: 20, z: 441, color: [1.0, 0.82, 0.58], power: 200, r: 1 }
    ],
    skylight: { color: [0.04, 0.05, 0.08], windows: [[100, 188, D0 - 1, 564, 210, D0 - 1]] },
    sounds: [
      { name: 'drip', at: [230, 2, 6], every: [8, 18], vol: 0.4 },
      { name: 'shift', at: [520, 240, 15], every: [40, 90] },
      { name: 'creak', along: [[80, 120, D0 - 2], [590, 120, D0 - 2]], every: [40, 90] }
    ],
    bake: { lm: 6, rays: 32, tight: true },
    pickups, finds, nests, vents, food, warm, zones, huddles, keep, plan, piano, NOISE, C, T, AUTO, CUT,
    // where the big one has its lair (js/prowler.js): one floor
    lairs: [{ x: 560, y: 0, z: 150, zone: 'Under the bench' }, { x: 150, y: 0, z: 530, zone: 'The chemical corner' }, { x: 625, y: 0, z: 330, zone: 'Under the printer shelf' }],
    // the big one here is always the wolf spider, the Mother (js/prowler.js reads L.stalker)
    stalker: 'mother'
  };
})();
