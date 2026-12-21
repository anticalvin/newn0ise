'use strict';
/* Test with the same serve.cjs / STUDIO_URL / CHROME config as integration.cjs. */
const assert=require('node:assert/strict'), {readFile}=require('node:fs/promises');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const shape=(id,fill)=>({type:'shape',shape:'rectangle',width:48,height:48,id,name:id,fill});
const project={format:'n0ise-studio',version:2,ratio:'custom',size:[160,96],name:'Print and screen',
  activeArtboard:'first',layers:[shape('red','#ff0000')],artboards:[{id:'first',name:'Red'},{id:'second',name:'Blue',ratio:'custom',size:[192,128],layers:[shape('blue','#3366ff')]}]};
async function bytes(p,button) {const [d]=await Promise.all([p.waitForEvent('download'),button.click()]);return readFile(await d.path());}
// StudioZip is deliberately a store-only ZIP writer. Read local file records and use their actual PNG payloads.
function storedFiles(buf) {
  let off=0; const entries=new Map();
  while(buf.readUInt32LE(off)===0x04034b50) {
    assert.equal(buf.readUInt16LE(off+8),0); const bytes=buf.readUInt32LE(off+18),nameLen=buf.readUInt16LE(off+26),extraLen=buf.readUInt16LE(off+28);
    const start=off+30+nameLen+extraLen; entries.set(buf.toString('utf8',off+30,off+30+nameLen),buf.subarray(start,start+bytes)); off=start+bytes;
  } return entries;
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p=await b.newPage({viewport:{width:1280,height:800},acceptDownloads:true}); p.setDefaultTimeout(8000);
    await p.goto(process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html');await p.waitForFunction(()=>!!window.n0iseStudio);
    await p.locator('#launchFile').setInputFiles({name:'two.n0studio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
    const dlg=p.getByRole('dialog');
    const png=async()=>{await p.locator('#export').click();return bytes(p,dlg.getByRole('button',{name:'Download PNG',exact:true}));};
    const first=await png(); await p.locator('#artboardBtn').click();await dlg.getByRole('button',{name:/2\. Blue/}).click(); const second=await png();
    await p.locator('[data-action="blue:select"]').click();
    await p.locator('#artboard').hover();await p.mouse.wheel(0,240);await p.waitForFunction(()=>!window.n0iseViewport.fitted);
    await p.locator('#zoomLock').click();
    const state=()=>p.evaluate(()=>({selection:window.n0iseStudio.selection,project:window.n0iseStudio.project(),
      zoom:window.n0iseViewport.zoom,pan:window.n0iseViewport.pan,fitted:window.n0iseViewport.fitted,locked:window.n0iseViewport.locked}));
    const before=await state();
    await p.locator('#artboardBtn').click();
    const entries=storedFiles(await bytes(p,dlg.getByRole('button',{name:'Export every artboard (ZIP)',exact:true})));
    const m=JSON.parse(entries.get('manifest.json')); assert.equal(entries.size,3); assert.equal(m.artboards.length,2);
    for(const [i,file] of [first,second].entries()){
      const entry=m.artboards[i]; const out=entries.get(entry.file);
      assert.equal(out.length,entry.bytes); assert.deepEqual(out,file,'bundled PNG matches the individually exported artboard');
      assert.equal(out.readUInt32BE(16),entry.width); assert.equal(out.readUInt32BE(20),entry.height);
    }
    const after=await state();
    assert.deepEqual(after,before,'after export: same active artboard, document, selection and locked manual viewport');
    // Hold one real encoded PNG so a human can deliberately switch artboards
    // between render and download, with no race against the host machine.
    await p.evaluate(()=>{
      const original=HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob=function(done,...args){
        HTMLCanvasElement.prototype.toBlob=original;
        original.call(this,blob=>{window.releaseHeldPNG=()=>done(blob);},...args);
      };
    });
    let extraDownloads=0; p.on('download',()=>extraDownloads++);
    await p.locator('#artboardBtn').click();
    await dlg.getByRole('button',{name:'Export every artboard (ZIP)',exact:true}).click();
    await p.waitForFunction(()=>!!window.releaseHeldPNG);
    await p.locator('#abNext').click();await p.locator('[data-action="blue:select"]').click();
    await p.evaluate(()=>window.releaseHeldPNG());
    await p.waitForFunction(()=>document.body.textContent.includes('No ZIP was downloaded.'));
    assert.equal(extraDownloads,0);assert.equal((await state()).project.activeArtboard,'second');
    assert.deepEqual((await state()).selection,['blue'],'the export does not overwrite the user’s newer context');
    console.log('PASS: actual artboard ZIP matches the individually downloaded PNG bytes on both boards; active selection, document and locked manual viewport are restored.');
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
