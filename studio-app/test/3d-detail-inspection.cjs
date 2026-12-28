'use strict';
/* Actual desktop/touch Detail controls, ray picking and camera restoration.
   CI must provide working WebGL 2; this test never treats a blank view as success. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const cdn=require('./cdn-cache.cjs');
const BASE=process.env.BASE||'http://127.0.0.1:8791/';
const near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-6);
async function register(ctx){
  await cdn.install(ctx);
  if(process.env.N0_LOCAL_THREE){
    const root=path.resolve(process.env.N0_LOCAL_THREE);
    await ctx.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//,r=>{
      const m=/\/three@([^/]+)\/(.+)$/.exec(new URL(r.request().url()).pathname);
      if(!m||require(path.join(root,'package.json')).version!==m[1])return r.abort();
      const f=path.resolve(root,m[2]);if(!f.startsWith(root+'/')||!fs.existsSync(f))return r.abort();
      return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)});
    });
  }
}
async function snapshot(p){return p.evaluate(()=>{
  const {camera:c,controls:k,S}=window.__studio;
  const o=S.objs.find(o=>o.id===S.sel),g=o?.root?.geometry?.attributes?.position;
  return {p:c.position.toArray(),t:k.target.toArray(),near:c.near,far:c.far,min:k.minDistance,max:k.maxDistance,sel:S.sel,geo:g?Array.from(g.array):[],count:S.objs.length};
});}
async function surfacePixel(p){return p.evaluate(()=>{
  const {camera:c,controls:k}=window.__studio;
  const r=document.querySelector('#gl').getBoundingClientRect(),v=k.target.clone().project(c);
  return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};
});}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    for(const phone of [false,true]){
      const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1320,height:900},isMobile:phone,hasTouch:phone});
      await register(ctx);
      const p=await ctx.newPage(),errors=[];
      p.on('pageerror',e=>errors.push(String(e)));
      await p.goto(BASE+'3d.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__studio&&window.__n3,null,{timeout:30000});
      assert.equal(await p.evaluate(()=>window.__renderer.ok&&window.__renderer.webgl===2),true,'Detail ray test needs WebGL 2');
      const a=loc=>phone?loc.tap({timeout:6000}):loc.click({timeout:6000});
      if(await p.locator('#launchx').isVisible())await a(p.locator('#launchx'));
      await a(p.locator('[data-shape="Cube"]'));
      await p.waitForFunction(()=>!window.__studio.S.needFrame&&!!window.__studio.S.sel);
      // addPrimitive schedules a narrow-canvas auto-fit at 450ms. Let it settle
      // before taking the exact pre-Detail baseline.
      await p.waitForTimeout(650);
      const old=await snapshot(p);
      const detail=p.locator('#bDetail'),open=async()=>{if(phone)await a(p.locator('#bTools'));await a(detail);};
      await open();
      assert.equal(await detail.getAttribute('aria-pressed'),'true');
      const armed=await snapshot(p);
      const cameraFields=({p,t,near,far,min,max})=>({p,t,near,far,min,max});
      const diag=(...states)=>JSON.stringify(states.map(cameraFields));
      assert.ok(near(old.p,armed.p)&&near(old.t,armed.t),'Opening View/arming Detail moved camera: '+diag(old,armed));
      const aim=await surfacePixel(p);
      if(phone)await p.touchscreen.tap(aim.x,aim.y);else await p.mouse.click(aim.x,aim.y);
      await p.waitForFunction(()=>document.querySelector('#bDetail').textContent==='Back view',null,{timeout:6000});
      const detailView=await snapshot(p);
      assert.ok(!near(old.t,detailView.t),'actual surface target differs from object centre');
      assert.ok(Math.hypot(...detailView.p.map((v,i)=>v-detailView.t[i]))<Math.hypot(...old.p.map((v,i)=>v-old.t[i])),'zoomed in');
      assert.equal(detailView.sel,old.sel);assert.deepEqual(detailView.geo,old.geo);assert.equal(detailView.count,old.count);
      await open();const returned=await snapshot(p);
      assert.ok(near(old.p,returned.p)&&near(old.t,returned.t),'Back view exact pre-Detail aim: '+diag(old,armed,detailView,returned));
      for(const key of ['min','max','near','far'])assert.equal(returned[key],old[key],key+' restored '+diag(old,armed,detailView,returned));
      await open();await p.keyboard.press('Escape');assert.equal(await detail.getAttribute('aria-pressed'),'false');
      // Actual tiny-asset framing through the normal Frame selection control.
      await p.evaluate(()=>{const s=window.__studio.S,o=s.objs.find(o=>o.id===s.sel);o.holder.scale.setScalar(.005);o.holder.updateMatrixWorld(true);});
      await p.keyboard.press('f');
      const tiny=await snapshot(p),d=Math.hypot(...tiny.p.map((v,i)=>v-tiny.t[i]));
      assert.ok(d<.1&&tiny.min<d&&tiny.near<d,'millimetre-scale selection frames with usable orbit and near clip');
      assert.deepEqual(errors,[]);console.log('PASS '+(phone?'touch':'desktop')+': detail pick, unchanged geometry, returned pose/limits, escape and millimetre frame');
      await ctx.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
