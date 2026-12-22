// Real Chromium regression. CHROME=/path/to/chrome node tools/core-startup-browser.mjs [--shots=dir] [--only=window,graphics,room]
// Room auth is tested only up to Cancel and a rejected value. The separate fixture mounts the
// genuine window component as it runs after authorization; it never opens a gated window.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { launch } from './cdp.mjs';

const shots = process.argv.find(a => a.startsWith('--shots='))?.slice(8);
const only = (process.argv.find(a => a.startsWith('--only='))?.slice(7) || 'window,graphics,room').split(',');
if (shots) await mkdir(shots, { recursive: true });
const shot = async (b, name) => { if (shots) await b.shot(join(shots, name + '.png')); };
const eventually = async (b, expression, message, ms = 35000) => {
  const until = Date.now() + ms;
  do { if (await b.eval(`Boolean(${expression})`) === true) return; await b.sleep(85); } while (Date.now() < until);
  throw new Error(message + ': ' + JSON.stringify(await b.eval(expression)));
};
const img = `document.querySelector('iframe[data-app="core"]')`;
const d = `${img}.contentDocument`, w = `${img}.contentWindow`;
const boot = `${d}.documentElement.dataset.coreBoot`;
const fixture = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/ui/desktop.css"><main id="host" style="position:absolute;inset:32px"></main><script type="module">import {mountPage} from '/src/desktop/frame.js';import {byId} from '/src/desktop/apps.js';const start=new URL(location.href).searchParams.get('start');const app=byId('core');window.host=mountPage(document.getElementById('host'),{...app,url:app.url+(start?'?start='+encodeURIComponent(start):'')});host.show();</script>`;
let wasmPending = false, doHold = true, denyModule = false, resume;
const hold = new Promise(resolve => { resume = resolve; });
const request = async (req,res) => {
  const { pathname } = new URL(req.url, 'http://local.test');
  if (pathname === '/__core-window-test.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(fixture); return true; }
  if (pathname === '/assets/core.js' && denyModule) { res.writeHead(503); res.end('Module deliberately unavailable'); return true; }
  if (pathname === '/assets/engine/n0engine_bg.wasm' && doHold) { wasmPending = true; await hold; }
  return false;
};
const withBrowser = async (opts, fn) => {
  const b = await launch(opts);
  try { await b.send('Network.enable'); await b.send('Network.setBypassServiceWorker', { bypass: true }); await b.send('Network.setCacheDisabled', { cacheDisabled: true }); await b.send('Network.setBlockedURLs', {urls:['https://*','http://*.github.io/*']}); await fn(b); }
  finally { b.close(); }
};

if (only.includes('window')) await withBrowser({ width: 1280, height: 800, request }, async b => {
  try {
    await b.open('/__core-window-test.html', '!!window.host');
    await eventually(b, `${d}.readyState==='complete'`, 'frame did not reach HTML load');
    assert.equal(wasmPending, true, 'the real WASM is held');
    assert.equal(await b.eval('host.state'), 'starting', 'HTML load is not Core ready');
    assert.equal(await b.eval(`!!${w}.n0`), false);
    assert.equal(await b.eval(`${d}.getElementById('core-startup-status').textContent`), 'Loading the engine…');
    assert.equal(await b.eval(`!${d}.getElementById('core-startup').hidden`), true);
    assert.equal(await b.eval(`getComputedStyle(${img}).visibility`), 'visible');
    await shot(b, '01-real-wasm-held');
    doHold = false; resume();
    await eventually(b, `host.state==='ready' && ${boot}==='ready' && !!${w}.n0?.xmb`, 'real XMB did not mount');
    assert.equal(await b.eval(`${d}.getElementById('core-startup').hidden`), true);
    await shot(b, '02-launcher-open');
    console.log('ok embedded HTML load reveals real progress until XMB mounts');

    denyModule = true;
    await b.open('/__core-window-test.html?start=project%3Ablank-level', '!!window.host');
    await eventually(b, `host.state==='error'`, 'missing Core module did not surface an error');
    assert.match(await b.eval(`document.querySelector('.apperror').textContent`), /Core did not start.*could not finish starting/i);
    assert.equal(await b.eval(`new URL(host.url).searchParams.get('start')`), 'project:blank-level');
    assert.equal(await b.eval(`JSON.stringify([...document.querySelectorAll('.apperror button')].map(x=>x.textContent))`), JSON.stringify(['Try again','Open in a new tab']));
    await shot(b, '03-recoverable-window-error');
    denyModule = false;
    const point = await b.eval(`(()=>{const retry=document.querySelector('.apperror .primary');retry.focus();const r=retry.getBoundingClientRect();return {focused:document.activeElement===retry,width:r.width,height:r.height,x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    assert.equal(point.focused, true, 'Retry can receive keyboard focus');
    assert.ok(point.width>=44 && point.height>=44, 'Retry has a readable hit area');
    await b.click(point.x, point.y);
    try { await eventually(b, `host.state==='ready' && ${boot}==='ready' && !${w}.n0?.app?.ui?.startOpen`, 'Retry did not open the requested Blank project'); }
    catch (e) { console.error(await b.eval(`JSON.stringify({host:host.state,boot:${boot},scene:${w}.n0?.app?.name,xmb:!!${w}.n0?.xmb,notice:document.querySelector('.apperror').textContent})`)); console.error(b.errors.slice(-4)); throw e; }
    assert.equal(await b.eval(`new URL(${w}.location.href).searchParams.get('start')`), 'project:blank-level');
    assert.equal(await b.eval(`${w}.n0.xmb.isOpen`), false);
    console.log('ok focusable Retry keeps the selected Blank project route');
  } finally { resume(); denyModule = false; }
});

if (only.includes('graphics')) await withBrowser({ width: 1100, height: 760, args: ['--disable-webgl'] }, async b => {
  await b.open('/core.html', `document.documentElement.dataset.coreBoot==='error'`);
  assert.match(await b.eval(`document.getElementById('core-startup-status')?.textContent`), /WebGL 2/);
  assert.equal(await b.eval(`document.getElementById('core-startup-actions').hidden`), false);
  assert.equal(await b.eval(`document.querySelector('#core-startup-actions a').getAttribute('href')`), 'hub.html');
  await shot(b, '04-direct-graphics-failure');
  console.log('ok direct Core names the graphics problem and offers Retry/Back');
});

// Check unchanged Room -> Orchard default entry and beta denial without using any credential.
if (only.includes('room')) await withBrowser({ width: 900, height: 560 }, async b => {
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('n0ise-quality','low'); } catch {}` });
  assert.equal(await b.open('/index.html?room', `window.N0ISE_ROOM?.state()==='room' && !document.getElementById('splash')`), true, 'Room finished opening and no splash intercepts the monitor');
  const point = JSON.parse(await b.eval('JSON.stringify(N0ISE_ROOM.monitorXY())'));
  await b.click(...point);
  const desk = `document.getElementById('site').contentDocument`;
  await eventually(b, `window.N0ISE_ROOM?.state()==='site' && ${desk}.querySelector('#dock [data-app="core"]')`, 'Room monitor did not open Orchard', 90000);
  const dockPoint = JSON.parse(await b.eval(`JSON.stringify((()=>{const site=document.getElementById('site'), ir=site.getBoundingClientRect(), r=${desk}.querySelector('#dock [data-app="core"]').getBoundingClientRect();return [ir.x+(r.x+r.width/2)*ir.width/site.clientWidth,ir.y+(r.y+r.height/2)*ir.height/site.clientHeight]})())`));
  await b.click(...dockPoint);
  await eventually(b, `${desk}.querySelector('input[type="password"]')`, 'Core gate did not open');
  assert.equal(await b.eval(`!!${desk}.querySelector('iframe[data-app="core"]')`), false);
  await b.eval(`(()=>{const password=${desk}.querySelector('input[type="password"]');password.value='invalid test value';password.form.requestSubmit();})()`);
  assert.equal(await b.eval(`!!${desk}.querySelector('iframe[data-app="core"]')`), false);
  assert.match(await b.eval(`${desk}.querySelector('.dialog').textContent`), /Incorrect password/);
  await b.eval(`[...${desk}.querySelectorAll('.dialog button')].find(b=>b.textContent==='Cancel').click()`);
  assert.equal(await b.eval(`!!${desk}.querySelector('.dialog,iframe[data-app="core"]')`), false);
  await shot(b, '05-room-after-cancel');
  console.log('ok real Room monitor reaches desktop; rejection and Cancel never start Core');
});
