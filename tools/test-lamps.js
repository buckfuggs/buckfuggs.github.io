// Tests for what stops the exterminators' flashlights (js/render.js shadePass, SHADE_GLSL; Greg 12-23: "the flashlight shows through
// walls"): each lamp's picture looks where its shader reads it, bodies stand in the light but not its wearer's own, nothing of it runs
// outside a match, a beam does not show a body up through a wall (js/bots.js plain), and the hat's lamp does not stand out of the far side
// of one (js/models-buck.js). The light itself is the graphics card's: look at it (?mode=deathmatch&level=worksite, ?shade=off to compare).
// Run:  node tools/test-lamps.js
'use strict';
const { test, done } = require('./harness');
const DM = '?mode=deathmatch&level=worksite&god';
// a stand-in context that can do all the game asks for (the harness's own offers no instancing): numbers stand for the constants
const makeGL = () => { let n = 1; const K = {}, ext = { vertexAttribDivisorANGLE() {}, drawArraysInstancedANGLE() {} };
  const own = { getExtension: x => x === 'ANGLE_instanced_arrays' ? ext : null, getParameter: () => 16, getShaderParameter: () => true, getProgramParameter: () => true, checkFramebufferStatus: () => own.FRAMEBUFFER_COMPLETE, FRAMEBUFFER_COMPLETE: -1 };
  return new Proxy(own, { get: (t, k) => k in t ? t[k] : /^[A-Z][A-Z0-9_]*$/.test(k) ? K[k] || (K[k] = ++n) : () => ({}) }); };
const PRE = `var BOT = enemies.filter(e => e.bot); enemies.length = 0; enemies.push(...BOT); R.dim = 0.06;
var put = (i, x, z, yaw, on, pitch) => { var e = BOT[i]; e.x = x; e.y = 0; e.z = z; e.vx = e.vy = e.vz = 0; e.yaw = e.aimYaw = yaw; e.pitch = e.aimPitch = pitch || 0; e.torch = !!on; e.moving = false; e.dead = false; e.body = true; };
var lampOn = (...ix) => { var Q = R.lamps; Q.shade = true; Q.n = ix.length; Q.who = ix.map(i => BOT[i]); ix.forEach((i, k) => { var e = BOT[i], c = Math.cos(e.aimPitch); Q.at.set([e.x, e.y + 6.2, e.z], k * 3); Q.dir.set([Math.sin(e.aimYaw) * c, Math.sin(e.aimPitch), -Math.cos(e.aimYaw) * c], k * 3); }); };
var eye = (x, z, yaw) => { p.x = x; p.y = 0; p.z = z; p.yaw = yaw; p.pitch = 0; p.torch = false; };
var E = Math.PI / 2; put(0, 9000, 9000, 0); put(1, 9100, 9000, 0); put(2, 9200, 9000, 0);`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, { gl: makeGL(), ...opts });
const clean = v => v.err && !v.err.length;

T('each lamp\'s picture looks where the shader reads it: a point ahead lands on the same spot of it, level, tilted and straight down', DM,
  `eye(200, 380, 0); var worst = 0, n = 0;
   for (var d of [[0.7, 0], [2.4, -0.5], [-1.1, 0.8], [0, -Math.PI / 2], [1.3, Math.PI / 2]]) { put(0, 215, 340, d[0], true, d[1]); lampOn(0); draw(); if (!SH.n) continue; n++;
     var f = Array.from(SH.dir).slice(0, 3), A = Array.from(SH.at).slice(0, 3), h = Math.hypot(f[0], f[2]), a = f[0] * f[0] + f[2] * f[2] < 0.0001 ? [1, 0, 0] : [-f[2] / h, 0, f[0] / h], b = [a[1] * f[2] - a[2] * f[1], a[2] * f[0] - a[0] * f[2], a[0] * f[1] - a[1] * f[0]], M = SH.vp[0], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
     for (var o of [[0, 0], [0.5, 0.2], [-0.6, 0.3], [0.1, -0.7]]) { var v = [0, 1, 2].map(i => 80 * f[i] + 80 * o[0] * a[i] + 80 * o[1] * b[i]), P = v.map((q, i) => q + A[i]), c = i => M[i] * P[0] + M[4 + i] * P[1] + M[8 + i] * P[2] + M[12 + i];
       worst = Math.max(worst, Math.abs(c(0) / c(3) - dot(v, a) / (80 * SHT)), Math.abs(c(1) / c(3) - dot(v, b) / (80 * SHT)), Math.abs(c(3) - 80) / 80); } }
   return { n, worst: +worst.toFixed(5), err: ERRORS };`, v => clean(v) && v.n >= 4 && v.worst < 0.001);

T('a body in the beam stands in the light; the wearer\'s own does not, nor one behind the lamp; ?shade=walls: none', DM,
  `eye(200, 380, 0.4); put(0, 215, 340, E, true); lampOn(0); draw(); var alone = SH.stat.meshes, own = 0;
   put(1, 238, 342, E); draw(); var two = SH.stat.meshes; for (var i = 0; i < two; i++) if (Math.hypot(SH.m[i * 16 + 12] - 215, SH.m[i * 16 + 14] - 340) < 6) own++;
   put(1, 195, 340, E); draw(); var behind = SH.stat.meshes; return { alone, two, own, behind, verts: SH.stat.verts, err: ERRORS };`,
  v => clean(v) && v.two >= v.alone + 8 && !v.own && v.behind === v.alone && v.verts > 0);
T('a body off screen, behind him, still stands in the light of a beam that falls on what he sees; out of the beam it is not drawn', DM,
  `put(0, 215, 340, E, true); put(1, 238, 342, E); eye(245, 380, 0); lampOn(0); draw(); var seen = SH.stat.meshes; eye(245, 380, E); draw(); var off = { m: SH.stat.meshes, n: SH.n, vis: R.visible(238, 3, 342, 5) };
   put(1, 238, 420, E); draw(); return { seen, off, out: SH.stat.meshes, err: ERRORS };`, v => clean(v) && v.off.n === 1 && !v.off.vis && v.off.m === v.seen && v.seen >= 10 && v.out < v.off.m - 8);
T('?shade=walls: walls stop the light, bodies do not', DM + '&shade=walls', `eye(200, 380, 0.4); put(0, 215, 340, E, true); put(1, 238, 342, E); lampOn(0); draw(); return { m: SH.stat.meshes, v: SH.stat.verts, err: ERRORS };`, v => clean(v) && v.m === 0 && v.v > 0);
T('?shade=off: none of it', DM + '&shade=off', `eye(200, 380, 0.4); put(0, 215, 340, E, true); lampOn(0); draw(); return { sh: SH, plain: prog === roomPlain.pr, err: ERRORS };`, v => clean(v) && v.sh === null && v.plain);
T('two lamps shining on each other: each one\'s own body is left out of its own picture only', DM,
  `eye(200, 380, 0.4); put(0, 215, 340, E, true); put(1, 238, 340, -E, true); lampOn(0, 1); draw(); var by = [[0, 0], [0, 0]];
   for (var s of SH.sets) for (var i = s.from; i < s.from + s.n; i++) { var x = SH.m[i * 16 + 12], z = SH.m[i * 16 + 14]; if (Math.abs(z - 340) < 6) { if (Math.abs(x - 215) < 6) by[s.j][0]++; if (Math.abs(x - 238) < 6) by[s.j][1]++; } }
   return { by, n: SH.n, err: ERRORS };`, v => clean(v) && v.n === 2 && v.by[0][0] === 0 && v.by[0][1] >= 8 && v.by[1][0] >= 8 && v.by[1][1] === 0);
T('a lamp whose light cannot be in view costs nothing: no picture, and the plain programs; one in view beside it keeps its own place', DM,
  `eye(200, 380, 0); put(0, 200, 400, Math.PI, true); put(1, 200, 340, 0, true); lampOn(0); draw(); var away = { n: SH.n, plain: prog === roomPlain.pr };
   lampOn(0, 1); draw(); return { away, n: SH.n, ix: SH.ix[0], z: SH.at[2], shaded: prog === SH.draws[0].pr, err: ERRORS };`,
  v => clean(v) && v.away.n === 0 && v.away.plain && v.n === 1 && v.ix === 1 && v.z === 340 && v.shaded);

test('the Hunt: nothing of it is even made, with a shot\'s flash lit too; the plain programs draw', '?mode=hunt&noe&god&dark=on',
  `(() => { stDraw(2); fire('noise', p.x, p.y, p.z, 0.6, 'blaster'); st(1); var n = R.lamps.n; draw(); return { n, shade: R.lamps.shade, sh: SH, plain: prog === roomPlain.pr, err: ERRORS }; })()`,
  v => clean(v) && v.n === 1 && !v.shade && v.sh === null && v.plain);
test('in a match the lamps are to be shaded, each with its wearer', DM,
  `(() => { for (var i = 0; i < 1200 && !R.lamps.n; i++) st(1); var Q = R.lamps; return { n: Q.n, shade: Q.shade, who: Q.who.length, ok: Q.who.every((e, i) => e.bot && enemies.includes(e) && Math.hypot(e.x - Q.at[i * 3], e.z - Q.at[i * 3 + 2]) < 1), err: ERRORS }; })()`,
  v => clean(v) && v.n >= 1 && v.shade && v.who === v.n && v.ok);
test('the killcam: its lamps are shaded too, worn by the bodies it draws', '?mode=deathmatch&level=worksite&death=on',
  `(() => { st(480); var e = GAME.game.rows[0].body, seen = []; for (var b of enemies) if (b.bot) { b.gunCd = b.stunT = 999; }
   on('update', () => { for (var b of enemies) if (b.bot) b.torch = true; }); st(120); on('draw', () => { if (Killcam.drawing) seen.push([R.lamps.n, R.lamps.shade, R.lamps.who.length === R.lamps.n && R.lamps.who.every(g => enemies.includes(g))]); });
   p.inv = 0; Bots.hurtHim(e, 99, e.x, e.z, 'blaster'); for (var i = 0; i < 200 && !Killcam.on; i++) st(1); for (i = 0; i < 30; i++) { st(1); if (Killcam.on) Killcam.draw(); }
   return { n: seen.length, lit: seen.filter(s => s[0]).length, ok: seen.every(s => s[1] && s[2]), err: ERRORS }; })()`,
  v => clean(v) && v.n >= 20 && v.lit > 0 && v.ok);

// (a sheet of drywall 2 cm thick stands across the way from 312.6, 290 towards -x, open floor on both sides of it)
T('a beam does not show him up through a wall, and does with nothing between', DM,
  `AI.dark = true; var wall = raycast(312.6, 4, 290, -1, 0, 0, 20), at = on => { put(0, 312.6, 290, -E, on); time += 1; return Bots.plain(p); };
   eye(285, 290, 0); p.vx = p.vz = 0; var dark = at(false), through = at(true); var open = (on => { put(0, 262, 290, E, on); time += 1; return Bots.plain(p); })(true);
   AI.dark = null; return { wall: !!wall, clear: !raycast(262, 6, 290, 1, 0, 0, 22), dark, through, open, err: ERRORS };`,
  v => clean(v) && v.wall && v.clear && v.through === v.dark && v.open > v.dark + 0.1);
T('the lamp on its hat, drawn bigger from far off, does not stand out of the wall it faces', DM,
  `var sizes = [], real = R.mesh; R.mesh = (id, M, o) => { if (id === Rig.SPARK && o.glow && o.tint[2] === 0.62) sizes.push({ s: Math.hypot(M[0], M[1], M[2]), x: M[12] }); real(id, M, o); };
   var see = (x, yaw, far) => { sizes = []; put(0, x, 290, yaw, true); eye(x - far, 290, E); draw(); return sizes[0]; };
   var wall = raycast(313, 6.2, 290, -1, 0, 0, 40), face = 313 - wall.t, near = see(face + 1.6, -E, 420), free = see(face + 60, -E, 420); R.mesh = real;
   return { wall: wall.t, face, near, reach: near.x - near.s * 1.2, free: free.s, err: ERRORS };`,
  v => clean(v) && v.wall > 0.5 && v.reach >= v.face - 0.01 && v.near.s > 0.3 && v.free > 2);
done();
