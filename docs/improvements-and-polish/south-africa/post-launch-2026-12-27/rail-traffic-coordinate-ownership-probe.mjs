import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'), imported=new Set(), rel='projects/templates/open-world/';
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))imported.add(p);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href), {Sim}=await imp(rel+'sim.js'),{RoadGraph}=await imp(rel+'roads.js'),{Trains,chain}=await imp(rel+'trains.js');
const THREE=await imp('node_modules/three/build/three.module.js'),n=x=>+x.toFixed(6);
// The real manager invokes trains.update before Sim.update and Sim.render. Isolate its stop substep,
// using a real flat rail chain and explicit crossing station (discovery intentionally out of scope).
function fixture(offset,tier,live,restoreRenderX=false){
 const graph=new RoadGraph();graph.addTile('fixture',{size:1000,roads:[{id:17,c:'residential',p:[2600,5600,2600,4400]}],buildings:[],areas:[],pois:[]},offset,0);
 const e=graph.byTile.get('fixture')[0],sim=new Sim(graph),x=offset+260,z=500;
 const a={id:'car',kind:'car',ak:e.a.k,bk:e.b.k,t:51/120,dir:1,speed:1,seed:41,x:0,z:0,v:4,tier,last:0,acc:0,hue:.5,vc:'sedan',tile:'fixture'};
 sim.actors.set(a.id,a);assert.ok(sim.place(a));a.px=a.x;a.pz=a.z;
 const focus={x:x+(tier==='medium'?220:35),z};sim.time=2;
 const w={sim},train=new Trains(w),C=chain([{id:1,p:[x-1000,z,x+1000,z]}],x,z);
 const T={C,cross:live?[1000]:[],d:990,len:100,speed:10};
 const before={x:a.x,z:a.z,px:a.px,pz:a.pz,stopT:a.stopT??0};
 train.stop(T);const afterStop={x:a.x,z:a.z,px:a.px,pz:a.pz,stopT:a.stopT??0};
 if(restoreRenderX)a.px=before.px; // Diagnostic isolation only; do not modify native gate decision.
 sim.update(.05,focus.x,focus.z);assert.equal(a.tier,tier);sim.render(offset,0,()=>0);
 const batch=sim.fleet.distant;const batch2=tier==='medium'?batch:sim.fleet[a.vc];assert.equal(batch2.count,1);
 const m=new THREE.Matrix4();batch2.getMatrixAt(0,m);
 const expectedX=before.x;const renderX=m.elements[12]+offset;
 const row={offset,tier,live,restoreRenderX,before,afterStop,afterUpdate:{x:a.x,z:a.z,px:a.px,pz:a.pz,stopT:a.stopT??0,v:a.v,acc:a.acc},instanceWorldX:n(renderX),instanceErrorX:n(renderX-expectedX)};
 return row;
}
const rows=[];for(const offset of [-1000,0,1000])for(const tier of ['near','medium'])for(const live of [false,true])rows.push(fixture(offset,tier,live));
for(const offset of [-1000,0,1000])rows.push(fixture(offset,'medium',true,true));
for(const r of rows){if(!r.live){assert.equal(r.afterStop.px,r.before.px);assert.ok(Math.abs(r.instanceErrorX)<.01);assert.equal(r.afterStop.stopT,0);}else{assert.equal(r.afterStop.px,9);assert.equal(r.afterStop.stopT,r.offset<0?0:2.6);if(r.tier==='medium'&&!r.restoreRenderX)assert.ok(Math.abs(r.instanceErrorX)>100);else assert.ok(Math.abs(r.instanceErrorX)<.01);}}
const blob=p=>{const b=readFileSync(resolve(root,p));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
console.log(JSON.stringify({scope:'Synthetic gate substep with actual RoadGraph, chain, Trains.stop, Sim.place/update/render and distant/near instance readback; flat surface, explicit crossing station, no hardware/WebGL or live map; renderer matrices are actual native CPU state. No real-world or player data. Manager ordering checked separately.',rows,source:[...imported].sort().map(path=>({path,blob:blob(path)})),additionalSource:['projects/templates/open-world/manager.js','tools/trains-test.mjs'].map(path=>({path,blob:blob(path)}))},null,2));
