// Tests for the Big Ones in the walls (js/prowler.js: kind.tight, kind.room, fits, bug.unseen); first the Megaroach. The crawl map takes it where a roach goes, so it
// slips through an outlet into a wall's bays, but its body (40 long, 14 high) does not fit there. Greg 12-18, in the bungalow: "it's
// kind of stuck in the wall ... by one of the outlets". It now never picks a place to stop where it does not fit (the wall
// dwellers' vents, search places), and squeezed through such a place it is out of sight (heard, on the tracker) unless it is at him.
// Greg 12-18: "it's too easy to see it in the walls": every Big One in a wall is out of sight now (the others still stop there).
// Run:  node tools/test-squeeze.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,ammo,traps,rig,models-,nav,ai,kills,prowler,stealth';
const { test, done } = require('./harness');
const MEGA = '?mode=hunt&noe&god&stalker=megaroach';

const PRE = `
var e = Prowler.bug;
var fits = (x, y, z, up) => Prowler.fits(e, x, y, z, up);
var put = (x, y, z, up) => { e.x = x; e.y = y; e.z = z; e.up = up; e.nv = null; e.trail = null; Nav.attach(e); };
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('room for its body: none on the outlet\'s block inside the hall wall, in the bay, at a wall dweller\'s vent; room on the hall floor and wall, by the vents over the tub and along the wet wall, in the crawl space and its lair; the Long One never asks', MEGA, run(`
  const no = [fits(618.6, 30.1, 218.9, [0, 1, 0]), fits(613.3, 16.7, 224.9, [0, 0, -1]), fits(500, 1, 300)];
  const yes = [fits(600, 0, 260, [0, 1, 0]), fits(600, 60, 225.5, [0, 0, 1]), fits(620, 202, 20), fits(610, 202, 150), fits(300, -68, 300, [0, 1, 0]), fits(Prowler.lair.x, Prowler.lair.y, Prowler.lair.z)];
  const longOne = Prowler.fits({ type: 'longone' }, 618.6, 30.1, 218.9, [0, 1, 0]);
  return { no, yes, longOne, err: ERRORS };`),
  v => clean(v) && v.no.every(b => b === false) && v.yes.every(b => b === true) && v.longOne === true);

test('on the outlet\'s block inside the hall wall it is out of sight after 0.3 s (not at once); striking from there it is seen at once; on the hall floor it is seen again after 0.3 s', MEGA, run(`
  e.brain = 'pose'; e.mood = 'roam';
  put(618.6, 30.1, 218.9, [0, 1, 0]); const at = [e.x, e.y, e.z].map(Math.round).join(), room = fits(e.x, e.y, e.z, e.up);
  st(6); const early = !!e.unseen; st(18); const hid = !!e.unseen;
  e.mood = 'strike'; st(1); const striking = !!e.unseen;
  e.mood = 'roam'; st(24); const again = !!e.unseen;
  put(600, 0, 260, [0, 1, 0]); st(6); const held = !!e.unseen; st(18); const floor = !!e.unseen;
  return { at, room, early, hid, striking, again, held, floor, err: ERRORS };`),
  v => clean(v) && v.room === false && !v.early && v.hid && !v.striking && v.again && v.held && !v.floor);

test('looking for him by the hall\'s outlet, it searches no place its body does not fit (though the crawl map has some there)', MEGA, run(`
  let n = 0, tight = 0, spots = 0;
  for (let i = 0; i < 40; i++) for (const q of Stealth.places(e, { x: 612, y: 32, z: 232 })) { n++; if (!q.up || !fits(q.x, q.y, q.z, q.up)) tight++; }
  for (const s of Nav.spotsNear(612, 52, 232, 150, 200, { size: 2, apart: 10 })) if (!fits(s.x, s.y, s.z, s.up)) spots++;
  return { n, tight, spots, err: ERRORS };`),
  v => clean(v) && v.n >= 40 && v.tight === 0 && v.spots >= 5);

test('started inside the hall wall and left to roam and hunt for 2 minutes: never in sight poking through a wall for more than 0.35 s at a time (but at him), and out of there', MEGA, run(`
  put(618.6, 30.1, 218.9, [0, 1, 0]); e.mood = 'roam';
  let runF = 0, worst = 0, where = null, out = false, hidF = 0;
  for (let f = 0; f < 120 * 60 && !e.dead; f++) {
    st(1);
    const cramped = !!e.up && !e.brawl && !fits(e.x, e.y, e.z, e.up);
    if (!cramped) out = true;
    if (e.unseen) hidF++;
    if (cramped && !e.unseen && e.mood !== 'strike' && e.mood !== 'fight') { if (++runF > worst) { worst = runF; where = [e.mood, Math.round(e.x), Math.round(e.y), Math.round(e.z)]; } } else runF = 0;
  }
  return { worst, where, out, hid: +(hidF / 60).toFixed(1), err: ERRORS };`),
  v => clean(v) && v.worst <= 21 && v.out && v.hid > 0);

for (const k of ['longone', 'mother', 'jumper']) {
  test('the ' + k + ' too: inside the hall wall (on the outlet\'s block, on the back of the hall\'s drywall) out of sight after 0.3 s; on the hall floor and its wall seen; striking from the wall seen at once', '?mode=hunt&noe&god&stalker=' + k, run(`
    e.brain = 'pose'; e.mood = 'roam';
    const at = (x, y, z, up) => { put(x, y, z, up); st(24); return !!e.unseen; };
    const block = at(618.6, 30.1, 218.9, [0, 1, 0]), back = at(613.3, 16.7, 224.9, [0, 0, -1]);
    e.mood = 'strike'; st(1); const striking = !!e.unseen; e.mood = 'roam';
    const floor = at(600, 0, 260, [0, 1, 0]), face = at(600, 60, 225.5, [0, 0, 1]);
    return { type: e.type, block, back, striking, floor, face, stops: Prowler.fits(e, 618.6, 30.1, 218.9, [0, 1, 0]), err: ERRORS };`),
    v => clean(v) && v.type === k && v.block && v.back && !v.striking && !v.floor && !v.face && v.stops === true);
}

done();
