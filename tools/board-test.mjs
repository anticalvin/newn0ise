// Board: document model, history, spatial index, archive round-trip and validation, migration, library. node --test tools/board-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Board, emptyDoc, validateDoc, migrateDoc, hitLeaf, bounds, LIMITS, FORMAT_VERSION } from '../src/board/doc.js';
import { RTree } from '../src/board/rtree.js';
import { buildArchive, readArchive, sha256, sniff, toBase64, ArchiveError, QUOTA } from '../src/board/archive.js';
import { Library, MemoryKV } from '../src/board/store.js';
import { buildDemo } from '../src/board/demo.js';

const rect = (id, x, y, w = 100, h = 60, extra = {}) => ({ id, type: 'rect', x, y, w, h, fill: '#ffffff', ...extra });
// 1x1 PNG
const PNG = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));

test('rtree: search matches a brute-force scan on 5000 boxes', () => {
  let s = 7; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const items = Array.from({ length: 5000 }, (_, i) => { const x = rnd() * 9000, y = rnd() * 9000; return { id: 'i' + i, minX: x, minY: y, maxX: x + rnd() * 200, maxY: y + rnd() * 200 }; });
  const t = new RTree().load(items);
  for (let k = 0; k < 40; k++) {
    const x = rnd() * 9000, y = rnd() * 9000, w = rnd() * 1500, h = rnd() * 1500;
    const want = items.filter(i => i.minX <= x + w && i.maxX >= x && i.minY <= y + h && i.maxY >= y).map(i => i.id).sort();
    assert.deepEqual(t.search(x, y, x + w, y + h).sort(), want);
  }
  assert.deepEqual(new RTree().load([]).search(0, 0, 1, 1), []);
});

test('model: add, set, remove, undo and redo are one step per transaction', () => {
  const b = new Board();
  b.transact(() => { b.add(rect('a', 0, 0)); b.add(rect('b', 200, 0)); });
  assert.equal(b.count(), 2); assert.equal(b.undoStack.length, 1);
  b.transact(() => b.set('a', { x: 50 }));
  b.transact(() => b.remove('b'));
  assert.deepEqual(b.order, ['a']);
  b.undo(); assert.deepEqual(b.order, ['a', 'b']);
  b.undo(); assert.equal(b.get('a').x, 0);
  b.undo(); assert.equal(b.count(), 0); assert.equal(b.undo(), false);
  b.redo(); b.redo(); b.redo(); assert.deepEqual(b.order, ['a']); assert.equal(b.get('a').x, 50);
  b.transact(() => b.add(rect('c', 5, 5))); assert.equal(b.canRedo(), false, 'a new edit clears redo');
});
test('model: a transaction with no real change leaves no history; cancel restores', () => {
  const b = new Board(); b.transact(() => b.add(rect('a', 0, 0)));
  const n = b.undoStack.length;
  assert.equal(b.transact(() => b.set('a', { x: 0 })), false); assert.equal(b.undoStack.length, n);
  b.begin(); b.set('a', { x: 999 }); b.add(rect('z', 1, 1)); b.cancel();
  assert.equal(b.get('a').x, 0); assert.equal(b.get('z'), null);
});
test('model: group, move as one, ungroup, delete group removes its kids', () => {
  const b = new Board();
  b.transact(() => { b.add(rect('a', 0, 0)); b.add(rect('b', 200, 0)); b.add(rect('c', 400, 0)); });
  let g; b.transact(() => { g = b.group(['a', 'b']); });
  assert.equal(b.rootOf('a'), g); assert.equal(b.pick(10, 10), g, 'picking a kid selects its group');
  b.transact(() => b.translate([g], 5, 7)); assert.equal(b.get('b').x, 205); assert.equal(b.get('a').y, 7);
  assert.deepEqual(b.boundsOf([g]).minX < 5 && b.boundsOf([g]).maxX > 300, true);
  b.transact(() => b.ungroup(g)); assert.equal(b.rootOf('a'), 'a'); assert.equal(b.get(g), null);
  b.transact(() => { g = b.group(['a', 'b']); }); b.transact(() => b.removeDeep([g]));
  assert.deepEqual(b.order, ['c']);
  b.undo(); assert.equal(b.count(), 4); b.undo(); b.undo();
});
test('model: duplicate copies groups with fresh ids and offsets', () => {
  const b = new Board(); b.transact(() => { b.add(rect('a', 0, 0)); b.add(rect('b', 10, 10)); b.group(['a', 'b']); });
  const g = b.rootOf('a'); let ids; b.transact(() => { ids = b.duplicate([g]); });
  assert.equal(ids.length, 1); assert.equal(b.count(), 6); assert.notEqual(ids[0], g);
  const copy = b.get(ids[0]); assert.equal(copy.kids.length, 2); assert.equal(b.get(copy.kids[0]).parent, ids[0]);
  assert.equal(b.get('a').x, 0, 'originals stay put');
});
test('model: picking respects z-order, hollow shapes and locked objects', () => {
  const b = new Board();
  b.transact(() => { b.add(rect('big', 0, 0, 400, 400, { fill: 'none', stroke: '#fff', sw: 4 })); b.add(rect('small', 100, 100, 50, 50)); b.add({ id: 'e', type: 'ellipse', x: 300, y: 300, w: 80, h: 80, fill: '#fff' }); });
  assert.equal(b.pick(120, 120), 'small');
  assert.equal(b.pick(200, 200), null, 'inside a hollow rectangle hits nothing');
  assert.equal(b.pick(1, 200), 'big', 'its border is hit');
  assert.equal(b.pick(302, 302), null, 'the corner of an ellipse box is outside it'); assert.equal(b.pick(340, 340), 'e');
  b.transact(() => b.set('small', { locked: true })); assert.equal(b.pick(120, 120), 'small', 'locked objects stay selectable so they can always be unlocked');
});
test('geometry: rotated bounds and hit testing', () => {
  const o = { id: 'r', type: 'rect', x: 0, y: 0, w: 100, h: 20, r: Math.PI / 2, fill: '#fff', sw: 0 };
  const bb = bounds(o); assert.ok(Math.abs((bb.maxY - bb.minY) - 102) < 1e-6 && Math.abs((bb.maxX - bb.minX) - 22) < 1e-6);
  assert.equal(hitLeaf(o, 50, 50, 0), true, 'rotated 90 degrees it is tall'); assert.equal(hitLeaf(o, 95, 10, 0), false, 'its old right end is empty'); assert.equal(hitLeaf(o, 50, 100, 0), false);
  const ln = { id: 'l', type: 'line', x: 0, y: 0, x2: 100, y2: 0, sw: 2 };
  assert.equal(hitLeaf(ln, 50, 5, 6), true); assert.equal(hitLeaf(ln, 50, 30, 6), false);
});
test('index: queries after edits see the new layout; 5000 objects stay fast', () => {
  const b = new Board(); b.transact(() => { for (let i = 0; i < 5000; i++) b.add(rect('o' + i, (i % 100) * 150, Math.floor(i / 100) * 90, 120, 60)); });
  const t0 = performance.now(); const hit = b.query(0, 0, 400, 200); const dt = performance.now() - t0;
  assert.ok(hit.length > 4 && hit.length < 30, 'a small window finds a few: ' + hit.length); assert.ok(dt < 200, 'first query (with build) ' + dt + 'ms');
  b.transact(() => b.set('o0', { x: 50000 })); assert.ok(!b.query(0, 0, 100, 100).includes('o0')); assert.ok(b.query(49999, 0, 50200, 100).includes('o0'));
  const t1 = performance.now(); for (let i = 0; i < 200; i++) b.query(1000, 1000, 1500, 1400); assert.ok(performance.now() - t1 < 100, 'a warm query is cheap');
});

test('validate: clamps numbers, drops unknown types and hostile ids, breaks group loops', () => {
  const raw = { format: 'n0board-doc', v: 1, name: 'x'.repeat(500), camera: { x: 'a', y: Infinity, z: -5 }, order: ['a', '__proto__', 'bad id!', 'g1', 'g2', 'u'],
    objects: { a: { id: 'a', type: 'rect', x: 1e30, y: NaN, w: -4, h: 5, fill: 'url(javascript:1)', stroke: '#fff' }, 'bad id!': { id: 'bad id!', type: 'rect' }, u: { id: 'u', type: 'script' },
      g1: { id: 'g1', type: 'group', kids: ['g2', 'a'], parent: 'g2' }, g2: { id: 'g2', type: 'group', kids: ['g1'], parent: 'g1' } } };
  const { doc, warnings } = validateDoc(raw);
  assert.equal(doc.name.length, LIMITS.name); assert.equal(doc.camera.x, 0); assert.ok(doc.camera.z >= 0.005);
  const a = doc.objects.a; assert.equal(a.x, LIMITS.coord); assert.equal(a.y, 0); assert.equal(a.w, 0); assert.equal(a.fill, 'none');
  assert.ok(!('u' in doc.objects) && !('bad id!' in doc.objects) && !Object.hasOwn(doc.objects, '__proto__'));
  for (const id of doc.order) { let p = doc.objects[id].parent, n = 0; while (p) { assert.ok(n++ < 5, 'no loop'); p = doc.objects[p]?.parent; } }
  assert.ok(warnings.length > 0);
  assert.equal(Object.getPrototypeOf(doc.objects), Object.prototype); assert.equal({}.polluted, undefined);
});
test('validate: object cap and ink points cap', () => {
  const objects = {}, order = []; for (let i = 0; i < LIMITS.objects + 10; i++) { objects['o' + i] = { id: 'o' + i, type: 'rect', x: 0, y: 0, w: 1, h: 1 }; order.push('o' + i); }
  assert.equal(validateDoc({ v: 1, objects, order }).doc.order.length, LIMITS.objects);
  const ink = validateDoc({ v: 1, objects: { s: { id: 's', type: 'ink', pts: new Array(LIMITS.inkPoints * 3 + 300).fill(1), w: 1, h: 1 } } }).doc.objects.s;
  assert.ok(ink.pts.length <= LIMITS.inkPoints * 3);
});
test('migration: v0 documents (array objects, tuple camera) become v1; newer versions are refused', () => {
  const v0 = { name: 'Old', camera: [10, 20, 2], objects: [{ id: 'a', type: 'rect', x: 1, y: 2, w: 3, h: 4 }, { id: 'b', type: 'ellipse', x: 0, y: 0, w: 5, h: 5 }] };
  const { doc } = validateDoc(v0);
  assert.equal(doc.v, FORMAT_VERSION); assert.deepEqual(doc.order, ['a', 'b']); assert.deepEqual(doc.camera, { x: 10, y: 20, z: 2 }); assert.equal(doc.objects.b.type, 'ellipse');
  assert.throws(() => migrateDoc({ v: FORMAT_VERSION + 1 }), /newer/); assert.throws(() => migrateDoc(null), /not a board/);
});

async function sample() {
  const lib = new Library(new MemoryKV());
  const h = await lib.putAsset(PNG, 'dot.png');
  const f = await lib.createFolder('Work'); const sub = await lib.createFolder('Sub', f.id);
  const b = await lib.createBoard({ name: 'Moodboard', folder: sub.id });
  const l = await lib.loadDoc(b.id); const bd = new Board(l.doc);
  bd.transact(() => { bd.add(rect('r1', 0, 0)); bd.add({ id: 't1', type: 'text', x: 5, y: 5, w: 80, h: 30, text: 'Hello board', size: 24 }); bd.add({ id: 'i1', type: 'image', x: 0, y: 100, w: 100, h: 100, asset: h }); bd.add({ id: 'k1', type: 'ink', x: 0, y: 0, w: 10, h: 10, iw: 10, ih: 10, pts: [0, 0, 0.5, 10, 10, 1] }); });
  await lib.saveDoc(b.id, bd.toJSON()); return { lib, h, f, sub, b };
}
test('archive: export then import in a fresh library gives the same boards, folders and images', async () => {
  const { lib, h, f, b } = await sample();
  const a = await lib.exportBoards([f.id]);
  assert.equal(a.format, 'n0board'); assert.equal(a.version, 1); assert.ok(a.assets[h]); assert.equal(a.boards.length, 1); assert.equal(a.folders.length, 2);
  const text = JSON.stringify(a);
  const lib2 = new Library(new MemoryKV()); const made = await lib2.importText(text);
  assert.equal(made.length, 1); assert.notEqual(made[0].id, b.id, 'new ids: importing never overwrites');
  const l2 = await lib2.loadDoc(made[0].id); const orig = (await lib.loadDoc(b.id)).doc;
  assert.deepEqual(l2.doc.objects, orig.objects); assert.deepEqual(l2.doc.order, orig.order);
  assert.deepEqual((await lib2.getAsset(h)).bytes, PNG);
  const roots = await lib2.list({ view: 'library' }); assert.equal(roots.length, 1); assert.equal(roots[0].name, 'Work');
  const inner = await lib2.list({ folder: roots[0].id }); assert.equal(inner[0].name, 'Sub');
  assert.equal((await lib2.list({ q: 'hello' })).length, 1, 'text is searchable after import');
});
test('archive: dedup, only referenced assets are written, a missing image warns instead of failing', async () => {
  const { lib, h, b } = await sample(); const h2 = await lib.putAsset(PNG); assert.equal(h2, h); assert.equal((await lib.kv.all('assets')).length, 1);
  await lib.putAsset(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3, 4, 5, 6, 7, 8, 9]));
  const a = await lib.exportBoards([b.id]); assert.equal(Object.keys(a.assets).length, 1, 'the unused image is not exported');
  delete a.assets[h]; const r = await readArchive(JSON.stringify(a)); assert.ok(r.warnings.some(w => /missing/.test(w))); assert.equal(r.boards.length, 1);
});
test('archive: rejects junk, wrong format, newer versions and oversize files with readable messages', async () => {
  await assert.rejects(readArchive('not json'), /not a n0ise board file/);
  await assert.rejects(readArchive('{"format":"zip"}'), /not a n0ise board file/);
  await assert.rejects(readArchive('[1,2]'), /not a n0ise board file/);
  await assert.rejects(readArchive(JSON.stringify({ format: 'n0board', version: 99, boards: [] })), /newer/);
  await assert.rejects(readArchive(JSON.stringify({ format: 'n0board', version: 1, boards: [] })), /no boards/);
  await assert.rejects(readArchive('{}', { size: QUOTA.file + 1 }), e => e instanceof ArchiveError && e.code === 'quota');
  await assert.rejects(readArchive(JSON.stringify({ format: 'n0board', version: 1, boards: [{ doc: 5 }] })), /No board in this file/);
});
test('archive: protects against traversal-style ids, prototype keys, fake images and bad checksums', async () => {
  const good = await sha256(PNG), evil = Uint8Array.from(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'));
  const a = { format: 'n0board', version: 1, folders: [{ id: '../../etc', name: 'x' }, { id: '__proto__', name: 'p' }, { id: 'f1', name: 'ok', parent: 'f1' }],
    boards: [{ id: '../x', name: 'n', folder: '../../etc', doc: { v: 1, objects: { a: { id: 'a', type: 'image', x: 0, y: 0, w: 5, h: 5, asset: '../../secret' }, b: { id: 'b', type: 'image', x: 0, y: 0, w: 5, h: 5, asset: good } }, order: ['a', 'b'] } }],
    assets: { [good]: { data: toBase64(PNG) }, ['a'.repeat(64)]: { data: toBase64(PNG) }, ['b'.repeat(64)]: { data: toBase64(evil) }, '../../x': { data: 'AAAA' }, ['c'.repeat(64)]: { data: '!!notbase64' } } };
  const r = await readArchive(JSON.stringify(a));
  assert.equal(r.assets.size, 1); assert.ok(r.assets.has(good));
  assert.equal(r.boards[0].id, null, 'unsafe board ids are replaced'); assert.equal(r.boards[0].folder, null);
  assert.deepEqual(r.folders.map(f => f.id), ['f1']); assert.equal(r.folders[0].parent, null, 'self parent cleared');
  assert.equal(r.boards[0].doc.objects.a.asset, '', 'an asset path that is not a hash is blanked');
  assert.ok(r.warnings.length >= 4);
  assert.equal(sniff(evil), null); assert.equal(sniff(PNG), 'image/png');
});

test('library: folders, favourites, search, move rules, trash, restore, purge and asset cleanup', async () => {
  const { lib, h, f, sub, b } = await sample();
  assert.equal(await lib.move(f.id, sub.id), null, 'a folder cannot go inside its own child'); assert.equal(await lib.move(f.id, f.id), null);
  await lib.favourite(b.id, true); assert.equal((await lib.list({ view: 'fav' })).length, 1);
  assert.equal((await lib.list({ q: 'mood' })).length, 1); assert.equal((await lib.list({ q: 'zzz' })).length, 0);
  assert.deepEqual((await lib.path(sub.id)).map(e => e.name), ['Work', 'Sub']);
  const d = await lib.duplicate(b.id); assert.equal(d.name, 'Moodboard copy'); assert.equal((await lib.kv.all('assets')).length, 1, 'duplicate shares the image bytes');
  const dd = await lib.loadDoc(d.id); assert.deepEqual(Object.keys(dd.doc.objects).sort(), ['i1', 'k1', 'r1', 't1']);
  await lib.trash(f.id); assert.equal((await lib.list({ view: 'library' })).length, 0); assert.equal((await lib.list({ view: 'trash' })).length, 1, 'only the top of a trashed tree is listed');
  await lib.restore(f.id); assert.equal((await lib.list({ view: 'library' })).length, 1);
  await lib.trash(f.id); await lib.purge(f.id); assert.equal((await lib.entries()).length, 0); assert.equal((await lib.kv.all('assets')).length, 0, 'unused images are collected');
  const x = await lib.createBoard({ name: 'A' }); await lib.rename(x.id, '  Renamed  '); assert.equal((await lib.entry(x.id)).name, 'Renamed'); assert.equal((await lib.loadDoc(x.id)).doc.name, 'Renamed');
});
test('library: a draft newer than the saved document is recovered after a crash', async () => {
  const lib = new Library(new MemoryKV()); const e = await lib.createBoard({ name: 'Crash' });
  const l = await lib.loadDoc(e.id); const b = new Board(l.doc); b.transact(() => b.add(rect('a', 1, 2)));
  assert.equal((await lib.loadDoc(e.id)).recovered, false);
  await new Promise(r => setTimeout(r, 5)); await lib.writeDraft(e.id, b.toJSON()); // the app died before the full save
  const back = await lib.loadDoc(e.id); assert.equal(back.recovered, true); assert.ok(back.doc.objects.a);
  await lib.saveDoc(e.id, new Board(back.doc).toJSON()); assert.equal((await lib.loadDoc(e.id)).recovered, false, 'a full save clears the draft');
});
test('library: storage full is reported, not thrown, and the old data survives', async () => {
  const kv = new MemoryKV(); const lib = new Library(kv); const e = await lib.createBoard({ name: 'Q' });
  const b = new Board((await lib.loadDoc(e.id)).doc); b.transact(() => b.add(rect('a', 0, 0))); assert.equal((await lib.saveDoc(e.id, b.toJSON())).ok, true);
  kv.quota = 10; b.transact(() => b.add(rect('b', 0, 0)));
  const r = await lib.saveDoc(e.id, b.toJSON()); assert.equal(r.ok, false); assert.equal(r.reason, 'quota');
  kv.quota = Infinity; assert.deepEqual(Object.keys((await lib.loadDoc(e.id)).doc.objects), ['a']);
});
test('library: image intake refuses non-images and oversize files', async () => {
  const lib = new Library(new MemoryKV());
  await assert.rejects(lib.putAsset(new TextEncoder().encode('hello world, not an image')), /not a supported image/);
  await assert.rejects(lib.putAsset(new Uint8Array(QUOTA.asset + 1).fill(0).map((_, i) => i < 8 ? [0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0][i] : 0)), /too large/);
});

test('v2 locking: lock, unlock and unlock all are always possible', () => {
  const b = new Board();
  b.transact(() => { b.add(rect('a', 0, 0)); b.add(rect('b', 200, 0)); b.add(rect('c', 400, 0)); b.group(['a', 'b']); });
  const g = b.order.map(i => b.get(i)).find(o => o.type === 'group').id;
  b.transact(() => b.setLocked([g], true)); assert.deepEqual(b.lockedIds().sort(), ['a', 'b'].sort(), 'locking a group locks its members');
  assert.equal(b.pick(10, 10), g, 'a locked group can still be picked');
  b.transact(() => b.setLocked(b.lockedIds(), false)); assert.equal(b.lockedIds().length, 0);
  b.undo(); assert.equal(b.lockedIds().length, 2, 'lock changes are undoable');
});
test('v2 connectors: attached ends follow their shapes and dangling ones detach', () => {
  const b = new Board();
  b.transact(() => { b.add(rect('a', 0, 0, 100, 60)); b.add(rect('b', 400, 0, 100, 60)); b.add({ id: 'l', type: 'line', x: 0, y: 0, x2: 10, y2: 10, w: 0, h: 0, arrow: true, ta: 'a', tb: 'b', stroke: '#fff', sw: 3 }); b.reroute(); });
  const l0 = { ...b.get('l') }; assert.ok(l0.x > 90 && l0.x < 120, 'starts at the edge of a: ' + l0.x); assert.ok(l0.x2 > 380 && l0.x2 < 410, 'ends at the edge of b: ' + l0.x2);
  b.transact(() => { b.set('b', { x: 400, y: 300 }); b.reroute(); }); assert.ok(b.get('l').y2 > 250, 'the end followed b down: ' + b.get('l').y2);
  b.transact(() => { b.removeDeep(['b']); b.reroute(); }); assert.equal(b.get('l').tb, undefined, 'removing b detaches the end');
});
test('v2 align and distribute', () => {
  const b = new Board();
  b.transact(() => { b.add(rect('a', 0, 10, 50, 50)); b.add(rect('b', 100, 80, 50, 50)); b.add(rect('c', 400, 30, 50, 50)); });
  b.transact(() => b.align(['a', 'b', 'c'], 'top')); assert.ok(['a', 'b', 'c'].every(i => b.get(i).y === 10));
  b.transact(() => b.align(['a', 'b', 'c'], 'right')); assert.ok(['a', 'b', 'c'].every(i => b.get(i).x + b.get(i).w === 450));
  b.transact(() => { b.set('a', { x: 0 }); b.set('b', { x: 100 }); b.set('c', { x: 400 }); b.distribute(['a', 'b', 'c'], 'h'); });
  const gaps = [b.get('b').x - (b.get('a').x + 50), b.get('c').x - (b.get('b').x + 50)]; assert.ok(Math.abs(gaps[0] - gaps[1]) < 0.01, 'equal gaps ' + gaps);
});
test('v2 frames carry what is inside them; stickies and frame titles are searchable', () => {
  const b = new Board();
  b.transact(() => { b.add({ id: 'f', type: 'frame', x: 0, y: 0, w: 500, h: 400, title: 'Plans' }); b.add(rect('in', 50, 50, 100, 60)); b.add(rect('out', 800, 50, 100, 60)); b.add({ id: 's', type: 'sticky', x: 200, y: 200, w: 150, h: 150, text: 'remember the milk', fill: '#f0c46a' }); });
  const inside = b.frameContents('f'); assert.ok(inside.includes('in') && inside.includes('s') && !inside.includes('out'), inside.join());
  assert.match(b.searchText(), /remember the milk/); assert.match(b.searchText(), /Plans/);
});
test('v2 validation: new fields are clamped and bad links dropped', () => {
  const d = emptyDoc('x'); d.objects = { t: { id: 't', type: 'text', x: 0, y: 0, w: 10, h: 10, text: 'hi', size: 20, weight: 999, lh: 99, ls: 50, list: 'weird', link: 'javascript:alert(1)', bg: '#f0c46a' }, l: { id: 'l', type: 'line', x: 0, y: 0, x2: 5, y2: 5, w: 0, h: 0, ta: 'ghost', tb: 'l' } }; d.order = ['t', 'l'];
  const { doc } = validateDoc(d), t = doc.objects.t, l = doc.objects.l;
  assert.ok([400, 500, 700].includes(t.weight)); assert.ok(t.lh <= 3 && t.ls <= 1); assert.notEqual(t.list, 'weird'); assert.ok(!t.link, 'javascript: links are dropped');
  assert.ok(!l.ta && !l.tb, 'attachments to missing or own objects are dropped');
});
test('v2 demo: it is a valid document that shows every feature', () => {
  const d = buildDemo({ image: 'a'.repeat(64) }), { doc, warnings } = validateDoc(d); assert.deepEqual(warnings, []);
  const os = Object.values(doc.objects), types = new Set(os.map(o => o.type));
  for (const t of ['text', 'rect', 'ellipse', 'triangle', 'diamond', 'line', 'image', 'ink', 'sticky', 'frame', 'group']) assert.ok(types.has(t), 'demo has ' + t);
  assert.ok(os.some(o => o.type === 'line' && o.ta && o.tb), 'an attached connector'); assert.ok(os.some(o => o.locked), 'a locked item'); assert.ok(os.some(o => o.hl), 'a highlighter stroke');
  assert.ok(os.some(o => o.font === 'serif') && os.some(o => o.font === 'mono') && os.some(o => o.italic) && os.some(o => o.list === 'bullet') && os.some(o => o.link) && os.some(o => o.bg && o.bg !== 'none'), 'text styles');
  assert.ok(os.some(o => o.dash === 1) && os.some(o => o.dash === 2), 'dashed and dotted');
  const lib = new Library(new MemoryKV()); return lib.createBoard({ name: 'Board demo', doc: d }).then(e => assert.equal(e.count, os.length));
});

test('folder export follows visible membership, de-duplicates nested selections and reopens once', async () => {
  const lib = new Library(new MemoryKV());
  const root = await lib.createFolder('Artwork'), live = await lib.createFolder('Current', root.id);
  const archive = await lib.createFolder('Discarded', root.id);
  const used = await lib.createBoard({name:'Release', folder:live.id});
  await lib.createBoard({name:'Discarded version', folder:archive.id});
  const obsolete = await lib.createBoard({name:'Discarded sketch', folder:live.id});
  await lib.trash(archive.id); await lib.trash(obsolete.id);
  const result = await lib.exportBoards([root.id, live.id, used.id]);
  assert.deepEqual(result.boards.map(b=>b.name), ['Release']);
  assert.deepEqual(result.folders.map(f=>f.name).sort(), ['Artwork','Current']);
  const next = new Library(new MemoryKV());
  const reopened = await next.importText(JSON.stringify(result));
  assert.equal(reopened.length, 1);
  assert.deepEqual((await next.path(reopened[0].parent)).map(f=>f.name), ['Artwork','Current']);
});
