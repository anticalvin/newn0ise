/* Pose rig: click and drag any joint of any rigged object.
   - Hands and feet: analytic two-bone IK (keeps the elbow or knee in its current bend plane).
   - Hips: moves the body; feet stay planted (toggle).
   - Any other joint: swings its parent bone so the joint follows the pointer. Shift-drag turns the joint itself.
   Works on the built-in mannequin and on any glTF with bones (the Character page export included). */

const FINGER=/thumb|index|middle|ring|pinky|little|finger|_end|end$|nub|twist|pole|target/i;
const HAND=/hand|wrist/i, FOOT=/foot|ankle/i, HIPS=/^(mixamorig[:_]?)?(hips|pelvis)$/i, STOP=/clav|shoulder|spine|chest|neck|hip|pelvis|root|torso/i, BEND=/lower|fore|shin|calf|knee|elbow/i, LEG=/leg/i;

export function createPoseRig({THREE,overlay,camera,canvas,controls,tc,S,objById,bump,toast,markDirty}){
  const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
  const R={on:false,o:null,bones:[],handles:[],lines:null,drag:null,undo:[],redo:[],hover:null,sel:null,pinFeet:true,detail:false,onChange:null};
  const grp=new THREE.Group();grp.renderOrder=999;overlay.add(grp);grp.visible=false;
  const geo=new THREE.SphereGeometry(1,16,12);
  const MAT={j:new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true,opacity:.85}),
    e:new THREE.MeshBasicMaterial({color:0xff7a1a,depthTest:false,transparent:true,opacity:.95}),
    h:new THREE.MeshBasicMaterial({color:0x7ad0ff,depthTest:false,transparent:true,opacity:.95}),
    s:new THREE.MeshBasicMaterial({color:0xffe14d,depthTest:false,transparent:true,opacity:1})};
  const lineMat=new THREE.LineBasicMaterial({color:0xffffff,depthTest:false,transparent:true,opacity:.5});
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();

  const bonesOf=o=>{const b=[];o.holder.traverse(n=>{if(n.isBone)b.push(n);});return b;};
  const canPose=o=>!!(o&&bonesOf(o).length>=3);
  const kids=b=>b.children.filter(c=>c.isBone);
  const isBoneParent=b=>!!(b.parent&&b.parent.isBone);
  const wp=(b,t=V())=>b.getWorldPosition(t);
  const typeOf=b=>{const n=b.name;if(HAND.test(n)&&!/fore/i.test(n))return 'ik';if(FOOT.test(n))return 'ik';if(HIPS.test(n)||!isBoneParent(b))return 'root';if(/^root$/i.test(n))return 'root';return 'fk';};

  /* ---------- core maths ---------- */
  function aim(bone,fromW,toW){ // rotate bone (about its own origin) so world point fromW moves toward toW
    const P=wp(bone),a=fromW.clone().sub(P),c=toW.clone().sub(P);if(a.lengthSq()<1e-10||c.lengthSq()<1e-10)return;
    const q=Q().setFromUnitVectors(a.normalize(),c.normalize());
    const w=bone.getWorldQuaternion(Q());const pw=bone.parent.getWorldQuaternion(Q());
    bone.quaternion.copy(pw.invert().multiply(q.multiply(w)));bone.updateMatrixWorld(true);
  }
  function fwdOf(){const q=R.o.holder.getWorldQuaternion(Q());return V().set(0,0,1).applyQuaternion(q);}
  function twoBone(end,T){ // end = hand/foot; mid = elbow/knee; top = shoulder/hip
    const [top,mid]=chain(end);if(!mid||!top)return false;
    const A=wp(top),B=wp(mid),C=wp(end),a=A.distanceTo(B),b=B.distanceTo(C);if(a<1e-6||b<1e-6)return false;
    const d=T.clone().sub(A);let dist=d.length();if(dist<1e-6)return false;
    dist=Math.min(Math.max(dist,Math.abs(a-b)+1e-4),a+b-1e-4);const u=d.normalize();
    let p=B.clone().sub(A);p.sub(u.clone().multiplyScalar(p.dot(u)));
    if(p.lengthSq()<1e-8*a*a){ // straight limb: knees bend forward, elbows back
      p=fwdOf().multiplyScalar(FOOT.test(end.name)?1:-1);p.sub(u.clone().multiplyScalar(p.dot(u)));
      if(p.lengthSq()<1e-8)p.set(0,1,0).sub(u.clone().multiplyScalar(u.y));}
    p.normalize();
    const ca=Math.min(1,Math.max(-1,(a*a+dist*dist-b*b)/(2*a*dist))),sa=Math.sqrt(1-ca*ca);
    const B2=A.clone().addScaledVector(u,a*ca).addScaledVector(p,a*sa),C2=A.clone().addScaledVector(u,dist);
    const endQ=end.getWorldQuaternion(Q()); // keep the hand/foot's world orientation
    aim(top,B,B2);aim(mid,wp(end),C2);
    if(FOOT.test(end.name)){end.quaternion.copy(mid.getWorldQuaternion(Q()).invert().multiply(endQ));end.updateMatrixWorld(true);}
    return true;
  }
  const feet=()=>R.bones.filter(b=>FOOT.test(b.name)&&typeOf(b)==='ik');

  /* ---------- pose snapshots ---------- */
  const snap=()=>R.bones.map(b=>[b.quaternion.toArray(),b.position.toArray()]);
  const put=s=>{if(!s)return;R.bones.forEach((b,i)=>{if(s[i]){b.quaternion.fromArray(s[i][0]);b.position.fromArray(s[i][1]);}});R.o.holder.updateMatrixWorld(true);changed();};
  function poseData(o=R.o){const d={};bonesOf(o).forEach(b=>{if(b.name)d[b.name]=[...b.quaternion.toArray().map(v=>+v.toFixed(5)),...b.position.toArray().map(v=>+v.toFixed(5))];});return d;}
  function applyPose(o,d,{rest=false}={}){if(!o||!d)return;const B=bonesOf(o);
    B.forEach(b=>{const r=b.userData.rest;if(rest&&r){b.quaternion.fromArray(r[0]);b.position.fromArray(r[1]);}const v=d[b.name];if(v){b.quaternion.fromArray(v.slice(0,4));if(v.length>=7)b.position.fromArray(v.slice(4,7));}});
    o.holder.updateMatrixWorld(true);bump();}
  function changed(){if(!R.o)return;R.o.meta=R.o.meta||{};R.o.meta.pose=poseData();bump();try{markDirty();}catch(e){}R.onChange&&R.onChange();}
  function pushUndo(){R.undo.push(snap());if(R.undo.length>80)R.undo.shift();R.redo.length=0;}
  const undo=()=>{if(!R.undo.length)return false;R.redo.push(snap());put(R.undo.pop());return true;};
  const redo=()=>{if(!R.redo.length)return false;R.undo.push(snap());put(R.redo.pop());return true;};

  /* ---------- enter / exit ---------- */
  function enter(o){
    if(!canPose(o)){toast('This object has no skeleton to pose. Add a mannequin or bring in your character.');return false;}
    exit(true);R.o=o;R.on=true;R.undo=[];R.redo=[];R.sel=null;
    o.holder.traverse(n=>{if(n.isSkinnedMesh)n.frustumCulled=false;});
    R.bones=bonesOf(o);R.bones.forEach(b=>{if(!b.userData.rest)b.userData.rest=[b.quaternion.toArray(),b.position.toArray()];});
    build();if(tc&&tc.object)tc.detach();grp.visible=true;canvas.style.cursor='default';tick();bump();
    return true;
  }
  /* Which joints get a handle. A full character rig has 160+ bones (face, tongue, fingers, toes, twist segments); showing them all buries the hands and
     the face under dots and the click lands on a knuckle. By default only the body joints a person poses with are shown; "Fingers and face" shows the rest. */
  function shown(){
    const B=R.bones,ends=B.filter(b=>typeOf(b)==='ik'),keep=new Set(),twist=new Set(),head=B.find(b=>/^(mixamorig[:_]?)?head$/i.test(b.name))||B.find(b=>/head/i.test(b.name)&&!/end|top/i.test(b.name));
    for(const e of ends){const [top,mid]=chain(e);keep.add(e);if(top)keep.add(top);if(mid)keep.add(mid);if(top&&mid){let b=e.parent;while(b&&b!==top){if(b!==mid)twist.add(b);b=b.parent;}}}
    const under=(b,set)=>{let p=b.parent;while(p&&p.isBone){if(set.has(p))return true;p=p.parent;}return false;},endSet=new Set(ends),headSet=new Set(head?[head]:[]);
    return B.filter(b=>{if(!(isBoneParent(b)||kids(b).length))return false;if(keep.has(b))return true;
      if(R.detail)return !/_end|end$|nub|pole|target/i.test(b.name);
      if(FINGER.test(b.name)||twist.has(b)||under(b,endSet)||under(b,headSet))return false;
      return !/breast|tongue|jaw|teeth|eye|lid|brow|cheek|lip|oris|levator|oculi|orbicularis|risorius|temporalis|special|metacarp|toe/i.test(b.name);});
  }
  function build(){
    grp.children.slice().forEach(c=>{grp.remove(c);if(c.isLineSegments)c.geometry.dispose();});
    R.handles=shown().map(b=>{const t=typeOf(b),m=new THREE.Mesh(geo,t==='fk'?MAT.j:t==='root'?MAT.h:MAT.e);m.renderOrder=1000;m.userData.bone=b;m.userData.t=t;grp.add(m);return m;});
    const hb=new Map(R.handles.map(h=>[h.userData.bone,h])),pairs=[];
    for(const h of R.handles){let p=h.userData.bone.parent;while(p&&p.isBone&&!hb.has(p))p=p.parent;if(p&&hb.has(p))pairs.push([h,hb.get(p)]);} /* hidden twist bones: link to the nearest shown ancestor */
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(Math.max(1,pairs.length)*6),3));
    R.lines=new THREE.LineSegments(lg,lineMat);R.lines.renderOrder=999;R.lines.userData.pairs=pairs;grp.add(R.lines);
  }
  function setDetail(v){R.detail=!!v;if(R.on){build();tick();bump();}}
  function exit(quiet){
    grp.children.slice().forEach(c=>{grp.remove(c);if(c.isLineSegments)c.geometry.dispose();});
    R.handles=[];R.lines=null;R.on=false;R.o=null;R.drag=null;R.hover=null;grp.visible=false;canvas.style.cursor='';if(!quiet)bump();
  }

  /* ---------- per-frame: keep handles on the joints, constant screen size ---------- */
  const tmp=V();
  function tick(){
    if(!R.on)return;if(!R.o||!objById(R.o.id)||!R.o.holder.visible||S.sel!==R.o.id){exit();R.onChange&&R.onChange();return;}
    const h=canvas.clientHeight||800,f=Math.tan(THREE.MathUtils.degToRad((camera.fov||50)/2))*2/h;
    for(const m of R.handles){wp(m.userData.bone,m.position);
      const px=m.userData.bone===R.sel?9:m===R.hover?9:m.userData.t==='fk'?5.5:7.5;
      m.scale.setScalar(camera.isOrthographicCamera?px*(camera.top-camera.bottom)/h/camera.zoom:camera.position.distanceTo(m.position)*f*px);
      m.material=m.userData.bone===R.sel?MAT.s:m.userData.t==='fk'?MAT.j:m.userData.t==='root'?MAT.h:MAT.e;}
    if(R.lines){const a=R.lines.geometry.attributes.position;R.lines.userData.pairs.forEach(([m,p],i)=>{a.setXYZ(i*2,m.position.x,m.position.y,m.position.z);a.setXYZ(i*2+1,p.position.x,p.position.y,p.position.z);});a.needsUpdate=true;R.lines.geometry.computeBoundingSphere();}
  }

  /* ---------- pointer ---------- */
  function setRay(e){const r=canvas.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(ndc,camera);}
  function pick(e){setRay(e);let best=null,bs=Infinity;const cl=V();
    for(const m of R.handles){const big=m.userData.t!=='fk',rad=m.scale.x*(e.pointerType==='touch'?3.2:2.2)*(big?1.35:1);ray.ray.closestPointToPoint(m.position,cl);const d=cl.distanceTo(m.position);
      if(d<rad){const sc=d/rad-(big?.6:0)+cl.distanceTo(ray.ray.origin)*.02;if(sc<bs){bs=sc;best=m;}}}return best;} /* hands, feet and hips win over a nearby joint */
  function planeHit(e,P){setRay(e);const n=V();camera.getWorldDirection(n);const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(n,P);return ray.ray.intersectPlane(pl,V());}
  canvas.addEventListener('pointerdown',e=>{
    if(!R.on||e.button>0)return;const m=pick(e);if(!m)return;
    e.stopImmediatePropagation();e.preventDefault();controls.enabled=false;canvas.setPointerCapture(e.pointerId);
    const b=m.userData.bone;R.sel=b;pushUndo();
    const P=wp(b),hit=planeHit(e,P)||P.clone();
    R.drag={b,t:e.shiftKey?'self':m.userData.t,P,off:P.clone().sub(hit),x:e.clientX,y:e.clientY,q0:b.getWorldQuaternion(Q()),pins:feet().filter(f=>f!==b).map(f=>[f,wp(f),f.getWorldQuaternion(Q())]),id:e.pointerId};
    canvas.style.cursor='grabbing';R.onChange&&R.onChange();
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(!R.on)return;
    if(!R.drag){const m=pick(e);if(m!==R.hover){R.hover=m;canvas.style.cursor=m?'grab':'default';bump();}return;}
    if(e.pointerId!==R.drag.id)return;e.stopImmediatePropagation();
    const D=R.drag,hit=planeHit(e,D.P);if(!hit)return;const T=hit.add(D.off),b=D.b;
    if(D.t==='ik'){if(!twoBone(b,T))aim(b.parent,wp(b),T);}
    else if(D.t==='root'){const loc=b.parent.worldToLocal(T.clone());b.position.copy(loc);b.updateMatrixWorld(true);
      if(R.pinFeet)D.pins.forEach(([f,p,q])=>{twoBone(f,p);f.quaternion.copy(f.parent.getWorldQuaternion(Q()).invert().multiply(q));f.updateMatrixWorld(true);});}
    else if(D.t==='self'){ // trackball turn of the joint itself, screen axes
      const cu=V().set(0,1,0).applyQuaternion(camera.quaternion),cr=V().set(1,0,0).applyQuaternion(camera.quaternion),k=.012;
      const q=Q().setFromAxisAngle(cu,(e.clientX-D.x)*k).multiply(Q().setFromAxisAngle(cr,(e.clientY-D.y)*k)).multiply(D.q0.clone());
      b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q));b.updateMatrixWorld(true);}
    else if(isBoneParent(b))aim(b.parent,wp(b),T);
    bump();
  },true);
  const up=e=>{if(!R.drag||e.pointerId!==R.drag.id)return;R.drag=null;controls.enabled=true;canvas.style.cursor='grab';changed();};
  canvas.addEventListener('pointerup',e=>{if(R.drag){up(e);e.stopImmediatePropagation();}},true);
  canvas.addEventListener('pointercancel',up,true);
  canvas.addEventListener('wheel',e=>{ // twist the picked joint with the wheel
    if(!R.on||!R.sel||!R.hover||R.hover.userData.bone!==R.sel)return;e.preventDefault();e.stopImmediatePropagation();twist(R.sel,-e.deltaY*.004);},{capture:true,passive:false});
  function twist(b,ang){const c=kids(b)[0];if(!c)return;const ax=c.position.clone().normalize();b.quaternion.multiply(Q().setFromAxisAngle(ax,ang));b.updateMatrixWorld(true);bump();clearTimeout(R._tw);R._tw=setTimeout(changed,200);}
  addEventListener('keydown',e=>{if(!R.on||(e.target&&e.target.matches&&e.target.matches('input,textarea,select,[contenteditable]')))return;const k=e.key.toLowerCase();
    if((e.metaKey||e.ctrlKey)&&k==='z'){e.preventDefault();e.stopImmediatePropagation();(e.shiftKey?redo():undo())||toast('Nothing to undo in this pose.',900);}
    else if(k==='escape'){e.stopImmediatePropagation();exit();R.onChange&&R.onChange();}
    else if(R.sel&&(k==='['||k===']')){twist(R.sel,(k===']'?1:-1)*Math.PI/24);}},true);

  /* ---------- whole-pose tools ---------- */
  const SW=[[/Left/g,'Right'],[/Right/g,'Left'],[/left/g,'right'],[/right/g,'left'],[/\.L$/,'.R'],[/\.R$/,'.L'],[/_L$/,'_R'],[/_R$/,'_L'],[/_l$/,'_r'],[/_r$/,'_l'],[/^L_/,'R_'],[/^R_/,'L_'],[/^l_/,'r_'],[/^r_/,'l_']];
  function twin(b,by){for(const [re,to] of SW){if(re.test(b.name)){re.lastIndex=0;const n=b.name.replace(re,to);if(by[n])return by[n];}re.lastIndex=0;}return b;}
  function flip(){ // mirror the whole pose left to right, works on any rig (aims each bone at its twin's mirrored direction)
    pushUndo();const h=R.o.holder,inv=h.matrixWorld.clone().invert(),by={};R.bones.forEach(b=>by[b.name]=b);
    const L=new Map(R.bones.map(b=>[b,wp(b).applyMatrix4(inv)]));const mir=v=>v.clone().setX(-v.x);
    const order=[];const walk=b=>{order.push(b);kids(b).forEach(walk);};R.bones.filter(b=>!isBoneParent(b)).forEach(walk);
    order.filter(b=>!isBoneParent(b)).forEach(b=>{const tw=twin(b,by);b.position.copy(b.parent.worldToLocal(mir(L.get(tw)).applyMatrix4(h.matrixWorld)));b.updateMatrixWorld(true);});
    for(const b of order){const c=kids(b)[0];if(!c)continue;const tw=twin(b,by),tc2=twin(c,by);
      const dir=mir(L.get(tc2).clone().sub(L.get(tw))).transformDirection(h.matrixWorld);aim(b,wp(c),wp(b).add(dir));}
    changed();}
  function reset(){pushUndo();R.bones.forEach(b=>{const r=b.userData.rest;if(r){b.quaternion.fromArray(r[0]);b.position.fromArray(r[1]);}});R.o.holder.updateMatrixWorld(true);changed();}
  function chaos(amt=.55){pushUndo();const rnd=()=>(Math.random()*2-1)*amt;
    R.bones.forEach(b=>{if(FINGER.test(b.name)||!isBoneParent(b))return;const k=/spine|chest|neck|head|clav|shoulder/i.test(b.name)?.45:1;b.quaternion.multiply(Q().setFromEuler(new THREE.Euler(rnd()*k,rnd()*k*.6,rnd()*k)));});
    R.o.holder.updateMatrixWorld(true);changed();}
  const LS='n0.poses';
  const lib=()=>{try{return JSON.parse(localStorage.getItem(LS)||'{}');}catch(e){return {};}};
  function savePose(name){const l=lib();l[name]=poseData();try{localStorage.setItem(LS,JSON.stringify(l));}catch(e){toast('Couldn’t save. Browser storage is full or blocked.');return;}toast('Pose saved as “'+name+'”.',1400);}
  function loadPose(d){pushUndo();applyPose(R.o,d,{rest:true});changed();}

  const apply=fn=>{if(!R.o)return;pushUndo();fn(R.o.root||R.o.holder);R.o.holder.updateMatrixWorld(true);changed();};
  /* any preset on any rig: the pose is set up on a hidden mannequin, then every limb of this skeleton is aimed along the same directions */
  function preset(name){if(!R.o||!MANNEQUIN_POSES[name])return false;pushUndo();const ok=retarget(THREE,R.o.holder,R.bones,name);R.o.holder.updateMatrixWorld(true);changed();return ok;}
  return Object.assign(R,{apply,enter,exit,tick,canPose,undo,redo,flip,reset,chaos,savePose,loadPose,lib,preset,setDetail,
    deleteSaved:n=>{const l=lib();delete l[n];try{localStorage.setItem(LS,JSON.stringify(l));}catch(e){}},
    poseData,applyPose,twist,bonesOf,grp});
}


function chain(end){ // find shoulder/hip (top) and elbow/knee (mid), skipping twist segments in between
  if(end.userData._ch)return end.userData._ch;const up=[];let b=end.parent;
  while(b&&b.isBone&&up.length<6&&!(up.length>=2&&STOP.test(b.name))){up.push(b);b=b.parent;}
  let ch=[null,null];if(up.length>=2){const top=up[up.length-1];let mid=null;
    for(let i=up.length-2;i>=0;i--){if(BEND.test(up[i].name)){mid=up[i];break;}}
    if(!mid)for(let i=up.length-2;i>=0;i--){if(LEG.test(up[i].name)&&!/up/i.test(up[i].name)){mid=up[i];break;}}
    if(!mid)mid=up[up.length===2?0:Math.floor((up.length-1)/2)];ch=[top,mid];}
  return end.userData._ch=ch;}
const sideOf=n=>/left/i.test(n)||/[._-]l$/i.test(n)||/^l[._-]/i.test(n)||/[a-z0-9]L$/.test(n)?'L':/right/i.test(n)||/[._-]r$/i.test(n)||/^r[._-]/i.test(n)||/[a-z0-9]R$/.test(n)?'R':'';
const depth=b=>{let d=0;while(b.parent&&b.parent.isBone){d++;b=b.parent;}return d;};
/* canonical joints of any humanoid skeleton (MakeHuman, Mixamo, Unreal, Blender rigify-ish), found by name and by limb structure */
export function rigJoints(bones){
  const J={},top=(list)=>list.sort((a,b)=>depth(a)-depth(b))[0];
  for(const s of ['L','R']){
    const h=top(bones.filter(b=>HAND.test(b.name)&&!/fore/i.test(b.name)&&!FINGER.test(b.name)&&sideOf(b.name)===s)),f=top(bones.filter(b=>FOOT.test(b.name)&&sideOf(b.name)===s));
    if(h){const [t,m]=chain(h);if(t&&m){J['upperarm.'+s]=t;J['forearm.'+s]=m;J['hand.'+s]=h;}}
    if(f){const [t,m]=chain(f);if(t&&m){J['thigh.'+s]=t;J['shin.'+s]=m;J['foot.'+s]=f;}}}
  J.hips=bones.find(b=>HIPS.test(b.name))||top(bones.filter(b=>!(b.parent&&b.parent.isBone)));
  J.head=bones.find(b=>/^(mixamorig[:_]?)?head$/i.test(b.name))||top(bones.filter(b=>/head/i.test(b.name)&&!/end|top/i.test(b.name)));
  if(J.head){let n=J.head.parent,neck=null;while(n&&n.isBone&&/neck/i.test(n.name)){neck=n;n=n.parent;}
    if(neck){J.neck=neck;const ch=neck.parent;if(ch&&ch.isBone&&ch!==J.hips){J.chest=ch;let sp=ch;while(sp.parent&&sp.parent.isBone&&sp.parent!==J.hips)sp=sp.parent;if(sp!==ch&&sp.parent===J.hips)J.spine=sp;}}}
  return J;
}
let MQ=null;
const SEGS=[['spine','chest'],['chest','neck'],['neck','head'],['head','head_end'],...['L','R'].flatMap(s=>[['upperarm.'+s,'forearm.'+s],['forearm.'+s,'hand.'+s],['hand.'+s,'hand_end.'+s],['thigh.'+s,'shin.'+s],['shin.'+s,'foot.'+s],['foot.'+s,'toe_end.'+s]])];
/* Pose `bones` (under holder) like the mannequin preset `name`: reset to rest, turn the hips, then aim every limb along the mannequin's directions (twist stays as rest). */
export function retarget(THREE,holder,bones,name){
  const p=MANNEQUIN_POSES[name];if(!p)return false;
  if(!MQ){MQ=buildMannequin(THREE);}
  mannequinPose(THREE,MQ,name);MQ.updateMatrixWorld(true);const mb={};MQ.traverse(n=>{if(n.isBone)mb[n.name]=n;});
  const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),wp=(b,t=V())=>b.getWorldPosition(t);
  bones.forEach(b=>{const r=b.userData.rest;if(r){b.quaternion.fromArray(r[0]);b.position.fromArray(r[1]);}});holder.updateMatrixWorld(true);
  const J=rigJoints(bones);if(!J['upperarm.L']&&!J['thigh.L'])return false;
  const Hq=holder.getWorldQuaternion(Q()),up=V().set(0,1,0).applyQuaternion(Hq);
  /* terminal tips (head top, hand end, toes), in each bone's own frame at rest */
  const tips={};const tipOf=(k,b)=>{let d;
    if(k==='head')d=up.clone().multiplyScalar(.2);
    else{const ks=b.children.filter(c=>c.isBone);if(ks.length){d=V();ks.forEach(c=>d.add(wp(c)));d.multiplyScalar(1/ks.length).sub(wp(b));}
      if(!d||d.lengthSq()<1e-8){const pa=b.parent&&b.parent.isBone?wp(b).sub(wp(b.parent)):up.clone().negate();d=pa.normalize().multiplyScalar(.1);}}
    return d.applyQuaternion(b.getWorldQuaternion(Q()).invert());};
  for(const k of ['head','hand.L','hand.R','foot.L','foot.R'])if(J[k])tips[k]=tipOf(k,J[k]);
  const aim=(bone,fromW,toW)=>{const P=wp(bone),a=fromW.clone().sub(P),c=toW.clone().sub(P);if(a.lengthSq()<1e-10||c.lengthSq()<1e-10)return;
    const q=Q().setFromUnitVectors(a.normalize(),c.normalize()),w=bone.getWorldQuaternion(Q()),pw=bone.parent.getWorldQuaternion(Q());bone.quaternion.copy(pw.invert().multiply(q.multiply(w)));bone.updateMatrixWorld(true);};
  /* hips: same turn as the mannequin's hips, then the height change scaled by leg length */
  if(J.hips&&mb.hips){const d=Hq.clone().multiply(mb.hips.quaternion).multiply(Hq.clone().invert()),want=d.multiply(J.hips.getWorldQuaternion(Q()));
    J.hips.quaternion.copy(J.hips.parent.getWorldQuaternion(Q()).invert().multiply(want));J.hips.updateMatrixWorld(true);
    if(p.__hipsY&&J['thigh.L']&&J['shin.L']&&J['foot.L']){const leg=wp(J['thigh.L']).distanceTo(wp(J['shin.L']))+wp(J['shin.L']).distanceTo(wp(J['foot.L']));
      const w=wp(J.hips).addScaledVector(up,p.__hipsY*leg/.85);J.hips.position.copy(J.hips.parent.worldToLocal(w));J.hips.updateMatrixWorld(true);}}
  for(const [a,b] of SEGS){const tb=J[a],ma=mb[a],mc=mb[b];if(!tb||!ma||!mc)continue;
    const dir=wp(mc).sub(wp(ma)).normalize().applyQuaternion(Hq);
    const from=J[b]?wp(J[b]):tips[a]?wp(tb).add(tips[a].clone().applyQuaternion(tb.getWorldQuaternion(Q()))):null;if(!from)continue;
    aim(tb,from,wp(tb).addScaledVector(dir,from.distanceTo(wp(tb))));}
  holder.updateMatrixWorld(true);return true;
}

/* ---------- the mannequin: an artist's wooden figure, rigid segments on real bones ---------- */
export const MANNEQUIN_POSES={
  Stand:{},
  'A-pose':{'upperarm.L':[0,0,40],'upperarm.R':[0,0,-40]},
  Walk:{'thigh.L':[-25,0,0],'shin.L':[10,0,0],'thigh.R':[18,0,0],'shin.R':[25,0,0],'foot.R':[-10,0,0],'upperarm.L':[18,0,6],'upperarm.R':[-22,0,-6],'forearm.L':[-15,0,0],'forearm.R':[-30,0,0],'spine':[4,0,0],'chest':[0,-6,0]},
  Run:{'thigh.L':[-65,0,0],'shin.L':[70,0,0],'thigh.R':[30,0,0],'shin.R':[85,0,0],'foot.R':[-20,0,0],'upperarm.L':[45,0,10],'forearm.L':[-90,0,0],'upperarm.R':[-50,0,-10],'forearm.R':[-80,0,0],'spine':[14,0,0],'chest':[6,-10,0],'head':[-12,0,0]},
  Sit:{'hips':[0,0,0],'thigh.L':[-88,0,-4],'thigh.R':[-88,0,4],'shin.L':[88,0,0],'shin.R':[88,0,0],'upperarm.L':[-20,0,8],'upperarm.R':[-20,0,-8],'forearm.L':[-55,0,0],'forearm.R':[-55,0,0],'spine':[6,0,0]},
  Wave:{'upperarm.R':[0,0,-150],'forearm.R':[0,0,-35],'hand.R':[0,0,10],'upperarm.L':[0,0,8],'head':[-4,0,8],'chest':[0,0,-4]},
  Hero:{'upperarm.L':[0,0,28],'forearm.L':[-110,30,0],'upperarm.R':[0,0,-28],'forearm.R':[-110,-30,0],'thigh.L':[0,0,10],'thigh.R':[0,0,-10],'chest':[-6,0,0],'head':[-8,0,0]},
  Think:{'upperarm.R':[-30,0,-10],'forearm.R':[-140,0,0],'hand.R':[30,0,0],'upperarm.L':[-30,0,20],'forearm.L':[-95,-40,0],'head':[14,0,-10],'neck':[6,0,0],'thigh.R':[-8,0,0],'shin.R':[10,0,0]},
  Dance:{'upperarm.L':[0,0,160],'forearm.L':[0,0,20],'upperarm.R':[-40,0,-60],'forearm.R':[-60,0,0],'hips':[0,15,8],'spine':[0,0,-8],'chest':[0,10,-6],'head':[0,0,12],'thigh.L':[-40,0,10],'shin.L':[80,0,0],'thigh.R':[0,0,-6]},
  Crouch:{'thigh.L':[-100,0,-10],'thigh.R':[-70,0,10],'shin.L':[120,0,0],'shin.R':[130,0,0],'foot.L':[-15,0,0],'foot.R':[-50,0,0],'spine':[25,0,0],'chest':[10,0,0],'head':[-25,0,0],'upperarm.L':[-50,0,10],'upperarm.R':[-40,0,-15],'forearm.L':[-40,0,0],'forearm.R':[-30,0,0],'__hipsY':-.38},
};
export function mannequinPose(THREE,root,name){
  const p=MANNEQUIN_POSES[name];if(!p)return;const by={};root.traverse(n=>{if(n.isBone)by[n.name]=n;});
  Object.values(by).forEach(b=>{const r=b.userData.rest;if(r){b.quaternion.fromArray(r[0]);b.position.fromArray(r[1]);}});
  for(const [k,e] of Object.entries(p)){if(k==='__hipsY'){by.hips.position.y+=e;continue;}const b=by[k];if(!b)continue;const D=THREE.MathUtils.degToRad;b.quaternion.setFromEuler(new THREE.Euler(D(e[0]),D(e[1]),D(e[2]),'YXZ'));}
  root.updateMatrixWorld(true);
}
export function buildMannequin(THREE,{color=0xcdb89a,joint=0x2a2724}={}){
  const root=new THREE.Group();root.name='Mannequin';
  const wood=new THREE.MeshPhysicalMaterial({color,roughness:.48,metalness:0,clearcoat:.35,clearcoatRoughness:.5,sheen:.2});
  const jm=new THREE.MeshStandardMaterial({color:joint,roughness:.35,metalness:.25});
  const bones={};
  const B=(name,parent,x,y,z)=>{const b=new THREE.Bone();b.name=name;b.position.set(x,y,z);(parent?bones[parent]:root).add(b);bones[name]=b;b.userData.rest=[b.quaternion.toArray(),b.position.toArray()];return b;};
  B('hips',null,0,.98,0);B('spine','hips',0,.1,0);B('chest','spine',0,.17,0);B('neck','chest',0,.25,0);B('head','neck',0,.09,0);B('head_end','head',0,.22,0);
  for(const [s,k] of [['L',1],['R',-1]]){
    B('shoulder.'+s,'chest',.05*k,.2,0);B('upperarm.'+s,'shoulder.'+s,.15*k,-.01,0);B('forearm.'+s,'upperarm.'+s,0,-.29,0);B('hand.'+s,'forearm.'+s,0,-.26,0);B('hand_end.'+s,'hand.'+s,0,-.17,0);
    B('thigh.'+s,'hips',.1*k,-.06,0);B('shin.'+s,'thigh.'+s,0,-.43,0);B('foot.'+s,'shin.'+s,0,-.42,0);B('toe_end.'+s,'foot.'+s,0,-.05,.16);
  }
  const seg=(bone,r0,r1,len,dir=new THREE.Vector3(0,-1,0),off=0)=>{ // tapered limb between two joints
    const g=new THREE.CylinderGeometry(r1,r0,len,24,1);g.translate(0,len/2,0);const m=new THREE.Mesh(g,wood);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());m.position.copy(dir.clone().normalize().multiplyScalar(off));bone.add(m);
    const cap=(r,y)=>{const s=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),wood);s.position.copy(dir.clone().normalize().multiplyScalar(y));bone.add(s);};cap(r0,off);cap(r1,off+len);return m;};
  const ball=(bone,r)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),jm);bone.add(m);return m;};
  const up=new THREE.Vector3(0,1,0);
  // torso: pelvis block, belly, ribcage as smooth lathed shells
  const lathe=(pts,bone,y,sx=1,sz=.62)=>{const g=new THREE.LatheGeometry(pts.map(([r,h])=>new THREE.Vector2(r,h)),32);const m=new THREE.Mesh(g,wood);m.scale.set(sx,1,sz);m.position.y=y;bone.add(m);return m;};
  lathe([[0,-.09],[.1,-.085],[.15,-.04],[.155,.02],[.13,.07],[0,.075]],bones.hips,0,1,.68);
  lathe([[0,-.01],[.1,0],[.12,.06],[.1,.13],[0,.14]],bones.spine,0,1,.7);
  lathe([[0,-.02],[.12,-.01],[.17,.08],[.19,.16],[.17,.22],[.08,.26],[0,.265]],bones.chest,0,1,.62);
  ball(bones.spine,.07);ball(bones.chest,.075);
  seg(bones.neck,.045,.04,.07,up);
  const hd=new THREE.Mesh(new THREE.SphereGeometry(.1,32,24),wood);hd.scale.set(.88,1.15,1);hd.position.set(0,.11,.01);bones.head.add(hd);
  const jaw=new THREE.Mesh(new THREE.SphereGeometry(.07,24,16),wood);jaw.scale.set(1,.8,1.05);jaw.position.set(0,.05,.04);bones.head.add(jaw);
  ball(bones.head,.042);
  for(const s of ['L','R']){const k=s==='L'?1:-1;
    seg(bones['shoulder.'+s],.04,.045,.14,new THREE.Vector3(k,-.05,0));
    ball(bones['upperarm.'+s],.058);seg(bones['upperarm.'+s],.055,.042,.27,undefined,.01);
    ball(bones['forearm.'+s],.044);seg(bones['forearm.'+s],.042,.032,.24,undefined,.01);
    ball(bones['hand.'+s],.034);const hand=new THREE.Mesh(new THREE.BoxGeometry(.05,.14,.09,2,4,2),wood);hand.position.set(0,-.085,.005);bones['hand.'+s].add(hand);
    const th=new THREE.Mesh(new THREE.CapsuleGeometry(.014,.05,4,8),wood);th.position.set(0,-.05,.055);th.rotation.x=.6;bones['hand.'+s].add(th);
    ball(bones['thigh.'+s],.075);seg(bones['thigh.'+s],.08,.055,.4,undefined,.015);
    ball(bones['shin.'+s],.055);seg(bones['shin.'+s],.053,.038,.39,undefined,.015);
    ball(bones['foot.'+s],.04);const ft=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.14,6,12),wood);ft.rotation.x=Math.PI/2;ft.scale.set(1.1,1,.6);ft.position.set(0,-.045,.06);bones['foot.'+s].add(ft);
  }
  root.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
  // relaxed rest stance: arms off the body, soft elbows and knees (also gives IK a bend plane)
  const D=THREE.MathUtils.degToRad,E=(n,x,y,z)=>bones[n].quaternion.setFromEuler(new THREE.Euler(D(x),D(y),D(z),'YXZ'));
  E('upperarm.L',0,0,7);E('upperarm.R',0,0,-7);E('forearm.L',-8,0,0);E('forearm.R',-8,0,0);E('shin.L',4,0,0);E('shin.R',4,0,0);E('thigh.L',-2,0,1);E('thigh.R',-2,0,-1);
  Object.values(bones).forEach(b=>b.userData.rest=[b.quaternion.toArray(),b.position.toArray()]);
  root.updateMatrixWorld(true);return root;
}
