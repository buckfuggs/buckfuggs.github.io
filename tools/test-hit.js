// Tests for the red flash of a hit on him (js/core.js flashHit, js/hud.js hitFx; Greg 12-19: "better on-screen indication that I've
// been hit ... like just a flash of red"): in every mode a hit shows red at the edges for HIT.t s, stronger for more hearts, with an
// arc toward where it came from (turning as he turns); a fall shows red from no side; a stomp shows none.
// Run:  node tools/test-hit.js
'use strict';
const { test, done } = require('./harness');

const BODY = `NOE(); deg(0); p.hp = p.maxhp = 99; var sec = n => st(Math.round(n * 60)), r = v => v && { a: +v.a.toFixed(2), ang: v.ang == null ? null : +v.ang.toFixed(2) };
  hurt(1, p.x + 20, p.z); var right = r(hitFx()); drawHud(); sec(0.25); var half = r(hitFx());
  deg(90); var turned = r(hitFx()); deg(0); sec(0.3); var gone = hitFx();
  sec(2); hurt(3, p.x, p.z - 20); var ahead = r(hitFx()); drawHud();
  sec(2); hurt(1, p.x, p.z + 20); var behind = r(hitFx());
  sec(2); p.hitAt = -99; fall(1000); var fell = r(hitFx());
  sec(2); hurt(3, p.x + 20, p.z); p.inv = 0; fall(1000); var bitThenFell = r(hitFx());
  sec(2); hurt(1, p.x + 20, p.z, false); var floor = r(hitFx());
  return { right, half, turned, gone, ahead, behind, fell, bitThenFell, floor, err: ERRORS };`;
const ok = v => !v.err.length && v.right.a === 0.36 && Math.abs(v.right.ang - Math.PI / 2) < 0.05 && v.half.a > 0.15 && v.half.a < 0.22
  && Math.abs(v.turned.ang) < 0.05 && v.gone === null && v.ahead.a > 0.65 && Math.abs(v.ahead.ang) < 0.05 && Math.abs(Math.abs(v.behind.ang) - Math.PI) < 0.05
  && v.fell && v.fell.ang === null && Math.abs(v.bitThenFell.ang - Math.PI / 2) < 0.05 && v.floor.ang === null;

for (const [mode, q] of [['the Campaign', '?mode=campaign'], ['the Hunt', '?mode=hunt&noe'], ['the Deathmatch', '?mode=deathmatch&noe']])
  test('a hit in ' + mode + ': red at the edges (stronger for 3 hearts), fading in ' + 'HIT.t s, the arc toward it (right, ahead, behind; turning with him); a fall: red from no side',
    q, `(() => {${BODY}})()`, ok);

test('on Easy every hit takes one heart and flashes as one; a stomp (safe time, no hurt) flashes nothing',
  '?mode=hunt&noe', `(() => { NOE(); setDifficulty('easy'); p.hp = p.maxhp = 99; hurt(3, p.x + 20, p.z); var easy = +hitFx().a.toFixed(2);
  setDifficulty('normal'); st(120); p.hitAt = -99; p.inv = 0.25; var stomp = hitFx(); return { easy, stomp, err: ERRORS }; })()`,
  v => !v.err.length && v.easy === 0.36 && v.stomp === null);

done();
