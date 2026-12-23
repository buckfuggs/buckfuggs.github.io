// Tests that no two things of a Deathmatch lie on each other (Greg 12-23: "There's a heart that is taking the footprint of the cling wrap, in
// the worksite ... make sure that there aren't any clashes between item spawn points"): in every arena, with Health pickups on and off, every
// place a thing can ever lie (find places, power-ups, hearts, the thrown things' extra nodes) is `DM.clear` cm or more from every other.
// Run:  node tools/test-spots.js
'use strict';
const { test, done, boot } = require('./harness');
const clean = v => v.err && !v.err.length;
const ARENAS = boot('').run('ARENAS.slice()');
// the places, and each pair of them nearer than `least`; a slot lies on one of the places, so it is looked at apart
const LOOK = `var least = 25, level = (L.pickups || []).filter(k => k.kind === 'health').length, find = () => (L.arena && L.arena.finds) || L.finds || [];
var gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), show = a => a.n + ' ' + [a.x, a.y, a.z].map(v => +v.toFixed(1)).join();
var near = l => { var bad = []; l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (gap(a, b) < least) bad.push(show(a) + ' / ' + show(b) + ': ' + gap(a, b).toFixed(1)); })); return bad; };
var of = sort => GAME.slots.filter(s => s.sort === sort).map(s => ({ n: s.kind || sort, x: s.at.x, y: s.at.y, z: s.at.z }));
var places = () => find().map(f => ({ n: 'find', x: f.x, y: f.y, z: f.z })).concat(of('power'), of('health'), (GAME.game.toss || []).map(f => ({ n: 'toss', x: f.x, y: f.y, z: f.z })));`;

test('all five arenas are looked at', '', `ARENAS.slice()`, v => v.length >= 5 && v.includes('worksite'));
for (const lv of ARENAS) for (const hearts of [true, false])
  test(lv + ', Health pickups ' + (hearts ? 'on' : 'off') + ': no two places nearer than 25 cm, over five deals and as things are taken and come back', '?mode=deathmatch&god&noe&level=' + lv,
    '(() => { ' + LOOK + `S.dmHearts = ${hearts}; var bad = new Set(), n = 0, h = 0, moved = 0;
      for (var i = 0; i < 5; i++) { reset(); state = 'play'; st(2); n = places().length; h = of('health').length; near(places()).forEach(b => bad.add(b)); near(GAME.slots.map(s => ({ n: s.kind || s.sort, x: s.at.x, y: s.at.y, z: s.at.z }))).forEach(b => bad.add(b)); }
      // the thrown things move as they come back: taken over and over, some of the packs with them
      for (i = 0; i < 12; i++) { GAME.slots.forEach((s, j) => { if (s.k && (s.sort === 'thrown' || (s.sort === 'ammo' && (i + j) % 2))) s.k.taken = true; }); st(1); var was = JSON.stringify(of('thrown')); GAME.slots.forEach(s => { if (s.sort === 'thrown') s.wait = 0; }); st(2); if (JSON.stringify(of('thrown')) !== was) moved++; GAME.slots.forEach(s => { if (s.sort !== 'power') s.wait = Math.min(s.wait, 0); });
        near(GAME.slots.map(s => ({ n: s.kind || s.sort, x: s.at.x, y: s.at.y, z: s.at.z }))).forEach(b => bad.add(b)); st(1); }
      return { bad: [...bad], n, hearts: h, level, moved, err: ERRORS }; })()`,
    v => clean(v) && !v.bad.length && v.n >= 15 && v.moved > 0 && v.hearts === (hearts ? v.level : 0));
// (the kitchen's: from the narrow high shelf, with no room beside Extra Strength, to a lower top near by)
for (const lv of ARENAS)
  test(lv + ': a heart that had to move lies on a floor, in the open, where the bots walk to it and back, in the same place every match', '?mode=deathmatch&god&noe&level=' + lv,
    '(() => { ' + LOOK + `S.dmHearts = true; reset(); state = 'play'; st(2); var bad = [], was = JSON.stringify(of('health')), at0 = L.pickups.filter(k => k.kind === 'health'), s0 = Ways.near(L.spawn.x, L.spawn.y, L.spawn.z);
      var moved = of('health').filter(h => !at0.some(q => gap(q, h) < 0.01)), gone = at0.filter(q => !of('health').some(h => gap(q, h) < 0.01)), far = moved.map(h => Math.round(Math.min(...gone.map(q => gap(q, h)))));      // (from the places left empty)
     
      for (var h of moved) { var i = Ways.near(h.x, h.y - 3, h.z), f = raycast(h.x, h.y, h.z, 0, -1, 0, 6);
        if (!f || Math.abs(f.t - 3) > 1.5) bad.push(show(h) + ' no floor'); if (pointSolid(h.x, h.y, h.z)) bad.push(show(h) + ' in a solid'); if (Math.hypot(Ways.nodes[i][0] - h.x, Ways.nodes[i][2] - h.z) >= Bots.tune.itemNode[0]) bad.push(show(h) + ' too far off the map'); if (!Ways.route(s0, i) || !Ways.route(i, s0)) bad.push(show(h) + ' no way'); }
      reset(); state = 'play'; st(2); return { moved: moved.map(show), far, bad, same: was === JSON.stringify(of('health')), err: ERRORS }; })()`,
    v => clean(v) && !v.bad.length && v.same && v.moved.length >= 1 && v.far.every(d => d <= (lv === 'kitchen' ? 145 : 30)));
done();
