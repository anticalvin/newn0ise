import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {resolve,relative} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'),rel='projects/templates/open-world/',imported=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const k=relative(root,fileURLToPath(r.url));if(!k.startsWith('..')&&!k.startsWith('node_modules/'))imported.add(k);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href),noop=()=>{};
const ctx2d=new Proxy({}, {get(_,p){if(p==='measureText')return ()=>({width:150});return noop;},set:()=>true});globalThis.document={baseURI:'https://fixture.invalid/',createElement(tag){assert.equal(tag,'canvas');return {width:0,height:0,getContext:()=>ctx2d};}};
globalThis.fetch=()=>{throw Error('No network permitted');};
const {Daily}=await imp(rel+'daily.js'),{Life}=await imp(rel+'life.js'),{StreetPlay}=await imp(rel+'streetplay.js'),{GeoWorld}=await imp(rel+'manager.js'),{PETROL,tank}=await imp(rel+'daily-rules.js');
const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),src=[...imported].sort().map(path=>({path,blob:sha(readFileSync(resolve(root,path)))}));
const f6=x=>+x.toFixed(6),litres=x=>f6(x*tank('sedan'));
function fixture(cash=500){const rows=new Map(),writes=[],notes=[],fail=new Set();
 globalThis.localStorage={getItem:k=>rows.get(k)??null,setItem(k,v){if(fail.has(k)){writes.push({k,ok:false});throw Error('synthetic store failure');}rows.set(k,String(v));writes.push({k,ok:true});},removeItem:k=>rows.delete(k)};
 const w=Object.create(GeoWorld.prototype),l=Object.create(Life.prototype),p=Object.create(StreetPlay.prototype),d=Object.create(Daily.prototype);
 Object.assign(w,{ready:true,loading:false,mode:'play',god:false,profile:null,region:true,regionKey:'fixture',frame:{toLatLon:(x,z)=>({lat:z,lon:x})},home:null,driving:true,origin:{x:0,z:0},walker:{x:0,z:0,y:0,yaw:0},tour:{},car:{clsId:'sedan',x:0,z:0,y:0,yaw:0,hue:.2,aLong:0,speed:0,bodyMat:{color:{getHex:()=>0x333333}}},play:p,life:l,
 a:{session:{has:key=>key==='geo'},env:{p:{time:11}},hap:noop},shell:{talk(...args){notes.push({talk:args[0]});},note(t){notes.push({note:t});}},sim:{serialize:()=>[]},edits:{},broken:{},storeStates:{},storeActive:false,brawl:{arsenal:{snapshot:()=>({ammo:{}})}},say(t){notes.push({say:t});}});
 Object.assign(l,{w,data:{done:{},towns:{},cities:{},cases:{},me:{fuel:.4,seen:{},outfit:-1,nights:0,fridge:[]}},daily:d,rides:{prev:null,on:null}});
 Object.assign(p,{w,record:{credits:cash,bank:0,completed:0,best:{}},panel:null,close:noop});
 Object.assign(d,{l,w,held:null,pump:null,last:null,warned:false});
 const lifeKey=l.saveEntry().key,playKey=p.saveEntry().key;
 assert.equal(l.save(),true);assert.equal(w.save(),true);writes.length=0;
 function start(a='200'){d.forecourt({x:0,z:0,name:'Fixture fuel stop',attendant:'Attendant'});d.act('fuel:'+a);}
 function tick(n,dt){for(let i=0;i<n;i++)d.stepFuel(dt);}
 function report(){const fresh=Object.create(Life.prototype);fresh.load();const persisted=JSON.parse(rows.get(playKey)),liveL=litres(d.me.fuel),saveL=litres(fresh.data.me.fuel);
 return {live:{cash:p.record.credits,litres:liveL,pump:d.pump?{litres:f6(d.pump.litres),want:f6(d.pump.want),paid:f6(d.pump.paid),owe:f6(d.pump.owe)}:null},reopened:{cash:persisted.credits,litres:saveL},cashFuelDelta:{liveCashSpent:cash-p.record.credits,liveFuelAdded:f6(liveL-18),savedCashSpent:cash-persisted.credits,savedFuelAdded:f6(saveL-18)},writes:[...writes],notes:[...notes]};}
 return {w,l,p,d,start,tick,report,lifeKey,playKey,fail,writes};
}
const a=fixture();a.start();a.tick(30,1/60);const beforeCancel=a.report();a.w.car.speed=.7;a.tick(1,1/60);const driveAway=a.report();assert.equal(a.w.save(),true);const driveAwayAfterAutosave=a.report();
const b=fixture();b.start();b.tick(30,1/60);assert.equal(b.w.save(),true);const autosaveMidPump=b.report();
const c=fixture();c.start();c.tick(180,1/60);const normalComplete=c.report();
const e=fixture();e.start();e.tick(30,1/60);const manualCheckpoint=e.w.manualSave(),manualDuring=e.report();
const d=fixture();d.start();d.tick(30,1/60);d.w.driving=false;d.tick(1,1/60);const stepOut=d.report();assert.equal(d.w.save(),true);const stepOutAfterAutosave=d.report();
const z=fixture(0);z.start('full');z.tick(120,1/60);const noFunds=z.report();
const f=fixture();f.start();f.tick(30,1/60);f.fail.add(f.lifeKey);const manualFailure=f.w.manualSave(),failedManual=f.report(); // proves explicit rollback, not auto-save atomicity
const report={scope:'Actual Daily forecourt/act/fuel/stepFuel, Life save/load, StreetPlay save, GeoWorld periodic-save method & manual checkpoint. Synthetic Map, stationery simulated car, UI close/talk stubs, no network/browser or player data.',tank:tank('sedan'),petrol:PETROL,beforeCancel,driveAway,driveAwayAfterAutosave,autosaveMidPump,normalComplete,manualCheckpoint,manualDuring,stepOut,stepOutAfterAutosave,noFunds,manualFailure,failedManual,source:src};
console.log(JSON.stringify(report,null,2));
