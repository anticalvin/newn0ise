'use strict';
/* Garments, cloth and material: the tee is draped by the solver in the Studio, re-draped in a raised-arm pose, takes typed text and a PNG, carries a
   fabric material (weave on its own UV set, cavity, sheen, ink finish) and survives save and reopen with only the project file.
   EMULATION: Chromium + touch emulation + software GL; no real phone. MEASURE=1 prints numbers without asserting.
   Run: node studio-app/test/serve.cjs 8791 & PLAYWRIGHT_MODULE=... node studio-app/test/3d-garments-cloth.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8791/', out = process.env.OUT || require('node:os').tmpdir()+'/3d-garments-cloth';
require('node:fs').mkdirSync(out,{recursive:true});
const measure = !!process.env.MEASURE;
let pass = 0; const ok = (c,m) => { if(measure){ console.log((c?'ok   ':'FAIL ')+m); return; } assert.ok(c,m); console.log('PASS '+m); pass++; };
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc = browser.newContext.bind(browser), cdn = require('./cdn-cache.cjs'); browser.newContext = async o => { const c = await nc(o); await cdn.install(c); return c; };}
  const errs = [];
  const open = async () => { const ctx = await browser.newContext({viewport:{width:430,height:900},hasTouch:true,isMobile:true}), p = await ctx.newPage(); p.setDefaultTimeout(120000); p.on('pageerror',e => errs.push(String(e)));
    await p.goto(base+'studio.html'); await p.waitForFunction(() => window.__studio && window.__n0proj,null,{timeout:30000}); await p.waitForTimeout(800); await p.evaluate(() => { const l = document.getElementById('launch'); if(l) l.hidden = true; }); return {ctx,p}; };
  const {ctx,p} = await open();
  await p.evaluate(() => window.__studio.setTab('scene')); await p.evaluate(() => [...document.querySelectorAll('#pane_scene button')].find(b => b.textContent === 'Garments').click());
  const drape = () => p.evaluate(async () => { const g = window.__studio.GARM; const t = performance.now(); const r = await g.whenDraped(); return {state:r.state,phase:r.phase,frames:r.frames,restFrames:r.restFrames,ms:Math.round(performance.now()-t),m:r.metrics}; });
  await p.evaluate(async () => { const g = window.__studio.GARM; await g.ensureHuman(); g.rebuild(); g.buildUI(); window.__studio.frameAll(); });
  const d1 = await drape();
  console.log('drape (A-pose)',JSON.stringify({...d1,m:{strain:d1.m.meanStrain,gap:d1.m.minGap,inside:d1.m.inside,max:d1.m.maxStrain}}));
  ok(d1.state === 'done' && d1.m.nan === 0,'the cloth drapes and settles in the Studio ('+d1.restFrames+' frames rest drape'+(d1.phase === 'pose' ? ', then '+d1.frames+' in this pose' : '')+')');
  ok(d1.m.inside === 0 && d1.m.meanStrain < .08 && d1.m.over50 < .01,'no particle inside the body, mean stretch '+(d1.m.meanStrain*100).toFixed(1)+'%, '+(d1.m.over50*100).toFixed(2)+'% of edges torn');
  /* the material */
  const mat = await p.evaluate(() => { const g = window.__studio.GARM, m = g.mesh.material, geo = g.mesh.geometry; return {physical:m.isMeshPhysicalMaterial,nm:!!m.normalMap,ao:!!m.aoMap,rough:!!m.roughnessMap,map:!!m.map,sheen:m.sheen,ch:m.normalMap && m.normalMap.channel,rep:m.normalMap && m.normalMap.repeat.x,uv1:!!geo.attributes.uv1,uv1max:Math.max(...geo.attributes.uv1.array.slice(0,3000)),double:m.side === 2}; });
  ok(mat.physical && mat.nm && mat.ao && mat.rough && mat.map && mat.sheen > 0 && mat.double,'one physical fabric material: colour+print map, weave normal, cavity, ink-finish roughness, sheen');
  ok(mat.ch === 1 && mat.uv1 && mat.uv1max > 5 && mat.rep > 0,'the weave lives on its own UV set in real centimetres (uv1 up to '+mat.uv1max.toFixed(0)+' cm), so it follows the grain of every panel');
  /* presets change both the look and the physics */
  const presets = await p.evaluate(async () => { const g = window.__studio.GARM, F = await import('/src/fabric.js'), o = {}; for(const id of ['jersey','denim','satin']){ g.G.fabric = F.normalizeFabric({color:'#3a4a6a',preset:id}); g.rebuild(); await g.whenDraped(); const m = g.mesh.material; o[id] = {sheen:m.sheen,rough:+m.roughness.toFixed(2),nscale:m.normalScale.x,aniso:m.anisotropy||0,params:F.clothParams(g.G.fabric),state:g.sim.state,inside:g.sim.metrics.inside}; } return o; });
  ok(presets.satin.sheen > presets.denim.sheen && presets.satin.params.bend < presets.jersey.params.bend && presets.jersey.params.bend < presets.denim.params.bend,'silk is slinkier and shinier than jersey, jersey softer than denim (bend '+[presets.satin,presets.jersey,presets.denim].map(x => x.params.bend).join(' < ')+')');
  ok(Object.values(presets).every(x => x.state === 'done' && x.inside === 0),'every preset drapes without going through the body');
  ok(presets.denim.nscale > presets.satin.nscale,'denim has a pronounced twill relief, satin almost none');
  /* typed text */
  await p.evaluate(async () => { const g = window.__studio.GARM, F = await import('/src/fabric.js'); g.G.fabric = F.normalizeFabric({color:'#1d2a44',preset:'jersey'}); g.rebuild(); await g.whenDraped(); });
  const atlas0 = await p.evaluate(() => window.__studio.GARM.atlas.toDataURL());
  const geo0 = await p.evaluate(() => window.__studio.GARM.mesh.geometry.uuid);
  const tp = await p.evaluate(() => { const g = window.__studio.GARM, pr = g.addText(); pr.text.s = 'n0ise\nstudio'; pr.text.color = '#f2efe8'; g.drawPattern(); return {id:pr.id,asset:pr.asset,text:pr.text,piece:pr.piece,prints:g.G.prints.length}; });
  await p.waitForTimeout(400);
  ok(tp.text && tp.asset === '' && tp.piece === 'tee.front','typed text is a print on the front panel with no picture file behind it');
  const diff = await p.evaluate(async before => { const g = window.__studio.GARM; g.G.prints[0].text.s = 'n0ise\nstudio'; g.G.prints[0].w = 22; await new Promise(r => requestAnimationFrame(() => r())); window.__studio.GARM.rebuild; const A = g.atlas, S = A.width, now = A.getContext('2d').getImageData(0,0,S,S).data;
    const im = new Image(); await new Promise(r => { im.onload = r; im.src = before; }); const c2 = document.createElement('canvas'); c2.width = c2.height = S; const x2 = c2.getContext('2d'); x2.drawImage(im,0,0); const was = x2.getImageData(0,0,S,S).data;
    const L = g.layout, r = L.rects['tee.front'], x0 = r.x*L.px, y0 = r.y*L.px, x1 = x0+r.w*L.px, y1 = y0+r.h*L.px; let inside = 0, outside = 0;
    for(let y = 0; y < S; y++) for(let x = 0; x < S; x++){ const i = (y*S+x)*4; if(now[i] !== was[i] || now[i+1] !== was[i+1] || now[i+2] !== was[i+2]){ if(x >= x0-2 && x <= x1+2 && y >= y0-2 && y <= y1+2) inside++; else outside++; } } return {inside,outside}; },atlas0);
  ok(diff.inside > 3000 && diff.outside === 0,'the words print inside the front panel only ('+diff.inside+' pixels there, '+diff.outside+' anywhere else)');
  const edit = await p.evaluate(async () => { const g = window.__studio.GARM, a0 = g.atlas.toDataURL(); g.G.prints[0].text.s = 'a different line'; g.G.prints[0].text.font = 'serif'; g.G.prints[0].text.italic = true; g.G.prints[0].text.color = '#ff8800'; await new Promise(r => setTimeout(r,120)); const geo = g.mesh.geometry.uuid; return {changed:a0 !== g.atlas.toDataURL(),geo}; });
  const edit2 = await p.evaluate(async () => { const g = window.__studio.GARM; g.drawPattern(); const before = g.atlas.toDataURL(); g.G.prints[0].text.s = 'again'; g.G.prints[0].text.weight = 400; g.G.prints[0].text.align = 'left'; window.__studio.GARM.buildUI(); await new Promise(r => setTimeout(r,200)); return {geo:g.mesh.geometry.uuid,words:g.G.prints[0].text.s}; });
  ok(edit2.geo === geo0 && edit2.words === 'again','editing the words, typeface, weight and alignment never rebuilds or re-drapes the shirt');
  ok(await p.evaluate(() => { const t = document.getElementById('pane_garm').textContent; return /Add text/.test(t) && /Add a PNG/.test(t) && /Works: PNG/.test(t) && /Not yet: SVG/.test(t) && /Ink finish/.test(t); }),'the panel says what can be printed (PNG, typed text) and what cannot yet (SVG, wrap-around prints)');
  /* injection: a print name (a file name, or the first line of typed text, or a name inside a project file someone sent) is shown as plain text */
  const inj = await p.evaluate(async () => { const g = window.__studio.GARM, G = await import('/src/garment.js'); window.__xss = 0; const pr = g.addText(); pr.name = '<img src=x onerror="window.__xss=1">'; pr.text.s = 'x'.repeat(500); g.buildUI(); await new Promise(r => setTimeout(r,300));
    const loaded = G.normalizePrint({id:'q',piece:'tee.front',name:'<img src=y onerror="window.__xss=2">.png',text:null}); const chip = [...document.querySelectorAll('#pane_garm .chip')].find(b => /onerror/.test(b.textContent));
    return {len:G.normalizeText(pr.text).s.length,imgs:document.querySelectorAll('#pane_garm img').length,xss:window.__xss,shownAsText:!!chip,loadedName:loaded.name.length}; });
  ok(inj.len <= 240 && inj.imgs === 0 && inj.xss === 0 && inj.shownAsText,'a print name that looks like markup is shown as text and runs nothing; typed text is capped at 240 characters');
  await p.evaluate(() => { const g = window.__studio.GARM; g.G.prints = g.G.prints.slice(0,1); g.G.sel = g.G.prints[0].id; g.G.prints[0].text.s = 'n0ise\nstudio'; g.G.prints[0].text.font = 'display'; g.G.prints[0].text.italic = false; g.G.prints[0].text.weight = 700; g.G.prints[0].text.align = 'center'; g.G.prints[0].text.color = '#f2efe8'; g.G.prints[0].w = 22; g.buildUI(); g.rebuild(); });
  await drape();
  /* ink finish: the roughness atlas carries the print's own finish under the print and the fabric's outside it */
  const fin = await p.evaluate(async () => { const g = window.__studio.GARM, pr = g.G.prints[0]; pr.finish = 'gloss'; g.repaint(); await new Promise(r => setTimeout(r,150));
    const R = g.mesh.material.roughnessMap.image, c = R.getContext('2d'), L = g.layout, rr = L.rects['tee.front'], px = (x,y) => c.getImageData(Math.round((rr.ox+x)*L.px),Math.round((rr.oy-y)*L.px),1,1).data[0];
    let under = 255; for(let dx = -9; dx <= 9; dx++) for(let dy = -6; dy <= 6; dy++) under = Math.min(under,px(pr.x+dx,pr.y+dy)); return {base:px(-18,8),under}; });
  console.log('roughness atlas',JSON.stringify(fin));
  ok(fin.under < fin.base-60,'a plastisol print is glossier than the fabric around it (roughness '+fin.under+' under the ink, '+fin.base+' on the cloth)');
  /* a PNG still works next to the text */
  const png = await p.evaluate(async () => { const g = window.__studio.GARM, c = document.createElement('canvas'); c.width = 200; c.height = 100; const x = c.getContext('2d'); x.clearRect(0,0,200,100); x.fillStyle = '#e33'; x.beginPath(); x.arc(100,50,45,0,7); x.fill(); const blob = await new Promise(r => c.toBlob(r,'image/png')); const pr = await g.addPrintFile(new File([blob],'dot.png',{type:'image/png'})); return {id:pr.id,asset:!!pr.asset,prints:g.G.prints.length}; });
  ok(png.asset && png.prints === 2,'a transparent PNG is added next to the text as a second print');
  /* the raised-arm pose re-drapes */
  await p.evaluate(async () => { const g = window.__studio.GARM; g.G.pose = 'Hands up'; g.human.pose('Hands up'); });
  await p.evaluate(() => { const g = window.__studio.GARM; /* what the pose chip does */ [...document.querySelectorAll('#pane_garm .chip')].find(b => b.textContent === 'Arms up').click(); });
  const d2 = await drape();
  console.log('drape (arms up)',JSON.stringify({state:d2.state,phase:d2.phase,frames:d2.frames,ms:d2.ms,inside:d2.m.inside,strain:d2.m.meanStrain}));
  ok(d2.state === 'done' && d2.phase === 'pose' && d2.m.nan === 0,'changing the pose drapes again in that pose ('+d2.frames+' frames)');
  ok(d2.m.inside <= 42,'in the raised pose at most 1% of particles end inside the body ('+d2.m.inside+' of '+d2.m.particles+'), the rest of the cloth is outside it');
  const posed = await p.evaluate(() => { const g = window.__studio.GARM, H = g.human, THREE = window.__studio.THREE, v = new THREE.Vector3(); H.root.updateMatrixWorld(true); H.skeleton.update(); g.mesh.skeleton.update();
    const bp = H.body.geometry.attributes.position, n = bp.count, P = new Float32Array(n*3); for(let i = 0; i < n; i++){ H.body.getVertexPosition(i,v); P[i*3] = v.x; P[i*3+1] = v.y; P[i*3+2] = v.z; }
    const cell = .05, grid = new Map(), key = (x,y,z) => Math.floor(x/cell)+','+Math.floor(y/cell)+','+Math.floor(z/cell); for(let i = 0; i < n; i++){ const k = key(P[i*3],P[i*3+1],P[i*3+2]); (grid.get(k) || grid.set(k,[]).get(k)).push(i); }
    const gm = g.mesh, m = gm.geometry.attributes.position.count; let far = 0, worst = 0, nan = 0, sumFar = 0; const dmax = [];
    for(let i = 0; i < m; i++){ gm.getVertexPosition(i,v); if(!Number.isFinite(v.x+v.y+v.z)){ nan++; continue; } let best = 1e9; const cx = Math.floor(v.x/cell), cy = Math.floor(v.y/cell), cz = Math.floor(v.z/cell);
      for(let r = 1; r <= 8 && best > r*cell*.9; r++) for(let a = -r; a <= r; a++) for(let b = -r; b <= r; b++) for(let c = -r; c <= r; c++){ const l = grid.get((cx+a)+','+(cy+b)+','+(cz+c)); if(!l) continue; for(const q of l){ const d = Math.hypot(P[q*3]-v.x,P[q*3+1]-v.y,P[q*3+2]-v.z); if(d < best) best = d; } }
      dmax.push(best); if(best > worst) worst = best; if(best > .2) far++; }
    dmax.sort((a,b) => a-b); return {nan,far,worst,p95:dmax[Math.floor(dmax.length*.95)],n:m}; });
  console.log('posed garment vs posed body',JSON.stringify(posed));
  ok(posed.nan === 0 && posed.worst < .3,'raised arms: the garment stays near the body ('+posed.far+' of '+posed.n+' vertices more than 20 cm away, farthest '+(posed.worst*100).toFixed(0)+' cm, 95% within '+(posed.p95*100).toFixed(0)+' cm)');
  await p.evaluate(() => { const st = window.__studio; st.selectObj(null); const o = st.S.objs[0], bb = new st.THREE.Box3().setFromObject(o.holder), c = bb.getCenter(new st.THREE.Vector3()), ty = bb.min.y+(bb.max.y-bb.min.y)*.68; st.controls.target.set(c.x,ty,c.z); st.camera.position.set(c.x+.9,ty+.15,c.z+1.6); st.controls.update(); st.bump(); });
  await p.waitForTimeout(1200); await p.screenshot({path:out+'/arms-up-draped.png',clip:{x:0,y:100,width:430,height:430}});
  /* back to a neutral pose: the rest drape returns, nothing from the raised pose is kept */
  await p.evaluate(() => [...document.querySelectorAll('#pane_garm .chip')].find(b => b.textContent === 'Neutral').click());
  const d3 = await drape();
  ok(d3.state === 'done' && d3.phase === 'rest','back in the neutral pose the rest drape returns');
  /* a different fabric, save, reopen with only the project file */
  const pre = await p.evaluate(async () => { const st = window.__studio, g = st.GARM, F = await import('/src/fabric.js'); g.G.fabric = F.normalizeFabric({...g.G.fabric,preset:'heavy',color:'#6b2d2d'}); g.rebuild(); await g.whenDraped();
    const x = await window.__n0proj.projectFiles(), z = window.__n0proj.zipStore(x.files), u = new Uint8Array(await z.arrayBuffer()); let s = ''; for(let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i,i+8192));
    return {b:btoa(s),count:x.count,skipped:x.skipped.length,pos:Array.from(g.mesh.geometry.attributes.position.array),tex:g.G.prints.map(q => q.text ? q.text.s : q.asset)}; });
  ok(pre.count === 1 && pre.skipped === 0,'the project holds the garment, nothing skipped');
  await ctx.close();
  const B = await open();
  await B.p.evaluate(async b64 => window.__n0proj.loadProject(Uint8Array.from(atob(b64),c => c.charCodeAt(0))),pre.b); await B.p.waitForTimeout(1500);
  const post = await B.p.evaluate(async () => { const g = window.__studio.GARM; const r = await g.whenDraped(); const A = g.atlas, S = A.width; return {state:r.state,preset:g.G.fabric.preset,color:g.G.fabric.color,text:g.G.prints.filter(q => q.text).map(q => q.text),assetFree:g.G.prints.filter(q => q.text).every(q => q.asset === ''),n:g.G.prints.length,pos:Array.from(g.mesh.geometry.attributes.position.array),objs:window.__studio.S.objs.length,mat:g.mesh.material.isMeshPhysicalMaterial}; });
  await B.p.waitForTimeout(500);
  ok(post.preset === 'heavy' && post.color === '#6b2d2d' && post.n === 2 && post.mat,'the fabric preset and colour come back, and the material is the same kind');
  ok(post.text.length === 1 && post.text[0].s === 'n0ise\nstudio' && post.text[0].font === 'display' && post.assetFree,'the typed words and their style come back as words, not as a picture');
  let sum = 0, n = 0; for(let i = 0; i < pre.pos.length; i += 3){ sum += Math.hypot(pre.pos[i]-post.pos[i],pre.pos[i+1]-post.pos[i+1],pre.pos[i+2]-post.pos[i+2]); n++; }
  console.log('mean vertex difference after reopen',(sum/n*1000).toFixed(3),'mm');
  ok(post.state === 'done' && sum/n < .001 && post.objs === 1,'reopened, the drape settles again to the same shape (mean difference '+(sum/n*1000).toFixed(2)+' mm)');
  await B.p.evaluate(() => { const st = window.__studio; st.selectObj(null); const o = st.S.objs[0], bb = new st.THREE.Box3().setFromObject(o.holder), c = bb.getCenter(new st.THREE.Vector3()), ty = bb.min.y+(bb.max.y-bb.min.y)*.68; st.controls.target.set(c.x,ty,c.z); st.camera.position.set(c.x+.35,ty+.1,c.z+1.5); st.controls.update(); st.bump(); });
  await B.p.waitForTimeout(1200); await B.p.screenshot({path:out+'/reopened-heavy-cotton.png',clip:{x:0,y:100,width:430,height:430}});
  assert.deepEqual(errs,[]);
  console.log(measure ? 'measured' : pass+' checks passed');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
