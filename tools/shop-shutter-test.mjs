import assert from 'node:assert/strict';import test from 'node:test';import fs from 'node:fs';import * as THREE from 'three';import crypto from 'node:crypto';
import { shopHours,isShopOpen,shopAccess,shutterAmount } from '../projects/templates/open-world/shop-hours.js';
import { ShopShutters } from '../projects/templates/open-world/shop-shutters.js';
import { HeightField } from '../projects/templates/open-world/terrain.js';
globalThis.document={baseURI:'https://fixture.test/'};
const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
const {Daily}=await import('../projects/templates/open-world/daily.js');
const {ShopFolk}=await import('../projects/templates/open-world/shopfolk.js');
const {shopWall,frontageRoads}=await import('../projects/templates/open-world/places.js');
const {BuildingIndex}=await import('../projects/templates/open-world/buildings.js');
const {roadIndex,RoadGraph}=await import('../projects/templates/open-world/roads.js');
test('game schedules, explicit 24h, fuel, late night, transition, vendor isolation',()=>{
 const a={id:43,k:'shop:clothes'},b={id:1,k:'amenity:pub'},c={id:2,k:'shop:convenience',opening_hours:'24/7'};
 assert(!isShopOpen(a,23));assert(isShopOpen(a,13));assert(isShopOpen(b,1));assert(!isShopOpen(b,11));assert(isShopOpen(c,4));assert(isShopOpen({k:'amenity:fuel'},4));
 assert(isShopOpen({k:'amenity:restaurant',from:7,to:21},3)); // vendor prior gate unchanged
 assert.equal(shopHours(a).source,'game');assert.equal(shopHours({k:'shop:clothes',opening_hours:'10:30-17:00'}).from,10.5);
 const {from,to}=shopHours(a);assert.equal(shutterAmount(a,from),0);assert.equal(shutterAmount(a,to+.1),1);assert(Math.abs(shutterAmount(a,to+.025)-.5)<1e-7);assert.equal(shutterAmount(a,23,43),0);
 assert(shopAccess(a,23,43));assert(!shopAccess(a,23,44));assert.equal(shopHours({id:1,k:'shop:barber'}).to<=19,true);
});
test('physical curtain geometry / bounding transforms and actual independent rows',()=>{
 const a={id:43,k:'shop:clothes',x:4,z:6,y:1,yaw:.43,w:5},b={id:83,k:'amenity:pub',x:-4,z:5,y:2,yaw:-.4,w:4},c={...a,id:200,k:'amenity:fuel'};
 const obj=new ShopShutters([a,b,c],13);assert.equal(obj.n,2);assert.equal(obj.panel.count,1);assert.equal(obj.frames.count,8);
 const M=new THREE.Matrix4(),P=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3();
 const get=id=>{const i=obj.slots.get(id);if(i===undefined)return null;obj.panel.getMatrixAt(i,M);M.decompose(P,Q,S);return {p:P.clone(),scale:S.clone()};};
 assert.equal(get(43),null);assert(get(83).scale.y>2.9);
 obj.update(23);assert(get(43).scale.y>2.9);assert.equal(get(83),null);assert(Math.abs(get(43).p.y-get(43).scale.y/2-1.06)<1e-5);
 obj.update(23,43);assert.equal(get(43),null);assert(obj.geometry.attributes.position.count>400);assert.equal(obj.geometry.index.count/3,260);
 obj.dispose();assert.equal(obj.group.parent,null);
});
test('actual Daily counter and stale interaction gate, active visit kept',()=>{
 const d={id:43,k:'shop:convenience',n:'Store',x:0,z:0,hours:{from:7,to:21,source:'game'}},S={w:{a:{env:{p:{time:23}}},walker:{x:0,z:0},say:s=>S.msg=s,activeShopVisit:()=>null},sells:()=>[1]};
 assert.equal(Daily.prototype.counter.call(S,{doors:[d]},2),null);
 assert(Daily.prototype.use.call(S,{kind:'door',d}));assert.equal(S.msg,'Closed until 07:00');assert(!S.boughtAt);
 S.w.activeShopVisit=()=>43;assert.equal(Daily.prototype.counter.call(S,{doors:[d]},2),d);
 S.w.activeShopVisit=()=>null;S.w.a.env.p.time=8;assert.equal(Daily.prototype.counter.call(S,{doors:[d]},2),d);
 const folk=new ShopFolk({store:{...d,kind:'shop'},a:{env:{p:{time:23}}}});assert(!folk.open);folk.w.a.env.p.time=12;assert(folk.open);
});
test('actual storeTick: closed shop not initialized from street, in-progress visit exits safely',()=>{
 const S={id:1,k:'shop:supermarket',hours:{from:7,to:20},cx:0,cz:0},w={a:{env:{p:{time:23}}},walker:{x:12,z:0},tour:{},store:S,storeActive:false,driving:false,inStore:()=>false,nearestStore:GeoWorld.prototype.nearestStore,tiles:new Map([['x',{shops:new Map([[1,S]])}]]),updateShopShutters:()=>{},bi:{inside:()=>null},activateStore(){this.storeActive=true;},deactivateStore(){this.storeActive=false;}};
 GeoWorld.prototype.storeTick.call(w);assert(!w.storeActive);w.a.env.p.time=12;GeoWorld.prototype.storeTick.call(w);assert(w.storeActive);w.a.env.p.time=23;w.inStore=()=>true;GeoWorld.prototype.storeTick.call(w);assert(w.storeActive);w.inStore=()=>false;GeoWorld.prototype.storeTick.call(w);assert(!w.storeActive);
 // preserved save inside closed shop: only exact footprint allows a recovery interior.
 w.bi.inside=()=>({id:1});GeoWorld.prototype.storeTick.call(w);assert(w.storeActive);
});
const dir=process.env.N0_SHOP_TILE_FIXTURES||'data/world/za';
const pairs=[['capetown','-2_4','long-street-tile.json'],['durban','0_0','durban-tile.json'],['johannesburg','0_0','johannesburg-tile.json'],['johannesburg','0_-1','johannesburg-cbd.json']];
const custom=!!process.env.N0_SHOP_TILE_FIXTURES;
const candidates=custom?pairs.map(([r,k,f])=>[r,k,dir+'/'+f]):pairs.filter(x=>x[1]).map(([r,k])=>[r,k,dir+'/'+r+'/t_'+k+'.json']);
test('actual region packed storefront geometry / walk-in scheduling', {skip:!fs.existsSync(candidates[0][2])},()=>{
 let count=0,walkins=0;const results=[];
 for(const [region,k,file] of candidates){
   const d=JSON.parse(fs.readFileSync(file)),hf=new HeightField(d),H=(x,z)=>hf.at(x,z),ox=1000*d.tx,oz=1000*d.tz,t={key:d.tx+'_'+d.tz,ox,oz,data:d},b=new BuildingIndex();b.addTile(t.key,d,ox,oz);
   const graph=new RoadGraph();graph.addTile(t.key,d,ox,oz);
   const bi=d.buildings.map(b=>{let x=0,z=0;for(let i=0;i<b.p.length;i+=2){x+=b.p[i];z+=b.p[i+1];}return [x/b.p.length/5,z/b.p.length/5];});
   const access=frontageRoads(d),taken=new Map(),ix=roadIndex(d,H),close=(x,z)=>!ix.coverSame(x,z,.28,null,0,H(x,z)),near=(x,z)=>{const r=graph.nearest(x+ox,z+oz,70,true);return r?{x:r.x-ox,z:r.z-oz}:null;};
   const rows=[];
   for(const p of d.pois){const hours=shopHours(p);if(!hours||!p.n)continue;const f=shopWall(d,bi,p.x/10,p.z/10,34,(x,z)=>!b.inside(x+ox,z+oz),near,Math.min(9,4.2+p.n.length*.2),taken,access,close);if(!f)continue;
     const y=Math.max(...[-1,0,1].map(e=>H(f.px+f.nx*1.2+f.ux*e*f.w/2,f.pz+f.nz*1.2+f.uz*e*f.w/2)));
     rows.push({...p,hours,x:f.px,z:f.pz,y,yaw:Math.atan2(f.nx,f.nz),w:f.w});
   }
   const art=new ShopShutters(rows,12),shops=GeoWorld.prototype.shops.call({landmarks:new Map()},d,hf,t);assert(art.n>=0);assert([...shops.values()].every(s=>s.hours));count+=art.n;walkins+=shops.size;results.push({region,tile:t.key,shutters:art.n,walkins:shops.size});art.dispose();
 }
 assert(count>10);assert(walkins>0);console.log(results);
});
