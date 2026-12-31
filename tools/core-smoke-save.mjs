// Core smoke tests, slice 1 "Save is safe": a linked project keeps every scene when one scene is saved, and map import / archive import never lose or overwrite model bytes.
// Run: node tools/core-smoke.mjs save:      (each body runs in the page and returns true or a string describing the failure)
// DISPOSABLE data only: every project, file and model here is built by the test (in-memory file handles, generated GLBs); nothing reads or writes a real project.
// "Fresh profile" = every key in the project store, localStorage and every imported model are wiped (what Clear site data does to the app's own storage), then the file is opened as a user would (a.files.handle, the same entry as the picker, drop and OS open).
// Linked-file Save goes through a.files.save(), the real Save control; the handle is an in-memory FileSystemFileHandle with the browser's swap-file semantics (a write is only visible after close()).
export const tests = [];
const PRE = `const wait=ms=>new Promise(r=>setTimeout(r,ms));
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const store=await import('/src/core/projectstore.js'); const THREE=await import('three'); const { toGlb } = await import('/src/core/glbimport.js');
const box=async(c,w=1,h=1,d=1)=>{const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c})));return toGlb(g)};
const wipe=async a=>{for(const k of await store.kvKeys())await store.kvDel(k);localStorage.clear();for(const m of a.importer.list())await a.importer.remove(m.id)};
const mkHandle=(name,bytes)=>{const h={kind:'file',name,data:bytes,writes:0,aborts:0,failNext:false,queryPermission:async()=>'granted',requestPermission:async()=>'granted',getFile:async()=>new File([h.data],name),createWritable:async()=>{const buf=[];return{write:async b=>{if(h.failNext)throw new Error('disk full');buf.push(b)},close:async()=>{const n=buf.reduce((s,x)=>s+x.length,0),o=new Uint8Array(n);let i=0;for(const x of buf){o.set(x,i);i+=x.length}h.data=o;h.writes++},abort:async()=>{h.aborts++}}}};return h};
const hashOf=async b=>store.hashBytes(b);
const mapLayers = async (kind) => {   // two visibly different generated maps; B has no water
  const mk = async (id, name, c, w, y, pivot) => ({ id, name, blob: new Blob([await box(c, w, y, w)]), pivot });
  return kind === 'A' ? [await mk('terrain', 'Terrain', 0x228833, 40, 1, [0, 0, 0]), await mk('buildings', 'Buildings', 0xaaaaaa, 6, 8, [5, 0, 5]), await mk('water', 'Water', 0x2266ff, 20, 0.3, [-12, 0, 0])]
    : [await mk('terrain', 'Terrain', 0xbb9944, 60, 2, [0, 0, 0]), await mk('buildings', 'Buildings', 0x884444, 10, 14, [-6, 0, 8])];
};`;
const tw = (name, url, fn) => tests.push([name, url, '(async()=>{' + PRE + '\nreturn await (' + fn.toString() + ')()})']);

tw('save: linked Lobby + Roof, part 1: build a disposable two-scene project file (Roof is the start)', '/core.html?start=blank', async () => {
  const a = n0.app; await wipe(a);
  for (const [id, c] of [['lobbycube', 0xcc3322], ['roofbox', 0x2233cc]]) { const r = await a.importer.import({ id, name: id, bytes: await box(c, id === 'lobbycube' ? 1 : 2), license: 'own', height: 1.5 }); if (!r.ok) return 'import ' + id + ' failed'; }
  n0.exec({ cmd: 'scene.new', preset: 'blank' }); let p = n0.exec({ cmd: 'asset.place', assetId: 'lobbycube', id: 'lobby_cube', position: [2, 0, 3] }); if (!p.ok) return 'lobby place failed: ' + p.msg; const lobby = await a.core.serialize();
  n0.exec({ cmd: 'scene.new', preset: 'blank' }); p = n0.exec({ cmd: 'asset.place', assetId: 'roofbox', id: 'roof_box', position: [-4, 0, 1] }); if (!p.ok) return 'roof place failed: ' + p.msg; const roof = await a.core.serialize();
  const m = store.newManifest('Lobby Roof', 'level'); m.startScene = { scene: 'roof' }; m.scenes = ['lobby', 'roof']; m.rules = { lobbyRule: 'keep me' }; m.tests = { checks: ['boots', 'roof-reachable'] };
  const id = await store.saveProject({ id: 'lobby-roof', manifest: m, scenes: { lobby, roof } }); const pk = await a.projects.pack(id);
  sessionStorage.setItem('sv.file', b64(pk.bytes)); sessionStorage.setItem('sv.lobby', JSON.stringify(lobby)); sessionStorage.setItem('sv.lobbyHash', await hashOf(a.importer.bundle(new Set(['lobbycube']))[0].bytes));
  return true;
});

tw('save: linked Lobby + Roof, part 2: fresh profile, open the file, edit only Roof, press Save', '/core.html?start=blank', async () => {
  const a = n0.app, data = sessionStorage.getItem('sv.file'); if (!data) return 'part 1 did not run'; await wipe(a);
  const h = mkHandle('lobby-roof.n0project', unb64(data)); const r = await a.files.handle(await h.getFile(), h); if (r && r.ok === false) return 'open failed: ' + r.msg; await wait(1200);
  const cur = a.projects.current; if (!cur || cur.scene !== 'roof') return 'the opened scene id was not carried: ' + JSON.stringify(cur);
  if (!a.entities.serialize().some(e => e.id === 'roof_box')) return 'Roof did not open'; if (a.entities.serialize().some(e => e.id === 'lobby_cube')) return 'Lobby leaked into Roof';
  const p = n0.exec({ cmd: 'asset.place', assetId: 'roofbox', id: 'roof_edit', position: [5, 0, 5] }); if (!p.ok) return 'edit failed: ' + p.msg;
  const before = h.data.length, s = await a.files.save(); if (!s || s.ok === false) return 'Save failed: ' + (s && s.msg); if (h.writes !== 1) return 'the linked file was not written (' + h.writes + ' writes)';
  const back = store.importZip(h.data); const ids = Object.keys(back.scenes).sort().join(',');
  if (ids !== 'lobby,roof') return 'saved file has scenes [' + ids + '], expected lobby,roof (was ' + before + ' bytes)';
  if (back.manifest.startScene.scene !== 'roof') return 'start scene changed to ' + back.manifest.startScene.scene;
  if (back.manifest.rules.lobbyRule !== 'keep me' || !back.manifest.tests.checks.includes('roof-reachable')) return 'rules or tests were reset';
  if (JSON.stringify(back.scenes.lobby) !== sessionStorage.getItem('sv.lobby')) return 'Lobby scene was changed by saving Roof';
  const roofIds = back.scenes.roof.entities.map(e => e.id); if (!roofIds.includes('roof_edit') || !roofIds.includes('roof_box')) return 'Roof edit missing: ' + roofIds;
  sessionStorage.setItem('sv.file2', b64(h.data)); return true;
});

tw('save: linked Lobby + Roof, part 3: fresh profile again, the saved file still has both scenes, the start, Lobby\'s model and the edit', '/core.html?start=blank', async () => {
  const a = n0.app, data = sessionStorage.getItem('sv.file2'); if (!data) return 'part 2 did not run'; await wipe(a);
  const h = mkHandle('lobby-roof.n0project', unb64(data)); const r = await a.files.handle(await h.getFile(), h); if (r && r.ok === false) return 'open failed: ' + r.msg; await wait(1200);
  const cur = a.projects.current; if (cur.scene !== 'roof') return 'did not start on Roof: ' + cur.scene;
  if (!a.entities.serialize().some(e => e.id === 'roof_edit')) return 'the Roof edit did not survive';
  const info = await a.projects.info(cur.id); if (info.scenes.sort().join() !== 'lobby,roof') return 'scenes: ' + info.scenes;
  const o = await a.projects.open(cur.id, { scene: 'lobby' }); if (!o.ok || a.projects.current.scene !== 'lobby') return 'could not open Lobby: ' + o.msg; await wait(500);
  const cube = a.entities.serialize().find(e => e.id === 'lobby_cube'); if (!cube) return 'Lobby cube missing'; if (!a.assets.has('lobbycube')) return 'Lobby model missing';
  if (await hashOf(a.importer.bundle(new Set(['lobbycube']))[0].bytes) !== sessionStorage.getItem('sv.lobbyHash')) return 'Lobby model bytes changed';
  const s = await a.files.save(); if (s.ok === false) return 'save from Lobby failed'; const back = store.importZip(h.data);
  if (!back.scenes.roof.entities.some(e => e.id === 'roof_edit')) return 'saving from Lobby (no edits) lost the Roof edit'; if (back.manifest.startScene.scene !== 'roof') return 'start changed after saving Lobby';
  return true;
});

tw('save: the original file is protected: a failed write and a package that would drop a scene change nothing', '/core.html?start=blank', async () => {
  const a = n0.app; await wipe(a);
  const lobby = await a.core.serialize(), m = store.newManifest('Guard', 'level'); m.startScene = { scene: 'a' }; m.scenes = ['a', 'b'];
  const id = await store.saveProject({ id: 'guard', manifest: m, scenes: { a: lobby, b: lobby } }); const pk = await a.projects.pack(id);
  const h = mkHandle('guard.n0project', pk.bytes); await a.files.handle(await h.getFile(), h); await wait(800);
  const orig = h.data; h.failNext = true; await a.files.save(); h.failNext = false;
  if (h.data !== orig) return 'a failed write changed the file'; if (h.aborts < 1) return 'the failed write was not aborted'; if (h.writes !== 0) return 'something was committed';
  let threw = ''; try { store.validatePackage({ ...m, scenes: ['a'] }, { a: lobby }, { scenes: { a: lobby, b: lobby } }); } catch (e) { threw = e.message; } if (!/drop the scene "b"/.test(threw)) return 'a package that drops a scene was accepted: ' + threw;
  threw = ''; try { store.validatePackage({ ...m, startScene: { scene: 'zzz' } }, { a: lobby }); } catch (e) { threw = e.message; } if (!/start scene/.test(threw)) return 'a missing start scene was accepted';
  const s = await a.files.save(); if (s.ok === false || h.writes !== 1) return 'a normal Save after the failure did not work'; const back = store.importZip(h.data); if (Object.keys(back.scenes).sort().join() !== 'a,b') return 'scenes lost on the retry';
  return true;
});

tw('save: map A with water, move a layer, save and export, then map B without water: A keeps geometry, water and edit (used profile)', '/core.html?start=blank', async () => {
  const a = n0.app, { put } = await import('/src/handoff.js'), { importMap } = await import('/src/core/mapimport.js'); await wipe(a);
  const bytesOf = id => a.importer.bundle(new Set([id]))[0].bytes;
  await put(new Blob(['x']), { name: 'Map A', origin: { radius: 100 }, layers: await mapLayers('A') }, 'geomap'); const ra = await importMap(a); if (!ra.ok) return 'map A: ' + ra.msg;
  const entA = a.entities.serialize().filter(e => /^map_/.test(e.id)); const water = entA.find(e => /water/.test(e.id)); if (!water) return 'map A has no water'; if (entA.length !== 3) return 'map A layers: ' + entA.length;
  const mv = n0.exec({ cmd: 'entity.set', id: water.id, position: [30, 0, -9] }); if (!mv.ok) return 'move failed: ' + mv.msg;
  const idsA = entA.map(e => e.parameters.assetId), hashesA = []; for (const i of idsA) hashesA.push(await hashOf(bytesOf(i)));
  const sv = await a.projects.save('Map A project'); if (!sv.ok) return 'save A: ' + sv.msg; const pid = sv.id, pk = await a.projects.pack(pid);
  n0.exec({ cmd: 'scene.new', preset: 'blank' }); await put(new Blob(['x']), { name: 'Map B', origin: { radius: 100 }, layers: await mapLayers('B') }, 'geomap'); const rb = await importMap(a); if (!rb.ok) return 'map B: ' + rb.msg;
  const entB = a.entities.serialize().filter(e => /^map_/.test(e.id)); if (entB.some(e => /water/.test(e.id))) return 'map B should have no water'; const idsB = entB.map(e => e.parameters.assetId); if (idsB.some(i => idsA.includes(i))) return 'map B reused a map A model id';
  for (let i = 0; i < idsA.length; i++) { if (!a.assets.has(idsA[i])) return 'importing B deleted A\'s ' + idsA[i]; if (await hashOf(bytesOf(idsA[i])) !== hashesA[i]) return 'importing B changed the bytes of ' + idsA[i]; }
  const o = await a.projects.open(pid); if (!o.ok) return 'reopen A: ' + o.msg; await wait(600);
  const back = a.entities.serialize().filter(e => /^map_/.test(e.id)); if (back.length !== 3) return 'A lost layers: ' + back.length; const w2 = back.find(e => /water/.test(e.id)); if (!w2) return 'A lost its water';
  if (Math.abs(w2.transform.position[0] - 30) > 0.01) return 'A lost the water move: ' + JSON.stringify(w2.transform.position);
  for (let i = 0; i < back.length; i++) { const k = idsA.indexOf(back[i].parameters.assetId); if (k < 0) return 'A points at a different model now: ' + back[i].parameters.assetId; }
  sessionStorage.setItem('sv.mapA', b64(pk.bytes)); sessionStorage.setItem('sv.mapAhashes', JSON.stringify(hashesA)); return true;
});
tw('save: map A archive opens in a clean profile with its own geometry, water and edit', '/core.html?start=blank', async () => {
  const a = n0.app, data = sessionStorage.getItem('sv.mapA'); if (!data) return 'previous test did not run'; const hashesA = JSON.parse(sessionStorage.getItem('sv.mapAhashes')); await wipe(a);
  const r = await a.files.handle(new File([unb64(data)], 'map-a-project.n0project'), null); if (r && r.ok === false) return 'open failed: ' + r.msg; await wait(1200);
  const ents = a.entities.serialize().filter(e => /^map_/.test(e.id)); if (ents.length !== 3) return 'layers: ' + ents.length; const water = ents.find(e => /water/.test(e.id)); if (!water) return 'no water'; if (Math.abs(water.transform.position[0] - 30) > 0.01) return 'water move lost';
  const got = []; for (const e of ents) got.push(await hashOf(a.importer.bundle(new Set([e.parameters.assetId]))[0].bytes)); if (got.slice().sort().join() !== hashesA.slice().sort().join()) return 'geometry bytes differ from what was saved';
  return true;
});

tw('save: an older archive whose model id collides keeps its own bytes and every reference follows the new id', '/core.html?start=blank', async () => {
  const a = n0.app; await wipe(a); const { zipSync, strToU8 } = await import('fflate');
  // the profile already has a DIFFERENT model under the id "shared"
  const keep = await box(0x00aa00, 3); let r = await a.importer.import({ id: 'shared', name: 'Shared (profile)', bytes: keep, license: 'own', height: 1 }); if (!r.ok) return 'seed import failed';
  const keepHash = await hashOf(a.importer.bundle(new Set(['shared']))[0].bytes);
  // the archive: same id, different bytes, referenced from a scene, a second scene, and a save slot
  const theirs = await box(0xdd0000, 5), hash = await hashOf(theirs); const doc = (id) => ({ format: 'n0ise.core.scene', version: 4, name: 'S', entities: [{ id: 'e1', prefab: 'asset', parameters: { assetId: 'shared' }, transform: { position: [0, 0, 0] } }], assetsUsed: ['shared'] });
  const meta = { id: 'shared', name: 'Shared (archive)', license: 'own', licenseEvidence: 'test', source: 'user', category: 'Imported', tags: ['imported'], collider: 'bbox' };
  const mf = { format: 'n0ise.project', version: 2, name: 'Collide', template: 'level', startScene: { scene: 's1' }, scenes: ['s1', 's2'], assets: [{ id: 'shared', hash, ext: 'glb', kind: 'model' }], saves: [{ slot: 1, at: 1, label: 'x' }] };
  const slot = { format: 'n0ise.save', version: 1, project: 'collide', slot: 1, at: 1, label: 'x', scene: doc(), progress: {}, player: null };
  const zip = zipSync({ 'project.n0project.json': strToU8(JSON.stringify(mf)), 'scenes/s1.json': strToU8(JSON.stringify(doc())), 'scenes/s2.json': strToU8(JSON.stringify(doc())), 'assets/index.json': strToU8(JSON.stringify([{ id: 'shared', hash, ext: 'glb', bytes: theirs.length, kind: 'model', meta }])), ['assets/' + hash + '.glb']: theirs, 'saves/1.n0save': strToU8(JSON.stringify(slot)) });
  const res = await a.files.handle(new File([zip], 'collide.n0project'), null); if (res && res.ok === false) return 'open failed: ' + res.msg; await wait(1200);
  if (await hashOf(a.importer.bundle(new Set(['shared']))[0].bytes) !== keepHash) return 'the profile\'s own "shared" model was overwritten';
  const cur = { id: res.id }, p = await store.loadProject(cur.id), nid = p.scenes.s1.entities[0].parameters.assetId;
  if (nid === 'shared') return 'the reference was not remapped'; if (p.scenes.s2.entities[0].parameters.assetId !== nid || p.scenes.s1.assetsUsed[0] !== nid) return 'scenes were remapped inconsistently';
  if (!a.assets.has(nid) || await hashOf(a.importer.bundle(new Set([nid]))[0].bytes) !== hash) return 'the archive\'s bytes were not kept under the new id';
  const sl = await store.getSlot(cur.id, 1); if (!sl || sl.scene.entities[0].parameters.assetId !== nid) return 'the save slot was not remapped';
  return true;
});

tw('save: a version 1 project (old manifest, bare asset ids) still opens and saves without losing its scene', '/core.html?start=blank', async () => {
  const a = n0.app; await wipe(a); const { zipSync, strToU8 } = await import('fflate');
  const doc = await a.core.serialize(); a.files.markClean();   // a clean scene, so opening the file does not stop to ask about unsaved changes
  const z = zipSync({ 'project.n0project.json': strToU8(JSON.stringify({ format: 'n0ise.project', version: 1, name: 'Old zip', scenes: ['main'], assets: [] })), 'scenes/main.json': strToU8(JSON.stringify(doc)) });
  const r = await a.files.handle(new File([z], 'old.n0project'), null); if (r && r.ok === false) return 'old project did not open: ' + r.msg; await wait(1000);
  const cur = a.projects.current; if (!cur || cur.scene !== 'main') return 'scene id not set: ' + JSON.stringify(cur);
  const s = await a.projects.save(); if (!s.ok) return s.msg; const p = await store.loadProject(cur.id); if (!p.scenes.main || p.manifest.version !== 3) return 'not saved as v3'; return true;
});

// Mission continuations: one real Blank Play session, exported .n0save bytes,
// fresh Core page/project store, the same save/load methods as the XMB resume menu.
tw('mission-save: Blank timed mission keeps exact rule clock, objectives and once guards through slot export', '/core.html?start=blank', async () => {
  const a=n0.app; await wipe(a);
  n0.exec({cmd:'scene.new',preset:'blank'});
  const rules=[
    {when:{event:'mission.started',mission:'course'},then:[{add:'starts'},{objective:'one',text:'One token'},{objective:'two',text:'Timer'},{timer:'end',seconds:90}]},
    {id:'unique',once:true,when:{event:'check.token'},then:[{add:'tokens'},{done:'one'}]},
    {when:{event:'timer',timer:'end'},then:[{done:'two'},{complete:'Finished'}]},
  ];
  const ent=n0.exec({cmd:'entity.create',id:'course',prefab:'logic.mission',position:[3,0,3],parameters:{title:'Checkpoint Course',limit:120,autostart:true,rules:JSON.stringify(rules)}});
  if(!ent.ok)return ent.msg;
  const save=await a.projects.save('Mission checkpoint test');if(!save.ok)return save.msg;
  n0.exec({cmd:'level.play'});for(let i=0;i<120&&!a.lv.rt;i++)await wait(50);
  if(!a.lv.rt)return 'Play runtime missing';
  n0.exec({cmd:'rules.emit',event:'check.token'});
  const r=await a.save.saveSlot(1,'mid-course');if(!r.ok)return r.msg;
  const slot=await store.getSlot(save.id,1);if(!slot?.missionState)return 'slot missing durable checkpoint';
  if(slot.missionState.missions[0].counts.tokens!==1)return 'token not captured';
  let exported;const deliver=a.files.deliver;a.files.deliver=async(name,bytes)=>{exported=bytes;};
  try{const e=await a.save.exportSlot(save.id,1);if(!e.ok||!exported)return 'export failed';}finally{a.files.deliver=deliver;}
  sessionStorage.setItem('mission-save-file',new TextDecoder().decode(exported));
  return true;
});

tw('mission-save: fresh Blank imports .n0save, rejects corrupt checkpoint without scene replacement, resumes exactly once', '/core.html?start=blank', async()=>{
  const a=n0.app, raw=sessionStorage.getItem('mission-save-file');if(!raw)return 'export test did not run';await wipe(a);
  n0.exec({cmd:'scene.new',preset:'blank'});
  const sentinel=n0.exec({cmd:'entity.create',id:'sentinel',prefab:'prim.box',position:[1,0,1]});if(!sentinel.ok)return sentinel.msg;
  const j=JSON.parse(raw), damaged=structuredClone(j);damaged.missionState.version=999;
  let refused=false;try{await a.save.importSave(new File([JSON.stringify(damaged)],'bad.n0save'));}catch(e){refused=/checkpoint/i.test(e.message);}
  if(!refused||!a.entities.recs.has('sentinel'))return 'damaged import replaced scene or was accepted';
  const imp=await a.save.importSave(new File([raw],'course.n0save'));if(!imp.ok)return imp.msg;
  const good=await store.getSlot(imp.project,imp.slot);
  await store.putSlot({...good,missionState:damaged.missionState});
  const blocked=await a.save.loadSlot(imp.project,imp.slot);if(blocked.ok||!a.entities.recs.has('sentinel'))return 'damaged local checkpoint replaced scene';
  await store.putSlot(good);
  const l=await a.save.loadSlot(imp.project,imp.slot);if(!l.ok)return l.msg;
  const w=a.lv.rt.rules,m=w.find('course'),old=j.missionState.missions[0];
  if(m.status!=='active'||m.counts.tokens!==1||m.counts.starts!==1||m.obj.get('one')?.done!==true||!m.fired.has('unique'))return 'durable state not loaded: '+JSON.stringify(w.snapshot());
  if(m.t<old.elapsed||m.t>old.elapsed+2||m.timers[0]?.at!==old.timers[0]?.at)return 'clock or timer changed';
  n0.exec({cmd:'rules.emit',event:'check.token'});if(m.counts.tokens!==1)return 'once token replayed';
  w.tick(90);if(m.status!=='complete'||m.obj.get('two')?.done!==true)return 'timer did not complete';
  n0.exec({cmd:'level.stop'});if(!a.entities.recs.has('course')||a.entities.recs.has('sentinel'))return 'Stop restored wrong authoring baseline';
  return true;
});
