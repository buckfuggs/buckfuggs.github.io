// The farmhouse: the sandbox's second house. An old two-storey farmhouse at night, built the way the bungalow (levels/house.js) is:
// hollow walls on studs, floors on joists, a way through, behind, under or over everything. Units are centimetres; x runs left to
// right, z from the back wall towards the front, y up. This file is the shell (walls, floors, stairs, cellar, doors, windows, the
// lights left on); the rooms are furnished by the part files.
//
//   GROUND FLOOR                                             UPSTAIRS (floor at 264)
//         x 0             306 320                640               x 0             306 320                640
//   z   0 +------w---------+-+--------w----------+           z   0 +------w---------+-+--------w----------+
//         w                | |                   w                 w                | |                   w
//         |    KITCHEN     |d|     PARLOUR       |                 |   KIDS' ROOM   | |     BEDROOM       |
//         |                | |   (lamp)          |                 |                | |                   |
//     246 +-[door]---------+-+------[archway]----+             246 +-[door]---------+-+------[door]-------+
//     260 | c [=========stairs, up to the west==]|             260 |    [======== the stairwell ========] |
//     330 |      HALL                      start w             330 |    LANDING                   +-------+
//     400 +----------------------[front door]-w--+             400 +-----w-----------------------d|closet |
//                                                                                                 +---w---+
//   c  the cellar door (open), under the top of the stairs: the cellar stairs go down to the east under the main flight.
//
// Heights:  -160 the cellar's floor (x -12..480; east of that the ground was never dug out: a shelf of dirt, top at -50) |
//   -13..-3 floor joists (every 40 along x), a girder under them at z 196-204 | -3..-1 subfloor | -1..0 planks or lino | 0 floor |
//   204 door tops | 240 ceiling | 240..242 its plaster | 242..261 the upper floor's joists: bays 36 wide and 19 high, to crawl in |
//   261..263 subfloor | 263..264 boards | 264 the upper floor | 504 its ceiling (cannot be cut: the roof is on it).
// The stairs: 12 risers of 22 and 11 treads of 26, from x 470 up west to the landing at x 184, in the slot z 260-322; all wood, to be
//   climbed riser by riser, or walked up by the sloping top of the wall on their open side (z 322-330). The cellar stairs: 8 risers
//   of 20, from x 202 down east to x 358, z 264-326, with a plank laid down them to walk on (z 312-322).
// Walls: as in the bungalow (a 10 cm cavity between two 2 cm skins, studs every 40, plates top and bottom); here they stand one on
//   another, and some bays are open from one storey into the joists and on into the next. No insulation: the bays are empty.
// Ways that need no cutter: the stairs; doors ajar; mouse holes; outlets without covers; the floor register in the parlour (a drop
//   to the furnace in the cellar); floorboards up in the kids' room and on the landing (walk over one holding forward and the gloves take you across: stop, to drop in); a wall bay open underneath in the kitchen's west wall and one
//   in the parlour's east wall; the hall wall's bay at x 122-158, open all the way up; a joist bay open to the stairwell.
//
// Adding a part: levels/farmhouse-<name>.js, loaded by the page after this file, its name in `parts` at the end of this file:
//   (function () { const L = LEVELS.farmhouse, B = L.B, C = L.C, T = L.T; ... B(x, y, z, width, height, depth, 'W', 'color'); L.nests.push(...) })();
// L.plan says where everything is; L.keep lists the spaces to leave empty.
// After changing boxes or lights:  node bake.js farmhouse      Checks:  node tools/test-farmhouse.js
(function () {
  'use strict';
  const UP = 264, TOP = 504, CELLAR = -160, SHELF = -50;
  // patterns: the renderer's own, the bungalow's (its painted textures are used here too: 11-23), then this house's (24 on)
  const T = { plain: 0, tiles: 1, wood: 2, walltiles: 3, glow: 4, glass: 5, metal: 6, plaster: 7, counter: 8, weave: 9,
    carpet: 11, planks: 12, brick: 13, pink: 14, dirt: 15, boards: 16, block: 17, popcorn: 18, timber: 19, beam: 20, ladder: 21, mosaic: 22, lino: 23,
    paper: 24, stone: 25, check: 26 };
  const C = {
    wallKit: [0.84, 0.82, 0.66], wallPar: [0.62, 0.70, 0.62], wallHall: [0.80, 0.74, 0.62], wallKid: [0.72, 0.78, 0.86], wallBed: [0.80, 0.70, 0.72], wallLand: [0.82, 0.78, 0.68], wallLinen: [0.84, 0.84, 0.80],
    ceil: [0.90, 0.89, 0.85], ceilTop: [0.88, 0.87, 0.84],
    stud: [0.74, 0.60, 0.40], plate: [0.68, 0.54, 0.36], joist: [0.60, 0.46, 0.30], beam: [0.48, 0.36, 0.24], post: [0.52, 0.40, 0.26], subfloor: [0.58, 0.46, 0.31], boards: [0.64, 0.50, 0.32],
    planks: [0.58, 0.40, 0.23], lino: [0.74, 0.70, 0.56], door: [0.60, 0.44, 0.28], trim: [0.82, 0.80, 0.72], sill: [0.46, 0.33, 0.20],
    tread: [0.52, 0.36, 0.21], riser: [0.80, 0.78, 0.70], panel: [0.66, 0.50, 0.33], plank: [0.70, 0.58, 0.40],
    stone: [0.60, 0.59, 0.56], sheath: [0.46, 0.37, 0.26], dirt: [0.38, 0.30, 0.21], iron: [0.20, 0.20, 0.22], duct: [0.60, 0.63, 0.66], brass: [0.70, 0.56, 0.28], doorOut: [0.26, 0.30, 0.24],
    night: [0.10, 0.15, 0.27], lampGlow: [1, 0.82, 0.5], nightGlow: [1, 0.75, 0.4], fire: [1, 0.5, 0.15]
  };
  const AUTO = { wallKit: 7, wallPar: T.paper, wallHall: 7, wallKid: 7, wallBed: T.paper, wallLand: 7, wallLinen: 7, ceil: 7, ceilTop: 7,
    stud: T.timber, post: T.timber, plate: T.beam, joist: T.beam, beam: T.beam, sill: T.beam, subfloor: T.boards, boards: T.boards, sheath: T.boards, plank: T.boards,
    planks: T.planks, tread: T.planks, riser: T.wood, panel: T.wood, door: T.wood, doorOut: T.wood, lino: T.check, stone: T.stone, dirt: T.dirt, iron: T.metal, duct: T.metal, brass: T.metal };
  // what the cutter makes of a surface, by its color: 1 cuts fast (plaster, lino), 2 slowly (wood); anything else it cannot cut
  const CUT = { wallKit: 1, wallPar: 1, wallHall: 1, wallKid: 1, wallBed: 1, wallLand: 1, wallLinen: 1, ceil: 1, lino: 1,
    stud: 2, plate: 2, joist: 2, beam: 2, post: 2, subfloor: 2, boards: 2, planks: 2, door: 2, trim: 2, sill: 2, tread: 2, riser: 2 };
  const boxes = [];
  const put = (x0, y0, z0, x1, y1, z1, mat, color, pat) => { const b = { x0, y0, z0, x1, y1, z1, mat, color: C[color] || color, pat: pat || AUTO[color] || 0, cut: CUT[color] || 0 }; boxes.push(b); return b; };
  // the way the part files add a box: corner, size, material, color (a name in C), pattern
  const B = (x, y, z, w, h, d, mat, color, pat) => put(x, y, z, x + w, y + h, z + d, mat, color, pat);

  // ---- the plan, the spaces to keep clear, where bugs can come out ----
  const plan = { rooms: {}, lights: {}, edge: [-12, -12, 652, 412],
    floors: [{ name: 'Cellar', cut: -90, lo: CELLAR, hi: -13 }, { name: 'Ground floor', cut: 120, lo: -0.5, hi: 240 }, { name: 'Upstairs', cut: UP + 120, lo: UP - 0.5, hi: TOP }] };
  const keep = [], vents = [], sky = [], moon = [];
  const room = (key, name, box, floor, note, hide) => { plan.rooms[key] = { name, box, more: [], floor, note, hide: !!hide, doors: [], windows: [], vents: [], outlets: [], mouseholes: [], hatches: [], pipeholes: [], builtin: [] }; };
  const mark = (key, kind, box, note) => { plan.rooms[key][kind].push({ box, note }); };
  const vent = (x, y, z, key) => { vents.push({ x, y, z, zone: plan.rooms[key].name }); };
  room('kitchen', 'Kitchen', [0, 0, 0, 306, 240, 246], 'lino', 'Dark but for the glow of the range, which stands against the back wall (its firebox door at x 215-235, z 56). The sink goes under the back window.');
  room('parlour', 'Parlour', [320, 0, 0, 640, 240, 246], 'planks', 'A lamp is left on, on a small table at x 592-608, z 192-208. The floor register at x 404-424, z 150-174 drops to the furnace in the cellar.');
  room('hall', 'Hall', [0, 0, 260, 640, 240, 400], 'planks', 'The game starts at x 540, z 372, inside the front door, looking west at the stairs. The cellar door (open) is under the top of the stairs at x 180.');
  room('kids', 'Kids\' room', [0, UP, 0, 306, TOP, 246], 'boards', 'A night-light on the west wall. Two floorboards are up at x 206-234, z 166-194: a drop into the joists.');
  room('bedroom', 'Bedroom', [320, UP, 0, 640, TOP, 246], 'boards', 'Dark, the moon comes in by the back and east windows.');
  room('landing', 'Landing', [0, UP, 260, 640, TOP, 400], 'boards', 'The stairs come up at x 184; the stairwell is x 184-470, z 260-330, a balustrade along its south and east sides. Two floorboards are up at x 126-154, z 272-300.');
  room('linen', 'Linen closet', [560, UP, 340, 640, TOP, 400], 'boards', 'Its door is ajar.');
  room('cellar', 'Cellar', [-12, CELLAR, -12, 480, -13, 412], 'dirt (cannot be cut)', 'Dark. The furnace stands at x 384-444, z 132-192, its fire door on the west side. Posts under the girder at x 100, 260 and 420. The stairs come down at x 358.');
  room('shelf', 'Under the parlour', [492, SHELF, -12, 652, -13, 412], 'dirt (cannot be cut)', 'The part of the cellar that was never dug out: 37 high under the joists, behind a stone wall 110 high.');
  room('between', 'Between the floors', [-12, 242, -12, 652, 261, 412], 'the ceiling plaster', 'The upper floor\'s joist bays, each 36 wide and 19 high, running from the back wall to the front.', true);

  // the parts of the stretch a..b outside the gaps [[g0, g1], ...]
  const span = (a, b, gaps) => { let out = [[a, b]]; for (const g of gaps) out = out.flatMap(s => g[1] <= s[0] || g[0] >= s[1] ? [s] : [[s[0], g[0]], [g[1], s[1]]].filter(q => q[1] - q[0] > 0.01)); return out; };
  // the parts of the rectangle u0..u1 by v0..v1 outside the holes [[u0, u1, v0, v1], ...], as strips across u (neighbours alike are joined)
  function minus(u0, u1, v0, v1, holes) {
    const us = [u0, u1], out = [];
    for (const h of holes) for (const e of [h[0], h[1]]) if (e > u0 && e < u1 && !us.includes(e)) us.push(e);
    us.sort((a, b) => a - b);
    let last = [], key = '';
    for (let i = 0; i + 1 < us.length; i++) {
      const a = us[i], b = us[i + 1], free = span(v0, v1, holes.filter(h => h[0] < b && h[1] > a).map(h => [h[2], h[3]])), k = String(free);
      if (k === key) for (const r of last) r[1] = b;
      else { last = free.map(f => [a, b, f[0], f[1]]); out.push(...last); key = k; }
    }
    return out;
  }
  // a level sheet (floor, ceiling) with holes [[x0, x1, z0, z1], ...]
  const slab = (x0, x1, z0, z1, y0, y1, holes, mat, color) => { for (const r of minus(x0, x1, z0, z1, holes)) put(r[0], y0, r[2], r[1], y1, r[3], mat, color); };

  // A wall has its own measures: u along it, d through it from where its cavity starts (the skins are at d -2..0 and t..t+2).
  const frame = (ax, c, flip) => {
    const rect = (u0, u1, y0, y1, d0, d1) => { const w0 = flip ? c - d1 : c + d0, w1 = flip ? c - d0 : c + d1; return ax === 'x' ? [u0, y0, w0, u1, y1, w1] : [w0, y0, u0, w1, y1, u1]; };
    return { rect, box: (u0, u1, y0, y1, d0, d1, mat, color, pat) => put(...rect(u0, u1, y0, y1, d0, d1), mat, color, pat) };
  };
  // wall(F, o) builds one storey of a wall, standing on the floor at o.y (0 or UP). o: a, b the cavity's ends; A and B the skins on its
  // low and high side, in stretches [from, to, color] (an outer wall has only B); holesA, holesB [[u0, u1, y0, y1], ...] in them (y as
  // in the world); doors [[u0, u1], ...] framed openings right through; studs on every multiple of 40 but noStud, those in notch start
  // 11 up (a way through at the bottom); endA, endB a stud at that end; noBot, noTop gaps in the plates (a bay open into the joists);
  // blocks [[bay, height], ...] a block across a bay.
  function wall(F, o) {
    const t = 10, y = o.y || 0, dspan = (o.doors || []).map(d => [d[0] - 4, d[1] + 4]), lo = o.A ? -3 : 0;
    for (const [side, d0] of [['A', -2], ['B', t]]) for (const s of o[side] || []) {
      const holes = (o['holes' + side] || []).concat(dspan.map(d => [d[0], d[1], y - 1, y + 212]));
      for (const r of minus(s[0], s[1], y - 1, y + 240, holes)) F.box(r[0], r[1], r[2], r[3], d0, d0 + 2, 'S', s[2]);
    }
    for (const g of span(o.a, o.b, dspan.concat(o.noBot || []))) F.box(g[0], g[1], y - 1, y + 1, 0, t, 'W', 'plate');
    for (const g of span(o.a, o.b, o.noTop || [])) F.box(g[0], g[1], y + 236, y + 240, 0, t, 'W', 'plate');
    const stud = (u0, u1, y0) => F.box(u0, u1, y + y0, y + 236, 0, t, 'W', 'stud');
    for (let g = Math.ceil((o.a + 2) / 40) * 40; g + 2 <= o.b; g += 40)
      if (!dspan.some(d => g + 2 > d[0] && g - 2 < d[1]) && !(o.noStud || []).includes(g)) stud(g - 2, g + 2, (o.notch || []).includes(g) ? 11 : 1);
    if (o.endA) stud(o.a, o.a + 4, 1);
    if (o.endB) stud(o.b - 4, o.b, 1);
    for (const d of o.doors || []) {              // threshold, two posts and a header, standing 1 proud of the skins; over the header the wall is hollow
      F.box(d[0] - 4, d[1] + 4, y - 1, y, lo ? -2 : 0, t + 2, 'W', 'sill');
      F.box(d[0] - 4, d[0], y, y + 204, lo, t + 3, 'W', 'trim'); F.box(d[1], d[1] + 4, y, y + 204, lo, t + 3, 'W', 'trim'); F.box(d[0] - 4, d[1] + 4, y + 204, y + 212, lo, t + 3, 'W', 'trim');
    }
    for (const g of o.blocks || []) F.box(g[0] + 2, g[0] + 38, y + g[1], y + g[1] + 4, 0, t, 'W', 'plate');
  }
  // a ready-made opening in a skin (side 'A' or 'B'): a mouse hole at the floor fl (y0 = fl - 1), or higher up a missing outlet cover.
  // Noted on the plan, with clear room in front of it and a spot where bugs come out. Returns the hole for wall().
  function hole(F, side, key, kind, u0, u1, y0, y1, note, fl) {
    fl = fl || 0;
    const t = 10, a = side === 'A', y = Math.max(y0, fl), um = (u0 + u1) / 2, dv = y0 > fl ? (a ? -1 : t + 1) : (a ? -7 : t + 7), v = F.rect(um, um, y, y, dv, dv);
    mark(key, kind, F.rect(u0, u1, y, y1, a ? -2 : t, a ? 0 : t + 2), note);
    keep.push(F.rect(u0 - 3, u1 + 3, y, y1 + 4, a ? -18 : t + 2, a ? -2 : t + 18));
    vent(v[0], v[1], v[2], key);
    return [u0, u1, y0, y1];
  }
  const mouse = (F, side, key, u0, note, fl) => hole(F, side, key, 'mouseholes', u0, u0 + 8, (fl || 0) - 1, (fl || 0) + 9, note, fl);
  const outlet = (F, side, key, u0, note, fl) => hole(F, side, key, 'outlets', u0, u0 + 8, (fl || 0) + 30, (fl || 0) + 39, note, fl);
  // a door through a wall, on the plan of both rooms; clear room in front of it on both sides and through its gap [u0, u1, height]
  function door(F, d0, d1, keyA, keyB, note, gap, fl) {
    fl = fl || 0;
    for (const k of [keyA, keyB]) if (k) mark(k, 'doors', F.rect(d0, d1, fl, fl + 204, -2, 12), note);
    if (keyA) keep.push(F.rect(d0, d1, fl, fl + 204, -34, -4));
    keep.push(F.rect(d0, d1, fl, fl + 204, 14, 44));
    if (gap) keep.push(F.rect(gap[0], gap[1], fl, fl + gap[2], -4, 14));
  }
  // a window in an outer wall: sill, head, a pane that glows with the night sky and two glazing bars; the sky (and the moon) shine in through it
  function win(F, key, u0, u1, y0, y1, moonlit) {
    const um = (u0 + u1) / 2, ym = (y0 + y1) / 2, r = F.rect(u0, u1, y0, y1, 0.65, 0.65);
    F.box(u0, u1, y0 - 4, y0, 0, 14, 'W', 'trim'); F.box(u0, u1, y1, y1 + 4, 0, 12, 'W', 'trim');
    F.box(u0, u1, y0, y1, 0, 0.5, 'S', 'night', T.glow);
    F.box(um - 0.8, um + 0.8, y0, y1, 0.8, 1.4, 'S', 'trim'); F.box(u0, u1, ym - 0.8, ym + 0.8, 1.4, 2, 'S', 'trim');
    sky.push(r); if (moonlit) moon.push(r);
    mark(key, 'windows', F.rect(u0, u1, y0, y1, 0, 12), 'a recess 12 deep; the sill stands 2 into the room at y ' + (y0 - 4) + '-' + y0);
    return [u0, u1, y0 - 4, y1 + 4];
  }
  // ---- for the part files: a new color; a round thing standing (a plus of three boxes) or lying along x; a table whose legs stand flush
  // with its corners (the gloves climb a leg and on over the edge); a chair, its back on the side dir ('n' low z, 's', 'w' low x, 'e') ----
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  const kit = {
    round: (cx, cz, r, y0, y1, mat, color, pat) => { const a = r * 0.6; put(cx - r, y0, cz - a, cx + r, y1, cz + a, mat, color, pat); put(cx - a, y0, cz + a, cx + a, y1, cz + r, mat, color, pat); put(cx - a, y0, cz - r, cx + a, y1, cz - a, mat, color, pat); },
    lying: (x0, x1, cy, cz, r, mat, color, pat) => { const a = r * 0.6; put(x0, cy - a, cz - r, x1, cy + a, cz + r, mat, color, pat); put(x0, cy + a, cz - a, x1, cy + r, cz + a, mat, color, pat); put(x0, cy - r, cz - a, x1, cy - a, cz + a, mat, color, pat); },
    table: (x0, z0, x1, z1, y, h, color, leg, t) => {
      leg = leg || 5; t = t || 4; put(x0, y + h - t, z0, x1, y + h, z1, 'W', color);
      for (const [x, z] of [[x0, z0], [x1 - leg, z0], [x0, z1 - leg], [x1 - leg, z1 - leg]]) put(x, y, z, x + leg, y + h - t, z + leg, 'W', color);
    },
    chair: (x, y, z, dir, color) => {
      put(x, y + 42, z, x + 36, y + 45, z + 36, 'W', color);
      for (const [a, b] of [[0, 0], [32, 0], [0, 32], [32, 32]]) put(x + a, y, z + b, x + a + 4, y + 42, z + b + 4, 'W', color);
      const posts = dir === 'n' ? [[0, 0], [32, 0]] : dir === 's' ? [[0, 32], [32, 32]] : dir === 'w' ? [[0, 0], [0, 32]] : [[32, 0], [32, 32]];
      for (const [a, b] of posts) put(x + a, y + 45, z + b, x + a + 4, y + 92, z + b + 4, 'W', color);
      for (const h of [62, 80]) if (dir === 'n' || dir === 's') put(x + 4, y + h, z + posts[0][1] + 1, x + 32, y + h + 8, z + posts[0][1] + 3, 'W', color); else put(x + posts[0][0] + 1, y + h, z + 4, x + posts[0][0] + 3, y + h + 8, z + 32, 'W', color);
    }
  };
  // what things are made of in both part files
  paint('fOak', [0.50, 0.36, 0.22], T.wood, 2); paint('fPine', [0.72, 0.58, 0.38], T.wood, 2); paint('fDark', [0.30, 0.20, 0.13], T.wood, 2);
  paint('fWhite', [0.88, 0.87, 0.82]); paint('fBlack', [0.10, 0.10, 0.11], T.metal); paint('fNickel', [0.72, 0.72, 0.74], T.metal); paint('fTin', [0.60, 0.62, 0.64], T.metal);
  paint('fQuilt', [0.62, 0.28, 0.26], T.weave, 1); paint('fLinen', [0.86, 0.84, 0.76], T.weave, 1); paint('fBlue', [0.30, 0.40, 0.56], T.weave, 1); paint('fGreen', [0.28, 0.40, 0.30], T.weave, 1);
  paint('fRug', [0.50, 0.22, 0.20], T.weave, 1); paint('fWicker', [0.66, 0.52, 0.30], T.weave, 1); paint('fSack', [0.62, 0.54, 0.38], T.weave, 1);
  paint('fGlass', [0.70, 0.82, 0.80], T.glass); paint('fPaper', [0.86, 0.82, 0.70], 0, 1); paint('fRubber', [0.12, 0.12, 0.13]); paint('fBrick', [0.56, 0.28, 0.20], T.brick);
  paint('fToyR', [0.80, 0.18, 0.16]); paint('fToyB', [0.20, 0.36, 0.70]); paint('fToyY', [0.92, 0.76, 0.20]); paint('fToyG', [0.22, 0.56, 0.30]);
  const FW = frame('z', -12), FE = frame('z', 652, true), FN = frame('x', -12), FS = frame('x', 412, true);      // the outer walls: west, east, back, front
  const HN = frame('x', 248), KP = frame('z', 308), CW = frame('z', 548), CN = frame('x', 328);                    // hall / rooms; kitchen / parlour; the linen closet's two

  // ================= the ground, the outer layer, the top: none of it can be cut =================
  put(-18, CELLAR - 12, -18, 658, CELLAR, 418, 'S', 'dirt');
  for (const [x0, z0, x1, z1] of [[-18, -18, -12, 418], [652, -18, 658, 418], [-12, -18, 652, -12], [-12, 412, 652, 418]]) { put(x0, CELLAR, z0, x1, -3, z1, 'W', 'stone'); put(x0, -3, z0, x1, TOP + 8, z1, 'W', 'sheath'); }
  put(-12, TOP, -12, 652, TOP + 8, 412, 'S', 'ceilTop');
  put(480, CELLAR, -12, 492, SHELF, 412, 'W', 'stone'); put(492, CELLAR, -12, 652, SHELF, 412, 'S', 'dirt');      // the retaining wall, and the ground that was never dug out

  // ================= the ground floor's floor =================
  const DOWN = [202, 358, 272, 326], REG = [404, 424, 150, 174], BAY_W = [-12, -2, 82, 118], BAY_E = [642, 652, 282, 318];      // the cellar stairs' opening (a strip of floor is left along its north side: the way to under the stairs); the register; two wall bays open underneath
  slab(-12, 652, -12, 412, -3, -1, [DOWN, REG, BAY_W, BAY_E], 'W', 'subfloor');
  slab(0, 306, 0, 246, -1, 0, [], 'S', 'lino');
  slab(320, 640, 0, 246, -1, 0, [REG], 'W', 'planks');
  slab(0, 640, 260, 400, -1, 0, [DOWN], 'W', 'planks');
  // A hole in the floor gets a sheet-metal lining 1 thick: the gloves find no hold on it, so whoever walks in drops in
  const lined = (r, color) => {
    put(r[0], -3, r[2], r[1], 0, r[2] + 1, 'S', color); put(r[0], -3, r[3] - 1, r[1], 0, r[3], 'S', color);
    put(r[0], -3, r[2] + 1, r[0] + 1, 0, r[3] - 1, 'S', color); put(r[1] - 1, -3, r[2] + 1, r[1], 0, r[3] - 1, 'S', color);
    return [r[0] + 1, -3, r[2] + 1, r[1] - 1, 0, r[3] - 1];
  };
  mark('parlour', 'vents', lined(REG, 'duct'), 'a floor register without its grille: a drop of 100 onto the furnace in the cellar');
  keep.push([REG[0] - 4, 0, REG[2] - 4, REG[1] + 4, 16, REG[3] + 4], [REG[0], -60, REG[2], REG[1], -3, REG[3]]);
  // joists along z (three are cut for the cellar stairs, with a header each side), rims, a girder on posts
  for (let k = 0; k <= 16; k++) for (const g of k >= 6 && k <= 8 ? [[-8, 260], [330, 408]] : [[-8, 408]]) put(40 * k - 2, -13, g[0], 40 * k + 2, -3, g[1], 'W', 'joist');
  put(202, -13, 260, 358, -3, 264, 'W', 'joist'); put(202, -13, 326, 358, -3, 330, 'W', 'joist');
  put(-12, -13, -12, 652, -3, -8, 'W', 'joist'); put(-12, -13, 408, 652, -3, 412, 'W', 'joist'); for (const g of span(-8, 408, [[82, 118]])) put(-12, -13, g[0], -8, -3, g[1], 'W', 'joist');          // (the rims: none under the two wall bays that are open underneath)
  for (const g of span(-8, 408, [[282, 318]])) put(648, -13, g[0], 652, -3, g[1], 'W', 'joist');
  put(-12, -23, 196, 652, -13, 204, 'W', 'beam');
  for (const x of [100, 260, 420]) put(x - 4, CELLAR, 196, x + 4, -23, 204, 'W', 'post');
  put(556, SHELF, 196, 564, -23, 204, 'W', 'post');
  // the cellar's two windows and a vent over the dirt shelf: a little moon
  for (const [F, u0, u1, y0, y1, key, lit] of [[FN, 200, 240, -62, -36, 'cellar', true], [FW, 300, 340, -62, -36, 'cellar', false], [FE, 100, 124, -38, -28, 'shelf', true]]) {
    F.box(u0, u1, y0, y1, 0, 0.5, 'S', 'night', T.glow); F.box(u0, u1, (y0 + y1) / 2 - 0.6, (y0 + y1) / 2 + 0.6, 0.7, 2, 'S', 'iron');
    sky.push(F.rect(u0, u1, y0, y1, 0.6, 0.6)); if (lit) moon.push(sky[sky.length - 1]);
    mark(key, 'windows', F.rect(u0, u1, y0, y1, 0, 2), 'a small window high in the foundation');
  }

  // ================= the cellar stairs, under the main flight: treads and risers of wood, and a plank laid down them =================
  for (let i = 1; i <= 8; i++) {
    const x = 202 + 22 * (i - 1);
    if (i < 8) put(x, -20 * i - 3, 264, x + 22, -20 * i, 326, 'W', 'tread');
    put(x, -20 * i, 264, x + 2, -20 * (i - 1) - 3, 326, 'W', 'riser');
  }
  put(202, CELLAR, 312, 378, 2, 322, 'S', 'plank').planes = [MeshKit.slope(0, 202, 2, 378, -158, true), MeshKit.slope(0, 202, 0, 378, -160, false)];
  mark('hall', 'hatches', [202, -3, 272, 358, 0, 326], 'the cellar stairs, under the main flight: 8 steps of 20 down to the east; a plank lies down them at z 312-322; the floor goes on past them along the wall (z 264-272) to the space under the stairs');
  keep.push([184, 0, 264, 202, 60, 322], [378, CELLAR, 264, 410, CELLAR + 30, 326]);          // the head of the cellar stairs; their foot

  // ================= the stairs =================
  // tread i (1-11) is at 22 i, from x 470 - 26 i to 470 - 26 (i - 1); riser 12 goes up to the landing at x 184
  for (let i = 1; i <= 12; i++) {
    const x = 470 - 26 * (i - 1);
    if (i < 12) put(x - 26, 22 * i - 3, 260, x, 22 * i, 322, 'W', 'tread');
    if (i < 12) put(x - 2, 22 * (i - 1), 260, x, 22 * i - 3, 322, 'W', 'riser'); else put(184, 242, 260, 186, UP, 322, 'W', 'riser');
  }
  // the wall on their open side, its top sloping with them 2 over the nosings: walk up it (it is slick, 'S', and so is the cellar's plank: on a
  // slope of wood the gloves would catch at every step). And the wall with the cellar door, under the landing's edge.
  for (let j = 0; j < 12; j++) { const xe = 496 - 26 * j, y = 2 + 22 * j; put(xe - 26, 0, 322, xe, y, 330, 'S', 'panel'); put(xe - 26, y, 322, xe, y + 22, 330, 'S', 'panel').planes = [MeshKit.slope(0, xe, y, xe - 26, y + 22, true)]; }
  put(180, 0, 260, 184, 240, 264, 'W', 'panel'); put(180, 0, 322, 184, 240, 330, 'W', 'panel'); put(180, 204, 264, 184, 240, 322, 'W', 'panel');
  put(124, 0, 327, 180, 204, 330, 'W', 'door');                                                 // the cellar door, standing open into the hall
  mark('hall', 'doors', [180, 0, 264, 184, 204, 322], 'the cellar door, wide open: the head of the cellar stairs is behind it, under the main flight');
  keep.push([150, 0, 264, 180, 204, 322]);
  mark('hall', 'builtin', [184, 0, 260, 496, UP, 330], 'the stairs: 12 risers of 22, treads of 26, up to the west; the wall on their south side has a sloping top to walk up');
  keep.push([470, 0, 262, 520, 40, 322], [496, 0, 322, 520, 12, 330], [150, UP, 260, 184, UP + 40, 330]);      // their foot; the foot of the sloping wall; their head

  // ================= between the floors =================
  const WELL = [184, 470, 260, 330], UPBAY = [122, 158, 248, 258], UPBAY2 = [282, 318, 248, 258], BOARD = [206, 234, 166, 194], BOARD2 = [126, 154, 272, 300];      // (the two boards that are up, each over a joist bay)
  slab(-12, 652, -12, 412, 240, 242, [WELL, UPBAY, UPBAY2], 'S', 'ceil');
  for (let k = 0; k <= 16; k++) for (const g of k >= 5 && k <= 11 ? [[-12, 256], [334, 412]] : [[-12, 412]]) put(40 * k - 2, 242, g[0], 40 * k + 2, 261, g[1], 'W', 'joist');
  put(184, 242, 256, 470, 261, 260, 'W', 'joist'); put(180, 242, 260, 184, 261, 330, 'W', 'joist'); put(470, 242, 260, 474, 261, 334, 'W', 'joist');      // headers round the stairwell
  put(184, 242, 330, 282, 261, 334, 'W', 'joist'); put(318, 242, 330, 470, 261, 334, 'W', 'joist');                                                    // (on the south side one bay is left open: x 282-318)
  slab(-12, 652, -12, 412, 261, 263, [WELL, UPBAY, BOARD, BOARD2], 'W', 'subfloor');
  slab(0, 306, 0, 246, 263, UP, [BOARD], 'W', 'boards');
  slab(320, 640, 0, 246, 263, UP, [], 'W', 'boards');
  slab(0, 640, 260, 400, 263, UP, [WELL, BOARD2, [546, 640, 326, 340], [546, 560, 340, 400]], 'W', 'boards');
  // two blocks in the bay under each, a low one and one that comes up into the hole: the steps back up
  put(212, 242, 162, 228, 252, 186, 'W', 'plate'); put(212, 242, 186, 228, 262.5, 194, 'W', 'plate');
  put(132, 242, 268, 148, 252, 292, 'W', 'plate'); put(132, 242, 292, 148, 262.5, 300, 'W', 'plate');
  mark('kids', 'hatches', [206, 261, 166, 234, UP, 194], 'two floorboards are up: a drop of 22 into a joist bay that runs to the back wall; two blocks under it are the steps back out');
  mark('landing', 'hatches', [126, 261, 272, 154, UP, 300], 'two floorboards are up: under it the joist bay that the hall wall\'s open bay comes up into; two blocks under it are the steps out');
  keep.push([202, UP, 162, 238, UP + 16, 198], [206, 262.5, 166, 234, UP, 194], [122, UP, 268, 158, UP + 16, 304], [126, 262.5, 272, 154, UP, 300]);
  mark('between', 'hatches', [282, 242, 330, 318, 261, 334], 'a joist bay open to the stairwell, under the landing\'s edge');
  // the balustrade round the stairwell: balusters 6 apart (a way through between any two), a rail on top
  for (let x = 190; x < 468; x += 8) put(x, UP, 331, x + 2, UP + 36, 333, 'W', 'trim');
  for (let z = 264; z < 328; z += 8) put(471, UP, z, 473, UP + 36, z + 2, 'W', 'trim');
  put(184, UP + 36, 330, 474, UP + 40, 334, 'W', 'sill'); put(470, UP + 36, 260, 474, UP + 40, 330, 'W', 'sill');
  put(184, UP, 330, 188, UP + 36, 334, 'W', 'sill'); put(470, UP, 330, 474, UP + 36, 334, 'W', 'sill');      // newel posts

  // ================= the outer walls, storey by storey =================
  for (const y of [0, UP]) {
    const up = y > 0, W1 = up ? 'wallKid' : 'wallKit', W2 = up ? 'wallBed' : 'wallPar', W3 = up ? 'wallLand' : 'wallHall', kA = up ? 'kids' : 'kitchen', kB = up ? 'bedroom' : 'parlour', kC = up ? 'landing' : 'hall';
    const all = [-1 + y, 240 + y];
    wall(FW, { y, a: -12, b: 412, B: [[-2, 253, W1], [253, 402, W3]],
      holesB: [win(FW, kA, 100, 176, y + 100, y + 190), [248, 258, ...all]].concat(up ? [] : [mouse(FW, 'B', 'kitchen', 88, 'into the west wall: the bay is open underneath, a drop into the cellar')]),
      noStud: [120, 160], notch: up ? [] : [200, 240], noBot: up ? [] : [[82, 118]] });
    wall(FN, { y, a: -2, b: 642, B: [[0, 313, W1], [313, 640, W2]],
      holesB: [win(FN, kA, up ? 122 : 60, up ? 198 : 136, y + 100, y + 190, up), win(FN, kB, 442, 518, y + 100, y + 190, true), [308, 318, ...all]]
        .concat(up ? [mouse(FN, 'B', 'kids', 230, 'into the back wall', UP)] : []),
      noStud: up ? [0, 160, 480] : [0, 80, 120, 480], notch: up ? [240, 280] : [280] });
    wall(FE, { y, a: -12, b: 412, B: [[-2, 253, W2], [253, 402, up ? 'wallLinen' : W3]],
      holesB: [win(FE, kB, 90, 166, y + 100, y + 190, true), up ? win(FE, 'linen', 352, 388, y + 130, y + 190, true) : win(FE, 'hall', 300, 360, y + 100, y + 190, true)]
        .concat(up ? [mouse(FE, 'B', 'bedroom', 30, 'into the east wall', UP)] : [mouse(FE, 'B', 'hall', 296, 'into the east wall: the bay is open underneath, onto the dirt under the parlour')]),
      noStud: up ? [120, 160, 360] : [120, 160, 320, 360], noBot: up ? [] : [[282, 318]] });
    wall(FS, { y, a: -2, b: 642, B: up ? [[0, 553, W3], [553, 640, 'wallLinen']] : [[0, 640, W3]], doors: up ? [] : [[500, 576]],
      holesB: up ? [win(FS, 'landing', 82, 158, y + 100, y + 190), mouse(FS, 'B', 'linen', 606, 'into the front wall', UP)] : [win(FS, 'hall', 382, 438, y + 100, y + 190)],
      noStud: up ? [0, 120] : [0, 400] });
  }
  // the front door: shut for good, with a small pane the night shows through
  FS.box(500, 576, 0, 204, 0, 4, 'W', 'doorOut'); FS.box(522, 554, 140, 180, 4, 4.4, 'S', 'night', T.glow);
  sky.push(FS.rect(522, 554, 140, 180, 4.6, 4.6));
  door(FS, 500, 576, null, 'hall', 'the front door: it does not open');

  // ================= the inner walls =================
  // the hall's north wall. Its bay at x 122-158 is open top and bottom on both storeys: from the hall's mouse hole up through the joists to the landing's.
  wall(HN, { a: -2, b: 640, A: [[0, 313, 'wallKit'], [313, 640, 'wallPar']], B: [[0, 640, 'wallHall']], doors: [[40, 116], [490, 600]],
    holesA: [[308, 318, -1, 240]],
    holesB: [mouse(HN, 'B', 'hall', 136, 'into the hall wall: the bay goes straight up, through the joists, to the landing'), mouse(HN, 'B', 'hall', 14, 'into the hall wall, and round the corner into the west wall')],
    noStud: [0], notch: [360, 400], noTop: [[122, 158], [282, 318]], endB: true, blocks: [[320, 60]] });
  wall(HN, { y: UP, a: -2, b: 640, A: [[0, 313, 'wallKid'], [313, 640, 'wallBed']], B: [[0, 640, 'wallLand']], doors: [[40, 116], [500, 576]],
    holesA: [[308, 318, UP - 1, UP + 240]],
    holesB: [mouse(HN, 'B', 'landing', 136, 'into the landing wall: the bay goes straight down, through the joists, to the hall', UP)],
    noStud: [0], noBot: [[122, 158]], endB: true });
  // between kitchen and parlour, and over it between the kids' room and the bedroom
  wall(KP, { a: 0, b: 248, A: [[0, 246, 'wallKit']], B: [[0, 246, 'wallPar']], doors: [[100, 176]],
    holesA: [outlet(KP, 'A', 'kitchen', 216, 'an outlet without its cover: into the wall between kitchen and parlour, and on into the hall wall, where the bay is open at the top')],
    holesB: [mouse(KP, 'B', 'parlour', 22, 'into the wall between parlour and kitchen, and round the corner into the back wall')],
    notch: [40, 80, 240], endA: true });
  wall(KP, { y: UP, a: 0, b: 248, A: [[0, 246, 'wallKid']], B: [[0, 246, 'wallBed']],
    holesA: [outlet(KP, 'A', 'kids', 60, 'an outlet without its cover: into the wall between the kids\' room and the bedroom', UP)],
    holesB: [mouse(KP, 'B', 'bedroom', 140, 'into the wall between the bedroom and the kids\' room', UP)],
    notch: [80, 120], endA: true });
  // the linen closet's two walls, upstairs in the south-east corner
  wall(CN, { y: UP, a: 546, b: 640, A: [[546, 640, 'wallLand']], B: [[560, 640, 'wallLinen']], endA: true, endB: true });
  wall(CW, { y: UP, a: 338, b: 400, A: [[340, 400, 'wallLand']], B: [[340, 400, 'wallLinen']], doors: [[350, 390]] });

  // ---- the doors: slabs 4 thick standing in their frames, none of them quite shut ----
  HN.box(40, 106, 0, 204, 1, 5, 'W', 'door'); door(HN, 40, 116, 'kitchen', 'hall', 'ajar: a gap 10 wide at x 106-116', [106, 116, 204]);
  door(HN, 490, 600, 'parlour', 'hall', 'an open archway', [490, 600, 204]);
  KP.box(100, 176, 9, 204, 3, 7, 'W', 'door'); door(KP, 100, 176, 'kitchen', 'parlour', 'shut, with a gap of 9 under it', [100, 176, 9]);
  HN.box(50, 116, UP, UP + 204, 1, 5, 'W', 'door'); door(HN, 40, 116, 'kids', 'landing', 'ajar: a gap 10 wide at x 40-50', [40, 50, 204], UP);
  HN.box(500, 566, UP, UP + 204, 5, 9, 'W', 'door'); door(HN, 500, 576, 'bedroom', 'landing', 'ajar: a gap 10 wide at x 566-576', [566, 576, 204], UP);
  CW.box(350, 382, UP, UP + 204, 3, 7, 'W', 'door'); door(CW, 350, 390, 'landing', 'linen', 'ajar: a gap 8 wide at z 382-390', [382, 390, 204], UP);

  // ================= the furnace in the cellar, under the parlour's register: iron, and its fire door hot =================
  { const cx = 414, cz = 162, r = 30, a = 18;
    for (const [y0, y1, q] of [[CELLAR, -70, 1], [-70, -60, 0.7]]) { put(cx - r * q, y0, cz - a * q, cx + r * q, y1, cz + a * q, 'S', 'iron'); put(cx - a * q, y0, cz + a * q, cx + a * q, y1, cz + r * q, 'S', 'iron'); put(cx - a * q, y0, cz - r * q, cx + a * q, y1, cz - a * q, 'S', 'iron'); }
    put(cx - r - 1, -136, cz - 9, cx - r, -116, cz + 9, 'H', 'fire', T.glow);                    // the fire door, on its west side
    put(cx + 14, -60, cz - 26, cx + 22, -13, cz - 18, 'S', 'duct');                              // its flue
    mark('cellar', 'builtin', [cx - r - 1, CELLAR, cz - r, cx + r, -60, cz + r], 'the furnace: its top (at -60) is where the parlour register drops you; the fire door on its west side is hot');
    keep.push([cx - r - 12, -140, cz - 12, cx - r - 1, -110, cz + 12]);
  }

  // ================= the lights left on =================
  // the parlour's lamp, on a small table: its chimney is looks only ('D'), the light of the flame goes through it
  put(592, 0, 192, 608, 2, 208, 'W', 'post'); put(598.5, 2, 198.5, 601.5, 46, 201.5, 'W', 'post'); put(590, 46, 190, 610, 49, 210, 'W', 'sill');
  put(596, 49, 196, 604, 57, 204, 'S', 'brass'); put(597.5, 57, 197.5, 602.5, 71, 202.5, 'D', 'lampGlow', T.glow);
  put(638.6, 29, 366, 640, 35, 370, 'S', 'nightGlow', T.glow);                // the night-light in the hall, by the front door
  put(0, UP + 29, 30, 1.4, UP + 35, 34, 'S', 'nightGlow', T.glow);            // and the one in the kids' room
  plan.lights = {
    lamp: { box: [590, 0, 190, 610, 71, 210], at: [600, 64, 200], note: 'the lamp on its small table in the parlour' },
    night: { box: [638.6, 29, 366, 640, 35, 370], at: [635, 32, 368], note: 'the night-light on the hall\'s east wall' },
    kids: { box: [0, UP + 29, 30, 1.4, UP + 35, 34], at: [5, UP + 32, 32], note: 'the night-light on the kids\' room\'s west wall' },
    range: { at: [225, 30, 62], note: 'the glow of the kitchen range\'s firebox (the range itself is furniture: farmhouse-down)' },
    furnace: { at: [377, -126, 162], note: 'the glow of the furnace\'s fire door' },
    moon: { note: 'travels towards -x, +z and down: in through the back and east windows' }
  };
  keep.push([520, 0, 354, 560, 30, 392]);                                      // where the game starts
  keep.push([596, 57, 196, 604, 71, 204], [630, 26, 362, 638.6, 38, 374], [1.4, UP + 26, 26, 10, UP + 38, 38], [221, 26, 58, 229, 34, 66]);      // the bulbs and flames

  // a few more spots bugs can come out of
  for (const [x, y, z, key] of [[20, 0, 390, 'hall'], [620, 0, 270, 'hall'], [296, 0, 90, 'kitchen'], [8, 0, 226, 'kitchen'], [630, 0, 10, 'parlour'], [398, 0, 162, 'parlour'],
    [10, CELLAR, 10, 'cellar'], [470, CELLAR, 390, 'cellar'], [20, CELLAR, 380, 'cellar'], [300, CELLAR, 20, 'cellar'], [630, SHELF, 30, 'shelf'], [630, SHELF, 390, 'shelf'], [520, SHELF, 220, 'shelf'],
    [140, 242, 30, 'between'], [220, 242, 60, 'between'], [300, 242, 380, 'between'],
    [10, UP, 10, 'kids'], [296, UP, 236, 'kids'], [630, UP, 10, 'bedroom'], [330, UP, 236, 'bedroom'], [10, UP, 390, 'landing'], [520, UP, 270, 'landing'], [630, UP, 390, 'linen']]) vent(x, y, z, key);

  const Z = (name, x0, y0, z0, x1, y1, z1) => ({ name, x0, y0, z0, x1, y1, z1 });
  const fr = v => v - Math.floor(v);
  const HT = ((window.LEVELS && window.LEVELS.house && window.LEVELS.house.textures) || []).slice(0, 13);      // (not there when the baker or a test runs this file alone)
  while (HT.length < 13) HT.push({ rep: 32, size: 16, paint: () => 0.7 });
  (window.LEVELS = window.LEVELS || {}).farmhouse = {
    name: 'Farmhouse',
    where: 'in its walls, between its floors and down in the cellar',      // for the Hunt's words on the title screen (js/modes.js)
    // boxes of these colors stay square (the walls, floors, ceilings, the frame, the shell); the renderer bevels the rest
    square: ['wallKit', 'wallPar', 'wallHall', 'wallKid', 'wallBed', 'wallLand', 'wallLinen', 'ceil', 'ceilTop', 'stud', 'plate', 'joist', 'beam', 'subfloor', 'boards',
      'sheath', 'planks', 'lino', 'stone', 'dirt', 'duct', 'night', 'tread', 'riser', 'panel', 'plank'].map(k => C[k]),
    boxes,
    shell: boxes.length,          // how many of the boxes are this file's (the part files' come after)
    sky: [0.02, 0.03, 0.07],
    real: { pats: { 24: { on: 'wall' }, 25: 'stone', 26: { on: 'wall', rough: 0.5 } } },      // the realistic look: js/real.js
    spawn: { x: 540, y: 0, z: 372, yaw: -Math.PI / 2 },
    killY: CELLAR - 30,
    floors: [-2, 262],            // where the cellar and the upper floor part from the ground floor (js/modes.js, js/prowler.js)
    // every space a player or a bug can be in, hidden ones too: all that is inside the outer layer, the top and the dirt
    rooms: [[-12, CELLAR, -12, 652, TOP, 412]],
    // patterns 11-23 are the bungalow's; then this house's own. paint(u, v, x, y) is called by the renderer only (its h2, fbm and PK are in scope there).
    textures: HT.concat([
      { rep: 48, size: 128, paint: (u, v, x, y) => {                                                                                        // 24 wallpaper: stripes 6 wide, a sprig on every other one
        const s = Math.floor(u * 8), fu = fr(u * 8), fv = fr(v * 4 + (s & 2 ? 0.5 : 0));
        let c = (s & 1 ? 0.9 : 0.8) + 0.05 * (fbm(u, v, 6, 6, 301, 3) - 0.5) + 0.03 * (h2(x, y, 303) - 0.5);
        if (fu < 0.06 || fu > 0.94) c -= 0.08;
        if (!(s & 1)) { const d = Math.hypot((fu - 0.5) * 1.4, fv - 0.5); if (d < 0.16) return [c * 0.78, c * 0.62, c * 0.6]; if (Math.abs(fu - 0.5) < 0.05 && fv > 0.5 && fv < 0.85) return [c * 0.6, c * 0.74, c * 0.56]; }
        return c * (1 - 0.12 * PK.ss(0.6, 0.85, fbm(u, v, 2, 2, 305, 3))); } },
      { rep: 64, size: 128, paint: (u, v, x, y) => {                                                                                        // 25 fieldstone: big uneven stones in mortar, damp
        const t = PK.tile(u, v, 3, 4, true), k = h2(t.i, t.j, 311), dx = Math.min(t.fu, 1 - t.fu) * 21, dy = Math.min(t.fv, 1 - t.fv) * 16;
        if (Math.min(dx, dy) < 0.9 + 1.2 * (fbm(u, v, 12, 12, 313, 2) - 0.4)) return 0.42 + 0.12 * fbm(u, v, 24, 24, 315, 2);
        let c = 0.62 + 0.3 * k + 0.16 * (fbm(u, v, 8, 8, 317, 3) - 0.5) + 0.06 * (h2(x, y, 319) - 0.5);
        if (dy < 2) c += t.fv > 0.5 ? 0.05 : -0.07;
        c *= 1 - 0.2 * PK.ss(0.55, 0.8, fbm(u, v, 2, 3, 321, 3));
        return [c * (0.98 + 0.06 * k), c, c * (0.96 - 0.06 * k)]; } },
      { rep: 40, size: 64, paint: (u, v, x, y) => {                                                                                         // 26 old lino: a check of 10, worn
        const i = Math.floor(u * 4), j = Math.floor(v * 4), fu = fr(u * 4), fv = fr(v * 4);
        let c = ((i + j) & 1 ? 0.92 : 0.66) + 0.06 * (fbm(u, v, 6, 6, 331, 3) - 0.5) + 0.04 * (h2(x, y, 333) - 0.5);
        if (Math.min(fu, 1 - fu, fv, 1 - fv) < 0.03) c -= 0.06;
        return c * (1 - 0.18 * PK.ss(0.55, 0.8, fbm(u, v, 2, 2, 335, 3))); } }
    ]),
    // Night. The moon comes in from the north-east; a lamp, two night-lights, and two fires banked for the night.
    lights: [
      { name: 'moon', type: 'sun', dir: [-0.60, -0.58, 0.55], color: [0.18, 0.25, 0.38], windows: moon },
      { name: 'lamp', type: 'point', x: 600, y: 64, z: 200, color: [1, 0.78, 0.48], power: 3800 },
      { name: 'night', type: 'point', x: 635, y: 32, z: 368, color: [1, 0.72, 0.4], power: 380, r: 1 },
      { name: 'kids', type: 'point', x: 5, y: UP + 32, z: 32, color: [1, 0.72, 0.4], power: 320, r: 1 },
      { name: 'range', type: 'point', x: 225, y: 30, z: 62, color: [1, 0.5, 0.2], power: 420, r: 1 },
      { name: 'furnace', type: 'point', x: 377, y: -126, z: 162, color: [1, 0.45, 0.15], power: 520, r: 1 }
    ],
    skylight: { color: [0.09, 0.13, 0.22], windows: sky },
    // the house's own sounds (js/audio.js): the furnace, the wind at an upstairs window, the kitchen pump dripping, something shifting upstairs, a clock
    sounds: [
      { name: 'furnace', at: [414, -110, 162], first: 30, every: [80, 160] },
      { name: 'moan', at: [646, UP + 150, 128], every: [16, 44], pitch: [0.8, 1.1] },
      { name: 'drip', at: [98, 84, 24], every: [2, 5], vol: 0.7 },
      { name: 'shift', along: [[40, UP + 2, 120], [600, UP + 2, 120]], every: [50, 120] },
      { name: 'creak', along: [[200, 240, 290], [450, 30, 290]], every: [30, 80] }
    ],
    bake: { lm: 6, rays: 32, tight: true },
    // hearts: each Hunt game puts one on a share of these
    pickups: [
      { kind: 'health', x: 150, y: 3, z: 392 }, { kind: 'health', x: 400, y: 3, z: 300 }, { kind: 'health', x: 140, y: 4, z: 253 }, { kind: 'health', x: -7, y: 4, z: 150 },
      { kind: 'health', x: 30, y: CELLAR + 3, z: 30 }, { kind: 'health', x: 440, y: CELLAR + 3, z: 360 }, { kind: 'health', x: 600, y: SHELF + 3, z: 100 }, { kind: 'health', x: 414, y: -57, z: 162 },
      { kind: 'health', x: 140, y: 245, z: 200 }, { kind: 'health', x: 220, y: 245, z: 20 }, { kind: 'health', x: 300, y: 245, z: 400 }, { kind: 'health', x: 100, y: UP + 3, z: 300 },
      { kind: 'health', x: 440, y: UP + 3, z: 370 }, { kind: 'health', x: 600, y: UP + 3, z: 290 }, { kind: 'health', x: 290, y: 157, z: 300 }
    ],
    // places the weapons, the hook, the jetpack and jars of bug poison may lie (js/modes.js deals them): tier 1 near the start, 3 far off;
    // foot: reached from the start on foot (down the cellar stairs counts; up the stairs does not). The furniture parts add theirs.
    finds: [
      { x: 470, y: 3, z: 372, tier: 1, foot: true }, { x: 600, y: 3, z: 300, tier: 1, foot: true },             // the hall, either side of the start
      { x: 60, y: 3, z: 372, tier: 2, foot: true }, { x: 420, y: 3, z: 300, tier: 2, foot: true },              // the hall's far end; under the stairs
      { x: 60, y: CELLAR + 3, z: 300, tier: 3, foot: true }, { x: 600, y: SHELF + 3, z: 360, tier: 3, foot: true },         // the cellar; the dirt under the parlour
      { x: 140, y: 245, z: 380, tier: 3 }, { x: 60, y: UP + 3, z: 372, tier: 2 }, { x: 520, y: UP + 3, z: 300, tier: 2 }      // between the floors; the landing
    ],
    // where bugs breed; the furniture parts add theirs
    nests: [
      { x: 430, y: 0, z: 290, zone: 'Under the stairs' }, { x: 140, y: 1, z: 253, zone: 'Inside the hall wall' }, { x: 20, y: CELLAR, z: 20, zone: 'Cellar' },
      { x: 450, y: CELLAR, z: 30, zone: 'Cellar' }, { x: 600, y: SHELF, z: 60, zone: 'Under the parlour' }, { x: 140, y: 242, z: 100, zone: 'Between the floors' },
      { x: 220, y: 242, z: 120, zone: 'Between the floors' }, { x: 300, y: 242, z: 370, zone: 'Between the floors' },
      // walled in: only the cutter gets to these
      { x: 420, y: 1, z: 253, zone: 'Inside the hall wall' }, { x: 540, y: 242, z: 200, zone: 'Between the floors' }, { x: 60, y: 242, z: 330, zone: 'Between the floors' },
      { x: 647, y: 1, z: 60, zone: 'Inside the east wall' }, { x: 420, y: UP + 1, z: 253, zone: 'Inside the landing wall' }, { x: 260, y: UP + 1, z: 407, zone: 'Inside the front wall' }
    ],
    vents,
    // where something big may have its lair (js/prowler.js), and the ways to it from the ground floor: the cellar stairs, the stairs
    lairs: (() => {
      const down = [[[190, 1, 295], [380, CELLAR + 2, 295]]], up = [[[510, 1, 292], [170, UP + 2, 292]]];
      return [{ x: 60, y: CELLAR, z: 60, zone: 'Cellar', via: down }, { x: 60, y: CELLAR, z: 340, zone: 'Cellar', via: down }, { x: 600, y: UP, z: 60, zone: 'Bedroom', via: up }];
    })(),
    food: [],
    // the warm places, where the bugs crowd on a Cold Snap (js/tonight.js): { x, y, z, zone, what }, y the surface a bug stands on (levels/house.js says more)
    warm: [
      { x: 225, y: 0, z: 66, zone: 'Kitchen', what: 'the range' }, { x: 200, y: 131, z: 14, zone: 'Kitchen', what: 'the warming shelf' },
      { x: 374, y: CELLAR, z: 162, zone: 'Cellar', what: 'the furnace door' }, { x: 414, y: -60, z: 162, zone: 'Cellar', what: 'the top of the furnace' },
      { x: 606, y: 49, z: 206, zone: 'Parlour', what: 'the lamp table' }, { x: 618, y: 53, z: 28, zone: 'Parlour', what: 'the wireless set' },
      { x: 8, y: UP, z: 36, zone: 'Kids\' room', what: 'the night-light' }
    ],
    // the names of the storeys, lowest first, split by the floor lines above
    storeys: ['the cellar', 'the ground floor', 'upstairs'],
    // names of places, the more particular ones first
    zones: [
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => Z('Under the stairs', 470 - 26 * i, 0, 260, 496 - 26 * i, 22 * i - 3, 322)), Z('Under the stairs', 184, -1, 260, 202, 240, 322),
      Z('Cellar stairs', 202, CELLAR, 264, 378, 0, 326), Z('Stairs', 184, 0, 260, 496, UP + 2, 330),
      Z('Between the floors', -12, 240, -12, 652, 263, 412),
      Z('Kitchen door', 36, 0, 245, 120, 212, 261), Z('Archway', 486, 0, 245, 604, 212, 261), Z('Front door', 496, 0, 400, 580, 212, 412),
      Z('Inside the hall wall', 0, -1, 246, 640, 240, 260), Z('Inside the kitchen wall', 306, -1, 0, 320, 240, 246),
      Z('Inside the landing wall', 0, 263, 246, 640, TOP, 260), Z('Inside the bedroom wall', 306, 263, 0, 320, TOP, 246),
      Z('Inside the closet wall', 546, 263, 326, 640, TOP, 340), Z('Inside the closet wall', 546, 263, 340, 560, TOP, 400),
      Z('Inside the west wall', -12, -1, -12, 0, TOP, 412), Z('Inside the east wall', 640, -1, -12, 652, TOP, 412), Z('Inside the back wall', 0, -1, -12, 640, TOP, 0), Z('Inside the front wall', 0, -1, 400, 640, TOP, 412),
      Z('Kitchen', 0, 0, 0, 306, 240, 246), Z('Parlour', 320, 0, 0, 640, 240, 246), Z('Hall', 0, 0, 260, 640, 240, 400),
      Z('Kids\' room', 0, UP, 0, 306, TOP, 246), Z('Bedroom', 320, UP, 0, 640, TOP, 246), Z('Linen closet', 560, UP, 340, 640, TOP, 400), Z('Landing', 0, UP, 260, 640, TOP, 400),
      Z('Under the parlour', 480, SHELF, -12, 652, 0, 412), Z('Cellar', -12, CELLAR, -12, 652, 0, 412)
    ],
    // for the part files
    B, put, C, T, AUTO, CUT, plan, keep, UP, TOP, CELLAR, SHELF, paint, kit,      // put(x0, y0, z0, x1, y1, z1, mat, color, pattern): a box by its two corners
    parts: ['farmhouse-down', 'farmhouse-up', 'farmhouse-secrets', 'farmhouse-wiring', 'farmhouse-hollows', 'farmhouse-walls']      // the part files' names, in the order the page loads them: the baker runs them after this file
  };
})();
