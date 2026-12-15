// Board in real Chrome: create, edit, close, reopen, export, import, offline reload. node tools/board-e2e.mjs [--shots dir]
// Uses tools/cdp.mjs (serves the repo, drives headless Chrome at phone size). Exits non-zero on the first failed check.
import {launch} from './cdp.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
if (shots) fs.mkdirSync(shots, {recursive: true});
const b = await launch({width: 390, height: 844, mobile: true});
const ev = async x => { const r = await b.eval(x); if (typeof r === 'string' && r.startsWith('threw:')) throw new Error(r); return r; };
const shot = async n => shots && b.shot(shots + '/' + n + '.png');
try {
  await b.open('/board.html', 'true'); await b.sleep(1200);
  await ev(`navigator.serviceWorker.ready.then(()=>1)`); await b.sleep(600);
  await ev(`(async()=>{const {lib}=window.n0board;const e=await lib.createBoard({name:'E2E'});location.hash=e.id;return e.id})()`); await b.sleep(900);
  assert.equal(await ev(`!!window.n0board.cur`), true, 'board opened');
  // edit through the same paths the toolbar uses
  await ev(`(()=>{const c=window.n0board.cur,v=c.view;v.shape='rect';c.board.transact(b=>{b.add({id:'r1',type:'rect',x:-80,y:-120,w:200,h:120,fill:'#9fc2ff',stroke:'#ede8df',sw:3,rad:12});b.add({id:'t1',type:'text',x:-60,y:-90,w:160,h:40,text:'Persistent text',size:26,stroke:'#0c0b0b',color:'#0c0b0b'});b.add({id:'e1',type:'ellipse',x:20,y:40,w:110,h:110,fill:'#f0c46a',stroke:'none',sw:0});});v.camChanged();return 1})()`);
  await b.sleep(1600); await shot('1-edited');
  // touch drag on the canvas moves the shape (real input events)
  const moved = await ev(`(async()=>{const c=window.n0board.cur,v=c.view;const [sx,sy]=v.toScreen(20+55,40+55);const r=document.getElementById('cv').getBoundingClientRect();return [r.left+sx,r.top+sy]})()`);
  await b.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: moved[0], y: moved[1]}]});
  for (let i = 1; i <= 8; i++) await b.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: moved[0] + i * 10, y: moved[1] + i * 6}]});
  await b.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await b.sleep(300);
  const x1 = await ev(`window.n0board.cur.board.get('e1').x`); assert.ok(x1 > 80, 'touch drag moved the ellipse: ' + x1);
  assert.equal(await ev(`window.n0board.cur.board.undoStack.length`), 2, 'edit + drag are two undo steps');
  // two-finger pinch zooms, objects stay put
  const z0 = await ev(`window.n0board.cur.view.cam.z`);
  await b.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 150, y: 500, id: 1}, {x: 240, y: 500, id: 2}]});
  for (let i = 1; i <= 8; i++) await b.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: 150 - i * 8, y: 500, id: 1}, {x: 240 + i * 8, y: 500, id: 2}]});
  await b.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); await b.sleep(300);
  const z1 = await ev(`window.n0board.cur.view.cam.z`); assert.ok(z1 > z0 * 1.8, `pinch zoom ${z0} -> ${z1}`);
  assert.equal(await ev(`window.n0board.cur.board.get('e1').x`), x1, 'pinch did not move objects');
  // close (autosave flush), reopen from the library
  await ev(`(async()=>{location.hash='';await new Promise(r=>setTimeout(r,500))})()`); await shot('2-library');
  const lib = await ev(`(async()=>{const l=await window.n0board.lib.list({view:'recent'});return l.map(e=>[e.name,e.count,!!e.thumb])})()`);
  assert.deepEqual(lib[0], ['E2E', 3, true], 'library shows the board with its thumbnail');
  await b.open('/board.html', 'true'); await b.sleep(800);
  await ev(`(async()=>{const l=await window.n0board.lib.list({view:'recent'});location.hash=l[0].id})()`); await b.sleep(900);
  assert.equal(await ev(`window.n0board.cur.board.get('t1').text`), 'Persistent text', 'reopened with matching state');
  assert.equal(Math.round(await ev(`window.n0board.cur.board.get('e1').x`)), Math.round(x1), 'moved position survived a reload');
  assert.ok(Math.abs(await ev(`window.n0board.cur.view.cam.z`) - z1) < 0.01, 'camera survived');
  // crash recovery: write a draft newer than the saved document, reload, expect it back
  await ev(`(async()=>{const c=window.n0board.cur;const d=c.board.toJSON();d.objects.r1.fill='#ff6b5e';await window.n0board.lib.writeDraft(c.id,d);c.dirty=false;clearTimeout(c.timer);})()`); await b.sleep(100);
  await b.send('Page.reload'); await b.sleep(1500);
  assert.equal(await ev(`window.n0board.cur&&window.n0board.cur.board.get('r1').fill`), '#ff6b5e', 'unsaved draft was recovered');
  await shot('3-recovered');
  // export, wipe, import
  const arch = await ev(`(async()=>{const c=window.n0board.cur;const a=await window.n0board.lib.exportBoards([c.id]);return JSON.stringify(a)})()`);
  assert.ok(JSON.parse(arch).format === 'n0board');
  await ev(`(async()=>{const l=window.n0board.lib;for(const e of await l.entries())await l.purge(e.id);return 1})()`);
  const imp = await ev(`(async()=>{const l=window.n0board.lib;const r=await l.importText(${JSON.stringify(arch)});return r.map(e=>e.name)})()`);
  assert.deepEqual(imp, ['E2E']);
  // offline: a fresh load with the network off still opens the board
  await b.send('Network.enable'); await b.send('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0});
  await b.send('Page.navigate', {url: b.base + '/board.html'}); await b.sleep(2500);
  const off = await ev(`(async()=>{const l=await window.n0board.lib.list({view:'recent'});return [document.title,l.length,!!navigator.serviceWorker.controller]})()`);
  assert.equal(off[0], 'n0ise / board', 'page loads offline'); assert.equal(off[1], 1); assert.equal(off[2], true, 'served by the service worker');
  await ev(`(async()=>{const l=await window.n0board.lib.list({view:'recent'});location.hash=l[0].id})()`); await b.sleep(900);
  assert.equal(await ev(`window.n0board.cur.board.get('t1').text`), 'Persistent text', 'editable offline'); await shot('4-offline');
  assert.deepEqual(b.errors.filter(e => !/favicon|fonts\.g|ERR_INTERNET|Failed to load resource/.test(e)), [], 'no page errors');
  console.log('board e2e: ok');
} catch (e) { console.error('board e2e FAILED:', e.message, b.errors.slice(0, 5)); process.exitCode = 1; } finally { b.close(); }
