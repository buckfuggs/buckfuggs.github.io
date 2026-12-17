// Buck Fuggs — the models of Canned Air and the Hand Vac (12-17), built with window.Gear (the end of js/models-gear.js), in its
// gun space: the grip through the origin, x the gun's right, the barrel's line along -z a couple of units over the grip.
//   air        a can of computer duster, blue with a white band, held upside down in a black clip-on handle: its spray head at
//              the bottom, the red straw out of it along the barrel's line, a lever from the trigger pressing the head up. Spraying,
//              puffs of frost at the straw's end, and frost creeping up the can the longer it sprays.
//   ammo-air   a small can of the same, standing, its red straw taped along its side.
//   vacuum     a hand vac: an off-white motor body with an orange band, a see-through hopper ahead of it with its filter inside,
//              a black nozzle that ends in a flat slot. The load (window.Vacuum.load, js/vacuum.js) shows in the hopper as dark
//              specks lying in its bottom, whirled round while it sucks. A light on top: green, orange while it runs, red when full.
// (The bodies a burst throws are the bugs themselves, drawn by their own models as bodies.)
(function () {
  'use strict';
  const G = window.Gear;
  if (!G) return;
  const K = G.K, PI = Math.PI, sin = Math.sin, cos = Math.cos, put = G.put, at = G.at, sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const BLUE = [0.22, 0.46, 0.92], BAND = [0.95, 0.95, 0.93], FROSTC = [0.82, 0.9, 1], OFF = [0.9, 0.89, 0.85], SPECK = [0.16, 0.1, 0.06], GLASS = [0.88, 0.93, 0.97];
  const LED = { idle: [0.3, 1, 0.4], run: [1, 0.6, 0.15], full: [1, 0.15, 0.1] };
  let inPickup = false;                                               // (the Hand Vac drawn as a pickup: empty)

  // ================= Canned Air =================
  {
    // The can is built standing (its base at y 0, its spray head at the top, the straw out of the head along -z), then turned upside
    // down (rolled half round: the straw still points ahead) and lifted so the straw lies at SY. ZC: how far ahead of the grip it stands.
    const ZC = -3.1, SY = 2.2, HEAD = 4.05, flip = m => K.move(K.turn(m, 0, 0, PI), 0, SY + HEAD, ZC);
    const BODY = R.addMesh(flip(G.whiteC(K.lathe([[0.85, 0.15], [0.85, 3.0]], { sides: 16, cap: false }))));
    const LABEL = R.addMesh(flip(G.whiteC(K.lathe([[0.87, 1.2], [0.87, 1.9]], { sides: 16, cap: false }))));
    const ENDS = R.addMesh(flip(G.chrome(K.join(K.lathe([[0, 0], [0.7, 0], [0.85, 0.05], [0.86, 0.15]], { sides: 16 }),
      K.lathe([[0.86, 3.0], [0.86, 3.1], [0.7, 3.4], [0.35, 3.55], [0.3, 3.7], [0, 3.72]], { sides: 16, crease: 0.9 })))));
    const HEADM = R.addMesh(flip(K.join(G.whiteC(K.lathe([[0.32, 3.7], [0.36, 3.75], [0.36, 4.3], [0, 4.35]], { sides: 12 })),
      G.holeC(K.move(K.ellipsoid(0.12, 0.12, 0.05, { lo: true }), 0, HEAD, -0.35)))));
    const STRAW = R.addMesh(flip(G.enamel(K.tube([[0, HEAD, -0.3], [0, HEAD, -4.3]], 0.09, { sides: 6, caps: 1 }))));
    const HANDLE = R.addMesh(K.join(
      G.black(K.join(K.move(K.lathe([[0.9, -0.22], [0.95, -0.16], [0.95, 0.16], [0.9, 0.22]], { sides: 14, cap: false }), 0, 4.4, ZC),      // the collar round the can
        K.tube([[0, 4.3, ZC + 0.9], [0, 3.6, -1.6], [0, 1.85, -0.35]], [0.26, 0.3, 0.38], { sides: 6, oval: 0.7, sub: 2 }),               // its arm back to the grip
        K.tube([[0, 2.0, -1.2], [0, 1.2, -1.6], [0, 0.45, -1.5]], [0.17, 0.15, 0.1], { sides: 5, oval: 0.6, sub: 2 }),                    // the trigger
        K.tube([[0, 1.55, -1.45], [0, 1.6, ZC + 0.35], [0, 1.78, ZC - 0.15]], [0.13, 0.12, 0.1], { sides: 5, oval: 0.6, sub: 2 }))),      // the lever, pressing the head up into the can
      G.gripOf(G.rubberC)));
    const FROSTING = R.addMesh(G.whiteC(K.lathe([[0.6, 0], [0.9, 0.12], [0.9, 1]], { sides: 16, cap: false })));      // frost up the can from its head: 1 high, stretched
    const PUFF = R.addMesh(G.whiteC(K.ellipsoid(1, 1, 1, { around: 8, along: 5 })));
    let cold = 0, lastT = 0;
    G.gun('air', { pose: [0.83, -0.86, -1.5, -0.2, 0.04, -0.2, G.POSE[6]], mid: [0, 4.2, -3.6], size: 0.4, shake: 1, draw(M) {
      const g = G.G, dt = Math.min(0.1, Math.max(0, g.t - lastT)); lastT = g.t;
      cold = sat(cold + (g.fire ? dt / 3 : -dt / 6));                 // (frost creeps up the can over 3 s of spray, and melts off over 6)
      put(BODY, M, 0.6, BLUE); put(LABEL, M, 0.4, BAND); put(ENDS, M, 0.8); put(HEADM, M, 0.4); put(STRAW, M, 0.7); put(HANDLE, M, 0.3);
      if (cold > 0.02) put(FROSTING, G.stretch(at(R.mat(), M, 0, SY + 0.3, ZC, 0, 0, 0, 1), 1, 3.2 * cold, 1), 0.9, FROSTC, false, 0.55 * cold);
      if (g.fire) for (let i = 0; i < 3; i++) {                       // frost puffing from the straw's end, rolling ahead
        const f = (g.t * 5 + i / 3) % 1, s = 0.25 + 0.6 * f;
        put(PUFF, at(R.mat(), M, 0.15 * sin(g.t * 13 + i * 2), SY + 0.1 * cos(g.t * 11 + i), ZC - 4.5 - 1.6 * f, 0, 0, 0, s), 0, FROSTC, false, 0.5 * (1 - f));
      }
    } });
    // the ammo: a small can, standing, its straw taped along its side
    const CAN = R.addMesh(G.whiteC(K.lathe([[0.55, -1.2], [0.56, -1.1], [0.56, 0.8], [0.4, 1.05], [0.22, 1.15]], { sides: 14 })));
    const CAPH = R.addMesh(G.whiteC(K.lathe([[0.24, 1.1], [0.26, 1.15], [0.26, 1.5], [0, 1.55]], { sides: 10 })));
    const SIDE = R.addMesh(G.enamel(K.tube([[0.62, -0.9, 0], [0.62, 1.1, 0]], 0.08, { sides: 5, caps: 1 })));
    const TAPE = R.addMesh(G.whiteC(K.lathe([[0.6, -0.15], [0.6, 0.15]], { sides: 14, cap: false })));
    G.pickup('ammo-air', 3, 0.2, (x, y, z, spin) => {
      const M = at(R.mat(), null, x, y, z, spin, 0, 0.2, 0.95);
      put(CAN, M, 0.6, BLUE); put(CAPH, M, 0.3, BAND); put(SIDE, M, 0.7); put(TAPE, M, 0.2, BAND);
    });
  }

  // ================= the Hand Vac =================
  {
    const AX = 2.5;                                                   // the barrel's line: the middle of the motor, the hopper and the nozzle
    const along = m => K.move(m, 0, AX, 0);
    const BODY = R.addMesh(G.whiteC(along(K.loft([[-1.6, 1.02, 1.02, 1.02], [-0.6, 1.0, 1.05, 0.95], [0.9, 0.95, 1.0, 0.9], [1.3, 0.5, 0.45, 0.4]], { around: 14, sub: 2 }))));
    const BANDM = R.addMesh(G.orangeC(along(K.lathe([[1.05, -1.95], [1.1, -1.9], [1.1, -1.6], [1.05, -1.55]], { axis: 'z', sides: 16 }))));
    const NOZZLE = R.addMesh(K.join(G.black(along(K.lathe([[0.45, -6.6], [0.55, -6.2], [0.95, -4.75], [1.0, -4.65], [0.98, -4.55]], { axis: 'z', sides: 14, cap: false }))),
      G.black(along(K.move(K.box(0.95, 0.38, 0.7, 0.08), 0, 0, -6.85))),
      G.holeC(along(K.move(K.box(0.75, 0.2, 0.05, 0.02), 0, 0, -7.2)))));
    const FILTER = R.addMesh(G.whiteC(along(K.lathe([[0, -3.4], [0.35, -3.3], [0.75, -2.3], [0.85, -1.95]], { axis: 'z', sides: 12 }))));
    const HOPPER = R.addMesh(G.glassC(along(K.lathe([[0.98, -4.65], [1.02, -4.55], [1.02, -2.05], [1.0, -1.95]], { axis: 'z', sides: 16, cap: false }))));
    const GRIPM = R.addMesh(K.join(G.gripOf(G.rubberC), G.orangeC(G.trigger())));
    const SPECKM = R.addMesh(G.whiteC(K.ellipsoid(1, 0.6, 1.4, { lo: true })));
    const LEDM = R.addMesh(G.whiteC(K.ellipsoid(1, 1, 1, { lo: true })));
    // where speck i lies in the hopper: along it, round it, how far out (they settle in the bottom)
    const SP = []; for (let i = 0; i < 16; i++) { const h = (i * 0.618 + 0.13) % 1, k = (i * 0.37 + 0.71) % 1; SP.push([-2.3 - 2.0 * h, PI * (1.25 + 0.5 * k), 0.4 + 0.35 * ((i * 0.53) % 1)]); }
    G.gun('vacuum', { pose: G.POSE, mid: [0, 2.3, -2.6], size: 0.32, shake: 1, draw(M) {
      const g = G.G, V = window.Vacuum, n = V && !inPickup ? V.load.length : 0, most = V ? V.tune.most : 12;
      put(BODY, M, 0.5, OFF); put(BANDM, M, 0.3); put(NOZZLE, M, 0.6); put(GRIPM, M, 0.3); put(FILTER, M, 0.1, [0.85, 0.82, 0.75]);
      for (let i = 0; i < Math.min(n, SP.length); i++) {            // the load: dark specks, whirled round while it sucks
        const q = SP[i], a = q[1] + (g.fire ? g.t * (7 + i % 3) : 0), r = q[2];
        put(SPECKM, at(R.mat(), M, cos(a) * r, AX + sin(a) * r, q[0], g.t * (g.fire ? 9 : 0) + i, i, 0, 0.26), 0.2, SPECK);
      }
      put(LEDM, at(R.mat(), M, 0, AX + 1.02, -0.9, 0, 0, 0, 0.13), 0, n >= most ? LED.full : g.fire ? LED.run : LED.idle, true);
      put(HOPPER, M, 0.9, GLASS, false, 0.3);
    } });
    // the pickup draws it empty: (Gear's pickup sets G.fire false and G.t to its turn; inPickup tells the two apart)
    const pk = PICKMODELS.vacuum, d0 = pk.draw;
    pk.draw = (k, y, a) => { inPickup = true; try { d0(k, y, a); } finally { inPickup = false; } };
  }
})();
