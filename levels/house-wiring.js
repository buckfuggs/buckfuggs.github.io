// The house's wiring and its bug zapper, a part of levels/house.js (its header has the recipe); js/traps.js makes them live.
//   cables      up the wall cavities from the three outlets that have lost their covers to the top plate (L.cables: looks only,
//               cut by the cutter, and where it cuts one the ends spark)
//   live wires  at each of those outlets the cable's end is frayed, its copper bare, and it sparks now and then (L.wires): a
//               bug coming in by the outlet may get a shock, and so may the player
//   the zapper  a bug zapper lamp on the workshop's east wall by the window (L.zappers), its blue tube lit
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('wiCable', [0.86, 0.84, 0.78], T.plain, 1); paint('wiCopper', [0.86, 0.50, 0.26], T.metal, 1); paint('wiBlack', [0.10, 0.10, 0.10], T.plain, 1);
  paint('zapBody', [0.16, 0.17, 0.18], T.plain); paint('zapGlow', [0.52, 0.48, 1.0], T.glow); paint('zapGrid', [0.62, 0.64, 0.66], T.metal);
  L.cables = L.cables || []; L.wires = L.wires || []; L.zappers = L.zappers || [];

  // ================= the cables and their frayed ends =================
  // [x, z] of the cable in the cavity, the way out through the outlet ([dx, dz]), how far that is
  for (const [x, z, dx, dz, far] of [[610, 220, 0, 1, 4.5], [400, 174, -1, 0, 4.5], [480, 574, -1, 0, 4.5]]) {
    const c = box(x - 0.6, 39, z - 0.6, x + 0.6, 236, z + 0.6, 'D', 'wiCable');
    L.cables.push({ x0: c.x0, y0: c.y0, z0: c.z0, x1: c.x1, y1: c.y1, z1: c.z1, box: c });
    box(x - 0.6, 37, z - 0.6, x + 0.6, 39, z + 0.6, 'D', 'wiBlack');                                  // the last of its insulation, split
    for (const [dy, side, len] of [[0, 0.5, far], [-1.4, -0.6, far - 1], [-0.6, 1.1, far - 1.8]]) {    // three bare strands bent out towards the hole
      const sx = x + dz * side, sz = z + dx * side, ex = sx + dx * len, ez = sz + dz * len;
      box(Math.min(sx, ex) - 0.2, 36 + dy, Math.min(sz, ez) - 0.2, Math.max(sx, ex) + 0.2, 36.4 + dy, Math.max(sz, ez) + 0.2, 'D', 'wiCopper');
    }
    L.wires.push({ x: x + dx * (far - 1), y: 35.5, z: z + dz * (far - 1) });
  }

  // ================= the bug zapper =================
  box(941, 174, 411, 955, 177, 425, 'S', 'zapBody'); box(941, 149, 411, 955, 152, 425, 'S', 'zapBody');          // its cap and its tray
  for (const [x, z] of [[941, 411], [953.5, 411], [941, 423.5], [953.5, 423.5]]) box(x, 152, z, x + 1.5, 174, z + 1.5, 'S', 'zapBody');
  box(946, 153, 416, 950, 173, 420, 'D', 'zapGlow');                                                             // the tube
  for (let z = 413.5; z < 423; z += 2) { box(941.7, 152, z, 942, 174, z + 0.3, 'D', 'zapGrid'); box(954, 152, z, 954.3, 174, z + 0.3, 'D', 'zapGrid'); }
  for (let x = 943.5; x < 953; x += 2) { box(x, 152, 411.7, x + 0.3, 174, 412, 'D', 'zapGrid'); box(x, 152, 424, x + 0.3, 174, 424.3, 'D', 'zapGrid'); }
  box(946, 178, 417, 960, 180, 419, 'S', 'zapBody'); box(947.5, 177, 417.5, 948.5, 178, 418.5, 'S', 'zapBody');     // the arm it hangs from
  L.lights.push({ name: 'zapper', type: 'point', x: 948, y: 163, z: 418, color: [0.5, 0.55, 1], power: 600, r: 1 });
  L.zappers.push({ x: 948, y: 163, z: 418 });
})();
