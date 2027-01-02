import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {createHash} from 'node:crypto';
import {CargoBusiness,businessLedger,BUSINESS_DEF} from '../projects/templates/open-world/cargo-business.js';
import {Goods} from '../projects/templates/open-world/goods.js';
import {writeCheckpoint} from '../projects/templates/open-world/local-checkpoint.js';
import {Deeds} from '../projects/templates/open-world/deeds.js';
import {Indoors} from '../projects/templates/open-world/indoors.js';
import {frontages} from '../projects/templates/open-world/yards.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {RoadGraph} from '../projects/templates/open-world/roads.js';
import {BuildingIndex} from '../projects/templates/open-world/buildings.js';
import {Stalls} from '../projects/templates/open-world/stalls.js';
import {CHAPTER_HOME,ownedStoryHouse} from '../projects/templates/open-world/chapter-one.js';
import {PROFILE} from '../ui/mzanzi-state.js';
class Store {
 constructor(){this.m=new Map();}
 getItem(k){return this.m.get(k)??null;}
 setItem(k,v){if(this.fail===k){this.fail=null;throw Error('fixture storage denial');}this.m.set(k,String(v));}
 removeItem(k){this.m.delete(k);}
}
const dir=process.env.MZ_MAP_DIR||'data/world/za',key=CHAPTER_HOME.tile,manifest=JSON.parse(fs.readFileSync(dir+'/manifest.json')),bytes=fs.readFileSync(dir+'/johannesburg/t_'+key+'.json');
assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.regions.johannesburg.tiles[key].sha256);
const data=JSON.parse(bytes),hf=new HeightField(data),lots=frontages(data,false),H=(x,z)=>hf.at(Math.max(0,Math.min(1000,x+3000)),Math.max(0,Math.min(1000,z+6000)));
const LIFE='n0ise.za.life.v1',PLAY='n0ise.za.dispatch.v1';
function fixture(reopen=false){
 if(!reopen){globalThis.localStorage=new Store();globalThis.sessionStorage=new Store();}
 globalThis.location={search:'?mzanzi=1'};sessionStorage.setItem(PROFILE,JSON.stringify({mode:'roam',city:'joburg',kind:'sienna',name:'Sienna'}));
 const initial=JSON.parse(localStorage.getItem(LIFE)||'null')||{me:{},done:{}};
 const record=JSON.parse(localStorage.getItem(PLAY)||'null')||{credits:150000,completed:0,best:{},bank:0};
 const life={data:initial,saveEntry(){return {key:LIFE,value:this.data}},save(){localStorage.setItem(LIFE,JSON.stringify(this.data));return true;},setNav(p){this.nav=p;}};
 const me=life.data.me;life.daily={goods:new Goods(me.goods||={}),spend(n){if(record.credits<n)return false;record.credits-=n;return true;}};
 const graph=new RoadGraph();graph.addTile(key,data,-3000,-6000);
 const bi=new BuildingIndex();bi.addTile(key,data,-3000,-6000,1000);
 const w={active:true,ready:true,mode:'play',regionKey:'johannesburg',a:{fx:{play(){}}},life,walker:{},driving:false,tour:{},graph,bi,T:1000,origin:{x:0,z:0},heightAt:H,groundAt:H,pavement:(x,z,h)=>h,surface:{vegetationOk:()=>true},tilePending:()=>false,tileAt:()=>tile,frame:{toLatLon(x,z){return {lat:x,lon:z}}},wilds:{chunks:new Map()},play:{record,close(){},refresh(){},saveEntry(){return {key:PLAY,value:record}}},shell:{card(){}},say(){},manualSave(){return writeCheckpoint([this.play.saveEntry(),life.saveEntry()],localStorage)}};
 const tile={key,data,hf,lots,ox:-3000,oz:-6000,tx:-3,tz:-6,stations:[],state:'ready',dens:true};w.tiles=new Map([[key,tile]]);
 const s=Object.assign(Object.create(Stalls.prototype),{w,tiles:new Map()});s.tiles.set(tile,s.plan(tile));life.stalls=s;
 w.indoors=Object.assign(Object.create(Indoors.prototype),{w,cache:new Map(),log:()=>({took:{},open:0})});w.indoors.deeds=Object.assign(Object.create(Deeds.prototype),{w,i:w.indoors});
 life.w=w;life.business=new CargoBusiness(life);
 return w;
}
function walk(w,p){Object.assign(w.walker,{x:p.x,z:p.z,y:H(p.x,p.z)});}
test('actual mapped owned house, real generated recipient, one protected parcel, location-gated handoff, atomic payout and reopen',()=>{
 let w=fixture(),b=w.life.business;
 assert.equal(b.book().ok,false,'no deed');
 const I=ownedStoryHouse(w);assert.ok(I&&I.kind==='house');assert.equal(w.indoors.deeds.buy(I),true);const depot=w.life.data.me.deeds[0];
 assert.equal(b.choose(depot.k).ok,true);assert.equal(b.book().ok,true,JSON.stringify([...w.life.stalls.all()]));
 const r=b.run;assert.ok(r.fee>=180);assert.equal(b.target().phase,'collect');const it=b.item();assert.equal(it.def,BUSINESS_DEF);assert.equal(it.at,b.storageAt());assert.equal(w.life.daily.goods.why(it,'sell')!=='',true);
 assert.equal(b.collect().ok,false,'not at depot');
 walk(w,b.target());w.driving=true;assert.equal(b.collect().ok,false);w.driving=false;assert.equal(b.collect().ok,true);assert.equal(b.item().id,r.item);assert.equal(b.item().at,'bag');
 const left=w.play.record.credits;assert.equal(b.deliver().ok,false,'still at depot');
 w=fixture(true);b=w.life.business;assert.equal(b.run.stage,'carried');assert.equal(b.item().id,r.item);walk(w,b.target());const before=localStorage.getItem(PLAY);
 localStorage.fail=LIFE;assert.equal(b.deliver().ok,false);assert.equal(w.play.record.credits,left);assert.equal(localStorage.getItem(PLAY),before);assert.equal(b.item().id,r.item);
 assert.equal(b.deliver().ok,true);assert.equal(w.play.record.credits,left+r.fee);assert.equal(w.life.daily.goods.get(r.item),null);assert.equal(b.deliver().ok,false);
 w=fixture(true);b=w.life.business;assert.equal(b.run.stage,'complete');assert.equal(w.play.record.credits,left+r.fee);assert.equal(b.ledger.done,1);assert.equal(b.ledger.earned,r.fee);assert.equal(b.deliver().ok,false);
 console.log({house:I.id,recipient:r.to,fee:r.fee,cash:w.play.record.credits,item:r.item,stage:b.run.stage});
});
test('fail closed online, full bag, unowned storage, cancellation and receipt recovery',()=>{
 const w=fixture(),b=w.life.business,I=ownedStoryHouse(w);assert.ok(w.indoors.deeds.buy(I));const depot=w.life.data.me.deeds[0];assert.ok(b.choose(depot.k).ok);assert.ok(b.book().ok);
 const t=b.target(),g=w.life.daily.goods;walk(w,t);
 while(g.room>0)assert.ok(g.add('coin'));
 assert.equal(b.collect().ok,false);assert.equal(b.item().at,b.storageAt());g.drop(g.in('bag')[0].id);assert.ok(b.collect().ok);
 w.a.online={};assert.equal(b.deliver().ok,false);assert.equal(b.book().ok,false);delete w.a.online;
 const credits=w.play.record.credits;w.indoors.deeds.sell(I);assert.equal(w.life.data.me.deeds.length,1,'active depot cannot be sold');assert.equal(w.play.record.credits,credits);assert.ok(b.cancel().ok);assert.equal(b.item(),null);assert.equal(w.play.record.credits,credits);
 assert.ok(b.book().ok);walk(w,b.target());assert.ok(b.collect().ok);const old=b.run.serial;
 w.play.record.business={...b.ledger,paid:old,done:1,earned:b.run.fee};assert.equal(b.active(),null);assert.equal(b.run.stage,'complete');assert.equal(b.item(),null);assert.equal(w.play.record.credits,credits);assert.ok(w.manualSave().ok);
 assert.deepEqual(businessLedger({serial:3,paid:8,done:9,earned:-1}),{serial:3,paid:3,done:3,earned:0});
 const orphan=g.claimContract(BUSINESS_DEF,'business:999',{at:'contract-storage:'+depot.k});assert.ok(orphan);assert.ok(b.orphans().length);assert.equal(b.book().ok,false);assert.ok(b.repair().ok);assert.equal(g.get(orphan.id),null);
});

test('shared physical parcel transfer visibly lifts before packing and hands over only after deposit, on real business contract',async()=>{
 const {PhysicalSamples}=await import('../projects/templates/open-world/physical-samples.js');
 const w=fixture(),l=w.life,b=l.business,I=ownedStoryHouse(w);assert.ok(w.indoors.deeds.buy(I));assert.ok(b.choose(l.data.me.deeds[0].k).ok);assert.ok(b.book().ok);
 w.walker.onGround=true;w.walkGroundAt=H;l.group=new THREE.Group();const samples=new PhysicalSamples(l),item=b.item().id;
 const tick=(n)=>{for(let i=0;i<n;i++)samples.update(1/60);};
 walk(w,b.target());samples.update(0);const a=samples.aim();assert.equal(a.kind,'sample-business');assert.equal(a.phase,'collect');const mesh=samples.meshes.get('business:'+b.contractKey());assert.ok(mesh?.isObject3D);assert.ok(samples.use(a));tick(22);assert.equal(samples.transfer.pending.phase,'hold');assert.equal(b.item().at,b.storageAt());assert.equal(samples.aim().kind,'sample-transfer');
 // Abort after the item was lifted, before the real packing commit.
 w.walker.x+=12;tick(1);assert.equal(samples.transfer.pending,null);assert.equal(b.item().id,item);assert.equal(b.item().at,b.storageAt());
 walk(w,b.target());samples.update(0);assert.ok(samples.use(samples.aim()));tick(22);assert.ok(samples.use(samples.aim()));tick(34);assert.equal(b.run.stage,'carried');assert.equal(b.item().id,item);assert.equal(b.item().at,'bag');assert.equal(mesh.parent,null);
 const cash=w.play.record.credits;walk(w,b.target());samples.update(0);const delivery=samples.aim();assert.equal(delivery.phase,'deliver');assert.ok(samples.use(delivery));tick(30);assert.equal(w.play.record.credits,cash);assert.equal(b.item().id,item);tick(22);assert.equal(b.run.stage,'complete');assert.equal(w.play.record.credits,cash+b.run.fee);assert.equal(b.item(),null);assert.equal(samples.aim(),null);
});
