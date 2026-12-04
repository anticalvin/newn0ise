'use strict';
/* Garments in the 3D workspace: the tee is drafted from measurements, fitted to the character, printed with a PNG that lives on the front panel,
   edited (print, fabric, measurements, undo), saved and reopened in a fresh profile with nothing carried over from the first tab.
   EMULATION: Chromium + touch emulation; no real phone. Run: node studio-app/test/serve.cjs 8791 & PLAYWRIGHT_MODULE=... node studio-app/test/3d-garments.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8791/', out = process.env.OUT || require('node:os').tmpdir()+'/3d-garments';
require('node:fs').mkdirSync(out,{recursive:true});
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc = browser.newContext.bind(browser), cdn = require('./cdn-cache.cjs'); browser.newContext = async o => { const c = await nc(o); await cdn.install(c); return c; };}
  const errs = [];
  const open = async () => { const ctx = await browser.newContext({viewport:{width:430,height:900},hasTouch:true,isMobile:true}), p = await ctx.newPage(); p.setDefaultTimeout(60000); p.on('pageerror',e => errs.push(String(e)));
    await p.goto(base+'studio.html'); await p.waitForFunction(() => window.__studio && window.__n0proj,null,{timeout:30000}); await p.waitForTimeout(1000); await p.evaluate(() => { const l = document.getElementById('launch'); if(l) l.hidden = true; }); return {ctx,p}; };
  const {ctx,p} = await open();
  /* open the workspace from the Scene tab button */
  await p.evaluate(() => window.__studio.setTab('scene'));
  ok(await p.evaluate(() => [...document.querySelectorAll('#pane_scene button')].some(b => b.textContent === 'Garments')),'Garments is reachable from the Scene tab');
  await p.evaluate(() => [...document.querySelectorAll('#pane_scene button')].find(b => b.textContent === 'Garments').click());
  ok(await p.evaluate(() => /Dress a character/.test(document.getElementById('pane_garm').innerText)),'the Garments workspace opens');
  await p.evaluate(async () => { const g = window.__studio.GARM; await g.ensureHuman(); g.rebuild(); g.buildUI(); window.__studio.frameAll(); });
  await p.waitForTimeout(1500);
  const txt = await p.evaluate(() => document.getElementById('pane_garm').innerText);
  ok(/Chest width/.test(txt) && /Body length/.test(txt) && /Shoulder width/.test(txt) && /Sleeve length/.test(txt) && /Lay the tee flat/.test(txt),'four finished measurements with where to measure');
  ok(/This body, around the chest/.test(txt) && /This tee, around the chest/.test(txt),'body and garment measurements are shown separately, with the fit');
  ok(/not an exact copy/.test(txt) && /cloth solver/.test(txt) && /drapes again whenever you change the pose/.test(txt) && /does not collide with itself/.test(txt),'it says what four measurements give, that a cloth solver drapes the tee, and what the solver does not do');
  ok(await p.evaluate(() => { const g = window.__studio.GARM; return g.mesh && g.mesh.isSkinnedMesh && g.mesh.skeleton === g.human.skeleton; }),'the garment is a separate skinned mesh on the character skeleton');
  /* measurements drive pattern and mesh: type the tee you own, make it oversized */
  await p.evaluate(() => { const set = (k,v) => { const i = document.getElementById('gm_'+k); i.value = v; i.dispatchEvent(new Event('change')); }; set('chest',62); set('length',74); set('shoulder',52); set('sleeve',24); });
  await p.waitForTimeout(800);
  const m1 = await p.evaluate(() => { const g = window.__studio.GARM; return {m:g.draft.measurements,label:g.fit.report.label,ease:g.fit.report.rawEase,w:g.draft.pieces[0].bbox}; });
  ok(m1.m.chest === 62 && m1.m.length === 74 && m1.m.shoulder === 52 && m1.m.sleeve === 24,'typed measurements reach the pattern');
  ok(m1.ease > 1.3 && /Oversized/.test(m1.label),'a 62 cm chest on this body reads as oversized ('+m1.label+', '+Math.round((m1.ease-1)*100)+'%)');
  ok(Math.abs(m1.w[2]-m1.w[0]-62) < .01 && Math.abs(m1.w[3]-74) < .01,'the front panel is 62 wide and 74 tall');
  /* print: transparent PNG, front panel */
  const mk = () => p.evaluate(async () => { const g = window.__studio.GARM, c = document.createElement('canvas'); c.width = 300; c.height = 150; const x = c.getContext('2d'); x.fillStyle = '#d11'; x.fillRect(0,0,300,150); x.fillStyle = '#fff'; x.font = 'bold 90px sans-serif'; x.fillText('n0ise',20,110);
    const blob = await new Promise(r => c.toBlob(r,'image/png')); const pr = await g.addPrintFile(new File([blob],'logo.png',{type:'image/png'})); return pr.id; });
  const geoBefore = await p.evaluate(() => { const g = window.__studio.GARM; g.window = 1; return g.mesh.geometry.uuid; });
  const atlasNoPrint = await p.evaluate(() => window.__studio.GARM.atlas.toDataURL());
  const pid = await mk(); await p.waitForTimeout(500);
  ok(await p.evaluate(() => window.__studio.GARM.G.prints.length) === 1,'a PNG becomes a print layer');
  ok(await p.evaluate(id => window.__studio.GARM.G.prints[0].piece === 'tee.front',pid),'the print is bound to the front panel');
  /* atlas pixel test: the print changes pixels only inside the front panel */
  const diff = await p.evaluate(async before => { const g = window.__studio.GARM, A = g.atlas, S = A.width, ctx = A.getContext('2d'), now = ctx.getImageData(0,0,S,S).data;
    const im = new Image(); await new Promise(r => { im.onload = r; im.src = before; }); const c2 = document.createElement('canvas'); c2.width = c2.height = S; const c2c = c2.getContext('2d'); c2c.drawImage(im,0,0); const was = c2c.getImageData(0,0,S,S).data;
    const L = g.layout, r = L.rects['tee.front'], x0 = r.x*L.px, y0 = r.y*L.px, x1 = x0+r.w*L.px, y1 = y0+r.h*L.px; let inside = 0, outside = 0;
    for(let y = 0; y < S; y++) for(let x = 0; x < S; x++){ const i = (y*S+x)*4; if(now[i] !== was[i] || now[i+1] !== was[i+1] || now[i+2] !== was[i+2]){ if(x >= x0-2 && x <= x1+2 && y >= y0-2 && y <= y1+2) inside++; else outside++; } }
    return {inside,outside}; },atlasNoPrint);
  ok(diff.inside > 5000 && diff.outside === 0,'the print only touches the front panel ('+diff.inside+' pixels in it, '+diff.outside+' anywhere else: back, sleeves, skin)');
  /* the print appears in the 3D mesh's texture on the front UVs and not on the back UVs */
  const uvSide = await p.evaluate(() => { const g = window.__studio.GARM, A = g.atlas, S = A.width, d = A.getContext('2d').getImageData(0,0,S,S).data, uv = g.mesh.geometry.attributes.uv, po = g.fit.pieceOfVertex; const red = {}; 
    for(let v = 0; v < uv.count; v += 7){ const x = Math.floor(uv.getX(v)*S), y = Math.floor((1-uv.getY(v))*S), i = (y*S+x)*4; if(d[i] > 180 && d[i+1] < 60 && d[i+2] < 60) red[po[v]] = (red[po[v]]||0)+1; } return red; });
  ok((uvSide['tee.front']||0) > 0 && !uvSide['tee.back'] && !uvSide['tee.sleeve.L'] && !uvSide['tee.sleeve.R'],'in the 3D mesh only front-panel vertices sample the print');
  /* change the print: the shirt is not regenerated */
  await p.evaluate(() => { const g = window.__studio.GARM, pr = g.G.prints[0]; pr.x = 3; pr.y = 40; pr.w = 22; pr.rot = 15; pr.opacity = .8; pr.blend = 'multiply'; g.rebuild.length; });
  await p.evaluate(() => window.__studio.GARM.drawPattern && 0);
  const geoSame = await p.evaluate(() => { const g = window.__studio.GARM; const u = g.mesh.geometry.uuid; g.G.prints[0].x = 5; g.G.prints[0].rot = 30; g.drawPattern(); return u; });
  const geoAfter = await p.evaluate(() => window.__studio.GARM.mesh.geometry.uuid);
  ok(geoSame === geoAfter,'moving, rotating and re-blending the print does not rebuild the shirt');
  /* fabric change keeps the print */
  await p.evaluate(() => { const g = window.__studio.GARM, ci = document.querySelector('#pane_garm input[type=color]'); ci.value = '#1b2a4a'; ci.dispatchEvent(new Event('input')); });
  await p.waitForTimeout(400);
  const fab = await p.evaluate(() => { const g = window.__studio.GARM; return {color:g.G.fabric.color,prints:g.G.prints.length,piece:g.G.prints[0].piece,x:g.G.prints[0].x}; });
  ok(fab.color === '#1b2a4a' && fab.prints === 1 && fab.piece === 'tee.front' && fab.x === 5,'changing the fabric keeps the print and its placement');
  /* body presets and poses: ease is refit-stable, the garment keeps its measurements */
  const bodies = await p.evaluate(async () => { const g = window.__studio.GARM, res = {}; for(const b of ['Female 160','Male 185 broad']){ g.G.body = b; g.G.bodyS = null; const H = g.human; H.load({...({'Female 160':{base:'female',gender:0,stature:160,statureUser:true,age:.5,muscle:.3,weight:.3,prop:.5},'Male 185 broad':{base:'male',gender:1,stature:185,statureUser:true,age:.5,muscle:.85,weight:.65,prop:.5}})[b],top:{style:'none',color:'#fff'},suit:{style:'none',color:'#fff'}}); await H.apply(); await H.outfit(); g.rebuild(); res[b] = {chest:g.draft.measurements.chest,garmentCirc:g.fit.report.garmentChestPerimeter,bodyCirc:g.fit.report.bodyChestPerimeter,ease:g.fit.report.rawEase,label:g.fit.report.label}; }
    return res; });
  ok(bodies['Female 160'].chest === 62 && bodies['Male 185 broad'].chest === 62,'refitting to another body keeps the garment measurements (62 cm)');
  ok(bodies['Female 160'].ease > bodies['Male 185 broad'].ease+.05,'the same tee is looser on the smaller body and tighter on the broad one ('+bodies['Female 160'].label+' vs '+bodies['Male 185 broad'].label+')');
  /* a tee that cannot fit is flagged and not shrunk onto the body */
  const tight = await p.evaluate(() => { const g = window.__studio.GARM; const keep = g.G.m.chest; g.G.m = {...g.G.m,chest:36}; g.rebuild(); const w = g.fit.warnings.map(x => x.code), shown = document.getElementById('pane_garm').innerText; const r = {w,ease:g.fit.report.ease,raw:g.fit.report.rawEase,shown:/narrower across the chest/.test(shown)}; g.G.m = {...g.G.m,chest:keep}; g.rebuild(); return r; });
  ok(tight.w.includes('tight') && tight.raw < 1.03 && tight.ease >= 1.03 && tight.shown,'a too-small tee is flagged in the panel and drawn at the smallest size that stays outside the skin');
  /* poses */
  for(const pose of ['A-pose','Hands up']){ await p.evaluate(ps => { const g = window.__studio.GARM; g.G.pose = ps; g.human.pose(ps); window.__studio.bump(); },pose); }
  /* undo: a measurement change is one undo step */
  await p.evaluate(() => { window.__studio.uPush(); });
  const u0 = await p.evaluate(() => window.__studio.UH.u.length);
  await p.evaluate(() => { const i = document.getElementById('gm_length'); i.value = 66; i.dispatchEvent(new Event('change')); });
  await p.waitForTimeout(400); await p.evaluate(() => window.__studio.uPush()); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.__studio.GARM.draft.measurements.length) === 66,'body length changes to 66');
  ok(await p.evaluate(() => window.__studio.UH.u.length) === u0+1,'one edit is one undo step');
  await p.evaluate(() => window.__studio.undo3()); await p.waitForTimeout(700);
  ok(await p.evaluate(() => window.__studio.GARM.draft.measurements.length) === 74,'undo restores 74');
  await p.evaluate(() => window.__studio.redo3()); await p.waitForTimeout(700);
  ok(await p.evaluate(() => window.__studio.GARM.draft.measurements.length) === 66,'redo restores 66');
  /* save */
  await p.evaluate(() => { const i = document.getElementById('gm_length'); i.value = 74; i.dispatchEvent(new Event('change')); }); await p.waitForTimeout(500);
  await p.evaluate(() => { const g = window.__studio.GARM; g.G.pose = 'Hands up'; g.human.pose('Hands up'); });
  const before = await p.evaluate(() => { const g = window.__studio.GARM; return {m:g.draft.measurements,prints:JSON.parse(JSON.stringify(g.G.prints)),fabric:g.G.fabric,tris:g.fit.report.triangleCount,body:g.G.body}; });
  const zip = await p.evaluate(async () => { const x = await window.__n0proj.projectFiles(), z = window.__n0proj.zipStore(x.files), u = new Uint8Array(await z.arrayBuffer()); let s = ''; for(let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i,i+8192)); return {b:btoa(s),count:x.count,skipped:x.skipped.length}; });
  ok(zip.count === 1 && zip.skipped === 0,'the project holds the dressed character, nothing skipped');
  await p.screenshot({path:out+'/garment-before-save.png'});
  await ctx.close();
  /* reopen in a fresh profile: the first tab and any library are gone */
  const B = await open();
  await B.p.evaluate(async b64 => window.__n0proj.loadProject(Uint8Array.from(atob(b64),c => c.charCodeAt(0))),zip.b); await B.p.waitForTimeout(2500);
  const after = await B.p.evaluate(() => { const g = window.__studio.GARM; return g.mesh ? {m:g.draft.measurements,prints:g.G.prints,fabric:g.G.fabric,tris:g.fit.report.triangleCount,body:g.G.body,pose:g.G.pose,skinned:g.mesh.isSkinnedMesh,objs:window.__studio.S.objs.length} : null; });
  ok(!!after,'the garment is back after reopening in a fresh profile');
  ok(JSON.stringify(after.m) === JSON.stringify(before.m),'measurements are the same');
  ok(after.tris === before.tris && after.skinned,'the same fitted skinned mesh is rebuilt');
  ok(after.prints.length === 1 && after.prints[0].piece === 'tee.front' && after.prints[0].x === 5 && after.prints[0].rot === 30 && after.prints[0].blend === 'multiply','the print, its panel and its placement are the same');
  ok(after.fabric.color === '#1b2a4a','the fabric is the same');
  ok(after.pose === 'Hands up' && after.objs === 1,'the pose is kept and nothing is duplicated');
  const px = await B.p.evaluate(() => { const g = window.__studio.GARM, S = g.atlas.width, d = g.atlas.getContext('2d').getImageData(0,0,S,S).data; let nonfab = 0; for(let i = 0; i < d.length; i += 4*37) if(d[i+3] > 0 && !(Math.abs(d[i]-0x1b) < 3 && Math.abs(d[i+1]-0x2a) < 3 && Math.abs(d[i+2]-0x4a) < 3)) nonfab++; return nonfab; });
  ok(px > 20,'the print is redrawn from the saved picture');
  /* change the logo after reopening without regenerating the shirt */
  const uu = await B.p.evaluate(async () => { const g = window.__studio.GARM, u = g.mesh.geometry.uuid; g.G.prints[0].w = 10; g.G.prints[0].y = 45; g.rebuild.length; return u; });
  await B.p.evaluate(() => { window.__studio.GARM.drawPattern(); });
  ok(await B.p.evaluate(u => window.__studio.GARM.mesh.geometry.uuid === u,uu),'the logo can be changed after reopening without regenerating the shirt');
  await B.p.evaluate(() => { const st = window.__studio; st.selectObj(null); st.GARM.human.pose('A-pose'); const o = st.S.objs[0], bb = new st.THREE.Box3().setFromObject(o.holder), c = bb.getCenter(new st.THREE.Vector3()); st.controls.target.set(c.x,bb.min.y+(bb.max.y-bb.min.y)*.68,c.z); st.camera.position.set(c.x+.5,c.y+.85,c.z+1.8); st.controls.update(); st.bump(); });
  await B.p.waitForTimeout(1000); await B.p.screenshot({path:out+'/garment-reopened.png'});
  assert.deepEqual(errs,[]); console.log('\n'+pass+' checks passed'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
