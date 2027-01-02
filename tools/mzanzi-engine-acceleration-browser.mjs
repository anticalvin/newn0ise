// Native Web Audio + actual kinematic Car integration, with controlled flat
// road and no network/map dependency. Never starts a station or music.
import assert from 'node:assert/strict';import {launch} from './cdp.mjs';
const page=`<!doctype html><button id=start>Enable sound</button><script type=importmap>{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type=module>
import * as THREE from 'three';import {CityAudio} from '/src/core/cityaudio.js';
import {Car} from '/projects/templates/open-world/vehicle.js';import {VEHICLE_CLASSES} from '/src/core/vehclasses.js';
window.ready=true;document.querySelector('button').onclick=async()=>{
 const c=new AudioContext();await c.resume();const out=c.createGain(),meter=c.createAnalyser();meter.fftSize=2048;out.connect(meter).connect(c.destination);
 const car=new Car({physicsOnly:true}),geo={car,ready:true,driving:true,walker:{x:0,z:0,y:0},origin:{x:0,z:0},heightAt:()=>0,roadAt:()=>({d:0,edge:{cls:{w:14},c:'motorway',r:{surface:'asphalt'}}}),groundAt:()=>0,resolve:(x,z)=>({x,z,moved:false}),sim:{actors:new Map(),stats:{cars:0},events:{on(){return ()=>{}}}}};
 let radio=false;geo.radio={priority:()=>radio};
 const a={fx:{sound:true,audio:c,out},camera:{position:new THREE.Vector3(),quaternion:new THREE.Quaternion()},env:{p:{time:12,wind:0}}},city=new CityAudio(a,geo),sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const step=(thr=1,dt=1/60)=>{car.update(dt,thr,0,false,geo);city.update(dt);};
 const measure=()=>{const v=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(v);return {rms:Math.sqrt(v.reduce((s,x)=>s+x*x,0)/v.length),peak:Math.max(...v.map(Math.abs))};};
 const settle=async(thr=1,frames=28)=>{for(let i=0;i<frames;i++){step(thr);await sleep(16);}};
 window.run=async()=>{const result={};city.update(.016);
 for(const cls of ['sedan','sports','dcab','taxi']){
   car.clsId=cls;car.cls=VEHICLE_CLASSES[cls];car.hRev=-1;car.speed=7;car.audioThrottle=0;car.aLong=0;await settle(1,22);
   const family=city.stats.acceleration.family,rec=city.acceleration.get(family);await rec.pending;await settle(1,30);
   const buffer=rec.source.buffer,d=buffer.getChannelData(0),rms=Math.sqrt(d.reduce((s,x)=>s+x*x,0)/d.length),peak=d.reduce((s,x)=>Math.max(s,Math.abs(x)),0);
   const loaded={state:rec.state,duration:buffer.duration,loop:rec.source.loop,rms,peak,seam:Math.abs(d[0]-d.at(-1)),gain:rec.gain.gain.value,rate:rec.source.playbackRate.value,thr:car.audioThrottle,load:city.stats.acceleration.load,carSpeed:car.speed,output:measure()};
   // High speed at near-zero acceleration: demand is still audible.
   car.speed=45*car.handling().topSpeed;await settle(1,24);const high={gain:rec.gain.gain.value,load:city.stats.acceleration.load,acc:car.aLong,rate:rec.source.playbackRate.value};
   radio=true;await settle(1,26);const quiet=rec.gain.gain.value;radio=false;
   await settle(0,35);const coast=rec.gain.gain.value;const silentOthers=[...city.acceleration.values()].filter(o=>o!==rec).every(o=>o.gain.gain.value<.005);
   result[cls]={family,loaded,high,quiet,coast,silentOthers};
 }
 // A genuine engine cut, mute and leave should each silence every layer.
 car.off=true;step(1);await sleep(600);result.engineOff=[...city.acceleration.values()].map(x=>x.gain.gain.value);car.off=false;await settle(1,15);a.fx.sound=false;city.update(.1);await sleep(700);result.muted=[...city.acceleration.values()].map(x=>x.gain.gain.value);const all=[...city.acceleration.values()];city.stop();result.disposed=all.every(x=>!x.source)&&!city.motor.src;await c.close();return result;};
};
</script>`;
const requested=[];const b=await launch({width:500,height:240,args:['--autoplay-policy=user-gesture-required'],request(q,r){if(q.url.startsWith('/assets/core/recordings/'))requested.push(q.url);if(q.url==='/engine-proof.html'){r.writeHead(200,{'content-type':'text/html'});r.end(page);return true;}return false;}});
try{
 assert(await b.open('/engine-proof.html','window.ready===true'));assert.equal(requested.length,0);await b.click(50,20);for(let i=0;i<60&&!(await b.eval('typeof run==="function"'));i++)await b.sleep(100);
 const v=await b.eval('run()',45000);
 for(const cls of ['sedan','sports','dcab','taxi']){const {loaded:x,high,quiet,coast,silentOthers}=v[cls];
  assert.equal(x.state,'ready');assert.ok(x.loop&&x.duration>.9&&x.rms>.14&&x.rms<.30&&x.peak<1&&x.seam<.12,JSON.stringify(v[cls]));
  assert.equal(x.thr,1);assert.ok(x.load>.8&&x.gain>.045&&x.output.rms>.012&&x.output.peak<1,JSON.stringify(v[cls]));
  assert.ok(high.load>=.8&&high.gain>.03);assert.ok(quiet<high.gain*.7,JSON.stringify(v[cls]));assert.ok(coast<.012&&silentOthers,JSON.stringify(v[cls]));
 }
 assert.equal(new Set(['sedan','sports','dcab','taxi'].map(k=>v[k].family)).size,4);assert.ok(v.engineOff.every(x=>x<.005)&&v.muted.every(x=>x<.005)&&v.disposed);
 assert.equal(new Set(requested.filter(p=>p.includes('/accel-'))).size,4);assert.deepEqual(b.errors,[]);
 console.log(JSON.stringify(v,null,2));
}finally{b.close();}
