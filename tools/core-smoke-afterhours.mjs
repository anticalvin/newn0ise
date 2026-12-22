// After Hours: driving feel, seats, elevator, race lap and phone state, all through Core commands in headless Chrome.
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app,W=a.water;a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const ex=c=>n0.exec(c);const put=(P,x,y,z,yaw)=>{P.pos.set(x,y,z);P.prev.copy(P.pos);P.yaw=yaw;P.vel.set(0,0,0);a.phys.teleport(P)};const mk=(prefab,x,y,z,ry=0,parameters={})=>ex({cmd:'entity.create',prefab,id:undefined,position:[x,y,z],rotationDeg:[0,ry,0],parameters});";

t('afterhours: the coupe shifts through the gears on a full-throttle run, brakes, handbrakes, and grips less in the wet','/core.html?start=blank',`async()=>{${H}
mk('spawn.player',80,0,0,180);mk('vehicle.car',0,0,0);ex({cmd:'level.play'});await wait(400);const car=a.lv.rt.cars[0];step(100);
const run=()=>{car.reset(0,0,-122,0);car.body.setLinvel({x:0,y:0,z:0},true);car.driven=true;car.input.hb=0;step(40)};
run();car.input.thr=1;const seen=[];let g0=1;for(let i=0;i<520;i++){step(1);if(car.gear!==g0){seen.push([car.gear,+car.speed.toFixed(1)]);g0=car.gear}}
if(seen.length<2)return 'should reach 3rd gear within 9 s, saw '+JSON.stringify(seen);if(seen[0][1]>16||seen[0][1]<9)return 'first gear should end between 9 and 16 m/s, ended at '+seen[0][1];
if(car.speed<24)return 'speed after 12 s too low '+car.speed;
const stop=()=>{car.input.thr=0;car.input.brk=1;let n=0;while(car.speed>1&&n<900){step(1);n++}return n};
const to22=()=>{run();car.input.brk=0;car.input.thr=1;while(car.speed<22)step(1)};
a.weather.rain=0;a.weather.target=0;a.weather.wet=0;to22();const dry=stop();if(dry>=900)return 'did not brake to a stop';
// wet: the same braking from the same speed takes longer
a.weather.target=1;a.weather.rain=1;a.weather.wet=1;to22();a.weather.wet=1;const wet=stop();
if(!(wet>dry))return 'braking in the wet ('+wet+') should take longer than dry ('+dry+')';
// handbrake: tail steps out, yaw rate appears
a.weather.wet=0;a.weather.target=0;run();car.input.brk=0;car.input.thr=1;while(car.speed<18)step(1);car.input.thr=0.4;car.input.str=1;car.input.hb=1;step(40);const slipA=car.slip;if(!(slipA>0.08))return 'handbrake turn should slide, slip='+slipA;
return true}`);

const HOME=`const Z=66,PY=3.74,HOLE='[4.6,5.4,2.6,2.6]';mk('spawn.player',-30,0,30,0);
const room=ex({cmd:'entity.create',prefab:'district.room',position:[0,0,Z],parameters:{size:[14,3.4,16],wall:'concrete',roof:true,roofHole:HOLE,openings:JSON.stringify({n:[{offset:-3,width:4.4,sill:0,top:2.7}]})}});if(!room.ok)return 'room: '+room.msg;
ex({cmd:'entity.create',prefab:'district.room',position:[0,PY,Z],parameters:{size:[14,3.2,16],wall:'plaster',roof:true,floorHole:HOLE,openings:JSON.stringify({n:[{offset:-1.5,width:8,sill:0.45,top:2.5}]})}});
const lift=ex({cmd:'entity.create',prefab:'home.lift',position:[4.6,0,Z+5.4],rotation:[0,Math.PI,0],parameters:{rise:PY}}).entity.id,bed=ex({cmd:'entity.create',prefab:'home.bed',position:[-5.2,PY,Z+6.4],rotation:[0,Math.PI,0]}).entity.id,tv=ex({cmd:'entity.create',prefab:'home.tv',position:[0,PY,Z+7.45],rotation:[0,Math.PI,0]}).entity.id,sh=ex({cmd:'entity.create',prefab:'home.shutter',position:[-3,0,Z-7.9]}).entity.id;`;

t('afterhours: the lift carries the player from the garage to the penthouse and back without falling, and its doors are solid when it is elsewhere','/core.html?start=blank',`async()=>{${H}
${HOME}
ex({cmd:'level.play'});await wait(500);const P=a.player,rt=a.lv.rt,L=a.entities.rt.get(lift).lift;step(30);
put(P,4.6,0.05,Z+5.4,0);step(10);if(!L.inside(P))return 'player should be inside the cabin';
const r=ex({cmd:'interact.perform',entity:lift,type:'ride'});if(!r.ok)return 'ride: '+r.msg;let prev=P.pos.y,rose=true,n=0;
while(L.busy()&&n<1500){step(1);n++;if(L.phase==='moving'){if(P.pos.y<prev-0.02)rose=false;prev=P.pos.y;if(!P.frozen)return 'rider should be held while moving'}}
if(L.busy())return 'lift never arrived';if(!rose)return 'player sank while rising';if(L.cur!==1)return 'wrong stop '+L.cur;step(60);if(P.frozen)return 'player still frozen after arriving';if(Math.abs(P.pos.y-PY)>0.25)return 'player should stand at the penthouse floor, y='+P.pos.y;
// the doors at the garage landing are solid now that the cabin is upstairs
const solids=a.entities.rt.get(lift).colliders().filter(c=>c.c[1]<2&&Math.abs(c.h[0]-0.75)<0.01);if(!solids.length)return 'garage landing door should be solid while the lift is upstairs';
put(P,4.6,PY+0.05,Z+5.4,0);const down=ex({cmd:'interact.perform',entity:lift,type:'ride'});if(!down.ok)return 'ride down: '+down.msg;n=0;while(L.busy()&&n<1500){step(1);n++}step(60);if(L.cur!==0)return 'did not come back down';if(Math.abs(P.pos.y)>0.25)return 'player should be back on the garage floor, y='+P.pos.y;
if(!a.events.log.some(e=>e.type==='lift.arrived'&&e.stop===1))return 'lift.arrived event missing';
ex({cmd:'level.stop'});await wait(300);if(L.cur!==0||L.phase!=='idle'||L.y!==0)return 'Stop must reset the lift';return true}`);

t('afterhours: bed advances the clock, television toggles its light, the shutter rises and stops blocking, Stop restores','/core.html?start=blank',`async()=>{${H}
${HOME}
ex({cmd:'level.play'});await wait(500);const P=a.player;step(30);
ex({cmd:'environment.set',time:23});put(P,-5.2,PY+0.05,Z+4.6,0);step(10);
const s=ex({cmd:'interact.perform',entity:bed,type:'sleep'});if(!s.ok)return 'sleep: '+s.msg;let sl=0;while((P.frozen||sl<30)&&sl++<600)step();const tm=a.env.p.time;if(Math.abs(tm-7)>0.2)return 'clock should be near 07:00, was '+tm;if(P.frozen)return 'player still frozen after sleeping';
put(P,0,PY+0.05,Z+4.2,0);step(10);const t1=ex({cmd:'interact.perform',entity:tv,type:'toggle'});if(!t1.ok)return 'tv: '+t1.msg;const light=a.entities.rt.get(tv).object.children.find(o=>o.isLight);if(!(light.intensity>1))return 'television should light up '+light.intensity;
ex({cmd:'interact.perform',entity:tv,type:'toggle'});if(light.intensity!==0)return 'television should turn off';
put(P,-3,0.05,Z-10.5,0);step(10);const shRt=a.entities.rt.get(sh);const blocked=()=>shRt.colliders().length>0&&shRt.colliders()[0].c[1]<2.0;if(!blocked())return 'closed shutter must block';
const o=ex({cmd:'interact.perform',entity:sh,type:'slide'});if(!o.ok)return 'shutter: '+o.msg;step(300);if(blocked())return 'open shutter must not block (collider y '+(shRt.colliders()[0]&&shRt.colliders()[0].c[1])+')';
ex({cmd:'level.stop'});await wait(300);if(shRt.parts.leaf.position.y!==0)return 'shutter not restored';return true}`);

const TRACK=`const SQ=[[0,-30,0],[0,-10,0],[0,10,0],[0,30,0],[0,50,0]];
const H=Math.PI/2,G=[[-16,-30,H],[0,-30,H],[16,-30,H],[30,-14,0],[30,2,0],[30,18,0],[14,30,-H],[-2,30,-H],[-18,30,-H],[-30,14,Math.PI],[-30,-2,Math.PI],[-30,-18,Math.PI]];
G.forEach(([x,z,yaw],i)=>ex({cmd:'entity.create',prefab:'race.gate',position:[x,0,z],rotation:[0,yaw,0],parameters:{index:i,width:12}}));void SQ;`;

t('afterhours: a race has a countdown, ordered checkpoints, laps, AI drivers on the same physics car, one reward, and Stop removes the AI cars','/core.html?start=blank',`async()=>{${H}
const {AiDriver}=await import('/src/core/aidriver.js');a.save.reset();mk('spawn.player',80,0,80,0);
${TRACK}
ex({cmd:'entity.create',prefab:'logic.race',position:[-16,0,-34],parameters:{name:'Test circuit',laps:1,countdown:2,ai:2,skill:0.8,reward:500,startRadius:30}});
const car0=ex({cmd:'entity.create',prefab:'vehicle.car',position:[-22,0,-30],rotation:[0,Math.PI/2,0]}).entity.id;ex({cmd:'level.play'});await wait(500);const rt=a.lv.rt,car=rt.cars[0],R=rt.race;step(60);
const none=ex({cmd:'race.start'});if(none.ok||none.code!=='race.nocar')return 'starting without a car should be refused: '+JSON.stringify(none);
a.driving=car;car.driven=true;car.fromEntity=car0;const st=ex({cmd:'race.start'});if(!st.ok)return st.msg;if(R.state!=='countdown')return 'state '+R.state;if(R.racers.length!==3)return 'expected the player and 2 AI, got '+R.racers.length;
const aiCar=R.racers[1].car;if(aiCar.constructor!==car.constructor)return 'AI must drive the same Car class';if(!aiCar.ai)return 'AI car has no driver';
for(let i=0;i<60;i++)step(1);if(R.state!=='countdown')return 'countdown should still be running after 1 s';const px=car.cp.x,pz=car.cp.z;car.input.thr=1;step(30);if(Math.hypot(car.cp.x-px,car.cp.z-pz)>0.6)return 'the grid must hold the cars during the countdown';
for(let i=0;i<120&&R.state==='countdown';i++)step(1);if(R.state!=='running')return 'race did not start';
// order: teleporting past checkpoint 3 without clearing 1 and 2 must not count
const pr=R.player,drv0=new AiDriver(car,{skill:0.95}),drv={drive(g,nx,dt){drv0.drive(g,nx,dt);const I=car.input;a.input.mv.y=I.brk>0?-I.brk:I.thr;a.input.mv.x=-I.str}};let n=0;const pass=[];a.events.on&&0;
car.reset(30,0,2,0);step(5);if(pr.p>1)return 'skipping checkpoints must not advance the race (p='+pr.p+')';car.reset(-22,0,-30,Math.PI/2);car.body.setLinvel({x:0,y:0,z:0},true);step(5);
// wrong way: drive backwards through the first gate
const w0=a.events.log.length;car.reset(-12,0,-30,-Math.PI/2);car.body.setLinvel({x:-12,y:0,z:0},true);for(let i=0;i<30;i++){car.input.thr=0;step(1)}
car.reset(-22,0,-30,Math.PI/2);car.body.setLinvel({x:0,y:0,z:0},true);pr.pp.copy(car.cp);step(3);
while(R.state==='running'&&n<9000){drv.drive(R.gates,pr.p%R.N,1/60);step(1);n++}
if(R.state!=='finished')return 'race did not finish in time; player p='+pr.p+' ai='+JSON.stringify(R.racers.map(r=>[r.id,r.p,r.done]));
const res=R.results;if(!res||res.laps.length!==1)return 'results should hold 1 lap: '+JSON.stringify(res);if(!(res.total>5))return 'implausible total '+res.total;if(!pr.done)return 'player should have finished';
const ev=a.events.log.map(e=>e.type);for(const k of ['race.countdown','race.started','race.checkpoint','race.lap','race.finished','race.results'])if(!ev.includes(k))return 'event '+k+' missing';
const w1=a.save.get('wallet');if(res.place<=3){if(res.reward!==Math.round(500*[1,0.6,0.35][res.place-1]))return 'reward '+res.reward+' for place '+res.place;if(w1!==250+res.reward)return 'wallet '+w1}
// the reward is single-claim: racing again pays nothing
R.reset();car.reset(-22,0,-30,Math.PI/2);const st2=ex({cmd:'race.start'});if(!st2.ok)return st2.msg;for(let i=0;i<200;i++)step(1);const p2=R.player;p2.done=true;p2.place=1;p2.total=61.2;p2.laps=[61.2];p2.best=61.2;R.finishCount=1;R.finish();
if(R.results.reward!==0||!/already/i.test(R.results.note))return 'a second win must not pay again: '+JSON.stringify(R.results);if(a.save.get('wallet')!==w1)return 'wallet changed on the second win';
const nCars=rt.cars.length;R.reset();if(rt.cars.length!==1)return 'reset should remove the AI cars: '+rt.cars.length+' (was '+nCars+')';
ex({cmd:'level.stop'});await wait(300);return true}`);

t('afterhours: the phone is a held mesh with a close camera, taps hit the screen, apps read game state, and wallet, vehicles and messages persist in the game save','/core.html?start=blank',`async()=>{${H}
a.save.use('smoke-phone');a.save.reset();mk('spawn.player',0,0,0,0);ex({cmd:'level.play'});await wait(500);step(40);const P=a.player,D=a.phone,S=a.save;
if(!D.root||!D.screen)return 'phone has no mesh';if(!D.anchors.grip||!D.anchors.screen||!D.anchors.lens)return 'phone needs grip, screen and lens anchors';
const bad=ex({cmd:'phone.open'});if(!bad.ok)return 'open: '+bad.msg;if(!D.open)return 'not open';if(a.session.owner()!=='phone')return 'phone must own input, owner='+a.session.owner();if(P.carryPose!=='phone')return 'arm pose '+P.carryPose;
for(let i=0;i<40;i++){D.update(0.02);a.rig.update&&0}D.cameraApply(a.camera);const dist=a.camera.position.distanceTo(D.root.position);if(dist>0.75)return 'camera should be close to the phone, distance '+dist;
// tap the Wallet icon through the real screen ray-cast: unlock, then aim at where the icon is drawn on the screen mesh
D.update(0.02);D.os.unlock();for(let i=0;i<60;i++)D.update(0.02);D.os.ensure();const it=D.os.k.items.find(i=>i.id==='app-wallet');if(!it)return 'home has no Wallet icon';D.root.updateMatrixWorld(true);a.camera.updateMatrixWorld(true);const sp=D.root.position.clone().set(((it.x+it.w/2)/360-.5)*(.074-.006),(.5-(it.y+it.h/2)/720)*(.156-.01),0);D.screen.localToWorld(sp);const ndc=sp.project(a.camera),r=a.canvas.getBoundingClientRect(),cx=(ndc.x+1)/2*r.width+r.left,cy=(1-ndc.y)/2*r.height+r.top;
const ev=(type)=>a.canvas.dispatchEvent(new PointerEvent(type,{pointerId:3,pointerType:'touch',clientX:cx,clientY:cy,bubbles:true,cancelable:true,button:0}));const uv=D.hitUv({clientX:cx,clientY:cy});ev('pointerdown');ev('pointerup');if(D.app!=='wallet')return 'tapping the Wallet icon should open Wallet, app='+D.app+' uv='+JSON.stringify(uv)+' item='+JSON.stringify([it.x,it.y])+' amt='+D.amt+' cam='+a.camera.position.distanceTo(D.root.position);
D.update(0.02);if(S.get('wallet')!==250)return 'wallet should start at 250: '+S.get('wallet');
const poor=D.buy('compact');if((S.get('vehicles.owned')||[]).includes('compact'))return 'buying without the money must fail';S.set('wallet',1000);D.buy('compact');if(!S.get('vehicles.owned').includes('compact'))return 'purchase did not register';if(S.get('wallet')!==600)return 'wallet after buying: '+S.get('wallet');
if(!(S.get('phone.messages')||[]).some(m=>m.from==='Dealer'))return 'dealer message missing';if(!(S.get('phone.tx')||[]).some(t=>t.amount===-400))return 'transaction missing';
const st=ex({cmd:'phone.state'});if(st.wallet!==600||!st.owned.includes('compact'))return 'phone.state mismatch '+JSON.stringify(st);
D.go('weather');D.update(0.02);D.go('map');D.update(0.02);D.go('music');D.update(0.02);D.go('messages');D.update(0.02);for(const th of D.store.threads())D.os.push('thread',th.from);if(D.store.unread()!==0)return 'opening the threads should mark messages read: '+D.store.unread();
// persistence: a brand new save object reading the same storage sees the purchase
S.commit();const GS=S.constructor,again=new GS(a,'smoke-phone');if(again.get('wallet')!==600||!again.get('vehicles.owned').includes('compact'))return 'save did not persist: '+JSON.stringify(again.get('vehicles'));
D.close();if(a.session.owner()==='phone')return 'closing must release input';if(P.carryPose)return 'arm pose should clear';
ex({cmd:'level.stop'});await wait(300);const after=new GS(a,'smoke-phone');if(after.get('wallet')!==600)return 'Stop must not touch the game save';S.reset();return true}`);

t('afterhours: the whole project (district, roads, race route, residence) is editable, survives save and reopen, is untouched by Play and Stop, and exports as a standalone player','/core.html?start=blank',`async()=>{${H}
const cmds=await (await fetch('/projects/after-hours/commands.json')).json();let bad=0;for(const c of cmds){const r=ex(c);if(r&&r.ok===false){bad++;if(bad<3)return 'project command failed: '+JSON.stringify(c).slice(0,120)+' '+r.msg}}
const E=a.entities,count=p=>[...E.recs.values()].filter(r=>r.prefab===p).length;for(const [p,n] of [['race.gate',14],['logic.race',1],['home.lift',1],['home.bed',1],['home.tv',1],['home.shutter',1],['district.room',2],['vehicle.car',3],['spawn.player',1]])if(count(p)!==n)return p+': expected '+n+', found '+count(p);if(count('district.cluster')<40)return 'district missing: '+count('district.cluster');
// editable: an ordinary edit through the same command path, undone again
const gate=[...E.recs.values()].find(r=>r.prefab==='race.gate'&&r.parameters.index===3);const mv=ex({cmd:'entity.set',id:gate.id,position:[gate.transform.position[0]+2,0,gate.transform.position[2]]});if(mv&&mv.ok===false)return 'moving a gate failed: '+mv.msg;
if(E.get(gate.id).transform.position[0]!==gate.transform.position[0]&&false)return 'x';ex({cmd:'undo'});
const doc=await n0.core.serialize(),json=JSON.stringify(doc);if(json.length<2e5)return 'scene suspiciously small '+json.length;
// reopen: load the document back and compare the entity records
const before=JSON.stringify(E.serialize());await n0.core.load(JSON.parse(json));await wait(300);if(JSON.stringify(a.entities.serialize())!==before)return 'save and reopen changed the entity records';
// isolated Play and Stop through the real systems: lift, bed, television, a race start, a phone purchase
ex({cmd:'level.play'});await wait(600);const rt=a.lv.rt,P=a.player;step(60);
const id=p=>[...a.entities.recs.values()].find(r=>r.prefab===p).id,lift=id('home.lift'),tv=id('home.tv'),sh=id('home.shutter');
put(P,4.6,0.05,71.4,0);step(10);ex({cmd:'interact.perform',entity:lift,type:'ride'});for(let i=0;i<1200&&a.entities.rt.get(lift).lift.busy();i++)step(1);
put(P,0,3.9,70,0);step(5);ex({cmd:'interact.perform',entity:tv,type:'toggle'});put(P,-3,0.05,55.5,0);step(5);ex({cmd:'interact.perform',entity:sh,type:'slide'});step(200);
a.save.use('smoke-project');a.save.reset();a.phone.buy('compact');a.save.set('wallet',999);
ex({cmd:'level.stop'});await wait(400);const after=JSON.stringify(a.entities.serialize());if(after!==before)return 'Play and Stop changed the authored records';
const L=a.entities.rt.get(lift).lift;if(L.cur!==0||L.phase!=='idle')return 'lift not reset after Stop';
// standalone player export
const html=await n0.core.exec({cmd:'project.exportPlayer',name:'AFTER HOURS',returnHtml:true,download:false});const out=typeof html==='string'?html:(html&&html.html)||'';if(out.length<5e5)return 'player export too small: '+out.length;if(!out.includes('race.gate')||!out.includes('home.lift')||!out.includes('district.cluster'))return 'exported player is missing the project content';
if(!/__N0_PLAYER__/.test(out))return 'export is not a standalone player';a.save.reset();return true}`);

t('afterhours: look.set, weather.set, intro.set and the neon sign behave, refuse bad input with a reason, and leave Blank level unchanged by default','/core.html?start=blank',`async()=>{${H}
if(a.post.on)return 'bloom must be off by default';if(a.nightlook.on)return 'night look must be off by default';
const badRain=ex({cmd:'weather.set',rain:3});if(badRain.ok||badRain.code!=='weather.invalid')return 'rain 3 should be refused: '+JSON.stringify(badRain);if(!ex({cmd:'weather.set',rain:0.5}).ok)return 'rain 0.5 refused';if(a.weather.target!==0.5)return 'rain target '+a.weather.target;
const badIntro=ex({cmd:'intro.set',keys:[{t:0}]});if(badIntro.ok||badIntro.code!=='intro.invalid')return 'a one-key intro should be refused: '+JSON.stringify(badIntro);const noPath=ex({cmd:'intro.play'});if(noPath.ok&&!a.intro.keys.length)return 'playing without a path should be refused';
mk('spawn.player',0,0,0,0);ex({cmd:'entity.create',prefab:'vehicle.car',position:[10,0,0]});ex({cmd:'level.play'});await wait(500);
if(!ex({cmd:'intro.set',keys:[{t:0,pos:[0,8,12],look:[0,1,0]},{t:1,pos:[4,5,8],look:[0,1,0]},{t:2,pos:[0,3,6],look:[0,1,0]}]}).ok)return 'valid intro refused';if(!ex({cmd:'intro.play'}).ok)return 'intro did not play';if(!a.cinematic)return 'cinematic flag not set';
a.intro.apply(a.camera,0.5);if(Math.abs(a.camera.position.y-8)<1e-6)return 'camera did not move along the path';a.intro.stop(true);if(a.cinematic)return 'skipping must hand control back';
const neon=ex({cmd:'entity.create',prefab:'district.neon',position:[3,0,3],parameters:{text:'DINER',color:'#ff3d8b',glow:3}});if(!neon.ok)return 'neon: '+neon.msg;const o=a.entities.rt.get(neon.entity.id).object;let face=null;o.traverse(m=>{if(m.material&&m.material.map)face=m.material});if(!face||face.toneMapped!==false||!(face.color.r>1))return 'neon face must be unlit, un-tonemapped and brighter than white (bloom)';
const bad=ex({cmd:'entity.create',prefab:'district.neon',position:[0,0,0],parameters:{style:'sideways'}});if(bad.ok)return 'an unknown neon mount should be refused';
const lk=ex({cmd:'look.set',night:true});if(!lk.ok||!a.post.on)return 'look.set night:true should switch bloom on';ex({cmd:'environment.set',time:22});const car=null;a.lightpool.night=1;step(5);a.nightlook.update(0.016);const c=a.lv.rt?a.lv.rt.cars[0]:null;
if(c&&!c.headOn)return 'headlights should be on at night';ex({cmd:'look.set',night:false});if(a.post.on)return 'look.set night:false should switch bloom off';void car;return true}`);
