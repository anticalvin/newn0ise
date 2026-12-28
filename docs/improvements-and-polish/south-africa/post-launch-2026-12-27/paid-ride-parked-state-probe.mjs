import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {resolve,relative} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'),rel='projects/templates/open-world/',imported=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))imported.add(p);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href),noop=()=>{};
const ctx2d=new Proxy({}, {get(_,p){if(p==='measureText')return ()=>({width:150});return noop;},set:()=>true});
globalThis.document={baseURI:'https://fixture.invalid/',createElement(tag){assert.equal(tag,'canvas');return {width:0,height:0,getContext:()=>ctx2d};}};
globalThis.fetch=()=>{throw Error('No network allowed in fixture')};
const {Rides}=await imp(rel+'rides.js'),{Car}=await imp(rel+'vehicle.js'),{RegionFrame,fromLatLon}=await imp(rel+'georef.js'),{GeoWorld}=await imp(rel+'manager.js'),{Daily}=await imp(rel+'daily.js'),{Life}=await imp(rel+'life.js'),{StreetPlay}=await imp(rel+'streetplay.js'),{Storage}=await imp(rel+'data.js'),{applyStyle}=await imp(rel+'style.js');
const round=n=>Math.round(n*1e6)/1e6;
const dist=(f,o,ll)=>{const p=f.toLocal(ll.lat,ll.lon);return round(Math.hypot(p.x-o.x,p.z-o.z));};
const point=(f,o)=>f.toLatLon(o.x,o.z);
const startLL={lat:-33.9,lon:18.5},utm=fromLatLon(startLL.lat,startLL.lon);
function snap(w){const c=w.car;return {x:round(c.x),z:round(c.z),cls:c.clsId,colour:c.bodyMat.color.getHex(),finish:c.style?.finish||null,style:c.style?structuredClone(c.style):null,harm:c.harm?{...c.harm}:null,power:c.power,toe:c.toe,off:c.off,vis:c.root.visible};}
const measurements=[];
for(const [dx,dz] of [[0,0],[1000,2000],[-5000,8000]]) for(const end of ['arrive','early-exit','cancel']) for(const damaged of [false,true]){
 const rows=new Map(),notes=[],cards=[];globalThis.localStorage={getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,String(v)),removeItem:k=>rows.delete(k)};
 const entry=new RegionFrame(utm.zone,Math.round(utm.e/1000)*1000,Math.round(utm.n/1000)*1000),later=new RegionFrame(utm.zone,entry.e0+dx,entry.n0-dz);
 const p={x:100,z:200},p2={x:1000,z:200},park={x:80,z:215},parkLL=point(entry,park),dest=point(entry,p2),from=point(entry,p);
 const w=Object.create(GeoWorld.prototype),l=Object.create(Life.prototype),play=Object.create(StreetPlay.prototype);
 const llRoute=[[from.lon,from.lat],[dest.lon,dest.lat]];
 Object.assign(w,{ready:true,regionKey:'fixture-a',region:{name:'Fixture A'},frame:entry,home:null,driving:false,walker:{...p,y:0,yaw:0},car:new Car(),tour:{},play,life:l,
 a:{session:{has:k=>k==='geo'},env:{p:{time:9}},cam:{dist:7,yaw:0},map:{load:async()=>{},router:{route:async()=>({points:llRoute,metres:900,seconds:90})}},ui:{brand:noop}},
 shell:{card:(...p)=>cards.push(p),note:t=>notes.push(t)},sim:{serialize:()=>[]},edits:{},broken:{},storeStates:{},storeActive:false,brawl:{holster:noop,arsenal:{snapshot:()=>({ammo:{}})}},groundAt:()=>0,resolve:(x,z)=>({x,z}),say:t=>notes.push(t)});
 Object.assign(l,{w,data:{done:{},towns:{},cities:{},me:{fuel:.42,seen:{}},cases:{}}});l.daily=Object.assign(Object.create(Daily.prototype),{l,w});l.rides=new Rides(l);
 Object.assign(play,{w,record:{credits:300,bank:90,completed:2,best:{}},close:noop});
 const c=w.car;c.setClass('estate');c.setHue(.23);applyStyle(c,{colour:'sea',finish:'matte',rims:'bronze'});Object.assign(c,{...park,y:0,yaw:.7,harm:damaged?{hp:42,toe:.033}:null,power:damaged?.48:1,toe:damaged?.033:0,off:damaged});c.root.visible=true;
 const initial=snap(w);assert.ok(w.save());assert.ok(l.save());l.rides.list=[{...dest,n:'Fixture destination',fare:20}];await l.rides.go(0);
 assert.equal(w.play.record.credits,280);assert.equal(c.clsId,'taxi');assert.ok(l.rides.prev);assert.equal(w.driving,true);
 // Simulate progression of the taxi to a distinct point while preserving the native Trip at(s).
 // For changed-frame rows execute the actual frameCheck method. The async streaming method is instrumented:
 // real RegionFrame rebasing and active-taxi transform change, but no external map/road stream.
 l.rides.on.s=end==='arrive'?l.rides.trip.L:350;let q=l.rides.trip.at(l.rides.on.s);Object.assign(c,q);Object.assign(w.walker,q);
 if(dx||dz){
   w.manifest={regions:{'fixture-a':{bbox:[-34,18.4,-33.8,18.6]},'fixture-b':{bbox:[-34,18.4,-33.8,18.6]}}};
   w.regionAtLL=()=> 'fixture-b';
   w.setFrame=async(lat,lon,want)=>{w.frame=later;w.regionKey=want;w.region={name:'Fixture B'};const v=later.toLocal(lat,lon);Object.assign(c,{...v,speed:0});Object.assign(w.walker,v);};
   w.frameCheck();await Promise.resolve();await Promise.resolve();
   assert.equal(w.frame,later);assert.equal(w.driving,true);assert.equal(w.ready,true);
   l.rides.place();q=l.rides.trip.at(l.rides.on.s);Object.assign(c,q);Object.assign(w.walker,q);
 }
 const expectedRideLatLon=w.frame.toLatLon(c.x,c.z);
 assert.ok(w.save());const mid=Storage.load();const midDrift=dist(w.frame,mid.car,parkLL);
 if(end==='cancel'){l.rides.cancel();assert.ok(w.save());}else l.rides.end(end==='arrive');
 assert.equal(w.driving,false);assert.equal(l.rides.prev,null);assert.equal(c.clsId,'estate');assert.equal(c.bodyMat.color.getHex(),initial.colour);assert.deepEqual(c.style,initial.style);assert.equal(w.play.record.credits,280);assert.equal(w.play.record.bank,90);assert.equal(l.data.me.fuel,.42);
 const saved=Storage.load(),after=snap(w),drift=dist(w.frame,c,parkLL),savedDrift=dist(w.frame,saved.car,parkLL),walkerDrift=dist(w.frame,w.walker,expectedRideLatLon);
 const state={scenario:end,frameOffset:[dx,dz],damaged,initial,after,mid:{region:mid.region,parkDriftM:midDrift},saved:{region:saved.region,parkDriftM:savedDrift},parkDriftM:drift,walkerDriftM:walkerDrift,credits:w.play.record.credits,bank:w.play.record.bank,fuel:l.data.me.fuel,rideEvent:l.event,arrived:cards.some(q=>q[1]==='You are here'),notes};
 if(!dx&&!dz){assert.ok(drift<.001);assert.ok(midDrift<.001);}else assert.ok(Math.abs(drift-Math.hypot(dx,dz))<.002);
 if(!damaged){assert.equal(after.power,1);assert.equal(after.harm,null);}else {assert.equal(after.harm,null);assert.equal(after.power,1);assert.equal(after.toe,0);assert.equal(after.off,false);}
 if(end!=='cancel')assert.ok(walkerDrift<3);assert.equal(savedDrift,drift);
 measurements.push(state);
}
const blob=p=>{const b=readFileSync(resolve(root,p));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
console.log(JSON.stringify({scope:'Actual Rides go/place/end/cancel, real Car class switches, RegionFrame WGS84/UTM, manager frameCheck callback and native Storage/Game save, Daily fare debit and Life/StreetPlay save. Synthetic route/coordinate origins and mock async setFrame streaming only; fake canvas, in-memory localStorage; no GPU/map/network/user data. Arrival invokes terminal method directly; no simulated full trip.',measurements,source:[...imported].sort().map(path=>({path,blob:blob(path)}))},null,2));
