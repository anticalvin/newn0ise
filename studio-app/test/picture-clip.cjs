'use strict';
/* Real Studio: Option-click boundary, mobile equivalent, nondestructive
   existing mask, actual PNG + selection-only export pixels, undo, reopen. */
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
const url=process.env.STUDIO_URL || 'http://127.0.0.1:8818/studio-app.html';
const paint=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const sample=(p,selectionOnly=false)=>p.evaluate(async selectionOnly=>{
  const i=new Image(), pic=selectionOnly ? await n0iseStudio.picture({what:'selection'}) : null;
  i.src=pic ? URL.createObjectURL(pic.blob) : await n0iseStudio.png(); await i.decode();
  const c=document.createElement('canvas'); c.width=i.width;c.height=i.height;
  const g=c.getContext('2d');g.drawImage(i,0,0); if(pic) URL.revokeObjectURL(i.src);
  return [[10,10],[130,100],[70,100],[130,150]].map(([x,y])=>[...g.getImageData(x,y,1,1).data]);
},selectionOnly);
async function run(browser,mobile) {
  const ctx=await browser.newContext(mobile?{...devices['iPhone 13']}:{viewport:{width:1440,height:900}});
  const p=await ctx.newPage();p.setDefaultTimeout(20000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);await p.locator('#launcher').waitFor();await p.locator('#launchCreate').click();await p.locator('#launcher').waitFor({state:'hidden'});
  const fixture=await p.evaluate(()=>{
    const D=StudioDocument, p=D.create('square');p.ratio='custom';p.size=[200,200];
    const c=document.createElement('canvas');c.width=c.height=200;
    const g=c.getContext('2d');g.fillStyle='#ff0000';g.fillRect(0,0,200,200);
    const photo=D.layer('image',{id:'photo',name:'Photo',src:c.toDataURL(),width:200,height:200,mask:{kind:'rect',x:100,y:0,w:100,h:200,feather:0,invert:false}});
    const shape=D.layer('shape',{id:'base',name:'Ellipse',shape:'ellipse',width:120,height:100,fill:'#0000ff',strokeWidth:0});
    p.layers=[photo,shape];return p;
  });
  await p.evaluate(f=>n0iseStudio.open(f),fixture);await paint(p);
  assert.deepEqual(await sample(p),[[0,0,0,0],[255,0,0,255],[0,0,255,255],[255,0,0,255]]);
  if(mobile) await p.locator('.mobilebar [data-mobile=left]').click();
  await p.locator('[data-layer-id=photo] [data-action="photo:select"]').click();
  const seam=p.locator('[data-action="photo:picture-clip"]');await seam.waitFor();
  await seam.click(mobile?{}:{modifiers:['Alt']});await paint(p);
  assert.equal(await p.evaluate(()=>n0iseStudio.layer('photo').pictureClip),'base');
  assert.equal(await p.locator('[data-layer-id=photo]').getAttribute('data-clip'),'ok');
  assert.ok(await p.locator('[data-layer-id=photo] .picture-clip-arrow').count());
  const clipped=[[0,0,0,0],[255,0,0,255],[0,0,255,255],[0,0,0,0]]; assert.deepEqual(await sample(p),clipped);
  assert.deepEqual(await sample(p,true),[[0,0,0,0],[255,0,0,255],[0,0,0,0],[0,0,0,0]],'selection export uses but does not paint its base');
  if(mobile) await p.locator('.mobilebar [data-mobile=left]').click().catch(()=>{});
  // Programmatic project retrieval is the same JSON used for saved layout.
  const saved=await p.evaluate(()=>n0iseStudio.project()); assert.equal(saved.layers[0].mask.kind,'rect');
  await p.evaluate(f=>n0iseStudio.open(f),saved);await paint(p);assert.deepEqual(await sample(p),clipped);
  // Release through boundary, then one undo restores the clip and pixels.
  if(mobile && !await p.locator('[data-layer-id=photo]').isVisible()) await p.locator('.mobilebar [data-mobile=left]').click();
  await p.locator('[data-layer-id=photo] [data-action="photo:select"]').click();
  await p.locator('[data-action="photo:picture-clip"]').click();await paint(p);
  assert.equal(await p.evaluate(()=>n0iseStudio.layer('photo').pictureClip),undefined);
  await p.locator('#undo').click();await paint(p);assert.deepEqual(await sample(p),clipped);
  // Hidden source closes the mask; undo faithfully restores it.
  await p.locator('[data-layer-id=base] [data-action="base:visibility"]').click();await paint(p);
  assert.deepEqual(await sample(p),Array(4).fill([0,0,0,0]));
  await p.locator('#undo').click();await paint(p);assert.deepEqual(await sample(p),clipped);
  assert.deepEqual(errors,[],'no page errors');console.log('PASS',mobile?'phone touch emulation':'desktop Option-click'); await ctx.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME || undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{await run(b,false);await run(b,true);}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
