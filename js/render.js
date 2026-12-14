'use strict';
// Tiny Bug Hunter — renderer. Plain WebGL in the manner of the late-90s engines: textured surfaces lit by a
// lightmap that bake.js works out ahead of time, a flashlight, and two ways to draw the things that move:
//   boxes and lumps written into a buffer every frame   (R.box, R.blob: particles, pickups, the old box bugs)
//   meshes kept on the graphics card, placed by a matrix (R.addMesh, R.mesh: modelled bugs, weapons, props)
// Everything other files should call is on R, at the bottom, and written up in DEV.md.

const HEADLESS = typeof Image === 'undefined';       // under tools/harness.js nothing is really drawn
const BRIGHT = params.has('bright');                 // ?bright: no shadows, everything evenly lit (for looking at a dark place while building it)
const gl = glc.getContext('webgl', { antialias: true, alpha: false });
function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; }
function program(vs, fs, attribs) {
  const pr = gl.createProgram(); gl.attachShader(pr, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, fs));
  attribs.forEach((a, i) => gl.bindAttribLocation(pr, i, a));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(pr));
  return pr;
}

// ---- program 1: the room and the per-frame boxes ----
// aPat says how a vertex is lit: 4 glows by itself, 10 and up takes its light from aLm (r,g,b), anything else reads the lightmap at aLm.xy
const VS = `attribute vec3 aPos,aNor,aCol,aLm;attribute float aPat;attribute vec2 aUv;uniform mat4 uVP;varying vec3 vPos,vNor,vCol,vLm;varying float vPat;varying vec2 vUv;
void main(){vPos=aPos;vNor=aNor;vCol=aCol;vPat=aPat;vUv=aUv;vLm=aLm;gl_Position=uVP*vec4(aPos,1.0);}`;
const FS = `precision highp float;varying vec3 vPos,vNor,vCol,vLm;varying float vPat;varying vec2 vUv;
uniform sampler2D uTex,uLM,uDet;uniform float uTime,uFlat,uDetScale,uBaked;uniform vec3 uEye,uLook;
void main(){
 if(vPat>3.5&&vPat<4.5){gl_FragColor=vec4(vCol*(1.05+0.15*sin(uTime*5.0)),1.0);return;}
 vec3 n=normalize(vNor),c=vCol*texture2D(uTex,vUv).rgb,l;
 if(vPat>9.5){l=vLm*(0.55+0.6*max(dot(n,normalize(vec3(0.3,0.85,0.35))),0.0));}
 else{c*=0.78+0.44*texture2D(uDet,vUv*uDetScale).g;
  l=uBaked>0.5?texture2D(uLM,vLm.xy).rgb*2.0:vec3(0.62+0.38*max(dot(n,normalize(vec3(0.35,0.85,0.4))),0.0));}
 if(uFlat<0.5){vec3 d=vPos-uEye;float dist=length(d);d/=dist;
  float spot=smoothstep(0.80,0.96,dot(d,uLook))*clamp(1.0-dist/170.0,0.0,1.0)+0.25*clamp(1.0-dist/20.0,0.0,1.0);
  l+=vec3(1.0,0.96,0.85)*spot*(1.0-smoothstep(0.12,0.5,dot(l,vec3(0.333))))*max(dot(n,-d),0.3);}
 gl_FragColor=vec4(c*l,1.0);}`;
const prog = program(VS, FS, ['aPos', 'aNor', 'aUv', 'aCol', 'aPat', 'aLm']);
gl.useProgram(prog);
const loc = {};
for (const u of ['VP', 'Time', 'Flat', 'Eye', 'Look', 'Tex', 'LM', 'Det', 'DetScale', 'Baked']) loc[u] = gl.getUniformLocation(prog, 'u' + u);
gl.uniform1i(loc.Tex, 0); gl.uniform1i(loc.LM, 1); gl.uniform1i(loc.Det, 2);

// ---- program 2: meshes. Same flashlight, plus a shine for wet-looking shells (gloss) ----
const MVS = `attribute vec3 aPos,aNor;attribute vec2 aUv;uniform mat4 uVP,uM;varying vec3 vPos,vNor;varying vec2 vUv;
void main(){vec4 w=uM*vec4(aPos,1.0);vPos=w.xyz;vNor=(uM*vec4(aNor,0.0)).xyz;vUv=aUv;gl_Position=uVP*w;}`;
const MFS = `precision highp float;varying vec3 vPos,vNor;varying vec2 vUv;
uniform sampler2D uTex;uniform vec3 uTint,uLit,uEye,uLook;uniform float uGloss,uGlow,uFl,uAlpha;
void main(){
 vec3 c=texture2D(uTex,vUv).rgb*uTint;
 if(uGlow>0.5){gl_FragColor=vec4(c,uAlpha);return;}
 vec3 n=normalize(vNor),sun=normalize(vec3(0.3,0.85,0.35)),d=vPos-uEye;float dist=length(d);d/=dist;
 vec3 l=uLit*(0.5+0.65*max(dot(n,sun),0.0));
 vec3 sp=uLit*pow(max(dot(n,normalize(sun-d)),0.0),28.0)*uGloss;
 float spot=smoothstep(0.80,0.96,dot(d,uLook))*clamp(1.0-dist/170.0,0.0,1.0)+0.25*clamp(1.0-dist/20.0,0.0,1.0);
 float fl=uFl*spot*(1.0-smoothstep(0.12,0.5,dot(uLit,vec3(0.333))));
 l+=vec3(1.0,0.96,0.85)*fl*max(dot(n,-d),0.3);
 sp+=vec3(1.0,0.96,0.85)*fl*pow(max(dot(n,-d),0.0),28.0)*uGloss;
 gl_FragColor=vec4(c*l+sp,uAlpha);}`;
const mprog = program(MVS, MFS, ['aPos', 'aNor', 'aUv']);
const mloc = {};
for (const u of ['VP', 'M', 'Tex', 'Tint', 'Lit', 'Eye', 'Look', 'Gloss', 'Glow', 'Fl', 'Alpha']) mloc[u] = gl.getUniformLocation(mprog, 'u' + u);
gl.useProgram(mprog); gl.uniform1i(mloc.Tex, 0); gl.useProgram(prog);

// ---- textures, painted by the code at start-up. The first ten are the level's pattern numbers. ----
function h2(x, y, s) { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
function vnoise(u, v, fu, fv, s) {     // smooth noise that tiles: fu and fv are how many lumps fit across and down
  const x = u * fu, y = v * fv, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = h2(xi % fu, yi % fv, s), b = h2((xi + 1) % fu, yi % fv, s), c = h2(xi % fu, (yi + 1) % fv, s), d = h2((xi + 1) % fu, (yi + 1) % fv, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(u, v, fu, fv, s, oct = 4) { let t = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { t += vnoise(u, v, fu, fv, s + o * 7) * a; n += a; a *= 0.5; fu *= 2; fv *= 2; } return t / n; }
const fr = v => v - Math.floor(v);
const PAINT = [
  (u, v) => 0.84 + 0.16 * fbm(u, v, 8, 8, 1),                                                      // 0 plain
  (u, v) => {                                                                                      // 1 floor tiles, 2 x 2
    const fu = fr(u * 2), fv = fr(v * 2), odd = (Math.floor(u * 2) + Math.floor(v * 2)) & 1;
    if (fu < 0.018 || fv < 0.018 || fu > 0.982 || fv > 0.982) return 0.5 + 0.1 * fbm(u, v, 32, 32, 3, 2);
    return (odd ? 0.76 : 0.93) + 0.14 * (fbm(u, v, 6, 6, 5) - 0.5) + 0.08 * (fbm(u, v, 40, 40, 9, 2) - 0.5);
  },
  (u, v) => {                                                                                      // 2 wood, four boards with the grain running up
    const board = Math.floor(u * 4), fu = fr(u * 4), tone = 0.9 + 0.14 * h2(board, 3, 11);
    const grain = fbm(u, v, 48, 2, 13 + board), ring = 0.5 + 0.5 * Math.sin((u * 14 + fbm(u, v, 4, 2, 17 + board) * 3) * 6.2832);
    let c = (0.70 + 0.22 * grain + 0.07 * ring) * tone;
    if (fu < 0.03 || fu > 0.97) c *= 0.62;
    return c;
  },
  (u, v) => {                                                                                      // 3 small wall tiles, 4 x 4
    const fu = fr(u * 4), fv = fr(v * 4);
    if (fu < 0.05 || fv < 0.05) return [0.60, 0.59, 0.56];
    let c = 0.88 + 0.06 * h2(Math.floor(u * 4), Math.floor(v * 4), 19) + 0.05 * (fbm(u, v, 8, 8, 21, 2) - 0.5);
    if (fu < 0.13 || fv > 0.92) c += 0.07; else if (fu > 0.92 || fv < 0.13) c -= 0.09;
    return c;
  },
  () => 1,                                                                                         // 4 glowing: not textured
  (u, v) => { const c = 0.78 + 0.14 * fbm(u, v, 2, 8, 23) + 0.12 * Math.pow(Math.max(0, Math.sin((u + v) * 12.566)), 10); return [c * 0.9, c, c * 1.05]; },   // 5 glass
  (u, v) => 0.74 + 0.20 * fbm(u, v, 2, 96, 27, 3) + 0.08 * fbm(u, v, 5, 5, 29, 2),                // 6 brushed metal
  (u, v) => 0.84 + 0.12 * fbm(u, v, 6, 6, 31) + 0.06 * fbm(u, v, 64, 64, 33, 2),                  // 7 plaster
  (u, v, x, y) => { const k = h2(x, y, 37); return (k > 0.94 ? 0.55 : k > 0.88 ? 1 : 0.84) + 0.08 * (fbm(u, v, 8, 8, 39, 2) - 0.5); },                          // 8 counter top
  (u, v) => 0.68 + ((Math.sin(u * 100.53) > 0) !== (Math.sin(v * 100.53) > 0) ? 0.22 : 0) + 0.1 * fbm(u, v, 16, 16, 41, 2),                                      // 9 weave
  (u, v) => 0.5 + 0.9 * (fbm(u, v, 16, 16, 43, 3) - 0.5)                                           // 10 fine detail, laid over every lightmapped surface
];
const REP = [16, 60, 48, 32, 16, 40, 32, 64, 24, 8];     // how many cm one copy of each level texture covers
const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
// paint(u, v, x, y) gives a brightness or [r, g, b], each 0..1, for u and v across the texture (which tiles) and pixel x, y
function makeTex(paint, size = 256) {
  const N = HEADLESS ? 1 : size, d = new Uint8Array(N * N * 4), dc = new Uint8ClampedArray(d.buffer);     // written through dc, so a paint value over 1 stays white instead of wrapping round to black
  for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) {
    const c = paint(x / N, y / N, x, y);
    if (typeof c === 'number') dc[o] = dc[o + 1] = dc[o + 2] = c * 255; else { dc[o] = c[0] * 255; dc[o + 1] = c[1] * 255; dc[o + 2] = c[2] * 255; }
    dc[o + 3] = 255;
  }
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  return t;
}
const TEX = PAINT.map(fn => makeTex(fn));
// a level's own textures: L.textures[i] = { paint(u, v, x, y), rep: cm one copy covers, size } becomes pattern number 11 + i
(L.textures || []).forEach((t, i) => { TEX[11 + i] = makeTex(t.paint, t.size); REP[11 + i] = t.rep || 32; });
gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TEX[10]); gl.activeTexture(gl.TEXTURE0);

// ---- the lightmap: a picture of the light on every surface, made by bake.js. Without one the room is lit flat. ----
const LMAP = (() => { const m = (window.LIGHTMAPS || {})[LEVELNAME]; return m && m.boxes === L.boxes.length ? m : null; })();
if (!LMAP) console.warn('No lightmap that fits this level: run  node bake.js ' + LEVELNAME);
let lmPix = null;
const lmTex = gl.createTexture();
gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, lmTex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([110, 110, 110, 255]));
function lmParams() { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
lmParams(); gl.activeTexture(gl.TEXTURE0);
if (LMAP && !HEADLESS) {
  const im = new Image();
  im.onload = () => {
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, lmTex);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); lmParams(); gl.activeTexture(gl.TEXTURE0);
    const cv = document.createElement('canvas'); cv.width = cv.height = LMAP.size;
    const c2 = cv.getContext('2d'); c2.drawImage(im, 0, 0); lmPix = c2.getImageData(0, 0, LMAP.size, LMAP.size).data;
    for (const pr of props) if (!pr.lit) pr.lit = lightAt(pr.x, pr.y, pr.z);
    fire('light');
  };
  im.src = LMAP.png;
}
const LIT0 = [0.8, 0.8, 0.8], FLASH = [1.6, 1.6, 1.6], WHITE = [1, 1, 1];
// The baked light at a point on face f of a baked box s. Faces: 0 +x, 1 -x, 2 +y (top), 3 -y, 4 -z, 5 +z.
function faceLight(s, f, x, y, z, out) {
  const r = LMAP.rects, o = (s.bi * 6 + f) * 4, i = f >> 1, ua = (i + 1) % 3, va = (i + 2) % 3;
  const c = [x, y, z], lo = [s.x0, s.y0, s.z0], hi = [s.x1, s.y1, s.z1];
  // a box's own axes are x, y and -z: lumels run from the low side along x and y, from the high side along z
  const fu = ua === 2 ? (hi[2] - c[2]) / (hi[2] - lo[2]) : (c[ua] - lo[ua]) / (hi[ua] - lo[ua]);
  const fv = va === 2 ? (hi[2] - c[2]) / (hi[2] - lo[2]) : (c[va] - lo[va]) / (hi[va] - lo[va]);
  const iu = Math.round(clamp(fu, 0, 1) * (r[o + 2] - 1)), iv = Math.round(clamp(fv, 0, 1) * (r[o + 3] - 1)), q = ((r[o + 1] + iv) * LMAP.size + r[o] + iu) * 4;
  out[0] = lmPix[q] / 127.5; out[1] = lmPix[q + 1] / 127.5; out[2] = lmPix[q + 2] / 127.5;
  return out;
}
// the light falling on the surface under a point, for things that move (the way the old engines lit their models)
function lightAt(x, y, z) {
  if (!lmPix || BRIGHT) return LIT0;
  const q = nearQ(x, y - 300, z, x, y + 1, z);
  let best = null, top = -1e9;
  for (let i = 0; i < q.length; i++) { const b = q[i]; if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y1 <= y + 1 && b.y1 > top) { top = b.y1; best = b; } }
  const s = best && (best.src || best);
  if (!s || s.bi < 0) return LIT0;
  const o = faceLight(s, 2, x, s.y1, z, [0, 0, 0]);
  o[0] = Math.max(0.12, o[0]); o[1] = Math.max(0.12, o[1]); o[2] = Math.max(0.12, o[2]);
  return o;
}
// the light on a freshly cut face: taken from the original faces of the box it was cut from that the point lies on,
// or, deep inside, from the nearest one, fading with depth
const CUTF = [1, 0, 3, 2, 4, 5], cl = [0, 0, 0];
function cutLight(s, x, y, z, out) {
  const d = [x - s.x0, s.x1 - x, y - s.y0, s.y1 - y, z - s.z0, s.z1 - z];
  let n = 0, kmin = 0; out[0] = out[1] = out[2] = 0;
  for (let k = 0; k < 6; k++) { if (d[k] < d[kmin]) kmin = k; if (d[k] < 0.02) { faceLight(s, CUTF[k], x, y, z, cl); out[0] += cl[0]; out[1] += cl[1]; out[2] += cl[2]; n++; } }
  if (n) { out[0] /= n; out[1] /= n; out[2] /= n; }
  else { faceLight(s, CUTF[kmin], x, y, z, cl); const f = Math.max(0.2, 1 - d[kmin] / 24); out[0] = cl[0] * f; out[1] = cl[1] * f; out[2] = cl[2] * f; }
  return out;
}

// ---- geometry written every frame. One vertex: position 3, normal 3, color 3, how it is lit 1, texture spot 2, light 3 ----
const STRIDE = 15;
const CORN = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
// a box with centre c, half sizes h, turned about the vertical so its "right" is (ax,0,az).
// pat 4 glows by itself; anything else is lit by `lit`, the light [r,g,b] picked up where it stands
function emitBox(m, cx, cy, cz, hx, hy, hz, ax, az, col, pat, lit) {
  const A = [[ax * hx, 0, az * hx], [0, hy, 0], [az * hz, 0, -ax * hz]], N = [[ax, 0, az], [0, 1, 0], [az, 0, -ax]], H = [hx, hy, hz];
  const a = m.a, lt = lit || LIT0, pt = pat === 4 ? 4 : 10; let n = m.n;
  if (n + 36 * STRIDE > a.length) return;
  for (let f = 0; f < 6; f++) {
    const i = f >> 1, s = f & 1 ? -1 : 1, U = A[(i + 1) % 3], V = A[(i + 2) % 3], P = A[i], su = H[(i + 1) % 3] / 8, sv = H[(i + 2) % 3] / 8;
    const px = cx + P[0] * s, py = cy + P[1] * s, pz = cz + P[2] * s, nx = N[i][0] * s, ny = N[i][1] * s, nz = N[i][2] * s;
    for (const [u, v] of CORN) {
      a[n++] = px + U[0] * u + V[0] * v; a[n++] = py + U[1] * u + V[1] * v; a[n++] = pz + U[2] * u + V[2] * v;
      a[n++] = nx; a[n++] = ny; a[n++] = nz; a[n++] = col[0]; a[n++] = col[1]; a[n++] = col[2]; a[n++] = pt;
      a[n++] = u * su; a[n++] = v * sv; a[n++] = lt[0]; a[n++] = lt[1]; a[n++] = lt[2];
    }
  }
  m.n = n;
}
// a smooth low-poly lump: same centre, half sizes and turn as a box
const BLOB = [];
{
  const NS = 8, NT = 4, P = (k, j) => { const ph = -Math.PI / 2 + k * Math.PI / NT, th = j * 2 * Math.PI / NS; return [Math.cos(ph) * Math.cos(th), Math.sin(ph), Math.cos(ph) * Math.sin(th)]; };
  for (let k = 0; k < NT; k++) for (let j = 0; j < NS; j++) {
    const a = P(k, j), b = P(k, j + 1), c = P(k + 1, j + 1), d = P(k + 1, j);
    if (k < NT - 1) BLOB.push(a, c, d);
    if (k > 0) BLOB.push(a, b, c);
  }
}
function emitBlob(m, cx, cy, cz, hx, hy, hz, ax, az, col, lit) {
  const a = m.a, lt = lit || LIT0; let n = m.n;
  if (n + BLOB.length * STRIDE > a.length) return;
  for (const q of BLOB) {
    const lx = q[0] * hx, ly = q[1] * hy, lz = q[2] * hz;
    let nx = q[0] / hx, ny = q[1] / hy, nz = q[2] / hz; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    a[n++] = cx + ax * lx + az * lz; a[n++] = cy + ly; a[n++] = cz + az * lx - ax * lz;
    a[n++] = ax * nx + az * nz; a[n++] = ny; a[n++] = az * nx - ax * nz;
    a[n++] = col[0]; a[n++] = col[1]; a[n++] = col[2]; a[n++] = 10;
    a[n++] = (lx + lz) / 8; a[n++] = ly / 8; a[n++] = lt[0]; a[n++] = lt[1]; a[n++] = lt[2];
  }
  m.n = n;
}

// ---- the room itself: built from L.boxes, grouped by texture, each face pointing at its patch of the lightmap ----
// Built again by R.rebuildWorld() whenever the boxes change. A piece left by a cut (it has .src) keeps the lightmap of the box it came
// from on its original faces; its freshly cut faces, and boxes that were never baked, carry their light in each corner instead.
const world = { a: null, n: 0 }, batches = [], worldBuf = gl.createBuffer(), ct = [0, 0, 0];
function buildWorld() {
  const boxes = L.boxes.slice().sort((b1, b2) => b1.pat - b2.pat), need = boxes.length * 36 * STRIDE;
  if (!world.a || world.a.length < need) world.a = new Float32Array(Math.ceil(need * 1.2));
  const a = world.a; let n = 0; batches.length = 0;
  for (const b of boxes) {
    if (!batches.length || batches[batches.length - 1].pat !== b.pat) batches.push({ pat: b.pat, start: n / STRIDE, count: 0 });
    const s = b.src || b, baked = !!LMAP && s.bi >= 0, rep = REP[b.pat] || 16, glow = b.pat === 4;
    const c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2], h = [(b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2];
    const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1], slo = [s.x0, s.y0, s.z0], shi = [s.x1, s.y1, s.z1];
    let unbaked = null;
    for (let f = 0; f < 6; f++) {
      const i = f >> 1, sg = f & 1 ? -1 : 1, ua = (i + 1) % 3, va = (i + 2) % 3;
      const high = i === 2 ? sg < 0 : sg > 0;                                            // the face on the high side of world axis i (the box's third axis is -z)
      const own = Math.abs((high ? hi[i] : lo[i]) - (high ? shi[i] : slo[i])) < 1e-4;    // an original face of the baked box, not a cut one
      const r = baked && own ? LMAP.rects : null, o = (s.bi * 6 + f) * 4;
      const lmFlag = glow ? 4 : r || !LMAP || BRIGHT ? 0 : 10, k = own ? 1 : 1.12;
      for (const [u, v] of CORN) {
        const P = [0, 0, 0], Nn = [0, 0, 0]; P[i] = h[i] * sg; P[ua] = h[ua] * u; P[va] = h[va] * v; Nn[i] = sg;
        const x = c[0] + P[0], y = c[1] + P[1], z = c[2] - P[2], w = [x, y, z];
        a[n++] = x; a[n++] = y; a[n++] = z; a[n++] = Nn[0]; a[n++] = Nn[1]; a[n++] = -Nn[2];
        a[n++] = Math.min(1, b.color[0] * k); a[n++] = Math.min(1, b.color[1] * k); a[n++] = Math.min(1, b.color[2] * k); a[n++] = lmFlag;
        a[n++] = (i === 0 ? z : x) / rep; a[n++] = (i === 1 ? z : y) / rep;
        if (r) {
          const fu = ua === 2 ? (shi[2] - z) / (shi[2] - slo[2]) : (w[ua] - slo[ua]) / (shi[ua] - slo[ua]), fv = va === 2 ? (shi[2] - z) / (shi[2] - slo[2]) : (w[va] - slo[va]) / (shi[va] - slo[va]);
          a[n++] = (r[o] + 0.5 + fu * (r[o + 2] - 1)) / LMAP.size; a[n++] = (r[o + 1] + 0.5 + fv * (r[o + 3] - 1)) / LMAP.size; a[n++] = 0;
        } else if (lmFlag === 10) {
          if (baked && lmPix) cutLight(s, x, y, z, ct);
          else { if (!unbaked) unbaked = lightAt(c[0], b.y1 + 2, c[2]); ct[0] = unbaked[0]; ct[1] = unbaked[1]; ct[2] = unbaked[2]; }
          a[n++] = ct[0]; a[n++] = ct[1]; a[n++] = ct[2];
        } else { a[n++] = 0; a[n++] = 0; a[n++] = 0; }
      }
    }
    batches[batches.length - 1].count += 36;
  }
  world.n = n;
  gl.bindBuffer(gl.ARRAY_BUFFER, worldBuf); gl.bufferData(gl.ARRAY_BUFFER, a.subarray(0, n), gl.DYNAMIC_DRAW);
}
buildWorld();
const dyn = { a: new Float32Array(4000 * 36 * STRIDE), n: 0 }, dynBuf = gl.createBuffer();
function bindAttrs() {
  const B = 4 * STRIDE;      // locations as given to program(): 0 pos, 1 normal, 2 uv, 3 color, 4 how lit, 5 light
  for (const [l, size, off] of [[0, 3, 0], [1, 3, 12], [3, 3, 24], [4, 1, 36], [2, 2, 40], [5, 3, 48]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, B, off); }
}
function drawDyn() { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TEX[0]); gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf); gl.bufferData(gl.ARRAY_BUFFER, dyn.a.subarray(0, dyn.n), gl.DYNAMIC_DRAW); bindAttrs(); gl.drawArrays(gl.TRIANGLES, 0, dyn.n / STRIDE); }

// ---- meshes: triangles kept on the graphics card. A vertex is position 3, normal 3, texture spot 2 (8 numbers). ----
let meshData = new Float32Array(1 << 16), meshLen = 0, meshDirty = false;
const meshes = [], meshBuf = gl.createBuffer();
function addMesh(verts) {
  const v = verts instanceof Float32Array ? verts : new Float32Array(verts);
  if (meshLen + v.length > meshData.length) { const nd = new Float32Array(Math.max(meshData.length * 2, meshLen + v.length)); nd.set(meshData.subarray(0, meshLen)); meshData = nd; }
  meshData.set(v, meshLen); meshes.push({ start: meshLen / 8, count: v.length / 8 }); meshLen += v.length; meshDirty = true;
  return meshes.length - 1;
}
// the queues of meshes to draw this frame: mq in the world, vq in front of the camera (the weapon in hand)
const QS = 28, QMAX = 8192;
const mq = { a: new Float32Array(QMAX * QS), n: 0, alpha: 0 }, vq = { a: new Float32Array(1024 * QS), n: 0, alpha: 0 };
function queueMesh(q, id, M, o) {
  if ((q.n + 1) * QS > q.a.length || !meshes[id]) return;
  const a = q.a, k = q.n * QS, t = (o && o.tint) || WHITE, l = (o && o.lit) || LIT0, al = o && o.alpha !== undefined ? o.alpha : 1;
  a[k] = id; a[k + 1] = (o && o.tex) || 0; a[k + 2] = o && o.glow ? 1 : 0; a[k + 3] = al; a[k + 4] = (o && o.gloss) || 0;
  a[k + 5] = t[0]; a[k + 6] = t[1]; a[k + 7] = t[2]; a[k + 8] = l[0]; a[k + 9] = l[1]; a[k + 10] = l[2];
  for (let i = 0; i < 16; i++) a[k + 12 + i] = M[i];
  if (al < 1) q.alpha++;
  q.n++;
}
const mscratch = new Float32Array(16);
function flushMeshes(q, vp, eye, look, fl) {
  if (!q.n) return;
  gl.useProgram(mprog);
  gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf);
  if (meshDirty) { gl.bufferData(gl.ARRAY_BUFFER, meshData.subarray(0, meshLen), gl.STATIC_DRAW); meshDirty = false; }
  for (const [l, size, off] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 32, off); }
  for (const l of [3, 4, 5]) gl.disableVertexAttribArray(l);
  gl.uniformMatrix4fv(mloc.VP, false, vp); gl.uniform3fv(mloc.Eye, eye); gl.uniform3fv(mloc.Look, look); gl.uniform1f(mloc.Fl, fl);
  gl.activeTexture(gl.TEXTURE0);
  const a = q.a; let cur = -1;
  for (let pass = 0; pass < 2; pass++) {          // solid ones first, then the see-through ones on top
    if (pass === 1) { if (!q.alpha) break; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    for (let i = 0; i < q.n; i++) {
      const k = i * QS, al = a[k + 3];
      if ((al < 1) !== (pass === 1)) continue;
      const m = meshes[a[k]], tex = a[k + 1];
      if (tex !== cur) { gl.bindTexture(gl.TEXTURE_2D, TEX[tex] || TEX[0]); cur = tex; }
      for (let j = 0; j < 16; j++) mscratch[j] = a[k + 12 + j];
      gl.uniformMatrix4fv(mloc.M, false, mscratch);
      gl.uniform3f(mloc.Tint, a[k + 5], a[k + 6], a[k + 7]); gl.uniform3f(mloc.Lit, a[k + 8], a[k + 9], a[k + 10]);
      gl.uniform1f(mloc.Gloss, a[k + 4]); gl.uniform1f(mloc.Glow, a[k + 2]); gl.uniform1f(mloc.Alpha, al);
      gl.drawArrays(gl.TRIANGLES, m.start, m.count);
    }
  }
  if (q.alpha) { gl.disable(gl.BLEND); gl.depthMask(true); }
  q.n = 0; q.alpha = 0;
  gl.useProgram(prog);
}
// matrices: 16 numbers, column by column, as WebGL wants them
const M4 = {
  ident() { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  // put a mesh at (px,py,pz) with its own x, y and z axes lying along X, Y and Z (unit vectors), scaled by s
  basis(out, px, py, pz, X, Y, Z, s = 1) {
    out[0] = X[0] * s; out[1] = X[1] * s; out[2] = X[2] * s; out[3] = 0; out[4] = Y[0] * s; out[5] = Y[1] * s; out[6] = Y[2] * s; out[7] = 0;
    out[8] = Z[0] * s; out[9] = Z[1] * s; out[10] = Z[2] * s; out[11] = 0; out[12] = px; out[13] = py; out[14] = pz; out[15] = 1;
    return out;
  },
  // standing upright and turned by yaw the way bugs and the player are (yaw 0 faces -z, the back wall)
  yaw(out, px, py, pz, yaw, s = 1) { const c = Math.cos(yaw), sn = Math.sin(yaw); return M4.basis(out, px, py, pz, [c, 0, sn], [0, 1, 0], [-sn, 0, c], s); },
  // facing along fwd with its back towards up (both unit vectors, need not be exactly square to each other)
  frame(out, px, py, pz, fwd, up, s = 1) {
    let x0 = fwd[1] * up[2] - fwd[2] * up[1], x1 = fwd[2] * up[0] - fwd[0] * up[2], x2 = fwd[0] * up[1] - fwd[1] * up[0];
    const xl = Math.hypot(x0, x1, x2) || 1; x0 /= xl; x1 /= xl; x2 /= xl;
    const z0 = -fwd[0], z1 = -fwd[1], z2 = -fwd[2];
    return M4.basis(out, px, py, pz, [x0, x1, x2], [z1 * x2 - z2 * x1, z2 * x0 - z0 * x2, z0 * x1 - z1 * x0], [z0, z1, z2], s);
  },
  // out = a times b: b is applied to the mesh first, then a
  mul(out, a, b) {
    const t = M4.t;
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) t[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    for (let i = 0; i < 16; i++) out[i] = t[i];
    return out;
  },
  t: new Float32Array(16)
};
const matPool = []; let matN = 0;
const IDENT = M4.ident();
// things in the level that are not boxes: { verts, m, x, y, z, tex, tint, gloss, glow, alpha, lit }
const propMesh = new Map();
const props = (L.props || []).map(pr => {
  if (!propMesh.has(pr.verts)) propMesh.set(pr.verts, addMesh(pr.verts));
  const m = pr.m ? new Float32Array(pr.m) : IDENT;
  return { ...pr, id: propMesh.get(pr.verts), m, x: pr.x === undefined ? m[12] : pr.x, y: pr.y === undefined ? m[13] : pr.y, z: pr.z === undefined ? m[14] : pr.z };
});

function persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
function mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }

// what the rest of the game draws with
const R = {
  // box(cx,cy,cz, hx,hy,hz, ax,az, color, pat, lit): a box this frame. Centre, half sizes, its "right" turned to (ax,0,az). pat 4 glows.
  box(cx, cy, cz, hx, hy, hz, ax, az, col, pat, lit) { emitBox(dyn, cx, cy, cz, hx, hy, hz, ax, az, col, pat, lit); },
  // blob(...): the same, as a smooth lump
  blob(cx, cy, cz, hx, hy, hz, ax, az, col, lit) { emitBlob(dyn, cx, cy, cz, hx, hy, hz, ax, az, col, lit); },
  // addTexture(paint, size) -> texture number. paint(u, v, x, y) gives a brightness or [r,g,b], 0..1; the texture tiles.
  addTexture(paint, size) { TEX.push(makeTex(paint, size)); return TEX.length - 1; },
  // the renderer's tiling noise, for painting textures: h2(x, y, seed) one random number per whole-number spot, vnoise / fbm(u, v, lumpsAcross, lumpsDown, seed[, octaves]) smooth, all 0..1
  h2, vnoise, fbm,
  // addMesh(verts) -> mesh number. verts: 8 numbers a corner (position, normal, texture spot), three corners a triangle.
  addMesh,
  // mesh(id, M, o): draw a mesh this frame at matrix M. o: { tex, tint: [r,g,b], lit: [r,g,b], gloss: 0..1, glow: true, alpha: 0..1 }, read at once.
  mesh(id, M, o) { queueMesh(mq, id, M, o); },
  // viewMesh(id, M, o): the same, but M is in front of the camera: x right, y up, -z ahead (the weapon in hand)
  viewMesh(id, M, o) { queueMesh(vq, id, M, o); },
  // mat(): a spare 16-number matrix that is yours until the end of this frame
  mat() { return matPool[matN] || (matPool[matN] = new Float32Array(16)), matPool[matN++]; },
  lightAt,
  rebuildWorld: buildWorld,
  // the camera this frame: where the eye is, and unit vectors ahead (F), right (R) and up (U)
  cam: { E: [0, 0, 0], F: [0, 0, -1], R: [1, 0, 0], U: [0, 1, 0], tanX: 1, tanY: 1, handTan: 1 },
  // could a ball of this radius at this spot be on screen, and nearer than maxDist? (it may still be behind a wall)
  visible(x, y, z, rad, maxDist = 1200) {
    const c = R.cam, dx = x - c.E[0], dy = y - c.E[1], dz = z - c.E[2], f = dx * c.F[0] + dy * c.F[1] + dz * c.F[2];
    if (f < -rad || f > maxDist + rad) return false;
    const fr2 = Math.max(f, 0);
    return Math.abs(dx * c.R[0] + dy * c.R[1] + dz * c.R[2]) < fr2 * c.tanX + rad * 2 && Math.abs(dx * c.U[0] + dy * c.U[1] + dz * c.U[2]) < fr2 * c.tanY + rad * 2;
  },
  get baked() { return !!lmPix; },
  TEX_PLAIN: 0, TEX_WOOD: 2, TEX_METAL: 6
};

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.floor(innerWidth * dpr), h = Math.floor(innerHeight * dpr);
  if (glc.width !== w || glc.height !== h) { glc.width = w; glc.height = h; }
  if (hud.width !== innerWidth || hud.height !== innerHeight) { hud.width = innerWidth; hud.height = innerHeight; }
}
function drawBug(e) {
  const m = MODELS[e.type];
  if (m && !m.broken) { try { m.draw(e); return; } catch (err) { m.broken = true; oops('model ' + e.type, err); } }
  drawEnemy(e);
}
const VIEW_EYE = [0, 0, 0], VIEW_LOOK = [0, 0, -1];
// The hand and what it holds are drawn at their own field of view (degrees, up and down), whatever the player has set: a wide
// view would otherwise stretch them toward the edges and pull the sleeves into sight. (R.cam.handTan: tan of half of it.)
const HAND_FOV = 70;
function draw() {
  resize();
  gl.viewport(0, 0, glc.width, glc.height);
  gl.clearColor(L.sky[0], L.sky[1], L.sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
  const sk = shake > 0 ? shake * 0.06 : 0, yaw = p.yaw + (Math.random() - 0.5) * sk, pitch = p.pitch + (Math.random() - 0.5) * sk;
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const F = [sy * cp, sp, -cy * cp], Rt = [cy, 0, sy], U = [-sy * sp, cp, cy * sp];
  const bobY = p.onGround ? Math.sin(p.bob) * 0.12 : 0, E = [p.x, p.y + EYE + bobY, p.z];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const view = [Rt[0], U[0], -F[0], 0, Rt[1], U[1], -F[1], 0, Rt[2], U[2], -F[2], 0, -dot(Rt, E), -dot(U, E), dot(F, E), 1];
  const asp = glc.width / glc.height || 16 / 9, fovy = 2 * Math.atan(Math.tan(S.fov * Math.PI / 360) / (p.zoom || 1)), proj = new Float32Array(persp(fovy, asp, 0.25, 1600)), vp = new Float32Array(mul(proj, view));
  const cam = R.cam; cam.E = E; cam.F = F; cam.R = Rt; cam.U = U; cam.tanY = Math.tan(fovy / 2); cam.tanX = cam.tanY * asp;
  cam.handTan = Math.tan(HAND_FOV * Math.PI / 360); const hproj = new Float32Array(persp(HAND_FOV * Math.PI / 180, asp, 0.25, 1600));
  const hk = cam.tanY / cam.handTan;      // a point beside the hand, put in the world, sits this much further out to look the same
  matN = 0;
  gl.useProgram(prog);
  gl.uniformMatrix4fv(loc.VP, false, vp);
  gl.uniform1f(loc.Time, time); gl.uniform1f(loc.Flat, 0); gl.uniform3fv(loc.Eye, E); gl.uniform3fv(loc.Look, F); gl.uniform1f(loc.Baked, lmPix && !BRIGHT ? 1 : 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, worldBuf); bindAttrs(); gl.activeTexture(gl.TEXTURE0);
  for (const bt of batches) { gl.bindTexture(gl.TEXTURE_2D, TEX[bt.pat] || TEX[0]); gl.uniform1f(loc.DetScale, (REP[bt.pat] || 16) / 5); gl.drawArrays(gl.TRIANGLES, bt.start, bt.count); }

  dyn.n = 0;
  for (const pr of props) queueMesh(mq, pr.id, pr.m, pr);
  for (const e of enemies) {
    if (e.up) { const m = mid(e); e.lit = lightAt(m[0], m[1], m[2]); } else e.lit = lightAt(e.x, e.y + 0.5, e.z);
    drawBug(e);
  }
  for (const e of corpses) { if (e.up) { const m = mid(e); e.lit = lightAt(m[0], m[1], m[2]); } else e.lit = lightAt(e.x, e.y + 0.5, e.z); drawBug(e); }
  for (const k of pickups) if (!k.taken) {
    const a = time * 2 + k.x, y = k.y + Math.sin(time * 3 + k.x) * 0.5, c = PICK_COLOR[k.kind] || WHITE, pm = PICKMODELS[k.kind];
    if (pm && !pm.broken) { try { pm.draw(k, y, a); continue; } catch (err) { pm.broken = true; oops('pickup model ' + k.kind, err); } }
    if (k.kind === 'health') { emitBox(dyn, k.x, y, k.z, 1.2, 0.4, 0.4, Math.cos(a), Math.sin(a), c, 4); emitBox(dyn, k.x, y, k.z, 0.4, 1.2, 0.4, Math.cos(a), Math.sin(a), c, 4); }
    else if (k.kind === 'crumb') emitBox(dyn, k.x, y, k.z, 0.7, 0.7, 0.7, Math.cos(a), Math.sin(a), c, 4);
    else { emitBox(dyn, k.x, y, k.z, 1.3, 1.3, 1.3, Math.cos(a), Math.sin(a), c, 4); emitBox(dyn, k.x, y - 2.2, k.z, 1.8, 0.15, 1.8, 1, 0, [1, 1, 0.4], 4); }
  }
  for (const s of shots) { const z = s.kind === 'plasma' ? 0.9 : s.kind === 'spray' ? 0.3 + (0.38 - s.life) * 3 : 0.3; emitBox(dyn, s.x, s.y, s.z, z, z, z, 1, 0, (WEAPONS[s.kind] || WEAPONS.blaster).color, 4); }
  for (const s of spits) emitBox(dyn, s.x, s.y, s.z, 0.8, 0.8, 0.8, 1, 0, [0.6, 0.85, 0.2], 4);
  for (const q of parts) emitBox(dyn, q.x, q.y, q.z, q.size / 2, q.size / 2, q.size / 2, 1, 0, q.color, 4);
  if (p.hook) {
    const gx = E[0] + Rt[0] * 0.9 * hk + F[0] * 1.5, gy = E[1] - 0.8 * hk + F[1] * 1.5, gz = E[2] + Rt[2] * 0.9 * hk + F[2] * 1.5;      // (the rope leaves the hand)
    for (let i = 1; i <= 24; i++) { const t = i / 24; emitBox(dyn, gx + (p.hook.x - gx) * t, gy + (p.hook.y - gy) * t, gz + (p.hook.z - gz) * t, 0.12, 0.12, 0.12, 1, 0, [0.9, 0.88, 0.75], 4); }
    emitBox(dyn, p.hook.x, p.hook.y, p.hook.z, 0.5, 0.5, 0.5, 1, 0, [1, 1, 1], 4);
  }
  fire('draw');
  drawDyn();
  flushMeshes(mq, vp, E, F, 1);

  // the weapon in hand, drawn in front of the camera on top of everything
  gl.clear(gl.DEPTH_BUFFER_BIT); dyn.n = 0;
  const wk = p.weapons[p.wi], wd = WEAPONS[wk], kick = Math.max(0, p.fireCd / (wd.cd || 0.2)) * (wd.cd < 0.1 ? 0.05 : 0.25), sway = p.onGround ? Math.sin(p.bob) * 0.03 : 0;
  const wl = lightAt(p.x, p.y + 0.5, p.z).map(v => Math.max(v, 0.3) * 0.6 + 0.5), vm = VIEWMODELS[wk];
  let drawn = p.zoom > 1.6;          // looking through a scope: nothing in hand is drawn
  // a view model gets { key, weapon, kick: 0..0.25 recoil, sway, lit: [r,g,b], t: seconds, gloves, cling, firing }
  if (vm && !vm.broken && !drawn) { try { vm.draw({ key: wk, weapon: wd, kick, sway, lit: wl, t: time, gloves: p.gloves, cling: !!p.cling, firing: !!K.fire }); drawn = true; } catch (err) { vm.broken = true; oops('view model ' + wk, err); } }
  if (!drawn) {
    emitBox(dyn, 0.75 + sway, -0.62 + Math.abs(sway), -1.9 + kick, 0.11, 0.13, 0.55, 1, 0, [0.25, 0.27, 0.3], 0, wl);
    emitBox(dyn, 0.75 + sway, -0.58 + Math.abs(sway), -2.5 + kick, 0.07, 0.07, 0.12, 1, 0, wd.color, 4);
    emitBox(dyn, 0.75 + sway, -0.85 + Math.abs(sway), -1.6 + kick, 0.13, 0.2, 0.14, 1, 0, p.gloves ? [0.2, 0.85, 0.4] : [0.9, 0.92, 0.96], 0, wl);
    if (p.cling) emitBox(dyn, -0.7, -0.5 + Math.sin(p.bob) * 0.15, -1.3, 0.14, 0.2, 0.14, 1, 0, [0.2, 0.85, 0.4], 0, wl);
  }
  gl.uniformMatrix4fv(loc.VP, false, hproj); gl.uniform1f(loc.Flat, 1);
  drawDyn();
  flushMeshes(vq, hproj, VIEW_EYE, VIEW_LOOK, 0);
  drawHud();
}
