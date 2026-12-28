'use strict';
// Run against a checkout with exact committed Character assets (or a verified
// subset supplied via N0_STOCK_ASSETS). A local isolated Chromium only.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const poseStudy=process.env.N0_STOCK_MODE==='pose',native=process.env.N0_STOCK_MODE==='native'||poseStudy;
const root=path.resolve(__dirname,'..'),assets=path.resolve(process.env.N0_STOCK_ASSETS||path.join(root,'assets/human')),out=path.resolve(process.env.N0_STOCK_EVIDENCE||path.join(os.tmpdir(),'n0-stock-'+Date.now()));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'n0-stock-bundle-')),bundle=path.join(temp,'probe.js');
const types={'.js':'text/javascript','.json':'application/json','.bin':'application/octet-stream','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'};
const misses=new Set(),served=new Set();
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;if(pathname==='/'){res.writeHead(200,{'content-type':'text/html'});res.end('<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#29343a}canvas{display:block}</style><script type="module" src="/probe.js"></script>');return;}
  let file;if(pathname==='/probe.js')file=bundle;else if(pathname.startsWith('/assets/human/')){file=path.resolve(assets,decodeURIComponent(pathname.slice('/assets/human/'.length)));if(!file.startsWith(assets+path.sep))file=null;else served.add(path.relative(assets,file));}
  if(!file||!fs.existsSync(file)||!fs.statSync(file).isFile()){misses.add(pathname);res.writeHead(404);res.end();return;}res.writeHead(200,{'content-type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
(async()=>{
 const {build}=await import('esbuild');await build({entryPoints:[path.join(root,'tools/neutral-stock-grip-entry.mjs')],outfile:bundle,bundle:true,format:'esm',platform:'browser',logLevel:'warning'});
 fs.mkdirSync(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const results=[];
 try{
  for(const name of ['Sienna','Jules']){
   const c=await browser.newContext({viewport:{width:960,height:800}}),errors=[],logs=[],network=[];
   await c.route('**/*',r=>{if(new URL(r.request().url()).origin===base)r.continue();else{network.push(r.request().url());r.abort();}});
   const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push(m.text().slice(0,2000));});
   try{
    await p.goto(base,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__stockNeutral,null,{timeout:30000});
    console.log('building',name);const report=await p.evaluate(({name,native,poseStudy})=>window.__stockNeutral.prepare(name,{native,poseStudy}),{name,native,poseStudy});console.log('built',name,report.bones,report.stature_m,report.grip.parts.map(x=>x.name));
    report.renders=[];
    for(const kind of poseStudy?['stock','native-front','native-right','native-back','native-macro','native-bounded-front','native-bounded-right','native-bounded-back','native-bounded-macro','pose-origin-front','pose-origin-right','pose-origin-back','pose-origin-macro','pose-bounded-front','pose-bounded-right','pose-bounded-back','pose-bounded-macro','motion','motion','native-motion','native-motion']:native?['stock','hero','front','right','back','macro','native-hero','native-front','native-right','native-back','native-macro','native-adjusted-hero','native-adjusted-right','native-bounded-hero','native-bounded-front','native-bounded-right','native-bounded-back','motion','motion','native-motion','native-motion']:['stock','hero','front','right','back','adjusted-hero','adjusted-front','adjusted-right','adjusted-back','motion','motion','motion','motion']){
      if(kind.startsWith('native-adjusted-')&&!report.native.placement.chosen)continue;
      if(kind.startsWith('native-bounded-')&&!report.native.boundedOffset.chosen)continue;
      if(kind.startsWith('pose-origin-')&&!report.ordinaryPose.scenarios.origin?.chosen)continue;
      if(kind.startsWith('pose-bounded-')&&!report.ordinaryPose.scenarios.bounded?.chosen)continue;
      const t=kind.endsWith('motion')?(native?[0,1800]:[0,350,700,1800])[report.renders.filter(r=>r.kind===kind).length]:700;
      const r=await p.evaluate(({kind,t})=>window.__stockNeutral.render(kind,t),{kind,t});assert.ok(r.triangles>0&&r.calls>0,kind+' blank draw');
      const file=name.toLowerCase()+'-'+kind+(kind.endsWith('motion')?'-'+t:'')+'.png',png=await p.locator('canvas').screenshot({path:path.join(out,file)});
      report.renders.push({kind,time_ms:t,file,sha256:crypto.createHash('sha256').update(png).digest('hex'),...r});
    }
    report.startEndIdentical=report.renders.find(r=>r.kind==='motion'&&r.time_ms===0).sha256===report.renders.find(r=>r.kind==='motion'&&r.time_ms===1800).sha256;
    report.nativeStartEndIdentical=native?report.renders.find(r=>r.kind==='native-motion'&&r.time_ms===0).sha256===report.renders.find(r=>r.kind==='native-motion'&&r.time_ms===1800).sha256:null;
    report.browser={errors,logs,externalRequests:network,storage:[await p.evaluate(()=>localStorage.length),await p.evaluate(()=>sessionStorage.length)]};
    results.push(report);fs.writeFileSync(path.join(out,name.toLowerCase()+'-report.json'),JSON.stringify(report,null,2));
    if(poseStudy)console.log('ordinary pose',name,JSON.stringify(Object.fromEntries(Object.entries(report.ordinaryPose.scenarios).map(([k,v])=>[k,{eligible:v.eligible,chosen:v.chosen?.authoring,front:v.chosen?.measure.frontTotal,inside:v.chosen?.measure.caseInteriorTotal,support:v.chosen?.support,marker:v.chosen?.marker.maximumAbsoluteDifference_m}]))));
    if(native)console.log('bounded',name,report.native.boundedOffset.evaluated,report.native.boundedOffset.eligibleCount,report.native.boundedOffset.chosen?.offset_m,report.native.boundedOffset.chosen?.caseInteriorTotal);
    if(native)console.log('native',name,report.native.nativeWristToKnuckle_m,report.native.shaderPositionProxy.frontTotal,report.native.shaderPositionProxy.caseInteriorTotal,report.native.placement.chosen?.offset_m,report.native.placement.chosen?.caseInteriorTotal,report.native.parts.map(x=>[x.name,x.groups,x.previewSkinShader,x.previewClothShader]));
    console.log('placement',name,report.placement.chosen?.offset_m,report.placement.chosen?.caseInteriorTotal,report.cloneDiagnostics);
    console.log('rendered',name,report.renders.length,'covers',report.grip.existingCovers_m,'front vertices',report.grip.frontTotal,'case interior',report.grip.caseInteriorTotal,'source unchanged',report.sourceUnchanged,'stock validation',report.validation.ok);
   }catch(e){results.push({name,error:e.message,errors,logs,externalRequests:network});console.error(name,e.message);fs.writeFileSync(path.join(out,name.toLowerCase()+'-failed.json'),JSON.stringify(results.at(-1),null,2));}
   finally{await c.close();}
  }
  const invalid=[...misses].filter(x=>x!=='/favicon.ico');const fileHashes=Object.fromEntries([...served].sort().filter(f=>fs.existsSync(path.join(assets,f))).map(f=>{const b=fs.readFileSync(path.join(assets,f));return [f,crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')];}));
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({fixture:'Actual native stock Character build with isolated grip extraction, static handset art, rigid neutral clip; no actual user, saved project or gameplay.',results,misses:invalid,assetBlobs:fileHashes},null,2));
  if(results.some(r=>r.error||!r.validation?.ok||!r.sourceUnchanged||!r.cloneUnchanged||!r.startEndIdentical||!r.realRigCloneInverseBindArraysIndependent||r.browser.errors.length||r.browser.externalRequests.length||r.browser.storage.some(Boolean)||r.grip.frontTotal||(poseStudy&&(!r.ordinaryPose||r.ordinaryPose.candidates!==201||r.ordinaryPose.rejectedMarker>0))||(native&&(!r.nativeStartEndIdentical||!r.native||r.browser.logs.length||r.native.parts.some(x=>!x.shaderAttributes.every(a=>a.sourceExact)||!x.sourceMaterialIndependent||!x.sourceTextureReferencesSharedReadOnly||x.sourceSkinShader!==x.previewSkinShader||x.sourceClothShader!==x.previewClothShader||x.scaleFloat32MaximumError_m>1e-7)))||r.renders.some(v=>!v.sourceUnchanged||!v.cloneUnchanged))||invalid.length)process.exitCode=1;
 }finally{await browser.close();await new Promise(r=>server.close(r));fs.rmSync(temp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
