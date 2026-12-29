// Reopen the actual exported GLB in Core and decode two frames of the movie.
import {launch} from './cdp.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [glb,movie]=process.argv.slice(2);
if(!glb||!movie) throw Error('Supply the kiosk GLB and MP4 paths.');
const b=await launch({request:async(q,r)=>{
  if(q.url==='/check'){
    r.writeHead(200,{'content-type':'text/html'});
    r.end('<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><body></body>');
    return true;
  }
  if(q.url==='/kiosk.glb'||q.url==='/kiosk.mp4'){
    const video=q.url.endsWith('.mp4');
    r.writeHead(200,{'content-type':video?'video/mp4':'model/gltf-binary'});
    r.end(fs.readFileSync(video?movie:glb));return true;
  }
}});
try {
  await b.open('/check','!!document.body');
  const result=await b.eval(`(async()=>{
    const {loadFiles}=await import('/src/core/modelfiles.js');
    const {root,warnings}=await loadFiles([{name:'kiosk.glb',bytes:new Uint8Array(await(await fetch('/kiosk.glb')).arrayBuffer())}]);
    let count=0,packed=0,mapped=0;
    root.traverse(n=>{if(n.isMesh){
      count++; if(n.geometry.attributes.color)packed++;
      if(n.material.map&&n.material.normalMap&&n.material.roughnessMap&&n.material.metalnessMap)mapped++;
    }});
    const v=document.createElement('video'),c=document.createElement('canvas'),g=c.getContext('2d');
    c.width=80;c.height=60;v.muted=true;
    v.src=URL.createObjectURL(await(await fetch('/kiosk.mp4')).blob());
    await new Promise((ok,no)=>{v.oncanplay=ok;v.onerror=no});
    const read=()=>{g.drawImage(v,0,0,80,60);return g.getImageData(0,0,80,60).data};
    // Seek explicitly so the first decoded frame is available on the canvas.
    await new Promise(ok=>{v.onseeked=ok;v.currentTime=0.001});
    const first=read(),head=c.toDataURL();
    await new Promise(ok=>{v.onseeked=ok;v.currentTime=v.duration*.85});
    const last=read(),tail=c.toDataURL();
    const delta=last.reduce((s,x,i)=>s+Math.abs(x-first[i]),0)/first.length;
    return JSON.stringify({head,tail,visible:first.some((v,i)=>i%4!==3&&v>32)&&last.some((v,i)=>i%4!==3&&v>32),count,packed,mapped,warnings,width:v.videoWidth,height:v.videoHeight,duration:v.duration,delta});
  })()`,60000);
  const {head,tail,...report}=JSON.parse(result);console.log(report);
  if (process.env.FRAME_DIR) for (const [name,img] of Object.entries({head,tail}))
    fs.writeFileSync(process.env.FRAME_DIR+'/'+name+'.png',Buffer.from(img.split(',')[1],'base64'));
  assert.equal(report.count,11);assert.equal(report.mapped,1);assert.equal(report.packed,9);
  assert.deepEqual(report.warnings,[]);assert(report.visible);assert(report.duration>0&&report.delta>2);
} finally { b.close(); }
