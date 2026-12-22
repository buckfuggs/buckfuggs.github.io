// The checks every arena's table of things for the Use key gets (js/usables.js; levels/<arena>-use.js). Not a test by itself:
//   const { arena } = require('./use-kit'); const K = arena('den', { count: 7, prey: { gaslift: [150, 45, 125] } });
//   K.test('...', `...`, v => ...);  K.done();
// spec: count   how many things the table has
//       prey    name -> where someone stands that the thing would get: each of these is worked by an exterminator that sees him there
//       hear    names of the things where he is out of its sight from the spot (over an edge): it knows of him from further off
//       key     name -> [x, y, z, yaw, pitch]: where he stands and looks to work it, when the bots' first spot aimed at the thing's
//               middle will not do
// K.test runs in a Deathmatch in the arena with put(x, y, z), sec(s), walk(n), up(name) (worked or not), box helpers and the bots'
// (keep, setB, node, job, himAt, gone: one or more exterminators set up by hand) already there; it must return { ..., err: ERRORS }.
'use strict';
const H = require('./harness');

const PRE = `
var put = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.onGround = true; p.cling = null; p.launchT = 0; p.fallD = 0; p.hp = p.maxhp; p.inv = 0; for (const k in K) K[k] = false; st(5); };
var walk = n => { K.w = true; st(n); K.w = false; }, sec = s => st(Math.round(s * 60));
var G = () => MODES.deathmatch.game, bots = () => enemies.filter(e => e.bot && !e.dead);
BRAINS.still = () => {};
var keep = (n, style) => { st(5); var bs = bots().slice(0, n); enemies = enemies.filter(o => !o.bot || bs.includes(o)); for (const e of bs) e.bot.style = style || 'rusher'; return bs; };
var setB = (e, s) => { e.x = s[0]; e.y = s[1]; e.z = s[2]; e.vx = e.vy = e.vz = 0; e.hp = e.maxhp; e.target = null; e.errand = null; e.siteCd = 0; e.siteSkip = null; e.siteLast = null; e.dest = null; e.go = null; e.route = null; e.flee = 0; e.cover = null; };
var node = s => Ways.nodes[Ways.near(s[0], s[1], s[2])], job = n => Use.jobs.find(j => j.name === n);
var himAt = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.onGround = true; p.inv = 0; p.hp = p.maxhp = 6; MODES.deathmatch.safe = 0; };
var gone = () => { G().you.down = true; p.hp = 0; };
var quiet = () => { for (const k of pickups) k.taken = true; if (G()) G().slots.forEach(s => { s.wait = 1e9; }); };
var again = () => { reset(); state = 'play'; st(2); enemies = enemies.filter(o => !o.bot); quiet(); MODES.deathmatch.safe = 0; };
var up = n => Use.state(n) !== 0 || Use.on(n) > 0 || (Use.thing(n).cdT || 0) > 0;
var shape = () => L.boxes.map(b => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.planes ? b.planes[0][3] : 0].map(v => Math.round(v * 100) / 100).join()).join('|');
var mids = t => { var q = t.spot ? (typeof t.spot[0] === 'number' ? [t.spot] : t.spot) : (t.up || t.boxes).map(b => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1]); return q.map(h => [(h[0] + h[3]) / 2, (h[1] + h[4]) / 2, (h[2] + h[5]) / 2, h]); };
var aim = (x, y, z) => { var dx = x - p.x, dy = y - (p.y + EYE), dz = z - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
MODES.deathmatch.safe = 0;
`;
const clean = v => v && v.err && !v.err.length;

function arena(level, spec) {
  const DM = '?play&mode=deathmatch&level=' + level;
  const run = body => PRE + '(() => {' + body + '})()';
  const test = (name, body, ok, opts) => H.test(name, DM, run(body), v => clean(v) && ok(v), opts);
  const S = JSON.stringify(spec);

  test('every thing of the table is there, with its words, its boxes and somewhere on their map for the exterminators to work it from', `
    keep(1); st(30); var want = L.use ? L.use.things : null, bad = [];
    for (const t of Use.things) {
      if (!t.text) bad.push(t.name + ' words'); if (!t.spot && !(t.boxes || t.up)) bad.push(t.name + ' spot');
      if (t.kind === 'dark' && t.hide && !t.panels.length) bad.push(t.name + ' panels');
      if (t.kind === 'dark' && t.hide) t.hide.forEach((h, i) => { if (!L.boxes.some(b => b.pat === 4 && b.x0 >= h[0] - 0.01 && b.x1 <= h[3] + 0.01 && b.y0 >= h[1] - 0.01 && b.y1 <= h[4] + 0.01 && b.z0 >= h[2] - 0.01 && b.z1 <= h[5] + 0.01)) bad.push(t.name + ' hide ' + i); });
      if (t.bots) { var j = job(t.name); if (!j || j.spots.length !== t.bots.spots.length) bad.push(t.name + ' bots spots ' + (j ? j.spots.length : 0) + '/' + t.bots.spots.length); }
    }
    return { n: Use.things.length, listed: want ? want.length : null, names: Use.things.map(t => t.name).join(' '), bad, err: ERRORS };`,
    v => v.n === spec.count && (v.listed === null || v.listed === v.n) && !v.bad.length);

  H.test('outside the Deathmatch the room is as it was: no things, and not a box more or less', '?mode=campaign&level=' + level + '&noe', run(`st(10); return { on: Use.active, n: L.boxes.length, things: Use.things.length, err: ERRORS };`),
    v => clean(v) && (level === 'worksite' || (!v.on && v.things === 0)));

  test('he works each thing with the key, from where the exterminators would, and sees its words first', `
    var key = ${JSON.stringify(spec.key || {})}, out = {}, fail = [];
    for (const t of Use.things.slice()) {
      var tries = key[t.name] ? [key[t.name]] : t.bots ? t.bots.spots : null; if (!tries) { fail.push(t.name + ': no spot to try'); continue; }
      var ok = 0;
      for (const s of tries) {
        again(); put(s[0], s[1], s[2]); var did = false;
        for (const m of (s.length > 3 ? [null] : mids(t).sort((a, b) => Math.hypot(a[0] - s[0], a[1] - s[1] - 5, a[2] - s[2]) - Math.hypot(b[0] - s[0], b[1] - s[1] - 5, b[2] - s[2])).slice(0, 12))) {
          for (const c of m ? [m, [clamp(p.x, m[3][0], m[3][3]), clamp(p.y + EYE, m[3][1], m[3][4]), clamp(p.z, m[3][2], m[3][5])]] : [null]) {
            if (c) aim(c[0], c[1], c[2]); else { p.yaw = s[3] * Math.PI / 180; p.pitch = s[4] * Math.PI / 180; }
            J.use = true; st(1); J.use = false; st(1); if (up(t.name)) { did = true; break; }
          }
          if (did) break;
        }
        if (did) ok++; else fail.push(t.name + ' from ' + s.join());
      }
      out[t.name] = ok + '/' + tries.length;
    }
    return { out, fail, err: ERRORS };`, v => !v.fail.length);

  test('what moves is put back as it was: by the next match (even caught half way), and by itself when its time is up; its way is shut meanwhile', `
    again(); var was = shape(), bad = [], n = 0, links = {};
    for (const name of Use.things.filter(t => t.kind === 'move' || t.kind === 'swap').map(t => t.name)) {
      n++; var T0 = Use.thing(name); gone();
      if (!Use.act(name)) { bad.push(name + ' not worked'); continue; } sec((T0.len || 0) + 0.2);
      if (Use.state(name) !== 2) bad.push(name + ' state ' + Use.state(name)); links[name] = Ways.shut ? Object.keys(Ways.shut).length : 0; if (T0.zone && !links[name]) bad.push(name + ' shuts no way');
      again(); if (shape() !== was) bad.push(name + ' not as built after a new match');
      Use.act(name); st(5); again(); if (shape() !== was) bad.push(name + ' not as built, caught moving');
      if (T0.back) { gone(); Use.act(name); sec((T0.len || 0) * 2 + T0.back + 4); if (Use.state(name) !== 0 || shape() !== was) bad.push(name + ' not put back by itself: ' + Use.state(name)); if (Ways.shut) bad.push(name + ' leaves a way shut'); }
      again();
      if (T0.toggle) { gone(); Use.act(name); sec((T0.len || 0) + 0.2); Use.act(name); sec((T0.len || 0) + 0.2); if (Use.state(name) !== 0 || shape() !== was) bad.push(name + ' not put back by the key'); again(); }
    }
    return { n, links, bad, err: ERRORS };`, v => !v.bad.length);

  test('a gun lying on a thing that goes, and one lying where it comes back, is left neither in the air nor inside it', `
    var bad = [], n = 0, rest = k => { var f = raycast(k.x, k.y + 0.5, k.z, 0, -1, 0, 400); return Use.inSolid(k.x, k.y + 0.5, k.z) ? 'inside' : !f || f.t > 4 ? 'in the air ' + (f ? f.t.toFixed(1) : '') : ''; };
    for (const name of Use.things.filter(t => t.kind === 'move' || t.kind === 'swap').map(t => t.name)) {
      again(); var t = Use.thing(name), q = (t.up || t.boxes).filter(b => b.mat !== 'D').sort((a, b) => b.y1 - a.y1)[0]; gone();
      var x = (q.x0 + q.x1) / 2 + 0.3, z = (q.z0 + q.z1) / 2 + 0.3, y0 = topAt(q, x, z), k = { kind: 'health', x, y: topAt(q, x, z) + 1, z, taken: false }; if (rest(k)) continue; pickups.push(k); n++;
      Use.act(name); sec((t.len || 0) + 0.3); var a = rest(k); if (a) bad.push(name + ' gone: ' + a + ' at ' + [k.x, k.y, k.z].map(Math.round)); else if (t.crush && !t.carry && Math.abs(k.y - y0) < 3) bad.push(name + ' gone: not moved');
      if (t.toggle || t.back) { sec((t.back || 0) + (t.len || 0) * 2 + 4); if (Use.state(name) === 2) { Use.act(name); sec((t.len || 0) + 0.3); } a = rest(k); if (a) bad.push(name + ' back: ' + a + ' at ' + [k.x, k.y, k.z].map(Math.round)); }
    }
    return { n, bad, err: ERRORS };`, v => !v.bad.length);

  for (const [name, at] of Object.entries(spec.prey || {}))
    test('an exterminator near ' + name + ', knowing of him where it would get him, goes to it and works it', `
      var [e] = keep(1); quiet(); st(2); var j = job('${name}'); if (!j) return { job: false, err: ERRORS };
      himAt(${at.join(', ')}); var s = j.spots[0], from = null; Use.tune.bots.hear = ${(spec.hear || []).includes(name) ? 400 : 130};
      for (const v of Ways.nodes.slice().sort((a, b) => Math.hypot(a[0] - s[0], a[1] - s[1], a[2] - s[2]) - Math.hypot(b[0] - s[0], b[1] - s[1], b[2] - s[2]))) { if (Math.abs(v[1] - s[1]) > 30 || Math.hypot(v[0] - s[0], v[2] - s[2]) > 150) continue; setB(e, v); if (j.want(e, j.spots) >= 0) { from = v; break; } }
      if (!from) return { job: true, from: false, err: ERRORS };
      var worked = false, f = 0;      // (three goes at it: with him right by it a fight may keep it busy, or carry it off, now and then)
      for (; f < 2160 && !worked; f++) { if (f && f % 720 === 0) { setB(e, from); e.siteT = 0; } himAt(${at.join(', ')}); e.hp = e.maxhp; st(1); worked = up('${name}'); }
      return { job: true, from: from.map(Math.round).join(), worked, secs: +(f / 60).toFixed(1), err: ERRORS };`,
      v => v.job && v.worked);

  test('an exterminator that knows of no one leaves the things alone', `
    var [e] = keep(1); quiet(); gone(); st(2); var any = [];
    for (const j of Use.jobs) { setB(e, node(j.spots[0])); e.siteDark = time + 999; for (var f = 0; f < 90; f++) { G().you.down = true; st(1); } if (up(j.name)) any.push(j.name); }
    return { any, n: Use.jobs.length, err: ERRORS };`, v => !v.any.length && v.n > 0);

  test('two minutes of a match with four exterminators: nothing breaks', `
    var used = {}; Use.tune.bots.cd = 1.5; for (var i = 0; i < 7200; i++) { if (p.hp <= 0) { G().you.down = true; } st(1); for (const t of Use.things) { var u = up(t.name); if (u && !t.was_) used[t.name] = (used[t.name] || 0) + 1; t.was_ = u; } }
    var lost = bots().filter(e => e.y < -260 || !isFinite(e.x)).length;
    return { used, lost, state, frags: G().rows ? G().rows.map(r => r.frags).join() : bots().map(e => e.bot.frags).join(), err: ERRORS };`, v => !v.lost);

  return { test, done: H.done, DM, run, clean };
}
module.exports = { arena, PRE };
