import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as THREE from 'three';
import {RoofHangouts,roofPad,makeRoofHangout} from '../projects/templates/open-world/roof-hangouts.js';
import {Skin} from '../projects/templates/open-world/climb.js';
import {buildGeometry} from '../projects/templates/open-world/buildings.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {StreetSkate} from '../projects/templates/open-world/skating.js';
import {Goods} from '../projects/templates/open-world/goods.js';
const skins=(d,H)=>{
 const out=[];for(const b of d.buildings){if(b.n||b.am||b.id%3===0||b.h<2||b.h>15)continue;const xs=b.p.filter((_,i)=>i%2===0),zs=b.p.filter((_,i)=>i%2),W=(Math.max(...xs)-Math.min(...xs))/10,D=(Math.max(...zs)-Math.min(...zs))/10;if(W<9||D<9)continue;
 const g=buildGeometry({...d,buildings:[b]},H,()=>true,{});if(!g)continue;const mesh=g.geometry.index?g.geometry.toNonIndexed():g.geometry,s=new Skin(mesh.attributes.position.array.slice());s.rec={id:b.id,b};s.low=s.top-3;out.push(s);mesh.dispose();if(mesh!==g.geometry)g.geometry.dispose();if(out.length>60)break;
 }return out;
};
for(const [city,key] of [['capetown','1_5'],['johannesburg','0_-2'],['durban','1_-1']])test(city+' mapped roof suitable social and skating/parkour pad, physical props and lifetime',()=>{
 const d=JSON.parse(fs.readFileSync('data/world/za/'+city+'/t_'+key+'.json')),hf=new HeightField(d),H=(x,z)=>hf.at(x,z),all=skins(d,H);
 const candidates=[false,true].map(activity=>{for(const s of all){if((s.rec.id%2===0)!==activity)continue;const p=roofPad(s,activity);if(p)return {s,p};}return null;});
 assert(candidates[0],city+' social roof');assert(candidates[1],city+' activity roof');
 for(const {s,p} of candidates){const actors=[],w={regionKey:city,walker:{x:p.x,y:p.y,z:p.z,yaw:0,onGround:true},group:new THREE.Group(),origin:{x:0,z:0},heightAt:H,roofs:{map:new Map([[s.rec,s]]),live:()=>true},a:{combat:{add(...a){const q={args:a};actors.push(q);return q;},remove(q){actors.splice(actors.indexOf(q),1);}}},say(){},indoors:{one(){}},sim:{time:0}};
  const h=new RoofHangouts(w);h.update(.5);assert(h.current);assert(actors.length===2);assert(h.current.art.group.parent===w.group);
  const art=h.current.art;if(!p.activity){w.walker.z=p.z-.78;assert.equal(h.aim()?.kind,'seat');w.walker.z=p.z+1.15;assert.equal(h.aim()?.kind,'roof-tv');assert(h.toggle());assert(!h.current.tvOn);const r={x:p.x,z:p.z-1.65};h.push(r,p.y,.3);assert(r.moved);}
  else{
   const r=new THREE.Raycaster(),mesh=art.group.children[0];art.group.updateMatrixWorld();let error=0;for(let x=-3.4;x<3.5;x+=.23){const sample=art.surface(x,0);assert(sample);r.set(new THREE.Vector3(p.x+x,p.y+3,p.z),new THREE.Vector3(0,-1,0));const hit=r.intersectObject(mesh,false)[0];assert(hit);error=Math.max(error,Math.abs(hit.point.y-(p.y+sample.y)));}assert(error<.0002);const side={x:p.x,z:p.z+1.3};h.push(side,p.y,.3);assert(side.moved&&side.z>p.z+1.6);assert(h.landing(p.x,p.y+.94,p.z));
   const m=h.mantle(p.x-1.6,p.y,p.z+1.6,0,1,.8);assert(m,'actual ledge allows mantle');assert(h.landing(m.to.x,m.to.y,m.to.z));
   const goods=new Goods({}),keys=new Set(['w']);Object.assign(w,{active:true,ready:true,mode:'play',life:{daily:{goods},save(){}},walkGroundAt:(x,z,y)=>h.floor(x,z,y)??s.floor(x,z,p.y+.15),tilePending:()=>false,resolve:(x,z)=>({x,z,moved:false}),curbGrinds:(x,z,y,r)=>h.rails(x,z,y,r),skateParkNormal:(x,z)=>h.normal(x,z,w.walker.y)});Object.assign(w.a,{input:{keys,pad:{active:false}},player:{state:'free'},ui:{modalOpen:()=>false}});Object.assign(w.walker,{x:p.x-4.45,z:p.z,y:p.y,yaw:Math.PI/2,onGround:true});
   const S=new StreetSkate(w);assert(S.startFromItems().ok);let rise=0;for(let i=0;i<200;i++){if(!S.step(1/60))break;rise=Math.max(rise,w.walker.y-p.y);if(w.walker.x>p.x+3.2)break;}assert(rise>.7,'ride actual rooftop bank');console.log(city,'activity roof',s.rec.id,{rise,meshError:error,mantle:m.height});S.stop(true);
   Object.assign(w.walker,{x:p.x-3.6,z:p.z-2.5,y:p.y,yaw:Math.PI/2,onGround:true});w.a.input.pad.active=false;keys.clear();assert(S.startFromItems().ok);keys.add('w');for(let i=0;i<32;i++)assert(S.step(1/60));keys.clear();w.a.input.pad.active=true;S.pad({},()=>false,{rx:0,ry:0});for(let i=0;i<6;i++)S.step(1/60);S.pad({},()=>false,{rx:0,ry:.95});for(let i=0;i<21;i++)S.step(1/60);S.pad({},()=>false,{rx:-.8,ry:-.85});S.step(1/60);assert.equal(S.sim.P.flip?.name,'kickflip');S.pad({},()=>false,{rx:0,ry:0});for(let i=0;i<86;i++)S.step(1/60);assert(!S.sim.P.air&&!S.sim.P.bail);assert(S.sim.st.score>0||S.sim.combo?.base>0);S.stop(true);
  }
  assert.equal(h.floor(p.x,p.z,p.y-5),null,'street below unaffected');w.roofs.live=()=>false;assert.equal(h.floor(p.x,p.z,p.y),null,'retired roof support cannot survive one frame');assert.deepEqual(h.rails(p.x,p.z,p.y,8),[]);h.update(.01);assert.equal(actors.length,0);assert.equal(w.group.children.length,0);console.log(city,p.activity?'trick':'social',s.rec.id);
 }
});
