// Prefab data tests (node): definitions from records, instance specs, the override diff, variants, errors. Run: node --test tools/prefab-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { defFromRecords, instanceSpecs, defEntitiesFromInstance, diffRecord, applyPatch, patchEmpty, resolve, checkDef, dependsOn, childId, PrefabError } from '../src/core/prefabdata.js';
import { Registry, scanDoc } from '../src/core/resources.js';

const rec = (id, prefab, o = {}) => ({ id, prefab, parent: o.parent || null, transform: { position: o.p || [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, parameters: o.params || {}, components: o.comps || {}, state: {}, tags: [] });
const table = (...rs) => new Map(rs.map(r => [r.id, r]));
const raises = (fn, code) => assert.throws(fn, e => e instanceof PrefabError && e.code === code, 'expected ' + code);

test('a definition keeps the tree and moves the first top to the origin', () => {
  const recs = table(rec('house', 'prim.box', { p: [10, 0, 20] }), rec('door', 'prim.box', { parent: 'house', p: [1, 0, 0] }), rec('lamp', 'prim.cylinder', { p: [12, 0, 20] }));
  const { def, origin } = defFromRecords(recs, ['house', 'lamp'], { ref: 'home', name: 'Home' });
  assert.deepEqual(origin, [10, 0, 20]); assert.equal(def.entities.length, 3);
  const house = def.entities.find(e => e.prefab === 'prim.box' && !e.parent), door = def.entities.find(e => e.parent === house.local), lamp = def.entities.find(e => e.prefab === 'prim.cylinder');
  assert.deepEqual(house.transform.position, [0, 0, 0]); assert.deepEqual(door.transform.position, [1, 0, 0]); assert.deepEqual(lamp.transform.position, [2, 0, 0]);
});
test('selecting a child together with its parent is refused', () => {
  const recs = table(rec('a', 'prim.box'), rec('b', 'prim.box', { parent: 'a' }));
  raises(() => defFromRecords(recs, ['a', 'b'], { ref: 'x', name: 'x' }), 'prefab.select');
  raises(() => defFromRecords(recs, ['zz'], { ref: 'x', name: 'x' }), 'prefab.unknown');
});
test('instance specs parent the tops to the root and link every part', () => {
  const { def } = defFromRecords(table(rec('a', 'prim.box'), rec('b', 'prim.box', { parent: 'a' })), ['a'], { ref: 'x', name: 'x' });
  const s = instanceSpecs(def.entities, 'inst1'); assert.equal(s[0].parent, 'inst1'); assert.equal(s[1].parent, s[0].id); assert.equal(s[0].link.inst, 'inst1'); assert.equal(s[0].id, childId('inst1', s[0].link.local));
});
test('diff finds only what changed, patch applies it, and the diff of identical records is empty', () => {
  const base = rec('a', 'prim.box', { params: { size: [1, 1, 1], color: '#aaaaaa' }, comps: { health: { max: 100, regen: 0 } } });
  const cur = structuredClone(base); assert.ok(patchEmpty(diffRecord(base, cur)));
  cur.parameters.color = '#ff0000'; cur.transform.position = [1, 2, 3]; cur.components.health.max = 250; cur.components.pickup = { kind: 'coin' };
  const d = diffRecord(base, cur);
  assert.deepEqual(d, { transform: { position: [1, 2, 3] }, parameters: { color: '#ff0000' }, components: { health: { max: 250 }, pickup: { kind: 'coin' } } });
  const back = applyPatch(base, d); assert.deepEqual(back.parameters, cur.parameters); assert.deepEqual(back.components, cur.components); assert.equal(base.parameters.color, '#aaaaaa');
  delete cur.components.health; assert.equal(diffRecord(base, cur).components.health, null);
});
test('apply then re-apply keeps another instance\'s own override (the propagation rule)', () => {
  const oldE = rec('a', 'prim.box', { params: { color: '#aaaaaa', size: [1, 1, 1] } }), newE = { ...structuredClone(oldE), parameters: { color: '#aaaaaa', size: [2, 2, 2] } };
  const other = structuredClone(oldE); other.parameters.color = '#00ff00';            // an override on instance B
  const target = applyPatch(newE, diffRecord(oldE, other));
  assert.deepEqual(target.parameters, { color: '#00ff00', size: [2, 2, 2] });         // new size arrives, the colour override survives
});
test('variants resolve over the base, nest, and cannot loop', () => {
  const { def: base } = defFromRecords(table(rec('a', 'prim.box', { params: { color: '#aaaaaa' } })), ['a'], { ref: 'base', name: 'Base' });
  const local = base.entities[0].local;
  const v1 = checkDef({ ref: 'v1', name: 'V1', base: 'base', overrides: { [local]: { parameters: { color: '#ff0000' } } }, entities: [] });
  const v2 = checkDef({ ref: 'v2', name: 'V2', base: 'v1', overrides: { [local]: { transform: { position: [0, 5, 0] } } }, entities: [] });
  const defs = { base, v1, v2 }, lib = r => defs[r];
  const r2 = resolve(v2, lib)[0]; assert.equal(r2.parameters.color, '#ff0000'); assert.deepEqual(r2.transform.position, [0, 5, 0]);
  base.entities[0].parameters.size = [3, 3, 3]; assert.deepEqual(resolve(v2, lib)[0].parameters.size, [3, 3, 3]);   // a base change reaches the variant
  assert.equal(dependsOn(v2, lib, 'base'), true); assert.equal(dependsOn(base, lib, 'v2'), false);
  const loop = { ref: 'loop', name: 'L', base: 'loop2', overrides: {}, entities: [] }, loop2 = { ref: 'loop2', name: 'L2', base: 'loop', overrides: {}, entities: [] };
  raises(() => resolve(loop, r => ({ loop, loop2 })[r]), 'prefab.cycle');
  raises(() => resolve({ ref: 'x', base: 'nope', entities: [] }, () => undefined), 'prefab.base');
});
test('parts added to an instance get fresh local ids and join the definition on apply', () => {
  const recs = table(rec('i', 'prefab.instance', { params: { source: 'x' } }), { ...rec('i.n0', 'prim.box', { parent: 'i' }), link: { inst: 'i', local: 'n0' } }, rec('extra', 'prim.sphere', { parent: 'i.n0' }));
  const { entities, locals } = defEntitiesFromInstance(recs, 'i'); assert.equal(entities.length, 2);
  const extra = entities.find(e => e.prefab === 'prim.sphere'); assert.equal(extra.parent, 'n0'); assert.ok(/^a\d+$/.test(extra.local)); assert.equal(locals.get('extra'), extra.local);
});
test('definition validation says what is wrong', () => {
  raises(() => checkDef({ ref: 'bad ref', entities: [{ local: 'a', prefab: 'p' }] }), 'prefab.invalid');
  raises(() => checkDef({ ref: 'x', entities: [] }), 'prefab.invalid');
  raises(() => checkDef({ ref: 'x', entities: [{ local: 'a', prefab: 'p' }, { local: 'a', prefab: 'p' }] }), 'prefab.invalid');
  raises(() => checkDef({ ref: 'x', entities: [{ local: 'a', prefab: 'p', parent: 'zz' }] }), 'prefab.invalid');
});
test('the registry tracks prefabs: instances depend on them, they depend on models and their base', () => {
  const { def } = defFromRecords(table(rec('a', 'asset', { params: { assetId: 'chair' } })), ['a'], { ref: 'seat', name: 'Seat' });
  const variant = { ref: 'seat2', name: 'Seat 2', rev: 1, base: 'seat', overrides: {}, entities: [] };
  const scene = { entities: [rec('inst', 'prefab.instance', { params: { source: 'seat2' } })] };
  assert.deepEqual([...scanDoc(scene).prefabs], ['seat2']);
  const R = new Registry(); R.sync({ scenes: { main: scene }, models: [{ id: 'chair', hash: '1' }], prefabs: [def, variant], catalog: () => false });
  assert.deepEqual(R.usedBy('seat2').map(x => x.ref), ['main']); assert.deepEqual(R.usedBy('seat').map(x => x.ref), ['seat2']); assert.deepEqual(R.usedBy('chair').map(x => x.ref), ['seat']);
  assert.equal(R.get('seat').path, 'Prefabs/Seat.n0prefab'); assert.equal(R.unresolved.length, 0);
  R.rename('seat', 'Chair set.n0prefab'); R.sync({ scenes: { main: scene }, models: [{ id: 'chair', hash: '1' }], prefabs: [def, variant], catalog: () => false });
  assert.equal(R.get('seat').path, 'Prefabs/Chair set.n0prefab'); assert.deepEqual(R.usedBy('seat').map(x => x.ref), ['seat2']);
  const missing = new Registry(); missing.sync({ scenes: { main: scene }, models: [], prefabs: [], catalog: () => false }); assert.deepEqual(missing.unresolved.map(u => u.kind).sort(), ['prefab']);
});
