// Tests for taking things that lie about (js/player.js, PICK): how near he must come, above and below, and never through a wall.
// Run:  node tools/test-pickups.js
'use strict';
const { test, done } = require('./harness');
const Q = '?mode=hunt&noe&god';

const PRE = `
var put = (x, z, dy) => { p.vx = p.vy = p.vz = 0; var k = { kind: 'health', x: x, y: p.y + 3 + (dy || 0), z: z, taken: false }; pickups.push(k); p.hp = 1; st(1); var got = k.taken; pickups.splice(pickups.indexOf(k), 1); return got; };
// a direction along the floor from him with nothing in the way for 20 cm (open), or with a wall within 4 cm (wall): [dx, dz, wall's distance]
var dir = want => { for (var i = 0; i < 72; i++) { var a = i * Math.PI / 36, dx = Math.cos(a), dz = Math.sin(a), h = raycast(p.x, p.y + 3, p.z, dx, 0, dz, 20), h2 = raycast(p.x, p.y + EYE, p.z, dx, 0, dz, 20);
  if (want === 'open' && !h && !h2) return [dx, dz, 99]; if (want === 'wall' && h && h.t < 4 && h2 && h2.t < 4) return [dx, dz, h.t]; } return null; };
var walk = (x, z) => { for (var i = 0; i < 400 && Math.hypot(x - p.x, z - p.z) > 1; i++) { var d = Math.hypot(x - p.x, z - p.z), k = Math.min(1, 30 / d); p.x += (x - p.x) * k; p.z += (z - p.z) * k; p.vx = p.vz = 0; st(1); } };
`;
const run = body => PRE + '(() => {' + body + '})()';

test('he takes a thing 8 cm off across (it was 4.5), not one 10 cm off', Q, run(`
  st(4); var o = dir('open'); if (!o) return 'no open floor';
  return { at8: put(p.x + o[0] * 8, p.z + o[1] * 8), at10: put(p.x + o[0] * 10, p.z + o[1] * 10), err: ERRORS };`),
  v => v.err && v.err.length === 0 && v.at8 === true && v.at10 === false);

test('a thing lying flat on the floor or a little over his head is taken; far over his head it is not', Q, run(`
  st(4); var o = dir('open');
  return { under: put(p.x + o[0] * 3, p.z + o[1] * 3, -2.6), over: put(p.x + o[0] * 3, p.z + o[1] * 3, 7), farOver: put(p.x + o[0] * 3, p.z + o[1] * 3, 12), err: ERRORS };`),
  v => v.err && v.err.length === 0 && v.under === true && v.over === true && v.farOver === false);

test('never through a wall: a thing just past a wall he stands against (in it or behind it) is left lying', Q, run(`
  var w = null; for (var tries = 0; tries < 40 && !w; tries++) { w = dir('wall'); if (!w) walk(p.x + 30 * Math.cos(tries), p.z + 30 * Math.sin(tries)); }
  if (!w) return 'no wall found';
  return { behind: put(p.x + w[0] * (w[2] + 3), p.z + w[1] * (w[2] + 3)), wall: +w[2].toFixed(1), err: ERRORS };`),
  v => v.err && v.err.length === 0 && v.behind === false);

test('crouched, he still takes a thing lying by him', Q, run(`
  st(4); var o = dir('open'); p.creep = true; p.h = 4.2; st(2);
  return { got: put(p.x + o[0] * 7, p.z + o[1] * 7), err: ERRORS };`),
  v => v.err && v.err.length === 0 && v.got === true);

test('a thing that says no (ammo FULL) is not asked again every frame while he stands by it, only every 3 s or when he comes back', Q, run(`
  st(4); var o = dir('open'), n = 0, k = { kind: 'ammo-test', x: p.x + o[0] * 5, y: p.y + 3, z: p.z + o[1] * 5, taken: false, take() { n++; return false; } }; pickups.push(k);
  st(60); var still = n; st(150); var later = n; p.x += o[0] * 30; p.z += o[1] * 30; st(2); p.x -= o[0] * 30; p.z -= o[1] * 30; st(2); var back = n;
  pickups.splice(pickups.indexOf(k), 1); return { still, later, back, err: ERRORS };`),
  v => v.err && v.err.length === 0 && v.still === 1 && v.later === 2 && v.back === 3);

test('taking a weapon in the air sets the place he comes back to where it lay, not in the air', '?mode=hunt&noe', run(`
  st(4); var o = dir('open'); p.onGround = false; p.vy = 0; var x = p.x + o[0] * 4, z = p.z + o[1] * 4, y = p.y + 3; pickups.push({ kind: 'scatter', x, y, z, taken: false });
  var y0 = p.y; p.y += 4; p.vy = 0; update(1 / 60); return { cp: p.cp && [Math.round(p.cp.x - x), Math.round(p.cp.y - (y - 2)), Math.round(p.cp.z - z)].join(), got: p.weapons.includes('scatter'), err: ERRORS };`),
  v => v.err && v.err.length === 0 && v.got && v.cp === '0,0,0');

done();
