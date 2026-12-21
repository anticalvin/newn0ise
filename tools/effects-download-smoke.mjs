// Real Effects -> Image export, including the optional native file-share branch.
// Only file-share capability is stubbed. Renderer, encoder, download and UI are real.
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {launch} from './cdp.mjs';
const dir = await mkdtemp(join(tmpdir(),'n0-effects-download-'));
const b = await launch({width:390,height:700,mobile:true});
const testPath = '/effects.html';
async function until(test, label) {
  for(let i=0;i<100;i++){if(await test())return; await b.sleep(100);}
  throw Error('Timed out: '+label);
}
try {
  await b.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
  await b.send('Page.addScriptToEvaluateOnNewDocument',{source:`
    Object.defineProperty(navigator,'canShare',{value:()=>location.hash==='#nativeShare'});
    Object.defineProperty(navigator,'share',{value:async()=>{throw new DOMException('Cancelled','AbortError')}});
  `});
  for(const share of [true,false]){
    await b.open(testPath+'?case='+Number(share)+(share?'#nativeShare':''),'typeof window.__n0==="object"');
    // Keep an unrelated pre-inert node as a sentinel: the sheet must not enable it.
    await b.eval("const inertSentinel=document.createElement('div'); inertSentinel.id='already-inert'; inertSentinel.inert=true; document.body.appendChild(inertSentinel); document.querySelector('#save').focus(); document.querySelector('#save').click()");
    await until(()=>b.eval("!!document.querySelector('#xp')"),'open Export');
    await b.eval("document.querySelector('#xp').click()");
    await until(()=>b.eval("!!document.querySelector('.sheet .xrow a[download]')"),'finished image');
    const item=await b.eval(`(()=>{const a=document.querySelector('.sheet .xrow a[download]');return{href:a.getAttribute('href'),file:a.download,share:!!document.querySelector('#shr')};})()`);
    const beforeFocus=await b.eval("document.querySelector('.fxpage').inert");
    if(share)await b.eval("document.querySelector('#shr').click()");
    if(item.href.startsWith('blob:'))await b.eval("document.querySelector('.sheet .xrow a[download]').click()");
    await b.eval("document.querySelector('#cls').click()");
    await b.sleep(100);
    const after=await b.eval("({blocked:document.querySelector('.fxpage').inert,preserved:document.querySelector('#already-inert').inert})");
    console.log(JSON.stringify({share,item:{isBlob:item.href.startsWith('blob:'),file:item.file,hasShare:item.share},beforeFocus,after}));
    assert.equal(item.share,share);
    assert.match(item.href,/^blob:/,'download must point to the encoded file');
    assert.match(item.file,/^n0ise-.+\.png$/);
    let png;
    await until(async()=>{try{png=await readFile(join(dir,item.file));return png.length>24;}catch{return false;}},'saved PNG');
    assert.deepEqual([...png.subarray(0,8)],[137,80,78,71,13,10,26,10]);
    assert.ok(png.readUInt32BE(16)>0 && png.readUInt32BE(20)>0);
    assert.equal(beforeFocus,true);
    assert.deepEqual(after,{blocked:false,preserved:true},'editor must be interactive after finished export');
  }
  console.log('PASS: both share modes download actual PNGs; closing export restores the editor and preserves existing inert state.');
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
