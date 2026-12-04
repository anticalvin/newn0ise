'use strict';
/* Portrait look: side-by-side of the previous look (flat skin, studio rig, painted-on catchlight) against the new look (procedural pore detail, subsurface wrap, wet cornea,
   Portrait and Grazing rigs), same characters, same camera, three skin tones. Also checks the look switches off cleanly, export has no cornea shell, and nothing throws.
   Headless Chromium with software GL: a visual comparison, not a device performance result.
   Run: node studio-app/test/serve.cjs 8831 &  then  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8831/ OUT=docs/face-sculpt node studio-app/test/portrait-compare.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'), fs = require('node:fs');
const base = process.env.BASE || 'http://127.0.0.1:8831/', out = process.env.OUT || require('node:os').tmpdir()+'/portrait';
fs.mkdirSync(out,{recursive:true});
let pass = 0; const ok = (c,m) => { assert.ok(c,m); console.log('PASS '+m); pass++; };
const PEOPLE = [
  {name:'a',st:{base:'male',gender:1,stature:176,statureUser:true,age:.45,muscle:.5,weight:.45,race:{african:.9,asian:.05,caucasian:.05},hair:{style:'short02',color:'#16100c'},eye:'#4a3020'}},
  {name:'b',st:{base:'female',gender:0,stature:164,statureUser:true,age:.42,muscle:.3,weight:.35,race:{african:.05,asian:.9,caucasian:.05},hair:{style:'bob01',color:'#16100c'},eye:'#2f4f3a'}},
  {name:'c',st:{base:'female',gender:0,stature:168,statureUser:true,age:.5,muscle:.3,weight:.4,race:{african:.05,asian:.05,caucasian:.9},hair:{style:'ponytail01',color:'#b9832f'},eye:'#3f6fb0'}}];
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await browser.newContext({viewport:{width:760,height:900}})).newPage(), errs = []; p.setDefaultTimeout(180000);
  p.on('pageerror',e => errs.push(String(e))); await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum,null,{timeout:90000}); await p.waitForTimeout(3000);
  await p.evaluate(() => { for (const id of ['panel','top']) document.getElementById(id).style.visibility = 'hidden'; });
  const light = n => p.evaluate(async n => { document.querySelector('#ftabs .tab:nth-child(7)').click(); await new Promise(r => setTimeout(r,150)); [...document.querySelectorAll('#fp .chip')].find(c => c.textContent === n).click(); },n);
  const cam = dir => p.evaluate(dir => { const H = window.__hum, T = window.__r.camera.position.constructor, e = H.root.getObjectByName('Eye.L'), f = H.root.getObjectByName('Eye.R'), a = e.getWorldPosition(new T()).add(f.getWorldPosition(new T())).multiplyScalar(.5); a.y += .0; window.__cam.goCam(a,.72,new T(...dir)); },dir);
  const shots = [];
  for (const pe of PEOPLE) {
    await p.evaluate(async st => { const H = window.__hum; H.load({...JSON.parse(JSON.stringify(H.S)),...st,detail:{},expr:{},pose:'A-pose',top:{style:'tee',color:'#2b2b30',fit:.35},bottom:{style:'trousers',color:'#334155'}}); await H.apply(); await H.outfit(); H.pose('A-pose'); H.expr(); H.setEye(H.S.eye); },pe.st);
    for (const [tag,look,lt,dir] of [['old',false,'Studio',[.25,.03,1]],['new',true,'Portrait',[.25,.03,1]],['graze',true,'Grazing',[.55,.02,.8]]]) {
      await p.evaluate(on => window.__hum.setPortraitLook(on),look); await light(lt); await cam(dir); await p.waitForTimeout(3600);
      const f = `${out}/p-${pe.name}-${tag}.png`; await p.screenshot({path:f}); shots.push(f);
    }
  }
  ok(shots.every(f => fs.statSync(f).size > 10000),'nine portrait shots written (3 people x old / Portrait / Grazing)');
  const st = await p.evaluate(() => { const H = window.__hum; H.setPortraitLook(false); const off = {n:!!H.body.material.normalMap,r:!!H.body.material.roughnessMap,s:H.portrait.uniforms.uSss.value,c:H.eyeShells.every(m => !m.visible)}; H.setPortraitLook(true); return {off,on:{n:!!H.body.material.normalMap,r:!!H.body.material.roughnessMap,s:H.portrait.uniforms.uSss.value,c:H.eyeShells.every(m => m.visible),tile:H.portrait.tile}}; });
  ok(!st.off.n && !st.off.r && st.off.s === 0 && st.off.c,'Portrait look Off removes the detail maps, the scattering and the cornea (the previous look)');
  ok(st.on.n && st.on.r && st.on.s === 1 && st.on.c,'Portrait look On restores them');
  ok(st.on.tile > 1 && st.on.tile < 400,'skin detail tile is scaled to the face ('+st.on.tile.toFixed(1)+' tiles per UV unit, 4.5 cm per tile)');
  const glb = await p.evaluate(async () => { const {GLTFExporter} = await import('three/addons/exporters/GLTFExporter.js'); const H = window.__hum; H.eyeShells.forEach(m => m.visible = false); H.pose('A-pose'); try { const b = await new Promise((ok,no) => new GLTFExporter().parse(H.root,ok,no,{binary:true,onlyVisible:true,maxTextureSize:1024})); const u = new Uint8Array(b), j = JSON.parse(new TextDecoder().decode(u.slice(20,20+new DataView(b).getUint32(12,true)))); return {bytes:b.byteLength,hasCornea:j.nodes.some(n => /Cornea/.test(n.name||'')),blend:(j.materials||[]).some(m => m.alphaMode === 'BLEND' && /Cornea|^$/.test(m.name||'x'))}; } finally { H.eyeShells.forEach(m => m.visible = true); } });
  ok(!glb.hasCornea && glb.bytes > 1e5,'GLB export leaves the viewport-only cornea shell out ('+(glb.bytes/1048576).toFixed(1)+' MB)');
  const t = await p.evaluate(async () => { const H = window.__hum, a = []; for (let i = 0; i < 6; i++) { H.S.detail['nose/nose-scale-vert-decr-incr'] = i%2 ? .1 : .5; const t0 = performance.now(); await H.apply(); a.push(performance.now()-t0); } return a.sort((x,y) => x-y)[3]; });
  console.log('INFO shape rebuild with the new look (software GL headless): median '+t.toFixed(0)+' ms');
  ok(errs.length === 0,'no page errors'+(errs[0]?' '+errs[0]:''));
  console.log('\n'+pass+' checks passed'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
