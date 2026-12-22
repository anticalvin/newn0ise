// Browser check for the n0ise desktop (headless Chrome via tools/cdp.mjs). Run: node tools/desktop-check.mjs [--shots=dir] [--only=boot,wm,apps,keys,persist,phone,room]
//   boot     boots fast, no console errors, dock and icons present
//   wm       opens windows, drags one to the edges (snap), keyboard snap, minimise/restore, close, z-order
//   apps     every page app opens in a sandboxed frame: sandbox attribute, loaded state, no console errors; error state on a missing page
//   keys     desktop shortcuts do not fire while an app has focus, and typing in a note never triggers them
//   persist  layout survives a reload (heavy apps come back minimised and unloaded), corrupt storage resets cleanly
//   phone    390x844 touch: windows full screen, 44px tap targets, no horizontal overflow
//   room     the room's monitor: ONE click zooms in, the desktop is ready, esc/exit returns
import { launch } from './cdp.mjs';
import fs from 'node:fs';
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const SHOTS = arg('shots'), only = (arg('only') || 'boot,wm,apps,files,keys,persist,phone,room').split(',');
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) fails++; };
const shot = async (b, n) => { if (SHOTS) await b.shot(`${SHOTS}/${n}.png`); };
const ev = (b, s) => b.eval(s);
const noErr = (b, label) => ok(!b.errors.filter(e => !/favicon|ResizeObserver/i.test(String(e))).length, `${label}: no console errors ${b.errors.length ? JSON.stringify(b.errors.slice(0, 2)).slice(0, 200) : ''}`);
const rectOf = (b, id) => ev(b, `(()=>{const w=N0Desktop.wm.get(${JSON.stringify(id)});const r=w.el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,mode:w.mode,snap:w.snap,min:w.min}})()`);
const drag = async (b, x0, y0, x1, y1) => { await b.mouse('mouseMoved', x0, y0); await b.mouse('mousePressed', x0, y0); for (let i = 1; i <= 8; i++) { await b.mouse('mouseMoved', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await b.sleep(16); } await b.mouse('mouseReleased', x1, y1); await b.sleep(150); };
const boot = async (b, q = '?boot=0') => { await b.open('/desktop.html' + q, '!!window.N0Desktop'); await b.sleep(250); };

if (only.includes('boot')) {
  console.log('boot');
  const b = await launch({ width: 1280, height: 800 });
  const t0 = Date.now(); await b.open('/desktop.html', '!!window.N0Desktop'); const tReady = Date.now() - t0;
  ok(tReady < 2500, `desktop script ready in ${tReady} ms`);
  await b.sleep(900); ok(await ev(b, '!document.getElementById("boot")'), 'boot overlay is gone within a second');
  ok(await ev(b, 'document.querySelectorAll("#dock [data-app]").length') >= 11, 'dock lists the curated apps');
  ok(await ev(b, 'document.querySelectorAll("#icons .desktop-icon").length') === 4, 'desktop icons present');
  ok(await ev(b, 'getComputedStyle(document.body).overflow') === 'hidden', 'no page scroll');
  await shot(b, 'desktop-boot'); noErr(b, 'boot'); b.close();
}
if (only.includes('wm')) {
  console.log('window manager');
  const b = await launch({ width: 1280, height: 800 }); await boot(b);
  await ev(b, `N0Desktop.open('files');N0Desktop.open('settings');N0Desktop.open('about')`); await b.sleep(400);
  let ws = JSON.parse(await ev(b, 'JSON.stringify(N0Desktop.windows())')); ok(ws.length === 3, '3 windows open');
  ok(await ev(b, 'N0Desktop.wm.active.app') === 'about', 'last opened has focus');
  const z = await ev(b, 'JSON.stringify(N0Desktop.wm.all().map(w=>[w.app,+w.el.style.zIndex]))'); const zs = JSON.parse(z).map(x => x[1]); ok(new Set(zs).size === 3, 'distinct z-order ' + z);
  // drag the About window by its title bar to the left edge -> half screen
  let r = await rectOf(b, 'about'); await drag(b, r.x + r.w / 2, r.y + 14, 2, 300); r = await rectOf(b, 'about');
  ok(r.snap === 'left' && Math.abs(r.w - 640) <= 1 && r.x === 0, `drag to left edge snaps left half (${JSON.stringify(r)})`);
  await shot(b, 'wm-snap-left');
  await ev(b, `N0Desktop.wm.focus('settings')`); r = await rectOf(b, 'settings'); await drag(b, r.x + r.w / 2, r.y + 14, 1278, 300); r = await rectOf(b, 'settings');
  ok(r.snap === 'right' && r.x === 640, 'drag to right edge snaps right half'); await shot(b, 'wm-snap-both');
  // drag out of a snap restores the floating size
  r = await rectOf(b, 'settings'); await drag(b, r.x + r.w / 2, r.y + 14, 700, 250); r = await rectOf(b, 'settings'); ok(r.mode === 'normal' && r.w < 640, `dragging out of a snap restores the floating size (${r.w})`);
  // top edge -> zoom, corner -> quarter
  r = await rectOf(b, 'files'); await ev(b, `N0Desktop.wm.focus('files')`); await drag(b, r.x + r.w / 2, r.y + 14, 640, 3); r = await rectOf(b, 'files'); ok(r.mode === 'max' && r.w === 1280, 'drag to the top edge zooms');
  await ev(b, `N0Desktop.wm.toggleMax(N0Desktop.wm.get('files'))`); r = await rectOf(b, 'files'); ok(r.mode === 'normal' && r.w < 1280, 'zoom toggles back');
  // keyboard snap (focus is on the desktop document)
  await ev(b, `N0Desktop.wm.focus('files',{moveFocus:false});document.body.focus()`); await b.key('ArrowLeft', 'keyDown'); await b.key('ArrowLeft', 'keyUp');
  await ev(b, `document.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight',key:'ArrowRight',altKey:true,bubbles:true,cancelable:true}))`); r = await rectOf(b, 'files'); ok(r.snap === 'right', 'Alt+Right snaps the focused window right');
  // minimise / restore / close
  await ev(b, `N0Desktop.wm.minimize(N0Desktop.wm.get('files'))`); await b.sleep(350); r = await rectOf(b, 'files'); ok(r.min && await ev(b, 'getComputedStyle(N0Desktop.wm.get("files").el).display') === 'none', 'minimise hides the window');
  await ev(b, `document.querySelector('#dock [data-app=files]').click()`); await b.sleep(350); ok(!(await rectOf(b, 'files')).min, 'dock click restores it');
  // resize: drag the south-east corner
  await ev(b, `N0Desktop.wm.toggleMax(N0Desktop.wm.get('about'));N0Desktop.wm.toggleMax(N0Desktop.wm.get('about'))`); r = await rectOf(b, 'about'); const w0 = r.w; await drag(b, r.x + r.w - 4, r.y + r.h - 4, r.x + r.w + 80, r.y + r.h + 40); r = await rectOf(b, 'about'); ok(r.w > w0 && r.mode === 'normal', 'corner drag resizes');
  // windows never leave the work area
  await ev(b, `N0Desktop.wm.all().forEach(w=>{w.rect={x:-900,y:-900,w:9999,h:9999}});N0Desktop.wm.relayout()`);
  const inside = await ev(b, `N0Desktop.wm.all().every(w=>{const r=w.el.getBoundingClientRect();return r.left>=0&&r.top>=28&&r.right<=innerWidth+1&&r.bottom<=innerHeight})`); ok(inside, 'windows are always clamped inside the screen');
  await ev(b, `N0Desktop.close('settings')`); await b.sleep(300); ok(await ev(b, '!N0Desktop.wm.get("settings")'), 'close removes the window');
  noErr(b, 'wm'); b.close();
}
if (only.includes('apps')) {
  console.log('apps');
  const b = await launch({ width: 1280, height: 800 }); await boot(b);
  const ids = JSON.parse(await ev(b, 'JSON.stringify(N0Desktop.wm&&[...document.querySelectorAll("#dock [data-app]")].map(x=>x.dataset.app))'));
  const pages = ['studio', 'effects', 'camera', 'lab', '3d', 'character', 'nodes', 'core', 'afterhours'];
  for (const id of pages) ok(ids.includes(id), `dock has ${id}`);
  for (const id of pages) {
    b.errors.length = 0; await ev(b, `N0Desktop.open(${JSON.stringify(id)})`);
    if(id==='core')await ev(b,`document.querySelector('input[type=password]').value='Kloof-409';document.querySelector('.dialog form').requestSubmit()`);
    let st = ''; for (let i = 0; i < 80 && st !== 'ready' && st !== 'error'; i++) { await b.sleep(250); st = await ev(b, `N0Desktop.wm.get(${JSON.stringify(id)}).body.querySelector('.appframe').dataset.state`); }
    await b.sleep(id === 'core' || id === 'afterhours' || id === '3d' ? 2500 : 800);
    const sb = await ev(b, `N0Desktop.wm.get(${JSON.stringify(id)}).body.querySelector('iframe').getAttribute('sandbox')`);
    ok(st === 'ready', `${id}: loaded (${st})`); ok(/allow-scripts/.test(sb) && !/top-navigation/.test(sb), `${id}: sandbox="${sb}"`);
    noErr(b, id); await shot(b, 'app-' + id);
    await ev(b, `N0Desktop.wm.minimize(N0Desktop.wm.get(${JSON.stringify(id)}))`); await b.sleep(250);
  }
  const all = JSON.parse(await ev(b, 'JSON.stringify(N0Desktop.sandboxes())')); ok(all.length >= pages.length && all.every(s => s.sandbox && !/top-navigation/.test(s.sandbox)), `every iframe (${all.length}) carries a sandbox attribute without top-navigation`);
  // an app with no sandbox same-origin must not read the desktop (prove isolation for a non-storage app: simulate)
  await ev(b, `(()=>{const f=document.createElement('iframe');f.id='iso';f.setAttribute('sandbox','allow-scripts');f.srcdoc='<script>try{parent.document.title;document.title=\"leak\"}catch(e){document.title=\"blocked\"}<\\/script>';document.body.append(f)})()`); await b.sleep(500);
  ok(await ev(b, 'document.title') !== 'leak', 'a frame without allow-same-origin cannot touch the desktop');
  // error state for a page that does not exist
  await ev(b, `N0Desktop.apps.push({id:'ghost',kind:'page',name:'Ghost',icon:'note',url:'does-not-exist.html',needs:[],size:[420,300]});N0Desktop.open('ghost')`);
  let gs = ''; for (let i = 0; i < 40 && gs !== 'error'; i++) { await b.sleep(250); gs = await ev(b, `N0Desktop.wm.get('ghost').body.querySelector('.appframe').dataset.state`); }
  ok(gs === 'error' && await ev(b, `/did not start/.test(N0Desktop.wm.get('ghost').body.querySelector('.apperror').textContent)`), 'a missing page shows the error state, not a blank window'); await shot(b, 'app-error');
  ok(await ev(b, `[...N0Desktop.wm.get('ghost').body.querySelectorAll('.apperror button')].map(x=>x.textContent).join()`) === 'Try again,Open in a new tab', 'the error state offers Try again and Open in a new tab');
  noErr(b, 'apps'); b.close();
}
if (only.includes('files')) {
  console.log('files and recent');
  const b = await launch({ width: 1280, height: 800 }); await boot(b);
  await ev(b, `new Promise(res=>{const r=indexedDB.open('n0ise-core',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{const tx=r.result.transaction('kv','readwrite'),s=tx.objectStore('kv');s.put({id:'p1',manifest:{name:'Harbour level',template:'sandbox'},scenes:{main:{}},updated:Date.now()-5000},'project:p1');s.put({project:'p1',projectName:'Harbour level',slot:1,at:Date.now()-1000,label:'Before the jump'},'savemeta:p1:1');tx.oncomplete=()=>res(1)}})`);
  await ev(b, `localStorage.setItem('n0.save.default',JSON.stringify({v:1,wallet:420,stats:{playSeconds:1800}}))`);
  await ev(b, `N0Desktop.open('files','projects')`); await b.sleep(900);
  const names = JSON.parse(await ev(b, `JSON.stringify([...document.querySelectorAll('.file .fname')].map(x=>x.textContent))`)); ok(names.includes('Harbour level'), 'Files > Projects lists the Core project: ' + names);
  await ev(b, `N0Desktop.wm.get('files').setPlace('saves')`); await b.sleep(200);
  const sv = JSON.parse(await ev(b, `JSON.stringify([...document.querySelectorAll('.file .fname')].map(x=>x.textContent))`)); ok(sv.includes('Before the jump') && sv.includes('default'), 'Files > Saves lists a Core slot and the game save: ' + sv);
  await ev(b, `N0Desktop.wm.get('files').setPlace('recent')`); await b.sleep(200);
  ok(JSON.parse(await ev(b, `JSON.stringify([...document.querySelectorAll('.file .fname')].map(x=>x.textContent))`)).includes('Harbour level'), 'Recent includes it');
  await ev(b, `N0Desktop.wm.get('files').setPlace('templates')`); await b.sleep(500);
  ok(await ev(b, `document.querySelectorAll('.file').length`) > 0, 'Templates list loads from projects/starters.json');
  await ev(b, `document.querySelector('.file').click()`); ok(await ev(b, `[...document.querySelectorAll('.toolbar button')].some(x=>/Open in n0ise/.test(x.textContent)&&!x.disabled)`), '"Open in n0ise" enables once an item is selected'); await shot(b, 'files-templates');
  const opened = await ev(b, `(()=>{let u=null;const o=window.open;window.open=(a)=>{u=a;return null};[...document.querySelectorAll('.toolbar button')].find(x=>/Open in n0ise/.test(x.textContent)).click();document.querySelector('input[type=password]').value='Kloof-409';document.querySelector('.dialog form').requestSubmit();window.open=o;return u})()`);
  ok(/^http:\/\/127\.0\.0\.1:\d+\/core\.html/.test(opened || ''), 'Open in n0ise opens the local Core page: ' + opened);
  noErr(b, 'files'); b.close();
}
if (only.includes('keys')) {
  console.log('keyboard isolation');
  const b = await launch({ width: 1280, height: 800 }); await boot(b);
  await ev(b, `N0Desktop.open('notes')`); await b.sleep(300);
  await ev(b, `N0Desktop.wm.get(N0Desktop.wm.active.id).content.focus()`);
  const n0 = await ev(b, 'N0Desktop.wm.count()');
  for (const ch of 'hello') { await b.key(ch); }
  ok(await ev(b, 'document.activeElement.tagName') === 'TEXTAREA' && (await ev(b, 'document.activeElement.value')).includes('hello'), 'typing in a note reaches the note');
  ok(await ev(b, 'N0Desktop.wm.count()') === n0, 'typing letters does not trigger desktop shortcuts');
  await ev(b, `N0Desktop.open('lab')`); let st = ''; for (let i = 0; i < 60 && st !== 'ready'; i++) { await b.sleep(250); st = await ev(b, `N0Desktop.wm.get('lab').body.querySelector('.appframe').dataset.state`); }
  await ev(b, `N0Desktop.wm.get('lab').content.focus()`); await b.sleep(200);
  ok(await ev(b, 'document.activeElement.tagName') === 'IFRAME', 'focus moved into the app frame');
  const before = await ev(b, 'N0Desktop.wm.count()');
  await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'w', code: 'KeyW', modifiers: 1, windowsVirtualKeyCode: 87 }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'w', code: 'KeyW', modifiers: 1, windowsVirtualKeyCode: 87 });
  await b.sleep(300); ok(await ev(b, 'N0Desktop.wm.count()') === before, 'Alt+W typed inside an app does not close its window');
  await ev(b, `document.activeElement.blur();document.body.focus()`);
  await ev(b, `document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyK',key:'k',ctrlKey:true,bubbles:true,cancelable:true}))`); await b.sleep(200);
  ok(await ev(b, '!!document.querySelector(".dialog.launcher")') && await ev(b, 'document.activeElement.type') === 'search', 'Ctrl+K opens the launcher with the search field focused'); await shot(b, 'launcher');
  await ev(b, `document.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true,cancelable:true}))`); ok(await ev(b, '!document.querySelector(".dialog")'), 'Esc closes it');
  noErr(b, 'keys'); b.close();
}
if (only.includes('persist')) {
  console.log('persistence');
  const b = await launch({ width: 1280, height: 800 }); await boot(b);
  await ev(b, `localStorage.removeItem('n0ise.desktop')`); await boot(b);
  await ev(b, `N0Desktop.open('files');N0Desktop.open('settings');N0Desktop.open('core');document.querySelector('input[type=password]').value='Kloof-409';document.querySelector('.dialog form').requestSubmit();N0Desktop.store.state.wall=3;N0Desktop.wm.snapTo(N0Desktop.wm.get('settings'),'right');N0Desktop.store.flush()`); await b.sleep(500);
  await boot(b);
  const ws = JSON.parse(await ev(b, 'JSON.stringify(N0Desktop.windows())'));
  ok(ws.map(w => w.app).join() === 'files,settings', 'windows restored in stacking order: ' + ws.map(w => w.app));
  ok(ws.find(w => w.app === 'settings').snap === 'right', 'snap state restored'); ok(await ev(b, 'N0Desktop.state().wall') === 3, 'wallpaper restored');
  ok(!ws.some(w=>w.app==='core')&&!await ev(b,'!!N0Desktop.wm.get("core")'), 'Core stays locked on restore');
  // the page saves on pagehide, so freeze that before planting a hostile record and navigating
  await ev(b, `N0Desktop.store.flush=()=>false;localStorage.setItem('n0ise.desktop','{broken')`); await boot(b); ok(await ev(b, 'N0Desktop.windows().length') === 0 && await ev(b, 'N0Desktop.state().v') === 1, 'corrupt storage resets to a clean desktop');
  await ev(b, `N0Desktop.store.flush=()=>false;localStorage.setItem('n0ise.desktop',JSON.stringify({v:99,wall:5}))`); await boot(b); await ev(b, `N0Desktop.open('about')`); await b.sleep(500); ok(JSON.parse(await ev(b, `localStorage.getItem('n0ise.desktop')`)).v === 99, 'a newer saved record is never overwritten');
  noErr(b, 'persist'); b.close();
}
if (only.includes('phone')) {
  console.log('phone');
  const b = await launch({ width: 390, height: 844, mobile: true });
  await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await boot(b);
  await ev(b, `N0Desktop.open('files');N0Desktop.open('settings')`); await b.sleep(500); await shot(b, 'phone-windows');
  const r = await rectOf(b, 'settings'); const wk = JSON.parse(await ev(b, 'JSON.stringify(N0Desktop.wm.topWindow?{x:0}:0)'));
  ok(r.w === 390 && r.x === 0, 'window fills the screen width on a phone'); ok(await ev(b, 'document.scrollingElement.scrollWidth <= innerWidth'), 'no horizontal overflow');
  const small = JSON.parse(await ev(b, `JSON.stringify([...document.querySelectorAll('#menubar button,.dock button,.traffic button,.tbtools button,.desktop-icon,.win .toolbar button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&(r.width<43.5||r.height<43.5)}).map(e=>e.className+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)))`));
  ok(small.length === 0, `all desktop controls are at least 44px: ${small.join(' ')}`);
  ok(await ev(b, 'matchMedia("(pointer:coarse)").matches'), 'emulated touch device');
  await ev(b, `document.querySelector('#dock [data-app=studio]').click()`); await b.sleep(2500); await shot(b, 'phone-studio');
  ok(await ev(b, 'N0Desktop.wm.get("studio").body.querySelector(".appframe").dataset.state') === 'ready', 'Studio opens on the phone');
  // tap the close dot (touch)
  const c = JSON.parse(await ev(b, `JSON.stringify((()=>{const r=N0Desktop.wm.get('studio').el.querySelector('.traffic .close').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})())`));
  await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1] }] }); await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await b.sleep(400);
  ok(await ev(b, '!N0Desktop.wm.get("studio")'), 'tapping the close dot closes the window');
  noErr(b, 'phone'); b.close();
}
if (only.includes('room')) {
  console.log('room (headless software GL renders the room at a few fps, so waits are generous and camera tweens look slow: real devices run them in about a second)');
  const b = await launch({ width: 900, height: 560 });
  await b.open('/desktop.html?boot=0', '!!window.N0Desktop'); await ev(b, `localStorage.setItem('n0ise-quality','low')`);
  await b.open('/index.html?room', '!!window.N0ISE_ROOM'); await b.sleep(2500);
  const until = async (st, ms = 90000) => { const t = Date.now(); let s = ''; while (Date.now() - t < ms && (s = await ev(b, 'N0ISE_ROOM.state()')) !== st) await b.sleep(150); return s; };
  ok(await until('room', 30000) === 'room', 'room is up'); await shot(b, 'room');
  const [mx, my] = JSON.parse(await ev(b, 'JSON.stringify(N0ISE_ROOM.monitorXY())'));
  await b.click(mx, my); await b.sleep(150);
  const st1 = await ev(b, 'N0ISE_ROOM.state()');
  ok(st1 === 'zoom', 'ONE click on the monitor starts the zoom at once (no booting state, no second click): ' + st1);
  ok(await ev(b, 'document.getElementById("hint").textContent') === 'powering on…', 'immediate feedback: the hint says powering on');
  ok(await until('site') === 'site', 'the zoom lands on the monitor'); await b.sleep(1200);
  ok(await ev(b, 'document.getElementById("site").src.includes("desktop.html")'), 'the monitor shows desktop.html');
  ok(await ev(b, '(()=>{try{return !!document.getElementById("site").contentWindow.N0Desktop}catch(e){return false}})()'), 'the desktop is running inside the monitor');
  ok(await ev(b, 'document.getElementById("site").contentWindow.document.getElementById("boot")===null'), 'the desktop finished booting before the zoom ended (preloaded)'); await shot(b, 'room-monitor');
  await ev(b, `document.getElementById("site").contentWindow.N0Desktop.open('files')`); await b.sleep(800); await shot(b, 'room-monitor-files');
  ok(await ev(b, 'document.querySelector("#crt").classList.contains("vis")'), 'monitor glass is visible');
  ok(await ev(b, 'N0ISE_ROOM.scene.getObjectByName("Room CRT preview")?.visible===false'), 'live glass covers one aperture, not the 3D preview');
  ok(await ev(b, 'N0ISE_ROOM.scene.getObjectByName("Room CRT preview")?.castShadow===false'), 'the physical CRT housing casts the shadow, not the masked preview');
  ok(await ev(b, 'getComputedStyle(document.querySelector("#tube .scan")).display!=="none" && !getComputedStyle(document.querySelector("#tube")).boxShadow.includes("0px 0px 0px 2px")'), 'scanlines remain without the hard second outline');
  await ev(b, `document.getElementById('btnFull').click()`);
  ok(await ev(b, 'getComputedStyle(document.querySelector("#tube")).boxShadow==="none"'), 'fit stays borderless');
  await ev(b, `document.getElementById('btnFull').click();document.getElementById('btnCrt').click()`);
  ok(await ev(b, 'getComputedStyle(document.querySelector("#tube .scan")).display==="none"'), 'CRT off still exposes the flat desktop');
  await ev(b, `document.getElementById('btnCrt').click();document.getElementById('btnRoom').click()`);
  ok(await until('room') === 'room', 'the room button returns to the room');
  ok(await ev(b, 'N0ISE_ROOM.scene.getObjectByName("Room CRT preview")?.visible===true'), 'the curved Room preview returns after closing the desktop');
  await ev(b, 'N0ISE_ROOM.enterMonitor()'); await until('site'); await b.sleep(500);
  await ev(b, `document.getElementById("site").contentWindow.document.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}))`); await b.sleep(300);
  await ev(b, `document.getElementById("site").contentWindow.N0Desktop.wm.all().forEach(w=>document.getElementById("site").contentWindow.N0Desktop.close(w.id))`); await b.sleep(400);
  await ev(b, `document.getElementById("site").contentWindow.document.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}))`);
  ok(await until('room') === 'room', 'Esc on an empty desktop returns to the room');
  noErr(b, 'room'); b.close();
}
console.log(fails ? `\n${fails} check(s) failed` : '\nall desktop checks passed'); process.exit(fails ? 1 : 0);
