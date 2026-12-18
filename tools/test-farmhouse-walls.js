// Tests for more to do behind the farmhouse's walls (levels/farmhouse-walls.js, Greg 12-18): each new way walked end to end with the
// player's own keys (behind the bookcase and up into the bedroom, and back; along the mouse road, down onto the ledgers on the clock and back up; the stair
// hole to the dresser, and back), and the wall dwellers of js/modes.js in the farmhouse (silverfish and centipedes come out of the
// vents inside its walls, no other kind does). (The holes stay open, the finds' foot flags and the floods: tools/test-farmhouse.js.)
// Run:  node tools/test-farmhouse-walls.js
'use strict';
process.env.TBH_ONLY = 'nav,audio,ai,carve,modes,ammo,secrets,traps,house,tonight,huddles,signs';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&level=farmhouse&god', WALK = '?mode=campaign&level=farmhouse&noe&god', BODY = { only: 'farmhouse' };
const U = 264;

// walk(yaw, frames, until): walk that way until `until` holds, then stop (where he comes to rest), or the frames run out (null)
const walk = (yaw, n, until) => `(function () { deg(${yaw}); K.w = true; let at = false; for (let i = 0; i < ${n} && !at; i++) { st(1); at = ${until}; } K.w = false; st(20); return at ? pos() : null; })()`;
// a jump that way: he walks on until he is on something again
const hop = (yaw, n, more) => `(function () { deg(${yaw}); K.w = true; J.jump = K.jump = true; st(12); K.jump = false; for (let i = 0; i < ${n || 90} && !p.onGround; i++) st(1); for (let i = 0; i < ${more === undefined ? 6 : more}; i++) st(1); K.w = false; st(20); return pos(); })()`;
const on = (q, x0, y, z0, x1, z1) => !!q && Math.abs(q.y - y) < 0.05 && q.x >= x0 && q.x <= x1 && q.z >= z0 && q.z <= z1;

// ================= the ways, walked =================
test('behind the bookcase: off its top south into the hall wall, up the newspapers east, a jump west onto the second block, a jump north up onto the joists\' floor; east, and north up the heap of sawdust out onto the bedroom\'s floor',
  WALK + '&at=331,194,236', `NOE(); const a = ${walk(180, 200, 'p.z > 252')}, b = ${walk(90, 300, 'p.x > 355')}, c = ${hop(-90)}, d = ${hop(0)};
  const e = ${walk(90, 100, 'p.x > 345')}, f = ${walk(0, 400, 'p.onGround && p.y > 263.9')}, g = ${walk(0, 60, 'p.z < 152')}; [a, b, c, d, e, f, g]`,
  v => !!v[0] && v[0].y >= 194 && v[0].y < 197 && v[0].z > 250 && !!v[1] && v[1].y > 216 && on(v[2], 322, 228, 248, 348, 258) && on(v[3], 322, 242, 200, 336, 248) && !!v[4] && !!v[5]
    && on(v[6], 336, U, 140, 356, 152), BODY);
test('  and back: from the bedroom into the floorboards\' hole, down the heap, south and down through the hole onto the second block in the hall wall, east off it onto the newspapers, down them west, and north onto the bookcase\'s top',
  WALK + '&at=346,' + U + ',150', `NOE(); const a = ${walk(180, 600, 'p.onGround && p.y < 230')}, a2 = ${walk(90, 200, 'p.onGround && p.y < 222')}, b = ${walk(-90, 200, 'p.x < 332')}, c = ${walk(0, 200, 'p.z < 240')}; [a, a2, b, c]`,
  v => on(v[0], 322, 228, 248, 348, 258) && !!v[1] && v[1].x > 348 && !!v[2] && v[2].y < 197 && v[2].z > 248 && on(v[3], 322, 194, 182, 340, 240), BODY);
test('between the floors: from under the hall wall\'s hole north along the joist bay, by the heap\'s west side, to the whiskey bottle',
  WALK + '&at=328,242,244', `NOE(); const a = ${walk(0, 600, 'p.z < 80')}; [a]`,
  v => on(v[0], 322, 242, 74, 336, 80), BODY);
test('the mouse road: east along the joist bays through the three gnawed joists, south through the hole in the plaster down onto the ledgers on the clock\'s top (the hall wall stops him), and a jump back up through the hole',
  WALK + '&at=330,242,214', `NOE(); const a = ${walk(90, 900, 'p.x > 455')}, b = ${walk(180, 300, 'p.onGround && p.y < 240')}, c = ${walk(0, 200, 'p.z < 236')}, d = ${hop(0)}; [a, b, c, d]`,
  v => on(v[0], 452, 242, 207, 476, 221) && on(v[1], 444, 232, 238, 466, 244.6) && on(v[2], 444, 232, 228, 466, 238) && on(v[3], 442, 242, 190, 478, 228), BODY);
test('the stair hole: from the ninth stair north through the hall wall, over the mouse\'s block, and onto the top of the kitchen dresser',
  WALK + '&at=252,198,290', `NOE(); const a = ${walk(0, 300, 'p.z < 240')}; [a]`,
  v => on(v[0], 242, 200, 224, 262, 240), BODY);
test('  and back: off the dresser south through the wall onto the ninth stair',
  WALK + '&at=252,200,236', `NOE(); const a = ${walk(180, 300, 'p.z > 270')}; [a]`,
  v => on(v[0], 236, 198, 270, 262, 300), BODY);

// ================= the wall dwellers =================
const PRE = `
var TUNE = GAME.tune, HT = TUNE.hunt;
var only = () => { HT.wander = { roach: 1, silverfish: 1, centipede: 1 }; TUNE.mix = { roach: [3, 1], silverfish: [2, 1], centipede: [2, 1] }; };
var outs = [], note = () => { const e0 = AI.emerge; AI.emerge = (type, x, y, z) => { const v = L.vents.find(o => o.x === x && o.y === y && o.z === z); outs.push({ type, wall: v ? !!v.wall : null }); return e0(type, x, y, z); }; };
var sum = () => { const o = {}; for (const b of outs) if (b.wall !== null) { const k = b.type + (b.wall ? ' wall' : ' room'); o[k] = (o[k] || 0) + 1; } return o; };
`;
test('a Hunt in the farmhouse: of the bugs that come out later, silverfish and centipedes come out of the vents inside the walls, and a roach never does', HUNT, PRE + `(() => {
  only(); st(120); note();      // (once the bugs' map is built: before it, no vent counts as open, and any kind may come out of any)
  for (let n = 0; n < 3; n++) { for (const e of enemies) if (e.type !== 'nest') e.dead = true; AI.brood = 0; HT.every = [0.03, 0.03, 0.03]; st(2); st(60 * 4); }
  return { sum: sum(), walls: L.vents.filter(v => v.wall).length, err: ERRORS }; })()`,
  v => v && v.err && !v.err.length && v.walls === 10 && (v.sum['silverfish wall'] || 0) + (v.sum['centipede wall'] || 0) >= 3 && !v.sum['silverfish room'] && !v.sum['centipede room']
    && (v.sum['roach room'] || 0) >= 3 && !v.sum['roach wall']);
done();
