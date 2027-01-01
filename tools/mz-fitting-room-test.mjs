import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Daily} from '../projects/templates/open-world/daily.js';
import {Belongings} from '../projects/templates/open-world/belongings.js';
const wait=()=>new Promise(r=>setTimeout(r,0));
function fixture(){
 const base={base:'male',suit:{style:'old',color:'#ffffff'},top:{style:'none'},bottom:{style:'none'}},committed={look:base};
 const P={character:{mats:[{color:new THREE.Color('#ffffff')}]},builderT:committed},builds=[],swaps=[],released=[];
 const bc={h:{},userT:committed,makeTemplate(look){return new Promise(resolve=>builds.push({look,resolve:()=>resolve({look})}));},swap(p,t){p.builderT=t;swaps.push(t);},releaseUser(t){released.push(t);}};
 const d=Object.assign(Object.create(Daily.prototype),{w:{a:{bchars:bc,player:P},say(){}}});
 return {d,P,bc,builds,swaps,released,committed};
}
test('latest selection is the only published preview; no stale body or permanent look',async()=>{
 const {d,P,bc,builds,swaps,released,committed}=fixture();
 const first=d.style('first',['a','a'],'#112233',true,{preview:true});
 assert.equal(builds.length,1);
 const next=d.style('second',['b','b'],'#223344',true,{preview:true});
 const last=d.style('last',['c','c'],'#334455',true,{preview:true});
 assert.equal(await first,false);assert.equal(await next,false);
 builds[0].resolve();await wait();assert.equal(builds.length,2);assert.equal(builds[1].look.suit.style,'c');
 builds[1].resolve();assert.equal(await last,true);assert.equal(bc.userT,committed);assert.equal(P.builderT.look.suit.style,'c');assert.equal(swaps.length,1);assert.equal(released.length,1);
});
test('closed session refuses a completed bake and committed purchase can supersede it',async()=>{
 const {d,P,bc,builds,swaps,committed}=fixture();
 const preview=d.style('try',['a','a'],'#123456',true,{preview:true});
 d.cancelStyle();assert.equal(await preview,false);
 const purchase=d.style('purchase',['b','b'],'#654321',true);
 builds[0].resolve();await wait();assert.equal(P.builderT,committed);assert.equal(builds.length,2);
 builds[1].resolve();assert.equal(await purchase,true);assert.equal(bc.userT,P.builderT);assert.equal(bc.userT.look.suit.style,'b');assert.equal(swaps.length,1);
});
test('fitting camera fronts avatar even when original view is behind, without rotating movement heading',()=>{
 const cam=new THREE.PerspectiveCamera(56,1,.4,40),root=new THREE.Group(),walker={x:100,y:3,z:200,yaw:Math.PI/2};
 const own=Object.create(Belongings.prototype);own.fitting={};own.w={a:{character:{root}},walker,origin:{x:95,z:198},play:{panel:'talk'},eyes:{bare(hide){assert.equal(hide,false);}},boom(){}};
 assert.equal(own.placeFitting(cam),true);assert.equal(walker.yaw,Math.PI/2);assert(root.visible);
 const dir=new THREE.Vector3(0,0,1).applyQuaternion(root.quaternion);assert(dir.dot(new THREE.Vector3(1,0,0))>.99);
 assert.equal(cam.near,.045);
});
