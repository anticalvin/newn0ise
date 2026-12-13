// Headless Chrome driver for the generated Core city: serves the repo, boots core.html, builds a seeded city and hands back helpers.
// Always removes its temporary Chrome profile (each one leaks ~250 MB if left behind). `gpu: 'metal'` uses the machine's real GPU; 'sw' is SwiftShader (software GL).
//   `blocks` is the city size (3 or 5); `size` is the viewport [w, h].
//   import {withCity} from './lib/citypage.mjs';  await withCity({seed:7, gpu:'metal'}, async ({ev, send, shot, sleep, info}) => {...});
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {extname, join, normalize} from 'node:path';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../..', import.meta.url));
const MIME = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2'};
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export function chromePath() { return [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && existsSync(p)); }

/** Open a page in headless Chrome (no city yet). fn gets {ev, send, shot, base, errors}. */
export async function withPage({url = '/core.html?start=island&debug=1', gpu = 'metal', size = [1280, 720], mobile = false, dpr = 1, flags = []} = {}, fn) {
  const chrome = chromePath(); if (!chrome) throw new Error('no Chrome (set CHROME=)');
  const srv = createServer(async (q, r) => { try { const p = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^(\.\.[/\\])+/, ''); const b = await readFile(join(root, p.endsWith('/') ? p + 'index.html' : p)); r.writeHead(200, {'content-type': MIME[extname(p)] || 'application/octet-stream'}); r.end(b); } catch (e) { r.writeHead(404); r.end('nf'); } });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port;
  const prof = mkdtempSync(join(tmpdir(), 'n0city-'));
  const proc = spawn(chrome, ['--headless=new', '--no-sandbox', ...(gpu === 'sw' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', '--use-angle=metal']), '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--enable-precise-memory-info', '--remote-debugging-port=0', '--user-data-dir=' + prof, '--hide-scrollbars', '--mute-audio', ...flags, 'about:blank'], {stdio: 'ignore'});
  const errors = [];
  try {
    let port = 0; for (let i = 0; i < 240 && !port; i++) { await sleep(250); try { port = +readFileSync(join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch (e) { /* not yet */ } }
    if (!port) throw new Error('Chrome did not start');
    const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {method: 'PUT'})).json();
    const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
    let id = 0; const wait = new Map();
    ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m.result || m.error); wait.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') errors.push((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text).split('\n')[0]); });
    const send = (method, params = {}) => new Promise(ok => { const i = ++id; wait.set(i, ok); ws.send(JSON.stringify({id: i, method, params})); });
    const ev = async expr => { const r = await send('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true, timeout: 300000}); if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text).split('\n').slice(0, 3).join(' | ')); return r.result.value; };
    const shot = async file => { const {data} = await send('Page.captureScreenshot', {format: 'png'}); if (file) writeFileSync(file, Buffer.from(data, 'base64')); return data; };
    await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', {width: size[0], height: size[1], deviceScaleFactor: dpr, mobile});
    await send('Page.navigate', {url: base + url});
    for (let i = 0; i < 160; i++) { await sleep(500); if (await ev('!!(window.n0&&n0.app&&n0.app.phys&&n0.app.phys.ready)').catch(() => false)) break; }
    return await fn({ev, send, shot, base, errors, sleep});
  } finally { proc.kill('SIGKILL'); srv.close(); await sleep(300); try { rmSync(prof, {recursive: true, force: true, maxRetries: 5}); } catch (e) { /* best effort */ } }
}

/** Boot a seeded generated city. */
export async function withCity({seed = 7, blocks = 5, ...opt} = {}, fn) {
  return withPage(opt, async h => {
    const ok = await h.ev(`(async()=>{await (n0.app.propModels&&n0.app.propModels.load);const r=n0.exec({cmd:'biome.build',biome:'city',seed:${seed},size:${blocks}});if(!r.ok)return JSON.stringify(r);const a=n0.app;for(let i=0;i<200&&!a.lv.rt;i++)await new Promise(r=>setTimeout(r,50));a.ui.hideStart();a.cam.target.copy(a.player.pos);a.rig.snap();await new Promise(r=>setTimeout(r,1200));return true})()`);
    if (ok !== true) throw new Error('city setup failed: ' + ok);
    const view = (x, z, yaw, pitch, dist, y) => h.ev(`(async()=>{const a=n0.app;a.player.respawn(${x},${z},0,${y ?? 'a.terrain.hAt(' + x + ',' + z + ')+.2'});a.cam.target.set(${x},${y ?? 'a.terrain.hAt(' + x + ',' + z + ')'}+1.5,${z});a.rig.setView(${yaw},${pitch},${dist});a.rig.snap();await new Promise(r=>setTimeout(r,900));return true})()`);
    return fn({...h, view});
  });
}
