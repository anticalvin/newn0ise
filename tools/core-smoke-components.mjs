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
