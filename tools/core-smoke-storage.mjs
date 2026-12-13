// Core smoke tests: OPFS/IndexedDB blob store and folder projects. Same format as core-smoke.mjs.   Run: node tools/core-smoke.mjs storage:
// A folder project is tested against an OPFS directory handle (same FileSystemDirectoryHandle API as showDirectoryPicker, without a picker).
export const tests = [];
const PRE = `const wait=ms=>new Promise(r=>setTimeout(r,ms));const q=s=>document.querySelector(s);
const glb=()=>{const pos=new Float32Array([0,0,0,1,0,0,0,1,0,1,1,0,0,0,1,1,0,1,0,1,1,1,1,1]);const idx=new Uint16Array([0,1,2,1,3,2,4,6,5,5,6,7,0,4,1,1,4,5,2,3,6,3,7,6,0,2,4,2,6,4,1,5,3,3,5,7]);
const bin=new Uint8Array(pos.byteLength+idx.byteLength);bin.set(new Uint8Array(pos.buffer),0);bin.set(new Uint8Array(idx.buffer),pos.byteLength);
const j={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0},indices:1}]}],buffers:[{byteLength:bin.length}],bufferViews:[{buffer:0,byteOffset:0,byteLength:pos.byteLength},{buffer:0,byteOffset:pos.byteLength,byteLength:idx.byteLength}],accessors:[{bufferView:0,componentType:5126,count:8,type:'VEC3',min:[0,0,0],max:[1,1,1]},{bufferView:1,componentType:5123,count:36,type:'SCALAR'}]};
const js=new TextEncoder().encode(JSON.stringify(j));const js2=new Uint8Array(js.length+(4-js.length%4)%4).fill(32);js2.set(js);const total=12+8+js2.length+8+bin.length,out=new Uint8Array(total),dv=new DataView(out.buffer);
dv.setUint32(0,0x46546C67,true);dv.setUint32(4,2,true);dv.setUint32(8,total,true);dv.setUint32(12,js2.length,true);dv.setUint32(16,0x4E4F534A,true);out.set(js2,20);const o=20+js2.length;dv.setUint32(o,bin.length,true);dv.setUint32(o+4,0x004E4942,true);out.set(bin,o+8);return out;};`;
const tw = (name, url, fn) => tests.push([name, url, '(async()=>{' + PRE + '\nreturn await (' + fn.toString() + ')()})']);

tw('storage: imported models are kept by content hash, restore from it, legacy records migrate, prune keeps what is referenced', '/core.html?start=blank', async () => {
  const a = n0.app;
  const st = await n0.exec({ cmd: 'storage.status' }); if (!st.ok || !['opfs', 'indexeddb'].includes(st.backend)) return 'status ' + JSON.stringify(st);
  const r = await a.importer.import({ id: 'blobbox', name: 'blobbox', bytes: glb(), license: 'own', height: 1 }); if (!r.ok) return 'import ' + r.msg;
  const open = indexedDB.open('n0ise-core'); const db = await new Promise((ok, no) => { open.onsuccess = () => ok(open.result); open.onerror = () => no(open.error); });
  const get = k => new Promise(ok => { const q2 = db.transaction('kv').objectStore('kv').get(k); q2.onsuccess = () => ok(q2.result); });
  const rec = await get('asset:blobbox'); if (!rec || !rec.hash || rec.bytes) return 'record should hold a hash, not bytes: ' + JSON.stringify(Object.keys(rec || {}));
  const h = await a.importer.hash('blobbox'); if (rec.hash !== h) return 'hash differs from the content hash';
  // a legacy record: bytes inline
  const put = (k, v) => new Promise(ok => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; });
  await put('asset:oldbox', { meta: { ...a.importer.items.get('blobbox').meta, id: 'oldbox', name: 'oldbox' }, bytes: glb() });
  const mem = id => { a.assets.items.delete(id); a.assets.cache.delete(id); a.importer.items.delete(id); };
  mem('blobbox'); mem('oldbox'); await a.importer.restore(); if (!a.assets.has('blobbox')) return 'blobbox did not restore from the blob store'; if (!a.assets.has('oldbox')) return 'legacy record did not restore';
  await wait(800); const rec2 = await get('asset:oldbox'); if (!rec2 || !rec2.hash || rec2.bytes) return 'legacy record was not migrated to a hash: ' + JSON.stringify(Object.keys(rec2 || {}));
  const p = await n0.exec({ cmd: 'storage.prune' }); if (!p.ok) return 'prune ' + p.msg; mem('blobbox'); await a.importer.restore(); if (!a.assets.has('blobbox')) return 'prune deleted a blob that is still referenced';
  return true;
});
tw('storage: a project saves to a folder and opens from it with the same ids, unchanged files are skipped, and the folder is an unzipped .n0project', '/core.html?start=blank', async () => {
  const a = n0.app, ex = c => n0.exec(c);
  const r = await a.importer.import({ id: 'foldbox', name: 'foldbox', bytes: glb(), license: 'own', height: 1 }); if (!r.ok) return 'import ' + r.msg;
  ex({ cmd: 'asset.place', assetId: 'foldbox', at: [3, 3], id: 'fp1' });
  ex({ cmd: 'entity.create', prefab: 'prim.box', id: 'fb1', position: [6, 0, 6] });
  const root = await navigator.storage.getDirectory(); try { await root.removeEntry('test-folder-project', { recursive: true }); } catch (e) { }
  const dir = await root.getDirectoryHandle('test-folder-project', { create: true });
  const s1 = await a.projects.saveToFolder(dir, undefined, {}); if (!s1.ok) return 'save ' + s1.msg; if (s1.written < 3) return 'too few files ' + s1.written;
  const names = []; const walk = async (d, p) => { for await (const [n, h] of d.entries()) { if (h.kind === 'directory') await walk(h, p + n + '/'); else names.push(p + n); } }; await walk(dir, '');
  if (!names.includes('project.n0project.json') || !names.some(n => /^scenes\/.+\.json$/.test(n)) || !names.some(n => /^assets\/[0-9a-f]{16,}\.glb$/.test(n))) return 'layout ' + names.join();
  const s2 = await a.projects.saveToFolder(dir, s1.id, {}); if (!s2.ok) return 'second save ' + s2.msg; if (s2.unchanged < 1) return 'unchanged model was rewritten: ' + JSON.stringify(s2);
  const guids = (await ex({ cmd: 'resource.list' })).resources.map(x => x.guid + x.ref).sort().join();
  ex({ cmd: 'entity.remove', id: 'fb1' }); ex({ cmd: 'entity.remove', id: 'fp1' });
  const o = await a.projects.openFromFolder(dir); if (!o.ok) return 'open ' + o.msg; await wait(600);
  if (!a.entities.recs.has('fp1') || !a.entities.recs.has('fb1')) return 'scene not restored from the folder';
  const after = (await ex({ cmd: 'resource.list' })).resources.map(x => x.guid + x.ref).sort().join(); if (after !== guids) return 'resource ids changed through the folder:\n' + guids + '\n' + after;
  const bad = await root.getDirectoryHandle('empty-dir', { create: true }); const e = await a.projects.openFromFolder(bad); if (e.ok || !/project\.n0project\.json/.test(e.msg)) return 'an empty folder was not refused clearly: ' + JSON.stringify(e);
  return true;
});
