'use strict';
/* Skin diagnostic at the reference framing (a close frontal face, Studio light): full, microdetail off, and one frame per shader layer (zone masks, scalp tint, pore cavity, normal detail).
   Writes PNGs and a contact sheet; prints nothing it cannot measure. Headless software GL, not a device.
   Run: node studio-app/test/serve.cjs 8831 &  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8831/ OUT=/tmp/skin node studio-app/test/skin-diagnose.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), fs = require('node:fs');
const base = process.env.BASE || 'http://127.0.0.1:8831/', out = process.env.OUT || require('node:os').tmpdir()+'/skin', label = process.env.LABEL || 'cur';
const TONES = {dark:{african:.92,asian:.04,caucasian:.04},medium:{african:.15,asian:.35,caucasian:.5},light:{african:.03,asian:.03,caucasian:.94}};
const PERSON = {base:'male',gender:1,stature:178,statureUser:true,age:.45,muscle:.55,weight:.45,hair:{style:'short02',color:'#120d0a'},eye:'#3a2314'};
const LIGHTS = ['Studio','Grazing'];
fs.mkdirSync(out,{recursive:true});
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await browser.newContext({viewport:{width:760,height:760}})).newPage(), errs = []; p.setDefaultTimeout(180000);
  p.on('pageerror',e => errs.push(String(e))); await p.addInitScript(m => localStorage.setItem('n0.hairmode',m),process.env.MODE || 'cards');
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum && window.__cam,null,{timeout:90000}); await p.waitForTimeout(3000);
  await p.evaluate(() => { for (const id of ['panel','top']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; } });
  const chip = (n,wait) => p.evaluate(async ([n,wait]) => { document.querySelector('#ftabs .tab:nth-child(7)').click(); await new Promise(r => setTimeout(r,150)); [...document.querySelectorAll('#fp .chip')].find(c => c.textContent === n).click(); await new Promise(r => setTimeout(r,wait)); },[n,wait]);
  const cam = dist => p.evaluate(dist => { const H = window.__hum, T = window.__r.camera.position.constructor, e = H.root.getObjectByName('Eye.L'), f = H.root.getObjectByName('Eye.R'), a = e.getWorldPosition(new T()).add(f.getWorldPosition(new T())).multiplyScalar(.5); a.y += .015; window.__cam.snapCam(a,dist,new T(0,.02,1)); },dist);
  const waitStrands = () => process.env.MODE === 'strands' ? p.waitForFunction(() => window.__strands.stats.ms > 0 && window.__strands.stats.brows > 0,null,{timeout:240000}) : null;
  const VARIANTS = (process.env.VARIANTS || 'full,nodetail').split(',');
  const setVar = v => p.evaluate(v => { const U = window.__hum.portrait.uniforms; U.uDetail.value = v === 'nodetail' ? 0 : 1; if (U.uScalp) U.uScalp.value = v === 'noscalp' ? 0 : (window.__scalp0 ?? (window.__scalp0 = U.uScalp.value)); if (v === 'noscalp') U.uDetail.value = 1; },v);
  for (const tone of (process.env.TONES || 'dark').split(',')) {
    await p.evaluate(async ([st,race]) => { const H = window.__hum; H.load({...JSON.parse(JSON.stringify(H.S)),...st,race,detail:{},expr:{},pose:'A-pose',top:{style:'tee',color:'#2b2b30',fit:.35}}); await H.apply(); await H.outfit(); H.pose('A-pose'); H.expr(); H.setEye(H.S.eye); },[PERSON,TONES[tone]]);
    await p.waitForTimeout(2500); await waitStrands();
    for (const lt of LIGHTS) { await chip(lt,1800);
      for (const v of VARIANTS) { await setVar(v); const dd = process.env.BROW ? .2 : lt === 'Grazing' ? .36 : .5; await cam(dd); await p.waitForTimeout(1500); await cam(dd); await p.waitForTimeout(2200); await p.screenshot({path:`${out}/${label}-${tone}-${lt.toLowerCase()}-${v}.png`}); }
      await setVar('full'); }
  }
  console.log('errors:',errs.length,errs.slice(0,2).join(' | ')); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
