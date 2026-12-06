'use strict';
/* SDF objects in the 3D page: add one (button and scene API), see it as a real mesh, edit it from the panel with a live preview,
   undo, save, reopen in a fresh profile, and run the three example generators. Phone viewport.
   Run: node studio-app/test/serve.cjs 8791 &  then  PLAYWRIGHT_MODULE=/path/to/playwright node studio-app/test/sdf-studio.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE || 'http://127.0.0.1:8791/', out = process.env.OUT || require('node:os').tmpdir()+'/sdf-studio';
require('node:fs').mkdirSync(out,{recursive:true});
let pass = 0, last = 'start'; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); last = m; pass++; };
setTimeout(() => { console.error('FAIL: hung after "'+last+'"'); process.exit(2); }, +process.env.WATCHDOG || 240000).unref();
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  {const nc = browser.newContext.bind(browser), cdn = require('./cdn-cache.cjs'); browser.newContext = async o => { const c = await nc(o); await cdn.install(c); return c; };}
  const errs = [];
  const open = async () => { const ctx = await browser.newContext({viewport:{width:430,height:900},hasTouch:true,isMobile:true}), p = await ctx.newPage(); p.on('pageerror',e => errs.push(String(e)));
    await p.goto(base+'studio.html'); await p.waitForFunction(() => window.__studio && window.__n0proj && window.__sdfo,null,{timeout:30000}); await p.waitForTimeout(1200); await p.evaluate(() => { const l = document.getElementById('launch'); if(l) l.hidden = true; }); return {ctx,p}; };
  const {ctx,p} = await open();
  const verts = () => p.evaluate(() => { let n = 0; window.__studio.S.objs.forEach(o => o.holder.traverse(m => { if(m.isMesh && m.geometry.attributes.position) n += m.geometry.attributes.position.count; })); return n; });
  /* the button adds a starter shape */
  await p.evaluate(() => window.__sdfo.make()); await p.waitForFunction(() => window.__studio.S.objs.length === 1,null,{timeout:15000}); await p.waitForTimeout(500);
  const v0 = await verts(); ok(v0 > 1000,'the starter shape is a real mesh ('+v0+' vertices)');
  const kind = await p.evaluate(() => { const o = window.__studio.S.objs[0]; return {isSdf:window.__sdfo.isSdf(o),name:o.name}; }); ok(kind.isSdf,'it is an SDF object ("'+kind.name+'")');
  /* the scene API: describe, get, set */
  const d = await p.evaluate(() => window.__studio.api.run({cmd:'sdf',op:'describe'})); ok(d.ops.includes('set') && !!d.node,'sdf describe lists the node format');
  const r1 = await p.evaluate(() => window.__studio.api.run({cmd:'sdf',op:'get',id:window.__studio.S.objs[0].id})); ok(r1.sdf.tree.t === 'union','sdf get returns the recipe');
  /* set: a hole through it, still one object */
  const r2 = await p.evaluate(async () => { const o = window.__studio.S.objs[0], cur = window.__sdfo.recipeOf(o); const tree = {t:'subtract',k:0.02,children:[cur.tree,{t:'cylinder',r:0.15,h:3,pos:[0,0.5,0],rot:[90,0,0]}]}; return window.__studio.api.run({cmd:'sdf',op:'set',id:o.id,tree}); });
  await p.waitForTimeout(400); const v1 = await verts(); ok(v1 !== v0 && v1 > 1000,'set bakes a new mesh in place ('+v0+' to '+v1+' vertices)');
  ok(await p.evaluate(() => window.__studio.S.objs.length) === 1,'the same object was kept (no second one)');
  /* the panel: preview canvas, node list, an edit that bakes after settling */
  await p.evaluate(() => { const st = window.__studio; st.selectObj(st.S.objs[0].id); }); await p.waitForTimeout(600);
  await p.evaluate(() => { const sh = document.querySelector('.sheet'); }); 
  const panel = await p.evaluate(() => { const c = document.querySelector('canvas.sdfprev'); const rows = [...document.querySelectorAll('.olist button')].filter(b => /Sphere|Box|Subtract|Union|Cylinder/.test(b.textContent)); return {canvas:!!c,w:c&&c.clientWidth,rows:rows.length,note:c&&c.nextSibling&&c.nextSibling.textContent}; });
  ok(panel.canvas && panel.w > 100,'the live preview canvas is in the inspector');
  ok(panel.rows >= 3,'the node list shows the parts ('+panel.rows+' rows)');
  ok(panel.note === '' || /WebGL 2/.test(panel.note),'the preview compiled (or says why it cannot): "'+panel.note+'"');
  const dark = await p.evaluate(() => { const c = document.querySelector('canvas.sdfprev'); const t = document.createElement('canvas'); t.width = 40; t.height = 40; const x = t.getContext('2d'); x.drawImage(c,0,0,40,40); const px = x.getImageData(0,0,40,40).data; let lit = 0; for(let i = 0; i < px.length; i += 4) if(px[i] + px[i+1] + px[i+2] > 60) lit++; return lit; });
  console.log('preview lit pixels', dark);
  await p.screenshot({path:out+'/panel.png'});
  /* edit through the panel: select the first sphere row and change its Radius slider */
  const before = await p.evaluate(() => window.__studio.S.objs[0].meta.form.recipe.data);
  await p.evaluate(() => { const b = [...document.querySelectorAll('.olist button')].find(x => /^Sphere/.test(x.textContent)); b.click(); });
  await p.waitForTimeout(200);
  await p.evaluate(() => { const lab = [...document.querySelectorAll('label')].find(l => l.textContent.trim() === 'Radius'); const i = document.getElementById(lab.getAttribute('for')); i.value = '0.8'; i.dispatchEvent(new Event('input',{bubbles:true})); });
  await p.waitForTimeout(1500);
  const after = await p.evaluate(() => window.__studio.S.objs[0].meta.form.recipe.data); ok(after !== before,'moving a slider re-bakes the recipe after it settles');
  const v2 = await verts(); ok(v2 !== v1,'and the mesh changed ('+v1+' to '+v2+')');
  /* undo goes back */
  await p.evaluate(() => window.__studio.undo3()); await p.waitForTimeout(1200);
  const back = await p.evaluate(() => window.__studio.S.objs[0].meta.form.recipe.data); ok(back === before,'undo restores the previous recipe');
  /* save, reopen in a fresh profile */
  last = 'redo'; await p.evaluate(() => window.__studio.redo3 && window.__studio.redo3()); await p.waitForTimeout(800); last = 'after redo';
  const want = await p.evaluate(() => window.__studio.S.objs[0].meta.form.recipe.data);
  const zip = await p.evaluate(async () => { const x = await window.__n0proj.projectFiles(), z = window.__n0proj.zipStore(x.files), u = new Uint8Array(await z.arrayBuffer()); let s = ''; for(let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i,i+8192)); return btoa(s); });
  last = 'zip made'; const B = await open(); last = 'second page open';
  await B.p.evaluate(async b64 => window.__n0proj.loadProject(Uint8Array.from(atob(b64),c => c.charCodeAt(0))),zip); await B.p.waitForTimeout(2000);
  last = 'loaded'; const re = await B.p.evaluate(() => { const o = window.__studio.S.objs[0]; return o && {sdf:window.__sdfo.isSdf(o),data:o.meta.form.recipe.data,verts:(() => { let n = 0; o.holder.traverse(m => { if(m.isMesh) n += m.geometry.attributes.position.count; }); return n; })()}; });
  ok(re && re.sdf,'the SDF shape is back after reopening'); ok(re.data === want,'with the same recipe'); ok(re.verts > 1000,'and rebuilt as a mesh ('+re.verts+' vertices)');
  await B.p.screenshot({path:out+'/reopened.png'});
  /* the three example generators open as objects */
  for (const f of ['sdf-creature','sdf-helmet','sdf-liquid-logo']) {
    const res = await B.p.evaluate(async f => { const r = await fetch('forms/'+f+'.n0form'), j = await r.json(); const n0 = window.__studio.S.objs.length; await window.__studio.importFormFile(null,j,'local'); return window.__studio.S.objs.length - n0; },f);
    ok(res === 1,'example '+f+' adds one object');
  }
  await B.p.waitForTimeout(800); await B.p.screenshot({path:out+'/examples.png'});
  /* SDF boolean on ordinary meshes: a smooth blend of two spheres, and a shape with a gap still works */
  const nb = await B.p.evaluate(async () => { const api = window.__studio.api; await api.run({cmd:'clear'}); await api.run({cmd:'add',type:'sphere',name:'A',dims:[1,1,1],pos:[-0.3,0,0]}); await api.run({cmd:'add',type:'sphere',name:'B',dims:[1,1,1],pos:[0.3,0,0]});
    const r = await api.run({cmd:'boolean',op:'union',a:'A',b:'B',method:'sdf',k:0.25}); await new Promise(r => setTimeout(r,500)); const o = window.__studio.objById(r.id); let v = 0; o.holder.traverse(m => { if(m.isMesh) v += m.geometry.attributes.position.count; }); return {id:r.id,name:r.name,v}; });
  ok(nb.v > 500 && /Blend/.test(nb.name),'the smooth SDF union of two spheres is one new mesh ('+nb.v+' vertices)');
  const gap = await B.p.evaluate(async () => { const api = window.__studio.api; await api.run({cmd:'clear'}); await api.run({cmd:'add',type:'plane',name:'P',dims:[1.2,0.02,1.2],pos:[0,0.5,0]}); await api.run({cmd:'add',type:'sphere',name:'S',dims:[0.8,0.8,0.8],pos:[0,0.5,0]});
    try { const r = await api.run({cmd:'boolean',op:'union',a:'P',b:'S',method:'auto'}); await new Promise(r => setTimeout(r,500)); return {ok:true,name:r.name}; } catch(e) { return {ok:false,msg:String(e.message)}; } });
  ok(gap.ok,'a flat open plane and a sphere still combine (auto falls back to the smooth method): '+JSON.stringify(gap));
  ok(errs.length === 0,'no page errors'+(errs.length ? ': '+errs.join(' | ') : ''));
  console.log('\n'+pass+' checks passed; screenshots in '+out); await browser.close();
})().catch(e => { console.error('FAIL',e.message); process.exit(1); });
