'use strict';
/* Shared asset proof: make a stone panel in 3D, use it in a blank Core scene and on a Studio artboard, edit it again, refresh, undo, pin, save,
   reopen on a fresh browser profile, and compare the height job with and without the Rust worker.
   Run: node tools/assetlink-proof.cjs   (Chrome at /Applications/Google Chrome.app or CHROME=...; Playwright from PLAYWRIGHT_MODULE or ../node_modules)
   Writes screenshots and metrics.json to $OUT (default tools/out/assetlink). */
const path = require('node:path'), fs = require('node:fs'), cp = require('node:child_process'), os = require('node:os'), assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || '/Users/calvinkorkie_1/Downloads/node_modules/playwright');
const root = path.resolve(__dirname, '..'), out = process.env.OUT || path.join(root, 'tools/out/assetlink'); fs.mkdirSync(out, {recursive: true});
process.env.CDN_CACHE = process.env.CDN_CACHE || path.join(root, 'tmp/cdn-cache'); const cdn = require(path.join(root, 'studio-app/test/cdn-cache.cjs'));
const exe = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', PORT = +process.env.PORT || 8793, base = 'http://127.0.0.1:' + PORT + '/';
const OLD = process.env.OLD_ROOT || '/Users/calvinkorkie_1/Downloads/untitled folder 4', OLDPORT = PORT + 1;
let pass = 0; const ok = (c, m) => { assert.ok(c, m); console.log('PASS ' + m); pass++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), metrics = {};
const srv = cp.spawn('node', [path.join(root, 'studio-app/test/serve.cjs'), String(PORT)], {stdio: 'ignore'});
let oldSrv = null;
(async () => {
  await sleep(800);
  const browser = await chromium.launch({executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio']});
  const ctxOf = async () => { const c = await browser.newContext({viewport: {width: 1100, height: 820}}); await cdn.install(c); return c; };
  const A = await ctxOf(), errors = [];
  const watch = (p, n) => { p.on('pageerror', e => errors.push(n + ': ' + e.message + ' @ ' + String(e.stack).split('\n').slice(1,3).join(' '))); };
  const ver = browser.version(), chip = (() => { try { return cp.execSync("sysctl -n machdep.cpu.brand_string").toString().trim(); } catch (e) { return os.cpus()[0].model; } })();
  metrics.hardware = {cpu: chip, cores: os.cpus().length, memGB: Math.round(os.totalmem() / 2 ** 30), os: os.type() + ' ' + os.release(), chrome: ver, gl: 'SwiftShader (headless)'};

  /* ---------- 3D: make the panel, change the height, orbit ---------- */
  const p3 = await A.newPage(); watch(p3, '3d');
  await p3.goto(base + 'studio.html#asset=new', {waitUntil: 'domcontentloaded', timeout: 90000}); await p3.waitForFunction(() => window.__shared && window.__studio && window.__studio.S.objs.some(o => o.meta && o.meta.shared), null, {timeout: 60000});
  await p3.evaluate(() => { const l = document.getElementById('launch'); if (l) l.hidden = true; });
  const top = () => p3.evaluate(() => { const st = window.__studio, o = st.S.objs.find(x => x.meta.shared), g = o.root.geometry, a = g.attributes.position.array; let hi = -9, lo = 9; for (let i = 1; i < a.length; i += 3) { if (a[i] > hi) hi = a[i]; if (a[i] < lo) lo = a[i]; } return {hi, lo, via: o.meta.shared.perf && o.meta.shared.perf.via}; });
  await p3.evaluate(() => window.__shared.setHeight(window.__studio.S.objs.find(x => x.meta.shared), 0.02)); const t1 = await top();
  await p3.evaluate(() => window.__shared.setHeight(window.__studio.S.objs.find(x => x.meta.shared), 0.14)); const t2 = await top();
  ok(Math.abs(t1.hi - 0.02) < 0.002 && Math.abs(t2.hi - 0.14) < 0.002, `height 2 cm then 14 cm moves the top from ${t1.hi.toFixed(3)} to ${t2.hi.toFixed(3)} m (silhouette changes)`);
  ok(t2.via === 'worker', 'the height job ran in the Rust worker');
  await p3.waitForTimeout(2500); /* the first frame animation settles */
  const cam0 = await p3.evaluate(() => window.__studio.camera.position.toArray());
  const box = await p3.locator('#gl').boundingBox(); await p3.mouse.move(box.x + 80, box.y + 120); await p3.mouse.down(); await p3.mouse.move(box.x + 200, box.y + 80, {steps: 8}); await p3.mouse.up();
  await p3.waitForTimeout(1500); const cam1 = await p3.evaluate(() => window.__studio.camera.position.toArray());
  ok(Math.hypot(...cam0.map((v, i) => v - cam1[i])) > 0.2, 'orbit still works after the height edit');
  const stale = await p3.evaluate(async () => { const o = window.__studio.S.objs.find(x => x.meta.shared), a = window.__shared.setHeight(o, 0.03), b = window.__shared.setHeight(o, 0.05), [ra, rb] = await Promise.all([a, b]); return {ra, rb, h: o.meta.shared.params.height, stale: window.__shared.displacer.stale}; });
  const t3 = await top();
  ok(stale.ra.stale === true && !stale.rb.stale && Math.abs(t3.hi - 0.05) < 0.002, 'a slider move while a job is running drops the old result; the last height wins');
  await p3.screenshot({path: path.join(out, '3d-panel.png')});
  const pub1 = await p3.evaluate(async () => { const o = window.__studio.S.objs.find(x => x.meta.shared), r = await window.__shared.publish(o); return {id: o.meta.shared.id, rev: r.rev}; });
  await p3.evaluate(() => { window.__studio.S.hold = true; });
  ok(pub1.rev === 1, 'published revision 1 as ' + pub1.id); const ID = pub1.id;

  /* ---------- Core: blank scene, place, give it its own transform and collision ---------- */
  const pc = await A.newPage(); watch(pc, 'core'); await pc.goto(base + 'core.html?start=blank', {waitUntil: 'domcontentloaded', timeout: 90000}); await pc.waitForFunction(() => window.n0 && window.n0.app && window.n0.app.phys && (window.n0.app.phys.ready || window.n0.app.phys.failed), null, {timeout: 90000});
  const sizeOf = eid => pc.evaluate(async eid => { const a = window.n0.app, rt = a.entities.rt.get(eid), id = a.entities.get(eid).parameters.assetId; for (let i = 0; i < 80 && !a.assets.cache.has(id); i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 300)); rt.object.updateMatrixWorld(true); let lo = 1e9, hi = -1e9, tris = 0; rt.object.traverse(n => { if (n.isMesh) { const p = n.geometry.attributes.position, e = n.matrixWorld.elements; tris += (n.geometry.index ? n.geometry.index.count : p.count) / 3; for (let i = 0; i < p.count; i++) { const y = e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13]; if (y < lo) lo = y; if (y > hi) hi = y; } } }); return {lo, hi, tris, h: hi - lo}; }, eid);
  const use = await pc.evaluate(id => window.n0.exec({cmd: 'assetlink.use', id, at: [0, 0]}), ID); ok(use.ok && use.entity, 'Core: placed the shared asset as ' + use.entity); const EID = use.entity;
  await pc.evaluate(eid => window.n0.exec({cmd: 'entity.set', id: eid, position: [2, 0, 3], rotationDeg: [0, 40, 0], scale: [1.5, 1.5, 1.5], components: {collider: {type: 'none'}}}), EID);
  const core1 = await sizeOf(EID); const ent1 = await pc.evaluate(eid => JSON.stringify(window.n0.app.entities.get(eid)), EID);
  ok(core1.h > 0.1 && core1.tris > 15000, `Core: renders the panel (${Math.round(core1.tris)} triangles, ${core1.h.toFixed(3)} m tall at scale 1.5)`);
  await pc.screenshot({path: path.join(out, 'core-rev1.png')});

  /* ---------- Studio: the same asset on an artboard ---------- */
  await p3.evaluate(async () => { await window.__studio.sendToStudio(window.__studio.S.objs.find(x => x.meta.shared)); });
  const ps = await A.newPage(); watch(ps, 'studio'); await ps.goto(base + 'studio-app.html#from=3d', {waitUntil: 'domcontentloaded', timeout: 90000}); await ps.waitForFunction(() => window.__studioDoc && window.__studioDoc.doc.layers.some(l => l.link), null, {timeout: 90000});
  const sl = await ps.evaluate(() => { const d = window.__studioDoc, l = d.doc.layers.find(x => x.link); return {id: l.id, link: l.link, mesh: l.asset.mesh.id, types: d.doc.layers.filter(x => x.type === 'text').map(x => [x.id, x.text])}; });
  ok(sl.link.id === ID && sl.link.rev === 1 && sl.types.length === 3, 'Studio: layer arrived with link ' + sl.link.id + ' r' + sl.link.rev + ' and three editable type layers');
  await ps.evaluate(id => { const d = window.__studioDoc; d.patch(id, l => { l.asset.camera.azimuth = 55; l.asset.camera.elevation = 20; l.x = 33; l.y = 77; l.opacity = 90; }); }, sl.id);
  const layer1 = await ps.evaluate(id => JSON.stringify((({asset, link, ...r}) => ({...r, camera: asset.camera, rot: asset.transform.rotation}))(window.__studioDoc.doc.layers.find(l => l.id === id))), sl.id);
  await ps.waitForTimeout(800); await ps.screenshot({path: path.join(out, 'studio-rev1.png')});

  /* ---------- 3D again: edit and publish revision 2 (also opens the source by id on a fresh 3D page) ---------- */
  const p3b = await A.newPage(); watch(p3b, '3d-open'); await p3b.goto(base + 'studio.html#asset=' + ID, {waitUntil: 'domcontentloaded', timeout: 90000}); await p3b.waitForFunction(() => window.__shared && window.__studio.S.objs.some(o => o.meta && o.meta.shared), null, {timeout: 60000});
  const reopened = await p3b.evaluate(() => { const o = window.__studio.S.objs.find(x => x.meta.shared); return {id: o.meta.shared.id, h: o.meta.shared.params.height, rev: o.meta.shared.published.rev}; });
  ok(reopened.id === ID && reopened.rev === 1 && Math.abs(reopened.h - 0.05) < 1e-9, 'Open source: 3D reopened the asset by id at revision 1, height 5 cm');
  const rev2 = await p3b.evaluate(async () => { const o = window.__studio.S.objs.find(x => x.meta.shared); await window.__shared.setHeight(o, 0.16); return (await window.__shared.publish(o)).rev; }); ok(rev2 === 2, 'published revision 2 (height 16 cm)');

  /* ---------- both uses see the update ---------- */
  const cst = await pc.evaluate(id => window.n0.exec({cmd: 'assetlink.status', assetId: id}), ID); ok(cst.state === 'update' && cst.latest === 2, 'Core: "' + cst.msg + '"');
  await ps.evaluate(() => window.__studioDoc.refreshLinks()); await ps.evaluate(id => window.__studioDoc.select(id), sl.id); await ps.waitForSelector('[data-link-state=update]');
  const stxt = await ps.locator('[data-link-state]').first().innerText(); ok(/Update available/.test(stxt), 'Studio: the layer shows "' + stxt + '"');
  await ps.screenshot({path: path.join(out, 'studio-update-available.png')});

  /* Studio: refresh from the button; layer id, camera, layout and type survive; undo and redo */
  await ps.click('[data-link=refresh]'); await ps.waitForFunction(id => window.__studioDoc.doc.layers.find(l => l.id === id).link.rev === 2, sl.id);
  const layer2 = await ps.evaluate(id => ({s: JSON.stringify((({asset, link, ...r}) => ({...r, camera: asset.camera, rot: asset.transform.rotation}))(window.__studioDoc.doc.layers.find(l => l.id === id))), mesh: window.__studioDoc.doc.layers.find(l => l.id === id).asset.mesh.id, text: window.__studioDoc.doc.layers.filter(l => l.type === 'text').map(l => [l.id, l.text])}), sl.id);
  ok(layer2.s === layer1 && layer2.mesh !== sl.mesh && JSON.stringify(layer2.text) === JSON.stringify(sl.types), 'Studio: refresh swapped the mesh and kept the layer id, orbit camera, layout, opacity and the three type layers');
  await ps.click('#undo'); await ps.waitForFunction(id => window.__studioDoc.doc.layers.find(l => l.id === id).link.rev === 1, sl.id); ok(await ps.evaluate(id => window.__studioDoc.doc.layers.find(l => l.id === id).asset.mesh.id, sl.id) === sl.mesh, 'Studio: undo puts revision 1 back');
  await ps.click('#redo'); await ps.waitForFunction(id => window.__studioDoc.doc.layers.find(l => l.id === id).link.rev === 2, sl.id); ok(true, 'Studio: redo returns to revision 2');
  await ps.waitForTimeout(600); await ps.screenshot({path: path.join(out, 'studio-rev2.png')});

  /* Core: refresh through the inspector, then undo with the command */
  await pc.evaluate(() => { window.n0.workspace.selectWorkspace('Scene'); }); await pc.waitForSelector('[data-entity="' + EID + '"]'); await pc.click('[data-entity="' + EID + '"]');
  await pc.waitForSelector('[data-link-state=update]', {timeout: 15000}); const ctxt = await pc.locator('[data-link-state]').innerText(); ok(/Update available/.test(ctxt), 'Core inspector shows "Update available" for ' + EID);
  await pc.screenshot({path: path.join(out, 'core-update-available.png')});
  await pc.click('[data-link=refresh]'); await pc.waitForFunction(id => window.n0.app.assetlink.linkOf(id).rev === 2, ID, {timeout: 30000});
  const core2 = await sizeOf(EID), ent2 = await pc.evaluate(eid => JSON.stringify(window.n0.app.entities.get(eid)), EID);
  ok(core2.h > core1.h + 0.1 / 1 * 1.5 * 0.9 && ent2 === ent1, `Core: refresh made the panel taller (${core1.h.toFixed(3)} -> ${core2.h.toFixed(3)} m); entity id, transform and collision are identical`);
  await pc.screenshot({path: path.join(out, 'core-rev2.png')});
  await pc.evaluate(() => window.n0.exec({cmd: 'undo'})); await pc.waitForFunction(id => window.n0.app.assetlink.linkOf(id).rev === 1, ID); const core3 = await sizeOf(EID);
  ok(Math.abs(core3.h - core1.h) < 1e-4, 'Core: undo restores revision 1 geometry'); await pc.evaluate(() => window.n0.exec({cmd: 'redo'})); await pc.waitForFunction(id => window.n0.app.assetlink.linkOf(id).rev === 2, ID);

  /* revision 3 exists; Core pins at 2 (no prompt), Studio stays at 2 and is prompted */
  const rev3 = await p3b.evaluate(async () => { const o = window.__studio.S.objs.find(x => x.meta.shared); await window.__shared.setHeight(o, 0.1); return (await window.__shared.publish(o)).rev; }); ok(rev3 === 3, 'published revision 3');
  await pc.evaluate(() => window.n0.workspace.selectWorkspace('Scene')); await pc.click('[data-entity="' + EID + '"]'); await pc.waitForSelector('[data-link=pin]'); await pc.click('[data-link=pin]');
  await pc.waitForFunction(id => window.n0.app.assetlink.linkOf(id).pinned === true, ID); const pst = await pc.evaluate(id => window.n0.exec({cmd: 'assetlink.status', assetId: id}), ID);
  ok(pst.state === 'pinned' && pst.latest === 3 && pst.rev === 2, 'Core: pinned at revision 2 while revision 3 exists: ' + pst.msg);
  await ps.evaluate(() => window.__studioDoc.refreshLinks()); await ps.waitForFunction(id => window.__studioDoc.linkStatus[id] && window.__studioDoc.linkStatus[id].state === 'update' && window.__studioDoc.linkStatus[id].latest === 3, sl.id); ok(true, 'Studio: revision 3 shows as an update on the unpinned layer');

  /* ---------- save, then reopen on a fresh browser profile with no source ---------- */
  const saved = await pc.evaluate(async () => { const a = window.n0.app, r = await a.projects.save('Asset proof'); const p = await a.projects.pack(r.id); let s = ''; for (let i = 0; i < p.bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, p.bytes.subarray(i, i + 0x8000)); return {id: r.id, b64: btoa(s), n: p.bytes.length, assets: p.assets}; });
  const studioJson = await ps.evaluate(() => window.__studioDoc.serialize()); fs.writeFileSync(path.join(out, 'proof.n0project'), Buffer.from(saved.b64, 'base64')); fs.writeFileSync(path.join(out, 'proof.n0studio.json'), studioJson);
  ok(saved.n > 1000 && saved.assets >= 1, `saved the Core project (${(saved.n / 1024).toFixed(0)} KB, ${saved.assets} asset) and the Studio project (${(studioJson.length / 1024).toFixed(0)} KB)`);
  await A.close();

  const B = await ctxOf(); const pcb = await B.newPage(); watch(pcb, 'core-b'); await pcb.goto(base + 'core.html?start=blank', {waitUntil: 'domcontentloaded', timeout: 90000}); await pcb.waitForFunction(() => window.n0 && window.n0.app && window.n0.app.phys && (window.n0.app.phys.ready || window.n0.app.phys.failed), null, {timeout: 90000});
  ok(await pcb.evaluate(() => window.n0.exec({cmd: 'assetlink.status'})).then(r => r.assets.length === 0), 'fresh profile: no source and no shared assets here');
  const opened = await pcb.evaluate(async b64 => { const a = window.n0.app, bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), r = await a.projects.importFile(new File([bytes], 'proof.n0project')); const o = await a.projects.open(r.id); return {r, o: o.ok}; }, saved.b64);
  ok(opened.r.ok && opened.o, 'fresh profile: Core opened the saved project');
  await pcb.waitForFunction(eid => { try { return !!window.n0.app.entities.get(eid); } catch (e) { return false; } }, EID, {timeout: 30000});
  const cb = await pcb.evaluate(async eid => { const a = window.n0.app, id = a.entities.get(eid).parameters.assetId; for (let i = 0; i < 80 && !a.assets.cache.has(id); i++) await new Promise(r => setTimeout(r, 100)); const st = await window.n0.exec({cmd: 'assetlink.status', assetId: id}), rf = await window.n0.exec({cmd: 'assetlink.refresh', assetId: id}); return {id, st, rf, link: a.assetlink.linkOf(id), pos: a.entities.get(eid).transform.position, col: a.entities.get(eid).components.collider}; }, EID);
  const coreB = await sizeOf2(pcb, EID); async function sizeOf2(page, eid) { return page.evaluate(async eid => { const a = window.n0.app, rt = a.entities.rt.get(eid); rt.object.updateMatrixWorld(true); let lo = 1e9, hi = -1e9, tris = 0; rt.object.traverse(n => { if (n.isMesh) { const p = n.geometry.attributes.position, e = n.matrixWorld.elements; tris += (n.geometry.index ? n.geometry.index.count : p.count) / 3; for (let i = 0; i < p.count; i++) { const y = e[1] * p.getY(i) + e[5] * p.getY(i) * 0 + e[9] * p.getZ(i) * 0 + e[13]; void y; const yy = e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13]; if (yy < lo) lo = yy; if (yy > hi) hi = yy; } } }); return {h: hi - lo, tris}; }, eid); }
  ok(cb.st.state === 'missing' && /not in this browser/.test(cb.st.msg), 'fresh profile: Core says why it cannot update: "' + cb.st.msg + '"');
  ok(cb.rf.ok === false && cb.rf.code === 'assetlink.missing' && cb.link.rev === 2 && cb.link.pinned === true, 'fresh profile: refresh is refused, the link keeps revision 2 and its pin');
  ok(Math.abs(coreB.h - core2.h) < 1e-3 && coreB.tris > 15000, `fresh profile: the panel still renders from its snapshot (${Math.round(coreB.tris)} triangles, ${coreB.h.toFixed(3)} m = revision 2 height)`);
  ok(cb.col.type === 'none' && Math.abs(cb.pos[0] - 2) < 1e-9, 'fresh profile: entity kept its transform and its separately assigned collision');
  await pcb.waitForTimeout(500); await pcb.screenshot({path: path.join(out, 'core-fresh-profile.png')});
  const psb = await B.newPage(); watch(psb, 'studio-b'); await psb.goto(base + 'studio-app.html', {waitUntil: 'domcontentloaded', timeout: 90000}); await psb.waitForFunction(() => window.__studioDoc, null, {timeout: 60000});
  await psb.evaluate(j => window.__studioDoc.open(j), studioJson); await psb.waitForFunction(() => window.__studioDoc.doc.layers.some(l => l.link));
  await psb.evaluate(() => { const l = window.__studioDoc.doc.layers.find(x => x.link); window.__studioDoc.select(l.id); }); await psb.waitForSelector('[data-link-state=missing]', {timeout: 15000});
  const mt = await psb.locator('#context').innerText(); ok(/Source missing/.test(mt) && /not in this browser/.test(mt) && /Not carried over/.test(mt), 'fresh profile: Studio shows "Source missing", why, and what was never carried over');
  ok(await psb.locator('[data-link=refresh]').isDisabled(), 'fresh profile: Studio Refresh is disabled');
  await psb.waitForTimeout(1200); const drawn = await psb.locator('#preview').evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 40) if (d[i] > 40 || d[i + 1] > 40) n++; return n; });
  await psb.screenshot({path: path.join(out, 'studio-fresh-profile.png')}); ok(drawn > 500, 'fresh profile: the Studio layer still renders from its snapshot');
  await B.close();

  /* ---------- an older project still opens ---------- */
  oldSrv = cp.spawn('node', [path.join(OLD, 'studio-app/test/serve.cjs'), String(OLDPORT)], {stdio: 'ignore'}); await sleep(800);
  const O = await ctxOf(); const po = await O.newPage(); await po.goto('http://127.0.0.1:' + OLDPORT + '/core.html?start=blank', {waitUntil: 'domcontentloaded', timeout: 90000}); await po.waitForFunction(() => window.n0 && window.n0.app && window.n0.app.phys && (window.n0.app.phys.ready || window.n0.app.phys.failed), null, {timeout: 90000});
  ok(await po.evaluate(() => !window.n0.app.assetlink), 'old build (before this change) is running for the comparison');
  const old = await po.evaluate(async () => { const a = window.n0.app; a.core.exec({cmd: 'asset.place', assetId: a.assets.query({limit: 1})[0].id, at: [1, 2], id: 'old_prop'}); const r = await a.projects.save('Old project'), p = await a.projects.pack(r.id); let s = ''; for (let i = 0; i < p.bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, p.bytes.subarray(i, i + 0x8000)); return btoa(s); });
  await O.close(); const N = await ctxOf(); const pn = await N.newPage(); await pn.goto(base + 'core.html?start=blank', {waitUntil: 'domcontentloaded', timeout: 90000}); await pn.waitForFunction(() => window.n0 && window.n0.app && window.n0.app.phys && (window.n0.app.phys.ready || window.n0.app.phys.failed), null, {timeout: 90000});
  const oo = await pn.evaluate(async b64 => { const a = window.n0.app, r = await a.projects.importFile(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'old.n0project')), o = await a.projects.open(r.id); await new Promise(r => setTimeout(r, 800)); return {ok: r.ok && o.ok, e: a.entities.get('old_prop').transform.position, st: await window.n0.exec({cmd: 'assetlink.status'})}; }, old);
  ok(oo.ok && oo.e[0] === 1 && oo.e[2] === 2 && oo.st.assets.length === 0, 'a project saved by the build before this change opens in the new build, unchanged, with no shared assets');
  const psn = await N.newPage(); await psn.goto(base + 'studio-app.html', {waitUntil: 'domcontentloaded', timeout: 90000}); await psn.waitForFunction(() => window.__studioDoc, null, {timeout: 60000});
  const poster = fs.readFileSync(path.join(root, 'studio-app/starter/poster.n0studio.json'), 'utf8'); await psn.evaluate(j => window.__studioDoc.open(j), poster); ok(await psn.evaluate(() => window.__studioDoc.doc.layers.length > 2), 'an older Studio project (the starter poster) opens');
  await N.close();

  /* ---------- the same height edit with and without the worker ---------- */
  const MB = await ctxOf(); const pm = await MB.newPage(); await pm.goto(base + 'studio.html#asset=new', {waitUntil: 'domcontentloaded', timeout: 90000}); await pm.waitForFunction(() => window.__shared, null, {timeout: 60000});
  const bench = await pm.evaluate(async () => {
    const P = await import('./src/assetlink/panel.js'), D = await import('./src/assetlink/displace.js'), pct = (a, q) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * q)];
    const results = {};
    for (const res of [96, 384]) {
      const m = P.panelMesh(res), map = P.heightMap(7, 256), inputs = {...m, map, w: 256, h: 256}, out = {verts: m.pos.length / 3, tris: m.idx.length / 3};
      for (const mode of ['worker', 'js']) {
        const d = D.createDisplacer({mode}); await d.run(inputs, 0.05);   // warm: wasm compile / JIT
        const gaps = []; let stop = false, last = performance.now(); const ch = new MessageChannel(); ch.port1.onmessage = () => { const n = performance.now(); gaps.push(n - last); last = n; if (!stop) ch.port2.postMessage(0); }; ch.port2.postMessage(0);
        const times = [], comp = []; let lastRes = null;
        for (let i = 0; i < 24; i++) { const t = performance.now(), r = await d.run(inputs, 0.02 + i * 0.006); times.push(performance.now() - t); comp.push(d.last.computeMs); lastRes = r; await new Promise(r => setTimeout(r, 4)); }
        stop = true; await new Promise(r => setTimeout(r, 30));
        out[mode] = {via: lastRes.via, medianMs: +pct(times, 0.5).toFixed(2), p95Ms: +pct(times, 0.95).toFixed(2), computeMedianMs: +pct(comp, 0.5).toFixed(2), longestStallMs: +Math.max(...gaps).toFixed(1)};
        d.dispose();
      }
      const w = D.createDisplacer({mode: 'worker'}), j = D.createDisplacer({mode: 'js'}), a = await w.run(inputs, 0.123), b = await j.run(inputs, 0.123); let dp = 0, dn = 0;
      for (let i = 0; i < a.pos.length; i++) { dp = Math.max(dp, Math.abs(a.pos[i] - b.pos[i])); dn = Math.max(dn, Math.abs(a.nor[i] - b.nor[i])); }
      out.match = {maxPosDiff: dp, maxNormalDiff: dn}; w.dispose(); results[res] = out;
    }
    return results;
  });
  metrics.height = bench; for (const [res, r] of Object.entries(bench)) { console.log(`res ${res}: ${r.verts} vertices, ${r.tris} triangles`); console.log('  worker', JSON.stringify(r.worker)); console.log('  js    ', JSON.stringify(r.js)); console.log('  match ', JSON.stringify(r.match)); }
  ok(Object.values(bench).every(r => r.worker.via === 'worker' && r.js.via === 'js' && r.match.maxPosDiff < 1e-5 && r.match.maxNormalDiff < 1e-3), 'worker and JavaScript outputs match (positions within 1e-5 m, normals within 1e-3)');
  /* fallback: a blocked worker must still give a result */
  const fb = await pm.evaluate(async () => { const D = await import('./src/assetlink/displace.js'), P = await import('./src/assetlink/panel.js'), m = P.panelMesh(32), d = D.createDisplacer({workerUrl: 'assets/engine/does-not-exist.js'}); const r = await d.run({...m, map: P.heightMap(7, 64), w: 64, h: 64}, 0.05); return {via: r.via, error: d.error, ok: r.pos && r.pos.length > 0}; });
  ok(fb.ok && fb.via === 'js', 'a worker that cannot start falls back to JavaScript (' + (fb.error || 'no error text') + ')');
  await MB.close();
  /* known and unrelated: Studio's vendored three OrbitControls.dispose throws on a null domElement when a project is opened into the spatial runtime */
  const real = errors.filter(e => !/Sl\.disconnect|OrbitControls|removeEventListener/.test(e)); metrics.knownStudioDisposeErrors = errors.length - real.length;
  ok(real.length === 0, 'no uncaught page errors other than the known Studio dispose error (' + metrics.knownStudioDisposeErrors + ' seen)' + (real.length ? ': ' + real.slice(0, 3).join(' | ') : ''));
  fs.writeFileSync(path.join(out, 'metrics.json'), JSON.stringify(metrics, null, 1)); console.log('\n' + pass + ' checks passed. Output in ' + out);
  await browser.close();
})().catch(e => { console.error('FAIL', e && e.stack || e); process.exitCode = 1; }).finally(() => { srv.kill(); if (oldSrv) oldSrv.kill(); });
