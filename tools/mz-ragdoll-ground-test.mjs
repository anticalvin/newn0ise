import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import R from '@dimforge/rapier3d-compat';
import {SomaRig,bodyDef} from '../src/core/soma/rig.js';
import {Solids,above,supportDeficit} from '../projects/templates/open-world/solids.js';
import {HeightField,terrainGeometry,landMask,press} from '../projects/templates/open-world/terrain.js';
import {roadGeometries,toGeometry} from '../projects/templates/open-world/roads.js';
import {Decks,StreetFloor} from '../projects/templates/open-world/decks.js';
import {CurbIndex} from '../projects/templates/open-world/curbs.js';
import {readFileSync} from 'node:fs';
await R.init();
function makeRig(floor){
 const world=new R.World({x:0,y:-9.81,z:0}),rig=new SomaRig(R,world,bodyDef({height:1.66,arms:true}),[0,floor(0,0),0],0,{collisionGroups:(4<<16)|0xffff,solid:true,damping:1.1});
 return {world,rig};
}
test('actual rotated Rapier capsule tip and box support exceed old fixed centre clearance',()=>{
 const floor=()=>0,{world,rig}=makeRig(floor),b=rig.parts.shinL;
 // Entire centre is above the old thickness, but vertical capsule tip is below.
 b.setTranslation({x:.5,y:.10,z:0},true);assert.ok(supportDeficit('shinL',b,floor)>.09);
 const t=rig.parts.torso;t.setTranslation({x:0,y:.12,z:0},true);assert.ok(supportDeficit('torso',t,floor)>.10);
 above(rig.parts,floor);
 assert.ok(supportDeficit('shinL',b,floor)<.005);assert.ok(supportDeficit('torso',t,floor)<.005);
 rig.dispose();world.free();
});
test('stationary fine fall floor rebuilds when actual streamed road/terrain source changes',()=>{
 let mode=0,roads=[],drawn={};const floor=()=>mode,{world,rig}=makeRig(floor);
 const ac={fall:{rig},streetFloor:floor,pos:{y:0}},w={origin:{x:0,z:0},heightGen:1,tileAt:()=>({roadMeshes:roads,hf:{drawn}}),a:{phys:{R,world,ready:true}}};
 const solids=new Solids(w),P={R,world},set=new Set([ac]);
 solids.ground(P,set);const first=solids.streets.get(ac).col;
 solids.ground(P,set);assert.equal(solids.streets.get(ac).col,first);
 // Same pelvis position, same global revision, but newly arrived road mesh.
 roads=[{}];solids.ground(P,set);assert.notEqual(solids.streets.get(ac).col,first);
 const second=solids.streets.get(ac).col;mode=.08;drawn={};solids.ground(P,set);assert.notEqual(solids.streets.get(ac).col,second);
 rig.dispose();world.free();
});
test('real mapped curb and sloping terrain support actual articulated Human-sized rig',()=>{
 const d=JSON.parse(readFileSync(new URL('../data/world/za/capetown/t_0_4.json',import.meta.url))),hf=new HeightField(d),H=(x,z)=>hf.at(Math.max(0,Math.min(d.size,x)),Math.max(0,Math.min(d.size,z)));
 const road=roadGeometries(d,H,new Set(),new Decks()),terrain=terrainGeometry(hf,landMask(d),1);press(terrain,hf,[road.major,road.minor]);
 const meshes=Object.values(road).map(toGeometry).filter(Boolean).map(geometry=>({geometry})),floors=meshes.map(m=>new StreetFloor(m.geometry)),curbs=new CurbIndex(meshes,0,0,'capetown');
 const rails=[...new Map([...curbs.cells.values()].flatMap(x=>x.map(s=>[s.rail.id,s.rail]))).values()];
 let spot=null;outer:for(const r of rails)for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i];if(Math.hypot(b[0]-a[0],b[1]-a[1])>3&&Math.abs(b[2]-a[2])<.5&&a[0]>10&&a[0]<990&&a[1]>10&&a[1]<990){spot=[(a[0]+b[0])/2,(a[1]+b[1])/2];break outer;}}
 assert.ok(spot);const floor=(x,z)=>{x+=spot[0];z+=spot[1];const h=H(x,z),low=hf.seen(x,z);return Math.max(low,...floors.map(f=>f.at(x,z,h,low)));};
 const {world,rig}=makeRig(floor),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI*.45);
 rig.pose(new THREE.Vector3(0,floor(0,0)+.04,0),q,Object.fromEntries(Object.keys(rig.parts).map(n=>[n,q])));
 const pre=Math.max(...Object.entries(rig.parts).map(([k,b])=>supportDeficit(k,b,floor)));assert.ok(pre>.05);
 above(rig.parts,floor);let worst=Math.max(...Object.entries(rig.parts).map(([k,b])=>supportDeficit(k,b,floor)));assert.ok(worst<.015,'initial support '+worst);
 const solids=new Solids({origin:{x:0,z:0},heightGen:1}),ac={fall:{rig},streetFloor:floor,pos:{y:floor(0,0)}},P={R,world},falls=new Set([ac]);solids.ground(P,falls);
 for(let i=0;i<90;i++){world.step();above(rig.parts,floor);const max=Math.max(...Object.entries(rig.parts).map(([k,b])=>supportDeficit(k,b,floor)));worst=Math.max(worst,max);}
 assert.ok(worst<.035,'settling support '+worst);console.log('mapped curb support',spot,'before',pre,'after worst',worst);
 rig.dispose();world.free();terrain.dispose();meshes.forEach(m=>m.geometry.dispose());
});
test('NPC pavement support spans rendered neighbor tile curb and respects incomplete adjacent road',async()=>{
 const previous=globalThis.document;globalThis.document={baseURI:'http://localhost/'};
 let GeoWorld;try{({GeoWorld}=await import('../projects/templates/open-world/manager.js'));}finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
 const make=(roads,x=0)=>{const t={ox:x,oz:0,hf:{at:()=>0,seen:()=>0},decks:new Decks(),terrain:{},mRoad:{userData:{u:{uFade:{value:1}}}}};t.roadMeshes=Object.values(roadGeometries({roads,size:1000},()=>0,new Set(),t.decks)).map(toGeometry).filter(Boolean).map(geometry=>({geometry}));return t;};
 const a=make([{id:7,c:'residential',sidewalk:'yes',tight:1,p:[9970,1000,9970,2000]}]),b=make([],1000),tiles=new Map([['0_0',a],['1_0',b]]);
 const w=Object.assign(Object.create(GeoWorld.prototype),{T:1000,tiles,tileAt:(x,z)=>tiles.get(Math.floor(x/1000)+'_'+Math.floor(z/1000))});
 assert.ok(w.pavement(1000.12,150,0)>.1);a.mRoad.userData.u.uFade.value=.1;assert.equal(w.pavement(1000.12,150,0),0);
});
