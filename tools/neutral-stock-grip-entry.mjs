// Standalone stock-character neutral phone-grip R&D. No game, Device instance,
// live screen, camera capture, user look, input ownership or saved project.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {createHuman,DEFAULT} from '../src/human.js';
import {MZANZI_PRESETS} from '../ui/mzanzi-presets.js';
import {cloneMaterial} from '../src/matclone.js';
import {gripHand,covers,GRIP} from '../src/core/phone/grip.js';
import {compileNeutralStudy,NEUTRAL_STUDY_SCHEMA} from '../src/neutral-study.js';
import {createNativeGripStudy} from './neutral-native-grip-study.mjs';
import {ordinaryPhonePoseGrid,articulatedOrdinaryPhonePoseGrid,measuredMarkerLengthChange} from './neutral-hand-pose-study.mjs';

const V=(...x)=>new THREE.Vector3(...x),round=x=>Math.round(x*1e8)/1e8;
const BW=.074,BH=.156,BD=.0085,screenZ=.0013; // existing Device handset dimensions, static study only
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,800);renderer.setPixelRatio(1);document.body.appendChild(renderer.domElement);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(room,.04);room.dispose();pmrem.dispose();
function studio(){const s=new THREE.Scene();s.background=new THREE.Color('#29343a');s.environment=environment.texture;s.environmentIntensity=.65;s.add(new THREE.HemisphereLight(0xf6f4e9,0x53626c,.7));for(const [color,intensity,xyz] of [[0xfff1d9,1.0,[-2,3,3]],[0xd2e8ff,.6,[3,1,-2]]]){const l=new THREE.DirectionalLight(color,intensity);l.position.fromArray(xyz);s.add(l);}return s;}
const stockScene=studio(),gripScene=studio(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,10);
let ctx=null,report=null;
function digest(root){
  let h=2166136261;const add=a=>{for(const v of a)h=Math.imul(h^v,16777619)>>>0;};const text=s=>add(new TextEncoder().encode(s));
  root.traverse(o=>{
    text(JSON.stringify([o.name,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.visible]));
    if(o.isMesh){const g=o.geometry;text(JSON.stringify(g.groups));for(const a of Object.values(g.attributes))add(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength));if(g.index)add(new Uint8Array(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));
      if(o.isSkinnedMesh)for(const b of o.skeleton.boneInverses)text(JSON.stringify(b.toArray()));
      for(const m of [].concat(o.material))text(JSON.stringify([m.name,m.color?.toArray(),m.roughness,m.metalness,m.visible,!!m.map,!!m.skinU,!!m.cloth]));
    }
  });return h.toString(16).padStart(8,'0');
}
function fullClone(root){
  const c=cloneRig(root),done=new Set();
  c.traverse(o=>{
    if(o.isSkinnedMesh&&!done.has(o.skeleton)){done.add(o.skeleton);o.skeleton.boneInverses=o.skeleton.boneInverses.map(x=>x.clone());}
    if(o.isMesh){o.geometry=o.geometry.clone();o.material=Array.isArray(o.material)?o.material.map(m=>cloneMaterial(THREE,m)):cloneMaterial(THREE,o.material);o.frustumCulled=false;
      for(const m of [].concat(o.material)){if(m.skinU)m.skinU.uHero.value=.62;if(m.cloth)m.cloth.clHero.value=.6;}
    }
  });c.updateMatrixWorld(true);return c;
}
function sourceStats(root){
  const parts=[];root.traverse(o=>{if(o.isMesh&&o.visible){const mats=[].concat(o.material);parts.push({name:o.name,kind:o.userData.kind||null,skinned:!!o.isSkinnedMesh,triangles:(o.geometry.index?.count||o.geometry.attributes.position?.count||0)/3,mapped:mats.some(m=>!!m.map),loaded:mats.every(m=>!m.map||!!m.map.image?.width),skinShader:mats.some(m=>!!m.skinU),clothShader:mats.some(m=>!!m.cloth)});}});
  return parts;
}
async function waitTextures(root,ms=12000){
  const t=performance.now();while(performance.now()-t<ms){if(sourceStats(root).every(p=>p.loaded))return true;await new Promise(r=>setTimeout(r,60));}return false;
}
function phoneArt(){
  // Same static shell envelope as Device, no live OS or recording. Decorative
  // offline screen artwork is intentionally not the game's phone UI.
  const rr=(w,h,r)=>{const s=new THREE.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return s;};
  const root=new THREE.Group(),body=new THREE.Mesh(new THREE.ExtrudeGeometry(rr(BW,BH,.011),{depth:BD,bevelEnabled:true,bevelSize:.0012,bevelThickness:.0012,bevelSegments:2,curveSegments:6}),new THREE.MeshStandardMaterial({color:0x2b2d31,roughness:.32,metalness:.85}));body.position.z=-BD;body.name='static-phone-case';root.add(body);
  const cv=document.createElement('canvas');cv.width=360;cv.height=720;const g=cv.getContext('2d');g.fillStyle='#1c343b';g.fillRect(0,0,360,720);g.fillStyle='#b4c5ad';g.font='600 32px sans-serif';g.fillText('12:00',23,64);g.fillStyle='#6e9e97';g.fillRect(24,104,312,180);g.fillStyle='#e6e8d9';g.font='600 25px sans-serif';g.fillText('STUDY',26,336);g.font='18px sans-serif';g.fillText('Offline visual fixture',26,369);for(let i=0;i<3;i++){g.fillStyle=['#42636a','#557279','#68878a'][i];g.fillRect(26,398+i*52,305-i*36,27);}g.fillStyle='#a7b7b1';g.fillRect(124,679,112,8);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;
  const s=new THREE.Mesh(new THREE.PlaneGeometry(BW-.006,BH-.01),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));s.position.z=screenZ;s.name='static-screen-art';root.add(s);
  const bump=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.003,18),new THREE.MeshStandardMaterial({color:0x0c0d0e,roughness:.2,metalness:.6}));bump.rotation.x=Math.PI/2;bump.position.set(-BW*.25,BH*.38,-BD-.0022);bump.name='decorative-case-bump';root.add(bump);
  return root;
}
function wristBasis(model){
  const body=model.getObjectByName('Body'),s=body.skeleton,rest=new Map(s.bones.map((b,i)=>[b.name,V().setFromMatrixPosition(s.boneInverses[i].clone().invert())]));
  const W=rest.get('wrist.R'),K=rest.get('finger3-1.R'),f=K.clone().sub(W),native=f.length(),scale=.092/native;f.normalize();
  const a=rest.get('finger2-1.R').clone().sub(rest.get('finger5-1.R'));a.addScaledVector(f,-a.dot(f)).normalize();const n=V().crossVectors(a,f);
  const F=V(...GRIP.aim).normalize(),N=V(...GRIP.palm).normalize();N.addScaledVector(F,-N.dot(F)).normalize();const A=V().crossVectors(F,N);
  const R=new THREE.Matrix4().makeBasis(A,F,N).multiply(new THREE.Matrix4().makeBasis(a,f,n).transpose());
  const place=new THREE.Matrix4().makeTranslation(...GRIP.knuckle).multiply(new THREE.Matrix4().makeScale(scale,scale,scale)).multiply(R).multiply(new THREE.Matrix4().makeTranslation(-K.x,-K.y,-K.z));
  return {nativeWristToKnuckle_m:round(native),normalizationScale:round(scale),normalizedWrist_m:W.clone().applyMatrix4(place).toArray().map(round),transformedKnuckle_m:K.clone().applyMatrix4(place).toArray().map(round)};
}
function roundedInside(x,y,w,h,r){const ax=Math.abs(x),ay=Math.abs(y);if(ax>w/2||ay>h/2)return false;return Math.hypot(Math.max(0,ax-(w/2-r)),Math.max(0,ay-(h/2-r)))<=r;}
function probeGrip(grip,offset=[0,0,0],includeSkinDisplacement=false){
  const parts=[],skinBack=[];let maxFront=0,frontTotal=0,insideTotal=0,maxCaseDepth=0,backSupportTotal=0,sideSupportTotal=0,displacedVertices=0,maxDisplacement=0;
  const edge=(x,y)=>{const r=.011,dx=Math.abs(x)-(BW/2-r),dy=Math.abs(y)-(BH/2-r);return Math.hypot(Math.max(0,dx),Math.max(0,dy))+Math.min(Math.max(dx,dy),0)-r;};
  grip.traverse(o=>{if(!o.isMesh)return;const attrs=o.geometry.attributes,p=attrs.position,kind=o.name==='grip.Body'?'skin':'garment',mats=[].concat(o.material),skinDisplacement=includeSkinDisplacement&&mats.some(m=>m.skinU);let front=0,inside=0,near=Infinity,caseDepth=0,backSupport=0,sideSupport=0;const labels=o.userData.studyDigitLabels,segments=o.userData.studySegmentLabels,digits=labels?Array.from({length:6},(_,i)=>({digit:i,vertices:0,front:0,inside:0,rearNear:0,sideNear:0,rearNearBySegment:[0,0,0,0],sideNearBySegment:[0,0,0,0]})):null;
    for(let i=0;i<p.count;i++){const digit=digits?.[labels[i]];if(digit)digit.vertices++;
      const d=skinDisplacement?((attrs.clothUnder?.getX(i)||0)+(attrs.skTuck?.getX(i)||0)):0;
      // Mirrors the existing skin VS begin-vertex displacement in this
      // baked static mesh. Fragment normal perturbation changes lighting,
      // not geometry. Report both raw and shader-position approximations.
      const dx=d?attrs.normal.getX(i)*d:0,dy=d?attrs.normal.getY(i)*d:0,dz=d?attrs.normal.getZ(i)*d:0;
      if(d){displacedVertices++;maxDisplacement=Math.max(maxDisplacement,Math.hypot(dx,dy,dz));}
      const x=p.getX(i)-offset[0]-dx,y=p.getY(i)-offset[1]-dy,z=p.getZ(i)-offset[2]-dz;
      if(Math.abs(x)<(BW-.006)/2&&Math.abs(y)<(BH-.01)/2&&z>screenZ+.0002){front++;if(digit)digit.front++;maxFront=Math.max(maxFront,z-screenZ);}
      if(roundedInside(x,y,BW-.0008,BH-.0008,.011)&&z> -BD+.0004&&z<-.0004){inside++;if(digit)digit.inside++;caseDepth=Math.max(caseDepth,Math.min(-edge(x,y),-z,z+BD));}
      if(kind==='skin'&&roundedInside(x,y,BW,BH,.011)&&z<=-BD&&z>=-BD-.0015){backSupport++;if(digit){digit.rearNear++;digit.rearNearBySegment[segments?.[i]||0]++;}}
      if(kind==='skin'&&edge(x,y)>=0&&edge(x,y)<=.0015&&z>=-BD-.0015&&z<=.0015){sideSupport++;if(digit){digit.sideNear++;digit.sideNearBySegment[segments?.[i]||0]++;}}
      if(roundedInside(x,y,BW,BH,.011)&&z<=-BD)near=Math.min(near,-BD-z);
    }
    if(kind==='skin'&&Number.isFinite(near))skinBack.push(near);
    frontTotal+=front;insideTotal+=inside;maxCaseDepth=Math.max(maxCaseDepth,caseDepth);backSupportTotal+=backSupport;sideSupportTotal+=sideSupport;parts.push({name:o.name,kind,vertices:p.count,triangles:o.geometry.index.count/3,groups:o.geometry.groups.length,uv:!!o.geometry.attributes.uv,skinZone:!!o.geometry.attributes.skinZone,mapped:mats.some(m=>!!m.map),mapLoaded:mats.every(m=>!m.map||!!m.map.image?.width),skinShader:mats.some(m=>!!m.skinU),clothShader:mats.some(m=>!!m.cloth),displayFrontVertices:front,strictCaseInteriorVertices:inside,maximumStrictCaseDepth_m:round(caseDepth),nearRearSupportVertices:backSupport,nearSideSupportVertices:sideSupport,...(digits?{digitLabels:digits}:{}),nearestBackPlaneVertexGap_m:Number.isFinite(near)?round(near):null});
  });
  return {offset_m:offset,...(includeSkinDisplacement?{geometryBasis:"raw position minus native skin vertex-shader tuck/cloth offsets",displacedVertices,maximumVertexDisplacement_m:round(maxDisplacement)}:{}),parts,frontTotal,caseInteriorTotal:insideTotal,maxStrictCaseDepth_m:round(maxCaseDepth),nearRearSupportVertices:backSupportTotal,nearSideSupportVertices:sideSupportTotal,maximumScreenFrontDepth_m:round(maxFront),existingCovers_m:!includeSkinDisplacement&&offset.every(x=>x===0)?round(covers(grip,(BW-.006)/2,(BH-.01)/2)):null,nearestSkinBackPlaneVertexGap_m:skinBack.length?round(Math.min(...skinBack)):null};
}
// Reversible phone shell placement only; native hand shape remains untouched.
function placementStudy(grip,baseline,includeSkinDisplacement=false){
  const candidates=[];
  for(let i=1;i<=24;i++){
    const p=probeGrip(grip,[0,0,i*.00025],includeSkinDisplacement);
    candidates.push({offset_m:p.offset_m,caseInteriorTotal:p.caseInteriorTotal,maxStrictCaseDepth_m:p.maxStrictCaseDepth_m,frontTotal:p.frontTotal,nearRearSupportVertices:p.nearRearSupportVertices,nearSideSupportVertices:p.nearSideSupportVertices,nearestSkinBackPlaneVertexGap_m:p.nearestSkinBackPlaneVertexGap_m});
  }
  // Must still have rear and side points near the shell, stay screen-clear,
  // and reduce strict interior counts. Do NOT claim exact collision/force solve.
  const eligible=candidates.filter(p=>p.frontTotal===0&&p.caseInteriorTotal<baseline.caseInteriorTotal&&p.nearRearSupportVertices>=3&&p.nearSideSupportVertices>=3&&p.nearestSkinBackPlaneVertexGap_m!==null&&p.nearestSkinBackPlaneVertexGap_m<.0003);
  eligible.sort((a,b)=>a.caseInteriorTotal-b.caseInteriorTotal||b.nearRearSupportVertices-a.nearRearSupportVertices||a.offset_m[2]-b.offset_m[2]);
  const selected=eligible[0]||null;
  return {criterion:'Small forward shell translation; no hand deformation; zero display-front vertices plus 3 near-rear and near-side skin vertices within 1.5mm, closest outside rear below 0.3mm; minimum strict shell interior vertices, then rear-near count, then smallest transfer.',candidates,chosen:selected?probeGrip(grip,selected.offset_m,includeSkinDisplacement):null};
}
// Secondary bounded ordinary-phone art fit experiment. It moves only the
// rigid shell around an unchanged native hand; never alters the gameplay grip.
function boundedOffsetStudy(grip,baseline){
  let evaluated=0,eligibleCount=0,best=null;
  const ranges={x_mm:[-4,-2,0,2,4],y_mm:[-4,-2,0,2,4],z_mm:Array.from({length:17},(_,i)=>i*.5),maxDistance_mm:9};
  const mag=p=>Math.hypot(...p.offset_m),better=(a,b)=>a.caseInteriorTotal-b.caseInteriorTotal||a.maxStrictCaseDepth_m-b.maxStrictCaseDepth_m||b.nearRearSupportVertices-a.nearRearSupportVertices||mag(a)-mag(b);
  for(const x of ranges.x_mm)for(const y of ranges.y_mm)for(const z of ranges.z_mm){
    if(Math.hypot(x,y,z)>ranges.maxDistance_mm)continue;
    const p=probeGrip(grip,[x*.001,y*.001,z*.001],true);evaluated++;
    if(p.frontTotal!==0||p.caseInteriorTotal>=baseline.caseInteriorTotal||p.nearRearSupportVertices<3||p.nearSideSupportVertices<3||p.nearestSkinBackPlaneVertexGap_m===null||p.nearestSkinBackPlaneVertexGap_m>=.0003)continue;
    eligibleCount++;if(!best||better(p,best)<0)best=p;
  }
  return {ranges,evaluated,eligibleCount,criterion:'Same skin/sleeve, rigid handset translation only. Zero front vertices, fewer strict interior vertices, at least 3 near exterior rear and side, closest rear <0.3mm; rank by interior count/depth/rear support/smallest distance.',chosen:best};
}
// Measure occupation from source weights: the label is the largest sum of
// native skin weights per anatomical digit, not a separate segmentation map.
function supportProof(p){
  const d=p.parts.find(x=>x.kind==='skin')?.digitLabels||[];
  return {thumbSideNear:d[1]?.sideNear||0,thumbRearNear:d[1]?.rearNear||0,indexRearNear:d[2]?.rearNear||0,indexSideNear:d[2]?.sideNear||0,indexMidDistalRearNear:(d[2]?.rearNearBySegment[2]||0)+(d[2]?.rearNearBySegment[3]||0),thumbMidDistalSideNear:(d[1]?.sideNearBySegment[2]||0)+(d[1]?.sideNearBySegment[3]||0),digitsNear:d.filter(x=>x.digit&&x.rearNear+x.sideNear>0).map(x=>x.digit)};
}
function disposeGrip(g){g.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [].concat(o.material))m.dispose();}});}
function studyOrdinaryPose(stock,native){
  const rootGrid=ordinaryPhonePoseGrid(),articulatedGrid=articulatedOrdinaryPhonePoseGrid(),grid=[...rootGrid,...articulatedGrid],scenarios=[{key:'origin',offset:[0,0,0],reference:native.report.shaderPositionProxy}];
  if(native.report.boundedOffset.chosen)scenarios.push({key:'bounded',offset:native.report.boundedOffset.chosen.offset_m,reference:native.report.boundedOffset.chosen});
  for(const s of scenarios){s.eligible=0;s.best=null;}
  const candidateBetter=(a,b)=>a.measure.caseInteriorTotal-b.measure.caseInteriorTotal||a.measure.maxStrictCaseDepth_m-b.measure.maxStrictCaseDepth_m||a.authoring.maxDirectionChange_deg-b.authoring.maxDirectionChange_deg||b.support.indexRearNear-a.support.indexRearNear;
  let maximumMarkerDifference=0,checked=0,rejectedMarker=0;
  for(const authored of grid){
    const candidate=createNativeGripStudy(stock,authored.pose);
    try{
      const marker=measuredMarkerLengthChange(native.group.userData.joints,candidate.group.userData.joints);
      maximumMarkerDifference=Math.max(maximumMarkerDifference,marker.maximumAbsoluteDifference_m);checked++;
      if(marker.compared!==15||marker.maximumAbsoluteDifference_m>.00035){rejectedMarker++;continue;}
      for(const s of scenarios){
        const measure=probeGrip(candidate.group,s.offset,true),support=supportProof(measure);
        // Independent support sites: screen clear, index near rear of phone,
        // thumb near side, and an actual outside rear point. Don't simply
        // separate the hand from the case to achieve a deceptive zero.
        if(measure.frontTotal!==0||measure.caseInteriorTotal>=s.reference.caseInteriorTotal||support.indexRearNear<3||support.thumbSideNear<3||support.indexMidDistalRearNear<1||support.thumbMidDistalSideNear<1||measure.nearestSkinBackPlaneVertexGap_m===null||measure.nearestSkinBackPlaneVertexGap_m>=.0003)continue;
        s.eligible++;
        const r={authoring:authored.authoring,pose:authored.pose,measure,support,marker};
        if(!s.best||candidateBetter(r,s.best)<0)s.best=r;
      }
    }finally{disposeGrip(candidate.group);}
  }
  const groups={},reports={};
  for(const s of scenarios){
    const found=s.best;
    if(found){
      const n=createNativeGripStudy(stock,found.pose),again=probeGrip(n.group,s.offset,true);
      if(JSON.stringify(again)!==JSON.stringify(found.measure))throw Error('Ordinary pose candidate replay differs.');
      groups[s.key]=n.group;
      n.group.visible=false;
    }
    reports[s.key]={offset_m:s.offset,reference:s.reference,referenceSupport:supportProof(s.reference),eligible:s.eligible,chosen:found};
  }
  return {groups,report:{candidates:checked,rootCandidates:rootGrid.length,articulatedCandidates:articulatedGrid.length,rejectedMarker,maximumMarkerDifference_m:maximumMarkerDifference,criterion:'Fixed shell placement; zero display-front skin vertices, fewer inside strict slab than matching native pose, at least 3 index near exterior rear and 3 thumb near exterior side (at least 1 middle/distal point at each site), nearest outside rear below 0.3mm, 15 rounded marker segment lengths within 0.35mm; rank by fewer interior vertices, less depth, smaller angle, rear support.',scenarios:reports}};
}
function view(s,p,span,az,el){const t=V(...p),d=V(Math.sin(az),Math.sin(el),Math.cos(az));d.normalize();camera.position.copy(t).addScaledVector(d,3);camera.lookAt(t);camera.left=-span*960/800/2;camera.right=span*960/800/2;camera.top=span/2;camera.bottom=-span/2;camera.updateProjectionMatrix();renderer.render(s,camera);return {triangles:renderer.info.render.triangles,calls:renderer.info.render.calls};}
async function prepare(name,options={}){
  if(!Object.hasOwn(MZANZI_PRESETS,name))throw Error('Only stock Sienna and Jules.');
  const initial={...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS[name])};
  const H=await createHuman({THREE,base:'/assets/human/',initial,onTex:()=>{}});H.setTier(options.native?'High':'Low'); // explicit native material comparison uses High skin tier
  const hair=H.groom();if(hair)await hair.update(true).catch(()=>{});
  await waitTextures(H.root);await H.skinLayers?.bake().catch(()=>{});await waitTextures(H.root);
  // Do not photograph a missing outfit. Keep actual stock defaults and report
  // native wardrobe migration and rig validation, never substitute a costume.
  const attire={top:H.S.top?.style,bottom:H.S.bottom?.style,outer:H.S.outer?.style,shoes:H.S.shoes?.style},parts=sourceStats(H.root);
  for(const slot of ['top','bottom','outer','shoes'])if(attire[slot]&&attire[slot]!=='none'&&!H.slotMesh(slot))throw Error('Stock '+name+' missing '+slot+' '+attire[slot]);
  if(!parts.every(x=>x.loaded))throw Error('Stock '+name+' has unloaded visible textures.');
  const validation=H.validate(),start=digest(H.root),plain=cloneRig(H.root),plainBody=plain.getObjectByName('Body'),plainMat=H.body.material.clone(),cloneDiagnostics={
    plainSkeletonInverseArrayShared:plainBody.skeleton.boneInverses===H.body.skeleton.boneInverses,
    plainSkeletonInverseMatricesShared:plainBody.skeleton.boneInverses[0]===H.body.skeleton.boneInverses[0],
    plainMaterialSharesSource:plainBody.material===H.body.material,
    originalSkinShader:!!H.body.material.skinU,simpleMaterialCloneHasSkinShader:!!plainMat.skinU
  };plainMat.dispose();
  const stock=fullClone(H.root),cloneStart=digest(stock),grip=gripHand(stock,'R');
  if(!grip)throw Error('Existing grip extractor could not map '+name+'.');
  const gripProof=probeGrip(grip),wrist=wristBasis(stock);
  if(!gripProof.parts.some(p=>p.kind==='skin'))throw Error('No actual skin triangles retained.');
  if(!gripProof.parts.some(p=>p.kind==='garment'))throw Error('No actual sleeve triangles retained.');
  const placement=placementStudy(grip,gripProof),group=new THREE.Group(),phone=phoneArt();group.add(phone,grip);gripScene.add(group);stockScene.add(stock);
  let native=null;if(options.native){
    const n=createNativeGripStudy(stock);n.group.visible=false;group.add(n.group);
    const nativeProxy=probeGrip(n.group),shaderProxy=probeGrip(n.group,[0,0,0],true);native={group:n.group,report:{...n.report,proxy:nativeProxy,shaderPositionProxy:shaderProxy,placement:placementStudy(n.group,shaderProxy,true),boundedOffset:boundedOffsetStudy(n.group,shaderProxy)}};
  }
  const poseStudy=options.poseStudy?studyOrdinaryPose(stock,native):null;if(poseStudy)for(const g of Object.values(poseStudy.groups))group.add(g);
  const schema={schema:NEUTRAL_STUDY_SCHEMA,rigId:'stock-'+name.toLowerCase(),prop:{kind:'phone',id:'stock-grip-'+name.toLowerCase(),anchors:[{id:'grip.right',position_m:GRIP.knuckle,quaternion:[0,0,0,1]},{id:'surface.screen',position_m:[0,0,screenZ],quaternion:[0,0,0,1]}]},contacts:[],keys:[0,350,700,1100,1500,1800].map((t,i)=>{
    const p=[[.07,-.20,0],[.035,-.085,0],[0,.015,0],[0,.015,0],[.035,-.085,0],[.07,-.20,0]][i],q=new THREE.Quaternion().setFromEuler(new THREE.Euler([-.25,-.10,0,0,-.10,-.25][i],0,[.07,.03,0,0,.03,.07][i]));
    return {time_ms:t,prop:{position_m:p,quaternion:q.toArray()},pose:{}};
  })};
  const clip=compileNeutralStudy(schema),times=[0,350,700,1100,1500,1800],samples=times.map(t=>clip.sample(t));
  if(JSON.stringify(samples)!==JSON.stringify(times.slice().reverse().map(t=>clip.sample(t)).reverse()))throw Error('Reverse replay mismatch');
  report={name,stockTier:options.native?'High (native shader comparison)':'Low (native geometry and textures)',ageYears:round(H.meta.ageYears()),stature_m:round(H.measure.stature),bones:H.bones.length,attire,validation,sourceParts:parts,stockCloneParts:sourceStats(stock),grip:gripProof,placement,cloneDiagnostics,wrist,...(native?{native:native.report}:{}),...(poseStudy?{ordinaryPose:poseStudy.report}:{}),knuckleMarkerActual_m:grip.userData.joints[3][0],knuckleTarget_m:GRIP.knuckle,sourceUnchanged:start===digest(H.root),cloneUnchanged:cloneStart===digest(stock),realRigCloneInverseBindArraysIndependent:stock.getObjectByName('Body').skeleton.boneInverses!==H.body.skeleton.boneInverses,sourceDigest:start,rigidNeutralMotion:true,absoluteClipReplay:true};
  ctx={H,stock,grip,group,phone,clip,start,cloneStart,placement,native,poseStudy};
  return report;
}
function render(kind,time=700){
  if(!ctx)throw Error('Prepare stock fixture first.');
  let r;if(kind==='stock')r=view(stockScene,[0,ctx.H.measure.stature*.51,0],ctx.H.measure.stature*1.2,.40,.04);
  else{
    const poseKey=kind.startsWith('pose-origin-')?'origin':kind.startsWith('pose-bounded-')?'bounded':null;if(poseKey)kind=kind.slice(('pose-'+poseKey+'-').length);
    const native=kind.startsWith('native-');if(native)kind=kind.slice('native-'.length);
    const adjusted=kind.startsWith('adjusted-');if(adjusted)kind=kind.slice('adjusted-'.length);const bounded=kind.startsWith('bounded-');if(bounded)kind=kind.slice('bounded-'.length);
    if(native&&!ctx.native)throw Error('Native comparison not prepared.');
    ctx.grip.visible=!native&&!poseKey;if(ctx.native)ctx.native.group.visible=native&&!poseKey;
    if(ctx.poseStudy)for(const [k,g] of Object.entries(ctx.poseStudy.groups))g.visible=poseKey===k;
    const placement=native?ctx.native.report.placement:ctx.placement;
    if(native&&adjusted&&!placement.chosen)throw Error('No eligible native-scale placement found.');
    const fit=bounded&&native?ctx.native.report.boundedOffset.chosen:null;if(bounded&&!fit)throw Error('No eligible bounded native-scale shell placement found.');
    const poseFit=poseKey?ctx.poseStudy?.report.scenarios[poseKey]:null;if(poseKey&&!poseFit?.chosen)throw Error('No qualifying ordinary pose candidate.');
    ctx.phone.position.fromArray(poseFit?poseFit.offset_m:fit?fit.offset_m:adjusted&&placement.chosen?placement.chosen.offset_m:[0,0,0]);
    if(kind==='motion'){const s=ctx.clip.sample(time);ctx.group.position.fromArray(s.prop.position_m);ctx.group.quaternion.fromArray(s.prop.quaternion);r=view(gripScene,[0,-.13,0],.48,.32,.15);}
    else {ctx.group.position.set(0,0,0);ctx.group.quaternion.identity();const a={front:[0,.01],hero:[.60,.12],right:[Math.PI/2,.03],back:[Math.PI-.35,.08],macro:[Math.PI-.35,.08]}[kind];if(!a)throw Error('Unknown neutral study view.');r=view(gripScene,kind==='macro'?[.01,-.04,-.012]:[0,-.085,0],kind==='macro'?.14:(ctx.native? .40:.34),a[0],a[1]);}
  }
  return {...r,sourceUnchanged:ctx.start===digest(ctx.H.root),cloneUnchanged:ctx.cloneStart===digest(ctx.stock)};
}
window.__stockNeutral={prepare,render};
