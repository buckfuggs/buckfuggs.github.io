// The house the sandbox modes are played in: a small wooden house at night, built the way a house is built, so that there
// is a way through, behind, under or over everything. Units are centimetres; x runs left to right, z from the back wall
// towards the front, y up. This file is the shell only (walls and what is inside them, floors, attic, crawl space, doors,
// windows, fireplace, ducts, pipes, the lights left on). The rooms are furnished by part files.
//
//         x 0        233 247       393 407          629 651               960
//   z   0 +----w------+-+-----------+-+------w-------+-+-------w-----------+     w  window
//         |           | |  CLOSET   | |              |c|                   |     c  plumbing chase (crawl space to attic)
//         w  BEDROOM  | +---door----+ |   BATHROOM   |h|    UTILITY ROOM   |
//         |           +-+           | |  (light on)  |a|                   |
//         |                         | |              |s|                   |
//     213 +------------[door]-------+-+---[door]-----+e+------[door]-------+
//     227 w            HALL   attic hatch at x 362-398    start (576, 252) w
//     293 +------[ archway ]--------------+-+-------[door]-----------------+
//     307 |                               | |                              |
//         |         LIVING ROOM           | |          WORKSHOP            |
//         w   (piano wall: x 0,           | |                              w
//         |    z 310-480)        lamp     | |                              |
//     640 +-[front door]-[fireplace]--w---+-+------------------------------+
//                                        473 487
//
// Heights:  -68 dirt | -68..-13 crawl space (girders on block piers, pipes, the duct trunk under the hall) |
//   -13..-3 floor joists (every 40 along x) | -3..-1 subfloor | -1..0 carpet, tiles or planks | 0 floor | 204 door tops |
//   240 ceiling | 240..242 ceiling drywall | 242..252 ceiling joists, pink insulation between them to 250 |
//   254 the attic's deck of boards (x 80-880, z 232-392) | 268 the roof's underside at the eaves, sloping up 13 every 40 to 375.9 at the ridge (z 320).
// Walls: a 10 cm cavity between two 2 cm skins of drywall; studs 4 wide every 40 (on whole multiples of 40), a plate at
//   the bottom (top at y 1) and at the top (236-240). The outer walls have one skin, then the cavity (some bays full of
//   insulation), then an outer layer that cannot be cut. Neither can the roof, the dirt, brick, tiles, metal or glass.
// Ways in that need no cutter: doors ajar, mouse holes (8 wide, 9 high), missing outlet covers (30 up), floor registers into
//   the ducts, holes round the bathroom pipes, the plumbing chase's access hole in the utility room, the fireplace flue, the
//   attic hatch (and two boards missing from the attic's deck), the closet's hatch to the crawl space.
//
// Adding a part: a file levels/house-<name>.js, loaded by the page after this one, and its name ('house-<name>') in `parts`
// at the end of this file (the baker reads that list before it runs any part, so a part cannot add itself):
//   (function () { const L = LEVELS.house, B = L.B, C = L.C, T = L.T;
//     C.sofa = [0.5, 0.2, 0.2]; L.CUT.sofa = 1;                  // a new color; what the cutter makes of it (1 soft, 2 wood); L.AUTO.sofa = T.weave gives it a pattern
//     B(x, y, z, width, height, depth, 'W', 'sofa', T.weave);    // returns the box. Materials: 'W' grippy, 'S' slick, 'H' hot, 'D' looks only
//     L.nests.push({ x, y, z, zone }); L.vents.push(...); L.pickups.push({ kind: 'health', x, y, z });
//     L.finds.push({ x, y, z, tier, foot });                    // a place a weapon, a tool or a jar of poison may lie (js/modes.js deals them): y 3 over a surface, tier 1 near the start .. 3 far;
//                                                               // foot: true where it is reached from the start on foot, without the hook or the jetpack (tools/test-house.js checks it)
//   })();
//   L.plan says where everything is (rooms, doors, windows, registers, holes, lights); L.keep lists the spaces to leave empty.
// After changing boxes or lights:  node bake.js house      Checks:  node tools/test-house.js
(function () {
  'use strict';
  // pattern numbers: the renderer's own, then this level's textures (below)
  const T = { plain: 0, tiles: 1, wood: 2, walltiles: 3, glow: 4, glass: 5, metal: 6, plaster: 7, counter: 8, weave: 9,
    carpet: 11, planks: 12, brick: 13, pink: 14, dirt: 15, boards: 16, block: 17, popcorn: 18, timber: 19, beam: 20, ladder: 21, mosaic: 22, lino: 23 };
  const C = {
    wallBed: [0.70, 0.76, 0.82], wallBath: [0.84, 0.90, 0.88], wallUtil: [0.76, 0.76, 0.72], wallHall: [0.88, 0.84, 0.72], wallLiv: [0.84, 0.76, 0.64],
    wallShop: [0.72, 0.76, 0.68], wallCloset: [0.82, 0.80, 0.76], ceil: [0.92, 0.91, 0.88],
    stud: [0.80, 0.66, 0.44], plate: [0.74, 0.60, 0.40], joist: [0.66, 0.52, 0.34], beam: [0.55, 0.42, 0.27], subfloor: [0.62, 0.50, 0.34], boards: [0.68, 0.56, 0.38],
    planks: [0.66, 0.46, 0.26], planksShop: [0.56, 0.45, 0.31], door: [0.72, 0.54, 0.34], trim: [0.86, 0.84, 0.78], sill: [0.50, 0.36, 0.22], mantel: [0.42, 0.26, 0.14],
    ladder: [0.74, 0.60, 0.38], pole: [0.30, 0.22, 0.16],
    carpet: [0.44, 0.50, 0.64], vinyl: [0.62, 0.66, 0.60], pink: [0.96, 0.56, 0.66],
    tile: [0.86, 0.90, 0.90], brick: [0.86, 0.62, 0.52], block: [0.62, 0.62, 0.60], sheath: [0.50, 0.40, 0.28], roof: [0.36, 0.29, 0.21], dirt: [0.40, 0.31, 0.22],
    duct: [0.66, 0.69, 0.72], pipe: [0.58, 0.60, 0.60], brass: [0.62, 0.50, 0.26], doorOut: [0.34, 0.22, 0.16],
    night: [0.10, 0.15, 0.27], lampGlow: [1, 0.84, 0.58], bathGlow: [0.95, 0.97, 1], nightGlow: [1, 0.75, 0.4]
  };
  // surfaces with no pattern given get one from their color
  const AUTO = { wallBed: 7, wallBath: 7, wallUtil: 7, wallHall: 7, wallLiv: 7, wallShop: 7, wallCloset: 7, ceil: T.popcorn,
    stud: T.timber, pole: T.timber, plate: T.beam, joist: T.beam, beam: T.beam, mantel: T.beam, sill: T.beam, subfloor: T.boards, boards: T.boards, sheath: T.boards, roof: T.boards,
    planks: T.planks, planksShop: T.planks, door: T.wood, doorOut: T.wood, ladder: T.ladder, carpet: T.carpet, vinyl: T.lino, pink: T.pink, tile: T.mosaic,
    brick: T.brick, block: T.block, dirt: T.dirt, duct: T.metal, pipe: T.metal, brass: T.metal };
  // what the cutter makes of a surface, by its color: 1 cuts fast (drywall, carpet, insulation), 2 slowly (wood); anything else it cannot cut
  const CUT = { wallBed: 1, wallBath: 1, wallUtil: 1, wallHall: 1, wallLiv: 1, wallShop: 1, wallCloset: 1, ceil: 1, carpet: 1, vinyl: 1, pink: 1,
    stud: 2, plate: 2, joist: 2, beam: 2, subfloor: 2, boards: 2, planks: 2, planksShop: 2, door: 2, trim: 2, sill: 2, mantel: 2, ladder: 2, pole: 2 };
  const boxes = [];
  // the roof's slopes: its underside rises 13 every 40 from 268 at the eaves (z -12 and 652) to 375.9 at the ridge, z 320
  const ROOF_UNDER = z => 268 + 0.325 * (z <= 320 ? z + 12 : 652 - z);
  const ROOF_N = [MeshKit.slope(2, -12, 268, 320, 375.9, false), MeshKit.slope(2, 652, 268, 320, 375.9, false)];      // the solid is over these (its underside)
  const ROOF_TOP = [MeshKit.slope(2, -12, 294, 320, 401.9, true), MeshKit.slope(2, 652, 294, 320, 401.9, true)];      // and under these (its top)
  const UNDER = b => { b.planes = ROOF_N.map(q => [-q[0], -q[1], -q[2], -q[3]]); return b; };                  // a thing cut off where the roof's underside is
  const put = (x0, y0, z0, x1, y1, z1, mat, color, pat) => { const b = { x0, y0, z0, x1, y1, z1, mat, color: C[color] || color, pat: pat || AUTO[color] || 0, cut: CUT[color] || 0 }; boxes.push(b); return b; };
  // the way the part files add a box: corner, size, material, color (a name in C), pattern
  const B = (x, y, z, w, h, d, mat, color, pat) => put(x, y, z, x + w, y + h, z + d, mat, color, pat);

  // ---- noted down for whoever furnishes the rooms: the plan, the spaces to keep clear, and where bugs can come out ----
  const plan = { rooms: {}, lights: {} }, keep = [], vents = [], sky = [], moon = [];
  const room = (key, name, box, floor, note, more) => { plan.rooms[key] = { name, box, more: more || [], floor, note, doors: [], windows: [], vents: [], outlets: [], mouseholes: [], hatches: [], pipeholes: [], builtin: [] }; };
  const mark = (key, kind, box, note) => { plan.rooms[key][kind].push({ box, note }); };
  const vent = (x, y, z, key) => { vents.push({ x, y, z, zone: plan.rooms[key].name }); };
  room('bedroom', 'Bedroom', [0, 0, 0, 233, 240, 213], 'carpet', 'Dark, the moon comes in by the back window. The closet takes the corner x 233-393, z 0-80.', [[233, 0, 80, 393, 240, 213]]);
  room('closet', 'Closet', [247, 0, 0, 393, 240, 66], 'carpet', 'A hatch in the floor at its east end goes down to the crawl space.');
  room('bathroom', 'Bathroom', [407, 0, 0, 629, 240, 213], 'small tiles (cannot be cut)', 'The ceiling light is left on. The plumbing is in the east wall: the sink goes against it over the pipe hole at z 176-186, the tub over the hole at z 32-44.');
  room('utility', 'Utility room', [651, 0, 0, 960, 240, 213], 'vinyl', 'Dark, a little moon through the back window. The furnace stands over the duct opening in the floor; water heater and washer go by the west wall (the plumbing chase), clear of its access hole at z 130-142.');
  room('hall', 'Hall', [0, 0, 227, 960, 240, 293], 'planks', 'The game starts at x 576, z 252 by the night-light, looking west. The attic ladder hangs under the hatch at x 368-384, z 282-284, from y 72 up.');
  room('living', 'Living room', [0, 0, 307, 473, 240, 640], 'planks', 'The west wall is bare from z 310 to 480 for the piano. Fireplace, front door and a window on the front wall; the lamp that is on stands right of the fireplace, at x 311-327, z 562-578.');
  room('workshop', 'Workshop', [487, 0, 307, 960, 240, 640], 'planks', 'Dark.');
  room('attic', 'Attic', [-12, 242, -12, 972, 372, 652], 'ceiling joists every 40 (tops at 252) with insulation between them (top at 250); a deck of boards at 254 over x 80-880, z 232-392',
    'Dark but for the moon through the slatted vent in the east gable. The underside of the roof is 268 at the eaves (z -12 and 652) and slopes up 13 every 40 to 375.9 at the ridge (z 320): ROOF_UNDER(z). Posts at x 160, 480 and 800 on the ridge line, each with a tie beam at 321-329 from z 188 to 452. The chimney comes up at x 202-278, z 624-652, the plumbing chase at x 631-649, z 122-158.');
  room('crawl', 'Crawl space', [-12, -68, -12, 972, -13, 652], 'dirt (cannot be cut)',
    'Dark. Joists overhead every 40, girders along x at z 96-104 and 438-446 on block piers 16 square every 160 from x 72, the duct trunk under the hall (x 110-770, z 238-262, y -27..-13), drain pipes under the bathroom, the foot of the chimney at x 202-278, z 624-652.');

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
  // frame(the axis it runs along, where d = 0 is, flip: d grows towards lower x or z) gives box() and rect() in those measures.
  const frame = (ax, c, flip) => {
    const rect = (u0, u1, y0, y1, d0, d1) => { const w0 = flip ? c - d1 : c + d0, w1 = flip ? c - d0 : c + d1; return ax === 'x' ? [u0, y0, w0, u1, y1, w1] : [w0, y0, u0, w1, y1, u1]; };
    return { rect, box: (u0, u1, y0, y1, d0, d1, mat, color, pat) => put(...rect(u0, u1, y0, y1, d0, d1), mat, color, pat) };
  };
  // wall(F, o) builds one. o: t cavity depth (10); a, b the cavity's ends; A and B the skins on its low and high side, in stretches
  // [from, to, color] (an outer wall has only B); holesA, holesB [[u0, u1, y0, y1], ...] in them; doors [[u0, u1], ...] framed openings
  // right through; studs on every multiple of 40 but noStud, those in notch start 11 up (a way through at the bottom); endA, endB a
  // stud at that end; noBot, noTop gaps in the plates; rows where the studs stand through the wall (the chase has two rows);
  // pink the bays (named by the stud they start at) full of insulation; blocks [[bay, height], ...] a block across a bay.
  function wall(F, o) {
    const t = o.t || 10, dspan = (o.doors || []).map(d => [d[0] - 4, d[1] + 4]), lo = o.A ? -3 : 0;
    for (const [side, d0] of [['A', -2], ['B', t]]) for (const s of o[side] || []) {
      const holes = (o['holes' + side] || []).concat(dspan.map(d => [d[0], d[1], -1, 212]));
      for (const r of minus(s[0], s[1], -1, 240, holes)) F.box(r[0], r[1], r[2], r[3], d0, d0 + 2, 'S', s[2]);
    }
    for (const g of span(o.a, o.b, dspan.concat(o.noBot || []))) F.box(g[0], g[1], -1, 1, 0, t, 'W', 'plate');
    for (const g of span(o.a, o.b, o.noTop || [])) F.box(g[0], g[1], 236, 240, 0, t, 'W', 'plate');
    const stud = (u0, u1, y0) => { for (const r of o.rows || [[0, t]]) F.box(u0, u1, y0, 236, r[0], r[1], 'W', 'stud'); };
    for (let g = Math.ceil((o.a + 2) / 40) * 40; g + 2 <= o.b; g += 40)
      if (!dspan.some(d => g + 2 > d[0] && g - 2 < d[1]) && !(o.noStud || []).includes(g)) stud(g - 2, g + 2, (o.notch || []).includes(g) ? 11 : 1);
    if (o.endA) stud(o.a, o.a + 4, 1);
    if (o.endB) stud(o.b - 4, o.b, 1);
    for (const d of o.doors || []) {              // threshold, two posts and a header, standing 1 proud of the skins; over the header the wall is hollow
      F.box(d[0] - 4, d[1] + 4, -1, 0, lo ? -2 : 0, t + 2, 'W', 'sill');
      F.box(d[0] - 4, d[0], 0, 204, lo, t + 3, 'W', 'trim'); F.box(d[1], d[1] + 4, 0, 204, lo, t + 3, 'W', 'trim'); F.box(d[0] - 4, d[1] + 4, 204, 212, lo, t + 3, 'W', 'trim');
    }
    for (const g of o.pink || []) F.box(g + 2, g + 38, 1, 236, 0, t, 'S', 'pink');
    for (const g of o.blocks || []) F.box(g[0] + 2, g[0] + 38, g[1], g[1] + 4, 0, t, 'W', 'plate');
  }
  // a ready-made opening in a skin (side 'A' or 'B'): a mouse hole at the floor, or higher up a missing outlet cover. Noted on the plan,
  // with clear room in front of it and a spot where bugs come out. Returns the hole for wall().
  function hole(F, t, side, key, kind, u0, u1, y0, y1, note) {
    const a = side === 'A', y = Math.max(y0, 0), um = (u0 + u1) / 2, dv = y0 > 0 ? (a ? -1 : t + 1) : (a ? -7 : t + 7), v = F.rect(um, um, y, y, dv, dv);
    mark(key, kind, F.rect(u0, u1, y, y1, a ? -2 : t, a ? 0 : t + 2), note);
    keep.push(F.rect(u0 - 3, u1 + 3, y, y1 + 4, a ? -18 : t + 2, a ? -2 : t + 18));
    vent(v[0], v[1], v[2], key);
    return [u0, u1, y0, y1];
  }
  // a door through a wall, on the plan of both rooms; clear room in front of it on both sides and through its gap [u0, u1, height]
  function door(F, d0, d1, keyA, keyB, note, gap) {
    for (const k of [keyA, keyB]) if (k) mark(k, 'doors', F.rect(d0, d1, 0, 204, -2, 12), note);
    if (keyA) keep.push(F.rect(d0, d1, 0, 204, -34, -4));
    keep.push(F.rect(d0, d1, 0, 204, 14, 44));
    if (gap) keep.push(F.rect(gap[0], gap[1], 0, gap[2], -4, 14));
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
  const FW = frame('z', -12), FE = frame('z', 972, true), FN = frame('x', -12), FS = frame('x', 652, true);      // the outer walls: west, east, back, front
  const HB = frame('x', 215), HF = frame('x', 295), BB = frame('z', 395), CH = frame('z', 631), LW = frame('z', 475), CW = frame('z', 235), CF = frame('x', 68);

  // ================= the ground, the outer layer, the roof: none of it can be cut =================
  put(-18, -80, -18, 978, -68, 658, 'S', 'dirt');
  // the roof: two slopes (js/core.js: a box with planes), 26 thick, from the eaves (268 under, at z -12 and 652) up to the ridge at z 320,
  // in strips 40 wide like the boards it is made of; the gables are cut to the same slopes
  for (const [x0, z0, x1, z1, top] of [[-18, -18, -12, 658, 402], [972, -18, 978, 658, 402], [-12, -18, 972, -12, 268], [-12, 652, 972, 658, 268]]) {
    put(x0, -68, z0, x1, -3, z1, 'W', 'block'); const g = put(x0, -3, z0, x1, top, z1, 'W', 'sheath');      // foundation, then sheathing boards (the gables go up to the ridge)
    if (top > 268) g.planes = ROOF_TOP;
  }
  for (let i = 0; i < 9; i++) {
    const a0 = -12 + 40 * i, a1 = Math.min(28 + 40 * i, 320), b1 = 652 - 40 * i, b0 = Math.max(612 - 40 * i, 320);
    put(-12, ROOF_UNDER(a0), a0, 972, ROOF_UNDER(a1) + 26, a1, 'W', 'roof').planes = [ROOF_N[0], ROOF_TOP[0]];
    put(-12, ROOF_UNDER(b1), b0, 972, ROOF_UNDER(b0) + 26, b1, 'W', 'roof').planes = [ROOF_N[1], ROOF_TOP[1]];
  }

  // ================= floors =================
  const HATCH = [365, 391, 18, 48], STACK = [631, 644, 122, 158], HEARTH = [196, 284, 604, 624], BASE = [202, 278, 624, 652];
  const SINK = [605, 619, 175, 187], TUB = [605, 619, 31, 45];      // the holes round the bathroom drains: 12 by 10 inside their lining
  // the floor registers (their grilles are gone): each opens into a duct under the floor
  const REG = { bedroom: [134, 146, 180, 204], living: [134, 146, 316, 340], bathroom: [534, 546, 180, 204], workshop: [534, 546, 316, 340], hall: [290, 310, 245, 255], utility: [726, 754, 156, 186] };
  slab(-12, 972, -12, 652, -3, -1, [HATCH, STACK, BASE, SINK, TUB, ...Object.values(REG)], 'W', 'subfloor');
  slab(0, 393, 0, 213, -1, 0, [REG.bedroom, [233, 393, 0, 80]], 'S', 'carpet');
  slab(247, 393, 0, 66, -1, 0, [HATCH], 'S', 'carpet');
  slab(407, 629, 0, 213, -1, 0, [REG.bathroom, SINK, TUB], 'S', 'tile');
  slab(651, 960, 0, 213, -1, 0, [REG.utility], 'S', 'vinyl');
  slab(0, 960, 227, 293, -1, 0, [REG.hall], 'W', 'planks');
  slab(0, 473, 307, 640, -1, 0, [REG.living, HEARTH, [202, 278, 624, 640]], 'W', 'planks');
  slab(487, 960, 307, 640, -1, 0, [REG.workshop], 'W', 'planksShop');
  // A hole in the floor gets a sheet-metal lining 1 thick: the gloves find no hold on it, so whoever walks in drops in
  // (on the wooden edge they would catch, and climb straight out again). Gives back the opening that is left.
  const lined = (r, color) => {
    put(r[0], -3, r[2], r[1], 0, r[2] + 1, 'S', color); put(r[0], -3, r[3] - 1, r[1], 0, r[3], 'S', color);
    put(r[0], -3, r[2] + 1, r[0] + 1, 0, r[3] - 1, 'S', color); put(r[1] - 1, -3, r[2] + 1, r[1], 0, r[3] - 1, 'S', color);
    return [r[0] + 1, -3, r[2] + 1, r[1] - 1, 0, r[3] - 1];
  };
  for (const k in REG) {
    const r = REG[k];
    mark(k, 'vents', lined(r, 'duct'), k === 'utility' ? 'the duct opening the furnace stands over (leave a way out of the furnace): a drop of 13 into the duct that leads to the trunk under the hall'
      : k === 'hall' ? 'a floor register without its grille: a drop of 25 into the duct trunk' : 'a floor register without its grille: a drop of 13 into the duct');
    keep.push([r[0] - 4, 0, r[2] - 4, r[1] + 4, 16, r[3] + 4]);
  }
  mark('bathroom', 'pipeholes', lined(SINK, 'pipe'), 'round the sink drain, down to the crawl space: leave 10 clear above it and a way to it');
  mark('bathroom', 'pipeholes', lined(TUB, 'pipe'), 'round the tub drain, down to the crawl space: leave 10 clear above it and a way to it');
  keep.push([SINK[0] - 2, 2, SINK[2] - 2, SINK[1] + 2, 10, SINK[3] + 2], [TUB[0] - 2, 2, TUB[2] - 2, TUB[1] + 2, 10, TUB[3] + 2]);

  // ---- under the floor: joists along z, rims, two girders on block piers ----
  for (let k = 0; k <= 24; k++) put(40 * k - 2, -13, k === 16 ? 213 : -8, 40 * k + 2, -3, k === 6 ? 620 : 648, 'W', 'joist');     // none under the chase; one stops at the chimney
  put(602, -13, 209, 678, -3, 213, 'W', 'joist'); put(202, -13, 620, 278, -3, 624, 'W', 'joist');
  put(-12, -13, -12, 972, -3, -8, 'W', 'joist'); put(-12, -13, 648, 202, -3, 652, 'W', 'joist'); put(278, -13, 648, 972, -3, 652, 'W', 'joist');
  put(-12, -13, -8, -8, -3, 648, 'W', 'joist'); put(968, -13, -8, 972, -3, 648, 'W', 'joist');
  for (const z of [96, 438]) { put(-12, -23, z, 972, -13, z + 8, 'W', 'beam'); for (let x = 72; x < 960; x += 160) put(x, -68, z - 4, x + 16, -23, z + 12, 'W', 'block'); }

  // ---- heating ducts: a sheet-metal trunk hung under the joists along the hall (its west end has lost its cap), and joist bays
  // closed underneath with a pan, each leading from the trunk to a register ----
  put(110, -27, 238, 770, -25, 262, 'S', 'duct'); put(110, -25, 238, 770, -13, 240, 'S', 'duct'); put(110, -25, 260, 770, -13, 262, 'S', 'duct'); put(768, -25, 240, 770, -15, 260, 'S', 'duct');
  for (const g of span(110, 770, [[122, 158], [282, 318], [522, 558], [722, 758]])) put(g[0], -15, 240, g[1], -13, 260, 'S', 'duct');
  for (const x of [120, 520]) {                 // to the bedroom and living room, to the bathroom and workshop
    put(x - 2, -15, 170, x + 42, -13, 238, 'S', 'duct'); put(x - 2, -15, 262, x + 42, -13, 350, 'S', 'duct');
    put(x + 2, -13, 170, x + 38, -3, 172, 'W', 'joist'); put(x + 2, -13, 348, x + 38, -3, 350, 'W', 'joist');
  }
  put(718, -15, 146, 762, -13, 238, 'S', 'duct'); put(722, -13, 146, 758, -3, 148, 'W', 'joist'); put(722, -13, 260, 758, -3, 262, 'W', 'joist');      // to the furnace
  put(282, -13, 238, 318, -3, 240, 'W', 'joist'); put(282, -13, 260, 318, -3, 262, 'W', 'joist');                                                    // the hall's register sits on the trunk

  // ---- drain pipes ----
  put(636, -40, -12, 642, -34, 181, 'S', 'pipe'); UNDER(put(636, -34, 150, 642, ROOF_UNDER(156), 156, 'S', 'pipe'));       // the main drain, and the stack up through the chase to the roof
  put(607, -40, 33, 611, 2, 37, 'S', 'pipe'); put(611, -40, 33, 636, -36, 37, 'S', 'pipe');             // from the tub
  put(613, -40, 177, 617, 2, 181, 'S', 'pipe'); put(617, -40, 177, 636, -36, 181, 'S', 'pipe');         // from the sink

  // ================= ceiling and attic =================
  const HOLE_UP = [[362, 398, 240, 284], [631, 649, 122, 158], BASE, [162, 198, 215, 225], [522, 558, 295, 305], [42, 78, -12, -2]];     // hatch, chase, chimney, three wall bays open at the top
  slab(-12, 972, -12, 652, 240, 242, HOLE_UP, 'S', 'ceil');
  for (let k = 0; k <= 24; k++) put(40 * k - 2, 242, k === 16 ? 213 : -12, 40 * k + 2, 252, k === 6 ? 620 : 652, 'W', 'joist');
  put(602, 242, 209, 678, 252, 213, 'W', 'joist'); put(202, 242, 620, 278, 252, 624, 'W', 'joist');
  // insulation between the joists, but not under the deck of boards
  const GAPS = { 1: [-12, -2], 4: [215, 225], 5: [620, 652], 6: [620, 652], 15: [-12, 213], 16: [-12, 213] };
  for (let k = 0; k < 24; k++) for (const r of k > 1 && k < 22 ? [[-12, 232], [392, 652]] : [[-12, 652]])
    for (const g of span(r[0], r[1], GAPS[k] ? [GAPS[k]] : [])) put(40 * k + 2, 242, g[0], 40 * k + 38, 250, g[1], 'S', 'pink');
  put(602, 242, -12, 678, 250, 122, 'S', 'pink'); put(602, 242, 122, 631, 250, 158, 'S', 'pink'); put(649, 242, 122, 678, 250, 158, 'S', 'pink'); put(602, 242, 158, 678, 250, 209, 'S', 'pink');   // round the chase
  slab(80, 880, 232, 392, 252, 254, [[362, 398, 240, 284], [362, 398, 320, 352]], 'W', 'boards');      // the hatch; two boards are missing south of it
  for (const x of [160, 480, 800]) { UNDER(put(x - 2, 254, 318, x + 2, ROOF_UNDER(320), 322, 'W', 'stud')); put(x - 2, 321, 188, x + 2, 329, 318, 'W', 'joist'); put(x - 2, 321, 322, x + 2, 329, 452, 'W', 'joist'); }     // posts and tie beams
  // the slatted vent in the east gable: the moon comes in between the slats
  FE.box(296, 344, 296, 336, 0, 0.5, 'S', 'night', T.glow);
  for (let y = 298; y < 334; y += 6.5) FE.box(296, 344, y, y + 1.5, 0.7, 2.2, 'W', 'trim');
  FE.box(292, 296, 292, 340, 0, 2.5, 'W', 'trim'); FE.box(344, 348, 292, 340, 0, 2.5, 'W', 'trim'); FE.box(296, 344, 292, 296, 0, 2.5, 'W', 'trim'); FE.box(296, 344, 336, 340, 0, 2.5, 'W', 'trim');
  sky.push(FE.rect(296, 344, 296, 336, 0.6, 0.6)); moon.push(sky[sky.length - 1]);
  mark('attic', 'windows', FE.rect(292, 348, 292, 340, 0, 2.5), 'the slatted gable vent');
  // vents in the foundation: a little moonlight in the crawl space
  for (const [F, u] of [[FN, 200], [FN, 680], [FE, 150], [FE, 520]]) {
    F.box(u, u + 24, -34, -26, 0, 0.5, 'S', 'night', T.glow); F.box(u, u + 24, -30.6, -29.4, 0.7, 2, 'S', 'duct');
    sky.push(F.rect(u, u + 24, -34, -26, 0.6, 0.6)); moon.push(sky[sky.length - 1]);
    mark('crawl', 'windows', F.rect(u, u + 24, -34, -26, 0, 2), 'a vent in the foundation');
  }

  // ================= the outer walls =================
  wall(FW, { a: -12, b: 652, B: [[-2, 220, 'wallBed'], [220, 300, 'wallHall'], [300, 642, 'wallLiv']],
    holesB: [win(FW, 'bedroom', 42, 118, 90, 190), win(FW, 'hall', 242, 278, 100, 190), win(FW, 'living', 482, 558, 90, 190), [215, 225, -1, 240],
      hole(FW, 10, 'B', 'living', 'mouseholes', 370, 378, -1, 9, 'into the west wall (behind where the piano stands)')],
    noStud: [0, 80, 520], notch: [40], pink: [120, 160, 320, 400, 440, 560, 600] });
  FW.box(482, 558, 1, 86, 0, 10, 'S', 'pink');
  wall(FN, { a: -2, b: 962, B: [[0, 240, 'wallBed'], [240, 400, 'wallCloset'], [400, 640, 'wallBath'], [640, 960, 'wallUtil']],
    holesB: [hole(FN, 10, 'B', 'bedroom', 'mouseholes', 50, 58, -1, 9, 'into the back wall: from there round the corner under the west window, or up to the attic'),
      win(FN, 'bedroom', 122, 198, 90, 190, true), win(FN, 'bathroom', 522, 558, 140, 190, true), win(FN, 'utility', 762, 838, 140, 190, true),
      hole(FN, 10, 'B', 'utility', 'mouseholes', 850, 858, -1, 9, 'into the back wall')],
    noStud: [0, 160, 800], notch: [40, 880], noTop: [[42, 78]], pink: [80, 200, 280, 320, 400, 440, 480, 560, 600, 680, 720, 920] });
  FN.box(122, 198, 1, 86, 0, 10, 'S', 'pink'); FN.box(762, 838, 1, 136, 0, 10, 'S', 'pink');
  wall(FE, { a: -12, b: 652, B: [[-2, 220, 'wallUtil'], [220, 300, 'wallHall'], [300, 642, 'wallShop']],
    holesB: [win(FE, 'hall', 242, 278, 100, 190, true), win(FE, 'workshop', 442, 518, 100, 190, true), hole(FE, 10, 'B', 'workshop', 'mouseholes', 570, 578, -1, 9, 'into the east wall: from there round the corner into the front wall')],
    noStud: [480, 640], notch: [600], pink: [0, 40, 120, 160, 320, 360, 400] });
  FE.box(442, 518, 1, 96, 0, 10, 'S', 'pink');
  wall(FS, { a: -2, b: 962, B: [[0, 480, 'wallLiv'], [480, 960, 'wallShop']], doors: [[82, 158]],
    holesB: [[202, 278, -1, 240], win(FS, 'living', 362, 438, 90, 190), [475, 485, -1, 240], hole(FS, 10, 'B', 'workshop', 'mouseholes', 770, 778, -1, 9, 'into the front wall')],
    noStud: [240, 400, 480, 960], notch: [760, 800], noBot: [[202, 278]], noTop: [[202, 278]], pink: [0, 40, 160, 320, 520, 560, 640, 680, 840, 880] });
  FS.box(362, 438, 1, 86, 0, 10, 'S', 'pink');
  // the front door: shut for good, with a small pane the night shows through
  FS.box(82, 158, 0, 204, 0, 4, 'W', 'doorOut'); FS.box(104, 136, 140, 180, 4, 4.4, 'S', 'night', T.glow);
  sky.push(FS.rect(104, 136, 140, 180, 4.6, 4.6));
  door(FS, 82, 158, null, 'living', 'the front door: it does not open');

  // ================= the inner walls =================
  wall(HB, { a: -2, b: 960, A: [[0, 400, 'wallBed'], [400, 640, 'wallBath'], [640, 960, 'wallUtil']], B: [[0, 960, 'wallHall']], doors: [[282, 358], [442, 518], [802, 878]],
    holesA: [hole(HB, 10, 'A', 'bedroom', 'mouseholes', 90, 98, -1, 9, 'into the hall wall: the hall is two bays to the east'), [395, 405, -1, 240], [631, 649, -1, 240]],
    holesB: [hole(HB, 10, 'B', 'hall', 'mouseholes', 170, 178, -1, 9, 'into the hall wall: the bedroom is two bays to the west, the attic straight up'),
      hole(HB, 10, 'B', 'hall', 'outlets', 606, 614, 30, 39, 'an outlet without its cover: into the hall wall, and along it to the plumbing chase')],
    noStud: [0, 400, 640], notch: [40, 80, 120, 160, 560, 600], noTop: [[162, 198]], endB: true, blocks: [[600, 26], [720, 118]] });
  wall(HF, { a: 0, b: 960, A: [[0, 960, 'wallHall']], B: [[0, 480, 'wallLiv'], [480, 960, 'wallShop']], doors: [[202, 318], [642, 718]],
    holesA: [hole(HF, 10, 'A', 'hall', 'mouseholes', 530, 538, -1, 9, 'into the hall wall: west along it to the living room and the workshop wall, or up under the attic boards')],
    holesB: [hole(HF, 10, 'B', 'living', 'mouseholes', 410, 418, -1, 9, 'into the hall wall: east along it to the hall and the workshop wall'), [475, 485, -1, 240]],
    noStud: [480], notch: [440, 520], noTop: [[522, 558]], endA: true, endB: true });
  wall(BB, { a: 0, b: 215, A: [[0, 72, 'wallCloset'], [72, 213, 'wallBed']], B: [[0, 213, 'wallBath']],
    holesA: [hole(BB, 10, 'A', 'bedroom', 'outlets', 170, 178, 30, 39, 'an outlet without its cover: into the wall between bedroom and bathroom')],
    holesB: [hole(BB, 10, 'B', 'bathroom', 'mouseholes', 146, 154, -1, 9, 'into the wall between bathroom and bedroom, and on into the hall wall')],
    notch: [160, 200], endA: true, blocks: [[160, 26]] });
  // the plumbing chase: a wall 18 deep with two rows of studs, and one bay (z 122-158) open from the crawl space to the attic
  wall(CH, { t: 18, a: 0, b: 215, A: [[0, 213, 'wallBath']], B: [[0, 213, 'wallUtil']], rows: [[0, 5], [13, 18]],
    holesA: [hole(CH, 18, 'A', 'bathroom', 'pipeholes', 166, 174, -1, 9, 'a gap where the pipes go into the wall: into the plumbing chase')],
    holesB: [hole(CH, 18, 'B', 'utility', 'builtin', 130, 142, 1, 12, 'the access hole of the plumbing chase, its panel gone: straight ahead a board ladder goes down to the crawl space and up to the attic')],
    noBot: [[122, 158]], noTop: [[122, 158]] });
  CH.box(122, 158, -1, 1, 13, 18, 'W', 'plate');              // a ledge inside the access hole
  CH.box(128, 144, -68, 254, 0, 2, 'W', 'ladder');            // the board to climb, from the dirt to the attic
  wall(LW, { a: 305, b: 642, A: [[307, 640, 'wallLiv']], B: [[307, 640, 'wallShop']],
    holesA: [hole(LW, 10, 'A', 'living', 'outlets', 570, 578, 30, 39, 'an outlet without its cover: into the wall between living room and workshop, and on into the front wall')],
    holesB: [hole(LW, 10, 'B', 'workshop', 'mouseholes', 406, 414, -1, 9, 'into the wall between workshop and living room: north along it to the hall wall')],
    noStud: [640], notch: [320, 360, 400, 600], blocks: [[560, 26]] });
  wall(CW, { a: 0, b: 78, A: [[0, 80, 'wallBed']], B: [[0, 66, 'wallCloset']], holesB: [hole(CW, 10, 'B', 'closet', 'mouseholes', 20, 28, -1, 9, 'into the closet wall')], notch: [40], endA: true });
  wall(CF, { a: 245, b: 393, A: [[245, 393, 'wallCloset']], B: [[235, 393, 'wallBed']], doors: [[282, 358]], endB: true });

  // ---- the doors: slabs 4 thick standing in their frames, none of them quite shut ----
  HB.box(282, 350, 0, 204, 1, 5, 'W', 'door'); door(HB, 282, 358, 'bedroom', 'hall', 'ajar: a gap 8 wide at x 350-358', [350, 358, 204]);
  HB.box(442, 510, 0, 204, 1, 5, 'W', 'door'); door(HB, 442, 518, 'bathroom', 'hall', 'ajar: a gap 8 wide at x 510-518, the light comes out through it', [510, 518, 204]);
  HB.box(802, 878, 8, 204, 1, 5, 'W', 'door'); door(HB, 802, 878, 'utility', 'hall', 'shut, with a gap of 8 under it', [802, 878, 8]);
  door(HF, 202, 318, 'hall', 'living', 'an open archway', [202, 318, 204]);
  HF.box(650, 718, 0, 204, 5, 9, 'W', 'door'); HF.box(642, 650, 9, 204, 5, 9, 'W', 'door'); door(HF, 642, 718, 'hall', 'workshop', 'shut, with a gnawed corner 8 wide and 9 high at x 642-650', [642, 650, 9]);
  CF.box(290, 358, 0, 204, 3, 7, 'W', 'door'); door(CF, 282, 358, 'closet', 'bedroom', 'ajar: a gap 8 wide at x 282-290', [282, 290, 204]);
  vent(840, 0, 232, 'hall');

  // ================= fireplace and chimney: brick, to be climbed but not cut. The flue goes from the firebox up into the attic. =================
  put(202, -68, 624, 278, 4, 646, 'W', 'brick'); put(202, -68, 646, 278, 268, 652, 'W', 'brick');           // footing; the back, all the way up
  put(202, 4, 624, 215, 76, 646, 'W', 'brick'); put(265, 4, 624, 278, 76, 646, 'W', 'brick'); put(215, 50, 624, 265, 76, 628, 'W', 'brick');     // the firebox: x 215-265, y 4-50, z 624-646
  put(215, 50, 628, 265, 56, 632, 'W', 'brick'); put(215, 50, 632, 233, 56, 646, 'W', 'brick'); put(247, 50, 632, 265, 56, 646, 'W', 'brick');   // its roof, with the throat (x 233-247, z 632-646); the smoke shelf on top
  put(202, 76, 624, 233, 268, 646, 'W', 'brick'); put(247, 76, 624, 278, 268, 646, 'W', 'brick');           // round the flue
  put(233, 76, 624, 247, 254, 632, 'W', 'brick'); put(233, 264, 624, 247, 268, 632, 'W', 'brick');          // its front, with a gap into the attic at y 254-264
  put(233, 250, 632, 247, 254, 640, 'W', 'brick');                                                         // a ledge inside, level with the gap
  put(196, -1, 604, 284, 4, 624, 'W', 'brick'); put(196, 96, 612, 284, 100, 624, 'W', 'mantel');           // hearth, mantel shelf
  mark('living', 'builtin', [202, 0, 604, 278, 240, 640], 'fireplace: hearth x 196-284, z 604-624, 4 high; firebox opening x 215-265, y 4-50 (inside, leave the middle x 233-247 clear: the way up the flue); mantel shelf at y 96-100, z 612-624; brick to the ceiling');
  keep.push([205, 4, 600, 275, 52, 624], [233, 4, 624, 247, 50, 646]);          // in front of the opening; inside, the way to the throat

  // ================= hatches and their ladders =================
  put(362, 242, 236, 398, 252, 240, 'W', 'joist');            // the frame of the attic hatch on its north side (on the south side it is missing: a way in under the boards, past the ladder)
  put(368, 72, 282, 384, 258, 284, 'W', 'ladder');            // the attic ladder, left hanging from the hatch's south edge: whoever climbs it comes out on the boards
  put(404, 254, 244, 440, 255, 284, 'W', 'boards');           // the hatch's lid, lying on the deck
  mark('hall', 'hatches', [362, 240, 240, 398, 254, 284], 'the attic hatch, open; its ladder hangs at x 368-384, z 282-284 from y 72 up (hook it, or fly)');
  mark('attic', 'hatches', [362, 240, 240, 398, 254, 284], 'the hatch down to the hall; its lid lies east of it');
  mark('attic', 'hatches', [362, 252, 320, 398, 254, 352], 'two boards missing from the deck: a drop of 12 to the ceiling under the boards');
  keep.push([362, 0, 240, 398, 258, 282], [362, 254, 284, 398, 264, 306]);      // under and in the hatch; on the boards, where the ladder lets you off
  put(368, -68, 18, 384, 0, 20, 'W', 'ladder');               // the ladder under the closet's hatch
  put(365, 0, 40, 391, 1, 66, 'W', 'boards');                 // its lid, pushed aside
  mark('closet', 'hatches', [365, -3, 18, 391, 0, 48], 'the hatch to the crawl space; open at z 20-40, its lid lies over the rest and on to the wall; a board ladder goes down from its north edge');
  mark('crawl', 'hatches', [365, -3, 18, 391, 0, 48], 'the hatch up to the closet, a board ladder under its north edge');
  keep.push([365, 1, 20, 391, 24, 66], [365, 0, 0, 391, 24, 20], [365, -68, 20, 391, -3, 44]);      // over the hatch and its lid; where its ladder lets you off; the drop under it
  keep.push([96, -27, 238, 110, -13, 262]);                   // in front of the duct trunk's open end, in the crawl space

  // ================= the lights left on =================
  // a standing lamp in the living room. Its shade is looks only ('D'): the light of the bulb inside goes through it.
  put(311, 0, 562, 327, 1.5, 578, 'S', 'brass'); put(318, 1.5, 569, 320, 142, 571, 'W', 'pole');
  put(311, 142, 562, 327, 156, 578, 'D', 'lampGlow', T.glow);
  put(508, 237, 96, 528, 240, 116, 'S', 'bathGlow', T.glow);            // the bathroom's ceiling light
  put(558, 29, 227, 562, 35, 228.4, 'S', 'nightGlow', T.glow);          // the night-light in the hall
  plan.lights = {
    lamp: { box: [311, 0, 562, 327, 156, 578], at: [319, 149, 570], note: 'the standing lamp in the living room; its shade is at y 142-156' },
    bath: { box: [508, 237, 96, 528, 240, 116], at: [518, 236.8, 106], note: 'the ceiling light in the bathroom' },
    night: { box: [558, 29, 227, 562, 35, 228.4], at: [560, 32, 232], note: 'the night-light on the hall\'s north wall' },
    moon: { note: 'travels towards -x, +z and down: in through the back and east windows, the gable vent and the foundation vents' }
  };
  keep.push([556, 0, 236, 596, 30, 272]);                               // where the game starts
  keep.push([311, 142, 562, 327, 156, 578], [554, 26, 228.4, 566, 38, 236]);      // the bulbs: inside the lamp's shade, in front of the night-light

  // a few more spots bugs can come out of: the registers, the pipe holes, the hatches, the chimney, the far corners
  for (const [x, y, z, key] of [[140, 0, 174, 'bedroom'], [140, 0, 346, 'living'], [540, 0, 174, 'bathroom'], [540, 0, 346, 'workshop'], [284, 0, 250, 'hall'], [740, 0, 150, 'utility'],
    [602, 0, 181, 'bathroom'], [602, 0, 38, 'bathroom'], [360, 0, 25, 'closet'], [380, 254, 236, 'attic'], [240, 4, 634, 'living'], [240, 252, 622, 'attic'], [20, 250, 200, 'attic'],
    [940, 250, 330, 'attic'], [620, 250, 140, 'attic'], [964, -68, 162, 'crawl'], [692, -68, -4, 'crawl'], [100, -68, 250, 'crawl'], [637, -68, 136, 'crawl'], [900, -68, 600, 'crawl']]) vent(x, y, z, key);

  const Z = (name, x0, y0, z0, x1, y1, z1) => ({ name, x0, y0, z0, x1, y1, z1 });
  const fr = v => v - Math.floor(v);
  (window.LEVELS = window.LEVELS || {}).house = {
    name: 'House',
    // boxes of these colors stay square (the walls, floors, ceilings, the frame, the shell); the renderer bevels the rest (js/render.js, bevOf)
    square: ['wallBed', 'wallBath', 'wallUtil', 'wallHall', 'wallLiv', 'wallShop', 'wallCloset', 'ceil', 'stud', 'plate', 'joist', 'beam', 'subfloor', 'boards',
      'sheath', 'roof', 'planks', 'planksShop', 'carpet', 'vinyl', 'tile', 'brick', 'block', 'dirt', 'pink', 'duct', 'pipe', 'night'].map(k => C[k]),
    boxes,
    shell: boxes.length,          // how many of the boxes are this file's (the part files' come after)
    sky: [0.02, 0.03, 0.07],
    real: {},      // the realistic look: js/real.js
    spawn: { x: 576, y: 0, z: 252, yaw: -Math.PI / 2 },
    killY: -90,
    // every space a player or a bug can be in, hidden ones too: all that is inside the outer layer, the roof and the dirt
    rooms: [[-12, -68, -12, 972, 268, 652]].concat([0, 1, 2, 3, 4, 5, 6, 7].map(i => [-12, 268, -12 + 40 * i, 972, ROOF_UNDER(28 + 40 * i), 652 - 40 * i]), [[-12, 268, 308, 972, 376, 332]]),
    // the roof's underside: its height over z, and the planes that keep a thing under it (both: one for each slope)
    roofUnder: ROOF_UNDER, underRoof: UNDER({}).planes,
    // patterns 11 and up. paint(u, v, x, y) is called by the renderer only: its noise (h2, vnoise, fbm, fr) and painter's kit (PK) are in
    // scope there. Painted for what each surface is, about 2 to 4 pixels a cm; the renderer cuts each to its own 256 colours.
    textures: [
      { rep: 24, size: 64, paint: (u, v, x, y) => {                                                                                         // 11 carpet: looped pile, worn paths
        const c = 0.72 + 0.2 * (h2(x, y, 51) - 0.5) + 0.12 * (fbm(u, v, 4, 4, 53, 3) - 0.5) + ((x + (y >> 1)) & 1 ? 0.025 : -0.025) - 0.06 * PK.ss(0.6, 0.8, fbm(u, v, 2, 2, 54, 3));
        return PK.tint(c, [1, 1, 1.02]); } },
      { rep: 96, paint: (u, v) => {                                                                                                         // 12 planks 8 wide, running along x: grain, butt joints, nails
        const row = Math.floor(v * 12), fv = fr(v * 12), off = h2(row, 0, 57), ju = fr(u * 2 + off), seg = Math.floor(u * 2 + off) & 1;
        const grain = fbm(u, v, 3, 96, 61 + (row + seg) % 5, 3), stripe = PK.ss(0.6, 0.9, fr(fv * 3 + grain * 2.5));
        let c = (0.80 + 0.2 * h2(row, seg, 59)) * (0.86 + 0.18 * (grain - 0.5) - 0.1 * stripe);
        if (fv < 0.07 || ju < 0.005 || ju > 0.995) c *= 0.42;
        else { const e = Math.min(ju, 1 - ju) * 48 - 1.6; if (Math.hypot(e, (fv - 0.3) * 8) < 0.4 || Math.hypot(e, (fv - 0.76) * 8) < 0.4) c *= 0.4; }
        return [c, c * 0.97, c * 0.92]; } },
      { rep: 32, size: 128, paint: (u, v, x, y) => {                                                                                        // 13 brick: chipped edges, a hue to each brick, pits, soot
        const t = PK.tile(u, v, 2, 4, true), dx = Math.min(t.fu, 1 - t.fu) * 16, dy = Math.min(t.fv, 1 - t.fv) * 8;
        if (Math.min(dx, dy) < 0.45 + 0.6 * (fbm(u, v, 24, 24, 64, 2) - 0.4)) { const m = 0.76 + 0.14 * fbm(u, v, 32, 32, 65, 2); return [0.74 * m, 0.92 * m, m]; }
        const k = h2(t.i, t.j, 63);
        let c = 0.6 + 0.3 * k + 0.14 * (fbm(u, v, 16, 16, 67, 3) - 0.5);
        if (h2(x, y, 68) > 0.97) c *= 0.7;
        if (dy < 1.1) c += t.fv > 0.5 ? 0.06 : -0.08;
        c *= 1 - 0.25 * PK.ss(0.55, 0.8, fbm(u, v, 2, 2, 69, 3));
        return [c, c * (0.6 + 0.08 * k), c * (0.48 + 0.08 * k)]; } },
      { rep: 32, size: 64, paint: (u, v, x, y) => {                                                                                         // 14 pink insulation, fluffy
        const c = 0.74 + 0.24 * fbm(u, v, 5, 5, 69, 4) - 0.2 * Math.pow(fbm(u, v, 24, 4, 71, 2), 3) + 0.08 * (h2(x, y, 72) - 0.5);
        return [c, c * (0.86 + 0.1 * fbm(u, v, 3, 3, 73, 2)), c]; } },
      { rep: 64, size: 128, paint: (u, v, x, y) => {                                                                                        // 15 dirt: clods and pebbles
        const t = PK.tile(u, v, 10, 10), k = h2(t.i, t.j, 76);
        if (k > 0.78) { const d = Math.hypot(t.fu - 0.5, t.fv - 0.5) * (0.9 + 0.6 * k); if (d < 0.42) return PK.tint((0.62 + 0.25 * h2(t.i, t.j, 77)) * (1.02 - d + 0.3 * (t.fv - t.fu)), [1.1, 1.15, 1.25]); }
        return Math.min(1, 0.5 + 0.38 * fbm(u, v, 6, 6, 75, 4) + 0.1 * (h2(x, y, 79) - 0.5)); } },
      { rep: 48, size: 128, paint: (u, v) => {                                                                                              // 16 rough boards 16 wide, running along x, a knot in each
        const row = Math.floor(v * 3), fv = fr(v * 3), kx = fr(u + h2(row, 4, 87)) - 0.5, ky = fv - 0.2 - 0.6 * h2(row, 5, 89), k = kx * kx * 9 + ky * ky;
        let c = (0.74 + 0.22 * h2(row, 3, 83)) * (0.72 + 0.3 * fbm(u, v, 2, 64, 85 + row, 3));
        if (k < 0.012) c *= 0.45 + 30 * k;
        return fv < 0.05 || fr(u + h2(row, 2, 81)) < 0.008 ? c * 0.4 : c; } },
      { rep: 40, size: 128, paint: (u, v, x, y) => {                                                                                        // 17 concrete blocks: pitted, bevelled, damp
        const t = PK.tile(u, v, 1, 2, true), dx = Math.min(t.fu, 1 - t.fu) * 40, dy = Math.min(t.fv, 1 - t.fv) * 20;
        if (Math.min(dx, dy) < 0.8) return 0.55 + 0.1 * fbm(u, v, 24, 24, 91, 2);
        let c = 0.72 + 0.14 * (fbm(u, v, 5, 5, 93, 3) - 0.5) + 0.1 * (h2(x, y, 95) - 0.5);
        if (h2(x >> 1, y >> 1, 96) > 0.96) c -= 0.12;
        if (dy < 1.8) c += t.fv > 0.5 ? 0.05 : -0.06;
        return c - 0.1 * PK.ss(0.6, 0.85, fbm(u, v, 2, 3, 94, 3)); } },
      { rep: 48, size: 128, paint: (u, v, x, y) => {                                                                                        // 18 popcorn ceiling: lumps lit from one side
        const n = fbm(u, v, 24, 24, 97, 2), n2 = fbm(u + 1 / 128, v + 1 / 128, 24, 24, 97, 2);
        return 0.8 + 0.12 * n * n + 2.5 * (n - n2) + 0.06 * (h2(x, y, 99) - 0.5); } },
      { rep: 48, size: 128, paint: (u, v) => {                                                                                              // 19 sawn timber, the grain upright
        const w = fbm(u, v, 2, 3, 102, 3), line = PK.ss(0.7, 0.92, fr(u * 9 + w * 1.2)), c = 0.8 + 0.18 * (fbm(u, v, 20, 2, 101, 3) - 0.5) - 0.07 * line;
        return [c, c * (0.97 - 0.06 * line), c * (0.92 - 0.1 * line)]; } },
      { rep: 48, size: 128, paint: (u, v) => {                                                                                              // 20 the same, the grain level
        const w = fbm(u, v, 3, 2, 104, 3), line = PK.ss(0.7, 0.92, fr(v * 9 + w * 1.2)), c = 0.8 + 0.18 * (fbm(u, v, 2, 20, 103, 3) - 0.5) - 0.07 * line;
        return [c, c * (0.97 - 0.06 * line), c * (0.92 - 0.1 * line)]; } },
      { rep: 16, size: 64, paint: (u, v) => {                                                                                               // 21 a board ladder: two rails and a rung every 16, rounded by the light
        const rail = u < 0.16 || u > 0.84;
        if (!rail && !(v > 0.4 && v < 0.6)) return 0.24 + 0.1 * fbm(u, v, 4, 4, 106, 2);
        const e = rail ? (u < 0.16 ? u : 1 - u) / 0.16 : (v - 0.4) / 0.2, c = (0.72 + 0.2 * (rail ? fbm(u, v, 12, 2, 105, 2) : fbm(u, v, 2, 12, 105, 2))) * (0.78 + 0.26 * Math.sin(e * Math.PI));
        return [c, c * 0.97, c * 0.92]; } },
      { rep: 24, size: 64, paint: (u, v) => {                                                                                               // 22 small floor tiles, 6 across
        const fu = fr(u * 4), fv = fr(v * 4);
        if (fu < 0.07 || fv < 0.07) return [0.50, 0.50, 0.48];
        return 0.78 + 0.12 * h2(Math.floor(u * 4), Math.floor(v * 4), 107) + 0.06 * (fbm(u, v, 8, 8, 109, 2) - 0.5) + (fu < 0.15 || fv < 0.15 ? 0.05 : fu > 0.93 || fv > 0.93 ? -0.07 : 0); } },
      { rep: 40, size: 128, paint: (u, v) => {                                                                                              // 23 sheet vinyl in squares of 20: faux marble, a seam, scuffs
        const t = PK.tile(u, v, 2, 2), w = fbm(u, v, 4, 4, 111, 4), s = fbm(u, v, 3, 16, 112, 3);
        let c = ((t.i + t.j) & 1 ? 0.76 : 0.9) + 0.08 * (w - 0.5) - 0.05 * Math.pow(1 - Math.abs(Math.sin((t.fu + w * 2) * 6.2832)), 10);
        if (t.e < 0.01) c -= 0.12;
        return s > 0.66 ? c - (s - 0.66) * 0.3 : c; } }
    ],
    // Night. The moon comes in from the north-east; three lights are left on.
    lights: [
      { name: 'moon', type: 'sun', dir: [-0.60, -0.58, 0.55], color: [0.18, 0.25, 0.38], windows: moon },
      { name: 'lamp', type: 'point', x: 319, y: 149, z: 570, color: [1, 0.8, 0.52], power: 4500 },
      { name: 'night', type: 'point', x: 560, y: 32, z: 232, color: [1, 0.72, 0.4], power: 350, r: 1 },
      { name: 'bath', type: 'area', x0: 508, x1: 528, z0: 96, z1: 116, y: 236.8, color: [0.95, 0.97, 1], power: 16000 }
    ],
    skylight: { color: [0.09, 0.13, 0.22], windows: sky },
    // the house's own sounds, from their places (js/audio.js): the furnace lighting now and then, and its ducts ticking for a while
    // after; wind moaning in the gable vent; water hammer in the drain and the chase; the bathroom tap; something shifting in the attic
    sounds: [
      { name: 'furnace', at: [740, 50, 171], first: 25, every: [70, 150], then: { name: 'duct', along: [[130, -20, 250], [760, -20, 250]], n: [5, 9], over: 30 } },
      { name: 'moan', at: [966, 318, 320], every: [14, 40], pitch: [0.85, 1.15] },
      { name: 'pipes', along: [[639, -37, 10], [639, -37, 170]], every: [50, 130] }, { name: 'pipes', along: [[639, 0, 153], [639, 230, 153]], every: [60, 150] },
      { name: 'drip', at: [612, 86, 181], every: [1.6, 4], vol: 0.7 },
      { name: 'shift', along: [[100, 256, 312], [860, 256, 312]], every: [45, 110] }
    ],
    bake: { lm: 6, rays: 32, tight: true },
    pickups: [
      { kind: 'health', x: 210, y: 103, z: 618 }, { kind: 'health', x: -5, y: 93, z: 80 }, { kind: 'health', x: 320, y: 215, z: 220 }, { kind: 'health', x: 160, y: 332, z: 250 },
      { kind: 'health', x: 930, y: 253, z: 630 }, { kind: 'health', x: 639, y: -31, z: 40 }, { kind: 'health', x: 760, y: -22, z: 250 }, { kind: 'health', x: 256, y: 59, z: 637 },
      { kind: 'health', x: 385, y: 3, z: 8 }, { kind: 'health', x: 380, y: 245, z: 300 }, { kind: 'health', x: 640, y: 4, z: 10 }, { kind: 'health', x: -7, y: 4, z: 100 },
      { kind: 'health', x: 955, y: 3, z: 5 }, { kind: 'health', x: 955, y: 3, z: 635 }
    ],
    // places the weapons, the hook, the jetpack and jars of bug poison may lie, each game dealt afresh (js/modes.js); tier 1 near the start,
    // 3 far off; foot: reached on foot (the hook and the jetpack go only there). The furniture parts add theirs.
    finds: [
      { x: 440, y: 3, z: 262, tier: 1, foot: true }, { x: 470, y: 3, z: 110, tier: 1, foot: true },             // the hall, ahead of the start; the bathroom
      { x: 800, y: 3, z: 110, tier: 2, foot: true }, { x: 300, y: 3, z: 35, tier: 2, foot: true },              // the utility room; the closet
      { x: 560, y: 257, z: 300, tier: 3 }, { x: 480, y: -65, z: 540, tier: 3, foot: true }, { x: 110, y: 3, z: 110, tier: 3, foot: true }      // the attic deck; the crawl space; the bedroom
    ],
    // where bugs breed: the first twelve can be reached without cutting, the next five are walled in; the furniture parts add theirs after
    nests: [
      { x: 140, y: 1, z: 220, zone: 'Inside the hall wall' }, { x: 400, y: 1, z: 220, zone: 'Inside the hall wall' }, { x: 640, y: 1, z: 60, zone: 'Plumbing chase' },
      { x: 480, y: 1, z: 340, zone: 'Inside the living room wall' }, { x: 900, y: 250, z: 600, zone: 'Attic' }, { x: 380, y: 242, z: 372, zone: 'Under the attic boards' },
      { x: 60, y: -68, z: 560, zone: 'Crawl space' }, { x: 900, y: -68, z: 40, zone: 'Crawl space' }, { x: 745, y: -25, z: 250, zone: 'Heating ducts' },
      { x: 224, y: 56, z: 637, zone: 'Chimney' }, { x: 240, y: 1, z: 62, zone: 'Inside the closet wall' }, { x: 320, y: 212, z: 220, zone: 'Inside the hall wall' },
      { x: 700, y: 1, z: 220, zone: 'Inside the hall wall' }, { x: 700, y: 242, z: 330, zone: 'Under the attic boards' }, { x: 620, y: 1, z: 647, zone: 'Inside the front wall' },
      { x: 60, y: 1, z: 300, zone: 'Inside the hall wall' }, { x: 967, y: 1, z: 100, zone: 'Inside the east wall' }
    ],
    vents,
    // where something big may have its lair (js/prowler.js, one of them a game): roomy and dark, out of the way. via: the ways down (or up)
    // to it from the house, each the places to go by in turn (the bugs' way-finding gives up on long ways between floors)
    lairs: (() => {
      const chase = [640, 100, 140], down = [[chase, [640, -60, 140]], [[378, 1, 33], [378, -60, 33]]], up = [[chase, [640, 255, 140]], [[380, 238, 262], [380, 256, 300]]];
      return [{ x: 60, y: -68, z: 560, zone: 'The crawl space', via: down }, { x: 900, y: -68, z: 40, zone: 'The crawl space', via: down }, { x: 900, y: 250, z: 600, zone: 'The attic', via: up }];
    })(),
    // old food lying about (furnished by the clutter parts), where the small bugs gather to feed: { x, y, z, zone, what, kinds }. y is the
    // surface the food lies on; what names it ('crust', 'apple core'...); kinds, if given, the bugs it draws (else roach, ant and fly).
    // Each Hunt game puts feeding bugs at a share of them (js/modes.js).
    food: [],
    // the warm places, where the bugs crowd on a Cold Snap (js/tonight.js): { x, y, z, zone, what } like the food, y the surface a bug
    // stands on, in open space a bug can reach
    warm: [
      { x: 740, y: 0, z: 128, zone: 'Utility room', what: 'the furnace' }, { x: 690, y: 0, z: 148, zone: 'Utility room', what: 'the water heater' },
      { x: 440, y: -26, z: 250, zone: 'Heating ducts', what: 'the duct from the furnace' }, { x: 658, y: 78, z: 598, zone: 'Inside the synth', what: 'the synth under the bench lamp' },
      { x: 704, y: 76, z: 582, zone: 'On the repair bench', what: 'the soldering iron left on' }, { x: 505, y: 150, z: 494, zone: 'Workshop', what: 'the tube tester' }
    ],
    // the names of the storeys, lowest first, split by the floor lines -1 and 240 (js/modes.js: L.floors when a level has its own)
    storeys: ['the crawl space', 'the house', 'the attic'],
    // names of places, the more particular ones first
    zones: [
      Z('Fireplace', 196, -1, 604, 284, 56, 652), Z('Chimney', 202, 56, 624, 278, 400, 652),
      Z('Heating ducts', 110, -27, 238, 770, -13, 262), Z('Heating ducts', 118, -15, 170, 162, -1, 350), Z('Heating ducts', 518, -15, 170, 562, -1, 350), Z('Heating ducts', 718, -15, 146, 762, -1, 262),
      Z('Heating ducts', 282, -13, 238, 318, -1, 262), Z('Plumbing chase', 629, -13, 0, 651, 242, 215),
      Z('Bedroom door', 278, 0, 212, 362, 212, 228), Z('Bathroom door', 438, 0, 212, 522, 212, 228), Z('Utility room door', 798, 0, 212, 882, 212, 228), Z('Archway', 198, 0, 292, 322, 212, 308),
      Z('Workshop door', 638, 0, 292, 722, 212, 308), Z('Closet door', 278, 0, 65, 362, 212, 81), Z('Front door', 78, 0, 640, 162, 212, 652),
      Z('Inside the hall wall', 0, -1, 213, 960, 240, 227), Z('Inside the hall wall', 0, -1, 293, 960, 240, 307), Z('Inside the bedroom wall', 393, -1, 0, 407, 240, 213),
      Z('Inside the living room wall', 473, -1, 307, 487, 240, 640), Z('Inside the closet wall', 233, -1, 0, 247, 240, 80), Z('Inside the closet wall', 247, -1, 66, 393, 240, 80),
      Z('Inside the west wall', -12, -1, -12, 0, 240, 652), Z('Inside the east wall', 960, -1, -12, 972, 240, 652), Z('Inside the back wall', 0, -1, -12, 960, 240, 0), Z('Inside the front wall', 0, -1, 640, 960, 240, 652),
      Z('Closet', 247, 0, 0, 393, 240, 66), Z('Bedroom', 0, 0, 0, 393, 240, 213), Z('Bathroom', 407, 0, 0, 629, 240, 213), Z('Utility room', 651, 0, 0, 960, 240, 213), Z('Hall', 0, 0, 227, 960, 240, 293),
      Z('Living room', 0, 0, 307, 473, 240, 640), Z('Workshop', 487, 0, 307, 960, 240, 640),
      Z('Under the attic boards', 80, 242, 232, 880, 252, 392), Z('Attic', -12, 240, -12, 972, 400, 652), Z('Crawl space', -12, -68, -12, 972, 0, 652)
    ],
    // for the part files
    B, C, T, AUTO, CUT, plan, keep,
    parts: ['house-living', 'house-workshop', 'house-courses', 'house-secrets', 'house-bedroom', 'house-bathroom', 'house-utility', 'house-attic', 'house-crawl', 'house-wiring',
      'house-clutter-living', 'house-clutter-workshop', 'house-clutter-bedroom', 'house-clutter-bathroom', 'house-clutter-utility', 'house-clutter-attic', 'house-hollows', 'house-walls']      // the part files' names, in the order the page loads them: the baker runs them after this file
  };
})();
