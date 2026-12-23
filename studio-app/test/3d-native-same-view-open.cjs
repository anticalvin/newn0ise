'use strict';
// Actual same-browser reopen of native project bytes while display-only Normal
// or Depth is active. The restored material must live on the original mesh.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const BASE=process.env.BASE||'http://127.0.0.1:8791/';
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
   const ctx=await br.newContext({viewport:{width:1280,height:900},acceptDownloads:true});
   await require('./cdn-cache.cjs').install(ctx);
   if(process.env.N0_LOCAL_THREE){
     const root=path.resolve(process.env.N0_LOCAL_THREE);
     await ctx.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//,r=>{
       const m=/\/three@([^/]+)\/(.+)$/.exec(new URL(r.request().url()).pathname);
       if(!m||require(path.join(root,'package.json')).version!==m[1])return r.abort();
       const f=path.resolve(root,m[2]);if(!f.startsWith(root+'/')||!fs.existsSync(f))return r.abort();
       return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f)});
     });
   }
   const p=await ctx.newPage();await p.goto(BASE+'3d.html',{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.__studio?.MS,null,{timeout:90000});
   const expected=await p.evaluate(async()=>{
     const st=__studio,c=st.addPrimitive('Cylinder');c.root.userData._mat.color.set('#9535dc');
     const g=st.addPrimitive('Cube');st.MS.setPbr(g,{tr:.9,rou:.18,th:1.2,col:'#78bcd8'});
     const cv=document.createElement('canvas');cv.width=cv.height=8;cv.getContext('2d').fillStyle='#999';cv.getContext('2d').fillRect(0,0,8,8);
     st.MS.applyLab(g,{slot:'rou',rep:3,name:'Rough source'},cv);
     const snapshot=()=>st.S.objs.map(o=>{const m=o.root.userData._mat;return {name:o.name,color:m.color.getHex(),tr:m.transmission||0,rough:m.roughness,map:m.roughnessMap?.repeat.toArray()||null};});
     window.materialSnapshot=snapshot;
     const before=snapshot();await st.api.run({cmd:'view',mode:'normal'});return before;
   });
   const dl=p.waitForEvent('download',{timeout:120000});await p.evaluate(()=>__studio.saveProject());const bytes=fs.readFileSync(await (await dl).path());
   for(const from of ['normal','depth']){
     const actual=await p.evaluate(async({b64,from})=>{
       const st=__studio;await st.api.run({cmd:'view',mode:from});
       const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
       const result=await st.loadProject(bytes);return {result,savedView:st.S.view,snapshot:window.materialSnapshot()};
     },{b64:bytes.toString('base64'),from});
     assert.equal(actual.result.count,2);assert.deepEqual(actual.result.notLoaded,[]);assert.equal(actual.savedView,'normal');
     assert.deepEqual(actual.snapshot,expected,from+' reopen must reconstruct canonical material incl Lab roughness and glass');
   }
   console.log('PASS same-profile Native ZIP',bytes.length,'bytes: open from Normal and Depth keeps both objects, color, transmission and Lab roughness tile');
   await ctx.close();
 }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
