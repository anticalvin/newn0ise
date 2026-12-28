// CPU scene probe of the actual peer stand-in for a regular 1 Hz synthetic
// constant walking path. No real account, network, GPU or player saves.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
const root=path.resolve(process.argv[2]||'.');
const load=f=>import(pathToFileURL(path.join(root,f)).href);
const {createOnlinePeers}=await load('src/core/online-peers.js');
const {PRESENCE_INTERVAL_MS}=await load('ui/mzanzi-presence.js');
const THREE=await load('node_modules/three/build/three.module.js');
const sourceNames=['src/core/online-peers.js','ui/mzanzi-presence.js','package.json','version.json'];
const blobs=Object.fromEntries(sourceNames.map(p=>{const b=fs.readFileSync(path.join(root,p));return [p,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')];}));
assert.equal(PRESENCE_INTERVAL_MS,1000);
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return {width:0,height:0,getContext(type){assert.equal(type,'2d');return {fillRect(){},fillText(){}};}};}};
const round=n=>Math.round(n*10000)/10000;
const measure=(values)=>({min:round(Math.min(...values)),max:round(Math.max(...values)),mean:round(values.reduce((a,b)=>a+b,0)/values.length),rms:round(Math.sqrt(values.reduce((a,b)=>a+b*b,0)/values.length))});
const period=PRESENCE_INTERVAL_MS/1000;
function scenario(fps,speed,teleport=false){
  const dt=1/fps,origin={x:-1200,z:4342};let targetX=origin.x;
  const world={group:new THREE.Group(),origin,tilePending:()=>false,groundAt:()=>2};
  let peers=[{user_id:'00000000-0000-4000-8000-000000000003',display_name:'Friend fixture',x:targetX,z:origin.z,yaw:Math.PI/2}];
  const layer=createOnlinePeers(world,{update:()=>peers});
  layer.update(0);const standin=world.group.getObjectByName('mzanzi-online-peers').children[0];
  const hip=standin.children[0]; // actual first hip Group
  assert.equal(hip.type,'Group');
  const samples=[];let last=standin.position.x;
  for(let n=1;n<=fps*6;n++){
    const t=n/fps;
    const logical= Math.floor(t/period+1e-9)*period;
    targetX=origin.x+logical*speed + (teleport&&t>=3?40:0);
    peers[0].x=targetX;layer.update(dt);
    const x=standin.position.x,v=(x-last)/dt;last=x;
    assert.equal(standin.position.y,2);assert.equal(standin.visible,true);
    samples.push({t,x,v,hip:hip.rotation.x});
  }
  // Ignore first 2 seconds of warm-up. Per-period speeds and fixed phase
  // samples are relative to the same elapsed timeline, not frame indexes.
  const steady=samples.filter(s=>s.t>=3&&s.t<6),vs=steady.map(s=>s.v);
  const motion={speedMps:measure(vs),fractionBelow25Percent:round(vs.filter(v=>v<speed*.25).length/vs.length),fractionAboveTwiceNominal:round(vs.filter(v=>v>speed*2).length/vs.length)};
  const phaseTimes=[3,3.1,3.2,3.5,3.8,3.9,4];
  const fixedPhase=phaseTimes.map(t=>{const s=samples.find(r=>Math.abs(r.t-t)<.0001);assert.ok(s);return {t:s.t,x:round(s.x),v:round(s.v),hipRad:round(s.hip)};});
  const teleportFrame=samples.find(r=>r.t===3);
  // Candidate analytical presentation only: one-period-delayed linear
  // interpolation across already-received regular knots, no extrapolation.
  // Actual irregular arrival and bounded outage handling are NOT simulated.
  const delayedVel=steady.map(({t})=>((speed*(t-period))-(speed*(t-period-dt)))/dt);
  peers=[];layer.update(dt);assert.equal(world.group.getObjectByName('mzanzi-online-peers').children.length,0);
  layer.dispose();assert.equal(world.group.children.length,0);
  return {fps,speed,teleport,motion,fixedPhase,teleportFrame:teleport?{x:round(teleportFrame.x),v:round(teleportFrame.v),hipRad:round(teleportFrame.hip)}:null,delayedIdealSpeedMps:measure(delayedVel),cleanup:true};
}
const walking=[30,60,120].map(f=>scenario(f,2));const stationary=[30,60,120].map(f=>scenario(f,0));const faster=[30,60,120].map(f=>scenario(f,4));
for(const r of walking){assert.ok(r.motion.speedMps.max>10);assert.ok(r.motion.fractionBelow25Percent>.35);assert.ok(r.motion.fractionAboveTwiceNominal>.1);assert.ok(Math.abs(r.motion.speedMps.mean-2)<.02);}
for(const r of stationary)assert.equal(r.motion.speedMps.max,0);
console.log(JSON.stringify({fixture:'Actual native peer stand-in CPU Three scene, exact source inputs; synthetic constant-speed peer path sampled 1 Hz; zero transport jitter; ground=2m, label canvas stub, no live multiplayer/GPU.',threeRevision:THREE.REVISION,blobs,build:JSON.parse(fs.readFileSync(path.join(root,'version.json'),'utf8')).v,intervalMs:PRESENCE_INTERVAL_MS,walking,stationary,faster},null,2));
