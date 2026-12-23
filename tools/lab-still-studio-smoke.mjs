// Actual Lab canvas -> IndexedDB handoff -> editable Studio image layer.
// A moving, deliberately short canvas exposes min-artboard aspect distortion.
import assert from 'node:assert/strict';
import {mkdtemp,readdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {launch} from './cdp.mjs';
const dir=await mkdtemp(join(tmpdir(),'lab-still-'));let b=await launch({width:1280,height:900});
try{
  await b.send('Network.enable');await b.send('Network.setBlockedURLs',{urls:['*cdnjs.cloudflare.com*']});
  await b.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
  assert.ok(await b.open('/lab.html',"!!document.querySelector('#tostudio')?.onclick"));
  const sketch="const c=document.createElement('canvas');c.width=320;c.height=40;document.body.append(c);const g=c.getContext('2d');let i=0;function draw(){g.fillStyle='#152738';g.fillRect(0,0,c.width,c.height);g.fillStyle='#ffdc50';g.fillRect((++i*17)%290,8,20,24);requestAnimationFrame(draw)}draw();";
  await b.eval(`document.querySelector('#code').value=${JSON.stringify(sketch)};document.querySelector('#run').click()`);await b.sleep(1100);
  const click=async sel=>{const [x,y]=await b.eval(`(()=>{const el=document.querySelector(${JSON.stringify(sel)});el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);await b.sleep(150);await b.click(x,y);};
  if(await b.eval("document.querySelector('#lab-export').hidden"))await click('[data-drawer="export"]');await click('#tostudio');
  for(let i=0;i<120;i++){if(await b.eval("window.__studioDoc?.doc?.name==='Lab still'"))break;await b.sleep(250)}
  const doc=JSON.parse(await b.eval("window.__studioDoc.serialize()")),layer=doc.layers[0];assert.equal(layer.type,'image');
  const payload=Buffer.from(layer.src.split(',')[1],'base64');assert.equal(payload.readUInt32BE(16),320);assert.equal(payload.readUInt32BE(20),40);
  const fields=await b.eval("(()=>{const d=window.__studioDoc.doc,l=d.layers[0];return {name:d.name,ratio:d.ratio,size:d.size,layer:{type:l.type,width:l.width,height:l.height,x:l.x,y:l.y}}})()");
  console.log(JSON.stringify(fields));
  if(process.env.BASELINE==='1'){assert.deepEqual([layer.width,layer.height],[320,64]);}
  else {
    assert.deepEqual([layer.width,layer.height],[512,64]);assert.deepEqual(doc.size,[512,64]);
    // Download via Studio's real save shortcut; reopen only those bytes in a new profile.
    await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:'s',code:'KeyS',modifiers:2});await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:'s',code:'KeyS',modifiers:2});
    let files=[];for(let i=0;i<100;i++){files=(await readdir(dir)).filter(n=>n.endsWith('.n0studio.json'));if(files.length)break;await b.sleep(100)}
    assert.equal(files.length,1);const file=join(dir,files[0]),saved=JSON.parse(await readFile(file,'utf8'));
    assert.equal(saved.layers[0].src,layer.src);assert.deepEqual(saved.size,[512,64]);assert.deepEqual([saved.layers[0].width,saved.layers[0].height],[512,64]);
    await b.close();b=await launch({width:1280,height:900});
    assert.ok(await b.open('/studio-app.html',"!!document.querySelector('#launchFile')&&!!window.__studioDoc"));
    const {root}=await b.send('DOM.getDocument'),{nodeId}=await b.send('DOM.querySelector',{nodeId:root.nodeId,selector:'#launchFile'});
    await b.send('DOM.setFileInputFiles',{files:[file],nodeId});
    for(let i=0;i<120;i++){if(await b.eval("window.__studioDoc?.doc?.name==='Lab still'"))break;await b.sleep(250)}
    const reopened=JSON.parse(await b.eval("window.__studioDoc.serialize()"));assert.equal(reopened.layers[0].src,layer.src);assert.deepEqual(reopened.size,[512,64]);assert.deepEqual([reopened.layers[0].width,reopened.layers[0].height],[512,64]);
    console.log('PASS: native save / fresh-profile reopen keeps the original PNG bytes and uniform fit');
  }
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
