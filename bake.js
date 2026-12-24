#!/usr/bin/env node
// Bakes the lighting for a level into a lightmap, the way the old Quake / Half-Life map compilers did:
// every surface gets a small grid of light samples ("lumels"); each one adds up the lamps and the sun or moon it can
// see (soft shadows), then two rounds of light bounced off the other surfaces. Every core works on it at once.
//
//   node bake.js <name> [lumel size] [bounce rays] [--quick] [--threads=N]
//
//   node bake.js kitchen           reads levels/kitchen.js, writes lightmaps/kitchen.js (and a .png to look at)
//   node bake.js house --quick     a rough preview while a level is being built: twice the level's lumel size, half its rays, one bounce
//   node bake.js house 8 16        lumel size 8 and 16 bounce rays: numbers given here are used as they are
//   node bake.js house --threads=4 leave some cores free (it takes all of them otherwise)
//   node bake.js house --fine      the light of the realistic look (js/real.js): lightmaps/house-fine.js, see below
//   node bake.js house --fine --check   bakes nothing: is lightmaps/house-fine.js of the level as it is now? (exit code 1 if not)
//   node bake.js some/dir/test.js  a level file anywhere: its lightmap goes beside it as test.lightmap.js (.png),
//                                  or into ../lightmaps/ if the file sits in a folder called levels
// Re-run it whenever the level's boxes or lights change. The same level and settings always give the same file,
// whatever the number of threads. Memory: 70 MB, 13 MB a thread and 70 bytes a lumel (a million lumels on 8 threads:
// 210 MB). tools/test-bake.js tests it.
//
// LIGHT is a number for each of red, green and blue. A surface shows the square root of its light: 1 is full
// brightness, 0.25 half, 0.012 (what every surface gets anyway) nearly black; over 1 glares, 4 is the most.
//
// What it reads from the level, LEVELS.<name> (DEV.md has the rest of a level):
//   boxes     { x0,y0,z0, x1,y1,z1, mat, color, planes }. Every box gets light; all but mat 'D' cast shadows and bounce light
//             (in their color); mat 'H' (hot) glows orange. planes (a slope): [[nx,ny,nz,d], ...], the solid is only where
//             n.p <= d for each (js/core.js). Functions and other fields in the level are left alone.
//   rooms     [[x0,y0,z0, x1,y1,z1], ...]: only surfaces inside these are lit. Missing: every surface not inside a solid.
//   lights    a list of:
//     { type: 'point', x, y, z, color, power, r }   a bulb. The light it gives at a distance d is
//               color * power * cos / (d * d + 60), cos: how squarely the surface faces it. At night a ceiling bulb is
//               about 6000, a table lamp 3000, a night-light 300. r (1.5 if not given): the bulb is a flat level
//               square 2r across; a bigger one gives softer shadow edges (over 2 it costs four times the rays), 0 hard ones.
//     { type: 'area', x0, x1, z0, z1, y, color, power }   a glowing rectangle that shines downwards (a ceiling panel):
//               color * power * cos at the surface * cos at the panel / (d * d). The kitchen's is 50000, 236 up.
//     { type: 'sun', dir, color, window | windows }   sun or moon. dir: the way the light travels; color: the light
//               on a surface that faces it (the kitchen's sun [1.6, 1.45, 1.15]; a moon about [0.16, 0.22, 0.34]).
//               It comes in through the windows only (see below); with neither window nor windows it shines
//               wherever nothing is in the way up to the edge of the level (real holes).
//   skylight  { color, window | windows }: the glow of the sky, seen through the windows (or, with none given,
//             wherever a surface looks out of the level through a real hole). A surface gets color * the share of
//             its view that is sky (the kitchen's day [0.75, 0.95, 1.35]; a night sky about [0.06, 0.09, 0.16]).
//             A window is a flat rectangle [x0,y0,z0, x1,y1,z1], thin along one axis: put it on the room side of
//             the wall, or in the opening. What is behind it does not matter: wall or hole, light comes through.
//             The short form [x0,y0, x1,y1] lies on the back wall, z = 0. window: one of them; windows: a list.
//   bake      { lm, rays, ambient, tight, small, fine }: this level's lumel size (4 if not given: smaller is finer and slower),
//             bounce rays for each lumel (32; rounded to a square number, so 36), the light every surface gets
//             anyway (0.012), and tight: true for a new level. Without it a lumel that lies exactly on another
//             box's surface (the floor where a wall stands on it) looks through that box when it gathers bounced
//             light and sky: that is how the first baker worked and the kitchen's look is built on it, but along
//             such a seam light can leak from a lit room into a dark one.
//             small (cm, SMALL if not given; 0: none): a box whose largest side is no more than this, and that is not a
//             slope, gets no charts (the clutter: screws, coins, pills, crumbs). It still casts its shadow; a bounce
//             ray that meets it takes the light of the lumel it left from. The game lights it from the baked surfaces
//             under its corners (js/render.js, plainLight).
//   parts     ['house-attic', ...]: after levels/<name>.js, levels/<part>.js for each one is run too, in this order
//             (they add to LEVELS.<name>).
// A level may use js/meshkit.js: it is loaded first.
//
// --fine: a second lightmap, which only the realistic look draws (the bugs, the bots and the painted look go by the plain one, so BAKE
// BOTH after a change). Lumels a third the size (bake.fine), four times the rays, always tight, and which way the light comes from as
// well. What is written is only as fine as each chart needs: one with no shadow edge on it is stored with few lumels (reduce()). The
// file: FINELIGHT.<name> = { of, size, lm, boxes, planes, small, rects, png, dir }, as below but for the size, which is any multiple of 64;
// of stands for all that the light was worked out from (--check, tools/test-real.js);
// dir is a second atlas laid out the same: rgb = 127.5 + 127.5 * d, d the way to the light in the room's own x, y, z. It is the sum of all
// the light that comes in, each ray's strength along its own way, over the sum of the strengths: 1 long under one small lamp, 0.5
// where the light comes from everywhere, 0 where nobody can see. The light on a surface leant a little to n is n.d / N.d of what is stored.
//
// The lightmap file (js/render.js reads it): LIGHTMAPS.<name> = { size, lm, boxes, planes, small, rects, png }. rects holds x, y,
// width, height in the atlas for every face (0, 0, 0, 0 for the faces of a small box, which have no chart; small: how many such
// boxes), in the order box * 6 + face (faces: 0 +x, 1 -x, 2 +y, 3 -y, 4 -z, 5 +z),
// then one for each slope plane, in the order of the boxes and their planes: a plane's chart lies along the axis its
// normal is nearest (a), over the box's extent on the other two, lumel (iu, iv) at lo + (hi - lo) * i / (n - 1) on each;
// png is the atlas, a square that grows by itself up to 4096 (past that the baker stops and says which lumel size
// fits), light stored as sqrt(light / 4) in 8 bits, dithered.
'use strict';
const fs = require('fs'), vm = require('vm'), zlib = require('zlib'), crypto = require('crypto'), path = require('path'), os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const CHUNK = 2048;                      // lumels a thread takes at a time
// cm: a box no bigger than this every way gets no charts (bake.small). 4 takes the screws, coins, pills, crumbs and knobs and leaves
// every leg and foot of the furniture (the kitchen's table legs are 4 x 8 x 4, the farmhouse's feet 4 x 4 x 6): the player is 6 tall.
const SMALL = 4;
const shared = (T, n) => new T(new SharedArrayBuffer(n * T.BYTES_PER_ELEMENT));
function fail(msg) { console.error('bake.js: ' + msg); process.exit(1); }

// ================= the scene as flat arrays: the same memory in the main thread and in every worker =================
// SB: the solids, 6 numbers each. SBOX: which box a solid is. BX: all boxes. ALB: what a box reflects. HOT: it glows.
// CELL, ITEM: a grid of cubes CS wide over the level; cell c holds the solids ITEM[CELL[c]] .. ITEM[CELL[c + 1] - 1].
// OFF, NU, NV: for face n = box * 6 + face, its first lumel and its lumel grid. VALID: 1 if anybody can see the lumel.
// PL: the slope planes, 4 numbers each (nx, ny, nz, d); PA: the axis each one's chart lies along; BP0, BPN: a box's first plane and how many.
let SB, SBOX, BX, ALB, HOT, GX, GY, GZ, CS, ICS, GNX, GNY, GNZ, CELL, ITEM, OFF, NU, NV, VALID, MAIL, TIGHT, PL, PA, BP0, BPN, NB6, stamp = 0, nRays = 0;
function useScene(d) {
  SB = d.sb; SBOX = d.sbox; BX = d.bx; ALB = d.alb; HOT = d.hot; [GX, GY, GZ, CS, GNX, GNY, GNZ] = d.grid; ICS = 1 / CS; TIGHT = d.tight;
  PL = d.pl; PA = d.pa; BP0 = d.bp0; BPN = d.bpn; NB6 = d.bx.length;
  CELL = d.cell; ITEM = d.item; OFF = d.off; NU = d.nu; NV = d.nv; VALID = d.valid;
  MAIL = new Int32Array(SB.length / 6);      // which ray last tested a solid, so a ray tests it once however many cells it spans
}
// The solids along a ray, found by walking the grid's cells along it (the game's raycast does the same).
//   any true: is anything in the way before maxT?
//   any false: the nearest hit. Sets hitT, hitK (the solid) and hitAxis (0 x, 1 y, 2 z). Of two faces at the same distance the later box wins.
let hitT = 0, hitK = -1, hitAxis = 0;
function cast(ox, oy, oz, dx, dy, dz, maxT, any) {
  const ux = dx > 1e-9 || dx < -1e-9, uy = dy > 1e-9 || dy < -1e-9, uz = dz > 1e-9 || dz < -1e-9, kx = 1 / dx, ky = 1 / dy, kz = 1 / dz;
  const x0 = dx > 0 ? 0 : 3, x1 = 3 - x0, y0 = dy > 0 ? 1 : 4, y1 = 5 - y0, z0 = dz > 0 ? 2 : 5, z1 = 7 - z0;      // a box's near and far side along each axis
  let ix = Math.floor((ox - GX) * ICS), iy = Math.floor((oy - GY) * ICS), iz = Math.floor((oz - GZ) * ICS);
  ix = ix < 0 ? 0 : ix >= GNX ? GNX - 1 : ix; iy = iy < 0 ? 0 : iy >= GNY ? GNY - 1 : iy; iz = iz < 0 ? 0 : iz >= GNZ ? GNZ - 1 : iz;
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, tdx = Math.abs(CS * kx), tdy = Math.abs(CS * ky), tdz = Math.abs(CS * kz);
  let tmx = dx > 0 ? (GX + (ix + 1) * CS - ox) * kx : dx < 0 ? (GX + ix * CS - ox) * kx : Infinity;
  let tmy = dy > 0 ? (GY + (iy + 1) * CS - oy) * ky : dy < 0 ? (GY + iy * CS - oy) * ky : Infinity;
  let tmz = dz > 0 ? (GZ + (iz + 1) * CS - oz) * kz : dz < 0 ? (GZ + iz * CS - oz) * kz : Infinity;
  let lim = maxT - 1e-3;
  hitK = -1; nRays++;
  if (++stamp > 2e9) { MAIL.fill(0); stamp = 1; }
  for (;;) {
    const c = ix + GNX * (iy + GNY * iz);
    for (let q = CELL[c], e = CELL[c + 1]; q < e; q++) {
      const k = ITEM[q]; if (MAIL[k] === stamp) continue; MAIL[k] = stamp;
      const o = k * 6; let a = 1e-3, b = lim, ax = -1, t;
      // a ray dead level with an axis (from a lumel to a lamp at its own height) that runs exactly where two boxes meet counts as inside the upper one: or it would slip through between them
      if (ux) { t = (SB[o + x0] - ox) * kx; if (t > a) { a = t; ax = 0; } t = (SB[o + x1] - ox) * kx; if (t < b) b = t; if (a > b) continue; } else if (ox < SB[o] || ox >= SB[o + 3]) continue;
      if (uy) { t = (SB[o + y0] - oy) * ky; if (t > a) { a = t; ax = 1; } t = (SB[o + y1] - oy) * ky; if (t < b) b = t; if (a > b) continue; } else if (oy < SB[o + 1] || oy >= SB[o + 4]) continue;
      if (uz) { t = (SB[o + z0] - oz) * kz; if (t > a) { a = t; ax = 2; } t = (SB[o + z1] - oz) * kz; if (t < b) b = t; if (a > b) continue; } else if (oz < SB[o + 2] || oz >= SB[o + 5]) continue;
      const bn = BPN[SBOX[k]];
      if (bn) {                            // a slope: its planes cut the span down too (ax 3 + the plane's number: it was hit on that plane)
        let j = BP0[SBOX[k]], out = false;
        for (const je = j + bn; j < je; j++) {
          const q4 = j * 4, dn = PL[q4] * dx + PL[q4 + 1] * dy + PL[q4 + 2] * dz, on = PL[q4 + 3] - (PL[q4] * ox + PL[q4 + 1] * oy + PL[q4 + 2] * oz);
          if (dn > -1e-9 && dn < 1e-9) { if (on < 0) { out = true; break; } continue; }
          t = on / dn; if (dn < 0) { if (t > a) { a = t; ax = 3 + j; } } else if (t < b) b = t;
          if (a > b) { out = true; break; }
        }
        if (out) continue;
      }
      if (any) return true;
      if (ax < 0) {                        // the ray starts on this solid's surface and heads into it
        if (!TIGHT) continue;              // the first baker let it through, and the kitchen's look is built on that
        let last = -Infinity;              // tight: it stops at once, on the side it starts on (the one it came level with last)
        if (ux) { last = (SB[o + x0] - ox) * kx; ax = 0; }
        if (uy) { t = (SB[o + y0] - oy) * ky; if (t > last) { last = t; ax = 1; } }
        if (uz) { t = (SB[o + z0] - oz) * kz; if (t > last) ax = 2; }
      }
      if (a < lim || k > hitK) { lim = a; hitK = k; hitAxis = ax; }
    }
    // on to the next cell, unless the ray ends (or has already hit something) before it gets there
    if (tmx <= tmy && tmx <= tmz) { if (tmx > lim) break; ix += sx; if (ix < 0 || ix >= GNX) break; tmx += tdx; }
    else if (tmy <= tmz) { if (tmy > lim) break; iy += sy; if (iy < 0 || iy >= GNY) break; tmy += tdy; }
    else { if (tmz > lim) break; iz += sz; if (iz < 0 || iz >= GNZ) break; tmz += tdz; }
  }
  hitT = lim;
  return hitK >= 0;
}
function inSolid(x, y, z) {
  const ix = Math.floor((x - GX) * ICS), iy = Math.floor((y - GY) * ICS), iz = Math.floor((z - GZ) * ICS);
  if (ix < 0 || iy < 0 || iz < 0 || ix >= GNX || iy >= GNY || iz >= GNZ) return false;
  const c = ix + GNX * (iy + GNY * iz);
  for (let q = CELL[c], e = CELL[c + 1]; q < e; q++) { const o = ITEM[q] * 6; if (x > SB[o] && x < SB[o + 3] && y > SB[o + 1] && y < SB[o + 4] && z > SB[o + 2] && z < SB[o + 5] && inPlanes(SBOX[ITEM[q]], x, y, z, 0)) return true; }
  return false;
}
// is the point inside box bi's slope planes (all of them, by more than tol)? A box without planes: always
function inPlanes(bi, x, y, z, tol) {
  for (let j = BP0[bi], je = j + BPN[bi]; j < je; j++) { const q = j * 4; if (PL[q] * x + PL[q + 1] * y + PL[q + 2] * z >= PL[q + 3] + tol) return false; }
  return true;
}

// ---- one chart (a grid of lumels) per box face, in the same face order and axes the game's box builder uses ----
// faces: 0 +x, 1 -x, 2 +y, 3 -y, 4 -z, 5 +z.  A box's own axes: 0 = +x, 1 = +y, 2 = -z (SG).
// openChart(n) sets up face n; lumelPos(q) then puts lumel q of it in PX, PY, PZ. N*: its normal, U*, V*: along its lumel grid.
const SG = [1, 1, -1], cC = [0, 0, 0], cH = [0, 0, 0], cP = [0, 0, 0];
let cOff = 0, cNu = 0, cNv = 0, cUa = 0, cVa = 0, cMu = 0, cMv = 0, PX = 0, PY = 0, PZ = 0, NX = 0, NY = 0, NZ = 0, UX = 0, UY = 0, UZ = 0, VX = 0, VY = 0, VZ = 0;
let cPl = -1, cA = 0, cBi = 0, cIn = true;      // on a slope plane's chart: the plane, the axis it lies along; the box; and (after lumelPos) is the lumel on the solid?
function openChart(n) {
  if (n >= NB6) return openPlane(n - NB6);
  const bi = (n / 6) | 0, f = n - bi * 6, o = bi * 6, i = f >> 1, s = f & 1 ? -1 : 1;
  cPl = -1; cBi = bi;
  for (let a = 0; a < 3; a++) { cC[a] = (BX[o + a] + BX[o + a + 3]) / 2; cH[a] = (BX[o + a + 3] - BX[o + a]) / 2; }
  cUa = (i + 1) % 3; cVa = (i + 2) % 3; cOff = OFF[n]; cNu = NU[n]; cNv = NV[n];
  cMu = cH[cUa] > 0.15 ? 1 - 0.15 / cH[cUa] : 0; cMv = cH[cVa] > 0.15 ? 1 - 0.15 / cH[cVa] : 0;      // keep samples just inside the edges
  cP[i] = cC[i] + SG[i] * (cH[i] + 0.1) * s;                                                          // and a little off the surface
  NX = i === 0 ? s : 0; NY = i === 1 ? s : 0; NZ = i === 2 ? -s : 0;
  UX = cUa === 0 ? 1 : 0; UY = cUa === 1 ? 1 : 0; UZ = cUa === 2 ? -1 : 0; VX = cVa === 0 ? 1 : 0; VY = cVa === 1 ? 1 : 0; VZ = cVa === 2 ? -1 : 0;
}
function lumelPos(q) {
  const iv = (q / cNu) | 0, tu = (q - iv * cNu) / (cNu - 1) * 2 - 1, tv = iv / (cNv - 1) * 2 - 1;
  if (cPl >= 0) {                        // on a plane: across the box on its chart's two axes, then onto the plane, then a little off it
    const o = cPl * 4;
    cP[cUa] = cC[cUa] + cH[cUa] * (tu < -cMu ? -cMu : tu > cMu ? cMu : tu); cP[cVa] = cC[cVa] + cH[cVa] * (tv < -cMv ? -cMv : tv > cMv ? cMv : tv);
    cP[cA] = (PL[o + 3] - PL[o + cUa] * cP[cUa] - PL[o + cVa] * cP[cVa]) / PL[o + cA];
    cIn = cP[cA] >= cC[cA] - cH[cA] - 0.05 && cP[cA] <= cC[cA] + cH[cA] + 0.05;
    for (let j = BP0[cBi], je = j + BPN[cBi]; j < je && cIn; j++) if (j !== cPl && PL[j * 4] * cP[0] + PL[j * 4 + 1] * cP[1] + PL[j * 4 + 2] * cP[2] > PL[j * 4 + 3] + 0.05) cIn = false;
    PX = cP[0] + NX * 0.1; PY = cP[1] + NY * 0.1; PZ = cP[2] + NZ * 0.1;
    return;
  }
  cP[cUa] = cC[cUa] + SG[cUa] * cH[cUa] * (tu < -cMu ? -cMu : tu > cMu ? cMu : tu); cP[cVa] = cC[cVa] + SG[cVa] * cH[cVa] * (tv < -cMv ? -cMv : tv > cMv ? cMv : tv);
  PX = cP[0]; PY = cP[1]; PZ = cP[2];
  cIn = !BPN[cBi] || inPlanes(cBi, PX, PY, PZ, 0.15);      // a slope's face: only where the planes leave some of it
}
// a slope plane's chart (j: the plane's number)
function openPlane(j) {
  const n = NB6 + j, o = j * 4, a = PA[j];
  let bi = 0; while (!(j >= BP0[bi] && j < BP0[bi] + BPN[bi])) bi++;
  cPl = j; cA = a; cBi = bi;
  for (let k = 0; k < 3; k++) { cC[k] = (BX[bi * 6 + k] + BX[bi * 6 + k + 3]) / 2; cH[k] = (BX[bi * 6 + k + 3] - BX[bi * 6 + k]) / 2; }
  cUa = (a + 1) % 3; cVa = (a + 2) % 3; cOff = OFF[n]; cNu = NU[n]; cNv = NV[n];
  cMu = cH[cUa] > 0.15 ? 1 - 0.15 / cH[cUa] : 0; cMv = cH[cVa] > 0.15 ? 1 - 0.15 / cH[cVa] : 0;
  NX = PL[o]; NY = PL[o + 1]; NZ = PL[o + 2];
  const hx = Math.abs(NX) < 0.9 ? 1 : 0, hy = 1 - hx;                     // two directions along the plane, square to each other
  UX = NY * 0 - NZ * hy; UY = NZ * hx - NX * 0; UZ = NX * hy - NY * hx; const ul = Math.hypot(UX, UY, UZ); UX /= ul; UY /= ul; UZ /= ul;
  VX = NY * UZ - NZ * UY; VY = NZ * UX - NX * UZ; VZ = NX * UY - NY * UX;
}
// the lumel on box bi where a ray travelling along `axis` (dir: its sign that way) hit it at (hx, hy, hz); -1 on a small box (no charts)
function lumelAt(bi, axis, dir, hx, hy, hz) {
  if (axis >= 3) {                       // on a slope's plane
    const j = axis - 3, n = NB6 + j, a = PA[j], ua = (a + 1) % 3, va = (a + 2) % 3, o = bi * 6, nu = NU[n], nv = NV[n], h = [hx, hy, hz];
    const eu = BX[o + ua + 3] - BX[o + ua], ev = BX[o + va + 3] - BX[o + va];
    const iu = eu > 0 ? Math.round((h[ua] - BX[o + ua]) / eu * (nu - 1)) : 0, iv = ev > 0 ? Math.round((h[va] - BX[o + va]) / ev * (nv - 1)) : 0;
    return OFF[n] + (iv < 0 ? 0 : iv > nv - 1 ? nv - 1 : iv) * nu + (iu < 0 ? 0 : iu > nu - 1 ? nu - 1 : iu);
  }
  const n = bi * 6 + (axis === 2 ? (dir > 0 ? 4 : 5) : axis * 2 + (dir > 0 ? 1 : 0)), o = bi * 6, ua = (axis + 1) % 3, va = (axis + 2) % 3, nu = NU[n], nv = NV[n];
  if (!nu) return -1;
  const hu = (BX[o + ua + 3] - BX[o + ua]) / 2, hv = (BX[o + va + 3] - BX[o + va]) / 2;
  const cu = hu > 0 ? ((ua === 0 ? hx : ua === 1 ? hy : hz) - BX[o + ua] - hu) * SG[ua] / hu : 0, cv = hv > 0 ? ((va === 0 ? hx : va === 1 ? hy : hz) - BX[o + va] - hv) * SG[va] / hv : 0;
  const iu = Math.round((cu + 1) / 2 * (nu - 1)), iv = Math.round((cv + 1) / 2 * (nv - 1));
  return OFF[n] + (iv < 0 ? 0 : iv > nv - 1 ? nv - 1 : iv) * nu + (iu < 0 ? 0 : iu > nu - 1 ? nu - 1 : iu);
}

// ================= a worker: one pass over the lumels, in chunks handed out by a shared counter =================
// Every lumel draws its random numbers from its own seed, so the answer does not depend on which thread did it, or when.
let LIGHTS, SKY, G, DIRECT, LIT, WAY = null, nSky = 0, seed = 0;
// the turn of a bounce ray about its surface: 2048 of them from a table. Half a step off the axes, so that no ray runs exactly along the crack between two boxes
const TURN = 2048, COS = Float64Array.from({ length: TURN }, (_, i) => Math.cos((i + 0.5) * 2 * Math.PI / TURN)), SIN = COS.map((_, i) => Math.sin((i + 0.5) * 2 * Math.PI / TURN));
function rnd() { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
// Does a ray from the lumel leave through one of these windows? Six numbers a window: the axis it is thin along, where on that axis, then its two ranges on the other axes.
// near: how close to the window's wall the lumel may be. clear: how far the ray is known to be free, or -1: test it.
const cD = [0, 0, 0];
function outWindow(wins, dx, dy, dz, near, clear) {
  cD[0] = dx; cD[1] = dy; cD[2] = dz;
  for (let o = 0; o < wins.length; o += 6) {
    const a = wins[o], da = cD[a], gap = wins[o + 1] - cP[a];
    if (da * gap <= 0) continue;                                         // not heading for its wall
    const ad = Math.abs(da), ag = Math.abs(gap);
    if (ad < 1e-6 || ag <= near || (clear >= 0 && ag - 0.05 > clear * ad)) continue;
    const t = (ag - 0.05) / ad, b = a === 2 ? 0 : a + 1, c = a === 0 ? 2 : a - 1, pb = cP[b] + cD[b] * t, pc = cP[c] + cD[c] * t;      // where it gets there, stopping just short of the wall
    if (pb < wins[o + 2] || pb > wins[o + 3] || pc < wins[o + 4] || pc > wins[o + 5]) continue;
    if (clear >= 0 || !cast(PX, PY, PZ, dx, dy, dz, t, true)) return true;
  }
  return false;
}
// --fine: WAY holds four numbers a lumel: the light's strength along x, y and z, and in all. A ray's strength is what it lights the
// surface with over how squarely it comes in (never under a tenth, or a ray along the surface would drown the rest).
const gray = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
// pass 0: light straight from the lamps and the sun
function directAt(k) {
  let r = 0, g = 0, b = 0, X = 0, Y = 0, Z = 0, W = 0;
  for (let li = 0; li < LIGHTS.length; li++) {
    const t = LIGHTS[li]; let sum = 0, e = 0, x = 0, y = 0, z = 0, w = 0, per = 0;
    const took = (dx, dy, dz, ndl, v) => { sum += v; if (WAY) { v /= Math.max(ndl, 0.1); x += v * dx; y += v * dy; z += v * dz; w += v; } };
    if (t.type === 0) {                    // area
      const S = WAY ? 8 : 4;
      for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) {
        const dx = t.x0 + (i + rnd()) / S * (t.x1 - t.x0) - PX, dy = t.y - PY, dz = t.z0 + (j + rnd()) / S * (t.z1 - t.z0) - PZ, d = Math.sqrt(dx * dx + dy * dy + dz * dz), ndl = (NX * dx + NY * dy + NZ * dz) / d, cl = dy / d;
        if (ndl > 0 && cl > 0 && !cast(PX, PY, PZ, dx / d, dy / d, dz / d, d, true)) took(dx / d, dy / d, dz / d, ndl, ndl * cl / (d * d));
      }
      e = t.power * sum / (S * S); per = t.power / (S * S);
    } else if (t.type === 1) {             // point
      const S = t.r > 2 ? (WAY ? 8 : 4) : t.r > 0 ? (WAY ? 6 : 2) : 1;
      for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) {
        const dx = t.x + ((i + rnd()) / S - 0.5) * 2 * t.r - PX, dy = t.y - PY, dz = t.z + ((j + rnd()) / S - 0.5) * 2 * t.r - PZ, d = Math.sqrt(dx * dx + dy * dy + dz * dz), ndl = (NX * dx + NY * dy + NZ * dz) / d;
        if (ndl > 0 && !cast(PX, PY, PZ, dx / d, dy / d, dz / d, d, true)) took(dx / d, dy / d, dz / d, ndl, ndl / (d * d + 60));
      }
      e = t.power * sum / (S * S); per = t.power / (S * S);
    } else {                               // sun: six rays (24) a little apart, for a soft shadow edge
      const S = WAY ? 6 : 3, T = WAY ? 4 : 2;
      for (let i = 0; i < S * T; i++) {
        let dx = ((i % S + rnd()) / S - 0.5) * 0.03 - t.dx, dy = (((i / S | 0) + rnd()) / T - 0.5) * 0.03 - t.dy, dz = (rnd() - 0.5) * 0.03 - t.dz; const dl = Math.sqrt(dx * dx + dy * dy + dz * dz); dx /= dl; dy /= dl; dz /= dl;
        const ndl = NX * dx + NY * dy + NZ * dz;
        if (ndl > 0 && (t.wins ? outWindow(t.wins, dx, dy, dz, 0.2, -1) : !cast(PX, PY, PZ, dx, dy, dz, Infinity, true))) took(dx, dy, dz, ndl, ndl);
      }
      e = sum / (S * T); per = 1 / (S * T);
    }
    if (e > 0) { LIT[li]++; r += t.cr * e; g += t.cg * e; b += t.cb * e; per *= gray(t.cr, t.cg, t.cb); X += x * per; Y += y * per; Z += z * per; W += w * per; }
  }
  if (WAY) { WAY[k * 4] = X; WAY[k * 4 + 1] = Y; WAY[k * 4 + 2] = Z; WAY[k * 4 + 3] = W; }
  DIRECT[k * 3] = r; DIRECT[k * 3 + 1] = g; DIRECT[k * 3 + 2] = b;
}
// passes 1 and 2: light bounced off other surfaces; on the first of them also the sky through the windows and the glow of hot things
function gatherAt(k, src, out, first) {
  let r = 0, g = 0, b = 0, X = 0, Y = 0, Z = 0, W = 0;
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
    const u1 = (i + rnd()) / G, ph = ((j + rnd()) / G * TURN) | 0, rr = Math.sqrt(u1), lz = Math.sqrt(1 - u1), lx = rr * COS[ph], ly = rr * SIN[ph];
    const dx = NX * lz + UX * lx + VX * ly, dy = NY * lz + UY * lx + VY * ly, dz = NZ * lz + UZ * lx + VZ * ly;
    const hit = cast(PX, PY, PZ, dx, dy, dz, Infinity, false), t = hitT, ax = hitAxis, bi = hit ? SBOX[hitK] : -1, r0 = r, g0 = g, b0 = b;
    if (first && SKY && (SKY.wins ? outWindow(SKY.wins, dx, dy, dz, 0.05, t) : !hit)) { r += SKY.cr; g += SKY.cg; b += SKY.cb; nSky++; }
    else if (!hit) continue;
    else if (first && HOT[bi]) { r += 3; g += 0.9; b += 0.25; }
    else {
      const q = lumelAt(bi, ax, ax === 0 ? dx : ax === 1 ? dy : dz, PX + dx * t, PY + dy * t, PZ + dz * t), m = (q < 0 ? k : q) * 3;      // a small box: lit about as this lumel is
      r += src[m] * ALB[bi * 3]; g += src[m + 1] * ALB[bi * 3 + 1]; b += src[m + 2] * ALB[bi * 3 + 2];
    }
    if (WAY) { const w = gray(r - r0, g - g0, b - b0) / Math.max(lz, 0.1); X += w * dx; Y += w * dy; Z += w * dz; W += w; }
  }
  if (WAY) { const n = G * G; WAY[k * 4] += X / n; WAY[k * 4 + 1] += Y / n; WAY[k * 4 + 2] += Z / n; WAY[k * 4 + 3] += W / n; }
  out[k * 3] = r / (G * G); out[k * 3 + 1] = g / (G * G); out[k * 3 + 2] = b / (G * G);
}
function work() {
  const d = workerData, N = d.valid.length, NC = d.nu.length;
  useScene(d); LIGHTS = d.lights; SKY = d.sky; G = d.G; DIRECT = d.direct; WAY = d.way; LIT = new Float64Array(LIGHTS.length);
  parentPort.on('message', pass => {
    const src = pass === 2 ? d.b1 : d.direct, out = pass === 2 ? d.b2 : d.b1;
    LIT.fill(0); nSky = 0; nRays = 0;
    for (;;) {
      let k = Atomics.add(d.next, 0, 1) * CHUNK; if (k >= N) break;
      const k1 = Math.min(N, k + CHUNK);
      let n = 0, hi = NC; while (hi - n > 1) { const m = (n + hi) >> 1; if (OFF[m] <= k) n = m; else hi = m; }      // the face lumel k is on
      for (; k < k1; n++) {
        openChart(n);
        for (const end = Math.min(k1, OFF[n + 1]); k < end; k++) if (VALID[k]) {
          lumelPos(k - cOff);
          seed = Math.imul(k + 1, 0x9E3779B1) ^ Math.imul(pass + 1, 0x85EBCA6B); seed = Math.imul(seed ^ (seed >>> 15), 0x2C1B3C6D); seed ^= seed >>> 13;
          if (pass) gatherAt(k, src, out, pass === 1); else directAt(k);
        }
      }
    }
    parentPort.postMessage({ rays: nRays, lit: LIT, sky: nSky });
  });
}

// ================= the main thread =================
// A 64 x 64 tile of thresholds between 0 and 1, laid out so that neighbours differ as much as they can ("blue noise", made by
// void and cluster). 8 bits cannot hold a slow gradient in a dark room: rounded off, it shows as contour lines. Adding a lumel's
// threshold before rounding down turns the lines into a fine, even grain. A value that is exactly on a step stays there.
function blueNoise(n) {
  const N = n * n, on = new Uint8Array(N), e = new Float64Array(N), th = new Float64Array(N), R = 4, K = [];
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) K.push(Math.round(1e6 * Math.exp(-(dx * dx + dy * dy) / 4.5)));      // whole numbers: the same tile on every machine
  const set = (p, s) => {                // put a point at p (s = 1) or take it away (-1); e: how crowded each place is
    let q = 0; on[p] = s > 0 ? 1 : 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) e[((((p / n) | 0) + dy + n) % n) * n + (p % n + dx + n) % n] += s * K[q++];
  };
  const most = want => { let b = -1; for (let i = 0; i < N; i++) if (on[i] === want && (b < 0 || (want ? e[i] > e[b] : e[i] < e[b]))) b = i; return b; };      // the most crowded point (1) or the emptiest gap (0)
  seed = 1; for (let i = 0; i < N / 10;) { const p = (rnd() * N) | 0; if (!on[p]) { set(p, 1); i++; } }      // a tenth of the places, at random...
  for (;;) { const c = most(1); set(c, -1); const v = most(0); set(v, 1); if (v === c) break; }                // ...moved about until they are spread evenly
  const first = on.slice(), e0 = e.slice(); let r = first.reduce((a, b) => a + b, 0);
  for (let i = r - 1; i >= 0; i--) { const c = most(1); set(c, -1); th[c] = (i + 0.5) / N; }                   // number them, the most crowded last
  on.set(first); e.set(e0);
  for (; r < N; r++) { const v = most(0); set(v, 1); th[v] = (r + 0.5) / N; }                                 // then every other place, the emptiest first
  return th;
}
// a PNG of size x size: px holds its rows, each three bytes a pixel after one that says how the row is written (0: as it is)
function pngOf(px, size) {
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(px, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// the same rows written as differences from the pixel to the left, above, or both, whichever leaves the smallest numbers: a slow gradient packs smaller
function filtered(px, size) {
  const row = size * 3 + 1, out = Buffer.alloc(px.length), t = Buffer.alloc(row);
  for (let y = 0; y < size; y++) {
    let best = Infinity;
    for (let f = 0; f < 5; f++) {
      let sum = 0; t[0] = f;
      for (let i = 1; i < row; i++) {
        const o = y * row + i, a = i > 3 ? px[o - 3] : 0, b = y ? px[o - row] : 0, c = i > 3 && y ? px[o - row - 3] : 0, q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c);
        const v = px[o] - (f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : pa <= pb && pa <= pc ? a : pb <= pc ? b : c) & 255;
        t[i] = v; sum += v < 128 ? v : 256 - v;
      }
      if (sum < best) { best = sum; t.copy(out, y * row); }
    }
  }
  return out;
}

// ---- --fine: as few lumels for a chart as show the same light ----
// A chart (w x h lumels, each C numbers in val; ok: 1 where somebody can see) on fewer lumels, cu x cv steps: what they would be, and
// how far off the chart drawn from them is, at worst and as a rule, for the first three numbers (the light: the darker the stricter) and the rest (its way).
function onto(val, C, ok, back, w, h, cu, cv) {
  const W = cu + 1, H = cv + 1, node = new Float32Array(W * H * C), got = new Float32Array(w * h * C), wt = new Float32Array(W * H), add = new Float32Array(W * H * C);
  const along = (n, c) => Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) * c : 0, a = Math.min(c - 1, Math.floor(t)); return [a, t - a]; }), U = along(w, cu), V = along(h, cv);
  const each = fn => { for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) if (ok[k]) { const u = U[x], v = V[y], n = v[0] * W + u[0]; fn(k, n, (1 - u[1]) * (1 - v[1]), n + 1, u[1] * (1 - v[1]), n + W, (1 - u[1]) * v[1], n + W + 1, u[1] * v[1]); } };
  each((k, a, p, b, q, c, r, d, s) => { wt[a] += p; wt[b] += q; wt[c] += r; wt[d] += s; });
  for (let round = 0; round < 3; round++) {      // spread what is still missing over the lumels it is drawn from, and look again
    add.fill(0);
    each((k, a, p, b, q, c, r, d, s) => { for (let i = 0; i < C; i++) { const v = val[k * C + i] - got[k * C + i]; add[a * C + i] += v * p; add[b * C + i] += v * q; add[c * C + i] += v * r; add[d * C + i] += v * s; } });
    for (let n = 0; n < W * H; n++) for (let i = 0; i < C; i++) if (wt[n] > 1e-4) node[n * C + i] = Math.max(0, Math.min(255, node[n * C + i] + add[n * C + i] / wt[n]));
    each((k, a, p, b, q, c, r, d, s) => { for (let i = 0; i < C; i++) got[k * C + i] = node[a * C + i] * p + node[b * C + i] * q + node[c * C + i] * r + node[d * C + i] * s; });
  }
  for (let n = 0; n < W * H; n++) if (wt[n] <= 1e-4) { const k = Math.round((n / W | 0) / cv * (h - 1)) * w + Math.round((n % W) / cu * (w - 1)); for (let i = 0; i < C; i++) node[n * C + i] = back[k * C + i]; }
  let m0 = 0, m1 = 0, s0 = 0, s1 = 0, cnt = 0;
  each(k => { cnt++; for (let i = 0; i < C; i++) { let e = Math.abs(val[k * C + i] - got[k * C + i]); if (i < 3) { e *= 130 / (val[k * C + i] + 30); s0 += e * e; if (e > m0) m0 = e; } else { s1 += e * e; if (e > m1) m1 = e; } } });
  return { w: W, h: H, node, good: m0 <= 5 && s0 <= 0.8 * cnt * 3 && m1 <= 28 && s1 <= 36 * cnt * 3 };
}
const STEPS = [1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32, 64];
function reduce(val, C, ok, back, w, h) {
  const at = (i, n) => Math.max(1, Math.ceil((n - 1) / STEPS[i])), run = (i, j) => onto(val, C, ok, back, w, h, at(i, w), at(j, h));
  const far = f => { let i = 0; while (i + 1 < STEPS.length && f(i + 1).good) i++; return i; };      // the longest step that is still good enough along one side, then both together
  let i = far(q => run(q, 0)), j = far(q => run(0, q)), k;
  while (!(k = run(i, j)).good && i + j > 0) if (i >= j) i--; else j--;
  return k;
}

async function main() {
  const t0 = Date.now(), secs = t => ((Date.now() - t) / 1000).toFixed(1) + ' s';
  const args = process.argv.slice(2), plain = args.filter(a => !a.startsWith('--')), flags = args.filter(a => a.startsWith('--'));
  const bad = flags.find(f => f !== '--quick' && f !== '--fine' && f !== '--check' && !/^--threads=[1-9]\d*$/.test(f)), QUICK = flags.includes('--quick'), FINE = flags.includes('--fine');
  if (flags.includes('--check') && !FINE) fail('--check goes with --fine');
  if (bad || !plain.length) fail((bad ? 'unknown switch ' + bad + '\n' : '') + 'usage: node bake.js <level name or file> [lumel size] [bounce rays] [--quick] [--fine [--check]] [--threads=N]');
  const threads = Number((flags.find(f => f.startsWith('--threads=')) || '').slice(10)) || os.availableParallelism();

  // ---- the level: run its file (and its parts) the way the page would ----
  const isFile = /[\\/]|\.js$/.test(plain[0]);
  let file = isFile ? path.resolve(plain[0]) : path.join(__dirname, 'levels', plain[0] + '.js');
  if (isFile && !fs.existsSync(file)) file = path.resolve(__dirname, plain[0]);
  if (!fs.existsSync(file)) fail('there is no level file ' + file);
  const name = path.basename(file, '.js'), dir = path.dirname(file), inLevels = path.basename(dir) === 'levels', rel = f => path.relative(inLevels ? path.dirname(dir) : dir, f);
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  const run = f => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
  const kit = path.join(__dirname, 'js/meshkit.js');          // levels may build their props with it
  if (fs.existsSync(kit)) try { run(kit); } catch (e) { console.warn('js/meshkit.js did not load (' + e.message + '): carrying on without it'); }
  const level = () => (ctx.LEVELS || {})[name] || fail(`${rel(file)} did not make LEVELS.${name}`);
  run(file);
  for (const part of level().parts || []) { const f = path.join(dir, part + '.js'); if (!fs.existsSync(f)) fail(`${name}: its part ${rel(f)} is missing`); run(f); }
  const L = level(), boxes = L.boxes, bake = L.bake || {};
  if (!Array.isArray(boxes) || !boxes.length) fail(`${name} has no boxes`);
  const LM = Number(plain[1]) || (FINE ? bake.fine || (bake.lm || 4) / 3 : bake.lm || 4) * (QUICK ? 2 : 1), RAYS = Number(plain[2]) || (bake.rays || 32) * (FINE ? 4 : 1) / (QUICK ? 2 : 1), GR = Math.max(2, Math.round(Math.sqrt(RAYS)));
  if (!(LM >= 0.05)) fail('the lumel size must be 0.05 or more');
  // the light every surface gets anyway, moved to the nearest step of the 8 bits it is stored in, so that an unlit wall comes out perfectly even
  const AMB = 4 * (Math.round(Math.sqrt((bake.ambient === undefined ? 0.012 : bake.ambient) / 4) * 255) / 255) ** 2;

  // ---- boxes and solids as flat arrays ----
  // the slopes' planes, in the order of the boxes (the game numbers them the same way: js/core.js, box.pj)
  const planeList = [], bp0 = shared(Int32Array, boxes.length), bpn = shared(Uint8Array, boxes.length);
  boxes.forEach((b, i) => {
    bp0[i] = planeList.length;
    if (b.planes === undefined) return;
    if (!Array.isArray(b.planes) || b.planes.length > 8) fail(`box ${i}: planes must be a list of at most 8 [nx, ny, nz, d]`);
    for (const q of b.planes) {
      if (!q || q.length !== 4 || !Array.prototype.every.call(q, Number.isFinite) || Math.abs(Math.hypot(q[0], q[1], q[2]) - 1) > 1e-3) fail(`box ${i}: a plane must be [nx, ny, nz, d] with n one long: ${JSON.stringify(q)}`);
      planeList.push(q);
    }
    bpn[i] = b.planes.length;
  });
  const NP = planeList.length, pl = shared(Float64Array, Math.max(1, NP * 4)), pa = shared(Uint8Array, Math.max(1, NP));
  planeList.forEach((q, j) => { pl.set(q, j * 4); const m = q.map(Math.abs); pa[j] = m[0] >= m[1] && m[0] >= m[2] ? 0 : m[1] >= m[2] ? 1 : 2; });
  const NB = boxes.length, NC = NB * 6 + NP, bx = shared(Float64Array, NB * 6), alb = shared(Float64Array, NB * 3), hot = shared(Uint8Array, NB), solid = [];
  boxes.forEach((b, i) => {
    const v = [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1];
    if (!v.every(Number.isFinite) || v[3] < v[0] || v[4] < v[1] || v[5] < v[2] || !b.color || ![0, 1, 2].every(c => Number.isFinite(b.color[c]))) fail(`box ${i} is not right: ${JSON.stringify(b)}`);
    bx.set(v, i * 6); for (let c = 0; c < 3; c++) alb[i * 3 + c] = Math.min(0.9, b.color[c]) * 0.85;
    hot[i] = b.mat === 'H' ? 1 : 0; if (b.mat !== 'D') solid.push(i);
  });
  const NS = solid.length, sb = shared(Float64Array, NS * 6), sbox = shared(Int32Array, NS);
  solid.forEach((bi, k) => { sbox[k] = bi; sb.set(bx.subarray(bi * 6, bi * 6 + 6), k * 6); });
  // the small boxes: no charts (bake.small)
  const SM = bake.small === undefined ? SMALL : bake.small;
  if (!(SM >= 0)) fail('bake.small must be a number of cm, 0 or more');
  const small = new Uint8Array(NB); let nSmall = 0;
  boxes.forEach((b, i) => { if (!b.planes && Math.max(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0) <= SM) { small[i] = 1; nSmall++; } });

  // ---- lights, checked and made plain ----
  const num = (o, keys, what) => { for (const k of keys) if (!Number.isFinite(o[k])) fail(`${what}: ${k} is missing or not a number`); };
  const vec = (v, what) => { if (!v || ![0, 1, 2].every(c => Number.isFinite(v[c]))) fail(`${what} is missing or not three numbers`); return v; };
  const wins = (o, what) => {
    const ws = o.windows || (o.window ? [o.window] : null);
    return ws && Float64Array.from(ws.flatMap(w => {
      if (w.length === 4) w = [w[0], w[1], 0, w[2], w[3], 0];
      if (w.length !== 6 || !Array.prototype.every.call(w, Number.isFinite)) fail(`${what}: a window must be [x0,y0,z0, x1,y1,z1] or [x0,y0, x1,y1]`);
      const ext = [0, 1, 2].map(a => Math.abs(w[a + 3] - w[a])), a = ext.indexOf(Math.min(...ext)), b = (a + 1) % 3, c = (a + 2) % 3;
      return [a, (w[a] + w[a + 3]) / 2, Math.min(w[b], w[b + 3]), Math.max(w[b], w[b + 3]), Math.min(w[c], w[c + 3]), Math.max(w[c], w[c + 3])];
    }));
  };
  const lights = (L.lights || []).map((t, i) => {
    const what = `light ${i} (${t.type})`, type = ['area', 'point', 'sun'].indexOf(t.type), c = vec(t.color, what + ': color');
    const o = { type, cr: c[0], cg: c[1], cb: c[2], power: 0, x: 0, y: 0, z: 0, r: 0, x0: 0, x1: 0, z0: 0, z1: 0, dx: 0, dy: 0, dz: 0, wins: null };
    if (type === 0) { num(t, ['x0', 'x1', 'z0', 'z1', 'y', 'power'], what); Object.assign(o, { x0: t.x0, x1: t.x1, z0: t.z0, z1: t.z1, y: t.y, power: t.power }); }
    else if (type === 1) { num(t, ['x', 'y', 'z', 'power'], what); Object.assign(o, { x: t.x, y: t.y, z: t.z, power: t.power, r: t.r === undefined ? 1.5 : t.r }); num(o, ['r'], what); }
    else if (type === 2) { const d = vec(t.dir, what + ': dir'), dl = Math.hypot(d[0], d[1], d[2]) || fail(what + ': dir is zero'); Object.assign(o, { dx: d[0] / dl, dy: d[1] / dl, dz: d[2] / dl, wins: wins(t, what) }); }
    else fail(`${what}: the types are area, point and sun`);
    return o;
  });
  const sky = L.skylight ? { cr: vec(L.skylight.color, 'skylight: color')[0], cg: L.skylight.color[1], cb: L.skylight.color[2], wins: wins(L.skylight, 'skylight') } : null;
  const rooms = L.rooms && L.rooms.length ? L.rooms.map((r, i) => (r.length === 6 && Array.prototype.every.call(r, Number.isFinite)) ? r : fail(`room ${i} must be [x0,y0,z0, x1,y1,z1]`)) : null;

  // ---- the grid for the rays: cubes over everything, each with the list of solids that reach into it ----
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < NB * 6; i++) { const a = i % 3; if (bx[i] < lo[a]) lo[a] = bx[i]; if (bx[i] > hi[a]) hi[a] = bx[i]; }
  for (let a = 0; a < 3; a++) { lo[a] -= 1; hi[a] += 1; }
  const cs = Math.max(2, Math.cbrt((hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]) / (8 * Math.max(NS, 1))));      // about 8 cells for every solid: timed, the best lies near there and is flat
  const gn = [0, 1, 2].map(a => Math.max(1, Math.ceil((hi[a] - lo[a]) / cs))), cell = shared(Int32Array, gn[0] * gn[1] * gn[2] + 1);
  const cells = (k, fn) => {
    const r = [0, 1, 2].map(a => [Math.min(gn[a] - 1, Math.floor((sb[k * 6 + a] - lo[a]) * (1 / cs))), Math.min(gn[a] - 1, Math.floor((sb[k * 6 + a + 3] - lo[a]) * (1 / cs)))]);
    for (let iz = r[2][0]; iz <= r[2][1]; iz++) for (let iy = r[1][0]; iy <= r[1][1]; iy++) for (let ix = r[0][0]; ix <= r[0][1]; ix++) fn(ix + gn[0] * (iy + gn[1] * iz));
  };
  for (let k = 0; k < NS; k++) cells(k, c => { cell[c + 1]++; });
  for (let c = 0; c < cell.length - 1; c++) cell[c + 1] += cell[c];
  const item = shared(Int32Array, Math.max(1, cell[cell.length - 1])), at = cell.slice();
  for (let k = 0; k < NS; k++) cells(k, c => { item[at[c]++] = k; });

  // ---- one chart per box face; the atlas grows by itself until they fit ----
  const planeBox = Array.from({ length: NP }, (_, j) => { let i = 0; while (!(j >= bp0[i] && j < bp0[i] + bpn[i])) i++; return i; });
  const nu = shared(Int32Array, NC), nv = shared(Int32Array, NC), off = shared(Int32Array, NC + 1), AX = new Int32Array(NC), AY = new Int32Array(NC), order = Array.from(nu, (_, n) => n);
  const pack = size => {                    // rows of charts, tallest first
    let x = 0, y = 0, rowH = 0;
    for (const n of order) {
      if (nu[n] > size) return false;
      if (x + nu[n] > size) { x = 0; y += rowH; rowH = 0; }
      if (y + nv[n] > size) return false;
      AX[n] = x; AY[n] = y; x += nu[n]; if (nv[n] > rowH) rowH = nv[n];
    }
    return true;
  };
  const fit = lm => {                       // lay the charts out at this lumel size: [how many lumels, atlas size (over 4096: they do not fit)]
    let total = 0, size = 64;
    for (let n = 0; n < NC; n++) {
      if (blind && blind[n]) { nu[n] = nv[n] = 2; total += 4; continue; }
      const o = n < NB * 6 ? ((n / 6) | 0) * 6 : planeBox[n - NB * 6] * 6, i = n < NB * 6 ? (n % 6) >> 1 : pa[n - NB * 6], ua = (i + 1) % 3, va = (i + 2) % 3;
      if (n < NB * 6 && small[o / 6]) { nu[n] = nv[n] = 0; continue; }
      nu[n] = Math.max(2, Math.ceil((bx[o + ua + 3] - bx[o + ua]) / lm) + 1); nv[n] = Math.max(2, Math.ceil((bx[o + va + 3] - bx[o + va]) / lm) + 1); total += nu[n] * nv[n];
    }
    order.sort((a, b) => nv[b] - nv[a] || a - b);
    while (size * size < total) size *= 2;
    while (size <= 4096 && !pack(size)) size *= 2;
    return [total, size];
  };
  const fineOut = inLevels ? path.join(dir, '..', 'lightmaps', name + '-fine.js') : path.join(dir, name + '.fine.js');
  const of = FINE ? crypto.createHash('sha1').update(JSON.stringify([bx, alb, hot, sbox, pl, bpn].map(a => Array.from(a)).concat([lights, sky, rooms, LM, GR, AMB, SM].map(v => v === null ? 0 : v && v.wins ? { ...v, wins: Array.from(v.wins) } : v)))).digest('hex').slice(0, 12) : '';
  if (flags.includes('--check')) {
    const now = fs.existsSync(fineOut) && fs.readFileSync(fineOut, 'utf8').includes(`{ of: "${of}",`);
    console.log(`${name}: ${rel(fineOut)} is ${now ? 'up to date' : `not of the level as it is now: run  node bake.js ${plain[0]} --fine`}`); process.exit(now ? 0 : 1);
  }
  // --fine: a face nobody can see any of gets the least chart there is (half of a level's lumels are inside its walls)
  let blind = null, fineSize = 0;
  const seen = () => { if (cIn && !inSolid(PX, PY, PZ)) { if (!rooms) return true; for (const r of rooms) if (PX >= r[0] && PX <= r[3] && PY >= r[1] && PY <= r[4] && PZ >= r[2] && PZ <= r[5]) return true; } return false; };
  const geometry = { sb, sbox, bx, alb, hot, grid: [lo[0], lo[1], lo[2], cs, gn[0], gn[1], gn[2]], tight: !!bake.tight || FINE, cell, item, off, nu, nv, valid: null, pl, pa, bp0, bpn };
  if (FINE) {
    fit(LM); useScene(geometry); const none = new Uint8Array(NC);
    for (let n = 0; n < NC; n++) if (nu[n]) { openChart(n); let q = cNu * cNv - 1; while (q >= 0 && (lumelPos(q), !seen())) q--; none[n] = q < 0 ? 1 : 0; }
    blind = none;
  }
  let [N, SIZE] = fit(LM), hint = '';
  const coarser = size => { let t = LM; do t = Math.ceil(t * 10.5) / 10; while (t < 1e6 && fit(t)[1] > size); return t < 1e6 ? t : 0; };      // the next lumel size, in steps of 5%, that fits this atlas (0: none does)
  if (SIZE > 4096 && !FINE) {
    const t = coarser(4096);
    fail(`${name}: ${N} lumels at lumel size ${LM} do not fit a 4096 x 4096 atlas. ` + (t ? `Lumel size ${t} would:  node bake.js ${plain[0]} ${t}` : 'No lumel size would: there are too many boxes.'));
  }
  if (SIZE > 64 && N < 0.3 * SIZE * SIZE && !FINE) { const t = coarser(SIZE / 2); if (t) hint = ` (lumel size ${t} would fit ${SIZE / 2}x${SIZE / 2})`; [N, SIZE] = fit(LM); }
  for (let n = 0; n < NC; n++) off[n + 1] = off[n] + nu[n] * nv[n];

  const scene = { ...geometry, valid: shared(Uint8Array, N), way: FINE ? shared(Float32Array, N * 4) : null,
    direct: shared(Float32Array, N * 3), b1: shared(Float32Array, N * 3), b2: shared(Float32Array, N * 3), next: shared(Int32Array, 1), lights, sky, G: GR };
  useScene(scene);
  const workers = Array.from({ length: Math.min(threads, Math.ceil(N / CHUNK)) }, () => { const w = new Worker(__filename, { workerData: scene }); w.on('error', e => fail(e.stack || e)); return w; });

  // ---- which lumels anybody can see: inside a room (if the level lists its rooms) and not inside a solid ----
  let nValid = 0;
  for (let n = 0; n < NC; n++) {
    openChart(n);
    for (let q = 0, e = cNu * cNv; q < e; q++) {
      lumelPos(q); if (seen()) { VALID[cOff + q] = 1; nValid++; }
    }
  }
  console.log(`${name}: ${NB} boxes (${NS} solid${NP ? ', ' + NP + ' slope planes' : ''}; ${nSmall} small, ${SM} cm or less, with no charts), ${NC} faces, ${N} lumels (${nValid} can be seen), lumel ${+LM.toFixed(2)}, ${GR * GR} rays${scene.tight ? ', tight' : ''}${QUICK ? ', quick' : ''}${FINE ? ', fine' : ''}`);
  console.log(`${FINE ? '' : `atlas ${SIZE}x${SIZE}, ${Math.round(100 * N / (SIZE * SIZE))}% full${hint}; `}grid ${gn.join('x')} cells of ${+cs.toFixed(1)}, ${(item.length / Math.max(NS, 1)).toFixed(1)} cells a solid; ${workers.length} threads; ready in ${secs(t0)}`);

  // ---- the passes ----
  const lit = new Float64Array(lights.length); let skyRays = 0;
  const pass = (n, label) => new Promise(done => {
    const t = Date.now(), tick = setInterval(() => console.log(`  ${label}: ${Math.min(99, Math.round(100 * Atomics.load(scene.next, 0) * CHUNK / N))}%`), 5000);
    let left = workers.length, rays = 0;
    Atomics.store(scene.next, 0, 0);
    for (const w of workers) {
      w.once('message', m => {
        rays += m.rays; skyRays += m.sky; m.lit.forEach((v, i) => { lit[i] += v; });
        if (--left) return;
        clearInterval(tick); console.log(`${label}: ${secs(t)}, ${(rays / 1e6).toFixed(1)} million rays`); done();
      });
      w.postMessage(n);
    }
  });
  await pass(0, 'direct light');
  lights.forEach((t, i) => { if (!lit[i]) console.warn(`  light ${i} (${L.lights[i].type}) reaches nothing: ${t.type < 2 ? 'is it inside a box?' : t.wins ? 'is its window in the wrong place, or dir the wrong way round?' : 'is there a hole for it to shine through?'}`); });
  await pass(1, 'first bounce');
  if (sky && !skyRays) console.warn('  the skylight reaches nothing: is its window in the wrong place?');
  if (!QUICK) await pass(2, 'second bounce');
  for (const w of workers) w.terminate();

  if (FINE) return writeFine();

  // ---- smooth the bounced light a little inside each chart (takes the speckle out), then add everything up ----
  const { direct, b1, b2 } = scene, tot = new Float32Array(N * 3).fill(AMB);
  for (let n = 0; n < NC; n++) for (let iv = 0, w = nu[n], h = nv[n]; iv < h; iv++) for (let iu = 0; iu < w; iu++) {
    const k = off[n] + iv * w + iu; if (!VALID[k]) continue;
    let r = 0, g = 0, b = 0, ws = 0;
    for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
      const u = iu + du, v = iv + dv; if (u < 0 || v < 0 || u >= w || v >= h) continue;
      const m = (off[n] + v * w + u) * 3; if (!VALID[m / 3]) continue;
      const ww = du === 0 && dv === 0 ? 2 : 1; r += (b1[m] + b2[m]) * ww; g += (b1[m + 1] + b2[m + 1]) * ww; b += (b1[m + 2] + b2[m + 2]) * ww; ws += ww;
    }
    tot[k * 3] += direct[k * 3] + r / ws; tot[k * 3 + 1] += direct[k * 3 + 1] + g / ws; tot[k * 3 + 2] += direct[k * 3 + 2] + b / ws;
  }
  borrow(tot, 3, 4);
  // lumels nobody can see borrow from their neighbours, so no dark fringe leaks in at the edges
  function borrow(tot, C, rounds) { for (let round = 0; round < rounds; round++) {
    const gk = [], gv = [];
    for (let n = 0; n < NC; n++) for (let iv = 0, w = nu[n], h = nv[n]; iv < h; iv++) for (let iu = 0; iu < w; iu++) {
      const k = off[n] + iv * w + iu; if (VALID[k]) continue;
      const sum = new Array(C).fill(0); let ws = 0;
      for (let s = 0; s < 4; s++) {
        const u = iu + (s === 0) - (s === 1), v = iv + (s === 2) - (s === 3); if (u < 0 || v < 0 || u >= w || v >= h) continue;
        const m = off[n] + v * w + u; if (VALID[m]) { for (let c = 0; c < C; c++) sum[c] += tot[m * C + c]; ws++; }
      }
      if (ws) { gk.push(k); for (let c = 0; c < C; c++) gv.push(sum[c] / ws); }
    }
    gk.forEach((k, i) => { for (let c = 0; c < C; c++) tot[k * C + c] = gv[i * C + c]; VALID[k] = 2; });
  } }

  // ---- write the atlas as a PNG inside a .js file (so the game can load it straight from disk) ----
  const row = SIZE * 3 + 1, px = Buffer.alloc(SIZE * row), noise = blueNoise(64);
  for (let n = 0; n < NC; n++) for (let iv = 0, w = nu[n], h = nv[n]; iv < h; iv++) for (let iu = 0; iu < w; iu++) {
    const k = (off[n] + iv * w + iu) * 3, x = AX[n] + iu, y = AY[n] + iv, o = y * row + 1 + x * 3, th = noise[(y & 63) * 64 + (x & 63)];
    for (let c = 0; c < 3; c++) px[o + c] = Math.floor(Math.sqrt(Math.min(tot[k + c], 4) / 4) * 255 + th);      // stored as sqrt(light / 4), see blueNoise
  }
  const png = pngOf(px, SIZE);
  const rects = []; for (let n = 0; n < NC; n++) if (nu[n]) rects.push(AX[n], AY[n], nu[n], nv[n]); else rects.push(0, 0, 0, 0);
  const out = inLevels ? path.join(dir, '..', 'lightmaps', name + '.js') : path.join(dir, name + '.lightmap.js');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `// Baked by bake.js from ${rel(file)}${QUICK ? ' (a quick preview)' : ''}. Do not edit: re-run the baker.\n(window.LIGHTMAPS = window.LIGHTMAPS || {})[${JSON.stringify(name)}] = { size: ${SIZE}, lm: ${LM}, boxes: ${NB}${NP ? `, planes: ${NP}` : ''}${nSmall ? `, small: ${nSmall}` : ''}, rects: [${rects.join(',')}], png: "data:image/png;base64,${png.toString('base64')}" };\n`);
  fs.writeFileSync(out.replace(/\.js$/, '.png'), png);
  console.log(`wrote ${rel(out)} (${Math.round(png.length / 1024)} KB of PNG), ${secs(t0)} in all`);
  if (L.real && !QUICK) console.log(`the realistic look has a lightmap of its own: node bake.js ${plain[0]} --fine`);

  function writeFine() {
    const { direct, b1, b2, way } = scene, t = Date.now();
    // the bounced light and the light's way smoothed, two lumels each way, but never past one that nobody can see: there is a wall there
    // (the light straight from the lamps one lumel each way: a slanting shadow edge sharper than the lumels comes out as a row of teeth)
    const smooth = (a, C, K) => {
      const o = new Float32Array(a.length);
      for (const across of [true, false]) {
        for (let n = 0; n < NC; n++) for (let k = off[n], w = nu[n], h = nv[n], q = 0; q < w * h; q++, k++) {
          if (!VALID[k]) continue;
          const at = across ? q % w : (q / w) | 0, len = across ? w : h, step = across ? 1 : w; let ws = K[0];
          for (let c = 0; c < C; c++) o[k * C + c] = a[k * C + c] * K[0];
          for (const s of [-1, 1]) for (let d = 1; d < K.length; d++) { const m = k + s * d * step; if (at + s * d < 0 || at + s * d >= len || !VALID[m]) break; ws += K[d]; for (let c = 0; c < C; c++) o[k * C + c] += a[m * C + c] * K[d]; }
          for (let c = 0; c < C; c++) o[k * C + c] /= ws;
        }
        a.set(o);
      }
    };
    for (let i = 0; i < b1.length; i++) b1[i] += b2[i];
    smooth(b1, 3, [6, 4, 1]); smooth(way, 4, [6, 4, 1]); smooth(direct, 3, [2, 1]);
    // six numbers a lumel, as they are stored but not rounded: the light, then its way
    const val = new Float32Array(N * 6);
    for (let n = 0; n < NC; n++) {
      if (!nu[n]) continue; openChart(n);
      for (let k = off[n], e = off[n + 1]; k < e; k++) {
        for (let c = 0; c < 3; c++) val[k * 6 + c] = Math.sqrt(Math.min(AMB + (VALID[k] ? direct[k * 3 + c] + b1[k * 3 + c] : 0), 4) / 4) * 255;
        const X = way[k * 4] + AMB * NX, Y = way[k * 4 + 1] + AMB * NY, Z = way[k * 4 + 2] + AMB * NZ, W = way[k * 4 + 3] + AMB * 2, on = VALID[k] && W > 0 ? 127.5 / W : 0;      // (the light every surface gets comes from everywhere)
        val[k * 6 + 3] = 127.5 + X * on; val[k * 6 + 4] = 127.5 + Y * on; val[k * 6 + 5] = 127.5 + Z * on;
      }
    }
    const ok = VALID.slice(); borrow(val, 6, Math.max(4, Math.round(4 * (bake.lm || 4) / LM)));      // (as far in cm as the plain lightmap's: what stood there may be moved or cut away)
    const kept = []; let n1 = 0;
    for (let n = 0; n < NC; n++) {
      if (!nu[n]) { kept.push(null); continue; }
      const o = off[n], e = off[n + 1], k = blind[n] ? { w: 2, h: 2, node: val.subarray(o * 6, e * 6) } : reduce(val.subarray(o * 6, e * 6), 6, ok.subarray(o, e), val.subarray(o * 6, e * 6), nu[n], nv[n]);
      kept.push(k); nu[n] = k.w; nv[n] = k.h; n1 += k.w * k.h;
    }
    order.sort((a, b) => nv[b] - nv[a] || a - b);
    let size = Math.ceil(Math.sqrt(n1) / 64) * 64; while (size <= 4096 && !pack(size)) size += 64;
    if (size > 4096) fail(`${name}: ${n1} lumels do not fit a 4096 x 4096 atlas: give a larger lumel size than ${LM}`);
    const row = size * 3 + 1, px = Buffer.alloc(size * row), dx = Buffer.alloc(size * row), noise = blueNoise(64), rects = [];
    for (let n = 0; n < NC; n++) {
      const k = kept[n]; if (!k) { rects.push(0, 0, 0, 0); continue; }
      rects.push(AX[n], AY[n], k.w, k.h);
      for (let iv = 0, q = 0; iv < k.h; iv++) for (let iu = 0; iu < k.w; iu++, q += 6) {
        const x = AX[n] + iu, y = AY[n] + iv, o = y * row + 1 + x * 3, th = noise[(y & 63) * 64 + (x & 63)];
        for (let c = 0; c < 3; c++) { px[o + c] = Math.min(255, Math.floor(k.node[q + c] + th)); dx[o + c] = Math.round(k.node[q + 3 + c]); }
      }
    }
    const png = pngOf(filtered(px, size), size), dir2 = pngOf(filtered(dx, size), size), out = fineOut, url = p => `"data:image/png;base64,${p.toString('base64')}"`;
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, `// Baked by bake.js --fine from ${rel(file)}${QUICK ? ' (a quick preview)' : ''}. Do not edit: re-run the baker.\n(window.FINELIGHT = window.FINELIGHT || {})[${JSON.stringify(name)}] = { of: "${of}", size: ${size}, lm: ${+LM.toFixed(3)}, boxes: ${NB}, planes: ${NP}, small: ${nSmall}, rects: [${rects.join(',')}], png: ${url(png)}, dir: ${url(dir2)} };\n`);
    console.log(`kept ${n1} lumels of ${nValid} seen, ${size}x${size}, ${Math.round(100 * n1 / size / size)}% full: ${secs(t)}`);
    console.log(`wrote ${rel(out)} (${Math.round(png.length / 1024)} KB of light, ${Math.round(dir2.length / 1024)} KB of its way), ${secs(t0)} in all`);
    if (process.env.BAKE_LOOK) { fs.writeFileSync(process.env.BAKE_LOOK + name + '-fine.png', png); fs.writeFileSync(process.env.BAKE_LOOK + name + '-way.png', dir2); }
  }
}
if (isMainThread) main().catch(e => fail(e.stack || e)); else work();
