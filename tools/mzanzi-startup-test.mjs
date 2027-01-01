import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {localWorldURL,localWorldOptions,PROFILE} from '../ui/mzanzi-state.js';
import {resumeApartment,criticalPeople,startupStatus,STARTUP_LIMIT} from '../projects/templates/open-world/startup.js';
import {HOMES,FLATS,toHome} from '../projects/templates/open-world/homeplan.js';
globalThis.document={baseURI:'http://localhost/',createElement:()=>({setAttribute(){},style:{},remove(){this.removed=true;}}),body:{appendChild(){}},getElementById:()=>null};
const {GeoWorld}=await import('../projects/templates/open-world/manager.js');
const {Homes}=await import('../projects/templates/open-world/homes.js');
const {Storage}=await import('../projects/templates/open-world/data.js');
const {Life}=await import('../projects/templates/open-world/life.js');
const {BuilderChars}=await import('../src/core/builderchars.js');
const {RegionFrame}=await import('../projects/templates/open-world/georef.js');
const manifest=JSON.parse(fs.readFileSync(new URL('../data/world/za/manifest.json',import.meta.url),'utf8'));
const profile={mode:'story',city:'joburg',kind:'sienna',name:'Sienna'},cargoId='11111111-1111-4111-8111-111111111111';
const q=(p=profile,resume=false)=>new URL(localWorldURL(p,{resume}),'https://fixture.invalid').searchParams;
class StorageMock{constructor(){this.m=new Map();this.writes=0;}getItem(k){return this.m.get(k)??null;}setItem(k,v){this.writes++;this.m.set(k,String(v));}removeItem(k){this.m.delete(k);}}
test('explicit arrivals remain distinct from local refresh and Resume; guests and online do not select a home',()=>{
  for(const mode of ['story','roam']){
    const p={...profile,mode},fresh=localWorldOptions(q(p),p,false),reload=localWorldOptions(q(p),p,true),resume=localWorldOptions(q(p,true),p,false);
    assert.equal(fresh.mzanziArrival,true);assert.equal(fresh.homeResume,false);assert.equal(fresh.lat,-26.2041);
    for(const opts of [reload,resume]){assert.equal(opts.homeResume,true);assert.equal(opts.mzanziArrival,false);assert.equal(opts.lat,undefined);assert.equal(opts.resume,true);}
    for(const region of Object.keys(HOMES))assert.equal(resumeApartment(reload,p,{region},manifest)?.home,HOMES[region]);
    for(const bad of [null,{}, {region:'country'},{region:'__proto__'}])assert.equal(resumeApartment(reload,p,bad,manifest),null);
    assert.equal(resumeApartment(reload,p,{region:'capetown'},{regions:{capetown:{tiles:{}}}}),null);
  }
  assert.equal(localWorldOptions(q(),null,true).homeResume,false);
  assert.equal(localWorldOptions(q(),{...profile,mode:'online'},true).homeResume,false);
  assert.equal(resumeApartment({homeResume:true},null,{region:'capetown'},manifest),null);
});
function fixture(region='durban',p=profile,withSave=true){
  globalThis.localStorage=new StorageMock();globalThis.sessionStorage=new StorageMock();globalThis.location={search:'?start=world&mzanzi=1&resume=1'};
  if(p)sessionStorage.setItem(PROFILE,JSON.stringify(p));
  const saved={v:1,region,lat:-29.85,lon:31.04,yaw:.9,time:17.5,windowNight:7,actors:{[region]:[{id:'saved'}]},edits:{roads:{}},storeStates:{kept:{opened:true}},car:{x:12,z:27,y:20,yaw:.5,cls:'coupe',hue:.6,cargoId,driving:true}};
  if(withSave)Storage.save(saved);const life={done:{mission:1},towns:{},cities:{},me:{goods:{items:[{id:2,def:'phone',at:'bag'}]},arrivals:{v:1,phases:{sienna:1}}},cases:{case:2}};
  localStorage.setItem('n0ise.za.life.v1',JSON.stringify(life));
  const car={setClass(){},setHue(){},root:{visible:true},bodyMat:{color:{setHex(){}}}},w=Object.assign(Object.create(GeoWorld.prototype),{
    a:{session:{has:()=>true},player:{pos:new THREE.Vector3(),modelAsset:'builder'},bchars:{on:true,beginStartup(){this.started=true;},range:24},combat:{actors:[]},flMats:{},env:{p:{time:16},set(o){this.p={...this.p,...o};}},cam:{},camera:{updateProjectionMatrix(){}},ui:{brand(){}},input:{releaseWalk(){}}},provider:{getManifest:async()=>manifest,getNational:async()=>({})},wilds:{ensureRoads:async()=>{}},land:{open:async()=>{}},say(m){this.message=m;},car,walker:{},edits:{roads:{}},group:new THREE.Group(),hud:{querySelector:()=>({})},sim:{load(rows){this.loaded=rows;}},drawEdits(){},nightfall(){},
    life:{toKerb:()=>true},regionKey:null,storeActive:false,leave(){this.ready=false;},async setFrame(lat,lon,r){this.destination={lat,lon,r};this.regionKey=r||region;this.region=manifest.regions[this.regionKey];this.frame=new RegionFrame(this.region.zone,this.region.e0,this.region.n0);Object.assign(this.walker,this.frame.toLocal(lat,lon),{y:20,vx:0,vz:0});const h=HOMES[this.regionKey];if(h){this.tiles=new Map([[h.tile,{data:JSON.parse(fs.readFileSync(new URL('../data/world/za/'+this.regionKey+'/t_'+h.tile+'.json',import.meta.url),'utf8'))}]]);this.homes.L={key:this.regionKey,h,x:h.x,z:h.z,y:20,returnTo:{x:h.x,z:h.z,y:20},angle:h.yaw};}},
    upstairs(){this.home={name:HOMES[this.regionKey].name,group:new THREE.Group(),returnTo:{x:0,z:0}};},heightAt:()=>20
  });
  const homes=w.homes=Object.assign(Object.create(Homes.prototype),{w,kit:{ok:true},room(L){const F=FLATS[L.h.flat];return {name:L.h.name,small:true,x:L.x,z:L.z,y:L.y+L.h.up,angle:L.h.yaw,group:new THREE.Group(),enter:F.enter,face:F.face};}});
  return {w,saved,life,homes,store:localStorage};
}
test('real GeoWorld.open reload selects saved city authored flat and preserves world/inventory/arrival state',async()=>{
  for(const region of ['johannesburg','durban','capetown']){
    const {w,saved,life,store}=fixture(region);
    const count=store.writes,opts=localWorldOptions(q(),profile,true);
    const r=await w.open(opts);
    assert.equal(r.ok,true,r.msg);assert.equal(w.regionKey,region);assert.equal(w.home.name,HOMES[region].name);assert.equal(w.home.lobby,undefined);assert.equal(w.driving,false);assert.equal(w.car.cargoId,cargoId);assert.equal(w.a.env.p.time,17.5);assert.deepEqual(w.sim.loaded,saved.actors[region]);assert.equal(w.loading,false);assert.equal(w.startupPending,null);
    if(region!=='capetown')assert.deepEqual(toHome(w.home,w.walker.x,w.walker.z).map(v=>Math.round(v*10)/10),FLATS[HOMES[region].flat].enter);
    assert.equal(store.writes,count);assert.deepEqual(Storage.load(),saved);const L=Object.create(Life.prototype);L.load();assert.deepEqual(L.data,life);
  }
});
test('fresh city and guest/online or no-save routes do not enter a home',async()=>{
  for(const [p,save,reload] of [[profile,true,false],[null,true,true],[{...profile,mode:'online'},true,true],[profile,false,true]]){
    const {w}=fixture('durban',p,save);const opts=localWorldOptions(q(),p,reload);
    assert.equal((await w.open(opts)).ok,true);assert.ok(!w.home);if(!save)assert.equal(w.destination.lat,-26.2041);
  }
});
test('the real entry gate waits for player and only nearest visible same-floor actors, refuses pending save',async()=>{
  const {w,store}=fixture('durban');w.a.player.modelAsset=null;
  const actor=(x,y=0)=>({pos:new THREE.Vector3(x,y,0),root:{visible:true},character:{}});
  const near=[actor(2),actor(3),actor(4)],fourth=actor(5);w.a.combat.actors=[...near,fourth,actor(1,20),actor(100)];
  assert.deepEqual(criticalPeople(w.a),near);let settled=false;
  let fallback=[];w.a.bchars.finishStartup=s=>{fallback=s.fallbackWaiting;};
  const opening=w.open(localWorldOptions(q(),profile,true)).then(r=>{settled=true;return r;});
  await new Promise(r=>setTimeout(r,100));assert.ok(w.startupPending);assert.equal(w.save(),false);const writes=store.writes;
  w.a.player.modelAsset='builder';for(const ac of near)ac.modelAsset='builder';
  assert.ok(!settled);assert.equal((await opening).ok,true);assert.equal(store.writes,writes);assert.ok(w.home);assert.equal(fourth.modelAsset,undefined);assert.deepEqual(fallback,[fourth]);
});
test('bounded character gate and fallback preserve basic look instead of late swapping it while visible',()=>{
  const {w}=fixture(),ac={id:'local',character:{},pos:new THREE.Vector3(2,0,0),root:{visible:true}};
  w.a.player.modelAsset=null;w.a.combat.actors=[ac];
  const s=startupStatus(w.a,true,100,100+STARTUP_LIMIT);assert.equal(s.expired,true);assert.equal(s.ready,false);
  const C=Object.assign(Object.create(BuilderChars.prototype),{a:w.a,detach(a){a.trying=null;},veil(a,v){a.veiled=v;}});
  C.finishStartup(s);assert.equal(C.startupFallback,true);assert.ok(C.startupBasic.has(ac));assert.equal(ac.veiled,false);assert.equal(C.attach(w.a.player,{},true),false);assert.equal(C.attach(ac,{},false),false);
});
