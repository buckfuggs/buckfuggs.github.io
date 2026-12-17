// Buck Fuggs — the models of the Salt Rifle, the Flyswatter and the Tape Measure (12-17), built with window.Gear (the end of
// js/models-gear.js: gun space, the cell colors, put and at are all explained there). Each is a view model in the gloved hand and a
// floating pickup (Gear.gun). The Salt Rifle's packets are the Salt Shaker's ('ammo-scatter'); the other two take no ammo.
//   saltrifle   a glass salt shaker taped onto the end of a length of copper pipe, a wooden grip on a black bracket under the pipe,
//               a clothes-peg clipped on for a trigger (squeezed as it fires, G.k)
//   swatter     a blue plastic flyswatter: a head of crossed bars with the holes between them, on a twisted wire handle. Its pose
//               is worked out each frame from Swatter.swing (js/swatter.js): held up on the right, it sweeps across the view as it swats
//   tape        a chunky yellow tape measure on a rubber grip, black bumpers round its edge, a chrome belt clip and a badge on its
//               left side, a red lock on top; the blade's end and its brass hook sit at the mouth while it is home (Tape.st, js/tape.js)
(function () {
  'use strict';
  const Gr = window.Gear;
  if (!Gr) return;                                // (js/models-gear.js is not there)
  const K = Gr.K, G = Gr.G, put = Gr.put, at = Gr.at, up = Gr.up, PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const { chrome, brass, enamel, black, whiteC, saltC, glassC, rubberC, woodC, holeC, gripOf, trigger, POSE } = Gr;
  const ease = u => { const t = u < 0 ? 0 : u > 1 ? 1 : u; return t * t * (3 - 2 * t); };

  {   // ---- saltrifle, the Salt Rifle ----
    const AX = 2.7, Z0 = 2.4, Z1 = -7.6, ZS = -9.9;              // the pipe's height over the grip; its back end and its front end; the shaker's middle
    const COPPER = [1, 0.62, 0.42], GLASSY = [0.85, 0.96, 1], TAPEG = [0.62, 0.64, 0.68], PEG = [0.88, 0.74, 0.52];
    const PIPE = R.addMesh(brass(up(K.join(
      K.lathe([[0.42, Z1], [0.42, Z0]], { axis: 'z', sides: 12, cap: false }),
      K.lathe([[0.42, -1.7], [0.52, -1.6], [0.52, 1.0], [0.42, 1.1]], { axis: 'z', sides: 12, cap: false }),                 // a coupling, where the bracket holds it
      K.lathe([[0.42, Z0 - 0.05], [0.5, Z0], [0.5, Z0 + 0.45], [0.3, Z0 + 0.6], [0, Z0 + 0.63]], { axis: 'z', sides: 12 })), AX)));      // the cap on its back end
    const FRAME = R.addMesh(K.join(
      black(K.join(K.move(K.box(0.62, 0.85, 2.3, 0.1), 0, AX - 0.78, -0.3), trigger())),                                     // the bracket from the grip up to the pipe
      chrome(up(K.join(K.lathe([[0.58, -1.35], [0.58, -1.05]], { axis: 'z', sides: 12, cap: false }), K.lathe([[0.58, 0.45], [0.58, 0.75]], { axis: 'z', sides: 12, cap: false })), AX)),      // two hose clamps
      gripOf(woodC)));
    // the clothes-peg: two wooden prongs clipped on under the pipe, a wire spring between them. The front one is squeezed back as it fires.
    const prong = (z, tilt) => K.move(K.turn(K.box(0.34, 2.3, 0.2, 0.06), 0, tilt, 0), 0, AX - 1.55, z);
    const PEGB = R.addMesh(woodC(prong(-2.3, 0.1))), PEGF = R.addMesh(woodC(prong(-2.72, -0.1)));
    const SPRING = R.addMesh(chrome(K.move(K.turn(K.lathe([[0.15, -0.26], [0.15, 0.26]], { axis: 'z', sides: 8 }), PI / 2, 0, 0), 0, AX - 1.45, -2.51)));
    // the shaker, as the Salt Shaker's (js/models-gear.js) but lying along the pipe, its cap ahead: cut glass, salt in it, a chrome cap with holes
    const shaker = m => up(K.move(m, 0, 0, ZS), AX);
    const hole = (x, y, z) => K.move(K.ellipsoid(0.085, 0.085, 0.03, { lo: true }), x, y, z);
    const GLASS = R.addMesh(glassC(shaker(K.flat(K.turn(K.lathe([[0.8, -2.45], [1.0, -1.95], [1.18, -0.9], [1.3, 1.6], [1.32, 2.35], [1.15, 2.5]], { axis: 'z', sides: 8 }), 0, 0, PI / 8)))));
    const CAP = R.addMesh(K.join(
      chrome(shaker(K.lathe([[0, -3.8], [0.45, -3.72], [0.8, -3.45], [0.9, -3.05], [0.9, -2.5], [0.97, -2.45], [0.97, -2.25], [0.8, -2.2]], { axis: 'z', sides: 14, crease: 0.9 }))),
      holeC(shaker(K.join([0, 1, 2, 3, 4, 5].map(i => hole(cos(i * PI / 3) * 0.42, sin(i * PI / 3) * 0.42, -3.745)), hole(0, 0, -3.82))))));
    const SALT = R.addMesh(saltC(shaker(K.loft([[-1.7, 0.6, 0.1, 0.6], [-0.9, 0.98, 0.16, 0.98], [1.5, 1.1, 0.2, 1.1], [2.3, 1.13, 0.16, 1.13]], { around: 12 }))));
    // grey tape wound from the shaker's foot down onto the pipe, and a band round its middle
    const TAPE = R.addMesh(whiteC(up(K.join(
      K.lathe([[1.38, ZS + 1.3], [1.38, ZS + 2.6], [0.95, ZS + 2.95], [0.5, ZS + 3.55], [0.5, ZS + 4.1]], { axis: 'z', sides: 12, cap: false }),
      K.lathe([[1.36, ZS - 0.4], [1.36, ZS + 0.3]], { axis: 'z', sides: 12, cap: false })), AX)));
    Gr.gun('saltrifle', { pose: POSE, mid: [0, 2.4, -5.6], size: 0.21, draw(M) {
      const k = G.k, sq = k > 0.7 ? 1 : 0, j = sin(k * PI) * 0.22;
      put(PIPE, M, 0.85, COPPER);
      put(FRAME, M, 0.5);
      put(PEGB, M, 0.15, PEG);
      put(PEGF, sq ? at(R.mat(), M, 0, 0, 0.2, 0, 0, 0, 1) : M, 0.15, PEG);
      put(SPRING, M, 0.9);
      put(CAP, M, 0.95);
      put(TAPE, M, 0.4, TAPEG);
      put(SALT, at(R.mat(), M, 0, 0, -j, 0, 0, 0, 1), 0);       // the salt jolts forward as it fires
      put(GLASS, M, 1, GLASSY, false, 0.3);
    } });
  }

  {   // ---- swatter, the Flyswatter ----
    const BLUE = [0.16, 0.45, 0.95];
    const HY = 3.0, HZ = -12.4, HL = 2.6, HH = 2.3, NZ = HZ + HL;  // the head: its middle (height, along), half its length along the handle and half its width; where it meets its neck
    const bars = [];
    for (let i = -3; i <= 3; i++) bars.push(K.move(K.box(0.1, HH * 2, 0.12, 0.02), 0, HY, HZ + i * HL / 3.5));      // the bars across, and along: the holes are the gaps
    for (let j = -2; j <= 2; j++) bars.push(K.move(K.box(0.13, 0.12, HL * 2, 0.02), 0, HY + j * HH / 2.6, HZ));
    const rim = [K.move(K.box(0.2, 0.3, HL * 2 + 0.3, 0.08), 0, HY + HH, HZ), K.move(K.box(0.2, 0.3, HL * 2 + 0.3, 0.08), 0, HY - HH, HZ),
      K.move(K.box(0.2, HH * 2 + 0.3, 0.3, 0.08), 0, HY, HZ - HL), K.move(K.box(0.2, HH * 2 + 0.3, 0.3, 0.08), 0, HY, NZ)];
    // the neck: a plate narrowing from the head's edge to where the wire goes in (built flat, then stood on its edge)
    const neck = K.move(K.turn(K.extrude([[-1.4, 0], [1.4, 0], [0.28, 1.8], [-0.28, 1.8]], 0.08), 0, 0, PI / 2), 0, HY, NZ);
    const PLASTIC = R.addMesh(K.join(whiteC(K.join(bars, rim, neck)), gripOf(whiteC)));
    // the handle: two wires twisted together from the top of the grip to the neck, and a loop to hang it by under the grip
    const W0 = [0, 1.5, -0.45], W1 = [0, HY - 0.05, NZ + 1.75];
    const wire = s => { const pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = t * 10 + s * PI; pts.push([cos(a) * 0.07, W0[1] + (W1[1] - W0[1]) * t + sin(a) * 0.07, W0[2] + (W1[2] - W0[2]) * t]); } return K.tube(pts, 0.065, { sides: 4 }); };
    const loop = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI * 2; loop.push([0, -2.45 + sin(a) * 0.38, 0.7 + cos(a) * 0.38]); }
    const WIRE = R.addMesh(chrome(K.join(wire(0), wire(1), K.tube(loop, 0.06, { sides: 4 }))));
    // Held up on the right with the head high (REST); a swat winds it back a little (WIND), sweeps it across to the left (DONE),
    // holds it there a moment and brings it back. x, y, z of the grip, yaw, pitch, roll, scale, as a gun's pose.
    const REST = [0.84, -0.8, -1.45, 0.32, 0.42, -0.55, POSE[6]], WIND = [1.02, -0.66, -1.35, 0.75, 0.3, -1.0, POSE[6]], DONE = [-0.55, -0.84, -1.55, -0.85, 0.08, 0.35, POSE[6]];
    const SWING = [0.04, 0.16, 0.22, 0.5];       // seconds after the swat: wound back; swept across; held there; back at rest (the next swat comes at 0.55)
    const Q = REST.slice();
    const pose = () => {
      const sw = window.Swatter, t = sw ? sw.swing.t : 9, cd = WEAPONS.swatter ? WEAPONS.swatter.cd : 0.55, S = SWING;
      let A = REST, B = REST, u = 0;
      if (t < S[0]) { B = WIND; u = t / S[0]; }
      else if (t < S[1]) { A = WIND; B = DONE; u = ease((t - S[0]) / (S[1] - S[0])); }
      else if (t < S[2]) { A = B = DONE; }
      else if (t < S[3]) { A = DONE; u = ease((t - S[2]) / (S[3] - S[2])); }
      for (let i = 0; i < 6; i++) Q[i] = A[i] + (B[i] - A[i]) * u;
      // the kick every gun gets as it fires (js/models-gear.js's inHand) taken off again: the swing is the swatter's whole movement
      const kick = Math.max(0, p.fireCd / cd) * 0.25;
      Q[1] -= kick * 0.12; Q[2] -= kick; Q[4] -= kick * 0.45;
      return Q;
    };
    Gr.gun('swatter', { get pose() { return pose(); }, mid: [0, 2.6, -6.2], size: 0.27, draw(M) {
      put(PLASTIC, M, 0.35, BLUE);
      put(WIRE, M, 0.9);
    } });
  }

  {   // ---- tape, the Tape Measure ----
    const AX = 3.1, CZ = -1.5, TOP = AX + 1.6, LOW = AX - 1.6, FRONT = CZ - 1.8;      // the case's middle over the grip; its top, bottom and front
    const YELLOW = [1, 0.78, 0.08], BLADE = [1, 0.84, 0.2];
    const CASE = R.addMesh(whiteC(K.move(K.box(1.8, 3.2, 3.6, 0.7), 0, AX, CZ)));
    const BUMPER = R.addMesh(rubberC(K.join(K.move(K.box(1.3, 3.42, 3.82, 0.5), 0, AX, CZ))));
    const METAL = R.addMesh(K.join(
      chrome(K.join(K.move(K.ellipsoid(0.07, 1.05, 1.05, { around: 16, along: 4 }), -0.88, AX + 0.15, CZ + 0.1),          // the badge's rim
        K.move(K.box(0.08, 2.5, 0.7, 0.03), -1.0, AX - 0.15, CZ + 1.05), K.move(K.box(0.3, 0.14, 0.7, 0.03), -0.91, AX + 1.12, CZ + 1.05))),     // the belt clip
      black(K.move(K.ellipsoid(0.07, 0.85, 0.85, { around: 16, along: 4 }), -0.92, AX + 0.15, CZ + 0.1)),                  // the badge
      enamel(K.move(K.box(0.5, 0.32, 0.85, 0.1), 0, TOP + 0.1, CZ - 0.9)),                                                   // the lock
      holeC(K.move(K.box(0.95, 0.28, 0.06, 0.02), 0, LOW + 0.35, FRONT - 0.01)),                                              // the mouth
      black(trigger()), gripOf(rubberC)));
    // the blade's end at the mouth, and its hook turned down over the front
    const TIP = R.addMesh(K.join(whiteC(K.move(K.box(0.8, 0.06, 0.55, 0.01), 0, LOW + 0.35, FRONT - 0.25)),
      brass(K.move(K.box(0.9, 0.55, 0.07, 0.02), 0, LOW + 0.18, FRONT - 0.52))));
    Gr.gun('tape', { pose: POSE, mid: [0, 2.4, -1.5], size: 0.4, draw(M) {
      put(CASE, M, 0.45, YELLOW);
      put(BUMPER, M, 0.1);
      put(METAL, M, 0.8);
      if (!window.Tape || Tape.st === 'home') put(TIP, M, 0.6, BLADE);      // (out, the blade is drawn in the room: js/tape.js)
    } });
  }
})();
