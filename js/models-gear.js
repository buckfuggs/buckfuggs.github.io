// Tiny Bug Hunter — the things in the player's hand and the pickups: meshes built with MeshKit, drawn with R.viewMesh and R.mesh.
// The player is a 6 cm space-age exterminator, so the gear is ray-gun styling mixed with household things at giant scale.
//
//   VIEWMODELS[key]  = { draw(ctx) }               the weapon in hand, with the gloved hand and forearm that hold it
//   PICKMODELS[kind] = { draw(pickup, y, spin) }   a pickup floating in the room, in front of a soft halo of its PICK_COLOR
//
// HOW IT IS PUT TOGETHER
//  * ONE texture for everything (an atlas): four painted reflections along the top (chrome, brass, red enamel, black: see
//    `shiny`), the bottle's and the can's labels under them, then the gauntlet (Buck's badge in a corner of its square), the sleeve,
//    toast and heart, then small squares of plain materials.
//  * GUN SPACE. Every weapon is built round the same grip, about eight times life size: the grip stands through the origin,
//    leaning forward, the barrel runs along -z a couple of units above it, x is the gun's right side. The right hand (HAND, the
//    gauntlet, tinted; ARM, its plates, strap and sleeve) is built round that grip once and fits them all.
//    GUNS[key] = { pose, mid, size, shake, draw(M) }: draw(M) puts the weapon's meshes at the matrix M of gun space, reading G (firing, how much of the reload is left, the time) for its moving parts;
//    pose is where gun space sits in front of the camera; mid and size are its middle and scale as a floating pickup.
//  * In hand and as a pickup a weapon is drawn by the same draw(M): `put` sends each mesh to R.viewMesh or R.mesh.
//  * A new weapon: add GUNS[key] with pose: POSE and its barrel 2.5 to 3.2 above the grip: the shots, which player.js starts
//    lower right of the middle of the view, then come out from behind its muzzle. The file's last lines give it a view model
//    and a pickup model. A new pickup: pickup(kind, halo size, own light, (x, y, z, spin) => { ...put(mesh, at(...)) }).
//  * The fists (VIEWMODELS.hands) are the same right hand closed on nothing, and its mirror image; see 'bare hands'.
//  * Test aid: ?wi=2 or ?wi=plasma in the address puts that weapon in hand at the start.
(function () {
  'use strict';
  const K = MeshKit, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, hypot = Math.hypot, floor = Math.floor, pow = Math.pow, PI = Math.PI, TAU = PI * 2;
  const fr = v => v - floor(v), sat = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const step = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };       // 0 at a, 1 at b, eased
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // ================= the texture =================
  // letters for the labels: 5 dots wide and 7 high, one number a row
  const FONT = { A: [14, 17, 17, 31, 17, 17, 17], C: [14, 17, 16, 16, 16, 17, 14], E: [31, 16, 16, 30, 16, 16, 31], H: [17, 17, 17, 31, 17, 17, 17], L: [16, 16, 16, 16, 16, 16, 31], N: [17, 25, 21, 19, 17, 17, 17],
    O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], X: [17, 17, 10, 4, 10, 17, 17], '!': [4, 4, 4, 4, 4, 0, 4] };
  const dot = (s, c, r) => { const g = FONT[s[floor(c / 6)]]; return g && c >= 0 && c % 6 < 5 && r >= 0 && r < 7 ? g[r] >> (4 - c % 6) & 1 : 0; };
  // how much ink the words leave at (x, y), each 0..1 across and down them: the dots run together into strokes with soft edges
  function ink(s, x, y) {
    const fx = x * (s.length * 6 - 1) - 0.5, fy = y * 7 - 0.5, c = floor(fx), r = floor(fy), ax = fx - c, ay = fy - r;
    const a = dot(s, c, r), b = dot(s, c + 1, r), d = dot(s, c, r + 1), e = dot(s, c + 1, r + 1);
    return step(0.36, 0.5, a + (b - a) * ax + (d - a) * ay + (a - b - d + e) * ax * ay);
  }
  // The painted reflections: sky overhead, sky at the horizon, the horizon line, the floor far off, the floor at your feet.
  // An airbrushed sky over a dark horizon over a warm floor is what makes chrome read as chrome.
  const SHINE = [
    [[0.30, 0.50, 0.95], [1, 1, 1], [0.08, 0.07, 0.09], [0.45, 0.36, 0.28], [0.92, 0.86, 0.74]],            // chrome
    [[0.80, 0.50, 0.12], [1, 0.95, 0.62], [0.22, 0.09, 0.02], [0.60, 0.32, 0.06], [1, 0.78, 0.30]],         // brass
    [[0.93, 0.20, 0.13], [1, 0.38, 0.30], [0.85, 0.09, 0.06], [0.85, 0.10, 0.07], [0.95, 0.18, 0.10]],      // red enamel
    [[0.20, 0.21, 0.25], [0.62, 0.64, 0.70], [0.02, 0.02, 0.03], [0.07, 0.07, 0.08], [0.20, 0.20, 0.23]]];  // black
  const WHITE = [1, 1, 1], YEL = [1, 0.8, 0.1], RED = [0.8, 0.06, 0.03], INK = [0.09, 0.03, 0.02], LIME = [0.42, 0.78, 0.12], BLACK = [0.07, 0.07, 0.07];
  function paint(u, v, px, py) {
    const gx = u * 4, gy = v * 4, qx = floor(gx), qy = floor(gy), x = gx - qx, y = gy - qy, grain = R.h2(px, py, 5) - 0.5;
    if (qy === 0) {                                              // the reflections: x across, y from straight up (0) to straight down (1)
      const c = SHINE[qx], hz = 0.5 + 0.03 * sin(x * 11 + qx * 2), d = (y - hz) / (y < hz ? hz : 1 - hz);
      const col = d < 0 ? mix(c[1], c[0], pow(-d, 0.75)) : mix(c[2], mix(c[3], c[4], d), step(0.03, 0.22, d));
      return mix(col, WHITE, 0.7 * step(0.1, 0.03, hypot(x - 0.4, y - 0.17)));
    }
    if (qy === 1 && qx < 2) {                                    // the hot sauce's label: the words read against x (see the bottle), y runs from the neck to the base
      const a = fr(2 - gx + 0.76), f = 0.93 - 0.2 * (1 - abs(fr(a * 6) * 2 - 1)) * (0.6 + 0.4 * R.vnoise(a, 0, 12, 1, 3));
      if (y < 0.08 || y > 0.93) return RED;
      if (y > f) return mix([1, 0.6, 0.05], RED, (y - f) / (0.93 - f));         // flames along the bottom
      if (a < 0.015 || a > 0.985) return INK;
      const tx = (a - 0.16) / 0.68, ty = (y - 0.15) / 0.45;
      let c = mix(YEL, [1, 0.9, 0.35], grain + 0.5);
      c = mix(c, INK, ink('OUCH!', tx - 0.018, ty - 0.06));
      c = mix(c, RED, ink('OUCH!', tx, ty));
      return mix(c, INK, ink('XXX HOT', (a - 0.26) / 0.48, (y - 0.63) / 0.09));
    }
    if (qy === 1) {                                              // the bug spray's label: the words read along x, y runs from the can's foot to its top
      const s = gx / 2 - 1, t = 1 - y, a = fr(s * 2 + 0.8), X = (a - 0.5) * 3.6, Y = (t - 0.37) * 4.4, r = hypot(X, Y);
      if (t < 0.07 || t > 0.93) return fr(s * 16 + t * 3) < 0.5 ? YEL : BLACK;
      if (t > 0.66 && t < 0.9) return mix(RED, WHITE, ink('NOPE!', (a - 0.27) / 0.46, (t - 0.7) / 0.16));
      if (r > 1.3) return mix(LIME, [0.3, 0.62, 0.08], grain + 0.5);
      if (r > 1.02 || abs(X - Y) < 0.18) return RED;             // no bugs: a red ring, struck through
      const leg = abs(X) > 0.22 && abs(X) < 0.72 && (abs(Y + 0.2 + (abs(X) - 0.22) * 0.5) < 0.06 || abs(Y - 0.08) < 0.06 || abs(Y - 0.36 - (abs(X) - 0.22) * 0.5) < 0.06);
      return leg || pow(X / 0.3, 2) + pow((Y - 0.1) / 0.5, 2) < 1 || hypot(X, Y + 0.5) < 0.2 ? BLACK : WHITE;
    }
    if (qy === 2) {
      if (qx === 0) {
        if (x > 0.5 && y > 0.5) {                                // the gauntlet's plates (the square at the bottom right): gunmetal, brushed, scratched, worn bright at the edges
          const sx = x * 2 - 1, sy = y * 2 - 1, e = Math.min(sx, 1 - sx, sy, 1 - sy);
          let b = 0.17 + 0.1 * R.fbm(sx, sy, 2, 24, 91) + 0.06 * R.fbm(sx, sy, 4, 4, 93) + 0.28 * step(0.07, 0.01, e);
          const s1 = abs(fr(sx * 3 + sy * 1.4 + 0.3 * R.vnoise(sx, sy, 3, 3, 95)) - 0.5), s2 = abs(fr(sx * 2.2 - sy * 3.3) - 0.5), s3 = abs(fr(sx * 5.1 + sy * 0.6) - 0.5);
          if ((s1 < 0.012 && R.vnoise(sx, sy, 5, 5, 97) > 0.55) || (s2 < 0.01 && R.vnoise(sx, sy, 4, 6, 99) > 0.6) || (s3 < 0.009 && R.vnoise(sx, sy, 6, 4, 101) > 0.68)) b = 0.66;
          return [b * 0.94, b * 0.97, b * 1.05];
        }
        if (x < 0.5) {                                           // the gauntlet (the left half; the tint colors it): thick rubbered hide, pebbled,
          const gx = (x - 0.03) / 0.44, n = R.fbm(gx, y, 3, 6, 13), sp = R.h2(px, py, 7);      // creased at the bends, scuffed pale and scratched
          let b = 0.66 + 0.2 * n + 0.1 * (sp - 0.5);
          const c = abs(fr(y * 3 + 0.5 + 0.03 * sin(gx * TAU * 2)) - 0.5);                      // the creases, a third and two thirds of the way along a part
          b *= c < 0.025 ? 0.5 : c < 0.05 ? 1.1 : 1;
          b += 0.2 * step(0.58, 0.72, R.fbm(gx, y, 2, 4, 71));                                  // worn pale where it rubs
          const s1 = abs(fr(gx * 5 + y * 2.2 + 0.4 * R.vnoise(gx, y, 3, 3, 75)) - 0.5), s2 = abs(fr(gx * 4 - y * 3.1) - 0.5);
          if ((s1 < 0.018 && R.vnoise(gx, y, 4, 9, 77) > 0.66) || (s2 < 0.015 && R.vnoise(gx, y, 5, 7, 79) > 0.72)) b = 0.97;      // scratches
          b = sat(b);
          return [b, b, b];
        }
        // Buck's badge (the square at the top right): a bug squashed flat on a red splat, on hazard yellow, worn. X, Y -1..1, Y up the badge.
        const X = (x - 0.75) * 4, Y = (y - 0.25) * 4, r = hypot(X, Y), a = Math.atan2(Y, X), ax = abs(X);
        if (r > 0.9) return [0.12, 0.11, 0.1];
        const seg = (x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, t = sat(((ax - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy)); return hypot(ax - x0 - dx * t, Y - y0 - dy * t) < w; };
        const bug = pow(X / 0.25, 2) + pow((Y + 0.06) / 0.33, 2) < 1 || hypot(X, Y - 0.34) < 0.14 ||                          // body and head
          seg(0.15, 0.1, 0.42, 0.3, 0.05) || seg(0.42, 0.3, 0.52, 0.58, 0.045) || seg(0.2, -0.03, 0.56, -0.05, 0.05) || seg(0.56, -0.05, 0.7, -0.2, 0.045) ||
          seg(0.15, -0.2, 0.36, -0.42, 0.05) || seg(0.36, -0.42, 0.38, -0.7, 0.045) || seg(0.06, 0.44, 0.17, 0.62, 0.035) || seg(0.17, 0.62, 0.32, 0.66, 0.035);
        const worn = R.h2(px, py, 83) > 0.975 || (abs(fr(X * 1.3 + Y * 2.1 + 0.3) - 0.5) < 0.025 && R.vnoise(x, y, 8, 8, 85) > 0.68);
        if (bug) return worn ? [0.3, 0.3, 0.3] : [0.06, 0.05, 0.05];
        if (r < 0.6 + 0.13 * cos(a * 7 + 0.5) + 0.07 * sin(a * 13 + 2) || hypot(X - 0.6, Y + 0.45) < 0.07 || hypot(X + 0.55, Y - 0.5) < 0.06) return worn ? [0.6, 0.45, 0.4] : [0.86, 0.1, 0.05];
        return worn ? [0.62, 0.6, 0.55] : mix(YEL, [1, 0.88, 0.35], grain + 0.5);
      }
      if (qx === 1) {                                            // the sleeve: padded vinyl, quilted in diamonds, scuffed, an orange band
        // (the sleeve is the same all the way across, so it only needs the left of its square: the right is the salt
        // shaker's paper label, the word running down the square with the tops of the letters to the right)
        if (x > 0.44) return mix([0.97, 0.94, 0.82], [0.08, 0.14, 0.42], ink('SALT', (y - 0.03) / 0.94 * 1.3 - 0.15, (0.98 - x) / 0.52 * 1.6 - 0.3));
        if (y > 0.3 && y < 0.36) return [0.95, 0.42 + grain * 0.05, 0.06];
        const sx = (x - 0.03) / 0.37, q = Math.min(abs(fr(sx * 3 + y * 5) - 0.5), abs(fr(sx * 3 - y * 5) - 0.5));
        const b = (q < 0.035 ? 0.55 : 0.8 + 0.5 * q) * (0.85 + 0.25 * R.fbm(sx, y, 4, 8, 81)) + 0.25 * step(0.62, 0.75, R.fbm(sx, y, 3, 6, 87)) + grain * 0.04;
        return [0.2 * b, 0.25 * b, 0.33 * b];
      }
      if (qx === 2) {                                            // toast: pale and full of holes, one end toasted
        const n = R.fbm(x, y, 5, 5, 61), crust = step(0.36, 0.22, y), c = mix(mix([0.98, 0.84, 0.52], [0.84, 0.6, 0.28], n), [0.4, 0.22, 0.07], step(0.62, 0.8, R.vnoise(x, y, 13, 13, 67)) * (1 - crust));
        return mix(c, mix([0.62, 0.34, 0.09], [0.4, 0.2, 0.05], n), crust);
      }
      const dx = abs(x - 0.5), dy = abs(y - 0.6);                // the heart, seen from the front: red, a white cross
      if ((dx < 0.07 && dy < 0.2) || (dy < 0.07 && dx < 0.2)) return WHITE;
      if ((dx < 0.09 && dy < 0.22) || (dy < 0.09 && dx < 0.22)) return [0.55, 0.02, 0.06];
      return mix([0.95, 0.07, 0.13], [1, 0.5, 0.52], 0.75 * step(0.3, 0.05, hypot(x - 0.28, y - 0.8)));
    }
    const n = floor(gx * 2) + (floor(gy * 2) - 6) * 8, sx = fr(gx * 2), sy = fr(gy * 2), sp = R.h2(px, py, 9);       // the small squares
    switch (n) {
      case 1: return sp > 0.95 ? [0.62, 0.62, 0.66] : [0.84 + sp * 0.16, 0.84 + sp * 0.16, 0.88 + sp * 0.12];                                    // salt
      case 2: return mix([0.6, 0.84, 0.9], WHITE, step(0.1, 0.02, abs(fr((sx * 64 - 4) / 7 + 0.5) - 0.5)));                                      // cut glass: a bright line down every edge between two facets
      case 3: return sp > 0.96 ? [0.95, 0.72, 0.3] : mix([0.95, 0.13, 0.03], [0.62, 0.03, 0.01], R.fbm(sx, sy, 4, 4, 15));                       // hot sauce, with seeds
      case 4: return mix([0.5, 0.4, 0.24], [0.93, 0.87, 0.68], sin(fr(sx * 2 + sy * 5) * PI));                                                   // rope: twisted strands
      case 5: return sy < 0.6 ? mix([1, 0.25, 0.03], [1, 0.75, 0.15], sy / 0.6) : mix([1, 0.75, 0.15], [1, 1, 0.9], (sy - 0.6) / 0.4);           // flame, from its tip to its root
      case 6: return [0.4, 0.95, 1];                                                                                                             // the zapper's light
      case 7: { const b = fr(sy * 7) < 0.5 ? 0.14 : 0.07; return [b, b, b * 1.1]; }                                                              // ribbed rubber
      case 8: return [0.96, 0.4 + grain * 0.04, 0.06];                                                                                           // orange plastic
      case 9: { const b = fr(sy * 9) < 0.3 ? 0.5 : 1; return [0.34 * b, 0.07 * b, 0.04 * b]; }                                                   // a grooved bakelite grip
      case 10: { const b = 0.8 + 0.4 * R.fbm(sx, sy, 6, 6, 19); return abs(abs(sy - 0.5) - 0.4) < 0.03 && fr(sx * 12) < 0.55 ? [0.92, 0.84, 0.6] : [0.42 * b, 0.25 * b, 0.1 * b]; }      // leather, stitched along both edges
      case 11: {                                                                                                                                 // a pressure dial
        const dx = sx - 0.5, dy = sy - 0.5, r = hypot(dx, dy);
        if (r > 0.42 || r < 0.06) return BLACK;
        if (abs(dx * 0.6 + dy * 0.8) < 0.03 && dx * 0.8 - dy * 0.6 > 0 && r < 0.36) return RED;
        return r > 0.3 && fr(Math.atan2(dy, dx) / TAU * 12 + 0.1) < 0.2 ? BLACK : [0.95, 0.93, 0.85];
      }
      case 12: return fr((sx + sy) * 3) < 0.5 ? YEL : BLACK;                                                                                     // warning stripes
      case 13: { const r = hypot(sx - 0.5, sy - 0.5); return r > 0.34 && r < 0.44 ? [0.75, 0.8, 0.75] : r < 0.1 ? [0.4, 0.45, 0.4] : [0.1, 0.13, 0.11]; }      // a suction cup, seen from its open side
      case 14: return [0.03, 0.03, 0.03];                                                                                                        // a hole
      case 15: { const g = R.fbm(sx, sy, 4, 4, 23), b = 0.72 + 0.18 * sin(sx * 46 + g * 10) + 0.1 * sin(sx * 13 + sy * 3); return [0.44 * b, 0.24 * b, 0.11 * b]; }      // walnut, the grain running along
    }
    return WHITE;
  }
  const TEX = R.addTexture((u, v, px, py) => { const c = paint(u, v, px, py); return [sat(c[0]), sat(c[1]), sat(c[2])]; }, 512);
  // sending a mesh to its part of the texture: a big square of the third row (the sleeve and the shaker's label share one; the
  // gauntlet's is the glove down its left half, the badge and the plates' gunmetal down its right), or small square n (a mesh of
  // one plain color keeps well clear of the square's edges)
  const big = col => m => K.cell(m, col, 2, 4, 0.03), sq = (n, pad) => m => K.cell(m, n % 8, 6 + (n >> 3), 8, pad === undefined ? 0.3 : pad);
  const gloveC = m => K.uv(m, 0.0075, 0.5075, 0.1175, 0.7425), badgeC = m => K.uv(m, 0.1285, 0.5035, 0.2465, 0.6215), steelC = m => K.uv(m, 0.1285, 0.6285, 0.2465, 0.7465);
  const sleeveC = m => K.uv(m, 0.2575, 0.5075, 0.35, 0.7425), tagC = m => K.uv(m, 0.365, 0.5075, 0.495, 0.7425), toastC = big(2), heartC = big(3);
  const whiteC = sq(0), saltC = sq(1, 0.05), glassC = sq(2, 0.0625), sauceC = sq(3, 0.05), ropeC = sq(4, 0.04), flameC = sq(5, 0.08), cyanC = sq(6), rubberC = sq(7, 0.05);
  const orangeC = sq(8), gripC = sq(9, 0.05), leatherC = sq(10, 0.05), dialC = sq(11, 0.03), hazardC = sq(12, 0.04), cupC = sq(13, 0.04), holeC = sq(14), woodC = sq(15, 0.05);
  // Chrome, brass and enamel are painted, not mirrored: each corner finds its color in one of the four reflections by the way
  // it faces in gun space (up: the sky, level: the horizon, down: the floor; a face turned to the player catches bright sky).
  const shiny = k => m => { const o = new Float32Array(m); for (let i = 0; i < o.length; i += 8) { o[i + 6] = (k + 0.5 + 0.42 * o[i + 3] + 0.05 * o[i + 5]) / 4; o[i + 7] = (0.5 - 0.36 * o[i + 4] - 0.1 * o[i + 5]) / 4; } return o; };
  const chrome = shiny(0), brass = shiny(1), enamel = shiny(2), black = shiny(3);

  // ================= placing and drawing =================
  // out = the matrix of something at (x, y, z) in the space of matrix P (none: straight in front of the camera, or in the world),
  // turned by yaw (nose to the right), pitch (nose up) and roll (right side down) as MeshKit.turn does, and scaled by s
  function at(out, P, x, y, z, yaw, pitch, roll, s) {
    const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
    const a0 = (cy * cr + sy * sr * sp) * s, a1 = -sr * cp * s, a2 = (sy * cr - cy * sr * sp) * s, b0 = (cy * sr - sy * cr * sp) * s, b1 = cr * cp * s, b2 = (sy * sr + cy * cr * sp) * s, c0 = -sy * cp * s, c1 = -sp * s, c2 = cy * cp * s;
    if (!P) { out[0] = a0; out[1] = a1; out[2] = a2; out[4] = b0; out[5] = b1; out[6] = b2; out[8] = c0; out[9] = c1; out[10] = c2; out[12] = x; out[13] = y; out[14] = z; }
    else for (let r = 0; r < 3; r++) {
      const p0 = P[r], p1 = P[4 + r], p2 = P[8 + r];
      out[r] = p0 * a0 + p1 * a1 + p2 * a2; out[4 + r] = p0 * b0 + p1 * b1 + p2 * b2; out[8 + r] = p0 * c0 + p1 * c1 + p2 * c2; out[12 + r] = p0 * x + p1 * y + p2 * z + P[12 + r];
    }
    out[3] = out[7] = out[11] = 0; out[15] = 1;
    return out;
  }
  // a matrix's mesh made wider, taller and longer (flames)
  const stretch = (M, x, y, z) => { for (let r = 0; r < 3; r++) { M[r] *= x; M[4 + r] *= y; M[8 + r] *= z; } return M; };
  // The one bag of options handed to the renderer (it reads them at once), and put: draw a mesh at M, in front of the camera
  // while `view` is set (the weapon in hand), otherwise in the world (a pickup). gloss 0..1, tint, glow: unlit, alpha < 1: see-through.
  const O = { tex: TEX, tint: WHITE, lit: null, gloss: 0, glow: false, alpha: 1 }, TN = [0, 0, 0];
  let view = false;
  function put(id, M, gloss, tint, glow, alpha) {
    O.gloss = gloss || 0; O.tint = tint || WHITE; O.glow = !!glow; O.alpha = alpha === undefined ? 1 : alpha;
    if (view) R.viewMesh(id, M, O); else R.mesh(id, M, O);
  }
  const shade = (c, b) => { TN[0] = c[0] * b; TN[1] = c[1] * b; TN[2] = c[2] * b; return TN; };      // a color made brighter or dimmer (kept until the next call)
  const BALL = R.addMesh(whiteC(K.ellipsoid(1, 1, 1, { around: 10, along: 6 })));                   // a ball of light, for glows

  // ================= the hands =================
  // Buck's gauntlets: thick rubbered work gloves, flared up the forearm, with gunmetal plates riveted on where a bug would bite (the
  // back of the hand, his badge in the middle of it; the thumb; the finger tips) and a leather strap with a brass buckle round the
  // wrist. Each hand is two meshes: the glove, which the tint colors (GREEN: the suction gloves, which the sandbox starts with; WORK:
  // plain work gloves; the fists go POISON), and its gear, the metal and leather that keep their own colors, with the sleeve.
  const SL = 0.26, lean = m => K.turn(m, 0, -SL, 0);          // the grip leans: its top is further forward
  const WORK = [0.95, 0.74, 0.5], GREEN = [0.28, 0.58, 0.28], TH = 1.12;      // TH: how much fatter a gloved finger is than a bare one
  // A plate on an egg-shaped part of the hand (middle C, half sizes S, the plate on its +z side): m is built flat, x and y across
  // the surface and z out of it (0 on it). Each corner is put on the egg under it and lifted along the egg's normal there, so the
  // plate bends round the hand.
  function onEgg(m, C, S) {
    const out = new Float32Array(m);
    for (let i = 0; i < m.length; i += 8) {
      const u = (m[i] - C[0]) / S[0], v = (m[i + 1] - C[1]) / S[1], w = Math.sqrt(max(0.04, 1 - u * u - v * v)), nx = u / S[0], ny = v / S[1], nz = w / S[2], h = m[i + 2] / hypot(nx, ny, nz);
      out[i] = m[i] + nx * h; out[i + 1] = m[i + 1] + ny * h; out[i + 2] = C[2] + S[2] * w + nz * h;
    }
    return K.smooth(out, 0.7);
  }
  // the flat pieces for onEgg: an eight-sided plate (middle x, y, half sizes w, h, t thick, sunk a little), rivets standing on a
  // surface z out, the badge (its face and a chrome rim) lying on it
  function plate(x, y, w, h, t) {
    const c = Math.min(w, h) * 0.34, o = [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]];
    return K.move(K.turn(K.extrude(o.map(q => [q[0], -q[1]]), t), 0, PI / 2, 0), x, y, t / 2 - 0.03);
  }
  const rivets = (list, z) => K.join(list.map(q => K.move(K.ellipsoid(0.08, 0.08, 0.065, { lo: true }), q[0], q[1], z)));
  const badgeFace = (x, y, z, r) => badgeC(K.uvFlat(K.move(K.ellipsoid(r, r, 0.03, { around: 16, along: 2 }), x, y, z), 'z'));
  const badgeRim = (x, y, z, r) => K.move(K.lathe([[r * 0.95, -0.03], [r * 1.16, 0.01], [r * 1.16, 0.045], [r, 0.07]], { axis: 'z', sides: 16, cap: false }), x, y, z);
  // a plate curved round a finger: a half pipe over the side of the path that faces `side`
  const shell = (path, r, side) => K.tube(path, r, { arc: [0.17, 0.83], up: side, sides: 8 });
  // a buckle's frame, lying flat (x across the strap, z along it, y out of it), and its prong
  const frame = K.join(K.move(K.box(0.1, 0.09, 0.62, 0.02), -0.27, 0, 0), K.move(K.box(0.1, 0.09, 0.62, 0.02), 0.27, 0, 0), K.move(K.box(0.64, 0.09, 0.1, 0.02), 0, 0, -0.26), K.move(K.box(0.64, 0.09, 0.1, 0.02), 0, 0, 0.26));
  const prong = K.move(K.box(0.07, 0.06, 0.5, 0.02), 0, 0.03, 0);
  const strap = (r, z0, z1) => leatherC(K.lathe([[r - 0.04, z0], [r, z0 + 0.04], [r, z1 - 0.04], [r - 0.04, z1]], { axis: 'z', sides: 14, cap: false }));

  // The right hand, closed round the grip (built round an upright grip, then leaned with it): three fingers round the front,
  // the thumb over the back and along the left side, the first finger on the trigger. The wrist is at WR, the forearm runs
  // from there down and back to the right, out of the picture. What the player sees most of is the heel of the hand behind the
  // grip (HC, HR): the plate and the badge go there.
  const FINGERS = [[0.5, 0.37], [-0.25, 0.36], [-1.0, 0.31]];                                       // the three round the front: height, thickness
  const finger = (y, r) => K.tube([[0.98, y + 0.05, 0.55], [0.96, y, -0.5], [0.6, y - 0.02, -1.25], [-0.25, y - 0.05, -1.38], [-0.85, y - 0.09, -0.95], [-0.97, y - 0.12, -0.2]], [1.08, 1.05, 1, 0.97, 0.92, 0.85].map(k => k * r * TH), { sides: 7, sub: 3 });
  const THUMB = [[0.75, 0.4, 0.95], [0.3, 1.05, 1.15], [-0.5, 1.25, 0.7], [-0.92, 1.3, -0.2], [-0.9, 1.28, -1.0]], INDEX = [[0.98, 1.39, 0.15], [0.95, 1.4, -0.9], [0.6, 1.38, -1.7], [0.12, 1.3, -2.0]];
  const HC = [0.35, -0.1, 1.05], HR = [0.93, 1.6, 0.64];
  const WR = [0.5, -0.86, 1.63], DIR = [0.42, -0.52, 0.74], arm = t => [WR[0] + DIR[0] * t, WR[1] + DIR[1] * t, WR[2] + DIR[2] * t];
  const fore = m => K.aim(m, WR, arm(-1));                    // a shape round the forearm: its z (a lathe's heights) lands at arm(z)
  const handMesh = gloveC(K.join(
    lean(K.join(FINGERS.map(f => finger(f[0], f[1])),
      K.tube(THUMB, [0.52, 0.47, 0.42, 0.38, 0.33].map(k => k * TH), { sides: 7, sub: 3 }),
      K.move(K.ellipsoid(0.55, 1.8, 1.0, { around: 10, along: 6 }), 1.05, 0.15, 0.45),              // the back of the hand
      K.move(K.ellipsoid(HR[0], HR[1], HR[2], { around: 12, along: 7 }), HC[0], HC[1], HC[2]))),     // its heel, behind the grip
    K.tube(INDEX, [0.4, 0.38, 0.35, 0.3].map(k => k * TH), { sides: 7, sub: 3 }),
    fore(K.lathe([[0.72, -0.75], [0.8, 0.2], [0.98, 1.2], [1.3, 2.5], [1.38, 3.1]], { axis: 'z', sides: 12, sub: 2, cap: false }))));     // the cuff, flaring
  const PX = HC[0] - 0.08, PY = HC[1] + 0.12, PW = 0.52, PH = 0.74, PT = 0.12, heel = m => lean(onEgg(m, HC, HR));            // the plate on the heel
  const NB = [-0.255, 0.716, 0.649], BC = arm(0.14).map((v, i) => v + NB[i] * 0.99);       // which way round the wrist the buckle sits (towards the eye), and where
  const buckle = m => K.aim(m, BC, [BC[0] - DIR[0], BC[1] - DIR[1], BC[2] - DIR[2]], NB);
  const gearMesh = K.join(
    heel(steelC(K.uvFlat(plate(PX, PY, PW, PH, PT), 'z'))),
    chrome(heel(rivets([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(s => [PX + s[0] * (PW - 0.17), PY + s[1] * (PH - 0.17)]), PT - 0.03))),
    heel(badgeFace(PX, PY + 0.04, PT - 0.02, 0.3)), chrome(heel(badgeRim(PX, PY + 0.04, PT - 0.03, 0.3))),
    steelC(lean(K.join(                                        // the thumb's two plates and a cap on each finger tip
      shell([[0.3, 1.05, 1.15], [-0.1, 1.17, 0.95], [-0.45, 1.24, 0.72]], [0.47, 0.445, 0.42].map(k => k * TH + 0.07), [-0.6, 1, 0.3]),
      shell([[-0.62, 1.27, 0.46], [-0.92, 1.3, -0.2], [-0.91, 1.29, -0.8]], [0.41, 0.38, 0.345].map(k => k * TH + 0.07), [-0.6, 1, 0.3]),
      FINGERS.map(f => shell([[-0.78, f[0] - 0.085, -1.08], [-0.95, f[0] - 0.11, -0.5], [-0.97, f[0] - 0.12, -0.2]], [0.95, 0.9, 0.85].map(k => k * f[1] * TH + 0.06), [-1, 0.25, 0.3]))))),
    steelC(shell([[0.98, 1.39, 0.0], [0.97, 1.4, -0.5], [0.93, 1.4, -0.95]], [0.4, 0.385, 0.375].map(k => k * TH + 0.06), [0.2, 1, 0.1])),      // the first finger's plate
    fore(strap(0.95, -0.12, 0.4)), brass(buckle(frame)), chrome(buckle(prong)));
  const HAND = R.addMesh(handMesh), ARM = R.addMesh(K.join(gearMesh, sleeveC(K.tube([arm(2.2), arm(10)], [1.06, 1.48], { sides: 12, caps: 0 }))));
  // An open LEFT hand: wrist at the origin, fingers up, palm ahead (-z) with a suction cup on it and on every finger tip, its back
  // (+z) plated like the right's, the forearm running from W2 along D2. It reaches up the wall when climbing, and two of them make
  // the gloves pickup.
  const FING = [[-0.92, 1.45, 0.26, -0.22], [-0.33, 1.95, 0.3, -0.08], [0.28, 2.15, 0.31, 0.03], [0.88, 1.9, 0.3, 0.2]];      // where each finger starts, its length, thickness, lean
  const PC = [0, 1.2, 0], PR = [1.22, 1.3, 0.46], W2 = [0, 0.3, 0], D2 = [-0.118, -0.912, 0.392], arm2 = t => [W2[0] + D2[0] * t, W2[1] + D2[1] * t, W2[2] + D2[2] * t];
  const fore2 = m => K.aim(m, W2, arm2(-1));
  const cup = (x, y, z, r) => cupC(K.uvFlat(K.move(K.lathe([[r, -0.14], [r * 0.4, 0.04]], { axis: 'z', sides: 8 }), x, y, z), 'z'));
  const fpath = f => [[f[0], 2.15, 0], [f[0] + f[3] * 0.5, 2.15 + f[1] * 0.55, -0.06], [f[0] + f[3], 2.15 + f[1], -0.32]];
  const fpt = (f, k) => { const q = fpath(f), a = k < 0.55 ? 0 : 1, t = a ? (k - 0.55) / 0.45 : k / 0.55; return [0, 1, 2].map(i => q[a][i] + (q[a + 1][i] - q[a][i]) * t); };      // a point k of the way along a finger
  const openHand = K.join(gloveC(K.join(
      K.move(K.ellipsoid(PR[0], PR[1], PR[2], { around: 10, along: 6 }), PC[0], PC[1], PC[2]),
      FING.map(f => K.tube(fpath(f), [1, 0.96, 0.82].map(k => k * f[2] * TH), { sides: 6, sub: 2 })),
      K.tube([[0.9, 0.7, 0.05], [1.7, 1.3, -0.1], [2.1, 2.05, -0.28]], [0.44, 0.37, 0.28].map(k => k * TH), { sides: 6, sub: 2 }),
      fore2(K.lathe([[0.8, -0.3], [0.84, 0.5], [1.02, 1.6], [1.32, 2.8], [1.4, 3.4]], { axis: 'z', sides: 12, sub: 2, cap: false })))),
    FING.map(f => cup(f[0] + f[3], 1.95 + f[1], -0.32 - f[2], 0.3)), cup(2.1, 1.9, -0.6, 0.3), cup(-0.5, 1.55, -0.5, 0.36), cup(0.5, 1.55, -0.5, 0.36), cup(0, 0.75, -0.5, 0.36));
  const OX = 0, OY = 1.02, OW = 0.62, OH = 0.6, palm = m => onEgg(m, PC, PR);
  const NB2 = [0.05, 0.389, 0.92], BC2 = arm2(0.4).map((v, i) => v + NB2[i] * 0.99), buckle2 = m => K.aim(m, BC2, [BC2[0] - D2[0], BC2[1] - D2[1], BC2[2] - D2[2]], NB2);
  const gear2 = K.join(
    palm(steelC(K.uvFlat(plate(OX, OY, OW, OH, PT), 'z'))),
    chrome(palm(rivets([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(s => [OX + s[0] * (OW - 0.17), OY + s[1] * (OH - 0.17)]), PT - 0.03))),
    palm(badgeFace(OX, OY, PT - 0.02, 0.3)), chrome(palm(badgeRim(OX, OY, PT - 0.03, 0.3))),
    steelC(K.warp(K.box(2.3, 0.36, 0.16, 0.06), q => { q[1] += 2.2; q[2] += 0.4 - 0.1 * q[0] * q[0]; }, 0.7)),                   // a bar across the knuckles,
    chrome(K.join(FING.map(f => K.move(K.ellipsoid(0.1, 0.1, 0.08, { lo: true }), f[0], 2.2, 0.48 - 0.1 * f[0] * f[0])))),        // a stud on each
    steelC(K.join(FING.map(f => K.join(                        // a plate down the back of each finger, a cap on its tip
      shell([fpt(f, 0.1), fpt(f, 0.4)], [1, 0.97].map(k => k * f[2] * TH + 0.06), [0, 0, 1]),
      shell([fpt(f, 0.62), fpt(f, 0.97)], [0.92, 0.84].map(k => k * f[2] * TH + 0.06), [0, 0.3, 1]))),
      shell([[1.35, 1.0, -0.02], [1.75, 1.35, -0.11], [2.02, 1.85, -0.24]], [0.4, 0.36, 0.31].map(k => k * TH + 0.06), [0.3, -0.2, 1]))),
    fore2(strap(0.95, 0.15, 0.66)), brass(buckle2(frame)), chrome(buckle2(prong)));
  const OPEN = R.addMesh(openHand);
  const ARM2 = R.addMesh(K.join(gear2, sleeveC(K.tube([arm2(2.6), arm2(10.5)], [1.06, 1.48], { sides: 12, caps: 0 }))));

  // ================= the weapons =================
  const GUNS = {}, G = { k: 0, fire: false, t: 0 };            // G: how much of the reload is left (1 just fired .. 0 ready), fire held, seconds
  const up = (m, y) => K.move(m, 0, y, 0);
  const gripOf = cell => cell(lean(K.scale(K.lathe([[0.5, -1.95], [0.66, -1.8], [0.6, -1.4], [0.57, 1.7]], { sides: 10 }), 1, 1, 1.5)));
  const guard = () => K.tube([[0, 1.7, -3.1], [0, 0.8, -2.95], [0, 0.45, -2.2], [0, 0.6, -1.3]], 0.1, { sides: 5, sub: 3 });
  const trigger = () => K.tube([[0, 1.75, -1.85], [0, 1.3, -2.05], [0, 1.0, -1.95]], [0.12, 0.1, 0.07], { sides: 5, sub: 2 });
  // Where gun space sits in front of the camera: x, y, z of the grip, yaw, pitch, roll, scale. Turned a little inwards and
  // leaning to the left, as a pistol sits in one hand. The same for every weapon, so the hand stays put when they are swapped.
  const POSE = [0.89, -0.81, -1.57, -0.2, 0.04, -0.2, 0.12];
  // the same turn, moved so that the point `tip` of gun space lands on the spot `to` in front of the camera
  function poseFor(tip, to, yaw, pitch, roll) {
    const M = at(new Float32Array(16), null, 0, 0, 0, yaw, pitch, roll, POSE[6]);
    return [to[0] - (M[0] * tip[0] + M[4] * tip[1] + M[8] * tip[2]), to[1] - (M[1] * tip[0] + M[5] * tip[1] + M[9] * tip[2]), to[2] - (M[2] * tip[0] + M[6] * tip[1] + M[10] * tip[2]), yaw, pitch, roll, POSE[6]];
  }

  {   // ---- blaster, the Zapper: a finned ray pistol. Chrome hull, red fins, a brass barrel with a coil of light round it.
    const AX = 2.55, CYAN = [0.45, 0.95, 1], helix = [];
    // A fin, standing on the hull: swept back, thin, lens-shaped across. Its two faces are shaded as if they leaned outwards
    // (every normal tipped towards the fin's edge): a flat upright face would be in the dark all the time, the light being overhead.
    const fin = K.loft([[-0.95, 0, 0, 0, 0.72], [0.4, 0.13, 0.46, 0.46, 1.06], [1.7, 0.14, 0.9, 0.9, 1.4], [2.25, 0.12, 0.96, 0.96, 1.41], [2.5, 0.1, 0.4, 0.4, 2.0], [2.95, 0, 0, 0, 2.43]], { around: 8, sub: 1 });
    for (let i = 0; i < fin.length; i += 8) { const y = fin[i + 4] + 0.9, l = hypot(fin[i + 3], y, fin[i + 5]); fin[i + 3] /= l; fin[i + 4] = y / l; fin[i + 5] /= l; }
    const side = K.turn(K.scale(fin, 0.8), 0, 0, PI / 2 - 0.25);
    for (let i = 0; i <= 40; i++) helix.push([cos(i / 10 * TAU) * 0.58, sin(i / 10 * TAU) * 0.58, -5.45 + i / 40 * 2.03]);
    const METAL = R.addMesh(K.join(
      chrome(up(K.lathe([[0.4, -3.0], [0.62, -2.6], [0.95, -1.6], [1.12, -0.4], [1.1, 0.6], [0.9, 1.5], [0.55, 2.15], [0.3, 2.35]], { axis: 'z', sides: 16, sub: 2 }), AX)),
      brass(K.join(up(K.lathe([[0.2, -6.95], [0.3, -6.85], [0.3, -5.75], [0.72, -5.7], [0.72, -5.58], [0.3, -5.53], [0.3, -3.3], [0.95, -3.25], [0.95, -3.1], [0.4, -3.05]], { axis: 'z', sides: 14 }), AX), guard())),
      enamel(up(K.join(fin, side, K.mirror(side)), AX)),
      black(trigger()), gripOf(gripC)));
    const LIGHT = R.addMesh(cyanC(up(K.join(K.tube(helix, 0.11, { sides: 5 }), K.move(K.ellipsoid(0.32, 0.32, 0.32, { around: 8, along: 5 }), 0, 0, -7.15), K.spike([0, 0, -7.3], [0, 0, -8.2], 0.1, 5),
      K.move(K.ellipsoid(0.36, 0.36, 0.24, { around: 12, along: 4 }), 0, 0, 2.42)), AX)));
    GUNS.blaster = { pose: POSE, mid: [0, 1.6, -2.4], size: 0.3, draw(M) {
      const f = max(G.fire ? 0.7 : 0, G.k), b = 0.8 + 0.7 * f + (G.fire ? 0.12 * sin(G.t * 55) : 0.06 * sin(G.t * 3));
      put(METAL, M, 0.9);
      put(LIGHT, M, 0, shade(WHITE, b), true);
      if (f > 0.2) {                                             // firing: the coil and the tip swell with light
        put(BALL, stretch(at(R.mat(), M, 0, AX, -4.43, 0, 0, 0, 1), 0.95, 0.95, 1.5), 0, CYAN, true, 0.3 * f);
        put(BALL, at(R.mat(), M, 0, AX, -7.2, 0, 0, 0, 0.75), 0, CYAN, true, 0.35 * f);
      }
    } };
  }

  {   // ---- scatter, the Salt Shaker: a cut-glass shaker with a chrome cap, strapped to a slide on a grip. It is pumped back and forth after every shot.
    const AX = 3.2, GLASSY = [0.85, 0.96, 1], flat8 = m => K.flat(K.turn(m, 0, 0, PI / 8)), tag = [];
    const strap = (z0, z1, r) => leatherC(up(K.turn(K.lathe([[r, z0], [r, z1]], { axis: 'z', sides: 8, cap: false }), 0, 0, PI / 8), AX));
    const hole = (x, y, z) => K.move(K.ellipsoid(0.085, 0.085, 0.03, { lo: true }), x, y, z);
    // the paper label, a rounded slip lying on the facet the player looks down on (the upper left one), between the straps
    for (let i = 0; i < 20; i++) { const c = cos(i / 20 * TAU), s = sin(i / 20 * TAU); tag.push([0.37 * Math.sign(c) * pow(abs(c), 0.4), 0.95 * Math.sign(s) * pow(abs(s), 0.4)]); }
    const FRAME = R.addMesh(K.join(black(K.join(K.move(K.box(0.56, 0.34, 5.6, 0.08), 0, 1.53, -0.3), trigger())), brass(guard()), gripOf(gripC)));
    const CAP = R.addMesh(K.join(
      chrome(up(K.lathe([[0, -3.8], [0.45, -3.72], [0.8, -3.45], [0.9, -3.05], [0.9, -2.5], [0.97, -2.45], [0.97, -2.25], [0.8, -2.2]], { axis: 'z', sides: 14, crease: 0.9 }), AX)),
      holeC(up(K.join([0, 1, 2, 3, 4, 5].map(i => hole(cos(i * TAU / 6) * 0.42, sin(i * TAU / 6) * 0.42, -3.745)), hole(0, 0, -3.82)), AX)),
      strap(-1.5, -1.1, 1.2), strap(1.25, 1.65, 1.36),
      // (under it a blank slip, which is what shows through the glass from the other side: the word would read backwards)
      up(K.turn(K.move(K.turn(K.join(tagC(K.panel(tag)), K.uv(K.panel(tag, { y: -0.015 }), 0.4925, 0.55, 0.4945, 0.7)), 0, -0.044, 0), 0, 1.165, 0.1), 0, 0, -PI / 4), AX),
      brass(K.join(K.move(K.box(0.5, 0.14, 0.52, 0.04), 0, AX + 1.16, -1.3), K.move(K.box(0.5, 0.14, 0.52, 0.04), 0, AX + 1.3, 1.45))),      // buckles
      black(K.move(K.box(0.9, 0.26, 3.6, 0.08), 0, AX - 1.33, 0.1))));                                                                   // the slide
    const SALT = R.addMesh(saltC(up(K.loft([[-1.7, 0.6, 0.1, 0.6], [-0.9, 0.98, 0.16, 0.98], [1.5, 1.1, 0.2, 1.1], [2.3, 1.13, 0.16, 1.13]], { around: 12 }), AX - 0.02)));
    const GLASS = R.addMesh(glassC(up(flat8(K.lathe([[0.8, -2.45], [1.0, -1.95], [1.18, -0.9], [1.3, 1.6], [1.32, 2.35], [1.15, 2.5]], { axis: 'z', sides: 8 })), AX)));
    GUNS.scatter = { pose: POSE, mid: [0, 2.2, -0.6], size: 0.36, draw(M) {
      const s = sin(G.k * PI) * 0.8, M2 = at(R.mat(), M, 0, 0, s, 0, 0, 0, 1);
      put(FRAME, M, 0.7);
      put(CAP, M2, 0.95);
      put(SALT, at(R.mat(), M2, 0, 0, -s * 0.35, 0, 0, 0, 1), 0);       // the salt is thrown forward as the shaker comes back
      put(GLASS, M2, 1, GLASSY, false, 0.3);
    } };
  }

  {   // ---- plasma, the Hot Sauce Launcher: a bottle of sauce on its side in a cradle, a brass nozzle on its mouth. The sauce sloshes.
    const AX = 3.2, BOTTLE = [0.86, 1, 0.93], HOT = [1, 0.5, 0.12];
    const band = z => chrome(up(K.lathe([[1.4, z], [1.44, z + 0.04], [1.44, z + 0.26], [1.4, z + 0.3]], { axis: 'z', sides: 16, cap: false }), AX));
    const FRAME = R.addMesh(K.join(
      // The label goes round the bottle: u runs from underneath up the right side and over, so the words are painted against u,
      // and the part in sight in the hand (the top and the left side) is round u = 0.63.
      K.uv(up(K.lathe([[1.375, -0.75], [1.375, 2.35]], { axis: 'z', sides: 16, cap: false }), AX), 0.004, 0.254, 0.496, 0.496),
      band(-1.08), band(2.4),
      brass(K.join(up(K.lathe([[0.5, -6.5], [0.82, -6.5], [0.86, -6.3], [0.55, -5.6], [0.66, -5.55], [0.66, -4.75], [0.5, -4.7]], { axis: 'z', sides: 14 }), AX), guard())),
      black(K.join(K.move(K.box(0.6, 0.36, 4.7, 0.1), 0, 1.6, 0.75), K.tube([[0, 1.6, -1.5], [0, 2.2, -3.0], [0, AX - 0.6, -3.7]], 0.13, { sides: 5, sub: 2 }),
        up(K.lathe([[0.58, -3.85], [0.58, -3.55]], { axis: 'z', sides: 12, cap: false }), AX), trigger())),
      gripOf(rubberC)));
    const SAUCE = R.addMesh(sauceC(K.loft([[-4.85, 0.38, 0.38, 0.38], [-2.9, 0.38, 0.38, 0.38], [-2.4, 0.5, 0.42, 0.5], [-1.6, 0.98, 0.46, 0.98], [-1.0, 1.22, 0.5, 1.22], [2.85, 1.22, 0.5, 1.22], [2.98, 1.1, 0.44, 1.1]], { around: 14, sub: 1 })));
    const GLASS = R.addMesh(whiteC(up(K.lathe([[0.5, -5.0], [0.56, -4.95], [0.56, -4.7], [0.47, -4.65], [0.47, -2.9], [0.62, -2.45], [1.1, -1.65], [1.35, -1.05], [1.35, 2.9], [1.22, 3.08]], { axis: 'z', sides: 16, crease: 0.8 }), AX)));
    GUNS.plasma = { pose: POSE, mid: [0, 2.4, -1.6], size: 0.34, draw(M) {
      put(FRAME, M, 0.7);
      // the sauce rolls about the bottle's own line, so its flat top tips from side to side: gently all the time, wildly after a shot
      put(SAUCE, at(R.mat(), M, 0, AX, 0, 0, 0, 0.12 * sin(G.t * 2.3) + 0.6 * G.k * sin(G.t * 17), 1), 0.5);
      put(BALL, stretch(at(R.mat(), M, 0, AX, -6.4, 0, 0, 0, 1), 0.48, 0.48, 0.1), 0, shade(HOT, 0.45 + 0.55 * G.k), true);      // the pilot light in the nozzle
      put(GLASS, M, 1, BOTTLE, false, 0.25);
    } };
  }

  {   // ---- spray, the Bug Spray: an aerosol can in a clip-on handle. A lever from the trigger presses the button.
    const ZC = -3.0, can = m => K.move(m, 0, 0, ZC);
    const CAN = R.addMesh(can(K.join(
      // The label goes round the can: u runs from the back (the side the player sees) round by the right, so the words are
      // painted along u, twice round; the part in sight, left of the fingers, is round u = 0.85.
      K.uv(K.lathe([[1.15, -2.7], [1.15, 1.7]], { sides: 18, cap: false }), 0.504, 0.254, 0.996, 0.496),
      chrome(K.join(K.lathe([[0, -2.76], [1.0, -2.8], [1.17, -2.76], [1.17, -2.68]], { sides: 18 }), K.lathe([[1.17, 1.68], [1.17, 1.78], [1.05, 1.92], [0.7, 2.2], [0.52, 2.26], [0.52, 2.4], [0.3, 2.42]], { sides: 18, crease: 0.9 }))))));
    const PLASTIC = R.addMesh(K.join(
      orangeC(K.join(can(K.lathe([[0.6, 2.14], [0.7, 2.2], [0.7, 2.42], [0.6, 2.46]], { sides: 12, cap: false })),                      // the collar clipped on the can's rim
        K.tube([[0, 2.32, ZC + 0.66], [0, 2.5, -1.3], [0, 1.85, -0.35]], [0.26, 0.3, 0.38], { sides: 6, oval: 0.7, sub: 2 }),          // its arm back to the grip
        K.tube([[0, 2.7, -1.25], [0, 3.14, ZC + 0.5], [0, 3.06, ZC - 0.25]], [0.2, 0.18, 0.15], { sides: 6, oval: 0.5, sub: 2 }),      // the lever over the button
        K.tube([[0, 2.0, -1.2], [0, 1.2, -1.6], [0, 0.45, -1.5]], [0.17, 0.15, 0.1], { sides: 5, oval: 0.6, sub: 2 }))),               // the trigger
      gripOf(orangeC),
      whiteC(can(K.lathe([[0.3, 2.4], [0.3, 2.86], [0.24, 2.93]], { sides: 10 }))),
      holeC(can(K.move(K.ellipsoid(0.09, 0.09, 0.05, { lo: true }), 0, 2.68, -0.3)))));
    // a can is held up nearer the eye than a pistol, and it is short: otherwise little of it would show
    GUNS.spray = { pose: [0.83, -0.73, -1.5, -0.2, 0.04, -0.2, POSE[6]], mid: [0, 0.3, -2.2], size: 0.4, shake: 1, draw(M) {
      put(CAN, M, 0.6);
      put(PLASTIC, M, 0.3);
    } };
  }

  {   // ---- cutter, the Plasma Cutter: a gas torch. A striped tank on its back, two brass pipes to a nozzle, a flame that flares while it cuts.
    const AX = 2.3, TIP = -8.6, TY = AX + 1.3, CORE = [1, 0.97, 0.8], FLARE = [1, 0.6, 0.2];
    const BODY = R.addMesh(K.join(
      black(K.join(up(K.loft([[-2.6, 0.5, 0.45, 0.5], [-1.5, 0.62, 0.55, 0.6], [1.2, 0.62, 0.55, 0.6], [1.9, 0.4, 0.4, 0.45]], { around: 10, square: 3 }), AX), trigger(),
        K.tube([[0, TY, -0.9], [0, TY - 0.3, -1.7], [0, AX + 0.3, -2.3]], 0.16, { sides: 5, sub: 3 }))),                                // the hose from the tank
      brass(K.join(K.tube([[0, AX + 0.27, -2.4], [0, AX + 0.27, -7.3]], 0.14, { sides: 6 }), K.tube([[0, AX - 0.27, -2.4], [0, AX - 0.27, -7.3]], 0.14, { sides: 6 }),
        up(K.lathe([[0.2, TIP], [0.28, TIP + 0.05], [0.46, -7.75], [0.62, -7.7], [0.62, -7.2], [0.3, -7.1]], { axis: 'z', sides: 10 }), AX))),
      chrome(K.join(up(K.lathe([[0, -0.7], [0.55, -0.6], [0.78, -0.3], [0.78, -0.2]], { axis: 'z', sides: 12, crease: 0.9, cap: false }), TY),
        up(K.lathe([[0.78, 2.0], [0.78, 2.1], [0.6, 2.3]], { axis: 'z', sides: 12, cap: false }), TY))),                                // the tank's two ends
      hazardC(up(K.lathe([[0.76, -0.2], [0.76, 2.0]], { axis: 'z', sides: 12, cap: false }), TY)),
      dialC(K.uvFlat(K.move(K.ellipsoid(0.55, 0.55, 0.06, { around: 12, along: 2 }), 0, TY, 2.32), 'z')),
      gripOf(rubberC)));
    const FLAME = R.addMesh(flameC(K.cone(0.2, 1, { sides: 8 })));
    // the cutter's own code (js/carve.js) draws its beam from 0.75, -0.58, -2.6 in front of the camera: the nozzle ends just short of that
    GUNS.cutter = { pose: poseFor([0, AX, TIP - 0.4], [0.75, -0.58, -2.6], -0.1, 0.02, -0.2), mid: [0, 2.2, -3.4], size: 0.3, draw(M) {
      const f = G.fire ? 1 : 0, fl = 0.8 + 0.2 * sin(G.t * 47) * sin(G.t * 31 + 1), w = f ? 2.2 : 1.4;
      put(BODY, M, 0.8);
      // the flame, its white-hot root and the glow round them: small while it idles, roaring while it cuts
      put(FLAME, stretch(at(R.mat(), M, 0, AX, TIP + 0.1, 0, 0, G.t * 7, 1), w, w, (f ? 3 : 1.8) * fl), 0, WHITE, true);
      put(BALL, at(R.mat(), M, 0, AX, TIP - 0.2, 0, 0, 0, (f ? 0.7 : 0.4) * fl), 0, CORE, true);
      put(BALL, at(R.mat(), M, 0, AX, TIP - 0.3, 0, 0, 0, (f ? 1.7 : 0.85) * fl), 0, FLARE, true, f ? 0.45 : 0.3);
    } };
  }

  {   // ---- rifle, the Pin Rifle: a long chrome barrel on a walnut stock, a brass scope on top, and for a magazine a tomato pincushion
    // stuck full of pins on its left side. The bolt, on the left too, is worked back and forth after each shot, and a pin goes in.
    const AX = 2.5, SY = AX + 1.3, TOMATO = [0.86, 0.12, 0.08], LEAF = [0.22, 0.5, 0.16], LENS = [0.55, 0.8, 0.95], TC = [-1.32, AX + 0.05, -1.7];
    const HEADS = [[0.95, 0.85, 0.2], [0.95, 0.95, 0.92], [0.2, 0.45, 0.95], [0.95, 0.85, 0.2], [0.25, 0.75, 0.3], [0.95, 0.95, 0.92]];
    const WOOD = R.addMesh(K.join(
      woodC(K.loft([[-8.6, 0, 0, 0, AX - 0.65], [-8.2, 0.42, 0.25, 0.35, AX - 0.68], [-3.0, 0.58, 0.32, 0.5, AX - 0.72], [-2.4, 0.6, 0.35, 0.55, AX - 0.7]], { around: 10, square: 3 })),    // the forestock
      woodC(K.loft([[0.7, 0.5, 0.55, 0.7, AX - 0.35], [3.5, 0.56, 0.5, 1.05, AX - 0.7], [7.6, 0.62, 0.55, 1.55, AX - 1.05]], { around: 10, square: 3 })),                         // the butt
      gripOf(woodC)));
    const METAL = R.addMesh(K.join(
      chrome(K.join(up(K.lathe([[0.28, -12.6], [0.3, -12.5], [0.3, -3.0]], { axis: 'z', sides: 12, cap: false }), AX),                                                         // the barrel
        K.loft([[-3.3, 0.5, 0.5, 0.5, AX], [-3.0, 0.56, 0.58, 0.58, AX], [1.3, 0.56, 0.58, 0.58, AX], [1.6, 0.45, 0.45, 0.45, AX]], { around: 12, square: 3 }))),                 // the action
      brass(K.join(up(K.lathe([[0.18, -13.1], [0.38, -13.0], [0.38, -12.45], [0.28, -12.4]], { axis: 'z', sides: 12 }), AX), guard(),                                        // the muzzle
        up(K.lathe([[0.5, -5.6], [0.64, -5.5], [0.64, -4.6], [0.4, -3.9], [0.4, 0.3], [0.52, 0.8], [0.55, 1.75], [0.45, 1.85]], { axis: 'z', sides: 14, crease: 0.9 }), SY))),        // the scope
      black(K.join(trigger(), K.loft([[7.55, 0.64, 0.58, 1.6, AX - 1.07], [8.0, 0.62, 0.55, 1.55, AX - 1.08]], { around: 10, square: 3 }),       // the butt's rubber pad
        up(K.lathe([[0.47, -2.9], [0.47, -2.4]], { axis: 'z', sides: 12, cap: false }), SY), up(K.lathe([[0.47, -0.4], [0.47, 0.1]], { axis: 'z', sides: 12, cap: false }), SY),  // the scope's rings
        K.move(K.box(0.3, 0.75, 0.45, 0.05), 0, AX + 0.75, -2.65), K.move(K.box(0.3, 0.75, 0.45, 0.05), 0, AX + 0.75, -0.15),
        K.move(K.box(0.4, 0.25, 0.9, 0.05), -0.62, AX, -1.7)))));                                                                                                          // the cushion's bracket
    const BOLT = R.addMesh(chrome(K.join(K.tube([[-0.5, AX + 0.15, 0.9], [-1.05, AX + 0.05, 0.95], [-1.25, AX - 0.3, 1.0]], 0.09, { sides: 6, sub: 2 }), K.move(K.ellipsoid(0.24, 0.24, 0.24, { lo: true }), -1.28, AX - 0.42, 1.0))));
    const GLASS = R.addMesh(whiteC(K.join(K.move(K.ellipsoid(0.6, 0.6, 0.05, { around: 12, along: 3 }), 0, SY, -5.52), K.move(K.ellipsoid(0.5, 0.5, 0.05, { around: 12, along: 3 }), 0, SY, 1.8))));
    // the tomato: a fat round cushion with eight soft lobes, standing with its top (and its green leaves) out to the left
    const side = m => K.move(K.turn(m, 0, 0, -PI / 2), TC[0], TC[1], TC[2]);
    const CUSHION = R.addMesh(whiteC(side(K.warp(K.ellipsoid(1.0, 0.78, 1.0, { around: 16, along: 8 }), q => { const a = Math.atan2(q[2], q[0]), s = 1 - 0.07 * abs(sin(a * 4)) * (1 - abs(q[1]) / 0.78); q[0] *= s; q[2] *= s; }, 0.7))));
    const star = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 0.16 : 0.62; star.push([cos(a) * r, sin(a) * r]); }
    const LEAVES = R.addMesh(whiteC(side(K.join(K.move(K.extrude(star, 0.06), 0, 0.74, 0), K.tube([[0, 0.76, 0], [0.05, 1.02, 0.04]], 0.07, { sides: 5 })))));
    // its pins: where each goes in (a way out from the cushion's middle, in the cushion's own upright space) and how far it sticks out
    const PIN_AT = [[0.15, 0.95, 0.25, 1.0], [0.7, 0.5, -0.5, 0.9], [-0.5, 0.75, 0.45, 1.0], [-0.2, 0.55, -0.8, 0.85], [0.85, 0.3, 0.45, 0.8], [-0.85, 0.35, -0.3, 0.9]].map(q => {
      const l = hypot(q[0], q[1], q[2]), d = [q[0] / l, q[1] / l, q[2] / l], s = [d[0], d[1] * 0.78, d[2]];
      // upright space turned to the side as the cushion is: (x, y, z) -> (-y, x, z)
      const o = (a, k) => [TC[0] - a[1] * k, TC[1] + a[0] * k, TC[2] + a[2] * k];
      return { from: o(s, 0.85), to: o(d, 0.85 + q[3] * 0.5 + 0.35) };
    });
    const SHAFTS = PIN_AT.map(q => R.addMesh(chrome(K.tube([q.from, q.to], 0.035, { sides: 4 }))));
    GUNS.rifle = { pose: POSE, mid: [0, 2.3, -2.6], size: 0.24, draw(M) {
      const k = G.k, b = k > 0.2 && k < 0.85 ? sin((0.85 - k) / 0.65 * PI) : 0;      // the bolt: back and forward again in the middle of the reload
      put(WOOD, M, 0.35);
      put(METAL, M, 0.9);
      put(BOLT, at(R.mat(), M, 0, 0, b * 1.3, 0, 0, 0, 1), 0.95);
      put(GLASS, M, 1, LENS, false, 0.55);
      put(CUSHION, M, 0.12, TOMATO);
      put(LEAVES, M, 0.1, LEAF);
      for (let i = 0; i < PIN_AT.length; i++) {
        if (i === 0 && k > 0.3) continue;                        // the first pin has gone into the breech; another takes its place as the bolt closes
        const q = PIN_AT[i];
        put(SHAFTS[i], M, 0.9);
        put(BALL, at(R.mat(), M, q.to[0], q.to[1], q.to[2], 0, 0, 0, 0.13), 0.6, HEADS[i]);
      }
    } };
  }

  {   // ---- cap, the Bottle Caps (js/lure.js): no gun, one crimped steel cap held up ready to flick. Thrown, the next comes up (G.k).
    const CAPV = R.addMesh(chrome(K.move(K.turn(K.lathe([[0, -0.2], [0.85, -0.2], [0.95, -0.05], [1.02, 0.35]], { axis: 'z', sides: 16 }), -0.5, 0.3, 0), 0, 2.7, -2.2)));
    GUNS.cap = { pose: POSE, mid: [0, 2.7, -2.2], size: 0.8, draw(M) { if (G.k < 0.5) put(CAPV, M, 0.9, [0.9, 0.78, 0.4]); } };
  }
  {   // ---- rocket, the Bottle Rocket Launcher: a length of cardboard tube with a spiral seam, two bands of duct tape, a wooden
      // fore-grip, a bent paper clip for a sight. A bottle rocket sits in it: its red nose shows at the mouth and its stick
      // sticks out of the back. Fired, both are gone until the next one is in (G.k: the reload).
    const AX = 2.95, R1 = 1.15, R0 = 1.0, Z0 = -6.5, Z1 = 3.2, KRAFT = [0.8, 0.62, 0.42], SEAM = [0.5, 0.36, 0.22], TAPE = [0.6, 0.62, 0.66], WOODT = [0.75, 0.55, 0.32];
    const at3 = m => up(m, AX), helix = [];
    for (let i = 0; i <= 60; i++) { const a = i / 60 * 3.2 * TAU; helix.push([cos(a) * (R1 + 0.01), sin(a) * (R1 + 0.01), Z1 - i / 60 * (Z1 - Z0)]); }
    const TUBE = R.addMesh(whiteC(at3(K.join(
      K.lathe([[R1, Z0], [R1, Z1]], { axis: 'z', sides: 18, cap: false }),
      K.lathe([[R0, Z0], [R0, Z1]], { axis: 'z', sides: 18, cap: false, flip: true }),
      K.lathe([[R0, Z0 - 0.001], [R1, Z0]], { axis: 'z', sides: 18, cap: false }), K.lathe([[R1, Z1], [R0, Z1 + 0.001]], { axis: 'z', sides: 18, cap: false })))));
    const SEAMS = R.addMesh(whiteC(at3(K.tube(helix, 0.035, { sides: 4, caps: 0 }))));
    const TAPES = R.addMesh(whiteC(at3(K.join(K.lathe([[R1 + 0.04, -5.7], [R1 + 0.04, -4.7]], { axis: 'z', sides: 18, cap: false }), K.lathe([[R1 + 0.04, 1.2], [R1 + 0.04, 2.2]], { axis: 'z', sides: 18, cap: false })))));
    const STOCK = R.addMesh(K.join(
      black(K.move(K.box(0.7, 0.75, 3.0, 0.12), 0, AX - R1 - 0.3, -0.4)),                                   // the bracket that holds the tube on the grip
      woodC(K.tube([[0, AX - R1 + 0.1, -3.7], [0, AX - R1 - 1.3, -3.55], [0, AX - R1 - 2.4, -3.35]], [0.42, 0.45, 0.4], { sides: 8, sub: 2 })),   // the fore-grip
      chrome(K.tube([[0, AX + R1, -5.3], [0, AX + R1 + 0.6, -5.3], [0, AX + R1 + 0.6, -4.7], [0, AX + R1, -4.7]], 0.05, { sides: 4, sub: 2 })),   // the paper-clip sight
      guard(), black(trigger()), gripOf(gripC)));
    const NOSE = R.addMesh(K.join(enamel(at3(K.lathe([[0.78, -5.9], [0.78, -6.6], [0.6, -7.2], [0, -7.95]], { axis: 'z', sides: 12 }))),
      brass(at3(K.lathe([[0.8, -6.15], [0.8, -6.45]], { axis: 'z', sides: 12, cap: false })))));
    const STICK = R.addMesh(woodC(K.tube([[0.45, AX + 0.35, 1.5], [0.48, AX + 0.4, 5.6]], 0.13, { sides: 5 })));
    GUNS.rocket = { pose: POSE, mid: [0, AX, -1.6], size: 0.26, draw(M) {
      put(TUBE, M, 0.05, KRAFT);
      put(SEAMS, M, 0, SEAM);
      put(TAPES, M, 0.55, TAPE);
      put(STOCK, M, 0.5);
      if (G.k < 0.3) { put(NOSE, M, 0.7); put(STICK, M, 0.15, WOODT); }       // (a rocket in it)
    } };
  }

  // ================= in the hand =================
  let aid = params.get('wi');          // the test aid: null once it has been used
  function inHand(ctx) {
    if (aid !== null) { const i = p.weapons.indexOf(aid) < 0 ? +aid : p.weapons.indexOf(aid); if (p.weapons[i]) p.wi = i; aid = null; }
    const g = GUNS[ctx.key], q = g.pose, t = ctx.t, sw = ctx.sway, kick = ctx.kick, sh = g.shake && ctx.firing ? 1 : 0;
    view = true; O.lit = ctx.lit;
    G.k = sat(kick / (ctx.weapon.cd < 0.1 ? 0.05 : 0.25)); G.fire = ctx.firing; G.t = t;
    // it sways with the steps and with breathing, jumps back and up when it fires, and (the spray can) rattles while it sprays
    const M = at(R.mat(), null, q[0] + sw + 0.006 * sin(t * 1.3) + sh * 0.004 * sin(t * 71), q[1] + abs(sw) + 0.008 * sin(t * 1.9 + 1) + kick * 0.12 + sh * 0.004 * sin(t * 93 + 2), q[2] + kick,
      q[3] + sw * 0.6, q[4] + kick * 0.45 + 0.008 * sin(t * 1.1), q[5] + sw * 1.2 + sh * 0.015 * sin(t * 57), q[6]);
    g.draw(M);
    put(HAND, M, 0.3, ctx.gloves ? GREEN : WORK);
    put(ARM, M, 0.15);
    if (ctx.cling) {                                             // climbing: the other hand reaches up the wall, moving with the climb
      const M2 = at(R.mat(), null, -0.74, -0.7 + 0.14 * sin(p.bob), -1.38, 0.25, -0.3, 0.15, POSE[6]);
      put(OPEN, M2, 0.3, ctx.gloves ? GREEN : WORK);
      put(ARM2, M2, 0.15);
    }
  }
  for (const key in GUNS) VIEWMODELS[key] = { draw: inHand };

  // ================= bare hands =================
  // Two fists (js/hands.js punches with them). The right is the hand that holds every weapon, closed on nothing (the grip's place
  // filled with glove), with its gear, the left its mirror image. At rest they are up either side of the view, knuckles ahead; a punch
  // (Hands.punch: which side, seconds since) drives one forward and in, and brings it back. Poisoned, they are wet and green.
  {
    const fist = K.join(handMesh, gripOf(gloveC)), FIST = [R.addMesh(K.mirror(fist)), R.addMesh(fist)], GEAR = [R.addMesh(K.mirror(gearMesh)), R.addMesh(gearMesh)];
    // The sleeve is drawn on its own, stretched from inside the cuff back to where the shoulder is (off the bottom of the view), so
    // a punch reaches out from the shoulder instead of the whole arm sliding forward. A tube along +z from 0 to 1.
    // (the left fist is the right one mirrored, x flipped, so its wrist and shoulder ends are too: W0[0], W1[0] the right's, LW0/LW1 the left's)
    const TUBE = R.addMesh(sleeveC(K.tube([[0, 0, 0], [0, 0, 1]], [1.06, 1.48], { sides: 12, caps: 0 }))), W0 = arm(2.2), W1 = arm(10), LW0 = [-W0[0], W0[1], W0[2]], LW1 = [-W1[0], W1[1], W1[2]];
    const pt = (M, v, out) => { for (let r = 0; r < 3; r++) out[r] = M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r]; return out; };
    const A = [0, 0, 0], B = [0, 0, 0];
    function sleeve(M, Mrest, s, side) {
      pt(M, side < 0 ? LW0 : W0, A); pt(Mrest, side < 0 ? LW1 : W1, B);
      const zx = B[0] - A[0], zy = B[1] - A[1], zz = B[2] - A[2], l = hypot(zx, zy, zz) || 1;
      let xx = -zz, xz = zx; const xl = hypot(xx, xz) || 1; xx /= xl; xz /= xl;           // across: level, square to the sleeve
      const yx = zy * xz / l, yy = (zz * xx - zx * xz) / l, yz = -zy * xx / l;              // and the third way, square to both (along x by y is along the sleeve)
      const T = R.mat(); T[0] = xx * s; T[1] = 0; T[2] = xz * s; T[4] = yx * s; T[5] = yy * s; T[6] = yz * s; T[8] = zx; T[9] = zy; T[10] = zz; T[12] = A[0]; T[13] = A[1]; T[14] = A[2];
      T[3] = T[7] = T[11] = 0; T[15] = 1;
      put(TUBE, T, 0.35);
    }
    // at rest: x, y, z of the right fist's grip, yaw (outwards, so the back of the hand shows), pitch, roll, scale; the left is its mirror image
    const REST = [0.47, -0.6, -1.25, 0.32, 0.12, -0.42, 0.105], POISON = [0.55, 1, 0.25];
    // A leg pulled off a body (Hands.leg, js/hands.js), held in the right fist along the grip's line, cartoon-chunky: a stub below
    // the fist, the thick upper part through it, a knobbly joint, the shin with five spines bending forward, a thin foot and a
    // two-hooked claw. A roach's; others are drawn longer or shorter (Hands.leg.k) and tinted their shell's color. Swung, it chops
    // forward and down.
    const LEG = R.addMesh(whiteC(lean(K.join(
      K.tube([[0, -2.7, 0.1], [0, 0, 0], [0, 3.3, -0.15]], [0.75, 0.9, 0.78], { sides: 12, caps: 2 }),
      K.move(K.ellipsoid(1.0, 0.8, 1.0, { around: 12, along: 7 }), 0, 3.4, -0.15),
      K.tube([[0, 3.5, -0.15], [0, 5.2, -0.6], [0, 6.9, -1.05]], [0.7, 0.62, 0.52], { sides: 10, caps: 2 }),
      K.spike([0, 4.3, 0.3], [0, 5.0, 1.35], 0.26), K.spike([0, 5.2, 0.05], [0, 5.9, 1.05], 0.24),
      K.spike([0, 6.0, -0.25], [0, 6.6, 0.65], 0.22), K.spike([0.45, 4.8, -0.35], [1.4, 5.4, -0.25], 0.22), K.spike([-0.45, 5.6, -0.6], [-1.3, 6.2, -0.55], 0.2),
      K.move(K.ellipsoid(0.62, 0.55, 0.62, { around: 10, along: 6 }), 0, 7.0, -1.05),
      K.tube([[0, 7.1, -1.05], [0, 8.2, -1.2], [0, 9.1, -0.85]], [0.44, 0.32, 0.2], { sides: 8, caps: 2 }),
      K.spike([0, 9.0, -0.85], [0, 9.6, 0.05], 0.18), K.spike([0, 9.0, -0.85], [0, 9.6, -1.6], 0.16)))));
    VIEWMODELS.hands = { draw(ctx) {
      const t = ctx.t, sw = ctx.sway, P = window.Hands || {}, pu = P.punch || { side: 1, t: 9 }, pz = P.poison > 0, q = REST, lg = P.leg;
      view = true; O.lit = ctx.lit; G.k = 0; G.fire = false; G.t = t;
      // how far out the punching fist is: there in 0.07 s, back over 0.2. It drives forward, in and down, knuckles first.
      // With a leg: there in 0.09 s, back over 0.3, a chop (the fist held up and tipped back, swinging forward and down).
      const out = lg ? (pu.t < 0.09 ? step(0, 0.09, pu.t) : 1 - step(0.09, 0.39, pu.t)) : pu.t < 0.07 ? step(0, 0.07, pu.t) : 1 - step(0.07, 0.27, pu.t);
      for (const side of [-1, 1]) {
        const e = side === pu.side ? out : 0, i = side > 0 ? 1 : 0, L2 = lg && side > 0;
        const M = L2 ? at(R.mat(), null, q[0] - 0.12 * e + sw * 0.8 + 0.006 * sin(t * 1.3 + side), q[1] + 0.08 + abs(sw) - 0.1 * e + 0.008 * sin(t * 1.9 + side), q[2] - 0.3 * e,
          q[3] - 0.15 * e, q[4] + 0.3 - 1.5 * e, q[5], q[6])
          : at(R.mat(), null, side * (q[0] - 0.3 * e) + sw * 0.8 + 0.006 * sin(t * 1.3 + side), q[1] + abs(sw) + 0.03 * e + 0.008 * sin(t * 1.9 + side), q[2] - 0.5 * e,
          side * (q[3] - 0.25 * e), q[4] - 0.5 * e, side * q[5], q[6]);
        if (L2) { const w = 0.8 + 0.2 * lg.k; put(LEG, stretch(at(R.mat(), M, 0, 0, 0, 0, 0, 0, 1), w, lg.k, w), 0.45, shade(lg.col, 1.7)); }
        put(FIST[i], M, pz ? 0.9 : 0.3, pz ? shade(POISON, 0.85 + 0.15 * sin(t * 5)) : ctx.gloves ? GREEN : WORK);
        put(GEAR[i], M, 0.15);
        sleeve(M, e ? at(R.mat(), null, side * q[0], q[1], q[2], side * q[3], q[4], side * q[5], q[6]) : M, q[6], side);
        if (pz) for (let d = 0; d < 2; d++) {             // poison drips off the knuckles
          const f = fr(t * 1.6 + d * 0.5 + i * 0.3), x = M[12] - M[8] * 1.2 + side * 0.02 * d, y = M[13] - M[9] * 1.2 - 0.06 - 0.3 * f * f, z = M[14] - M[10] * 1.2;
          put(BALL, at(R.mat(), null, x, y, z, 0, 0, 0, 0.012 * (1 - 0.5 * f)), 0, POISON, true);
        }
      }
    } };
  }

  // ================= pickups =================
  // The halo: twenty discs of light one inside the other, each nearly clear, so that they add up to a soft glow that is
  // brightest in the middle (the renderer has one alpha for a whole mesh, so the fading has to be built), and four thin rays.
  const HALO = (() => {
    const v = [], pt = (x, y) => v.push(x, y, 0, 0, 0, 1, 0.0625, 0.8125);
    for (let k = 1; k <= 20; k++) for (let i = 0; i < 24; i++) { const r = pow(k / 20, 1.5), a = (i + k / 2) / 24 * TAU, b = (i + 1 + k / 2) / 24 * TAU; pt(0, 0); pt(cos(a) * r, sin(a) * r); pt(cos(b) * r, sin(b) * r); }
    for (const [l, w] of [[1.6, 0.04], [1.0, 0.08]]) { pt(-l, 0); pt(0, -w); pt(l, 0); pt(-l, 0); pt(l, 0); pt(0, w); pt(0, -l); pt(w, 0); pt(0, l); pt(0, -l); pt(0, l); pt(-w, 0); }
    return R.addMesh(v);
  })();
  const LT = [0, 0, 0];
  // pickup(kind, size, own, draw): size is the halo's radius in cm, own the light the thing gives itself (0: only the room's
  // light and the flashlight show it), draw(x, y, z, spin) puts its meshes. Off screen nothing is drawn; far away only the halo.
  function pickup(kind, size, own, draw) {
    PICKMODELS[kind] = { draw(k, y, spin) {
      const x = k.x, z = k.z, cam = R.cam, E = cam.E, dx = x - E[0], dy = y - E[1], dz = z - E[2], d = hypot(dx, dy, dz) || 1, b = 2.2 / d;
      // the halo faces the camera from just behind the thing, and grows with distance so that it shows across a dark room
      const halo = size * (k.scale || 1) * (1 + d / 250);      // (k.scale: the Deathmatch's small heart, js/deathmatch.js)
      if (!R.visible(x, y, z, halo * 1.7) && !R.casts(x, y, z, 5)) return;
      const l = R.lightAt(x, y, z);
      view = false; O.lit = LT;
      for (let i = 0; i < 3; i++) LT[i] = max(l[i] * 0.8 + 0.12, own);
      put(HALO, M4.basis(R.mat(), x + dx * b, y + dy * b, z + dz * b, cam.R, cam.U, cam.F, halo * (1 + 0.06 * sin(spin * 1.6))), 0, PICK_COLOR[kind] || WHITE, true, 0.035);
      if (d < 300) draw(x, y, z, spin, k.scale || 1);
    } };
  }
  // a weapon lying about: the same meshes as in the hand, smaller, nose up, turning
  for (const key in GUNS) {
    const g = GUNS[key], c = g.mid;
    pickup(key, 4.5, 0, (x, y, z, spin) => {
      G.k = 0; G.fire = false; G.t = spin;
      g.draw(at(R.mat(), at(R.mat(), null, x, y, z, spin, 0.35, 0, g.size), -c[0], -c[1], -c[2], 0, 0, 0, 1));
    });
  }
  {   // ---- gloves: a pair of the suction gauntlets, palms and cups to the front (each cuff's mouth dark inside)
    const pair = m => K.join(K.move(K.turn(m, -0.6, 0, -0.2), -1.3, -0.9, 0), K.move(K.turn(K.mirror(m), 0.6, 0, 0.2), 1.3, -0.9, 0));
    const PAIR = R.addMesh(pair(openHand)), GEARS = R.addMesh(pair(K.join(gear2, holeC(fore2(K.lathe([[1.36, 3.0], [0, 3.02]], { axis: 'z', sides: 12 }))))));
    pickup('gloves', 4.5, 0, (x, y, z, spin) => { const M = at(R.mat(), null, x, y, z, spin, 0.1, 0, 0.5); put(PAIR, M, 0.3, GREEN); put(GEARS, M, 0.2); });
  }
  {   // ---- grapple: a three-pronged hook standing in a coil of line
    const prong = K.tube([[0, 1.45, 0], [0.5, 1.9, 0], [1.1, 1.65, 0], [1.35, 0.95, 0]], [0.15, 0.14, 0.12, 0], { sides: 6, sub: 3, caps: [2, 0] }), eye = [], line = [];
    for (let i = 0; i <= 12; i++) eye.push([cos(i / 12 * TAU) * 0.24, -0.95 + sin(i / 12 * TAU) * 0.24, 0]);
    for (let i = 0; i < 12; i++) {                               // the coil: four turns, in short pieces so that the strands of the rope repeat
      const pts = [];
      for (let j = 0; j <= 6; j++) { const a = (i + j / 6) / 3 * TAU, r = 1.3 + 0.07 * sin(a * 2.3); pts.push([cos(a) * r, -1.25 + (i + j / 6) / 16 + 0.05 * sin(a * 1.7), sin(a) * r]); }
      line.push(K.tube(pts, 0.14, { sides: 5, caps: 0 }));
    }
    const HOOK = R.addMesh(chrome(K.join(K.tube([[0, -0.7, 0], [0, 1.5, 0]], 0.15, { sides: 8 }), [0, 1, 2].map(i => K.turn(prong, i * TAU / 3, 0, 0)), K.tube(eye, 0.07, { sides: 5 }))));
    const LINE = R.addMesh(ropeC(K.join(line, K.tube([[1.3, -0.5, 0], [0.7, -0.75, 0.25], [0, -1.15, 0]], 0.13, { sides: 5 }))));
    pickup('grapple', 4.5, 0, (x, y, z, spin) => { const M = at(R.mat(), null, x, y - 0.2, z, spin, 0.3, 0.2, 0.85); put(HOOK, M, 0.9); put(LINE, M, 0.1); });
  }
  {   // ---- jet: a jetpack. Two red tanks with brass bells under them, pilot flames burning.
    const tank = K.lathe([[0.3, -1.55], [0.62, -1.4], [0.72, -1.0], [0.72, 1.15], [0.58, 1.6], [0.3, 1.88], [0, 1.95]], { sides: 12, crease: 0.9 });
    const PACK = R.addMesh(K.join(
      enamel(K.both(K.move(tank, 0.85, 0, 0))), brass(K.both(K.move(K.lathe([[0.52, -2.35], [0.26, -1.5]], { sides: 10, cap: false }), 0.85, 0, 0))),
      chrome(K.both(K.move(K.ellipsoid(0.2, 0.2, 0.2, { lo: true }), 0.85, 2.0, 0))),
      black(K.move(K.box(1.0, 2.3, 0.7, 0.15), 0, 0.1, 0.1)),
      dialC(K.uvFlat(K.move(K.ellipsoid(0.34, 0.34, 0.05, { around: 12, along: 2 }), 0, 0.6, 0.47), 'z')),
      leatherC(K.both(K.tube([[0.55, 1.2, -0.3], [0.75, 0.2, -1.05], [0.55, -0.9, -0.3]], 0.1, { sides: 5, sub: 3 })))));
    const FIRE = R.addMesh(flameC(K.both(K.move(K.turn(K.cone(0.36, 1.3, { sides: 8 }), 0, -PI / 2, 0), 0.85, 0, 0))));
    pickup('jet', 4.5, 0, (x, y, z, spin) => {
      const M = at(R.mat(), null, x, y + 0.3, z, spin, 0, 0, 0.72);
      put(PACK, M, 0.9);
      put(FIRE, stretch(at(R.mat(), M, 0, -2.2, 0, 0, 0, 0, 1), 1, 0.8 + 0.25 * sin(spin * 9) * sin(spin * 5.3), 1), 0, WHITE, true);
    });
  }
  {   // ---- health: a red heart with a white cross, beating, bright in any light
    const HEART = R.addMesh(heartC(K.uvFlat(K.warp(K.ellipsoid(1, 1, 1, { around: 24, along: 10 }), q => {
      const w = hypot(q[0], q[1]), a = Math.atan2(q[0], q[1]);
      q[0] = pow(sin(a), 3) * w; q[1] = ((13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16 + 0.15) * w; q[2] *= 0.55;
    }, 1), 'z')));
    pickup('health', 3.6, 0.75, (x, y, z, spin, scale) => put(HEART, at(R.mat(), null, x, y, z, spin, 0, 0, 1.3 * scale * (1 + 0.1 * pow(max(0, sin(spin * 2.2)), 6))), 1));
  }
  {   // ---- crumb: a torn-off bit of toast, lumpy, full of holes
    const lump = (x, y, z) => sin(x * 2.3 + 1) * sin(y * 2.9 + 2) * sin(z * 2.6 + 0.5) + 0.5 * sin(x * 5.3 + y * 4.1) * sin(z * 5.7 + x * 3.3 + 1);
    const CRUMB = R.addMesh(toastC(K.warp(K.ellipsoid(0.85, 0.65, 0.75, { around: 10, along: 7 }), q => { const s = 1 + 0.3 * lump(q[0], q[1], q[2]); q[0] *= s; q[1] *= s; q[2] *= s; }, 0.5)));
    pickup('crumb', 2.4, 0.3, (x, y, z, spin) => put(CRUMB, at(R.mat(), null, x, y, z, spin, 0.4, spin * 0.37, 1), 0.1));
  }
  {   // ---- poison: a squat glass jar of bug poison, the brew glowing green through the glass, a cork in its neck, a hazard band round it
    const JAR = R.addMesh(glassC(K.lathe([[0.95, -1.2], [1.12, -1.05], [1.15, 0.6], [0.95, 0.95], [0.64, 1.1], [0.64, 1.35]], { sides: 14, cap: false })));
    const BREW = R.addMesh(whiteC(K.lathe([[0, -1.1], [1.02, -1.04], [1.06, 0.3], [0, 0.3]], { sides: 14 })));
    const CORK = R.addMesh(whiteC(K.lathe([[0.56, 1.2], [0.68, 1.72], [0, 1.78]], { sides: 10 })));
    const BAND = R.addMesh(hazardC(K.lathe([[1.17, -0.55], [1.17, 0.05]], { sides: 14, cap: false })));
    const BREWC = [0.45, 1, 0.3], CORKC = [0.72, 0.52, 0.32], GLASSC = [0.85, 0.96, 1];
    pickup('poison', 4, 0.6, (x, y, z, spin) => {
      const M = at(R.mat(), null, x, y - 0.2, z, spin, 0, 0, 1.15);
      put(BREW, M, 0, shade(BREWC, 0.8 + 0.2 * sin(spin * 3)), true);
      put(BAND, M, 0.2); put(CORK, M, 0.1, CORKC);
      put(JAR, M, 1, GLASSC, false, 0.3);
    });
  }

  // ================= ammo (js/ammo.js): packs of household things, each for one gun =================
  {
    const pillow = (w, d, h) => K.warp(K.box(w, h, d, h * 0.3), q => { q[1] *= 1 - 0.65 * pow(abs(q[0]) / (w / 2), 4); }, 0.9);      // a sachet: flat at its crimped ends, puffed in the middle
    // ---- batteries for the Zapper: two AA cells, copper tops
    const cell = K.join(black(K.lathe([[0.45, -1.3], [0.45, 0.55]], { sides: 12, cap: false })), brass(K.lathe([[0.455, 0.55], [0.455, 1.05], [0.2, 1.1], [0.2, 1.32], [0, 1.34]], { sides: 12 })),
      chrome(K.lathe([[0, -1.32], [0.43, -1.32], [0.45, -1.3]], { sides: 12 })));
    const CELLS = R.addMesh(K.join(K.move(cell, -0.48, 0, 0), K.move(cell, 0.48, 0, 0.3)));
    pickup('ammo-blaster', 3, 0.2, (x, y, z, spin) => put(CELLS, at(R.mat(), null, x, y - 0.3, z, spin, PI / 2, 0, 1), 0.8));
    // ---- salt packets for the Salt Shaker: two paper sachets, a blue stripe on each
    const SALT = R.addMesh(whiteC(K.join(pillow(2.2, 1.4, 0.3), K.move(K.turn(pillow(2.2, 1.4, 0.3), 0.5, 0, 0), 0.3, 0.34, 0.2))));
    const SALTSTRIPE = R.addMesh(whiteC(K.join(K.move(K.box(1.7, 0.05, 0.25, 0.02), 0, 0.17, 0), K.move(K.turn(K.move(K.box(1.7, 0.05, 0.25, 0.02), 0, 0.17, 0), 0.5, 0, 0), 0.3, 0.34, 0.2))));
    pickup('ammo-scatter', 3, 0.2, (x, y, z, spin) => { const M = at(R.mat(), null, x, y - 0.4, z, spin, 0, 0, 1); put(SALT, M, 0.2, [0.96, 0.96, 0.93]); put(SALTSTRIPE, M, 0.2, [0.2, 0.4, 0.9]); });
    // ---- a refill for the Bug Spray: a small aerosol can with a white cap
    const CAN = R.addMesh(whiteC(K.lathe([[0.62, -1.25], [0.64, -1.15], [0.64, 0.75], [0.45, 1.05], [0.22, 1.15]], { sides: 14 })));
    const CAP = R.addMesh(whiteC(K.lathe([[0.36, 1.1], [0.36, 1.5], [0, 1.58]], { sides: 12 })));
    pickup('ammo-spray', 3, 0.2, (x, y, z, spin) => { const M = at(R.mat(), null, x, y, z, spin, 0, 0.25, 0.95); put(CAN, M, 0.7, [0.5, 0.82, 0.25]); put(CAP, M, 0.3, [0.95, 0.95, 0.95]); });
    // ---- hot sauce sachets for the Hot Sauce Launcher: red, a yellow band
    const SAUCE = R.addMesh(whiteC(K.join(pillow(2.0, 1.3, 0.35), K.move(K.turn(pillow(2.0, 1.3, 0.35), -0.6, 0, 0), -0.2, 0.38, 0.25))));
    const SAUCEBAND = R.addMesh(whiteC(K.join(K.move(K.box(0.35, 0.06, 1.0, 0.02), -0.5, 0.2, 0), K.move(K.turn(K.move(K.box(0.35, 0.06, 1.0, 0.02), -0.5, 0.2, 0), -0.6, 0, 0), -0.2, 0.38, 0.25))));
    pickup('ammo-plasma', 3, 0.2, (x, y, z, spin) => { const M = at(R.mat(), null, x, y - 0.4, z, spin, 0, 0, 1); put(SAUCE, M, 0.6, [0.86, 0.12, 0.06]); put(SAUCEBAND, M, 0.3, [1, 0.8, 0.12]); });
    // ---- pins for the Pin Rifle: a square of cork with pins stuck in it, colored heads
    const PINS = [[-0.5, -0.3, 0.2, 0.1], [0.1, 0.2, -0.15, 0.2], [0.55, -0.25, 0.1, -0.2], [-0.2, 0.35, -0.25, -0.1], [0.45, 0.4, 0.25, 0.15]];
    const CORKM = R.addMesh(whiteC(K.box(1.9, 0.6, 1.5, 0.12)));
    const SHAFT = R.addMesh(chrome(K.join(PINS.map(q => K.tube([[q[0], 0.2, q[1]], [q[0] + q[2] * 0.5, 1.5, q[1] + q[3] * 0.5]], 0.04, { sides: 4 })))));
    const HEADC = [[0.9, 0.15, 0.1], [0.2, 0.5, 0.95], [1, 0.85, 0.15], [0.2, 0.75, 0.3], [0.95, 0.95, 0.95]];
    pickup('ammo-rifle', 3, 0.2, (x, y, z, spin) => {
      const M = at(R.mat(), null, x, y - 0.6, z, spin, 0, 0, 1);
      put(CORKM, M, 0.05, [0.72, 0.52, 0.32]); put(SHAFT, M, 0.9);
      PINS.forEach((q, i) => put(BALL, at(R.mat(), M, q[0] + q[2] * 0.5, 1.55, q[1] + q[3] * 0.5, 0, 0, 0, 0.2), 0.6, HEADC[i]));
    });
    // ---- bottle caps (js/lure.js): three of them in a little stack, askew
    const capm = K.lathe([[0, -0.2], [0.85, -0.2], [0.95, -0.05], [1.02, 0.35]], { axis: 'z', sides: 14 });
    const CAPS3 = R.addMesh(chrome(K.join(K.turn(capm, 1.5708, 0, 0), K.move(K.turn(capm, 1.5708, 0, 0.5), 0.25, 0.5, 0.1), K.move(K.turn(capm, 1.3, 0, 1.4), -0.2, 1.0, -0.15))));
    pickup('ammo-cap', 3, 0.2, (x, y, z, spin) => { put(CAPS3, at(R.mat(), null, x, y - 0.5, z, spin, 0.2, 0, 1), 0.9, [0.9, 0.78, 0.4]); });
    // ---- bottle rockets for the launcher: two of them, tied together with gold thread
    const rkt = K.join(K.lathe([[0.32, -1.0], [0.32, 1.0], [0, 1.0]], { axis: 'z', sides: 10 }), K.lathe([[0.33, -1.0], [0.24, -1.35], [0, -1.75]], { axis: 'z', sides: 10 }));
    const RKTS = R.addMesh(enamel(K.join(K.move(rkt, -0.36, 0, 0), K.move(rkt, 0.36, 0, 0.4))));
    const TIE = R.addMesh(brass(K.join(K.move(K.scale(K.lathe([[1, -0.1], [1, 0.1]], { axis: 'z', sides: 14, cap: false }), 0.72, 0.4, 1), 0, 0, 0.2))));
    const STICKS = R.addMesh(woodC(K.join(K.tube([[-0.36, -0.28, 0.6], [-0.36, -0.3, 5.0]], 0.07, { sides: 4 }), K.tube([[0.36, -0.28, 1.0], [0.36, -0.3, 5.4]], 0.07, { sides: 4 }))));
    pickup('ammo-rocket', 3.4, 0.2, (x, y, z, spin) => { const M = at(R.mat(), null, x, y, z, spin, 0.5, 0, 0.75); put(RKTS, M, 0.6); put(TIE, M, 0.9); put(STICKS, M, 0.1); });
  }

  // ================= for the other model files =================
  // window.Gear: what a weapon's models need, for a file of its own (js/models-kit-*.js, loaded after this one). Its meshes go on
  // this file's one texture through the same cell helpers, so a new weapon looks like the rest.
  //   Gear.gun(key, { pose, mid, size, shake, draw(M) })   a weapon: GUNS[key] as above, its view model (the hand and arm drawn
  //                    with it) and its floating pickup (halo 4.5)
  //   Gear.pickup(kind, size, own, draw)   a pickup, as above (an ammo pack: 'ammo-' + its kind)
  //   Gear.world(x, y, z, own)   before putting meshes out in the world that are not pickups (a ball in flight, a bomb on the floor):
  //                    put() then draws in the world, lit by the room's light there, or by its own if that is brighter (a glow ignores both)
  //   Gear.put(id, M, gloss, tint, glow, alpha), Gear.at(out, P, x, y, z, yaw, pitch, roll, s), Gear.stretch, Gear.shade
  //   Gear.G   { k: how much of the reload is left (1 just fired .. 0 ready), fire: held, t: seconds }, set before draw(M)
  //   Gear.K   MeshKit. Mesh colors: Gear.chrome, brass, enamel, black (painted reflections), and the plain squares whiteC, saltC,
  //            glassC, sauceC, ropeC, flameC, cyanC, rubberC, orangeC, gripC, leatherC, dialC, hazardC, cupC, holeC, woodC; then
  //            R.addMesh(theMesh) gives the id to put. Parts: gripOf(cell), guard(), trigger(), up(m, y), lean(m); POSE, poseFor;
  //            BALL (a ball of light); colors WHITE, YEL, RED, INK, LIME, BLACK, GREEN, WORK.
  const WL = [0, 0, 0];
  window.Gear = {
    K, G, GUNS, POSE, poseFor, at, put, stretch, shade, pickup, BALL,
    chrome, brass, enamel, black, whiteC, saltC, glassC, sauceC, ropeC, flameC, cyanC, rubberC, orangeC, gripC, leatherC, dialC, hazardC, cupC, holeC, woodC,
    gripOf, guard, trigger, up, lean, WHITE, YEL, RED, INK, LIME, BLACK, GREEN, WORK,
    gun(key, g) {
      GUNS[key] = g; VIEWMODELS[key] = { draw: inHand };
      const c = g.mid;
      pickup(key, 4.5, 0, (x, y, z, spin) => { G.k = 0; G.fire = false; G.t = spin; g.draw(at(R.mat(), at(R.mat(), null, x, y, z, spin, 0.35, 0, g.size), -c[0], -c[1], -c[2], 0, 0, 0, 1)); });
    },
    world(x, y, z, own) { view = false; const l = R.lightAt(x, y, z); for (let i = 0; i < 3; i++) WL[i] = Math.max(l[i] * 0.8 + 0.12, own || 0); O.lit = WL; }
  };
})();
