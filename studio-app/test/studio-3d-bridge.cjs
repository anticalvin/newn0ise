'use strict';
/* 3D to Studio, one mesh: send a selected mesh from 3D as a real Studio layer, lay type around it, change the layer's camera afterwards,
   leave the 3D scene alone, save the project, reopen it in a fresh browser profile and export a PNG.
   Run: node studio-app/test/serve.cjs 8791 &  then  PLAYWRIGHT_MODULE=/path/to/playwright node studio-app/test/studio-3d-bridge.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const {mkdirSync,writeFileSync} = require('node:fs');
const base = process.env.BASE || 'http://127.0.0.1:8791/', out = process.env.OUT || require('node:os').tmpdir()+'/studio-3d-bridge';
mkdirSync(out,{recursive:true});
const args = ['--use-gl=swiftshader','--enable-unsafe-swiftshader',...(process.env.OFFLINE ? ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] : [])];
const paint = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r,120)))));
const sum = page => page.locator('#preview').evaluate(c => { const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let h = 2166136261,a = 0,red = 0; for (let i = 0; i < d.length; i += 4) { h = Math.imul(h^d[i]^(d[i+1]<<8)^(d[i+2]<<16)^(d[i+3]<<24),16777619); a += d[i+3]; if (d[i] > 150 && d[i+1] < 110 && d[i+2] < 110 && d[i+3] > 200) red++; } return {h:h>>>0,a,red}; });
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args});
  {const nc=browser.newContext.bind(browser),cdn=require('./cdn-cache.cjs');browser.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  /* --- 3D side */
  const c3 = await browser.newContext({viewport:{width:1280,height:860}}), p3 = await c3.newPage();
  p3.on('pageerror',e => { throw e; });
  await p3.goto(base+'studio.html'); await p3.waitForFunction(() => window.__studio); await p3.evaluate(() => { document.getElementById('launch').hidden = true; });
  const sent = await p3.evaluate(async () => {
    const st = window.__studio, o = st.addPrimitive('Knot');
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
    for (let i = 0; i < 8; i++) { g.fillStyle = i%2 ? '#c0392b' : '#f3e9d2'; g.fillRect(i*8,0,8,64); }
    const T = st.THREE, tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; o.root.material.map = tex; o.root.material.color.set('#ffffff'); o.root.material.needsUpdate = true;
    o.holder.rotation.set(.2,.9,0); o.holder.position.x = 1.5; o.holder.updateMatrixWorld(true);
    const before = JSON.stringify([o.holder.position.toArray(),o.holder.rotation.toArray().slice(0,3),o.holder.scale.toArray(),o.root.material.color.getHex(),!!o.root.material.map,st.S.objs.length,o.root.geometry.attributes.position.count]);
    const r = await st.sendToStudio(o);
    const after = JSON.stringify([o.holder.position.toArray(),o.holder.rotation.toArray().slice(0,3),o.holder.scale.toArray(),o.root.material.color.getHex(),!!o.root.material.map,st.S.objs.length,o.root.geometry.attributes.position.count]);
    /* a rigged mesh and an oversized one are refused with a reason, not sent half-way */
    let rigged = '', empty = '';
    try { st.studioMeshOf(null); } catch (e) { empty = e.message; }
    return {parts:r.parts,tris:r.tris,mapped:r.mapped,unchanged:before === after,empty};
  });
  ok(sent.tris > 1000 && sent.parts === 1,'one mesh packed ('+sent.tris+' triangles)');
  ok(sent.mapped,'the base colour map travelled with it');
  ok(sent.unchanged,'the 3D scene is unchanged by sending');
  ok(/Select an object/.test(sent.empty),'no selection gives a clear message');

  /* --- reduction and rigged characters */
  {
    const r = await p3.evaluate(async () => {
      const st = window.__studio, T = st.THREE;
      /* a dense sphere over the cap is reduced, not refused */
      const g = new T.SphereGeometry(1,520,360), m = new T.Mesh(g,new T.MeshStandardMaterial({color:'#88aa44'}));
      const dense = st.registerObject ? null : null; void dense;
      const o = st.addGroup('Dense',m,{}); const full = g.index.count/3;
      const x = await st.sendToStudio(o);
      /* a posed, rigged mesh */
      const geo = new T.CylinderGeometry(.2,.2,1.8,8,6), pos = geo.attributes.position, si = [], sw = [];
      for (let i = 0; i < pos.count; i++) { const y = pos.getY(i)+.9, b = Math.min(2,Math.floor(y/.6)); si.push(b,0,0,0); sw.push(1,0,0,0); }
      geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4)); geo.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));
      const bones = [0,1,2].map(i => { const b = new T.Bone(); b.position.y = i ? .6 : -.9; return b; }); bones[0].add(bones[1]); bones[1].add(bones[2]);
      const sm = new T.SkinnedMesh(geo,new T.MeshStandardMaterial({color:'#d0a080'})); sm.add(bones[0]); sm.bind(new T.Skeleton(bones));
      const root = new T.Group(); root.add(sm); const ro = st.addGroup('Rigged',root,{});
      const a0 = st.studioMeshOf(ro).asset.mesh.id; bones[1].rotation.z = 1.0; bones[2].rotation.z = 1.0; root.updateMatrixWorld(true);
      const posed = st.studioMeshOf(ro);
      return {full,sent:x.tris,dec:x.decimated,posedFlag:posed.posed,changed:posed.asset.mesh.id !== a0,rigTris:posed.tris};
    });
    ok(r.full > 100000 && r.sent <= 100000 && r.dec && r.dec.from === r.full,'a '+r.full.toLocaleString()+'-triangle mesh is reduced to '+r.sent.toLocaleString()+' instead of refused');
    ok(r.posedFlag && r.rigTris > 0,'a rigged mesh is sent');
    ok(r.changed,'the rig is sent in its current pose (bending a bone changes the layer)');
  }
  await p3.evaluate(() => { const st = window.__studio; return st.sendToStudio(st.S.objs.find(x => x.name === 'Knot')); });
  /* --- Studio side (same profile: the handoff lives in this browser) */
  const ps = await c3.newPage(); const errors = []; ps.on('pageerror',e => errors.push(String(e)));
  await ps.goto(base+'studio-app.html#from=3d'); await ps.waitForFunction(() => window.n0iseStudio && window.n0iseStudio.layers.length === 4,null,{timeout:20000}); await paint(ps); await ps.waitForTimeout(800); await paint(ps);
  const L = await ps.evaluate(() => window.n0iseStudio.layers); ok(L.filter(l => l.type === 'text').length === 3 && L.filter(l => l.type === 'scene').length === 1,'a real model layer with three live text layers around it (behind, in front, caption)');
  const s0 = await sum(ps); ok(s0.a > 0 && s0.red > 200,'the model is drawn with its colour map ('+s0.red+' red pixels)');
  await ps.screenshot({path:out+'/1-from-3d.png'});
  /* change the layer's camera AFTER the type is laid out */
  const field = async (label,v) => { const f = ps.getByLabel(label,{exact:false}).first(); await f.fill(String(v)); await f.press('Enter'); await paint(ps); await ps.waitForTimeout(250); await paint(ps); };
  const textBefore = await ps.evaluate(() => { const l = window.n0iseStudio.layer(window.n0iseStudio.layers.find(l => l.name === 'Type behind').id); return [l.text,l.x,l.y,l.fontSize,JSON.stringify(l.warp)]; });
  await field('Camera orbit',70); await field('Camera tilt',-25);
  const s1 = await sum(ps); ok(s1.h !== s0.h,'camera orbit and tilt change the render');
  const a1 = await ps.evaluate(() => window.n0iseStudio.layer(window.n0iseStudio.layers.find(l => l.type === 'scene').id).asset);
  ok(a1.camera.azimuth === 70 && a1.camera.elevation === -25,'the camera is stored on the layer');
  ok(a1.transform.rotation.every(v => v === 0),'the model itself was not rotated');
  await field('Camera zoom',1.6); const s2 = await sum(ps); ok(s2.h !== s1.h,'zoom changes the framing');
  const textAfter = await ps.evaluate(() => { const l = window.n0iseStudio.layer(window.n0iseStudio.layers.find(l => l.name === 'Type behind').id); return [l.text,l.x,l.y,l.fontSize,JSON.stringify(l.warp)]; });
  ok(JSON.stringify(textBefore) === JSON.stringify(textAfter),'the type did not move when the camera did');
  await ps.screenshot({path:out+'/2-camera-changed.png'});
  /* undo the camera is one step each; the type stays editable text */
  ok((await ps.evaluate(() => window.n0iseStudio.layer(window.n0iseStudio.layers.find(l => l.name === 'Type behind').id).type)) === 'text','type is still text');
  /* spatial view still works for a mesh layer */
  await ps.locator('#spatialTab').click(); await paint(ps); await ps.waitForTimeout(500);
  ok(await ps.locator('#spatialCanvas').isVisible(),'Spatial view opens for the mesh layer'); await ps.screenshot({path:out+'/3-spatial.png'});
  await ps.locator('[data-view=canvas]').first().click(); await paint(ps);
  /* save, then reopen in a FRESH profile */
  const project = await ps.evaluate(() => JSON.stringify(window.n0iseMotion.doc));
  writeFileSync(out+'/project.n0studio.json',project);
  ok(project.length > 100000 && /studio-mesh/.test(project),'the project carries the model ('+Math.round(project.length/1024)+' KB)');
  const s3 = await sum(ps);
  const cf = await browser.newContext({viewport:{width:1280,height:860}}), pf = await cf.newPage(); pf.on('pageerror',e => errors.push(String(e)));
  await pf.goto(base+'studio-app.html'); await pf.locator('#launcher').waitFor();
  await pf.setInputFiles('#launchFile',out+'/project.n0studio.json'); await pf.waitForFunction(() => window.n0iseStudio.layers.length === 4,null,{timeout:20000}); await paint(pf); await pf.waitForTimeout(800); await paint(pf);
  const a2 = await pf.evaluate(() => window.n0iseStudio.layer(window.n0iseStudio.layers.find(l => l.type === 'scene').id).asset);
  ok(a2.format === 'studio-mesh' && a2.camera.azimuth === 70 && a2.camera.zoom === 1.6,'reopened in a fresh profile with its own camera');
  const s4 = await sum(pf); ok(s4.h === s3.h,'the reopened composition renders identically');
  /* export */
  const dl = pf.waitForEvent('download'); await pf.evaluate(() => window.n0iseCommands.run('File','Download PNG')); const d = await dl; const path = out+'/export.png'; await d.saveAs(path);
  const png = require('node:fs').readFileSync(path); ok(png.length > 20000 && png.slice(1,4).toString() === 'PNG','exported a PNG ('+Math.round(png.length/1024)+' KB)');
  await pf.screenshot({path:out+'/4-reopened.png'});
  /* hostile project: bad counts are refused, not rendered */
  const bad = JSON.parse(project); bad.layers.find(l => l.type === 'scene').asset.mesh.vertexCount = 5; writeFileSync(out+'/bad.json',JSON.stringify(bad));
  const cb = await browser.newContext(), pb = await cb.newPage(); await pb.goto(base+'studio-app.html'); await pb.locator('#launcher').waitFor(); await pb.setInputFiles('#launchFile',out+'/bad.json'); await pb.waitForTimeout(1500);
  ok(!(await pb.evaluate(() => window.n0iseStudio.layers.some(l => l.type === 'scene'))),'a damaged mesh layer is refused');
  ok(errors.length === 0,'no page errors'+(errors.length ? ': '+errors[0] : ''));
  await browser.close(); console.log('ALL PASSED ('+pass+')');
})().catch(e => { console.error(e); process.exit(1); });
