// Tests for js/remains.js: dying in the Hunt leaves his found weapons, ammo and glue boards in one pile where he fell, to be got
// back within a window; after it the pile is carried off to a far find place. He keeps the fists, the cutter and the tools.
// Run:  node tools/test-remains.js
'use strict';
process.env.TBH_ONLY = 'rig,models-,nav,audio,ai,carve,modes,ammo,traps,rifle,rocket,blueprint,house';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe&stalker=off';
const PRE = `
var hudText = () => { const out = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'fillText' ? (s => out.push(String(s))) : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', c, 960, 540); return out; };
var NOE0 = NOE; NOE = () => { NOE0(); for (const k of pickups) k.taken = true; };      // (and nothing lying about to be picked up by accident)
var spots = () => L.finds.filter(f => f.foot && !pointSolid(f.x, f.y, f.z));
var put = s => { p.x = s.x; p.y = s.y - 3; p.z = s.z; p.vx = p.vy = p.vz = 0; p.onGround = true; st(2); };
var arm = () => { p.weapons.push('rifle', 'blaster'); p.ammo.rifle = 7; p.ammo.blaster = 123; p.ammo.rocket = 2; p.glue = 3; p.wi = p.weapons.indexOf('rifle'); p.gloves = p.grapple = p.jet = true; };
var kill = () => { p.inv = 0; p.hp = 1; hurt(5, p.x + 1, p.z); };
var far = (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
var onto = r => { p.x = r.x; p.y = r.y - 3; p.z = r.z; p.vx = p.vy = p.vz = 0; st(2); };
`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, opts);

T('a death in the Hunt: the found guns, all the ammo and the glue boards lie in one pile where he fell; he keeps the fists, the cutter and his tools; the poison is lost', HUNT,
  `NOE(); arm(); Hands.poison = 20; var s = spots()[3]; put(s); var was = { x: p.x, y: p.y, z: p.z }; kill();
   var r = Remains.list[0];
   return { n: Remains.list.length, bodies: Remains.bodies.length, kept: p.weapons.join(), hand: p.weapons[p.wi], ammo: Object.values(p.ammo).every(n => n === 0), glue: p.glue, tools: [p.gloves, p.grapple, p.jet].join(),
     poison: Hands.poison, kit: [r.kit.weapons.join(), r.kit.ammo.rifle, r.kit.ammo.blaster, r.kit.ammo.rocket, r.kit.glue, r.kit.hand].join(), off: far(r, { x: was.x, y: was.y + 3, z: was.z }), inList: pickups.includes(r),
     back: far(p, p.cp), hp: p.hp === p.maxhp, says: [msg.title, msg.sub], left: r.left, err: ERRORS };`,
  v => v.err.length === 0 && v.n === 1 && v.bodies === 1 && v.kept === (v.kept.includes('cutter') ? 'hands,cutter' : 'hands') && v.hand === 'hands' && v.ammo && v.glue === 0 && v.tools === 'true,true,true' && v.poison === 0
    && v.kit === 'rifle,blaster,7,123,2,3,rifle' && v.off <= 30 && v.inList && v.back === 0 && v.hp && v.says[0] === 'SQUISHED' && /Your things are where you fell\. You have 2 minutes/.test(v.says[1]) && v.left === 120);

T('dead beside the last tool or gun he picked up (where he comes back), he comes back where he came in instead, not onto the pile; that once only', HUNT,
  `NOE(); arm(); var s = spots()[3]; put(s); var cp = { x: p.x, y: p.y, z: p.z }; p.cp = cp; kill(); var r = Remains.list[0]; st(60);
   var first = { taken: r.taken, at: far(p, L.spawn), pile: far(p, r), cp: p.cp === cp };
   onto(r); st(5); put(spots()[5]); kill(); st(30);
   return { first, second: far(p, cp), err: ERRORS };`,
  v => v.err.length === 0 && !v.first.taken && v.first.at < 10 && v.first.pile > 200 && v.first.cp && v.second === 0);

T('dead by the door where he came in, he comes back at the nearest place on foot 2 m or more from the pile', HUNT,
  `NOE(); arm(); p.x = L.spawn.x; p.y = L.spawn.y; p.z = L.spawn.z; p.vx = p.vy = p.vz = 0; st(30); p.cp = { x: L.spawn.x, y: L.spawn.y, z: L.spawn.z };
   kill(); var r = Remains.list[0]; st(60);
   return { taken: r.taken, pile: far(p, r), foot: L.finds.some(f => f.foot && Math.hypot(f.x - p.x, f.z - p.z) < 3), err: ERRORS };`,
  v => v.err.length === 0 && !v.taken && v.pile >= 200 && v.foot);

T('walking back onto it: everything back with the ammo exactly as it was (plus what he picked up since, to the gun\'s most), the gun back in hand, cards and "GOT IT ALL BACK"; the body stays a minute more', HUNT,
  `NOE(); arm(); put(spots()[3]); kill(); var r = Remains.list[0]; Ammo.give('rifle', 5); Ammo.give('blaster', 150); st(60 * 10); onto(r);
   var a = { weapons: p.weapons.slice().sort().join(), hand: p.weapons[p.wi], rifle: p.ammo.rifle, blaster: p.ammo.blaster, rocket: p.ammo.rocket, glue: p.glue, taken: r.taken, list: Remains.list.length, bodies: Remains.bodies.length,
     says: msg.title, cards: Toast.cards.map(c => Toast.text(c)[0]).join() };
   st(60 * 55); var still = Remains.bodies.length; st(60 * 8);
   return { ...a, still, later: Remains.bodies.length, err: ERRORS };`,
  v => v.err.length === 0 && /blaster/.test(v.weapons) && /rifle/.test(v.weapons) && v.hand === 'rifle' && v.rifle === 12 && v.blaster === 200 && v.rocket === 2 && v.glue === 3 && v.taken && v.list === 0 && v.bodies === 1
    && v.says === 'GOT IT ALL BACK' && /PIN RIFLE/.test(v.cards) && /GLUE BOARDS/.test(v.cards) && v.still === 1 && v.later === 0);

T('the window: 2 minutes on normal (3 on easy, 1.5 on hard); when it runs out the pile is carried off to a far find place, he is told the room, and it waits there for good', HUNT,
  `NOE(); arm(); put(spots()[3]); kill(); var r = Remains.list[0], at0 = { x: r.x, y: r.y, z: r.z }; st(60 * 119); var before = [r.carried, Math.round(r.left)];
   st(60 * 2); var after = { carried: r.carried, left: r.left, moved: far(r, at0), find: L.finds.some(f => f.x === r.x && f.y === r.y && f.z === r.z), tier: (L.finds.find(f => f.x === r.x && f.z === r.z) || {}).tier, at: r.at, says: [msg.title, msg.sub], list: Remains.list.length };
   st(60 * 20); var waits = Remains.list.length === 1 && !r.taken; onto(r); var got = [r.taken, p.weapons.includes('rifle'), p.ammo.rifle];
   S.diff = 'easy'; arm(); put(spots()[3]); kill(); var easy = Remains.list[0].left; onto(Remains.list[0]); S.diff = 'hard'; put(spots()[3]); kill(); var hard = Remains.list[0].left; S.diff = 'normal';
   return { before, after, waits, got, easy, hard, err: ERRORS };`,
  v => v.err.length === 0 && String(v.before) === 'false,1' && v.after.carried && v.after.left === Infinity && v.after.moved > 100 && v.after.find && v.after.tier === 3 && v.after.at && v.after.says[0] === 'YOUR THINGS WERE CARRIED OFF'
    && v.after.says[1].includes(v.after.at.toLowerCase()) && v.after.list === 1 && v.waits && String(v.got) === 'true,true,7' && v.easy === 180 && v.hard === 90);

T('a second death before the first pile is got back: two piles, each with its own time; a fourth sends the oldest off at once; the line at the top shows the nearest and "+1"', HUNT,
  `NOE(); arm(); var ss = spots(); put(ss[3]); kill(); st(60 * 20); p.weapons.push('scatter'); p.ammo.scatter = 9; put(ss[6]); kill();
   var two = Remains.list.map(r => [r.kit.weapons.join('+'), Math.round(r.left)].join(':')).join(), hud = hudText().find(t => /^YOUR THINGS/.test(t));
   put(ss[1]); kill(); var third = Remains.list.length, bodies = Remains.bodies.length; p.weapons.push('plasma'); put(ss[2]); kill(); p.weapons.push('spray'); put(ss[4]); kill();
   return { two, hud, third, bodies, n: Remains.list.length, first: Remains.list[0].carried, kits: Remains.list.map(r => r.kit.weapons.join('+')).join(), nb: Remains.bodies.length, err: ERRORS };`,
  v => v.err.length === 0 && v.two === 'rifle+blaster:100,scatter:120' && /^YOUR THINGS \d:\d\d   \d+ cm(, up|, down)?   \+1$/.test(v.hud) && v.third === 2 && v.bodies === 3 && v.n === 4 && v.first === true && v.kits === 'rifle+blaster,scatter,plasma,spray' && v.nb === 3);

T('with only his fists (and no glue boards left) there is a body but no pile, and the old words', HUNT,
  `NOE(); p.glue = 0; put(spots()[3]); kill(); return [Remains.list.length, Remains.bodies.length, msg.title, msg.sub, p.weapons.includes('hands'), ERRORS.length];`,
  v => v[0] === 0 && v[1] === 1 && v[2] === 'SQUISHED' && /Back to where you came in/.test(v[3]) && v[4] && v[5] === 0);

T('a fall out of the world: the pile is at the last place he stood safely; a death in the air: on the floor under him; over something hot: beside it', HUNT,
  `NOE(); arm(); var s = spots()[3]; put(s); st(40); var safe = { x: p.x, y: p.y + 3, z: p.z }; p.y = KILLY - 5; st(2); var r = Remains.list[0]; var fell = [far(r, safe), p.hp === p.maxhp, far(p, p.cp)];
   onto(r); put(s); p.y += 40; p.onGround = false; kill(); var r2 = Remains.list[0], air = [Math.round(Math.hypot(r2.x - s.x, r2.z - s.z)), Math.round(r2.y - s.y)]; onto(r2);
   put(s); st(40); var hot = addBox({ x0: p.x - 8, x1: p.x + 8, y0: p.y, y1: p.y + 0.4, z0: p.z - 8, z1: p.z + 8, mat: 'H' }); p.y += 0.5; kill(); var r3 = Remains.list[0];
   var f = raycast(r3.x, r3.y, r3.z, 0, -1, 0, 20);
   return { fell, air, hot: [f && f.b !== hot, Math.round(Math.hypot(r3.x - s.x, r3.z - s.z)) <= 30, Math.round(f.t)], err: ERRORS };`,
  v => v.err.length === 0 && String(v.fell) === '0,true,0' && String(v.air) === '0,0' && String(v.hot) === 'true,true,3');

T('while a pile waits, kills leave ammo for its guns as if he had them; the tracker rings it and the blueprint pins it', HUNT,
  `NOE(); arm(); put(spots()[3]); var none = Ammo.hungry().length; kill(); var h = Ammo.hungry().slice().sort().join(), guns = Remains.guns().join();
   var pins = Blueprint.pins.reduce((a, f) => a.concat(f()), []), ring = 0;
   var c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'stroke' ? (() => { if (t.strokeStyle === '#ffd95a') ring++; }) : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', c, 960, 540);
   var bt = Remains.bait(p.x, p.y, p.z), bait = bt === Remains.list[0] || bt === Remains.bodies[0]; onto(Remains.list[0]);
   return { none, h, guns, pins: pins.map(m => m.text).join(), ring, bait, after: Blueprint.pins.reduce((a, f) => a.concat(f()), []).length, err: ERRORS };`,
  v => v.err.length === 0 && v.none === 2 && v.h === 'blaster,rifle' && v.guns === 'rifle,blaster' && v.pins === 'YOUR THINGS' && v.ring === 1 && v.bait && v.after === 0);

T('the small bugs nearest the body, minding their own business, are sent to feed at it (none on easy), and let go when the pile is taken', HUNT,
  `NOE(); arm(); var s = spots()[3]; put(s); var bs = []; for (var i = 0; i < 7; i++) bs.push(AI.spawn(i < 6 ? 'roach' : 'spider', s.x + 30 + i * 9, s.y - 3, s.z + 20)); st(5); for (var b of bs) if (b.ai) b.ai.awake = false;
   kill(); var r = Remains.list[0], fed = bs.filter(b => b.food), spider = !!bs[6].food, at = fed.every(b => b.food.x === r.body.x && b.food.z === r.body.z);
   onto(r); var freed = bs.filter(b => b.food || b.fed).length;
   S.diff = 'easy'; arm(); put(s); for (var b of bs) if (b.ai) b.ai.awake = false; kill(); var easy = bs.filter(b => b.food).length; S.diff = 'normal';
   return { fed: fed.length, spider, at, freed, easy, err: ERRORS };`,
  v => v.err.length === 0 && v.fed === 4 && !v.spider && v.at && v.freed === 0 && v.easy === 0);

T('it is drawn without a hitch: the pile, its marker, the body, the line at the top', HUNT,
  `NOE(); arm(); put(spots()[3]); kill(); onto({ x: Remains.list[0].x + 20, y: Remains.list[0].y, z: Remains.list[0].z }); stDraw(5); return [Remains.list.length, ERRORS.length];`,
  v => String(v) === '1,0');

T('the Campaign and Waves are as they were: nothing is dropped', '?mode=campaign&noe&at=200,0,200',
  `NOE(); p.weapons.push('scatter'); p.inv = 0; p.hp = 1; hurt(5, p.x + 1, p.z); return [p.weapons.join(), Remains.list.length, Remains.bodies.length, msg.title, ERRORS.length];`,
  v => /scatter/.test(v[0]) && v[1] === 0 && v[2] === 0 && v[3] === 'SQUISHED' && v[4] === 0, { only: 'audio' });
T('Waves: a fall with hearts to spare drops nothing', '?mode=waves&noe',
  `NOE(); var w = p.weapons.join(); p.y = KILLY - 5; st(2); return [p.weapons.join() === w, Remains.list.length, Remains.bodies.length, ERRORS.length];`,
  v => String(v) === 'true,0,0,0');

done();
