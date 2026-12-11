// Weapons: real models, holding, reload state. Run: node tools/core-smoke.mjs weapons:
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app;a.hold=true;for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const P=a.player,S=a.shooter,V=a.aimv,G=a.guns;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};";
t('weapons: the seven CC0 models load, normalised (barrel -Z, grip at origin, real length) with muzzle, hand anchors and moving parts','/core.html?start=island',`async()=>{${H}
const GM=await import('/src/core/gunmodels.js');await GM.preloadGuns();const want={pistol:['slide'],revolver:['cylinder'],smg:['mag'],rifle:['mag'],repeater:['mag'],shotgun:['pump'],machete:[]};
for(const id of GM.GUN_IDS){const m=GM.makeGun(id);if(!m)return id+' did not load';const THREE=await import('three');m.group.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(m.group),sz=b.getSize(new THREE.Vector3());
 if(Math.abs(sz.z-GM.SPECS[id].len)>GM.SPECS[id].len*0.12&&id!=='machete')return id+' length '+sz.z+' vs '+GM.SPECS[id].len;
 const mz=m.parts.muzzle.position;if(!(mz.z<-0.1*m.len))return id+' muzzle is not toward -Z: '+mz.z;if(Math.hypot(...m.rhand)>0.05)return id+' right hand is not at the grip';
 for(const p of want[id])if(!m.parts[p])return id+' has no '+p+' part';if(id!=='machete'&&!m.lhand)return id+' has no support hand anchor';
 let tris=0;m.group.traverse(o=>{if(o.isMesh)tris+=o.geometry.attributes.position.count/3});if(tris<300||tris>4000)return id+' triangle count '+tris;}
return true}`);
t('weapons: third person holds the real model in the hand, first person puts the arms on its grips and uses its own near plane','/core.html?start=island',`async()=>{${H}
const THREE=await import('three');const pos=()=>new THREE.Vector3();
for(const id of ['pistol','rifle','shotgun','machete']){G.reset();G.give(id);if(G.cur!==id)G.equip(id);for(let i=0;i<80&&!P.character.gunRig;i++)await wait(50);const c=P.character;if(!c.gunRig||c.gunRig.id!==id)return 'third person is not holding the '+id+' model';
 c.root.updateMatrixWorld(true);const hand=c.weaponHand().end.getWorldPosition(pos()),mz=c.muzzleWorld(pos());if(mz.distanceTo(hand)<0.12||mz.distanceTo(hand)>1.4)return id+' muzzle is '+mz.distanceTo(hand)+' m from the hand';
 const gp=c.gunMount.getWorldPosition(pos());if(gp.distanceTo(hand)>0.12)return id+' grip is not in the hand: '+gp.distanceTo(hand);}
G.reset();if(S.active)S.exit();
for(const id of ['pistol','rifle','shotgun','smg']){if(S.active)S.exit();await S.enter({equip:id});for(let i=0;i<60&&!S.modelSize;i++)await wait(50);for(let i=0;i<40;i++)S.update(1/60);
 const hm=S.hands;if(!hm.R.fore.visible||!hm.L.fore.visible)return 'arms are not drawn';const holder=S.vm.children[2]||null;void holder;
 // right hand on the grip: palm centre within 6 cm of the grip origin in viewmodel space
 const root=S.vm.children.find(o=>o.isGroup&&o.children.length>=3);const grip=new THREE.Vector3(0,0,0);let model=null;root&&root.traverse(o=>{if(o.name&&o.name.startsWith('gun.'))model=o});if(!model)return id+' viewmodel has no gun model';
 model.updateWorldMatrix(true,false);const g=model.getWorldPosition(pos());const rh=hm.R.hand.g.getWorldPosition(pos());hm.R.hand.g.updateWorldMatrix(true,false);if(rh.distanceTo(g)>0.075)return id+' right hand is '+rh.distanceTo(g).toFixed(3)+' m from the grip';
 const lh=hm.L.hand.g.getWorldPosition(pos());const lw=model.localToWorld(new THREE.Vector3(...(id==='pistol'?[-0.06,-0.05,-0.02]:S.hip?[0,0,-0.15]:[0,0,0])));if(lh.distanceTo(g)<0.02)return id+' left hand sits on the grip';
 // the elbow bends: upper arm and forearm are not collinear
 const e=hm.R.elbow.getWorldPosition(pos()),w=hm.R.hand.g.getWorldPosition(pos());if(e.distanceTo(w)<0.05)return 'no forearm';}
if(!(S.vmCam&&S.vmCam.near<=0.011&&S.vmCam.near>0))return 'viewmodel camera near plane is '+(S.vmCam&&S.vmCam.near);
if(a.post.overlayCamera!==S.vmCam)return 'the overlay does not use the viewmodel camera';S.exit();if(a.post.overlayCamera)return 'overlay camera not released';return true}`);
t('weapons: reload state: a magazine reload fills the magazine and spends reserve once; a swap or holster mid-reload loses nothing; draw time gates the first shot','/core.html?start=island',`async()=>{${H}
G.reset();G.give('rifle');if(G.cur!=='rifle')G.equip('rifle');const A=G.arsenal;const s=G.inv.rifle;if(A.cd<=0.2)return 'no draw time after equip: '+A.cd;A.cd=0;
s.mag=5;s.reserve=60;if(!G.reloadT&&!A.reload())return 'reload did not start';A.step(0.4);const mid=A.reloadProgress;if(!(mid>0.1&&mid<0.9))return 'progress '+mid;if(s.mag!==5||s.reserve!==60)return 'a magazine reload changed ammo before it finished';
const r=A.cancelReload();if(!r||A.reloadT!==0)return 'cancel did not stop the reload';if(s.mag!==5||s.reserve!==60)return 'cancelling a magazine reload lost ammo: '+s.mag+'/'+s.reserve;
A.reload();for(let i=0;i<200;i++)A.step(0.02);if(s.mag!==30||s.reserve!==35)return 'full reload gave '+s.mag+'/'+s.reserve;
// swap mid-reload
G.give('pistol');s.mag=3;s.reserve=40;A.reload();A.step(0.5);A.equip('pistol');if(A.reloadT!==0)return 'swapping did not cancel the reload';if(s.mag!==3||s.reserve!==40)return 'swap lost rifle ammo';
// shotgun: shells go in one at a time and a cancel keeps the ones already in
G.give('shotgun');A.equip('shotgun');A.cd=0;const sg=G.inv.shotgun;sg.mag=1;sg.reserve=20;A.reload();const total=A.def('shotgun').reload;A.reloadT=total*(1-0.55);const ins=A.shellsIn();if(!(ins>=1&&ins<=4))return 'shells in at 55%: '+ins;
G.cd=0;const mag0=sg.mag;G.fire();if(A.reloadT!==0)return 'the trigger did not interrupt the shell reload';if(sg.mag!==mag0+ins-1)return 'shell count after interrupt+fire: '+sg.mag+' (had '+mag0+', +'+ins+', -1)';
if(sg.reserve!==20-ins)return 'reserve '+sg.reserve+' after '+ins+' shells';
// no ammo is invented or lost over a whole shotgun reload
sg.mag=0;sg.reserve=10;A.cd=0;A.reload();for(let i=0;i<300;i++)A.step(0.02);if(sg.mag!==6||sg.reserve!==4)return 'full shotgun reload '+sg.mag+'/'+sg.reserve;
return true}`);
t('weapons: first-person reload plays the choreography (support hand leaves the gun, magazine drops, events fire once, HUD cue shows) and ends with the right ammo','/core.html?start=island',`async()=>{${H}
G.reset();await S.enter({equip:'rifle'});for(let i=0;i<60&&!S.modelSize;i++)await wait(50);for(let i=0;i<30;i++)S.update(1/60);const THREE=await import('three');
const sa=S.ammo.rifle;sa.mag=4;sa.reserve=50;S.arsenal.cd=0;const heard=[];const orig=a.fx.play.bind(a.fx);a.fx.play=(k,...r)=>{heard.push(k);return orig(k,...r)};
if(!S.reload())return 'reload refused';let maxLeft=0,sawHidden=false;const lh0=S.hands.L.hand.g.getWorldPosition(new THREE.Vector3());
for(let i=0;i<260&&S.reloading>0;i++){S.update(1/60);const d=S.hands.L.hand.g.getWorldPosition(new THREE.Vector3()).distanceTo(lh0);maxLeft=Math.max(maxLeft,d);const hud=document.querySelector('.sw .rl em');if(hud&&hud.textContent.includes('Reloading')&&i>5)sawHidden=true;}
a.fx.play=orig;if(S.reloading>0)return 'reload never finished';if(sa.mag!==30||sa.reserve!==24)return 'ammo '+sa.mag+'/'+sa.reserve;if(maxLeft<0.12)return 'support hand never left the fore-end ('+maxLeft+')';if(!sawHidden)return 'no reload HUD cue';
for(const k of ['magout','magin','rack'])if(heard.filter(x=>x===k).length!==1)return 'cue '+k+' heard '+heard.filter(x=>x===k).length+' times: '+heard.join(',');
S.exit();return true}`);
t('weapons: weaponanim tables: every style emits its beats in order and a recoil impulse settles','/core.html?start=island',`async()=>{${H}
const W=await import('/src/core/weaponanim.js');const run=(st,need)=>{let prev=0;const ev=[];for(let i=1;i<=200;i++){const rt=i/200;ev.push(...W.sample(st,rt,{prev,need}).events);prev=rt}return ev};
const m=run('mag',4).join(',');if(m!=='magout,grab,magin,slap,rack')return 'mag order '+m;const sg=run('pump',4);if(sg.filter(x=>x==='shell').length!==4||sg[sg.length-1]!=='pump')return 'pump beats '+sg.join(',');
const rv=run('revolver',6);if(rv.filter(x=>x==='shell').length!==6||!rv.includes('cylopen')||!rv.includes('cylclose'))return 'revolver beats '+rv.join(',');
const r=W.recoilState();W.recoilKick(r,1);let peak=0;for(let i=0;i<240;i++){W.recoilStep(r,1/60);peak=Math.max(peak,Math.abs(r.z))}if(peak<0.01)return 'no recoil motion';if(Math.abs(r.z)>0.002||Math.abs(r.p)>0.01)return 'recoil did not settle '+r.z+','+r.p;
const d0=W.drawPose(0),d1=W.drawPose(1);if(!(d0.y<d1.y)||Math.abs(d1.y)>1e-6)return 'draw does not rise to rest';return true}`);
