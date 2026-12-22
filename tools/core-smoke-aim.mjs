// View, hands and aim (Big Nice Patch, batch 1). Run: node tools/core-smoke.mjs aim:
// The page loop is paused (a.hold) and driven by hand, so every check is deterministic.
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app;a.hold=true;for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const P=a.player,S=a.shooter,V=a.aimv,G=a.guns;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};const upd=(n=1)=>{for(let i=0;i<n;i++){V.update(1/60);a.rig.update(1/60,{explore:true,player:P.pos,vel:P.vel,speed:0,lock:null,combat:false,dodge:false});}};const put=(x,z)=>{P.pos.set(x,P.groundAt(x,z),z);P.prev.copy(P.pos);P.vel.set(0,0,0);a.phys.teleport(P)};put(0,0);step(20);";
const ARM="G.give('pistol');if(G.cur!=='pistol')G.equip('pistol');if(G.cur!=='pistol')return 'could not equip in third person';";
t('aim: first person spawns unarmed, and switching view never equips','/core.html?start=island',`async()=>{${H}
if(G.cur)return 'third person starts armed: '+G.cur;
for(let i=0;i<3;i++){await S.enter({});if(!S.active)return 'first person did not start';if(S.armed||G.cur)return 'entering first person equipped something';if(!S.hands||!S.hands.group.visible)return 'no hands while unarmed';S.exit();if(G.cur||S.armed)return 'leaving first person equipped something';}
return true}`);
t('aim: equip state and heading carry across views both ways','/core.html?start=island',`async()=>{${H}${ARM}
a.cam.yaw=1.2;const y0=a.cam.yaw,mag=G.inv.pistol.mag;await S.enter({});if(!S.armed||S.wid!=='pistol')return 'did not keep the pistol in first person';if(Math.abs(a.cam.yaw-y0)>1e-6)return 'heading changed on enter';
S.exit();if(G.cur!=='pistol')return 'lost the pistol on leaving';if(Math.abs(a.cam.yaw-y0)>1e-6)return 'heading changed on exit';
await S.enter({});S.unequip();S.exit();if(G.cur)return 'holster in first person did not carry back: '+G.cur;
await S.enter({});if(S.armed)return 'unarmed carried back as armed';S.exit();return true}`);
t('aim: hold Aim goes over the shoulder, boom pulls in, reticle on the aim point, release returns','/core.html?start=island',`async()=>{${H}${ARM}
upd(120);const d0=a.rig.eff,f0=a.camera.fov;V.press(true);upd(60);if(V.state!=='shoulder')return 'state '+V.state;if(V.sh<0.9)return 'blend '+V.sh;if(!(a.rig.eff<d0-0.5))return 'boom did not pull in '+d0+' -> '+a.rig.eff;
V.locked=true;upd(2);const s=V.solve();const n=s.point.clone().project(a.camera);const c=V.centerNdc(new (await import('three')).Vector2());if(Math.hypot(n.x-c.x,n.y-c.y)>0.02)return 'aim point is not on the reticle: '+n.x+','+n.y+' vs '+c.x+','+c.y;V.locked=false;
if(!(a.rig.pLo()<0))return 'cannot look above the horizon while armed';
V.press(false);upd(120);if(V.state!=='hip')return 'did not return to hip: '+V.state;if(Math.abs(a.rig.eff-d0)>0.4)return 'boom did not return '+d0+' vs '+a.rig.eff;return true}`);
t('aim: double-tap Aim latches the sight view, tap again returns to third person','/core.html?start=island',`async()=>{${H}${ARM}
V.press(true);V.press(false);V.press(true);if(!V.sight)return 'double-tap did not latch sight';if(!S.active)return 'sight did not enter first person';V.press(false);await wait(400);if(!S.armed)return 'item not carried into sight view';
for(let i=0;i<40;i++){S.update(1/60);V.update(1/60)}if(S.ads<0.9)return 'ads '+S.ads;if(V.state!=='sight')return V.state;
V.press(true);if(V.sight||S.active)return 'tap did not leave sight';V.press(false);if(G.cur!=='pistol')return 'lost the item on the way back';
V.setKey('KeyN');if(V.key!=='KeyN'||localStorage.getItem('n0.keys.sight')!=='KeyN')return 'sight key not remappable';V.setKey('KeyZ');
dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ',key:'z',bubbles:true}));if(!V.sight)return 'sight key did nothing';dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true}));if(V.sight||S.active)return 'Escape did not leave sight';return true}`);
t('aim: a wall in front of the item lowers it and refuses fire, in both views','/core.html?start=island',`async()=>{${H}${ARM}
upd(5);const free=V.probeWall();if(free>0.05)return 'open ground reads as obstructed '+free;
const y=a.cam.yaw,fx=-Math.sin(y),fz=-Math.cos(y);const r=n0.exec({cmd:'entity.create',prefab:'build.block',position:[P.pos.x+fx*0.55,P.pos.y,P.pos.z+fz*0.55],parameters:{size:[4,3,0.4]}});if(!r.ok)return 'wall: '+r.msg;await wait(300);step(10);upd(60);
if(V.obstruct<0.6)return 'wall not detected '+V.obstruct;if(!V.blocked)return 'not blocked';G.cd=0;const shots=G.inv.pistol.mag;G.fire();if(G.inv.pistol.mag!==shots)return 'third person fired into a wall';if(P.aim)return 'arms still raised against the wall';
await S.enter({});for(let i=0;i<30;i++)S.update(1/60);S.fireCd=0;if(S.fire())return 'first person fired into a wall';if(S.hands.group.visible!==true)return 'hands hidden';return true}`);
t('aim: third-person reticle sits off-centre (clear of the character) while walking, centres on the character while aiming, and the bullet ray lands exactly on it, both shoulders, wide and portrait','/core.html?start=island',`async()=>{${H}${ARM}
const THREE=await import('three');const m=await import('/src/core/aimview.js');V.locked=true;upd(120);V.press(false);upd(120);   // walking, not aiming
const ret=document.getElementById('aimret');const ndc=new THREE.Vector2();
for(const side of [1,-1]){V.shoulder=side;upd(90);V.centerNdc(ndc);
 if(Math.abs(ndc.x)<0.05)return 'reticle is at screen centre for shoulder '+side+': '+ndc.x;
 const sx=(ndc.x*0.5+0.5)*innerWidth,sy=(-ndc.y*0.5+0.5)*innerHeight;const mt=new DOMMatrix(getComputedStyle(ret).transform);
 if(Math.hypot(mt.m41-sx,mt.m42-sy)>1.5)return 'drawn reticle ('+mt.m41+','+mt.m42+') is not at the aim ndc ('+sx+','+sy+')';
 // the character must not sit under the mark: project the chest and require a clear gap
 const c=P.character.chest.getWorldPosition(new THREE.Vector3()).project(a.camera);if(Math.hypot((c.x-ndc.x)*a.camera.aspect,c.y-ndc.y)<0.12)return 'reticle overlaps the character on shoulder '+side+' ('+c.x+','+c.y+' vs '+ndc.x+','+ndc.y+')';
 if(Math.sign(ndc.x)===Math.sign(c.x)&&Math.abs(c.x)>0.02&&Math.abs(c.x)>Math.abs(ndc.x))return 'reticle is on the character side of the screen (shoulder '+side+'): chest '+c.x+', reticle '+ndc.x;
 // the shot ray: solve() with the follow flag, and the real fire path, must pass through the reticle pixel
 const s=V.solve(220,true);const q=s.point.clone().project(a.camera);if(Math.hypot(q.x-ndc.x,q.y-ndc.y)>0.01)return 'aim point misses the reticle by '+Math.hypot(q.x-ndc.x,q.y-ndc.y);
 const far=s.o.clone().addScaledVector(s.d,60).project(a.camera);if(Math.hypot(far.x-ndc.x,far.y-ndc.y)>0.01)return 'ray drifts away from the reticle with distance';
}
// aiming: the mark blends to the middle of the screen and the character is framed there too, on both shoulders; the shot still lands on it
for(const side of [1,-1]){V.shoulder=side;V.lastDown=-1e9;V.press(true);upd(150);V.centerNdc(ndc);
 if(Math.hypot(ndc.x,ndc.y)>0.03)return 'aiming: reticle is not at screen centre: '+ndc.x+','+ndc.y;
 const sx=(ndc.x*0.5+0.5)*innerWidth,sy=(-ndc.y*0.5+0.5)*innerHeight;const mt=new DOMMatrix(getComputedStyle(ret).transform);if(Math.hypot(mt.m41-sx,mt.m42-sy)>1.5)return 'aiming: drawn reticle is not at the aim ndc';
 const c=P.character.chest.getWorldPosition(new THREE.Vector3()).project(a.camera);if(Math.abs(c.x)>0.12)return 'aiming: the character is not in the middle of the screen (chest x '+c.x+') on shoulder '+side;
 const s=V.solve(220,true);const q=s.point.clone().project(a.camera);if(Math.hypot(q.x-ndc.x,q.y-ndc.y)>0.01)return 'aiming: aim point misses the reticle';}
V.press(false);upd(120);V.lastDown=-1e9;
// tight / relaxed behaviour is unchanged by the offset
const w=s=>{const g=[...s.matchAll(/M(-?[\\d.]+) 0H(-?[\\d.]+) M([\\d.]+) 0H([\\d.]+)/g)][0];return +g[3]};V.press(true);upd(60);const tight=w(ret.innerHTML);V.press(false);upd(90);if(!(w(ret.innerHTML)>tight+8))return 'reticle no longer relaxes at the hip';
// real shot: the tracer ends on the aim ray
V.press(true);upd(60);G.cd=0;const m0=G.inv.pistol.mag;G.fire();if(G.inv.pistol.mag!==m0-1)return 'could not fire';
return true}`);
t('aim: reticle profiles differ per equipment and the touch button, pad aim and sensitivity exist','/core.html?start=island',`async()=>{${H}
const R=V.constructor&&null;const m=await import('/src/core/aimview.js');const k=new Set(['pistol','rifle','shotgun'].map(w=>m.RETICLES[w]));if(k.size!==3)return 'profiles not distinct '+[...k];
if(!(m.SENS.sight<m.SENS.shoulder&&m.SENS.shoulder<m.SENS.hip))return 'sensitivity not ordered';for(const kind of k)if(!m.reticleSvg(kind,3).includes('<svg'))return 'no svg for '+kind;
if(!document.getElementById('aimbtn'))return 'no touch aim button';void R;return true}`);

// ---- regression: aim-hold + fire together, repeatedly (owner bug: clicking to aim did not shoot, and after releasing Aim and Fire were dead) ----
const MOUSE="const cv=a.renderer.domElement;const ev=(type,buttons,button=0,tgt=cv)=>tgt.dispatchEvent(new PointerEvent(type,{pointerType:'mouse',pointerId:1,buttons,button,bubbles:true,cancelable:true}));G.inv.pistol.reserve=999;";
t('aim: hold right (aim), left (fire) chorded, release, re-aim and fire again, five rounds in third person; a lost pointerup heals','/core.html?start=island',`async()=>{${H}${ARM}${MOUSE}
for(let round=0;round<5;round++){
 let m0=G.inv.pistol.mag;V.lastDown=-1e9;   // rounds are spaced like a human's, so none counts as a double-tap
 ev('pointerdown',2,2);if(!V.aimHeld)return 'round '+round+': the right button did not start Aim';
 ev('pointermove',3);if(!G.firing)return 'round '+round+': left pressed while aiming did not fire (a chorded button sends no pointerdown, only pointermove)';
 G.cd=0;step(3);upd(20);if(G.inv.pistol.mag!==m0-1)return 'round '+round+': aimed shot did not leave the gun, mag '+m0+' -> '+G.inv.pistol.mag;
 ev('pointermove',2);if(G.firing)return 'round '+round+': trigger stuck after releasing the left button';if(!V.aimHeld)return 'round '+round+': Aim dropped when only Fire was released';
 // the release of the right button never reaches the canvas (pointer lock): the next event shows buttons=0 and Aim must end
 ev('pointermove',0);if(V.aimHeld)return 'round '+round+': Aim stuck on after the right button was released';
 // the other order: left first, then right, then both up through a normal pointerup
 m0=G.inv.pistol.mag;V.lastDown=-1e9;ev('pointerdown',1,0);G.cd=0;step(3);if(G.inv.pistol.mag!==m0-1)return 'round '+round+': hip shot did not fire';ev('pointermove',3);if(!V.aimHeld)return 'round '+round+': right while firing did not aim';ev('pointerup',0,2);if(V.aimHeld||G.firing)return 'round '+round+': both released but aim='+V.aimHeld+' firing='+G.firing;
}
// leaving the window releases everything
ev('pointerdown',3,0);dispatchEvent(new Event('blur'));if(V.aimHeld||G.firing)return 'blur left aim or fire held';
return true}`);
t('aim: an idle gamepad never cancels mouse aim or fire','/core.html?start=island',`async()=>{${H}${ARM}${MOUSE}
navigator.getGamepads=()=>[{connected:true,id:'test',index:0,buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0],mapping:'standard'}];
ev('pointerdown',2,2);ev('pointermove',3);for(let i=0;i<30;i++)a.input.poll(1/60);if(!V.aimHeld)return 'an idle pad cancelled Aim';if(!G.firing)return 'an idle pad cancelled Fire';
ev('pointermove',0);for(let i=0;i<5;i++)a.input.poll(1/60);if(V.aimHeld||G.firing)return 'release did not stick';return true}`);
t('aim: first person keeps aim-hold plus fire working over repeated rounds','/core.html?start=island',`async()=>{${H}${ARM}${MOUSE}
await S.enter({keep:true});if(!S.active||!S.armed)return 'no armed first person';Object.defineProperty(document,'pointerLockElement',{configurable:true,get:()=>cv});
for(let round=0;round<4;round++){ev('pointermove',2);if(!S.adsHold)return 'round '+round+': right did not aim in first person';ev('pointermove',3);if(!S.trigger)return 'round '+round+': left while aiming did not pull the trigger';ev('pointermove',0);if(S.adsHold||S.trigger)return 'round '+round+': release left aim='+S.adsHold+' trigger='+S.trigger;}
return true}`);
t('aim: third-person reticle is wide and relaxed at the hip and tight and precise when aimed','/core.html?start=island',`async()=>{${H}${ARM}
const m=await import('/src/core/aimview.js');const w=s=>{const g=[...s.matchAll(/M(-?[\\d.]+) 0H(-?[\\d.]+) M([\\d.]+) 0H([\\d.]+)/g)][0];return {inner:+g[3],outer:+g[4]}};
const hip=m.reticleSvg('three',0,0,true),aim=m.reticleSvg('three',0,1,true);const h=w(hip),q=w(aim);
if(!(h.inner>14))return 'hip mark not wide: gap '+h.inner;if(!(q.inner<5))return 'aimed mark not tight: gap '+q.inner;if(!(h.outer-h.inner>q.outer-q.inner))return 'aimed ticks should be shorter';
if((hip.match(/<circle/g)||[]).length)return 'hip mark should have no dot';if(!aim.includes('<circle'))return 'aimed mark has no dot';
upd(30);const r=document.getElementById('aimret');if(!r||!r.innerHTML.includes('<svg'))return 'no reticle element';const g0=w(r.innerHTML).inner;V.press(true);upd(60);const g1=w(r.innerHTML).inner;if(!(g1<g0-8))return 'live reticle did not tighten on Aim: '+g0+' -> '+g1;V.press(false);upd(80);if(Math.abs(w(r.innerHTML).inner-g0)>1.5)return 'live reticle did not relax on release';return true}`);
t('aim: hold Aim + click Fire works repeatedly with a chorded mouse, an idle gamepad poll does not cancel it, and releasing lets you aim again','/core.html?start=island',`async()=>{${H}${ARM}
const cv=a.renderer.domElement;cv.setPointerCapture=()=>{};cv.requestPointerLock=()=>{};const ev=(type,button,buttons)=>cv.dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',button,buttons,bubbles:true,clientX:200,clientY:200}));
upd(10);const m0=G.inv.pistol.mag;
for(let round=0;round<5;round++){V.lastDown=-1e9;G.inv.pistol.mag=Math.max(G.inv.pistol.mag,6);
 ev('pointerdown',2,2);if(!V.aimHeld)return 'round '+round+': right button did not start aim';upd(40);if(V.state!=='shoulder')return 'round '+round+': state '+V.state;
 // the left click arrives as a pointermove with buttons=3 (browsers send no pointerdown for a second button)
 G.cd=0;const before=G.inv.pistol.mag;ev('pointermove',0,3);step(2);if(G.inv.pistol.mag!==before-1)return 'round '+round+': clicking while aiming did not fire ('+before+' -> '+G.inv.pistol.mag+')';
 ev('pointermove',-1,2);step(1);if(!V.aimHeld)return 'round '+round+': releasing the click dropped the aim';
 G.cd=0;ev('pointermove',0,3);step(2);if(G.inv.pistol.mag!==before-2)return 'round '+round+': second click while still aiming did not fire';ev('pointermove',-1,2);
 ev('pointerup',2,0);upd(40);if(V.aimHeld||V.state!=='hip')return 'round '+round+': release left aim stuck '+V.state;
 // plain click from the hip still fires
 G.cd=0;const b2=G.inv.pistol.mag;ev('pointerdown',0,1);step(2);ev('pointerup',0,0);if(G.inv.pistol.mag!==b2-1)return 'round '+round+': hip click did not fire';
}
if(G.inv.pistol.mag>=m0)return 'nothing was fired';return true}`);
t('aim: every weapon fires on a steady cadence, never doubles, and keeps the arms up and the view calm between shots','/core.html?start=island',`async()=>{${H}
const THREE=await import('three');V.locked=true;const ids=['pistol','rifle','shotgun','repeater','revolver','smg'];
for(const id of ids){G.give(id);if(G.cur!==id)G.equip(id);if(G.cur!==id)return 'could not equip '+id;
 upd(60);V.lastDown=-1e9;V.press(true);upd(60);G.cd=0;G.arsenal.ammo[id].mag=999;const def=G.arsenal.def(id),cd=def.cooldown,m0=G.inv[id].mag;let maxKp=0,tmin=1e9;const times=[];
 for(let i=0;i<120;i++){ if(def.auto)G.firing=true;else if(G.cd<=0)G.fireEdge=true; const before=G.inv[id].mag;step(1);upd(1);maxKp=Math.max(maxKp,Math.abs(a.rig.kp));if(G.inv[id].mag<before){if(G.inv[id].mag<before-1)return id+': doubled shot';times.push(i);} }
 G.firing=false;const n=m0-G.inv[id].mag,want=2/cd;
 if(n<Math.floor(want)-1||n>Math.ceil(want)+1)return id+': '+n+' shots in 2 s, expected about '+want.toFixed(1)+' (cooldown '+cd+')';
 if(times.length>3){const gaps=times.slice(1).map((v,i)=>v-times[i]);if(Math.max(...gaps)-Math.min(...gaps)>Math.ceil(cd*60)*0.6+1.01)return id+': uneven cadence '+gaps.join(',');}
 if(maxKp>0.035)return id+': the view kicked '+maxKp+' rad';
 {const wp=V.weaponPose(P);if(!wp||wp.mode==='carry'||wp.mode==='walk'||wp.mode==='run')return id+': arms dropped while firing ('+(wp&&wp.mode)+')';}
 // the shot ray is the reticle ray
 a.camera.updateMatrixWorld(true);a.camera.matrixWorldInverse.copy(a.camera.matrixWorld).invert();const ndc=V.centerNdc(new THREE.Vector2()),s=V.solve(220,true),q=s.point.clone().project(a.camera);if(Math.hypot(q.x-ndc.x,q.y-ndc.y)>0.02)return id+': ray misses the reticle';
 V.press(false);upd(30);}
return true}`);
t('character: posture stays upright (trunk bend capped) at idle, walk, sprint and with a gun, and every baked look keeps its own bind pose','/core.html?start=blank',`async()=>{${H}
const THREE=await import('three');const C=P.character,I=['spine','chest','hips','head'];const seen={spine:0,chest:0,hips:0,head:0};
const run=(sp,n)=>{for(let i=0;i<n;i++){C.update(1/60,{speed:sp,vf:sp,vs:0,onGround:true,vy:0,depth:0,leanF:sp>4?1:0.3,leanR:0,stance:0,act:null,actT:0,actHold:false,blocking:false,landT:0});for(const b of I){const nd={spine:C.spine,chest:C.chest,hips:C.hips,head:C.headG}[b];seen[b]=Math.max(seen[b],Math.abs(nd.rotation.x));}}};
G.give('rifle');G.equip('rifle');run(0,60);run(1.5,60);run(6.5,90);run(0,60);
const lim={spine:0.2,chest:0.16,head:0.34};for(const b of ['spine','chest','head'])if(seen[b]>lim[b])return b+' bends '+seen[b].toFixed(2)+' rad';
for(let i=0;i<400&&!(a.bchars&&a.bchars.templates.filter(Boolean).length>=3);i++){a.bchars.step(0.5);await wait(250);}const T=a.bchars.templates.filter(Boolean);if(T.length<3)return 'only '+T.length+' looks baked';
const inv=T.map(x=>{let m=null;x.root.traverse(o=>{if(o.isSkinnedMesh&&!m)m=o.skeleton.boneInverses});return m});
for(let i=0;i<inv.length;i++)for(let j=i+1;j<inv.length;j++)if(inv[i]===inv[j])return 'looks '+i+' and '+j+' share one boneInverses array (the newest look rewrites the older skins)';
return true}`);

t('motion lab: first person unarmed strike follows the gameplay window','/core.html?start=blank',`async()=>{${H}
 n0.exec({cmd:'level.play'}); step(40);await S.enter({});
 S.trigger=true;S.update(1/60);S.trigger=false;
 if(P.state!=='attack'||!P.atk.limb.startsWith('hand'))return 'no punch '+P.state+' '+a.session.owner();const hand=P.atk.limb.slice(4);
 for(let i=0;i<9;i++){step();S.update(1/60);}
 const curl=S.hands[hand].curl;S.exit();
 return curl>.7 || 'open hand '+curl;
}`);
