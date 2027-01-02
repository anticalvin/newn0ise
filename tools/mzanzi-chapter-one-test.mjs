import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CHAPTER_HOME,canStartChapter,chapterData,chapterEvent,chapterStaff,chapterTalk,chapterAct,chapterBrief,chapterCycle,chapterStreet,storyStart,ownedStoryHouse} from '../projects/templates/open-world/chapter-one.js';
import {Indoors} from '../projects/templates/open-world/indoors.js';
import {Deeds} from '../projects/templates/open-world/deeds.js';
import {frontages} from '../projects/templates/open-world/yards.js';
import {layout} from '../projects/templates/open-world/stage.js';
import {HeightField} from '../projects/templates/open-world/terrain.js';
import {rasterizeTile,CELL} from '../projects/templates/open-world/surface.js';
import {PROFILE} from '../ui/mzanzi-state.js';
class Store{constructor(){this.m=new Map();}getItem(k){return this.m.get(k)??null}setItem(k,v){this.m.set(k,String(v))}removeItem(k){this.m.delete(k)}}
const profile={mode:'story',city:'joburg',kind:'sienna',name:'Sienna'},q={mzanziArrival:true},key='n0ise.za.life.v1';
const data=JSON.parse(fs.readFileSync(new URL('../data/world/za/johannesburg/t_-3_-6.json',import.meta.url),'utf8')),H=new HeightField(data),lot=frontages(data,false),b=data.buildings.find(b=>b.id===CHAPTER_HOME.id);
function fixture(){
 globalThis.localStorage=new Store();globalThis.sessionStorage=new Store();globalThis.location={search:'?mzanzi=1'};sessionStorage.setItem(PROFILE,JSON.stringify(profile));
 const life={data:{me:{},done:{},towns:{},cities:{},cases:{}},saveEntry(){return {key,value:this.data}},save(){localStorage.setItem(key,JSON.stringify(this.data));return true},aside(n){return {...n,yaw:0}},setNav(x){this.nav=x;return Promise.resolve();}};
 const w={a:{},regionKey:'johannesburg',life,car:{root:{visible:true}},driving:false,walker:{},origin:{x:0,z:0},heightAt:(x,z)=>H.at(x+3000,z+6000),groundAt:(x,z)=>H.at(x+3000,z+6000),
 tiles:new Map([[CHAPTER_HOME.tile,{ox:-3000,oz:-6000,data,lots:lot}]]),bi:{byTile:new Map([[CHAPTER_HOME.tile,[{b,tile:CHAPTER_HOME.tile}]]]),inside:()=>false},graph:{nearest:(x,z)=>({x,z}),clearOfRoads:()=>true},venues:{items:[]},frame:{toLatLon:(x,z)=>({lat:x,lon:z})},say(){},hud:{},shell:{talk(...args){this.args=args},card(){},pause(){}},play:{record:{credits:250,bank:0,completed:0,best:{}},saveEntry(){return {key:'n0ise.za.dispatch.v1',value:this.record}},close(){this.panel=null}},saveEntry(){return {key:'n0ise.world.save.v1',value:{v:1,region:this.regionKey,car:{visible:this.car.root.visible},lat:1,lon:2}}}};
 w.indoors=Object.assign(Object.create(Indoors.prototype),{w,cache:new Map()}); w.indoors.deeds=Object.assign(Object.create(Deeds.prototype),{w}); return w;
}
test('actual mapped starter footprint has a usable house interior and adjoining generated yard',()=>{
 const w=fixture(),I=ownedStoryHouse(w);assert.ok(I);assert.equal(I.id,CHAPTER_HOME.id);assert.equal(I.kind,'house');assert.ok(I.F.w*I.F.d>35);
 const S=rasterizeTile(data,1000),g=layout(data,'johannesburg',(x,z)=>H.at(x,z),(x,z)=>S.g[Math.floor(z/CELL)*S.n+Math.floor(x/CELL)],()=>true);let r;do r=g.next();while(!r.done);const L=r.value.land.lots.find(l=>l.id===CHAPTER_HOME.id);assert.ok(L?.land>100);assert.ok(L.pts.length>8);assert.ok(Math.hypot(I.f.x-CHAPTER_HOME.x,I.f.z-CHAPTER_HOME.z)<5);
 console.log(JSON.stringify({mappedId:I.id,tile:CHAPTER_HOME.tile,footprintM2:I.F.w*I.F.d,yardRasterCells:L.land,front:I.f}));
});
test('fresh story only, no reset if any legacy gameplay key already exists',()=>{
 const w=fixture();assert.equal(canStartChapter(profile,q,null),true);for(const mode of ['roam','online'])assert.equal(canStartChapter({...profile,mode},q,null),false);assert.equal(canStartChapter(profile,{homeResume:true},null),true);assert.equal(canStartChapter(profile,{},null),false);assert.equal(canStartChapter(profile,q,{v:1}),false);for(const k of ['n0ise.world.save.v1','n0ise.za.life.v1','n0ise.za.dispatch.v1']){localStorage.setItem(k,'malformed or saved');assert.equal(canStartChapter(profile,q,null),false);assert.equal(canStartChapter(profile,{homeResume:true},null),false);localStorage.removeItem(k);}
 assert.equal(storyStart(w),true);assert.equal(w.play.record.credits,120);assert.equal(w.car.root.visible,false);assert.equal(w.life.data.me.goods.items.filter(i=>i.def==='board').length,1);assert.equal(w.life.data.me.goods.starterSkate,true);assert.equal(w.indoors.deeds.owns(ownedStoryHouse(w)),true);
 const old=localStorage.getItem(key);assert.equal(storyStart(w),false);assert.equal(localStorage.getItem(key),old);assert.equal(chapterData(w.life).phase,0);
});
test('errands, existing bicycle inventory item, persistent two introductions and no repeated payment',()=>{
 const w=fixture();assert.ok(storyStart(w));chapterCycle(w);chapterCycle(w);assert.equal(w.venues.items.length,1);assert.ok(w.venues.items[0].c.pedal);
 assert.ok(chapterEvent(w,'food'));assert.equal(chapterEvent(w,'food'),false);assert.equal(chapterData(w.life).phase,0);assert.ok(chapterEvent(w,'outfit'));assert.ok(chapterEvent(w,'rode'));assert.equal(chapterData(w.life).phase,1);
 w.life.data=JSON.parse(localStorage.getItem(key));assert.equal(chapterData(w.life).phase,1);
 for(const phase of [1,2]){const [o]=chapterStaff(w);assert.equal(o.phase,phase);o.ac={state:'free',pos:{x:o.x,z:o.z}};Object.assign(w.walker,{x:o.x,z:o.z});chapterTalk(w,o);w.play.panel='talk';chapterAct(w,'continue');assert.equal(chapterData(w.life).phase,phase+1);chapterAct(w,'continue');assert.equal(chapterData(w.life).phase,phase+1);}
 assert.equal(w.play.record.credits,120);assert.equal(chapterBrief(w).status,'Done');sessionStorage.setItem(PROFILE,JSON.stringify({...profile,mode:'roam'}));assert.equal(chapterBrief(w),null);
});
test('failed initial write rolls back in-memory grant and all prior local checkpoint records',()=>{
 const w=fixture();let put=localStorage.setItem.bind(localStorage);localStorage.setItem=(k,v)=>{if(k===key)throw Error('storage full');return put(k,v)};assert.equal(storyStart(w),false);assert.equal(w.play.record.credits,250);assert.equal(w.car.root.visible,true);assert.equal(chapterData(w.life),null);assert.equal(w.life.data.me.goods.items.filter(i=>i.def==='board').length,0);assert.equal(localStorage.m.size,0);
});
test('both dialogue locations resolve onto real mapped Johannesburg roadside clearance',async()=>{
 const {RoadGraph}=await import('../projects/templates/open-world/roads.js'),{BuildingIndex}=await import('../projects/templates/open-world/buildings.js'),{Life}=await import('../projects/templates/open-world/life.js');
 const w=fixture();w.graph=new RoadGraph();w.graph.addTile(CHAPTER_HOME.tile,data,-3000,-6000);w.bi=new BuildingIndex();w.bi.addTile(CHAPTER_HOME.tile,data,-3000,-6000);w.life.w=w;w.life.aside=Life.prototype.aside;w.life.spot=Life.prototype.spot;
 assert.ok(storyStart(w));chapterCycle(w);assert.equal(w.venues.items.length,1);assert.ok(chapterEvent(w,'food'));assert.ok(chapterEvent(w,'outfit'));assert.ok(chapterEvent(w,'rode'));
 for(const phase of [1,2]){chapterData(w.life).phase=phase;const [o]=chapterStaff(w);assert.ok(o,'real road contact '+phase);assert.ok(!w.bi.inside(o.x,o.z));assert.ok(w.graph.clearOfRoads(o.x,o.z,.35));console.log(JSON.stringify({contact:o.name,distance:Math.hypot(o.x-CHAPTER_HOME.x,o.z-CHAPTER_HOME.z)}));}
});
for(const interrupted of [false,true])test('GeoWorld '+(interrupted?'retry after interrupted first opening':'fresh opening')+' and reload route chapter save back into the family house, not apartment; legacy Roam unchanged',async()=>{
 globalThis.document={baseURI:'http://localhost/',createElement:()=>({setAttribute(){},style:{},remove(){}}),body:{appendChild(){}},getElementById:()=>null};
 const {GeoWorld}=await import('../projects/templates/open-world/manager.js'),{RegionFrame}=await import('../projects/templates/open-world/georef.js'),{Storage}=await import('../projects/templates/open-world/data.js'),{Life}=await import('../projects/templates/open-world/life.js'),{localWorldOptions,localWorldURL}=await import('../ui/mzanzi-state.js');
 const man=JSON.parse(fs.readFileSync(new URL('../data/world/za/manifest.json',import.meta.url))),w=fixture(),actualSave=w.saveEntry;
 Object.setPrototypeOf(w,GeoWorld.prototype);w.a={...w.a,bchars:{on:false,beginStartup(){}},session:{has:()=>true},player:{},combat:{actors:[]},cam:{},env:{p:{time:16},set(o){Object.assign(this.p,o)}},flMats:{},ui:{brand(){}},input:{releaseWalk(){}}};
 Object.assign(w,{provider:{getManifest:async()=>man,getNational:async()=>({})},wilds:{ensureRoads:async()=>{}},land:{open:async()=>{}},curtain(){},sim:{load(){}},drawEdits(){},nightfall(){},car:{...w.car,bodyMat:{color:{setHex(){}}},setHue(){},setClass(){}},edits:{roads:{}},heightAt:()=>20,
  async setFrame(lat,lon,region){this.regionKey=region||'johannesburg';this.region=man.regions[this.regionKey];this.frame=new RegionFrame(this.region.zone,this.region.e0,this.region.n0);Object.assign(this.walker,this.frame.toLocal(lat,lon),{y:20});this.car.root.visible=true;},
  saveEntry(){const s=actualSave.call(this);s.value.lat=-26.2;s.value.lon=28;s.value.car={...s.value.car,x:0,z:0,y:20,yaw:0};return s;},
  leave(){this.ready=false;}
 });
 w.indoors.kit={ok:true};w.indoors.furn={ok:true};w.indoors.go=function(I){this.H={I};w.home={name:'Family home',visit:true,returnTo:{x:I.f.x,z:I.f.z}}};
 const q=new URL(localWorldURL(profile),'https://fixture.invalid').searchParams;
 assert.ok((await w.open(localWorldOptions(q,profile,interrupted))).ok);assert.equal(w.home.name,'Family home');assert.equal(w.car.root.visible,false);assert.equal(w.play.record.credits,120);
 assert.equal(chapterEvent(w,'food'),true);const saved=Storage.load();assert.equal(saved.car.visible,false);w.home=null;w.indoors.H=null;Life.prototype.load.call(w.life);
 assert.ok((await w.open(localWorldOptions(q,profile,true))).ok);assert.equal(w.home.name,'Family home');assert.equal(w.car.root.visible,false);assert.equal(chapterData(w.life).food,true);assert.equal(w.play.record.credits,120);assert.deepEqual(Storage.load(),saved);
});

test('the real wardrobe Keep handler advances only an accepted fitting, not a preview',async()=>{const {Belongings}=await import('../projects/templates/open-world/belongings.js'),w=fixture();assert.ok(storyStart(w));const b=Object.assign(Object.create(Belongings.prototype),{w,l:w.life,d:{me:w.life.data.me},fitting:{},fit:{q:{i:2,name:'Day outfit',pair:[]},c:'#555'}});b.keep();assert.equal(chapterData(w.life).outfit,true);assert.equal(w.life.data.me.outfit,2);});


test('opening crew loop is Story-only, local, outside, before introduction finishes; one bounded group at a time',async()=>{
 const {Incidents}=await import('../projects/templates/open-world/incidents.js'),w=fixture();assert.ok(storyStart(w));Object.assign(w,{inTown:true,tour:{},inStore:()=>false});Object.assign(w.life,{turf:{},gyms:{holds:()=>false},happens:{near:()=>false},foes:[]});
 const I=new Incidents(w.life);w.life.w=w;I.w=w;const presses=[];I.press=o=>{presses.push(o);I.on={kind:'gang',chapter:true};return true;};I.gang=()=>{};w.home={};assert.equal(chapterStreet(w),false);for(let i=0;i<12;i++)I.update(1);assert.equal(presses.length,0);w.home=null;assert.equal(chapterStreet(w),true);for(let i=0;i<6;i++)I.update(1);assert.equal(presses.length,0);I.update(1);assert.deepEqual(presses,[{chapter:true,index:0}]);for(let i=0;i<90;i++)I.update(1);assert.equal(presses.length,1);I.on=null;for(let i=0;i<31;i++)I.update(1);assert.equal(presses.length,1);for(let i=0;i<27;i++)I.update(1);assert.equal(presses.length,2);
 w.walker.x+=1000;assert.equal(chapterStreet(w),false);w.walker.x-=1000;chapterData(w.life).phase=3;assert.equal(chapterStreet(w),false);chapterData(w.life).phase=0;sessionStorage.setItem(PROFILE,JSON.stringify({...profile,mode:'roam'}));assert.equal(chapterStreet(w),false);sessionStorage.setItem(PROFILE,JSON.stringify({...profile,mode:'online'}));assert.equal(chapterStreet(w),false);
});
test('mapped roadside opening cohort reuses real Life admission; no visible or unready member enters, no extra weapons or payout',async()=>{
 const {RoadGraph}=await import('../projects/templates/open-world/roads.js'),{BuildingIndex}=await import('../projects/templates/open-world/buildings.js'),{Life}=await import('../projects/templates/open-world/life.js'),{Incidents}=await import('../projects/templates/open-world/incidents.js');const w=fixture();assert.ok(storyStart(w));w.graph=new RoadGraph();w.graph.addTile(CHAPTER_HOME.tile,data,-3000,-6000);w.bi=new BuildingIndex();w.bi.addTile(CHAPTER_HOME.tile,data,-3000,-6000);w.life.w=w;w.life.spot=Life.prototype.spot;w.life.room=Life.prototype.room;w.life.foesAt=Life.prototype.foesAt;w.life.boxes=()=>[];w.life.cars=()=>[];w.life.floor=()=>{};w.life.foes=[];w.life.event=null;
 let seen=false,loading=false;const actors=[];Object.assign(w,{inTown:true,tilePending:()=>loading,lives:{unseen:()=>!seen},brawl:{gunOut:false}});w.a.cam={yaw:0};w.a.player={pos:w.walker};w.a.combat={add(kind,x,z,yaw,o){const ac={kind,pos:{x,y:o.y,z},hp:100,brain:{},character:{setGun(){}},intent:{},yaw};actors.push(ac);return ac;},remove(ac){actors.splice(actors.indexOf(ac),1);}};const I=new Incidents(w.life);
 const e=w.graph.byTile.get(CHAPTER_HOME.tile).filter(e=>e.cls?.car&&!e.r.deck&&!e.r.bridge&&!e.r.tunnel&&e.len>10).sort((a,b)=>Math.hypot(a.a.x-w.walker.x,a.a.z-w.walker.z)-Math.hypot(b.a.x-w.walker.x,b.a.z-w.walker.z))[0],spot=w.life.spot(e,.45,1,1.6);
 assert.ok(spot);I.place=()=>spot;seen=true;assert.equal(I.press({chapter:true,index:0}),false);seen=false;loading=true;assert.equal(I.press({chapter:true,index:0}),false);loading=false;assert.equal(actors.length,0);assert.ok(I.press({chapter:true,index:0}));assert.equal(I.on.men.length,2);assert.ok(I.on.men.every(f=>!f.gun&&!w.bi.inside(f.who.x,f.who.z)));assert.equal(I.on.state,'stand');assert.ok(I.on.chapter);
 const initial=w.play.record.credits;I.on.state='come';Object.assign(w.walker,{x:I.on.men[0].who.x,z:I.on.men[0].who.z});I.gang(.1);assert.equal(I.on.state,'ask');assert.equal(I.gangAim(),null);I.gang(3.6);assert.equal(I.on.state,'fight');assert.ok(I.on.men.every(f=>f.ac.brain.aggro));I.on.men.forEach(f=>f.out=true);I.gang(.1);assert.equal(I.on,null);assert.equal(w.play.record.credits,initial);assert.equal(chapterData(w.life).phase,0);
});
