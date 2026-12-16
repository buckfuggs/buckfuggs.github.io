// Tests for js/controls.js, the controls page: the list is made from the game's own tables (KEYMAP, Pad.acts, ACTION_TEXT), so
// these check the tables: every key and every controller button has words, no controller button does two jobs, the page opens
// on H and the game waits.
// Run:  node tools/test-controls.js
'use strict';
const { test, done } = require('./harness');
const H = '?mode=hunt&noe&stalker=off', C = '?mode=campaign&noe&at=200,0,200';
const run = body => '(() => {' + body + '})()';

test('every key in KEYMAP has words for what it does (ACTION_TEXT), or is one of a group the page names', H, run(`
  var grouped = /^(w|a|s|d|look[UDLR]|w[1-9]|restart)$/, bad = [];
  for (var code in KEYMAP) { var a = KEYMAP[code]; if (!grouped.test(a) && !ACTION_TEXT[a]) bad.push(code + ':' + a); }
  return bad;`), v => v.length === 0);

test('every controller button\'s action has words, and no button does two things (Start is its own)', H, run(`
  var bad = [], used = {};
  for (var a in Pad.acts) { if (!ACTION_TEXT[a]) bad.push('no words: ' + a);
    for (var i of Pad.acts[a]) { if (used[i]) bad.push('button ' + i + ': ' + used[i] + ' and ' + a); used[i] = a; if (i === Pad.start) bad.push(a + ' is on Start'); if (!Pad.names[i]) bad.push('no name: ' + i); } }
  return bad;`), v => v.length === 0);

test('the list shows every action that has a key or a button, each once, with its keys and its button', H, run(`
  var rows = Controls.rows(), by = {}, twice = [];
  for (var r of rows) if (r.act) { if (by[r.act]) twice.push(r.act); by[r.act] = r; }
  var missing = []; for (var a in Pad.acts) if (!by[a]) missing.push(a);
  for (var code in KEYMAP) { var k = KEYMAP[code]; if (ACTION_TEXT[k] && !by[k] && !/^(w|a|s|d|look[UDLR]|w[1-9])$/.test(k)) missing.push(k); }
  return { twice, missing, run: [by.run.keys, by.run.pad], creep: [by.creep.keys, by.creep.pad], torch: [by.torch.keys, by.torch.pad], page: [by.controls.keys, by.controls.pad],
    fire: by.fire.keys, fireDoes: by.fire.does, tips: /flashlight off/.test(Controls.text()) && /bottle cap/i.test(Controls.text()) && Controls.tips.every(s => s.length <= 36), text: Controls.text().split('\\n').length >= rows.length + 1 };`),
  v => v.twice.length === 0 && v.missing.length === 0 && String(v.run) === 'Z,the left stick\'s click' && String(v.creep) === 'C,d-pad down' && String(v.torch) === 'X,the right stick\'s click' &&
    String(v.page) === 'H,Select' && /Click/.test(v.fire) && /bottle cap/.test(v.fireDoes) && v.tips && v.text);

test('a part that adds a key and its words shows up in the list by itself', H, run(`
  KEYMAP.KeyY = 'yodel'; ACTION_TEXT.yodel = 'yodel'; Pad.acts.yodel = [16]; var r = Controls.rows().find(r => r.act === 'yodel');
  delete KEYMAP.KeyY; delete ACTION_TEXT.yodel; delete Pad.acts.yodel; return r && [r.keys, r.does];`), v => String(v) === 'Y,yodel');

test('H opens the page in the game and the game waits (main.js\'s loop); H again goes on; a new game closes it', C + '&play', run(`
  var T = 0, go = n => { for (let i = 0; i < n; i++) frame(T += 20); };
  go(5); var t0 = time; J.controls = true; go(1); var open = Controls.open; var t1 = time; go(20); var held = time === t1;
  draw();
  J.controls = true; go(1); var shut = !Controls.open; go(10); var on = time > t1;
  J.controls = true; go(1); reset(); return [t0 > 0, open, held, shut, on, Controls.open, ERRORS.length];`),
  v => String(v) === 'true,true,true,true,true,false,0');

done();
