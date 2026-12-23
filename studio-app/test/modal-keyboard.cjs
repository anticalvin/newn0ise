'use strict';
// Native keyboard regression: run with serve.cjs 8799, STUDIO_URL and CHROME.
// Only synthetic editable artwork. No network, media permissions or downloads.
const assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const url=process.env.STUDIO_URL||'http://127.0.0.1:8799/studio-app.html';
const layer=(id,type,props={})=>({id,name:id,type,visible:true,opacity:100,blend:'source-over',x:0,y:0,scale:100,rotation:0,...props});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']});
 try {
  const p=await b.newPage({viewport:{width:1280,height:800}}), errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);await p.waitForFunction(()=>!!window.n0iseMotion);await p.locator('#launcher').waitFor();
  await p.locator('#launchFile').setInputFiles({name:'modal-keys.n0studio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'n0ise-studio',version:2,name:'Modal keys',ratio:'custom',size:[192,192],duration:4,layers:[layer('art','shape',{shape:'ellipse',width:92,height:92,fill:'#ffffff',stroke:'#ffffff',strokeWidth:0}),layer('caption','text',{text:'Caption',fontSize:20,fill:'#ffffff'})]}))});
  await p.locator('#launcher').waitFor({state:'hidden'});await p.locator('[data-action="art:select"]').click();
  await p.locator('.nst-toggle').click();await p.evaluate(()=>n0iseMotionUI.seek(1));
  const state=()=>p.evaluate(()=>({doc:JSON.stringify(n0iseMotion.doc),selection:[...n0iseMotion.selection],timeline:n0iseMotionUI.open}));
  const before=await state();
  // Mask command uses the generic modal while Timeline has capture-phase shortcuts.
  await p.locator('#menu').click();await p.getByRole('button',{name:'Tools: search all commands…',exact:true}).click();
  await p.getByLabel('Search tools',{exact:true}).fill('mask a layer');await p.getByRole('button',{name:/^Mask a layer/}).click();
  await p.getByRole('button',{name:'Apply mask',exact:true}).focus();
  for(const key of ['s','ArrowLeft','ArrowRight','Home','Shift+T','Delete'])await p.keyboard.press(key);
  assert.deepEqual(await state(),before,'workspace shortcuts cannot split, seek, toggle or delete behind Mask');
  await p.keyboard.press('Escape');await p.locator('#modal').waitFor({state:'hidden'});assert.deepEqual(await state(),before);
  // The independent animation editor must also block ordinary canvas shortcuts.
  await p.locator('[data-nst="animate"]').click();const close=p.getByRole('button',{name:'Close animation editor',exact:true});await close.focus();
  for(const key of ['Delete','Backspace','ArrowUp','Control+j'])await p.keyboard.press(key);
  assert.deepEqual(await state(),before,'workspace shortcuts cannot delete, nudge or duplicate behind Animate');
  await p.keyboard.press('Escape');await close.waitFor({state:'hidden'});assert.deepEqual(await state(),before);
  // Ordinary keyboard editing still works after closing the modal.
  await p.locator('#stagebody').focus();await p.keyboard.press('Delete');
  assert.equal(await p.evaluate(()=>n0iseMotion.doc.layers.some(l=>l.id==='art')),false);
  await p.locator('#undo').click();assert.equal(await p.evaluate(()=>n0iseMotion.doc.layers.some(l=>l.id==='art')),true);
  assert.deepEqual(errors,[]);console.log('Modal shortcuts stayed inside Mask and Animate; Escape canceled unchanged; Delete/Undo worked after close.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
