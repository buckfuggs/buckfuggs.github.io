// Tests for the small boxes with no lightmap charts (bake.js's bake.small; js/render.js: charted, lightAt, plainCorners, plainLight):
// the bungalow's lightmap keeps a rectangle for every face of every box, 0 0 0 0 for the small ones' faces; the renderer reads no chart
// of a box that has none; lightAt looks past them to the surface under them; and the room draws them with the light under their corners.
// The harness has no pictures, so the lightmap's pixels are made up here (lmPix): any numbers do, as long as they differ from place to place.
// Run:  node tools/test-small.js
'use strict';
process.env.TBH_ONLY = 'house';
const { test, done } = require('./harness');

const PRE = `
// made-up lightmap pixels, different from lumel to lumel, arriving as the real ones do (LGEN: what was kept from before is made again);
// and every call of faceLight or planeLight on a box with no charts noted
var fake = () => { const n = LMAP.size; lmPix = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { lmPix[i * 4] = 30 + (i * 7) % 200; lmPix[i * 4 + 1] = 30 + (i * 13) % 200; lmPix[i * 4 + 2] = 30 + (i * 3) % 200; lmPix[i * 4 + 3] = 255; } LGEN++; };
var bad = 0, calls = 0;
var watch = () => {
  const fl = faceLight, pl = planeLight;
  faceLight = function (s) { calls++; if (!charted(s)) bad++; return fl.apply(null, arguments); };
  planeLight = function (s) { calls++; if (!charted(s)) bad++; return pl.apply(null, arguments); };
};
var big = b => Math.max(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0);
// the small boxes that rest on a solid (lightAt sees only those: the grid's), flat-topped box with charts, with no other top of one
// between it and 1.5 over the small box, nor one as high beside it: [box, the one under it]
var resting = () => {
  const out = [];
  for (const b of L.boxes) {
    if (charted(b)) continue;
    const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; let top = -1e9, under = null, tie = false;
    for (const c of solids) {
      const t = c.planes ? topAt(c, x, z) : c.y1;
      if (c === b || !charted(c) || x < c.x0 || x > c.x1 || z < c.z0 || z > c.z1 || t > b.y1 + 1.5) continue;
      if (t > top) { top = t; under = c; tie = false; } else if (t === top) tie = true;
    }
    if (under && !under.planes && !tie && Math.abs(b.y0 - top) < 0.5) out.push([b, under]);
  }
  return out;
};
`;
const run = body => PRE + '(() => {' + body + '})()';
const Q = '?mode=hunt&level=house&play&noe';

test('bungalow: the lightmap has a rectangle for every face of every box, 0 0 0 0 for the faces of each box of 4 cm or less, and those are the boxes with no charts (boxes, small ones, of them with no charts, other boxes with no charts)', Q, run(`
  const r = LMAP.rects, none = b => [0, 1, 2, 3, 4, 5].every(f => r[(b.bi * 6 + f) * 4 + 2] === 0 && r[(b.bi * 6 + f) * 4 + 3] === 0), some = b => [0, 1, 2, 3, 4, 5].every(f => r[(b.bi * 6 + f) * 4 + 2] >= 2);
  const small = L.boxes.filter(b => !b.planes && big(b) <= 4);
  return { boxes: [LMAP.boxes, L.boxes.length, r.length === (L.boxes.length * 6 + (LMAP.planes || 0)) * 4], small: [LMAP.small, small.length], none: small.filter(none).length, other: L.boxes.filter(b => !small.includes(b) && !some(b)).length,
    agree: L.boxes.every(b => charted(b) === !small.includes(b)), plok: PLOK };`),
  v => v.boxes[0] === v.boxes[1] && v.boxes[2] && v.small[0] === v.small[1] && v.small[0] > 200 && v.none === v.small[0] && v.other === 0 && v.agree && v.plok);

test('bungalow: with the lightmap in, lightAt over a small box gives the light of the surface it rests on, not the flat light used before the lightmap comes; the room re-made reads no chart of a box that has none (boxes checked, of them right, chart reads, of them on a box with none)', Q, run(`
  fake(); watch();
  let n = 0, right = 0, flat = 0;
  for (const [b, c] of resting()) {
    const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, got = lightAt(x, b.y1 + 0.5, z), want = faceLight(c, 2, x, c.y1, z, [0, 0, 0]).map(v => Math.max(0.12, v));
    n++; if (got !== LIT0 && got.every((v, i) => Math.abs(v - want[i]) < 1e-6)) right++; if (got === LIT0) flat++;
  }
  LGEN++; R.rebuildWorld(true);
  for (const e of L.boxes) lightAt((e.x0 + e.x1) / 2, e.y1 + 1, (e.z0 + e.z1) / 2);
  return { n, right, flat, calls, bad, err: ERRORS.length };`),
  v => v.n > 200 && v.right === v.n && v.flat === 0 && v.calls > 5000 && v.bad === 0 && v.err === 0);

test('bungalow: a small box is drawn lit by its vertices (flag 10), each corner with what lightAt finds under it (never darker than its floor of 0.12); a box with charts reads the lightmap (small boxes drawn, vertices of them right, boxes with charts drawn, vertices of them on the lightmap)', Q, run(`
  fake();
  const a = new Float32Array(36 * STRIDE);
  let n = 0, right = 0, all = 0, m = 0, onMap = 0, mall = 0;
  for (const b of L.boxes) {
    if (b.pat === 4 || b.planes || bevOf(b)) continue;
    const k = emitWorldBox(b, a, 0) / STRIDE, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2;
    if (!charted(b)) {
      n++;
      for (let v = 0; v < k; v++) {
        const o = v * STRIDE, want = lightAt(a[o] > cx ? b.x1 : b.x0, a[o + 1] > cy ? b.y1 : b.y0, a[o + 2] > cz ? b.z1 : b.z0); all++;
        if (a[o + 9] === 10 && want.every((c, i) => Math.abs(c - a[o + 12 + i]) < 1e-5) && Math.min(a[o + 12], a[o + 13], a[o + 14]) >= 0.12) right++;
      }
    } else if (m < 500) { m++; for (let v = 0; v < k; v++) { mall++; if (a[v * STRIDE + 9] === 0 && a[v * STRIDE + 12] > 0) onMap++; } }
  }
  return { n, right: right + '/' + all, m, onMap: onMap + '/' + mall };`),
  v => v.n > 200 && v.right.split('/')[0] === v.right.split('/')[1] && +v.right.split('/')[1] === 36 * v.n && v.m === 500 && v.onMap.split('/')[0] === v.onMap.split('/')[1]);

// (?noprops: the small boxes a model stands in for ask for no light)
test('bungalow: the light under a small box\'s corners is kept: re-making the room again asks lightAt nothing, a new lightmap (LGEN) asks again, eight times a box (lightAt calls: the lightmap in, the room again, LGEN again; boxes with no charts that do not glow)', Q + '&noprops', run(`
  let n = 0; const la = lightAt; lightAt = function () { n++; return la.apply(null, arguments); };
  const count = fn => { n = 0; fn(); return n; };
  const first = count(() => { fake(); R.rebuildWorld(true); }), again = count(() => R.rebuildWorld(true)), gen = count(() => { LGEN++; R.rebuildWorld(true); });
  return { calls: [first, again, gen], small: L.boxes.filter(b => !charted(b) && b.pat !== 4).length };`),
  v => v.calls[1] === 0 && v.calls[0] === 8 * v.small && v.calls[2] === 8 * v.small);

done();
