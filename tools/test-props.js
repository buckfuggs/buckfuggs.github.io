// Tests for the models drawn in the place of the rooms' boxes (js/props.js, levels/<level>-models.js; js/render.js's skins) and for the
// round buttons and the reach from close by (js/usables.js): in every level the models find their boxes and are whole, keep to the boxes'
// shape and change no box; a cut shows the boxes again and a new game the model; a thing that is shoved takes its model along; the Use key
// works a thing with a button by standing at it and looking level at it.
// Run:  node tools/test-props.js            one level's: node tools/test-props.js den
'use strict';
const { test, boot, done } = require('./harness');
const one = process.argv[2], LEVELS = ['kitchen', 'house', 'farmhouse', 'den', 'kingdom', 'workshop', 'worksite'].filter(l => !one || l === one);

const SHAPE = `L.boxes.map(b => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, b.mat, b.cut || 0].join()).join('|')`;
for (const l of LEVELS) {
  const mode = '?play&noe&mode=' + (l === 'worksite' ? 'deathmatch' : 'hunt') + '&level=' + l, bare = boot(mode + '&noprops').run(SHAPE);
  test(l + ': every model finds its boxes, is whole, and stays by them (skins, round things, thousands of triangles, cm the furthest reaches out of its boxes); the boxes are those of ?noprops', mode, `(() => {
    let far = 0, who = null, bad = 0, tris = 0;
    for (const k of Props.skins) {
      const h = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const b of k.all) { h[0] = Math.min(h[0], b.x0); h[1] = Math.min(h[1], b.y0); h[2] = Math.min(h[2], b.z0); h[3] = Math.max(h[3], b.x1); h[4] = Math.max(h[4], b.y1); h[5] = Math.max(h[5], b.z1); }
      for (const q of k.parts) {
        if (!(q.v.length > 0) || q.v.length % 24 || !q.c || q.c.some(v => !(v >= 0))) { bad++; continue; } tris += q.v.length / 24;
        for (let i = 0; i < q.v.length; i += 8) for (let a = 0; a < 3; a++) { const v = q.v[i + a]; if (!(Math.abs(v) < 5000)) { bad++; i = 1e9; break; } const o = Math.max(h[a] - v, v - h[a + 3]); if (o > far) { far = o; who = h.map(Math.round).join() + ' axis ' + a; } }
      }
    }
    stDraw(3);
    return { skins: Props.skins.length, rounds: Props.rounds, k: Math.round(tris / 1000), far: +far.toFixed(1), who, bad, missing: Props.missing, shape: ${SHAPE}, off: Props.skins.filter(k => k.off).length, err: ERRORS };
  })()`, v => { const same = v.shape === bare; delete v.shape; v.same = same; return same && v.skins >= 15 && !v.bad && !v.missing.length && v.far <= 45 && !v.off && !v.err.length; });
}

if (!one || one === 'kit') test('the kit: cylinders run from their first end to their second; a round thing of slabs, or of a plus, is one', '?play&noe&mode=hunt&level=den', `(() => {
  const span = (v, a) => { let lo = 1e9, hi = -1e9; for (let i = a; i < v.length; i += 8) { lo = Math.min(lo, v[i]); hi = Math.max(hi, v[i]); } return [lo, hi].map(q => +q.toFixed(2)).join(); };
  // (the wide end tells which way it runs)
  const wide = (v, a, u, at) => { let r = 0; for (let i = 0; i < v.length; i += 8) if (Math.abs(v[i + a] - at) < 0.6) r = Math.max(r, Math.abs(v[i + u])); return r; };
  const X = Props.cylX(10, 30, 0, 0, 5, 1), Z = Props.cylZ(10, 30, 0, 0, 5, 1);
  return { x: span(X, 0), z: span(Z, 2), xw: wide(X, 0, 1, 10) > 4 && wide(X, 0, 1, 30) < 2, zw: wide(Z, 2, 1, 10) > 4 && wide(Z, 2, 1, 30) < 2 };
})()`, v => v.x === '10,30' && v.z === '10,30' && v.xw && v.zw);

if (!one || one === 'cut') test('a cut in a thing shows its boxes in the model\'s place, a new game the model again', '?play&noe&god&mode=hunt&level=house', `(() => {
  // (one of several boxes, and a thing that is one box: its pieces are drawn, and the model hangs on nothing)
  const big = b => b.cut > 0 && b.x1 - b.x0 > 8 && b.y1 - b.y0 > 8, out = [];
  for (const many of [true, false]) {
    const k = Props.skins.find(k => !k.off && (k.boxes.length > 1) === many && k.boxes.some(big)), b = k.boxes.find(big), x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2, seen = () => !k.off && !!k.anchor.chunk;
    const was = seen(), n = Carve.cut([x - 2, y - 2, b.z0 - 1, x + 2, y + 2, b.z1 + 1], { force: true, quiet: true }); R.rebuildWorld(); const cut = seen(); Carve.restore(); R.rebuildWorld(); out.push({ n, was, cut, back: seen() });
  }
  return { out, err: ERRORS };
})()`, v => v.out.every(o => o.n > 0 && o.was && !o.cut && o.back) && !v.err.length);

const DM = '?play&noe&mode=deathmatch&level=';
if (!one || one === 'move') test('the den\'s pizza boxes take their models along: drawn by themselves on the way, in the room\'s own mesh where they land, back at a new game', DM + 'den', `(() => {
  const t = Use.thing('pizza'), ks = [...new Set(t.boxes.map(b => b.skin))], z = () => { const q = ks[0]; const b = q.anchor; return +(b.z0 - q.at[2]).toFixed(1); }, z0 = z();
  let drawn = 0; const m0 = R.mesh; Use.act('pizza', [115, 20, 390]); stDraw(6); const mid = t.boxes.every(b => !b.chunk) && ks.every(k => !k.off && k.ids); st(120); draw(); const z1 = z(), whole = ks.every(k => !k.off && k.anchor.chunk);
  reset(); state = 'play'; stDraw(3);
  return { n: ks.length, z0, z1, mid, whole, back: z(), err: ERRORS };
})()`, v => v.n === 4 && v.z0 === 0 && v.z1 === -44 && v.mid && v.whole && v.back === 0 && !v.err.length);

// each thing with a button (or near): he stands 9 from the middle of its first spot on a side with a clear line, looks level at it, and
// the key works it
for (const [l, names] of [['worksite', null], ['workshop', null], ['den', null], ['kingdom', null], ['kitchen', null]]) if (!one || one === l) test(l + ': every thing with a button, or marked near, is worked by the key from beside it, looking level, not up or down at it; and is drawn while it runs', DM + l, `(() => {
  MODES.deathmatch.safe = 1e9; const out = {}, bots = () => { enemies = enemies.filter(e => !e.bot); }; bots();
  const T = Use.things.filter(t => t.button || t.near).map(t => t.name);
  for (const n of T) {
    reset(); state = 'play'; st(2); bots(); const t = Use.thing(n), hs = !t.spot ? t.boxes.map(b => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1]) : typeof t.spot[0] === 'number' ? [t.spot] : t.spot; let ok = 'no';
    for (const s of (t.bots && t.bots.spots) || [[58, 0, 292]]) for (const h of hs) {
      if (ok !== 'no') break;
      const c = [(h[0] + h[3]) / 2, (h[1] + h[4]) / 2, (h[2] + h[5]) / 2]; p.x = s[0]; p.y = s[1]; p.z = s[2]; p.vx = p.vy = p.vz = 0; p.onGround = true; p.cling = null; p.hp = p.maxhp;
      p.yaw = Math.atan2(Math.max(h[0], Math.min(h[3], p.x)) === p.x ? c[0] - p.x : Math.max(h[0], Math.min(h[3], p.x)) - p.x, -(Math.max(h[2], Math.min(h[5], p.z)) === p.z ? c[2] - p.z : Math.max(h[2], Math.min(h[5], p.z)) - p.z)); p.pitch = 0;
      J.use = true; st(1); J.use = false; if (Use.state(n) || Use.on(n) > 0 || t.cdT > 0) ok = 'yes';
    }
    stDraw(20); out[n] = ok;
  }
  return { out, err: ERRORS };
})()`, v => Object.keys(v.out).length > 0 && Object.values(v.out).every(o => o === 'yes') && !v.err.length);
done();
