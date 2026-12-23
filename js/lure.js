// Tiny Bug Hunter — Bottle Caps: a lure to throw. In the weapon wheel like a gun (its number key, or R1); fire throws one in
// an arc. Where it first hits something it clinks, and that is a noise (the 'noise' hook, `noise` loud): the bugs near react as
// to any noise, and the stalker (js/prowler.js with js/stealth.js) goes to look at where it landed, not at him. It does no harm.
// A cap does not wake a huddle (js/huddles.js hears it at `huddle`, under its own threshold: Lure.landing says a cap made the noise).
// Caps are ammo (Ammo.tune.guns.cap, js/ammo.js): a few come with the find, more in packs; bugs leave them rarely
// (Ammo.tune.rare), and running dry never puts them in hand.
// Lure.caps: the ones thrown ({ x, y, z, vx, vy, vz, rest: lying still, hit: it has made its noise }); Lure.tune: the numbers;
// Lure.toss(ctx) (ctx as a weapon's custom gets it). Sound: Snd 'clink'. Its model in the hand is in js/models-gear.js.
(function () {
  'use strict';
  const P = {
    cd: 0.7,                          // seconds between throws
    v: 150, lift: 0.35, g: 160,       // thrown at this speed (cm/s) along his look, tipped up by `lift`; gravity. About 1.2 m on the level, further thrown high
    noise: 0.55,                      // how loud it lands: over his walking (0.2), about a shot (0.6): it carries about 300 cm to the stalker
    huddle: 0.35,                     // what a huddle hears of it: under its threshold (0.4), so a cap does not wake one
    lie: 8, most: 12,                 // seconds a landed cap lies there, and how many lie at once
    life: 5                           // a cap still in the air after this long is gone
  };
  const caps = [];
  const L0 = window.Lure = { caps, tune: P, toss, landing: false };
  WEAPONS.cap = { name: 'Bottle Caps', cd: P.cd, color: [0.9, 0.78, 0.4], custom(dt, c) { if (K.fire && p.fireCd <= 0 && spend('cap')) toss(c); } };
  PICK_COLOR.cap = [0.95, 0.82, 0.4];
  PICKUP_TEXT.cap = ['BOTTLE CAPS', 'Throw one: where it lands it clinks, and whatever is hunting you goes to look there.'];
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

  function toss(c) {
    p.fireCd = P.cd;
    const l = c.look;
    let dx = l[0], dy = l[1] + P.lift, dz = l[2]; const n = len(dx, dy, dz); dx /= n; dy /= n; dz /= n;
    const cap = { x: c.ex + l[0] * 2 + c.Rx * 0.8, y: c.ey + l[1] * 2 - 0.5, z: c.ez + l[2] * 2 + c.Rz * 0.8, vx: dx * P.v + p.vx * 0.5, vy: dy * P.v, vz: dz * P.v + p.vz * 0.5, t: 0, rest: false, hit: false, spin: 0 };
    caps.push(cap);
    while (caps.length > P.most) caps.shift();
    Snd.ui('step', 0.3, 1.8);                    // (the flick of a thumb)
    return cap;
  }
  // it has hit something at (x, y, z): the clink, and the noise, once
  function land(c, x, y, z) {
    if (c.hit) return;
    c.hit = true;
    Snd.at('clink', x, y, z, 1, 0.92 + (caps.indexOf(c) % 4) * 0.05);
    L0.landing = true;
    try { fire('noise', x, y, z, P.noise, 'cap'); } finally { L0.landing = false; }
    // the stalker that heard it: it is the cap it goes to look at (not "it heard you")
    const e = window.Prowler && Prowler.bug, k = e && e.ai && e.ai.know;
    if (k && k.t === time && k.by === 'noise' && k.x === x && k.z === z) { k.by = 'lure'; if (window.Stealth) Stealth.tell('lured', 'IT HEARD THE CAP', 'It is going to look where that landed. Go the other way.'); }
  }
  on('update', dt => {
    if (state !== 'play') return;
    for (let i = caps.length - 1; i >= 0; i--) {
      const c = caps[i];
      c.t += dt;
      if (c.rest) { if (c.t > P.lie) caps.splice(i, 1); continue; }
      if (c.t > P.life || c.y < KILLY) { caps.splice(i, 1); continue; }
      c.vy -= P.g * dt; c.spin += dt * 14;
      const s = len(c.vx, c.vy, c.vz) * dt, d = s / dt || 1, h = s > 0 && raycast(c.x, c.y, c.z, c.vx / d, c.vy / d, c.vz / d, s + 0.3);
      if (!h) { c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; continue; }
      const k = Math.max(0, h.t - 0.3);
      c.x += c.vx / d * k; c.y += c.vy / d * k; c.z += c.vz / d * k;
      land(c, c.x, c.y, c.z);
      if (h.ax === 1 && h.s > 0) { c.rest = true; c.t = 0; c.vx = c.vy = c.vz = 0; }      // on top of something: it lies there
      else { c.vx = c.vz = 0; if (c.vy > 0) c.vy = 0; }                                    // a wall, or the underside of something: it drops straight down
    }
  });
  on('reset', () => { caps.length = 0; });

  // ---- drawn: a crimped steel cap, tumbling as it flies, flat where it lies ----
  const MK = MeshKit;
  const CAP = R.addMesh(MK.lathe([[0, -0.12], [0.5, -0.12], [0.56, -0.04], [0.6, 0.2]], { axis: 'z', sides: 14 }));
  const O = { tex: 4, tint: [0.9, 0.78, 0.4], lit: null, gloss: 0.9, glow: false, alpha: 1 };
  on('draw', () => {
    for (const c of caps) {
      if (!R.visible(c.x, c.y, c.z, 3)) continue;
      const f = c.rest ? [0, 1, 0] : [Math.sin(c.spin), Math.cos(c.spin), 0], u = c.rest ? [1, 0, 0] : [0, 0, 1];
      O.lit = R.lightAt(c.x, c.y, c.z);
      R.mesh(CAP, M4.frame(R.mat(), c.x, c.y + (c.rest ? 0.15 : 0), c.z, f, u, 1.3), O);
    }
  });
})();
