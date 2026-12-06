// Models, scale and agent commands for Core. Same format as core-smoke.mjs (each test returns true or a failure string).
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app,C=a.combat,P=a.player;a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);";
// ---- 5. knocked-out and knocked-down actors stay rendered ----
// Root cause (found with a NaN hit direction): a non-finite value in the pose smoother stays non-finite forever, so every bone matrix is NaN and the figure is invisible, even after respawn.
t('models: knocked-out player and brawler stay rendered and recover','/core.html?start=island',`async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(1500);const a=n0.app,C=a.combat,P=a.player;for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);
a.hold=true;const step=n=>{for(let i=0;i<n;i++){a.fixedStep({},false)}for(const x of C.actors)x.render(1,1/60)};
const meshes=x=>{x.root.updateMatrixWorld(true);let n=0,bad=0,hid=0;x.root.traverse(o=>{if(o.isMesh){n++;const e=o.matrixWorld.elements;if(![e[0],e[5],e[10],e[12],e[13],e[14]].every(Number.isFinite))bad++;if(!o.visible)hid++}});return {n,bad,hid,vis:x.root.visible,sc:x.root.scale.x}};
const check=(x,l)=>{const m=meshes(x);if(m.n<10)return l+': only '+m.n+' meshes';if(m.bad)return l+': '+m.bad+' meshes with a non-finite matrix';if(m.hid||!m.vis||!(m.sc>0.5))return l+': hidden/scaled '+JSON.stringify(m);if(!isFinite(x.pos.y)||x.pos.y<-5)return l+': fell out of the world '+x.pos.y;return ''};
const E=C.add('brawler',4,0,Math.PI);E.noRespawn=true;step(30);
const J={dmg:500,kb:3,stun:.3,hs:.05,knock:true};
// 1) real knockdown (brawler, survives) and KO (both), then getting up
const D=C.add('brawler',-4,0,0);D.noRespawn=true;step(20);D.receiveHit(P,{dmg:5,kb:3,stun:.3,hs:.05,knock:true},{x:0,z:1});step(10);if(D.state!=='down'&&D.state!=='hit')return 'brawler not knocked down: '+D.state;let r=check(D,'brawler knocked down');if(r)return r;
for(let k=0;k<20&&D.state!=='free';k++)step(15);if(D.state!=='free')return 'brawler did not get up: '+D.state;r=check(D,'brawler after getting up');if(r)return r;
for(const [nm,dir] of [['normal',{x:0,z:1}],['zero direction',{x:0,z:0}],['NaN direction',{x:NaN,z:NaN}],['missing direction',undefined]]){
 P.respawn(0,0,0);step(10);P.inv=0;P.receiveHit(E,J,dir,{unblockable:true});step(40);if(P.state!=='dead')return nm+': player not KO '+P.state;r=check(P,'player KO ('+nm+')');if(r)return r;
 E.respawn(4,0,0);step(10);E.inv=0;E.receiveHit(P,J,dir,{unblockable:true});step(40);if(E.state!=='dead')return nm+': brawler not KO '+E.state;r=check(E,'brawler KO ('+nm+')');if(r)return r;
 P.respawn(0,0,0);step(30);r=check(P,'player after respawn ('+nm+')');if(r)return r;E.respawn(4,0,0);step(30);r=check(E,'brawler after respawn ('+nm+')');if(r)return r}
// 2) poison the smoother directly: it must self-repair
P.character.cur[3]=NaN;P.character.vel[5]=Infinity;step(5);r=check(P,'poisoned pose');if(r)return r;P.pos.x=NaN;step(3);r=check(P,'NaN position');if(r)return r;
// 3) in the live loop the figure is actually drawn (onBeforeRender fires) after a KO
a.hold=false;let fr=0;const tick=()=>{fr++;requestAnimationFrame(tick)};tick();P.root.traverse(o=>{if(o.isMesh)o.onBeforeRender=()=>{o.userData.d=fr}});P.respawn(0,0,0);P.inv=0;await wait(500);P.receiveHit(E,J,{x:NaN,z:NaN},{unblockable:true});await wait(1200);
let drawn=0;P.root.traverse(o=>{if(o.isMesh&&o.userData.d>=fr-2)drawn++});if(P.state!=='dead')return 'live: player not dead '+P.state;if(drawn<10)return 'live: only '+drawn+' of the dead player meshes were drawn';
return true}`);
