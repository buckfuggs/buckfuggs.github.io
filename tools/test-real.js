// The realistic look (js/real.js): every level that has it (L.real) names only photos that are in its set, and boxes that are there.
//   node tools/test-real.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), root = path.join(__dirname, '..');
let bad = 0; const ok = (name, good, why = '') => { console.log((good ? 'ok   ' : 'FAIL ') + name + (good ? '' : '  ' + why)); if (!good) bad++; };
const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), scripts = [...page.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
const w = {}; w.window = w; vm.createContext(w);
for (const f of scripts.filter(f => f === 'js/meshkit.js' || f.startsWith('levels/'))) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), w, { filename: f });
ok('js/real.js is loaded before js/render.js', scripts.indexOf('js/real.js') > 0 && scripts.indexOf('js/real.js') < scripts.indexOf('js/render.js'));
ok('the photos are served', /cp textures\/\*\.js/.test(fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8')));
let n = 0;
for (const [name, L] of Object.entries(w.LEVELS)) {
  const C = L.real; if (!C) continue; n++;
  vm.runInContext(fs.readFileSync(path.join(root, 'textures', C.photos + '.js'), 'utf8'), w);
  const set = w.PHOTOS[C.photos], mats = Object.keys(C.mats);
  ok(name + ': every material has its two pictures and its average', mats.every(m => set[m] && set[m].c.startsWith('data:image/jpeg') && set[m].n.startsWith('data:image/jpeg') && set[m].mean.length === 3), mats.filter(m => !set[m]).join());
  ok(name + ': no photo is sent that nothing uses', Object.keys(set).every(k => C.mats[k]), Object.keys(set).filter(k => !C.mats[k]).join());
  ok(name + ': patterns and looks name materials there are', Object.values(C.pats).every(m => C.mats[m]) && C.looks.every(l => typeof l[1] === 'number' || C.mats[l[1]]));
  const colors = new Set(L.boxes.map(b => b.color)), lost = C.looks.map((l, i) => colors.has(l[0]) ? -1 : i).filter(i => i >= 0);
  ok(name + ': every look has a box of its color', !lost.length, 'looks ' + lost);
  const [x0, y0, z0, x1, y1, z1] = C.room, inside = p => p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1 && p[2] > z0 && p[2] < z1;
  ok(name + ': the lamp and the mirrored view are in the room, the view clear of boxes', inside(C.lamp) && inside(C.from) && !L.boxes.some(b => C.from[0] > b.x0 && C.from[0] < b.x1 && C.from[1] > b.y0 && C.from[1] < b.y1 && C.from[2] > b.z0 && C.from[2] < b.z1));
}
ok('a level has the look', n > 0);
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
