'use strict';
/* Run with the existing Studio test server and Playwright, like fundamentals.cjs. */
const {chromium,devices}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const url=process.env.STUDIO_URL||'http://127.0.0.1:8791/studio-app.html';
async function run(page,mobile){
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url);await page.locator('#launcher').waitFor();
  await page.locator('#launchRatio').selectOption('square');await page.locator('#launchCreate').click();
  await page.locator('#launcher').waitFor({state:'hidden'});
  await page.evaluate(async()=>{
    const d=StudioDocument.create('custom',false,[64,64]);
    d.layers=[StudioDocument.layer('shape',{id:'top',name:'Tint',shape:'rectangle',width:64,height:64,fill:'#33cc66',strokeWidth:0}),StudioDocument.layer('background',{id:'base',fill:'#6699cc'})];
    await window.n0iseStudio.open(d);window.n0iseStudio.select(['top']);
  });
  if(mobile){await page.locator('.mobilebar [data-mobile=right]').click();}
  const button=page.locator('.blendbtn');await button.waitFor();await button.click();
  const dialog=page.getByRole('dialog');assert.equal(await dialog.locator('.blendmenu button').count(),28);
  await dialog.getByRole('button',{name:'Color',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.n0iseStudio.layer('top').blend),'color');
  const px=async()=>page.evaluate(async()=>{
    const src=await window.n0iseStudio.png();const im=new Image();im.src=src;await im.decode();
    const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);
    return Array.from(g.getImageData(32,32,1,1).data);
  });
  const color=await px();
  const oracle=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=1;const g=c.getContext('2d');
    g.fillStyle='#6699cc';g.fillRect(0,0,1,1);g.globalCompositeOperation='color';g.fillStyle='#33cc66';g.fillRect(0,0,1,1);
    return Array.from(g.getImageData(0,0,1,1).data);
  });
  assert.ok(color.every((v,i)=>Math.abs(v-oracle[i])<=2),JSON.stringify({color,oracle}));
  await button.click();await dialog.getByRole('button',{name:'Subtract',exact:true}).click();
  const subtract=await px();assert.ok(subtract.every((v,i)=>Math.abs(v-[51,0,102,255][i])<=2),JSON.stringify(subtract));
  await page.locator('#undo').click();assert.equal(await page.evaluate(()=>window.n0iseStudio.layer('top').blend),'color');
  await page.locator('#redo').click();assert.equal(await page.evaluate(()=>window.n0iseStudio.layer('top').blend),'subtract');
  const saved=await page.evaluate(()=>window.n0iseStudio.project());await page.evaluate(d=>window.n0iseStudio.open(d),saved);
  assert.equal(await page.evaluate(()=>window.n0iseStudio.layer('top').blend),'subtract');
  assert.deepEqual(errors,[]);
}
(async()=>{const b=await chromium.launch({headless:true});try{
  const desktop=await b.newPage({viewport:{width:1280,height:900}});await run(desktop,false);await desktop.close();
  const phone=await b.newPage({...devices['iPhone 13']});await run(phone,true);await phone.close();
  console.log('Studio blend modes: desktop and emulated phone OK');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
