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
  const installedStart = await ev(`(async()=>{const url=document.querySelector('link[rel=manifest]').href;const m=await (await fetch(url)).json();return new URL(m.start_url,url).href})()`);
  // Cut the worker's origin too; page-only network emulation can leave worker fetches online.
  await b.stopServing();
  // offline: a fresh load with the network off still opens the board
  await b.send('Network.enable'); await b.send('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0});
  await b.send('Page.navigate', {url: b.base + '/board.html'}); await b.sleep(2500);
  const off = await ev(`(async()=>{const l=await window.n0board.lib.list({view:'recent'});return [document.title,l.length,!!navigator.serviceWorker.controller]})()`);
  assert.equal(off[0], 'n0ise / board', 'page loads offline'); assert.equal(off[1], 1); assert.equal(off[2], true, 'served by the service worker');
  await ev(`(async()=>{const l=await window.n0board.lib.list({view:'recent'});location.hash=l[0].id})()`); await b.sleep(900);
  assert.equal(await ev(`window.n0board.cur.board.get('t1').text`), 'Persistent text', 'editable offline'); await shot('4-offline');
  // Also launch the installed app, which uses /board even when only board.html was cached.
  assert.equal(installedStart, b.base + '/board', 'canonical PWA launch URL');
  await b.send('Page.navigate', {url:installedStart}); await b.sleep(2500);
  assert.deepEqual(await ev(`(async()=>[location.pathname,document.title,(await window.n0board.lib.list({view:'recent'})).length,!!navigator.serviceWorker.controller])()`), ['/board','n0ise / board',1,true], 'canonical offline launch keeps the saved board');
  assert.deepEqual(b.errors.filter(e => !/favicon|fonts\.g|ERR_INTERNET|Failed to load resource/.test(e)), [], 'no page errors');
  console.log('board e2e: ok');
} catch (e) { console.error('board e2e FAILED:', e.message, b.errors.slice(0, 5)); process.exitCode = 1; } finally { b.close(); }

/* ---------------------------------------------------------------------------------------------------------------------------------
   Board v2: the demo board drives every feature with real input (touch at phone size, mouse on desktop). Any broken feature fails here.
   --------------------------------------------------------------------------------------------------------------------------------- */
async function v2(label, o) {
  const b = await launch(o), touch = !!o.mobile, V = 'window.n0board.cur.view', B = 'window.n0board.cur.board';
  const ev = async x => { const r = await b.eval(x); if (typeof r === 'string' && r.startsWith('threw:')) throw new Error(label + ': ' + r); return r; };
  const shot = async n => shots && b.shot(shots + '/v2-' + label + '-' + n + '.png');
  const scr = async (wx, wy) => ev(`(()=>{const v=${V},[sx,sy]=v.toScreen(${wx},${wy}),r=document.getElementById('cv').getBoundingClientRect();return [r.left+sx,r.top+sy]})()`);
  const press = async (p, ms = 60) => {
    if (touch) { await b.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: p[0], y: p[1]}]}); await b.sleep(ms); await b.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); }
    else { await b.mouse('mouseMoved', p[0], p[1]); await b.mouse('mousePressed', p[0], p[1]); await b.sleep(ms); await b.mouse('mouseReleased', p[0], p[1]); }
    await b.sleep(120);
  };
  const drag = async (p, q, steps = 10) => {
    if (touch) { await b.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: p[0], y: p[1]}]}); for (let i = 1; i <= steps; i++) await b.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: p[0] + (q[0] - p[0]) * i / steps, y: p[1] + (q[1] - p[1]) * i / steps}]}); await b.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}); }
    else { await b.mouse('mouseMoved', p[0], p[1]); await b.mouse('mousePressed', p[0], p[1]); for (let i = 1; i <= steps; i++) await b.mouse('mouseMoved', p[0] + (q[0] - p[0]) * i / steps, p[1] + (q[1] - p[1]) * i / steps); await b.mouse('mouseReleased', q[0], q[1]); }
    await b.sleep(200);
  };
  const clickSel = async sel => { const p = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); assert.ok(p, label + ': missing ' + sel); await b.click(p[0], p[1]); await b.sleep(160); };
  const clickText = async (sel, text) => { const p = await ev(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.textContent.trim().startsWith(${JSON.stringify(text)}));if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); assert.ok(p, label + ': missing ' + text); await b.click(p[0], p[1]); await b.sleep(250); };
  const get = (id, k) => ev(`${B}.get(${JSON.stringify(id)})${k ? '.' + k : ''}`);
  const fit = async id => { await ev(`${V}.fit(['${id}'])`); await b.sleep(650); };
  const popOpen = () => ev(`!document.getElementById('pop').hidden`);
  const lockedN = () => ev(`${B}.lockedIds().length`);
  try {
    // --- immersive shell
    await b.open('/board.html', 'true'); await b.sleep(1100);
    const shell = await ev(`(async()=>{const m=await (await fetch(document.querySelector('link[rel=manifest]').href)).json();const cs=getComputedStyle(document.body);return {vp:document.querySelector('meta[name=viewport]').content,ob:cs.overscrollBehaviorY,us:cs.userSelect,cap:!!document.querySelector('meta[name=apple-mobile-web-app-capable]'),mf:document.querySelector('link[rel=manifest]').getAttribute('href'),disp:m.display,id:m.id,start:m.start_url,scope:m.scope,icons:m.icons.length}})()`);
    assert.match(shell.vp, /viewport-fit=cover/); assert.match(shell.vp, /user-scalable=no/); assert.equal(shell.ob, 'none', 'no overscroll'); assert.equal(shell.us, 'none', 'no text selection chrome'); assert.ok(shell.cap);
    assert.equal(shell.mf, 'board.webmanifest'); assert.ok(['standalone', 'fullscreen'].includes(shell.disp)); assert.equal(shell.start, 'board'); assert.equal(shell.id, 'board.html', 'stable install identity'); assert.ok(shell.icons >= 2);
    assert.equal(await ev(`getComputedStyle(document.getElementById('cv')).touchAction`), 'none', 'canvas owns every gesture');
    await shot('0-library');
    // --- demo board
    await clickSel('#demoBtn'); await b.sleep(1800);
    assert.equal(await ev(`!!window.n0board.cur`), true, 'demo opened'); const demoId = await ev(`${'window.n0board.cur.id'}`);
    const count = await ev(`Object.keys(${B}.objects).length`); assert.ok(count >= 55, 'demo has plenty on it: ' + count);
    assert.equal(await ev(`${B}.get('cn_ab').x>0`), true, 'demo connectors are routed on open'); await shot('1-overview');
    // --- long-press empty canvas: Add menu at that point, item lands under the finger
    await fit('frame3'); const hold = [450, 300], F3 = await get('frame3'), hp = await scr(F3.x + hold[0], F3.y + hold[1]);
    const nSticky = () => ev(`Object.values(${B}.objects).filter(o=>o.type==='sticky').length`), s0 = await nSticky();
    if (!touch) { // desktop also opens it with a right click
      await b.send('Input.dispatchMouseEvent', {type: 'mousePressed', x: hp[0], y: hp[1], button: 'right', buttons: 2, clickCount: 1}); await b.send('Input.dispatchMouseEvent', {type: 'mouseReleased', x: hp[0], y: hp[1], button: 'right', buttons: 0, clickCount: 1}); await b.sleep(200);
      assert.equal(await popOpen(), true, 'right click opens the Add menu'); await clickSel('body'); await b.sleep(100);
    }
    await press(hp, 700); assert.equal(await popOpen(), true, 'hold on empty canvas opens the Add menu'); await shot('2-add-menu');
    const items = await ev(`[...document.querySelectorAll('#pop [data-m]')].map(e=>e.dataset.m)`);
    for (const k of ['text', 'sticky', 'rect', 'ellipse', 'triangle', 'diamond', 'line', 'arrow', 'frame', 'image', 'draw', 'hl']) assert.ok(items.includes(k), 'Add menu has ' + k);
    assert.equal(await ev(`${V}.sel.size`), 0, 'nothing selected under an Add menu');
    await clickSel('#pop [data-m=sticky]'); await b.sleep(300);
    assert.equal(await nSticky(), s0 + 1, 'a sticky was added'); assert.equal(await ev(`!document.getElementById('texted').hidden`), true, 'its text editor is open');
    const made = await ev(`(()=>{const o=Object.values(${B}.objects).filter(o=>o.type==='sticky').pop();return [o.id,o.x+o.w/2,o.y+o.h/2]})()`);
    assert.ok(Math.abs(made[1] - (F3.x + hold[0])) < 3 && Math.abs(made[2] - (F3.y + hold[1])) < 3, 'sticky centred where it was held: ' + made);
    await b.send('Input.insertText', {text: 'Placed by a long press'}); await clickSel('#doneEdit'); await b.sleep(250);
    assert.equal(await get(made[0], 'text'), 'Placed by a long press', 'sticky text saved');
    // --- long-press an object: its context menu; Lock; the badge unlocks it
    await fit('frame1'); const R = await get('sh_rect'), rp = await scr(R.x + R.w / 2, R.y + R.h / 2);
    await press(rp, 700); assert.equal(await popOpen(), true, 'hold on an object opens its menu'); await shot('3-object-menu');
    const oi = await ev(`[...document.querySelectorAll('#pop [data-m]')].map(e=>e.dataset.m)`); for (const k of ['dup', 'copy', 'front', 'back', 'lock', 'del']) assert.ok(oi.includes(k), 'object menu has ' + k);
    await clickSel('#pop [data-m=lock]'); assert.equal(await get('sh_rect', 'locked'), true, 'locked from the menu');
    const bp = await ev(`(()=>{const [x,y]=${V}.badgePos('sh_rect'),r=document.getElementById('cv').getBoundingClientRect();return [r.left+x,r.top+y]})()`);
    await b.sleep(150); await shot('4-locked-badge'); await press(bp); assert.equal(await lockedN(), 2, 'tapping the lock badge unlocked it (the two demo locks remain)');
    // --- locked items: selectable, never movable, always unlockable
    await ev(`${B}.transact(b=>b.setLocked(['sh_rect'],true));${V}.invalidate()`); const x0 = await get('sh_rect', 'x');
    await drag(rp, [rp[0] + 70, rp[1] + 20]); assert.equal(await get('sh_rect', 'x'), x0, 'a locked object does not move');
    assert.match(await ev(`document.getElementById('toasts').textContent`), /Locked/, 'and says why');
    assert.deepEqual(await ev(`[...${V}.sel]`), ['sh_rect'], 'it is still selected'); assert.match(await ev(`document.querySelector('#ctx .chip')?.textContent||''`), /Unlock/, 'selection bar offers Unlock'); await shot('5-locked-chip');
    await clickSel('#ctx .chip'); assert.equal(await get('sh_rect', 'locked') || false, false, 'Unlock chip works');
    await ev(`${B}.transact(b=>b.setLocked(['sh_rect'],true));${V}.setSel([]);${V}.invalidate()`); await press(rp, 700);
    assert.ok((await ev(`[...document.querySelectorAll('#pop [data-m]')].map(e=>e.dataset.m)`)).includes('unlock'), 'context menu of a locked object says Unlock'); await clickSel('#pop [data-m=unlock]');
    assert.equal(await get('sh_rect', 'locked') || false, false, 'Unlock in the menu works ' + JSON.stringify(await ev(`({sel:[...${V}.sel],pop:document.getElementById('pop').hidden,toast:document.getElementById('toasts').textContent,pos:document.getElementById('pop').dataset.at})`)));
    await ev(`${B}.transact(b=>b.setLocked(['sh_rect','cn_a'],true));${V}.setSel([]);${V}.invalidate()`); assert.ok((await lockedN()) >= 4);
    await clickSel('#more'); await clickText('#sheetRoot .sheet .it', 'Objects'); await b.sleep(300);
    assert.match(await ev(`document.querySelector('#sheetRoot .sheet').textContent`), /Unlock all/, 'Objects list offers Unlock all'); await shot('6-objects');
    await clickText('#sheetRoot .sheet .it', 'Unlock all'); await b.sleep(300); assert.equal(await lockedN(), 0, 'Unlock all from the Objects list clears every lock');
    // --- text styles through the inspector
    await ev(`${V}.setSel(['ed'])`); await fit('frame0'); await clickSel('#styleBtn'); await shot('7-text-inspector');
    await clickSel('#style [data-k=font] [data-v=mono]'); assert.equal(await get('ed', 'font'), 'mono');
    await clickSel('#style [data-k=font] [data-v=serif]'); assert.equal(await get('ed', 'font'), 'serif');
    await clickSel('#style [data-k=weight] [data-v="500"]'); assert.equal(await get('ed', 'weight'), 500);
    await clickSel('#style [data-k=italic]'); assert.equal(await get('ed', 'italic'), true);
    await clickSel('#style [data-k=align] [data-v=center]'); assert.equal(await get('ed', 'align'), 'center');
    await clickSel('#style [data-k=list] [data-v=bullet]'); assert.equal(await get('ed', 'list'), 'bullet');
    await clickSel('#style [data-k=bg] [data-c="#f0c46a"]'); assert.equal(await get('ed', 'bg'), '#f0c46a');
    const sz = await get('ed', 'size'); await clickSel('#style [data-k=tsize] [data-v="1"]'); assert.ok(await get('ed', 'size') > sz, 'A+ grows the text');
    await ev(`(()=>{const r=document.querySelector('#style [data-k=lh]');r.value=190;r.dispatchEvent(new Event('input',{bubbles:true}));const s=document.querySelector('#style [data-k=ls]');s.value=20;s.dispatchEvent(new Event('input',{bubbles:true}))})()`);
    assert.equal(await get('ed', 'lh'), 1.9); assert.equal(await get('ed', 'ls'), 0.2); await clickSel('#style [data-k=stroke] [data-c="#9fc2ff"]'); assert.equal(await get('ed', 'color'), '#9fc2ff');
    const w0 = await get('ed', 'w'); assert.ok(w0 > 0); await clickSel('#style [data-k=italic]'); assert.equal(await get('ed', 'italic'), false, 'toggle off');
    await ev(`${V}.setSel(['lnk'])`); await ev(`(()=>{const i=document.querySelector('#style [data-k=link]');i.value='javascript:alert(1)'})()`); await clickSel('#style [data-k=linkset]');
    assert.equal(await get('lnk', 'link'), 'https://example.com/n0ise', 'bad scheme refused'); await ev(`document.querySelector('#style [data-k=link]').value='https://n0ise.app/x'`); await clickSel('#style [data-k=linkset]'); assert.equal(await get('lnk', 'link'), 'https://n0ise.app/x');
    // --- shape styles
    await ev(`${V}.setSel(['sh_rect'])`); await fit('frame1'); await clickSel('#style [data-k=dash] [data-v="1"]'); assert.equal(await get('sh_rect', 'dash'), 1);
    await clickSel('#style [data-k=fill] [data-c="#ff9ec7"]'); assert.equal(await get('sh_rect', 'fill'), '#ff9ec7'); await clickSel('#style [data-k=stroke] [data-c="#ffffff"]');
    await ev(`(()=>{for(const [k,v] of [['rad',40],['opacity',55]]){const r=document.querySelector('#style [data-k='+k+']');r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}))}})()`);
    assert.equal(await get('sh_rect', 'rad'), 40); assert.equal(await get('sh_rect', 'opacity'), 0.55); await shot('8-shape-inspector'); await clickSel('#styleBtn');
    // --- connectors stay attached while their shapes move
    await ev(`${V}.setSel([])`); await fit('frame2'); const A = await get('cn_a'), ap = await scr(A.x + A.w / 2, A.y + A.h / 2), l0 = await get('cn_ab'), z = await ev(`${V}.cam.z`);
    await drag(ap, [ap[0] + 40, ap[1] + 80]); const A2 = await get('cn_a'), l1 = await get('cn_ab');
    assert.ok(A2.y > A.y + 40, 'shape moved ' + JSON.stringify(await ev(`(()=>{const e=document.elementFromPoint(${ap[0]},${ap[1]});return {at:e&&(e.id||e.tagName),style:!document.getElementById('style').hidden,pop:!document.getElementById('pop').hidden,sel:[...${V}.sel],ap:[${ap}],A:${B}.get('cn_a').y,z:${V}.cam.z,locked:${B}.lockedIds()}})()`))); assert.equal(l1.ta, 'cn_a'); assert.equal(l1.tb, 'cn_b'); assert.ok(Math.abs(l1.y - l0.y) > 5 || Math.abs(l1.x - l0.x) > 5, 'attached arrow followed its shape'); assert.ok(l1.x < A2.x + A2.w + 30 && l1.x > A2.x, 'arrow starts on the shape edge'); await shot('9-connectors');
    await ev(`${B}.undo()`); void z;
    // --- snapping and guides
    await fit('frame6'); const a1 = await get('al1'), a2 = await get('al2'), zz = await ev(`${V}.cam.z`), p2 = await scr(a2.x + a2.w / 2, a2.y + a2.h / 2);
    await drag(p2, [p2[0], p2[1] - (a2.y - a1.y - 3) * zz], 12); const y2 = await get('al2', 'y');
    assert.ok(Math.abs(y2 - a1.y) < 0.01 || Math.abs(y2 + a2.h - (a1.y + a1.h)) < 0.01 || Math.abs((y2 + a2.h / 2) - (a1.y + a1.h / 2)) < 0.01, 'dragged shape snapped to its neighbour: ' + y2 + ' vs ' + a1.y);
    // --- align and distribute
    await ev(`${V}.setSel(['al1','al2','al3','al4'])`); await clickSel('#ctx [data-a=arrange]'); await shot('10-arrange'); await clickSel('#pop [data-m=align-t]');
    assert.equal(new Set(await ev(`['al1','al2','al3','al4'].map(i=>${B}.get(i).y)`)).size, 1, 'tops aligned');
    await clickSel('#ctx [data-a=arrange]'); await clickSel('#pop [data-m=dist-h]'); const xs = await ev(`['al1','al2','al3','al4'].map(i=>${B}.get(i)).sort((p,q)=>p.x-q.x).map(o=>[o.x,o.w])`);
    const gaps = [1, 2, 3].map(i => xs[i][0] - (xs[i - 1][0] + xs[i - 1][1])); assert.ok(Math.abs(gaps[0] - gaps[1]) < 0.02 && Math.abs(gaps[1] - gaps[2]) < 0.02, 'equal gaps ' + gaps);
    // --- groups
    const gid = await ev(`Object.values(${B}.objects).find(o=>o.type==='group').id`); await ev(`${V}.setSel(['${gid}'])`); await clickSel('#ctx [data-a=ungroup]');
    assert.equal(await ev(`Object.values(${B}.objects).filter(o=>o.type==='group').length`), 0, 'ungrouped'); await ev(`${V}.setSel(['gp1','gp2','gp3'])`); await clickSel('#ctx [data-a=group]');
    assert.equal(await ev(`Object.values(${B}.objects).filter(o=>o.type==='group').length`), 1, 'grouped again');
    // --- pen and highlighter
    await fit('frame4'); const inkN = () => ev(`Object.values(${B}.objects).filter(o=>o.type==='ink').length`), k0 = await inkN(), F4 = await get('frame4');
    await clickSel('#tools [data-tool=pen]'); const d0 = await scr(F4.x + 40, F4.y + 360), d1 = await scr(F4.x + 300, F4.y + 380); await drag(d0, d1, 14); assert.equal(await inkN(), k0 + 1, 'pen stroke added');
    await ev(`${V}.pen='hl';${V}.setTool('pen')`); const e0 = await scr(F4.x + 320, F4.y + 330), e1 = await scr(F4.x + 520, F4.y + 330); await drag(e0, e1, 10);
    assert.equal(await inkN(), k0 + 2); assert.equal(await ev(`Object.values(${B}.objects).filter(o=>o.type==='ink').pop().hl`), true, 'highlighter stroke is flat and translucent'); await ev(`${V}.pen='pen';${V}.setTool('select')`);
    // --- copy, paste at the held point, undo and redo
    await fit('frame3'); await ev(`${V}.setSel(['st1'])`); await ev(`document.getElementById('cv').dispatchEvent(new KeyboardEvent('keydown',{key:'c',ctrlKey:true,bubbles:true}))`);
    const st = () => ev(`Object.keys(${B}.objects).length`), n0 = await st(); const hp2 = await scr(F3.x + 100, F3.y + 340); await press(hp2, 700); await clickSel('#pop [data-m=paste]'); await b.sleep(200);
    assert.equal(await st(), n0 + 1, 'pasted a copy'); await clickSel('#undo'); assert.equal(await st(), n0, 'undo'); await clickSel('#redo'); assert.equal(await st(), n0 + 1, 'redo');
    // --- touch/keyboard parity: tool keys and delete
    await ev(`document.activeElement&&document.activeElement.blur()`); await b.key('s'); await b.key('s', 'keyUp'); assert.equal(await ev(`${V}.shape`), 'sticky', 'S arms the sticky tool'); await ev(`${V}.setTool('select')`);
    // --- zoom
    const zb = await ev(`${V}.cam.z`); await ev(`${V}.zoomBy(1.5)`); await b.sleep(400); assert.ok((await ev(`${V}.cam.z`)) > zb * 1.3, 'zoom in');
    // --- save, export, import keeps the new features
    const arch = await ev(`(async()=>{const c=window.n0board.cur;await new Promise(r=>setTimeout(r,1300));return JSON.stringify(await window.n0board.lib.exportBoards([c.id]))})()`);
    const imp = await ev(`(async()=>{const l=window.n0board.lib;const r=await l.importText(${JSON.stringify(arch)});const d=(await l.loadDoc(r[0].id)).doc;const os=Object.values(d.objects);return {n:os.length,conn:os.filter(o=>o.ta&&o.tb).length,hl:os.filter(o=>o.hl).length,link:os.filter(o=>o.link).length,sticky:os.filter(o=>o.type==='sticky').length,img:os.filter(o=>o.type==='image').length}})()`);
    assert.ok(imp.n >= count && imp.conn === 3 && imp.hl >= 2 && imp.link === 1 && imp.sticky >= 4 && imp.img === 1, 'export and import keep connectors, highlighters, links, stickies and images: ' + JSON.stringify(imp));
    // --- the demo is reused, not duplicated
    await ev(`location.hash=''`); await b.sleep(700); await clickSel('#demoBtn'); await b.sleep(900); assert.equal(await ev(`window.n0board.cur.id`), demoId, 'Try the demo reopens the same board');
    await shot('11-final');
    const bad = b.errors.filter(e => !/favicon|fonts\.g|ERR_INTERNET|Failed to load resource/.test(e)); assert.deepEqual(bad, [], label + ': no page errors');
    console.log('board v2 e2e (' + label + '): ok');
  } finally { b.close(); }
}
if (!process.exitCode) {
  try { await v2('phone', {width: 390, height: 844, mobile: true}); await v2('desktop', {width: 1280, height: 800, mobile: false}); }
  catch (e) { console.error('board v2 e2e FAILED:', e.message); process.exitCode = 1; }
}
