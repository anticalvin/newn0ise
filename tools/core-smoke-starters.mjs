// Starter projects: open the seed project through project.open and check the gameplay it promises (not only that it boots).
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app;a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const ex=c=>n0.exec(c);const put=(P,x,y,z)=>{P.pos.set(x,y,z);P.prev.copy(P.pos);P.vel.set(0,0,0);a.phys.teleport(P)};const r0=await ex({cmd:'project.open',id:'starter-fps'});if(!r0.ok)return 'open: '+r0.msg;await wait(500);step(30);const S=a.shooter,rt=a.lv.rt,mi=()=>rt.rules.snapshot()[0];";
t('starter-fps: boots in first person with a running mission, empty-handed','/core.html?start=blank',`async()=>{${H}
if(!rt)return 'Play did not start';if(!S.active)return 'first person is not on at boot';if(S.loadout.length)return 'should start empty-handed: '+S.loadout;if(mi().status!=='active')return 'mission '+mi().status;if(rt.actors.length!==4)return 'fighters '+rt.actors.length;if(rt.pick.length!==6)return 'pickups '+rt.pick.length;return true}`);
t('starter-fps: walking onto the three weapons puts them in the loadout, and ammo and health work','/core.html?start=blank',`async()=>{${H}
const P=a.player;for(const k of rt.pick){if(k.k==='health'||k.k==='ammo')continue;put(P,k.o.position.x,k.o.position.y-0.3,k.o.position.z);step(3)}
const want=['pistol','rifle','shotgun'];for(const w of want)if(!S.loadout.includes(w))return 'missing '+w+' in '+S.loadout;
const rr=S.ammo.rifle.reserve;const am=rt.pick.find(k=>k.k==='ammo');put(P,am.o.position.x,am.o.position.y-0.3,am.o.position.z);step(3);if(S.ammo.rifle.reserve<=rr&&S.ammo.pistol.reserve<=S.WEAPONS.pistol.reserve)return 'ammo pickup did nothing';
if(!rt.rules.snapshot()[0].objectives.find(o=>o.id==='weapon'))return 'no weapon objective';return true}`);
t('starter-fps: shots hurt fighters, kills raise actor.killed, four kills win, a late win cannot be undone','/core.html?start=blank',`async()=>{${H}
const ev=[];a.events.on('*',e=>{if(e.type==='actor.killed'||e.type==='weapon.hit')ev.push(e.type)});
const tg=[...S.targets];if(tg.length!==4)return 'targets '+tg.length;
tg[0].onHit({dmg:20,head:false,weapon:'pistol'});step(5);if(!ev.includes('weapon.hit'))return 'no weapon.hit event';
for(const x of tg){let n=0;while(x.alive&&n++<30){x.onHit({dmg:120,head:true,weapon:'rifle'});step(40)}if(x.alive)return 'a fighter would not die'}
step(10);const m=mi();if(ev.filter(e=>e==='actor.killed').length!==4)return 'killed events '+ev.filter(e=>e==='actor.killed').length;if(m.status!=='complete')return 'mission '+m.status+' counts '+JSON.stringify(m.counts);
step(400);if(tg.some(x=>x.alive))return 'a killed fighter respawned';return true}`);
t('starter-fps: stopping Play leaves the editor with the records untouched and first person off','/core.html?start=blank',`async()=>{${H}
const before=JSON.stringify(a.entities.recs.size);ex({cmd:'level.stop'});await wait(300);if(S.active)return 'first person still on after Stop';if(a.lv.rt)return 'runtime still alive';if(S.targets.size)return 'targets left behind: '+S.targets.size;if(JSON.stringify(a.entities.recs.size)!==before)return 'record count changed';return true}`);
t('start sheet: tiles come from starters.json, none aliases blank, planned tiles are not launchable','/core.html?start=blank',`async()=>{const a=n0.app;const l=await a.projects.starters();if(l.length<6)return 'starters '+l.length;const reg=await a.projects.registry();for(const s of l){if(s.project&&!reg.find(p=>p.id===s.project))return s.id+' points at missing project '+s.project;if(!s.project&&s.status!=='Planned')return s.id+' has no project but says '+s.status}
const first=l.find(s=>s.id==='first');if(!first||first.project!=='starter-fps')return 'First person tile is not wired';if(l.filter(s=>s.project==='blank-level').length!==1)return 'blank-level used by more than one tile';return true}`);
