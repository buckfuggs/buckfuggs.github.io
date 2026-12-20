// Buck Fuggs — the Cherry Bomb's models (12-20; js/cherry.js is the weapon, and draws the one in flight itself), built with
// window.Gear (the end of js/models-gear.js): in the hand (held up in the fingers, its fuse not lit yet; thrown, the next one
// comes up), lying about as a find, and its ammo pack ('ammo-cherry': one cherry bomb, smaller, tipped over).
// A red ball of pasted paper 1 round, a green stub out of its top and the fuse out of that.
(function () {
  'use strict';
  const Gr = window.Gear;
  if (!Gr) return;      // (a test that leaves the gear out)
  const { K, G, at, put, whiteC, lean } = Gr;
  const RED = [0.82, 0.08, 0.1], GREEN = [0.2, 0.5, 0.2];
  const ball = () => K.ellipsoid(1, 1, 1, { around: 14, along: 8 });
  const stem = () => K.join(K.lathe([[0.3, 0.9], [0.24, 1.12], [0, 1.14]], { sides: 8 }), K.tube([[0, 1.1, 0], [0.08, 1.5, 0], [-0.04, 1.9, 0]], 0.07, { sides: 5 }));
  const inFist = m => lean(K.move(K.scale(m, 1.1, 1.1, 1.1), 0, 1.5, 0));      // held in the finger tips, out over the fist
  const VBALL = R.addMesh(inFist(whiteC(ball()))), VSTEM = R.addMesh(inFist(whiteC(stem())));
  const PBALL = R.addMesh(whiteC(ball())), PSTEM = R.addMesh(whiteC(stem()));
  let viewing = false;      // (true while the view model is drawn: the hand is empty when there is none left to throw)
  Gr.gun('cherry', { pose: Gr.POSE, mid: [0, 1.9, 0], size: 0.9, draw(M) {
    if (G.k > 0.35 || (viewing && p.ammo && !(p.ammo.cherry > 0))) return;      // (thrown: the next one comes up as the reload runs out)
    put(VBALL, M, 0.5, RED); put(VSTEM, M, 0.1, GREEN);
  } });
  const d = VIEWMODELS.cherry.draw; VIEWMODELS.cherry.draw = ctx => { viewing = true; try { d(ctx); } finally { viewing = false; } };
  Gr.pickup('ammo-cherry', 3, 0.2, (x, y, z, spin) => { const M = at(R.mat(), null, x, y - 1.6, z, spin, 0, 0.25, 0.8); put(PBALL, M, 0.5, RED); put(PSTEM, M, 0.1, GREEN); });
})();
