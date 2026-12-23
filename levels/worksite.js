// The worksite: a Deathmatch arena (Greg 12-21: "something like an unfinished house ... the framing is visible, some rooms are
// more complete than others"). A small two-storey house half built, at night under work lights: bare studs you walk between,
// walls with drywall on one side or both (the hollow between is a way through), a stair with no railing, an upstairs
// floor only partly laid, the ceiling joists as the top catwalk. An original house: no real plan, no brands.
// Units are centimetres; x runs west to east, z from the back (north) wall to the front, y up. You are 6 tall.
//
//  GROUND FLOOR (y 0, ceiling joists 244-266)        x 0        250 260   310 320                560
//    z   0 +--------north wall: DRYWALLED (fresh)------+--bare--+----------bare-------------+
//          |  KITCHEN: cabinets on the north wall,     |  hall  |  UTILITY: the spider box  |  the plumber's chase in the
//          |  flooring cartons as steps, a cabinet     | (under |  (the breaker), the shop  |  north-east corner: three
//          |  on its back                              |  the   |  vac, insulation bundles  |  ledges down from the bath
//      160 +---bare studs, one fresh sheet-------------+ stair) +--[pocket door]--DRYWALLED-+
//      170 |  LIVING ROOM: table saw and lumber steps, | stair: |  THE FINISHED ROOM: taped |  a ring of hollow wall all
//          |  the compressor and its air jet (throws   | bottom |  drywall on all four      |  round the finished room,
//          |  you up to the joists), the STEPLADDER    | at the |  walls and the ceiling,   |  outlet cut-outs looking in
//          |  in the middle, the nail gun on the floor | south, |  dark; a closet with the  |
//          |  aimed at the stair's foot                | going  |  loft's hatch over it     |
//      420 +---bare---[front door, boarded]---bare-----+ north  +--------DRYWALLED----------+
//                       start (145, 404)
//  UPSTAIRS (y 268, ceiling joists 512-526, the roof deck at 600)
//    z   0 +--------north wall: DRYWALLED (fresh)------+landing-+--------backer board-------+
//          |  NORTH BEDROOM: all floored               |        |  BATH: the tub, the hole  |
//      200 +--[door]--fresh both sides (hollow)--------+ stair- |  into the chase           |
//          |  SOUTH BEDROOM: floored along the west    | well   +--[door]--fresh one side---+
//          |  wall (x 0-120); east of it bare joists,  | (open, |  LOFT: floored x 320-440  |
//          |  one plank, one scrap of sheet; a long    |  one   |  to z 300; the rest bare  |
//          |  plank ramp up to the ceiling joists      | plank  |  joists over the finished |
//      420 +-------------------------------------------+ across)+  room's ceiling: trenches +
//
// Walls: studs 4 wide every 40, 10 deep, a 2 cm bottom plate (walked over), top plates at 236-244. A wall with drywall has its
//   studs notched at the foot (2 to 10.5): a crawl way along the foot of every hollow wall. `fresh` drywall (grey, screws showing)
//   can be broken through (js/worksite.js); `taped` (white, mudded seams) cannot.
// Shafts (a bay with its plates cut, ledges 12 apart alternately left and right: jumps, or the gloves up a stud):
//   the north wall's bay x 82-118 from the kitchen's foot to y 396, through the stud into the prize room (bay 122-158, y 396:
//   a slot to shoot from, a cover to slide), and on up to the top of the wall and the ceiling joists;
//   the east wall's bay z 282-318 from the finished room's ring up to the loft.
// The three prizes (L.finds[i].want, js/deathmatch.js): the Bottle Rocket Launcher on the stepladder's top in the open, the jar
//   of bug poison in the prize room at the end of the north wall's climb, the Pin Rifle on a ceiling joist over the stairwell.
// What moves or is worked with the use key is listed in `site` at the end (js/worksite.js reads it).
// After changing boxes or lights:  node bake.js worksite     then  node tools/make-waypoints.js worksite   Checks: node tools/test-worksite.js
(function () {
  'use strict';
  const W0 = 560, D0 = 420, H0 = 244, UP = 268, TOP = 512, CJ = 526, ROOF = 600;
  // patterns: the renderer's own, the bungalow's (11-23), then this house's (24 on)
  const T = { plain: 0, tiles: 1, wood: 2, walltiles: 3, glow: 4, glass: 5, metal: 6, plaster: 7, counter: 8, weave: 9,
    carpet: 11, planks: 12, brick: 13, pink: 14, dirt: 15, boards: 16, block: 17, popcorn: 18, timber: 19, beam: 20, ladder: 21, mosaic: 22, lino: 23,
    osb: 24, fresh: 25, taped: 26, slab: 27, wrap: 28 };
  const C = {}, AUTO = {}, CUT = {}, NOISE = {};
  const paint = (name, rgb, pat, cut, noise) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; if (noise) NOISE[name] = noise; };
  paint('slab', [0.56, 0.56, 0.55], T.slab); paint('sheath', [0.62, 0.50, 0.32], T.osb); paint('deck', [0.30, 0.25, 0.18], T.osb); paint('subfloor', [0.74, 0.60, 0.38], T.osb);
  paint('stud', [0.80, 0.66, 0.44], T.timber, 2); paint('plate', [0.74, 0.60, 0.40], T.beam, 2); paint('joist', [0.76, 0.62, 0.42], T.timber, 2); paint('block', [0.70, 0.56, 0.36], T.timber, 2);
  paint('fresh', [0.66, 0.67, 0.68], T.fresh, 1); paint('taped', [0.86, 0.86, 0.84], T.taped); paint('backer', [0.50, 0.53, 0.54], T.fresh);
  paint('pinkBatt', [0.95, 0.62, 0.70], T.pink, 1); paint('wrap', [0.80, 0.84, 0.88], T.wrap); paint('night', [0.10, 0.14, 0.26], T.glow);
  paint('plank', [0.78, 0.64, 0.40], T.planks, 2); paint('ply', [0.70, 0.56, 0.34], T.wood, 2); paint('tread', [0.72, 0.58, 0.36], T.planks, 2);
  paint('door', [0.88, 0.87, 0.84], T.wood, 2); paint('shelf', [0.84, 0.82, 0.76], T.wood, 2);
  paint('pvc', [0.90, 0.90, 0.86], T.plain); paint('copper', [0.78, 0.46, 0.26], T.metal); paint('boxBlue', [0.16, 0.36, 0.72], T.plain); paint('romex', [0.92, 0.84, 0.30], T.plain);
  paint('ladder', [0.92, 0.50, 0.10], T.ladder); paint('alu', [0.74, 0.76, 0.78], T.metal); paint('steel', [0.42, 0.44, 0.46], T.metal, 0, 'clank');
  paint('saw', [0.20, 0.30, 0.42], T.metal); paint('sawTop', [0.66, 0.68, 0.70], T.metal); paint('blade', [0.82, 0.84, 0.86], T.metal); paint('fence', [0.92, 0.78, 0.12], T.metal);
  paint('yellow', [0.95, 0.76, 0.10], T.plain, 0, 'clank'); paint('black', [0.08, 0.08, 0.09], T.plain); paint('red', [0.78, 0.12, 0.10], T.metal, 0, 'clank'); paint('redGlow', [1.0, 0.2, 0.1], T.glow);
  paint('green', [0.3, 1.0, 0.4], T.glow); paint('halogen', [1.0, 0.92, 0.72], T.glow); paint('bulb', [1.0, 0.86, 0.60], T.glow);
  paint('bucket', [0.90, 0.90, 0.88], T.plain, 0, 'rattle'); paint('mud', [0.82, 0.82, 0.78], T.plain); paint('canBlue', [0.20, 0.34, 0.60], T.metal, 0, 'clank');
  paint('carton', [0.72, 0.58, 0.40], T.wood, 1, 'crinkle'); paint('cartonB', [0.62, 0.48, 0.32], T.wood, 1, 'crinkle'); paint('cabinet', [0.86, 0.82, 0.72], T.wood, 2); paint('counter', [0.60, 0.48, 0.30], T.wood, 2);
  paint('cord', [0.95, 0.42, 0.08], T.plain); paint('hose', [0.14, 0.30, 0.70], T.plain); paint('tub', [0.94, 0.94, 0.96], T.plain); paint('tarp', [0.14, 0.30, 0.62], T.weave, 1, 'crinkle');
  paint('pencil', [0.80, 0.14, 0.10], T.plain); paint('lead', [0.16, 0.16, 0.17], T.plain); paint('level', [0.90, 0.20, 0.12], T.metal); paint('vial', [0.75, 1.0, 0.3], T.glow);
  paint('vac', [0.12, 0.12, 0.13], T.plain); paint('vacRed', [0.72, 0.10, 0.08], T.plain); paint('duct', [0.70, 0.72, 0.74], T.metal); paint('nozzle', [0.86, 0.72, 0.20], T.metal);

  const boxes = [];
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => { const b = { x0, y0, z0, x1, y1, z1, mat, color: C[color], pat: pat || AUTO[color] || 0, cut: CUT[color] || 0 }; boxes.push(b); return b; };
  // a box given along a wall: ax 'x' (the wall runs along x: a is x, t is z) or 'z' (a is z, t is x)
  const ab = (ax, a0, a1, t0, t1, y0, y1, mat, color) => ax === 'x' ? box(a0, y0, t0, a1, y1, t1, mat, color) : box(t0, y0, a0, t1, y1, a1, mat, color);
  const round = (cx, cz, r, y0, y1, mat, color) => { const a = r * 0.6; box(cx - r, y0, cz - a, cx + r, y1, cz + a, mat, color); box(cx - a, y0, cz + a, cx + a, y1, cz + r, mat, color); box(cx - a, y0, cz - r, cx + a, y1, cz - a, mat, color); };
  // a board leaning along z: between the line (z0, y0) -> (z1, y1) and the same line t lower
  const leanZ = (x0, x1, z0, y0, z1, y1, t, mat, color) => { const b = box(x0, Math.min(y0, y1) - t, Math.min(z0, z1), x1, Math.max(y0, y1), Math.max(z0, z1), mat, color);
    b.planes = [MeshKit.slope(2, z0, y0, z1, y1, true), MeshKit.slope(2, z0, y0 - t, z1, y1 - t, false)]; return b; };
  // A flat plate with holes in it (as the den's): thin along ax ('x', 'y' or 'z'), from t0 to t1; across it a0..a1 and b0..b1 (a z
  // plate: x then y; an x plate: z then y; a y plate: x then z). holes: [[a0, a1, b0, b1], ...]. Gives back its boxes.
  function plate(ax, t0, t1, a0, a1, b0, b1, holes, mat, color) {
    const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), uniq = l => [...new Set(l)].sort((p, q) => p - q), made = [];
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
      if (ax === 'z') made.push(box(u0, r.b0, t0, u1, r.b1, t1, mat, color));
      else if (ax === 'x') made.push(box(t0, r.b0, u0, t1, r.b1, u1, mat, color));
      else made.push(box(u0, t0, r.b0, u1, t1, r.b1, mat, color));
    }
    return made;
  }
  // what is left of lo..hi with the stretches `outs` taken away
  const runs = (lo, hi, outs) => { let s = [[lo, hi]]; for (const [a, b] of outs) s = s.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, Math.min(a, q)], [Math.max(b, p), q]].filter(r => r[1] - r[0] > 0.01)); return s; };
  // A stud wall: ax 'x' (it runs along x, its band z t..t+10) or 'z'; a0..a1 its length; y its floor. o:
  //   gaps [[a, b, top]]   a doorway: no bottom plate or studs, a stud each side, a header at `top` when that is under the top plates
  //   cut [[a, b]], cutB   the top plates (the bottom plate) left out there: a shaft
  //   notch                every stud open at the foot (2 to 10.5): a crawl way along the wall
  //   holes { a: [[y0, y1]] }   the stud at `a` open there too (heights over the wall's own floor)
  //   skip [a]             no stud there;   ends [bool, bool]   a stud at each end (both, if not given)
  function wall(ax, t, a0, a1, y, o = {}) {
    const gaps = o.gaps || [], skip = o.skip || [], holes = o.holes || {}, ends = o.ends || [true, true], t1 = t + 10;
    for (const [p, q] of runs(a0, a1, gaps.map(g => [g[0], g[1]]).concat(o.cutB || []))) ab(ax, p, q, t, t1, y, y + 2, 'W', 'plate');
    for (const [p, q] of runs(a0, a1, o.cut || [])) ab(ax, p, q, t, t1, y + H0 - 8, y + H0, 'W', 'plate');
    const at = [];
    if (ends[0]) at.push(a0 + 2);
    if (ends[1]) at.push(a1 - 2);
    for (let g = Math.ceil((a0 + 6) / 40) * 40; g <= a1 - 6; g += 40) at.push(g);
    for (const g of gaps) { at.push(g[0] - 2, g[1] + 2); if (g[2] < H0 - 8) ab(ax, g[0] - 4, g[1] + 4, t, t1, y + g[2], y + g[2] + 8, 'W', 'plate'); }
    for (const g of [...new Set(at)]) {
      if (skip.includes(g) || gaps.some(q => g > q[0] - 1 && g < q[1] + 1)) continue;
      const open = (o.notch ? [[2, 10.5]] : []).concat(holes[g] || []).sort((p, q) => p[0] - q[0]);
      let lo = 2;
      for (const [p, q] of open) { if (p > lo) ab(ax, g - 2, g + 2, t, t1, y + lo, y + p, 'W', 'stud'); lo = q; }
      ab(ax, g - 2, g + 2, t, t1, y + lo, y + H0 - 8, 'W', 'stud');
    }
  }
  // ledges in a bay: 14 wide, 2 thick, their tops from y0 up to y1 about 12 apart, alternately at the low end and the high end
  // of a0..a1; the top one at the low end (last 0) or the high end (last 1)
  function rungs(ax, t0, t1, a0, a1, y0, y1, last, color) {
    const n = Math.max(1, Math.round((y1 - y0) / 12)), s = (y1 - y0) / n;
    for (let i = 1; i <= n; i++) { const hi = (n - i) % 2 ? !last : !!last, y = y0 + s * i; if (hi) ab(ax, a1 - 14, a1, t0, t1, y - 2, y, 'W', color || 'block'); else ab(ax, a0, a0 + 14, t0, t1, y - 2, y, 'W', color || 'block'); }
  }

  // ---- what the modes and js/worksite.js read, filled in as the house is built ----
  const vents = [], nests = [], pickups = [], finds = [], zones = [], wires = [];
  const site = { fresh: [] };
  const Z = (name, x0, y0, z0, x1, y1, z1) => zones.push({ name, x0, y0, z0, x1, y1, z1 });
  const vent = (x, y, z, zone) => vents.push({ x, y, z, zone });
  const heart = (x, y, z) => pickups.push({ kind: 'health', x, y, z });
  const find = (x, y, z, want) => finds.push(want ? { x, y, z, tier: 1, foot: true, want } : { x, y, z, tier: 1, foot: true });
  const fresh = list => { for (const b of list) { b.fresh = true; b.cut = 1; site.fresh.push(b); } return list; };

  // ================= the shell: slab, sheathing, the roof deck =================
  box(-14, -10, -14, W0 + 14, 0, D0 + 14, 'S', 'slab');
  box(-14, ROOF, -14, W0 + 14, ROOF + 10, D0 + 14, 'S', 'deck');
  box(-14, 0, -14, W0 + 14, ROOF, -10, 'S', 'sheath'); box(-14, 0, D0 + 10, W0 + 14, ROOF, D0 + 14, 'S', 'sheath');
  box(-14, 0, -10, -10, ROOF, D0 + 10, 'S', 'sheath'); box(W0 + 10, 0, -10, W0 + 14, ROOF, D0 + 10, 'S', 'sheath');
  // the outer walls, both storeys (their corners left open: the crawl way goes round them)
  wall('x', -10, -10, W0 + 10, 0, { notch: true, ends: [false, false], cut: [[82, 118]] });                                  // north: the shaft's bay
  wall('x', D0, -10, W0 + 10, 0, { notch: true, ends: [false, false], gaps: [[100, 190, 210]] });                            // south: the front door's opening
  wall('z', -10, 0, D0, 0, { notch: true, ends: [false, false], skip: [280, 320] });                                         // west: a window opening
  wall('z', W0, 0, D0, 0, { notch: true, ends: [false, false], cut: [[282, 318]], holes: { 320: [[26, 34]] } });              // east: the shaft's bay
  wall('x', -10, -10, W0 + 10, UP, { notch: true, ends: [false, false], cutB: [[82, 118]], cut: [[122, 158]], holes: { 120: [[128, 136]] } });
  wall('x', D0, -10, W0 + 10, UP, { notch: true, ends: [false, false] });
  wall('z', -10, 0, D0, UP, { notch: true, ends: [false, false] });
  wall('z', W0, 0, D0, UP, { notch: true, ends: [false, false], cutB: [[282, 318]], skip: [80, 120] });                        // (a window opening over the bath)
  // the band between the storeys (rim joist and blocking), left open at the shafts
  for (const [p, q] of runs(-10, W0 + 10, [[82, 118]])) box(p, H0, -10, q, UP, 0, 'W', 'joist');
  box(-10, H0, D0, W0 + 10, UP, D0 + 10, 'W', 'joist');
  box(-10, H0, 0, 0, UP, D0, 'W', 'joist');
  for (const [p, q] of runs(0, D0, [[282, 318]])) box(W0, H0, p, W0 + 10, UP, q, 'W', 'joist');
  // the front door's opening, boarded from outside; the window openings, wrapped
  box(100, 0, D0 + 8, 190, 210, D0 + 10, 'S', 'ply');
  box(-10, 80, 244, 0, 88, 356, 'W', 'plate'); box(-10, 212, 244, 0, 220, 356, 'W', 'plate'); box(-10, 88, 244, -9.5, 212, 356, 'S', 'wrap');
  box(W0, UP + 80, 44, W0 + 10, UP + 88, 156, 'W', 'plate'); box(W0, UP + 212, 44, W0 + 10, UP + 220, 156, 'W', 'plate'); box(W0 + 9.5, UP + 88, 44, W0 + 10, UP + 212, 156, 'S', 'wrap');
  // insulation batts already in a few outer bays (soft; one torn at the foot: a place to stand hidden)
  for (const [a, b, y] of [[162, 198, 2], [202, 238, 34], [362, 398, 2]]) box(-10, y, a, 0, 236, b, 'W', 'pinkBatt');
  for (const g of [200, 240]) box(g + 2, 2, D0, g + 38, 236, D0 + 10, 'W', 'pinkBatt');
  for (const g of [0, 40]) box(W0, 12, g + 2, W0 + 10, 236, g + 38, 'W', 'pinkBatt');

  // ================= the ground floor's inner walls =================
  wall('z', 250, 0, D0, 0, {});                                                         // WA: hall | kitchen and living room, bare
  wall('z', 310, 0, D0, 0, { notch: true, skip: [160] });                               // WB: hall | utility (bare) and the finished room
  wall('x', 160, 0, 250, 0, {});                                                        // WC: kitchen | living room, bare but for one sheet
  wall('x', 160, 320, W0, 0, { notch: true, ends: [false, true], gaps: [[336, 384, 204]], skip: [386, 400] });      // WD: utility | the finished room; the door's pocket at 388-436
  box(384, 2, 160, 388, 236, 162.5, 'W', 'stud'); box(384, 2, 167.5, 388, 236, 170, 'W', 'stud');                   // (the pocket's split stud)
  // drywall. The kitchen: its north wall whole (two outlet cut-outs and the hole for the sink's pipes), the west wall's lower course
  fresh(plate('z', 0, 2, 0, 250, 0, H0, [[66, 74, 28, 38], [148, 156, 40, 50], [204, 211, 110, 120]], 'S', 'fresh'));
  fresh(plate('x', 0, 2, 0, 160, 0, 122, [[86, 94, 28, 38]], 'S', 'fresh'));
  fresh(plate('z', 158, 160, 80, 200, 0, H0, [], 'S', 'fresh'));                        // one sheet on the kitchen's side of WC
  // the finished room: taped inside on all four walls and the ceiling; fresh on the hall's and the utility's side
  fresh(plate('x', 308, 310, 160, D0, 0, H0, [], 'S', 'fresh'));
  plate('x', 320, 322, 170, D0, 0, H0, [[226, 233, 28, 38]], 'S', 'taped');
  fresh(plate('z', 158, 160, 320, W0, 0, H0, [[336, 384, 0, 204]], 'S', 'fresh'));
  plate('z', 170, 172, 320, W0, 0, H0, [[336, 384, 0, 204], [468, 476, 28, 38]], 'S', 'taped');
  plate('z', 418, 420, 320, W0, 0, H0, [[446, 453, 28, 38]], 'S', 'taped');
  plate('x', 558, 560, 170, D0, 0, H0, [[286, 293, 28, 38]], 'S', 'taped');
  plate('y', 242, 244, 320, W0, 170, D0, [[510, 546, 204, 236]], 'S', 'taped');          // its ceiling, the hatch's hole over the closet
  // ledges inside the walls: a step up to each cut-out, and the shafts
  rungs('x', -10, 0, 42, 78, 2, 26, 1);                                                 // north wall, to the outlet at x 66-74
  rungs('x', -10, 0, 122, 158, 2, 38, 1);                                               // to the sink's hole
  rungs('x', -10, 0, 202, 238, 2, 108, 0);                                              // to the outlet over the counter
  rungs('x', -10, 0, 82, 118, 2, 396, 1);                                               // THE SHAFT: up through the plates to the prize room's stud
  rungs('z', -10, 0, 82, 118, 2, 26, 0);                                                // west wall, to its outlet
  rungs('z', 310, 320, 202, 238, 2, 26, 1);                                             // WB, to the finished room's outlet
  rungs('x', 160, 170, 442, 478, 2, 26, 1);                                             // WD
  rungs('x', D0, D0 + 10, 442, 478, 2, 26, 0);                                          // south wall
  box(W0, 24, 282, W0 + 10, 26, 318, 'W', 'block');                                     // east wall: a fire block, the outlet over it, the shaft from it
  rungs('z', W0, W0 + 10, 322, 358, 2, 26, 0);
  rungs('z', W0, W0 + 10, 282, 318, 26, UP, 0);
  // the pocket door (open: in its pocket; js/worksite.js slides it)
  site.door = box(381, 2, 163, 435, 202, 167, 'W', 'door');                             // (its edge shows in the doorway: that is where it is worked)
  // cables and boxes behind the kitchen's drywall, for the look of it
  box(42, 110, -9, 48, 120, -2, 'S', 'boxBlue'); box(232, 150, -9, 238, 160, -2, 'S', 'boxBlue');
  box(60, 38, -6, 61.2, 236, -4.8, 'D', 'romex'); box(60, 180, -6, 214, 181.2, -4.8, 'D', 'romex'); box(213, 120, -6, 214.2, 181, -4.8, 'D', 'romex');
  box(151, 2, -8, 153, 44, -6, 'D', 'copper'); box(151, 44, -8, 153, 46, 3, 'D', 'copper'); box(126, 2, -5, 130, 46, -1, 'D', 'pvc');

  // ================= the joists between the storeys, and the floor laid on them =================
  for (let g = 40; g <= 400; g += 40) {
    box(0, H0, g - 2, 260, UP - 2, g + 2, 'W', 'joist'); box(310, H0, g - 2, W0, UP - 2, g + 2, 'W', 'joist');
    if (g === 40 || g === 400) box(260, H0, g - 2, 310, UP - 2, g + 2, 'W', 'joist');
  }
  box(0, UP - 2, 0, 250, UP, 200, 'S', 'subfloor'); box(0, UP - 2, 200, 120, UP, D0, 'S', 'subfloor');       // west: the north bedroom, and a strip down the west wall
  box(260, UP - 2, 0, 310, UP, 58, 'S', 'subfloor'); box(260, UP - 2, 400, 310, UP, D0, 'S', 'subfloor');    // the landing; a strip across the south end
  plate('y', UP - 2, UP, 320, W0, 0, 160, [[530, 560, 0, 15]], 'S', 'subfloor');                               // the bath, the chase's hole in its corner
  box(320, UP - 2, 160, 440, UP, 300, 'S', 'subfloor');                                                       // the loft's laid part
  // over the living room: bare joists, one plank the long way, one scrap of sheet (where the air jet throws you)
  box(194, UP - 2, 280, 206, UP, D0, 'W', 'plank');
  box(140, UP - 2, 214, 180, UP, 290, 'S', 'subfloor');
  // the loft's trenches (their floor is the finished room's ceiling): a block in each to step out by
  for (const g of [172, 202, 242, 282, 322, 362, 402]) box(g === 202 ? 448 : 470, H0, g, g === 202 ? 460 : 482, H0 + 11, Math.min(g + 36, g === 172 ? 198 : D0), 'W', 'block');
  for (const g of [322, 362, 402]) box(380, H0, g, 392, H0 + 11, Math.min(g + 36, D0), 'W', 'block');
  box(380, H0, 300, 392, H0 + 11, 318, 'W', 'block');
  // the hatch's cover: a scrap of sheet over the hole (open: slid west of it; js/worksite.js slides it)
  site.hatch = box(466, H0, 203, 506, H0 + 2, 237, 'W', 'ply');

  // ================= the stair: 24 risers of 11.2, no railing; a plank up its east side =================
  const RISE = UP / 24, RUN = 342 / 23;
  for (let j = 1; j <= 23; j++) box(260, RISE * j - 3, 400 - RUN * j, 296, RISE * j, 400 - RUN * (j - 1), 'W', 'tread');
  for (let j = 1; j <= 24; j++) box(260, RISE * (j - 1), 399 - RUN * (j - 1), 296, j < 24 ? RISE * j - 3 : UP - 2, 400 - RUN * (j - 1), 'W', 'tread');      // the risers (a walking jump would carry him under an open tread)
  for (const x of [260, 294]) { const b = box(x, 0, 58, x + 2, UP, 400, 'W', 'plate'), top = 342 * RISE / RUN - 3; b.planes = [MeshKit.slope(2, 400, -3, 58, top, true), MeshKit.slope(2, 400, -17, 58, top - 14, false)]; }
  leanZ(298, 308, 400, 0, 58, UP, 3, 'S', 'plank');
  box(264, 0, 300, 292, 10, 392, 'W', 'fresh');                                          // a pile of drywall under it
  // the plank across the stairwell (js/worksite.js: kicked, it falls onto the stair)
  site.bridge = box(250, UP + 2, 214, 320, UP + 4, 226, 'W', 'plank');

  // ================= upstairs: its inner walls =================
  wall('z', 250, 0, D0, UP, {}); wall('z', 310, 0, D0, UP, {});
  wall('x', 200, 0, 250, UP, { notch: true, gaps: [[40, 80, 204]] });                    // between the bedrooms: fresh on both sides
  fresh(plate('z', 198, 200, 0, 250, UP, TOP, [[40, 80, UP, UP + 204]], 'S', 'fresh'));
  fresh(plate('z', 210, 212, 0, 250, UP, TOP, [[40, 80, UP, UP + 204]], 'S', 'fresh'));
  wall('x', 160, 320, W0, UP, { gaps: [[340, 380, 204]] });                              // bath | loft: fresh on the loft's side
  fresh(plate('z', 170, 172, 320, W0, UP, TOP, [[340, 380, UP, UP + 204]], 'S', 'fresh'));
  // the north wall: fresh over the north bedroom (an outlet cut-out; the prize room's slot), backer board in the bath
  fresh(plate('z', 0, 2, 0, 250, UP, TOP, [[66, 74, UP + 28, UP + 38], [132, 146, UP + 132, UP + 138]], 'S', 'fresh'));
  plate('z', 0, 2, 320, W0, UP, TOP, [], 'S', 'backer');
  rungs('x', -10, 0, 42, 78, UP + 2, UP + 26, 1);
  box(122, UP + 126, -10, 158, UP + 128, 0, 'W', 'block');                               // the prize room's floor (y 396)
  rungs('x', -10, 0, 122, 158, UP + 128, TOP, 1);                                        // and on up to the top of the wall
  // the slot's cover (shut; js/worksite.js slides it aside)
  site.cover = box(130, UP + 130, 2, 148, UP + 140, 2.6, 'S', 'boxBlue');
  // a sheet of plywood stood by the loft's doorway (js/worksite.js: its prop kicked out, it falls across the doorway)
  site.ply = box(384, UP, 172, 428, UP + 206, 174, 'W', 'ply');
  box(428, UP, 174, 431, UP + 40, 177, 'W', 'block');                                    // (its prop)

  // ================= the ceiling joists (the top catwalk), a board across them, the long plank up to them =================
  box(0, TOP, 0, W0, CJ, 4, 'W', 'joist'); box(0, TOP, D0 - 4, W0, CJ, D0, 'W', 'joist');
  for (let g = 40; g <= 400; g += 40) box(0, TOP, g - 2, W0, CJ, g + 2, 'W', 'joist');
  box(236, CJ, 0, 244, CJ + 2, D0, 'W', 'plank');
  leanZ(54, 66, 414, UP, 122, CJ, 3, 'S', 'plank');
  // an extension ladder in the loft, up to the joists
  box(400, UP, 243, 403, CJ + 10, 246, 'W', 'alu'); box(421, UP, 243, 424, CJ + 10, 246, 'W', 'alu');
  for (let y = UP + 20; y < CJ; y += 30) box(403, y, 244, 421, y + 2, 246, 'W', 'alu');

  // ================= the living room =================
  // the stepladder in the middle (site.ladder: up as built; lying, js/worksite.js's other set), the rocket's place on its top
  {
    const up = [], down = [];
    for (const [x, z] of [[188, 288], [209, 288], [188, 309], [209, 309]]) up.push(box(x, 0, z, x + 3, 186, z + 3, 'W', 'ladder'));
    up.push(box(188, 186, 288, 212, 190, 312, 'W', 'ladder'));
    for (let y = 30; y < 180; y += 30) up.push(box(191, y, 288, 209, y + 2, 293, 'W', 'alu'));
    up.push(box(191, 100, 309, 209, 102, 312, 'W', 'alu'));
    for (const z of [288, 309]) down.push(box(14, 0, z, 200, 3, z + 3, 'W', 'ladder'));
    for (let x = 30; x < 180; x += 30) down.push(box(x, 0, 291, x + 2, 5, 309, 'W', 'alu'));
    down.push(box(10, 0, 288, 14, 24, 312, 'W', 'ladder'));
    site.ladder = { up, down };
  }
  // the table saw on its stand, lumber stacked as steps up to it, its pedal on the floor
  box(20, 86, 196, 100, 90, 250, 'S', 'sawTop'); box(38, 40, 206, 82, 86, 240, 'S', 'saw');
  for (const [x, z] of [[20, 196], [96, 196], [20, 246], [96, 246]]) box(x, 0, z, x + 4, 86, z + 4, 'S', 'steel');
  site.blade = box(48, 90, 222, 72, 97, 224, 'S', 'blade'); box(20, 90, 244, 100, 95, 248, 'S', 'fence');
  for (let i = 1; i <= 7; i++) box(100 + (7 - i) * 11, 0, 200, 100 + (8 - i) * 11, 12 * i, 246, 'W', 'plank');
  site.pedal = box(104, 0, 252, 114, 3, 260, 'S', 'yellow');
  // the compressor by the kitchen's wall, its hose, and the nozzle on the floor that blows whoever steps on it up to the joists
  box(200, 8, 176, 244, 34, 196, 'S', 'red'); box(204, 0, 178, 210, 8, 194, 'S', 'black'); box(234, 0, 178, 240, 8, 194, 'S', 'black'); box(214, 34, 180, 230, 46, 192, 'S', 'black');
  box(236, 0, 196, 237.5, 1.5, 256, 'D', 'hose');
  site.jet = box(230, 0, 254, 242, 1.5, 266, 'S', 'nozzle'); site.jet.launch = [-25, 330, 0];
  // the nail gun on the floor, aimed east along z 410, across the hall's south end by the foot of the stair (js/worksite.js fires it)
  site.nailer = box(96, 0, 405, 116, 8, 415, 'S', 'yellow'); box(100, 8, 407, 108, 16, 413, 'S', 'black'); box(92, 0, 408, 96, 5, 412, 'S', 'black');
  // the halogen work light on its stand, mud buckets, a bundle of 2x4s on the upstairs strip's edge (js/worksite.js: pushed off)
  box(28, 0, 392, 32, 140, 396, 'S', 'yellow'); box(18, 0, 393, 42, 2, 395, 'S', 'yellow'); box(29, 0, 382, 31, 2, 406, 'S', 'yellow');
  box(20, 140, 388, 40, 158, 394, 'S', 'yellow'); box(22, 142, 387.5, 38, 156, 388, 'D', 'halogen');
  round(40, 340, 14, 0, 37, 'S', 'bucket'); round(72, 352, 14, 0, 37, 'S', 'bucket'); box(32, 37, 332, 48, 37.5, 348, 'D', 'mud');
  site.bundle = [box(98, UP, 320, 118, UP + 8, 380, 'W', 'plank'), box(98, UP + 8, 322, 118, UP + 16, 378, 'W', 'plank')];
  // a stack of drywall leaning on the hall's studs; tools left on the floor
  { const b = box(232, 0, 200, 250, 120, 250, 'S', 'fresh'); b.planes = [MeshKit.slope(0, 232, 0, 250, 120, true)]; }
  box(150, 0, 386, 158, 5, 394, 'S', 'yellow');                                          // a tape measure
  box(60, 0, 272, 78, 0.8, 273.6, 'S', 'pencil'); box(78, 0, 272.4, 79, 0.8, 273.2, 'D', 'lead');      // a carpenter's pencil
  box(40, 0, 370, 90, 6, 373, 'S', 'level'); box(62, 2, 369.8, 68, 4, 370, 'D', 'vial');         // a level, on edge
  box(24, 0, 300, 25.2, 1.2, 392, 'D', 'cord'); box(24, 0, 300, 120, 1.2, 301.2, 'D', 'cord');

  // ================= the kitchen =================
  box(164, 0, 2, 244, 88, 62, 'W', 'cabinet'); box(162, 88, 2, 246, 90, 64, 'W', 'counter');                  // base cabinets on the north wall
  box(200, 90, 4, 216, 100, 16, 'S', 'red');                                             // a toolbox on them, under the outlet
  for (let i = 1; i <= 6; i++) box(92 + (i - 1) * 12, 0, 30, 104 + (i - 1) * 12, 13 * i, 62, 'W', i % 2 ? 'carton' : 'cartonB');      // flooring cartons: steps up to the counter
  box(60, 0, 2, 80, 14, 14, 'W', 'carton'); box(134, 0, 4, 146, 13, 18, 'W', 'cartonB'); box(146, 0, 4, 160, 26, 18, 'W', 'carton');   // steps to the outlet and to the sink's hole
  box(2, 0, 82, 14, 14, 102, 'W', 'carton');
  // a cabinet on its back in the middle of the floor: open on top, a place to wait in
  box(60, 0, 90, 130, 2, 140, 'W', 'cabinet'); box(60, 2, 90, 130, 40, 92, 'W', 'cabinet'); box(60, 2, 138, 130, 40, 140, 'W', 'cabinet');
  box(60, 2, 92, 62, 40, 138, 'W', 'cabinet'); box(128, 2, 92, 130, 40, 138, 'W', 'cabinet'); box(62, 2, 112, 128, 14, 118, 'W', 'shelf');
  box(236, 150, 150, 244, 162, 160, 'S', 'yellow'); box(237, 152, 149.5, 243, 160, 150, 'D', 'halogen');      // a clamp light on a stud

  // ================= the utility room =================
  // the spider box (temporary power): its breaker's handle on the west side (js/worksite.js), cords from it
  box(520, 0, 70, 550, 30, 100, 'S', 'yellow'); site.breaker = box(517, 8, 80, 520, 16, 90, 'S', 'black'); box(519.5, 20, 76, 520, 24, 80, 'D', 'green');
  box(420, 0, 84, 520, 1.2, 85.2, 'D', 'cord'); box(535, 0, 100, 536.2, 1.2, 158, 'D', 'cord');
  // the shop vac and its hose (js/worksite.js: switched on, the nozzle in the hall takes whoever is at it and the vac throws them out here)
  round(356, 128, 18, 6, 50, 'S', 'vac'); box(344, 50, 116, 368, 58, 140, 'S', 'vacRed'); for (const [x, z] of [[342, 114], [366, 114], [342, 138], [366, 138]]) box(x, 0, z, x + 4, 6, z + 4, 'S', 'black');
  site.vacSwitch = box(352, 10, 108, 360, 18, 110, 'S', 'yellow');
  box(322, 0, 124, 338, 1.5, 126, 'D', 'vac'); box(296, 0, 124, 310, 7, 131, 'S', 'vac');                     // the hose on the floor, its nozzle in the hall under the stair
  // bundles of insulation: soft, big, something to climb and to stand behind
  box(400, 0, 20, 470, 40, 60, 'W', 'pinkBatt'); box(410, 40, 22, 468, 80, 58, 'W', 'pinkBatt'); box(470, 0, 20, 500, 40, 60, 'W', 'pinkBatt');
  box(330, 0, 20, 350, 13, 50, 'W', 'carton'); box(350, 0, 20, 380, 26, 50, 'W', 'cartonB'); box(380, 0, 20, 400, 40, 50, 'W', 'carton');
  // the plumber's chase in the north-east corner: the stack, and three ledges down from the hole in the bath's floor, 68 at a time,
  // each with a wall or a board to stop him over it (he falls 50 cm forward in such a drop): bath -> A (go south) -> B (go north,
  // under A) -> C -> the floor. None of it grips: a way down only.
  box(526, 0, 0, 530, TOP, 4, 'S', 'pvc');
  box(530, 198, 0, 560, 200, 15, 'S', 'pvc'); box(530, 200, 0, 531.5, 208, 15, 'S', 'copper');                 // A, a lip on its west edge
  box(530, 132, 15, 560, 134, 30, 'S', 'pvc'); box(530, 134, 30, 560, 206, 31.5, 'S', 'ply'); box(530, 134, 15, 531.5, 142, 30, 'S', 'copper');      // B, the board that stops him, a lip
  box(530, 66, 0, 560, 68, 15, 'S', 'pvc');                                                                    // C
  // a frayed cable by the spider box, one in the loft, one inside the kitchen's wall
  wires.push({ x: 548, y: 3, z: 110 }, { x: 500, y: UP + 30, z: D0 - 3 }, { x: 228, y: 60, z: -5 });
  box(547.4, 0, 100, 548.6, 4, 110, 'D', 'romex'); box(499.4, UP + 2, D0 - 3.6, 500.6, UP + 30, D0 - 2.4, 'D', 'romex'); box(227.4, 60, -6, 228.6, 236, -4.8, 'D', 'romex');

  // ================= the finished room =================
  // the closet in its north-east corner (the hatch over it), a shelf under the hatch, cartons down from the shelf
  plate('x', 498, 500, 172, 240, 0, 242, [[200, 236, 0, 204]], 'S', 'taped'); box(498, 0, 240, 558, 242, 242, 'S', 'taped');
  box(500, 168, 196, 558, 170, 240, 'W', 'shelf'); box(500, 170, 196, 530, 178, 198, 'W', 'shelf');
  box(530, 0, 172, 558, 110, 196, 'W', 'carton'); box(502, 0, 172, 530, 55, 196, 'W', 'cartonB');
  // paint cans as steps to two of the outlets, a drop cloth, a stepstool
  round(332, 222, 6, 0, 12, 'S', 'canBlue'); round(331, 234, 8.5, 0, 19, 'S', 'canBlue');
  round(440, 408, 6, 0, 12, 'S', 'canBlue'); round(451, 409, 8.5, 0, 19, 'S', 'canBlue');
  box(380, 0, 260, 470, 0.4, 340, 'D', 'tarp');
  box(400, 0, 380, 430, 22, 400, 'S', 'steel'); box(404, 22, 384, 426, 24, 396, 'S', 'black');

  // ================= upstairs things =================
  // the north bedroom: a second halogen on the floor, a step to its outlet, offcuts
  box(20, UP, 20, 40, UP + 16, 28, 'S', 'yellow'); box(22, UP + 2, 28, 38, UP + 14, 28.5, 'D', 'halogen');
  box(60, UP, 2, 80, UP + 14, 14, 'W', 'carton');
  box(170, UP, 120, 230, UP + 10, 190, 'W', 'fresh'); box(180, UP + 10, 130, 226, UP + 18, 186, 'W', 'fresh');
  // the bath: the tub (a board leant inside it to get out by), tile boxes as steps to its rim, a bare bulb
  box(330, UP, 100, 400, UP + 10, 158, 'S', 'tub'); box(330, UP + 10, 100, 400, UP + 50, 103, 'S', 'tub'); box(330, UP + 10, 155, 400, UP + 50, 158, 'S', 'tub');
  box(330, UP + 10, 103, 333, UP + 50, 155, 'S', 'tub'); box(397, UP + 10, 103, 400, UP + 50, 155, 'S', 'tub');
  { const b = box(336, UP + 10, 120, 394, UP + 50, 132, 'S', 'plank'); b.planes = [MeshKit.slope(0, 336, UP + 10, 394, UP + 50, true), MeshKit.slope(0, 336, UP + 7, 394, UP + 47, false)]; }
  for (let i = 1; i <= 3; i++) box(330 + (i - 1) * 12, UP, 86, 342 + (i - 1) * 12, UP + 12 * i, 100, 'W', i % 2 ? 'carton' : 'cartonB');
  box(366, UP, 86, 400, UP + 38, 100, 'W', 'cartonB');
  // the loft: a pile of plywood on the laid part
  box(330, UP, 180, 395, UP + 12, 290, 'W', 'ply'); box(336, UP + 12, 186, 392, UP + 22, 284, 'W', 'ply');
  // bare bulbs on a string down the stairwell
  box(284, TOP - 40, 209, 286, TOP, 211, 'D', 'cord'); box(282, TOP - 46, 207, 288, TOP - 40, 213, 'D', 'bulb');
  box(448, TOP - 30, 79, 450, TOP, 81, 'D', 'cord'); box(446, TOP - 36, 77, 452, TOP - 30, 83, 'D', 'bulb');
  box(409, H0 - 24, 299, 411, H0 - 2, 301, 'D', 'cord'); box(407, H0 - 30, 297, 413, H0 - 24, 303, 'D', 'bulb');      // and one in the finished room

  // ================= where things lie (the Deathmatch deals them; `want`: that place always holds that thing) =================
  find(200, 193, 300, 'rocket');                 // on the stepladder's top
  find(140, UP + 131, -5, 'poison');             // the prize room in the north wall
  find(285, CJ + 3, 200, 'rifle');               // on a ceiling joist over the stairwell
  find(120, 3, 290); find(60, 93, 210); find(20, 3, 404); find(278, 13, 345); find(40, 3, 60); find(182, 93, 40); find(95, 5, 126);
  find(500, 3, 130); find(440, 83, 40); find(440, 3, 300); find(540, 173, 220); find(315, 5, 300); find(565, 5, 260); find(20, 5, -5);
  find(285, UP + 3, 25); find(150, UP + 3, 100); find(30, UP + 3, 380); find(160, UP + 3, 250); find(365, UP + 13, 112); find(450, UP + 3, 60);
  find(360, UP + 25, 230); find(500, H0 + 3, 340); find(285, UP + 7, 220); find(520, 3, 400); find(100, UP + 3, 300);
  heart(230, 3, 100); heart(540, 3, 20); heart(340, 3, 190); heart(200, UP + 3, 30); heart(540, UP + 3, 130); heart(400, H0 + 3, 380);
  // where roaches come out, and (for a Hunt in it) a few nests
  vent(-5, 2, 140, 'Inside the walls'); vent(300, 2, -5, 'Inside the walls'); vent(565, 2, 380, 'Inside the walls'); vent(315, 2, 400, 'Inside the walls');
  vent(120, 0, 405, 'The living room'); vent(450, 0, 20, 'The utility room'); vent(30, UP, 30, 'The north bedroom'); vent(520, H0, 300, 'The loft');
  nests.push({ x: 565, y: 2, z: 200, zone: 'Inside the walls' }, { x: 20, y: 2, z: -5, zone: 'Inside the walls' }, { x: 540, y: H0, z: 410, zone: 'The loft' });

  Z('The prize room', 122, UP + 128, -10, 158, TOP, 0);
  Z('Inside the walls', -10, 0, -10, W0 + 10, ROOF, 0); Z('Inside the walls', -10, 0, D0, W0 + 10, ROOF, D0 + 10); Z('Inside the walls', -10, 0, 0, 0, ROOF, D0); Z('Inside the walls', W0, 0, 0, W0 + 10, ROOF, D0);
  Z('Inside the walls', 310, 0, 160, 320, H0, D0); Z('Inside the walls', 320, 0, 160, W0, H0, 170); Z('Inside the walls', 0, UP, 200, 250, TOP, 210);
  Z('On the ceiling joists', 0, TOP, 0, W0, ROOF, D0);
  Z('The closet', 500, 0, 172, 558, 242, 240); Z('The finished room', 322, 0, 172, 558, 242, 418);
  Z('Under the stair', 260, 0, 58, 310, 250, 400); Z('The hall', 260, 0, 0, 310, H0, D0);
  Z('The kitchen', 0, 0, 0, 250, H0, 160); Z('The living room', 0, 0, 170, 250, H0, D0); Z('The utility room', 320, 0, 0, W0, H0, 160);
  Z('Between the floors', 0, H0, 0, W0, UP, D0);
  Z('The stairwell', 250, UP, 58, 320, TOP, 400); Z('The landing', 250, UP, 0, 320, TOP, 58);
  Z('The north bedroom', 0, UP, 0, 250, TOP, 198); Z('The south bedroom', 0, UP, 212, 250, TOP, D0);
  Z('The bath', 320, UP, 0, W0, TOP, 160); Z('The loft', 320, H0, 170, W0, TOP, D0);
  Z('The worksite', -14, -10, -14, W0 + 14, ROOF, D0 + 14);

  const plan = { rooms: {
    kitchen: { name: 'Kitchen', box: [0, 0, 0, 250, H0, 160] }, living: { name: 'Living room', box: [0, 0, 170, 250, H0, D0] },
    hall: { name: 'Hall', box: [260, 0, 0, 310, H0, D0] }, utility: { name: 'Utility', box: [320, 0, 0, W0, H0, 160] }, finished: { name: 'Finished room', box: [322, 0, 172, 558, H0, 418] } },
    edge: [-14, -14, W0 + 14, D0 + 14],
    floors: [{ name: 'Ground floor', cut: 120, lo: -0.5, hi: 256 }, { name: 'Upstairs', cut: UP + 120, lo: 256, hi: ROOF }] };

  const fr = v => v - Math.floor(v);
  const HT = ((window.LEVELS && window.LEVELS.house && window.LEVELS.house.textures) || []).slice(0, 13);      // (not there when the baker or a test runs this file alone)
  while (HT.length < 13) HT.push({ rep: 32, size: 16, paint: () => 0.7 });
  (window.LEVELS = window.LEVELS || {}).worksite = {
    name: 'The worksite',
    where: 'between the studs, behind the drywall, between the floors and up on the joists',
    heading: 'THE WORKSITE AT NIGHT', scene: 'A house half built, the crew gone home, the work lights left on.', quiet: 'THE WORKSITE IS QUIET.',
    boxes,
    square: ['slab', 'sheath', 'deck', 'subfloor', 'stud', 'plate', 'joist', 'block', 'fresh', 'taped', 'backer', 'wrap', 'night', 'plank', 'ply', 'tread', 'door', 'pinkBatt', 'halogen', 'bulb'].map(k => C[k]),
    sky: [0.02, 0.02, 0.04],
    real: { pats: { 24: 'osb', 25: { on: 'wall' }, 26: { on: 'wall' }, 27: { on: 'concrete' }, 28: { on: 'wall', rough: 0.5 } },      // the realistic look: js/real.js
      // upstairs: the north and south bedrooms, the landing and stairwell, the bath, the loft; up on the ceiling joists; between the floors
      more: [[0, UP, 0, 250, TOP, 198], [0, UP, 212, 250, TOP, D0], [250, UP, 0, 320, TOP, D0], [320, UP, 0, W0, TOP, 160], [320, UP, 170, W0, TOP, D0], [0, TOP, 0, W0, ROOF, D0], [0, H0, 0, W0, UP, D0]] },
    spawn: { x: 145, y: 0, z: 404, yaw: 0 },
    killY: -40,
    floors: [-1, 256],
    storeys: ['under the slab', 'the ground floor', 'upstairs'],
    rooms: [[-10, 0, -10, W0 + 10, ROOF, D0 + 10]],
    textures: HT.concat([
      { rep: 48, size: 128, paint: (u, v, x, y) => {                                                                                       // 24 OSB: flakes every way, pressed flat
        const a = fbm(u, v, 9, 3, 401, 3), b = fbm(u, v, 3, 9, 403, 3), c = Math.max(a, b) > 0.55 ? 0.92 : 0.74;
        return [c + 0.1 * (h2(x, y, 405) - 0.5), (c + 0.1 * (h2(x, y, 405) - 0.5)) * 0.96, c * 0.86]; } },
      { rep: 40, size: 128, paint: (u, v, x, y) => {                                                                                       // 25 fresh drywall: grey paper, a row of screws at each stud, a pencil line
        const su = Math.abs(fr(u) - 0.5), sv = fr(v * 5), screw = su < 0.012 && Math.abs(sv - 0.5) < 0.06 ? 0.45 : 1;
        const line = Math.abs(fr(v) - 0.31) < 0.004 ? 0.82 : 1;
        return (0.90 + 0.05 * (fbm(u, v, 4, 4, 411, 3) - 0.5) + 0.03 * (h2(x, y, 413) - 0.5)) * screw * line; } },
      { rep: 120, size: 128, paint: (u, v, x, y) => {                                                                                      // 26 taped drywall: bands of joint compound over the seams and screws
        const seam = Math.abs(fr(u) - 0.5), band = 1 - PK.ss(0.05, 0.09, seam), row = 1 - PK.ss(0.02, 0.04, Math.abs(fr(u * 3) - 0.5));
        return 0.84 + 0.12 * Math.max(band, row * 0.6) + 0.04 * (fbm(u, v, 6, 6, 421, 3) - 0.5) + 0.02 * (h2(x, y, 423) - 0.5); } },
      { rep: 96, size: 128, paint: (u, v, x, y) => {                                                                                       // 27 the slab: trowelled concrete, dust
        return 0.80 + 0.16 * (fbm(u, v, 4, 4, 431, 4) - 0.5) + 0.06 * (h2(x, y, 433) - 0.5); } },
      { rep: 60, size: 64, paint: (u, v, x, y) => {                                                                                        // 28 house wrap: a woven sheet, creased
        const w = 0.5 + 0.5 * Math.sin(u * 6.2832 * 20) * Math.sin(v * 6.2832 * 20);
        return 0.84 + 0.06 * w + 0.10 * (fbm(u, v, 3, 3, 441, 3) - 0.5); } }
    ]),
    // the night: work lights. Each is named, so js/worksite.js can say which the breaker kills (all of them: only the moon is left)
    lights: [
      { name: 'moon', type: 'sun', dir: [0.80, -0.50, 0.20], color: [0.10, 0.13, 0.22], windows: [[-9, 88, 244, -9, 212, 356]] },
      { name: 'halogen', type: 'point', x: 34, y: 150, z: 384, color: [1.0, 0.90, 0.70], power: 3000, r: 3 },
      { name: 'clamp', type: 'point', x: 240, y: 156, z: 144, color: [1.0, 0.90, 0.70], power: 1500, r: 2 },
      { name: 'stairs', type: 'point', x: 285, y: TOP - 50, z: 210, color: [1.0, 0.84, 0.60], power: 2600, r: 2 },
      { name: 'spider', type: 'point', x: 512, y: 24, z: 78, color: [0.4, 1.0, 0.5], power: 160, r: 1 },
      { name: 'utility', type: 'point', x: 440, y: 200, z: 100, color: [1.0, 0.88, 0.66], power: 1100, r: 2 },
      { name: 'halogenUp', type: 'point', x: 32, y: UP + 10, z: 34, color: [1.0, 0.90, 0.70], power: 2000, r: 3 },
      { name: 'bath', type: 'point', x: 449, y: TOP - 40, z: 80, color: [1.0, 0.84, 0.60], power: 1300, r: 2 },
      { name: 'finished', type: 'point', x: 410, y: H0 - 36, z: 300, color: [1.0, 0.86, 0.62], power: 1200, r: 2 }
    ],
    skylight: { color: [0.05, 0.07, 0.12], windows: [[-9, 88, 244, -9, 212, 356]] },
    sounds: [
      { name: 'creak', along: [[100, 250, 100], [450, 250, 300]], every: [25, 60] },
      { name: 'drip', at: [550, 2, 10], every: [8, 18], vol: 0.5 }
    ],
    bake: { lm: 6, rays: 32, tight: true },
    pickups, finds, nests, vents, zones, wires, plan, NOISE, C, T, AUTO, CUT, site,
    food: [], warm: [], huddles: [], keep: [],
    lairs: [{ x: 440, y: 0, z: 300, zone: 'The finished room' }]
  };
})();
