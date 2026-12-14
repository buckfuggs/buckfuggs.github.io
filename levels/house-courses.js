// Jumping courses, a part of levels/house.js (its header has the recipe): things hung high in the middle of a room, slick (the
// gloves get no grip on them, the hook does not take), each a jump from the last, with a find at the end. Fall, and it is back
// to the floor. Real sizes, in cm; the player jumps about 14 up and 45 across.
//
//   the light bowl   living room. From the top of the bookshelf (185, reached by climbing a side post) to a hanging planter,
//                    a second one lower down, then a long jump into the glass bowl of the ceiling light (off), where the dead
//                    bugs collect. Hops of 27, 27 and 42.
//   the shop light   workshop. From the top of the steel rack (a parts bin at 198, reached by climbing the rack's posts) to a
//                    caged work light hanging on its cord, the long shop light (its tubes dead: walk its length), a second work
//                    light, a long jump to a blade of the ceiling fan, and up onto the fan's motor. Hops of 28, 24, 35, 40 and 11 up.
// L.courses lists each course's standing places in order, for tools/test-courses.js: { name, zone, climb: [x, z, facing] where the
// start is climbed from the floor, spots: [[x, y, z], ...] }. Each course's last spot has a find (tier 3, not on foot).
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('glaze', [0.20, 0.42, 0.46], T.plain); paint('glazeB', [0.72, 0.36, 0.20], T.plain); paint('soil', [0.20, 0.14, 0.09], T.dirt);
  paint('leaf', [0.20, 0.42, 0.16], T.plain); paint('leafPale', [0.36, 0.56, 0.22], T.plain); paint('cord', [0.86, 0.80, 0.66], T.plain);
  paint('frosted', [0.86, 0.86, 0.82], T.glass); paint('chain', [0.62, 0.52, 0.30], T.metal); paint('husk', [0.16, 0.11, 0.07], T.plain);
  paint('enamel', [0.90, 0.90, 0.86], T.plain); paint('tube', [0.80, 0.82, 0.80], T.glass); paint('cage', [0.20, 0.21, 0.22], T.metal);
  paint('cordBlack', [0.08, 0.08, 0.09], T.plain); paint('bulbDead', [0.70, 0.68, 0.60], T.glass); paint('fanBlade', [0.42, 0.26, 0.14], T.wood); paint('fanBody', [0.56, 0.46, 0.28], T.metal);
  const CEIL = 240;
  L.courses = L.courses || [];

  // ================= the light bowl (living room) =================
  // a planter hung from the ceiling on four cords: the pot (slick glaze) to stand on, soil, leaves over the rim and trailing down
  function planter(x0, z0, w, top, glaze, seed) {
    const x1 = x0 + w, z1 = z0 + w;
    box(x0, top - 16, z0, x1, top, z1, 'S', glaze);
    box(x0 + 1, top, z0 + 1, x1 - 1, top + 0.2, z1 - 1, 'D', 'soil');
    for (const [cx, cz] of [[x0 + 0.5, z0 + 0.5], [x1 - 0.9, z0 + 0.5], [x0 + 0.5, z1 - 0.9], [x1 - 0.9, z1 - 0.9]]) box(cx, top, cz, cx + 0.4, CEIL - 6, cz + 0.4, 'D', 'cord');
    box(x0 + w / 2 - 1, CEIL - 6, z0 + w / 2 - 1, x0 + w / 2 + 1, CEIL, z0 + w / 2 + 1, 'D', 'chain');           // the ring and its hook
    let s = seed;
    const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 9; i++) {                                                                       // leaves trailing down over the sides
      const side = i % 4, t = r(), len = 8 + r() * 16, k = 0.6 + 0.4 * r();
      const x = side === 0 ? x0 - 0.6 : side === 1 ? x1 : x0 + 1 + t * (w - 3), z = side === 2 ? z0 - 0.6 : side === 3 ? z1 : z0 + 1 + t * (w - 3);
      box(x, top - len, z, x + (side < 2 ? 0.6 : 2.4), top + 1, z + (side < 2 ? 2.4 : 0.6), 'D', i & 1 ? 'leaf' : 'leafPale');
      box(x - 1, top - len - 1, z - 1, x + 2, top - len + 2, z + 2, 'D', k > 0.8 ? 'leafPale' : 'leaf');
    }
    for (let i = 0; i < 4; i++) { const lx = x0 + 2 + r() * (w - 7), lz = z0 + 2 + r() * (w - 7); box(lx, top + 0.2, lz, lx + 1.5 + r() * 2, top + 5 + r() * 4, lz + 1.5 + r() * 2, 'D', 'leaf'); }    // a few up from the soil
  }
  planter(356, 366, 16, 177.5, 'glaze', 7);
  planter(330, 406, 14, 172.5, 'glazeB', 11);
  // the ceiling light: a shallow bowl of frosted glass on three chains, the bulbs in it off, dead bugs collected in it
  {
    const x0 = 298, x1 = 338, z0 = 462, z1 = 502, floor = 164, rim = 167.5, w = 1.5;
    box(x0 + w, floor - 3, z0 + w, x1 - w, floor, z1 - w, 'S', 'frosted');                            // the bottom of the bowl
    box(x0 + 14, floor - 5, z0 + 14, x1 - 14, floor - 3, z1 - 14, 'S', 'chain');                      // the finial under it
    box(x0, floor - 1, z0, x1, rim, z0 + w, 'S', 'frosted'); box(x0, floor - 1, z1 - w, x1, rim, z1, 'S', 'frosted');
    box(x0, floor - 1, z0 + w, x0 + w, rim, z1 - w, 'S', 'frosted'); box(x1 - w, floor - 1, z0 + w, x1, rim, z1 - w, 'S', 'frosted');
    box(x0 + 1.5, floor - 3, z0 + 1.5, x1 - 1.5, floor - 1, z1 - 1.5, 'S', 'frosted');                // the bowl's curve under the rim
    box(x0 + w, floor, z0 + w, x1 - w, floor + 0.1, z1 - w, 'D', [0.52, 0.48, 0.40]);                 // dust in it
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    box(mx - 3, floor, mz - 3, mx + 3, floor + 3, mz + 3, 'S', 'chain');                               // the socket plate
    box(mx - 1.5, floor + 3, mz - 1.5, mx + 1.5, floor + 8, mz + 1.5, 'D', 'bulbDead');               // the bulb, dark
    for (const [cx, cz] of [[x0 + 3, mz], [x1 - 3.4, z0 + 3], [x1 - 3.4, z1 - 3.4]]) box(cx, rim, cz, cx + 0.4, CEIL - 3, cz + 0.4, 'D', 'chain');
    box(mx - 6, CEIL - 3, mz - 6, mx + 6, CEIL, mz + 6, 'S', 'chain');                                  // the canopy on the ceiling
    // what collects in a light: dead flies and moths on their backs, wings and husks
    for (const [x, z, s] of [[303, 470, 1.4], [306, 476, 1], [331, 468, 1.8], [326, 494, 1.2], [304, 494, 1.6], [312, 497, 0.9], [330, 487, 1.1], [318, 469, 1.3]]) {
      box(x, floor + 0.1, z, x + s, floor + 0.1 + s * 0.6, z + s * 0.7, 'D', 'husk');
      box(x - s * 0.5, floor + 0.1, z + s * 0.2, x + s * 1.5, floor + 0.15, z + s * 0.5, 'D', [0.70, 0.66, 0.56]);
    }
  }
  L.finds.push({ x: 309, y: 167, z: 473, tier: 3, course: 'the light bowl' });
  L.courses.push({ name: 'the light bowl', zone: 'Living room', climb: [400.5, 345, 0],
    spots: [[364, 185, 330], [364, 177.5, 374], [337, 172.5, 413], [318, 164, 474]] });

  // ================= the shop light (workshop) =================
  // a work light in its cage, hanging on its cord: the cage to stand on, a dead bulb in it, its hook at the top
  function workLight(x0, z0, top) {
    const x1 = x0 + 12, z1 = z0 + 12;
    box(x0, top - 1, z0, x1, top, z1, 'S', 'cage');                                                      // the cage's top: flat bars
    for (const [a, b] of [[x0, z0], [x1 - 0.8, z0], [x0, z1 - 0.8], [x1 - 0.8, z1 - 0.8]]) box(a, top - 9, b, a + 0.8, top - 1, b + 0.8, 'S', 'cage');
    for (const y of [top - 9, top - 5]) { box(x0, y, z0, x1, y + 0.8, z0 + 0.8, 'S', 'cage'); box(x0, y, z1 - 0.8, x1, y + 0.8, z1, 'S', 'cage'); box(x0, y, z0 + 0.8, x0 + 0.8, y + 0.8, z1 - 0.8, 'S', 'cage'); box(x1 - 0.8, y, z0 + 0.8, x1, y + 0.8, z1 - 0.8, 'S', 'cage'); }
    box(x0 + 2, top - 8, z0 + 2, x1 - 2, top - 1, z1 - 2, 'S', 'bulbDead');                              // the bulb, filling the cage
    box(x0 + 5, top - 12, z0 + 5, x1 - 5, top - 9, z1 - 5, 'S', 'cordBlack');                           // the handle under it
    box(x0 + 5.8, top, z0 + 5.8, x0 + 6.4, CEIL, z0 + 6.4, 'D', 'cordBlack');                            // its cord, up to a hook in the ceiling
  }
  workLight(848, 380, 191.5);
  // the shop light: a long enamelled housing on two chains, its two tubes dead under it
  {
    const x0 = 740, x1 = 834, z0 = 412, z1 = 426, top = 186.5;
    box(x0, top - 3, z0, x1, top, z1, 'S', 'enamel');
    box(x0 - 1, top - 4.5, z0, x0, top, z1, 'S', 'enamel'); box(x1, top - 4.5, z0, x1 + 1, top, z1, 'S', 'enamel');
    for (const z of [z0 + 3, z1 - 5.5]) box(x0 + 1, top - 5.5, z, x1 - 1, top - 3, z + 2.5, 'D', 'tube');
    for (const x of [x0 + 12, x1 - 12.4]) box(x, top, (z0 + z1) / 2 - 0.2, x + 0.4, CEIL, (z0 + z1) / 2 + 0.2, 'D', 'chain');
  }
  workLight(694, 434, 184.5);
  // the ceiling fan, off: four blades on a motor, a rod up to the ceiling
  {
    const cx = 628, cz = 488, bt = 182;
    box(cx - 8, bt, cz - 8, cx + 8, bt + 11, cz + 8, 'S', 'fanBody');                                    // the motor
    box(cx - 6, bt - 3, cz - 6, cx + 6, bt, cz + 6, 'S', 'fanBody');                                       // its cap underneath
    box(cx - 1, bt + 11, cz - 1, cx + 1, CEIL - 4, cz + 1, 'D', 'fanBody'); box(cx - 5, CEIL - 4, cz - 5, cx + 5, CEIL, cz + 5, 'S', 'fanBody');
    box(cx + 8, bt - 2, cz - 5, cx + 52, bt, cz + 5, 'S', 'fanBlade'); box(cx - 52, bt - 2, cz - 5, cx - 8, bt, cz + 5, 'S', 'fanBlade');
    box(cx - 5, bt - 2, cz + 8, cx + 5, bt, cz + 52, 'S', 'fanBlade'); box(cx - 5, bt - 2, cz - 52, cx + 5, bt, cz - 8, 'S', 'fanBlade');
    for (const [x0, z0, x1, z1] of [[cx + 8, cz - 2, cx + 14, cz + 2], [cx - 14, cz - 2, cx - 8, cz + 2], [cx - 2, cz + 8, cx + 2, cz + 14], [cx - 2, cz - 14, cx + 2, cz - 8]]) box(x0, bt - 3, z0, x1, bt - 2, z1, 'S', 'chain');   // the blade irons
    box(cx - 0.2, bt - 9, cz + 1, cx + 0.2, bt - 3, cz + 1.4, 'D', 'chain'); box(cx - 0.6, bt - 10.5, cz + 0.6, cx + 0.6, bt - 9, cz + 1.8, 'D', 'brass');      // its pull chain
  }
  L.finds.push({ x: 628, y: 196, z: 488, tier: 3, course: 'the shop light' });
  L.courses.push({ name: 'the shop light', zone: 'Workshop', climb: [898.5, 372, 0],
    spots: [[864, 198, 334], [854, 191.5, 386], [824, 186.5, 419], [750, 186.5, 419], [700, 184.5, 440], [665, 182, 488], [628, 193, 488]] });
})();
