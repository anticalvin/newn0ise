// Board entry in the shared header, the desktop and the launcher. No browser: node --test tools/board-entry-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {byId, sandboxFor} from '../src/desktop/apps.js';
const root = fileURLToPath(new URL('..', import.meta.url));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('one shared module wires the header entry; pages do not copy it', async () => {
  const kit = read('ui/kit.js');
  assert.match(kit, /board-entry\.js/, 'kit.js loads the entry after first paint');
  assert.match(kit, /id:'board',label:'Board',href:'board\.html'/, 'the tool switcher and palette list Board');
  assert.match(kit, /id:'nodes',label:'Nodes',href:'nodes\.html'/, 'Nodes stays reachable from the switcher and palette');
  for (const p of ['lab.html', 'effects.html', '3d.html', 'studio-app.html', 'nodes.html', 'character.html', 'hub.html']) assert.ok(!read(p).includes('board-link'), p + ' has no copy of the Board link');
  // Check the evaluated app registry, not JS text or property order.
  for (const id of ['board', 'nodes']) {
    const app = byId(id);
    assert.ok(app, id + ' is installed');
    assert.deepEqual([app.kind, app.url, app.dock], ['page', id + '.html', true], id + ' is a dock page');
  }
  assert.deepEqual(byId('board').needs, ['storage', 'downloads'], 'Board asks only for storage and downloads');
  assert.doesNotMatch(sandboxFor(byId('board')), /(?:allow-top-navigation|allow-popups)/, 'Board does not acquire popup or top-navigation permissions');
});

/** a just-enough DOM to run boardEntry() */
function fakeDom(ids, hosts) {
  const mk = (tag = 'a') => { const attrs = {}, cls = new Set(); return { tag, attrs, classList: {add: c => cls.add(c)}, setAttribute: (k, v) => { attrs[k] = v; }, getAttribute: k => attrs[k], removeAttribute: k => { delete attrs[k]; }, addEventListener() {}, set id(v) { attrs.id = v; }, get id() { return attrs.id; }, set href(v) { attrs.href = v; }, get href() { return attrs.href; }, innerHTML: '', prepend(c) { this.kids = [c, ...(this.kids || [])]; }, kids: [] }; };
  const els = Object.fromEntries(ids.map(i => [i, mk()])); const host = hosts ? mk('div') : null;
  globalThis.document = {getElementById: i => els[i] || null, querySelector: s => (hosts && hosts.includes(s) ? host : null)};
  globalThis.self = globalThis.top = globalThis; globalThis.addEventListener = () => {};
  return {els, host};
}
test('boardEntry: takes over #nodes-link on Effects, Lab and 3D', async () => {
  const {boardEntry} = await import('../ui/board-entry.js');
  const {els} = fakeDom(['nodes-link']);
  boardEntry({here: 'lab', el: () => { throw new Error('should reuse the link'); }, icon: n => `<svg data-${n}/>`});
  const a = els['nodes-link'];
  assert.equal(a.getAttribute('href'), 'board.html'); assert.equal(a.getAttribute('aria-label'), 'Board'); assert.equal(a.id, 'board-link'); assert.match(a.innerHTML, /board/);
});
test('boardEntry: joins the launcher host elsewhere, never on Board, the room or the hub', async () => {
  const {boardEntry} = await import('../ui/board-entry.js');
  const {host} = fakeDom([], ['[data-n-launch]']);
  const made = [];
  boardEntry({here: 'studio', el: () => { const x = {attrs: {}, classList: {add() {}}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute() {}, addEventListener() {}}; Object.defineProperty(x, 'id', {set(v) { this.attrs.id = v; }, get() { return this.attrs.id; }}); Object.defineProperty(x, 'href', {set(v) { this.attrs.href = v; }, get() { return this.attrs.href; }}); made.push(x); return x; }, icon: () => '<svg/>'});
  assert.equal(host.kids.length, 1); assert.equal(made[0].attrs.href, 'board.html');
  for (const here of ['board', 'room', 'hub']) { const d = fakeDom([], ['[data-n-launch]']); boardEntry({here, el: () => { throw new Error('no'); }, icon: () => ''}); assert.equal(d.host.kids.length, 0, here); }
});
test('board.html: phone-first shell, safe areas, no external scripts, offline-capable assets', () => {
  const h = read('board.html');
  assert.match(h, /viewport-fit=cover/); assert.ok(!/<script[^>]+src="https?:/.test(h), 'no CDN script');
  assert.match(h, /src\/board\/main\.js/); assert.match(h, /ui\/device\.js/);
  const css = read('ui/board.css');
  assert.match(css, /env\(safe-area-inset-bottom\)/); assert.match(css, /prefers-reduced-motion/); assert.match(css, /:focus-visible/);
  assert.ok(read('ui/launch.js').includes("'board.html'"), 'the launcher prefetches Board on intent');
});
