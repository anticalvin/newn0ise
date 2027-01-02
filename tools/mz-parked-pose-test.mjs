import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as THREE from 'three';
import {Car} from '../projects/templates/open-world/vehicle.js';
import {parkPose,lie,turn} from '../projects/templates/open-world/stand.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {roadGeometries,toGeometry,RoadGraph} from '../projects/templates/open-world/roads.js';
import {Decks,StreetFloor} from '../projects/templates/open-world/decks.js';
const ctx=new Proxy({},{get:(_,p)=>p==='measureText'?()=>({width:20}):()=>{},set:()=>true});
globalThis.document={baseURI:'https://fixture.invalid/',createElement:()=>({width:0,height:0,getContext:()=>ctx})};
const {plan}=await import('../projects/templates/open-world/clutter.js');
const {Theft}=await import('../projects/templates/open-world/theft.js');
const quat=p=>new THREE.Quaternion().fromArray(p);
const angle=(a,b)=>quat(a).angleTo(quat(b));
const dir=process.env.MZ_MAP_DIR||'data/world/za';
for(const [region,key] of [['johannesburg','-3_-6'],['capetown','1_5']])test('mapped '+region+' parked curb and terrain use actual replacement car pose',()=>{
 const bytes=fs.readFileSync(dir+'/'+region+'/t_'+key+'.json'),manifest=JSON.parse(fs.readFileSync(dir+'/manifest.json'));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.regions[region].tiles[key].sha256);
 const t=JSON.parse(bytes),hf=new HeightField(t),clamp=v=>Math.max(0,Math.min(t.size,v)),H=(x,z)=>hf.at(clamp(x),clamp(z));
 const floors=Object.values(roadGeometries(t,H,new Set(),new Decks())).map(toGeometry).filter(Boolean).map(g=>new StreetFloor(g,true));
 const F=(x,z)=>floors.reduce((h,f)=>Math.max(h,f.at(x,z,H(x,z),hf.seen(clamp(x),clamp(z)))),hf.seen(clamp(x),clamp(z)));
 const cars=plan(t,region,F,()=>100,()=>true).cars;
 const graph=new RoadGraph();graph.addTile(key,t,0,0);
 let worst=null,affected=0;
 for(const a of cars){const [x,,z,yaw]=a;if(x<5||z<5||x>t.size-5||z>t.size-5)continue;const p=parkPose(H,x,z,yaw),old=lie(F,x,z,yaw),err=angle(turn(yaw,old.f,old.r),p.q);if(err>.02)affected++;if(!worst||err>worst.err)worst={a,p,err};}
 assert.ok(cars.length>8);assert.ok(worst&&worst.err>1e-4);if(region==='capetown')assert.ok(worst.err>.02);
 const {a,p,err}=worst,[x,,z,yaw,vc,colour]=a;
 const c=new Car();Object.assign(c,{pitch:.3,roll:-.4,sus:.1,soft:.08,sway:.05,squat:.03});c.apply(0,0);
 const w={car:c,origin:{x:0,z:0},groundAt:H,roadAt:()=>graph.nearest(x,z,40,true),resolve:(x,z)=>({x,z,moved:false}),clutter:{clearAt(){}},bi:{resolve:(x,z)=>({x,z,moved:false})},walker:{x:x+2,y:H(x+2,z),z},a:{cam:{dist:7}}};
 a.park=p;Theft.prototype.enter.call({w},{q:a,x,z,yaw,vc,colour,y:p.y,mine:true});
 assert.equal(c.x,x);assert.equal(c.z,z);assert.ok(w.driving&&w.boarding);assert.equal(c.y,p.y);assert.ok(angle(p.q,c.model.getWorldQuaternion(new THREE.Quaternion()).toArray())<1e-6);
 assert.equal(c.mesh.position.y,c.rideY);
 for(let i=0;i<120;i++){c.update(1/60,0,0,false,w);c.apply(0,0);}
 assert.ok(Math.abs(c.y-p.y)<1e-6);assert.ok(angle(p.q,c.model.getWorldQuaternion(new THREE.Quaternion()).toArray())<1e-6);
 console.log(region,{parking:cars.length,affected,oldAngleDeg:err*180/Math.PI,correctedAngleDeg:0,pitch:p.pitch,roll:p.roll});
});
test('actual static contact retains compound grade, rejects cliff outlier',()=>{
 const p=parkPose((x,z)=>.18*x-.23*z,10,20,.6);assert.ok(Math.abs(p.pitch)+Math.abs(p.roll)>.12);
 const c=new Car({physicsOnly:true});Object.assign(c,{x:10,z:20,yaw:.6});c.rest((x,z)=>.18*x-.23*z);assert.equal(c.pitch,p.pitch);assert.equal(c.roll,p.roll);
 const edge=parkPose((x,z)=>z>0?8:0,0,0,0);assert.ok(Math.abs(edge.pitch)<1e-10);assert.equal(edge.y,0);
});
