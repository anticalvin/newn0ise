import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
const ctx2d=new Proxy({}, {get(_,p){if(p==='measureText')return ()=>({width:150});return ()=>{};},set:()=>true});
globalThis.document={baseURI:'https://fixture.invalid/',createElement(){return {width:0,height:0,getContext:()=>ctx2d};}};
globalThis.fetch=()=>{throw Error('No network permitted');};
const {Flora,KIND}=await import('../projects/templates/open-world/flora.js');
const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
const {Life}=await import('../projects/templates/open-world/life.js');
const {Walker}=await import('../projects/templates/open-world/walker.js');
const {Decks}=await import('../projects/templates/open-world/decks.js');
const {roadGeometries,toGeometry}=await import('../projects/templates/open-world/roads.js');
function fixture(tile,flora=null){
 const w=Object.create(GeoWorld.prototype),l=Object.create(Life.prototype);
 Object.assign(w,{walker:new Walker(),driving:false,life:l,T:1000,tiles:new Map([[Math.floor(tile.ox/1000)+'_'+Math.floor(tile.oz/1000),tile]]),tileAt:()=>tile,nearN:0,heightAt:tile.hf.at,freshAt:()=>null,origin:{x:0,z:0},sim:{cells:null,kit:{rise:()=>0}},bi:{resolve:(x,z)=>({x,z,moved:false})},pylons:{push:()=>null},play:{contracts:{}},roofs:{map:new Map(),grip:()=>null,brink:()=>null},ramps:{list:[]},venues:{deckAt:()=>null,moor:{boxes:()=>[]}},car:{root:{visible:false}},home:null,flora});
 Object.assign(l,{w,stalls:{boxes:()=>[],inside:()=>null},bank:{boxes:()=>[]}});return w;
}
function mesh(fl,name,matrix){const m=new THREE.InstancedMesh(fl.S[name].geo,fl.stone,1);m.userData.species=name;m.setMatrixAt(0,matrix);return m;}
test('real native solid rock component proxies stop walking through the rock; ordinary foliage and above-top clear',()=>{
 const fl=new Flora(),n=13,t={ox:2000,oz:3000,data:{tx:2,tz:3,size:104,areas:[]},land:{n,g:new Uint8Array(n*n).fill(KIND.rock)},hf:{at:()=>10,seen:()=>10}};
 t.flora=fl.build(t,()=>10,()=>true,1);let best=null;const mtx=new THREE.Matrix4();
 t.flora.traverse(m=>{if(!m.isInstancedMesh||m.userData.species!=='rock')return;const b=new THREE.Box3().setFromBufferAttribute(fl.S.rock.geo.attributes.position);for(let i=0;i<m.count;i++){m.getMatrixAt(i,mtx);const bb=b.clone().applyMatrix4(mtx);if(!best||bb.max.y>best.max){best={max:bb.max.y,mtx:mtx.clone(),center:bb.getCenter(new THREE.Vector3())};}}});
 assert.ok(best&&best.max>12);const g=new THREE.Group(),m=mesh(fl,'rock',best.mtx);g.add(m);const leaf=Object.keys(fl.S).find(n=>n!=='rock'&&n!=='granite'&&fl.S[n].small)||'palm';
 g.add(mesh(fl,leaf,new THREE.Matrix4().makeTranslation(best.center.x+20,10,best.center.z)));t.flora=g;
 const w=fixture(t,fl),X=t.ox+best.center.x,Z=t.oz+best.center.z;
 assert.equal(fl.rockBoxes(w,X,Z).length,2);Object.assign(w.walker,{x:X-6,z:Z,y:10});const center=w.resolve(X,Z,.38,null);assert.equal(center.moved,true);
 for(let i=0;i<540;i++){w.nearN++;w.walker.update(1/60,1,0,false,false,w);}
 assert.ok(Math.abs(w.walker.z-Z)>1,'walker must slide around native visual rock');
 w.nearN++;Object.assign(w.walker,{y:best.max+1});assert.equal(w.resolve(X,Z,.38,null).moved,false);
 w.nearN++;assert.equal(fl.rockBoxes(w,X+20,Z).length,0);
 m.setMatrixAt(0,new THREE.Matrix4().makeScale(0,0,0));assert.equal(fl.rockBoxes(w,X,Z).length,0);
});
test('visible cross-tile solid rocks and wild terrain rocks queried exactly once; hidden or inactive groups ignored',()=>{
 const fl=new Flora(),g=new THREE.Group(),r=mesh(fl,'granite',new THREE.Matrix4().makeTranslation(995,10,10));g.add(r);
 const tile={ox:0,oz:0,flora:g},other={ox:1000,oz:0};const w={tileAt:(x,z)=>z>=0&&z<1000?(x<1000&&x>=0?tile:x>=1000&&x<2000?other:null):null};
 assert.equal(fl.rockBoxes(w,1001,10).length,1);g.visible=false;assert.equal(fl.rockBoxes(w,1001,10).length,0);g.visible=true;w.driving=true;assert.equal(fl.rockBoxes(w,1001,10).length,0);w.driving=false;w.floraOn=false;assert.equal(fl.rockBoxes(w,1001,10).length,0);
 w.floraOn=true;w.tileAt=()=>null;w.wilds={key:(x,z)=>x+'_'+z,chunks:new Map([['0_0',{ox:0,oz:0,trees:g}]])};assert.equal(fl.rockBoxes(w,1001,10).length,1);w.wilds.chunks.clear();assert.equal(fl.rockBoxes(w,1001,10).length,0);
});
test('actual generated sidewalk supports player-only walking height, not barrier side; upper/lower deck and bare terrain controls',()=>{
 const road={id:1,c:'motorway',sidewalk:'yes',lanes:2,p:[100,300,900,300]},decks=new Decks(),tile={ox:0,oz:0,hf:{at:()=>0,seen:()=>0},decks,roadMeshes:[]};
 const geo=roadGeometries({roads:[road],ends:[],size:100},()=>0,new Set(),decks);
 for(const a of Object.values(geo))if(a.p.length){const geometry=toGeometry(a);if(geometry)tile.roadMeshes.push({geometry});}
 const w=fixture(tile);
 assert.equal(w.groundAt(50,37.067,0),0);
 assert.ok(Math.abs(w.walkGroundAt(50,37.067,0)-.168)<.02);
 assert.ok(w.walkGroundAt(50,38.46,0)<.15,'barrier side must not become pavement');
 Object.assign(w.walker,{x:50,z:36.06,y:0});for(let i=0;i<240;i++){w.nearN++;w.walker.update(1/60,0,1,false,false,w);}
 assert.ok(w.walker.z<38.66,'the existing highway safety barrier still stops ordinary walking; vault is separate');
 const deck=new Decks();deck.add({p:[0,5,0,100,5,0,0,5,100,100,5,100],i:[0,1,2,1,3,2]},0,{id:3});tile.decks=deck;
 assert.equal(w.walkGroundAt(50,37.067,5),5);
 const bare={ox:0,oz:0,hf:{at:()=>.42,seen:()=>.42},roadMeshes:[]};const b=fixture(bare);assert.equal(b.walkGroundAt(2,3,.42),.42);
});
