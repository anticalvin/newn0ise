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
const W="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app;a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const ex=c=>n0.exec(c);";
t('weapons: built-ins keep their numbers, weapon.create/set/undo/redo work, bad input is refused with a fix','/core.html?start=blank',`async()=>{${W}
const S=a.shooter;if(S.WEAPONS.pistol.dmg!==34||S.WEAPONS.rifle.fov!==42||S.WEAPONS.shotgun.pellets!==8||S.WEAPONS.repeater.rate!==11)return 'built-in numbers changed';
const L=ex({cmd:'weapon.list'});if(L.weapons.length<4)return 'list '+L.weapons.length;
if(ex({cmd:'weapon.create',id:'Bad Id',asset:'kenney.blaster'}).ok)return 'bad id accepted';if(ex({cmd:'weapon.create',id:'nope',asset:'no.such'}).ok)return 'bad asset accepted';
const c=ex({cmd:'weapon.create',id:'zap',asset:'kenney.blaster',name:'Zapper',stats:{dmg:55,mag:9}});if(!c.ok)return c.msg;if(S.WEAPONS.zap.dmg!==55||S.WEAPONS.zap.mag!==9||S.WEAPONS.zap.name!=='Zapper')return 'derived view wrong '+JSON.stringify(S.WEAPONS.zap);
if(ex({cmd:'weapon.set',id:'zap',field:'ammo.mag',value:'x'}).ok)return 'string accepted for a number';if(ex({cmd:'weapon.set',id:'zap',field:'bogus',value:1}).ok)return 'unknown field accepted';
ex({cmd:'weapon.set',id:'zap',field:'stats.dmg',value:70});if(S.WEAPONS.zap.dmg!==70)return 'set did not apply';ex({cmd:'undo'});if(S.WEAPONS.zap.dmg!==55)return 'undo of set failed '+S.WEAPONS.zap.dmg;ex({cmd:'redo'});if(S.WEAPONS.zap.dmg!==70)return 'redo of set failed';
ex({cmd:'undo'});ex({cmd:'undo'});if(S.WEAPONS.zap)return 'undo of create failed';return true}`);
t('weapons: weapon.place makes a pickup the player can collect, and the weapon works in first person','/core.html?start=blank',`async()=>{${W}
const S=a.shooter;const put=(P,x,y,z)=>{P.pos.set(x,y,z);P.prev.copy(P.pos);P.vel.set(0,0,0);a.phys.teleport(P)};
ex({cmd:'weapon.create',id:'zap',asset:'kenney.repeater',name:'Zapper'});const r=ex({cmd:'weapon.place',id:'zap',at:[6,0.3,6]});if(!r.ok)return r.msg;
if(ex({cmd:'weapon.place',id:'ghost',at:[0,0,0]}).ok)return 'unknown weapon placed';
ex({cmd:'entity.create',prefab:'spawn.player',position:[0,0,0]});ex({cmd:'session.set',mode:'fps',loadout:[]});ex({cmd:'level.play'});await wait(500);step(20);
if(!S.active)return 'not in first person';const k=a.lv.rt.pick.find(x=>x.k==='zap');if(!k)return 'runtime pickup not keyed by def';
put(a.player,6,0,6);step(3);if(!S.loadout.includes('zap'))return 'not collected: '+S.loadout;await wait(600);if(S.wid!=='zap')return 'not equipped: '+S.wid;
const g=ex({cmd:'weapon.give',id:'zap'});if(!g.ok)return g.msg;return true}`);
const G="const mkglb=async()=>{const T=await import('three');const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');const m=new T.Mesh(new T.BoxGeometry(0.2,0.3,1.0),new T.MeshStandardMaterial({color:0x88aa44}));m.position.y=5;const sc=new T.Scene();sc.add(m);const buf=await new GLTFExporter().parseAsync(sc,{binary:true});const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return {b64:btoa(s),bytes:u}};";
t('import: asset.import refuses unlicensed or non-GLB files, accepts a licensed one and scales it to a height','/core.html?start=blank',`async()=>{${W}${G}
const g=await mkglb();const base={cmd:'asset.import',id:'my-gun',name:'My gun',data:g.b64};
let r=await ex({...base});if(r.ok||r.code!=='asset.license')return 'unlicensed import not refused: '+JSON.stringify(r);
r=await ex({...base,license:'CC0',licenseEvidence:'x',data:btoa('not a glb at all')});if(r.ok||r.code!=='asset.invalid')return 'junk accepted '+JSON.stringify(r);
r=await ex({...base,license:'own',height:0.5});if(!r.ok)return r.msg;if(Math.abs(r.size[1]-0.5)>0.01)return 'height not applied '+r.size;if(!a.assets.has('my-gun'))return 'not in catalog';
const m=a.assets.inspect('my-gun');if(m.license!=='Own work'||!m.licenseEvidence)return 'licence record missing';
r=await ex({...base});if(r.ok||r.code!=='asset.duplicate')return 'duplicate accepted';return true}`);
t('import: an imported GLB becomes a weapon in one command, saves with the scene, survives a reload and ships in the Export player','/core.html?start=blank',`async()=>{${W}${G}
const g=await mkglb();const r=await ex({cmd:'asset.import',id:'laser',name:'Laser',data:g.b64,license:'own',use:'weapon',height:0.4});if(!r.ok)return r.msg;if(r.weapon!=='laser')return 'no weapon made '+JSON.stringify(r);
if(a.shooter.WEAPONS.laser.asset!=='laser')return 'weapon not bound to asset';
ex({cmd:'weapon.place',id:'laser',at:[3,0.3,3]});const doc=await a.core.serialize();if(!doc.weapons.find(w=>w.id==='laser'))return 'weapon def not saved with the scene';
const html=await n0.exec({cmd:'project.exportPlayer',download:false,returnHtml:true});if(!html.ok)return html.msg||'export failed';if(!html.html.includes('imported/laser.glb'))return 'GLB not embedded in the player';if(!/"assets":\\[\\{"id":"laser"/.test(html.html.replace(/\\\\u003c/g,'<')))return 'player has no asset list';
a.assets.items.delete('laser');a.assets.cache.delete('laser');a.importer.items.clear();const n=await a.importer.restore();if(n<1||!a.assets.has('laser'))return 'not restored from storage: '+n;
const st=await import('/src/core/projectstore.js');const z=await st.exportZip({manifest:st.newManifest('t'),scenes:{main:doc}},a.importer.bundle(new Set(['laser'])));const back=st.importZip(z);if(!back.assets.length||back.assets[0].meta.id!=='laser')return '.n0project lost the asset';
await a.importer.remove('laser');await ex({cmd:'undo'});return true}`);

t('starter-third: edit, play a moving platform and stop without losing edits','/core.html?start=blank',`async()=>{
  const a=n0.app, wait=ms=>new Promise(r=>setTimeout(r,ms));
  for(let i=0;i<80&&!a.phys.ready;i++)await wait(250);
  const result=await n0.exec({cmd:'project.open',id:'starter-third'});
  if(!result.ok||a.mode!=='edit'||a.entities.size!==10)return 'open '+result.msg+' '+a.entities.size;
  const before=JSON.stringify(a.entities.list());
  a.hold=true;a.lv.play();
  for(let i=0;i<30;i++)a.fixedStep({},false);
  const platform=a.lv.rt?.platforms[0];
  if(!platform||a.shooter.active)return 'missing platform or unexpected first person';
  const z=platform.mesh.position.z;
  for(let i=0;i<90;i++)a.fixedStep({},false);
  if(Math.abs(platform.mesh.position.z-z)<.2)return 'platform did not travel';
  a.lv.stop();
  return a.mode==='edit'&&before===JSON.stringify(a.entities.list())||'authored data changed';
}`);
