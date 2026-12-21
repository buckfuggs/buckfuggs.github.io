// Buck Fuggs — the damage tilt (Greg 12-17, "a great idea"; Poindexter's table, every number a first guess for Greg to tune by playing).
// In the Hunt each family of bug is soft to some kinds of weapon and tough to others: the right tool does x1.5 of its damage, the wrong
// one x0.5, anything else x1. The Campaign and the Deathmatch are untouched, and so are the big ones (js/prowler.js: they have their own armour
// and weak spots, which still apply on top: the tilt is applied before `e.onDmg`), the Hand Vac, Canned Air, and every source that has no
// class (the cutter, wires, glue, the bug zapper lamp, Hot Sauce).
//
// How it works. A weapon says who made a hit by setting `Hit.by = '<its key>'` on the line before `dmgEnemy` (js/core.js; `Hit.src` holds
// it while the hit is dealt, so a later bonus for a well-placed shot can read the same tag in a 'hit' hook). `dmgEnemy` asks
// `Tilt.apply(bug, damage, by)` for the damage to use. A hit with no tag, or a tag with no class, or a bug with no row, is x1.
//   classes: shock = the Zapper; salt = the Salt Shaker and the Salt Rifle; chem = Bug Spray and the Bug Bomb; pin = the Pin Rifle;
//            blast = the bottle rocket launcher; swat = the swatter; crush = fists, stomping and a pulled-off leg (js/hands.js).
// Tilt.tune: `right`, `wrong`, `classes` (a tag -> its class), `bugs` (a bug type -> { soft, tough }: a class or a list of them),
//   `on` (false: no tilt; `?tilt=off` in the address does that too). Tilt.guide() gives the Pest Guide's lines (the menu's Pests tab,
//   made from the same table, so it can never disagree with it); Tilt.mult(bug, by) the multiple for a pair.
(function () {
  'use strict';
  const P = {
    on: true,
    right: 1.5, wrong: 0.5,
    classes: { blaster: 'shock', scatter: 'salt', saltrifle: 'salt', spray: 'chem', bomb: 'chem', rifle: 'pin', nailer: 'pin', rocket: 'blast', swatter: 'swat', hands: 'crush', stomp: 'crush', leg: 'crush' },
    bugs: {
      ant: { soft: 'chem', tough: 'blast' }, larva: { soft: 'chem', tough: 'blast' }, silverfish: { soft: 'chem', tough: 'blast' },
      roach: { soft: 'salt', tough: 'shock' },
      fly: { soft: ['shock', 'swat'], tough: 'salt' }, moth: { soft: ['shock', 'swat'], tough: 'salt' },
      spider: { soft: 'pin', tough: 'chem' }, centipede: { soft: 'pin', tough: 'chem' },
      spitter: { soft: 'crush', tough: 'chem' },
      brute: { soft: 'blast', tough: ['salt', 'shock'] },
      queen: { soft: 'pin', tough: 'chem' }, widow: { soft: 'pin', tough: 'chem' }
    },
    names: { shock: 'the Zapper', salt: 'salt', chem: 'spray and bug bombs', pin: 'the pin rifle', blast: 'rockets', swat: 'the swatter', crush: 'fists and stomps' }
  };
  const has = (l, c) => l === c || (Array.isArray(l) && l.indexOf(c) >= 0);
  const Tilt = window.Tilt = { tune: P };
  if (params.get('tilt') === 'off') P.on = false;

  // is the tilt in force now: the Hunt only, and not for a big one loose in the house
  const live = e => P.on && GAME === MODES.hunt && !e.prowler && !e.mr;
  Tilt.mult = (e, by) => {
    const f = P.bugs[e.type], c = P.classes[by];
    if (!f || !c) return 1;
    return has(f.soft, c) ? P.right : has(f.tough, c) ? P.wrong : 1;
  };
  Tilt.apply = (e, d, by) => (by && live(e)) ? d * Tilt.mult(e, by) : d;

  // the Pest Guide: one line per family (the bugs that share a row share a line), from the table
  const list = l => (Array.isArray(l) ? l : [l]).map(c => P.names[c] || c).join(', ');
  Tilt.guide = () => {
    const rows = [], seen = {};
    for (const type in P.bugs) {
      const f = P.bugs[type], key = JSON.stringify(f);
      if (seen[key] === undefined) { seen[key] = rows.length; rows.push({ f, kinds: [] }); }
      rows[seen[key]].kinds.push(BUGNAME[type] || type);
    }
    return rows.map(r => ({ kinds: r.kinds.join(', '), good: list(r.f.soft), poor: list(r.f.tough), text: r.kinds.join(', ') + ': good against ' + list(r.f.soft) + '; poor against ' + list(r.f.tough) + '.' }));
  };
  // drawn into the menu's Pests tab (index.html #pestguide), if it is there
  try {
    const el = typeof document !== 'undefined' && document.getElementById && document.getElementById('pestguide');
    if (el && el.appendChild && document.createElement) {
      for (const g of Tilt.guide()) {
        const row = document.createElement('div'); row.className = 'pest';
        const a = document.createElement('b'); a.textContent = g.kinds;
        const b = document.createElement('span'); b.textContent = 'good against ' + g.good + '; poor against ' + g.poor + '.';
        row.appendChild(a); row.appendChild(b); el.appendChild(row);
      }
    }
  } catch (e) { oops('pest guide', e); }
})();
