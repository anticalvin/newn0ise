// Deterministic source-method fixture only. No live accounts, local browser storage,
// network, or rendered world. Usage: node home-parking-checkpoint-probe.mjs /path/to/repo [--enforce]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve,relative } from 'node:path';
import { fileURLToPath,pathToFileURL } from 'node:url';
import {registerHooks} from 'node:module';
const root=resolve(process.argv.slice(2).find(s=>!s.startsWith('--'))||'.');
const rel='projects/templates/open-world/';
const imported=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=fileURLToPath(r.url),k=relative(root,p);if(!k.startsWith('..')&&!k.startsWith('node_modules/'))imported.add(k);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href);
const noop=()=>{};
const ctx2d=new Proxy({}, {get(_,p){if(p==='measureText')return ()=>({width:150});return noop;},set:()=>true});
globalThis.document={baseURI:'https://fixture.invalid/',createElement(tag){assert.equal(tag,'canvas','fixture needs only canvas');return {width:0,height:0,getContext:()=>ctx2d};}};
globalThis.fetch=()=>{throw Error('No network allowed in fixture');};
const {Car}=await imp(rel+'vehicle.js');
const {Garages}=await imp(rel+'garage.js');
const {Life}=await imp(rel+'life.js');
const {Homes}=await imp(rel+'homes.js');
const {parking}=await imp(rel+'parking.js');
const {GeoWorld}=await imp(rel+'manager.js');
const {StreetPlay}=await imp(rel+'streetplay.js');
const {Storage}=await imp(rel+'data.js');
const {Shell}=await imp(rel+'shell.js');
const {applyStyle}=await imp(rel+'style.js');
// Exactly the current saved-car restoration statement from GeoWorld.open, without
// invoking unrelated asynchronous world graphics, tile or map fetching.
const restore=readFileSync(resolve(root,rel+'manager.js'),'utf8').split('\n').find(s=>s.includes('Object.assign(this.car, { x: saved.car.x')&&s.includes('!o.mzanziArrival'));
assert.ok(restore,'GeoWorld.open restore changed; bind probe to the new actual entry point');
const restoreCar=Function('saved','o','applyStyle',restore);
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const src=[...imported].sort().map(path=>({path,blob:gitBlob(readFileSync(resolve(root,path)))}));
const owned='estate',color=0x2f7f7b;
const clock=()=>{let now=0,id=0,jobs=[];return {
 setTimeout(fn,ms){jobs.push({fn,t:now+ms,id:++id});return id},
 advance(ms){const to=now+ms;while(true){jobs.sort((a,b)=>a.t-b.t||a.id-b.id);if(!jobs.length||jobs[0].t>to)break;const job=jobs.shift();now=job.t;job.fn();}now=to;},
 pending(){return jobs.length}
};};
function fixture({carX=80,road=true}={}){
 const ctime=clock(),rows=new Map(),writes=[],notes=[],denied=new Set(),valets=[];
 const store=globalThis.localStorage={getItem:k=>rows.has(k)?rows.get(k):null,setItem(k,v){const good=!denied.has(k);writes.push({key:k,ok:good});if(!good)throw Error('Synthetic storage write failure');rows.set(k,String(v));},removeItem:k=>rows.delete(k)};
 const w=Object.create(GeoWorld.prototype),l=Object.create(Life.prototype),p=Object.create(StreetPlay.prototype),
  h=Object.create(Homes.prototype),sh=Object.create(Shell.prototype);
 const edge={a:{x:-20,z:5},b:{x:60,z:5},len:80,cls:{car:true},c:'residential',r:{c:'residential',highway:'residential',lanes:2}};
 Object.assign(w,{ready:true,loading:false,mode:'play',god:false,profile:null,region:true,regionKey:'fixture',
  frame:{toLatLon:(x,z)=>({lat:z,lon:x})},home:null,driving:false,origin:{x:0,z:0},
  walker:{x:2,z:3,y:0,yaw:0},tour:{},car:new Car(),play:p,life:l,homes:h,shell:sh,
  a:{session:{has:key=>key==='geo'},env:{p:{time:11}},camera:{near:.4,updateProjectionMatrix:noop},character:{root:{visible:true}},fx:{play:noop},cam:{}},
  sim:{serialize:()=>[]},edits:{},broken:{},storeStates:{},storeActive:false,
  brawl:{arsenal:{snapshot:()=>({ammo:{}})}},groundAt:()=>0,graph:{nearest:()=>road?{edge,t:.28}:null},
  hud:{querySelector:()=>({textContent:''})},say(t){notes.push(t)}});
 Object.assign(l,{w,data:{done:{},towns:{},cities:{},cases:{},me:{fuel:.63,garage:[]}},daily:{},rides:{prev:null,on:null}});
 l.garages=new Garages(l);
 const realValet=Life.prototype.valet;
 l.valet=function(fee){const result=realValet.call(this,fee);valets.push(result);return result;};
 Object.assign(p,{w,record:{credits:700,bank:125,completed:3,best:{}},panel:null});
 Object.assign(h,{w,L:{x:0,z:0,y:0,angle:0,name:'Fixture Home',returnTo:{x:2,z:3,y:0}},kit:{extra:{},get(k){return this.extra[k];}},cut:noop,wall:noop});
 Object.assign(sh,{w,$:{fade:{classList:{add:noop,remove:noop}}}});
 w.car.setClass(owned);w.car.setHue(.23);applyStyle(w.car,{colour:'sea',finish:'matte',rims:'bronze'});
 Object.assign(w.car,{x:carX,y:0,z:0,yaw:1});w.car.root.visible=true;
 const lifeKey=l.saveEntry().key,worldKey=w.saveEntry().key;
 assert.equal(l.save(),true);assert.equal(w.save(),true);writes.length=0;
 function run(fn){const old=globalThis.setTimeout;globalThis.setTimeout=ctime.setTimeout;try{return fn();}finally{globalThis.setTimeout=old;}}
 const enter=()=>{const room=parking(h);room.returnTo=h.L.returnTo;w.home=room;Object.assign(w.walker,{x:room.x,z:room.z,y:room.y});return room};
 const carState=c=>({cls:c.clsId,colour:c.bodyMat.color.getHex(),finish:c.style?.finish||null,x:c.x,z:c.z});
 const describe=()=>{
   const s=Storage.load(),freshLife=Object.create(Life.prototype);freshLife.load();
   const fresh={car:new Car(),region:true,heightAt:()=>0};restoreCar.call(fresh,s,{},applyStyle);
   const freshGarage=new Garages({w:fresh,data:freshLife.data});
   const active=carState(fresh.car),kept=freshGarage.kept.map(r=>({cls:r.cls,colour:r.colour,finish:r.style?.finish||null,fuel:r.fuel}));
   const match=(q)=>q.cls===owned&&q.colour===color;
   return {active,kept,matchingOwnedSnapshotCount:Number(match(active))+kept.filter(match).length,loanRecognized:freshGarage.lent,
     persistedFuel:freshLife.data.me.fuel,live:{active:carState(w.car),kept:l.garages.kept.length,loan:l.garages.lent},
     wallet:JSON.parse(store.getItem(p.saveEntry().key)).credits,bank:JSON.parse(store.getItem(p.saveEntry().key)).bank,
     lastNote:notes.at(-1)||null,claimedKerb:notes.some(t=>/It is at the kerb/.test(t)),pendingTimers:ctime.pending(),valetResponses:[...valets],writes:[...writes]};
 };
 return {w,l,p,h,store,lifeKey,worldKey,denied,writes,notes,run,advance:ms=>run(()=>ctime.advance(ms)),enter,describe};
}
function park(){const f=fixture(),room=f.enter();assert.ok(room.spots.some(s=>s[4]==='park:in'));f.run(()=>room.use('park:in'));return {f,room};}
function parkAndFetch({carX=80,road=true}={}){
 const f=fixture({carX,road}),room=f.enter();
 f.run(()=>room.use('park:in'));assert.equal(f.w.save(),true);
 f.writes.length=0;f.notes.length=0;
 assert.ok(room.spots.some(s=>s[4]==='park:0'));f.run(()=>room.use('park:0'));
 return f;
}
const {f:parked}=park(),parkInterrupted=parked.describe();
assert.equal(parked.w.save(),true);const parkAfterWorldSave=parked.describe();
const manual=park(),manualResult=manual.f.w.manualSave(),parkAfterManualSave=manual.f.describe();
const far=parkAndFetch(),fetchBeforeFade=far.describe();far.advance(700);const fetchAfterFirstFade=far.describe();far.advance(700);const fetchAfterSecondFade=far.describe();
const near=parkAndFetch({carX:10});near.advance(2200);const nearbyAfterAllFades=near.describe();assert.equal(near.w.save(),true);const nearbyAfterWorldSave=near.describe();
const missing=parkAndFetch({road:false});missing.advance(2200);const noRoadAfterAllFades=missing.describe();
const reject=fixture({carX:220});const rh=reject.enter();reject.run(()=>rh.use('park:in'));const rejectedFarPark=reject.describe();
const fail=fixture();const fr=fail.enter();fail.denied.add(fail.lifeKey);fail.run(()=>fr.use('park:in'));assert.equal(fail.w.save(),true);const lifeWriteFailureAfterWorldSave=fail.describe();
const manualFail=fixture();const mf=manualFail.enter();manualFail.run(()=>mf.use('park:in'));manualFail.denied.add(manualFail.worldKey);const manualFailResult=manualFail.w.manualSave(),manualFailAfter=manualFail.describe();
const result={scope:'Actual parking room/action, vehicle model, Garages/Life/Homes/Shell/StreetPlay/GeoWorld save and Storage readers; exact GeoWorld.open car restore statement; synthetic timer/road/canvas/storage only. No network or browser.',
 sourceIdentity:{auditedSourceCommit:'3830ca4ffcbfe3ffd0a1e378636a6d6fbea55492',files:src.length,modules:src},
 parkInterrupted,parkAfterWorldSave,manualResult,parkAfterManualSave,fetchBeforeFade,fetchAfterFirstFade,fetchAfterSecondFade,nearbyAfterAllFades,nearbyAfterWorldSave,noRoadAfterAllFades,rejectedFarPark,lifeWriteFailureAfterWorldSave,manualFailResult,manualFailAfter};
console.log(JSON.stringify(result,null,2));
for(const s of [parkAfterWorldSave,parkAfterManualSave,fetchBeforeFade,fetchAfterSecondFade,nearbyAfterWorldSave,rejectedFarPark])assert.equal(s.matchingOwnedSnapshotCount,1,'normal or rejected control must retain exactly one owned class/colour snapshot');
assert.equal(manualResult.ok,true);assert.equal(manualFailResult.ok,false);
assert.equal(parkInterrupted.live.kept,1);assert.equal(fetchAfterFirstFade.live.kept,0);assert.equal(fetchAfterSecondFade.active.cls,owned);
assert.equal(result.rejectedFarPark.lastNote,'Your car is not outside. Bring it to the front door first');
for(const s of [parkInterrupted,parkAfterWorldSave,fetchAfterFirstFade,fetchAfterSecondFade,noRoadAfterAllFades,lifeWriteFailureAfterWorldSave]){assert.equal(s.wallet,700);assert.equal(s.bank,125);}
if(process.argv.includes('--enforce')){
 const failures=[
  [parkInterrupted.matchingOwnedSnapshotCount===1,'park action must persist exactly one owned vehicle'],
  [fetchAfterFirstFade.matchingOwnedSnapshotCount===1,'interrupted fetch must preserve exactly one owned vehicle'],
  [nearbyAfterAllFades.matchingOwnedSnapshotCount===1,'nearby retrieval must persist coherently even without a valet callback'],
  [noRoadAfterAllFades.matchingOwnedSnapshotCount===1,'missing road must defer transfer or persist one owned vehicle'],
  [!noRoadAfterAllFades.claimedKerb,'missing road must not announce successful arrival'],
  [lifeWriteFailureAfterWorldSave.matchingOwnedSnapshotCount===1,'failed Life write must not persist replacement before owned car is retained'],
  [manualFailAfter.matchingOwnedSnapshotCount===1,'failed later manual checkpoint cannot leave contradictory parking state']
 ].filter(([ok])=>!ok).map(([,message])=>message);
 assert.deepEqual(failures,[],'parking transfer invariants');
}
