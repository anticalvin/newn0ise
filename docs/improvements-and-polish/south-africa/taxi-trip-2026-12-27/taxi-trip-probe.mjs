// Source-backed headless passenger trip. No browser/real route data.
// node taxi-trip-probe.mjs /path/to/newn0ise [--enforce]
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const root=resolve(process.argv.slice(2).find(a=>!a.startsWith('--'))||'.');
const dir=resolve(root,'projects/templates/open-world');
const { Rides }=await import(pathToFileURL(resolve(dir,'rides.js')));
const manager=readFileSync(resolve(dir,'manager.js'),'utf8');
const daily=readFileSync(resolve(dir,'daily.js'),'utf8');
// Bind only the exact existing manager branch and save projection to an isolated world.
const rideLine=manager.split('\n').find(l=>l.includes('this.life.rides.step(dtc); w.x = this.car.x'));
assert.ok(rideLine,'manager ride branch changed; update fixture to drive the actual entry point');
const tick=Function('dtc','w',rideLine.trim().replace(/^else /,''));
const saveBody=manager.match(/\n  save\(\) \{\n[\s\S]*?\n  }\n/);
assert.ok(saveBody,'save method changed');
const store={v:null}, Storage={load:()=>null,save:v=>{store.v=structuredClone(v);return true}};
const save=Function('Storage', 'return ({'+saveBody[0]+'}).save')(Storage);
const spendLine=daily.split('\n').find(l=>l.includes('  spend(n) {'));
assert.ok(spendLine,'Daily.spend changed');
const spend=Function('return ({'+spendLine+'}).spend')();
const route={points:[[0,0],[200,0]],metres:200,seconds:20};
function fixture(){
 const seen={notes:[],card:[],paid:0,saved:[],goto:[],fade:null};
 const w={ready:true,active:true,home:null,driving:false,origin:{x:0,z:0},regionKey:'fixture',edits:{},broken:{},storeStates:{},storeActive:false,
  walker:{x:0,z:0,y:0,yaw:0,vx:0,vz:0,vy:0},
  car:{clsId:'coupe',hue:.3,x:1000,y:0,z:80,yaw:1,speed:0,pitch:0,roll:0,wheelSpin:0,root:{visible:true},style:null,bodyMat:{color:{v:12345,getHex(){return this.v},set(v){this.v=v},setHex(v){this.v=v}}},
   setClass(v){this.clsId=v},setHue(v){this.hue=v}},
  play:{record:{credits:100},close(){},save(){}},shell:{note(s){seen.notes.push(s)},card(n,msg){seen.card.push([n,msg])},fade(fn){seen.fade=fn}}, say(){},
  a:{cam:{dist:4,yaw:0},map:{load:async()=>{},router:{route:async()=>route}},env:{p:{time:9},set(o){Object.assign(this.p,o)}}},
  sim:{actors:new Map(),serialize:()=>[]},tour:{},frame:{toLocal:(lat,lon)=>({x:lon,z:lat})},graph:{nearest:()=>null},brawl:{holster(){}},
  latLon(){return {lat:this.walker.z,lon:this.walker.x}},groundAt:()=>0,resolve:(x,z)=>({x,z}),tilePending:()=>false,exec(v){seen.goto.push(v)},
  save(){save.call(this);seen.saved.push(structuredClone(store.v))}};
 const l={w,event:null,save(){},pay(v){w.play.record.credits+=v;seen.paid-=v}};
 l.daily={w,l,get cash(){return w.play.record.credits},spend};
 const r=l.rides=new Rides(l); w.life=l;
 r.list=[{n:'Market',lat:0,lon:200,fare:20}];
 return {w,l,r,seen};
}
const position=w=>({x:+w.walker.x.toFixed(2),z:+w.walker.z.toFixed(2),carX:w.car.x,carZ:w.car.z,class:w.car.clsId,driving:w.driving});
async function finish(hz){
 const {w,l,r,seen}=fixture();await r.go(0);const boarding=position(w);w.save();const during=seen.saved.at(-1).car;
 for(let i=0;i<hz*180&&r.on;i++)tick.call(w,1/hz,w.walker);
 assert.equal(l.event,'ride');assert.equal(r.on,null);assert.equal(w.car.clsId,'coupe');assert.equal(seen.paid,20);
 const immediate=position(w), firstDestination=seen.saved.at(-1);w.save();const after=seen.saved.at(-1);
 return {hz,boarding,during,immediate,finishSave:{lat:firstDestination.lat,lon:firstDestination.lon},nextSave:{lat:after.lat,lon:after.lon},paid:seen.paid};
}
async function awaitBoundary({cancel=false,shortCash=false}={}){
 const {w,r,seen}=fixture(); let unlock;w.a.map.load=()=>new Promise(ok=>{unlock=ok});
 const p=r.go(0);assert.equal(r.wait,true);
 if(cancel)r.cancel();
 if(shortCash)w.play.record.credits=5;
 unlock();await p;
 return {cancel,shortCash,credit:w.play.record.credits,charged:seen.paid,on:!!r.on,driving:w.driving,class:w.car.clsId,notes:seen.notes};
}
async function skipBoundary(){
 const {w,l,r,seen}=fixture();await r.go(0);r.skip();assert.ok(seen.fade);r.cancel();seen.fade();
 return {cancelled:!r.on,lateGoto:seen.goto,clock:w.a.env.p.time,claimedRide:l.event,credit:w.play.record.credits};
}
const arrivals=await Promise.all([20,60,120].map(finish));
const pendingCancel=await awaitBoundary({cancel:true}), fundsChanged=await awaitBoundary({shortCash:true}),skipAfterCancel=await skipBoundary();
const result={scope:'Actual Rides and Trip methods, source-extracted GeoWorld passenger branch/save method and Daily.spend with deterministic fixture world and route',arrivals,pendingCancel,fundsChanged,skipAfterCancel};
console.log(JSON.stringify(result,null,2));
if(process.argv.includes('--enforce')){
 for(const a of arrivals){assert.ok(Math.hypot(a.immediate.x-a.finishSave.lon,a.immediate.z-a.finishSave.lat)<.1,'walker remains at resolved taxi arrival');assert.equal(a.during.cls,'coupe','save stores actual owner car class, not temporary taxi/default')}
 assert.equal(pendingCancel.on,false,'cancelled route cannot board later');assert.equal(fundsChanged.on,false,'refused fare cannot board');assert.equal(skipAfterCancel.lateGoto.length,0,'cancelled ride cannot complete a late skip');
}
