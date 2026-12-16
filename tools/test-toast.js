// Tests for js/toast.js, the pickup cards: one card per pickup at the right edge; the same thing again soon joins its card; four
// at most; they fade; every kind of pickup makes one; the long how-to in the bottom panel only the first time.
// Run:  node tools/test-toast.js
'use strict';
process.env.TBH_ONLY = 'rig,models-,nav,audio,ai,modes,ammo,traps,rifle,rocket,house';
const { test, done } = require('./harness');
const FIND = '?mode=hunt&noe&stalker=off', C = '?mode=campaign&noe&at=200,0,200';
const PRE = `
var texts = () => { const out = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'fillText' ? ((s, x, y) => out.push([s, Math.round(x), Math.round(y)])) : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', c, 960, 540); return out; };
var card = c => Toast.text(c).join(' | ');
var cards = () => Toast.cards.map(card);
var lay = k => { k.x = p.x; k.y = p.y + 3; k.z = p.z; if (!pickups.includes(k)) pickups.push(k); st(2); return k; };
`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, opts);

T('Toast.add: a card with its title and second line; it lasts 3.2 s, fades for 0.4 and is gone', C,
  `NOE(); Toast.add({ key: 'a', title: 'THING', sub: 'a line', color: [1, 0, 0] }); st(1); var one = cards(), drawn = texts().filter(t => t[0] === 'THING' || t[0] === 'a line');
   st(60 * 3); var still = Toast.cards.length; st(18); var fading = Toast.cards.length && Toast.cards[0].t > Toast.tune.life; st(20);
   return [one.join(), drawn.length, drawn[0][1] > 700, drawn[0][2] > 50 && drawn[0][2] < 100, still, fading, Toast.cards.length, ERRORS.length];`,
  v => String(v) === 'THING | a line,2,true,true,1,true,0,0');

T('the same key within 2.5 s joins its card (the amounts added up, the time started again); later it is a new card', C,
  `NOE(); var sub = c => '+' + c.n + (c.times > 1 ? ' x' + c.times : ''); Toast.add({ key: 'pins', title: 'PINS', n: 8, sub, bar: [0.2, 0.4] }); st(60);
   Toast.add({ key: 'pins', title: 'PINS', n: 8, sub, bar: [0.4, 0.6] }); var a = cards(), t = Toast.cards[0].t, bar = Toast.cards[0].bar.join(); st(60 * 3);
   Toast.add({ key: 'pins', title: 'PINS', n: 8, sub }); return [a.join(), t < 0.3, bar, Toast.cards.length, cards()[1]];`,
  v => String(v) === 'PINS | +16 x2,true,0.2,0.6,2,PINS | +8');

T('four cards at most: a fifth, and the oldest starts to fade at once; a new game clears them', C,
  `NOE(); for (var i = 0; i < 5; i++) { Toast.add({ key: 'k' + i, title: 'T' + i }); st(6); }
   var n = Toast.cards.length, old = Toast.cards[0].t >= Toast.tune.life, next = Toast.cards[1].t < 1; st(40); var after = cards().join(); reset();
   return [n, old, next, after, Toast.cards.length];`,
  v => String(v) === '5,true,true,T1 | ,T2 | ,T3 | ,T4 | ,0');

T('a refusal is a grey card, and standing on the pack does not count it up', FIND,
  `NOE(); p.weapons.push('rifle'); p.ammo.rifle = 30; var k = lay(Ammo.pack('rifle', 0, 0, 0)); st(30);
   return [k.taken, cards().join(), Toast.cards[0].grey, Toast.cards[0].times, Ammo.toast];`,
  v => String(v) === 'false,PINS FULL | Pin Rifle: 30 of 30,true,1,');

T('an ammo pack: "+8 (18 of 30)" with its bar, two packs become one card, the count by the hearts lights up; a pack for a gun he has not got yet says so too', FIND,
  `NOE(); p.weapons.push('rifle'); p.wi = p.weapons.indexOf('rifle'); p.ammo.rifle = 10; lay(Ammo.pack('rifle', 0, 0, 0)); var a = cards().join(), bar = Toast.cards[0].bar.map(v => +v.toFixed(2)).join();
   var lit = texts().find(t => t[0] === '18 / 30'); lay(Ammo.pack('rifle', 0, 0, 0)); var b = cards().join(); lay(Ammo.pack('rocket', 0, 0, 0));
   return [a, bar, !!lit, b, cards()[1], Ammo.toast.text];`,
  v => String(v) === 'PINS | +8  (18 of 30),0.33,0.6,true,PINS | +16  x2  (26 of 30),BOTTLE ROCKETS | +2  (2 of 8),+2 bottle rockets');

T('a weapon found: its card every time (name, key, a short tip); the long how-to at the bottom only the first time', FIND,
  `NOE(); var g = pickups.find(k => k.kind === 'blaster' && k.find); p.x = g.x; p.y = g.y - 3; p.z = g.z; st(2); var a = cards().join(), said = msg && msg.title;
   msg = null; p.weapons.splice(p.weapons.indexOf('blaster'), 1); p.wi = 0; st(60 * 4); g.taken = false; st(2); var b = cards().join(), again = msg;
   return [a, said, b, again, g.taken];`,
  v => /^ZAPPER \| Key \d  quick, long reach$/.test(v[0]) && v[1] === 'ZAPPER' && v[2] === v[0] && v[3] === null && v[4] === true);

T('a tool found (the hook), a jar of poison, a pack of glue boards: a card each', FIND,
  `NOE(); var g = pickups.find(k => k.kind === 'grapple'); p.x = g.x; p.y = g.y - 3; p.z = g.z; st(2); var a = cards().join(); st(60 * 4);
   lay(Hands.jar(0, 0, 0)); var b = cards().join(); st(60 * 4); var gl = pickups.find(k => k.kind === 'glue'); var c = gl ? (lay(gl), cards().join()) : 'none';
   return [a, b, c, ERRORS.length];`,
  v => v[0] === 'GRAPPLE HOOK | right-click / L2 on wood' && /^BUG POISON \| punches kill for \d+ s$/.test(v[1]) && /^GLUE BOARDS \| \+\d+  \(\d+ in hand\)   T lays one$/.test(v[2]) && v[3] === 0);

T('the campaign: a heart says how many it gave, crumbs count up on one card, a tool has its card and (once) its how-to; nothing lands on the hearts or the bottom panel', '?mode=campaign&noe&at=200,0,200',
  `NOE(); p.hp = 2; lay({ kind: 'health', taken: false }); var a = cards().join(); lay({ kind: 'crumb', taken: false }); lay({ kind: 'crumb', taken: false }); var b = cards()[1];
   lay({ kind: 'jet', taken: false }); var c = cards()[2], said = msg && msg.title; var ys = texts().filter(t => /HEARTS|CRUMB|JETPACK/.test(t[0]) && t[1] > 600).map(t => t[2]);
   return [a, b, c, said, ys.length, Math.min(...ys) > 50, Math.max(...ys) < 300, ERRORS.length];`,
  v => (/^HEARTS \| \+3 hearts  \(5 of \d+\)$/.test(v[0]) && /^CRUMB \| \+2  \(2 of \d+\)$/.test(v[1]) && v[2] === 'JETPACK | hearts full' && v[3] === 'JETPACK' && v[4] === 3 && v[5] && v[6] && v[7] === 0));

done();
