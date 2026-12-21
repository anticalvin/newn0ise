'use strict';
/* Run studio-app/test/serve.cjs and npm ci first. CHARACTER_URL, CHROME and PLAYWRIGHT_MODULE are optional.
   The chromium touch profile is not a physical iPhone test. */
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {readFile,mkdir}=require('node:fs/promises');
const {existsSync}=require('node:fs');
const {join,resolve,sep}=require('node:path');
const assert=require('node:assert/strict');
const url=process.env.CHARACTER_URL||'http://127.0.0.1:8791/character.html';
const out=process.env.CHARACTER_ARTIFACTS;
const three=resolve(process.env.CHARACTER_THREE_ROOT||join(__dirname,'..','node_modules','three'));
const cdn='/npm/three@0.187.0/';
async function test(b,label,width,height,touch){
 const c=await b.newContext({...touch?devices['iPhone 13']:{},viewport:{width,height},deviceScaleFactor:1,serviceWorkers:'block'});
 try{
  if(existsSync(three))await c.route('https://cdn.jsdelivr.net'+cdn+'**',r=>{
   const file=resolve(three,new URL(r.request().url()).pathname.slice(cdn.length));
   return file.startsWith(three+sep)&&existsSync(file)?r.fulfill({path:file,contentType:'text/javascript'}):r.continue();
  });
  const p=await c.newPage();p.setDefaultTimeout(22000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const named=(n,s=p)=>s.getByRole('button',{name:n,exact:true});
  const press=b=>touch?b.tap():b.click();
  await p.goto(url,{waitUntil:'domcontentloaded'});
  await p.locator('body[data-fstate=ready]').waitFor({state:'attached',timeout:45000});
  const group=p.getByRole('group',{name:'Save or export character'});
  const edit=p.getByRole('group',{name:'Edit actions'});
  const actions=['Save look','Export .glb','Open in 3D'];
  for(const name of actions){
   const ok=await named(name,group).evaluate(el=>{const r=el.getBoundingClientRect();return r.y>=0&&r.bottom<=innerHeight+1&&r.x>=0&&r.right<=innerWidth+1&&r.width>=44&&r.height>=44&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});
   assert.ok(ok,`${label}: ${name} is reachable without horizontal scroll`);
  }
  for(const name of ['Test motion','Preset','Random','Reset'])assert.ok(await named(name,edit).isVisible());
  await press(p.locator('#ftabs').getByText('Pose',{exact:true}));
  const still=named('Still',p.locator('#fp'));await press(still);
  const download=async name=>{
   const waiting=p.waitForEvent('download',{timeout:40000});await press(named(name,group));const f=await waiting;
   return {bytes:await readFile(await f.path()),name:f.suggestedFilename()};
  };
  const look=await download('Save look');assert.match(look.name,/\.n0human\.json$/);assert.equal(JSON.parse(look.bytes).living,false,'the changed pose preference is saved');
  const glb=await download('Export .glb');assert.match(glb.name,/\.glb$/i);
  assert.equal(glb.bytes.toString('utf8',0,4),'glTF');assert.equal(glb.bytes.readUInt32LE(4),2);assert.equal(glb.bytes.readUInt32LE(8),glb.bytes.length);
  assert.ok(glb.bytes.length>1024);assert.equal(glb.bytes.readUInt32LE(16),0x4e4f534a);
  const model=JSON.parse(glb.bytes.toString('utf8',20,20+glb.bytes.readUInt32LE(12)));
  assert.ok(model.meshes?.length>0&&model.skins?.some(s=>s.joints?.length>0),'download includes editable meshes and a skinned character rig');
  assert.equal(await still.getAttribute('aria-pressed'),'true','export leaves the editor on the same pose choice');
  assert.deepEqual(errors,[]);
  if(out)await p.screenshot({path:join(out,label+'.png'),timeout:20000});
  console.log(`PASS ${label} ${width}×${height}: visible character actions, edited look JSON, meshes and joints in actual GLB (${glb.bytes.length} bytes)`);
 }finally{await c.close();}
}
(async()=>{
 if(out)await mkdir(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{for(const scenario of [['portrait',390,844,true],['landscape',844,390,true],['desktop',1280,800,false]])await test(b,...scenario);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
