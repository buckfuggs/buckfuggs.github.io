// Tiny Bug Hunter — js/models-parts.js: looks of the scavenger hunt (js/parts.js): the five parts of Buck's ship, each a household
// thing at its real size, and the ship they belong to, a soda can on three bent paper-clip legs. Built with js/models-gear.js's kit.
//   PARTMODELS.part(kind, x, y, z, yaw, pitch, roll, size, own)   one part, out in the world (its middle there); own: the light it gives itself
//   PARTMODELS.ship(x, y, z, yaw, has, fire)                 the ship standing on (x, y, z); has(kind): is that part on it; fire 0..1: its engine
// The kinds: thimble (the nose cone), clip (the aerial), battery (the power), candle (the booster), marble (the window).
// Each is also a pickup, 'part-' + kind, with the usual glow round it.
(function () {
  'use strict';
  const Q = window.Gear;
  if (!Q) return;
  const { K, at, put, stretch, chrome, brass, whiteC, glassC, flameC, WHITE } = Q, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const add = m => R.addMesh(m);

  // ---- the parts, each about its own middle ----
  // the thimble: a steel cup, mouth down, a rolled rim, rings of dimples
  const dimples = [];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { const a = (i + (r & 1) / 2) / 12 * 2 * PI, q = 0.8 - r * 0.045; dimples.push(K.move(K.ellipsoid(0.055, 0.055, 0.055, { lo: true }), cos(a) * q, -0.35 + r * 0.32, sin(a) * q)); }
  const THIMBLE = add(chrome(K.lathe([[0.78, -1.1], [0.93, -1.1], [0.93, -0.92], [0.84, -0.88], [0.7, 0.72], [0.5, 1.02], [0, 1.12]], { sides: 18, cap: false })));
  const DIMPLES = add(whiteC(K.join(dimples)));
  const INSIDE = add(whiteC(K.lathe([[0, -0.9], [0.77, -1.09]], { sides: 16, flip: true })));
  // the paper clip: one wire, three bends
  const wire = [];
  const bend = (cx, cy, r, a0, a1) => { for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; wire.push([cx + cos(a) * r, cy + sin(a) * r, 0]); } };
  wire.push([-0.42, -0.75, 0]); bend(0, 0.85, 0.42, PI, 0); bend(-0.06, -1.05, 0.48, 0, -PI); bend(-0.02, 1.1, 0.52, PI, 0); wire.push([0.5, -0.6, 0]);
  const CLIP = add(chrome(K.tube(wire, 0.075, { sides: 6, caps: 2 })));
  // the button battery: a coin, its top a smaller disc in a dark ring
  const COIN = add(chrome(K.lathe([[0, -0.17], [0.96, -0.17], [1.0, -0.12], [1.0, 0.1], [0.94, 0.14], [0, 0.14]], { sides: 24 })));
  const RINGB = add(whiteC(K.lathe([[0.8, 0.145], [0.92, 0.145]], { sides: 24, cap: false, flip: true })));
  const PLUS = add(whiteC(K.join(K.move(K.box(0.5, 0.02, 0.12, 0), 0, 0.15, 0), K.move(K.box(0.12, 0.02, 0.5, 0), 0, 0.15, 0))));
  // the birthday candle: pink wax with a white stripe wound round it, a black wick
  const WAX = add(whiteC(K.lathe([[0, -3], [0.3, -3], [0.3, 2.85], [0.2, 3], [0, 3]], { sides: 12 })));
  const twist = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6 * PI; twist.push([cos(a) * 0.29, -2.9 + i / 40 * 5.7, sin(a) * 0.29]); }
  const STRIPE = add(whiteC(K.tube(twist, 0.075, { sides: 5 })));
  const WICK = add(whiteC(K.tube([[0, 2.95, 0], [0.03, 3.25, 0], [0.12, 3.5, 0]], 0.05, { sides: 5 })));
  // the marble: clear glass, a blue twist inside
  const GLASSBALL = add(glassC(K.ellipsoid(0.8, 0.8, 0.8, { around: 18, along: 12 })));
  const vane = []; for (let k = 0; k < 2; k++) { const p = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI + k * PI; p.push([cos(a) * 0.32, -0.55 + i / 8 * 1.1, sin(a) * 0.32]); } vane.push(K.tube(p, [0.03, 0.1, 0.14, 0.16, 0.16, 0.16, 0.14, 0.1, 0.03], { sides: 5 })); }
  const VANE = add(whiteC(K.join(vane)));

  const PINK = [1, 0.5, 0.66], CREAM = [1, 0.97, 0.9], SOOT = [0.12, 0.11, 0.1], GREY = [0.5, 0.53, 0.58], BLUE = [0.16, 0.42, 0.95], CLEAR = [0.85, 0.95, 1];
  const DRAW = {
    thimble(M) { put(THIMBLE, M, 0.9); put(DIMPLES, M, 0.4, GREY); put(INSIDE, M, 0, SOOT); },
    clip(M) { put(CLIP, M, 1); },
    battery(M) { put(COIN, M, 1); put(RINGB, M, 0.2, SOOT); put(PLUS, M, 0.2, GREY); },
    candle(M) { put(WAX, M, 0.5, PINK); put(STRIPE, M, 0.5, CREAM); put(WICK, M, 0, SOOT); },
    marble(M) { put(VANE, M, 0.4, BLUE); put(GLASSBALL, M, 1, CLEAR, false, 0.4); }
  };
  // how each floats as a pickup: [size, pitch, roll]
  const HANG = { thimble: [1.15, 0.15, 0], clip: [1.15, 0, 0.25], battery: [1.1, 1.15, 0], candle: [0.75, 0.2, 0.35], marble: [1.25, 0, 0] };
  for (const k in DRAW) { const h = HANG[k]; Q.pickup('part-' + k, 3.4, 0.1, (x, y, z, spin) => DRAW[k](at(R.mat(), null, x, y, z, spin, h[1], h[2], h[0]))); }

  // ---- the ship: a soda can, dented, its top gone; a hole for the window, a bracket for the aerial, three legs, a bottle-cap engine ----
  const HULL = add(whiteC(K.lathe([[2.5, 3.2], [3.25, 3.9], [3.25, 12.6], [2.6, 13.9], [0.95, 14.2]], { sides: 24, cap: false })));
  const ENDS = add(chrome(K.join(K.lathe([[0, 3.35], [2.1, 3.2], [2.55, 3.2]], { sides: 24 }), K.lathe([[2.62, 13.85], [2.72, 14.0], [2.55, 14.1], [0.9, 14.25], [0, 14.2]], { sides: 24 }))));
  const BANDS = add(whiteC(K.join(K.lathe([[3.27, 5.0], [3.27, 5.7]], { sides: 24, cap: false }), K.lathe([[3.27, 11.4], [3.27, 11.8]], { sides: 24, cap: false }))));
  const RIM = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 2 * PI; RIM.push([cos(a) * 1.0, 9 + sin(a) * 1.0, -3.2]); }
  const PORT = add(brass(K.tube(RIM, 0.2, { sides: 6, caps: 0 })));
  const HOLE = add(whiteC(K.move(K.ellipsoid(0.98, 0.98, 0.1, { around: 18, along: 3 }), 0, 9, -3.2)));
  const leg = K.tube([[2.6, 4.6, 0], [4.2, 3.6, 0], [5.0, 0.2, 0], [5.7, 0.12, 0]], 0.16, { sides: 6, sub: 3 });
  const LEGS = add(chrome(K.join([0, 1, 2].map(i => K.turn(leg, PI / 2 + i * 2 * PI / 3, 0, 0)))));
  const BELL = add(brass(K.lathe([[1.5, 1.9], [0.75, 3.3]], { sides: 16, cap: false })));
  const BELLIN = add(whiteC(K.lathe([[1.48, 1.92], [0.7, 3.2], [0, 3.2]], { sides: 16, flip: true, cap: false })));
  const LETTERS = add(whiteC(K.join([-0.9, 0, 0.9].map((x, i) => K.move(K.box(0.5, i === 1 ? 1.1 : 0.7, 0.05, 0), x, 7.0, -3.26)))));
  const FLAME = add(flameC(K.turn(K.cone(1, 1, { sides: 10 }), 0, -PI / 2, 0)));
  const TIN = [0.84, 0.2, 0.15], STRIPEC = [0.95, 0.93, 0.86];
  // where each part goes on it, in its own space: [x, y, z, yaw, pitch, roll, size]
  const MOUNT = { thimble: [0, 15.2, 0, 0, 0, 0, 1.15], clip: [3.05, 14.6, 0.4, 0.2, 0, -0.12, 1.2], battery: [0, 8.6, 3.3, 0, PI / 2, 0, 1.1], candle: [-3.75, 7.6, 0, 0, 0, 0, 1], marble: [0, 9, -3.15, 0, 0, 0, 1.2] };
  function ship(x, y, z, yaw, has, fire) {
    Q.world(x, y + 8, z);
    const M = at(R.mat(), null, x, y, z, yaw, 0, 0, 1);
    put(HULL, M, 0.6, TIN); put(BANDS, M, 0.5, STRIPEC); put(LETTERS, M, 0.4, STRIPEC); put(ENDS, M, 0.9); put(LEGS, M, 0.9); put(PORT, M, 0.9); put(HOLE, M, 0, SOOT); put(BELL, M, 0.8); put(BELLIN, M, 0, SOOT);
    for (const k in MOUNT) if (has(k)) DRAW[k](at(R.mat(), M, ...MOUNT[k]));
    if (fire > 0) {
      const f = 0.85 + 0.15 * sin(time * 47) * sin(time * 31);
      put(FLAME, stretch(at(R.mat(), M, 0, 2.3, 0, 0, 0, 0, 1), 1.25, 8 * fire * f, 1.25), 0, WHITE, true, 0.75);
      put(FLAME, stretch(at(R.mat(), M, -3.75, 4.7, 0, 0, 0, 0, 1), 0.4, 4 * fire * f, 0.4), 0, WHITE, true, 0.75);
    }
  }
  window.PARTMODELS = { ship, part(k, x, y, z, yaw, pitch, roll, s, own) { Q.world(x, y, z, own); DRAW[k](at(R.mat(), null, x, y, z, yaw || 0, pitch || 0, roll || 0, s || 1)); } };
})();
