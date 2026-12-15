// The farmhouse's wiring, a part of levels/farmhouse.js (see there); js/traps.js makes it live. The house was wired late and
// cheaply: cloth-covered cable, two outlets and a line down a cellar post.
//   cables      up the wall between kitchen and parlour, and over it between the kids' room and the bedroom, from the two outlets
//               that have lost their covers to the top plate; and down the post in the middle of the cellar from the joists
//               (L.cables: looks only, cut by the cutter, and where it cuts one the ends spark)
//   live wires  at each of the three the cable's end is frayed, its copper bare (L.wires): behind the kitchen's outlet, behind
//               the kids' room's, and at knee height on the cellar post where a switch was taken off. Two of them spark each game.
(function () {
  'use strict';
  const L = LEVELS.farmhouse, box = L.put, T = L.T, paint = L.paint, U = L.UP, CE = L.CELLAR;
  paint('wCable', [0.58, 0.50, 0.36], T.plain, 1); paint('wCopper', [0.86, 0.50, 0.26], T.metal, 1); paint('wBlack', [0.10, 0.10, 0.10], T.plain, 1);
  paint('wPlate', [0.34, 0.24, 0.16], T.wood);
  L.cables = L.cables || []; L.wires = L.wires || [];

  // a cable upright at (x, z) from y0 (its frayed end) to y1; the bare strands bend out the way [dx, dz], `far` long
  function cable(x, z, y0, y1, dx, dz, far) {
    const c = box(x - 0.6, y0 + 3, z - 0.6, x + 0.6, y1, z + 0.6, 'D', 'wCable');
    L.cables.push({ x0: c.x0, y0: c.y0, z0: c.z0, x1: c.x1, y1: c.y1, z1: c.z1, box: c });
    box(x - 0.6, y0 + 1, z - 0.6, x + 0.6, y0 + 3, z + 0.6, 'D', 'wBlack');                               // the last of its insulation, split
    for (const [dy, side, len] of [[0, 0.5, far], [-1.4, -0.6, far - 1], [-0.6, 1.1, far - 1.8]]) {       // three bare strands
      const sx = x + dz * side, sz = z + dx * side, ex = sx + dx * len, ez = sz + dz * len;
      box(Math.min(sx, ex) - 0.2, y0 + dy, Math.min(sz, ez) - 0.2, Math.max(sx, ex) + 0.2, y0 + 0.4 + dy, Math.max(sz, ez) + 0.2, 'D', 'wCopper');
    }
    L.wires.push({ x: x + dx * (far - 1), y: y0 - 0.5, z: z + dz * (far - 1) });
  }
  cable(313, 220, 36, 236, -1, 0, 4.5);                       // behind the kitchen's outlet (z 216-224, 30-39 up)
  cable(313, 64, U + 36, U + 236, -1, 0, 4.5);                // behind the kids' room's (z 60-68)
  // the cellar post at x 260: the cable comes down its east face from the joists to the board a switch was screwed to
  box(264, CE + 3, 197.5, 264.6, CE + 12, 202.5, 'D', 'wPlate');
  cable(265.2, 200, CE + 6, -23, 1, 0, 3);
})();
