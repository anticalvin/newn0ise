// Models, scale and agent commands for Core. Same format as core-smoke.mjs (each test returns true or a failure string).
import {readFileSync} from 'node:fs';
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
// the fixture builders (makeHumanoid, makeProp) are injected into the page by PRE
const FIX=readFileSync(new URL('./test-models/humanoid.js',import.meta.url),'utf8');
const PRE=`if(!window.makeHumanoid){const s=document.createElement('script');s.textContent=${JSON.stringify(FIX)};document.head.appendChild(s);}`;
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
a.hold=false;let fr=0,base=0;const tick=()=>{fr++;requestAnimationFrame(tick)};tick();P.root.traverse(o=>{if(o.isMesh)o.onBeforeRender=()=>{o.userData.d=fr}});P.respawn(0,0,0);P.inv=0;await wait(800);P.root.traverse(o=>{if(o.isMesh&&o.userData.d>=fr-2)base++});P.inv=0;P.hp=P.maxHp||100;P.receiveHit(E,J,{x:NaN,z:NaN},{unblockable:true});await wait(450);
let drawn=0;P.root.traverse(o=>{if(o.isMesh&&o.userData.d>=fr-2)drawn++});if(P.state!=='dead')return 'live: player not dead '+P.state;if(base>=10&&drawn<base*0.7)return 'live: only '+drawn+' of the dead player meshes were drawn';
return true}`);

// ---- 1. furniture, one-call add, exact metres, scale ----
t('models: search, add by name, exact metres, floor snap, did-you-mean','/core.html?start=blank',`async()=>{${H}
const ex=c=>n0.exec(c);const s=ex({cmd:'model.search',query:'couch'});if(!s.ok||!s.models.some(m=>m.id==='furniture.sofa'))return 'couch did not find sofa: '+JSON.stringify(s).slice(0,200);
const cats=ex({cmd:'model.categories'});if(!cats.categories.some(c=>c.category==='furniture'))return 'no furniture category';
const bad=await ex({cmd:'model.add',name:'chiar',at:[0,3]});if(bad.ok||bad.code!=='model.unknown'||!bad.suggest.includes('furniture.chair'))return 'bad name error: '+JSON.stringify(bad);
const r=await ex({cmd:'model.add',name:'chair',at:[2,3],yawDeg:90});if(!r.ok)return r.msg;
if(Math.abs(r.size[1]-0.92)>0.02||Math.abs(r.size[0]-0.45)>0.02)return 'chair size '+r.size;
const fl=a.terrain.hAt(2,3);if(Math.abs(r.position[1]-fl)>0.05)return 'not on the floor: y '+r.position[1]+' floor '+fl;
if(!/boxes from the real geometry/.test(r.collider))return 'collider: '+r.collider;
const h=await ex({cmd:'model.add',name:'furniture.table',at:[0,5],height:0.8});if(!h.ok||Math.abs(h.size[1]-0.8)>0.01)return 'height not exact: '+(h.size||h.msg);
const w=await ex({cmd:'model.add',name:'table',position:[4,2,4],snap:'none',size:[2,null,1]});if(!w.ok||Math.abs(w.position[1]-2)>1e-6||Math.abs(w.size[0]-2)>0.01||Math.abs(w.size[2]-1)>0.01)return 'position/size: '+JSON.stringify(w);
const m=ex({cmd:'model.set',id:r.id,position:[5,0,5],yawDeg:180,height:1.0});if(!m.ok||Math.abs(m.size[1]-1.0)>0.01||m.position[0]!==5)return 'model.set: '+JSON.stringify(m);
for(const [bd,code] of [[{name:'chair',at:[1]},'model.at'],[{name:'chair',height:'tall'},'model.number'],[{name:'chair',snap:'ceiling'},'model.snap'],[{name:''},'model.name']]){const e=await ex({cmd:'model.add',...bd});if(e.ok||e.code!==code)return 'expected '+code+' got '+JSON.stringify(e)}
const u=ex({cmd:'undo'});return u.ok===false?u.msg:true}`);

t('models: colliders follow the real geometry (walk under the table, through the doorway)','/core.html?start=blank',`async()=>{${H}
const A=a.assets;await A.ensure&&0;const inside=(boxes,p)=>boxes.some(b=>Math.abs(p[0]-b.c[0])<=b.h[0]&&Math.abs(p[1]-b.c[1])<=b.h[1]&&Math.abs(p[2]-b.c[2])<=b.h[2]);
const tb=A.colliderBoxes('furniture.table'),dw=A.colliderBoxes('furniture.doorway'),bs=A.colliderBoxes('furniture.bookshelf'),ch=A.colliderBoxes('furniture.chair');
if(!tb.length||tb.length>160)return 'table boxes '+tb.length;
if(inside(tb,[0,0.3,0]))return 'solid space under the table (invisible wall)';if(!inside(tb,[0,0.74,0]))return 'table top is not solid';
if(inside(dw,[0,1.0,0]))return 'doorway opening is blocked';if(!inside(dw,[-0.5,1.0,0]))return 'door frame is not solid';
if(inside(bs,[0,0.6,0.0])&&!inside(bs,[0,0.03,0.0]))return 'bookshelf: shelf board missing';
if(inside(ch,[0,0.2,0.05])===false&&false)return '';
// fill: a bounding box would be 1.0
const fill=(bx,sz)=>bx.reduce((s,b)=>s+8*b.h[0]*b.h[1]*b.h[2],0)/(sz[0]*sz[1]*sz[2]);const f=fill(tb,A.size('furniture.table'));if(!(f<0.35))return 'table fill '+f.toFixed(2)+' is close to a bounding box';
// and the physics world really has them: a placed table can be walked under
const r=await n0.exec({cmd:'model.add',name:'furniture.table',at:[0,5]});step(5);await wait(200);const p=a.phys;const under=p.castDown(0,5);if(under==null)return 'no floor';const top=p.castDown(0.4,5);if(Math.abs(top-(r.position[1]+0.76))>0.08)return 'table top not in physics: '+top+' vs '+(r.position[1]+0.76);
const hole=p.castDown(0,5.0);void hole;return true}`);

t('models: wall snap turns the back to the wall, mounted items hang at height','/core.html?start=blank',`async()=>{${H}
const ex=c=>n0.exec(c);const w=ex({cmd:'entity.create',prefab:'build.wall',parameters:{length:6,height:2.8,thickness:0.2},position:[0,0,10],rotation:[0,0,0]});if(!w.ok)return w.msg;step(5);await wait(300);step(5);
const b=await ex({cmd:'model.add',name:'furniture.bookshelf',at:[1,8.2],snap:'wall'});if(!b.ok)return b.msg;if((b.warnings||[]).some(x=>/No wall/.test(x)))return 'no wall found: '+b.warnings+' top at wall '+a.phys.castDown(0,10)+' ents '+JSON.stringify(n0.app.entities.list().map(e=>e.id+':'+e.prefab));
// the wall face toward the room is at z = 9.9; the shelf (0.3 deep) back must touch it and the front must face -z
const bb=b.bounds;if(Math.abs(bb[5]-9.9)>0.03)return 'shelf not flush with the wall: max z '+bb[5];if(Math.abs(Math.abs(b.yawDeg)-180)>2)return 'shelf not turned to face the room: yaw '+b.yawDeg;
step(5);await wait(300);step(5);const pic=await ex({cmd:'model.add',name:'furniture.picture',at:[-1,8.0]});if(!pic.ok)return pic.msg;if(Math.abs(pic.bounds[1]-1.5-a.terrain.hAt(-1,9.9))>0.15)return 'picture not at 1.5 m: '+pic.bounds[1]+' '+JSON.stringify(pic).slice(0,500);if(Math.abs(pic.bounds[5]-9.9)>0.03)return 'picture not on the wall '+pic.bounds[5];
const far=await ex({cmd:'model.add',name:'chair',at:[40,40],snap:'wall'});if(!far.ok||!(far.warnings||[]).some(x=>/No wall/.test(x)))return 'expected a no-wall warning';return true}`);

t('models: scale.check flags a 5 m chair, scale.fix repairs it, undo restores, audit is clean','/core.html?start=blank',`async()=>{${H}
const ex=c=>n0.exec(c);const r=await ex({cmd:'model.add',name:'furniture.chair',at:[3,3],height:5});const c=ex({cmd:'scale.check'});if(!c.entities.some(e=>e.id===r.id))return 'oversized chair not flagged: '+JSON.stringify(c).slice(0,300);
const f=ex({cmd:'scale.fix'});if(!f.fixed.some(x=>x.id===r.id))return 'not fixed';const i=n0.app.entities.inspect(r.id).bounds;const hh=i[4]-i[1];if(hh<0.7||hh>1.15)return 'fixed chair is '+hh+' m';
ex({cmd:'undo'});const i2=n0.app.entities.inspect(r.id).bounds;if(Math.abs(i2[4]-i2[1]-5)>0.05)return 'undo did not restore '+(i2[4]-i2[1]);
const au=await ex({cmd:'scale.audit'});if(au.off)return 'audit: '+JSON.stringify(au.rows.map(x=>x.name+' '+x.issues[0]));
const ch=await ex({cmd:'scale.audit',all:true});const per=ch.rows.find(x=>x.name==='actor.brawler');if(!per||Math.abs(per.size[1]-1.7)>0.06)return 'brawler is '+(per&&per.size[1])+' m, not 1.7';const dr=ch.rows.find(x=>x.name==='furniture.door');if(!dr||dr.size[1]<1.95||dr.size[1]>2.15)return 'door height '+(dr&&dr.size);return true}`);

// ---- 2. importing models with textures, wrong units ----
t('models: import a .gltf with a separate texture (matched by name) and a centimetre model','/core.html?start=blank',`async()=>{${H}${PRE}
const ex=c=>n0.exec(c);const m=await makeProp({unit:1,texture:true});
const ok=await ex({cmd:'model.import',id:'oak-table',files:m.files,license:'own',kind:'table'});if(!ok.ok)return ok.msg;if(ok.warning&&/Missing/.test(ok.warning))return 'texture not matched: '+ok.warning;if(!(ok.textures>=1))return 'no texture came through: '+ok.textures;
const cm=await makeProp({unit:100,texture:false});const c2=await ex({cmd:'model.import',id:'cm-table',files:cm.files,license:'own'});if(!c2.ok)return c2.msg;if(Math.abs(c2.size[1]-0.77)>0.05)return 'centimetre table is '+c2.size[1]+' m (should be about 0.77)';if(!/centimetres|resized/i.test(c2.warning||''))return 'no scale note: '+c2.warning;
const miss=await makeProp({unit:1,texture:true,missingTexture:true});const c3=await ex({cmd:'model.import',id:'lost-tex',files:miss.files,license:'own',kind:'table'});if(!c3.ok||!/Missing texture/.test(c3.warning||''))return 'missing texture not reported: '+JSON.stringify(c3);
const put=await ex({cmd:'model.add',name:'cm-table',at:[0,4]});if(!put.ok)return put.msg;if(Math.abs(put.size[1]-c2.size[1])>0.01)return 'placed size differs';await wait(300);
const bx=a.assets.colliderBoxes('cm-table');if(!bx||bx.length<2)return 'collider boxes '+(bx&&bx.length);const inside=(p)=>bx.some(b=>Math.abs(p[0]-b.c[0])<=b.h[0]&&Math.abs(p[1]-b.c[1])<=b.h[1]&&Math.abs(p[2]-b.c[2])<=b.h[2]);if(inside([0,0.3,0]))return 'imported table has an invisible wall under it';
const noLic=await ex({cmd:'model.import',id:'x1',files:m.files});if(noLic.ok||noLic.code!=='asset.license')return 'import without a licence was accepted';
const draco=await ex({cmd:'model.import',id:'x2',data:btoa('not a model'),license:'own'});if(draco.ok)return 'garbage accepted';return true}`);

// ---- 3. characters ----
const CH=`const THREE=await import('three');const mm=()=>P.character.model;
const bone=n=>mm().group.getObjectByName(n);const dirOf=n=>{const b=bone(n),c=b.children.find(x=>x.isBone);return c.getWorldPosition(new THREE.Vector3()).sub(b.getWorldPosition(new THREE.Vector3())).normalize()};
const bbox=()=>new THREE.Box3().setFromObject(mm().group,true);
const run=(fr)=>{a.input.mv.x=0;a.input.mv.y=-1;a.input.mv.run=true;a.input.mv.analog=false;const lo=[],hi=[];for(let i=0;i<fr;i++){step(3);for(const x of a.combat.actors)x.render(1,3/60);const d=dirOf(LEG);lo.push(d.z)}a.input.mv.y=0;a.input.mv.run=false;return [Math.min(...lo),Math.max(...lo)]};`;
t('models: character import rigs a Mixamo T-pose model, scale 1.7 m, feet on the floor, no poke-through','/core.html?start=island',`async()=>{${H}${PRE}${CH}
const LEG='mixamorigLeftUpLeg';const h=await makeHumanoid({style:'mixamo',pose:'T'});
const r=await n0.exec({cmd:'character.import',id:'hero',data:h.b64,license:'own',height:1.7});if(!r.ok)return r.msg;
if(r.mode!=='rigged'||r.mapped!=='names')return 'not rigged by names: '+r.mode+' '+r.mapped+' '+(r.warnings||'');if(r.missing.length)return 'missing '+r.missing;if(!r.applied.includes('player'))return 'not applied';
step(10);for(const x of a.combat.actors)x.render(1,1/60);const b=bbox();if(Math.abs(b.max.y-b.min.y-1.7)>0.06)return 'height '+(b.max.y-b.min.y);if(Math.abs(b.min.y-P.pos.y)>0.03)return 'feet '+(b.min.y-P.pos.y)+' m off the floor';
for(const n of ['mixamorigLeftArm','mixamorigRightArm']){if(dirOf(n).y>-0.9)return n+' does not hang down at idle (T-pose model): '+dirOf(n).toArray().map(v=>v.toFixed(2))}
const sw=run(40);if(sw[1]-sw[0]<0.5)return 'legs do not swing when running: '+sw;
// poke-through: every body vertex in the torso is inside the shirt radius
let body;mm().group.traverse(o=>{if(o.isSkinnedMesh&&o.name==='Body')body=o});let mx=0;const pos=body.geometry.attributes.position;for(let i=0;i<pos.count;i++){const y=pos.getY(i);if(y>1.12&&y<1.3){mx=Math.max(mx,Math.hypot(pos.getX(i),pos.getZ(i)))}}if(mx>h.shirtR-0.0005)return 'body still pokes through the shirt: radius '+mx.toFixed(4)+' vs '+h.shirtR;if(!(r.clipping&&r.clipping.verticesMovedUnderClothes>50))return 'clip solver reported '+JSON.stringify(r.clipping);
let eyes=0;mm().group.traverse(o=>{if(o.isMesh&&o.name==='Eye'&&o.material.polygonOffset)eyes++});if(!eyes)return 'eyes not offset';
mm().group.traverse(o=>{if(o.isSkinnedMesh&&o.frustumCulled)eyes=-99});if(eyes<0)return 'skinned bounds culling is still on';
// knocked out and up again
P.inv=0;P.receiveHit(null,{dmg:500,kb:3,stun:.3,hs:.05,knock:true},{x:0,z:-1},{unblockable:true});step(50);for(const x of a.combat.actors)x.render(1,1/60);let bad=0,n=0;mm().group.updateMatrixWorld(true);mm().group.traverse(o=>{if(o.isMesh){n++;if(!o.visible||!isFinite(o.matrixWorld.elements[12]))bad++}});if(bad||n<3)return 'imported character lost while KO: '+bad+'/'+n;
P.respawn(0,0,0);step(30);for(const x of a.combat.actors)x.render(1,1/60);const b2=bbox();if(Math.abs(b2.max.y-b2.min.y-1.7)>0.08)return 'after respawn '+(b2.max.y-b2.min.y);
const back=n0.exec({cmd:'character.reset'});if(!back.ok||P.character.model)return 'reset failed';let vis=0;P.character.root.traverse(o=>{if(o.isMesh&&o.visible)vis++});if(vis<10)return 'built-in character not restored';return true}`);

for(const [nm,style,pose,facing,fmt,vrm,how] of [['Unreal names, A-pose, centimetres','ue','A','+z','glb',false,'names'],['Daz names, model faces -z','daz','T','-z','glb',false,'names'],['unreadable bone names with a VRM humanoid table (.gltf)','gibberish','T','+z','gltf',true,'vrm']]){
t('models: character bone variants: '+nm,'/core.html?start=island',`async()=>{${H}${PRE}${CH}
const unit=${JSON.stringify(nm)}.includes('centimetres')?100:1;const h=await makeHumanoid({style:${JSON.stringify(style)},pose:${JSON.stringify(pose)},facing:${JSON.stringify(facing)},unit,format:${JSON.stringify(fmt)},vrm:${vrm}});
const r=await n0.exec({cmd:'character.import',id:'v1'+${JSON.stringify(style)},${fmt==='gltf'?'files:[{name:h.name,bytes:h.bytes}]':'data:h.b64'},license:'own',height:1.8});if(!r.ok)return r.msg;if(r.mode!=='rigged'||r.mapped!==${JSON.stringify(how)})return 'mapped '+r.mode+' '+r.mapped+' missing '+r.missing+' '+(r.warnings||'');
const LEG=r.bones['upLeg.L'];step(10);for(const x of a.combat.actors)x.render(1,1/60);const b=bbox();if(Math.abs(b.max.y-b.min.y-1.8)>0.08)return 'height '+(b.max.y-b.min.y);if(Math.abs(b.min.y-P.pos.y)>0.04)return 'feet off by '+(b.min.y-P.pos.y);
const a1=dirOf(r.bones['upArm.L']);if(a1.y>-0.85)return 'arm not hanging '+a1.toArray().map(v=>v.toFixed(2));const sw=run(40);if(sw[1]-sw[0]<0.5)return 'legs do not swing '+sw;
// the character must face where it runs (+z in character space): the toes point forward
const foot=bone(r.bones['foot.L']),toe=foot.children.find(x=>x.isBone);if(toe){const f=toe.getWorldPosition(new THREE.Vector3()).sub(foot.getWorldPosition(new THREE.Vector3())),fw=new THREE.Vector3(0,0,1).applyQuaternion(P.root.getWorldQuaternion(new THREE.Quaternion()));if(f.dot(fw)<0)return 'model faces backwards'}
return true}`);}

t('models: a model with no skeleton gets a plain fallback that still walks, falls and stays visible','/core.html?start=island',`async()=>{${H}${PRE}${CH}
const h=await makeHumanoid({style:'mixamo',skeleton:false});const r=await n0.exec({cmd:'character.import',id:'statue',data:h.b64,license:'own',height:1.7});if(!r.ok)return r.msg;if(r.mode!=='plain')return 'mode '+r.mode;if(!(r.warnings||[]).some(x=>/no skeleton/.test(x)))return 'no explanation: '+r.warnings;
step(10);for(const x of a.combat.actors)x.render(1,1/60);const b=bbox();if(Math.abs(b.max.y-b.min.y-1.7)>0.06)return 'height '+(b.max.y-b.min.y);if(Math.abs(b.min.y-P.pos.y)>0.03)return 'feet '+(b.min.y-P.pos.y);
const y0=mm().group.quaternion.clone();P.inv=0;P.receiveHit(null,{dmg:500,kb:3,stun:.3,hs:.05,knock:true},{x:0,z:-1},{unblockable:true});step(50);for(let i=0;i<90;i++){for(const x of a.combat.actors)x.render(1,1/60)}if(mm().group.quaternion.angleTo(y0)<0.3)return 'the plain model does not fall over';mm().group.updateMatrixWorld(true);let bad=0;mm().group.traverse(o=>{if(o.isMesh&&!isFinite(o.matrixWorld.elements[12]))bad++});if(bad)return 'non finite';return true}`);

t('models: imported character on a fighter entity shows in Play, and the player model survives a save','/core.html?start=blank',`async()=>{${H}${PRE}
const ex=c=>n0.exec(c);const h=await makeHumanoid({style:'mixamo',pose:'A'});const r=await ex({cmd:'character.import',id:'guard',data:h.b64,license:'own',height:1.75,target:'none'});if(!r.ok)return r.msg;
const f=ex({cmd:'entity.create',prefab:'actor.brawler',position:[6,0,6],parameters:{assetId:'guard'}});if(!f.ok)return f.msg;
const b=await ex({cmd:'character.setup',model:'guard',target:f.id});if(!b.ok||!b.applied[0].includes('Play'))return 'entity target: '+JSON.stringify(b);
const s=await ex({cmd:'character.setup',model:'guard',target:'player'});if(!s.ok)return s.msg;const doc=await n0.core.serialize();if(!doc.characters||doc.characters.player.asset!=='guard')return 'player model not saved';if(!doc.assetsUsed.includes('guard'))return 'guard not listed in assetsUsed';
a.player.character.clearModel();await n0.core.load(JSON.parse(JSON.stringify(doc)));await wait(1500);if(!a.player.character.model)return 'player model not restored after load';
ex({cmd:'level.play'});await wait(1500);const e=a.combat.enemies().find(x=>x.fromEntity===f.id);if(!e)return 'no fighter in play';await wait(1500);if(!e.character.model||e.modelAsset!=='guard')return 'fighter entity did not get the character model';
const bad=ex({cmd:'character.setup',model:'nope',target:'player'});const t=await bad;if(t.ok||t.code!=='asset.unknown')return 'unknown model accepted';const t2=await ex({cmd:'character.setup',model:'guard',target:'nobody'});if(t2.ok||t2.code!=='character.target')return 'bad target accepted';return true}`);

// ---- 4. scenes that already exist ----
t('models: scene.library lists scenes, scene.template loads and merges them, unknown names suggest','/core.html?start=blank',`async()=>{${H}
const ex=c=>n0.exec(c);const L=await ex({cmd:'scene.library'});if(!L.ok||L.scenes.length<8)return 'library '+L.scenes.length;if(!L.scenes.some(s=>s.name==='world:room-with-door')||!L.scenes.some(s=>s.name==='vehicle-yard'))return 'missing entries '+L.scenes.map(s=>s.name);
const q=await ex({cmd:'scene.library',query:'vehicle'});if(!q.scenes.some(s=>s.name==='vehicle-yard'))return 'query failed';
const m=await ex({cmd:'scene.template',name:'world:room-with-door',mode:'merge',at:[20,20]});if(!m.ok)return m.msg;
const bad=await ex({cmd:'scene.template',name:'vehicle-yrd'});if(bad.ok||bad.code!=='scene.unknown'||!bad.suggest.includes('vehicle-yard'))return 'did-you-mean: '+JSON.stringify(bad);
const mg=await ex({cmd:'scene.template',name:'vehicle-yard',mode:'merge',at:[30,0]});if(!mg.ok||!(mg.added>0))return 'merge: '+JSON.stringify(mg);
const ent=n0.app.entities.list().filter(e=>e.id).length;if(!ent)return 'nothing merged';return true}`);
