// Finds the places in a level where he can get to and then not get out of (Greg 12-16: "a place I'm able to get stuck under the
// floor ... I can't climb up and get out"). It plays the game's own movement (updPlayer) from where he starts: from each place he
// stands it walks, jumps, runs and jumps, and crouches each of eight ways (and, with the gloves, climbs), and notes every place his
// feet touch down. That gives every place he can get to, and from which of them he can get back to the start. A place he can get
// to but never back from is a trap. No jetpack, no hook, no cutter; things that open (secrets) as they are when the level starts.
//
// Run:  node tools/stuck-check.js [level ...] [--gloves] [--grid=4]       (no level: all of them; prints each level's traps)
//       node tools/stuck-check.js kingdom --json      (the traps as JSON, for a test)
//       node tools/stuck-check.js house --gloves --from=217,100,617 --limit=3000    (start there instead, and stop early: a quick
//         look at one corner; a trap's 'in:' line is the try that got into it)
//       node tools/stuck-check.js house --gloves --find=206,104,627,229,124,643    (stop at the first spot in that box: how he got there)
//       node tools/stuck-check.js den --gloves --graph > g.json    (every spot and every try between two spots, as JSON: what
//         tools/make-waypoints.js thins into the bots' map)
// Each trap: how many spots, the box round them, and one spot in it (?at=x,y,z puts him there to look).
'use strict';
const { boot } = require('./harness');
const args = process.argv.slice(2), flag = k => args.includes('--' + k), opt = (k, d) => { const a = args.find(s => s.startsWith('--' + k + '=')); return a ? +a.split('=')[1] : d; };
const ALL = ['kitchen', 'garage', 'house', 'farmhouse', 'den', 'kingdom', 'workshop'];
const levels = args.filter(a => !a.startsWith('--')); if (!levels.length) levels.push(...ALL);

// runs in the page: returns { spots, traps: [{ n, box, at }] }
const CHECK = (gloves, G, limit, from, find, graph) => `(() => {
  enemies.length = 0; pickups.length = 0; p.jet = false; p.grapple = false; p.gloves = ${gloves}; p.hook = null;
  const S0 = L.spawn, DT = 1 / 60, key = (x, y, z) => Math.round(x / ${G}) + ',' + Math.round(z / ${G}) + ',' + Math.round(y / 2);
  const spots = new Map(), list = [], out = [];      // key -> index; list[i] = [x, y, z]; out[i] = Set of indices it got to
  let how = null, errs = 0, err1 = ''; const came = [], labs = [];      // labs[i]: Map of each spot i got to -> [yaw in degrees, the try]      // came[i]: the spot and the try that first got to i
  const add = (x, y, z) => { const k = key(x, y, z); let i = spots.get(k); if (i === undefined) { i = list.length; spots.set(k, i); list.push([x, y, z]); out.push(null); came.push(how); } return i; };
  const keys = ['w', 'a', 's', 'd', 'jump', 'grab', 'run', 'creep'];
  const clear = () => { for (const k of keys) K[k] = false; for (const k in J) J[k] = false; };
  function put(s) {
    p.x = s[0]; p.y = s[1]; p.z = s[2]; p.vx = p.vy = p.vz = 0; p.mvx = p.mvz = 0; p.onGround = true; p.cling = null; p.clingCd = 0; p.coyote = 0.1; p.jbuf = 0;
    p.mantle = 0; p.leap = false; p.launchT = 0; p.run = false; p.stam = 1; p.winded = 0; p.hp = p.maxhp = 99; p.inv = 9; p.hook = null;
    if (p.creep) { p.creep = false; } p.h = 6; EYE = 5.2;
  }
  // one try from s: yaw, then which keys, for n frames; every spot his feet touch down on
  function go(i, yaw, kind, n) {
    const s = list[i]; put(s); clear(); p.yaw = yaw; p.pitch = 0; how = [i, Math.round(yaw * 180 / Math.PI), kind];
    const got = out[i], lab = labs[i] || (labs[i] = new Map()), land = j => { got.add(j); if (!lab.has(j)) lab.set(j, how.slice(1)); };
    // a climb goes on while he holds on and goes up (30 a second); climbA and climbD then shuffle left or right along the wood for 1.5 s
    const climb = kind.startsWith('climb'), side = kind === 'climbA' ? 'a' : kind === 'climbD' ? 'd' : null;
    let topY = -1e9, still = 0, sh = 0;
    for (let f = 0; f < n || (climb && p.cling && (still < 30 || side && sh < 90) && f < 1300); f++) {
      if (p.y > topY + 0.05) { topY = p.y; still = 0; } else still++;
      if (side && still >= 30 && p.cling) { K.w = false; K[side] = true; sh++; } else
      K.w = true;
      if (kind === 'jump' || kind === 'runjump') { K.jump = f < 12; J.jump = f === 0; }
      if (kind === 'runjump') K.run = true;
      if (kind === 'creep') { J.creep = f === 0; }
      if (climb) { K.grab = true; J.grab = f === 0; if (!p.cling && f > 4) { K.jump = f % 30 < 10; J.jump = f % 30 === 0; } }
      try { updPlayer(DT); } catch (e) { errs++; err1 = err1 || String(e); return; }
      for (const k in J) J[k] = false;
      if (p.hp < 50) p.hp = 99;
      if (!isFinite(p.x + p.y + p.z)) return;
      if (p.onGround && !p.cling) land(add(p.x, p.y, p.z));
    }
    // then hands off the keys till he lands (a drop off an edge takes longer than the try)
    clear(); K.grab = false;
    for (let f = 0; f < 240 && !(p.onGround && !p.cling); f++) { try { updPlayer(DT); } catch (e) { errs++; err1 = err1 || String(e); return; } if (p.hp < 50) p.hp = 99; }
    if (p.onGround && !p.cling && isFinite(p.x + p.y + p.z)) land(add(p.x, p.y, p.z));
    if (p.creep) { stand(); }
  }
  const YAW = [0, 1, 2, 3, 4, 5, 6, 7].map(k => k * Math.PI / 4);
  // settle him at the start
  put(${from ? JSON.stringify(from) : '[S0.x, S0.y, S0.z]'}); clear(); for (let f = 0; f < 30; f++) updPlayer(DT);
  const start = add(p.x, p.y, p.z);
  const queue = [start];
  const inFind = ${find ? JSON.stringify(find) : 'null'}, isIn = s => inFind && s[0] >= inFind[0] && s[1] >= inFind[1] && s[2] >= inFind[2] && s[0] <= inFind[3] && s[1] <= inFind[4] && s[2] <= inFind[5];
  while (queue.length && list.length < ${limit}) {
    if (inFind) { const f = list.findIndex(isIn); if (f >= 0) { const path = []; for (let a = f; came[a]; a = came[a][0]) path.unshift(came[a][2] + ' facing ' + came[a][1] + ' to ' + list[a].map(v => Math.round(v * 10) / 10)); return { level: LEVELNAME, found: path }; } }
    const i = queue.shift(); if (out[i]) continue; out[i] = new Set();
    const n0 = list.length;
    for (const y of YAW) { go(i, y, 'walk', 24); go(i, y, 'jump', 40); go(i, y, 'runjump', 48); go(i, y, 'creep', 30); }
    if (${gloves}) { const s = list[i]; if (nearQ(s[0] - 4, s[1], s[2] - 4, s[0] + 4, s[1] + 6, s[2] + 4).some(b => b.mat === 'W')) for (const y of YAW) { go(i, y, 'climb', 150); go(i, y, 'climbA', 150); go(i, y, 'climbD', 150); } }
    for (const j of out[i]) if (!out[j]) queue.push(j);
  }
  if (${graph}) { const edges = []; labs.forEach((m, i) => { if (m) for (const [j, h] of m) if (j !== i) edges.push([i, j, h[0], h[1]]); });
    return { level: LEVELNAME, graph: true, start, spots: list.map(s => s.map(v => Math.round(v * 10) / 10)), edges, errs, err1 }; }
  // back from each: those that can get to the start
  const into = list.map(() => []);
  list.forEach((s, i) => { if (out[i]) for (const j of out[i]) into[j].push(i); });
  const back = new Uint8Array(list.length); back[start] = 1; const q2 = [start];
  while (q2.length) { const j = q2.pop(); for (const i of into[j]) if (!back[i]) { back[i] = 1; q2.push(i); } }
  // the traps: reached (simulated) but not back; grouped by what they reach among themselves
  const bad = []; list.forEach((s, i) => { if (out[i] && !back[i]) bad.push(i); });
  const seen = new Set(), traps = [];
  for (const i of bad) {
    if (seen.has(i)) continue;
    const grp = [i]; seen.add(i);
    for (let k = 0; k < grp.length; k++) { const a = grp[k]; for (const j of out[a]) if (!back[j] && out[j] && !seen.has(j)) { seen.add(j); grp.push(j); } for (const j of into[a]) if (!back[j] && out[j] && !seen.has(j)) { seen.add(j); grp.push(j); } }
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const a of grp) { const s = list[a]; for (let c = 0; c < 3; c++) { b[c] = Math.min(b[c], s[c]); b[c + 3] = Math.max(b[c + 3], s[c]); } }
    const s = list[grp[grp.length >> 1]], r1 = v => Math.round(v * 10) / 10;
    // the way in: the first try from a spot outside the trap that lands in it
    let g0 = grp.find(a => came[a] && back[came[a][0]]), c = g0 !== undefined && came[g0];
    if (!c) for (const a of grp) { const i = into[a].find(i => back[i]); if (i !== undefined) { g0 = a; c = [i, '?', 'a try']; break; } }
    traps.push({ n: grp.length, box: b.map(v => Math.round(v)), at: s.map(r1), in: c ? { from: list[c[0]].map(r1), yaw: c[1], how: c[2], to: list[g0].map(r1) } : null });
  }
  traps.sort((a, b) => b.n - a.n);
  return { level: LEVELNAME, spots: list.length, sim: out.filter(Boolean).length, capped: list.length >= ${limit}, traps, errs, err1 };
})()`;

const G = opt('grid', 4), limit = opt('limit', 400000);
const results = [];
for (const lv of levels) {
  const t0 = Date.now();
  const g = boot('?mode=campaign&level=' + lv + '&noe&god', {});
  if (g.errors.length) { console.log(lv + ': load errors ' + g.errors.join(' ; ')); continue; }
  const arg = k => { const a = args.find(a => a.startsWith('--' + k + '=')); return a && a.slice(k.length + 3).split(',').map(Number); };
  const r = g.run(CHECK(flag('gloves'), G, limit, arg('from'), arg('find'), flag('graph')));
  if (r.graph) { console.log(JSON.stringify(r)); continue; }
  if (r.found) { console.log(r.level + ': got there by\n  ' + r.found.join('\n  ')); continue; }
  r.secs = Math.round((Date.now() - t0) / 1000); r.gloves = flag('gloves');
  results.push(r);
  if (!flag('json')) {
    console.log(`${r.level}${r.gloves ? ' (gloves)' : ''}: ${r.sim} places tried, ${r.traps.length} trap${r.traps.length === 1 ? '' : 's'}${r.capped ? ' (stopped at the limit: not a full check)' : ''}, ${r.secs} s`);
    if (r.errs) console.log(`  the game threw ${r.errs} times during tries (those tries were cut short): ${r.err1}`);
    for (const t of r.traps) console.log(`  ${t.n} spots, x ${t.box[0]}..${t.box[3]} y ${t.box[1]}..${t.box[4]} z ${t.box[2]}..${t.box[5]}   ?at=${t.at.join(',')}`
      + (t.in ? `\n      in: ${t.in.how} from ${t.in.from.join(',')} facing ${t.in.yaw} deg, landed ${t.in.to.join(',')}` : ''));
  }
}
if (flag('json')) console.log(JSON.stringify(results));
