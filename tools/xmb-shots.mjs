// Screenshots of the XMB shell: main menu, pause menu, editor and Projects browser at desktop (1440) and mobile (390).
// Run: node tools/xmb-shots.mjs [outdir]   (default docs/ui/xmb)   Needs Chrome (CHROME=/path/to/chrome). Software GL, so the wave is a still of a running frame.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const root = fileURLToPath(new URL('..', import.meta.url)), OUT = join(root, process.argv[2] || 'docs/ui/xmb');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.webmanifest': 'application/json' };
const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
if (!chrome) { console.error('xmb-shots: no Chrome found. Set CHROME=/path/to/chrome.'); process.exit(1); }
const srv = createServer(async (q, r) => { try { const p = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/, ''); const b = await readFile(join(root, p.endsWith('/') ? p + 'index.html' : p)); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end('nf'); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port;
const prof = mkdtempSync(join(tmpdir(), 'n0xmb-'));
const proc = spawn(chrome, ['--headless=new', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
let port = 0; for (let i = 0; i < 240 && !port; i++) { await new Promise(r => setTimeout(r, 250)); try { port = +readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { /* not yet */ } }
const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
let id = 0; const wait = new Map(); ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m.result || m.error); wait.delete(m.id); } });
const send = (method, params = {}) => new Promise(ok => { const i = ++id; wait.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
await send('Runtime.enable'); await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('n0.core.xmb', JSON.stringify({theme:'auto',wave:true,booted:true}));` });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result && r.result.value; };
const open = async url => { await send('Page.navigate', { url: base + url }); for (let i = 0; i < 80; i++) { await sleep(500); if (await ev('!!(window.n0&&window.n0.app&&window.n0.app.phys&&(window.n0.app.phys.ready||window.n0.app.phys.failed))')) break; } await sleep(1200); };
const shot = async name => { const s = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); console.log('  wrote', name); };
await mkdir(OUT, { recursive: true });
for (const [label, w, h, mob] of [['desktop', 1440, 900, false], ['mobile', 390, 844, true]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mob ? 2 : 1, mobile: mob });
  await open('/core.html'); await ev(`n0.xmb.state.layer==='boot'&&n0.xmb.act('ok')`); await sleep(1500); await shot(label + '-1-main-menu');
  await ev(`(()=>{const x=n0.xmb;x.act('next');x.act('next');return x.categories()[x.state.cat]})()`); await sleep(1500); await shot(label + '-4-projects');
  await open('/core.html?start=blank'); await sleep(1500); await ev(`(async()=>{const a=n0.app;n0.exec({cmd:'asset.place',assetId:a.assets.items.keys().next().value,at:[3,2]});a.setMode('explore');await new Promise(r=>setTimeout(r,500));n0.xmb.toggle();})()`); await sleep(1400); await shot(label + '-2-pause-menu');
  await ev(`n0.xmb.toggle();n0.app.setMode('edit');n0.app.ui.setGroup(4)`); await sleep(1600); await shot(label + '-3-editor');
}
ws.close(); proc.kill(); srv.close();
