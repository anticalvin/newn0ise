// Realism tests (browser): breakable glass, hit physics, falling, builder characters. Groups: "glass:", "hit:", "fall:", "chars:". Same format as core-smoke.mjs.
export const tests = [];const PERF = process.env.REALISM_PERF === '1';
const t = (name, url, body) => tests.push([name, url, body]);
const H = "const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(900);const a=n0.app;const THREE=n0.mods.THREE;const build=async(seed,size)=>{const r=n0.exec({cmd:'biome.build',biome:'city',seed,size});if(!r.ok)throw new Error(r.msg);for(let i=0;i<200&&!(a.lv&&a.lv.rt);i++)await wait(50);await wait(700);};const step=(n=1)=>{for(let i=0;i<n;i++){a.fixed?a.fixed(1/60):0}};";

t('glass: city windows are panes; a shot opens a hole at the impact point, the rest stays glass, the collider goes, shards fall and settle', '/core.html?start=island', `async()=>{${H}
 await build(7,3);const G=a.glass;if(!G)return 'no a.glass';const n0p=G.count();if(n0p<40)return 'few panes registered: '+n0p;
 // a big solid or decorative pane near the player
 let best=null;for(const s of G.sources)for(const p of s.panes){if(p.dead||p.h[0]*2<1.2&&p.h[1]*2<1.2&&p.h[2]*2<1.2)continue;best=p;if(p.solid)break}
 if(!best)return 'no pane of at least 1.2 m';const mw=best.src.object.matrixWorld,c=new THREE.Vector3(...best.c).applyMatrix4(mw);
 const t=best.t,nrm=new THREE.Vector3();nrm.setComponent(t,1);nrm.transformDirection(mw);const o=c.clone().addScaledVector(nrm,3),d=nrm.clone().negate();
 const hit=G.ray(o,d,10);if(!hit||hit.pane!==best)return 'ray should find the pane, got '+(hit&&hit.pane.id);
 const before=G.count(),shards0=G.stats.shards;const n=G.shoot(o,d,10,0.2);if(n<1)return 'shoot broke nothing';
 if(!best.dead)return 'hit pane still alive';if(G.stats.holes<1&&Math.max(best.h[0],best.h[1],best.h[2])>0.6)return 'a big pane should leave a hole, not vanish: holes='+G.stats.holes;
 const rest=G.count();if(rest<=before-1&&Math.max(...best.h)>0.7)return 'remaining glass pieces expected around the hole: '+before+' -> '+rest;
 if(G.stats.shards<=shards0)return 'no shards';if(best.col)return 'collider not dropped';
 // the same ray now passes the hole centre
 const again=G.ray(o,d,10);if(again&&Math.hypot(...again.point.clone().sub(hit.point).toArray())<0.05)return 'hole is not open at the impact point';
 const live0=G.sh.filter(s=>s.on).length;for(let i=0;i<240;i++){G.step(1/60);a.phys.ready&&a.phys.step(1/60,a.water.level)}
 if(live0<4)return 'too few live shards '+live0;if(G.live>G.cap)return 'shard cap exceeded '+G.live;return true}`);

t('glass: a solid pane leaves no phantom collision where it broke, and a re-collider pass (entity change) does not bring it back', '/core.html?start=island', `async()=>{${H}
 await build(7,3);const G=a.glass,ph=a.phys;let best=null;for(const s of G.sources)for(const p of s.panes){if(!p.dead&&p.solid&&Math.min(p.h[0],p.h[1],p.h[2])<0.2&&Math.max(...p.h)>0.4){best=p;break}}
 if(!best)return 'no solid pane found (shopfront or enterable building glass)';
 const mw=best.src.object.matrixWorld,c=new THREE.Vector3(...best.c).applyMatrix4(mw),nrm=new THREE.Vector3();nrm.setComponent(best.t,1);nrm.transformDirection(mw);
 const cast=()=>{ph.refreshQueries();const R=ph.R,h=ph.world.castRay(new R.Ray({x:c.x+nrm.x*2,y:c.y,z:c.z+nrm.z*2},{x:-nrm.x,y:0,z:-nrm.z}),4,true);return h&&h.timeOfImpact};
 const t0=cast();if(!(t0>1.5&&t0<2.3))return 'before: ray should hit the pane at ~2 m, got '+t0+' cols='+(ph.glassCols&&ph.glassCols.size)+' pane.col='+!!best.col+' solid='+best.solid+' c='+c.toArray().map(v=>v.toFixed(1))+' h='+best.h.map(v=>v.toFixed(2))+' nrm='+nrm.toArray();
 G.breakAt(best,c,nrm.clone().negate(),99,5);const t1=cast();if(t1!==null&&t1<2.6)return 'phantom collision at '+t1;
 a.refreshColliders();await wait(200);const t2=cast();if(t2!==null&&t2<2.6)return 'pane came back after refreshColliders: '+t2;return true}`);

const HS = "const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(1200);const a=n0.app;a.hold=true;const THREE=n0.mods.THREE;const W=a.water.level;const sim=(n)=>{for(let i=0;i<n;i++){a.combat.step(1/60,W);a.phys.step(1/60,W);a.glass.step(1/60);a.hitphys.step()}};const spawn=(kind,dx,dz)=>{const p=a.player.pos;return a.combat.add(kind,p.x+dx,p.z+dz,0)};";

t('hit: a light blow flinches, a medium one staggers, a strong one swaps the capsule for an articulated body with the impulse at the contact point; it keeps simulating above the ground', '/core.html?start=island', `async()=>{${HS}
 const e=spawn('brawler',4,3);sim(30);const H=a.hitphys,mm=70;const l1=H.hit(e,{from:a.player,dir:{x:0,z:1},impulse:mm*0.5,kind:'fist',limb:'handL'});if(l1!=='flinch'||e.fall)return 'light blow should only flinch: '+l1;
 const v0=e.vel.x*0+e.vel.z;const l2=H.hit(e,{from:a.player,dir:{x:0,z:1},impulse:mm*1.8,kind:'fist',limb:'handR'});if(l2!=='stagger'||e.fall)return 'medium blow should stagger: '+l2;if(!(e.vel.z>v0+0.5))return 'stagger should shove the capsule';
 const marks0=H.marks.length;if(marks0<1)return 'a staggering blow should leave a bruise';
 const l3=H.hit(e,{from:a.player,dir:{x:0,z:1},impulse:mm*5,kind:'kick',limb:'footR',point:new THREE.Vector3(e.pos.x,e.pos.y+1.5,e.pos.z)});if(l3!=='knock'||!e.fall)return 'strong blow should knock down into the body: '+l3+' fall='+!!e.fall;
 if(a.phys.falls.size<1)return 'no articulated body registered';let minY=9,maxZ=-9;for(let i=0;i<70;i++){sim(1);const t=e.fall&&e.fall.rig.parts.pelvis.translation();if(t){minY=Math.min(minY,t.y-a.terrain.hAt(t.x,t.z));maxZ=Math.max(maxZ,t.z)}}
 if(minY<-0.15)return 'body went through the ground '+minY.toFixed(2);if(maxZ<e.home[1]+0.3&&maxZ<e.pos.z)return 'the blow should have moved the body along +z';
 // marks follow the bone: the decal's parent chain reaches the actor's root
 const m=H.marks.find(k=>k.userData.actor===e);if(!m)return 'no mark on the actor';let p=m.parent,ok=false;while(p){if(p===e.root){ok=true;break}p=p.parent}if(!ok)return 'mark is not attached to the actor skeleton';
 // real receiveHit path: a round kick knocks down, a pistol shot that kills leaves a body that stays down
 const f=spawn('brawler',-4,3);sim(20);const {ATTACKS}=await import('/src/core/actor.js').catch(()=>({}));
 const r=f.receiveHit(a.player,{dmg:16,kb:8.5,stun:0.6,hs:0.1,knock:true,limb:'footR',snd:'heavy'},{x:0,z:1});if(r!=='knock'||!f.fall)return 'round kick through receiveHit should ragdoll: '+r;
 const g=spawn('brawler',0,6);sim(20);g.hp=3;const r2=g.receiveHit(a.player,{dmg:30,kb:2.2,stun:0.2,hs:0.03},{x:0,z:1},{unblockable:true,kind:'bullet',impulse:300,point:new THREE.Vector3(g.pos.x,g.pos.y+1.4,g.pos.z),zone:'chest'});
 if(g.state!=='dead'||!g.fall||!g.fall.dead)return 'a killed actor should be a lasting body, state='+g.state+' fall='+!!g.fall;sim(240);if(!g.fall)return 'the body should stay simulated for seconds, not vanish';return true}`);

t('hit: a shot leaves blood where it landed and a punch a bruise, both capped per actor and in total', '/core.html?start=island', `async()=>{${HS}
 const e=spawn('brawler',3,3);sim(10);const H=a.hitphys;for(let i=0;i<20;i++)H.hit(e,{from:a.player,dir:{x:0,z:1},impulse:70*1.6,kind:i%2?'bullet':'fist',limb:'handL',zone:i%3?'chest':'head',point:new THREE.Vector3(e.pos.x,e.pos.y+1.3,e.pos.z)});
 const mine=H.marks.filter(m=>m.userData.actor===e);if(mine.length>8)return 'more than 8 marks on one actor: '+mine.length;if(mine.length<4)return 'too few marks '+mine.length;
 const kinds=new Set(mine.map(m=>m.name));if(!kinds.has('mark:blood')||!kinds.has('mark:bruise'))return 'expected both blood and bruise: '+[...kinds];return true}`);

t('fall: from 15 m an actor falls under gravity (no standing on air, no snap), takes damage and tumbles as a body; a 1 m step is free', '/core.html?start=island', `async()=>{${HS}
 const e=spawn('brawler',5,0);sim(30);const g0=a.terrain.hAt(e.pos.x,e.pos.z);const hp0=e.hp;
 e.pos.y=g0+1;e.prev.copy(e.pos);a.phys.teleport(e);e.onGround=false;e.vel.set(0,0,0);sim(60);if(e.hp<hp0)return 'a 1 m step cost health';if(e.fall)return 'a 1 m step should not ragdoll';
 e.pos.y=g0+15;e.prev.copy(e.pos);a.phys.teleport(e);e.onGround=false;e.vel.set(0,0,0);const ys=[];let vy30=0;for(let i=0;i<240;i++){sim(1);ys.push(e.pos.y);if(i===29)vy30=e.vel.y;if(e.pos.y<g0+0.3&&i>5)break}
 if(!(vy30<-12&&vy30>-40))return 'after 0.5 s of falling the speed should be near gravity*t (~-16), got '+vy30.toFixed(1);for(let i=1;i<20;i++)if(ys[i]>ys[i-1]+1e-4)return 'rose while falling';
 if(ys[10]>g0+15-0.2)return 'did not start falling at once (standing on air)';sim(20);if(!(e.hp<hp0))return 'a 15 m fall should hurt: hp '+hp0+' -> '+e.hp;if(!(e.fall||e.state==='dead'||e.state==='down'||e.state==='getup'))return 'a 15 m fall should tumble or lie down, state='+e.state;
 if(a.hitphys.stats.falls<1)return 'no landing recorded';return true}`);

t('fall: walking off a platform edge is a real fall, not a hover and not a teleport to the floor', '/core.html?start=island', `async()=>{${HS}
 const p=a.player.pos;const r=n0.exec({cmd:'entity.create',prefab:'prim.box',position:[p.x+10,2,p.z],scale:[6,4,6]});if(!r.ok)return 'could not make platform: '+r.msg;a.refreshColliders();await wait(200);a.phys.refreshQueries();
 const e=spawn('brawler',10,-1);e.pos.y=4.05;e.prev.copy(e.pos);a.phys.teleport(e);e.onGround=true;e.vel.set(0,0,0);sim(20);if(e.pos.y<3.6)return 'did not stand on the platform: y='+e.pos.y.toFixed(2);
 e.intent.mx=0;e.intent.mz=1;e.faceTarget=false;e.brain=null;let airFrames=0,minAirY=9;for(let i=0;i<200;i++){e.intent.mx=0;e.intent.mz=1;sim(1);if(!e.onGround){airFrames++;minAirY=Math.min(minAirY,e.pos.y)}}
 if(airFrames<10)return 'never went airborne after the edge (hover?): '+airFrames;if(e.pos.y>a.terrain.hAt(e.pos.x,e.pos.z)+1.2&&e.pos.z>p.z+3.4)return 'still high above the ground past the edge: y='+e.pos.y.toFixed(2);return true}`);

t('chars: the player and NPCs wear Character-page bodies; looks vary, the sent character is used, and only the nearest few are dressed', '/core.html?start=island', `async()=>{${HS}
 const b=a.bchars;b.want=4;b.t=10;b.started=true;await b.init();if(b.failed)return 'builder failed: '+b.failed;
 for(let i=0;i<8&&b.templates.filter(Boolean).length<4;i++){b.step(0.5);await wait(1500)}if(b.templates.filter(Boolean).length<4)return 'templates not built: '+JSON.stringify(b.state());
 if(a.player.modelAsset!=='builder')return 'the player does not wear the builder body';
 const looks=new Set(b.templates.filter(Boolean).map(T=>T.look.hair.style+T.look.suit.style+T.look.base+T.look.skinTex));if(looks.size<3)return 'looks do not vary: '+looks.size;
 for(let i=0;i<6;i++)spawn('brawler',3+i*1.5,3);const far=a.combat.add('brawler',a.player.pos.x+90,a.player.pos.z,0);for(let k=0;k<4;k++){b.tick=0;b.step(0.5);await wait(150)}
 const worn=a.combat.actors.filter(x=>x.modelAsset==='builder'&&!x.isPlayer);if(worn.length<4)return 'too few NPCs dressed '+worn.length;if(worn.length>b.max)return 'over the budget '+worn.length+'>'+b.max;if(far.modelAsset==='builder')return 'a far actor is dressed';
 const ids=new Set(worn.map(x=>x.character.model.name+':'+x.id));const tpl=new Set(worn.map(x=>b.templateFor(x)));if(tpl.size<2)return 'NPCs all share one look';
 // a body from the Character page: exported look is accepted as the user's own
 localStorage.setItem('n0.core.character',JSON.stringify(b.h.exportCharacter()));await b.buildUser();if(b.state().user!=='sent')return 'the sent character was not used: '+b.state().user;
 const skinned=[];a.player.root.traverse(o=>{if(o.isSkinnedMesh)skinned.push(o)});if(!skinned.length)return 'the player has no skinned mesh';localStorage.removeItem('n0.core.character');return true}`);

t('chars: perf — frame time with 12 builder bodies and 200 live glass shards vs without (software GL, same page, alternating; a floor, not a target)', '/core.html?start=island', `async()=>{${H}
 await build(7,3);const b=a.bchars,G=a.glass;b.want=6;b.t=10;b.started=true;await b.init();for(let i=0;i<10&&b.templates.filter(Boolean).length<6;i++){b.step(0.5);await wait(1200)}
 const P=a.player.pos;for(let i=0;i<14;i++)a.combat.add('brawler',P.x+(i%5-2)*2.2,P.z+4+Math.floor(i/5)*2.5,0);for(let k=0;k<6;k++){b.tick=0;b.step(0.5);await wait(300)}
 const ft=async n=>{const t=[];let last=await new Promise(requestAnimationFrame);for(let i=0;i<n;i++){const x=await new Promise(requestAnimationFrame);t.push(x-last);last=x}t.sort((x,y)=>x-y);return t[t.length>>1]};
 const worn=b.worn();const out={worn};const R=[];for(let r=0;r<2;r++){
  b.on=true;b.tick=0;b.step(0.5);await wait(300);R.push(['on',await ft(40)]);
  b.on=false;for(const ac of a.combat.actors)if(ac.modelAsset==='builder')b.detach(ac);await wait(300);R.push(['off',await ft(40)])}
 window.__perf={R,worn,draws:a.renderer.info.render.calls,tris:a.renderer.info.render.triangles};
 // shards: burst 10 panes
 let n=0;for(const s of G.sources){for(const p of s.panes){if(!p.dead&&n<12){const c=new THREE.Vector3(...p.c).applyMatrix4(s.object.matrixWorld);G.breakAt(p,c,new THREE.Vector3(0,0,1),99,4);n++}}if(n>=12)break}
 await wait(200);const live=G.sh.filter(x=>x.on).length;const withS=await ft(40);for(const x of G.sh)x.on=false,G.mesh.setMatrixAt(G.sh.indexOf(x),new THREE.Matrix4().makeScale(0,0,0));G.mesh.instanceMatrix.needsUpdate=true;await wait(200);const noS=await ft(40);

 if(live>G.cap)return 'cap exceeded';return ${PERF}?'PERF '+JSON.stringify({builders:R,worn,live,withShardsMs:withS,noShardsMs:noS,draws:window.__perf.draws,tris:window.__perf.tris}):true}`);
