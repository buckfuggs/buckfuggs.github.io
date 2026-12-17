// Buck Fuggs — the models of Bug Bomb, Bouncy Ball, Magnifying Glass (12-17), built with window.Gear (the end of js/models-gear.js).
// In the hand (Gear.gun: the hand and arm come with it), lying about as a find, the ammo packs ('ammo-bomb', 'ammo-ball'), a ball
// lying where it stopped ('ball-loose', js/ball.js puts it in pickups), and what the weapon files draw out in the world:
//   KitC.can(x, y, z, yaw, tip)        a fogger can standing (or tipped over by `tip` radians) with its foot at the point
//   KitC.ball(x, y, z, yaw, roll, r)   a bouncy ball of radius r centred at the point, turned by yaw and rolled by roll
//   KitC.puff(x, y, z, size, alpha)    a soft ball of fog, lit by the room
//   KitC.spot(x, y, z, size, hot)      the glass's point of light: hot 0 (a faint dot) .. 1 (white hot)
// Its numbers are sizes in gun space (the hand's grip is round the origin, the gun faces -z) or in cm in the world.
(function () {
  'use strict';
  const Gr = window.Gear;
  if (!Gr) return;      // (a test that leaves the gear out)
  const { K, G, at, put, shade, BALL, chrome, brass, whiteC, glassC, orangeC, hazardC, holeC, woodC, lean } = Gr;
  const PI = Math.PI, TAU = PI * 2;

  // the colors
  const CAN = [0.38, 0.62, 0.3];          // the fogger's green paint
  const PINK = [1, 0.25, 0.62], SPECK = [[1, 0.9, 0.15], [0.2, 0.85, 1], [1, 1, 1]];      // the ball and its three kinds of speckle
  const LENS = [0.8, 0.95, 1], FOG = [0.78, 0.84, 0.74];
  const WOOD = [0.85, 0.62, 0.4];         // (the handle's cell is walnut: this lightens it towards beech)
  const HOT = [1, 0.95, 0.7], DIM = [0.85, 0.9, 1];

  // ================= the fogger can =================
  // A squat aerosol can: green body, a yellow-and-black band, a chrome foot and shoulder, an orange push-button on top with a
  // little nozzle in its front. Built upright round the y axis, foot at y = 0, 3.9 tall, 1.05 round.
  const R0 = 1.05, H0 = 3.3;
  const canBody = whiteC(K.lathe([[R0, 0.15], [R0, H0 - 0.1]], { sides: 18, cap: false }));
  const canBand = hazardC(K.lathe([[R0 + 0.01, 1.1], [R0 + 0.01, 2.1]], { sides: 18, cap: false }));
  const canMetal = chrome(K.join(
    K.lathe([[0, 0], [R0 - 0.05, 0], [R0 + 0.03, 0.06], [R0 + 0.03, 0.17], [R0, 0.2]], { sides: 18 }),
    K.lathe([[R0, H0 - 0.12], [R0 + 0.03, H0], [R0 * 0.85, H0 + 0.32], [0.46, H0 + 0.52], [0.42, H0 + 0.58], [0, H0 + 0.6]], { sides: 18, crease: 0.9 })));
  const canButton = K.join(
    orangeC(K.join(K.lathe([[0.42, H0 + 0.56], [0.42, H0 + 0.88], [0.32, H0 + 0.96], [0, H0 + 0.98]], { sides: 12 }),
      K.move(K.box(0.34, 0.16, 0.55, 0.05), 0, H0 + 0.86, -0.42))),                       // the tab that is pushed down to start it
    holeC(K.move(K.ellipsoid(0.09, 0.09, 0.05, { lo: true }), 0, H0 + 0.74, -0.42)));    // the nozzle
  // one mesh of it all, for the world and the packs (its colors: the body is tinted, so it is a mesh of its own)
  const CANW = R.addMesh(K.join(canBand, canMetal, canButton)), CANBODY = R.addMesh(canBody);
  // in the hand: the same can, in the fist (its axis the grip's, leaned with it), its foot low in the hand and the button over the knuckles
  const inFist = m => lean(K.move(m, 0, -1.7, 0));
  const VCAN = R.addMesh(inFist(K.join(canBand, canMetal, canButton))), VBODY = R.addMesh(inFist(canBody));
  let viewing = false;      // (true while the view model is drawn: the hand is empty when there is nothing left to throw)
  const none = k => viewing && p.ammo && !(p.ammo[ammoOf(k)] > 0);
  Gr.gun('bomb', { pose: Gr.POSE, mid: [0, 0.3, -0.1], size: 0.42, draw(M) {
    if (G.k > 0.35 || none('bomb')) return;      // (thrown: the next one comes up as the reload runs out)
    const dip = G.fire ? 0.06 : 0;              // the thumb on the button
    put(VBODY, M, 0.45, CAN);
    put(VCAN, at(R.mat(), M, 0, -dip, 0, 0, 0, 0, 1), 0.8);
  } });

  // ================= the bouncy ball =================
  // A hard rubber superball, bright pink, speckled yellow, blue and white. A ball of radius 1; the speckles are little flat
  // discs set into its skin all round, the same every game.
  const BALLM = R.addMesh(whiteC(K.ellipsoid(1, 1, 1, { around: 16, along: 10 })));
  let seed = 1217;
  const rnd = () => (seed = seed * 1664525 + 1013904223 >>> 0) / 4294967296;
  const SPECKS = SPECK.map(() => []);
  for (let i = 0; i < 42; i++) {
    const b = rnd() * 2 - 1, a = rnd() * TAU, s = Math.sqrt(1 - b * b), q = [Math.cos(a) * s, b, Math.sin(a) * s], k = 0.1 + rnd() * 0.08;
    SPECKS[i % 3].push(K.aim(K.ellipsoid(k, k, 0.04, { lo: true }), [q[0] * 0.985, q[1] * 0.985, q[2] * 0.985], [q[0] * 2, q[1] * 2, q[2] * 2], Math.abs(q[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  }
  const SPECKM = SPECKS.map(l => R.addMesh(whiteC(K.join(l))));
  function drawBall(M) {
    put(BALLM, M, 0.7, PINK);
    for (let i = 0; i < 3; i++) put(SPECKM[i], M, 0.7, SPECK[i]);
  }
  // in the hand: held up in the fingers, ready to throw
  const BX = 0, BY = 2.35, BZ = -1.2;
  Gr.gun('ball', { pose: Gr.POSE, mid: [BX, BY, BZ], size: 0.9, draw(M) {
    if (G.k > 0.4 || none('ball')) return;
    drawBall(at(R.mat(), M, BX, BY, BZ, G.t * 0.2, 0.3, 0, 1));
  } });

  // ================= the magnifying glass =================
  // A turned wooden handle (the grip), a brass ferrule and shank, and a big round lens in a brass ring, tipped back and to the
  // left so that it looks down at the floor in front of him. While it burns (Glass.hot, js/glass.js) a glint sits on the lens.
  const RR = 1.8, HY = 2.9;                       // the lens's radius; where the shank meets the ring
  const ring = []; for (let i = 0; i <= 24; i++) ring.push([Math.cos(i / 24 * TAU) * RR, Math.sin(i / 24 * TAU) * RR, 0]);
  const head = m => lean(K.move(K.turn(m, 0.3, -0.55, 0), 0, HY + RR * 0.92, -0.25));      // the lens and its ring: tipped back and to the left, then up on the shank
  const GLASSW = R.addMesh(K.join(
    woodC(lean(K.lathe([[0.42, -2.25], [0.6, -2.05], [0.62, -1.4], [0.55, 0.9], [0.6, 1.55]], { sides: 12 }))),
    brass(lean(K.join(K.lathe([[0.6, 1.5], [0.64, 1.58], [0.64, 2.2], [0.4, 2.35]], { sides: 12 }), K.tube([[0, 2.3, 0], [0, HY + 0.1, -0.1]], 0.2, { sides: 6 })))),
    brass(head(K.tube(ring, 0.2, { sides: 6, caps: 0 })))));
  const LENSM = R.addMesh(glassC(head(K.ellipsoid(RR * 0.96, RR * 0.96, 0.2, { around: 20, along: 6 }))));
  // where the glint sits: a speck of a ball put through the same moves as the lens, and read back (its first corner)
  const GLINT = head(K.move(K.ellipsoid(0.01, 0.01, 0.01, { lo: true }), -RR * 0.35, RR * 0.35, 0.25)).slice(0, 3);
  Gr.gun('glass', { pose: Gr.POSE, mid: [0, 2.6, -0.6], size: 0.34, draw(M) {
    const g = window.Glass, hot = viewing && g ? g.hot : 0;
    put(GLASSW, M, 0.5, WOOD);
    put(LENSM, M, 1, LENS, false, 0.3);
    if (hot > 0.05) put(BALL, at(R.mat(), M, GLINT[0], GLINT[1], GLINT[2], 0, 0, 0, 0.25 + 0.2 * hot), 0, shade(HOT, 0.6 + 0.4 * hot), true, 0.4 + 0.5 * hot);
  } });

  // the view models, wrapped so that the draw above knows it is in the hand
  for (const k of ['bomb', 'ball', 'glass']) { const d = VIEWMODELS[k].draw; VIEWMODELS[k].draw = ctx => { viewing = true; try { d(ctx); } finally { viewing = false; } }; }

  // ================= colors, names =================
  PICK_COLOR.bomb = CAN.map(v => 0.4 + v * 0.6); PICK_COLOR.ball = PINK.slice(); PICK_COLOR.glass = [1, 0.9, 0.6]; PICK_COLOR['ball-loose'] = PINK.slice();

  // ================= the packs =================
  // a bug bomb: one can, standing
  Gr.pickup('ammo-bomb', 3.4, 0.2, (x, y, z, spin) => { const M = at(R.mat(), null, x, y - 1.4, z, spin, 0, 0, 0.75); put(CANBODY, M, 0.45, CAN); put(CANW, M, 0.8); });
  // two balls, side by side
  Gr.pickup('ammo-ball', 3, 0.25, (x, y, z, spin) => {
    drawBall(at(R.mat(), null, x - 0.75 * Math.cos(spin), y, z + 0.75 * Math.sin(spin), spin, 0.4, 0, 0.7));
    drawBall(at(R.mat(), null, x + 0.75 * Math.cos(spin), y + 0.1, z - 0.75 * Math.sin(spin), spin + 2, -0.7, 0, 0.7));
  });
  // a ball lying where it stopped (js/ball.js): not floating, not turning, no halo; k.r its radius, k.yaw and k.roll how it lies
  PICKMODELS['ball-loose'] = { draw(k) {
    const r = k.r || 0.7;
    if (!R.visible(k.x, k.y, k.z, r * 2)) return;
    Gr.world(k.x, k.y, k.z);
    drawBall(at(R.mat(), null, k.x, k.y, k.z, k.yaw || 0, k.roll || 0, 0, r));
  } };

  // ================= out in the world =================
  window.KitC = {
    can(x, y, z, yaw, tip) {
      if (!R.visible(x, y + 1.5, z, 4)) return;
      Gr.world(x, y + 1.5, z);
      const M = at(R.mat(), null, x, y, z, yaw || 0, 0, tip || 0, 0.75);
      put(CANBODY, M, 0.45, CAN); put(CANW, M, 0.8);
    },
    ball(x, y, z, yaw, roll, r) {
      if (!R.visible(x, y, z, r * 2)) return;
      Gr.world(x, y, z);
      drawBall(at(R.mat(), null, x, y, z, yaw, roll, 0, r));
    },
    puff(x, y, z, size, alpha) {
      if (alpha < 0.005 || !R.visible(x, y, z, size)) return;
      Gr.world(x, y, z);
      put(BALL, at(R.mat(), null, x, y, z, 0, 0, 0, size), 0, FOG, false, alpha);
    },
    spot(x, y, z, size, hot) {
      if (!R.visible(x, y, z, size * 3)) return;
      Gr.world(x, y, z);
      if (hot > 0.05) {
        put(BALL, at(R.mat(), null, x, y, z, 0, 0, 0, size * (1.2 - 0.6 * hot)), 0, shade(HOT, 0.7 + 0.5 * hot), true, 0.5 + 0.5 * hot);
        put(BALL, at(R.mat(), null, x, y, z, 0, 0, 0, size * 3), 0, HOT, true, 0.18 * hot);
      } else put(BALL, at(R.mat(), null, x, y, z, 0, 0, 0, size), 0, DIM, true, 0.12);
    }
  };
})();
