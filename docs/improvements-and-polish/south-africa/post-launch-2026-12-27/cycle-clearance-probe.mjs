import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {registerHooks,createRequire} from 'node:module';
const root=resolve(process.argv[2]||'.'),rel='projects/templates/open-world/';
const imported=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=fileURLToPath(r.url),k=relative(root,p);if(!k.startsWith('..')&&!k.startsWith('node_modules/'))imported.add(k);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href),noop=()=>{};
const ctx2d=new Proxy({}, {get(_,p){if(p==='measureText')return ()=>({width:150});return noop;},set:()=>true});
globalThis.document={baseURI:'https://fixture.invalid/',createElement(tag){assert.equal(tag,'canvas');return {width:0,height:0,getContext:()=>ctx2d};}};
globalThis.fetch=()=>{throw Error('No network allowed in fixture');};
const require=createRequire(resolve(root,'package.json')),THREE=await import(pathToFileURL(require.resolve('three').replace(/three\.cjs$/,'three.module.js')).href);
const {GeoWorld}=await imp(rel+'manager.js'),{Life}=await imp(rel+'life.js'),{BuildingIndex}=await imp(rel+'buildings.js'),{Touring}=await imp(rel+'touring.js'),{Venues}=await imp(rel+'venues.js'),{Stage}=await imp(rel+'stage.js'),{CRAFT}=await imp(rel+'crafts.js'),{parked}=await imp(rel+'cycle.js');
const X=50,Z=50,rounded=x=>+x.toFixed(6),point=(yaw,k)=>({x:X+Math.cos(yaw)*CRAFT.cycle.out*k,z:Z-Math.sin(yaw)*CRAFT.cycle.out*k});
const asBox=(x,z,hx,hz,of=['synthetic-stage-prop'])=>({c:[x,.8,z],h:[hx,.8,hz],q:[0,0,0,1],of});
const sha=p=>{const b=readFileSync(resolve(root,p));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
function fixture(yaw){
 const w=Object.create(GeoWorld.prototype),l=Object.create(Life.prototype),stage=Object.create(Stage.prototype),venues=Object.create(Venues.prototype),group=new THREE.Group(),q=['TW04-mtb',X,0,Z,yaw],msgs=[];let holsters=0;
 const cell={x:X,z:Z,half:50,things:[q],fullM:new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial()),fullL:[q],fullAt:[0,3]};cell.fullM.geometry.setAttribute('position',new THREE.Float32BufferAttribute([47,0,50,48,0,50,48,1,50],3));
 const S={t:{ox:0,oz:0},cells:new Map([['fixture',cell]]),boxes:new Map()};Object.assign(stage,{w,kit:{ok:true},sets:new Map([['fixture',S]])});
 const add=o=>{const k=Math.floor(o.c[0]/16)+','+Math.floor(o.c[2]/16);if(!S.boxes.has(k))S.boxes.set(k,[]);S.boxes.get(k).push(o);return o;};
 const original=add(asBox(X,Z,.1,.5,q));
 Object.assign(venues,{w,group:new THREE.Group(),items:[],t:0,moor:{boxes:()=>[]}});
 Object.assign(w,{group,ready:true,driving:false,walker:{x:X,y:0,z:Z+1.2,yaw,speed:0,vx:0,vz:0,vy:0},origin:{x:0,z:0},a:{cam:{dist:5,pitch:.2,yaw:1},character:{root:new THREE.Group(),poser:null}},ko:{down:false,rescue:{boxes:()=>[]}},indoors:{stations:{on:false}},play:{panel:null,contracts:{collider:null}},launch:{root:{visible:false}},car:{root:{visible:false}},home:null,god:false,knocked:false,inStore:()=>false,stage,venues,life:l,bi:new BuildingIndex(),heightAt:()=>0,groundAt:()=>0,pylons:{push:()=>null},tileAt:()=>null,roofs:{map:new Map()},sim:{},brawl:{holster(){holsters++}},say:m=>msgs.push(m),roadAt:()=>null});
 Object.assign(l,{w,stalls:{boxes:()=>[]},bank:{boxes:()=>[]}});w.tour=new Touring(w);group.add(venues.group);
 const wall=(id,x0,z0,x1,z1)=>w.bi.addTile(id,{buildings:[{id,p:[x0,z0,x1,z0,x1,z1,x0,z1].map(x=>Math.round(x*10)),top:3}]},0,0);
 const clear=(p,r=.34)=>{const a=w.resolve(p.x,p.z,r,null);return {moved:a.moved,correction:rounded(Math.hypot(a.x-p.x,a.z-p.z))};};
 const state=()=>({walker:[rounded(w.walker.x),rounded(w.walker.y),rounded(w.walker.z)],mode:w.tour.mode,rackGone:!!q.gone,rackBoxGone:!!original.gone,rackVerticesBlanked:cell.fullM.geometry.attributes.position.array.every(v=>v===0),items:venues.items.length,busy:venues.items[0]?.busy??false,activePose:!!w.a.character.poser,holsters,msg:msgs.at(-1)??null});
 const mount=()=>{const p=parked(w,CRAFT.cycle,w.walker.x,w.walker.z);assert.ok(p,'rack found');return {result:w.interact(),state:state(),landing:clear(w.walker,.5)};};
 return {w,q,S,add,clear,mount,state,wall};
}
const rows=[];
for(const yaw of [0,Math.PI/2,Math.PI]){
 let f=fixture(yaw);const clear=f.mount();assert.equal(clear.result.ok,true);assert.equal(clear.landing.moved,false);assert.equal(clear.state.items,1);assert.ok(clear.state.rackGone&&clear.state.rackBoxGone&&clear.state.rackVerticesBlanked);
 const clearExit=f.w.interact();const clearExitLanding=f.clear(f.w.walker);assert.equal(clearExit.ok,true);assert.equal(clearExitLanding.moved,false);
 f=fixture(yaw);f.add(asBox(X,Z,.6,.6));const rack=f.mount();assert.equal(rack.result.ok,true);assert.equal(rack.landing.moved,false);assert.ok(Math.hypot(rack.state.walker[0]-X,rack.state.walker[2]-Z)>1);
 f=fixture(yaw);
 // Long narrow walkway: valid pedestrian at x=50; bike radius .5 cannot fit anywhere in search radius 4.3.
 f.wall('left',44,44,49.6,56);f.wall('right',50.4,44,56,56);
 assert.equal(f.clear(f.w.walker,.34).moved,false);
 let candidates=0,free=0;for(let d=.8;d<4.5;d+=.5)for(let k=0;k<8;k++){const a=yaw+Math.PI+k*Math.PI/4;candidates++;const p={x:X+Math.sin(a)*d,z:Z+Math.cos(a)*d};if(!f.w.bi.inside(p.x,p.z)&&!f.w.bi.resolve(p.x,p.z,.5,null).moved)free++;}
 assert.equal(free,0);const narrow=f.mount();assert.equal(narrow.result.ok,true);assert.equal(narrow.landing.moved,true);assert.equal(narrow.state.items,1);assert.ok(narrow.state.rackGone&&narrow.state.rackVerticesBlanked&&narrow.state.rackBoxGone);assert.deepEqual(narrow.state.walker,[X,0,Z]);
 f=fixture(yaw);f.mount();const p0=point(yaw,1),p1=point(yaw,-1);f.add(asBox(p0.x,p0.z,.24,.24));const exits=[f.clear(p0),f.clear(p1)];assert.equal(exits[0].moved,true);assert.equal(exits[1].moved,false);const blockedExit=f.w.interact(),blockedLanding=f.clear(f.w.walker),blockedState=f.state();assert.equal(blockedExit.ok,true);assert.equal(blockedLanding.moved,true);assert.deepEqual(blockedState.walker,[rounded(p0.x),0,rounded(p0.z)]);
 f=fixture(yaw);f.mount();f.add(asBox(p0.x,p0.z,.24,.24));f.add(asBox(p1.x,p1.z,.24,.24));const both=[f.clear(p0),f.clear(p1)];assert.ok(both.every(v=>v.moved));const bothExit=f.w.interact(),bothLanding=f.clear(f.w.walker),bothState=f.state();assert.equal(bothExit.ok,true);assert.equal(bothLanding.moved,true);
 // Existing building-only alternate-side control should succeed.
 f=fixture(yaw);f.mount();f.wall('exit-wall',p0.x-.2,p0.z-.2,p0.x+.2,p0.z+.2);const buildingExit=f.w.interact(),buildingLanding=f.clear(f.w.walker),buildingState=f.state();assert.equal(buildingExit.ok,true);assert.equal(buildingLanding.moved,false);assert.deepEqual(buildingState.walker,[rounded(p1.x),0,rounded(p1.z)]);
 rows.push({yaw:rounded(yaw),clear,clearExit,clearExitLanding,rack,narrow:{candidates,free,...narrow},singleExitProp:{exits,blockedExit,blockedLanding,blockedState},bothExitProps:{both,bothExit,bothLanding,bothState},buildingAlternate:{buildingExit,buildingLanding,buildingState}});
}
console.log(JSON.stringify({schema:'mzanzi-cycle-clearance-rd/v1',source:[...imported].sort().map(path=>({path,blob:sha(path)})),rows},null,2));
