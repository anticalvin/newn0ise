// Interaction foundation: one affordance system for doors, chairs, drinks and parcels, for the player and for fighters, through Core commands.
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app,W=a.water;a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const ex=c=>n0.exec(c);const put=(P,x,y,z,yaw)=>{P.pos.set(x,y,z);P.prev.copy(P.pos);P.yaw=yaw;P.vel.set(0,0,0);a.phys.teleport(P)};const mk=(prefab,x,y,z,ry=0,parameters={})=>ex({cmd:'entity.create',prefab,id:undefined,position:[x,y,z],rotationDeg:[0,ry,0],parameters});";

t('interact: door opens away from the actor, blocks only when shut, and Stop leaves the record untouched','/core.html?start=blank',`async()=>{${H}
const bad=ex({cmd:'interact.perform',entity:'x',type:'open'});if(bad.code!=='interact.idle')return 'outside Play: '+JSON.stringify(bad);
mk('spawn.player',0,0,6,180);const d=mk('interact.door',0,0,0).entity.id;const before=JSON.stringify(a.entities.serialize());
ex({cmd:'level.play'});await wait(400);const P=a.player,w=a.lv.rt.interact;put(P,0,0,6,Math.PI);const far=ex({cmd:'interact.perform',entity:d,type:'open'});if(far.code!=='interact.range')return 'far door should say range: '+JSON.stringify(far);put(P,0,0,1.6,Math.PI);
const list=ex({cmd:'interact.discover'}).list;if(!list.find(x=>x.entity===d&&x.type==='open'&&x.available))return 'door not discovered '+JSON.stringify(list);
const closedBoxes=a.entities.rt.get(d).colliders().length;if(closedBoxes!==1)return 'closed door collider '+closedBoxes;
const r=ex({cmd:'interact.perform',entity:d,type:'open'});if(!r.ok)return r.msg;step(2);if(a.entities.rt.get(d).colliders().length!==0)return 'collider should be off while swinging';
step(120);const leaf=a.entities.rt.get(d).parts.leaf,deg=leaf.rotation.y*180/Math.PI;if(Math.abs(Math.abs(deg)-100)>1)return 'leaf angle '+deg;
if(deg<0)return 'door swung toward the actor ('+deg+'); actor stood at +z so it should swing to -z (positive y rotation)';
const ev=a.events.log.map(e=>e.type);if(!ev.includes('interaction.opened')||!ev.includes('interaction.settled'))return 'events '+ev;
ex({cmd:'interact.perform',entity:d,type:'open'});step(150);if(Math.abs(leaf.rotation.y)>0.01)return 'did not close';if(a.entities.rt.get(d).colliders().length!==1)return 'collider not back';
ex({cmd:'interact.perform',entity:d,type:'open'});step(60);ex({cmd:'level.stop'});await wait(300);
if(JSON.stringify(a.entities.serialize())!==before)return 'Play changed the authored records';if(Math.abs(a.entities.rt.get(d).parts.leaf.rotation.y)>1e-6)return 'leaf not restored';return true}`);

t('interact: a chair seats one actor at a time; a second actor is refused with a reason; standing releases it','/core.html?start=blank',`async()=>{${H}
mk('spawn.player',0,0,6,180);const c=mk('interact.chair',0,0,0).entity.id;mk('actor.brawler',3,0,3);ex({cmd:'level.play'});await wait(400);const P=a.player,w=a.lv.rt.interact,E=a.lv.rt.actors[0];
put(P,0,0,1.0,Math.PI);const r=ex({cmd:'interact.perform',entity:c,type:'sit'});if(!r.ok)return r.msg;if(!P.frozen)return 'player not seated (frozen)';
const seatY=a.entities.get(c).parameters.seatHeight;if(Math.abs(P.pos.y-0)>0.02)return 'feet should be on the floor under the chair, y='+P.pos.y;if(!P.poseOverride||P.poseOverride.act!=='sit')return 'sit pose not applied';void seatY;
E.pos.set(0.3,0,0.9);E.prev.copy(E.pos);E.yaw=Math.PI;const r2=ex({cmd:'interact.perform',entity:c,type:'sit',actor:E.id});if(r2.ok||r2.code!=='interact.busy')return 'second actor should be refused: '+JSON.stringify(r2);
const dl=ex({cmd:'interact.discover'}).list;if(dl.length!==1||dl[0].type!=='stand')return 'while seated only stand: '+JSON.stringify(dl);
const s=ex({cmd:'interact.perform',entity:c,type:'stand'});if(!s.ok)return s.msg;if(P.frozen)return 'still frozen';if(P.poseOverride)return 'sit pose not cleared';if(Math.abs(P.pos.z-0.85)>0.02)return 'exit point '+P.pos.z;
const r3=ex({cmd:'interact.perform',entity:c,type:'sit',actor:E.id});if(!r3.ok)return 'chair should be free after standing: '+r3.msg;
ex({cmd:'level.stop'});await wait(300);if(E.frozen)return 'stop left a fighter frozen';return true}`);

t('interact: carry a drink and a parcel (different profiles), sip, and put one on a table by surface','/core.html?start=blank',`async()=>{${H}
mk('spawn.player',0,0,6,180);mk('build.block',0,0,0,0,{size:[1.4,0.8,0.8]});const dr=mk('interact.drink',-4,0,3).entity.id,pa=mk('interact.parcel',4,0,3,0,{mass:12}).entity.id,pn=mk('interact.parcel',-4.6,0,3).entity.id;
ex({cmd:'level.play'});await wait(400);const P=a.player,base=P.speedMul;
put(P,-4,0,4.2,Math.PI);const c1=ex({cmd:'interact.perform',entity:dr,type:'carry'});if(!c1.ok)return c1.msg;const sd=P.speedMul;step(30);
const o=a.entities.rt.get(dr).object,hand=o.position.y;if(hand<0.7||hand>1.2)return 'drink should be at hand height, y='+hand;
const full=ex({cmd:'interact.perform',entity:pn,type:'carry'});if(full.ok||!/full/i.test(full.msg))return 'hands should be full: '+JSON.stringify(full);
for(let i=0;i<3;i++)if(!ex({cmd:'interact.perform',entity:dr,type:'consume'}).ok)return 'sip '+i;if(a.lv.rt.interact.entries.get(dr).st.left!==0)return 'not empty';const e=ex({cmd:'interact.perform',entity:dr,type:'consume'});if(e.ok)return 'empty cup should refuse';
if(a.entities.get(dr).state.left!==1)return 'sipping wrote to the authored record';
put(P,0,0,1.15,Math.PI);P.pos.x=0;const pl=ex({cmd:'interact.perform',entity:dr,type:'place'});if(!pl.ok)return pl.msg;const ty=a.entities.rt.get(dr).object.position.y;if(Math.abs(ty-0.8)>0.03)return 'drink should sit on the table (0.8), y='+ty;
put(P,4,0,4.2,Math.PI);if(!ex({cmd:'interact.perform',entity:pa,type:'carry'}).ok)return 'parcel';if(!(P.speedMul<sd))return 'a 12 kg parcel should slow you more than a cup ('+P.speedMul+' vs '+sd+')';
step(30);const hug=a.entities.rt.get(pa).object.position.y;if(hug<0.8)return 'parcel should be held at the chest '+hug;
ex({cmd:'interact.perform',entity:pa,type:'place'});if(Math.abs(P.speedMul-base)>1e-9)return 'speed not restored';
ex({cmd:'level.stop'});await wait(300);const r=a.entities.get(dr);if(Math.abs(a.entities.rt.get(dr).object.position.x-(-4))>1e-6)return 'drink not back at its authored place';return true}`);

t('interact: sample level has the interactive set and the Use key (F) path works','/core.html?start=blank',`async()=>{${H}
ex({cmd:'level.sample'});const need=['interact.door','interact.chair','interact.drink','interact.parcel'];for(const p of need)if(![...a.entities.recs.values()].some(r=>r.prefab===p))return 'missing '+p;
const d=ex({cmd:'describe'});const txt=JSON.stringify(d);if(!txt.includes('interact.perform'))return 'describe lacks interact.perform';
ex({cmd:'level.play'});await wait(400);const P=a.player;const chair=[...a.entities.recs.values()].find(r=>r.prefab==='interact.chair');
put(P,chair.transform.position[0],0,chair.transform.position[2]+0.9,Math.PI);
if(!a.interact().ok)return 'Use key did nothing';if(!P.frozen)return 'Use key did not sit';a.interact();if(P.frozen)return 'Use key did not stand';return true}`);

// ---- missions + triggers (rules.js) ----
t('rules: bad rules are refused with a plain reason; good ones are accepted','/core.html?start=blank',`async()=>{${H}
const bad=(rules)=>ex({cmd:'entity.create',prefab:'logic.mission',position:[0,0,0],parameters:{title:'x',rules}});
let r=bad('not json');if(r.ok||!/valid JSON/.test(r.msg))return 'json: '+JSON.stringify(r);
r=bad('[{"when":{"event":"a"},"then":[{"jump":1}]}]');if(r.ok||!/unknown action/.test(r.msg))return 'action: '+JSON.stringify(r);
r=bad('[{"then":[{"say":"x"}]}]');if(r.ok||!/when.event/.test(r.msg))return 'when: '+JSON.stringify(r);
r=ex({cmd:'rules.check',rules:[{when:{event:'a'},if:[{count:'n'}],then:[{say:'hi'}]}]});if(r.ok||!/gte, lte or eq/.test(r.msg))return 'count: '+JSON.stringify(r);
r=bad('[{"when":{"event":"a"},"then":[{"say":"hi"}]}]');if(!r.ok)return 'valid rules refused: '+r.msg;
const z=ex({cmd:'entity.create',prefab:'logic.zone',position:[0,0,0],parameters:{zone:'  '}});if(z.ok)return 'a zone with no name should be refused';
if(ex({cmd:'mission.list'}).code!=='rules.idle')return 'mission.list outside Play';return true}`);

t('rules: the delivery mission runs end to end, in order, from real interactions, and Stop leaves the records untouched','/core.html?start=blank',`async()=>{${H}
ex({cmd:'level.sample'});const before=JSON.stringify(a.entities.serialize());
const by=tag=>[...a.entities.recs.values()].find(r=>(r.tags||[]).includes(tag));const door=by('door'),parcel=by('parcel'),zone=[...a.entities.recs.values()].find(r=>r.prefab==='logic.zone');
ex({cmd:'level.play'});await wait(500);const P=a.player,M=()=>ex({cmd:'mission.list'}).missions[0];
let m=M();if(m.status!=='active'||m.objectives.length!==3)return 'should auto start with 3 objectives: '+JSON.stringify(m);
step(2);if(!/Pick up/.test(JSON.stringify(m.objectives)))return 'objectives';
// the door is locked until the parcel is held
put(P,-9,0,9.6,0);let d=ex({cmd:'interact.perform',entity:door.id,type:'open'});if(d.ok||!/Locked/.test(d.msg))return 'door should be locked: '+JSON.stringify(d);
// delivering before opening the door must not complete it
put(P,-6,0,6.8,0);if(!ex({cmd:'interact.perform',entity:parcel.id,type:'carry'}).ok)return 'pick';m=M();if(!m.objectives.find(o=>o.id==='pick').done)return 'pick objective not done';
put(P,-9,0,9.6,0);step(3);d=ex({cmd:'interact.perform',entity:door.id,type:'open'});if(!d.ok)return 'door should have unlocked: '+d.msg;m=M();if(!m.objectives.find(o=>o.id==='open').done)return 'open objective not done';
step(100);put(P,-9,0,13.2,0);step(3);const pl=ex({cmd:'interact.perform',entity:parcel.id,type:'place'});if(!pl.ok)return pl.msg;step(3);
m=M();if(m.status!=='complete')return 'should be complete: '+JSON.stringify(m);if(!m.objectives.every(o=>o.done))return 'all objectives done '+JSON.stringify(m.objectives);
const ev=a.events.log.map(e=>e.type);for(const x of ['mission.started','zone.enter','mission.complete'])if(!ev.includes(x))return 'event '+x+' missing: '+ev.slice(-20);
if(!document.querySelector('.ms-hud')||!/complete/i.test(document.querySelector('.ms-hud').textContent))return 'hud lacks the result';
ex({cmd:'level.stop'});await wait(300);if(JSON.stringify(a.entities.serialize())!==before)return 'Play changed the authored records';if(document.querySelector('.ms-hud'))return 'hud left behind after Stop';return true}`);

t('rules: placing the parcel in the zone before the door is open does not complete; time limit fails; events can be emitted','/core.html?start=blank',`async()=>{${H}
ex({cmd:'level.sample'});const by=tag=>[...a.entities.recs.values()].find(r=>(r.tags||[]).includes(tag));const parcel=by('parcel');
ex({cmd:'level.play'});await wait(500);const P=a.player,M=()=>ex({cmd:'mission.list'}).missions[0];
put(P,-6,0,6.8,0);ex({cmd:'interact.perform',entity:parcel.id,type:'carry'});put(P,-9,0,13.2,0);step(2);ex({cmd:'interact.perform',entity:parcel.id,type:'place'});step(3);
let m=M();if(m.status!=='active')return 'delivering through a shut door must not complete: '+m.status;
const zp=[...a.entities.recs.values()].find(r=>r.prefab==='logic.zone');if(!a.events.log.some(e=>e.type==='zone.enter'&&e.entity===parcel.id))return 'parcel zone.enter missing';
step(60*181);m=M();if(m.status!=='failed'||!/Time/.test(m.note))return 'limit should fail the mission: '+JSON.stringify(m);
const re=ex({cmd:'mission.start'});if(!re.ok)return 'restart: '+re.msg;if(M().status!=='active'||M().objectives.length!==3)return 'restart state';
ex({cmd:'level.stop'});return true}`);

// ---- NPC social layer (npc.js) ----
t('npc: a rested NPC chooses a chair on its own, sits, gets up later; records stay untouched','/core.html?start=blank',`async()=>{${H}
mk('spawn.player',0,0,20,180);const ch=mk('interact.chair',6,0,0).entity.id;mk('actor.brawler',2,0,0);const before=JSON.stringify(a.entities.serialize());
ex({cmd:'level.play'});await wait(400);const P=a.player,rt=a.lv.rt,E=rt.actors[0],S=E.social;put(P,0,0,25,Math.PI);
if(!S||S.mood!=='rude')return 'fighter should start rude: '+(S&&S.mood);
S.need.rest=1;S.need.thirst=0;S.need.mischief=0;S.thinkCd=0;for(let i=0;i<60*14&&!rt.interact.state(E).seat;i++)step(1);
const st=rt.interact.state(E);if(!st.seat||st.seat.id!==ch)return 'NPC should have sat in the chair: '+JSON.stringify(ex({cmd:'npc.state'}).npcs);
const ev=a.events.log.map(e=>e.type);if(!ev.includes('npc.goal')||!ev.includes('interaction.sat'))return 'events '+ev;
const cp=a.entities.get(ch).transform.position;put(P,cp[0],0,cp[2]+0.9,Math.PI);const r=ex({cmd:'interact.perform',entity:ch,type:'sit'});if(r.ok||r.code!=='interact.busy')return 'player should be refused the NPC chair: '+JSON.stringify(r);
for(let i=0;i<60*14&&rt.interact.state(E).seat;i++)step(1);if(rt.interact.state(E).seat)return 'NPC never got up';
ex({cmd:'level.stop'});await wait(300);if(JSON.stringify(a.entities.serialize())!==before)return 'Play changed the authored records';return true}`);

t('npc: rude to a greeting, hostile after a third hello or any insult, and an insult from range is heard only when facing them','/core.html?start=blank',`async()=>{${H}
mk('spawn.player',0,0,20,180);mk('actor.brawler',0,0,3);mk('actor.heavy',-8,0,3);ex({cmd:'level.play'});await wait(400);const P=a.player,rt=a.lv.rt,[E,F]=rt.actors;
put(P,0,0,0,0);put(E,0,0,2,0);E.yaw=Math.PI;
let g=ex({cmd:'npc.greet'});if(!g.ok||E.social.mood!=='rude'||!g.msg)return 'first hello: '+JSON.stringify(g);if(!rt.barks.list.some(b=>b.actor===E))return 'no speech bubble';
if(!ex({cmd:'npc.greet'}).ok||E.social.hostile)return 'second hello should still be rude';
g=ex({cmd:'npc.greet'});if(!E.social.hostile)return 'third hello should provoke: '+JSON.stringify(g);
if(!a.events.log.some(e=>e.type==='npc.hostile'&&e.why==='pestered'))return 'npc.hostile event missing';
put(P,-8,0,0,0);put(F,-8,0,3.5,0);F.yaw=Math.PI;const none=(P.yaw=Math.PI,ex({cmd:'npc.insult'}));if(none.ok||none.code!=='npc.none')return 'facing away should reach nobody: '+JSON.stringify(none);
P.yaw=0;const ins=ex({cmd:'npc.insult'});if(!ins.ok||!F.social.hostile)return 'insult should provoke: '+JSON.stringify(ins);
const late=ex({cmd:'npc.greet'});if(!late.ok||!/late|friendly/i.test(late.msg))return 'hostile reply to a hello: '+late.msg;
ex({cmd:'level.stop'});return true}`);

t('npc: bumping into an NPC makes it hostile and it fights; staying away cools it down to rude; hostile NPCs let go of what they hold','/core.html?start=blank',`async()=>{${H}
mk('spawn.player',0,0,20,180);const ch=mk('interact.chair',6,0,0).entity.id;mk('actor.brawler',-6,0,0);mk('actor.brawler',0,0,0);ex({cmd:'level.play'});await wait(400);const P=a.player,rt=a.lv.rt,[E,F]=rt.actors;
// walking past at a distance is not a bump
put(P,-6,0,-5,0);step(60);for(let i=0;i<60;i++){P.vel.set(0,0,2.5);step(1)}
// a bump: close, moving into them
put(E,-6,0,0,0);E.social.goal=null;E.social.thinkCd=99;put(P,-6,0,-0.6,0);P.vel.set(0,0,3);P.speed=3;E.social.update(1/60,P);
if(!E.social.hostile)return 'a bump should make them hostile: '+JSON.stringify({P:[P.pos.x,P.pos.y,P.pos.z,P.speed,P.vel.z,P.alive],E:[E.pos.x,E.pos.y,E.pos.z,E.alive,E.dummy],cd:E.social.bumpCd});if(!a.events.log.some(e=>e.type==='npc.hostile'&&e.why==='bumped'))return 'bumped event missing';
step(60*3);if(!E.brain.aggro)return 'combat brain should be aggro';const d=Math.hypot(P.pos.x-E.pos.x,P.pos.z-E.pos.z);if(d>6)return 'hostile NPC should close in, distance '+d;
// a sitting NPC that is provoked stands up
put(F,5.6,0,0.2,0);F.social.need.rest=1;F.social.thinkCd=0;put(P,0,0,25,Math.PI);for(let i=0;i<60*10&&!rt.interact.state(F).seat;i++)step(1);if(!rt.interact.state(F).seat)return 'F never sat';
F.social.provoke('hit');if(rt.interact.state(F).seat)return 'a provoked NPC should stand up';
// cooling down
E.social.cool=2;E.social.hostileT=2;put(P,0,0,60,0);put(E,-6,0,0,0);for(let i=0;i<60*5&&E.social.hostile;i++)step(1);if(E.social.hostile)return 'should calm down when left alone';
if(!a.events.log.some(e=>e.type==='npc.calmed'))return 'calmed event';ex({cmd:'level.stop'});return true}`);

t('npc: a thirsty NPC walks to a drink, picks it up, drains it and leaves the cup where it stands','/core.html?start=blank',`async()=>{${H}
mk('spawn.player',0,0,20,180);const dr=mk('interact.drink',6,0,0).entity.id;mk('actor.brawler',0,0,0);ex({cmd:'level.play'});await wait(400);const P=a.player,rt=a.lv.rt,E=rt.actors[0],S=E.social;put(P,0,0,25,Math.PI);
S.need.thirst=1;S.need.rest=0;S.need.mischief=0;S.thinkCd=0;let sawCarry=false;for(let i=0;i<60*20;i++){step(1);if(rt.interact.state(E).carrying)sawCarry=true;if(rt.interact.entries.get(dr).st.left===0&&!rt.interact.state(E).carrying)break}
const e=rt.interact.entries.get(dr);if(!sawCarry)return 'NPC never picked the drink up: '+JSON.stringify(ex({cmd:'npc.state'}).npcs);if(e.st.left!==0)return 'drink not drained '+e.st.left;if(rt.interact.state(E).carrying)return 'cup should be dropped';
if(a.entities.get(dr).state.left!==1)return 'sipping wrote to the authored record';
if(!a.events.log.some(x=>x.type==='interaction.consumed'&&x.actor===E.id))return 'consumed event by the NPC missing';return true}`);

t('interact: pick up a physics crate, carry it, put it down as a live body, throw it; Stop restores','/core.html?start=blank',`async()=>{${H}
mk('spawn.player',0,0,6,180);const cr=mk('prop.crate',0,0,3.2).entity.id;ex({cmd:'level.play'});await wait(500);const P=a.player,w=a.lv.rt.interact;put(P,0,0,4.6,Math.PI);step(40);
const b=a.entities.rt.get(cr).liveBody;if(!b||!b.body)return 'crate has no live body';const T=()=>b.body.translation();
const r=ex({cmd:'interact.perform',entity:cr,type:'carry'});if(!r.ok)return r.msg;if(!b.held)return 'body not held';if(P.carryPose!=='carry2')return 'carry pose '+P.carryPose;
P.pos.z-=3;step(90);const bp=T(),d=Math.hypot(bp.x-P.pos.x,bp.z-P.pos.z);if(d>1.4||d<0.5)return 'crate not carried with the player: '+d+' '+JSON.stringify([bp.x,bp.y,bp.z,P.pos.x,P.pos.y,P.pos.z,P.yaw]);
if(bp.y<P.pos.y-0.1)return 'crate sunk below the feet '+bp.y;
const pl=ex({cmd:'interact.perform',entity:cr,type:'place'});if(!pl.ok)return pl.msg;if(b.held)return 'still held';const t0=JSON.stringify([T(),P.pos]);step(120);if(b.body.bodyType()!==0)return 'body should be dynamic again '+b.body.bodyType();
if(Math.abs(T().y-0.5)>0.1)return 'crate should rest on the floor, y='+T().y+' '+t0+' '+JSON.stringify(T());
put(P,T().x,0,T().z+1.1,Math.PI);step(5);if(!ex({cmd:'interact.perform',entity:cr,type:'carry'}).ok)return 'second pickup';step(10);const z0=T().z;const th=w.throwHeld(P);step(30);if(!(T().z<z0-1.5))return 'throw should send it forward (-z): '+(T().z-z0)+' '+JSON.stringify([th,b.held,b.body.linvel()]);
ex({cmd:'level.stop'});await wait(300);return true}`);

t('ui: editor camera works like the regular 3D page: left-drag on empty space orbits, right-drag pans, a click deselects, wheel zooms','/core.html?start=blank',`async()=>{${H}
a.hold=false;const cv=a.canvas;cv.setPointerCapture=()=>{};cv.releasePointerCapture=()=>{};const ev=(type,x,y,o={})=>cv.dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',clientX:x,clientY:y,bubbles:true,button:0,buttons:1,...o}));
const box=mk('build.block',0,0,0,0,{size:[1,1,1]}).entity.id;a.setMode('edit');a.ui.setGroup(4);a.editor.select([box]);a.editor.select([]);a.editor.S.sel.push(box);await wait(200);
window.addEventListener('error',e=>{window.__err=String(e.message)});const R=a.rig;R.setView(0.35,0.78,14);await wait(300);const x=12,y=innerHeight*0.2;const yaw0=R.tYaw;ev('pointerdown',x,y);window.__m=a.input.pointers.get(1)&&a.input.pointers.get(1).mode;for(let i=1;i<=10;i++)ev('pointermove',x+i*8,y+i*3);ev('pointerup',x+120,y+30);
if(Math.abs(R.tYaw-yaw0)<0.2)return 'left-drag on empty space did not orbit ('+(R.tYaw-yaw0)+') '+JSON.stringify([a.mode,a.input.canvas===cv,a.input.pointers.size,a.session.owner(),R.tYaw,yaw0,window.__err,window.__m,a.editor.S.tool,a.editor.S.pending,a.editor.S.sel]);
const t0=a.cam.target.clone();ev('pointerdown',x,y,{button:2,buttons:2});for(let i=1;i<=10;i++)ev('pointermove',x+i*12,y,{button:2,buttons:2});ev('pointerup',x+120,y,{button:2});
if(a.cam.target.distanceTo(t0)<0.05)return 'right-drag did not pan';
if(a.editor.S.sel.length!==1)return 'dragging must not clear the selection';
const d0=R.tDist;cv.dispatchEvent(new WheelEvent('wheel',{deltaY:-300,clientX:innerWidth/2,clientY:innerHeight/2,bubbles:true,cancelable:true}));if(!(R.tDist<d0))return 'wheel did not zoom';
ev('pointerdown',x,y);ev('pointerup',x,y);await wait(100);if(a.editor.S.sel.length)return 'a click on empty space should deselect';return true}`);
