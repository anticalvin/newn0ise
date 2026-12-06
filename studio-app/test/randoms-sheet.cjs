'use strict';
/* Random-character contact sheet: N seeded random characters, full body and a mid zoom-out head and shoulders, Studio light. Headless software GL, not a device.
   Run: node studio-app/test/serve.cjs 8861 &  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8861/ OUT=/tmp/rand N=8 MODE=strands node studio-app/test/randoms-sheet.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), fs = require('node:fs');
const base = process.env.BASE || 'http://127.0.0.1:8861/', out = process.env.OUT || require('node:os').tmpdir()+'/rand', N = +process.env.N || 8, label = process.env.LABEL || 'cur', seed0 = +process.env.SEED || 101;
fs.mkdirSync(out,{recursive:true});
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await browser.newContext({viewport:{width:640,height:900}})).newPage(), errs = []; p.setDefaultTimeout(240000);
  p.on('pageerror',e => errs.push(String(e))); await p.addInitScript(m => localStorage.setItem('n0.hairmode',m),process.env.MODE || 'strands');
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum && window.__cam && window.__randState,null,{timeout:90000}); await p.waitForTimeout(3000);
  await p.evaluate(() => { for (const id of ['panel','top']) { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; } });
  for (let i = 0; i < N; i++) {
    await p.evaluate(async seed => { const S = window.__randState(seed); S.pose = 'A-pose'; S.head = {style:'none',color:'#111'}; S.glasses = {style:'none',color:'#111'}; await window.__setState(S); },seed0+i);
    await p.waitForTimeout(2500);
    if ((process.env.MODE||'strands') === 'strands') await p.waitForFunction(() => window.__strands.stats.ms > 0,null,{timeout:240000}).catch(()=>{});
    for (const [nm,dist,yo] of [['body',5.2,.85],['bust',2.0,1.45],['head',1.1,1.6],['pelvis',1.6,.9],['hair',2.6,1.55]]) {
      await p.evaluate(([dist,yo]) => { const T = window.__r.camera.position.constructor; window.__cam.snapCam(new T(0,yo,0),dist,new T(0,.05,1)); },[dist,yo]); await p.waitForTimeout(1800);
      await p.evaluate(() => window.__r.renderer.render(window.__r.scene,window.__r.camera)); await p.screenshot({path:`${out}/${label}-${String(i).padStart(2,'0')}-${nm}.png`});
    }
  }
  console.log('errors:',errs.length,errs.slice(0,2).join(' | ')); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
