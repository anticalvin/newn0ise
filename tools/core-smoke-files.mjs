// Core smoke tests: the file system (.n0project / .n0save, slots, recovery, export player) and the XMB shell (menus, input, pause).
// Same format as core-smoke.mjs: each body runs inside the page and returns true or a string describing the failure.
// Run: node tools/core-smoke.mjs files:     or     node tools/core-smoke.mjs xmb:
// The round trip is two tests on two page loads: the first builds, saves, exports and parks the file in sessionStorage; the second wipes every stored key and every localStorage entry (what "clear site data" does to the
// app's storage), opens the file as a user would, and plays on from the save slot.
export const tests = [];

// ---- helpers that run in the page (declared as strings once, prepended to the bodies that need them) ----
const PRE = `const wait=ms=>new Promise(r=>setTimeout(r,ms));
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const store=await import('/src/core/projectstore.js');`;
const withPre = fn => '(async()=>{' + PRE + '\nreturn await (' + fn.toString() + ')()})';
const tw = (name, url, fn) => tests.push([name, url, withPre(fn)]);

tw('files: round trip, part 1: imported model, save mid-play, export .n0project', '/core.html?start=blank', async () => {
  const a = n0.app, THREE = await import('three'); const { toGlb } = await import('/src/core/glbimport.js');
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xcc3322 })));
  const glb = await toGlb(g); const r = await a.importer.import({ id: 'roundcube', name: 'Round cube', bytes: glb, license: 'own', height: 1.4 });
  if (!r.ok) return 'import failed: ' + r.msg;
  const p = n0.exec({ cmd: 'asset.place', assetId: 'roundcube', at: [3, 2] }); if (!p.ok) return 'place failed: ' + p.msg;
  a.noCycle = true; // Freeze the test clock, not the production game: this fixture asserts exact checkpoint persistence.
  n0.exec({ cmd: 'environment.set', time: 17.25 });
  a.setMode('explore'); await wait(600);
  a.save.set('wallet', 777); a.save.set('stats.distance', 1234); a.player.pos.set(6, a.player.pos.y, -5); a.player.yaw = 1.2; a.player.hp = 61; a.phys.teleport && a.phys.teleport(a.player);
  const s = await a.save.saveSlot(2, 'round trip'); if (!s.ok) return 'slot save failed: ' + s.msg;
  const cur = a.projects.current; if (!cur || !cur.id) return 'saving a slot did not create a project';
  const slots = await a.save.listSlots(cur.id); if (slots.length !== 1 || slots[0].slot !== 2) return 'slot not listed';
  const pk = await a.projects.pack(cur.id); if (!(pk.bytes.length > 2000)) return 'pack too small';
  const { unzipSync } = await import('fflate'); const names = Object.keys(unzipSync(pk.bytes));
  for (const need of ['project.n0project.json', 'assets/index.json', 'scenes/main.json', 'saves/2.n0save']) if (!names.includes(need)) return 'zip is missing ' + need + ' (has ' + names.join(', ') + ')';
  if (!names.some(n => /^assets\/[0-9a-f]{16,}\.glb$/.test(n))) return 'asset is not stored under a hashed name: ' + names.join(', ');
  const mf = JSON.parse(new TextDecoder().decode(unzipSync(pk.bytes)['project.n0project.json'])); if (mf.version !== 3 || !Array.isArray(mf.resources) || !mf.assets.length || !mf.saves.length) return 'manifest incomplete';
  const packedSlot = JSON.parse(new TextDecoder().decode(unzipSync(pk.bytes)['saves/2.n0save']));
  if (packedSlot.scene.env.time !== 17.25) return 'wrong clock already in exported checkpoint: ' + packedSlot.scene.env.time;
  const ents = a.entities.serialize().length;
  sessionStorage.setItem('rt.file', b64(pk.bytes));
  sessionStorage.setItem('rt.expect', JSON.stringify({ x: a.player.pos.x, z: a.player.pos.z, yaw: a.player.yaw, hp: a.player.hp, ents, time: packedSlot.scene.env.time, wallet: 777, name: cur.name, assets: pk.assets }));
  return true;
});

tw('files: round trip, part 2: wipe storage, open the file, continue from the slot', '/core.html?start=blank', async () => {
  const a = n0.app, ex = JSON.parse(sessionStorage.getItem('rt.expect') || 'null'), data = sessionStorage.getItem('rt.file'); if (!ex || !data) return 'part 1 did not run';
  // clear site data (as far as the app's own storage goes): every key in the project store, every localStorage entry, every imported model in memory
  for (const k of await store.kvKeys()) await store.kvDel(k); localStorage.clear(); for (const m of a.importer.list()) await a.importer.remove(m.id);
  if ((await a.projects.list()).stored.length) return 'storage was not cleared'; if (a.assets.has('roundcube')) return 'model survived the wipe';
  const file = new File([unb64(data)], 'round-trip.n0project', { type: 'application/zip' });
  const r = await a.files.handle(file, null); if (r && r.ok === false) return 'open failed: ' + r.msg; await wait(1200);
  if (!a.assets.has('roundcube')) return 'the imported model did not come back with the file';
  const cur = a.projects.current; if (!cur) return 'no project is open after opening the file';
  if (!a.entities.serialize().some(e => e.parameters && e.parameters.assetId === 'roundcube')) return 'the placed model is not in the scene';
  const slots = await a.save.listSlots(cur.id); if (slots.length !== 1 || slots[0].slot !== 2) return 'the save slot did not come with the file';
  a.noCycle = true; // No simulated half-second tick may run between hydration and this comparison.
  const l = await a.save.loadSlot(cur.id, 2); if (!l.ok) return 'slot load failed: ' + l.msg; const hpNow = a.player.hp, slotRec = await store.getSlot(cur.id, 2); await wait(500);
  const p = a.player, close = (x, y, e = 0.02) => Math.abs(x - y) < e;
  if (!close(p.pos.x, ex.x) || !close(p.pos.z, ex.z)) return 'player position differs: ' + p.pos.x.toFixed(3) + ',' + p.pos.z.toFixed(3) + ' vs ' + ex.x.toFixed(3) + ',' + ex.z.toFixed(3);
  if (!close(p.yaw, ex.yaw, 0.01)) return 'yaw differs'; if (!close(hpNow, slotRec.player.hp, 0.6)) return 'health differs ' + hpNow + ' vs the slot ' + slotRec.player.hp; if (Math.abs(slotRec.player.hp - ex.hp) > 9) return 'slot health is far from what was played (' + slotRec.player.hp + ' vs ' + ex.hp + ')';   // health regenerates while playing, so compare with the slot, not the later reading
  if (a.save.get('wallet') !== 777 || a.save.get('stats.distance') !== 1234) return 'game progress differs';
  if (slotRec.scene.env.time !== ex.time || a.env.p.time !== ex.time) return 'clock differs: exported ' + ex.time + ', imported ' + slotRec.scene.env.time + ', restored ' + a.env.p.time; if (a.entities.serialize().length !== ex.ents) return 'entity count differs ' + a.entities.serialize().length + ' vs ' + ex.ents;
  if (a.mode !== 'explore') return 'mode was not restored';
  return true;
});

tw('files: broken, empty and foreign files are refused and change nothing', '/core.html?start=island', async () => {
  const a = n0.app, before = JSON.stringify(a.entities.serialize()), h0 = a.terrain.hAt(0, 0);
  const cases = [['junk.n0project', new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]), /not a \.n0project/i], ['empty.n0project', new Uint8Array(0), /empty/i], ['scene.n0save', new TextEncoder().encode('{"format":"nope"}'), /not an n0ise save|incomplete/i], ['notes.txt', new TextEncoder().encode('hi'), /cannot open/i], ['bad.n0save', new TextEncoder().encode('not json'), /valid JSON/i]];
  for (const [name, bytes, re] of cases) {
    const r = await a.files.handle(new File([bytes], name), null); if (!r || r.ok !== false) return name + ' was accepted'; if (!re.test(r.msg || '')) return name + ' gave an unclear message: ' + r.msg;
  }
  const { zipSync, strToU8 } = await import('fflate'); const foreign = zipSync({ 'hello.txt': strToU8('x') }); let e1 = ''; try { store.importZip(foreign); } catch (e) { e1 = e.message; } if (!/no project\.n0project\.json/.test(e1)) return 'foreign zip message: ' + e1;
  const newer = zipSync({ 'project.n0project.json': strToU8(JSON.stringify({ format: 'n0ise.project', version: 99, name: 'x' })) }); let e2 = ''; try { store.importZip(newer); } catch (e) { e2 = e.message; } if (!/newer n0ise/.test(e2)) return 'newer version message: ' + e2;
  return JSON.stringify(a.entities.serialize()) === before && a.terrain.hAt(0, 0) === h0 || 'a refused file changed the scene';
});

tw('files: version 1 manifests migrate, version 2 fields are filled in', '/core.html?start=island', async () => {
  const m = store.migrateManifest({ format: 'n0ise.project', version: 1, name: 'Old', scenes: ['main'], assets: ['a', 'b'] });
  if (m.version !== 3 || !Array.isArray(m.resources) || m.assets.length !== 2 || m.assets[0].id !== 'a' || !Array.isArray(m.saves) || m.engine !== 'n0ise-core') return 'migration result ' + JSON.stringify(m);
  let err = ''; try { store.migrateManifest({ format: 'other', name: 'x' }); } catch (e) { err = e.message; } if (!/Not an n0ise project/.test(err)) return 'foreign format message: ' + err;
  // a version 1 zip (assets as <id>.glb + <id>.json, no index) still opens
  const { zipSync, strToU8 } = await import('fflate'); const meta = { id: 'oldasset', name: 'Old asset', license: 'own' };
  const z = zipSync({ 'project.n0project.json': strToU8(JSON.stringify({ format: 'n0ise.project', version: 1, name: 'Old zip', scenes: ['main'], assets: ['oldasset'] })), 'scenes/main.json': strToU8(JSON.stringify({ format: 'n0ise.core.scene' })), 'assets/oldasset.glb': new Uint8Array([103, 108, 84, 70]), 'assets/oldasset.json': strToU8(JSON.stringify(meta)) });
  const p = store.importZip(z); return (p.assets.length === 1 && p.assets[0].meta.id === 'oldasset' && p.manifest.version === 3) || 'v1 zip: ' + JSON.stringify(p.assets.length);
});

tw('files: save slots list, overwrite, export alone as .n0save and import again', '/core.html?start=blank', async () => {
  const a = n0.app; a.setMode('explore'); await wait(500); a.save.set('wallet', 5);
  const s1 = await a.save.saveSlot(1, 'first'); if (!s1.ok) return s1.msg; a.save.set('wallet', 9); const s1b = await a.save.saveSlot(1, 'first again'); if (!s1b.ok) return s1b.msg;
  const cur = a.projects.current; const list = await a.save.listSlots(cur.id); if (list.length !== 1 || list[0].label !== 'first again') return 'overwrite failed: ' + JSON.stringify(list.map(x => x.label));
  const full = await store.getSlot(cur.id, 1); if (full.progress.wallet !== 9) return 'overwrite kept the old progress';
  const file = store.saveFile(full), bytes = new TextEncoder().encode(JSON.stringify(file)); await a.save.deleteSlot(cur.id, 1); if ((await a.save.listSlots(cur.id)).length) return 'delete failed';
  const r = await a.save.importSave(new File([bytes], 'x.n0save')); if (!r.ok) return r.msg; if ((await a.save.listSlots(cur.id)).length !== 1) return 'import did not restore the slot';
  return true;
});

tw('files: crash recovery offers the unsaved work and restores it', '/core.html?start=island', async () => {
  const a = n0.app, ui = a.ui; n0.exec({ cmd: 'terrain.stroke', tool: 'raise', center: [10, 10], radius: 6, strength: 1, duration: 1 }); const h = a.terrain.hAt(10, 10);
  if (!a.files.dirty()) return 'the scene should be dirty after an edit'; if (!(await a.files.writeRecover())) return 'recover record was not written';
  localStorage.setItem('n0.core.alive', JSON.stringify({ id: 'dead-tab', t: Date.now() - 60000, clean: false })); localStorage.setItem('n0.core.clean', '1');
  if (!a.files.hadCrash()) return 'a stale unclean heartbeat is a crash';
  localStorage.setItem('n0.core.alive', JSON.stringify({ id: 'other-tab', t: Date.now() - 2000, clean: false })); if (a.files.hadCrash()) return 'a live other tab is not a crash';
  n0.exec({ cmd: 'terrain.reset', seed: 4242 }); if (Math.abs(a.terrain.hAt(10, 10) - h) < 0.2) return 'reset did not change the terrain';
  let asked = ''; const orig = n0.xmb.ask; n0.xmb.ask = async o => { asked = o.title; return true; };
  const ok = await a.files.offerRecover(true); n0.xmb.ask = orig; await wait(300);
  if (asked !== 'Restore unsaved work?') return 'prompt was "' + asked + '"'; if (!ok) return 'not restored'; return Math.abs(a.terrain.hAt(10, 10) - h) < 0.05 || 'terrain was not restored: ' + a.terrain.hAt(10, 10) + ' vs ' + h;
});

tw('files: export player embeds imported assets and hides Tune unless debug', '/core.html?start=blank', async () => {
  const a = n0.app, THREE = await import('three'); const { toGlb } = await import('/src/core/glbimport.js');
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial())); await a.importer.import({ id: 'playercube', name: 'Player cube', bytes: await toGlb(g), license: 'own', height: 1 });
  n0.exec({ cmd: 'asset.place', assetId: 'playercube', at: [2, 2] }); const doc = await a.core.serialize();
  const r = await a.projects.exportPlayer({ scene: doc, download: false, returnHtml: true }); if (!r.html) return 'no html';
  if (!r.html.includes('imported/playercube.glb')) return 'imported asset is not embedded'; if (!/"debug":false/.test(r.html)) return 'debug flag missing';
  const d = await a.projects.exportPlayer({ scene: doc, download: false, returnHtml: true, debug: true }); if (!/"debug":true/.test(d.html)) return 'debug:true not carried';
  const lab = await (await fetch('/src/core/lab.js')).text(); return /__N0_PLAYER__.debug/.test(lab) || 'lab.js does not lock the Tune panel';
});

// ---- XMB shell ----
tw('xmb: categories, keyboard navigation, context menu, back', '/core.html', async () => {
  const x = n0.xmb; if (x && x.state.layer === 'boot') { x.act('ok'); await wait(400); } if (!x || !x.isOpen) return 'the menu is not open on first load'; const q = s => document.querySelector(s), key = (k, o = {}) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }));
  const want = ['home', 'create', 'projects', 'library', 'settings', 'help', 'play']; if (JSON.stringify(x.categories()) !== JSON.stringify(want)) return 'categories ' + x.categories();
  while (x.state.cat < x.categories().indexOf('create')) x.act('next'); while (x.categories()[x.state.cat] !== 'create') x.act('prev'); const cat0 = x.state.cat; key('ArrowRight'); await wait(60); if (x.state.cat !== cat0 + 1) return 'ArrowRight did not move to the next category (' + x.state.cat + ')';
  key('Tab'); await wait(60); if (x.state.cat !== cat0 + 2) return 'Tab did not move to the next category (' + x.state.cat + ')';
  key('Tab', { shiftKey: true }); await wait(60); if (x.state.cat !== cat0 + 1) return 'Shift+Tab did not go back (' + x.state.cat + ')'; key('ArrowLeft'); await wait(60); if (x.categories()[x.state.cat] !== 'create') return 'expected the Create category, on ' + x.categories()[x.state.cat];
  const j0 = x.state.sel.create || 0; key('ArrowDown'); await wait(50); if ((x.state.sel.create || 0) !== j0 + 1) return 'ArrowDown did not move the item';
  const f = document.activeElement; if (!f || !f.classList.contains('x-item') || !f.classList.contains('cur')) return 'focus is not on the current item (visible focus)';
  key('c'); await wait(100); if (x.state.layer !== 'ctx') return 'C did not open the context menu'; const labels = [...document.querySelectorAll('#x-ctx [role=menuitem] span')].map(s => s.textContent); if (!labels.includes('Open') || !labels.includes('Info')) return 'menu items ' + labels;
  key('Escape'); await wait(60); if (x.state.layer !== 'list') return 'Escape did not close the context menu';
  // the Projects category is the file browser
  x.act('next'); await wait(50); const names = x.currentItem(); if (x.categories()[x.state.cat] !== 'projects') return 'not on projects'; const ids = x.state.cats[x.state.cat].items.map(i => i.id);
  if (!['openfile', 'save', 'saveas', 'storage'].every(i => ids.includes(i))) return 'Projects items ' + ids;
  return true;
});

tw('xmb: gamepad actions, touch swipe and tap drive the same menu', '/core.html', async () => {
  const x = n0.xmb, el = document.getElementById('x-stage'); if (x.state.layer === 'boot') { x.act('ok'); await wait(400); } const pe = (type, X, Y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: X, clientY: Y, isPrimary: true }));
  x.act('prev'); x.act('prev'); const c0 = x.state.cat;
  x.act('next'); if (x.state.cat !== c0 + 1) return 'pad/next failed';
  x.act('down'); x.act('up'); x.act('options'); if (x.state.layer !== 'ctx') return 'pad options did not open the menu'; x.act('back'); if (x.state.layer !== 'list') return 'pad back did not close the menu';
  const before = x.state.cat; pe('pointerdown', 300, 200); pe('pointermove', 280, 202); pe('pointermove', 230, 204); pe('pointerup', 230, 204); await wait(30); if (x.state.cat !== before + 1) return 'swipe left did not go to the next category (' + before + ' -> ' + x.state.cat + ')';
  const items = [...document.querySelectorAll('.x-col.cur .x-item')]; if (items.length < 2) return 'no items'; const second = items[1]; const r = second.getBoundingClientRect();
  second.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: r.left + 40, clientY: r.top + 20 })); second.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: r.left + 40, clientY: r.top + 20 })); await wait(30);
  const cat = x.state.cats[x.state.cat]; if ((x.state.sel[cat.id] || 0) !== 1) return 'tap did not select the item'; return true;
});

tw('xmb: pause overlay freezes the scene, Escape and Start toggle it, input is owned by the menu', '/core.html?start=island', async () => {
  const a = n0.app, x = n0.xmb; a.setMode('explore'); await wait(500);
  if (x.isOpen) return 'menu open in a direct start'; window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await wait(400);
  if (!x.isOpen || x.state.mode !== 'pause') return 'Escape did not open the pause overlay'; if (!a.ui.modalOpen()) return 'input is not owned by the menu'; if (a.session.owner() !== 'modal') return 'session owner is ' + a.session.owner();
  const t0 = a.env.p.time, p0 = a.player.pos.clone(); a.input.keys && a.input.keys.add('w'); await wait(700); const moved = a.player.pos.distanceTo(p0); a.input.keys && a.input.keys.delete('w'); if (moved > 0.05) return 'the scene moved while paused (' + moved.toFixed(2) + ' m)';
  if (!document.getElementById('xmb').classList.contains('on')) return 'overlay not visible'; const ids = x.categories(); if (ids[0] !== 'game' || !ids.includes('edit')) return 'pause categories ' + ids;
  x.toggle(); await wait(500); if (x.isOpen) return 'toggle did not close it'; if (a.ui.modalOpen()) return 'input still owned after close'; return true;
});

tw('xmb: settings change theme, wave, volume and persist', '/core.html?start=island', async () => {
  const x = n0.xmb; x.open('menu'); await wait(200); const i = x.categories().indexOf('settings'); while (x.state.cat < i) x.act('next'); const items = x.state.cats[i].items; const th = items.find(v => v.id === 'theme'), wv = items.find(v => v.id === 'wave'), vol = items.find(v => v.id === 'volume');
  const t0 = th.value(); th.step(1); if (th.value() === t0) return 'theme did not change'; wv.open(); if (x.prefs.wave !== false) return 'wave toggle'; wv.open();
  const v0 = vol.value(); vol.step(-1); if (vol.value() === v0) return 'volume did not change'; const saved = JSON.parse(localStorage.getItem('n0.core.xmb') || '{}'); if (saved.theme === 'auto' || saved.wave !== true) return 'prefs not saved ' + JSON.stringify(saved);
  const sh = window.n0iseSound; for (const c of ['tick', 'tock', 'chime', 'swell', 'back', 'error']) sh.play(c); return typeof sh.ambient === 'function' && typeof sh.setMute === 'function' || 'sound API';
});

tw('files: duplicate project keeps edited copies and their slots', '/core.html?start=blank', async () => {
  const p = n0.app.projects;
  const source = await p.save('Copy regression'), first = await p.duplicate(source.id);
  if (!source.ok || !first.ok) return 'could not create the source and its first copy';
  const prior = await store.loadProject(first.id);
  prior.scenes.main.name = 'independent edit';
  await store.saveProject(prior);
  await store.putSlot({ project: first.id, slot: 1, label: 'independent slot', scene: prior.scenes.main });
  await store.putSlot({ project: source.id, slot: 1, label: 'source slot', scene: (await store.loadProject(source.id)).scenes.main });
  const [second, third] = await Promise.all([p.duplicate(source.id), p.duplicate(source.id)]);
  if (!second.ok || !third.ok || new Set([source.id, first.id, second.id, third.id]).size !== 4) return 'duplicates reused an existing project id';
  if ((await store.loadProject(first.id)).scenes.main.name !== 'independent edit') return 'the first copy lost its scene edit';
  if ((await store.getSlot(first.id, 1)).label !== 'independent slot') return 'the first copy lost its slot';
  for (const id of [second.id, third.id]) if ((await store.getSlot(id, 1)).label !== 'source slot') return 'a new copy lost its slot';
  return true;
});

for (const route of ['blank', 'world']) tw('xmb: project braking in ' + route, '/core.html?start=' + route, async function () {
  const x = n0.xmb, a = n0.app, streamed = location.search.includes('world');
  if (streamed) {
    for (let i = 0; i < 600 && !a.geo.ready; i++) await wait(100);
    if (!a.geo.ready || a.geo.regionKey !== 'capetown') return 'Cape Town was not ready';
  }
  x.open('pause');
  const settings = x.categories().indexOf('settings');
  while (x.state.cat < settings) x.act('next');
  if (x.currentItem()?.id !== 'project-braking') return 'no project setting';
  x.act('ok'); const input = document.querySelector('#x-braking');
  if (!input) return 'no input';
  input.value = '1.6'; document.querySelector('#x-dlg-r button[data-k="2"]').click(); await wait(20);
  if (a.handling.resolve('drive.default').values.braking !== 1.6) return 'launcher did not update the live project';
  if (streamed && Math.abs(a.geo.car.handling().braking - 1.6 * a.handling.resolve(a.geo.car.cls.profile).values.braking) > 1e-6) return 'Cape Town vehicle did not consume the edit';
  x.act('ok'); document.querySelector('#x-dlg-r button[data-k="1"]').click(); await wait(20);
  if (a.handling.state.project['drive.default']?.braking != null) return 'inherit did not clear the override';
  n0.exec({cmd:'undo'}); if (a.handling.resolve('drive.default').values.braking !== 1.6) return 'undo did not restore the override';
  return true;
});

tw('files: concurrent new saves keep both same-name projects', '/core.html?start=blank', async () => {
  const p = n0.app.projects, name = 'Two creators', make = scene => p.save(name, undefined, { scene });
  const [left, right] = await Promise.all([make('lobby'), make('roof')]);
  if (!left.ok || !right.ok) return 'save failed: ' + JSON.stringify([left, right]);
  if (left.id === right.id) return 'both saves claimed ' + left.id;
  const a = await store.loadProject(left.id), b = await store.loadProject(right.id);
  if (Object.keys(a.scenes).join() !== 'lobby' || Object.keys(b.scenes).join() !== 'roof') return 'a scene leaked into a different project';
  const edit = await p.save(name, left.id, { scene: 'lobby' });
  return (edit.ok && edit.id === left.id && (await store.loadProject(right.id)).manifest.startScene.scene === 'roof') || 'explicit update changed the wrong project';
});

tw('files: concurrent same-name imports preserve both archives and slots', '/core.html?start=blank', async () => {
  const p = n0.app.projects, name = 'Shared title', manifest = store.newManifest(name);
  const file = async label => {
    const doc = { format: 'n0ise.core.scene', version: 4, name: label, entities: [] };
    const bytes = await store.exportZip({ manifest, scenes: { main: doc }, slots: [{ project: 'from-file', slot: 1, scene: doc, label, at: 1 }] });
    return new File([bytes], label + '.n0project');
  };
  const [a, b] = await Promise.all([file('Apartment'), file('Stadium')]);
  const [left, right] = await Promise.all([p.importFile(a), p.importFile(b)]);
  if (!left.ok || !right.ok || left.id === right.id) return 'both imports claimed ' + left.id;
  for (const [r, label] of [[left, 'Apartment'], [right, 'Stadium']]) {
    if ((await store.loadProject(r.id))?.scenes.main?.name !== label || (await store.getSlot(r.id, 1))?.label !== label) return 'lost ' + label + ' or its checkpoint';
  }
  const replacement = await p.importFile(b, { replace: true });
  return (replacement.ok && replacement.id === store.slug(name) && (await store.loadProject(replacement.id)).scenes.main.name === 'Stadium') || 'explicit replace did not update the original';
});

tests.push(['xmb: search finds what is open to everyone, keeps locked demos out, Escape restores selection', '/core.html', String(async () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const x = n0.xmb;
  if (x.state.layer === 'boot') { x.act('ok'); await wait(400); }
  const before = x.currentItem().id;
  const key = key => window.dispatchEvent(new KeyboardEvent('keydown', {key, cancelable:true}));
  key('/');
  const input = document.querySelector('#x-query');
  if (document.activeElement !== input) return 'search did not take focus';
  input.value = 'breakwater';
  input.dispatchEvent(new Event('input'));
  if (document.querySelector('#x-results button')) return 'a locked demo is searchable';
  input.value = 'person';
  input.dispatchEvent(new Event('input'));
  const rows = [...document.querySelectorAll('#x-results button')], text = rows.map(r => r.textContent);
  if (!text.some(t => t.startsWith('First person')) || !text.some(t => t.startsWith('Third person'))) return 'missing results: ' + text;
  key('ArrowDown');
  if (!rows[1]?.classList.contains('cur')) return 'search navigation failed';
  key('Escape');
  return x.state.layer === 'list' && before === x.currentItem().id && document.activeElement.classList.contains('x-item');
})]);

tests.push(['xmb: opening Core never replaces the autosave with the backdrop', '/core.html', String(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), c = n0.app.core;
  if (n0.xmb.state.layer === 'boot') { n0.xmb.act('ok'); await wait(300); }
  let wrote = 0; const saved = n0.app.ui.saved; n0.app.ui.saved = function () { wrote++; return saved.call(this); };
  c.dirty(); await wait(2200); if (wrote) return 'the backdrop was autosaved';
  n0.app.newScene('blank'); c.dirty(); for (let i = 0; i < 40 && !wrote; i++) await wait(250);
  return wrote > 0 || 'a real scene is no longer autosaved';
})]);
