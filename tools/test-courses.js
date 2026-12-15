// Tests for jumping (js/player.js: the jump buffer and the ledge allowance; js/jumps.js: the landing spot) and the jumping
// courses in the house (levels/house-courses.js): a bot climbs to each course's start the way a player would, then makes
// every hop by walking at the next place and jumping at the edge, as a player does.
// Run:  node tools/test-courses.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe&god';

// helpers that run inside the page, in front of each test's own code
const PRE = `
var put = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.cling = null; p.hook = null; p.mantle = 0; st(3); };
var face = (x, z) => { p.yaw = Math.atan2(x - p.x, -(z - p.z)); p.pitch = 0; };
// walk at b and jump where the floor ends ahead; done when standing again after a jump, or standing at b
var hop = (b, most) => {
  let air = false, n = 0;
  K.w = true;
  for (; n < (most || 400); n++) {
    face(b[0], b[2]);
    if (p.onGround) {
      const l = Math.hypot(b[0] - p.x, b[2] - p.z), dx = (b[0] - p.x) / (l || 1), dz = (b[2] - p.z) / (l || 1);
      if (air) break;
      if (l < 1.5) break;
      const f = raycast(p.x + dx * 2.2, p.y + 0.5, p.z + dz * 2.2, 0, -1, 0, 3);
      if (!f) J.jump = true;
      if (b[1] > p.y + 2 && l < 22) J.jump = true;          // a step up ahead: jump for it
    } else air = true;
    update(1 / 60);
  }
  K.w = false; st(2);
  return { x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), n };
};
var nearSpot = (q, b, d) => Math.hypot(q.x - b[0], q.z - b[2]) < (d || 12) && Math.abs(q.y - b[1]) < 0.8;
var course = name => L.courses.find(c => c.name === name);
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

for (const name of ['the light bowl', 'the shop light']) {
  test('course "' + name + '": its start is climbed with the gloves, and every hop made by walking at the next place and jumping at the edge', HUNT, run(`
    const c = course(${JSON.stringify(name)}), out = [];
    p.gloves = true; put(c.climb[0], 0, c.climb[1]); p.yaw = c.climb[2] * Math.PI / 180;
    K.w = true; K.grab = true; let top = 0; for (let i = 0; i < 900 && !(p.onGround && p.y > 150); i++) { update(1 / 60); top = Math.max(top, p.y); } K.w = false; K.grab = false; st(10);
    const climbed = { y: +p.y.toFixed(1), top: +top.toFixed(1) };
    for (let i = 1; i < c.spots.length; i++) {
      const a = c.spots[i - 1], b = c.spots[i];
      put(a[0], a[1] + 0.05, a[2]); const q = hop(b);
      out.push({ to: i, ok: nearSpot(q, b), q });
    }
    const last = c.spots[c.spots.length - 1], find = L.finds.find(s => s.course === c.name);
    return { climbed, hops: out.map(h => h.ok ? 'ok' : JSON.stringify(h)).join(' '), find: !!find && Math.hypot(find.x - last[0], find.z - last[2]) < 15 && Math.abs(find.y - last[1] - 3) < 0.6 && find.tier === 3 && !find.foot, err: ERRORS };`),
    v => clean(v) && v.climbed.y > 150 && /^(ok ?)+$/.test(v.hops) && v.find);
}

test("a course's places are slick: no grip for the gloves and no hold for the hook", HUNT, run(`
  const bad = [];
  for (const c of L.courses) for (const s of c.spots.slice(1)) {
    const f = raycast(s[0], s[1] + 0.5, s[2], 0, -1, 0, 2);
    if (!f || f.b.mat !== 'S') bad.push(c.name + ' ' + s.join(','));
  }
  return { bad: bad.join('; '), n: L.courses.length, err: ERRORS };`),
  v => clean(v) && v.n === 2 && v.bad === '');

test('falling off a course lands on the floor of its room, unhurt', HUNT, run(`
  const c = course('the light bowl'), a = c.spots[1]; put(a[0], a[1] + 0.05, a[2]); const hp = p.hp;
  p.x += 12; st(240);
  return { y: +p.y.toFixed(1), onGround: p.onGround, hp: hp - p.hp, zone: GAME.zone ? GAME.zone() : '', err: ERRORS };`),
  v => clean(v) && v.y < 50 && v.onGround && v.hp === 0);

test('the jump buffer: jump pressed just before landing jumps when the feet touch; pressed too early, it does not', HUNT, run(`
  const fall = (early) => {
    put(576, 30, 252); let t = 0, jumped = false;
    for (let i = 0; i < 200; i++) {
      // the moment of landing, found by a dry run: press jump that many frames before it
      if (i === land - early) J.jump = true;
      update(1 / 60);
      if (i > land && p.vy > 40) jumped = true;
      if (i > land + 20) break;
    }
    return jumped;
  };
  put(576, 30, 252); var land = 0; while (!p.onGround && land < 200) { update(1 / 60); land++; } land--;
  return { land, soon: fall(5), early: fall(20), err: ERRORS };`),
  v => clean(v) && v.land > 20 && v.soon === true && v.early === false);

test('the ledge allowance: a jump at a box a little over its reach gets onto it; one too high it does not', HUNT, run(`
  const tryBox = top => {
    const b = { x0: 500, y0: 0, z0: 240, x1: 520, y1: top, z1: 265, mat: 'S', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(b);
    put(530, 0, 252); face(400, 252); K.w = true;
    let air = false; for (let i = 0; i < 90; i++) { if (i === 4) J.jump = true; update(1 / 60); if (air && p.onGround) break; air = air || !p.onGround; }
    K.w = false; const y = p.y; removeBox(b); return +y.toFixed(1);
  };
  return { low: tryBox(12), over: tryBox(16.5), high: tryBox(19), err: ERRORS };`),
  v => clean(v) && v.low === 12 && v.over === 16.5 && v.high < 1);

test('the landing spot: off the ground a dark spot lies on what is under the player, smaller and fainter the higher he is; on the ground none', HUNT, run(`
  put(576, 0, 252); draw(); const ground = Jumps.spot;
  put(576, 0, 252); p.vy = 67; p.onGround = false; update(1 / 60); draw(); const low = Jumps.spot && { y: Jumps.spot.y, size: Jumps.spot.size, alpha: Jumps.spot.alpha };
  const c = course('the light bowl'), s = c.spots[2]; put(s[0], s[1] + 0.05, s[2]); p.x += 9; update(1 / 60); update(1 / 60); draw(); const high = Jumps.spot && { y: Jumps.spot.y, size: Jumps.spot.size, alpha: Jumps.spot.alpha };
  return { ground, low, high, err: ERRORS };`),
  v => clean(v) && v.ground === null && v.low && Math.abs(v.low.y - 0.2) < 0.05 && v.high && v.high.y < 50 && v.high.size < v.low.size && v.high.alpha < v.low.alpha);

test('a jump pressed in the air that fires the jetpack is not kept for the landing: the player lands, and stays down', HUNT, run(`
  put(500, 0, 260); p.jet = true; p.fuel = 5; p.y = 4; p.onGround = false; p.vy = -60; p.jetArmed = true; p.coyote = -1;
  J.jump = true; K.jump = true; st(1); K.jump = false; const jetted = p.fuel < 5;
  let landed = -1; for (let i = 0; i < 30 && landed < 0; i++) { st(1); if (p.onGround) landed = i; }
  st(6); return { jetted, landed, y: +p.y.toFixed(2), vy: +p.vy.toFixed(1), err: ERRORS };`),
  v => clean(v) && v.jetted && v.landed >= 0 && v.landed <= 8 && v.y < 0.5 && v.vy <= 0);

done();
