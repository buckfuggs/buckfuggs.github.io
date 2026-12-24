'use strict';
// Buck Fuggs: the realistic look: a level has it when it carries L.real. Loaded before js/render.js, which asks REAL whether it is on.
// What it changes, all of it looks only: photo textures with relief and roughness in place of the painted ones (textures/<name>.js, each
// fetched only by a level that uses it), a film-like response to light, a shine that knows rough from smooth, each room mirrored in what
// is smooth (one small picture a room, taken once), and edges smoothed by a last pass over the picture instead of by the card's own way,
// which costs an old card more than all the rest. Off: the painted look, exactly as it was. DEV.md, "The realistic look".
//   Low graphics, a phone left on Auto, ?painted in the address, or a card that cannot draw it (realFits): off.
//   L.real = {      (every part may be left out: {} is the shared library with the rooms and lights as the level gives them)
//     pats     pattern number -> what is drawn for it, over PATS below: a photo's name (LIB), or { on: a photo's name, rough, relief ... }:
//              the pattern's own painted picture laid over that photo; null: painted
//     looks    [[color, photo, tint]]: every box of that color (the very array it carries), the photo's own colors times tint. A
//              pattern number in the photo's place: that painted texture, in this tint
//     mats     photo -> what this level has different from LIB
//     rooms    [{ room: [x0, y0, z0, x1, y1, z1], lamp: [x, y, z] the light its relief is lit from, from: [x, y, z] where its mirrored
//              picture is taken }], in place of those worked out from L.plan and L.lights (Rooms.list)
//     more     [[x0, y0, z0, x1, y1, z1]]: spaces L.plan has no room for (its rooms are the blueprint's too), worked out the same way
//   }
// The photos, by name: rep: cm one copy covers, metal: 0..1, rough: x the picture's own, relief: x the picture's own, coat: how much it
// mirrors looked at squarely, grain: true: it runs along the longer side of each face, and each box gets its own piece of the picture
const LIB = {
  floor: { rep: 97, rough: 0.62, relief: 1.1 }, wall: { rep: 110, relief: 0.4 }, teak: { rep: 90, rough: 0.72, grain: true }, mahogany: { rep: 100, rough: 1.3, grain: true },
  splash: { rep: 50, rough: 1.6 }, steel: { rep: 60, metal: 0.85, rough: 1, relief: 0.6 }, granite: { rep: 48, rough: 3, coat: 0.02 }, rug: { rep: 40, relief: 1.2 }, cloth: { rep: 30 },
  carpet: { rep: 60, relief: 1.2 }, weave: { rep: 24 }, fluff: { rep: 30, relief: 1.5 }, planks: { rep: 96, rough: 1.1 }, boards: { rep: 130, relief: 1.2 }, pine: { rep: 70, rough: 2, grain: true },
  ply: { rep: 90, grain: true }, osb: { rep: 70 }, card: { rep: 60, relief: 1.2 }, popcorn: { rep: 32, relief: 2.4 }, concrete: { rep: 120, rough: 1.6 }, brick: { rep: 84 }, stone: { rep: 150, relief: 1.2 }, dirt: { rep: 90, relief: 1.2 }
};
// what every level's patterns are, 0 to 10 js/render.js's own and 11 to 23 the bungalow's (garage: its own from 11): not named, painted
const PATS = {
  1: 'floor', 2: 'teak', 3: 'splash', 6: 'steel', 7: 'wall', 8: 'granite', 9: 'weave', 11: 'carpet', 12: 'planks', 13: 'brick', 14: 'fluff', 15: 'dirt', 16: 'boards',
  17: { on: 'concrete' }, 18: 'popcorn', 19: 'pine', 20: 'pine', 21: 'pine', 22: { on: 'wall', rough: 0.4 }, 23: { on: 'wall', rough: 0.5 }
};
const REALCFG = typeof Image !== 'undefined' && !params.has('painted') && S.gfx !== 'low' && !(Touch.phone && S.gfx !== 'medium' && S.gfx !== 'high') && L.real || null;
let REAL = !!REALCFG;      // (js/render.js puts it out when the card cannot draw it: realFits)

// ---- shaders. Colors are worked out squared (near enough to real light), then brought back by film(). ----
const REAL_EXT = ['OES_standard_derivatives', 'EXT_shader_texture_lod'];
const REAL_HEAD = '#extension GL_OES_standard_derivatives : enable\n#extension GL_EXT_shader_texture_lod : enable\n';
// relief: a mesh's normal n leant by q, the picture's own lean along u and v (worked out from how the place and the picture's spot
// change from pixel to pixel, so no mesh has to carry it). The room's pictures lie along its axes (emitWorldBox), so there it is
// known without that: roomRelief; a quarter is added to aPat where a grain is turned. uMat: metal, rough, relief, coat
const realLib = () => `uniform sampler2D uNrm;uniform samplerCube uEnv;uniform vec4 uMat;uniform vec3 uRLo,uRHi,uRFrom,uRLamp;
vec3 relief(vec3 P,vec2 uv,vec2 q,vec3 n){vec3 a=dFdx(P),b=dFdy(P);vec2 s=dFdx(uv),t=dFdy(uv);vec3 p=cross(b,n),r=cross(n,a),T=p*s.x+r*t.x,B=p*s.y+r*t.y;
 return normalize(n*sqrt(max(1.0-dot(q,q),0.05))+(T*q.x+B*q.y)*inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12)));}
vec3 mirror(vec3 P,vec3 r,float ro){vec3 lo=uRLo,hi=uRHi,p=clamp(P,lo+1.0,hi-1.0);r+=vec3(1e-4);
 vec3 m=max((hi-p)/r,(lo-p)/r);vec3 c=textureCubeLodEXT(uEnv,p+r*min(min(m.x,m.y),m.z)-uRFrom,ro*6.0).rgb;return c*c*1.5;}
vec3 fres(vec3 f0,float ro,float nv){float k=1.0-nv,k2=k*k;return f0+(max(vec3(1.0-ro),f0)-f0)*k2*k2*k;}
float lobe(float nh,float ro){float a=ro*ro+0.02,q=nh*nh*(a*a-1.0)+1.0;return min(a*a/(q*q*4.0),6.0);}
vec3 film(vec3 x){x*=0.72;return sqrt(clamp(x*(2.2*x+0.12)/(x*(2.0*x+0.72)+0.12),0.0,1.0));}
`;
const ROOMRELIEF = `vec3 roomRelief(vec2 q,vec3 n){vec3 a=abs(n);if(vPat>10.1||(vPat>0.1&&vPat<1.0))q=q.yx;bool x=a.x>=a.y&&a.x>=a.z,y=!x&&a.y>=a.z;
 return normalize(n*sqrt(max(1.0-dot(q,q),0.05))+(x?vec3(0.0,0.0,q.x):vec3(q.x,0.0,0.0))+(y?vec3(0.0,0.0,q.y):vec3(0.0,q.y,0.0)));}
`;
// wy: the way to the light at this spot, as baked (bake.js --fine): how much more or less of it a surface leant to n takes than the flat
// face (with a little of the room's lamp mixed in, or relief would vanish where light comes from all round), and how much of it is one lamp, for the shine (one; what is smooth as glass mirrors the lamp itself). Where there is none (a model, a cut, no fine lightmap): the room's lamp
const realRoomFS = (lampSrc, unlitSrc) => REAL_HEAD + `precision highp float;varying vec3 vPos,vNor,vCol,vLm;varying float vPat;varying vec2 vUv;
uniform sampler2D uTex,uLM,uDet,uWay;uniform float uTime,uFlat,uDetScale,uBaked,uTorch,uDim;uniform vec3 uEye,uLook;
` + realLib() + ROOMRELIEF + lampSrc + unlitSrc + `float board(float h){return h<0.4?0.5:h<5.6?1.0:h<6.1?0.78:h<7.6?1.0:h<8.6?1.12:h<9.0?0.8:-1.0;}
void main(){
 if(vPat>3.5&&vPat<4.5){gl_FragColor=vec4(vCol*(1.05+0.15*sin(uTime*5.0))*mix(0.35,1.0,unlit(vPos)),1.0);return;}
 vec3 g=normalize(vNor),c=vCol*texture2D(uTex,vUv).rgb,l,t=texture2D(uNrm,vUv).rgb,dt=texture2D(uDet,vUv*uDetScale).rgb;
 float ro=t.b*uMat.y,rl=uMat.z,dirt=0.0;
 if(vPat<9.5&&vLm.z>5000.0){bool bb=vLm.z>20000.0;float h=vLm.z-(bb?30000.0:10000.0),k=bb?board(h):-1.0;
  if(k>0.0){c=vec3(0.86,0.84,0.78)*k;rl=0.0;ro=0.45;}
  dirt=clamp(1.0-h/26.0+(dt.b-0.6)*1.6,0.0,1.0)*0.5;c*=mix(vec3(1.0),vec3(0.6,0.54,0.46),dirt);}
 c*=1.06-0.12*dt.b;
 vec3 n=roomRelief((t.xy*2.0-1.0)*rl+(dt.xy*2.0-1.0)*0.22*ro,g),V=uEye-vPos,Ld=normalize(uRLamp-vPos),wy=texture2D(uWay,vLm.xy).rgb*2.0-1.0;
 float lean=clamp(1.0+(dot(n,Ld)-dot(g,Ld))*0.9,0.35,1.7),one=1.0,wl=length(wy),dist=length(V);
 if(vPat<9.5&&uBaked>0.5&&wl>0.1){vec3 w=normalize(wy+Ld*0.25);Ld=wy/wl;lean=sqrt(clamp((dot(n,w)+0.1)/(max(dot(g,w),0.0)+0.1),0.1,3.0));one=smoothstep(0.55,0.95,wl)*smoothstep(0.1,0.35,ro);}
 V/=dist;ro=clamp(ro+dirt*0.4,0.04,1.0);
 if(vPat>9.5)l=vLm*(0.55+0.6*max(dot(g,normalize(vec3(0.3,0.85,0.35))),0.0));
 else l=uBaked>0.5?texture2D(uLM,vLm.xy).rgb*2.0:vec3(0.62+0.38*max(dot(g,normalize(vec3(0.35,0.85,0.4))),0.0));
 l*=unlit(vPos)*uDim*lean;
 float nv=max(dot(n,V),0.0),lum=dot(l,vec3(0.333)),sp=0.0;
 if(uFlat<0.5){
  float spot=uTorch*smoothstep(0.80,0.96,-dot(V,uLook))*clamp(1.0-dist/170.0,0.0,1.0)+0.25*clamp(1.0-dist/20.0,0.0,1.0),dk=1.0-smoothstep(0.12,0.5,lum);
  sp=spot*dk;l+=vec3(1.0,0.96,0.85)*sp*max(nv,0.3);if(dk>0.0)l+=lamps(vPos,n)*dk;}
 vec3 A=c*c,L=l*l,f=fres(mix(vec3(0.04+uMat.w),A,uMat.x),ro,nv);
 vec3 s=mirror(vPos,reflect(-V,n),ro)*min(lum*1.3,1.0)+L*lobe(max(dot(n,normalize(V+Ld)),0.0),ro)*max(dot(g,Ld),0.0)*one+vec3(1.0,0.92,0.72)*sp*sp*lobe(nv,ro);
 gl_FragColor=vec4(film(A*L*(1.0-0.7*uMat.x)+s*f),1.0);}`;
// the meshes (js/render.js meshMain's place): a model's gloss is what makes it smooth
// (uTurn, uAt: from the mesh's space to the room's, for what it mirrors: the hand's meshes are placed in front of the camera)
const realMeshMain = lampSrc => realLib() + lampSrc + `uniform mat3 uTurn;uniform vec3 uAt;
void main(){
 vec3 c=texture2D(uTex,vUv).rgb*uTint;
 if(uGlow>0.5){gl_FragColor=vec4(c,uAlpha);return;}
 vec3 t=texture2D(uNrm,vUv).rgb,g=normalize(vNor),n=relief(vPos,vUv,(t.xy*2.0-1.0)*uMat.z,g),sun=normalize(vec3(0.3,0.85,0.35)),V=uEye-vPos;
 float dist=length(V);V/=dist;
 float gs=clamp(uGloss,0.0,1.0),ro=clamp(mix(t.b,0.26,gs)*uMat.y,0.05,1.0),nv=max(dot(n,V),0.0),lum=dot(uLit,vec3(0.333));
 vec3 l=uLit*(0.5+0.65*max(dot(n,sun),0.0));
 float spot=uTorch*smoothstep(0.80,0.96,-dot(V,uLook))*clamp(1.0-dist/170.0,0.0,1.0)+0.25*clamp(1.0-dist/20.0,0.0,1.0);
 float dk=uFl*(1.0-smoothstep(0.12,0.5,lum)),sp=spot*dk;
 l+=vec3(1.0,0.96,0.85)*sp*max(nv,0.3);if(dk>0.0)l+=lamps(vPos,n)*dk;
 vec3 A=c*c,L=uLit*uLit,f=fres(mix(vec3(0.03+0.04*gs),A,uMat.x),0.4+0.6*ro,nv);
 vec3 s=mirror(uTurn*vPos+uAt,uTurn*reflect(-V,n),ro)*min(lum*1.3,1.0)+L*lobe(max(dot(n,normalize(V+sun)),0.0),ro)+vec3(1.0,0.92,0.72)*sp*sp*lobe(nv,ro);
 gl_FragColor=vec4(film(A*l*l*(1.0-0.7*uMat.x)+s*f),uAlpha);}`;

// Can this card draw it? Tried on a canvas of its own, before the game's is made: how that one's edges are smoothed hangs on the answer.
function realFits() {
  const g = document.createElement('canvas').getContext('webgl'); if (!g) return false;
  const lamps = 'uniform vec3 uLP[3],uLD[3];uniform float uLN;vec3 lamps(vec3 P,vec3 n){return uLN*max(dot(n,uLD[0]+uLD[1]+uLD[2]),0.0)*(uLP[0]+uLP[1]+uLP[2]-P);}\n', dark = 'uniform vec4 uDkA[2],uDkB[2];float unlit(vec3 P){return dot(uDkA[0]+uDkA[1]+uDkB[0]+uDkB[1],vec4(P,1.0));}\n';
  const links = (vs, fs) => { const p = g.createProgram(); for (const [t, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const s = g.createShader(t); g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); } g.linkProgram(p); return g.getProgramParameter(p, g.LINK_STATUS); };
  const put = (...names) => names.map(n => n + '=' + (/vUv/.test(n) ? 'aPos.xy' : /vPat/.test(n) ? 'aPos.x' : 'aPos') + ';').join('') + 'gl_Position=vec4(aPos,1.0);}';
  const good = REAL_EXT.every(x => g.getExtension(x))
    && links('attribute vec3 aPos;varying vec3 vPos,vNor,vCol,vLm;varying float vPat;varying vec2 vUv;void main(){' + put('vPos', 'vNor', 'vCol', 'vLm', 'vPat', 'vUv'), realRoomFS(lamps, dark))
    && links('attribute vec3 aPos;varying vec3 vPos,vNor;varying vec2 vUv;void main(){' + put('vPos', 'vNor', 'vUv'), REAL_HEAD + 'precision highp float;varying vec3 vPos,vNor;varying vec2 vUv;uniform sampler2D uTex;uniform vec3 uTint,uLit,uEye,uLook;uniform float uGloss,uGlow,uFl,uAlpha,uTorch;' + realMeshMain(lamps));
  const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
  if (!good) console.warn('This card cannot draw the realistic look: painted look kept');
  return good;
}

// ---- the first pass: the room's depth alone, so that no pixel of it is shaded and then covered by something nearer. On an old card that
// is most of the cost: over the counter a pixel was shaded about four times. (invariant: both passes must land on the very same depth.)
const Depth = {
  o: null,
  draw(vp, runs) {
    const o = Depth.o || (Depth.o = withLocs(program('invariant gl_Position;attribute vec3 aPos;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aPos,1.0);}', 'precision mediump float;void main(){gl_FragColor=vec4(0.0);}', ['aPos']), ['VP']));
    gl.useProgram(o.pr); gl.uniformMatrix4fv(o.loc.VP, false, vp); gl.colorMask(false, false, false, false);
    for (let l = 1; l <= 5; l++) gl.disableVertexAttribArray(l);
    gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER, worldBuf); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE * 4, 0);
    for (let i = 0; i < runs.length; i += 3) gl.drawArrays(gl.TRIANGLES, runs[i + 1], runs[i + 2]);
    gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL);
  },
  done() { gl.depthFunc(gl.LESS); }
};

// ---- the last pass: edges smoothed by looking for steps in brightness (the usual cheap way, FXAA), five looks a pixel, nine at an edge ----
const FXAA_FS = `precision highp float;uniform sampler2D uTex;uniform vec2 uPx;varying vec2 vUv;
float lu(vec3 c){return dot(c,vec3(0.3,0.59,0.11));}
void main(){vec3 M=texture2D(uTex,vUv).rgb;
 float m=lu(M),a=lu(texture2D(uTex,vUv+vec2(-0.5,-0.5)*uPx).rgb),b=lu(texture2D(uTex,vUv+vec2(0.5,-0.5)*uPx).rgb),c=lu(texture2D(uTex,vUv+vec2(-0.5,0.5)*uPx).rgb),d=lu(texture2D(uTex,vUv+vec2(0.5,0.5)*uPx).rgb);
 float lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));
 if(hi-lo<max(0.03,hi*0.1)){gl_FragColor=vec4(M,1.0);return;}
 vec2 r=vec2((c+d)-(a+b),(a+c)-(b+d));float k=max((a+b+c+d)*0.03125,0.0078);
 r=clamp(r/(min(abs(r.x),abs(r.y))+k),-8.0,8.0)*uPx;
 vec3 A=0.5*(texture2D(uTex,vUv-r*0.1667).rgb+texture2D(uTex,vUv+r*0.1667).rgb),B=A*0.5+0.25*(texture2D(uTex,vUv-r*0.5).rgb+texture2D(uTex,vUv+r*0.5).rgb);
 float q=lu(B);gl_FragColor=vec4(q<lo||q>hi?A:B,1.0);}`;
const Post = {
  o: null, bad: false,
  // the picture is drawn into o.tex, w x h, from here to end()
  begin(w, h) {
    if (Post.bad) return false;
    let o = Post.o;
    if (!o) {
      const pr = program('attribute vec2 aPos;varying vec2 vUv;void main(){vUv=aPos*0.5+0.5;gl_Position=vec4(aPos,0.0,1.0);}', FXAA_FS, ['aPos']);
      o = Post.o = { pr, px: gl.getUniformLocation(pr, 'uPx'), w: 0, h: 0, tex: gl.createTexture(), rb: gl.createRenderbuffer(), fb: gl.createFramebuffer(), buf: gl.createBuffer() };
      gl.bindBuffer(gl.ARRAY_BUFFER, o.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    }
    if (o.w !== w || o.h !== h) {
      o.w = w; o.h = h;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); lmParams();
      gl.bindRenderbuffer(gl.RENDERBUFFER, o.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_STENCIL, w, h);      // (24 bits of depth: 16 would flicker across a room)
      gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.tex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, o.rb);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { Post.bad = true; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return false; }
      gl.bindTexture(gl.TEXTURE_2D, TEX[0]);
    } else gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb);
    return true;
  },
  end() {
    const o = Post.o; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, o.w, o.h); gl.disable(gl.DEPTH_TEST);
    gl.useProgram(o.pr); gl.uniform2f(o.px, 1 / o.w, 1 / o.h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tex);
    gl.bindBuffer(gl.ARRAY_BUFFER, o.buf); for (let i = 1; i < 6; i++) gl.disableVertexAttribArray(i);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, TEX[0]); gl.enable(gl.DEPTH_TEST);
  }
};

// ---- the finer light: the room's baked light on small spots, and the way it comes from at each (lightmaps/<level>-fine.js: bake.js --fine) ----
// Fetched with the photos and put in with them, in place of the plain lightmap (js/render.js, DMAP). Not there, or of a level with other
// boxes than this one (their number, as for the plain one; tools/test-real.js looks closer): the plain one stays, and the relief is lit from the room's lamp.
const Fine = {
  init() { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255])); gl.activeTexture(gl.TEXTURE0); },
  async get(script, pic) {
    await null; if (!LMAP) return null;      // (asked for while js/render.js is still being read)
    await script('lightmaps/' + LEVELNAME + '-fine.js');
    const m = window.FINELIGHT[LEVELNAME]; window.FINELIGHT = null;
    if (m.boxes !== LMAP.boxes || m.planes !== (LMAP.planes || 0) || m.small !== (LMAP.small || 0) || m.rects.length !== LMAP.rects.length) throw new Error('it is of another version of the level: run  node bake.js ' + LEVELNAME + ' --fine');
    return { size: m.size, rects: m.rects, pics: [await pic(m.png), await pic(m.dir)] };
  },
  take(m) {
    const [light, way] = m.pics.map((im, i) => {
      const t = gl.createTexture(); gl.activeTexture(i ? gl.TEXTURE6 : gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); lmParams(); return t;
    });
    gl.activeTexture(gl.TEXTURE0); DMAP = { size: m.size, rects: m.rects, tex: light, way };
  }
};

// ---- the photos ----
// a texture carries its relief and roughness (rg, b) as .nrm; MATS[i]: [metal, rough, relief, coat (how much it mirrors looked at squarely)] for the shader, by texture number, as TEX
const MATS = [], MAT0 = [0, 1, 1, 0];
// what the painted patterns that stay painted are like: 0 plain (paint, china, plastic), 5 glass
MATS[0] = [0, 0.42, 0.35, 0]; MATS[5] = [0, 0.12, 0.1, 0.12];
const Photos = {
  ready: false, byColor: new Map(), byPat: new Map(),
  // a box's look, { pat, tint, grain }, or null: painted as it always was (also until the photos have come)
  of(b) { return Photos.ready && b.pat !== 4 ? Photos.byColor.get(b.color) || Photos.part(b.pat, b.color) : null; },
  // the same for a thing known by its pattern and color only: the photo in that color
  part(pat, color) {
    const m = Photos.ready && Photos.byPat.get(pat || 0); if (!m) return null;
    const key = color.join(); let k = m.tints.get(key);
    if (!k) m.tints.set(key, k = { pat: m.pat, grain: m.grain, tint: color.map((v, i) => Math.min(4, v * 0.9 / Math.max(0.05, m.mean[i]))) });
    return k;
  },
  // a box on the move: its own vertices as it stands, drawn into a cube 2 across, which is how the movers place their boxes
  boxes: new WeakMap(),
  box(b) {
    const look = Photos.of(b); if (!look) return null;
    let k = Photos.boxes.get(b);
    if (!k) {
      const a = new Float32Array(36 * STRIDE), v = new Float32Array(36 * 8), c = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2], h = [(b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2];
      emitWorldBox(b, a, 0);
      for (let i = 0; i < 36; i++) { const s = i * STRIDE, o = i * 8; for (let j = 0; j < 3; j++) { v[o + j] = (a[s + j] - c[j]) / h[j]; v[o + 3 + j] = a[s + 3 + j]; } v[o + 6] = a[s + 10]; v[o + 7] = a[s + 11]; }
      Photos.boxes.set(b, k = { id: addMesh(v), tex: look.pat, tint: look.tint });
    }
    return k;
  },
  // what this level draws: which photos it needs, fetched and then put in the painted textures' place all at once
  pats: null,
  need() {
    const pats = Photos.pats = Object.assign({}, PATS, REALCFG.pats), used = new Set(L.boxes.map(b => b.pat)), names = new Set((REALCFG.looks || []).map(l => l[1]).filter(n => typeof n === 'string'));
    for (const k in pats) if (pats[k] && used.has(+k)) names.add(pats[k].on || pats[k]);
    return [...names];
  },
  load() {
    const me = document.querySelector('script[src*="js/real.js"]'), q = me && (me.getAttribute('src').match(/\?.*/) || [''])[0];
    const pic = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
    const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src + (q || ''); s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    const fine = Fine.get(script, pic).catch(e => { console.warn('No finer light: ' + (e.message || 'its file did not load')); return null; });
    Promise.all(Photos.need().map(k => script('textures/' + k + '.js').then(async () => { const p = window.PHOTOS[k]; return [k, await pic(p.c), await pic(p.n), p.mean]; })))
      .then(async l => { const m = await fine; if (m) Fine.take(m); Photos.take(l); }, () => console.warn('A photo texture did not load: painted look kept'));
  },
  take(list) {
    const at = {}, pics = {}, put = (c, n, mean, m) => {
      const pat = TEX.length; TEX.push(photoTex(c)); TEX[pat].nrm = photoTex(n); REP[pat] = m.rep; MATS[pat] = [m.metal || 0, m.rough || 1, m.relief || 1, m.coat || 0];
      return { pat, mean, grain: !!m.grain, tints: new Map() };
    };
    for (const [name, c, n, mean] of list) { pics[name] = [c, n, mean]; at[name] = put(c, n, mean, Object.assign({}, LIB[name], (REALCFG.mats || {})[name])); }
    const used = new Set(L.boxes.map(b => b.pat));
    for (const k in Photos.pats) {
      const p = Photos.pats[k], on = p && pics[p.on];
      if (on && used.has(+k)) { const rep = REP[k] || 32; Photos.byPat.set(+k, put(...overPhoto(on, +k, Math.max(1, Math.round(rep / LIB[p.on].rep))), Object.assign({}, LIB[p.on], { grain: false }, p, { rep }))); }
      else if (at[p]) Photos.byPat.set(+k, at[p]);
    }
    for (const [color, name, tint] of REALCFG.looks || []) { const m = at[name] || { pat: name }; Photos.byColor.set(color, { pat: m.pat, tint, grain: m.grain }); }
    window.PHOTOS = null; Photos.ready = true; Env.ask(); LGEN++; rebuildWorld(true);
  }
};
// painted pattern k laid over a photo ([color, relief and roughness, mean]), n copies of it across: [color, relief and roughness, mean]
function overPhoto([c, nr, mean], k, n) {
  const N = 512, M = 256, fn = k < 11 ? PAINT[k] : L.textures[k - 11].paint, small = document.createElement('canvas'); small.width = small.height = M;
  const sc = small.getContext('2d'), sd = sc.createImageData(M, M), d = sd.data;
  for (let y = 0, o = 0; y < M; y++) for (let x = 0; x < M; x++, o += 4) { const v = fn(x / M, y / M, x, y); for (let j = 0; j < 3; j++) d[o + j] = (v.length ? v[j] : v) * 255; d[o + 3] = 255; }
  sc.putImageData(sd, 0, 0);
  const read = (im, n) => { const v = document.createElement('canvas'); v.width = v.height = N; const x = v.getContext('2d'); for (let i = 0; i < n * n; i++) x.drawImage(im, i % n * N / n, (i / n | 0) * N / n, N / n, N / n); return [v, x, x.getImageData(0, 0, N, N)]; };
  const [cv, cx, C] = read(c, n), [nv, nx, R] = read(nr, n), P = read(small, 1)[2].data, lean = reliefOf(P, N, 3), sum = [0, 0, 0];
  for (let i = 0; i < N * N * 4; i += 4) {
    for (let j = 0; j < 3; j++) sum[j] += C.data[i + j] = P[i + j] * (0.15 + 0.85 * C.data[i + j] / 255 / mean[j]);
    R.data[i] += lean[i] - 128; R.data[i + 1] += lean[i + 1] - 128;
  }
  cx.putImageData(C, 0, 0); nx.putImageData(R, 0, 0);
  return [cv, nv, sum.map(v => v / N / N / 255)];
}
function photoTex(im) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); mipmapped();
  return t;
}
function mipmapped() {
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
}
// a painted texture's relief, worked out from its own light and dark (d: its pixels, N a side); its roughness: the darker the rougher
function reliefOf(d, N, deep) {
  const o = new Uint8Array(N * N * 4), H = (x, y) => { const i = (((y + N) % N) * N + (x + N) % N) * 4; return (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, a = (H(x - 1, y) - H(x + 1, y)) * deep, b = (H(x, y - 1) - H(x, y + 1)) * deep, k = 127 / Math.hypot(a, b, 1);
    o[i] = 128 + a * k; o[i + 1] = 128 + b * k; o[i + 2] = Math.max(60, Math.min(235, 215 - H(x, y) * 110)); o[i + 3] = 255;
  }
  return o;
}
function paintedRelief(d, N) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, reliefOf(d, N, 1.6)); mipmapped();
  return t;
}
// texture i (TEX) with its relief, for the program in use, whose uniforms are l
function realTex(i, l) {
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, (TEX[i] || TEX[0]).nrm); gl.activeTexture(gl.TEXTURE0);
  const m = MATS[i] || MAT0; gl.uniform4f(l.Mat, m[0], m[1], m[2], m[3]);
}

// where a queue of meshes stands: in the room, or in front of the camera (the hand)
const TURN0 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), TURN = new Float32Array(9), AT0 = [0, 0, 0];
function realView(hand, l) {
  realRoom(l);
  if (hand) { const c = R.cam; for (let i = 0; i < 3; i++) { TURN[i] = c.R[i]; TURN[3 + i] = c.U[i]; TURN[6 + i] = -c.F[i]; } }
  gl.uniformMatrix3fv(l.Turn, false, hand ? TURN : TURN0); gl.uniform3fv(l.At, hand ? R.cam.E : AT0);
}

// ---- the rooms: what is mirrored, and the lamp the relief is lit from, are those of the room the eye is in ----
// Worked out once from the level's own plan (L.plan.rooms; without one, L.rooms): the lamp is its brightest point light, or the middle of its
// ceiling; the picture is taken from the clear spot nearest its middle, a little under half way up.
const Rooms = {
  all: null, now: null,
  list() {
    if (REALCFG.rooms) return REALCFG.rooms.map(r => Object.assign({ tex: null }, r));
    const plan = L.plan && L.plan.rooms ? Object.values(L.plan.rooms).map(r => [r.box, ...(r.more || [])].reduce((a, b) => a.map((v, i) => i < 3 ? Math.min(v, b[i]) : Math.max(v, b[i])))) : L.rooms;
    return plan.concat(REALCFG.more || []).map(b => {
      const inside = (x, y, z) => x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5], c = [(b[0] + b[3]) / 2, b[1] + (b[4] - b[1]) * 0.45, (b[2] + b[5]) / 2];
      let lamp = null, most = 0; for (const l of L.lights) { const at = l.type === 'point' ? [l.x, l.y, l.z] : l.type === 'area' ? [(l.x0 + l.x1) / 2, l.y - 5, (l.z0 + l.z1) / 2] : null; if (at && inside(...at) && l.power > most) { most = l.power; lamp = at; } }
      const near = L.boxes.filter(q => q.x1 > b[0] && q.x0 < b[3] && q.y1 > b[1] && q.y0 < b[4] && q.z1 > b[2] && q.z0 < b[5]); let from = c, best = 1e9;
      for (const m of [9, 2]) if (best === 1e9) for (let i = 1; i < 8; i++) for (let k = 1; k < 8; k++) for (let j = 2; j < 8; j++) {
        const p = [b[0] + (b[3] - b[0]) * i / 8, b[1] + (b[4] - b[1]) * j / 9, b[2] + (b[5] - b[2]) * k / 8], d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]);
        if (d < best && !near.some(q => p[0] > q.x0 - m && p[0] < q.x1 + m && p[1] > q.y0 - m && p[1] < q.y1 + m && p[2] > q.z0 - m && p[2] < q.z1 + m && (q.planes || []).every(n => n[0] * p[0] + n[1] * p[1] + n[2] * p[2] < n[3] + m))) { best = d; from = p; }
      }
      return { room: b, lamp: lamp || [c[0], b[4] - 6, c[2]], from, tex: null };
    });
  },
  // the room the eye E is in, or the nearest; of two it is in, the smaller
  pick(E) {
    let best = 1e30; const all = Rooms.all || (Rooms.all = Rooms.list());
    for (const r of all) { const b = r.room; let out = 0, size = 1; for (let i = 0; i < 3; i++) { out += Math.max(b[i] - E[i], E[i] - b[i + 3], 0); size *= b[i + 3] - b[i]; } const s = out * 1e9 + size; if (s < best) { best = s; Rooms.now = r; } }
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_CUBE_MAP, Rooms.now.tex || Env.none); gl.activeTexture(gl.TEXTURE0);
  }
};
function realRoom(l) { const r = Rooms.now, b = r.room; gl.uniform3f(l.RLo, b[0], b[1], b[2]); gl.uniform3f(l.RHi, b[3], b[4], b[5]); gl.uniform3fv(l.RFrom, r.from); gl.uniform3fv(l.RLamp, r.lamp); }

// ---- a room's picture, for mirroring: six small views from its from, taken once the baked light and the photos are there: one room a frame ----
const Env = {
  due: false, todo: [], none: null,
  ask() { Env.due = true; Env.todo = (Rooms.all || (Rooms.all = Rooms.list())).slice(); },
  init() {
    const one = new Uint8Array([90, 85, 75, 255]);
    Env.none = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_CUBE_MAP, Env.none);
    for (let f = 0; f < 6; f++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, one);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.activeTexture(gl.TEXTURE0);
  },
  take() {
    const at = Math.max(0, Env.todo.indexOf(Rooms.now)), room = Rooms.now = Env.todo.splice(at, 1)[0]; Env.due = Env.todo.length > 0;      // (the eye's own first)
    const N = 128, E = room.from, tex = room.tex || gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(), P = persp(new Float32Array(16), Math.PI / 2, 1, 1, 1600), vp = new Float32Array(16);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex);
    for (let f = 0; f < 6; f++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, Env.none); gl.activeTexture(gl.TEXTURE0);      // (never read while it is drawn into)
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, N, N);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.viewport(0, 0, N, N);
    const torch = torchK; torchK = 0;
    // each side of the cube: ahead, and which way is up in it (the cards' own order)
    [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]].forEach(([F, U], f) => {
      const R3 = [F[1] * U[2] - F[2] * U[1], F[2] * U[0] - F[0] * U[2], F[0] * U[1] - F[1] * U[0]], d = q => q[0] * E[0] + q[1] * E[1] + q[2] * E[2];
      M4.mul(vp, P, [R3[0], U[0], -F[0], 0, R3[1], U[1], -F[1], 0, R3[2], U[2], -F[2], 0, -d(R3), -d(U), d(F), 1]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, tex, 0);
      gl.clearColor(L.sky[0], L.sky[1], L.sky[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      drawRoom(vp, E, F);
    });
    torchK = torch;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(rb);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex); gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    room.tex = tex; gl.activeTexture(gl.TEXTURE0);
  }
};
