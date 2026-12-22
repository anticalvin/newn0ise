// Living-world layer: actors, fixed-step movement, combat, grab, props, saves, lab. Same format as core-smoke.mjs.
// The page's own loop is held (app.hold) and the fixed 60 Hz step is driven by hand, so results do not depend on the software-GL frame rate.
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app,C=a.combat,P=a.player,W=a.water;a.hold=true;const mv=(x,y,run=false,analog=false)=>{const m=a.input.mv;m.x=x;m.y=y;m.run=run;m.analog=analog};const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};const ready=async()=>{for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);return a.phys.ready};await ready();";

for(const [nm,url] of [['blank','/core.html?start=island'],['coast','/core.html?start=coast'],['lab','/core.html?start=lab']])
t('living: '+nm+' starts clean with the player as an Actor',url,`async()=>{${H}
if(!(P.isPlayer&&typeof P.tryAttack==='function'&&P.character))return 'player is not an Actor';if(!a.phys.ready)return 'physics '+a.phys.error;if(a.session.owner()!=='play')return 'owner '+a.session.owner();
step(90);if(!P.onGround)return 'player not standing after 1.5 s';if(!(a.character&&a.character===P.character))return 'app.character not the actor character';
if('${nm}'==='coast'){if(C.enemies().length!==2)return 'coast fighters '+C.enemies().length;if(!a.boulders.items.some(b=>b.kind==='crate')||!a.boulders.items.some(b=>b.kind==='barrel'))return 'coast props missing'}
if('${nm}'==='blank'&&(C.enemies().length||a.boulders.items.length))return 'blank not empty';
if('${nm}'==='lab'){if(a.name!=='COMBAT LAB')return a.name;if(!a.core.noSave)return 'lab can overwrite the autosave'}
return true}`);

t('living: walk, run and jump with analog speed and variable height','/core.html?start=island',`async()=>{${H}
mv(0,1,false);step(120);const walk=P.speed;mv(0,1,true);step(120);const run=P.speed;
if(Math.abs(walk-3.6)>0.3)return 'jog (keyboard default) '+walk;if(Math.abs(run-6.2)>0.4)return 'sprint '+run;a.input.mv.walk=true;mv(0,1,false);a.input.mv.walk=true;step(120);const slowWalk=P.speed;a.input.mv.walk=false;if(Math.abs(slowWalk-1.7)>0.25)return 'walk (Z) '+slowWalk;
mv(0,0);step(60);let y0=P.pos.y;a.input.edge.jump=true;a.input.jumpHeld=true;let top=y0;for(let i=0;i<70;i++){a.fixedStep({},false);top=Math.max(top,P.pos.y)}const full=top-y0;
step(90);y0=P.pos.y;a.input.edge.jump=true;a.input.jumpHeld=false;let top2=y0;for(let i=0;i<70;i++){a.fixedStep({},false);top2=Math.max(top2,P.pos.y)}const tap=top2-y0;
if(!(full>1.0))return 'jump too low '+full;if(!(tap<full*0.8))return 'tap jump is not shorter: '+tap+' vs '+full;
mv(0,0.5,false,true);step(120);if(!(P.speed<TUNE_WALK()+0.2&&P.speed>0.6))return 'analog half stick '+P.speed;return true;function TUNE_WALK(){return 1.7}}`);

t('living: camera and render motion stay smooth at 30, 60 and 144 fps','/core.html?start=island',`async()=>{${H}
const out=[];for(const fps of [30,60,144]){P.respawn(0,0,0);P.inv=0;a.rig.snap();step(60);mv(0,1,true);a.cam.yaw=0;a.rig.tYaw=0;a.rig.yaw=0;
 let acc=0,last=null,max=0,sum=0,n=0;const dt=1/fps;const cp=new a.camera.position.constructor();
 for(let f=0;f<fps*3;f++){acc+=dt;while(acc>=1/60){a.fixedStep({},false);acc-=1/60}const al=acc*60;a.phys.interp(al);for(const x of C.actors)x.render(al,dt);a.cam.target.set(P.rpos.x,P.rpos.y+1.5,P.rpos.z);a.rig.update(dt,{explore:true,player:P.pos,vel:P.vel,speed:P.speed,lock:null,combat:false,dodge:false});
  if(f>fps){if(last){const d=a.camera.position.distanceTo(last)/dt;sum+=d;n++;max=Math.max(max,Math.abs(d-(sum/n)))}last=a.camera.position.clone()}}
 out.push([fps,+(sum/n).toFixed(2),+max.toFixed(2)]);}
for(const [fps,mean,dev] of out){if(!(mean>3))return 'camera not following at '+fps+' fps: '+mean;if(dev>mean*0.18)return 'camera jitter at '+fps+' fps: deviation '+dev+' of mean '+mean}return true}`);

t('living: grab lifts a crate, drags a heavy boulder low, a thrown crate hurts a fighter','/core.html?start=island',`async()=>{${H}
const gy=x=>a.terrain.hAt(x,6);const crate=a.boulders.add(3,gy(3)+0.6,6,0.5,undefined,'crate'),boul=a.boulders.add(-4,gy(-4)+1.9,6,1.9,undefined,'boulder');step(90);
const ndc=new a.ndcClass(0,-0.05);a.cam.target.set(P.pos.x,P.pos.y+1.5,P.pos.z);a.rig.snap();a.rig.update(0.016,{explore:true,player:P.pos,vel:P.vel,speed:0,lock:null,combat:false,dodge:false});
if(!a.grab.start(ndc,{p:crate,point:crate.p.clone(),dist:6}))return 'grab did not start';a.grab.liftBias=3;step(150);const lift=crate.cp.y-crate.r-gy(crate.cp.x);a.grab.release();
if(!(lift>=2))return 'crate lifted only '+lift.toFixed(2)+' m';step(120);
a.grab.start(ndc,{p:boul,point:boul.p.clone(),dist:7});a.grab.liftBias=3;step(150);const bl=boul.cp.y-boul.r-gy(boul.cp.x);a.grab.release();if(!(bl<1.2))return 'heavy boulder was lifted '+bl.toFixed(2)+' m';
const f=C.add('brawler',20,6,Math.PI/2);step(60);const hp=f.hp,c2=a.boulders.add(10,f.pos.y+1.4,6,0.5,undefined,'crate');c2.body.setGravityScale(0,true);c2.body.setLinvel({x:16,y:0,z:0},true);a.input.clearEdges();step(40);
if(!(f.hp<hp))return 'thrown crate did not hurt: '+f.hp+' of '+hp;return true}`);

t('living: punches chain into a combination of different strikes, combo counter rises, block, parry and dodge frames','/core.html?start=island',`async()=>{${H}
const d=C.add('heavy',0,2.0,Math.PI);d.faceTarget=false;d.dummy=true;d.maxHp=d.hp=999;a.core.noSave=true;P.respawn(0,0,0);P.yaw=0;P.inv=0;step(30);const names=[];
P.tryAttack('p');for(let i=0;i<150&&names.length<3;i++){a.fixedStep({},false);if(P.state==='attack'){if(names[names.length-1]!==P.atkName)names.push(P.atkName);if(!P.queued&&P.atkT>0.03&&names.length<3)P.tryAttack('p')}}
if(names.length!==3||new Set(names).size!==3)return 'chain '+names.join();if(!(C.combo.n>=2))return 'combo counter '+C.combo.n;
// block vs unblocked
const E=C.add('brawler',0,6,Math.PI);E.dummy=true;const J={dmg:20,kb:2,stun:.3,hs:.05};const dir={x:0,z:-1};
P.respawn(0,0,0);P.yaw=0;P.inv=0;step(2);P.hp=100;const r1=P.receiveHit(E,J,{x:0,z:-1});const lost=100-P.hp;
P.respawn(0,0,0);P.yaw=0;P.inv=0;step(2);P.hp=100;P.setBlock(true);P.blockT=0.5;const r2=P.receiveHit(E,J,{x:0,z:-1});const lostB=100-P.hp;
if(r1==='ignore'||!(lostB<lost*0.4))return 'block did not cut damage: '+r2+' '+lostB+' vs '+lost;
P.respawn(0,0,0);P.yaw=0;P.inv=0;step(2);E.state='attack';P.setBlock(true);P.blockT=0.05;const r3=P.receiveHit(E,J,{x:0,z:-1});if(r3!=='parry')return 'timed block gave '+r3;
P.respawn(0,0,0);P.yaw=0;P.inv=0;step(60);P.state='free';P.lastDodge=-9;if(!P.tryDodge(1,0))return 'dodge refused';step(3);const hp=P.hp,r4=P.receiveHit(E,J,{x:0,z:-1});if((r4!=='dodge'&&r4!=='ignore')||P.hp!==hp)return 'dodge i-frames '+r4+' hp '+P.hp;return true}`);

t('living: knockdown, getup, KO and respawn all complete','/core.html?start=island',`async()=>{${H}
const E=C.add('brawler',0,4,Math.PI);E.faceTarget=false;E.brain=null;step(30);const K={dmg:16,kb:8,stun:.6,hs:.1,knock:true};
const r=E.receiveHit(P,K,{x:0,z:1});if(r!=='knock'||E.state!=='down')return 'knockdown '+r+' '+E.state;let st=[];for(let i=0;i<260&&E.state!=='free';i++){a.fixedStep({},false);if(st[st.length-1]!==E.state)st.push(E.state)}
if(E.state!=='free'||!st.includes('getup'))return 'getup path '+st.join('>');
E.hp=1;E.inv=0;E.receiveHit(P,{dmg:50,kb:4,stun:.4,hs:.05},{x:0,z:1});if(E.state!=='dead')return 'no KO '+E.state;
E.koAt=C.t;for(let i=0;i<420&&E.state==='dead';i++)a.fixedStep({},false);if(E.state==='dead'||E.hp<=0)return 'fighter did not respawn';
P.hp=1;P.inv=0;P.receiveHit(E,{dmg:50,kb:4,stun:.4,hs:.05},{x:0,z:-1},{unblockable:true});if(P.state!=='dead')return 'player not KO '+P.state;C.respawnPlayer();step(5);if(P.state==='dead'||!(P.hp>0))return 'player did not respawn';return true}`);

t('living: sculpting under a standing actor and a prop does not drop them through','/core.html?start=island',`async()=>{${H}
const crate=a.boulders.add(6,a.terrain.hAt(6,0)+0.6,0,0.5,undefined,'crate');P.respawn(0,0,0);P.inv=0;step(120);
a.core.muted=false;n0.exec({cmd:'terrain.stroke',tool:'raise',center:[0,0],radius:12,strength:1,duration:2.5});await wait(900);a.phys.syncTerrain(false);await wait(300);a.phys.syncTerrain(false);step(300);
const g=a.terrain.hAt(P.pos.x,P.pos.z);if(P.pos.y<g-0.15)return 'actor under ground '+(g-P.pos.y).toFixed(2);const gc=a.terrain.hAt(crate.cp.x,crate.cp.z);if(crate.cp.y<gc-0.1)return 'crate under ground '+(gc-crate.cp.y).toFixed(2);return true}`);

t('living: save, reload and Continue restore actors and prop kinds; old saves still load','/core.html?start=island',`async()=>{${H}
a.core.noSave=false;C.add('heavy',10,10,0);C.add('dummy',-10,10,0);a.boulders.add(5,a.terrain.hAt(5,5)+1,5,0.5,undefined,'crate');a.boulders.add(-5,a.terrain.hAt(-5,5)+1,5,0.45,undefined,'barrel');
const d=JSON.parse(JSON.stringify(await a.core.serialize()));if(d.actors.length!==2)return 'saved actors '+d.actors.length;if(!d.boulders.some(b=>b[5]==='crate')||!d.boulders.some(b=>b[5]==='barrel'))return 'prop kinds not saved';
n0.exec({cmd:'scene.new',preset:'blank'});if(C.enemies().length||a.boulders.items.length)return 'scene.new kept things';
await a.core.load(d);await wait(200);const kinds=C.enemies().map(e=>e.kind).sort().join(),pk=a.boulders.items.map(b=>b.kind).sort().join();
if(kinds!=='dummy,heavy')return 'restored actors '+kinds;if(pk!=='barrel,crate')return 'restored props '+pk;
const old=JSON.parse(JSON.stringify(d));delete old.actors;old.boulders=old.boulders.map(b=>b.slice(0,5));await a.core.load(old);await wait(100);if(C.enemies().length!==0)return 'old save kept fighters';if(!a.boulders.items.every(b=>b.kind==='boulder'))return 'old props not boulders';
await a.core.autosave();const ok=await a.core.restore();if(!ok)return 'Continue could not restore';return true}`);

t('living: commands and console words, limits, undo','/core.html?start=island',`async()=>{${H}
let r=n0.exec({cmd:'actor.spawn',kind:'brawler',x:8,z:8});if(!r.ok||C.enemies().length!==1)return 'spawn '+r.msg;r=n0.exec({cmd:'boulder.drop',kind:'barrel',x:0,z:8});if(!r.ok||!a.boulders.items.some(b=>b.kind==='barrel'))return 'barrel '+r.msg;
for(const w of ['crate','heavy','dummy','fighter']){const q=n0.run(w);if(!q.ok)return w+': '+q.msg}if(C.enemies().length!==4)return 'console fighters '+C.enemies().length;
n0.exec({cmd:'undo'});n0.exec({cmd:'undo'});r=n0.exec({cmd:'actor.clear'});if(!r.ok||C.enemies().length)return 'clear '+r.msg;n0.exec({cmd:'undo'});if(!C.enemies().length)return 'undo clear failed';
for(let i=0;i<12;i++)n0.exec({cmd:'actor.spawn',kind:'dummy',x:i,z:-10});if(C.enemies().length>8)return 'fighter limit '+C.enemies().length;
if(!n0.exec({cmd:'describe'}).commands['actor.spawn'])return 'describe lacks actor.spawn';return true}`);

t('living: input has one owner, combat keys act only in Play, Tab locks on, Tune toggles','/core.html?start=coast',`async()=>{${H}
const key=(k,o={})=>dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,...o}));
a.setMode('edit');key('j');if(a.input.edge.punch)return 'punch latched in the editor';a.setMode('explore');key('j');if(!a.input.edge.punch)return 'J did not latch in Play';a.input.clearEdges();key('k');key('c');if(!a.input.edge.kick||!a.input.edge.dodge)return 'K or C not latched';a.input.clearEdges();
a.ui.showGuide();key('j');if(a.input.edge.punch)return 'punch under a sheet';a.ui.closeAll();
const f=C.enemies().find(e=>e.kind==='brawler');P.pos.set(f.pos.x-4,f.pos.y,f.pos.z);a.cam.yaw=Math.atan2(-(f.pos.x-P.pos.x),-(f.pos.z-P.pos.z));key('Tab');if(!P.lock)return 'Tab did not lock on';key('Tab');if(P.lock)return 'Tab did not release';
const tp=document.querySelector('.tune');if(!tp)return 'no tune panel';const was=tp.hidden;key('t',{code:'KeyT'});await wait(50);if(tp.hidden===was)return 'T did not toggle tune';return true}`);

t('living: Tune values act immediately and the Labs entry exists','/core.html',`async()=>{${H}
const TUNE=a.tune;const keep=TUNE.jog;TUNE.jog=1.2;P.respawn(0,0,0);mv(0,1,false);step(120);const slow=P.speed;TUNE.jog=keep;if(slow>1.5)return 'TUNE.jog ignored: '+slow;
if(n0.xmb.state.layer==='boot'){n0.xmb.act('ok');await wait(400);}if(!n0.xmb.state.cats.some(c=>c.items.some(i=>i.id==='demo-lock'||/Combat lab/.test(i.label))))return 'no way to the labs in the menu';await a.start('lab');await wait(300);if(a.name!=='COMBAT LAB'||document.querySelector('.tune').hidden)return 'Combat lab did not open with its Tune panel: '+a.name;return true}`);

t('living: lab never overwrites the autosave and leaving it restores the scene','/core.html?start=island',`async()=>{${H}
a.core.noSave=false;await a.core.autosave();const before=localStorage.getItem('n0ise.core.scene');if(!before)return 'no baseline save';
await a.start('lab');await wait(300);n0.exec({cmd:'scatter.add',center:[5,5],count:3});await a.core.autosave();if(localStorage.getItem('n0ise.core.scene')!==before)return 'lab overwrote the autosave';
if(a.water.mesh.visible)return 'water visible in arena';await a.start('island');await wait(300);if(!a.water.mesh.visible)return 'water not restored after the lab';if(a.core.noSave)return 'noSave stuck';return true}`);

t('living: first person shooter still runs with the actor player','/core.html?start=island',`async()=>{${H}
a.hold=false;await a.shooter.enter({equip:"pistol"});await wait(600);if(!a.shooter.active)return 'shooter did not start';a.input.keys.add('w');let moved=0;for(let i=0;i<20&&!(moved>0.15);i++){await wait(1000);moved=Math.hypot(P.pos.x,P.pos.z)}a.input.keys.delete('w');   /* software GL runs at 2-3 fps: wait for the sim to cover ground instead of a fixed time */a.shooter.exit();await wait(300);
if(!(moved>0.15))return 'player did not move in first person: '+moved;if(!a.character.root.visible)return 'character hidden after leaving first person';return true}`);

t('physics: the test page opens the model yard and every model rests on the ground','/physics.html',`async()=>{${H}
if(a.name!=='PHYSICS TEST')return 'name '+a.name;const n=a.dyn.count;if(n<30)return 'only '+n+' physical models';step(480);
const bad=[];for(const[id,L]of a.dyn.live){const p=L.b.p,g=a.terrain.hAt(p.x,p.z);if(p.y<g-0.2||!isFinite(p.y)||Math.abs(p.x)>126)bad.push(id+' y='+p.y.toFixed(2)+' g='+g.toFixed(2))}
if(bad.length)return 'models below ground or lost: '+bad.slice(0,4).join('; ');
const moving=[...a.dyn.live.values()].filter(L=>L.b.body&&!L.b.body.isSleeping()&&L.b.v.length()>1.5).length;if(moving>3)return moving+' models still moving fast after 8 s';return true}`);

t('physics: a placed model can be made physical, shoved, saved and loaded again','/core.html?start=island',`async()=>{${H}
a.core.exec({cmd:'asset.place',assetId:'nature.rock',at:[3,0]});const id=a.entities.list()[0].id;const r=a.core.exec({cmd:'entity.physics',id});if(!r.ok)return r.msg;
if(!a.dyn.live.has(id))return 'not attached';const b=a.dyn.live.get(id).b;step(120);b.body.applyImpulse({x:b.mass*3,y:0,z:0},true);step(90);a.phys.interp(1);const mx=b.p.x;if(!(mx>3.3))return 'impulse did not move the model: '+mx;
const sv=await a.core.serialize();const rec=sv.entities.find(e=>e.id===id);if(rec.components.collider.type!=='dynamic')return 'collider not saved';if(Math.abs(rec.transform.position[0]-mx)>0.5)return 'resting place not saved '+rec.transform.position[0]+' vs '+mx;
if(sv.boulders.some(x=>x[5]==='model'))return 'model leaked into boulders';
a.core.exec({cmd:'scene.new',preset:'blank'});if(a.dyn.count)return 'bodies left after new scene';await a.core.load(sv);
await wait(200);step(30);if(!a.dyn.live.has(id))return 'not physical after load';const r2=a.core.exec({cmd:'entity.physics',id,mode:'static'});if(!r2.ok||a.dyn.live.has(id))return 'could not fix it again';return true}`);

t('physics: shooting while aiming down sights (right button held, then left)','/core.html?start=island',`async()=>{${H}
a.hold=false;await a.shooter.enter({equip:"pistol"});await wait(600);const S=a.shooter,cv=a.canvas;
const ev=(type,buttons,button)=>window.dispatchEvent(new PointerEvent(type,{pointerType:'mouse',buttons,button,bubbles:true,cancelable:true}));
S.locked=true;Object.defineProperty(document,'pointerLockElement',{get:()=>cv,configurable:true});
ev('pointermove',2,-1);await wait(100);if(!S.adsHold)return 'right button did not aim';
ev('pointermove',3,-1);await wait(100);if(!S.trigger)return 'left button while aiming did not fire (no pointerdown is sent in that case)';
const shots=S.shots;await wait(400);S.trigger=true;await wait(500);ev('pointermove',2,-1);await wait(100);if(S.trigger)return 'releasing left kept firing';if(!S.adsHold)return 'releasing left dropped the aim';ev('pointermove',0,-1);await wait(100);if(S.adsHold)return 'aim stuck';S.exit();return true}`);
t('living: swimming floats chest-deep, and strokes through deep water','/core.html?start=island',`async()=>{${H}
const T=a.terrain,L=W.level;let sx=null;for(let x=-100;x<100&&!sx;x+=4)for(let z=-100;z<100;z+=4){const d=L-T.hAt(x,z);if(d>3&&d<5.5){sx=[x,z];break}}if(!sx)return 'no deep water on the island';
P.pos.set(sx[0],0.5,sx[1]);P.vel.set(0,0,0);step(120);if(!P.swimming)return 'not swimming in '+(L-T.hAt(sx[0],sx[1])).toFixed(1)+' m of water';if(Math.abs(P.pos.y-(L-1.05))>0.25)return 'did not float at the surface: y='+P.pos.y;
const x0=P.pos.x;mv(1,0,false);step(120);const d1=(P.pos.x-x0)/2;if(d1<0.8||d1>2.2)return 'stroke speed '+d1.toFixed(2);mv(0,0);P.vel.set(0,0,0);P.intent.mx=P.intent.mz=0;step(30);
P.pos.set(sx[0],0.5,sx[1]);step(10);const j=P.vel.y;P.jumpBuf=0.14;step(20);if(P.pos.y>L-0.2)return 'jumped out of the water';return true}`);

t('living: city traffic drives the real roads, stays inside the city, and stops behind the player standing in the lane','/core.html?start=island',`async()=>{${H}
n0.exec({cmd:'biome.build',biome:'city'});n0.exec({cmd:'level.play'});await wait(1500);a.ui.startOpen=false;a.session.modal(false);const tr=a.lv&&a.lv.rt&&a.lv.rt.traffic;if(!tr||tr.list.length<4)return 'no traffic spawned';const pl=a.cityPlan;const p0=tr.list.map(x=>[x.car.cp.x,x.car.cp.z]);step(900);
let moved=0;tr.list.forEach((x,i)=>{if(Math.hypot(x.car.cp.x-p0[i][0],x.car.cp.z-p0[i][1])>25)moved++});if(moved<Math.ceil(tr.list.length/2))return 'only '+moved+' of '+tr.list.length+' cars travelled 25 m';
for(const x of tr.list){if(Math.abs(x.car.cp.x)>pl.half+16||Math.abs(x.car.cp.z)>pl.half+16)return 'a car left the city';}
// a car heading straight at the player standing in its lane must stop short of them
const x=tr.list.find(q=>q.car.speed>5&&!q.car.driven)||tr.list[0],c=x.car,h=[Math.sin(c.yaw()),Math.cos(c.yaw())];let mg=99;
for(let i=0;i<14;i++){const sx=c.cp.x+h[0]*24,sz=c.cp.z+h[1]*24;P.pos.set(sx,c.cp.y,sz);P.vel.set(0,0,0);step(40);mg=Math.min(mg,Math.hypot(c.cp.x-P.pos.x,c.cp.z-P.pos.z));if(c.speed<0.6)break}
if(mg<1.6)return 'car came within '+mg.toFixed(2)+' m of the player';return true}`);

t('living: blank level, every gun fires on click in third person, you start holstered, right-click gives no browser menu and right-drag orbits','/core.html?start=island',`async()=>{${H}
const G=a.guns,c=a.renderer.domElement;for(let i=0;i<60&&!G.inv.pistol;i++){await wait(250);step(2)}if(G.cur)return 'starts armed with '+G.cur;
for(const id of ['pistol','rifle','shotgun','revolver','smg','repeater'])if(!G.inv[id])return 'missing gun '+id;
const pe=(ty,b,btn,x=400)=>c.dispatchEvent(new PointerEvent(ty,{pointerId:1,pointerType:'mouse',bubbles:true,cancelable:true,clientX:x,clientY:300,buttons:b,button:btn}));
for(const id of ['pistol','rifle','shotgun','revolver','smg','repeater']){G.equip(null);G.equip(id);G.cd=0;G.reloadT=0;step(30);const m0=G.inv[id].mag;pe('pointerdown',1,0);for(let i=0;i<20&&G.inv[id].mag===m0;i++){await wait(150);step(6)}pe('pointerup',0,0);if(G.inv[id].mag>=m0)return id+' did not fire on click'}
G.equip(null);const ev=new MouseEvent('contextmenu',{bubbles:true,cancelable:true});document.body.dispatchEvent(ev);if(!ev.defaultPrevented)return 'right-click would open the browser menu';
const y0=a.rig.tYaw;pe('pointerdown',2,2);for(let i=1;i<=10;i++)pe('pointermove',2,-1,400+i*15);pe('pointerup',0,2,550);if(Math.abs(a.rig.tYaw-y0)<0.2)return 'right-drag did not orbit';return true}`);

t('living: city has a varied population, merged streaming batches, hidden far people and a running day clock','/core.html?start=island',`async()=>{${H}
n0.exec({cmd:'biome.build',biome:'city'});n0.exec({cmd:'level.play'});await wait(1500);a.ui.startOpen=false;a.session.modal(false);const rt=a.lv.rt;
const kinds=new Set(a.combat.actors.map(x=>x.social&&x.social.kind).filter(Boolean));if(kinds.size<5)return 'only '+kinds.size+' kinds of civilian: '+[...kinds];
const civ=a.combat.actors.filter(x=>x.social&&x.social.role==='civilian').length;if(civ<40)return 'only '+civ+' civilians';
const looks=new Set(a.combat.actors.filter(x=>x.social&&x.social.role==='civilian').map(x=>x.character.mats[0].color.getHex()+'/'+x.character.mats[2].color.getHex()));if(looks.size<12)return 'only '+looks.size+' distinct outfits';
step(40);if(!rt.cull||!rt.cull.batch||rt.cull.batch.chunks.length<20)return 'buildings were not batched';
const far=a.combat.actors.filter(x=>x.cityLod&&Math.hypot(x.pos.x-P.pos.x,x.pos.z-P.pos.z)>90);if(far.length&&far.some(x=>x.root.visible))return 'a person 90 m away is still being drawn';
const t0=a.env.p.time;step(240);const dt=(a.env.p.time-t0+24)%24;if(!(dt>0.005))return 'the day clock did not move ('+t0+' -> '+a.env.p.time+')';
n0.exec({cmd:'level.stop'});await wait(300);if(Math.abs(a.env.p.time-t0)>0.5&&a.env.p.time!==rt.time0)return 'time of day not restored on stop';return true}`);

t('living: you start in your own flat; furniture can be moved and the bed passes the night','/core.html?start=island',`async()=>{${H}
n0.exec({cmd:'biome.build',biome:'city'});n0.exec({cmd:'level.play'});await wait(1500);a.ui.startOpen=false;a.session.modal(false);step(30);
const I=a.lv.rt.interact,E=a.entities,fl=(id,rt)=>E.recs.get(id).prefab;const ids=[...E.recs.keys()],find=p=>ids.find(i=>E.recs.get(i).prefab===p);
const sofa=find('home.sofa'),bed=find('home.bed');if(!sofa||!bed)return 'flat has no sofa/bed';
const wp=id=>{const v=new n0.mods.THREE.Vector3();E.rt.get(id).object.getWorldPosition(v);return v};
const s0=wp(sofa);if(Math.hypot(s0.x-P.pos.x,s0.z-P.pos.z)>8)return 'did not spawn in the flat (sofa '+Math.hypot(s0.x-P.pos.x,s0.z-P.pos.z).toFixed(1)+' m away)';
// move the sofa
{const pp=E.rt.get(sofa).object.localToWorld(new n0.mods.THREE.Vector3(0,0,1.5));P.pos.set(pp.x,P.pos.y,pp.z);P.yaw=Math.atan2(s0.x-pp.x,s0.z-pp.z);}a.phys.teleport(P);step(10);const r=I.useMove(P);if(!r.ok)return 'could not pick up sofa: '+r.msg;
const mvId=I.state(P).carrying.id,m0=wp(mvId),cols0=E.colliders().length;step(30);P.pos.x+=2.5;P.pos.z+=2.5;a.phys.teleport(P);step(90);const r2=I.useMove(P);if(!r2.ok)return 'could not put sofa down: '+r2.msg;const s1=wp(mvId);if(Math.hypot(s1.x-m0.x,s1.z-m0.z)<0.5)return 'furniture did not move: s0 '+[s0.x,s0.z].map(n=>n.toFixed(1))+' s1 '+[s1.x,s1.z].map(n=>n.toFixed(1))+' player '+[P.pos.x,P.pos.z].map(n=>n.toFixed(1))+' carrying '+JSON.stringify(!!I.state(P).carrying)+' held '+E.rt.get(sofa).held;
if(E.colliders().length<cols0)return 'sofa collider lost';
// sleep
const b0=wp(bed),pp=E.rt.get(bed).object.localToWorld(new n0.mods.THREE.Vector3(0,0,1.7));P.pos.set(pp.x,P.pos.y,pp.z);P.yaw=Math.atan2(b0.x-pp.x,b0.z-pp.z);a.phys.teleport(P);step(10);const t0=a.env.p.time;const d=I.discover(P).find(x=>x.type==='sleep');if(!d||!d.available)return 'bed offers no sleep';I.perform(P,bed,'sleep');step(60*5);await wait(200);
const dt=(a.env.p.time-t0+24)%24;if(dt<1)return 'sleeping did not advance time ('+t0+' -> '+a.env.p.time+')';return true}`);

t('living: shops, cafes and restaurants have staff who answer when spoken to','/core.html?start=island',`async()=>{${H}
n0.exec({cmd:'biome.build',biome:'city'});n0.exec({cmd:'level.play'});await wait(1500);a.ui.startOpen=false;a.session.modal(false);step(30);
const st=a.combat.actors.filter(x=>x.social&&x.social.kind==='staff');if(st.length<2)return 'only '+st.length+' staff';
const w=st[0];P.pos.set(w.pos.x,w.pos.y,w.pos.z+1.6);a.phys.teleport(P);P.yaw=Math.PI;step(20);const r=a.lv.speak('greet');if(!r.ok||!r.msg||/Good to see you/.test(r.msg))return 'staff did not answer in their own words: '+JSON.stringify(r);
const m0=w.pos.clone();step(120);if(Math.hypot(w.pos.x-m0.x,w.pos.z-m0.z)>0.6)return 'staff wandered off their post';return true}`);

t('living: walking on a city road or its pavement sounds hard and kicks up no sand','/core.html?start=island',`async()=>{${H}
n0.exec({cmd:'biome.build',biome:'city'});n0.exec({cmd:'level.play'});await wait(1500);a.ui.startOpen=false;a.session.modal(false);step(30);
a.phys.buildHeightfield();step(20);const pl=a.cityPlan,R=pl.roads.find(r=>r.axis==='z'&&r.kind==='street'),sg=R.segs.reduce((b,s)=>s.b-s.a>b.b-b.a?s:b),mid=(sg.a+sg.b)/2;let puffs=0,sounds=[];const dp=a.fx.dustPuff.bind(a.fx),pf=a.fx.play.bind(a.fx);a.fx.dustPuff=(...r)=>{puffs++;return dp(...r)};a.fx.play=(k,...r)=>{sounds.push(k);return pf(k,...r)};
const walk=(x,z)=>{P.pos.set(x,2,z);a.phys.teleport(P);step(40);sounds=[];puffs=0;for(let k=0;k<6;k++)P.footstep(k%2?1:-1,5.5)};   // the character's animation calls footstep() on every foot plant; that call is the unit under test
walk(R.pos,mid);const road={puffs,sand:sounds.filter(k=>k==='stepSand').length,hard:sounds.filter(k=>k==='stepHard').length};
if(!(road.puffs===0&&road.sand===0&&road.hard>0))return 'asphalt should be hard, no sand: '+JSON.stringify(road);   // sand on asphalt contradicted the surface system (hard ground stays hard)
walk(R.pos+R.hw+1.6,mid);const side={hard:sounds.filter(k=>k==='stepHard').length,sand:sounds.filter(k=>k==='stepSand').length};if(!(side.hard>0&&side.sand===0))return 'pavement should stay hard: '+JSON.stringify(side);return true}`);

t('living: full screen play hides the editor, Esc pauses with a free cursor and a clickable map, Q opens the weapon wheel','/core.html?start=island',`async()=>{${H}
n0.exec({cmd:'biome.build',biome:'blank'});n0.exec({cmd:'level.play'});await wait(1200);a.ui.startOpen=false;a.session.modal(false);step(30);
const GM=a.gamemode;GM.enter();if(document.body.dataset.game!=='1')return 'game mode did not start';
const top=document.querySelector('#ui .top');if(top&&getComputedStyle(top).display!=='none')return 'editor top bar still visible';
const key=(k,t='keydown')=>window.dispatchEvent(new KeyboardEvent(t,{key:k,bubbles:true,cancelable:true}));
if(!(a.guns&&Object.keys(a.guns.inv).length>=2))return 'blank level carries no guns';
key('q');if(!GM.wheelOn)return 'wheel did not open on Q';const n=document.querySelectorAll('.gm-slot').length;if(n!==7)return 'wheel has '+n+' slots';
window.dispatchEvent(new PointerEvent('pointermove',{clientX:innerWidth/2+Math.sin(Math.PI*2/7*3)*150,clientY:innerHeight/2-Math.cos(Math.PI*2/7*3)*150,bubbles:true}));const want=GM.S[GM.sel];if(!want||!want.id)return 'pointing at a slot selected nothing';key('q','keyup');
if(a.guns.cur!==want.id)return 'released on '+want.name+' but holding '+a.guns.cur;
const h0=a.hold;a.hold=false;key('Escape');if(!GM.paused||a.mode!=='explore')return 'Esc did not pause (paused '+GM.paused+', mode '+a.mode+')';if(!a.hold)return 'game kept running while paused';
const cv=GM.cv,r=cv.getBoundingClientRect();cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+r.width*0.6,clientY:r.top+r.height*0.4,bubbles:true}));if(!a.waypoint||!GM.beam)return 'clicking the map set no waypoint';
GM.pause(false);if(a.hold)return 'resume left the game held';a.hold=h0;GM.exit();if(document.body.dataset.game)return 'exit left game mode on';return true}`);

t('living: the flat is furnished; sit on the sofa and turn the television on from it','/core.html?start=island',`async()=>{${H}
n0.exec({cmd:'biome.build',biome:'city'});n0.exec({cmd:'level.play'});await wait(1500);a.ui.startOpen=false;a.session.modal(false);step(30);
const I=a.lv.rt.interact,E=a.entities,ids=[...E.recs.keys()],find=p=>ids.find(i=>E.recs.get(i).prefab===p);
for(const p of ['home.sofa','home.bed','home.tv','home.rug','home.table','home.lamp','home.plant','home.shelf','home.print','home.wardrobe'])if(!find(p))return 'flat is missing '+p;
const sofa=find('home.sofa'),tv=find('home.tv');const v=new n0.mods.THREE.Vector3();E.rt.get(sofa).object.getWorldPosition(v);{const pp=E.rt.get(sofa).object.localToWorld(new n0.mods.THREE.Vector3(0,0,1.0));P.pos.set(pp.x,P.pos.y,pp.z);P.yaw=Math.atan2(v.x-pp.x,v.z-pp.z);}a.phys.teleport(P);step(10);
const sit=I.discover(P).find(x=>x.type==='sit'&&x.entity===sofa&&x.available);if(!sit)return 'sofa offers no seat';const r=I.perform(P,sofa,'sit');if(!r.ok)return 'sit failed '+r.msg;step(10);
const d=I.discover(P);if(!d.some(x=>x.type==='toggle'&&x.entity===tv))return 'no television option while seated: '+d.map(x=>x.type);
const best=I.best(P);if(best.type!=='toggle')return 'F while seated should switch the TV on, not '+best.type;I.use(P);if(!I.entries.get(tv).st.on)return 'television did not turn on';
if(I.best(P).type!=='stand')return 'after the TV is on, F should stand you up';return true}`);
