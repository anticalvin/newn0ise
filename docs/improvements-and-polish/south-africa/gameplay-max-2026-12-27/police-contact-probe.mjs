// Headless game-state fixture. Import project code, not a reimplementation.
// node police-contact-probe.mjs [repository root] [--enforce]
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const root = resolve(process.argv.slice(2).find(arg => !arg.startsWith('--')) || '.');
const src = file => import(pathToFileURL(resolve(root, 'projects/templates/open-world', file)));
const { Custody } = await src('custody.js'), { contact } = await src('struggle.js');
const { Rescue, Purse } = await src('rescue.js');
const { Cuffing } = await src('cuff.js');
function room(x=1, y=0, barrier=false, seen=true) {
 const officer = { ac:{ pos:{x,y,z:0}, hp:100, alive:true, intent:{}, character:{}, brain:{} }, alive:true, who:{x,y,z:0} };
 const obs = { panels:0,paid:0,queries:0,events:[],saved:0 };
 const w = { origin:{x:0,z:0}, walker:{x:0,y:0,z:0,yaw:0,speed:0,onGround:true}, a:{player:{alive:true,hp:100},character:{},cam:{pitch:0}},
   play:{record:{credits:600}}, indoors:{H:null,stations:{on:false}}, shell:{talk(){obs.panels++}},
   police:{officers:[officer],stars:1,seen,units:[],bulletin:{},standDown(){}}, sim:{time:10}, brawl:{}, driving:false,
   solidAt(){obs.queries++;return barrier}, cover:{between(){obs.queries++;return barrier}},
   resolve(x,z){obs.queries++;return barrier?{x:0,z:0}:{x,z}}, groundAt(){return 0},
   life:{pay(amount){obs.paid-=amount;w.play.record.credits+=amount},save(){obs.saved++}},
   say(message){obs.events.push(message)} };
 return {w,o:officer,obs,law:new Custody({w,me:{}})};
}
function stop(x,y,wall,seen,down=false) {
 const {w,o,obs,law}=room(x,y,wall,seen);
 if(down)w.ko={down:true};
 const allowedContact=contact(w,o,false);
 law.update(1/60);
 return {allowedContact,modal:obs.panels,asked:law.asked};
}
function recovery(x,y,wall,seen,hz) {
 const {w,obs}=room(x,y,wall,seen);
 const r=Object.assign(Object.create(Rescue.prototype),{w,purse:new Purse(),law:{o:null,t:0},stats:{frisked:0}});
 for(let i=0;r.law && i<hz*12;i++)r.frisk(1/hz);
 return {cashTaken:obs.paid,completed:!r.law,sawFarewell:!!obs.events.length};
}
function escort(hz, removeActor=false, playerDown=false) {
 const {w,o,obs,law}=room(11,0,true,false); const ends=[];
 const c=new Cuffing(law,o,{x:10,z:0,yaw:0},broken=>ends.push(broken?'interrupted':'book'));
 let peakSnap=0, seatedDistance=null, current=0;
 const old={x:o.ac.pos.x,z:o.ac.pos.z};
 for(let i=0;i<hz*22 && !c.over;i++){
   if(i===hz){if(removeActor)w.police.officers.length=0;if(playerDown)w.ko={down:true};}
   // A live officer gets an ordinary AI update; a retired actor receives none.
   if(w.police.officers.includes(o))o.ac.sentry(1/hz);
   peakSnap=Math.max(peakSnap,Math.hypot(o.ac.pos.x-old.x,o.ac.pos.z-old.z)); Object.assign(old,o.ac.pos);
   const before=c.at; c.step(1/hz); if(before==='walk' && c.at==='seat' && c.D)seatedDistance=Math.hypot(w.walker.x-c.D.x,w.walker.z-c.D.z);
   current=i+1;
 }
 c.step(1/hz);
 return {ends,displayedSnap:+peakSnap.toFixed(2),seatDistance:seatedDistance==null?null:+seatedDistance.toFixed(2),seconds:+(current/hz).toFixed(2)};
}
const stopSamples={adjacent:stop(1,0,false,true),wall:stop(1,0,true,false),wrongFloor:stop(1,4,false,false),down:stop(1,0,false,true,true)};
const rows=[20,60,120].map(hz=>({hz,reachableRecovery:recovery(1,0,false,true,hz),blockedRecovery:recovery(30,3,true,false,hz),blockedEscort:escort(hz),removedEscort:escort(hz,true),interruptedEscort:escort(hz,false,true)}));
assert.equal(stopSamples.adjacent.modal,1,'control: an ordinary stop is still reachable');
assert.equal(stopSamples.down.modal,0,'control: no stop while down');
assert.equal(stopSamples.wall.allowedContact,false);assert.equal(stopSamples.wrongFloor.allowedContact,false);
for(const r of rows) {
 assert.equal(r.reachableRecovery.cashTaken,600);assert.ok(r.reachableRecovery.completed && r.blockedRecovery.completed);
 assert.deepEqual(r.interruptedEscort.ends,['interrupted'],'control: incapacitation cancels custody once');
}
console.log(JSON.stringify({stopSamples,rows},null,2));
if(process.argv.includes('--enforce')){
 assert.equal(stopSamples.wall.modal,0,'no conversation through obstruction');assert.equal(stopSamples.wrongFloor.modal,0,'no conversation through floor');
 for(const r of rows) {
   assert.equal(r.blockedRecovery.cashTaken,0,'no cash transfer without actual interaction');
   assert.equal(r.removedEscort.ends.includes('book'),false,'retired officer cannot finish custody');
   assert.ok(r.blockedEscort.displayedSnap<1,'do not visibly teleport participant');
   assert.ok(r.blockedEscort.seatDistance==null || r.blockedEscort.seatDistance<1.5,'seat animation requires a reached car');
 }
}
