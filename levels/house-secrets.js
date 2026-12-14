// Secrets, a part of levels/house.js (its header has the recipe): small sealed places with something put there on purpose,
// each with a way to tell it is there and a way in that moves a piece of the house (the use key, G: js/secrets.js). Knocking on
// a wall or floor (G, or a punch) over one sounds hollow, and what is in there rattles. The cutter can open the first and the
// third too, if you know where; not the second.
//
//   behind the bookcase   living room. The bookcase by the archway rolls out from the wall (use it from the front). Behind it a
//                         square cut in the drywall at the floor (x 334-348) opens into the bay of the hall wall (x 322-358),
//                         where a cigar box and a bundle of letters were put. Tell: scrape marks on the floor in front of it.
//   in the chimney        living room. Two loose bricks in the chimney breast over the mantel (x 211-223, y 106-118) come out over
//                         your head and fall to the hearth; behind them a hollow in the brick (x 206-229, y 104-124, z 627-643): an old tin of
//                         coins. Tell: the two bricks stand a little proud, with no mortar round them, and mortar crumbs on the mantel.
//   under a loose board   workshop. A floorboard (x 682-718, z 512-521) is loose: lifted, it opens into a bay between two joists,
//                         boarded underneath and blocked at both ends (z 504-529), where a jar of honey was hidden. Tell: the board
//                         stands proud, and a trail of ants runs to it from a crack at the foot of the hall wall.
//
// What the game reads: L.secrets { name, box: the space (being in it finds it), loot: [{ kind: 'health' | 'ammo' | 'poison', x, y, z }] }
// L.movers { name, verb, sound, text, secret: the name of the secret it lets into, parts: [{ boxes, steps: [[dx, dy, dz, seconds, 'fall'
// (speeding up, and a thump at the end)], ...] }], check: { use: [x, y, z, yaw, pitch] where it is used from, enter: [x, y, z, yaw] where
// the player then walks forward from, frames: how long, jump: whether he jumps } (tools/test-secrets.js does that for every mover) }
// (a moving box is marked .mover: the cutter cannot cut it, and tools/test-house.js counts it as a way in); L.trails { path: [[x, y, z], ...], ants }.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('scrape', [0.82, 0.66, 0.46], T.plain); paint('crack', [0.05, 0.04, 0.03], T.plain); paint('looseBrick', [0.74, 0.50, 0.40], T.plain);
  paint('mortar', [0.70, 0.68, 0.62], T.plain); paint('cigar', [0.46, 0.23, 0.12], T.wood); paint('label', [0.86, 0.72, 0.34], T.plain);
  paint('letters', [0.86, 0.82, 0.70], T.plain); paint('string', [0.60, 0.20, 0.16], T.plain); paint('tin', [0.52, 0.48, 0.34], T.metal);
  paint('coin', [0.90, 0.74, 0.30], T.metal); paint('honey', [0.86, 0.52, 0.10], T.glass); paint('lid', [0.70, 0.66, 0.56], T.metal);
  L.secrets = L.secrets || []; L.movers = L.movers || []; L.trails = L.trails || [];
  const Z = (name, b) => L.zones.unshift({ name, x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] });

  // cut the space h = [x0, y0, z0, x1, y1, z1] out of the boxes `which` picks: each is replaced by its pieces outside h
  function cutOut(h, which) {
    const bs = L.boxes;
    for (let i = bs.length - 1; i >= 0; i--) {
      const b = bs[i];
      if (!(b.x0 < h[3] && b.x1 > h[0] && b.y0 < h[4] && b.y1 > h[1] && b.z0 < h[5] && b.z1 > h[2]) || !which(b)) continue;
      const out = [], piece = (x0, y0, z0, x1, y1, z1) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01 && z1 - z0 > 0.01) out.push(Object.assign({}, b, { x0, y0, z0, x1, y1, z1 })); };
      const X0 = Math.max(b.x0, h[0]), X1 = Math.min(b.x1, h[3]), Y0 = Math.max(b.y0, h[1]), Y1 = Math.min(b.y1, h[4]);
      piece(b.x0, b.y0, b.z0, X0, b.y1, b.z1); piece(X1, b.y0, b.z0, b.x1, b.y1, b.z1);
      piece(X0, b.y0, b.z0, X1, Y0, b.z1); piece(X0, Y1, b.z0, X1, b.y1, b.z1);
      piece(X0, Y0, b.z0, X1, Y1, Math.max(b.z0, h[2])); piece(X0, Y0, Math.min(b.z1, h[5]), X1, Y1, b.z1);
      bs.splice(i, 1, ...out);
    }
  }
  // the boxes lying wholly inside a space
  const inside = h => L.boxes.filter(b => b.x0 >= h[0] && b.y0 >= h[1] && b.z0 >= h[2] && b.x1 <= h[3] && b.y1 <= h[4] && b.z1 <= h[5]);
  const moving = (name, boxes) => { for (const b of boxes) { b.mover = name; b.cut = 0; } return boxes; };
  // for the part files after this one: L.cutOut(space, which) cuts a space out of the level's boxes `which(box)` picks; L.inside(space)
  // the boxes wholly inside a space; L.moving(name, boxes) marks boxes as a mover's
  L.cutOut = cutOut; L.inside = inside; L.moving = moving;

  // ================= behind the bookcase (living room) =================
  {
    const shelf = moving('the bookcase', inside([325.9, -0.1, 307.9, 402.1, 185.1, 339.1]));
    cutOut([334, -0.5, 304.9, 348, 14, 307.1], b => b.color === C.wallLiv);          // the square cut in the drywall behind it
    box(334, 0, 305.4, 348, 0.3, 306.8, 'D', [0.80, 0.78, 0.72]);                    // drywall dust at the foot of the hole
    box(327, 0, 296, 357, 1.05, 304, 'D', [0.55, 0.46, 0.32]);                       // the plate, worn where things were slid in
    box(349, 1, 297, 356, 4.4, 303, 'W', 'cigar'); box(349.5, 4.4, 297.5, 355.5, 4.5, 302.5, 'D', 'label');
    box(348.4, 1, 296.2, 349, 7.2, 303.4, 'W', 'cigar');                               // its lid, stood up against it
    box(324, 1, 297.5, 330.5, 2.8, 302, 'W', 'letters'); box(326.8, 1, 297.3, 327.4, 2.9, 302.2, 'D', 'string'); box(324, 2.8, 298, 330, 3.3, 301.5, 'D', 'letters');
    for (const x of [327.5, 399.5]) for (const dx of [-0.6, 0.5]) box(x + dx, 0, 339.2, x + dx + 0.35, 0.05, 362, 'D', 'scrape');      // scrape marks where it has been rolled out before
    L.movers.push({ name: 'the bookcase', verb: 'pull', sound: 'scrape', text: 'It rolls out from the wall.', secret: 'Behind the bookcase', parts: [{ boxes: shelf, steps: [[0, 0, 22, 1.1]] }],
      check: { use: [364, 0, 344, 0, 10], enter: [341, 0, 316, 0], frames: 120 } });
    const s = [322, 1, 295, 358, 60, 305];
    L.secrets.push({ name: 'Behind the bookcase', box: s, loot: [{ kind: 'health', x: 336, y: 4, z: 300 }, { kind: 'ammo', x: 343, y: 4, z: 300 }] });
    Z('Behind the bookcase', s);
  }

  // ================= in the chimney (living room) =================
  {
    cutOut([211, 106, 623.9, 223, 118, 628], b => b.color === C.brick);                // the opening the two bricks fill
    cutOut([206, 104, 627, 229, 124, 643], b => b.color === C.brick);                  // the hollow behind
    const lo = box(211.15, 106.1, 623.4, 222.85, 111.9, 627.9, 'W', 'looseBrick'), hi = box(211.15, 112.1, 623.4, 222.85, 117.9, 627.9, 'W', 'looseBrick');
    moving('the loose bricks', [lo, hi]);
    for (const [x, z, s] of [[212, 619, 0.6], [215.5, 621.5, 0.4], [219, 618, 0.7], [221.5, 622.5, 0.5], [217, 615.5, 0.35], [213.5, 622.8, 0.3]]) box(x, 100, z, x + s, 100 + s * 0.5, z + s, 'D', 'mortar');      // crumbs on the mantel
    box(219, 104, 635, 227.5, 106.6, 641.5, 'W', 'tin'); box(219.4, 106.6, 635.4, 227.1, 106.8, 641.1, 'D', 'label');
    for (const [x, z] of [[209, 637], [211, 640], [213.5, 638], [208, 641]]) box(x, 104, z, x + 1.6, 104.25, z + 1.6, 'D', 'coin');
    L.movers.push({ name: 'the loose bricks', verb: 'pull', sound: 'grind', text: 'Two bricks come away in your hands.', secret: 'In the chimney',
      check: { use: [217, 100.05, 617, 180, 25], enter: [217, 100.05, 617, 180], frames: 90, jump: true },
      parts: [{ boxes: [lo], steps: [[0, 0, -17, 0.6], [0, -102, 0, 0.45, 'fall']] }, { boxes: [hi], steps: [[0, 0, -24, 0.8], [0, -112, 0, 0.47, 'fall']] }] });
    const s = [206, 104, 627, 229, 124, 643];
    L.secrets.push({ name: 'In the chimney', box: s, loot: [{ kind: 'poison', x: 212, y: 107, z: 633 }, { kind: 'health', x: 222, y: 107, z: 631 }, { kind: 'ammo', x: 225, y: 107, z: 631 }] });
    Z('In the chimney', s);
  }

  // ================= under a loose board (workshop) =================
  {
    cutOut([682, -3, 512, 718, 0.01, 521], b => b.color === C.planksShop || b.color === C.subfloor);
    const board = box(682.15, -0.6, 512.15, 717.85, 0.4, 520.85, 'W', 'planksShop');
    moving('the loose board', [board]);
    for (const z of [500, 529]) box(682, -13, z, 718, -3, z + 4, 'W', 'joist');           // blocking across the bay at both ends
    box(678, -15, 500, 722, -13, 533, 'W', 'boards');                                     // and a board nailed on underneath
    box(700, -13, 519, 706, -6.5, 525, 'S', 'honey'); box(707, -13, 520, 711, -12.6, 524, 'D', 'lid');
    box(706.5, -13, 513, 715, -12.7, 514, 'D', 'lid');                                    // a spoon
    box(756, 0, 307, 764, 1.2, 307.1, 'D', 'crack');                                       // the crack the ants come out of
    L.movers.push({ name: 'the loose board', verb: 'lift', sound: 'prise', text: 'The board comes up.', secret: 'Under a loose board', parts: [{ boxes: [board], steps: [[0, 1.2, 0, 0.35], [0, 0, 10.5, 0.45]] }],
      check: { use: [700, 0, 527, 0, -35], enter: [690, 0.5, 516.5, 90], frames: 30 } });
    L.trails.push({ ants: 12, path: [[760, 0, 308.6], [748, 0, 360], [730, 0, 430], [712, 0, 490], [704, 0, 511.6]] });
    const s = [682, -13, 504, 718, -3, 529];
    L.secrets.push({ name: 'Under a loose board', box: s, loot: [{ kind: 'health', x: 688, y: -10, z: 508 }, { kind: 'ammo', x: 712, y: -10, z: 508 }, { kind: 'ammo', x: 690, y: -10, z: 524 }] });
    Z('Under a loose board', s);
  }
})();
