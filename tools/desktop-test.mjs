// n0ise desktop: pure-module checks. No browser needed: node --test tools/desktop-test.mjs
// (the browser side is tools/desktop-check.mjs: boot, windows, snapping, sandboxes, phone size and the room's monitor)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as store from '../src/desktop/store.js';
import * as snap from '../src/desktop/snap.js';
import * as apps from '../src/desktop/apps.js';
import { resolveAppUrl } from '../src/desktop/frame.js';
const root = fileURLToPath(new URL('..', import.meta.url));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const mem = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => m.delete(k), m }; };
const known = new Set(apps.APPS.map(a => a.id));

test('store: a fresh browser gets defaults', () => {
  const { state, issue } = store.load(mem(), known);
  assert.equal(issue, null); assert.equal(state.v, store.VERSION); assert.equal(state.wall, 0); assert.deepEqual(state.windows, []); assert.ok(state.notes.length >= 1);
});
test('store: corrupt, hostile and out-of-range records are repaired, never thrown', () => {
  assert.equal(store.load(mem({ [store.KEY]: '{not json' }), known).issue, 'corrupt');
  const bad = { v: 1, wall: 99, prefs: { sound: 'yes', dark: true, evil: 1 }, windows: [{ app: 'nope', rect: { x: 1, y: 1, w: 9, h: 9 } }, { app: 'studio', rect: { x: 'a' } }, { app: 'studio', id: 'studio', rect: { x: 10.4, y: 20, w: 500, h: 400 }, mode: 'sideways', min: 1 }, { app: 'studio', id: 'studio', rect: { x: 1, y: 1, w: 9, h: 9 } }], notes: [{ id: 'a', name: 5, text: 'x'.repeat(99999) }, { id: 'a', name: 'dup' }, null], recent: [{ app: 'ghost' }, { app: 'lab', arg: 3 }] };
  const { state } = store.load(mem({ [store.KEY]: JSON.stringify(bad) }), known);
  assert.equal(state.wall, store.LIMITS.wall - 1); assert.equal(state.prefs.sound, true, 'non-boolean pref ignored'); assert.equal(state.prefs.dark, true); assert.ok(!('evil' in state.prefs));
  assert.equal(state.windows.length, 1, 'unknown app, bad rect and duplicate id dropped'); assert.equal(state.windows[0].mode, 'normal'); assert.equal(state.windows[0].rect.x, 10); assert.equal(state.windows[0].min, true);
  assert.equal(state.notes.length, 1); assert.equal(state.notes[0].text.length, store.LIMITS.noteChars); assert.equal(state.notes[0].name, 'Untitled.txt');
  assert.deepEqual(state.recent.map(r => r.app), ['lab']);
});
test('store: at most 8 windows survive, the front-most kept', () => {
  const ws = Array.from({ length: 12 }, (_, i) => ({ id: 'w' + i, app: 'studio', rect: { x: i, y: i, w: 400, h: 300 } }));
  const { state } = store.load(mem({ [store.KEY]: JSON.stringify({ v: 1, windows: ws }) }), known);
  assert.equal(state.windows.length, store.LIMITS.windows);
});
test('store: v0 records migrate, a newer version is left untouched', () => {
  const old = { wallpaper: 2, windows: [{ app: 'lab', x: 5, y: 6, w: 500, h: 400 }] };
  const a = store.load(mem({ [store.KEY]: JSON.stringify(old) }), known); assert.equal(a.state.wall, 2); assert.equal(a.state.windows[0].rect.w, 500);
  const s = mem({ [store.KEY]: JSON.stringify({ v: 99, wall: 3 }) }), msgs = [];
  const st = store.createStore(s, known, m => msgs.push(m)); st.state.wall = 1; st.flush();
  assert.equal(JSON.parse(s.m.get(store.KEY)).v, 99, 'newer record not overwritten'); assert.equal(msgs.length, 1);
});
test('store: save is debounced, round-trips, and a failing storage reports once', async () => {
  const s = mem(), st = store.createStore(s, known); st.state.wall = 4; st.save(); st.save();
  assert.equal(s.m.has(store.KEY), false, 'debounced'); st.flush(); assert.equal(JSON.parse(s.m.get(store.KEY)).wall, 4);
  const again = store.load(s, known).state; assert.equal(again.wall, 4);
  const msgs = [], full = { getItem: () => null, setItem: () => { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; } };
  const st2 = store.createStore(full, known, m => msgs.push(m)); assert.equal(st2.flush(), false); st2.flush(); assert.equal(msgs.length, 1); assert.match(msgs[0], /full/i);
});
test('snap: zones, rectangles and clamping', () => {
  const w = { x: 0, y: 28, w: 1000, h: 600 };
  assert.equal(snap.snapZone(500, 300, w), null); assert.equal(snap.snapZone(2, 300, w), 'left'); assert.equal(snap.snapZone(998, 300, w), 'right'); assert.equal(snap.snapZone(500, 29, w), 'max');
  assert.equal(snap.snapZone(2, 40, w), 'tl'); assert.equal(snap.snapZone(999, 620, w), 'br');
  assert.deepEqual(snap.zoneRect('left', w), { x: 0, y: 28, w: 500, h: 600 }); assert.deepEqual(snap.zoneRect('br', w), { x: 500, y: 328, w: 500, h: 300 });
  for (const z of snap.ZONES) { const r = snap.zoneRect(z, w); assert.ok(r.x >= w.x && r.y >= w.y && r.x + r.w <= w.x + w.w && r.y + r.h <= w.y + w.h, z + ' inside work area'); }
  const f = snap.fitRect({ x: -50, y: 0, w: 5000, h: 20 }, w, [300, 200]); assert.deepEqual(f, { x: 0, y: 28, w: 1000, h: 200 });
  const r = snap.resizeRect({ x: 100, y: 100, w: 400, h: 300 }, 'nw', 500, 500, w, [300, 200]); assert.equal(r.w, 300); assert.equal(r.h, 200); assert.equal(r.x + r.w, 500, 'opposite edge stays put');
  const c = snap.cascade(3, [600, 400], w); assert.ok(c.x >= 0 && c.y >= 28 && c.x + c.w <= 1000);
});
test('apps: every page exists, is a local relative path, and has an icon', () => {
  const icons = read('src/desktop/icons.js');
  const ids = new Set(); assert.equal(apps.APPS.length, new Set(apps.APPS.map(a => a.id)).size, 'unique ids');
  for (const a of apps.APPS) {
    assert.ok(a.name && a.icon, a.id); assert.ok(new RegExp(`\\b${a.icon}:`).test(icons), `icon art for ${a.id}: ${a.icon}`);
    if (a.kind === 'page') { const f = a.url.split('?')[0]; assert.ok(fs.existsSync(path.join(root, f)), `${a.url} exists`); assert.doesNotThrow(() => resolveAppUrl(a.url, 'https://example.com/n0ise/desktop.html')); assert.ok(!a.url.startsWith('/'), 'relative'); }
  }
});
test('apps: sandbox policy', () => {
  for (const a of apps.pages()) {
    const tokens = apps.sandboxFor(a).split(' ');
    assert.ok(tokens.includes('allow-scripts') && tokens.includes('allow-pointer-lock'), a.id);
    for (const t of apps.FORBIDDEN_TOKENS) assert.ok(!tokens.includes(t), `${a.id} must not have ${t}`);
    assert.equal(tokens.includes('allow-same-origin'), (a.needs || []).includes('storage'), `${a.id}: allow-same-origin only for a declared storage need`);
    for (const n of a.needs || []) assert.ok(apps.NEED_TOKENS[n], `${a.id} unknown need ${n}`);
    for (const p of a.perms || []) assert.ok(apps.PERMISSIONS[p], `${a.id} unknown permission ${p}`);
  }
  assert.equal(apps.sandboxFor({ needs: [] }), 'allow-scripts allow-pointer-lock', 'default is the restrictive base');
  assert.ok(!Object.values(apps.NEED_TOKENS).flat().some(t => /top-navigation/.test(t)));
});
test('frame: only local relative app addresses resolve', () => {
  const base = 'https://x.github.io/n0ise/desktop.html';
  assert.equal(resolveAppUrl('studio-app.html', base).href, 'https://x.github.io/n0ise/studio-app.html');
  for (const bad of ['https://evil.example/a.html', '//evil.example/a', 'javascript:alert(1)', 'data:text/html,hi', '..\\x', '', null, 'blob:abc']) assert.throws(() => resolveAppUrl(bad, base), undefined, String(bad));
});
test('wiring: desktop.html, the bundle hash, the room and the service worker agree', () => {
  const html = read('desktop.html'), m = html.match(/assets\/desktop\.js\?v=(\w+)/); assert.ok(m, 'bundle referenced');
  assert.equal(crypto.createHash('sha1').update(fs.readFileSync(path.join(root, 'assets/desktop.js'))).digest('hex').slice(0, 8), m[1], 'run node tools/build.mjs');
  assert.ok(!/https?:\/\//.test(html.replace(/<(?:meta|link rel="canonical")[^>]*>/g, '')), 'desktop.html loads nothing from a CDN');
  const crt = read('src/room/crt.js'), room = read('index.html');
  assert.match(crt, /desktop\.html/); assert.match(crt, /n0\.desktop\.ready/); assert.match(crt, /origin!==location\.origin/, 'origin checked');
  assert.ok(!room.includes('id="launcher"'), 'the old launcher is gone'); assert.match(room, /id="site"[^>]*title="Orchard OS"/);
  assert.ok(!/sandbox/.test(room.match(/<iframe id="site"[^>]*>/)[0]), 'the first-party desktop frame itself is not sandboxed (its apps are)');
  const sw = read('sw.js'); assert.ok(sw.includes("'desktop.html'") && sw.includes("'ui/desktop.css'"));
});
test('wiring: the monitor opens on one click (no extra boot state) and the old 2 s boot is gone', () => {
  const main = read('src/room/main.js'), fn = main.slice(main.indexOf('function enterMonitor'), main.indexOf('function showSite'));
  assert.ok(!/setState\('booting'\)/.test(fn) && !/setTimeout\(go,2000\)/.test(fn), 'no booting detour');
  assert.match(fn, /setState\('zoom'\)/); assert.match(fn, /sfx\.click\(\)/); assert.match(fn, /tween\(VIEWS\.site\(\),\.45,showSite/);
});
