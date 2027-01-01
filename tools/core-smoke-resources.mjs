// Core smoke tests: resource registry (stable ids, dependencies, rename/move/replace/delete), the Content browser panel, the schema inspector, and the clean-browser .n0project round trip.
// Same format as core-smoke.mjs: each body runs inside the page and returns true or a string describing the failure.   Run: node tools/core-smoke.mjs resources:
export const tests = [];
const PRE = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const q=s=>document.querySelector(s);
const glb=()=>{const pos=new Float32Array([0,0,0,1,0,0,0,1,0,1,1,0,0,0,1,1,0,1,0,1,1,1,1,1]);const idx=new Uint16Array([0,1,2,1,3,2,4,6,5,5,6,7,0,4,1,1,4,5,2,3,6,3,7,6,0,2,4,2,6,4,1,5,3,3,5,7]);
const bin=new Uint8Array(pos.byteLength+idx.byteLength);bin.set(new Uint8Array(pos.buffer),0);bin.set(new Uint8Array(idx.buffer),pos.byteLength);
const j={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0},indices:1}]}],buffers:[{byteLength:bin.length}],bufferViews:[{buffer:0,byteOffset:0,byteLength:pos.byteLength},{buffer:0,byteOffset:pos.byteLength,byteLength:idx.byteLength}],accessors:[{bufferView:0,componentType:5126,count:8,type:'VEC3',min:[0,0,0],max:[1,1,1]},{bufferView:1,componentType:5123,count:36,type:'SCALAR'}]};
const js=new TextEncoder().encode(JSON.stringify(j));const js2=new Uint8Array(js.length+(4-js.length%4)%4).fill(32);js2.set(js);const total=12+8+js2.length+8+bin.length,out=new Uint8Array(total),dv=new DataView(out.buffer);
dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,js2.length,true);dv.setUint32(16,0x4E4F534A,true);out.set(js2,20);const o=20+js2.length;dv.setUint32(o,bin.length,true);dv.setUint32(o+4,0x004E4942,true);out.set(bin,o+8);return out;};
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};`;
const tw = (name, url, fn) => tests.push([name, url, '(async()=>{' + PRE + '\nreturn await (' + fn.toString() + ')()})']);

tw('resources: guids, dependencies, rename and move never touch a reference, replace and delete are safe and undoable', '/core.html?start=blank', async () => {
  const a = n0.app, E = a.entities;
  for (const [id, h] of [['crate-a', 1], ['crate-b', 1.5]]) { const r = await a.importer.import({ id, name: id, bytes: glb(), license: 'own', height: h }); if (!r.ok) return 'import ' + r.msg; }
  n0.exec({ cmd: 'asset.place', assetId: 'crate-a', at: [3, 2], id: 'p1' }); n0.exec({ cmd: 'asset.place', assetId: 'crate-a', at: [5, 2], id: 'p2' });
  const l = await n0.exec({ cmd: 'resource.list' }); if (!l.ok) return 'list ' + l.msg;
  const A = l.resources.find(r => r.ref === 'crate-a'), B = l.resources.find(r => r.ref === 'crate-b'), S = l.resources.find(r => r.kind === 'scene');
  if (!A || !B || !S) return 'registry is missing something: ' + l.resources.map(r => r.path).join();
  if (!/^g_[0-9a-f]{16}$/.test(A.guid)) return 'guid shape ' + A.guid; if (A.usedBy !== 1 || B.usedBy !== 0) return 'usedBy ' + A.usedBy + '/' + B.usedBy;
  const ids = () => E.list().map(e => E.get(e.id).parameters.assetId).join();
  const before = ids(); const rn = await n0.exec({ cmd: 'resource.rename', id: 'crate-a', name: 'Wooden crate.glb' }); if (!rn.ok) return 'rename ' + rn.msg;
  const mv = await n0.exec({ cmd: 'resource.move', id: A.guid, folder: 'Assets/Props/Boxes' }); if (!mv.ok) return 'move ' + mv.msg;
  if (ids() !== before) return 'rename or move changed a reference';
  if ((await n0.exec({ cmd: 'resource.inspect', id: A.guid })).resource.path !== 'Assets/Props/Boxes/Wooden crate.glb') return 'path after move';
  if ((await n0.exec({ cmd: 'resource.rename', id: 'crate-b', name: 'Wooden crate.glb' })).ok === true) { /* different folder: allowed */ }
  n0.exec({ cmd: 'undo' }); n0.exec({ cmd: 'undo' }); n0.exec({ cmd: 'undo' }); await wait(100);
  if ((await n0.exec({ cmd: 'resource.inspect', id: A.guid })).resource.path !== 'Assets/Models/crate-a.glb') return 'undo did not restore the path';
  const dd = await n0.exec({ cmd: 'resource.delete', id: 'crate-a' }); if (dd.ok || dd.code !== 'resource.inuse' || !dd.usedBy.length) return 'delete of a used model was not refused: ' + JSON.stringify(dd);
  const rp = await n0.exec({ cmd: 'resource.replace', from: 'crate-a', to: 'crate-b' }); if (!rp.ok || rp.changed !== 2) return 'replace ' + JSON.stringify(rp);
  if (ids() !== 'crate-b,crate-b') return 'replace result ' + ids();
  n0.exec({ cmd: 'undo' }); await wait(100); if (ids() !== 'crate-a,crate-a') return 'replace is not one undo step: ' + ids();
  n0.exec({ cmd: 'redo' }); await wait(100);
  const del = await n0.exec({ cmd: 'resource.delete', id: 'crate-a' }); if (!del.ok) return 'delete unused ' + del.msg; if (a.assets.has('crate-a')) return 'asset still loaded after delete';
  n0.exec({ cmd: 'undo' }); await wait(600); if (!a.assets.has('crate-a')) return 'undo did not bring the model back';
  const ck = await n0.exec({ cmd: 'resource.check' }); if (!ck.clean) return 'check not clean: ' + JSON.stringify(ck.problems);
  return true;
});

tw('resources: Content workspace lists, filters, inspects and renames from the panel', '/core.html?start=blank', async () => {
  const a = n0.app; await a.importer.import({ id: 'crate-x', name: 'Crate X', bytes: glb(), license: 'own', height: 1 }); n0.exec({ cmd: 'asset.place', assetId: 'crate-x', at: [2, 2] });
  q('#mode [data-m=edit]').click(); await wait(200); q('[data-workspace=Content]').click(); await wait(800);
  if (!q('.ws-content .ws-res')) return 'no rows in the Content panel';
  const row = [...document.querySelectorAll('.ws-res')].find(r => /Crate X/.test(r.textContent)); if (!row) return 'imported model not listed';
  row.click(); await wait(500); if (!/crate-x/.test(q('.ws-res-detail').innerText)) return 'detail not shown';
  if (!/Levels\/main\.json/.test(q('.ws-res-detail').innerText)) return 'used-by not shown';
  q('[data-act=rename]').click(); await wait(100); const f = q('form[data-form=rename]'); f.elements.v.value = 'Crate Y.glb'; f.requestSubmit(); await wait(700);
  if (!/Crate Y\.glb/.test(q('.ws-res-detail').innerText)) return 'rename not shown';
  q('.ws-chips [data-kind=scene]').click(); await wait(500); if ([...document.querySelectorAll('.ws-res')].some(r => /Crate/.test(r.textContent))) return 'kind filter did not filter';
  const s = q('.ws-search'); s.value = 'main'; s.dispatchEvent(new Event('input', { bubbles: true })); await wait(700); if (document.querySelectorAll('.ws-res').length !== 1) return 'search did not narrow to 1';
  return true;
});

tw('resources: schema inspector edits transform, prefab parameters and component fields through entity.set, one undo each', '/core.html?start=blank', async () => {
  const a = n0.app, E = a.entities; n0.exec({ cmd: 'entity.create', prefab: 'prim.box', id: 'bx', position: [2, 0, 3], parameters: { size: [1, 1, 1], color: '#b9b4ac' } }); n0.exec({ cmd: 'component.add', id: 'bx', component: 'health' });
  q('#mode [data-m=edit]').click(); await wait(200); q('[data-workspace=Scene]').click(); await wait(300); q('[data-entity=bx]').click(); await wait(400);
  const names = [...document.querySelectorAll('.ws-inspector .ws-field')].map(f => f.dataset.field); for (const n of ['position', 'rotationDeg', 'scale', 'size', 'color', 'max', 'regen', 'onDeath']) if (!names.includes(n)) return 'field missing: ' + n + ' (have ' + names + ')';
  const fire = (el, v) => { el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); };
  const hist0 = a.core.ptr; fire(q('#pp-color'), '#cc3322'); await wait(300); if (E.get('bx').parameters.color !== '#cc3322') return 'colour not applied';
  fire(document.querySelectorAll('.ws-field[data-field=size] input')[1], '2.5'); await wait(300); if (E.get('bx').parameters.size[1] !== 2.5) return 'size not applied';
  fire(document.querySelectorAll('.ws-field[data-field=rotationDeg] input')[1], '90'); await wait(300); if (Math.abs(E.get('bx').transform.rotation[1] - Math.PI / 2) > 1e-3) return 'rotation not applied';
  fire(q('#c-health-max'), '250'); await wait(300); if (E.get('bx').components.health.max !== 250) return 'component field not applied';
  fire(q('#c-health-max'), '-5'); await wait(300); if (E.get('bx').components.health.max !== 250) return 'an invalid value changed the component';
  if (a.core.ptr - hist0 !== 4) return 'expected 4 undo entries, got ' + (a.core.ptr - hist0);
  n0.exec({ cmd: 'undo' }); await wait(100); if (E.get('bx').components.health.max === 250) return 'undo did not revert the component edit';
  return true;
});

tw('resources: round trip part 1: build a project, rename, save, export .n0project', '/core.html?start=blank', async () => {
  const a = n0.app; sessionStorage.removeItem('n0res.zip');
  for (const id of ['crate-a', 'crate-b']) await a.importer.import({ id, name: id, bytes: glb(), license: 'own', height: 1 });
  n0.exec({ cmd: 'asset.place', assetId: 'crate-b', at: [3, 2] });
  const rn = await n0.exec({ cmd: 'resource.rename', id: 'crate-b', name: 'Big crate.glb' }); if (!rn.ok) return 'rename ' + rn.msg;
  const mv = await n0.exec({ cmd: 'resource.move', id: 'main', folder: 'Levels/Act 1' }); if (!mv.ok) return 'move ' + mv.msg;
  const s = await n0.exec({ cmd: 'project.save', name: 'Resource round trip' }); if (!s.ok) return 'save ' + s.msg;
  const stored = await a.projects.store.loadProject(s.id); if (stored.manifest.version !== 3 || stored.manifest.resources.length !== 3) return 'manifest v3 / resources: ' + stored.manifest.version + '/' + stored.manifest.resources.length;
  const pk = await a.projects.pack(s.id); if (pk.assets !== 2) return 'unused imported model was not packed: ' + pk.assets;
  sessionStorage.setItem('n0res.zip', b64(pk.bytes)); sessionStorage.setItem('n0res.reg', JSON.stringify(a.resources.toJSON().map(r => [r.guid, r.path])));
  return true;
});
tw('resources: round trip part 2: wipe the browser, open the file, same guids, paths and a clean check', '/core.html?start=blank', async () => {
  const a = n0.app, st = a.projects.store, z = sessionStorage.getItem('n0res.zip'); if (!z) return 'part 1 did not run';
  for (const k of await st.kvKeys()) await st.kvDel(k); localStorage.clear();
  const u = Uint8Array.from(atob(z), c => c.charCodeAt(0)), r = await a.projects.importFile(new File([u], 'x.n0project')); if (!r.id) return 'import failed';
  const o = await n0.exec({ cmd: 'project.open', id: r.id }); if (!o.ok) return 'open ' + o.msg; await wait(800);
  const want = JSON.parse(sessionStorage.getItem('n0res.reg')), got = (await n0.exec({ cmd: 'resource.list' })).resources.map(x => [x.guid, x.path]);
  if (JSON.stringify(want.slice().sort()) !== JSON.stringify(got.slice().sort())) return 'registry differs after reopening:\n' + JSON.stringify(want) + '\n' + JSON.stringify(got);
  const ck = await n0.exec({ cmd: 'resource.check' }); if (!ck.clean) return 'check not clean: ' + JSON.stringify(ck.problems);
  if (!a.entities.list().length) return 'scene did not load'; return true;
});

tw('resources: asset pipeline graph follows real imported model, prefab and scene and survives rename', '/core.html?start=blank', async () => {
  const a=n0.app; await a.importer.import({id:'pipeline-crate',name:'Pipeline crate',bytes:glb(),license:'own',height:1});
  const placed=n0.exec({cmd:'asset.place',assetId:'pipeline-crate',at:[3,2]});
  if(!placed.ok) return 'place '+placed.msg;
  const ent=a.entities.serialize().find(e=>e.parameters?.assetId==='pipeline-crate');
  if(!ent) return 'missing placed model';
  const mk=n0.exec({cmd:'prefab.create',from:[ent.id],name:'Crate prefab',ref:'pipeline-prefab'});
  if(!mk.ok) return 'prefab '+mk.msg;
  const g=await n0.exec({cmd:'resource.pipeline',id:'pipeline-crate'});
  if(!g.ok||g.consumers<2||g.issues.length) return 'graph '+JSON.stringify(g);
  q('#mode [data-m=edit]').click(); await wait(200); q('[data-workspace=Content]').click(); await wait(800);
  const row=[...document.querySelectorAll('.ws-res')].find(r=>/Pipeline crate/.test(r.textContent));
  if(!row) return 'model row missing'; row.click(); await wait(500);
  q('[data-act=pipeline]').click(); await wait(500);
  const graph=q('.ws-pipeline'); if(!graph||!graph.innerText.includes('Crate prefab')||!graph.innerText.includes('main.json')) return 'visible graph missing actual dependencies';
  const node=[...graph.querySelectorAll('.ws-pipeline-node')].find(n=>/Crate prefab/.test(n.innerText)); node.click(); await wait(500);
  if(!q('.ws-pipeline-node.selected')?.innerText.includes('Crate prefab')) return 'node navigation failed';
  const renamed=await n0.exec({cmd:'resource.rename',id:'pipeline-crate',name:'Revised crate.glb'});
  if(!renamed.ok) return 'rename '+renamed.msg;
  const next=await n0.exec({cmd:'resource.pipeline',id:'pipeline-prefab'});
  if(!next.nodes.some(n=>n.path.endsWith('Revised crate.glb'))) return 'dependency identity lost on rename';
  return true;
});
