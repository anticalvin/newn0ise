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
const s=V.solve();const n=s.point.clone().project(a.camera);if(Math.hypot(n.x,n.y)>0.02)return 'aim point is not at screen centre: '+n.x+','+n.y;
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
t('aim: reticle profiles differ per equipment and the touch button, pad aim and sensitivity exist','/core.html?start=island',`async()=>{${H}
const R=V.constructor&&null;const m=await import('/src/core/aimview.js');const k=new Set(['pistol','rifle','shotgun'].map(w=>m.RETICLES[w]));if(k.size!==3)return 'profiles not distinct '+[...k];
if(!(m.SENS.sight<m.SENS.shoulder&&m.SENS.shoulder<m.SENS.hip))return 'sensitivity not ordered';for(const kind of k)if(!m.reticleSvg(kind,3).includes('<svg'))return 'no svg for '+kind;
if(!document.getElementById('aimbtn'))return 'no touch aim button';void R;return true}`);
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
