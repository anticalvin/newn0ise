'use strict';
// Browser regression: Run the existing n0ise local serve script on a test port or pass CHARACTER_URL.
// CHROME and PLAYWRIGHT_MODULE may point to a locally installed Chromium / Playwright.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const {existsSync}=require('node:fs');
const {resolve,sep}=require('node:path');
const path=require('node:path');
const url=process.env.CHARACTER_URL||'http://127.0.0.1:8791/character.html';
const three=resolve(process.env.CHARACTER_THREE_ROOT||path.join(__dirname,'..','node_modules','three'));
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const c=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 try{
  await c.addInitScript(()=>{localStorage.setItem('n0.figtier','Low');localStorage.removeItem('n0.human');localStorage.setItem('n0.figtab','0');});
  await c.route('https://cdn.jsdelivr.net/npm/three@*/**',r=>{
   const u=new URL(r.request().url()),part=u.pathname.replace(/^\/npm\/three@[^/]+\//,'');
   const f=resolve(three,part);return f.startsWith(three+sep)&&existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.continue();
  });
  const p=await c.newPage();p.setDefaultTimeout(120000);
  p.on('pageerror',e=>console.error('pageerror',e.message));
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__hum&&document.body.dataset.fstate==='ready',{},{timeout:150000});
  const expectPreset=async(index,base)=>{
    const v=await p.evaluate(()=>__hum.measure.version);
    await p.locator('#fpre').click({force:true});
    await p.waitForFunction(({v,index,base})=>__hum.measure.version>v&&__hum.S.base===base&&Number(document.getElementById('fpre').dataset.i)===index&&__hum.S.pose==='Normal'&&!__motion.active&&!__motion.busy,{v,index,base});
    const pose=await p.evaluate(()=>({id:__hum.S.ident,b:__hum.S.base,pose:__hum.S.pose,motion:__motion.active}));
    console.log('preset',index,pose);
  };
  // Explicit active performance must not follow a new character.
  await p.evaluate(()=>__motion.play('Dance'));
  // Use known animation from current source if the selected name is not available.
  await p.evaluate(()=>{if(!__motion.active)__motion.play(__motion.names[0]);if(!__motion.active)throw Error('No performance active');});
  for(const [i,base] of [[1,'female'],[2,'male'],[3,'male'],[4,'male'],[5,'male'],[6,'female']])await expectPreset(i,base);
  // Still allows a full intentional named pose and a custom saved look.
  const check=await p.evaluate(async()=>{
    let h=__hum,m=__motion;const prev=structuredClone(h.S);
    const intended=structuredClone(prev);intended.pose='Flex';intended.living=false;
    await __setState(intended);
    if(h.S.pose!=='Flex'||m.active)throw Error('Intentional saved pose was lost');
    h.pose('Normal');m.snap();h.S.living=false;
    h.setBase('male');await h.apply();
    m.begin(1/60);m.end(1/60);
    const displayed=h.bones.map(b=>b.quaternion.clone());
    // Re-solving the saved pose on the revised body must reproduce the displayed pose exactly.
    h.pose('Normal');let max=0;h.bones.forEach((b,i)=>max=Math.max(max,b.quaternion.angleTo(displayed[i])));
    await __setState(prev);
    return {maxAngle:max,restored:h.S.pose,base:h.S.base};
  });
  console.log(check);assert.ok(check.maxAngle<1e-5,'body refit has correct local joint rotations');assert.equal(check.restored,'Normal');
  process.stdout.write('Character pose/animation tests passed\n');
 } finally {await c.close();await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
