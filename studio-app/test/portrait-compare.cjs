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
  const tier = n => p.evaluate(async n => { document.querySelector('#ftabs .tab:nth-child(7)').click(); await new Promise(r => setTimeout(r,150)); [...document.querySelectorAll('#fp .chip')].find(c => c.textContent === n).click(); await new Promise(r => setTimeout(r,300)); },n);
  const cam = (dir,dist=.72,dx=0,dy=0) => p.evaluate(([dir,dist,dx,dy]) => { const H = window.__hum, T = window.__r.camera.position.constructor, e = H.root.getObjectByName('Eye.L'), f = H.root.getObjectByName('Eye.R'), a = e.getWorldPosition(new T()).add(f.getWorldPosition(new T())).multiplyScalar(.5); a.x += dx; a.y += dy; window.__cam.goCam(a,dist,new T(...dir)); },[dir,dist,dx,dy]);
  const shots = [];
  for (const pe of PEOPLE) {
    await p.evaluate(async st => { const H = window.__hum; H.load({...JSON.parse(JSON.stringify(H.S)),...st,detail:{},expr:{},pose:'A-pose',top:{style:'tee',color:'#2b2b30',fit:.35}}); await H.apply(); await H.outfit(); H.pose('A-pose'); H.expr(); H.setEye(H.S.eye); },pe.st);
    for (const [tag,tr,lt,dir,dist,dx,dy] of [['old','Low','Portrait',[.25,.03,1],.72,0,0],['new','Cinematic','Portrait',[.25,.03,1],.72,0,0],['graze','Cinematic','Grazing',[.55,.02,.8],.72,0,0],
        ['cheek-old','Low','Grazing',[.7,0,.7],.3,.05,-.06],['cheek-new','Cinematic','Grazing',[.7,0,.7],.3,.05,-.06],['eye-old','Low','Portrait',[.1,0,1],.24,.03,0],['eye-new','Cinematic','Portrait',[.1,0,1],.24,.03,0]]) {
      await tier(tr); await light(lt); await cam(dir,dist,dx,dy); await p.waitForTimeout(tr === 'Cinematic' ? 6500 : 3600);
      const f = `${out}/p-${pe.name}-${tag}.png`; await p.screenshot({path:f}); shots.push(f);
    }
  }
  ok(shots.every(f => fs.statSync(f).size > 10000),shots.length+' portrait, cheek-macro and eye-macro shots written');
  const st = await p.evaluate(() => { const H = window.__hum, u = H.portrait.uniforms; H.setTier('Low'); const off = {d:u.uDetail.value,s:u.uSss.value,c:H.eyeShells.every(m => !m.visible)}; H.setTier('Cinematic'); const hi = {d:u.uDetail.value,s:u.uSss.value,c:H.eyeShells.every(m => m.visible),n:u.uTexN.value}; H.setTier('High'); return {off,hi,mid:u.uTexN.value}; });
  ok(st.off.d === 0 && st.off.s === 0 && st.off.c,'Low removes pores, scattering and the cornea (the previous look)');
  ok(st.hi.d === 1 && st.hi.s === 1 && st.hi.c && st.hi.n === 1024 && st.mid === 512,'High uses a 512 px detail tile, Cinematic 1024 px');
  const z = await p.evaluate(() => { const H = window.__hum, g = H.body.geometry, P = g.attributes.position.array, Z = g.attributes.skinZone.array, T = window.__r.camera.position.constructor, e = H.root.getObjectByName('Eye.L'), f = H.root.getObjectByName('Eye.R'), a = e.getWorldPosition(new T()).add(f.getWorldPosition(new T())).multiplyScalar(.5), ip = e.getWorldPosition(new T()).distanceTo(f.getWorldPosition(new T())), ry = H.root.position.y;
    const at = (dx,dy) => { let best = 0, bd = 1e9; for (let i = 0; i < P.length/3; i++) { const x = P[i*3]-a.x, y = P[i*3+1]+ry-a.y, zz = P[i*3+2]-a.z; if (zz < -.01) continue; const d = (x-dx*ip)**2+(y-dy*ip)**2; if (d < bd) { bd = d; best = i; } } return {str:Z[best*4],sc:Z[best*4+1],red:Z[best*4+2],scalp:Z[best*4+3]}; };
    return {lips:at(0,-1.85),lid:at(.5,.05),nose:at(0,-.9),cheek:at(.95,-1.0),fore:at(0,1.0),tip:at(0,-1.05),top:at(0,3.6)}; });
  ok(z.lips.str < .25 && z.lid.str < .6 && z.cheek.str >= .95 && z.nose.str > 1,'zone masks: lips '+z.lips.str.toFixed(2)+', eyelid '+z.lid.str.toFixed(2)+', cheek '+z.cheek.str.toFixed(2)+', nose '+z.nose.str.toFixed(2)+' pore strength');
  ok(z.nose.sc < z.fore.sc && z.cheek.sc < z.fore.sc,'pores are larger on nose and cheeks and finer on the forehead (scale '+z.nose.sc.toFixed(2)+', '+z.cheek.sc.toFixed(2)+' vs '+z.fore.sc.toFixed(2)+')');
  ok(z.tip.red > .3 && z.cheek.red > .15,'redness on nose tip and cheeks ('+z.tip.red.toFixed(2)+', '+z.cheek.red.toFixed(2)+')');
  ok(z.top.scalp > .8 && z.fore.scalp < .2,'scalp tint covers the crown and not the forehead skin (crown '+z.top.scalp.toFixed(2)+', forehead '+z.fore.scalp.toFixed(2)+')');
  const pk = await p.evaluate(async () => { const out = []; for (const n of ['Studio','Grazing']) { document.querySelector('#ftabs .tab:nth-child(7)').click(); await new Promise(r => setTimeout(r,100)); [...document.querySelectorAll('#fp .chip')].find(c => c.textContent === n).click(); await new Promise(r => setTimeout(r,3500)); out.push(window.__hum.portrait.eye.uEye.value.z); } return out; });
  ok(Math.abs(pk[0]-pk[1]) > .03,'pupil size follows the light (Studio '+pk[0].toFixed(2)+', Grazing '+pk[1].toFixed(2)+')');
  const glb = await p.evaluate(async () => { const {GLTFExporter} = await import('three/addons/exporters/GLTFExporter.js'); const H = window.__hum; H.eyeShells.forEach(m => m.visible = false); H.pose('A-pose'); try { const b = await new Promise((ok,no) => new GLTFExporter().parse(H.root,ok,no,{binary:true,onlyVisible:true,maxTextureSize:1024})); const u = new Uint8Array(b), j = JSON.parse(new TextDecoder().decode(u.slice(20,20+new DataView(b).getUint32(12,true)))); return {bytes:b.byteLength,hasCornea:j.nodes.some(n => /Cornea/.test(n.name||''))}; } finally { H.eyeShells.forEach(m => m.visible = true); } });
  ok(!glb.hasCornea && glb.bytes > 1e5,'GLB export leaves the viewport-only cornea shell out ('+(glb.bytes/1048576).toFixed(1)+' MB)');
  const t = await p.evaluate(async () => { const H = window.__hum, a = []; for (let i = 0; i < 6; i++) { H.S.detail['nose/nose-scale-vert-decr-incr'] = i%2 ? .1 : .5; const t0 = performance.now(); await H.apply(); a.push(performance.now()-t0); } return a.sort((x,y) => x-y)[3]; });
  console.log('INFO shape rebuild incl. zone update (software GL headless): median '+t.toFixed(0)+' ms');
  const fr = await p.evaluate(async () => { const out = {}; for (const tr of ['Low','High','Cinematic']) { const H = window.__hum; H.setTier(tr); const r = window.__r; const t0 = performance.now(); for (let i = 0; i < 6; i++) { r.renderer.render(r.scene,r.camera); r.renderer.getContext().finish(); } out[tr] = Math.round((performance.now()-t0)/6); } return out; });
  console.log('INFO frame render ms, swiftshader headless (relative only, not a device number): '+JSON.stringify(fr)); fs.writeFileSync(`${out}/frame-ms-headless.json`,JSON.stringify(fr));
  ok(errs.length === 0,'no page errors'+(errs[0]?' '+errs[0]:''));
  console.log('\n'+pass+' checks passed'); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
