// Verify Lab's real sandbox -> parent -> downloaded PNG, independent of the p5 CDN.
// A native canvas fixture in the same sketch runner isolates the actual export code.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {launch} from './cdp.mjs';
const dir=await mkdtemp(join(tmpdir(),'lab-png-'));
const b=await launch({width:390,height:844,mobile:true});
try{
  await b.send('Network.enable');await b.send('Network.setBlockedURLs',{urls:['*cdnjs.cloudflare.com*']});
  await b.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
  assert.ok(await b.open('/lab.html',"!!document.querySelector('#export')?.onclick"));
  // Deliberately deliver the gallery thumbnail before the slower true download.
  const sketch=`const c=document.createElement('canvas');c.width=37;c.height=19;document.body.append(c);const g=c.getContext('2d');g.fillStyle='#255abc';g.fillRect(0,0,37,19);const encode=c.toBlob.bind(c);c.toBlob=(cb,t)=>{parent.postMessage({n0ise:true,type:'image',to:'thumb',data:c.toDataURL()},'*');setTimeout(()=>encode(cb,t),150)};`;
  const put=async source=>{await b.eval(`document.querySelector('#code').value=${JSON.stringify(source)};document.querySelector('#run').click()`);await b.sleep(600);};
  await put(sketch);await b.eval("document.querySelector('#export').click()");
  let files=[];for(let i=0;i<50;i++){files=(await readdir(dir)).filter(n=>n.endsWith('.png'));if(files.length)break;await b.sleep(100);}
  assert.equal(files.length,1);const png=await readFile(join(dir,files[0]));
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),37);assert.equal(png.readUInt32BE(20),19);
  assert.match(await b.eval("document.querySelector('#status').textContent"),/download started/i);
  await put('// intentionally no canvas');await b.eval("document.querySelector('#export').click()");await b.sleep(300);
  assert.match(await b.eval("document.querySelector('#status').textContent"),/has not drawn a canvas/);
  assert.equal(await b.eval("document.querySelector('#studio-link').getAttribute('target')"),'_blank');
  console.log('PASS: sandbox PNG bytes and dimensions, competing thumbnail, absent canvas recovery and preserved Lab tab');
}finally{await b.close();await rm(dir,{recursive:true,force:true});}
