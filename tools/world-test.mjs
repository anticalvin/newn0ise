// World services (ownership/garage, handset messages, stations/radio/mix/score), headless against the real First Light Session.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {makeDistrict,MISSION} from '../projects/templates/first-light/district.js';
import {Session,ground} from '../projects/templates/first-light/simulation.js';
import {newSet} from '../projects/templates/first-light/encounters.js';
import {makeLiving} from '../projects/templates/first-light/living.js';
import {makeWorld,execWorldAuthored,DEFAULT_STATIONS,DEFAULT_PARTS,DEFAULT_MESSAGES} from '../projects/templates/first-light/world.js';
import {checkStation,noteAt,stepAt,stepLen,renderStation,toWav,exportPack,Mixer} from '../src/core/station.js';
import {checkPart} from '../src/core/ownership.js';
import {checkMessage} from '../src/core/handset.js';

const mk=(world=makeWorld(true))=>{const s=new Session(makeDistrict(),MISSION,null,{encounters:newSet(),living:makeLiving(true),world});s.peds=s.peds.filter(p=>p.temp||['ped.shopkeeper','ped.regular','ped.jogger'].includes(p.id));return s};
const at=(s,x,z)=>Object.assign(s.player,{x,z,y:ground(x,z),vx:0,vz:0,vy:0,grounded:true});
const run=(s,sec)=>{for(let i=0;i<Math.round(sec*60);i++)s.step(1/60,{})};
const car=s=>s.vehicles.find(v=>v.id==='car.player');
const ex=(s,c)=>(c.cmd.startsWith('garage.')?s.garage:c.cmd.startsWith('phone.')?s.handset:c.cmd.startsWith('radio.')?s.station:null).exec(c);
const toGarage=s=>at(s,-27,16);

test('shipped parts, messages and stations validate; the format is versioned',()=>{
  for(const p of DEFAULT_PARTS)assert.deepEqual(checkPart(p),[],p.id);for(const m of DEFAULT_MESSAGES)assert.deepEqual(checkMessage(m),[],m.id);for(const s of DEFAULT_STATIONS)assert.deepEqual(checkStation(s),[],s.id);
  const w=makeWorld(true);assert.equal(w.stations.doc.format,'n0ise.stations');assert.equal(w.parts.doc.version,1);assert.equal(exportPack(w).format,'n0ise.station-pack');
  assert.ok(checkStation({...DEFAULT_STATIONS[0],tempo:5}).some(p=>/beats per minute/.test(p.msg)));
});

test('the player owns the Vela from the start under a stable instance id',()=>{
  const s=mk();const l=ex(s,{cmd:'garage.list'});assert.equal(l.vehicles.length,1);assert.equal(l.vehicles[0].id,'own.1');assert.equal(l.vehicles[0].scene,'car.player');assert.equal(l.vehicles[0].paint,'paint.slate');
  assert.equal(ex(s,{cmd:'garage.claim',scene:'car.player'}).existing,true,'claiming twice returns the same instance');assert.equal(ex(s,{cmd:'garage.claim',scene:'car.nope'}).ok,false);
});

test('garage: paint, wheels and interior change only at the garage, preview does nothing, wrong slot is refused, go back works',()=>{
  const s=mk();at(s,30,40);let r=ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:'paint.ember'}});assert.equal(r.ok,false);assert.match(r.msg,/not at the garage/);
  toGarage(s);r=ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:'paint.ember'},preview:true});assert.ok(r.ok&&r.preview.paint==='#b5532e');assert.equal(car(s).paint,'#728b92');
  assert.equal(ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:'wheels.sport'}}).ok,false,'a wheel part is not paint');assert.equal(ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:'paint.nope'}}).ok,false);
  r=ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:'paint.ember',wheels:'wheels.sport',interior:'interior.tan'}});assert.ok(r.ok);assert.deepEqual(r.changed,['paint','wheels','interior']);
  assert.equal(car(s).paint,'#b5532e');assert.equal(car(s).rim,'#d9b45a');assert.equal(car(s).wheelSize,1.08);assert.equal(car(s).interior,'#a9825a');
  assert.ok(ex(s,{cmd:'garage.revert',id:'own.1'}).ok);assert.equal(car(s).paint,'#728b92');assert.equal(car(s).wheelSize,1);assert.equal(ex(s,{cmd:'garage.revert',id:'own.1'}).ok,false,'only one step back');
});

test('garage: repair needs damage, recover brings the car from anywhere and refuses while driving or when the bay is taken',()=>{
  const s=mk();toGarage(s);assert.equal(ex(s,{cmd:'garage.repair',id:'own.1'}).repaired,false);car(s).damage=40;assert.equal(ex(s,{cmd:'garage.repair',id:'own.1'}).repaired,true);assert.equal(car(s).damage,0);
  Object.assign(car(s),{x:60,z:60,yaw:1});at(s,60,58);let r=ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:'paint.bone'}});assert.equal(r.ok,false);assert.match(r.msg,/not at the garage/);
  r=ex(s,{cmd:'garage.recover',id:'own.1'});assert.ok(r.ok&&r.recovered);assert.equal(car(s).x,-27);assert.equal(car(s).z,20);assert.equal(ex(s,{cmd:'garage.recover',id:'own.1'}).recovered,false,'idempotent');
  const other=s.vehicles.find(v=>v.id==='car.compact');Object.assign(car(s),{x:60,z:60});Object.assign(other,{x:-27,z:20.5});r=ex(s,{cmd:'garage.recover',id:'own.1'});assert.equal(r.ok,false);assert.match(r.msg,/bay is taken/);
  Object.assign(other,{x:-53,z:47.8});at(s,60,60);s.inVehicle='car.player';car(s).occupied=true;assert.match(ex(s,{cmd:'garage.recover',id:'own.1'}).msg,/driving/);
});

test('a released vehicle id is retired and never reused',()=>{
  const s=mk();assert.ok(ex(s,{cmd:'garage.release',id:'own.1'}).ok);assert.equal(ex(s,{cmd:'garage.list'}).vehicles.length,0);assert.equal(car(s).paint,undefined);
  const r=ex(s,{cmd:'garage.claim',scene:'car.player'});assert.equal(r.id,'own.2');assert.deepEqual(ex(s,{cmd:'garage.list'}).retired,['own.1']);
});

test('customisation, ownership and the phone inbox survive save and reopen; an old save without them still opens',()=>{
  const s=mk();toGarage(s);ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:'paint.night',wheels:'wheels.offroad'}});car(s).damage=25;
  const raw=JSON.stringify(s.snapshot()),t=mk();t.load(JSON.parse(raw));const v=ex(t,{cmd:'garage.list'}).vehicles[0];assert.equal(v.id,'own.1');assert.equal(v.paint,'paint.night');assert.equal(car(t).paint,'#1b1f26');assert.equal(car(t).wheelSize,1.18);assert.equal(v.damage,25);
  const old=JSON.parse(raw);delete old.world;const u=mk();u.load(old);assert.equal(ex(u,{cmd:'garage.list'}).vehicles[0].id,'own.1');assert.equal(car(u).paint,'#728b92','an older save opens with the stock look');
  assert.throws(()=>mk().load({...JSON.parse(raw),world:{garage:{v:9}}}),/Invalid world/);
});

test('phone: an encounter outcome, rain, a workout and a new paint job each send one message, once, after their delay',()=>{
  const s=mk();s.time=12;at(s,20,35);run(s,1);s.interact();s.encounters.choose('c2');run(s,3);assert.equal(s.handset.unread,0,'not yet: it arrives after its delay');run(s,4);
  let m=ex(s,{cmd:'phone.state'}).messages;assert.equal(m.length,1);assert.equal(m[0].from,'Courier dispatch');assert.match(m[0].text,/could not find/);
  s.rain=.9;run(s,6);m=ex(s,{cmd:'phone.state'}).messages;assert.ok(m.some(x=>/Rain on the coast road/.test(x.text)));s.rain=0;run(s,1);s.rain=.9;run(s,6);assert.equal(ex(s,{cmd:'phone.state'}).messages.filter(x=>/Rain on the coast/.test(x.text)).length,2,'a new rain starts a new message, not the same rain twice');
  at(s,12,29.4);run(s,1);s.interact();const r=s.activities.run;for(const mk2 of r.state.marks){while(r.state.t<mk2.at-.02)s.step(1/60,{});s.activities.input('act');}run(s,3);assert.ok(ex(s,{cmd:'phone.state'}).messages.some(x=>/Bench press: 10\/10/.test(x.text)),JSON.stringify(ex(s,{cmd:'phone.state'}).messages.map(x=>x.text)));
  s.activities.input('act');toGarage(s);ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:'paint.bone'}});run(s,3);assert.ok(ex(s,{cmd:'phone.state'}).messages.some(x=>x.from==='Garage'));
});

test('phone: a reload does not resend, read state is kept, the helpful outcome sends the other message',()=>{
  const s=mk();s.time=12;at(s,20,35);run(s,1);s.interact();s.encounters.choose('c1');run(s,12);const m=ex(s,{cmd:'phone.state'}).messages;assert.equal(m.length,1);assert.equal(m[0].from,'Tide Market');ex(s,{cmd:'phone.read',id:m[0].id});assert.equal(s.handset.unread,0);
  const t=mk();t.load(JSON.parse(JSON.stringify(s.snapshot())));assert.equal(ex(t,{cmd:'phone.state'}).messages.length,1);assert.equal(t.handset.unread,0);run(t,20);assert.equal(ex(t,{cmd:'phone.state'}).messages.length,1,'nothing resent after reopening');
  assert.equal(ex(s,{cmd:'phone.delete',id:'nope'}).ok,false);
});

test('phone: vehicles view lists the same data as the garage and its actions run the same commands',()=>{
  const s=mk();Object.assign(car(s),{x:50,z:50,damage:30});at(s,50,48);const v=ex(s,{cmd:'phone.view',view:'vehicles'}).view.vehicles[0];assert.equal(v.id,'own.1');assert.equal(v.inGarage,false);assert.equal(v.damage,30);assert.equal(v.distance,2);
  assert.equal(ex(s,{cmd:'phone.act',action:'garage.repair',id:'own.1'}).ok,false,'repair needs the garage, exactly like the panel');assert.ok(ex(s,{cmd:'phone.act',action:'garage.recover',id:'own.1'}).recovered);assert.equal(ex(s,{cmd:'phone.act',action:'garage.release',id:'own.1'}).ok,false,'the phone only runs recover and repair');
  assert.ok(ex(s,{cmd:'phone.view',view:'fitness'}).view.history);
});

test('stations: what plays is a pure function of the clock, so every host agrees; export renders the same notes',()=>{
  const a=DEFAULT_STATIONS[0];for(const step of [0,1,5,17,400])assert.deepEqual(noteAt(a,step),noteAt(a,step+a.pattern.length*8));
  const s1=mk(),s2=mk();toGarage(s1);toGarage(s2);for(const s of [s1,s2]){s.station.tune('st.breakwater');s.radio=true;}s1.elapsed=s2.elapsed=33.3;
  const stub=x=>{x.inVehicle='car.player';car(x).occupied=true};stub(s1);stub(s2);const p1=s1.station.poll(),p2=s2.station.poll();assert.deepEqual(p1,p2);assert.ok(p1.length>=1);
  const f=renderStation(a,4),w=toWav(f);assert.equal(String.fromCharCode(...w.slice(0,4)),'RIFF');assert.equal(String.fromCharCode(...w.slice(8,12)),'WAVE');assert.ok(f.some(x=>Math.abs(x)>.05));assert.deepEqual(Array.from(renderStation(a,2).slice(0,200)),Array.from(f.slice(0,200)),'rendering is deterministic');
  assert.equal(stepAt(a,stepLen(a)*10.2),10);
});

test('radio: the shop speaker is heard by distance, the car radio only in a car, and the mission score takes over its step',()=>{
  const s=mk();at(s,26,28);let a=s.station.audible();assert.deepEqual(a.map(x=>x.station.id),['st.market']);assert.match(a[0].why,/speaker/);const near=a[0].gain;
  at(s,26,36);a=s.station.audible();assert.ok(a.length===1&&a[0].gain<near,'quieter further away');at(s,26,60);assert.equal(s.station.audible().length,0,'silent outside its range');
  s.radio=true;s.station.on=true;at(s,-27,16);assert.equal(s.station.audible().length,0,'radio is for cars: nothing on foot');
  s.inVehicle='car.player';car(s).occupied=true;at(s,-27,20);a=s.station.audible();assert.equal(a[0].why,'car radio');assert.equal(a[0].station.id,'st.breakwater');
  ex(s,{cmd:'radio.next'});assert.equal(s.station.state.tuned,'st.breakwater');ex(s,{cmd:'radio.next'});assert.equal(s.station.state.tuned,'st.harbour');assert.equal(ex(s,{cmd:'radio.tune',station:'st.market'}).ok,false,'a speaker is not a station you can tune');
  s.mission.load('deliver');a=s.station.audible();assert.equal(a[0].why,'mission score');assert.equal(a[0].station.id,'score.deliver');s.mission.load('complete');assert.equal(s.station.audible()[0].station.id,'score.complete');s.mission.load('store');assert.equal(s.station.audible()[0].station.id,'st.harbour');
});

test('mix: while anyone speaks the music ducks and recovers, from every source of speech',()=>{
  const s=mk();const base=s.mixer.gains().music;assert.equal(base,.8);run(s,.5);assert.equal(s.mixer.gains().duck,1);
  s.bus.emit('people.say',{person:'x',name:'N',text:'hi'});run(s,.5);assert.ok(s.mixer.gains().duck<.5,'ducked: '+s.mixer.gains().duck);assert.ok(s.mixer.gains().music<base*.5);assert.deepEqual(s.mixer.speaking,['person']);
  run(s,6);assert.ok(s.mixer.gains().duck>.95,'recovered');ex(s,{cmd:'radio.duck',seconds:1});run(s,.3);assert.ok(s.mixer.gains().duck<.6);
  const m=new Mixer(s.world.mix);m.hold('phone',1);m.update(.5);assert.ok(m.gains().duck<1);const w=s.world;assert.ok(execWorldAuthored(w,{cmd:'mix.set',id:'mix.config',path:'duck',value:.9}).ok);assert.equal(execWorldAuthored(w,{cmd:'mix.set',id:'mix.config',path:'duck',value:2}).ok,false);
  s.handset.tick(0);s.bus.emit('phone.message',{id:'m',from:'x',text:'y'});assert.ok(s.mixer.speaking.includes('phone'));
});

test('a designer adds a station, a speaker, a cue and a message rule with commands only, and hears and gets them',()=>{
  const w=makeWorld(true),s=mk(w),X=c=>execWorldAuthored(w,c);
  const st=X({cmd:'station.create',record:{name:'Garage jam',tempo:120,scale:'pentatonic',timbre:'square',pattern:[0,2,4,2],bass:[0,-1],idents:['Garage jam!'],identEvery:30}});assert.ok(st.ok,st.msg);
  assert.equal(X({cmd:'station.set',id:st.id,path:'tempo',value:500}).ok,false);assert.match(X({cmd:'station.set',id:st.id,path:'tempo',value:500}).msg,/beats per minute/);
  const sp=X({cmd:'station.create',record:{name:'Yard speaker',source:{x:12,z:30,range:10}}});assert.ok(sp.ok);at(s,12,30);assert.ok(s.station.audible().some(a=>a.station.id===sp.id));assert.ok(X({cmd:'station.move',id:sp.id,x:40,z:30}).ok);assert.ok(!s.station.audible().some(a=>a.station.id===sp.id));assert.equal(X({cmd:'station.move',id:st.id,x:1,z:1}).ok,false);
  assert.ok(X({cmd:'cue.create',record:{name:'Key',mission:'key',station:st.id}}).ok);s.mission.load('key');s.inVehicle='car.player';car(s).occupied=true;s.station.on=true;assert.equal(s.station.audible().at(-1).station.id,st.id);assert.equal(X({cmd:'cue.create',record:{name:'Bad',mission:'nope',station:st.id}}).ok,false);assert.equal(X({cmd:'cue.create',record:{name:'Bad2',mission:'key',station:'st.missing'}}).ok,false);
  assert.ok(X({cmd:'message.create',record:{name:'Garage tip',from:'Garage',text:'You swapped parts.',when:{event:'garage.customized'},delay:0}}).ok);s.inVehicle=null;car(s).occupied=false;toGarage(s);ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:'paint.ember'}});run(s,1);assert.ok(ex(s,{cmd:'phone.state'}).messages.filter(m=>m.text==='You swapped parts.').length===1);
  const pack=X({cmd:'station.pack.export'}).doc,w2=makeWorld(true);assert.ok(execWorldAuthored(w2,{cmd:'station.pack.import',doc:pack}).ok);assert.ok(w2.stations.get(st.id)&&w2.cues.list.some(c=>c.mission==='key'));assert.equal(execWorldAuthored(w2,{cmd:'station.pack.import',doc:{format:'x'}}).ok,false);
  const r=X({cmd:'station.render',id:st.id,seconds:3});assert.ok(r.ok&&r.bytes>44&&r.peak>.05);assert.ok(X({cmd:'station.remove',id:st.id}).ok);assert.notEqual(X({cmd:'station.create',record:{id:st.id,name:'Again'}}).id,st.id,'retired id not reused');
  const parts=X({cmd:'carpart.create',record:{name:'Teal',slot:'paint',value:'#2a8a8a'}});assert.ok(parts.ok);toGarage(s);assert.ok(ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:parts.id}}).ok);assert.equal(car(s).paint,'#2a8a8a');assert.equal(X({cmd:'carpart.create',record:{name:'Bad',slot:'paint',value:'red'}}).ok,false);
});

test('the proof route: rain delays the courier, the shopkeeper remembers, the phone says so, the shop sounds different, and it all reopens intact',()=>{
  const s=mk();s.time=12;s.rain=0;at(s,20,35);run(s,1);s.rain=.9;run(s,1);assert.ok(s.interact().ok);s.encounters.choose('c2');run(s,8);
  const m=ex(s,{cmd:'phone.state'}).messages.map(x=>x.text).join(' | ');assert.match(m,/could not find/);assert.match(m,/Rain on the coast road/);
  at(s,26,26.8);run(s,1);assert.equal(s.station.audible()[0].station.id,'st.market','inside the shop the speaker plays');const p=s.people.react('ped.shopkeeper','greet');assert.match(p.line,/Still no sign|courier|Welcome/);
  s.bus.emit('people.say',{person:'ped.shopkeeper',name:'Nomsa',text:'x'});run(s,.4);assert.ok(s.mixer.gains().music<.5,'the shop music ducks under her line');
  at(s,60,30);assert.equal(s.station.audible().length,0,'outside, the shop is quiet');
  toGarage(s);ex(s,{cmd:'garage.customize',id:'own.1',change:{paint:'paint.ember'}});const raw=JSON.stringify(s.snapshot()),t=mk();t.load(JSON.parse(raw));
  assert.equal(car(t).paint,'#b5532e');assert.equal(ex(t,{cmd:'phone.state'}).messages.length,ex(s,{cmd:'phone.state'}).messages.length);assert.equal(t.encounters.progress.facts.delivery,'ignored');assert.ok(t.people.memories('ped.regular').length>=1);
});
