// Tests for the secrets (js/secrets.js, levels/house-secrets.js) and the blueprint (js/blueprint.js): each way in opens with the
// use key and lets the player into a space that finds the secret; a knock over one sounds hollow; the ant trail; the movers go
// back when a game starts over; the Hunt counts what was found; the blueprint draws the floor the player is on.
// Run:  node tools/test-secrets.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,ammo,secrets,blueprint';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe&god', ANTS = '?mode=hunt&god';

const PRE = `
var put = (x, y, z, yaw, pitch) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.cling = null; p.hook = null; p.mantle = 0; p.yaw = (yaw || 0) * Math.PI / 180; p.pitch = (pitch || 0) * Math.PI / 180; st(3); };
var use = () => { J.use = true; st(1); };
var walk = (n, jump) => { K.w = true; for (let i = 0; i < n; i++) { if (jump && i === 2) J.jump = true; update(1 / 60); } K.w = false; st(2); };
var mv = n => Secrets.mover(n);
var box0 = n => { const b = L.movers.find(m => m.name === n).parts[0].boxes[0]; return { x0: +b.x0.toFixed(2), y0: +b.y0.toFixed(2), z0: +b.z0.toFixed(2) }; };
var inWorld = n => L.movers.find(m => m.name === n).parts.every(q => q.boxes.every(b => L.boxes.includes(b) && (b.mat === 'D') !== solids.includes(b)));
var found = n => Secrets.found.includes(n);
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('every secret is a space with its loot put in it and a way in that moves, which the cutter cannot cut; the first three are the living room\'s and the workshop\'s', HUNT, run(`
  const loot = Secrets.list.map(s => s.stock.length + ':' + s.stock.every(k => pickups.includes(k) && k.x > s.box[0] && k.x < s.box[3] && k.z > s.box[2] && k.z < s.box[5] && k.y > s.box[1] && k.y < s.box[4]));
  const movers = L.movers.map(m => m.parts.reduce((n, q) => n + q.boxes.length, 0) + ':' + m.parts.every(q => q.boxes.every(b => b.mover === m.name && !b.cut && L.boxes.includes(b))));
  const every = Secrets.list.every(s => L.movers.some(m => m.secret === s.name) && s.stock.length);
  return { n: Secrets.total, names: Secrets.list.slice(0, 3).map(s => s.name).join(), loot: loot.slice(0, 3).join(' '), all: loot.every(l => /true$/.test(l)), movers: movers.slice(0, 3).join(' '), allMovers: movers.every(m => /true$/.test(m)), every, trails: (L.trails || []).length, err: ERRORS };`),
  v => clean(v) && v.n >= 3 && v.names === 'Behind the bookcase,In the chimney,Under a loose board' && v.loot === '2:true 3:true 3:true' && v.all && /^\d+:true 2:true 1:true$/.test(v.movers) && +v.movers.split(':')[0] > 60 && v.allMovers && v.every && v.trails >= 1);

test('every mover opens from where its check says, and the player gets from there into its secret', HUNT, run(`
  const out = [];
  for (const m of L.movers) {
    reset(); st(3); p.gloves = true; const c = m.check;
    put(c.use[0], c.use[1], c.use[2], c.use[3], c.use[4]); use(); let f = 0; while (mv(m.name).state !== 2 && f++ < 400) st(1); st(5);
    put(c.enter[0], c.enter[1], c.enter[2], c.enter[3]); walk(c.frames, c.jump); st(20);
    out.push(m.name + ':' + mv(m.name).state + ':' + found(m.secret));
  }
  return { out: out.join(', '), err: ERRORS };`),
  v => clean(v) && v.out.split(', ').every(s => /:2:true$/.test(s)));

test('behind the bookcase: used from the front it rolls out from the wall, carrying the heart on top and shoving the player back; behind it the hole in the wall leads in, and in there the secret is found', HUNT, run(`
  const at = k => k.kind === 'health' && Math.abs(k.x - 364) < 1 && Math.abs(k.z - 322) < 1, before = box0('the bookcase');
  let heart = pickups.find(at); if (!heart) { heart = { ...L.pickups.find(at), taken: false }; pickups.push(heart); }      // (the deal may have left it out)
  put(364, 0, 344, 0, 10); const z0 = p.z; use(); const moving = mv('the bookcase').state; st(80);
  const after = box0('the bookcase'), shoved = +(p.z - z0).toFixed(1);
  put(341, 0, 316, 0); walk(120);
  return { moving, state: mv('the bookcase').state, dz: +(after.z0 - before.z0).toFixed(2), heart: heart && +heart.z.toFixed(1), shoved, inWorld: inWorld('the bookcase'), zone: GAME.zone(), found: found('Behind the bookcase'), msg: msg && msg.title, err: ERRORS };`),
  v => clean(v) && v.moving === 1 && v.state === 2 && v.dz === 22 && v.heart === 344 && v.shoved > 10 && v.inWorld && v.found && v.msg === 'SECRET FOUND' && v.zone === 'Behind the bookcase');

test('in the chimney: from the mantel the two loose bricks come out over the player’s head and fall to the hearth; he is untouched, and jumps into the hollow behind', HUNT, run(`
  p.gloves = true; put(217, 100.05, 617, 180, 25); const hp = p.hp; use(); st(100);
  const lo = L.movers.find(m => m.name === 'the loose bricks').parts.map(q => +q.boxes[0].y0.toFixed(1)).join(' '), stood = { y: +p.y.toFixed(1), z: +p.z.toFixed(1) };
  walk(90, true);
  return { bricks: lo, stood, hurt: hp - p.hp, found: found('In the chimney'), zone: GAME.zone(), err: ERRORS };`),
  v => clean(v) && v.bricks === '4.1 0.1' && v.stood.y === 100 && Math.abs(v.stood.z - 617) < 0.5 && v.hurt === 0 && v.found && v.zone === 'In the chimney');

test('under a loose board: standing on it, it will not lift; from beside it, it comes up and slides aside (shoving the player off where it lands), and the bay under it is the secret', HUNT, run(`
  put(700, 0.45, 516.5, 0, -60); use(); const onIt = mv('the loose board').state;
  put(700, 0, 527, 0, -35); use(); st(60);
  const b = box0('the loose board'), shoved = +p.z.toFixed(1);
  put(700, 0.5, 516.5, 0); st(60);
  return { onIt, state: mv('the loose board').state, b, shoved, y: +p.y.toFixed(1), found: found('Under a loose board'), err: ERRORS };`),
  v => clean(v) && v.onIt === 0 && v.state === 2 && v.b.y0 === 0.6 && v.b.z0 === 522.65 && v.shoved > 531 && v.y === -13 && v.found);

test('knocking: the use key on the hall wall over the bay behind the bookcase sounds hollow, and says something rattles in there; on a plain stretch of wall it is dull; a punch knocks the same way', HUNT, run(`
  put(340, 0, 289, 180); const a = Secrets.use(), said = msg && msg.sub;
  put(600, 0, 289, 180); const b = Secrets.use();
  const c = Secrets.knock(340, 3, 293);
  let fist = null; const was = Secrets.knock; on('knock', (x, y, z) => { fist = Secrets.knock(x, y, z); });
  put(340, 0, 289, 180); p.weapons = ['hands']; p.wi = 0; p.fireCd = 0; K.fire = true; st(2); K.fire = false; st(2);
  return { a, said, b, c, fist, err: ERRORS };`),
  v => clean(v) && v.a === 'hollow' && v.said === 'Hollow. Something in there rattles.' && v.b === 'dull' && v.c === 'hollow' && v.fist === 'hollow');

test('an open secret sounds no more (Greg 12-18): with the bookcase rolled out and the bay behind it gone into, the use key in there, a punch in there and the use key on the hall wall over it all knock dull, with no hollow sound and nothing said; started over it sounds hollow again, and a secret found but not opened is dull too', HUNT, run(`
  const sounds = [], was = Snd.at; Snd.at = (n, ...a) => { sounds.push(n); return was(n, ...a); };
  put(364, 0, 344, 0, 10); use(); st(80); put(341, 0, 316, 0); walk(120); const inside = found('Behind the bookcase'), at = [p.x, p.y, p.z];
  let m0 = msg; put(at[0], at[1], at[2], 0); const a = Secrets.use(), saidA = msg !== m0 ? msg && msg.sub : null;
  let fist = null; on('knock', (x, y, z) => { fist = Secrets.knock(x, y, z); });
  put(at[0], at[1], at[2], 0); p.weapons = ['hands']; p.wi = 0; p.fireCd = 0; K.fire = true; st(2); K.fire = false; st(2);
  m0 = msg; put(340, 0, 289, 180); const b = Secrets.use(), saidB = msg !== m0 ? msg && msg.sub : null;
  const open = sounds.filter(n => n === 'hollow' || n === 'rattle').length;
  reset(); st(3); const c = Secrets.knock(340, 3, 293);
  Secrets.found.push('Behind the bookcase'); const d = Secrets.knock(340, 3, 293); Snd.at = was;
  return { inside, a, saidA, fist, b, saidB, open, c, d, err: ERRORS };`),
  v => clean(v) && v.inside && v.a === 'dull' && v.saidA === null && v.fist === 'dull' && v.b === 'dull' && v.saidB === null && v.open === 0 && v.c === 'hollow' && v.d === 'dull');

test('the use key reaches only so far: from across the room the bookcase does not move', HUNT, run(`
  put(364, 0, 370, 0, 10); use(); st(30);
  return { state: mv('the bookcase').state, err: ERRORS };`),
  v => clean(v) && v.state === 0);

test('starting over puts every mover back, takes the found ones off the list, and stocks the secrets afresh', HUNT, run(`
  const b0 = box0('the bookcase'), l0 = box0('the loose board');
  put(364, 0, 344, 0, 10); use(); put(700, 0, 527, 0, -35); use(); st(90);
  put(341, 0, 316, 0); walk(120); const f = Secrets.found.length;
  for (const k of Secrets.list[0].stock) k.taken = true;
  reset(); st(3);
  return { f, back: JSON.stringify(box0('the bookcase')) === JSON.stringify(b0) && JSON.stringify(box0('the loose board')) === JSON.stringify(l0), states: L.movers.map(m => mv(m.name).state).join(''),
    inWorld: L.movers.every(m => inWorld(m.name)), found: Secrets.found.length, stocked: Secrets.list.every(s => s.stock.length && s.stock.every(k => !k.taken && pickups.includes(k))),
    dupes: L.boxes.length - new Set(L.boxes).size, err: ERRORS };`),
  v => clean(v) && v.f === 1 && v.back && /^0+$/.test(v.states) && v.inWorld && v.found === 0 && v.stocked && v.dupes === 0);

test('the ant trail: twelve ants walk the path from the crack at the foot of the wall to the loose board and back, keeping to it; no mode counts them', ANTS, run(`
  const ants = Secrets.ants, A = ants.map(e => [e.x, e.z]); st(60);
  const moved = ants.filter((e, i) => Math.hypot(e.x - A[i][0], e.z - A[i][1]) > 3).length;
  const P = L.trails[0].path, off = e => { let d = 1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], ux = b[0] - a[0], uz = b[2] - a[2], t = Math.max(0, Math.min(1, ((e.x - a[0]) * ux + (e.z - a[2]) * uz) / (ux * ux + uz * uz))); d = Math.min(d, Math.hypot(a[0] + ux * t - e.x, a[2] + uz * t - e.z)); } return d; };
  return { n: ants.length, moved, off: +Math.max(...ants.map(off)).toFixed(2), scenery: ants.every(e => e.maggot && e.type === 'ant' && enemies.includes(e)), back: ants.filter(e => e.back).length, err: ERRORS };`),
  v => clean(v) && v.n === 12 && v.moved === 12 && v.off < 0.2 && v.scenery && v.back === 4);

// (the ants once kept their path's lengths under the name the long bugs' body parts have, bug.segs: every ray then "hit" an ant at
// no distance, so a bottle rocket went off in his face and the first shots of any gun were lost on them)
test('the trail ants do not catch shots meant for something else: a ray at the ceiling hits no bug, and no bug carries a body-part list that is not one', ANTS, run(`
  st(10); const up = rayBug(p.x, p.y + EYE, p.z, [0, 1, 0], 600, 0.6), at = Secrets.ants[0], m = mid(at).slice(), d = [m[0] - p.x, m[1] - p.y - EYE, m[2] - p.z], l = Math.hypot(d[0], d[1], d[2]);
  const hit = rayBug(p.x, p.y + EYE, p.z, d.map(v => v / l), 900, 0.6);
  return { up: up && [up.e.type, up.t], hit: hit && hit.e.maggot && hit.t > 5 && Math.abs(hit.t - l) < 8, bad: enemies.filter(e => e.segs && !e.segs.every(Array.isArray)).length, n: Secrets.ants.length, err: ERRORS };`),
  v => clean(v) && v.up === null && v.hit === true && v.bad === 0 && v.n === 12);

test('the Hunt says how many secrets were found, when paused and at the end', HUNT, run(`
  const a = GAME.text('pause')[0]; put(364, 0, 344, 0, 10); use(); st(80); put(341, 0, 316, 0); walk(120);
  return { a, b: GAME.text('pause')[0], win: GAME.text('win')[0], err: ERRORS };`),
  v => clean(v) && /Secrets found: 0 of \d+\.( |$)/.test(v.a) && /Secrets found: 1 of \d+\.( |$)/.test(v.b) && /Secrets found: 1 of \d+\.( |$)/.test(v.win));

test('the blueprint: M puts it up and away; it draws the floor the player is on, the walls solid where the cut goes through them', HUNT, run(`
  J.map = true; st(1); const open = Blueprint.open;
  const f1 = Blueprint.floor(), s = Blueprint.sheet(1), wall = s.cut.some(r => r[1] <= 294 && r[3] >= 294 && r[0] <= 100 && r[2] >= 100);
  fire('hud', hx, 960, 540);
  p.y = 260; const f2 = Blueprint.floor(); fire('hud', hx, 960, 540); p.y = -60; const f0 = Blueprint.floor(); fire('hud', hx, 960, 540); p.y = 0;
  J.map = true; st(1);
  return { open, shut: !Blueprint.open, floors: [f0, f1, f2].join(''), cut: s.cut.length, low: s.low.length, wall, attic: Blueprint.sheet(2).cut.length, crawl: Blueprint.sheet(0).cut.length, err: ERRORS };`),
  v => clean(v) && v.open && v.shut && v.floors === '012' && v.cut > 300 && v.low > 50 && v.wall && v.attic > 10 && v.crawl > 10);

test('a new deal each game: the secrets hold as many hearts, packs and jars in all, in other places; the Hunt lays most of the house\'s heart places, not all', HUNT, run(`
  const kind = k => k.kind === 'health' ? 'h' : k.kind === 'poison' ? 'p' : 'a', want = Secrets.list.flatMap(s => s.loot.map(l => l.kind[0] === 'h' ? 'h' : l.kind[0] === 'p' ? 'p' : 'a')).sort().join('');
  const deals = [], totals = [], hearts = [], places = L.pickups.filter(k => k.kind === 'health').length;
  for (let g = 0; g < 6; g++) {
    if (g) { reset(); st(3); }
    const ks = Secrets.list.map(s => s.stock.map(kind).join('')); deals.push(ks.join(' ')); totals.push(ks.join('').split('').sort().join('') === want);
    hearts.push(pickups.filter(k => k.kind === 'health' && !k.taken && L.pickups.some(q => q.x === k.x && q.y === k.y && q.z === k.z)).length);
  }
  return { totals: totals.every(Boolean), differ: new Set(deals).size > 1, hearts, places, err: ERRORS };`),
  v => clean(v) && v.totals && v.differ && v.hearts.every(n => n === Math.round(v.places * 0.7)));

test('starting over with a mover open tells the world it changed (the bugs\' map, the blueprint): where it stood open and where it is back', HUNT, run(`
  const b = L.movers.find(m => m.name === 'the bookcase').parts[0].boxes, h0 = [Math.min(...b.map(q => q.x0)), Math.min(...b.map(q => q.z0)), Math.max(...b.map(q => q.x1)), Math.max(...b.map(q => q.z1))];
  put(364, 0, 344, 0, 10); use(); st(90); const open = mv('the bookcase').state, seen = []; on('world', h => seen.push(h)); reset(); st(3);
  const covers = seen.some(h => h[0] <= h0[0] && h[3] >= h0[2] && h[2] <= h0[1] && h[5] >= h0[3] + 22);      // the shut place and the open one, 22 out
  return { open, events: seen.length, covers, state: mv('the bookcase').state, err: ERRORS };`),
  v => clean(v) && v.open === 2 && v.covers && v.state === 0);

done();
