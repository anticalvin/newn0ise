// Core smoke tests: prefab resources, instances, overrides, variants, undo, and the save/reopen and .n0project round trips.
// Same format as core-smoke.mjs.   Run: node tools/core-smoke.mjs prefabs:
export const tests = [];
const PRE = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const q=s=>document.querySelector(s);`;
const tw = (name, url, fn) => tests.push([name, url, '(async()=>{' + PRE + '\nreturn await (' + fn.toString() + ')()})']);

tw('prefabs: make from placed parts, place twice, edit one instance, apply, propagate and keep overrides, revert, unpack, one undo each', '/core.html?start=blank', async () => {
  const E = n0.app.entities, ex = c => n0.exec(c);
  let r = ex({ cmd: 'entity.create', prefab: 'prim.box', id: 'c1', position: [4, 0, 4] }); if (!r.ok) return 'create c1 ' + r.msg;
  r = ex({ cmd: 'entity.create', prefab: 'prim.box', id: 'c2', position: [6, 0, 4], parent: 'c1' }); if (!r.ok) return 'create c2 ' + r.msg;
  const mk = ex({ cmd: 'prefab.create', from: ['c1'], name: 'Crate stack', ref: 'stack' }); if (!mk.ok) return 'create ' + mk.msg;
  if (mk.parts !== 2) return 'parts ' + mk.parts; const I1 = mk.instance;
  if (E.recs.has('c1')) return 'original is still there';
  const pl = ex({ cmd: 'prefab.place', source: 'stack', at: [10, 10], id: 'i2' }); if (!pl.ok) return 'place ' + pl.msg;
  const parts = i => [...E.recs.values()].filter(x => x.link && x.link.inst === i);
  if (parts(I1).length !== 2 || parts('i2').length !== 2) return 'instance parts ' + parts(I1).length + '/' + parts('i2').length;
  const top = i => parts(i).find(x => x.link.local === parts(i)[0].link.local);
  // override one part of instance 2
  const p2 = parts('i2')[0]; const col = ex({ cmd: 'entity.set', id: p2.id, parameters: { color: '#ff0000' } }); if (!col.ok) return 'override ' + col.msg;
  const insp = ex({ cmd: 'prefab.inspect', id: 'i2' }); if (!insp.ok || insp.overrides !== 1) return 'inspect overrides ' + JSON.stringify(insp);
  if (ex({ cmd: 'prefab.inspect', id: I1 }).overrides !== 0) return 'instance 1 should have none';
  // apply a change from instance 1, instance 2 follows and keeps its override
  const q1 = parts(I1)[1]; ex({ cmd: 'entity.set', id: q1.id, parameters: { color: '#00ff00' } });
  const ap = ex({ cmd: 'prefab.apply', id: I1 }); if (!ap.ok) return 'apply ' + ap.msg;
  const mate = parts('i2').find(x => x.link.local === q1.link.local); if (mate.parameters.color !== '#00ff00') return 'propagation missed: ' + mate.parameters.color;
  if (parts('i2').find(x => x.link.local === p2.link.local).parameters.color !== '#ff0000') return 'override was lost';
  ex({ cmd: 'undo' }); const mate2 = parts('i2').find(x => x.link.local === q1.link.local); if (mate2.parameters.color === '#00ff00') return 'apply is not one undo step';
  ex({ cmd: 'redo' });
  const rv = ex({ cmd: 'prefab.revert', id: 'i2' }); if (!rv.ok) return 'revert ' + rv.msg; if (ex({ cmd: 'prefab.inspect', id: 'i2' }).overrides !== 0) return 'revert left overrides';
  const up = ex({ cmd: 'prefab.unpack', id: 'i2' }); if (!up.ok) return 'unpack ' + up.msg; if (parts('i2').length || E.recs.has('i2')) return 'unpack left links';
  ex({ cmd: 'undo' }); if (!E.recs.has('i2') || parts('i2').length !== 2) return 'undo of unpack';
  const dl = ex({ cmd: 'prefab.delete', source: 'stack' }); if (dl.ok) return 'delete of a used prefab was allowed';
  return true;
});

tw('prefabs: variant keeps its own change when the base changes; resources lists the prefab and its users', '/core.html?start=blank', async () => {
  const E = n0.app.entities, ex = c => n0.exec(c);
  ex({ cmd: 'entity.create', prefab: 'prim.box', id: 'b1', position: [4, 0, 4] });
  const mk = ex({ cmd: 'prefab.create', from: ['b1'], name: 'Box', ref: 'box' }); if (!mk.ok) return mk.msg;
  const vr = ex({ cmd: 'prefab.variant', source: 'box', name: 'Big box', ref: 'bigbox' }); if (!vr.ok) return 'variant ' + vr.msg;
  const pl = ex({ cmd: 'prefab.place', source: 'bigbox', at: [8, 8], id: 'v1' }); if (!pl.ok) return 'place variant ' + pl.msg;
  const part = [...E.recs.values()].find(x => x.link && x.link.inst === 'v1'); ex({ cmd: 'entity.set', id: part.id, parameters: { color: '#ffff00' } });
  if (!ex({ cmd: 'prefab.apply', id: 'v1' }).ok) return 'apply on variant';
  const base = [...E.recs.values()].find(x => x.link && x.link.inst === mk.instance); ex({ cmd: 'entity.set', id: base.id, parameters: { color: '#00ffff' } });
  if (!ex({ cmd: 'prefab.apply', id: mk.instance }).ok) return 'apply on base';
  const again = [...E.recs.values()].find(x => x.link && x.link.inst === 'v1'); if (again.parameters.color !== '#ffff00') return 'variant lost its own change: ' + again.parameters.color;
  const l = await ex({ cmd: 'resource.list' }); const P = l.resources.filter(r => r.kind === 'prefab');
  if (P.length !== 2) return 'registry prefabs ' + P.map(r => r.path).join(); const B = P.find(r => r.ref === 'box');
  if (!B.usedBy) return 'base prefab not counted as used';
  const del = await ex({ cmd: 'resource.delete', id: 'box' }); if (del.ok) return 'deleted a prefab that is in use';
  const ck = await ex({ cmd: 'resource.check' }); if (!ck.clean) return 'check ' + JSON.stringify(ck.problems);
  return true;
});

tw('prefabs: the inspector offers Make prefab, then Apply, Revert and Unpack for an instance', '/core.html?start=blank', async () => {
  const E = n0.app.entities, ex = c => n0.exec(c);
  ex({ cmd: 'entity.create', prefab: 'prim.box', id: 'z1', position: [4, 0, 4] });
  q('#mode [data-m=edit]').click(); await wait(200); q('[data-workspace=Scene]').click(); await wait(300);
  const sel = id => { q('[data-entity="' + id + '"]').click(); return wait(300); };
  await sel('z1'); const sec = q('.ws-prefab'); if (!sec) return 'no PREFAB section for a plain entity';
  const inp = sec.querySelector('[data-p-name]'); inp.value = 'Zed'; sec.querySelector('[data-p=make]').click(); await wait(300);
  if (![...E.recs.values()].some(x => x.prefab === 'prefab.instance')) return 'Make prefab did not create an instance';
  const root = [...E.recs.values()].find(x => x.prefab === 'prefab.instance'); await sel(root.id);
  const labels = [...document.querySelectorAll('.ws-prefab button')].map(b => b.textContent); if (!['Apply to prefab', 'Revert instance', 'Unpack'].every(l => labels.includes(l))) return 'buttons ' + labels.join();
  document.querySelector('.ws-prefab [data-p=unpack]').click(); await wait(300); if ([...E.recs.values()].some(x => x.prefab === 'prefab.instance')) return 'Unpack left the instance';
  return true;
});

tw('prefabs: prefabs and instances survive save, reopen and a .n0project round trip', '/core.html?start=blank', async () => {
  const E = n0.app.entities, ex = c => n0.exec(c);
  ex({ cmd: 'entity.create', prefab: 'prim.box', id: 's1', position: [4, 0, 4] });
  const mk = ex({ cmd: 'prefab.create', from: ['s1'], name: 'Saved box', ref: 'savedbox' }); if (!mk.ok) return mk.msg;
  ex({ cmd: 'prefab.place', source: 'savedbox', at: [9, 9], id: 's2' }); const part = [...E.recs.values()].find(x => x.link && x.link.inst === 's2'); ex({ cmd: 'entity.set', id: part.id, parameters: { color: '#0000ff' } });
  const d = await n0.app.core.serialize(); if (!d.prefabs || !d.prefabs.length) return 'scene document has no prefabs';
  const ids = () => [...E.recs.values()].filter(x => x.link).map(x => x.id + ':' + x.link.inst + ':' + x.parameters.color).sort().join();
  const before = ids();
  n0.app.newScene(); if (n0.app.prefabs.defs.size) return 'new scene kept prefabs';
  await n0.app.core.load(d);
  if (!n0.app.prefabs.get('savedbox')) return 'prefab not restored'; if (ids() !== before) return 'instances differ after reopen:\n' + before + '\n' + ids();
  const ex2 = ex({ cmd: 'prefab.export', source: 'savedbox' }); if (!ex2.ok || ex2.doc.format !== 'n0ise.prefab') return 'export ' + JSON.stringify(ex2).slice(0, 200);
  n0.app.newScene(); const im = ex({ cmd: 'prefab.import', doc: ex2.doc }); if (!im.ok) return 'import prefab ' + im.msg;
  const pl = ex({ cmd: 'prefab.place', source: 'savedbox', at: [1, 1], id: 'n1' }); if (!pl.ok) return 'place after import ' + pl.msg;
  return true;
});
