'use strict';
// Tiny Bug Hunter — renderer. Plain WebGL in the manner of the late-90s engines: textured surfaces lit by a
// lightmap that bake.js works out ahead of time, a flashlight, and two ways to draw the things that move:
//   boxes and lumps written into a buffer every frame   (R.box, R.blob: particles, pickups, the old box bugs)
//   meshes kept on the graphics card, placed by a matrix (R.addMesh, R.mesh: modelled bugs, weapons, props): queued through the frame,
//   then drawn one call for all the copies of a mesh with one texture (instancing, program 3), or one call each where that is missing
// The room itself (L.boxes) is kept on the graphics card in chunks, each re-made only when its boxes change ("the room itself", below).
// Everything other files should call is on R, at the bottom, and written up in DEV.md.

const HEADLESS = typeof Image === 'undefined';       // under tools/harness.js nothing is really drawn
const BRIGHT = params.has('bright');                 // ?bright: no shadows, everything evenly lit (for looking at a dark place while building it)
// The graphics (S.gfx, the menu's Graphics): how many pixels the picture is drawn at, at most, before it is stretched to the screen,
// and whether its edges are smoothed (antialiasing: set when the page loads, so a change to it counts from the next load). Auto is
// Medium on a phone (Touch.phone: its screen has two to three pixels to each of the page's, several times what its graphics chip
// can fill in time) and High elsewhere. High is as the game always was: the screen's own pixels, up to two to each of the page's.
const GFX = { low: { pixels: 0.5e6, smooth: false }, medium: { pixels: 1.0e6, smooth: false }, high: { pixels: Infinity, smooth: true } };
const gfx = () => GFX[S.gfx] || (Touch.phone ? GFX.medium : GFX.high);
// (the realistic look, js/real.js: asked first whether this card can draw it; its edges are smoothed by a last pass of its own, SMOOTH)
if (REAL) REAL = realFits();
const gl = glc.getContext('webgl', { antialias: gfx().smooth && !REAL, alpha: false });
if (REAL) for (const x of REAL_EXT) gl.getExtension(x);
const SMOOTH = REAL && gfx().smooth;
function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; }
function program(vs, fs, attribs) {      // attribs[i] gets location i (a hole in the list leaves that location to the one before: a mat4 takes four)
  const pr = gl.createProgram(); gl.attachShader(pr, shader(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, fs));
  attribs.forEach((a, i) => gl.bindAttribLocation(pr, i, a));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(pr));
  return pr;
}

// ---- the exterminators' flashlights (the Deathmatch: js/bots.js fills R.lamps each frame, the NLAMP nearest the eye): each lights
// what it points at as his own does (the same cone, reach and fall-off: 170 cm), where the room is dark. Shared by every program
// below; uLN 0 (every other mode) leaves the loop at once. (3: 6 more uniform vectors. WebGL promises only 16 to a fragment
// shader, and the meshes' already use about 6: at 4 a phone at that floor could fail to link it, and every mesh with it)
// This plain form asks nothing about what is in the way: it is what every program is built with where nobody else has a flashlight on
// (the Hunt's muzzle flash comes from his own eye, so all he sees of it is in its way). In the Deathmatch the SHADE form takes its place.
const NLAMP = 3;
const LAMP_GLSL = `uniform vec3 uLP[${NLAMP}],uLD[${NLAMP}];uniform float uLN;
vec3 lamps(vec3 P,vec3 n){vec3 s=vec3(0.0);for(int i=0;i<${NLAMP};i++){if(float(i)>=uLN)break;vec3 d=P-uLP[i];float r=max(length(d),0.01);d/=r;
 s+=smoothstep(0.80,0.96,dot(d,uLD[i]))*clamp(1.0-r/170.0,0.0,1.0)*max(dot(n,-d),0.3)*vec3(1.0,0.96,0.85);}return s;}
`;
// The SHADE form (Greg 12-23: "the flashlight shows through walls"): a wall, or a body, in the way keeps the light off what is behind
// it, and a face turned away from the lamp gets none. uSh holds a picture from each lamp, side by side (shadePass, below): how far
// ahead of it (along uLD) the first solid thing is, SHN x SHN over the cone and a little more (SHT: the tangent of the picture's half
// angle). A point is lit where nothing in the picture is nearer than it is; the four texels round it are asked and blended. Each is asked
// about the surface's own plane where that texel looks (zt), not about the point: a floor seen at a glance is far from flat to the lamp, and
// a plain margin wide enough for that would let light out along the foot of every thin wall.
// (Written out lamp by lamp on purpose: with a loop, or a `continue`, over the uniform arrays the HD 4600 took 9 ms more a frame.)
const SHN = 256, SHT = 0.77;
const SHADE_GLSL = `uniform vec3 uLP[3],uLD[3];uniform float uLN;uniform sampler2D uSh;
float shTap(vec2 t,vec3 N,float h,float lo,float hi,float i){float zt=clamp(h/min(dot(N.xy,t/${SHN / 2}.0-1.0)+N.z,-0.001),lo,hi);
 return step(zt-0.12-0.002*hi,dot(texture2D(uSh,vec2((t.x/${SHN}.0+i)/3.0,t.y/${SHN}.0)).rgb,vec3(200.0,200.0/255.0,200.0/65025.0)));}
float lampOne(vec3 v,vec3 f,vec3 n,float i){float r=max(length(v),0.01),c=-dot(n,v)/r,z=dot(v,f);
 float k=smoothstep(0.80,0.96,z/r)*clamp(1.0-r/170.0,0.0,1.0)*clamp(c*4.0,0.0,1.0)*max(c,0.3);
 if(k>0.002){vec3 a=f.x*f.x+f.z*f.z<0.0001?vec3(1.0,0.0,0.0):normalize(vec3(-f.z,0.0,f.x)),b=cross(a,f);
  vec2 g=(vec2(dot(v,a),dot(v,b))/(z*${SHT})+1.0)*${SHN / 2}.0-0.5,w=fract(g),t=floor(g)+0.5;
  vec3 N=vec3(dot(n,a)*${SHT},dot(n,b)*${SHT},dot(n,f));float h=dot(v,n),m=0.2+0.009*z/max(c,0.1),lo=z-m,hi=z+m;
  k*=mix(mix(shTap(t,N,h,lo,hi,i),shTap(t+vec2(1.0,0.0),N,h,lo,hi,i),w.x),mix(shTap(t+vec2(0.0,1.0),N,h,lo,hi,i),shTap(t+vec2(1.0,1.0),N,h,lo,hi,i),w.x),w.y);}
 return k;}
vec3 lamps(vec3 P,vec3 n){float s=lampOne(P-uLP[0],uLD[0],n,0.0);if(uLN>1.5)s+=lampOne(P-uLP[1],uLD[1],n,1.0);if(uLN>2.5)s+=lampOne(P-uLP[2],uLD[2],n,2.0);return s*vec3(1.0,0.96,0.85);}
`;
// ---- rooms whose lamp is out (js/dark.js, the Hunt: R.unlit): inside each box, and fading out over 25 cm round it, the baked light is
// turned down to uDkB.z of itself. Two of them at most; unused, that is 1 and nothing changes. R.unlitAt is the same sum for lightAt.
const NUNLIT = 2;
const UNLIT_GLSL = `uniform vec4 uDkA[${NUNLIT}],uDkB[${NUNLIT}];
float unlit(vec3 P){float f=1.0;for(int i=0;i<${NUNLIT};i++){vec4 a=uDkA[i],b=uDkB[i];vec3 q=max(max(vec3(a.x,b.x,a.y)-P,P-vec3(a.z,b.y,a.w)),0.0);f*=mix(b.z,1.0,smoothstep(0.0,25.0,length(q)));}return f;}
`;
// ---- program 1: the room and the per-frame boxes ----
// aPat says how a vertex is lit: 4 glows by itself, 10 and up takes its light from aLm (r,g,b), anything else reads the lightmap at aLm.xy
const VS = `attribute vec3 aPos,aNor,aCol,aLm;attribute float aPat;attribute vec2 aUv;uniform mat4 uVP;varying vec3 vPos,vNor,vCol,vLm;varying float vPat;varying vec2 vUv;
void main(){vPos=aPos;vNor=aNor;vCol=aCol;vPat=aPat;vUv=aUv;vLm=aLm;gl_Position=uVP*vec4(aPos,1.0);}`;
// (roomFS and meshMain are given the lamps' shader, plain or SHADE; with SHADE the rooms with their lamp out, which only the Hunt has, are left out)
const roomFS = (lampSrc, unlitSrc) => `precision highp float;varying vec3 vPos,vNor,vCol,vLm;varying float vPat;varying vec2 vUv;
uniform sampler2D uTex,uLM,uDet;uniform float uTime,uFlat,uDetScale,uBaked,uTorch,uDim;uniform vec3 uEye,uLook;
` + lampSrc + unlitSrc + `float board(float h){return h<0.4?0.5:h<5.6?1.0:h<6.1?0.78:h<7.6?1.0:h<8.6?1.12:h<9.0?0.8:-1.0;}
void main(){
 if(vPat>3.5&&vPat<4.5){gl_FragColor=vec4(vCol*(1.05+0.15*sin(uTime*5.0))*mix(0.35,1.0,unlit(vPos)),1.0);return;}
 vec3 n=normalize(vNor),c=vCol*texture2D(uTex,vUv).rgb,l;
 if(vPat>9.5){l=vLm*(0.55+0.6*max(dot(n,normalize(vec3(0.3,0.85,0.35))),0.0))*unlit(vPos);}
 else{float dn=texture2D(uDet,vUv*uDetScale).g;c*=0.94+0.12*dn;
  if(vLm.z>5000.0){bool bb=vLm.z>20000.0;float h=vLm.z-(bb?30000.0:10000.0),k=bb?board(h):-1.0;
   if(k>0.0)c=vec3(0.86,0.84,0.78)*k*(0.95+0.1*dn);
   c*=mix(vec3(1.0),vec3(0.6,0.54,0.46),clamp(1.0-h/26.0+(texture2D(uDet,vUv*uDetScale*0.31).g-0.5)*0.7,0.0,1.0)*0.5);}
  l=(uBaked>0.5?texture2D(uLM,vLm.xy).rgb*2.0:vec3(0.62+0.38*max(dot(n,normalize(vec3(0.35,0.85,0.4))),0.0)))*unlit(vPos);}
 l*=uDim;
 if(uFlat<0.5){vec3 d=vPos-uEye;float dist=length(d);d/=dist;
  float spot=uTorch*smoothstep(0.80,0.96,dot(d,uLook))*clamp(1.0-dist/170.0,0.0,1.0)+0.25*clamp(1.0-dist/20.0,0.0,1.0),dk=1.0-smoothstep(0.12,0.5,dot(l,vec3(0.333)));
  l+=vec3(1.0,0.96,0.85)*spot*dk*max(dot(n,-d),0.3);if(dk>0.0)l+=lamps(vPos,n)*dk;}
 gl_FragColor=vec4(c*l,1.0);}`;
const NOUNLIT_GLSL = 'float unlit(vec3 P){return 1.0;}\n';
// a program in use, and its uniforms by name (without the u): { pr, loc }
function withLocs(pr, names) { const loc = {}; for (const u of names) loc[u] = gl.getUniformLocation(pr, 'u' + u); return { pr, loc }; }
function roomProgram(lampSrc, unlitSrc) {
  const o = withLocs(program((REAL ? 'invariant gl_Position;' : '') + VS, (REAL ? realRoomFS : roomFS)(lampSrc, unlitSrc), ['aPos', 'aNor', 'aUv', 'aCol', 'aPat', 'aLm']), ['VP', 'Time', 'Flat', 'Eye', 'Look', 'Tex', 'LM', 'Det', 'DetScale', 'Baked', 'Torch', 'Dim', 'LP', 'LD', 'LN', 'Sh', 'DkA', 'DkB', 'Mat', 'Nrm', 'Env', 'Way', 'RLo', 'RHi', 'RFrom', 'RLamp']);
  gl.useProgram(o.pr); gl.uniform1i(o.loc.Tex, 0); gl.uniform1i(o.loc.LM, 1); gl.uniform1i(o.loc.Det, 2); gl.uniform1i(o.loc.Sh, 3);
  if (REAL) { gl.uniform1i(o.loc.Nrm, 4); gl.uniform1i(o.loc.Env, 5); gl.uniform1i(o.loc.Way, 6); }
  return o;
}
// the room's program and the meshes' (below) are the plain ones, or the SHADE ones for a frame with lamps to shade (useShade)
const roomPlain = roomProgram(LAMP_GLSL, UNLIT_GLSL);
let prog = roomPlain.pr, loc = roomPlain.loc;

// ---- program 2: meshes. Same flashlight, plus a shine for wet-looking shells (gloss) ----
const MVS = `attribute vec3 aPos,aNor;attribute vec2 aUv;uniform mat4 uVP,uM;varying vec3 vPos,vNor;varying vec2 vUv;
void main(){vec4 w=uM*vec4(aPos,1.0);vPos=w.xyz;vNor=(uM*vec4(aNor,0.0)).xyz;vUv=aUv;gl_Position=uVP*w;}`;
// (meshMain is shared with program 3 below, which draws the same meshes many at a time: one shading for both)
const meshMain = lampSrc => REAL ? realMeshMain(lampSrc) : lampSrc + `void main(){
 float gs=uGloss*0.65;
 vec3 c=texture2D(uTex,vUv).rgb*uTint;
 if(uGlow>0.5){gl_FragColor=vec4(c,uAlpha);return;}
 vec3 n=normalize(vNor),sun=normalize(vec3(0.3,0.85,0.35)),d=vPos-uEye;float dist=length(d);d/=dist;
 vec3 l=uLit*(0.5+0.65*max(dot(n,sun),0.0));
 vec3 sp=uLit*pow(max(dot(n,normalize(sun-d)),0.0),28.0)*gs;
 float spot=uTorch*smoothstep(0.80,0.96,dot(d,uLook))*clamp(1.0-dist/170.0,0.0,1.0)+0.25*clamp(1.0-dist/20.0,0.0,1.0);
 float dk=uFl*(1.0-smoothstep(0.12,0.5,dot(uLit,vec3(0.333)))),fl=spot*dk;
 l+=vec3(1.0,0.96,0.85)*fl*max(dot(n,-d),0.3);if(dk>0.0)l+=lamps(vPos,n)*dk;
 sp+=vec3(1.0,0.96,0.85)*fl*pow(max(dot(n,-d),0.0),28.0)*gs;
 gl_FragColor=vec4(c*l+sp,uAlpha);}`;
const MFS = lampSrc => (REAL ? REAL_HEAD : '') + `precision highp float;varying vec3 vPos,vNor;varying vec2 vUv;
uniform sampler2D uTex;uniform vec3 uTint,uLit,uEye,uLook;uniform float uGloss,uGlow,uFl,uAlpha,uTorch;
` + meshMain(lampSrc);
function meshProgram(lampSrc) {
  const o = withLocs(program(MVS, MFS(lampSrc), ['aPos', 'aNor', 'aUv']), ['VP', 'M', 'Tex', 'Tint', 'Lit', 'Eye', 'Look', 'Gloss', 'Glow', 'Fl', 'Alpha', 'Torch', 'LP', 'LD', 'LN', 'Sh', 'Mat', 'Nrm', 'Env', 'Turn', 'At', 'RLo', 'RHi', 'RFrom', 'RLamp']);
  gl.useProgram(o.pr); gl.uniform1i(o.loc.Tex, 0); gl.uniform1i(o.loc.Sh, 3); if (REAL) { gl.uniform1i(o.loc.Nrm, 4); gl.uniform1i(o.loc.Env, 5); } gl.useProgram(prog);
  return o;
}
const meshPlain = meshProgram(LAMP_GLSL);
let mprog = meshPlain.pr, mloc = meshPlain.loc;

// ---- textures, painted by the code at start-up. The first ten are the level's pattern numbers. ----
function h2(x, y, s) { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
function vnoise(u, v, fu, fv, s) {     // smooth noise that tiles: fu and fv are how many lumps fit across and down
  const x = u * fu, y = v * fv, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = h2(xi % fu, yi % fv, s), b = h2((xi + 1) % fu, yi % fv, s), c = h2(xi % fu, (yi + 1) % fv, s), d = h2((xi + 1) % fu, (yi + 1) % fv, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(u, v, fu, fv, s, oct = 4) { let t = 0, a = 0.5, n = 0; for (let o = 0; o < oct; o++) { t += vnoise(u, v, fu, fv, s + o * 7) * a; n += a; a *= 0.5; fu *= 2; fv *= 2; } return t / n; }
const fr = v => v - Math.floor(v);
// The painter's kit, for the textures here and in the level files (their paint() runs in this file's scope). Inside a texture u and v
// run 0..1 and the texture tiles; on a wall u runs along it and v up it.
//   PK.ss(a, b, x)       smooth 0..1 as x goes from a to b (a > b runs it the other way)
//   PK.tile(u, v, nu, nv, stagger)  the grid of nu x nv tiles (stagger: every other row moved half a tile) -> { i, j, fu, fv, e }:
//                        which tile, where in it (0..1), and e how far to its nearest edge (in tile widths)
//   PK.tint(c, t)        brightness c in the colour t: [c t0, c t1, c t2]
//   PK.crack(u, v, u0, v0, angle, len, width, seed)  0..1 on a thin wandering line from (u0, v0) (keep it clear of the tile's edges)
const PK = {
  ss(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); },
  tile(u, v, nu, nv, stagger) {
    const j = Math.floor(v * nv), uu = u * nu + (stagger && (j & 1) ? 0.5 : 0), i = Math.floor(uu), fu = uu - i, fv = v * nv - j;
    return { i: ((i % nu) + nu) % nu, j: ((j % nv) + nv) % nv, fu, fv, e: Math.min(fu, fv, 1 - fu, 1 - fv) };
  },
  tint(c, t) { return [c * t[0], c * t[1], c * t[2]]; },
  crack(u, v, u0, v0, a, len, w, s) {
    const du = u - u0, dv = v - v0, ca = Math.cos(a), sa = Math.sin(a), along = du * ca + dv * sa;
    if (along < 0 || along > len) return 0;
    const t = along / len, bend = (vnoise(t, 0.5, 5, 1, s) - 0.5) * len * 0.3, d = Math.abs(-du * sa + dv * ca - bend), ww = w * (0.35 + 0.65 * Math.sin(t * Math.PI));
    return d < ww ? 1 - d / ww : 0;
  }
};
// The level textures, painted for what they are (the old engines' way: each surface its own picture), then cut to 256 colours by makeTex.
// The box's own color multiplies them, so they stay near neutral: about 0.85 on average, the hue only where the paint has its own.
const PAINT = [
  (u, v, x, y) => {                                                                                // 0 plain: paint or enamel, mottled, scuffed one way
    let c = 0.86 + 0.07 * (fbm(u, v, 3, 3, 1) - 0.5) + 0.04 * (fbm(u, v, 16, 16, 2, 2) - 0.5);
    const s = fbm(u, v, 2, 12, 3, 3); if (s > 0.64) c -= (s - 0.64) * 0.4;
    if (h2(x, y, 5) > 0.993) c -= 0.12;
    return PK.tint(c, [1.01, 1, 0.97]);
  },
  (u, v) => {                                                                                      // 1 floor tiles, 2 x 2: marbled, bevelled, dirty grout, a chipped corner here and there
    const t = PK.tile(u, v, 2, 2), dirt = fbm(u, v, 2, 2, 9, 3);
    const chip = h2(t.i, t.j, 7) > 0.5 && Math.hypot(t.fu, t.fv) < 0.07 + 0.04 * h2(t.i, t.j, 8);
    if (t.e < 0.026 || chip) return PK.tint(0.38 + 0.12 * fbm(u, v, 32, 32, 3, 2) - 0.1 * dirt, [1, 0.94, 0.84]);
    const odd = (t.i + t.j) & 1, w = fbm(u, v, 3, 3, 5 + odd, 4);
    const vein = Math.pow(1 - Math.abs(Math.sin((t.fu * 1.3 + t.fv * 0.6 + w * 3) * 6.2832)), 14);
    let c = (odd ? 0.80 : 0.94) - 0.08 * vein + 0.05 * (w - 0.5) + 0.03 * (fbm(u, v, 24, 24, 6, 2) - 0.5) - 0.08 * PK.ss(0.45, 0.8, dirt);
    if (t.e < 0.06) c += t.fu < 0.06 || t.fv < 0.06 ? 0.05 : -0.07;
    return PK.tint(c, odd ? [1, 0.96, 0.9] : [1, 0.99, 0.95]);
  },
  (u, v) => {                                                                                      // 2 wood: four boards, the grain running up, bent lines, a knot on some
    const b = Math.floor(u * 4), fu = fr(u * 4), tone = 0.88 + 0.16 * (h2(b, 3, 11) - 0.5);
    const warp = fbm(u, v, 3, 2, 17 + b, 3), ring = fr(fu * 3 + warp * 1.6 + h2(b, 1, 13) * 7);
    const line = PK.ss(0.7, 0.88, ring) * (1 - PK.ss(0.92, 1, ring));
    let c = tone * (0.86 + 0.14 * (fbm(u, v, 48, 2, 15 + b, 2) - 0.5) - 0.12 * line);
    if (h2(b, 2, 19) > 0.45) {
      const dx = (fu - 0.3 - 0.4 * h2(b, 5, 19)) * 2.2, dy = fr(v - h2(b, 4, 19) + 0.5) - 0.5, d = Math.hypot(dx, dy * 4.5);
      if (d < 0.2) c *= 0.5 + 0.38 * PK.ss(0.06, 0.2, d) + 0.08 * Math.sin(d * 90);
    }
    if (fu < 0.025 || fu > 0.975) c *= 0.5; else if (fu < 0.05) c *= 1.07;
    return [c, c * (0.95 - 0.12 * line), c * (0.88 - 0.2 * line)];
  },
  (u, v) => {                                                                                      // 3 small wall tiles, 4 x 4: glazed, bevelled, a cracked one now and then
    const t = PK.tile(u, v, 4, 4);
    if (t.e < 0.05) return PK.tint(0.58 + 0.1 * fbm(u, v, 32, 32, 17, 2), [1, 0.97, 0.9]);
    let c = 0.9 + 0.05 * (h2(t.i, t.j, 19) - 0.5) + 0.03 * (fbm(u, v, 8, 8, 21, 2) - 0.5);
    if (t.e < 0.12) c += t.fu < 0.12 || t.fv > 0.88 ? 0.06 : -0.08;
    c += 0.07 * Math.pow(Math.max(0, Math.sin((t.fu * 0.8 + t.fv) * 2.4)), 16);
    if (h2(t.i, t.j, 23) > 0.93) c -= 0.4 * PK.crack(t.fu, t.fv, 0.2, 0.3, 0.9, 0.6, 0.03, 25 + t.i);
    return PK.tint(c, [0.99, 1, 1]);
  },
  () => 1,                                                                                         // 4 glowing: not textured
  (u, v) => {                                                                                      // 5 glass: streaks of reflection, smudges
    const w = fbm(u, v, 3, 3, 23, 3), streak = Math.pow(Math.max(0, Math.sin((u + v + w * 0.15) * 12.566)), 10), smudge = PK.ss(0.55, 0.75, fbm(u, v, 5, 5, 24, 3));
    const c = 0.8 + 0.08 * (w - 0.5) + 0.14 * streak - 0.06 * smudge;
    return [c * 0.9, c * 0.98, c * 1.04];
  },
  (u, v) => {                                                                                      // 6 brushed metal: brushed one way, fine bright scratches, a seam between sheets
    let c = 0.74 + 0.16 * fbm(u, v, 1, 64, 27, 3) + 0.06 * (fbm(u, v, 4, 4, 29, 2) - 0.5);
    for (let k = 0; k < 4; k++) c += 0.12 * PK.crack(u, v, 0.15 + 0.6 * h2(k, 1, 31), 0.15 + 0.6 * h2(k, 2, 31), h2(k, 3, 31) * 6.28, 0.1 + 0.15 * h2(k, 4, 31), 0.008, 33 + k);
    if (u < 0.012) c = 0.42; else if (u < 0.028) c += 0.07;
    return PK.tint(c, [0.97, 0.99, 1.03]);
  },
  (u, v) => {                                                                                      // 7 plaster: painted drywall, roller mottle, a taped joint, dings, a hairline crack, faint stains
    let c = 0.87 + 0.1 * (fbm(u, v, 3, 3, 31, 3) - 0.5) + 0.06 * (fbm(u, v, 48, 48, 33, 2) - 0.5) + 0.04 * (fbm(u, v, 12, 4, 34, 2) - 0.5);
    const j = fr(u + 0.25); c += 0.02 * (1 - PK.ss(0, 0.05, Math.min(j, 1 - j)));
    c -= 0.35 * PK.crack(u, v, 0.58, 0.55, 2.2, 0.22, 0.005, 35);
    const dk = h2(Math.floor(u * 12), Math.floor(v * 12), 39);
    if (dk > 0.9) { const d = Math.hypot(fr(u * 12) - 0.5, fr(v * 12) - 0.5); if (d < 0.12) c += d < 0.07 ? -0.07 : 0.03; }
    const stain = PK.ss(0.58, 0.78, fbm(u, v, 3, 3, 37, 4));
    return [c * (1 - 0.03 * stain), c * (1 - 0.06 * stain), c * (1 - 0.14 * stain)];
  },
  (u, v, x, y) => {                                                                                // 8 counter top: speckled laminate
    const k = h2(x, y, 37), m = fbm(u, v, 4, 4, 39, 2);
    if (k > 0.95) return PK.tint(0.5 + 0.1 * m, [1, 0.93, 0.85]);
    return PK.tint(k > 0.89 ? 1 : k > 0.83 ? 0.74 : 0.86 + 0.06 * (m - 0.5), [1, 0.99, 0.96]);
  },
  (u, v) => {                                                                                      // 9 weave: a basket weave of round strands
    const t = PK.tile(u, v, 8, 8), flip = (t.i + t.j) & 1, across = flip ? t.fu : t.fv, along = flip ? t.fv : t.fu;
    const c = 0.5 + 0.38 * Math.sin(fr(across * 3) * Math.PI) + 0.06 * (h2(t.i * 3 + Math.floor(across * 3), t.j, 41) - 0.5) - 0.12 * PK.ss(0.35, 0.5, Math.abs(along - 0.5));
    return PK.tint(c, [1, 0.98, 0.94]);
  },
  (u, v) => 0.5 + 0.9 * (fbm(u, v, 16, 16, 43, 3) - 0.5)                                           // 10 fine detail, laid lightly over every lightmapped surface
];
// how many cm one copy of each level texture covers, and its size in pixels: about 2 to 4 pixels a cm (the old engines' 16 pixels to a
// lumel of light, ours being 6 cm), so a texture reads as painted, not as fine noise
const REP = [48, 60, 48, 32, 16, 40, 32, 96, 24, 16], PSIZE = [128, 128, 128, 128, 16, 128, 128, 256, 64, 64, 256];
// Cut a texture down to its own palette of 256 colours, as the old engines stored theirs: a median cut over its exact colours (each
// weighted by how many pixels have it), each palette colour the mean of the pixels it stands for. One with 256 or fewer is left alone.
function quantise(dc, N) {
  const n = N * N, keys = new Uint32Array(n);
  for (let i = 0, o = 0; i < n; i++, o += 4) keys[i] = dc[o] << 16 | dc[o + 1] << 8 | dc[o + 2];
  const sorted = keys.slice().sort(), uk = new Uint32Array(n), uc = new Uint32Array(n);
  let u = 0;
  for (let i = 0; i < n; i++) { if (!i || sorted[i] !== sorted[i - 1]) uk[u++] = sorted[i]; uc[u - 1]++; }
  if (u <= 256) return;
  const ch = [new Uint8Array(u), new Uint8Array(u), new Uint8Array(u)];
  for (let k = 0; k < u; k++) { ch[0][k] = uk[k] >> 16; ch[1][k] = uk[k] >> 8 & 255; ch[2][k] = uk[k] & 255; }
  const idx = new Uint32Array(u), tmp = new Uint32Array(u), hist = new Float64Array(256), pidx = new Uint16Array(u);
  for (let k = 0; k < u; k++) idx[k] = k;
  // a box: the colours idx[a .. b), their pixels w, the channel spread most (ax) and how much
  const boxOf = (a, b) => {
    let w = 0; const lo = [255, 255, 255], hi = [0, 0, 0];
    for (let i = a; i < b; i++) { const k = idx[i]; w += uc[k]; for (let c = 0; c < 3; c++) { const x = ch[c][k]; if (x < lo[c]) lo[c] = x; if (x > hi[c]) hi[c] = x; } }
    const r = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], ax = r[0] >= r[1] && r[0] >= r[2] ? 0 : r[1] >= r[2] ? 1 : 2;
    return { a, b, w, ax, score: r[ax] * Math.sqrt(w) };
  };
  const boxes = [boxOf(0, u)];
  while (boxes.length < 256) {
    let bi = 0; for (let i = 1; i < boxes.length; i++) if (boxes[i].score > boxes[bi].score) bi = i;
    const B = boxes[bi]; if (B.score <= 0) break;
    const c = ch[B.ax]; hist.fill(0);
    for (let i = B.a; i < B.b; i++) hist[c[idx[i]]] += uc[idx[i]];
    let top = 255; while (!hist[top]) top--;
    let acc = 0, t = 0; for (; t < top; t++) { acc += hist[t]; if (acc >= B.w / 2) break; }       // the values up to t go one way, the rest the other
    if (t >= top) t = top - 1;
    let m = B.a, e = B.b;
    for (let i = B.a; i < B.b; i++) { const k = idx[i]; if (c[k] <= t) tmp[m++] = k; else tmp[--e] = k; }
    idx.set(tmp.subarray(B.a, B.b), B.a);
    boxes[bi] = boxOf(B.a, m); boxes.push(boxOf(m, B.b));
  }
  const pal = new Uint8Array(boxes.length * 3);
  boxes.forEach((B, p) => {
    let r = 0, g = 0, bl = 0;
    for (let i = B.a; i < B.b; i++) { const k = idx[i], w = uc[k]; r += ch[0][k] * w; g += ch[1][k] * w; bl += ch[2][k] * w; pidx[k] = p; }
    pal[p * 3] = Math.round(r / B.w); pal[p * 3 + 1] = Math.round(g / B.w); pal[p * 3 + 2] = Math.round(bl / B.w);
  });
  for (let i = 0, o = 0; i < n; i++, o += 4) {
    let lo = 0, hi = u - 1; const key = keys[i];
    while (lo < hi) { const md = (lo + hi) >> 1; if (uk[md] < key) lo = md + 1; else hi = md; }
    const p = pidx[lo] * 3; dc[o] = pal[p]; dc[o + 1] = pal[p + 1]; dc[o + 2] = pal[p + 2];
  }
}
const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
// paint(u, v, x, y) gives a brightness or [r, g, b], each 0..1, for u and v across the texture (which tiles) and pixel x, y.
// Every texture, the bugs' and the gear's too, is cut to its own 256 colours (quantise).
function makeTex(paint, size = 256) {
  const N = HEADLESS ? 1 : size, d = new Uint8Array(N * N * 4), dc = new Uint8ClampedArray(d.buffer);     // written through dc, so a paint value over 1 stays white instead of wrapping round to black
  for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) {
    const c = paint(x / N, y / N, x, y);
    if (typeof c === 'number') dc[o] = dc[o + 1] = dc[o + 2] = c * 255; else { dc[o] = c[0] * 255; dc[o + 1] = c[1] * 255; dc[o + 2] = c[2] * 255; }
    dc[o + 3] = 255;
  }
  if (N > 1 && !REAL) quantise(dc, N);
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  if (REAL) { t.nrm = paintedRelief(d, N); gl.bindTexture(gl.TEXTURE_2D, t); }
  return t;
}
const TEX = PAINT.map((fn, i) => makeTex(fn, PSIZE[i]));
// a level's own textures: L.textures[i] = { paint(u, v, x, y), rep: cm one copy covers, size } becomes pattern number 11 + i
(L.textures || []).forEach((t, i) => { TEX[11 + i] = makeTex(t.paint, t.size); REP[11 + i] = t.rep || 32; });
gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, REAL ? TEX[10].nrm : TEX[10]); gl.activeTexture(gl.TEXTURE0);
if (REAL) { Env.init(); Fine.init(); Photos.load(); }

// ---- the lightmap: a picture of the light on every surface, made by bake.js. Without one the room is lit flat. ----
const LMAP = (() => { const m = (window.LIGHTMAPS || {})[LEVELNAME]; return m && m.boxes === L.boxes.length ? m : null; })();
// the slopes' planes have charts of their own after the boxes' faces (bake.js): only if the lightmap was baked with these same planes
const PLOK = !!LMAP && (LMAP.planes || 0) === L.boxes.reduce((n, b) => n + (b.bi >= 0 && b.planes ? b.planes.length : 0), 0);
const domAxis = n => Math.abs(n[0]) >= Math.abs(n[1]) && Math.abs(n[0]) >= Math.abs(n[2]) ? 0 : Math.abs(n[1]) >= Math.abs(n[2]) ? 1 : 2;
if (!LMAP) console.warn('No lightmap that fits this level: run  node bake.js ' + LEVELNAME);
// the lightmap the room is drawn with: this one, or the realistic look's finer one once it is there (js/real.js, Fine). Everything else
// (lightAt and so the bugs' eyes, the bots, what moves, the light in a corner of a cut, a bevel or a model) goes by LMAP and lmPix
let DMAP = LMAP;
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
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); lmParams(); if (DMAP !== LMAP) gl.bindTexture(gl.TEXTURE_2D, DMAP.tex); gl.activeTexture(gl.TEXTURE0);
    const cv = document.createElement('canvas'); cv.width = cv.height = LMAP.size;
    const c2 = cv.getContext('2d'); c2.drawImage(im, 0, 0); lmPix = c2.getImageData(0, 0, LMAP.size, LMAP.size).data;
    for (const pr of props) if (!pr.lit) { pr.lit = lightAt(pr.x, pr.y, pr.z); pr.byRoom = true; }
    LGEN++; rebuildWorld(true);           // the bevels' faces take their light from the lightmap, here at last
    fire('light');
  };
  im.src = LMAP.png;
}
const LIT0 = [0.8, 0.8, 0.8], FLASH = [1.6, 1.6, 1.6], WHITE = [1, 1, 1];
// Has box s charts of its own in the lightmap? Not if it was added in play (bi -1), nor if it is small: bake.js gives no charts to the
// clutter (bake.small), and LMAP.rects holds 0, 0, 0, 0 for its faces. Such a box is lit from what lies under it (plainLight).
const charted = s => !!LMAP && s.bi >= 0 && LMAP.rects[s.bi * 24 + 2] > 0;
// how far along box s's axis a (0 x, 1 y, 2 z) a point lies, 0..1 from its low side; but with fromHighZ, z from its high side
function lmAlong(s, a, x, y, z, fromHighZ) { return a === 0 ? (x - s.x0) / (s.x1 - s.x0) : a === 1 ? (y - s.y0) / (s.y1 - s.y0) : fromHighZ ? (s.z1 - z) / (s.z1 - s.z0) : (z - s.z0) / (s.z1 - s.z0); }
// The baked light at a point on face f of a box s that has charts (charted). Faces: 0 +x, 1 -x, 2 +y (top), 3 -y, 4 -z, 5 +z.
function faceLight(s, f, x, y, z, out) {
  const r = LMAP.rects, o = (s.bi * 6 + f) * 4, i = f >> 1, ua = (i + 1) % 3, va = (i + 2) % 3;
  // a box's own axes are x, y and -z: lumels run from the low side along x and y, from the high side along z
  const fu = lmAlong(s, ua, x, y, z, true), fv = lmAlong(s, va, x, y, z, true);
  const iu = Math.round(clamp(fu, 0, 1) * (r[o + 2] - 1)), iv = Math.round(clamp(fv, 0, 1) * (r[o + 3] - 1)), q = ((r[o + 1] + iv) * LMAP.size + r[o] + iu) * 4;
  out[0] = lmPix[q] / 127.5; out[1] = lmPix[q + 1] / 127.5; out[2] = lmPix[q + 2] / 127.5;
  return out;
}
// The baked light at a point on slope plane j (0, 1 ...) of a baked box s: its chart runs along the axes other than the one the plane faces most
function planeLight(s, j, x, y, z, out) {
  const r = LMAP.rects, o = (LMAP.boxes * 6 + s.pj + j) * 4, a = domAxis(s.planes[j]), ua = (a + 1) % 3, va = (a + 2) % 3;
  const iu = Math.round(clamp(lmAlong(s, ua, x, y, z, false), 0, 1) * (r[o + 2] - 1)), iv = Math.round(clamp(lmAlong(s, va, x, y, z, false), 0, 1) * (r[o + 3] - 1)), q = ((r[o + 1] + iv) * LMAP.size + r[o] + iu) * 4;
  out[0] = lmPix[q] / 127.5; out[1] = lmPix[q + 1] / 127.5; out[2] = lmPix[q + 2] / 127.5;
  return out;
}
// the light falling on the surface under a point, for things that move (the way the old engines lit their models): a new [r, g, b],
// or LIT0 (not to be changed) where there is no baked light. The boxes with no charts (charted) are looked past, down to the first
// one that has them; none within 3 m: LIT0. Given out (an array of its own, not LIT0), it is written into that instead, so that a
// thing lit every frame keeps one array. (draw() calls it by this name, so a test that puts in its own lightAt lights the bugs and
// the hand with it.)
function lightAt(x, y, z, out) {
  if (!lmPix || BRIGHT) return LIT0;
  const q = nearQ(x, y - 300, z, x, y + 1, z);
  let best = null, top = -1e9;
  for (let i = 0; i < q.length; i++) { const b = q[i], t = b.planes ? topAt(b, x, z) : b.y1; if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && t <= y + 1 && t > top && charted(b.src || b)) { top = t; best = b; } }
  const s = best && (best.src || best);
  if (!s) return LIT0;
  const o = out && out !== LIT0 ? out : [0, 0, 0];
  let on = false;
  if (s.planes && top < s.y1 - 1e-6) {          // on a slope: the plane that is its top there
    const P = s.planes; let j = -1;
    for (let k = 0; k < P.length; k++) if (P[k][1] > 0.05 && Math.abs((P[k][3] - P[k][0] * x - P[k][2] * z) / P[k][1] - top) < 1e-4) j = k;
    if (j >= 0 && PLOK) { planeLight(s, j, x, top, z, o); on = true; }
  }
  if (!on) faceLight(s, 2, x, s.y1, z, o);
  const dm = unlitN ? R.dim * unlitAt(x, y, z) : R.dim;      // (the room's light turned down: js/worksite.js's breaker; its lamp out: js/dark.js)
  o[0] = Math.max(0.12, o[0] * dm); o[1] = Math.max(0.12, o[1] * dm); o[2] = Math.max(0.12, o[2] * dm);
  return o;
}
// the rooms whose lamp is out, as the world's shader has them (UNLIT_GLSL): x0, z0, x1, z1 and y0, y1, the light left, each
const unlitA = new Float32Array(NUNLIT * 4), unlitB = new Float32Array(NUNLIT * 4);
let unlitN = 0;
for (let i = 0; i < NUNLIT; i++) unlitB[i * 4 + 2] = 1;
const UNLIT_NONE = unlitB.slice();
on('light', () => { for (const pr of props) if (pr.byRoom) pr.lit = lightAt(pr.x, pr.y, pr.z); });      // (the level's things standing about, whose light was the room's)
function unlitAt(x, y, z) {
  let f = 1;
  for (let i = 0; i < unlitN; i++) {
    const k = i * 4, dx = Math.max(unlitA[k] - x, x - unlitA[k + 2], 0), dy = Math.max(unlitB[k] - y, y - unlitB[k + 1], 0), dz = Math.max(unlitA[k + 1] - z, z - unlitA[k + 3], 0);
    const d = Math.min(1, Math.sqrt(dx * dx + dy * dy + dz * dz) / 25);
    f *= unlitB[k + 2] + (1 - unlitB[k + 2]) * d * d * (3 - 2 * d);
  }
  return f;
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
// The light on a box with no charts (charted): what lightAt finds under each of its eight corners (plainCorners, kept in PLC until
// the box moves or the lightmap arrives (LGEN): about 0.2 ms a box, too much to pay again each time its chunk is re-made), blended by
// where the point lies between them (plainLight).
const PLC = new WeakMap();
function plainCorners(b) {
  const key = b.x0 + ',' + b.y0 + ',' + b.z0 + ',' + b.x1 + ',' + b.y1 + ',' + b.z1 + ',' + LGEN, kept = PLC.get(b);
  if (kept && kept.key === key) return kept.pl;
  const pl = new Float32Array(24);
  for (let k = 0; k < 8; k++) { const l = lightAt(k & 1 ? b.x1 : b.x0, k & 2 ? b.y1 : b.y0, k & 4 ? b.z1 : b.z0); pl[k * 3] = l[0]; pl[k * 3 + 1] = l[1]; pl[k * 3 + 2] = l[2]; }
  PLC.set(b, { key, pl });
  return pl;
}
function plainLight(pl, b, x, y, z, out) {
  const fx = b.x1 > b.x0 ? clamp((x - b.x0) / (b.x1 - b.x0), 0, 1) : 0, fy = b.y1 > b.y0 ? clamp((y - b.y0) / (b.y1 - b.y0), 0, 1) : 0, fz = b.z1 > b.z0 ? clamp((z - b.z0) / (b.z1 - b.z0), 0, 1) : 0;
  out[0] = out[1] = out[2] = 0;
  for (let k = 0; k < 8; k++) {
    const w = (k & 1 ? fx : 1 - fx) * (k & 2 ? fy : 1 - fy) * (k & 4 ? fz : 1 - fz);
    out[0] += pl[k * 3] * w; out[1] += pl[k * 3 + 1] * w; out[2] += pl[k * 3 + 2] * w;
  }
  return out;
}

// ---- geometry written every frame. One vertex: position 3, normal 3, color 3, how it is lit 1, texture spot 2, light 3 ----
const STRIDE = 15;
const CORN = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
// a box with centre c, half sizes h, turned about the vertical so its "right" is (ax,0,az).
// pat 4 glows by itself; anything else is lit by `lit`, the light [r,g,b] picked up where it stands
// (EA, EN: the box's three axes, scaled and unit, 3 numbers each; EH its half sizes: worked out into these for each box, not made anew)
const EA = new Float64Array(9), EN = new Float64Array(9), EH = new Float64Array(3);
function emitBox(m, cx, cy, cz, hx, hy, hz, ax, az, col, pat, lit) {
  const A = EA, N = EN, H = EH;
  A[0] = ax * hx; A[1] = 0; A[2] = az * hx; A[3] = 0; A[4] = hy; A[5] = 0; A[6] = az * hz; A[7] = 0; A[8] = -ax * hz;
  N[0] = ax; N[1] = 0; N[2] = az; N[3] = 0; N[4] = 1; N[5] = 0; N[6] = az; N[7] = 0; N[8] = -ax; H[0] = hx; H[1] = hy; H[2] = hz;
  const a = m.a, lt = lit || LIT0, pt = pat === 4 ? 4 : 10; let n = m.n;
  if (n + 36 * STRIDE > a.length) return;
  for (let f = 0; f < 6; f++) {
    const i = f >> 1, s = f & 1 ? -1 : 1, iu = (i + 1) % 3 * 3, iv = (i + 2) % 3 * 3, ip = i * 3, su = H[(i + 1) % 3] / 8, sv = H[(i + 2) % 3] / 8;
    const U0 = A[iu], U1 = A[iu + 1], U2 = A[iu + 2], V0 = A[iv], V1 = A[iv + 1], V2 = A[iv + 2];
    const px = cx + A[ip] * s, py = cy + A[ip + 1] * s, pz = cz + A[ip + 2] * s, nx = N[ip] * s, ny = N[ip + 1] * s, nz = N[ip + 2] * s;
    for (let c = 0; c < 6; c++) {
      const u = CORN[c][0], v = CORN[c][1];
      a[n++] = px + U0 * u + V0 * v; a[n++] = py + U1 * u + V1 * v; a[n++] = pz + U2 * u + V2 * v;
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
// A piece left by a cut (it has .src) keeps the lightmap of the box it came from on its original faces; its freshly cut faces, and
// boxes that were never baked, carry their light in each corner instead.
// The world is cut into chunks: a cell CHUNK cm square on x and z, and a storey (L.floors, the lines js/modes.js's storey() uses: the
// crawl space, the house, the attic). A box belongs to the chunk of its centre (box.chunk). A storey of its own because a cut in a floor
// or the furniture of one room should not re-make the room over it or under it, and a view along a floor sees little of the others.
// Each chunk keeps its bounding box (its boxes' together: the bevels lie inside them). R.rebuildWorld() re-makes only the chunks whose
// boxes changed (core.js's boxChanged, filled by addBox and removeBox) and writes only their part of the vertex buffer; it re-makes them
// all when the lightmap has come (LGEN), when it is told nothing changed, or with R.rebuildWorld(true).
// The vertex buffer (world.a is a copy of it): for each texture in turn, a slot per chunk that has some, with room to spare (a cut adds
// pieces); then free room at the end, where a slot that outgrows its room moves (its old room is left zeroed: a triangle of zeros is
// never drawn). With no free room left everything is laid out afresh (only copied: no chunk is re-made for it). A frame skips the chunks
// wholly outside the view (cullChunks) and draws each texture's slots in runs: the slots of chunks that may be in view, joined over gaps
// of up to world.bridge (BRIDGE) vertices (one draw call costs about what drawing that much off screen does; wruns, worldRuns).
// Not done yet: portals through the doorways, to skip the rooms behind the walls in view as well.
const CHUNK = 200, BRIDGE = 2048, FLOORS = L.floors || [-1, 240];
const chunks = new Map(), slotsOf = new Map(), wruns = [], worldBuf = gl.createBuffer(), ct = [0, 0, 0];
const world = { a: new Float32Array(0), cap: 0, end: 0, pats: [], bridge: BRIDGE, stat: { made: 0, full: false, moved: 0, layouts: 0, seen: 0 } };
// Grime and baseboards, painted by the shader by height over the floor (looks only: no boxes are added). Worked out once a box (kept as
// box.trim; a piece left by a cut uses its src's), for its
// four upright faces: 0 nothing, else (10000 grime, or 30000 grime and a baseboard) less the floor's height, to which a corner adds its
// own y (the shader reads it from the third light number, which a baked face does not use). A face gets grime when its box stands on a
// floor (a solid at least 30 by 30 under its middle, flatter than it is wide) and reaches 12 over it (worked out again if the box has
// moved up or down: the movers in js/secrets.js); a baseboard too when it is plaster, reaches 40 over the floor
// and has room in front of it (a wall's skin seen from inside its cavity has none).
// what a box is drawn with: its own texture and color, or its photo's (js/real.js)
const lookOf = b => REAL ? Photos.of(b) : null, patOf = b => { const k = lookOf(b); return k ? k.pat : b.pat; };
// a photo with a grain runs along the longer side of a face (axes i across, j up: turned if across is the longer), and each box of the
// level has a piece of it of its own, so that two doors side by side are not the same board: [turned, move u, move v]
const grainOf = (k, s, i, j) => { const n = s.bi >= 0 ? s.bi : 0, d = [s.x1 - s.x0, s.y1 - s.y0, s.z1 - s.z0]; return [d[i] > d[j], h2(n, 1, 71), h2(n, 2, 71)]; };
const FACEN = [[1, 0], [-1, 0], null, null, [0, -1], [0, 1]];
function trimOf(s) {
  const t = s.trim = [0, 0, 0, 0, 0, 0]; s.trimY = s.y0;
  if (s.pat === 4 || s.pat === 5) return t;
  const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2, q = nearQ(cx, s.y0 - 40, cz, cx, s.y0 + 1.5, cz);
  let fy = -1e9;
  for (let k = 0; k < q.length; k++) {
    const o = q[k];
    if (o !== s && o.y1 <= s.y0 + 1.5 && o.y1 > fy && o.x1 - o.x0 >= 30 && o.z1 - o.z0 >= 30 && o.y1 - o.y0 < Math.min(o.x1 - o.x0, o.z1 - o.z0) && cx >= o.x0 && cx <= o.x1 && cz >= o.z0 && cz <= o.z1) fy = o.y1;
  }
  if (fy < -1e8 || s.y1 - fy < 12) return t;
  for (const f of [0, 1, 4, 5]) {
    let bb = false;
    if (s.pat === 7 && s.y1 - fy >= 40) {
      const [nx, nz] = FACEN[f], y = Math.min(fy + 15, s.y1 - 1); let open = 0;
      for (let j = 1; j <= 5 && open < 2; j++) {
        const x = nx ? (nx > 0 ? s.x1 : s.x0) + nx * 0.05 : s.x0 + (s.x1 - s.x0) * j / 6, z = nz ? (nz > 0 ? s.z1 : s.z0) + nz * 0.05 : s.z0 + (s.z1 - s.z0) * j / 6;
        if (!raycast(x, y, z, nx, 0, nz, 14)) open++;
      }
      bb = open >= 2;
    }
    t[f] = (bb ? 30000 : 10000) - fy;
  }
  return t;
}
// ---- bevels: a box drawn with its edges cut off. Looks only: it stays a box to everything else (moving, the light baker, the cutter,
// the bugs). The level says which stay square: L.square, the colors (the very arrays its boxes carry) of walls, floors, the frame.
// Any other box of the level as baked, at least 2 every way and 6 one way, has its edges bevelled by 12% of its least size (0.9 at
// most; under 0.25 none); an upright post (at most 12 across, near square, 2.5 times as tall as wide) has its four upright edges cut instead, which
// makes it eight-sided. A piece left by a cut is drawn as its src's shape clipped to the piece, so a hole's edges are square and the
// rest stays as it was. The bevel's faces take their light from the baked faces beside them (cutLight), corner by corner (a box with
// no charts: plainLight).
// The shapes are made the way the old map compilers made brushes: every face is a big square on its plane, clipped by all the others.
let SQUARE = null, LGEN = 0;
function bevOf(s) {                    // 0 square, e > 0 every edge cut by e, e < 0 only the upright edges, by -e (kept as box.bev)
  if (s.bev !== undefined) return s.bev;
  if (!SQUARE) SQUARE = new Set(L.square || []);
  const dx = s.x1 - s.x0, dy = s.y1 - s.y0, dz = s.z1 - s.z0, m = Math.min(dx, dy, dz), w = Math.max(dx, dz), nw = Math.min(dx, dz);
  let v = 0;
  if (s.bi < 0 || s.planes || s.pat === 4 || s.pat === 5 || SQUARE.has(s.color) || m < 2 || Math.max(dx, dy, dz) < 6) v = 0;
  else if (w <= 12 && nw >= 0.6 * w && dy >= 2.5 * w) v = -0.293 * nw;
  else { const e = Math.min(0.9, 0.12 * m); v = e >= 0.25 ? e : 0; }
  return (s.bev = v);
}
// a plane is [nx, ny, nz, d, kind]: inside where n.p <= d; kind 0..5 the box's face (0 +x, 1 -x, 2 +y, 3 -y, 4 -z, 5 +z), 6 a bevel,
// 7 + j the box's slope plane j (box.planes, js/core.js: a slope is drawn by the same code, with no bevel)
function boxPlanes(b, out) { out.push([1, 0, 0, b.x1, 0], [-1, 0, 0, -b.x0, 1], [0, 1, 0, b.y1, 2], [0, -1, 0, -b.y0, 3], [0, 0, -1, -b.z0, 4], [0, 0, 1, b.z1, 5]); }
const EDGES_ALL = [[0, 2], [0, 3], [1, 2], [1, 3], [0, 4], [0, 5], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]], EDGES_UP = [[0, 4], [0, 5], [1, 4], [1, 5]];
function bevelPlanes(s, e, upright, out) {
  const P = []; boxPlanes(s, P);
  const k = Math.SQRT1_2;
  for (const [p, q] of upright ? EDGES_UP : EDGES_ALL) { const A = P[p], B = P[q]; out.push([(A[0] + B[0]) * k, (A[1] + B[1]) * k, (A[2] + B[2]) * k, (A[3] + B[3] - e) * k, 6]); }
}
function clipPoly(pts, pl) {
  const out = [], n = pts.length, nx = pl[0], ny = pl[1], nz = pl[2], d = pl[3] + 1e-6;
  for (let i = 0; i < n; i++) {
    const A = pts[i], B = pts[(i + 1) % n], da = A[0] * nx + A[1] * ny + A[2] * nz - d, db = B[0] * nx + B[1] * ny + B[2] * nz - d;
    if (da <= 0) out.push(A);
    if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); }
  }
  return out;
}
// the faces of the solid inside all the planes: [{ pl, pts }], each pts a flat convex outline
function brushPolys(b, planes) {
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2, R = (b.x1 - b.x0) + (b.y1 - b.y0) + (b.z1 - b.z0) + 1, polys = [];
  for (const pl of planes) {
    const nx = pl[0], ny = pl[1], nz = pl[2], dc = nx * cx + ny * cy + nz * cz - pl[3], px = cx - nx * dc, py = cy - ny * dc, pz = cz - nz * dc;
    let ax = Math.abs(nx) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    let ux = ny * ax[2] - nz * ax[1], uy = nz * ax[0] - nx * ax[2], uz = nx * ax[1] - ny * ax[0]; const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
    const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
    let pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [px + (ux * s + vx * t) * R, py + (uy * s + vy * t) * R, pz + (uz * s + vz * t) * R]);
    for (const q of planes) { if (q === pl) continue; pts = clipPoly(pts, q); if (pts.length < 3) break; }
    const kept = [];
    for (const p of pts) { const l = kept[kept.length - 1]; if (!l || Math.abs(l[0] - p[0]) + Math.abs(l[1] - p[1]) + Math.abs(l[2] - p[2]) > 1e-5) kept.push(p); }
    while (kept.length > 2) { const f = kept[0], l = kept[kept.length - 1]; if (Math.abs(f[0] - l[0]) + Math.abs(f[1] - l[1]) + Math.abs(f[2] - l[2]) > 1e-5) break; kept.pop(); }
    if (kept.length >= 3) polys.push({ pl, pts: kept });
  }
  return polys;
}
// a bevelled box's or a slope's vertices, kept (BLK) until it or its src moves or the lightmap arrives (LGEN)
const BLK = new WeakMap();
function brushBlock(b, s, e) {
  const key = b.x0 + ',' + b.y0 + ',' + b.z0 + ',' + b.x1 + ',' + b.y1 + ',' + b.z1 + ',' + (s === b ? '' : s.x0 + ',' + s.y0 + ',' + s.z0 + ',' + s.x1 + ',' + s.y1 + ',' + s.z1) + ',' + e + ',' + LGEN;
  const kept = BLK.get(b); if (kept && kept.key === key) return kept.a;
  const planes = []; boxPlanes(b, planes); if (e) bevelPlanes(s, Math.abs(e), e < 0, planes);
  if (s.planes) s.planes.forEach((q, j) => planes.push([q[0], q[1], q[2], q[3], 7 + j]));
  const look = lookOf(b), baked = charted(s), rep = REP[look ? look.pat : b.pat] || 16, trim = s.trim && s.trimY === s.y0 ? s.trim : trimOf(s), col = look ? look.tint : b.color, top = look ? 8 : 1;
  const slo = [s.x0, s.y0, s.z0], shi = [s.x1, s.y1, s.z1], sd = [s.x1, -s.x0, s.y1, -s.y0, -s.z0, s.z1], out = [];
  let unbaked = null;
  for (const { pl, pts } of brushPolys(b, planes)) {
    const f = pl[4], anx = Math.abs(pl[0]), any = Math.abs(pl[1]), anz = Math.abs(pl[2]), ax = anx >= any && anx >= anz ? 0 : any >= anz ? 1 : 2;
    const slope = f >= 7, own = slope || f < 6 && Math.abs(pl[3] - sd[f]) < 1e-4, r = baked && own && (!slope || PLOK) ? DMAP.rects : null;
    const o = slope ? (LMAP ? (LMAP.boxes * 6 + s.pj + f - 7) * 4 : 0) : (s.bi * 6 + f) * 4;
    const lmFlag = r || !LMAP || BRIGHT ? 0 : 10, k = f === 6 ? 1.04 : own ? 1 : 1.12, i = slope ? ax : f >> 1, ua = (i + 1) % 3, va = (i + 2) % 3, gr = look && look.grain ? grainOf(look, s, ax === 0 ? 2 : 0, ax === 1 ? 2 : 1) : null;
    for (let t = 1; t + 1 < pts.length; t++) for (const w of [pts[0], pts[t], pts[t + 1]]) {
      const x = w[0], y = w[1], z = w[2];
      out.push(x, y, z, pl[0], pl[1], pl[2], Math.min(top, col[0] * k), Math.min(top, col[1] * k), Math.min(top, col[2] * k), gr && gr[0] ? lmFlag + 0.25 : lmFlag);
      const tu = (ax === 0 ? z : x) / rep, tv = (ax === 1 ? z : y) / rep;
      if (gr) out.push((gr[0] ? tv : tu) + gr[1], (gr[0] ? tu : tv) + gr[2]); else out.push(tu, tv);
      if (r && slope) {                 // a slope's chart runs from the low side on both its axes (bake.js)
        const fu = (w[ua] - slo[ua]) / (shi[ua] - slo[ua]), fv = (w[va] - slo[va]) / (shi[va] - slo[va]);
        out.push((r[o] + 0.5 + fu * (r[o + 2] - 1)) / DMAP.size, (r[o + 1] + 0.5 + fv * (r[o + 3] - 1)) / DMAP.size, 0);
      } else if (r) {
        const fu = ua === 2 ? (shi[2] - z) / (shi[2] - slo[2]) : (w[ua] - slo[ua]) / (shi[ua] - slo[ua]), fv = va === 2 ? (shi[2] - z) / (shi[2] - slo[2]) : (w[va] - slo[va]) / (shi[va] - slo[va]);
        out.push((r[o] + 0.5 + fu * (r[o + 2] - 1)) / DMAP.size, (r[o + 1] + 0.5 + fv * (r[o + 3] - 1)) / DMAP.size, trim[f] ? trim[f] + y : 0);
      } else if (lmFlag === 10) {
        if (baked && lmPix) cutLight(s, x, y, z, ct);
        else plainLight(unbaked || (unbaked = plainCorners(b)), b, x, y, z, ct);
        out.push(ct[0], ct[1], ct[2]);
      } else out.push(0, 0, own && trim[f] ? trim[f] + y : 0);
    }
  }
  const fa = new Float32Array(out); BLK.set(b, { key, a: fa });
  return fa;
}
// a plain box's 36 vertices into a at n (a bevelled box or a slope comes from brushBlock instead): the new n
function emitWorldBox(b, a, n) {
  const s = b.src || b, look = lookOf(b), baked = charted(s), rep = REP[look ? look.pat : b.pat] || 16, glow = b.pat === 4, col = look ? look.tint : b.color, top = look ? 8 : 1;
  const c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2], h = [(b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2];
  const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1], slo = [s.x0, s.y0, s.z0], shi = [s.x1, s.y1, s.z1];
  let unbaked = null;
  const trim = glow ? null : s.trim && s.trimY === s.y0 ? s.trim : trimOf(s);
  for (let f = 0; f < 6; f++) {
    const i = f >> 1, sg = f & 1 ? -1 : 1, ua = (i + 1) % 3, va = (i + 2) % 3;
    const high = i === 2 ? sg < 0 : sg > 0;                                            // the face on the high side of world axis i (the box's third axis is -z)
    const own = Math.abs((high ? hi[i] : lo[i]) - (high ? shi[i] : slo[i])) < 1e-4;    // an original face of the baked box, not a cut one
    const r = baked && own ? DMAP.rects : null, o = (s.bi * 6 + f) * 4;
    const lmFlag = glow ? 4 : r || !LMAP || BRIGHT ? 0 : 10, k = own ? 1 : 1.12, gr = look && look.grain ? grainOf(look, s, i === 0 ? 2 : 0, i === 1 ? 2 : 1) : null;
    for (const [u, v] of CORN) {
      const P = [0, 0, 0], Nn = [0, 0, 0]; P[i] = h[i] * sg; P[ua] = h[ua] * u; P[va] = h[va] * v; Nn[i] = sg;
      const x = c[0] + P[0], y = c[1] + P[1], z = c[2] - P[2], w = [x, y, z];
      a[n++] = x; a[n++] = y; a[n++] = z; a[n++] = Nn[0]; a[n++] = Nn[1]; a[n++] = -Nn[2];
      a[n++] = Math.min(top, col[0] * k); a[n++] = Math.min(top, col[1] * k); a[n++] = Math.min(top, col[2] * k); a[n++] = gr && gr[0] ? lmFlag + 0.25 : lmFlag;
      const tu = (i === 0 ? z : x) / rep, tv = (i === 1 ? z : y) / rep;
      if (gr) { a[n++] = (gr[0] ? tv : tu) + gr[1]; a[n++] = (gr[0] ? tu : tv) + gr[2]; } else { a[n++] = tu; a[n++] = tv; }
      if (r) {
        const fu = ua === 2 ? (shi[2] - z) / (shi[2] - slo[2]) : (w[ua] - slo[ua]) / (shi[ua] - slo[ua]), fv = va === 2 ? (shi[2] - z) / (shi[2] - slo[2]) : (w[va] - slo[va]) / (shi[va] - slo[va]);
        a[n++] = (r[o] + 0.5 + fu * (r[o + 2] - 1)) / DMAP.size; a[n++] = (r[o + 1] + 0.5 + fv * (r[o + 3] - 1)) / DMAP.size; a[n++] = trim && trim[f] ? trim[f] + y : 0;
      } else if (lmFlag === 10) {
        if (baked && lmPix) cutLight(s, x, y, z, ct);
        else plainLight(unbaked || (unbaked = plainCorners(b)), b, x, y, z, ct);
        a[n++] = ct[0]; a[n++] = ct[1]; a[n++] = ct[2];
      } else { a[n++] = 0; a[n++] = 0; a[n++] = lmFlag === 0 && own && trim && trim[f] ? trim[f] + y : 0; }
    }
  }
  return n;
}
// the chunk a box belongs to, made if it is not there yet
function chunkFor(b) {
  const ix = Math.floor((b.x0 + b.x1) / 2 / CHUNK), iz = Math.floor((b.z0 + b.z1) / 2 / CHUNK), cy = (b.y0 + b.y1) / 2, iy = cy < FLOORS[0] ? 0 : cy < FLOORS[1] ? 1 : 2, key = ix + ',' + iz + ',' + iy;
  let c = chunks.get(key);
  if (!c) chunks.set(key, c = { key, ix, iy, iz, boxes: new Set(), bb: [0, 0, 0, 0, 0, 0], slots: new Map(), tmp: null, dirty: true, vis: true });
  return c;
}
const drawnPat = o => o.a ? o.pat : patOf(o), byPatSeq = (p, q) => drawnPat(p) - drawnPat(q) || p.seq - q.seq;      // (o.a: a skin's block)
// ---- skins: a model drawn in the place of some of the room's boxes (js/props.js makes them, levels/<level>-models.js lists them) ----
// Looks only: the boxes stay where they are for everything else (moving, shooting, the light baker, the bugs, the bots' map). The model
// is a part of the room: written into the chunk of its first box (the anchor), so it is culled, lit and dimmed with it, and goes where
// that box goes (a mover, js/usables.js) and away while that box is out of the world. A cut in any of its boxes, or one of them taken
// out by itself, shows the boxes again in the model's place till they are whole (a new game mends them).
//   R.skin(boxes, parts, near) -> the skin. parts: [{ v: a MeshKit mesh where it stands in the room, c: [r,g,b], pat: a texture's
//   number (4 glows), k: the texture's size (1) }]. near: more boxes, still drawn, that it takes its light from too (with no boxes
//   of its own to hide, it hangs on the first of these). Call R.rebuildWorld() when they are all made.
const skins = [], NOVERTS = new Float32Array(0);
function skin(boxes, parts, near) {
  const all = boxes.concat(near || []), a = all[0]; if (!a) return null;
  const k = { boxes, all, parts, anchor: a, at: [a.x0, a.y0, a.z0], off: false, key: '', blocks: null, ids: null };
  for (const b of boxes) { b.skin = k; if (b.chunk) boxChanged.set(b, true); }
  (a.skins = a.skins || []).push(k); if (a.chunk) boxChanged.set(a, true);
  skins.push(k);
  return k;
}
// is every box of a skin in the world, whole? (none of them there: it is on the move, or put away)
function skinWhole(k) { let n = 0; for (const b of k.boxes) if (b.chunk) n++; return !n || n === k.boxes.length; }
function checkSkins() {
  for (const k of skins) { const off = !skinWhole(k); if (off === k.off) continue; k.off = off; for (const b of k.all) if (b.chunk) b.chunk.dirty = true; }
}
// The light on a skin's corner at (x, y, z), its normal n: the baked light of its boxes on the sides it looks towards, each side taken
// from the box that is outermost there. Boxes with no charts: what lies under them (plainLight over the whole of them).
const sl = [0, 0, 0];
function skinLight(k, x, y, z, n, hull, out) {
  out[0] = out[1] = out[2] = 0;
  if (!lmPix || !k.charted) { plainLight(plainCorners(hull), hull, x, y, z, out); return out; }
  let sum = 0;
  for (let a = 0; a < 3; a++) {
    const w = n[a] * n[a]; if (w < 0.02) continue;
    const up = n[a] > 0, u = (a + 1) % 3, v = (a + 2) % 3, P = [x, y, z]; let best = null, bs = 1e9;
    for (const b of k.all) {
      if (!charted(b.src || b)) continue;
      const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
      const du = Math.max(lo[u] - P[u], P[u] - hi[u], 0), dv = Math.max(lo[v] - P[v], P[v] - hi[v], 0), s = Math.max(0, du + dv - 0.5) * 20 - (up ? hi[a] : -lo[a]);
      if (s < bs) { bs = s; best = b; }
    }
    if (!best) continue;
    faceLight(best, a === 2 ? (up ? 5 : 4) : a * 2 + (up ? 0 : 1), x, y, z, sl);
    out[0] += sl[0] * w; out[1] += sl[1] * w; out[2] += sl[2] * w; sum += w;
  }
  if (sum) { out[0] /= sum; out[1] /= sum; out[2] /= sum; }
  return out;
}
const triAxis = (v, i) => { const e = [v[i + 8] - v[i], v[i + 9] - v[i + 1], v[i + 10] - v[i + 2]], f = [v[i + 16] - v[i], v[i + 17] - v[i + 1], v[i + 18] - v[i + 2]], x = Math.abs(e[1] * f[2] - e[2] * f[1]), y = Math.abs(e[2] * f[0] - e[0] * f[2]), z = Math.abs(e[0] * f[1] - e[1] * f[0]); return x >= y && x >= z ? 0 : y >= z ? 1 : 2; };
// a skin's vertices, [{ pat, a }], kept until its anchor moves or the lightmap comes
function skinBlocks(k) {
  const A = k.anchor, o = [A.x0 - k.at[0], A.y0 - k.at[1], A.z0 - k.at[2]], key = o.join() + ',' + LGEN;
  if (k.key === key) return k.blocks;
  const hull = { x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9 };
  for (const b of k.all) { hull.x0 = Math.min(hull.x0, b.x0); hull.y0 = Math.min(hull.y0, b.y0); hull.z0 = Math.min(hull.z0, b.z0); hull.x1 = Math.max(hull.x1, b.x1); hull.y1 = Math.max(hull.y1, b.y1); hull.z1 = Math.max(hull.z1, b.z1); }
  k.charted = k.all.some(b => charted(b.src || b));
  k.blocks = k.parts.map(q => {
    const look = REAL ? Photos.part(q.pat, q.c) : null, qc = look ? look.tint : q.c, v = q.v, pat = look ? look.pat : q.pat || 0, rep = (REP[pat] || 16) * (q.k || 1), a = new Float32Array(v.length / 8 * STRIDE), nn = [0, 0, 0], flag = pat === 4 ? 4 : BRIGHT || !LMAP ? 0 : 10; let n = 0;
    for (let i = 0; i < v.length; i += 24) {
      const ax = triAxis(v, i);
      for (let j = i; j < i + 24; j += 8) {
        const x = v[j] + o[0], y = v[j + 1] + o[1], z = v[j + 2] + o[2]; nn[0] = v[j + 3]; nn[1] = v[j + 4]; nn[2] = v[j + 5];
        a[n++] = x; a[n++] = y; a[n++] = z; a[n++] = nn[0]; a[n++] = nn[1]; a[n++] = nn[2]; a[n++] = qc[0]; a[n++] = qc[1]; a[n++] = qc[2]; a[n++] = flag;
        a[n++] = (ax === 0 ? v[j + 2] : v[j]) / rep; a[n++] = (ax === 1 ? v[j + 2] : v[j + 1]) / rep;
        if (flag === 10) { skinLight(k, x, y, z, nn, hull, ct); a[n++] = ct[0]; a[n++] = ct[1]; a[n++] = ct[2]; } else { a[n++] = 0; a[n++] = 0; a[n++] = 0; }
      }
    }
    return { pat, a };
  });
  k.key = key;
  return k.blocks;
}
// the skins of some boxes on the move, at the offset o: gives back the set of those boxes that are not to be drawn themselves
function skinsMoving(boxes, o, lit) {
  const seen = new Set(), hid = new Set();
  for (const b of boxes) { for (const k of b.skins || []) if (!k.off && !seen.has(k)) { seen.add(k); skinMesh(k, o, lit); } if (b.skin && !b.skin.off) hid.add(b); }
  return hid;
}
// a skin drawn this frame at an offset from where it was built, as meshes, while its boxes are out of the world (on the move)
function skinMesh(k, o, lit) {
  const photo = q => REAL ? Photos.part(q.pat, q.c) : null, ready = REAL && Photos.ready;
  if (!k.ids || k.idsReady !== ready) k.idsReady = ready, k.ids = k.parts.map(q => {
    const look = photo(q), v = new Float32Array(q.v), rep = (REP[look ? look.pat : q.pat || 0] || 16) * (q.k || 1);
    for (let i = 0; i < v.length; i += 24) { const ax = triAxis(v, i); for (let j = i; j < i + 24; j += 8) { v[j + 6] = (ax === 0 ? v[j + 2] : v[j]) / rep; v[j + 7] = (ax === 1 ? v[j + 2] : v[j + 1]) / rep; } }
    return addMesh(v);
  });
  k.parts.forEach((q, i) => { if (!q.v.length) return; const look = photo(q), m = R.mat(); m.set(IDENT); m[12] = o[0]; m[13] = o[1]; m[14] = o[2]; queueMesh(mq, k.ids[i], m, { tex: look ? look.pat : q.pat || 0, tint: look ? look.tint : q.c, lit, glow: q.pat === 4, gloss: 0.1 }); });
}
// A chunk's vertices made afresh: c.tmp = { a, parts: pat -> { from, n } (in vertices) }, its boxes in the order the whole world was
// once built in (by texture, then as added). Its bounding box too.
function makeChunk(c) {
  // (a box under a skin is not drawn; the skins that hang on this chunk's boxes come in as blocks of their own)
  const list = Array.from(c.boxes).filter(b => !(b.skin && !b.skin.off && !b.src)), bb = c.bb, own = [];
  for (const b of c.boxes) if (b.skins && !b.src) for (const k of b.skins) if (!k.off) for (const q of skinBlocks(k)) if (q.a.length) own.push({ pat: q.pat, seq: 1e9 + own.length, a: q.a });
  list.push(...own); list.sort(byPatSeq);
  const blocks = new Array(list.length);
  let need = 0;
  bb[0] = bb[1] = bb[2] = Infinity; bb[3] = bb[4] = bb[5] = -Infinity;
  for (let j = 0; j < list.length; j++) {
    const b = list[j];
    if (b.a) {
      const v = b.a; blocks[j] = v; need += v.length;
      for (let i = 0; i < v.length; i += STRIDE) for (let q = 0; q < 3; q++) { if (v[i + q] < bb[q]) bb[q] = v[i + q]; if (v[i + q] > bb[q + 3]) bb[q + 3] = v[i + q]; }
      continue;
    }
    const s = b.src || b, e = bevOf(s);
    if (e || s.planes) { blocks[j] = brushBlock(b, s, e); need += blocks[j].length; } else need += 36 * STRIDE;
    if (b.x0 < bb[0]) bb[0] = b.x0; if (b.y0 < bb[1]) bb[1] = b.y0; if (b.z0 < bb[2]) bb[2] = b.z0;
    if (b.x1 > bb[3]) bb[3] = b.x1; if (b.y1 > bb[4]) bb[4] = b.y1; if (b.z1 > bb[5]) bb[5] = b.z1;
  }
  const a = new Float32Array(need), parts = new Map();
  let n = 0, cur = null;
  for (let j = 0; j < list.length; j++) {
    const b = list[j], n0 = n, pat = drawnPat(b);
    if (!cur || cur.pat !== pat) parts.set(pat, cur = { pat, from: n / STRIDE, n: 0 });
    if (blocks[j]) { a.set(blocks[j], n); n += blocks[j].length; } else n = emitWorldBox(b, a, n);
    cur.n += (n - n0) / STRIDE;
  }
  c.tmp = { a, parts }; c.dirty = false; world.stat.made++;
  return c.tmp;
}
// a slot's room for n vertices: some to spare, never so much that a run cannot bridge it, and whole triangles (a run joined over a gap
// must still meet each slot on a triangle's first vertex)
const roomFor = n => 3 * Math.ceil((n + Math.min(n >> 3, 1024) + 72) / 3);
function slotList(pat) {
  let l = slotsOf.get(pat);
  if (!l) { slotsOf.set(pat, l = []); world.pats.push(pat); world.pats.sort((p, q) => p - q); }
  return l;
}
function upload(off, n) { if (n > 0) gl.bufferSubData(gl.ARRAY_BUFFER, off * STRIDE * 4, world.a.subarray(off * STRIDE, (off + n) * STRIDE)); }
// A re-made chunk's vertices into its slots, or into new ones at the end of the buffer. False when the end has no room left for them
// (then nothing is changed: layoutWorld() takes it from c.tmp).
function placeChunk(c) {
  const t = c.tmp, A = world.a;
  let need = 0;
  for (const [pat, q] of t.parts) { const s = c.slots.get(pat); if (!s || q.n > s.cap) need += roomFor(q.n); }
  if (world.end + need > world.cap) return false;
  gl.bindBuffer(gl.ARRAY_BUFFER, worldBuf);
  for (const [pat, s] of c.slots) {
    const q = t.parts.get(pat);
    if (q && q.n <= s.cap) continue;
    if (s.n) { A.fill(0, s.off * STRIDE, (s.off + s.n) * STRIDE); upload(s.off, s.n); s.n = 0; }
    if (q) { const l = slotsOf.get(pat); l.splice(l.indexOf(s), 1); c.slots.delete(pat); world.stat.moved++; }      // outgrown: it moves to the end
  }
  for (const [pat, q] of t.parts) {
    let s = c.slots.get(pat);
    if (!s) { s = { c, pat, off: world.end, cap: roomFor(q.n), n: 0 }; world.end += s.cap; c.slots.set(pat, s); slotList(pat).push(s); }
    A.set(t.a.subarray(q.from * STRIDE, (q.from + q.n) * STRIDE), s.off * STRIDE);
    const was = s.n;
    if (was > q.n) A.fill(0, (s.off + q.n) * STRIDE, (s.off + was) * STRIDE);
    s.n = q.n; upload(s.off, Math.max(was, q.n));
  }
  c.tmp = null;
  return true;
}
// Everything laid out afresh, texture by texture, the chunks in order of storey, x and z (neighbours side by side, so that the chunks in
// view lie in few runs), each from its c.tmp or from where its slots lie now; then the whole buffer is sent at once.
function layoutWorld() {
  const old = world.a, list = Array.from(chunks.values()).sort((p, q) => p.iy - q.iy || p.ix - q.ix || p.iz - q.iz), pats = new Set();
  for (const c of list) { if (c.tmp) for (const pat of c.tmp.parts.keys()) pats.add(pat); else for (const [pat, s] of c.slots) if (s.n) pats.add(pat); }
  const order = Array.from(pats).sort((p, q) => p - q), fresh = [];
  let end = 0;
  for (const pat of order) for (const c of list) {
    const q = c.tmp ? c.tmp.parts.get(pat) : c.slots.get(pat);
    if (!q || !q.n) continue;
    fresh.push({ c, pat, off: end, cap: roomFor(q.n), n: q.n, from: q }); end += roomFor(q.n);
  }
  const cap = end + (end >> 3) + 8192, A = new Float32Array(cap * STRIDE);
  for (const s of fresh) {
    const q = s.from, src = s.c.tmp ? s.c.tmp.a : old, at = s.c.tmp ? q.from : q.off;
    A.set(src.subarray(at * STRIDE, (at + s.n) * STRIDE), s.off * STRIDE);
  }
  slotsOf.clear(); world.pats = order;
  for (const c of list) { c.slots.clear(); c.tmp = null; }
  for (const pat of order) slotsOf.set(pat, []);
  for (const s of fresh) { delete s.from; s.c.slots.set(s.pat, s); slotsOf.get(s.pat).push(s); }
  world.a = A; world.cap = cap; world.end = end; world.stat.layouts++;
  gl.bindBuffer(gl.ARRAY_BUFFER, worldBuf); gl.bufferData(gl.ARRAY_BUFFER, A, gl.DYNAMIC_DRAW);
}
// R.rebuildWorld(all): the chunks whose boxes were added or taken out since last time re-made and sent; all of them when asked (all
// true), when nothing was noted, and the first time. world.stat: made (chunks made since the counter was zeroed), full (this one was).
function rebuildWorld(all) {
  const full = all === true || !boxChanged.size || !world.cap;
  world.stat.full = full;
  if (full) {
    for (const c of chunks.values()) { for (const b of c.boxes) b.chunk = null; c.boxes.clear(); }
    for (const b of L.boxes) { const c = chunkFor(b); c.boxes.add(b); b.chunk = c; }
    for (const c of chunks.values()) c.dirty = true;
  } else for (const [b, inWorld] of boxChanged) {
    if (b.chunk) { b.chunk.boxes.delete(b); b.chunk.dirty = true; b.chunk = null; }
    if (inWorld) { const c = chunkFor(b); c.boxes.add(b); c.dirty = true; b.chunk = c; }
  }
  boxChanged.clear();
  checkSkins();
  let fits = !full;
  for (const c of chunks.values()) if (c.dirty) { makeChunk(c); if (fits) fits = placeChunk(c); }
  if (!fits) layoutWorld();
}
// ---- culling: a chunk wholly outside the view is not drawn ----
// The six planes of the view (left, right, bottom, top, near, far) out of the matrix that draws it (Gribb and Hartmann's way: each a
// row of the matrix added to or taken from its last row), made one long: a point is in view where all six give it a distance >= 0.
const FRU = new Float64Array(24);
function viewPlanes(m, out) {
  for (let k = 0; k < 6; k++) {
    const r = k >> 1, s = k & 1 ? -1 : 1, a = m[3] + s * m[r], b = m[7] + s * m[4 + r], c = m[11] + s * m[8 + r], d = m[15] + s * m[12 + r], l = Math.hypot(a, b, c) || 1;
    out[k * 4] = a / l; out[k * 4 + 1] = b / l; out[k * 4 + 2] = c / l; out[k * 4 + 3] = d / l;
  }
  return out;
}
// Can any of the box [x0,y0,z0,x1,y1,z1] be in view? No only when one plane has all of it more than 1 cm on its outer side: so a
// box that may be seen is always drawn (and some that cannot be, near a corner of the view, are drawn too).
function boxInView(bb, P) {
  for (let k = 0; k < 24; k += 4) {
    const a = P[k], b = P[k + 1], c = P[k + 2];
    if (a * (a > 0 ? bb[3] : bb[0]) + b * (b > 0 ? bb[4] : bb[1]) + c * (c > 0 ? bb[5] : bb[2]) + P[k + 3] < -1) return false;
  }
  return true;
}
// mark the chunks that may be in view of the matrix m (vis): how many
function cullChunks(m) {
  const P = viewPlanes(m, FRU); let n = 0;
  for (const c of chunks.values()) { c.vis = c.boxes.size > 0 && boxInView(c.bb, P); if (c.vis) n++; }
  return n;
}
// The runs of the world to draw, three numbers each: texture, first vertex, how many. Only the chunks marked vis count.
function worldRuns(out) {
  const br = world.bridge;
  out.length = 0;
  for (const pat of world.pats) {
    let s0 = -1, e0 = -1;
    for (const s of slotsOf.get(pat)) {
      if (!s.n || !s.c.vis) continue;
      if (e0 >= 0 && s.off - e0 <= br) { e0 = s.off + s.n; continue; }
      if (e0 >= 0) out.push(pat, s0, e0 - s0);
      s0 = s.off; e0 = s.off + s.n;
    }
    if (e0 >= 0) out.push(pat, s0, e0 - s0);
  }
  return out;
}
rebuildWorld(true);
const dyn = { a: new Float32Array(4000 * 36 * STRIDE), n: 0 }, dynBuf = gl.createBuffer();
const WATTR = [[0, 3, 0], [1, 3, 12], [3, 3, 24], [4, 1, 36], [2, 2, 40], [5, 3, 48]];      // [location, size, offset in bytes]
function bindAttrs() {
  const B = 4 * STRIDE;      // locations as given to program(): 0 pos, 1 normal, 2 uv, 3 color, 4 how lit, 5 light
  for (let j = 0; j < WATTR.length; j++) { const t = WATTR[j]; gl.enableVertexAttribArray(t[0]); gl.vertexAttribPointer(t[0], t[1], gl.FLOAT, false, B, t[2]); }
}
function drawDyn() { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TEX[0]); if (REAL) realTex(0, loc); gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf); gl.bufferData(gl.ARRAY_BUFFER, dyn.a.subarray(0, dyn.n), gl.DYNAMIC_DRAW); bindAttrs(); gl.drawArrays(gl.TRIANGLES, 0, dyn.n / STRIDE); }

// ---- meshes: triangles kept on the graphics card. A vertex is position 3, normal 3, texture spot 2 (8 numbers). ----
let meshData = new Float32Array(1 << 16), meshLen = 0, meshDirty = false;
const meshes = [], meshBuf = gl.createBuffer();
function addMesh(verts) {
  const v = verts instanceof Float32Array ? verts : new Float32Array(verts);
  if (meshLen + v.length > meshData.length) { const nd = new Float32Array(Math.max(meshData.length * 2, meshLen + v.length)); nd.set(meshData.subarray(0, meshLen)); meshData = nd; }
  meshData.set(v, meshLen); meshes.push({ start: meshLen / 8, count: v.length / 8 }); meshLen += v.length; meshDirty = true;
  return meshes.length - 1;
}
// the queues of meshes to draw this frame: mq in the world, vq in front of the camera (the weapon in hand). An entry is QS numbers:
// 0 mesh, 1 texture, 2 glow (0 or 1), 3 alpha, 4 gloss, 5-7 tint, 8-10 light, 11 whose body it is (wearer), 12-27 the matrix (as program 3 reads them too)
const QS = 28, QMAX = 8192;
let wearer = 0;      // while a body is drawn that has the i-th of R.lamps on its hat: i + 1 (its own body does not stand in its light); else 0
const mq = { a: new Float32Array(QMAX * QS), n: 0, alpha: 0 }, vq = { a: new Float32Array(1024 * QS), n: 0, alpha: 0 };
function queueMesh(q, id, M, o) {
  if ((q.n + 1) * QS > q.a.length || !meshes[id]) return;
  const a = q.a, k = q.n * QS, t = (o && o.tint) || WHITE, l = (o && o.lit) || LIT0, al = o && o.alpha !== undefined ? o.alpha : 1;
  a[k] = id; a[k + 1] = (o && o.tex) || 0; a[k + 2] = o && o.glow ? 1 : 0; a[k + 3] = al; a[k + 4] = (o && o.gloss) || 0;
  a[k + 5] = t[0]; a[k + 6] = t[1]; a[k + 7] = t[2]; a[k + 8] = l[0]; a[k + 9] = l[1]; a[k + 10] = l[2]; a[k + 11] = wearer;
  for (let i = 0; i < 16; i++) a[k + 12 + i] = M[i];
  if (al < 1) q.alpha++;
  q.n++;
}
// ---- program 3: the same meshes, drawn many at a time (WebGL 1's ANGLE_instanced_arrays). The queued meshes are put in groups of
// one mesh and one texture, and each group is one draw call: each copy's matrix, tint, light, gloss, glow and alpha come as
// attributes that step once a copy (divisor 1), read straight from a copy of the queue's entries, in place of program 2's uniforms.
// The shading is program 2's own (meshMain, its uniforms' names turned into this one's varyings). Order: the solid groups first, by
// texture and mesh, each group's copies in the order queued (which keeps who wins between two meshes on exactly the same spot); then
// the see-through ones in the order queued, as before, only a run of the same mesh and texture going as one call.
// Locations: 0 aPos, 1 aNor, 2 aUv (the mesh buffer), 3-6 aM (its four columns), 7 aTint, 8 aLit, 9 aMisc (glow, alpha, gloss).
// Locations 3-5 are the room's too (bindAttrs): every location given a divisor is put back to 0 and disabled at the end of a flush,
// before anything else is drawn. Without the extension, with fewer than 10 vertex attributes, or with ?noinst in the address, the
// meshes are drawn one call each by program 2 (flushOne), as they always were.
const IVS = `attribute vec3 aPos,aNor;attribute vec2 aUv;attribute mat4 aM;attribute vec3 aTint,aLit,aMisc;uniform mat4 uVP;
varying vec3 vPos,vNor,vTint,vLit,vMisc;varying vec2 vUv;
void main(){vec4 w=aM*vec4(aPos,1.0);vPos=w.xyz;vNor=(aM*vec4(aNor,0.0)).xyz;vUv=aUv;vTint=aTint;vLit=aLit;vMisc=aMisc;gl_Position=uVP*w;}`;
const IFS = lampSrc => (REAL ? REAL_HEAD : '') + `precision highp float;varying vec3 vPos,vNor,vTint,vLit,vMisc;varying vec2 vUv;
uniform sampler2D uTex;uniform vec3 uEye,uLook;uniform float uFl,uTorch;
#define uTint vTint
#define uLit vLit
#define uGlow vMisc.x
#define uAlpha vMisc.y
#define uGloss vMisc.z
` + meshMain(lampSrc);
function instProgram(lampSrc) {
  const o = withLocs(program(IVS, IFS(lampSrc), ['aPos', 'aNor', 'aUv', 'aM', , , , 'aTint', 'aLit', 'aMisc']), ['VP', 'Tex', 'Eye', 'Look', 'Fl', 'Torch', 'LP', 'LD', 'LN', 'Sh', 'Mat', 'Nrm', 'Env', 'Turn', 'At', 'RLo', 'RHi', 'RFrom', 'RLamp']);      // (aM takes 3 to 6)
  gl.useProgram(o.pr); gl.uniform1i(o.loc.Tex, 0); gl.uniform1i(o.loc.Sh, 3); if (REAL) { gl.uniform1i(o.loc.Nrm, 4); gl.uniform1i(o.loc.Env, 5); } gl.useProgram(prog);
  return o;
}
const INST = (() => {
  if (params.has('noinst')) return null;
  const x = gl.getExtension('ANGLE_instanced_arrays');
  if (!x || !(gl.getParameter(gl.MAX_VERTEX_ATTRIBS) >= 10)) return null;
  const o = instProgram(LAMP_GLSL);
  if (!gl.getProgramParameter(o.pr, gl.LINK_STATUS)) return null;
  // a: the copies, group after group (the queue's own layout); keys: the solid ones' sort keys; gs, gn: each group's first copy and how many
  return { x, pr: o.pr, loc: o.loc, plain: o, of: null, n: 0, buf: gl.createBuffer(), a: new Float32Array(QMAX * QS), keys: new Float64Array(QMAX), gs: new Int32Array(QMAX), gn: new Int32Array(QMAX), groups: 0, solid: 0 };
})();
// where each of program 3's per-copy attributes lies in a queue entry: [location, size, offset in numbers]
const IATTR = [[3, 4, 12], [4, 4, 16], [5, 4, 20], [6, 4, 24], [7, 3, 5], [8, 3, 8], [9, 3, 2]];
const MATTR = [[0, 3, 0], [1, 3, 12], [2, 2, 24]];      // the mesh buffer's: [location, size, offset in bytes]
// Put queue q's entries in INST.a, grouped (see program 3 above): pure arithmetic, no drawing (tools/test-instancing.js runs it).
// Afterwards INST.groups groups, the first INST.solid of them solid; group g is INST.gn[g] copies from copy INST.gs[g].
function groupMeshes(q) {
  const I = INST, a = q.a, ia = I.a, keys = I.keys, gs = I.gs, gn = I.gn, nm = meshes.length, qn = q.n;
  let ns = 0;
  for (let i = 0; i < qn; i++) { const k = i * QS; if (!(a[k + 3] < 1)) keys[ns++] = (a[k + 1] * nm + a[k]) * QMAX + i; }
  if (ns > 1) keys.subarray(0, ns).sort();
  let g = 0, n = 0, last = -1;
  for (let j = 0; j < ns; j++) {
    const key = keys[j], i = key % QMAX, gk = (key - i) / QMAX;
    if (gk !== last) { gs[g] = n; gn[g] = 0; g++; last = gk; }
    const k = i * QS, o = n * QS;
    for (let c = 0; c < QS; c++) ia[o + c] = a[k + c];
    gn[g - 1]++; n++;
  }
  I.solid = g;
  if (q.alpha) for (let i = 0; i < qn; i++) {
    const k = i * QS;
    if (!(a[k + 3] < 1)) continue;
    const o = n * QS, p0 = o - QS;
    if (g > I.solid && ia[p0] === a[k] && ia[p0 + 1] === a[k + 1]) gn[g - 1]++; else { gs[g] = n; gn[g] = 1; g++; }
    for (let c = 0; c < QS; c++) ia[o + c] = a[k + c];
    n++;
  }
  I.groups = g;
  return n;
}
function flushInst(q, vp, eye, look, fl) {
  const I = INST, x = I.x, ia = I.a, n = I.of === q ? I.n : groupMeshes(q), B = QS * 4;      // (I.of: grouped already, for the lamps' pictures)
  I.of = null;
  gl.useProgram(I.pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf);
  if (meshDirty) { gl.bufferData(gl.ARRAY_BUFFER, meshData.subarray(0, meshLen), gl.STATIC_DRAW); meshDirty = false; }
  for (let j = 0; j < 3; j++) { const t = MATTR[j]; gl.enableVertexAttribArray(t[0]); gl.vertexAttribPointer(t[0], t[1], gl.FLOAT, false, 32, t[2]); }
  gl.bindBuffer(gl.ARRAY_BUFFER, I.buf); gl.bufferData(gl.ARRAY_BUFFER, ia.subarray(0, n * QS), gl.STREAM_DRAW);
  for (let j = 0; j < IATTR.length; j++) { const l = IATTR[j][0]; gl.enableVertexAttribArray(l); x.vertexAttribDivisorANGLE(l, 1); }
  gl.uniformMatrix4fv(I.loc.VP, false, vp); gl.uniform3fv(I.loc.Eye, eye); gl.uniform3fv(I.loc.Look, look); gl.uniform1f(I.loc.Fl, fl); gl.uniform1f(I.loc.Torch, torchK); setLamps(I.loc); if (REAL) realView(q === vq, I.loc);
  gl.activeTexture(gl.TEXTURE0);
  let cur = -1;
  for (let g = 0; g < I.groups; g++) {
    if (g === I.solid) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }      // the see-through ones on top
    const s = I.gs[g], k = s * QS, m = meshes[ia[k]], tex = ia[k + 1];
    if (tex !== cur) { gl.bindTexture(gl.TEXTURE_2D, TEX[tex] || TEX[0]); if (REAL) realTex(tex, I.loc); cur = tex; }
    for (let j = 0; j < IATTR.length; j++) { const t = IATTR[j]; gl.vertexAttribPointer(t[0], t[1], gl.FLOAT, false, B, k * 4 + t[2] * 4); }
    x.drawArraysInstancedANGLE(gl.TRIANGLES, m.start, m.count, I.gn[g]);
  }
  if (I.groups > I.solid) { gl.disable(gl.BLEND); gl.depthMask(true); }
  for (let j = 0; j < IATTR.length; j++) { const l = IATTR[j][0]; x.vertexAttribDivisorANGLE(l, 0); gl.disableVertexAttribArray(l); }
  q.n = 0; q.alpha = 0;
  gl.useProgram(prog);
}
function flushMeshes(q, vp, eye, look, fl) {
  if (!q.n) return;
  if (INST) flushInst(q, vp, eye, look, fl); else flushOne(q, vp, eye, look, fl);
}
// the fallback: one draw call a mesh, its matrix and the rest as program 2's uniforms
const mscratch = new Float32Array(16);
function flushOne(q, vp, eye, look, fl) {
  gl.useProgram(mprog);
  gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf);
  if (meshDirty) { gl.bufferData(gl.ARRAY_BUFFER, meshData.subarray(0, meshLen), gl.STATIC_DRAW); meshDirty = false; }
  for (let j = 0; j < 3; j++) { const t = MATTR[j]; gl.enableVertexAttribArray(t[0]); gl.vertexAttribPointer(t[0], t[1], gl.FLOAT, false, 32, t[2]); }
  for (let l = 3; l <= 5; l++) gl.disableVertexAttribArray(l);
  gl.uniformMatrix4fv(mloc.VP, false, vp); gl.uniform3fv(mloc.Eye, eye); gl.uniform3fv(mloc.Look, look); gl.uniform1f(mloc.Fl, fl); gl.uniform1f(mloc.Torch, torchK); setLamps(mloc); if (REAL) realView(q === vq, mloc);
  gl.activeTexture(gl.TEXTURE0);
  const a = q.a; let cur = -1;
  for (let pass = 0; pass < 2; pass++) {          // solid ones first, then the see-through ones on top
    if (pass === 1) { if (!q.alpha) break; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    for (let i = 0; i < q.n; i++) {
      const k = i * QS, al = a[k + 3];
      if ((al < 1) !== (pass === 1)) continue;
      const m = meshes[a[k]], tex = a[k + 1];
      if (tex !== cur) { gl.bindTexture(gl.TEXTURE_2D, TEX[tex] || TEX[0]); if (REAL) realTex(tex, mloc); cur = tex; }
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

// a perspective projection, written into out (16 numbers)
function persp(out, fovy, asp, n, f) {
  const t = 1 / Math.tan(fovy / 2);
  out.fill(0); out[0] = t / asp; out[5] = t; out[10] = (f + n) / (n - f); out[11] = -1; out[14] = 2 * f * n / (n - f);
  return out;
}
// draw()'s matrices, kept from frame to frame: the view (in full precision, as it was worked out before), the projections and their product
const VIEW = new Float64Array(16), PROJ = new Float32Array(16), VP = new Float32Array(16), HPROJ = new Float32Array(16);
const WL = [0, 0, 0], RGB0 = [0, 0, 0], SPIT = [0.6, 0.85, 0.2], RING = [1, 1, 0.4], ROPE = [0.9, 0.88, 0.75];

// what the rest of the game draws with
const R = {
  // dim: the room's baked light times this (1 as baked; js/worksite.js's breaker turns it down). The flashlights are not dimmed
  dim: 1,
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
  // unlit(rooms, k): the rooms ({ x0, y0, z0, x1, y1, z1 }, two at most) whose baked light is turned down to k of itself ([]: none);
  // then fire('light'), so that what keeps its light looks again. unlitAt(x, y, z): how much is left there (js/dark.js)
  unlit(rooms, k) {
    unlitN = Math.min(NUNLIT, rooms.length);
    for (let i = 0; i < NUNLIT; i++) { const q = rooms[i]; unlitA.set(q ? [q.x0, q.z0, q.x1, q.z1] : [0, 0, 0, 0], i * 4); unlitB.set(q ? [q.y0, q.y1, k, 0] : [0, 0, 1, 0], i * 4); }
  },
  unlitAt,
  // skin(boxes, parts, near), skinsMoving(boxes, offset, lit): a model in the place of some boxes ("skins", above)
  skin, skinsMoving, skins,
  // rebuildWorld(): after boxes were added or taken out (addBox, removeBox): their chunks are made again. rebuildWorld(true): all of them
  rebuildWorld,
  // photoBox(b): a box on the move, drawn as a mesh with the photo it has standing still (js/real.js): { id: a 2 x 2 x 2 cube's mesh, tex, tint }, or null: painted
  photoBox: b => REAL ? Photos.box(b) : null,
  // the camera this frame: where the eye is, and unit vectors ahead (F), right (R) and up (U)
  cam: { E: [0, 0, 0], F: [0, 0, -1], R: [1, 0, 0], U: [0, 1, 0], tanX: 1, tanY: 1, handTan: 1 },
  // could a ball of this radius at this spot be on screen, and nearer than maxDist? (it may still be behind a wall)
  visible(x, y, z, rad, maxDist = 1200) {
    const c = R.cam, dx = x - c.E[0], dy = y - c.E[1], dz = z - c.E[2], f = dx * c.F[0] + dy * c.F[1] + dz * c.F[2];
    if (f < -rad || f > maxDist + rad) return false;
    const fr2 = Math.max(f, 0);
    return Math.abs(dx * c.R[0] + dy * c.R[1] + dz * c.R[2]) < fr2 * c.tanX + rad * 2 && Math.abs(dx * c.U[0] + dy * c.U[1] + dz * c.U[2]) < fr2 * c.tanY + rad * 2;
  },
  // casts(x, y, z, rad): could a ball there stand in the light of an exterminator's flashlight, and so throw a shadow that may be seen though it
  // is off screen itself (shadePass)? What is drawn by R.visible is drawn for that too: R.visible(...) || R.casts(...)
  casts(x, y, z, rad) {
    if (!lamps.shade || SHADE) return false;
    for (let o = 0; o < lamps.n * 3; o += 3) if (inBeam(x - lamps.at[o], y - lamps.at[o + 1], z - lamps.at[o + 2], lamps.dir[o], lamps.dir[o + 1], lamps.dir[o + 2], rad)) return true;
    return false;
  },
  get baked() { return !!lmPix; },
  TEX_PLAIN: 0, TEX_WOOD: 2, TEX_METAL: 6
};

// the picture's size: the screen's, at most two pixels to each of the page's, and at most the graphics setting's pixels (GFX, at the top)
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(gfx().pixels / Math.max(1, innerWidth * innerHeight)));
  const w = Math.floor(innerWidth * dpr), h = Math.floor(innerHeight * dpr);
  if (glc.width !== w || glc.height !== h) { glc.width = w; glc.height = h; }
  if (hud.width !== innerWidth || hud.height !== innerHeight) { hud.width = innerWidth; hud.height = innerHeight; }
}
// the light on a bug (bug.lit), at its feet or, on a wall or ceiling, at its middle: written into the bug's own array, kept from frame to frame
function litBug(e) {
  if (e.up) { const m = mid(e); e.lit = lightAt(m[0], m[1], m[2], e.lit); } else e.lit = lightAt(e.x, e.y + 0.5, e.z, e.lit);
}
function drawBug(e) {
  const m = MODELS[e.type];
  if (m && !m.broken) { try { m.draw(e); return; } catch (err) { m.broken = true; oops('model ' + e.type, err); } }
  drawEnemy(e);
}
const VIEW_EYE = [0, 0, 0], VIEW_LOOK = [0, 0, -1];
// the flashlight's beam: 1 on, 0 off (p.torch, the X key: js/player.js). Off, only the faint glow close round him is left to see by.
let torchK = 1;
// the exterminators' flashlights this frame (js/bots.js fills it; see LAMP_GLSL): n of them, each a place and a way it points
// shade: walls and bodies stop their light (js/bots.js and js/killcam.js say so; not js/dark.js's muzzle flash). who: the body each is on.
const lamps = R.lamps = { max: NLAMP, n: 0, at: new Float32Array(NLAMP * 3), dir: new Float32Array(NLAMP * 3), shade: false, who: [] };
function setLamps(l) { const q = SH && SH.n ? SH : lamps; gl.uniform3fv(l.LP, q.at); gl.uniform3fv(l.LD, q.dir); gl.uniform1f(l.LN, q.n); }
// ---- what stops the lamps' light: before the room is drawn, a picture from each lamp of how far off the first solid thing is (SHADE_GLSL reads
// them). Drawn into it: the room's chunks its cone can reach (its glass too: it is drawn solid, and the bots do not see through it) and the solid meshes there (bodies, props, guns), but the
// wearer's own. Only lamps whose cone can be in view get one, and only those are given to the shaders (SH.n, at, dir). With none, or
// outside the Deathmatch, nothing here runs and the plain programs draw, as ever. ?shade=off: never; ?shade=walls: no bodies' shadows.
// Made the first time a match asks for it (its programs take a moment to build); where that fails the lamps are drawn plain.
const SHADE = params.get('shade'), SHCOS = Math.cos(Math.atan(SHT)), SHSIN = Math.sin(Math.atan(SHT)), CONE = Math.acos(0.8), LAMPFAR = 170;
let SH = null;
function makeShade() {
  const pack = 'precision highp float;varying float vZ;void main(){vec3 q=fract(min(vZ/200.0,0.9999)*vec3(1.0,255.0,65025.0));q-=q.yzz*vec3(1.0/255.0,1.0/255.0,0.0);gl_FragColor=vec4(q,1.0);}';
  const room = withLocs(program('attribute vec3 aPos;uniform mat4 uVP;varying float vZ;void main(){gl_Position=uVP*vec4(aPos,1.0);vZ=gl_Position.w;}', pack, ['aPos']), ['VP']);
  const body = INST && withLocs(program('attribute vec3 aPos;attribute mat4 aM;uniform mat4 uVP;varying float vZ;void main(){gl_Position=uVP*aM*vec4(aPos,1.0);vZ=gl_Position.w;}', pack, ['aPos', , , 'aM']), ['VP']);
  const o = { ok: false, room, body, draws: [roomProgram(SHADE_GLSL, NOUNLIT_GLSL), meshProgram(SHADE_GLSL), INST && instProgram(SHADE_GLSL)],
    n: 0, at: new Float32Array(NLAMP * 3), dir: new Float32Array(NLAMP * 3), ix: [0, 0, 0], vp: [0, 1, 2].map(() => new Float32Array(16)),
    tex: gl.createTexture(), fb: gl.createFramebuffer(), buf: gl.createBuffer(), m: new Float32Array(1024 * 16), runs: [], sets: [], stat: { lamps: 0, verts: 0, meshes: 0, calls: 0 } };
  const linked = q => !q || gl.getProgramParameter(q.pr, gl.LINK_STATUS);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, o.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SHN * NLAMP, SHN, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.activeTexture(gl.TEXTURE0);
  const rb = gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.tex, 0);
  gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SHN * NLAMP, SHN); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  o.ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && linked(room) && linked(body) && o.draws.every(linked);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return o;
}
// the programs the rest of the frame is drawn with: the SHADE ones, or the plain ones
function useShade(on) {
  const d = on ? SH.draws : [roomPlain, meshPlain, INST && INST.plain];
  prog = d[0].pr; loc = d[0].loc; mprog = d[1].pr; mloc = d[1].loc; if (INST) { INST.pr = d[2].pr; INST.loc = d[2].loc; }
}
// the box round lamp i's cone (its reach, as far as its light goes), into out
const coneBB = [0, 0, 0, 0, 0, 0];
function coneBox(i, out) {
  for (let a = 0; a < 3; a++) {
    const f = Math.acos(clamp(lamps.dir[i * 3 + a], -1, 1)), c = lamps.at[i * 3 + a];
    out[a + 3] = c + LAMPFAR * Math.max(0, Math.cos(Math.max(0, f - CONE))); out[a] = c - LAMPFAR * Math.max(0, Math.cos(Math.max(0, Math.PI - f - CONE)));
  }
  return out;
}
// could any of a ball of radius r, (dx, dy, dz) off a lamp that points along f, be in its picture and in reach of its light?
function inBeam(dx, dy, dz, fx, fy, fz, r) {
  const t = dx * fx + dy * fy + dz * fz, d2 = dx * dx + dy * dy + dz * dz;
  return d2 <= (LAMPFAR + r) * (LAMPFAR + r) && Math.sqrt(Math.max(0, d2 - t * t)) * SHCOS - t * SHSIN <= r;
}
// a ball round a mesh's corners, in its own measure (worked out the first time it is asked)
function meshBall(m) {
  if (m.ball) return m.ball;
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let r = 0;
  for (let i = m.start * 8, e = i + m.count * 8; i < e; i += 8) for (let a = 0; a < 3; a++) { const v = meshData[i + a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
  const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  for (let i = m.start * 8, e = i + m.count * 8; i < e; i += 8) r = Math.max(r, Math.hypot(meshData[i] - c[0], meshData[i + 1] - c[1], meshData[i + 2] - c[2]));
  return (m.ball = [c[0], c[1], c[2], r]);
}
const shV = new Float64Array(16), shP = new Float32Array(16), shF = new Float64Array(24);
function shadePass(vp) {
  if (SH) SH.n = 0;
  if (!lamps.shade || SHADE === 'off') return false;
  if (!SH) SH = makeShade();
  if (!SH.ok || !lamps.n) return false;
  const st = SH.stat; st.lamps = st.verts = st.meshes = st.calls = 0;
  viewPlanes(vp, shF);
  for (let i = 0; i < lamps.n; i++) {
    if (!boxInView(coneBox(i, coneBB), shF)) continue;
    const j = SH.n++; SH.ix[j] = i; for (let a = 0; a < 3; a++) { SH.at[j * 3 + a] = lamps.at[i * 3 + a]; SH.dir[j * 3 + a] = lamps.dir[i * 3 + a]; }
  }
  if (!SH.n) return false;
  st.lamps = SH.n;
  // the solid meshes in reach of each lamp's cone, its wearer's left out: their matrices one after another in SH.m, a set for each run of one mesh
  const I = INST, sets = SH.sets; let nm = 0; sets.length = 0;
  if (I && SHADE !== 'walls') {
    I.n = groupMeshes(mq); I.of = mq;
    for (let j = 0; j < SH.n; j++) {
      const o = j * 3, x = SH.at[o], y = SH.at[o + 1], z = SH.at[o + 2], fx = SH.dir[o], fy = SH.dir[o + 1], fz = SH.dir[o + 2], own = SH.ix[j] + 1;
      for (let g = 0; g < I.solid; g++) {
        const m = meshes[I.a[I.gs[g] * QS]], b = meshBall(m); let run = null;
        for (let k = I.gs[g] * QS, e = k + I.gn[g] * QS; k < e; k += QS) {
          const a = I.a; if (a[k + 11] === own || a[k + 2]) continue;      // (what glows, a lamp's own spark too, stands in nobody's light)
          const M = k + 12, dx = a[M] * b[0] + a[M + 4] * b[1] + a[M + 8] * b[2] + a[M + 12] - x, dy = a[M + 1] * b[0] + a[M + 5] * b[1] + a[M + 9] * b[2] + a[M + 13] - y, dz = a[M + 2] * b[0] + a[M + 6] * b[1] + a[M + 10] * b[2] + a[M + 14] - z;
          const r = b[3] * Math.max(Math.hypot(a[M], a[M + 1], a[M + 2]), Math.hypot(a[M + 4], a[M + 5], a[M + 6]), Math.hypot(a[M + 8], a[M + 9], a[M + 10]));
          if (!inBeam(dx, dy, dz, fx, fy, fz, r)) continue;
          if ((nm + 1) * 16 > SH.m.length) { const w = new Float32Array(SH.m.length * 2); w.set(SH.m); SH.m = w; }
          for (let c = 0; c < 16; c++) SH.m[nm * 16 + c] = a[M + c];
          if (!run) sets.push(run = { j, m, from: nm, n: 0 });
          run.n++; nm++;
        }
      }
    }
    if (nm) { gl.bindBuffer(gl.ARRAY_BUFFER, SH.buf); gl.bufferData(gl.ARRAY_BUFFER, SH.m.subarray(0, nm * 16), gl.STREAM_DRAW); }
    if (nm && meshDirty) { gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf); gl.bufferData(gl.ARRAY_BUFFER, meshData.subarray(0, meshLen), gl.STATIC_DRAW); meshDirty = false; }
  }
  st.meshes = nm;
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, SH.fb); gl.viewport(0, 0, SHN * NLAMP, SHN); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
  gl.enableVertexAttribArray(0); for (let l = 1; l <= 5; l++) gl.disableVertexAttribArray(l);
  gl.useProgram(SH.room.pr); gl.bindBuffer(gl.ARRAY_BUFFER, worldBuf); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE * 4, 0);
  for (let j = 0; j < SH.n; j++) {
    // the lamp's view: ahead along its beam, its right and up as SHADE_GLSL works them out
    const o = j * 3, x = SH.at[o], y = SH.at[o + 1], z = SH.at[o + 2], fx = SH.dir[o], fy = SH.dir[o + 1], fz = SH.dir[o + 2], up = fx * fx + fz * fz < 0.0001, l = up ? 1 : Math.hypot(fx, fz);
    const ax = up ? 1 : -fz / l, az = up ? 0 : fx / l, bx = -az * fy, by = az * fx - ax * fz, bz = ax * fy, V = shV;
    V[0] = ax; V[1] = bx; V[2] = -fx; V[3] = 0; V[4] = 0; V[5] = by; V[6] = -fy; V[7] = 0; V[8] = az; V[9] = bz; V[10] = -fz; V[11] = 0;
    V[12] = -(ax * x + az * z); V[13] = -(bx * x + by * y + bz * z); V[14] = fx * x + fy * y + fz * z; V[15] = 1;
    M4.mul(SH.vp[j], persp(shP, 2 * Math.atan(SHT), 1, 0.3, LAMPFAR + 5), V);
    gl.viewport(j * SHN, 0, SHN, SHN); gl.uniformMatrix4fv(SH.room.loc.VP, false, SH.vp[j]);
    cullChunks(SH.vp[j]); const ru = worldRuns(SH.runs);
    for (let i = 0; i < ru.length; i += 3) { gl.drawArrays(gl.TRIANGLES, ru[i + 1], ru[i + 2]); st.verts += ru[i + 2]; st.calls++; }
  }
  if (nm) {
    gl.useProgram(SH.body.pr); gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.bindBuffer(gl.ARRAY_BUFFER, SH.buf);
    for (let c = 3; c < 7; c++) { gl.enableVertexAttribArray(c); I.x.vertexAttribDivisorANGLE(c, 1); }
    let cur = -1;
    for (const q of sets) {
      if (q.j !== cur) { cur = q.j; gl.viewport(cur * SHN, 0, SHN, SHN); gl.uniformMatrix4fv(SH.body.loc.VP, false, SH.vp[cur]); }
      for (let c = 0; c < 4; c++) gl.vertexAttribPointer(3 + c, 4, gl.FLOAT, false, 64, q.from * 64 + c * 16);
      I.x.drawArraysInstancedANGLE(gl.TRIANGLES, q.m.start, q.m.count, q.n); st.calls++;
    }
    for (let c = 3; c < 7; c++) { I.x.vertexAttribDivisorANGLE(c, 0); gl.disableVertexAttribArray(c); }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, SH.tex); gl.activeTexture(gl.TEXTURE0);
  return true;
}
// The hand and what it holds are drawn at their own field of view (degrees, up and down), whatever the player has set: a wide
// view would otherwise stretch them toward the edges and pull the sleeves into sight. (R.cam.handTan: tan of half of it.)
const HAND_FOV = 70;
// the frame rate (the menu's Show frame rate, S.fps): frames counted over half a second, shown at the bottom left with the picture's size
// in pixels (clear of the panel under the hearts, which grows with the jetpack and the bug poison, and of a phone's stick ring)
let fpsN = 0, fpsT = 0, fpsShown = 0;
function fpsHud(c, w, h) {
  if (!S.fps) return;
  const y = h - 26 - (p.glue ? 22 : 0);      // (above the sandbox's glue board count, js/traps.js, when he has some)
  c.save(); c.textAlign = 'left'; c.font = 'bold 12px monospace'; c.fillStyle = 'rgba(0, 0, 0, 0.55)'; c.fillRect(10, y, 150, 18);
  c.fillStyle = fpsShown >= 50 ? '#9fd6a8' : fpsShown >= 30 ? '#ffd23f' : '#ff7a5a';
  c.fillText(fpsShown + ' fps  ' + glc.width + 'x' + glc.height, 14, y + 13); c.restore();
}
on('hud', fpsHud);
// the room itself, seen through vp from E looking along F
function drawRoom(vp, E, F) {
  world.stat.seen = cullChunks(vp);
  const ru = worldRuns(wruns);
  if (REAL) Depth.draw(vp, ru);
  gl.useProgram(prog);
  gl.uniformMatrix4fv(loc.VP, false, vp);
  gl.uniform1f(loc.Time, time); gl.uniform1f(loc.Flat, 0); gl.uniform3fv(loc.Eye, E); gl.uniform3fv(loc.Look, F); gl.uniform1f(loc.Baked, lmPix && !BRIGHT ? 1 : 0); gl.uniform1f(loc.Dim, R.dim);
  gl.uniform1f(loc.Torch, torchK); setLamps(loc); if (REAL) realRoom(loc);
  gl.uniform4fv(loc.DkA, unlitA); gl.uniform4fv(loc.DkB, unlitB);
  gl.bindBuffer(gl.ARRAY_BUFFER, worldBuf); bindAttrs(); gl.activeTexture(gl.TEXTURE0);
  for (let i = 0, cur = -1; i < ru.length; i += 3) {
    const pat = ru[i];
    if (pat !== cur) { cur = pat; gl.bindTexture(gl.TEXTURE_2D, TEX[pat] || TEX[0]); if (REAL) realTex(pat, loc); gl.uniform1f(loc.DetScale, (REP[pat] || 16) / 5); }
    gl.drawArrays(gl.TRIANGLES, ru[i + 1], ru[i + 2]);
  }
  if (REAL) Depth.done();
}
function draw() {
  const now = performance.now(); fpsN++;
  if (now - fpsT >= 500) { fpsShown = fpsT ? Math.round(fpsN * 1000 / (now - fpsT)) : 0; fpsN = 0; fpsT = now; }
  resize();
  const sk = shake > 0 ? shake * 0.06 : 0, yaw = p.yaw + (Math.random() - 0.5) * sk, pitch = p.pitch + (Math.random() - 0.5) * sk;
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  // the camera, written into R.cam's own arrays and this file's matrices each frame (no new ones a frame)
  const cam = R.cam, F = cam.F, Rt = cam.R, U = cam.U, E = cam.E;
  F[0] = sy * cp; F[1] = sp; F[2] = -cy * cp; Rt[0] = cy; Rt[1] = 0; Rt[2] = sy; U[0] = -sy * sp; U[1] = cp; U[2] = cy * sp;
  if (p.roll) { const sr = Math.sin(p.roll), cr = Math.cos(p.roll); for (let i = 0; i < 3; i++) { const a = Rt[i], b = U[i]; Rt[i] = a * cr + b * sr; U[i] = b * cr - a * sr; } }      // (the death beat tips the view: js/death.js)
  const bobY = p.onGround ? Math.sin(p.bob) * 0.12 : 0; E[0] = p.x; E[1] = p.y + EYE + bobY; E[2] = p.z;
  const view = VIEW;
  view[0] = Rt[0]; view[1] = U[0]; view[2] = -F[0]; view[3] = 0; view[4] = Rt[1]; view[5] = U[1]; view[6] = -F[1]; view[7] = 0;
  view[8] = Rt[2]; view[9] = U[2]; view[10] = -F[2]; view[11] = 0;
  view[12] = -(Rt[0] * E[0] + Rt[1] * E[1] + Rt[2] * E[2]); view[13] = -(U[0] * E[0] + U[1] * E[1] + U[2] * E[2]); view[14] = F[0] * E[0] + F[1] * E[1] + F[2] * E[2]; view[15] = 1;
  const asp = glc.width / glc.height || 16 / 9, fovy = 2 * Math.atan(Math.tan((S.fov + (p.fovK || 0)) * Math.PI / 360) / (p.zoom || 1)), proj = persp(PROJ, fovy, asp, 0.25, 1600), vp = M4.mul(VP, proj, view);
  cam.tanY = Math.tan(fovy / 2); cam.tanX = cam.tanY * asp;
  cam.handTan = Math.tan(HAND_FOV * Math.PI / 360); const hproj = persp(HPROJ, HAND_FOV * Math.PI / 180, asp, 0.25, 1600);
  const hk = cam.tanY / cam.handTan;      // a point beside the hand, put in the world, sits this much further out to look the same
  matN = 0;
  // what moves is written down first (the lamps' pictures need it), drawn after the room
  dyn.n = 0;
  for (const pr of props) queueMesh(mq, pr.id, pr.m, pr);
  for (const e of enemies) { if (e.unseen) continue; litBug(e); if (lamps.shade) wearer = lamps.who.indexOf(e, 0) + 1; drawBug(e); wearer = 0; }      // (unseen: squeezed through a wall, js/prowler.js)
  for (const e of corpses) { litBug(e); drawBug(e); }
  for (const k of pickups) if (!k.taken) {
    const a = time * 2 + k.x, y = k.y + Math.sin(time * 3 + k.x) * 0.5, c = PICK_COLOR[k.kind] || WHITE, pm = PICKMODELS[k.kind];
    if (pm && !pm.broken) { try { pm.draw(k, y, a); continue; } catch (err) { pm.broken = true; oops('pickup model ' + k.kind, err); } }
    if (k.kind === 'health') { emitBox(dyn, k.x, y, k.z, 1.2, 0.4, 0.4, Math.cos(a), Math.sin(a), c, 4); emitBox(dyn, k.x, y, k.z, 0.4, 1.2, 0.4, Math.cos(a), Math.sin(a), c, 4); }
    else if (k.kind === 'crumb') emitBox(dyn, k.x, y, k.z, 0.7, 0.7, 0.7, Math.cos(a), Math.sin(a), c, 4);
    else { emitBox(dyn, k.x, y, k.z, 1.3, 1.3, 1.3, Math.cos(a), Math.sin(a), c, 4); emitBox(dyn, k.x, y - 2.2, k.z, 1.8, 0.15, 1.8, 1, 0, RING, 4); }
  }
  for (const s of shots) { const z = s.kind === 'plasma' ? 0.9 : s.kind === 'spray' ? 0.3 + (0.38 - s.life) * 3 : 0.3; emitBox(dyn, s.x, s.y, s.z, z, z, z, 1, 0, (WEAPONS[s.kind] || WEAPONS.blaster).color, 4); }
  for (const s of spits) emitBox(dyn, s.x, s.y, s.z, 0.8, 0.8, 0.8, 1, 0, SPIT, 4);
  for (const q of parts) emitBox(dyn, q.x, q.y, q.z, q.size / 2, q.size / 2, q.size / 2, 1, 0, q.color, 4);
  if (p.hook) {
    const gx = E[0] + Rt[0] * 0.9 * hk + F[0] * 1.5, gy = E[1] - 0.8 * hk + F[1] * 1.5, gz = E[2] + Rt[2] * 0.9 * hk + F[2] * 1.5;      // (the rope leaves the hand)
    for (let i = 1; i <= 24; i++) { const t = i / 24; emitBox(dyn, gx + (p.hook.x - gx) * t, gy + (p.hook.y - gy) * t, gz + (p.hook.z - gz) * t, 0.12, 0.12, 0.12, 1, 0, ROPE, 4); }
    emitBox(dyn, p.hook.x, p.hook.y, p.hook.z, 0.5, 0.5, 0.5, 1, 0, [1, 1, 1], 4);
  }
  fire('draw');
  useShade(shadePass(vp));
  if (REAL) { Rooms.pick(R.cam.E); if (Env.due && lmPix) { Env.take(); Rooms.pick(R.cam.E); } }
  const post = SMOOTH && Post.begin(glc.width, glc.height);
  gl.viewport(0, 0, glc.width, glc.height);
  gl.clearColor(L.sky[0], L.sky[1], L.sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
  torchK = p.torch === false ? 0 : p.torchK === undefined ? 1 : p.torchK;      // (torchK: its battery low, js/dark.js)
  drawRoom(vp, E, F);

  gl.uniform4fv(loc.DkB, UNLIT_NONE);      // (what moves is lit by lightAt, which has the lamps out in it already)
  drawDyn();
  flushMeshes(mq, vp, E, F, 1);

  // the weapon in hand, drawn in front of the camera on top of everything
  gl.clear(gl.DEPTH_BUFFER_BIT); dyn.n = 0;
  const wk = p.weapons[p.wi], wd = WEAPONS[wk], kick = Math.max(0, p.fireCd / (wd.cd || 0.2)) * (wd.cd < 0.1 ? 0.05 : 0.25), sway = p.onGround ? Math.sin(p.bob) * 0.03 : 0;
  const l0 = lightAt(p.x, p.y + 0.5, p.z, RGB0), wl = WL, vm = VIEWMODELS[wk];
  for (let i = 0; i < 3; i++) wl[i] = Math.max(l0[i], 0.3) * 0.6 + 0.5;
  let drawn = p.zoom > 1.6 || !!(window.Parts && Parts.lifting);          // looking through a scope, or watching his ship go up: nothing in hand is drawn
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
  if (post) Post.end();
  drawHud();
}
