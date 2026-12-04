'use strict';
/* Baseline capture for the Character Builder x Material Creator programme: the same two characters (fixed seed states) and the same imported model,
   at fixed cameras, so later slices can be compared against them. Headless Chromium with software GL, NOT a real device.
   Run: node studio-app/test/serve.cjs 8831 &  then  PLAYWRIGHT_MODULE=... BASE=http://127.0.0.1:8831/ OUT=docs/face-sculpt/baseline node studio-app/test/face-baseline.cjs */
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE || 'http://127.0.0.1:8831/', out = process.env.OUT || require('node:os').tmpdir()+'/face-baseline';
const fs = require('node:fs'); fs.mkdirSync(out,{recursive:true});
const BODIES = {male:{base:'male',gender:1,stature:171,statureUser:true,age:.5,muscle:.5,weight:.5,prop:.5,hair:{style:'short02',color:'#3b2417'}},
                female:{base:'female',gender:0,stature:162,statureUser:true,age:.45,muscle:.3,weight:.4,prop:.5,hair:{style:'bob01',color:'#7a4a25'}}};
(async () => {
  const browser = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const ctx = await browser.newContext({viewport:{width:430,height:900},deviceScaleFactor:1}), p = await ctx.newPage(); p.setDefaultTimeout(90000);
  await p.goto(base+'character.html'); await p.waitForFunction(() => window.__hum,null,{timeout:90000}); await p.waitForTimeout(2500);
  for (const [n,st] of Object.entries(BODIES)) {
    await p.evaluate(async st => { const H = window.__hum; H.load({...JSON.parse(JSON.stringify(H.S)),...st,detail:{},expr:{},pose:'A-pose'}); await H.apply(); await H.outfit(); H.pose('A-pose'); H.expr(); document.getElementById('panel').dataset.lvl='0'; },st);
    for (const [view,pos] of [['front',[0,.03,1]],['profile',[1,.03,.02]]]) {
      await p.evaluate(([pos]) => { const H=window.__hum,e=H.root.getObjectByName('Eye.L'),f=H.root.getObjectByName('Eye.R'),T=window.__r.camera.position.constructor,a=e.getWorldPosition(new T()),b=f.getWorldPosition(new T()); a.add(b).multiplyScalar(.5); a.y-=.045; window.__cam.goCam(a,.95,new T(...pos)); },[pos]);
      await p.waitForTimeout(2800); await p.screenshot({path:`${out}/char-${n}-${view}.png`});
    }
  }
  await ctx.close();
  /* imported model: the shipped human.glb opened in the 3D page through the editor hand-off */
  const c2 = await browser.newContext({viewport:{width:430,height:900}}), q = await c2.newPage(); q.setDefaultTimeout(90000);
  await q.goto(base+'character.html'); await q.waitForFunction(() => window.__hum,null,{timeout:90000});
  const buf = fs.readFileSync(__dirname+'/../../assets/models/human.glb');
  await q.evaluate(async b => { const u8=Uint8Array.from(atob(b),c=>c.charCodeAt(0)); await new Promise((ok,no)=>{const r=indexedDB.open('n0fig',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>{const t=r.result.transaction('f','readwrite');t.objectStore('f').put(u8.buffer,'glb');t.oncomplete=ok;t.onerror=()=>no(t.error);};r.onerror=()=>no(r.error);}); },buf.toString('base64'));
  await q.goto(base+'studio.html#figure'); await q.waitForTimeout(9000);
  await q.evaluate(() => { const l=document.getElementById('launch'); if(l) l.hidden=true; }); await q.waitForTimeout(800);
  await q.screenshot({path:`${out}/imported-human-glb.png`});
  console.log('wrote',fs.readdirSync(out));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
