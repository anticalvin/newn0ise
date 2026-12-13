// Core frame-rate and CPU profile in a real (GPU) headless Chrome: node tools/core-profile.mjs [/core.html?start=coast] [seconds] [--sw]
// Prints the rAF cadence (median, p95, worst), renderer counters and the top self-time functions from a CDP CPU profile. The in-app browser pane throttles requestAnimationFrame
// when it is hidden, so FPS read there is not reliable; this script is.   Needs Chrome (CHROME=/path/to/chrome).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const root = fileURLToPath(new URL('..', import.meta.url)), args = process.argv.slice(2).filter(a => !a.startsWith('--')), url = args[0] || '/core.html?start=coast', secs = +args[1] || 6, sw = process.argv.includes('--sw');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p));
if (!chrome) { console.error('core-profile: no Chrome found'); process.exit(1); }
const srv = createServer(async (q, r) => { try { const p = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/, ''); const b = await readFile(join(root, p.endsWith('/') ? p + 'index.html' : p)); r.writeHead(200, { 'content-type': MIME[extname(p)] || 'application/octet-stream' }); r.end(b); } catch (e) { r.writeHead(404); r.end('nf'); } });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port, prof = mkdtempSync(join(tmpdir(), 'n0prof-'));
const proc = spawn(chrome, ['--headless=new', '--no-sandbox', ...(sw ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', '--use-angle=metal']), '--ignore-gpu-blocklist', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--hide-scrollbars', '--mute-audio', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', 'about:blank'], { stdio: 'ignore' });
let port = 0; for (let i = 0; i < 240 && !port; i++) { await new Promise(r => setTimeout(r, 250)); try { port = +readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { } }
const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
let id = 0; const wait = new Map(); ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m.result || m.error); wait.delete(m.id); } });
const send = (method, params = {}) => new Promise(ok => { const i = ++id; wait.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); }), sleep = ms => new Promise(r => setTimeout(r, ms));
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 120000 }); return r.exceptionDetails ? 'threw: ' + r.exceptionDetails.text : r.result.value; };
await send('Runtime.enable'); await send('Page.enable'); await send('Profiler.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: base + url }); for (let i = 0; i < 80; i++) { await sleep(500); if (await ev('!!(window.n0&&n0.app&&n0.app.phys&&n0.app.phys.ready)')) break; } await sleep(2500);
await send('Profiler.setSamplingInterval', { interval: 500 }); await send('Profiler.start');
const frames = await ev(`new Promise(res=>{const d=[];let last=performance.now(),t0=last;const f=t=>{d.push(t-last);last=t;if(t-t0<${secs * 1000})requestAnimationFrame(f);else res(d)};requestAnimationFrame(f)})`);
const { profile } = await send('Profiler.stop'), info = await ev(`(()=>{const r=n0.app.renderer.info.render,tl=n0.telemetry();return {calls:r.calls,triangles:r.triangles,bodies:tl.bodies,entities:tl.entities,pixelRatio:tl.pixelRatio,size:[n0.app.renderer.domElement.width,n0.app.renderer.domElement.height],gpu:(()=>{const g=n0.app.renderer.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');return x&&g.getParameter(x.UNMASKED_RENDERER_WEBGL)})()}})()`);
frames.shift(); const s = [...frames].sort((a, b) => a - b), q = p => s[Math.min(s.length - 1, Math.floor(s.length * p))];
console.log(`${url}  frames ${frames.length} in ${secs}s  median ${q(.5).toFixed(1)} ms (${(1000 / q(.5)).toFixed(1)} fps)  p95 ${q(.95).toFixed(1)} ms  worst ${s[s.length - 1].toFixed(1)} ms`); console.log(JSON.stringify(info));
const self = new Map(), by = new Map(profile.nodes.map(n => [n.id, n])); const dt = profile.timeDeltas; for (let i = 0; i < profile.samples.length; i++) { const n = by.get(profile.samples[i]), k = n.callFrame.functionName + ' ' + n.callFrame.url.split('/').slice(-2).join('/') + ':' + n.callFrame.lineNumber; self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000); }
const total = [...self.values()].reduce((a, b) => a + b, 0); console.log('top self time (ms over the window, % of CPU):'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log('  ' + v.toFixed(0).padStart(6) + '  ' + (100 * v / total).toFixed(1).padStart(5) + '%  ' + (k.length > 100 ? k.slice(0, 100) : k));
ws.close(); proc.kill(); srv.close(); process.exit(0);
