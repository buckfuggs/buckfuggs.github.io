// Tiny Bug Hunter — help for jumping. Off the ground, a soft dark spot lies on whatever is under the player, so that he can
// see where he will come down: smaller and fainter the higher he is. (The rest of the help is in js/player.js: a jump pressed
// a moment before landing is kept until the feet touch, one a moment after leaving an edge still counts, and a ledge met in
// the air after a jump, no more than LEDGE (js/core.js) over the feet, is got onto.)
//   Jumps.tune  the numbers below.   Jumps.spot  where the spot is now, { x, y, z, size, alpha } (null: none), for tests.
(function () {
  'use strict';
  const T = { off: 0.8, reach: 400, size: [1.25, 0.6], alpha: [0.55, 0.18], fade: 120 };     // shown when this far over the floor; looked for this far down; size (x the player's half width) and darkness, near and at `fade` cm up
  const ring = [], N = 18;
  for (let i = 0; i < N; i++) ring.push([Math.cos(i / N * 6.283), Math.sin(i / N * 6.283)]);
  const DISC = R.addMesh(MeshKit.panel(ring));
  const O = { tint: [0.02, 0.02, 0.03], lit: [1, 1, 1], gloss: 0, glow: false, alpha: 0.5 };
  const J = { tune: T, spot: null };
  on('draw', () => {
    J.spot = null;
    if (!p || p.onGround || p.cling || state === 'title') return;
    const f = raycast(p.x, p.y + 0.3, p.z, 0, -1, 0, T.reach);
    if (!f || f.ax !== 1) return;
    const h = f.t - 0.3;
    if (h < T.off) return;
    const k = Math.min(1, h / T.fade), s = p.r * (T.size[0] + (T.size[1] - T.size[0]) * k);
    O.alpha = T.alpha[0] + (T.alpha[1] - T.alpha[0]) * k;
    const y = p.y - h + 0.2;                                    // over dust and paint, which are only looks
    R.mesh(DISC, M4.yaw(R.mat(), p.x, y, p.z, 0, s), O);
    J.spot = { x: p.x, y, z: p.z, size: s, alpha: O.alpha };
  });
  window.Jumps = J;
})();
