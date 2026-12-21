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
const APPS = ['effects.html', 'studio-app.html', 'lab.html', '3d.html', 'character.html', 'board.html', 'nodes.html', 'core.html'];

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

test('every destination is still reachable from the hub and the desktop', () => {
  const hub = read('hub.html'), home = read('index.html'), desk = read('src/desktop/apps.js');
  for (const a of ['effects.html', 'studio-app.html', 'lab.html', '3d.html']) {
    assert.ok(hub.includes(a), `hub links ${a}`);
    assert.ok(fs.existsSync(path.join(root, a)), `${a} exists`);
    assert.ok(desk.includes(a), `the desktop (room monitor) lists ${a}`);
  }
  assert.ok(home.includes('hub.html'), 'home links the hub');
  assert.ok(home.includes('desktop.html'), 'home links the desktop');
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
  assert.ok(size("ui/launch.js") < 10000, 'launch.js stays tiny');
  assert.ok(read('hub.html').includes('ui/launch.js') && read('index.html').includes('ui/launch.js'));
});
test('service worker: small precache, hashed files cache-first, engine never pairs stale glue with new wasm', () => {
  const sw = read('sw.js');
  const shell = JSON.parse(sw.match(/SHELL=(\[[^\]]*\])/)[1].replace(/'/g, '"'));
  let total = 0;
  for (const f of shell) { if (f === './') continue; assert.ok(fs.existsSync(path.join(root, f)), `precache file exists: ${f}`); total += size(f); }
  assert.ok(total < 400e3, `precache is ${total} bytes (budget 400000)`);
  assert.ok(!shell.some(f => /^assets\/(?!brand\/[^/]+\.(?:svg|png)$)/.test(f)), 'no bundle is pre-cached');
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

test('engine wasm: launcher routing, cache classes, springs and room animation', async () => {
  const mod = await import(path.join(root, 'assets/engine/n0engine.js'));
  const out = await mod.default({module_or_path: fs.readFileSync(path.join(root, 'assets/engine/n0engine_bg.wasm'))});
  for (const k of ['N0Launcher', 'N0Springs', 'N0RoomAnim']) assert.ok(mod[k], `engine exports ${k} (npm run build:engine)`);
  const L = new mod.N0Launcher(7);
  const pairs = n => { const a = new Uint32Array(out.memory.buffer, L.plan_ptr(), n * 2); return Array.from({length: n}, (_, i) => [a[i * 2], a[i * 2 + 1]]); };
  assert.deepEqual(pairs(L.plan(1, 3, -1, false)), [[3, 1]], 'intent prefetches that app deeply');
  assert.equal(L.plan(1, 3, -1, false), 0, 'and only once');
  const idle = pairs(L.plan(0, -1, 2, false));
  assert.deepEqual(idle[0], [2, 1], 'idle: last-used app deep first'); assert.equal(idle.length, 8, '... then every page shallow (3 already deep, its page still shallow)');
  assert.equal(L.plan(0, -1, 5, true), 0, 'Save-Data: no idle prefetch');
  // the cache class must match what sw.js does for the same URLs
  const sw = read('sw.js'), hashed = /\[\?&\]v=/.test(sw), exts = sw.match(/\\\.\(glb\|ktx2\|woff2\?\)/);
  assert.ok(hashed && exts, 'sw.js still has the rules the kernel mirrors');
  const C = mod.N0Launcher.cache_class;
  assert.equal(C('/assets/room.js', '?v=abc123'), 1); assert.equal(C('/x/a.glb', ''), 1); assert.equal(C('/index.html', ''), 2); assert.equal(C('/core.html', ''), 0); assert.equal(C('/assets/engine/n0engine_bg.wasm', ''), 0);
  const S = new mod.N0Springs(2, 4); S.set_target(0, 10); let moving = true;
  for (let i = 0; i < 600 && moving; i++) moving = S.step(1 / 60);
  const v = new Float32Array(out.memory.buffer, S.values_ptr(), 2);
  assert.ok(!moving && Math.abs(v[0] - 10) < .05 && v[1] === 0, 'spring settles on target and reports rest');
  const A = new mod.N0RoomAnim(new Float32Array([0, 1.5]), new Float32Array([.4, .5]));
  A.set_targets(true, true, false); for (let i = 0; i < 600; i++) A.step(i / 60, 1 / 60);
  const o = new Float32Array(out.memory.buffer, A.out_ptr(), A.out_len());
  assert.ok(Math.abs(o[0] - 1) < .01 && Math.abs(o[1] - .34) < .01 && o[2] < .01, 'blinds up, drawer open, keyboard down');
});
test('launcher, room and doors are wired to the Rust kernels with JS fallbacks', () => {
  const l = read('ui/launch.js'), m = read('src/room/main.js'), h = read('hub.html'), e = read('src/room/extras.js');
  assert.match(l, /N0Launcher/); assert.match(l, /const out = \[\], take/, 'JS planner kept as fallback'); assert.match(l, /N0Springs/); assert.match(l, /n0Door/);
  assert.match(h, /moveDoor/); assert.match(m, /makeAnim/); assert.match(m, /else\{W\.blobs\.forEach/, 'JS lava loop kept'); assert.match(e, /rustAnim/);
  assert.match(read('src/core/rsrender.js'), /mesh_set_uv/); assert.match(read('src/core/rsrender.js'), /rstex/);
});

test('mobile: phones get the launcher only (ui/device.js)', () => {
  for (const f of ['core.html', 'after-hours.html', 'physics.html', 'soma.html']) assert.match(read(f), /<script src="ui\/device\.js" data-gate><\/script>/, f + ' must gate phones to the launcher');
  assert.match(read('index.html'), /n0Device\.mobile&&self===top\)location\.replace\("hub\.html/, 'home sends phones to the launcher before anything heavy loads');
  assert.match(read('src/desktop/apps.js'), /desktopOnly: true/, 'Core is marked desktopOnly in the launcher');
  assert.ok(size('ui/device.js') < 3000, 'device.js stays tiny');
});
test('parked: Build a game is hidden behind one flag', () => {
  assert.match(read('ui/parked.js'), /buildAGame: true/);
  assert.match(read('3d.html'), /data-parked="buildAGame"/);
  assert.ok(fs.existsSync(path.join(root, 'docs/PARKED.md')));
});
