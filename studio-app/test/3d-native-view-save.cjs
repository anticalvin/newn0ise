'use strict';
// Native serialization should never read display-only clay/wire/normal/depth
// materials. The agent view command uses the same path as the View buttons.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const BASE=process.env.BASE||'http://127.0.0.1:8791/';
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 async function page(){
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
   await p.waitForFunction(()=>window.__studio?.MS,null,{timeout:90000});return {p,ctx};
 }
 try{
   const {p,ctx}=await page();
   const data=await p.evaluate(async()=>{
     const st=__studio;
     const cylinder=st.addPrimitive('Cylinder');cylinder.root.userData._mat.color.set('#9535dc');
     const glass=st.addPrimitive('Cube');st.MS.setPbr(glass,{tr:.9,rou:.18,th:1.2,col:'#78bcd8'});
     const expected=st.S.objs.map(o=>{const m=o.root.userData._mat;return {name:o.name,color:m.color.getHex(),transmission:m.transmission||0};});
     const rows=[];
     for(const mode of ['shaded','clay','wire','normal','depth']){
       await st.api.run({cmd:'view',mode});
       const before={view:st.S.view,sel:st.S.sel,undo:st.UH.u.length,redo:st.UH.r.length};
       const out=await st.projectFiles();const pj=JSON.parse(new TextDecoder().decode(out.files['project.json']));
       rows.push({mode,count:out.count,skipped:out.skipped,items:pj.items.map(it=>({name:it.name,color:it.color,transmission:it.ap?.pb?.tr||0})),unchanged:JSON.stringify(before)===JSON.stringify({view:st.S.view,sel:st.S.sel,undo:st.UH.u.length,redo:st.UH.r.length})});
     }
     await st.api.run({cmd:'view',mode:'normal'});return {rows,expected};
   });
   for(const row of data.rows){assert.equal(row.count,2,row.mode+': both objects should be saved');assert.deepEqual(row.skipped,[]);assert.deepEqual(row.items,data.expected);assert.ok(row.unchanged);}
   const before=await p.evaluate(()=>({view:__studio.S.view,sel:__studio.S.sel,undo:__studio.UH.u.length}));
   const download=p.waitForEvent('download',{timeout:120000});await p.evaluate(()=>__studio.saveProject());
   const bytes=fs.readFileSync(await (await download).path());
   assert.deepEqual(await p.evaluate(()=>({view:__studio.S.view,sel:__studio.S.sel,undo:__studio.UH.u.length})),before);
   await ctx.close();
   const fresh=await page();
   const reopened=await fresh.p.evaluate(async b64=>{
     const st=__studio;const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));
     const r=await st.loadProject(bytes);const mode=st.S.view;await st.api.run({cmd:'view',mode:'shaded'});
     return {mode,r,objects:st.S.objs.map(o=>{const m=o.root.userData._mat;return {name:o.name,color:m.color.getHex(),transmission:m.transmission||0};})};
   },bytes.toString('base64'));
   assert.equal(reopened.mode,'normal');assert.equal(reopened.r.count,2);assert.deepEqual(reopened.r.notLoaded,[]);assert.deepEqual(reopened.objects,data.expected);
   console.log('PASS native ZIP',bytes.length,'bytes: 5 display views preserve original color, transparent material and count; fresh open in saved Normal view retains both objects');
   await fresh.ctx.close();
 }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
