// Resource registry tests (node, no browser): stable ids, dependency scan, rename and move that cannot break a reference, refusing a delete that would, missing-file recovery,
// manifest v2 -> v3 migration, and a .n0project round trip that keeps every guid and path.
// Run: node --test tools/resources-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Registry, guidFor, isGuid, scanDoc, rewriteRefs, cleanPath, ResourceError } from '../src/core/resources.js';
import { migrateManifest, newManifest, exportZip, importZip, VERSION } from '../src/core/projectstore.js';
import { checkSchema, validateParams, field } from '../src/core/schema.js';

const doc = (...ids) => ({ entities: ids.map((id, i) => ({ id: 'e' + i, prefab: 'asset', parameters: { assetId: id } })) });
const snap = (scenes, models = [], extra = {}) => ({ scenes, models, catalog: id => id.startsWith('retail.') ? { name: id } : false, ...extra });
const mk = () => snap({ main: doc('chair') }, [{ id: 'chair', hash: 'h1', bytes: 10 }]);
const raises = (fn, code) => assert.throws(fn, e => e instanceof ResourceError && e.code === code, 'expected ' + code);

test('guids are deterministic for legacy refs, so two browsers agree', () => {
  assert.equal(guidFor('model', 'roundcube'), guidFor('model', 'roundcube'));
  assert.notEqual(guidFor('model', 'roundcube'), guidFor('scene', 'roundcube'));
  assert.ok(isGuid(guidFor('scene', 'main')));
  const a = new Registry(), b = new Registry();
  a.sync(mk()); b.sync(mk());
  assert.deepEqual(a.toJSON().map(r => r.guid), b.toJSON().map(r => r.guid));
});

test('sync registers scenes, models and catalog assets and records dependencies', () => {
  const R = new Registry(), r = R.sync(snap({ main: doc('chair', 'retail.shelf', 'chair') }, [{ id: 'chair', name: 'Chair', hash: 'h1', bytes: 10 }]));
  assert.deepEqual(r.unresolved, []);
  const scene = R.get('main'), chair = R.get('chair'), shelf = R.get('retail.shelf');
  assert.equal(scene.kind, 'scene'); assert.equal(scene.path, 'Levels/main.json');
  assert.equal(chair.path, 'Assets/Models/Chair.glb'); assert.equal(shelf.origin, 'builtin');
  assert.deepEqual(new Set(scene.deps), new Set([chair.guid, shelf.guid]));
  assert.deepEqual(R.usedBy('chair').map(x => x.ref), ['main']);
  assert.deepEqual(R.dependencies('main').map(x => x.ref).sort(), ['chair', 'retail.shelf']);
});

test('references to things that do not exist are reported, not hidden', () => {
  const R = new Registry(), r = R.sync(snap({ main: doc('ghost') }));
  assert.deepEqual(r.unresolved, [{ scene: 'main', ref: 'ghost', kind: 'model' }]);
});

test('schema fields of type asset are scanned for dependencies', () => {
  const sc = { entities: [{ id: 'a', prefab: 'door.thing', parameters: { leaf: 'chair', other: 'x' } }] };
  const { models } = scanDoc(sc, p => p === 'door.thing' ? ['leaf'] : []);
  assert.deepEqual([...models], ['chair']);
  checkSchema([field('leaf', 'asset', { default: '' })], 't');
  const bad = (c, m) => { throw new Error(c + m); };
  assert.deepEqual(validateParams([field('leaf', 'asset', { default: '' })], { leaf: 'chair' }, bad), { leaf: 'chair' });
});

test('rename and move change the path only: the scene document is untouched and the dependency survives', () => {
  const d = doc('chair'), before = JSON.stringify(d), R = new Registry();
  R.sync(snap({ main: d }, [{ id: 'chair', name: 'Chair', hash: 'h1' }]));
  const g = R.get('chair').guid;
  R.rename('chair', 'Dining chair.glb'); assert.equal(R.get(g).path, 'Assets/Models/Dining chair.glb');
  R.move(g, 'Assets/Furniture/Seating'); assert.equal(R.get(g).path, 'Assets/Furniture/Seating/Dining chair.glb');
  assert.equal(JSON.stringify(d), before);
  R.sync(snap({ main: d }, [{ id: 'chair', name: 'Chair', hash: 'h1' }]));                  // a later sync must not undo the label
  assert.equal(R.get(g).path, 'Assets/Furniture/Seating/Dining chair.glb');
  assert.deepEqual(R.usedBy(g).map(x => x.ref), ['main']);
  assert.equal(R.get('Assets/Furniture/Seating/Dining chair.glb').guid, g);                 // a path finds it too
});

test('path rules: clashes, "..", slashes in a name', () => {
  const R = new Registry(); R.sync(snap({ main: doc('a', 'b') }, [{ id: 'a', name: 'A', hash: '1' }, { id: 'b', name: 'B', hash: '2' }]));
  raises(() => R.rename('b', 'A.glb'), 'resource.exists');
  raises(() => R.rename('b', 'x/y'), 'resource.name');
  raises(() => R.move('b', '../up'), 'resource.path');
  raises(() => cleanPath(''), 'resource.path');
  assert.equal(R.get('b').path, 'Assets/Models/B.glb');
});

test('delete refuses while anything uses the resource; force removes the dependency edge', () => {
  const R = new Registry(); R.sync(snap({ main: doc('chair') }, [{ id: 'chair', hash: '1' }, { id: 'unused', hash: '2' }]));
  assert.throws(() => R.remove('chair'), x => x.code === 'resource.inuse' && x.usedBy.length === 1);
  R.remove('unused'); assert.equal(R.find('unused'), null);
  R.remove('chair', { force: true }); assert.deepEqual(R.get('main').deps, []);
});

test('a model whose file vanished is kept and marked missing, then recovered when it returns', () => {
  const R = new Registry(); R.sync(snap({ main: doc('chair') }, [{ id: 'chair', hash: '1' }]));
  R.sync(snap({ main: doc('chair') }, []));
  assert.equal(R.get('chair').missing, true);
  assert.equal(R.list({ missing: true }).length, 1);
  R.sync(snap({ main: doc('chair') }, [{ id: 'chair', hash: '1' }]));
  assert.equal(R.get('chair').missing, undefined);
});

test('changed bytes bump the revision, unchanged bytes do not', () => {
  const R = new Registry(); const s = h => snap({ main: doc('chair') }, [{ id: 'chair', hash: h }]);
  R.sync(s('1')); assert.equal(R.get('chair').rev, 1); R.sync(s('1')); assert.equal(R.get('chair').rev, 1); R.sync(s('2')); assert.equal(R.get('chair').rev, 2);
});

test('builtin catalog entries nobody uses are dropped, used ones stay', () => {
  const R = new Registry(); R.sync(snap({ main: doc('retail.shelf') })); assert.ok(R.find('retail.shelf'));
  R.sync(snap({ main: doc() })); assert.equal(R.find('retail.shelf'), null);
});

test('rewriteRefs retargets entities, weapons, assetsUsed and the player model', () => {
  const d = { entities: [{ prefab: 'asset', parameters: { assetId: 'a' } }, { prefab: 'asset', parameters: { assetId: 'z' } }], weapons: [{ asset: 'a' }], assetsUsed: ['a', 'z'], characters: { player: { asset: 'a' } } };
  assert.equal(rewriteRefs(d, 'a', 'b'), 4);
  assert.deepEqual(d.assetsUsed, ['b', 'z']); assert.equal(d.entities[0].parameters.assetId, 'b'); assert.equal(d.entities[1].parameters.assetId, 'z');
});

test('toJSON / load round trip keeps guids, paths, deps and ignores damaged records', () => {
  const R = new Registry(); R.sync(snap({ main: doc('chair') }, [{ id: 'chair', name: 'Chair', hash: '1', bytes: 7 }])); R.rename('chair', 'Seat.glb');
  const j = JSON.parse(JSON.stringify(R.toJSON())); j.push({ guid: 'nope' }, null, { guid: 'g_0000000000000000', kind: 'bogus', ref: 'x', path: 'x' });
  const R2 = new Registry(j); assert.deepEqual(R2.toJSON(), R.toJSON()); assert.equal(R2.size, 2);
});

test('manifest migration: a version 2 project gets an empty registry and keeps everything else', () => {
  const v2 = { ...newManifest('Old'), version: 2 }; delete v2.resources; v2.assets = [{ id: 'cube', hash: 'ab', ext: 'glb', bytes: 3 }];
  const m = migrateManifest(v2); assert.equal(m.version, VERSION); assert.equal(VERSION, 3); assert.deepEqual(m.resources, []); assert.equal(m.assets[0].id, 'cube');
  assert.throws(() => migrateManifest({ ...v2, version: 99 }), /newer n0ise/);
});

test('.n0project round trip keeps the registry (guids, custom paths, dependencies)', async () => {
  const R = new Registry(), d = doc('chair'); R.sync(snap({ main: d }, [{ id: 'chair', name: 'Chair', hash: '1' }])); R.rename('chair', 'Seat.glb'); R.move('main', 'Levels/Act 1');
  const manifest = { ...newManifest('Roundtrip'), resources: R.toJSON() };
  const zip = await exportZip({ manifest, scenes: { main: { format: 'n0ise.core.scene', ...d } }, thumb: null, slots: [] }, []);
  const back = importZip(zip); assert.equal(back.manifest.version, 3);
  const R2 = new Registry(back.manifest.resources); assert.deepEqual(R2.toJSON(), R.toJSON());
  assert.equal(R2.get('chair').path, 'Assets/Models/Seat.glb'); assert.equal(R2.get('main').path, 'Levels/Act 1/main.json');
});

test('unplaced variant models are tracked, packaged and reported when missing', () => {
  const base = { ref: 'lamp', name: 'Lamp', entities: [{ local:'a', prefab:'asset', parameters:{assetId:'base-model'} }] };
  const variant = { ref:'lamp2', name:'Lamp 2', base:'lamp', entities:[], overrides:{a:{parameters:{assetId:'variant-model'}}} };
  const R = new Registry(), scene = { entities: [], prefabs:[base,variant] };
  R.sync(snap({main:scene}, [{id:'base-model'},{id:'variant-model'}], {prefabs:[base,variant]}));
  assert.deepEqual(R.dependencies('lamp2').map(r=>r.ref).sort(), ['lamp','variant-model']);
  assert.deepEqual(R.usedBy('variant-model').map(r=>r.ref), ['lamp2']);
  assert.equal(R.canDelete('variant-model').ok, false);
  const missing = new Registry(); missing.sync(snap({main:scene}, [{id:'base-model'}], {prefabs:[base,variant]}));
  assert.deepEqual(missing.unresolved, [{prefab:'lamp2',ref:'variant-model',kind:'model'}]);
});
