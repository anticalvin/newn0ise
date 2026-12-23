// Start: node studio-app/test/serve.cjs 8791. Run with CHROME and PLAYWRIGHT_MODULE if not already on PATH.
'use strict';
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const base=process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html';
const out=process.env.STUDIO_ARTIFACTS;
const delayPaint=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
async function run(browser,options,label) {
 const ctx=await browser.newContext({...options,acceptDownloads:true});
 let page=await ctx.newPage();
 const errors=[]; const watch=p=>p.on('pageerror',e=>errors.push(e.message)); watch(page);
 page.setDefaultTimeout(20000);
 const tap=(el)=>options.hasTouch?el.tap():el.click();
 const num=()=>page.evaluate(()=>window.n0iseStudio.layers.length);
 const open=async(title)=>{
   const rail=page.locator('[data-rail=assets]');
   if(!(await rail.isVisible())) await tap(page.locator('[data-mobile=left]'));
   await tap(rail); await tap(page.locator('#layerlist').getByRole('button',{name:title,exact:true}));
   const dialog=page.getByRole('dialog',{name:'Choose '+title,exact:true}); await dialog.waitFor();
   return dialog;
 };
 const choose=async(title,choice,before)=>{
   const dialog=await open(title); await tap(dialog.locator('[data-asset-choice="'+choice+'"]'));
   await dialog.waitFor({state:'detached'}); await page.waitForFunction(n=>window.n0iseStudio.layers.length===n+1,before);
 };
 try {
  await page.goto(base); await page.locator('#launchCreate').waitFor();
  await page.locator('[data-format=custom]').click(); await page.locator('#launchWidth').fill('512'); await page.locator('#launchHeight').fill('512');
  await tap(page.locator('#launchCreate')); await page.locator('#launcher').waitFor({state:'hidden'});
  const start=await num();
  const first=await open('Generative'); assert.equal(await first.locator('[data-asset-choice]').count(),5);
  if(out) await first.screenshot({path:path.join(out,label+'-generative.png')});
  if(options.hasTouch) await tap(first.getByRole('button',{name:'Close asset choices'}));
  else await page.keyboard.press('Escape');
  assert.equal(await num(),start,'browsing/dismiss must not insert');
  assert.equal(await page.locator('#layerlist .asset-trigger[aria-expanded=true]').count(),0);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.assetCategory),'generative', await page.evaluate(()=>document.activeElement.outerHTML.slice(0,150)));
  const other=await open('3D Objects'); assert.equal(await other.locator('[data-asset-choice]').count(),4);
  if(out) await other.screenshot({path:path.join(out,label+'-objects.png')});
  await tap(other.getByRole('button',{name:'Close asset choices'})); assert.equal(await num(),start);
  for(const [i,[category,id]] of [['Generative','solar'],['Generative','tidal'],['3D Objects','vessel'],['3D Objects','crystal']].entries()) await choose(category,id,start+i);
  const byName=async(p,name)=>p.evaluate(name=>{const api=n0iseStudio;return api.layer(api.layers.find(l=>l.name===name).id);},name);
  let a=await byName(page,'Porcelain vessel'),b=await byName(page,'Cut gemstone');
  assert.equal(a.type,'scene'); assert.notEqual(a.asset.mesh.id,b.asset.mesh.id); assert.ok(a.asset.mesh.triangleCount>1000&&b.asset.mesh.triangleCount>20);
  const g=await byName(page,'Solar ink'),t=await byName(page,'Tidal lines');
  assert.equal(g.type,'procgraph'); assert.equal(t.type,'procgraph'); assert.notDeepEqual(g.graph.nodes.map(n=>[n.type,n.params]),t.graph.nodes.map(n=>[n.type,n.params]));
  if(options.hasTouch && !await page.getByLabel('Camera orbit',{exact:false}).first().isVisible()) await tap(page.locator('[data-mobile=right]'));
  const orbit=page.getByLabel('Camera orbit',{exact:false}).first();
  await orbit.fill('61'); await orbit.press('Enter');
  assert.equal((await byName(page,'Cut gemstone')).asset.camera.azimuth,61);
  if(options.hasTouch) await tap(page.locator('[data-mobile=canvas]'));
  await delayPaint(page);
  await tap(page.locator('#export'));
  const event=page.waitForEvent('download');
  await tap(page.getByRole('button',{name:'Save editable project',exact:true}));
  const file=await event, bytes=await fs.readFile(await file.path());
  assert.equal(JSON.parse(bytes).layers.length,start+4); assert.ok(bytes.length>20000);
  // New browser context has no autosave; only the actual downloaded bytes can supply the edit.
  const fresh=await browser.newContext(options); try{
    const p=await fresh.newPage(); watch(p); await p.goto(base);
    await p.locator('#launcher').waitFor(); const chooserPromise=p.waitForEvent('filechooser');
    await tap(p.locator('#launchUpload')); const chooser=await chooserPromise;
    await chooser.setFiles({name:file.suggestedFilename(),mimeType:'application/json',buffer:bytes});
    await p.locator('#launcher').waitFor({state:'hidden'});
    const aa=await byName(p,'Porcelain vessel'),bb=await byName(p,'Cut gemstone');
    assert.deepEqual(aa.asset.mesh,a.asset.mesh); assert.deepEqual(bb.asset.mesh,b.asset.mesh); assert.equal(bb.asset.camera.azimuth,61);
    assert.deepEqual((await byName(p,'Solar ink')).graph,g.graph); assert.deepEqual((await byName(p,'Tidal lines')).graph,t.graph);
    await delayPaint(p);
    if(out) await p.screenshot({path:path.join(out,label+'-reopen.png')});
  } finally {await fresh.close();}
  assert.deepEqual(errors,[]);
  console.log(label+': 9 choices; dismiss added 0; 2 distinct graphs and 2 meshes reopened from '+bytes.length+' downloaded bytes; edited camera 61°.');
 } finally {await ctx.close();}
}
(async()=>{
 if(out) await fs.mkdir(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME,downloadsPath:process.env.STUDIO_DOWNLOAD_DIR,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try {await run(b,{viewport:{width:1280,height:800}},'desktop');await run(b,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1},'phone');}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
