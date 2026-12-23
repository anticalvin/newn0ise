'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const BASE=process.env.BASE||'http://127.0.0.1:8791/';
(async()=>{
 const br=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const ctx=await br.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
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
  if(await p.locator('#launchx').isVisible())await p.locator('#launchx').tap();
  await p.locator('[data-shape="Cylinder"]').tap();
  await p.waitForFunction(()=>__studio.S.objs.length===1);
  // Populate actual surface maps from synthetic local inputs, not a mock DOM.
  await p.evaluate(()=>{
    const st=__studio,o=st.S.objs[0],cv=document.createElement('canvas');cv.width=cv.height=16;const g=cv.getContext('2d');g.fillStyle='#ff5050';g.fillRect(0,0,16,16);st.MS.applyLab(o,{slot:'hgt',rep:4,name:'height'},cv);
    let m;o.holder.traverse(n=>{if(n.isMesh&&!m)m=n.material;});
    function texture(color,repeat){const c=document.createElement('canvas');c.width=c.height=16;c.getContext('2d').fillStyle=color;c.getContext('2d').fillRect(0,0,16,16);const t=new st.THREE.CanvasTexture(c);t.repeat.set(repeat,repeat);return t;}
    m.roughnessMap=texture('rgb(255,80,200)',2);m.roughness=.5;
    m.metalnessMap=texture('rgb(10,20,150)',3);m.metalness=.5;
    m.normalMap=texture('rgb(128,128,255)',2);m.needsUpdate=true;
  });
  await p.locator('#quick [data-q="mat"]').tap();
  await p.getByText('Material maps',{exact:true}).tap();
  const data=await p.evaluate(()=>{
    const q=s=>document.querySelector('canvas[aria-label="'+s+' map preview"]').getContext('2d').getImageData(55,55,1,1).data;
    return {rough:[...q('Roughness')],metal:[...q('Metal')],relief:[...q('Relief')],text:document.querySelector('.ms-maps').parentElement.innerText};
  });
  assert.deepEqual(data.rough,[40,40,40,255]);assert.deepEqual(data.metal,[75,75,75,255]);assert.deepEqual(data.relief,[128,128,255,255]);
  assert.match(data.text,/2 × 2/);assert.match(data.text,/3 × 3/);assert.match(data.text,/height \(bump\) input is saved but does not affect shading/);
  console.log('Touch preview PASS: actual green and blue effective values, visible repeat counts, normal precedence disclosed');
 }finally{await br.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
