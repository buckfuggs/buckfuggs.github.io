// Tiny Bug Hunter — js/piano.js: a piano in the level plays. When the player or a bug steps onto one of its keys, that key's note
// sounds from the key (Snd.note, js/audio.js). The player's notes are a noise the bugs hear, like a shot but softer.
// The level lists the keys: L.piano = { keys: [{ b: the key's box, n: 1..88, A0 to C8 }], box: [x0,y0,z0, x1,y1,z1] round them all }
// (levels/house-living.js). A level without L.piano: nothing happens.
(function () {
  'use strict';
  const LOUD = 0.25;                     // how loud a note is to the bugs (a shot is 1)
  const was = new WeakMap();             // bug -> the key it stood on last frame
  let mine = null;                       // the key the player stood on last frame
  const hz = n => 440 * Math.pow(2, (n - 49) / 12);
  // the key under something r wide whose feet are at (x, y, z): of the keys whose top is at y, the one it stands on most
  function keyAt(P, x, y, z, r, tol) {
    const A = P.box;
    if (x < A[0] - r || x > A[3] + r || z < A[2] - r || z > A[5] + r || y < A[1] || y > A[4] + tol) return null;
    let best = null, most = 0;
    for (const k of P.keys) {
      const b = k.b; if (Math.abs(b.y1 - y) > tol) continue;
      const ox = Math.min(x + r, b.x1) - Math.max(x - r, b.x0), oz = Math.min(z + r, b.z1) - Math.max(z - r, b.z0);
      if (ox > 0 && oz > 0 && ox * oz > most) { most = ox * oz; best = k; }
    }
    return best;
  }
  function strike(k, vol) { const b = k.b; if (Snd.note) Snd.note((b.x0 + b.x1) / 2, b.y1, (b.z0 + b.z1) / 2, hz(k.n), vol); }
  on('reset', () => { mine = null; });
  on('update', () => {
    const P = L.piano; if (!P || state !== 'play') return;
    const k = p.onGround ? keyAt(P, p.x, p.y, p.z, 1.5, 0.05) : null;
    if (k && k !== mine) { strike(k, 1); fire('noise', p.x, p.y, p.z, LOUD); }
    mine = k;
    for (const e of enemies) {
      if (e.dead || (e.up && e.up[1] < 0.9)) continue;
      const q = keyAt(P, e.x, e.y, e.z, Math.min(e.r, 2), 0.3);
      if (q && q !== was.get(e)) strike(q, 0.35 + 0.1 * Math.min(e.r, 4));
      was.set(e, q);
    }
  });
})();
