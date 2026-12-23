// Tests of drawing the meshes many at a time (js/render.js, program 3: ANGLE_instanced_arrays), run on a stand-in WebGL context
// that keeps the state the game sets (buffers, attribute pointers, divisors, uniforms, the bound texture, blending) and works out, for
// every draw call, the meshes it draws and with what (matrix, tint, light, gloss, glow, alpha). The same scene drawn with the
// extension and without it must draw the very same meshes the same way: the solid ones in any order but each mesh and texture's
// copies in the order queued, the see-through ones in exactly the same order. Also: the number of calls a frame, the fallback,
// the grouping itself, the attribute divisors put back before the room is drawn, and the bodies stomped flat (js/kills.js).
//   node tools/test-instancing.js
'use strict';
process.env.TBH_ONLY = 'rig,models-,kills';
const { boot } = require('./harness');

let fails = 0, count = 0;
function check(name, fn) {
  count++;
  let pass = false, info;
  try { const r = fn(); pass = !!r.pass; info = r.info; } catch (e) { info = 'ERROR ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | '); }
  if (!pass) fails++;
  console.log((pass ? 'ok   ' : 'FAIL ') + name + '  ' + (typeof info === 'string' ? info : JSON.stringify(info)));
}

// ---- the stand-in context. inst: offer ANGLE_instanced_arrays; attribs: MAX_VERTEX_ATTRIBS ----
function makeGL({ inst = true, attribs = 16 } = {}) {
  const K = {}; let nk = 0x1000;
  const konst = name => K[name] || (K[name] = ++nk);
  const S = {
    frames: [], bad: [], unknown: new Set(),
    buf: null, prog: null, unit: 0, tex: [], blend: false, depthMask: true,
    at: Array.from({ length: 16 }, () => ({ on: false, buf: null, size: 0, stride: 0, off: 0, div: 0 }))
  };
  let ids = 0, texIds = 0;
  const frame =() => S.frames[S.frames.length - 1];
  const kindOf = pr => pr.names.aCol !== undefined ? 'world' : pr.names.aM !== undefined ? 'inst' : 'mesh';
  // what a draw draws: for the mesh programs one item a copy, read from the uniforms or from the per-copy attributes
  function items(pr, first, cnt, n) {
    const u = pr.u, view = [...(u.uVP || []), ...(u.uEye || []), ...(u.uLook || []), u.uFl].map(v => +(+v).toFixed(4)).join(',');
    const base = { first, count: cnt, tex: (S.tex[0] || {}).id, blend: S.blend, depthMask: S.depthMask, view };
    if (pr.kind === 'mesh') return [{ ...base, M: Array.from(u.uM), tint: Array.from(u.uTint), lit: Array.from(u.uLit), gloss: u.uGloss, glow: u.uGlow, alpha: u.uAlpha }];
    const rd = (l, j, c) => { const a = S.at[l], d = a.buf.data, i = (a.off + j * a.stride) / 4 + c; if (i >= d.length) throw new Error('instance data read past the buffer, location ' + l); return d[i]; };
    const out = [];
    for (let j = 0; j < n; j++) {
      const M = []; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) M.push(rd(3 + c, j, r));
      out.push({ ...base, M, tint: [0, 1, 2].map(c => rd(7, j, c)), lit: [0, 1, 2].map(c => rd(8, j, c)), gloss: rd(9, j, 2), glow: rd(9, j, 0), alpha: rd(9, j, 1) });
    }
    return out;
  }
  // the state a draw needs: the room's locations 0-5 as arrays stepping per vertex and nothing else on; a mesh program's 0-2, and
  // program 3's 3-9 stepping per copy, and nothing else
  function validate(pr, instanced) {
    const want = pr.kind === 'world' ? { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } : pr.kind === 'mesh' ? { 0: 0, 1: 0, 2: 0 } : { 0: 0, 1: 0, 2: 0, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 };
    for (let l = 0; l < 16; l++) {
      const a = S.at[l], w = want[l];
      if (w === undefined) { if (a.on) S.bad.push(pr.kind + ' draw with location ' + l + ' on'); continue; }
      if (!a.on) S.bad.push(pr.kind + ' draw with location ' + l + ' off');
      if (a.div !== w) S.bad.push(pr.kind + ' draw with location ' + l + ' divisor ' + a.div);
    }
    if (instanced !== (pr.kind === 'inst')) S.bad.push(pr.kind + (instanced ? ' drawn instanced' : ' drawn one by one'));
  }
  function draw(first, cnt, n, instanced) {
    const pr = S.prog, f = frame();
    if (!f) return;
    validate(pr, instanced);
    f.calls++;
    if (pr.kind === 'world') f.world.push(first + ':' + cnt + ':' + (S.tex[0] || {}).id); else f.items.push(...items(pr, first, cnt, n));
  }
  const ext = {
    vertexAttribDivisorANGLE(l, d) { S.at[l].div = d; },
    drawArraysInstancedANGLE(mode, first, cnt, n) { draw(first, cnt, n, true); }
  };
  const api = {
    getExtension: name => name === 'ANGLE_instanced_arrays' && inst ? ext : null,
    getParameter: p => p === konst('MAX_VERTEX_ATTRIBS') ? attribs : 0,
    createShader: type => ({ type, src: '' }), shaderSource(s, src) { s.src = src; }, compileShader() {}, getShaderParameter: () => true, getShaderInfoLog: () => '',
    createProgram: () => ({ id: ++ids, sh: [], names: {}, u: {} }), attachShader(pr, s) { pr.sh.push(s); }, bindAttribLocation(pr, l, n) { pr.names[n] = l; },
    linkProgram(pr) { pr.kind = kindOf(pr); }, getProgramParameter: () => true, getProgramInfoLog: () => '',
    useProgram(pr) { S.prog = pr; }, getUniformLocation: (pr, name) => ({ pr, name }),
    uniform1i(l, v) { l.pr.u[l.name] = v; }, uniform1f(l, v) { l.pr.u[l.name] = v; }, uniform3f(l, a, b, c) { l.pr.u[l.name] = [a, b, c]; },
    uniform3fv(l, v) { l.pr.u[l.name] = Array.from(v); }, uniformMatrix4fv(l, t, v) { l.pr.u[l.name] = Float32Array.from(v); },
    createBuffer: () => ({ id: ++ids, data: new Float32Array(0) }), bindBuffer(t, b) { S.buf = b; },
    bufferData(t, d) { if (S.buf) S.buf.data = ArrayBuffer.isView(d) ? Float32Array.from(d) : new Float32Array(0); },
    enableVertexAttribArray(l) { S.at[l].on = true; }, disableVertexAttribArray(l) { S.at[l].on = false; },
    vertexAttribPointer(l, size, type, norm, stride, off) { Object.assign(S.at[l], { buf: S.buf, size, stride, off }); },
    createTexture: () => ({ id: ++texIds }),      // (counted apart: program 3's extra buffer and program must not shift them) activeTexture(u) { S.unit = u - konst('TEXTURE0'); }, bindTexture(t, x) { S.tex[S.unit] = x; },
    texImage2D() {}, texParameteri() {}, texParameterf() {}, generateMipmap() {}, pixelStorei() {},
    enable(c) { if (c === konst('BLEND')) S.blend = true; }, disable(c) { if (c === konst('BLEND')) S.blend = false; }, depthMask(v) { S.depthMask = v; },
    blendFunc() {}, viewport() {}, clearColor() {},
    clear(m) { if (m & konst('COLOR_BUFFER_BIT')) S.frames.push({ calls: 0, items: [], world: [] }); },
    drawArrays(mode, first, cnt) { draw(first, cnt, 1, false); },
    getError: () => 0, finish() {}, flush() {}
  };
  // the constants: a number each (COLOR_BUFFER_BIT and DEPTH_BUFFER_BIT bits of their own)
  K.COLOR_BUFFER_BIT = 0x4000; K.DEPTH_BUFFER_BIT = 0x100; K.TEXTURE0 = 0x84C0;
  for (let i = 1; i < 8; i++) K['TEXTURE' + i] = 0x84C0 + i;
  const gl = new Proxy(api, { get: (t, k) => typeof k !== 'string' ? undefined : k in t ? t[k] : /^[A-Z0-9_]+$/.test(k) ? konst(k) : (S.unknown.add(k), () => {}) });
  return { gl, S, last: () => frame() };
}

// run a page on a stand-in, step it, draw it n times; the last frame's record (and the boot, the stand-in)
function scene(query, setup, opts = {}, n = 6) {
  const G = makeGL(opts), b = boot(query, { gl: G.gl });
  if (b.errors.length) throw new Error(b.errors.join(' ; '));
  if (setup) b.run(setup);
  b.run(`stDraw(${n})`);
  const errs = b.run('ERRORS.slice(0, 3)');
  if (errs.length) throw new Error('ERRORS: ' + errs.join(' ; '));
  return { G, b, f: G.last() };
}
const meshCalls = f => f.calls - f.world.length;
const key = it => [it.view, it.first, it.count, it.tex, it.blend, it.depthMask, it.M.join(','), it.tint.join(','), it.lit.join(','), it.gloss, it.glow, it.alpha].join('|');
// the same meshes drawn the same way: solid ones as a set, but each mesh-and-texture's copies in the same order; see-through ones in order
function same(a, b) {
  if (a.items.length !== b.items.length) return 'items ' + a.items.length + ' vs ' + b.items.length;
  if (a.world.join(' ') !== b.world.join(' ')) return 'the room and the per-frame boxes were drawn differently';
  const by = (items, solid) => { const m = new Map(); for (const it of items) if (it.blend !== solid) { const g = [it.view, it.first, it.count, it.tex].join('|'); if (!m.has(g)) m.set(g, []); m.get(g).push(key(it)); } return m; };
  const sa = by(a.items, false), sb = by(b.items, false);
  if (sa.size !== sb.size) return 'solid groups ' + sa.size + ' vs ' + sb.size;
  for (const [g, l] of sa) { const o = sb.get(g); if (!o || o.join('\n') !== l.join('\n')) return 'solid group ' + g.split('|').slice(1).join('|') + ' differs'; }
  const ta = a.items.filter(it => it.blend).map(key), tb = b.items.filter(it => it.blend).map(key);
  if (ta.join('\n') !== tb.join('\n')) return 'see-through ones differ (' + ta.length + ' vs ' + tb.length + ')';
  return null;
}

const KITCHEN = '?play&god&noe&all&at=300,0,215&look=0,-14';
// rows of roaches in front of the start
const roaches = n => '&bugs=' + Array.from({ length: n }, (_, i) => `roach@${270 + (i % 8) * 8},0,${190 - Math.floor(i / 8) * 9}@yaw=${(i * 37) % 360}`).join(';');
const MIXED = '&bugs=roach@300,0,185;roach@290,0,176@yaw=40;spider@313,0,178;ant@296,0,196;ant@300,0,197;ant@304,0,196;brute@284,0,160;fly@306,7,192;spitter@318,0,164;larva@293,0,201;queen@330,0,120';
const BODIES = `{ const e = spawn('roach', 303, 0, 202, { brain: 'pose' }); e.squashed = true; dmgEnemy(e, 1e9); const f = spawn('spider', 294, 0, 205, { brain: 'pose' }); f.squashed = true; dmgEnemy(f, 1e9);
  dmgEnemy(spawn('ant', 300, 0, 200, { brain: 'pose' }), 1e9); }`;

check('the instanced program shades exactly as the one-at-a-time one (one main for both)', () => {
  const src = boot(KITCHEN, { gl: makeGL().gl }).run('[MFS(LAMP_GLSL), IFS(LAMP_GLSL), MFS(SHADE_GLSL), IFS(SHADE_GLSL)]');      // (the plain lamps' form, and the one a wall stops)
  const main = s => s.slice(s.indexOf('void main(){'));
  return { pass: main(src[0]) === main(src[1]) && main(src[2]) === main(src[3]) && main(src[0]) === main(src[2]) && /#define uAlpha vMisc\.y/.test(src[1]), info: main(src[0]).length + ' characters of main' };
});

let inst40, one40;
check('40 roaches: the meshes take a few calls instanced, one each without', () => {
  inst40 = scene(KITCHEN + roaches(40)); one40 = scene(KITCHEN + roaches(40), null, { inst: false });
  const a = inst40.f, b = one40.f, bugs = inst40.b.run('enemies.length');
  return { pass: bugs === 40 && meshCalls(a) * 5 < meshCalls(b) && b.items.length === a.items.length && !inst40.G.S.bad.length && !one40.G.S.bad.length,
    info: { bugs, meshesDrawn: a.items.length, callsInstanced: a.calls, callsOneEach: b.calls, meshCallsInstanced: meshCalls(a), meshCallsOneEach: meshCalls(b), bad: inst40.G.S.bad.slice(0, 2) } };
});
check('more roaches of one kind do not add calls (10 vs 40)', () => {
  const ten = scene(KITCHEN + roaches(10)).f, a = inst40.f;
  return { pass: meshCalls(a) <= meshCalls(ten) + 2 && a.items.length > ten.items.length * 3, info: { meshCalls10: meshCalls(ten), meshCalls40: meshCalls(a), meshes10: ten.items.length, meshes40: a.items.length } };
});
check('40 roaches: the same meshes drawn the same way with and without instancing', () => {
  const d = same(inst40.f, one40.f);
  return { pass: !d, info: d || inst40.f.items.length + ' meshes, ' + inst40.f.items.filter(i => i.blend).length + ' see-through' };
});
check('mixed kinds, the hand in view: the same with and without', () => {
  const a = scene(KITCHEN + MIXED, null, {}, 30), b = scene(KITCHEN + MIXED, null, { inst: false }, 30), d = same(a.f, b.f);
  return { pass: !d && !a.G.S.bad.length && !b.G.S.bad.length, info: d || { meshes: a.f.items.length, seeThrough: a.f.items.filter(i => i.blend).length, views: new Set(a.f.items.map(i => i.view)).size, calls: [a.f.calls, b.f.calls], bad: a.G.S.bad.slice(0, 2) } };
});
check('bodies, splats and chips, two stomped flat: the same with and without', () => {
  const a = scene(KITCHEN, BODIES, {}, 40), b = scene(KITCHEN, BODIES, { inst: false }, 40), d = same(a.f, b.f);
  return { pass: !d && a.b.run('corpses.length') === 3 && !a.G.S.bad.length, info: d || { meshes: a.f.items.length, corpses: a.b.run('corpses.length'), calls: [a.f.calls, b.f.calls] } };
});
check('a stomped body is still drawn pressed flat (js/kills.js swaps R.mesh): its copies carry the pressed matrices', () => {
  const s = scene(KITCHEN + '&look=0,-40', `{ const e = spawn('roach', 300, 0, 203, { brain: 'pose' }); e.squashed = true; dmgEnemy(e, 1e9); }`, {}, 20);
  const y0 = s.b.run('corpses[0].y'), k = s.b.run('Kills.tune.squash[1]');
  s.b.run('draw()'); const flat = s.G.last().items;
  s.b.run('Kills.tune.squash[1] = 1; draw()'); const full = s.G.last().items;
  if (flat.length !== full.length) return { pass: false, info: 'items ' + flat.length + ' vs ' + full.length };
  let pressed = 0, wrong = 0;
  for (let i = 0; i < flat.length; i++) {
    const A = flat[i].M, B = full[i].M;
    if (A.join() === B.join()) continue;
    pressed++;
    const near = (x, y) => Math.abs(x - y) < 1e-4 * (1 + Math.abs(y));
    if (!(near(A[1], B[1] * k) && near(A[5], B[5] * k) && near(A[9], B[9] * k) && near(A[13], y0 + (B[13] - y0) * k) && near(A[0], B[0]) && near(A[12], B[12]))) wrong++;
  }
  return { pass: pressed >= 10 && !wrong, info: { meshes: flat.length, pressed, wrong } };
});
check('a whole Hunt in the house (props, many kinds, see-through ones): the same with and without', () => {
  const q = '?mode=hunt&play&god&stalker=off&look=-90,-10&bugs=centipede@548,0,250;silverfish@556,0,257;moth@545,9,247;widow@538,0,259;roach@549,0,243;ant@561,0,252;spider@530,0,240';
  process.env.TBH_ONLY_SAVE = process.env.TBH_ONLY; delete process.env.TBH_ONLY;      // the whole game: every part
  try {
    const a = scene(q, null, {}, 20), b = scene(q, null, { inst: false }, 20), d = same(a.f, b.f);
    return { pass: !d && !a.G.S.bad.length && !b.G.S.bad.length, info: d || { meshes: a.f.items.length, seeThrough: a.f.items.filter(i => i.blend).length, callsInstanced: a.f.calls, callsOneEach: b.f.calls, bad: a.G.S.bad.slice(0, 2) } };
  } finally { process.env.TBH_ONLY = process.env.TBH_ONLY_SAVE; }
});
check('no location is left stepping per copy: the room and the per-frame boxes are drawn with divisor 0 on 0-5 and nothing else on', () => {
  const s = inst40, end = s.G.S.at.filter(a => a.div !== 0 || false).length;
  return { pass: !s.G.S.bad.length && !end && s.G.S.frames.every(f => f.world.length >= 3), info: { bad: s.G.S.bad.length, divisorsLeft: end, worldCalls: s.f.world.length } };
});
check('the fallback: no extension, too few attributes, or ?noinst: every mesh its own call, none instanced', () => {
  const r = [scene(KITCHEN + roaches(12), null, { inst: false }), scene(KITCHEN + roaches(12), null, { attribs: 8 }), scene(KITCHEN + roaches(12) + '&noinst')];
  const ok = r.every(s => !s.G.S.bad.length && meshCalls(s.f) === s.f.items.length && s.b.run('INST') === null);
  const on = scene(KITCHEN + roaches(12)).b.run('!!INST');
  return { pass: ok && on, info: { calls: r.map(s => s.f.calls), meshes: r.map(s => s.f.items.length), instancingOnWithIt: on } };
});
check('grouping: solid by texture then mesh, each group in the order queued; see-through as queued, a run of one mesh together', () => {
  const G = makeGL(), b = boot(KITCHEN, { gl: G.gl });
  const v = b.run(`(() => {
    const M = i => { const m = M4.ident(); m[12] = i; return m; };
    mq.n = 0; mq.alpha = 0;
    const plan = [[0, 2, 1], [1, 2, 1], [0, 2, 1], [0, 3, 1], [1, 2, 0.5], [1, 2, 0.5], [0, 2, 0.5], [1, 2, 0.5], [0, 2, 1], [1, 0, 1]];
    plan.forEach(([id, tex, alpha], i) => R.mesh(id, M(i), { tex, alpha }));
    const n = groupMeshes(mq), out = [];
    for (let g = 0; g < INST.groups; g++) { const l = []; for (let j = 0; j < INST.gn[g]; j++) l.push(INST.a[(INST.gs[g] + j) * QS + 12 + 12]); out.push(l.join(',')); }
    mq.n = 0; mq.alpha = 0;
    return { n, solid: INST.solid, groups: out };
  })()`);
  // tex 0 first (mesh 1: copy 9), then tex 2 (mesh 0: copies 0, 2, 8; mesh 1: copy 1), tex 3 (mesh 0: copy 3); see-through: 4,5 | 6 | 7
  const want = ['9', '0,2,8', '1', '3', '4,5', '6', '7'];
  return { pass: v.n === 10 && v.solid === 4 && v.groups.join(' ') === want.join(' '), info: v };
});
console.log(fails ? `\n${fails} of ${count} FAILED` : `\nall ${count} passed`);
process.exitCode = fails ? 1 : 0;
