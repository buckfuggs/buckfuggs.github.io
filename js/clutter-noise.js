// Noisy clutter: things that would clatter (a pan, a can, a bowl, cutlery, a tin, a bag of chips, a box of cereal, paper) make
// a sound, and a noise the bugs and the stalker hear (the 'noise' hook), when he walks into them fast or lands on them.
// Nothing moves: it is a sound and a noise only. Crouching (C) is slow enough to make none.
//
// Which things: a level names the colours that are noisy, with the sound each makes, in L.NOISE:
//   L.NOISE.livingCan = 'clank'        ('clank' metal, 'crinkle' paper and bags, 'rattle' crockery, jars and loose things)
// The clutter parts (levels/house-clutter-*.js, the hollow things, the farmhouse) fill that table in beside their paint() lines,
// as the cutter's table (CUT) is filled. A new piece of clutter that should be heard: name its colour there.
// js/player.js notes what he walked into (p.bumpB, p.bumpV: the box and his speed into it, cm/s) and what he landed on
// (p.landB, p.landV); this file looks the box's colour up. One sound per colour name every `again` seconds.
//
// ClutterNoise.tune holds the numbers; ClutterNoise.last is the last one made ({ name, sound, loud, t }), for tests.
(function () {
  'use strict';
  const T = {
    walk: [30, 85],                   // his speed into the thing, cm/s: under [0] it is silent (a crouched shuffle is), at [1] it is as loud as it gets
    land: [40, 160],                  // the same for landing on it, by how fast he came down
    loud: [0.2, 0.5],                 // the noise it makes, from the slowest bump that counts to the fastest
    again: 2                          // seconds before the same kind of thing sounds again
  };
  const CN = window.ClutterNoise = { tune: T, last: null, sound };
  let lev = null, map = null;
  const when = {};
  // the sound a box makes ([sound, colour name]), or undefined
  function sound(b) {
    if (lev !== L) { lev = L; map = new Map(); const N = L.NOISE, C = L.C; if (N && C) for (const n in N) if (C[n]) map.set(C[n], [N[n], n]); }
    return b && map.get(b.color);
  }
  function bump(b, v, R) {
    const s = sound(b); if (!s || !(v >= R[0])) return;
    if (time - (when[s[1]] === undefined ? -99 : when[s[1]]) < T.again) return;
    when[s[1]] = time;
    const k = clamp((v - R[0]) / (R[1] - R[0]), 0, 1), loud = T.loud[0] + (T.loud[1] - T.loud[0]) * k;
    const x = clamp(p.x, b.x0, b.x1), y = clamp(p.y + 2, b.y0, b.y1), z = clamp(p.z, b.z0, b.z1);
    Snd.at(s[0], x, y, z, 0.6 + 0.4 * k, 0.9 + (s[1].length % 5) * 0.05);       // (each kind of thing at its own pitch)
    fire('noise', x, y, z, loud, 'clutter');
    CN.last = { name: s[1], sound: s[0], loud, t: time };
  }
  on('reset', () => { for (const k in when) delete when[k]; CN.last = null; });
  on('update', () => {
    if (p.bumpB) { bump(p.bumpB, p.bumpV, T.walk); p.bumpB = null; }
    if (p.landB) { bump(p.landB, p.landV, T.land); p.landB = null; }
  });
})();
