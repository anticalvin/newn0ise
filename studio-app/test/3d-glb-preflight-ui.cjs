'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const BASE=process.env.BASE||'http://127.0.0.1:8791/';
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const phone=process.env.PHONE==='1';const ctx=await br.newContext({viewport:phone?{width:390,height:844}:{width:1280,height:900},isMobile:phone,hasTouch:phone,acceptDownloads:true});
  const hit=l=>phone?l.tap({timeout:15000}):l.click({timeout:15000});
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
  await p.waitForFunction(()=>window.__studio?.MS,null,{timeout:60000});
  if(await p.locator('#launchx').isVisible())await hit(p.locator('#launchx'));
  await hit(p.locator('[data-shape="Cylinder"]'));await p.waitForFunction(()=>__studio.S.objs.length===1);
  await p.evaluate(()=>{
    const st=__studio,o=st.S.objs[0];
    const canvas=document.createElement('canvas');canvas.width=canvas.height=8;const g=canvas.getContext('2d');g.fillStyle='#101010';g.fillRect(0,0,8,8);g.fillStyle='#eee';g.fillRect(0,0,4,8);
    st.MS.applyLab(o,{slot:'rou',rep:4,name:'Rough stripes'},canvas);
    let m;o.holder.traverse(n=>{if(n.isMesh&&!m)m=n.material;});
    const t=new st.THREE.CanvasTexture(canvas);t.wrapS=t.wrapT=st.THREE.RepeatWrapping;t.repeat.set(2,2);m.metalnessMap=t;m.metalness=1;m.needsUpdate=true;st.bump();
  });
  if(!await p.locator('#tab_export').isVisible())await hit(p.locator('#quick [data-q="more"]'));
  await hit(p.locator('#tab_export'));
  const button=p.getByRole('button',{name:'Scene → GLB',exact:true});
  let notice='';p.once('dialog',async d=>{notice=d.message();await d.dismiss();});
  let saves=0;p.on('download',()=>saves++);
  await hit(button);assert.match(notice,/Cylinder: tiling \(metal 2 × 2; roughness 4 × 4\)/);
  await p.waitForTimeout(500);assert.equal(saves,0);
  const snapshot=()=>p.evaluate(()=>{const o=__studio.S.objs[0];let m;o.holder.traverse(n=>{if(n.isMesh&&!m)m=n.material;});return {metal:m.metalnessMap.repeat.toArray(),rough:m.roughnessMap.repeat.toArray(),view:__studio.S.view};});
  const before=await snapshot();p.once('dialog',async d=>{assert.match(d.message(),/approximate GLB/);await d.accept();});
  const pending=p.waitForEvent('download',{timeout:120000});await hit(button);const dl=await pending;const bytes=fs.readFileSync(await dl.path());
  const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
  assert.deepEqual(json.materials[0].pbrMetallicRoughness.metallicRoughnessTexture.extensions.KHR_texture_transform.scale,[2,2]);
  await p.waitForFunction(v=>__studio.S.view===v,before.view);assert.deepEqual(await snapshot(),before);
  console.log(phone?'phone':'desktop','PASS UI cancel downloads 0; confirm GLB',bytes.length,'bytes, packed 2×2; scene unchanged');
  await ctx.close();
 }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
