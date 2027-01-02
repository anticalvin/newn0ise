import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {StopRule,StopSigns} from '../projects/templates/open-world/stops.js';
import {RoadKit} from '../projects/templates/open-world/roadkit.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {Stage,Kit,layout} from '../projects/templates/open-world/stage.js';
import {rasterizeTile,CELL} from '../projects/templates/open-world/surface.js';
import {leadPoints} from '../projects/templates/open-world/lead.js';
const base=process.env.MZ_PACKED_MAPS||'data/world/za';
const load=(k)=>JSON.parse(readFileSync(resolve(base,'capetown','t_'+k+'.json')));
const signs={rev:1,info:()=>({on:false})};
test('native actual Cape street posts refresh by travelled distance with same rows and capacities',()=>{
 const d=load('-1_4'),g=new RoadGraph();g.addTile('a',d,-1000,4000);const H=new HeightField(d),height=(x,z)=>H.at(x+1000,z-4000);
 const rule=new StopRule(signs),s=new StopSigns(new THREE.Group(),g,rule,signs),k=new RoadKit(new THREE.Group(),g,rule);
 let n=new THREE.Vector2(-500,4300),nt=0,kt=0,ns=0,ks=0,maxN=0,maxK=0;
 for(let i=0;i<240;i++){const T=i/60,x=n.x+44*T,z=n.y;s.update(T,x,z,0,0,height);k.update(T,x,z,0,0,height);
  if(s.t!==nt){nt=s.t;ns++;}if(k.t!==kt){kt=k.t;ks++;}
  maxN=Math.max(maxN,Math.hypot(x-s.fx,z-s.fz));maxK=Math.max(maxK,Math.hypot(x-k.fx,z-k.fz));
  assert.ok(s.pole.count<=260&&k.poles.count<=256);
 }assert.ok(ns>=6&&maxN<24.1);assert.ok(maxK<42);assert.ok(s.pole.count>0&&k.poles.count>0);
 console.log({actualMap:'Cape Town -1_4',mps:44,stopRefreshes:ns,kitRefreshes:ks,maxStopTravel:maxN,maxKitTravel:maxK,oldStopMax:132});
});
test('mapped wall mesh is prewarmed ahead and remains hidden beyond its existing visibility ring',()=>{
 const d=load('1_5'),H=new HeightField(d),R=rasterizeTile(d,1000),kit=new Kit('');kit.ok=true;
 const gen=layout(d,'capetown',(x,z)=>H.at(x,z),(x,z)=>R.g[Math.floor(z/CELL)*R.n+Math.floor(x/CELL)],()=>true);
 let r;do{r=gen.next();}while(!r.done);
 const walls=r.value.items.filter(q=>q[7]&&kit.get(q[0]));
 assert.ok(walls.length>50);
 const q=walls.find(q=>q[1]>450&&q[1]<850&&q[3]>400&&q[3]<600);assert.ok(q);
 const x=Math.floor(q[1]/50)*50+25,z=Math.floor(q[3]/50)*50+25,nearWalls=walls.filter(q=>Math.abs(q[1]-x)<25&&Math.abs(q[3]-z)<25);
 const testScene=(speed)=>{const f={x:x-25-260,z,yaw:Math.PI/2},w={leadV:speed,focus:()=>f},stage=new Stage(w,''),c={x,z,half:25,near:34,far:210,tall:1.5,things:[],walls:nearWalls},S={t:{ox:0,oz:0},cells:new Map([['c',c]]),group:new THREE.Group()}; stage.kit=kit;stage.sets.set('a',S);w.lead=leadPoints(f.x,f.z,f.yaw,speed);
  stage.update(.06);return {stage,w,f,c};};
 const a=testScene(0),b=testScene(44);assert.equal(a.c.farM,undefined);assert.ok(b.c.farM);assert.equal(b.c.farM.visible,false);
 for(const o of [a,b]){o.f.x=x-25-205;o.w.lead=leadPoints(o.f.x,o.f.z,o.f.yaw,o.w.leadV);o.stage.update(.06);assert.ok(o.c.farM.visible);}
 assert.deepEqual(a.c.farM.geometry.attributes.position.array,b.c.farM.geometry.attributes.position.array);
 assert.deepEqual(a.c.farM.geometry.index.array,b.c.farM.geometry.index.array);
 console.log({actualWalls:nearWalls.length,prewarmDistance:260,visibilityDistance:210,triangles:b.c.farM.geometry.index.count/3});
});
