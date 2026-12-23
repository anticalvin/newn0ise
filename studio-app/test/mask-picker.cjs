'use strict';
// Start node studio-app/test/serve.cjs 8799; set STUDIO_URL and CHROME as needed.
const assert = require('node:assert/strict'), fs = require('node:fs/promises'), path = require('node:path');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = process.env.STUDIO_URL || 'http://127.0.0.1:8799/studio-app.html';
const paint = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const fileName = 'mask-study.n0studio.json';
const layer = (id,type,props={}) => ({id,type,name:id,visible:true,opacity:100,blend:'source-over',x:0,y:0,scale:100,rotation:0,...props});
async function fixture(){
 const src='data:image/jpeg;base64,'+(await fs.readFile(path.join(__dirname,'../starter/poster-photo.jpg'))).toString('base64');
 return {format:'n0ise-studio',version:2,name:'Mask study',ratio:'custom',size:[256,256],layers:[
  layer('photo','image',{name:'Original photo',src,width:256,height:256}),
  layer('circle','shape',{name:'Circle stencil',visible:false,shape:'ellipse',width:128,height:128,fill:'#fff000',stroke:'#fff000',strokeWidth:0}),
  layer('backlink','shape',{name:'Linked stencil',visible:false,shape:'rectangle',width:120,height:120,fill:'#ffffff',stroke:'#ffffff',strokeWidth:0,mask:{kind:'layer',ref:'photo',channel:'alpha',invert:false}}),
  layer('background','background',{name:'Backdrop',fill:'#0a0b0c'})]};
}
async function load(p,buffer,tap) {
 await p.goto(url); await p.waitForFunction(()=>!!window.n0iseStudio,{},{timeout:30000}); await p.locator('#launchUpload').waitFor();
 // Set the actual native file input; the headless file chooser itself can
 // time out under shared Chromium load after a previous download.
 await p.locator('#launchFile').setInputFiles({name:fileName,mimeType:'application/json',buffer});
 await p.locator('#launcher').waitFor({state:'hidden'}); await paint(p);
}
const project = p => p.evaluate(()=>JSON.parse(JSON.stringify(n0iseMotion.doc)));
const mask = p => p.evaluate(()=>n0iseStudio.layer('photo').mask);
async function sample(p){
 return p.locator('#preview').evaluate(c=>{
  const g=c.getContext('2d'), px=(x,y)=>[...g.getImageData(Math.round(c.width*x),Math.round(c.height*y),1,1).data];
  return [px(.03,.03),px(.5,.5),px(.95,.95)];
 });
}
async function run(b,options,label,base){
 const ctx=await b.newContext({...options,acceptDownloads:true}); const p= await ctx.newPage(); p.setDefaultTimeout(12000);
 const errors=[]; p.on('pageerror',e=>errors.push(e.message));
 const tap=e=>options.hasTouch?e.tap():e.click();
 try{
  await load(p,Buffer.from(JSON.stringify(base)),tap);
  const before = await sample(p);
  // Real phone and desktop menu entry; no direct command invocation.
  await tap(p.locator('#menu'));
  await tap(p.getByRole('button',{name:'Tools: search all commands…',exact:true}));
  await p.getByLabel('Search tools',{exact:true}).fill('mask a layer');
  await tap(p.getByRole('button',{name:/^Mask a layer/}));
  const dest=p.getByLabel('Layer to mask'), kind=p.getByLabel('Mask type');
  await dest.selectOption('photo'); await kind.selectOption('layer');
  const source=p.getByLabel('Mask source');
  const labels=await source.locator('option').allTextContents();
  assert.ok(labels.some(x=>x.includes('Circle stencil'))); assert.ok(!labels.some(x=>/Original photo|Linked stencil|Backdrop/.test(x)),labels);
  assert.equal(await p.getByLabel('Left (px)').count(),0);
  assert.ok(await p.getByRole('button',{name:'Apply mask',exact:true}).isDisabled());
  await source.selectOption('circle'); await tap(p.getByRole('button',{name:'Apply mask',exact:true})); await paint(p);
  assert.deepEqual(await mask(p),{kind:'layer',invert:false,ref:'circle',channel:'alpha'});
  const after=await sample(p);
  assert.deepEqual(after[0],[10,11,12,255]); assert.deepEqual(after[2],[10,11,12,255]); assert.deepEqual(after[1],before[1]);
  assert.notDeepEqual(before[0],after[0]); assert.equal((await project(p)).layers.find(l=>l.id==='photo').src,base.layers[0].src);
  await tap(p.locator('#undo')); await paint(p); assert.equal(await mask(p),undefined); assert.deepEqual(await sample(p),before);
  await tap(p.locator('#redo')); await paint(p); assert.deepEqual(await sample(p),after);
  // Reopen real downloaded editable file in another browser profile.
  await tap(p.locator('#export')); const event=p.waitForEvent('download'); await tap(p.getByRole('button',{name:'Save editable project',exact:true}));
  const dl=await event, bytes=await fs.readFile(await dl.path());
  const file=JSON.parse(bytes), savedMask=await mask(p); assert.deepEqual(file.layers.find(l=>l.id==='photo').mask,savedMask);
  assert.equal(file.layers.find(l=>l.id==='photo').src,base.layers[0].src); assert.equal(file.layers.find(l=>l.id==='circle').visible,false);
  await ctx.close(); // do not keep both full renderer profiles resident under shared load
  const fresh=await b.newContext(options); try{
   const q=await fresh.newPage(); q.on('pageerror',e=>errors.push(e.message)); await load(q,bytes,tap);
   assert.deepEqual(await mask(q),savedMask); assert.deepEqual(await sample(q),after);
   if(options.hasTouch) await tap(q.locator('[data-mobile=left]'));
   await tap(q.locator('[data-action="photo:select"]'));
   if(options.hasTouch) await tap(q.locator('[data-mobile=right]'));
   const effects=q.locator('#sEffects .sect-head'); if(await effects.getAttribute('aria-expanded')!=='true') await tap(effects);
   await tap(q.locator('#ctxEffects').getByRole('button',{name:'None',exact:true}));
   assert.equal(await mask(q),undefined);
   await tap(q.locator('#ctxEffects').getByRole('button',{name:'From layer',exact:true}));
   const dlg=q.locator('#modal'); assert.equal(await dlg.getByRole('button',{name:/Circle stencil/}).count(),1);
   await tap(dlg.getByRole('button',{name:'Cancel',exact:true})); assert.equal(await mask(q),undefined,'cancel does not add a mask');
   await tap(q.locator('#ctxEffects').getByRole('button',{name:'From layer',exact:true}));
   await tap(dlg.getByRole('button',{name:/Circle stencil/})); await paint(q);
   assert.deepEqual(await mask(q),savedMask);

  } finally {await fresh.close();}
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({label,options:labels,before,after,downloadBytes:bytes.length,reopened:true,undo:true}));
 } finally {await ctx.close();}
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']});try {const base=await fixture(); await run(b,{viewport:{width:1280,height:800}},'desktop',base);await run(b,{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1},'touch',base);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
