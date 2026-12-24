// The realistic look (js/real.js): every photo of its library is there and whole, and every level names only those, and boxes that are there.
//   node tools/test-real.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process'), root = path.join(__dirname, '..');
let bad = 0; const ok = (name, good, why = '') => { console.log((good ? 'ok   ' : 'FAIL ') + name + (good ? '' : '  ' + why)); if (!good) bad++; };
const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), scripts = [...page.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
const w = {}; w.window = w; vm.createContext(w);
for (const f of scripts.filter(f => f === 'js/meshkit.js' || f.startsWith('levels/'))) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), w, { filename: f });
ok('js/real.js is loaded before js/render.js', scripts.indexOf('js/real.js') > 0 && scripts.indexOf('js/real.js') < scripts.indexOf('js/render.js'));
ok('the photos are served', /cp textures\/\*\.js/.test(fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8')));
const src = fs.readFileSync(path.join(root, 'js/real.js'), 'utf8'), { LIB, PATS } = vm.runInNewContext(src.slice(src.indexOf('const LIB'), src.indexOf('const REALCFG')) + ';({ LIB, PATS })');
const roomSrc = src.slice(src.indexOf('const Rooms = {'), src.indexOf('function realRoom('));
const files = fs.readdirSync(path.join(root, 'textures')).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)), credits = fs.readFileSync(path.join(root, 'textures/CREDITS.md'), 'utf8');
for (const f of files) vm.runInContext(fs.readFileSync(path.join(root, 'textures', f + '.js'), 'utf8'), w);
const whole = p => p && p.c.startsWith('data:image/jpeg') && p.n.startsWith('data:image/jpeg') && p.mean.length === 3;
ok('every photo of the library is there, whole and credited', Object.keys(LIB).every(k => whole(w.PHOTOS[k]) && LIB[k].rep > 0 && credits.includes('| ' + k + '.js |')), Object.keys(LIB).filter(k => !whole(w.PHOTOS[k]) || !credits.includes('| ' + k + '.js |')).join());
ok('no photo is there that the library lacks', files.every(f => LIB[f]), files.filter(f => !LIB[f]).join());
for (const [name, L] of Object.entries(w.LEVELS)) {
  const C = L.real; ok(name + ': has the look', !!C); if (!C) continue;
  const looks = C.looks || [], pats = Object.assign({}, PATS, C.pats), colors = new Set(L.boxes.map(b => b.color));
  ok(name + ': patterns, looks and changes name photos there are', Object.values(pats).every(m => m === null || LIB[m.on || m]) && looks.every(l => typeof l[1] === 'number' || LIB[l[1]]) && Object.keys(C.mats || {}).every(m => LIB[m]));
  ok(name + ': what is laid over a photo has a painted picture', Object.entries(pats).every(([k, m]) => !m || !m.on || k < 11 || !L.boxes.some(b => b.pat === +k) || ((L.textures || [])[k - 11] || {}).paint));
  // its finer light (bake.js --fine): fetched by the game when the level is played, so not in index.html
  const chk = spawnSync(process.execPath, [path.join(root, 'bake.js'), name, '--fine', '--check'], { encoding: 'utf8' }), own = {}; own.window = own; ok(name + ': its finer light is of the level as it is now', chk.status === 0, (chk.stdout + chk.stderr).trim());
  for (const f of [name, name + '-fine']) { const file = path.join(root, 'lightmaps', f + '.js'); if (fs.existsSync(file)) vm.runInNewContext(fs.readFileSync(file, 'utf8'), own); }
  const P = (own.LIGHTMAPS || {})[name], F = (own.FINELIGHT || {})[name], fits = P && F && F.boxes === P.boxes && F.planes === (P.planes || 0) && F.small === (P.small || 0) && F.rects.length === P.rects.length;
  ok(name + ': its finer light has a place for every face the plain one has, inside its atlas', fits && F.png.startsWith('data:image/png') && F.dir.startsWith('data:image/png') && F.size <= 2048 && P.rects.every((v, i) => i % 4 !== 2 || (v > 0) === (F.rects[i] > 0))
    && F.rects.every((v, i) => i % 4 > 1 || v >= 0 && v + F.rects[i + 2] <= F.size), fits ? 'charts' : 'counts');
  const lost = looks.map((l, i) => colors.has(l[0]) ? -1 : i).filter(i => i >= 0); ok(name + ': every look has a box of its color', !lost.length, 'looks ' + lost);
  // the rooms as the game works them out: each has its lamp and its mirrored view inside it, the view clear of boxes, and nowhere a body can be is far from all of them
  const all = vm.runInNewContext(roomSrc + ';Rooms.list()', { REALCFG: C, L }), inside = (p, b) => Array.isArray(p) && p.length === 3 && p.every((v, i) => v >= b[i] && v <= b[i + 3]);
  const off = all.filter(r => !inside(r.lamp, r.room) || !inside(r.from, r.room) || L.boxes.some(b => r.from[0] > b.x0 && r.from[0] < b.x1 && r.from[1] > b.y0 && r.from[1] < b.y1 && r.from[2] > b.z0 && r.from[2] < b.z1 && (b.planes || []).every(n => n[0] * r.from[0] + n[1] * r.from[1] + n[2] * r.from[2] < n[3])));
  ok(name + ': the ' + all.length + ' rooms have their lamp and mirrored view inside, the view clear of boxes', all.length > 0 && !off.length, JSON.stringify(off.map(r => [r.room, r.lamp, r.from])));
  const spots = [L.spawn, ...L.pickups || [], ...L.nests || [], ...L.vents || []].filter(p => p && isFinite(p.x)).map(p => [p.x, p.y, p.z]).concat((L.ways && L.ways.nodes) || []);
  const gone = spots.map(p => [Math.round(Math.min(...all.map(({ room: b }) => [p[0], p[1] + 5, p[2]].reduce((n, v, i) => n + Math.max(b[i] - v, v - b[i + 3], 0), 0)))), p]).filter(q => q[0] > 30);
  ok(name + ': none of ' + spots.length + ' spots is over 30 cm from every room', !gone.length, gone.length + ': ' + JSON.stringify(gone.slice(0, 4)));
}
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
