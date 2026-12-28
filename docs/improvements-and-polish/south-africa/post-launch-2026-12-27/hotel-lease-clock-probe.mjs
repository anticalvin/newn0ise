import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {resolve,relative} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {registerHooks} from 'node:module';
const root=resolve(process.argv[2]||'.'),rel='projects/templates/open-world/',imported=new Set();
registerHooks({resolve(spec,ctx,next){const r=next(spec,ctx);if(r.url.startsWith('file:')){const p=relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))imported.add(p);}return r;}});
const imp=p=>import(pathToFileURL(resolve(root,p)).href),noop=()=>{};
const {Hotels,rate}=await imp(rel+'hotel.js'),{Indoors}=await imp(rel+'indoors.js'),{floorPlan,flatPlan,place}=await imp(rel+'insides.js'),{Daily}=await imp(rel+'daily.js'),{Life}=await imp(rel+'life.js'),{Belongings}=await imp(rel+'belongings.js');
const n=x=>+x.toFixed(6);
function fixture({seed=2,hour=20,clock=23.75,cash=4000}={}){
 const dialogs=[],notes=[],calls=[],saved=[],F={w:18,d:13,door:0,hotel:true};
 const I={id:100000+seed,seed,kind:'flats',F,h:24,floors:7,hotel:'Fixture Hotel'};
 const w={dayRate:1,a:{env:{p:{time:hour},set(o){Object.assign(this.p,o);}},player:{hp:80,maxHp:120}},play:{record:{credits:cash},refresh:noop,save(){calls.push('pay-save')},close:noop},shell:{talk(...x){dialogs.push(x)},note(x){notes.push(x)},fade(f){f()},card:noop},say(x){notes.push(x)},nightfall:noop,tiles:new Map(),tour:{mode:false},focus:()=>({x:0,z:0}),origin:{x:0,z:0},home:null,driving:false,save:noop};
 const life=Object.create(Life.prototype),daily=Object.create(Daily.prototype),i=Object.create(Indoors.prototype);
 Object.assign(life,{w,data:{me:{nights:0,goods:{clock},fuel:.62,seen:{}}},daily,gyms:{rested:noop},save(){saved.push(structuredClone(this.data))}});
 Object.assign(daily,{w,l:life});daily.own=new Belongings(daily);daily.own.slow=100000; // suppress unrelated loose-street geometry search only
 Object.assign(i,{w,H:{I,level:0,name:'Fixture Hotel'},ride(level,room){calls.push({ride:level,id:room.id})}});w.life=life;
 const H=new Hotels(i);daily.own.update(.016); // actual native tracker establishes previous display hour
 function snap(){H.desk();const L=i.log(I.id),room=L.room??null,d=dialogs.at(-1);return {displayHour:w.a.env.p.time,elapsedGoodsHours:n(daily.goods.d.clock),day:i.day,room,credit:w.play.record.credits,deskActions:d[3].map(a=>a[0]),lastNote:notes.at(-1)??null,booked:H.stats.booked,paidSaveCount:calls.filter(x=>x==='pay-save').length};}
 function advance(h){w.a.env.p.time=(w.a.env.p.time+h)%24;daily.own.update(.016);return snap();}
 function bedspots(room){i.H.level=room.level;const P=floorPlan(I.kind,F,seed,room.level,I.h),U=P.units.find(u=>u.id===room.id);assert.ok(U);place(P,flatPlan(U),U.cx,U.cz,U.s);const result=H.spots(P).length;i.H.level=0;return result;}
 return {w,i,H,I,snap,advance,bedspots,calls,saved};
}
const rows=[];for(const seed of [2,13,54]){
 for(const [scenario,hour,clock,advance,expires] of [['early-boundary',20,23.75,.5,true],['early-control',20,1,.5,false],['overnight-late',23.5,1,12.5,false]]){
   const f=fixture({seed,hour,clock}),before=f.snap();assert.equal(before.room,null);f.H.act('book');const booked=f.snap(),fee=rate(seed,7);assert.ok(booked.room);assert.equal(booked.credit,4000-fee);assert.equal(booked.paidSaveCount,1);assert.match(booked.lastNote,/until the morning/);
   const bedBefore=f.bedspots(booked.room);assert.ok(bedBefore>0);
   f.H.act('book');assert.equal(f.snap().credit,booked.credit,'same-day duplicate does not debit');
   f.H.act('up');assert.deepEqual(f.calls.at(-1),{ride:booked.room.level,id:booked.room.id});
   const after=f.advance(advance);assert.equal(after.room===null,expires);assert.equal(after.credit,booked.credit);
   const bedAfter=f.bedspots(booked.room);assert.equal(bedAfter,expires?0:bedBefore);
   const count=f.calls.length;f.H.act('up');const canRide=f.calls.length>count;assert.equal(canRide,!expires);
   if(expires){f.H.act('book');assert.equal(f.snap().credit,4000-2*fee);}else{f.H.act('book');assert.equal(f.snap().credit,4000-fee);}
   rows.push({seed,scenario,fee,before,booked,after,bedBefore,bedAfter,canRide,rebooked:f.snap()});
 }
 const insufficient=fixture({seed,cash:1});insufficient.H.act('book');const refused=insufficient.snap();assert.equal(refused.room,null);assert.equal(refused.credit,1);assert.equal(refused.paidSaveCount,0);rows.push({seed,scenario:'insufficient',refused});
}
const blob=p=>{const b=readFileSync(resolve(root,p));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
console.log(JSON.stringify({scope:'Native booking, payment, reception, floor/room generation and bed-spot lookup, actual day/log and Belongings.update/Goods elapsed clock. Isolated synthetic fictional hotel, display-hour updates supplied by fixture, UI and ride callback instrumented; no real persistence, rendering, travel, actual hotel or user data.',rows,source:[...imported].sort().map(path=>({path,blob:blob(path)}))},null,2));
