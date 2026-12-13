// Core smoke tests: geographic import workflow (persistent feature ids, authored overrides, build, re-import, save and reopen). Same format as core-smoke.mjs.   Run: node tools/core-smoke.mjs geo:
import fs from 'node:fs';
export const tests = [];
const FC = fs.readFileSync(new URL('./fixtures/geo-sample.json', import.meta.url), 'utf8');
const PRE = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const q=s=>document.querySelector(s);const FC=${FC};`;
const tw = (name, url, fn) => tests.push([name, url, '(async()=>{' + PRE + '\nreturn await (' + fn.toString() + ')()})']);

tw('geo: import gives persistent ids, overrides author changes, build is idempotent, re-import keeps overrides, undo is one step', '/core.html?start=blank', async () => {
  const E = n0.app.entities, ex = c => n0.exec(c), built = () => [...E.recs.values()].filter(r => r.state && r.state.geo && r.state.geo.fid);
  const im = ex({ cmd: 'geo.import', geojson: FC, name: 'Cape Town test', ref: 'ct' }); if (!im.ok) return 'import ' + im.msg; if (im.counts.building !== 3 || im.counts.road !== 2) return 'counts ' + JSON.stringify(im.counts);
  const b1 = ex({ cmd: 'geo.build', set: 'ct' }); if (!b1.ok) return 'build ' + b1.msg; const ids1 = built().map(r => r.id).sort();
  if (!ids1.length) return 'nothing built'; const shop = built().find(r => r.state.geo.fid === 'osm:way/1001'); if (!shop) return 'shop missing';
  const ov = ex({ cmd: 'geo.override', set: 'ct', fid: 'osm:way/1001', patch: { levels: 6 } }); if (!ov.ok) return 'override ' + ov.msg;
  ex({ cmd: 'geo.override', set: 'ct', fid: 'osm:way/1002', patch: { hidden: true } }); ex({ cmd: 'geo.build', set: 'ct' });
  const shop2 = built().find(r => r.state.geo.fid === 'osm:way/1001'); if (shop2.id !== shop.id) return 'entity id changed on rebuild'; if (shop2.parameters.size[1] !== 18) return 'levels override not applied: ' + shop2.parameters.size;
  if (built().some(r => r.state.geo.fid === 'osm:way/1002')) return 'hidden feature was built';
  const bad = ex({ cmd: 'geo.override', set: 'ct', fid: 'osm:way/9999', patch: { hidden: true } }); if (bad.ok) return 'override of a missing feature accepted';
  const fc2 = JSON.parse(JSON.stringify(FC)); fc2.features = fc2.features.filter(f => f.id !== 'way/1002'); fc2.features[0].properties['building:levels'] = '4';
  const re = ex({ cmd: 'geo.reimport', set: 'ct', geojson: fc2 }); if (!re.ok || re.removed !== 1 || re.changed !== 1 || re.orphanedOverrides.length !== 1) return 'reimport ' + JSON.stringify(re);
  const insp = ex({ cmd: 'geo.inspect', set: 'ct', fid: 'osm:way/1001' }); if (!insp.override || insp.override.levels !== 6) return 'override lost on re-import';
  ex({ cmd: 'undo' }); const insp2 = ex({ cmd: 'geo.inspect', set: 'ct', fid: 'osm:way/1002' }); if (!insp2.ok) return 'undo of reimport did not bring the feature back';
  const list = ex({ cmd: 'resource.list', kind: 'geo' }); const l = await list; if (!l.resources.some(r => r.kind === 'geo' && r.path.startsWith('Worlds/'))) return 'geo set not in the Content registry';
  return true;
});

tw('geo: a set survives save and reopen, a feature can be replaced by a prefab, and Content builds and deletes it', '/core.html?start=blank', async () => {
  const E = n0.app.entities, ex = c => n0.exec(c);
  ex({ cmd: 'geo.import', geojson: FC, name: 'Saved set', ref: 'sv' });
  ex({ cmd: 'entity.create', prefab: 'prim.box', id: 'shopbox', position: [3, 0, 3] }); const pf = ex({ cmd: 'prefab.create', from: ['shopbox'], name: 'Shopfront', ref: 'shopfront' }); if (!pf.ok) return 'prefab ' + pf.msg;
  ex({ cmd: 'entity.remove', id: pf.instance });
  ex({ cmd: 'geo.override', set: 'sv', fid: 'osm:way/1001', patch: { replace: 'shopfront', yawDeg: 15 } }); const b = ex({ cmd: 'geo.build', set: 'sv' }); if (!b.ok) return 'build ' + b.msg;
  const inst = [...E.recs.values()].find(r => r.prefab === 'prefab.instance' && r.state && r.state.geo && r.state.geo.fid === 'osm:way/1001'); if (!inst) return 'no prefab instance for the replaced feature';
  const doc = await n0.app.core.serialize(); if (!doc.geo || !doc.geo.length) return 'scene document has no geo sets';
  n0.app.newScene(); if (n0.app.geoSets.sets.size) return 'new scene kept geo sets'; await n0.app.core.load(doc);
  const insp = ex({ cmd: 'geo.inspect', set: 'sv', fid: 'osm:way/1001' }); if (!insp.ok || insp.override.replace !== 'shopfront') return 'set did not come back with its override';
  q('#mode [data-m=edit]').click(); await wait(200); q('[data-workspace=Content]').click(); await wait(700);
  const chip = q('[data-kind=geo]'); if (!chip) return 'no Geo chip in Content'; chip.click(); await wait(500);
  const row = q('[data-res]'); if (!row) return 'no geo row'; row.click(); await wait(400); const place = q('[data-act=place]'); if (!place || !/Build in scene/.test(place.textContent)) return 'no Build in scene button';
  ex({ cmd: 'entity.remove', id: 'geo_sv' }); place.click(); await wait(600); if (!E.recs.has('geo_sv')) return 'Build in scene did nothing';
  const del = ex({ cmd: 'geo.delete', set: 'sv' }); if (!del.ok || E.recs.has('geo_sv')) return 'delete ' + JSON.stringify(del); return true;
});
