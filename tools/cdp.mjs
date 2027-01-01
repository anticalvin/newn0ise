// Tiny Chrome DevTools driver for Core: serves the repo, starts headless Chrome (software GL by default), evaluates code in the page, takes screenshots and
// samples frame times. Used by the AFTER HOURS play-tests; the same pieces core-smoke.mjs uses, factored so a script can drive the real page step by step.
//   const b = await launch({ width: 1280, height: 720 }); await b.open('/core.html?project=after-hours'); await b.eval('n0.app.fps'); await b.shot('out.png'); await b.close();
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const root = fileURLToPath(new URL('..', import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.n0project': 'application/zip' };

export async function launch({ width = 1280, height = 720, gl = 'swiftshader', mobile = false, args = [], request } = {}) {
  const chrome = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
  if (!chrome) throw new Error('No Chrome found. Set CHROME=/path/to/chrome.');
  const srv = createServer(async (q, r) => { try { if (request && await request(q, r)) return; const p = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/, ''); const b = await readFile(join(root, p.endsWith('/') ? p + 'index.html' : p)); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end('nf'); } });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port, prof = mkdtempSync(join(tmpdir(), 'n0cdp-'));
  const glArgs = gl === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-gl=angle'];
  const proc = spawn(chrome, ['--headless=new', '--no-sandbox', ...glArgs, '--ignore-gpu-blocklist', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--hide-scrollbars', '--mute-audio', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--autoplay-policy=no-user-gesture-required', ...args, 'about:blank'], { stdio: 'ignore' });
  if(!process.listenerCount('SIGTERM'))for(const [sig,code] of [['SIGTERM',143],['SIGINT',130],['SIGHUP',129]])process.once(sig,()=>process.exit(code));   // a stopped script must take its browser with it
  process.on('exit',()=>{for(let i=0;i<5;i++)try{proc.kill('SIGKILL');rmSync(prof,{recursive:true,force:true,maxRetries:4,retryDelay:120});break;}catch(e){/* Chrome is still letting go of a file */}});   // the throwaway profile is ~100 MB: never leave it behind
  let port = 0; for (let i = 0; i < 240 && !port; i++) { await new Promise(r => setTimeout(r, 250)); try { port = +readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { /* not yet */ } }
  if (!port) { proc.kill(); srv.close(); throw new Error('Chrome did not start'); }
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const wait = new Map(), errors = [], logs = [];
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m.result || m.error); wait.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text).split('\n').slice(0, 3).join(' | '));
    if (m.method === 'Runtime.consoleAPICalled') { const t = (m.params.args || []).map(a => a.value !== undefined ? a.value : a.description).join(' ').slice(0, 300); if (m.params.type === 'error') errors.push('console.error: ' + t); else logs.push(m.params.type + ': ' + t); } });
  const send = (method, params = {}) => new Promise(ok => { const i = ++id; wait.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  const b = {
    base, errors, logs, send,
    /* hear about a protocol event, such as Debugger.paused */
    on(method, fn) { ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.method === method) fn(m.params); }); },
    // Network emulation applies to the page target, not necessarily the service worker.
    async stopServing() {
      if (!srv.listening) return;
      await new Promise(resolve => { srv.close(resolve); srv.closeAllConnections(); });
    },
    sleep: ms => new Promise(r => setTimeout(r, ms)),
    async eval(expr, timeout = 120000) { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout }); if (r.exceptionDetails) return 'threw: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text); return r.result && r.result.value; },
    async open(url, ready = '!!(window.n0&&window.n0.app&&window.n0.app.phys&&(window.n0.app.phys.ready||window.n0.app.phys.failed))') { errors.length = 0; logs.length = 0; await send('Page.navigate', { url: base + url }); for (let i = 0; i < 160; i++) { await b.sleep(500); if (await b.eval(ready)) return true; } return false; },
    async shot(file, clip) { const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); await writeFile(file, Buffer.from(r.data, 'base64')); return file; },
    async key(key, type = 'keyDown', code) { const map = { ' ': 'Space' }; await send('Input.dispatchKeyEvent', { type, key, code: code || map[key] || (key.length === 1 ? 'Key' + key.toUpperCase() : key), text: type === 'keyDown' && key.length === 1 ? key : undefined, windowsVirtualKeyCode: key.length === 1 ? key.toUpperCase().charCodeAt(0) : undefined }); },
    async hold(key, ms) { await b.key(key, 'keyDown'); await b.sleep(ms); await b.key(key, 'keyUp'); },
    async tap(key) { await b.hold(key, 70); },
    async mouse(type, x, y, button = 'left') { await send('Input.dispatchMouseEvent', { type, x, y, button, buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }); },
    async click(x, y) { await b.mouse('mouseMoved', x, y); await b.mouse('mousePressed', x, y); await b.mouse('mouseReleased', x, y); },
    close() { try { ws.close(); } catch (e) { /* closed */ } proc.kill(); srv.close(); },
  };
  return b;
}
