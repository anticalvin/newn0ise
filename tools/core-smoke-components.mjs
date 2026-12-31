// Components group: the fixed step reads health, trigger, pickup and spawner from any entity; add/remove are undoable and validated.
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app;a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const ex=c=>n0.exec(c);const put=(P,x,y,z)=>{P.pos.set(x,y,z);P.prev.copy(P.pos);P.vel.set(0,0,0);a.phys.teleport(P)};const play=async()=>{ex({cmd:'entity.create',prefab:'spawn.player',id:'sp',position:[0,0,0]});const r=ex({cmd:'level.play'});if(!r.ok)throw new Error(r.msg);await wait(500);step(10);return a.lv.rt};";
t('components: add and remove on any prefab, validated, one undo each','/core.html?start=blank',`async()=>{${H}
ex({cmd:'entity.create',prefab:'prim.box',id:'b1',position:[5,0,5]});
const L=ex({cmd:'component.list'});for(const n of ['health','trigger','pickup','spawner'])if(!L.components[n])return 'list misses '+n;
if(ex({cmd:'component.add',id:'b1',component:'nope'}).ok)return 'unknown component accepted';
if(ex({cmd:'component.add',id:'ghost',component:'health'}).ok)return 'unknown entity accepted';
const bad=ex({cmd:'component.add',id:'b1',component:'health',params:{max:'x'}});if(bad.ok||!/components\\.health\\.max/.test(bad.path||bad.msg))return 'bad param not refused with a path: '+JSON.stringify(bad);
const r=ex({cmd:'component.add',id:'b1',component:'health',params:{max:40}});if(!r.ok)return r.msg;if(a.entities.get('b1').components.health.max!==40)return 'not stored';
if(ex({cmd:'component.add',id:'b1',component:'health'}).ok)return 'double add accepted';
ex({cmd:'undo'});if(a.entities.get('b1').components.health)return 'undo kept it';ex({cmd:'redo'});if(!a.entities.get('b1').components.health)return 'redo lost it';
const s=JSON.stringify(a.entities.serialize());if(!s.includes('"health"'))return 'not saved in the record';
if(!ex({cmd:'component.remove',id:'b1',component:'health'}).ok)return 'remove failed';if(a.entities.get('b1').components.health)return 'still there';
if(ex({cmd:'component.remove',id:'b1',component:'health'}).ok)return 'removing a missing one accepted';return true}`);
t('components: health takes damage, raises events, hides on death, comes back on Stop','/core.html?start=blank',`async()=>{${H}
ex({cmd:'entity.create',prefab:'prim.box',id:'foe',position:[8,0,8]});ex({cmd:'component.add',id:'foe',component:'health',params:{max:50}});
if(ex({cmd:'entity.damage',id:'foe',amount:10}).ok)return 'damage worked outside Play';
const rt=await play();const ev=[];a.events.on('*',e=>{if(/^health|entity.died/.test(e.type))ev.push(e.type)});
const r1=ex({cmd:'entity.damage',id:'foe',amount:20});if(!r1.ok||r1.hp!==30)return 'hp '+JSON.stringify(r1);
if(ex({cmd:'entity.damage',id:'sp',amount:1}).ok)return 'damage on an entity without health accepted';
const r2=ex({cmd:'entity.damage',id:'foe',amount:99});if(!r2.dead)return 'not dead';if(!ev.includes('health.damaged')||!ev.includes('entity.died'))return 'events '+ev;
if(a.entities.rt.get('foe').object.visible)return 'dead entity still visible';
if(a.entities.get('foe').components.health.max!==50)return 'record changed';
ex({cmd:'level.stop'});await wait(300);if(!a.entities.rt.get('foe').object.visible)return 'not restored on Stop';return true}`);
t('components: a trigger fires enter and exit for the player, once-only triggers fire once','/core.html?start=blank',`async()=>{${H}
ex({cmd:'entity.create',prefab:'prim.box',id:'pad',position:[10,0,10],parameters:{size:[0.2,0.2,0.2]}});ex({cmd:'component.add',id:'pad',component:'trigger',params:{size:[4,3,4]}});
const rt=await play();const ev=[];a.events.on('*',e=>{if(/^trigger/.test(e.type))ev.push(e.type+':'+e.entity+':'+e.actor)});
put(a.player,30,0,30);step(5);if(ev.length)return 'fired while outside '+ev;
put(a.player,10,0,10);step(5);if(ev.join()!=='trigger.enter:pad:player')return 'enter '+ev;
put(a.player,30,0,30);step(5);if(ev.join()!=='trigger.enter:pad:player,trigger.exit:pad:player')return 'exit '+ev;
ex({cmd:'level.stop'});await wait(300);ex({cmd:'entity.set',id:'pad',components:{trigger:{once:true}}});ev.length=0;await play();
put(a.player,10,0,10);step(5);put(a.player,30,0,30);step(5);put(a.player,10,0,10);step(5);if(ev.filter(x=>x.startsWith('trigger.enter')).length!==1)return 'once fired '+ev;return true}`);
t('components: pickup collects once, adds to a counter or heals, respawns when asked','/core.html?start=blank',`async()=>{${H}
ex({cmd:'entity.create',prefab:'prim.sphere',id:'coin',position:[12,0,0],parameters:{size:[0.4,0.4,0.4]}});ex({cmd:'component.add',id:'coin',component:'pickup',params:{kind:'coin',amount:5,respawn:2}});
const rt=await play();const w=rt.comp;const ev=[];a.events.on('pickup.collected',e=>ev.push(e));
put(a.player,12,0,0);step(3);if(ev.length!==1||ev[0].amount!==5)return 'collected '+JSON.stringify(ev);if(w.vars.coin!==5)return 'counter '+JSON.stringify(w.vars);
if(a.entities.rt.get('coin').object.visible)return 'still visible';step(5);if(ev.length!==1)return 'collected twice';
put(a.player,40,0,40);step(150);if(!a.entities.rt.get('coin').object.visible)return 'did not respawn';
put(a.player,12,0,0);step(3);if(ev.length!==2)return 'could not collect again';return true}`);
t('components: a spawner keeps at most N spawned entities and removes them on Stop','/core.html?start=blank',`async()=>{${H}
ex({cmd:'entity.create',prefab:'prim.box',id:'gen',position:[-10,0,-10],parameters:{size:[0.5,0.5,0.5]}});ex({cmd:'component.add',id:'gen',component:'spawner',params:{prefab:'prop.crate',every:0.5,max:2}});
const n0n=a.entities.size;const rt=await play();const base=a.entities.size;step(240);const sp=[...a.entities.recs.values()].filter(r=>r.tags.includes('spawned'));
if(sp.length!==2)return 'spawned '+sp.length+' (want 2)';ex({cmd:'level.stop'});await wait(300);
if([...a.entities.recs.values()].some(r=>r.tags.includes('spawned')))return 'spawned entities left after Stop';return a.entities.size===n0n+1||'entity count '+a.entities.size+' vs '+(n0n+1)}`);

t('arsenal: one weapon state machine: fire, empty, reload, ammo, events, snapshot, no DOM needed','/core.html?start=blank',`async()=>{${H}
const {Arsenal}=await import('/src/core/arsenal.js');const ev=[];const defs={smg:{mag:3,reserve:5,reload:0.5,cooldown:0.1,draw:0.2,auto:true,name:'smg'}};
const A=new Arsenal(k=>defs[k]||null,(t,d)=>ev.push(t),'x');if(A.fire()!=='none')return 'fired with nothing';if(A.give('nope'))return 'unknown weapon given';
if(!A.give('smg')||A.cur!=='smg')return 'give did not equip';if(A.give('smg'))return 'second give reported fresh';if(A.ammo.smg.reserve!==11)return 'second give reserve '+A.ammo.smg.reserve;
A.ammo.smg.reserve=5;if(A.fire()!=='wait')return 'fired before the weapon was up';A.step(0.21);if(A.fire()!=='fired')return 'first shot';if(A.fire()!=='wait')return 'cooldown ignored';A.step(0.11);A.fire();A.step(0.11);A.fire();A.step(0.11);
if(A.state.mag!==0)return 'mag '+A.state.mag;if(A.fire()!=='empty')return 'empty not reported';if(!A.reloading)return 'empty did not start a reload';if(A.fire()!=='wait'&&A.fire()!=='reloading')return 'fired while reloading';
let done=null;for(let i=0;i<20&&!done;i++)done=A.step(0.1);if(done!=='reloaded'||A.state.mag!==3||A.state.reserve!==2)return 'reload '+JSON.stringify(A.state);
const s=A.snapshot();const B=new Arsenal(k=>defs[k]||null);B.restore(JSON.parse(JSON.stringify(s)));if(B.cur!=='smg'||B.ammo.smg.mag!==3)return 'snapshot round trip';
for(const k of ['weapon.fired','weapon.empty','weapon.reload.start','weapon.reloaded','weapon.given'])if(!ev.includes(k))return 'missing event '+k;return true}`);
t('arsenal: the third-person guns and the first-person shooter both run on it','/core.html?start=blank',`async()=>{${H}
const g=a.guns,S=a.shooter;if(!g.arsenal||!S.arsenal)return 'a view has no arsenal';if(g.arsenal===S.arsenal)return 'views share state';
g.reset();const fresh=g.give('pistol');if(!fresh||g.cur!=='pistol')return 'guns.give';if(g.inv!==g.arsenal.ammo)return 'inv is not the arsenal ammo';
const mag=g.arsenal.state.mag;g.step(0.6);g.arsenal.fire();if(g.arsenal.state.mag!==mag-1||g.inv.pistol.mag!==mag-1)return 'fire did not spend';g.step(0.5);g.reload();if(g.reloadT<=0)return 'guns.reload did not start';g.step(5);if(g.inv.pistol.mag!==mag)return 'reload did not refill '+g.inv.pistol.mag;
if(S.ammo!==S.arsenal.ammo)return 'shooter ammo is not the arsenal ammo';S.ammo.pistol={mag:2,reserve:9};S.arsenal.cur='pistol';S.wid='pistol';if(S.arsenal.fire()!=='fired'||S.ammo.pistol.mag!==1)return 'shooter spend';
S.fireCd=0;S.arsenal.cd=0;if(S.fireCd!==0)return 'fireCd not a view of cd';return true}`);
t('components: weapon fires through the arsenal, hits a target with health, reloads, is refused without a component','/core.html?start=blank',`async()=>{${H}
ex({cmd:'entity.create',prefab:'prim.box',id:'gun',position:[0,0,10],parameters:{size:[0.5,0.5,0.5]}});ex({cmd:'entity.create',prefab:'prim.box',id:'dummy',position:[0,0,20],parameters:{size:[1,2,1]}});ex({cmd:'entity.create',prefab:'prim.box',id:'far',position:[0,0,300],parameters:{size:[1,2,1]}});
ex({cmd:'component.add',id:'dummy',component:'health',params:{max:100}});ex({cmd:'component.add',id:'far',component:'health',params:{max:100}});
const bad=ex({cmd:'component.add',id:'gun',component:'weapon',params:{weapon:'x',mags:'a'}});if(bad.ok)return 'bad weapon params accepted';
ex({cmd:'component.add',id:'gun',component:'weapon',params:{weapon:'pistol',mags:1,range:30}});
if(ex({cmd:'entity.fire',id:'gun'}).ok)return 'fired outside Play';const rt=await play();const ev=[];a.events.on('*',e=>{if(/^weapon/.test(e.type))ev.push(e.type+':'+e.owner)});
if(ex({cmd:'entity.fire',id:'dummy'}).ok)return 'fired an entity with no weapon';
const r=ex({cmd:'entity.fire',id:'gun',target:'dummy'});if(r.result!=='fired'||!r.hit)return 'shot '+JSON.stringify(r);const hp=rt.comp.hp.get('dummy');if(!(hp<100))return 'target took no damage '+hp;
if(ex({cmd:'entity.fire',id:'gun',target:'far'}).result!=='wait')return 'cooldown';step(60);const m=ex({cmd:'entity.fire',id:'gun',target:'far'});if(m.hit)return 'hit out of range';
if(rt.comp.hp.get('far')!==100)return 'out of range target hurt';if(!ev.includes('weapon.fired:gun'))return 'events '+ev;
const A=rt.comp.arsenal('gun');for(let i=0;i<20;i++){step(30);const q=ex({cmd:'entity.fire',id:'gun'});if(q.result==='empty')break}
if(!ex({cmd:'entity.reload',id:'gun'}).ok&&!A.reloading)return 'reload refused';step(200);if(A.state.mag<=0)return 'reload did not refill '+JSON.stringify(A.state);return true}`);
t('components: ai follows, flees and patrols; character speed and contact damage; Stop puts it back','/core.html?start=blank',`async()=>{${H}
ex({cmd:'entity.create',prefab:'prim.box',id:'z',position:[10,0,10],parameters:{size:[0.5,1.8,0.5]}});ex({cmd:'component.add',id:'z',component:'character',params:{team:'enemy',speed:4,contactDamage:30,contactRange:1.5}});ex({cmd:'component.add',id:'z',component:'ai',params:{behaviour:'follow',sight:60}});
ex({cmd:'entity.create',prefab:'prim.box',id:'p',position:[-20,0,-20],parameters:{size:[0.5,1.8,0.5]}});ex({cmd:'component.add',id:'p',component:'ai',params:{behaviour:'patrol',leg:[8,0,0]}});
const rt=await play();const o=a.entities.rt.get('z').object,po=a.entities.rt.get('p').object;a.player.hp=a.player.maxHp=100000;put(a.player,0,0,0);step(2);const d0=Math.hypot(o.position.x-a.player.pos.x,o.position.z-a.player.pos.z);step(120);const d1=Math.hypot(o.position.x-a.player.pos.x,o.position.z-a.player.pos.z);
if(!(d1<d0-4))return 'did not follow '+d0+' -> '+d1;if(d0-d1>4*2+1)return 'moved faster than its speed '+(d0-d1);
const px=[];for(let i=0;i<10;i++){step(30);px.push(po.position.x)}if(Math.max(...px)-Math.min(...px)<3)return 'patrol did not move '+px;
put(a.player,o.position.x,o.position.y,o.position.z);const hp0=a.player.hp;step(30);if(!(a.player.hp<hp0))return 'no contact damage '+hp0+' '+a.player.hp;
ex({cmd:'component.remove',id:'z',component:'ai'});ex({cmd:'component.add',id:'z',component:'ai',params:{behaviour:'flee',sight:60}});a.player.hp=100000;put(a.player,o.position.x+1,o.position.y,o.position.z);const f0=Math.hypot(o.position.x-a.player.pos.x,o.position.z-a.player.pos.z);step(90);const f1=Math.hypot(o.position.x-a.player.pos.x,o.position.z-a.player.pos.z);if(!(f1>f0+2))return 'did not flee '+f0+' -> '+f1;
ex({cmd:'level.stop'});await wait(300);const r=a.entities.get('z').transform.position;if(Math.abs(o.position.x-r[0])>1e-6||Math.abs(o.position.z-r[2])>1e-6)return 'not put back on Stop';return true}`);
t('session: shooter.active, geo.active and firstLight.active are views of the session stack, not flags','/core.html?start=blank',`async()=>{${H}
const S=a.shooter,s=a.session;if(S.active||a.geo.active||a.firstLight.active)return 'something active at boot';
const d=Object.getOwnPropertyDescriptor(S,'active');if(!d||!d.get||d.set)return 'shooter.active is a stored flag';
let c=a.geo;while(c&&!Object.getOwnPropertyDescriptor(c,'active')&&!Object.getOwnPropertyDescriptor(Object.getPrototypeOf(c),'active'))c=null;if(!c)return 'geo.active is not an accessor';
s.enter('fps');if(!S.active)return 'enter(fps) did not make shooter.active true';s.enter('modal');if(!S.active)return 'a modal hid fps';s.leave('modal');s.leave('fps');if(S.active)return 'leave(fps) left it active';
s.enter('geo');if(!a.geo.active)return 'enter(geo)';s.leave('geo');if(a.geo.active)return 'leave(geo)';s.enter('firstlight');if(!a.firstLight.active)return 'enter(firstlight)';s.leave('firstlight');if(a.firstLight.active)return 'leave(firstlight)';
const r=ex({cmd:'session.set',mode:'fps',loadout:['pistol']});ex({cmd:'level.play'});await wait(500);step(5);if(!S.active)return 'fps session did not start through Play';ex({cmd:'level.stop'});await wait(300);return !S.active||'still active after Stop'}`);

t('creator-course: build via inspector, actual zone steps, stop undo and portable project reopen','/core.html?start=blank',`async()=>{${H}
const q=s=>document.querySelector(s), put0=(x,z)=>{put(a.player,x,0,z);step(10)};
for(const [id,z] of [['zone-a',10],['zone-b',20]])ex({cmd:'entity.create',prefab:'logic.zone',id,position:[0,0,z],parameters:{zone:id,size:[4,3,4]}});
ex({cmd:'entity.create',prefab:'logic.mission',id:'course',position:[2,0,0],parameters:{title:'Creator Course'}});
q('#mode [data-m=edit]').click();await wait(150);q('[data-workspace=Scene]').click();await wait(250);q('[data-entity=course]').click();await wait(250);
let panel=q('[data-checkpoint-authoring]');if(!panel)return 'missing course inspector';panel.querySelector('[data-course-add]').click();panel.querySelector('[data-course-add]').click();if(panel.querySelector('[data-course-apply]').disabled)return 'apply disabled';panel.querySelector('[data-course-apply]').click();await wait(200);
const saved=a.entities.get('course').parameters.rules;if(JSON.parse(saved).length!==3)return 'not compiled';ex({cmd:'undo'});if(a.entities.get('course').parameters.rules!=='[]')return 'undo did not restore';ex({cmd:'redo'});if(a.entities.get('course').parameters.rules!==saved)return 'redo did not restore';
await play();put0(0,20);if(a.lv.rt.rules.find('course').status!=='active'||a.lv.rt.rules.find('course').obj.get('course.v1.1').done)return 'out of order accepted';put0(0,0);put0(0,10);if(!a.lv.rt.rules.find('course').obj.get('course.v1.0').done)return 'first not reached';put0(0,20);if(a.lv.rt.rules.find('course').status!=='complete')return 'not complete';
ex({cmd:'level.stop'});await wait(500);if(a.entities.get('course').parameters.rules!==saved)return 'authoring modified in Play';
const store=await import('/src/core/projectstore.js');const doc=await a.core.serialize();const bytes=await store.exportZip({manifest:store.newManifest('Creator Course'),scenes:{main:doc}});const unpack=store.importZip(bytes);a.newScene();await a.core.load(unpack.scenes.main);if(a.entities.get('course').parameters.rules!==saved)return 'project roundtrip failed';return true}`);
t('creator-course: data component additions and removals restore precisely with entity.set undo','/core.html?start=blank',`async()=>{${H}
ex({cmd:'entity.create',prefab:'prim.box',id:'cbox',position:[0,0,8]});const c=()=>a.entities.get('cbox').components;ex({cmd:'entity.set',id:'cbox',components:{health:{max:44},trigger:{once:true}}});if(c().health.max!==44)return 'first';ex({cmd:'undo'});if(c().health||c().trigger)return 'undo retained component';ex({cmd:'redo'});if(c().health.max!==44||!c().trigger.once)return 'redo lost component';ex({cmd:'entity.set',id:'cbox',components:{trigger:null}});ex({cmd:'undo'});if(!c().trigger.once)return 'undo remove';ex({cmd:'redo'});if(c().trigger)return 'redo retained component';return true}`);


t('creator-road: real native vehicle drives through streamed cells, project roundtrip and teardown','/core.html?start=blank&stream=phone',`async()=>{${H}
const r=ex({cmd:'entity.create',prefab:'drive.stream',id:'long-road',position:[0,0,0],parameters:{length:1536,amplitude:0,detailAmplitude:0}});if(!r.ok)return r.msg;ex({cmd:'entity.create',prefab:'vehicle.car',id:'roadcar',position:[0,0,6],parameters:{model:'compact'}});ex({cmd:'entity.create',prefab:'spawn.player',id:'driver',position:[-2,0,6]});const authored=JSON.stringify(a.entities.get('long-road'));const p=ex({cmd:'level.play'});if(!p.ok)return p.msg;await wait(500);const c=a.lv.rt.cars[0],s=a.streaming;if(!s.world?.id.startsWith('creator-road:')||!c)return 'not using native provider';a.hold=true;
for(let i=0;i<50;i++){s.tick(.1);step(3)};if(!s.isReady(0,6))return 'initial cell not ready';const e=a.lv.enterCar(c);if(!e.ok)return 'boarding '+e.msg;step(180);if(a.driving!==c)return 'not boarded';const start=c.cp.z;
let max=0,grounded=0,visited=new Set(),unloaded=0;for(let i=0;i<3600&&c.cp.z<650;i++){a.input.mv.y=1;a.input.mv.x=0;step(1);if(i%6===0){s.tick(.1);visited.add(s.grid.at(c.cp.x,c.cp.z).join(','));max=Math.max(max,s.report().sectors.full);if(c.onGround>=3)grounded++;}}a.input.mv.y=0;unloaded=s.stats.unloaded;if(c.cp.z-start<500)return 'distance '+c.cp.z+' grounded '+grounded+' y '+c.cp.y+' cells '+visited.size;if(visited.size<8||unloaded<1||max>18)return 'stream metrics '+[visited.size,unloaded,max];if(grounded<100||c.cp.y<-.2)return 'wheel grounding '+grounded+' '+c.cp.y;
ex({cmd:'level.stop'});await wait(300);if(s.world||s.sectors.size||JSON.stringify(a.entities.get('long-road'))!==authored)return 'Stop leaked state';const store=await import('/src/core/projectstore.js'),doc=await a.core.serialize(),bytes=await store.exportZip({manifest:store.newManifest('Road'),scenes:{main:doc}}),unpack=store.importZip(bytes);a.newScene();await a.core.load(unpack.scenes.main);if(JSON.stringify(a.entities.get('long-road'))!==authored)return 'recipe roundtrip';return true}`);
