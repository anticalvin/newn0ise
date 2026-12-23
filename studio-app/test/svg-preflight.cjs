'use strict';
// node studio-app/test/serve.cjs 8799; CHROME=/... node studio-app/test/svg-preflight.cjs
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'), fs=require('node:fs/promises'), path=require('node:path'), assert=require('node:assert/strict');
const url=process.env.STUDIO_URL||'http://127.0.0.1:8799/studio-app.html';
const layer=(id,type,props={})=>({id,type,name:id,visible:true,opacity:100,blend:'source-over',x:0,y:0,scale:100,rotation:0,...props});
async function run(b,options,label){
 const ctx=await b.newContext({...options,acceptDownloads:true}),p=await ctx.newPage(); p.setDefaultTimeout(30000);
 const tap=loc=>options.hasTouch?loc.tap():loc.click(), errors=[], downloads=[]; p.on('pageerror',e=>errors.push(e.message));p.on('download',d=>downloads.push(d));
 const src='data:image/jpeg;base64,'+(await fs.readFile(path.join(__dirname,'../starter/poster-photo.jpg'))).toString('base64');
 const fixture={format:'n0ise-studio',version:2,name:'Preflight photo',ratio:'custom',size:[192,192],layers:[layer('ink','shape',{name:'Readable mark',shape:'rectangle',width:50,height:60,fill:'#ffffff',stroke:'#ffffff',strokeWidth:0}),layer('photo','image',{name:'Original photo',src,width:192,height:192})]};
 const open=async(d,first=false)=>{await p.locator(first?'#launchFile':'#openFile').setInputFiles({name:'study.n0studio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(d))}); await p.waitForFunction(name=>n0iseMotion.doc.name===name,d.name);};
 const begin=async()=>{await tap(p.locator('#export')); await tap(p.getByRole('button',{name:'Download SVG',exact:true}));};
 const read=async(button)=>{const event=p.waitForEvent('download');await tap(p.getByRole('button',{name:button,exact:true}));return fs.readFile(await (await event).path(),'utf8');};
 const count=(s,tag)=>[...s.matchAll(new RegExp('<'+tag+'(?:\\s|>)','g'))].length;
 try {
  await p.goto(url); await p.waitForFunction(()=>!!window.n0iseStudio); await open(fixture,true); await p.locator('#launcher').waitFor({state:'hidden'});
  await begin(); assert.equal(await p.locator('#modaltitle').textContent(),'SVG includes embedded images'); assert.deepEqual(await p.locator('.svg-preflight-list li').allTextContents(),['Original photo']); assert.equal(downloads.length,0);
  await tap(p.locator('#modalcancel')); assert.equal(downloads.length,0,'cancel produces no file');
  await begin(); const mixed=await read('Download mixed SVG'); assert.equal(count(mixed,'image'),1); assert.equal(count(mixed,'rect'),1);assert.equal(downloads.length,1);
  const mask={kind:'layer',ref:'ink',channel:'alpha',invert:false};
  await open({...fixture,name:'Linked mask',layers:[{...fixture.layers[0],visible:false},{...fixture.layers[1],mask}]});
  await begin(); assert.equal(await p.locator('#modaltitle').textContent(),'SVG will be flattened'); assert.deepEqual(await p.locator('.svg-preflight-list li').allTextContents(),['Original photo — mask from another layer']); assert.equal(downloads.length,1);
  const flat=await read('Download flattened SVG'); assert.equal(count(flat,'image'),1); assert.equal(count(flat,'rect'),0); assert.equal(downloads.length,2);
  assert.deepEqual(await p.evaluate(()=>n0iseStudio.layer('photo').mask),mask); assert.deepEqual(errors,[]);
  console.log(label+': cancel = 0 files; named mixed photo: 1 rect + 1 image; named mask flatten reason: 1 image, editable project unchanged.');
 }finally{await ctx.close();}
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']}); try{await run(b,{viewport:{width:1280,height:800}},'desktop');await run(b,{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1},'touch');}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
