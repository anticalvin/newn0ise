// Launcher, room boot and engine ambient-kernel checks. No browser needed: node --test tools/launcher-test.mjs
// (the browser side lives in tools/ui-check.mjs: home and hub at phone and desktop sizes; load numbers in tools/launch-bench.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const size = f => fs.statSync(path.join(root, f.split('?')[0])).size;

/** Scripts and stylesheets a page fetches before it can paint or become interactive (not dynamic imports, not modulepreload hints). */
function eager(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]+src="([^"]+)"/g)) if (!/^https?:/.test(m[1])) out.push(m[1]);
  for (const m of html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)) if (!/^https?:/.test(m[1])) out.push(m[1]);
  return out;
}
const APPS = ['effects.html', 'studio-app.html', 'lab.html', 'studio.html', 'character.html', 'nodes.html', 'core.html'];

test('home: the room bundle is not on the critical path', () => {
  const html = read('index.html');
  assert.ok(!/<script[^>]+src="[^"]*assets\/room\.js/.test(html), 'room.js must not be a blocking <script src>');
  assert.match(html, /import\('\.\/assets\/room\.js\?v=\w+'\)/, 'the room loads by dynamic import');
  const weight = eager(html).reduce((n, f) => n + size(f), 0);
  assert.ok(weight < 110e3, `eager JS+CSS on the home page is ${weight} bytes (budget 110000; the room bundle alone is 886000)`);
  assert.ok(eager(html).every(f => !/assets\/(room|core|studio|index|nav|figure)\.js/.test(f)), 'no app bundle is eager');
});
test('home: the hash on the room import matches the built bundle', () => {
  const m = read('index.html').match(/assets\/room\.js\?v=(\w+)/);
  assert.ok(m, 'room.js is referenced with a hash');
  const crypto = await_import_crypto();
  assert.equal(crypto.createHash('sha1').update(fs.readFileSync(path.join(root, 'assets/room.js'))).digest('hex').slice(0, 8), m[1], 'run node tools/build.mjs');
});
function await_import_crypto() { return globalThis.__crypto || (globalThis.__crypto = process.getBuiltinModule('node:crypto')); }

test('every destination is still reachable from the hub and the room', () => {
  const hub = read('hub.html'), home = read('index.html'), crt = read('src/room/crt.js');
  for (const a of ['effects.html', 'studio-app.html', 'lab.html', 'studio.html']) {
    assert.ok(hub.includes(a), `hub links ${a}`);
    assert.ok(fs.existsSync(path.join(root, a)), `${a} exists`);
  }
  assert.ok(home.includes('hub.html'), 'home links the hub');
  for (const a of ['studio.html', 'effects.html', 'lab.html', 'studio-app.html']) assert.ok(crt.includes(a.replace('.html', '')) || crt.includes(a), `room monitor lists ${a}`);
  for (const a of APPS) assert.ok(fs.existsSync(path.join(root, a)), `${a} exists`);
  assert.ok(hub.includes('index.html?room'), 'deep link back to the room');
});
test('deep links into the room are preserved', () => {
  const html = read('index.html'), main = read('src/room/main.js');
  assert.match(html, /\(room\|skip\)/, 'boot honours ?room and ?skip');
  assert.match(main, /qs\.has\('skip'\)/, 'main still honours ?skip');
  assert.match(main, /n0ise-entry/, 'remembered entry choice is kept');
});
test('launcher helper: prefetch on intent and idle, honours Save-Data', () => {
  const js = read('ui/launch.js');
  for (const k of ['pointerover', 'focusin', 'touchstart', 'modulepreload', 'requestIdleCallback', 'saveData', 'n0ise-last-app', 'n0engine_bg.wasm']) assert.ok(js.includes(k), 'launch.js has ' + k);
  assert.ok(size('ui/launch.js') < 6000, 'launch.js stays tiny');
  assert.ok(read('hub.html').includes('ui/launch.js') && read('index.html').includes('ui/launch.js'));
});
test('service worker: small precache, hashed files cache-first, engine never pairs stale glue with new wasm', () => {
  const sw = read('sw.js');
  const shell = JSON.parse(sw.match(/SHELL=(\[[^\]]*\])/)[1].replace(/'/g, '"'));
  let total = 0;
  for (const f of shell) { if (f === './') continue; assert.ok(fs.existsSync(path.join(root, f)), `precache file exists: ${f}`); total += size(f); }
  assert.ok(total < 400e3, `precache is ${total} bytes (budget 400000)`);
  assert.ok(!shell.some(f => /^assets\//.test(f)), 'no bundle is pre-cached');
  assert.match(sw, /cacheFirst/); assert.match(sw, /\[\?&\]v=/);
  assert.ok(!/wasm\|glb/.test(sw.replace(/glb\|ktx2/, '')), 'wasm is not cache-first');
});
test('room: Rust ambient kernels (dust, picking) are wired with a JS fallback', () => {
  const ex = read('src/room/extras.js'), main = read('src/room/main.js'), rs = read('src/room/rust.js');
  assert.match(ex, /useRust/); assert.match(ex, /else for\(let i=0;i<DN;i\+\+\)/, 'JS dust loop kept as the fallback');
  assert.match(main, /function candidates\(\)/); assert.match(main, /if\(!pickAmb\|\|!n\)return L/, 'JS hit test kept as the fallback');
  assert.match(rs, /requestAdapter/, 'WebGPU feature test asks for a real adapter');
  assert.match(main, /startGpu/); assert.match(main, /staying on WebGL/);
});
test('engine wasm: N0Ambient dust stays in bounds and picking orders hits', async () => {
  const mod = await import(path.join(root, 'assets/engine/n0engine.js'));
  assert.ok(mod.N0Ambient, 'assets/engine exports N0Ambient (npm run build:engine)');
  const out = await mod.default({module_or_path: fs.readFileSync(path.join(root, 'assets/engine/n0engine_bg.wasm'))});
  const A = new mod.N0Ambient(320, 7, new Float32Array([-2.9, .3, -2.4]), new Float32Array([-.5, 2.7, .2]), .2, 2.7);
  assert.equal(A.len(), 320);
  for (let i = 0; i < 1200; i++) A.step(1 / 60);
  const p = new Float32Array(out.memory.buffer, A.dust_ptr(), 320 * 3);
  for (let i = 0; i < p.length; i++) assert.ok(Number.isFinite(p[i]));
  for (let i = 0; i < 320; i++) assert.ok(p[i * 3 + 1] >= .19 && p[i * 3 + 1] <= 2.75, 'y stays inside the room');
  const boxes = new Float32Array([-1, -1, 4, 1, 1, 6, -1, -1, 1, 1, 1, 2, 9, 9, 9, 10, 10, 10]);
  assert.equal(A.pick(0, 0, 0, 0, 0, 1, boxes), 2);
  assert.deepEqual([...new Uint32Array(out.memory.buffer, A.hits_ptr(), 2)], [1, 0]);
  assert.equal(A.pick(0, 0, 0, 0, 0, -1, boxes), 0, 'a ray pointing away hits nothing');
});
