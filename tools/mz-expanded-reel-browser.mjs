import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {launch} from './cdp.mjs';import {validateReel} from '../ui/mzanzi-presentation.js';
const raw=JSON.parse(await readFile('assets/mzanzi/launch/reel.json','utf8')),shots=validateReel(raw);
assert.equal(shots.length,raw.shots.length);assert.ok(shots.length>3&&shots.length<=12);let bytes=0;
for(const s of raw.shots){const b=await readFile('assets/mzanzi/launch/'+s.file);assert.equal(createHash('sha256').update(b).digest('hex'),s.sha256);bytes+=b.length;}
assert.ok(bytes<3*1024*1024);
const b=await launch({width:800,height:450,request(q,r){if(q.url==='/reel-fixture'){r.end('<div id="stage"></div><p id="cap"></p><script type="module">import{mountMzanziReel}from"/ui/mzanzi-presentation.js";const s=document.querySelector("#stage"),c=document.querySelector("#cap");window.seen=[];new MutationObserver(()=>{if(c.textContent)seen.push(c.textContent);}).observe(c,{childList:true,characterData:true,subtree:true});mountMzanziReel(s,{caption:c,dwell:140});</script>');return true;}return false;}});
try{assert.ok(await b.open('/reel-fixture','window.seen?.length>0'),b.errors.join('\n'));let done=false;
for(let n=0;n<100;n++){const q=await b.eval('({seen:[...new Set(seen)],images:document.querySelectorAll("#stage img").length})');assert.equal(q.images,2);if(q.seen.length===shots.length){done=true;break;}await b.sleep(100);}
assert.ok(done,'entire expanded reel loop did not decode');assert.deepEqual(b.errors,[]);console.log('PASS',shots.length,'real JPEG assets across native lazy two-image reel;',bytes,'bytes total');
}finally{b.close();}
