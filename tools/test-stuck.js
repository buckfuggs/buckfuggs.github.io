// Checks that the spots tools/stuck-check.js found (12-16: places he could get into on foot and not out again) have their way out:
// in the Roach Kingdom, each gap in the knee-space floorboards drops him into a joist bay, and he crawls through the joists' notches
// to the bay under the hole and drops to the room below; in the Gamer's Den, the corner between the trash bags and the front door has
// a squeeze along the wall past the can. Each test walks him out from inside, no jetpack, no hook, no gloves.
// The whole check, every level, is slow (an hour and more): node tools/stuck-check.js [level ...] [--gloves]
// Run:  node tools/test-stuck.js
'use strict';
const H = require('./harness'), done = H.done, test = H.test;

// put him at (x, y, z) with nothing but his feet, let him land, then walk the waypoints (x, z), each for up to 8 s
const walk = (at, pts) => `(() => { p.jet = false; p.grapple = false; p.gloves = false; p.hp = 99; enemies.length = 0;
  p.x = ${at[0]}; p.y = ${at[1]}; p.z = ${at[2]}; p.vx = p.vy = p.vz = 0; st(60); const inside = pos();
  for (const [x, z] of ${JSON.stringify(pts)}) { for (let i = 0; i < 480; i++) { const dx = x - p.x, dz = z - p.z; if (Math.hypot(dx, dz) < 2) break; p.yaw = Math.atan2(dx, -dz); K.w = true; st(1); }
    K.w = false; st(10); }
  st(120); return [inside, pos()]; })()`;

// ---- the Roach Kingdom: the bays under the knee-space floor ----
const KQ = '?mode=campaign&level=kingdom&noe&god';
for (const [name, at, pts] of [
  ['the west gap at z 145', [-35, 1, 145], [[-35, 140], [-35, 380], [180, 380]]],
  ['the west gap at z 385', [-35, 1, 385], [[-35, 380], [180, 380]]],
  ['the east gap at z 105', [435, 1, 105], [[435, 100], [435, 380], [180, 380]]],
  ['the east gap at z 305', [435, 1, 305], [[435, 300], [435, 380], [180, 380]]],
]) test('kingdom: in the bay under ' + name + ', he crawls out and drops through the hole', KQ, walk(at, pts),
  v => v[0].y < -20 && v[1].g && v[1].y < -30);

// ---- the Gamer's Den: the corner between the trash bags and the door ----
test('den: from the corner by the door, he squeezes out past the can', '?mode=campaign&level=den&noe&god',
  walk([86, 1, 452], [[100, 457.5], [145, 457.5], [160, 440]]), v => v[0].x > 60 && v[0].x < 112 && v[0].z > 444 && v[1].g && v[1].x > 140);

done();
