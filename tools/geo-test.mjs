import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { readGeoJSON, mergeRead, cleanOverride, applyOverride, planSet, obb, project, GeoError } from '../src/core/geofeatures.js';
const fc = JSON.parse(fs.readFileSync(new URL('./fixtures/geo-sample.json', import.meta.url)));
test('read: ids are the OpenStreetMap ids, anonymous features get a stable hash id, junk is skipped', () => {
  const r = readGeoJSON(fc); const ids = Object.keys(r.features);
  assert.ok(ids.includes('osm:way/1001') && ids.includes('osm:way/2001') && ids.includes('osm:way/3001'));
  assert.equal(r.counts.building, 3); assert.equal(r.counts.road, 2); assert.equal(r.counts.area, 1); assert.ok(r.skipped.includes('kind'));
  const anon = ids.filter(i => i.startsWith('g:building:')); assert.equal(anon.length, 1);
  const again = readGeoJSON(JSON.parse(JSON.stringify(fc)), { origin: r.origin }); assert.deepEqual(Object.keys(again.features).sort(), ids.sort());
  assert.equal(r.features['osm:way/1001'].levels, 2); assert.equal(r.features['osm:way/1002'].levels, 3);
});
test('read: errors say what is wrong', () => {
  assert.throws(() => readGeoJSON({ type: 'Nope' }), e => e instanceof GeoError && e.code === 'geo.format');
  assert.throws(() => readGeoJSON({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { note: 1 }, geometry: { type: 'Point', coordinates: [1, 2] } }] }), e => e.code === 'geo.empty');
});
test('projection puts north at -z and metres are about right', () => {
  const o = { lat: -33.925, lon: 18.424 }; const [x, z] = project(-33.926, 18.425, o); assert.ok(z > 100 && z < 120, 'south is +z: ' + z); assert.ok(x > 85 && x < 100, 'east is +x: ' + x);
});
test('re-import keeps overrides on surviving features and reports the rest', () => {
  const a = readGeoJSON(fc); let set = { ref: 's', features: a.features, overrides: { 'osm:way/1001': { levels: 5 }, 'osm:way/1002': { hidden: true } }, rev: 1, origin: a.origin };
  const fc2 = JSON.parse(JSON.stringify(fc)); fc2.features = fc2.features.filter(f => f.id !== 'way/1002'); fc2.features[0].properties['building:levels'] = '3';
  fc2.features.push({ type: 'Feature', id: 'way/1003', properties: { building: 'yes' }, geometry: { type: 'Polygon', coordinates: [[[18.4260, -33.9256], [18.4263, -33.9256], [18.4263, -33.9258], [18.4260, -33.9256]] ] } });
  const m = mergeRead(set, readGeoJSON(fc2, { origin: a.origin }));
  assert.deepEqual(m.added, ['osm:way/1003']); assert.deepEqual(m.removed, ['osm:way/1002']); assert.deepEqual(m.changed, ['osm:way/1001']); assert.deepEqual(m.orphaned, ['osm:way/1002']);
  assert.deepEqual(m.set.overrides, { 'osm:way/1001': { levels: 5 } }); assert.equal(m.set.rev, 2);
});
test('overrides validate and clear', () => {
  assert.throws(() => cleanOverride({ nope: 1 }), e => e.code === 'geo.override'); assert.throws(() => cleanOverride({ levels: 0 }), e => e.code === 'geo.override');
  assert.equal(applyOverride({ levels: 3 }, cleanOverride({ levels: null })), null); assert.deepEqual(applyOverride(null, { hidden: true }), { hidden: true });
});
test('planSet applies overrides: hidden skipped, levels change height, moved, replaced becomes an instance, ids are stable', () => {
  const a = readGeoJSON(fc); const set = { ref: 's', features: a.features, overrides: { 'osm:way/1001': { levels: 6, dx: 10 }, 'osm:way/1002': { hidden: true }, 'osm:way/2002': { hidden: true }, 'osm:way/1002x': {} }, rev: 1 };
  const p1 = planSet(set), p2 = planSet(set); assert.deepEqual(p1.items.map(i => i.key), p2.items.map(i => i.key));
  const shop = p1.items.find(i => i.fid === 'osm:way/1001'); assert.equal(shop.parameters.size[1], 18); assert.ok(p1.skipped.hidden >= 1);
  const base = planSet({ ...set, overrides: {} }).items.find(i => i.fid === 'osm:way/1001'); assert.ok(Math.abs(shop.position[0] - base.position[0] - 10) < 0.01);
  assert.ok(!p1.items.some(i => i.fid === 'osm:way/1002') && !p1.items.some(i => i.fid === 'osm:way/2002'));
  const rep = planSet({ ...set, overrides: { 'osm:way/1001': { replace: 'shopfront' } } }).items.find(i => i.fid === 'osm:way/1001'); assert.equal(rep.prefab, 'prefab.instance'); assert.equal(rep.replace, 'shopfront');
  assert.equal(planSet(set, { max: 2 }).items.length, 2); assert.ok(planSet(set, { max: 2 }).skipped.limit > 0);
});
test('obb finds the rectangle of a rotated footprint', () => { const t = 30 * Math.PI / 180, pts = [[0, 0], [10, 0], [10, 4], [0, 4]].map(([x, z]) => [x * Math.cos(t) - z * Math.sin(t), x * Math.sin(t) + z * Math.cos(t)]); const b = obb(pts); assert.ok(Math.abs(Math.max(b.w, b.d) - 10) < 0.05 && Math.abs(Math.min(b.w, b.d) - 4) < 0.05); });
