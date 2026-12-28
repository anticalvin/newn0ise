// Study-local neutral handset grip adapter. Do not import into gameplay;
// uses existing static grip pose, restores source metric scale/material
// contract without altering source rig, grip constants or Device.
import * as THREE from 'three';
import {gripHand,GRIP} from '../src/core/phone/grip.js';
import {cloneMaterial} from '../src/matclone.js';

const NOMINAL=.092;
const peer=(a,b)=>Math.abs(a-b)<1e-6;
const insist=(v,msg)=>{if(!v)throw Error('Native grip study: '+msg);};
const skinFields=['faceCoord','faceBase','beardMask','skinZone','skCav','clothUnder','skTuck'];
const clothFields=['clEdge','clRest'];
const armBone=n=>/^(lowerarm|wrist|metacarpal|finger)/.test(n);
const boneName=n=>n.replace(/\.?([LR])$/,'.$1');
const tail='.R';

// Reconstruct the exact existing pose extractor's cut-to-source map.
// Remapping is verified against actual output indices and existing UVs;
// abort rather than guessing if the source implementation changes.
export function cutMapForNativeStudy(mesh,cut){
  const G=mesh.geometry,P=G.attributes.position,SI=G.attributes.skinIndex,SW=G.attributes.skinWeight;
  insist(P&&SI&&SW&&mesh.skeleton,'missing source skin attributes');
  const mine=mesh.skeleton.bones.map(b=>boneName(b.name)).map(n=>n.endsWith(tail)&&armBone(n));
  const retained=new Uint8Array(P.count);
  for(let i=0;i<P.count;i++){let w=0;for(let k=0;k<4;k++)if(mine[SI.getComponent(i,k)])w+=SW.getComponent(i,k);retained[i]=+(w>.5);}
  const idx=G.index,count=idx?idx.count:P.count,at=i=>idx?idx.getX(i):i,groups=G.groups.length?G.groups:[{start:0,count,materialIndex:0}],map=new Map(),sourceIndices=[],indices=[],ranges=[];
  function add(i){if(!map.has(i)){map.set(i,sourceIndices.length);sourceIndices.push(i);}return map.get(i);}
  for(const r of groups){const start=indices.length;for(let i=r.start;i<Math.min(count,r.start+r.count);i+=3){const a=at(i),b=at(i+1),c=at(i+2);if(retained[a]&&retained[b]&&retained[c])indices.push(add(a),add(b),add(c));}
    if(indices.length>start)ranges.push({start,count:indices.length-start,materialIndex:r.materialIndex||0});}
  insist(indices.length===cut.index?.count&&sourceIndices.length===cut.attributes.position.count,'source cut counts changed');
  insist(indices.every((v,i)=>v===cut.index.getX(i)),'source cut index order changed');
  if(G.attributes.uv){const u=G.attributes.uv,c=cut.attributes.uv;insist(c&&sourceIndices.every((v,i)=>peer(u.getX(v),c.getX(i))&&peer(u.getY(v),c.getY(i))),'source UV correspondence changed');}
  return {sourceIndices,indices,ranges};
}
const raw=(a,i,k)=>a.isInterleavedBufferAttribute?a.data.array[i*a.data.stride+a.offset+k]:a.array[i*a.itemSize+k];
function remapAttribute(a,sourceIndices){
  const old=a.isInterleavedBufferAttribute?a.data.array:a.array,arr=new old.constructor(sourceIndices.length*a.itemSize);
  for(let i=0;i<sourceIndices.length;i++)for(let k=0;k<a.itemSize;k++)arr[i*a.itemSize+k]=raw(a,sourceIndices[i],k);
  return new THREE.BufferAttribute(arr,a.itemSize,a.normalized);
}
const attrEqual=(a,b,map)=>a.itemSize===b.itemSize&&a.normalized===b.normalized&&b.count===map.length&&map.every((v,i)=>Array.from({length:a.itemSize},(_,k)=>raw(a,v,k)===raw(b,i,k)).every(Boolean));

function stockHandLength(model){
  const body=model.getObjectByName('Body');insist(body?.isSkinnedMesh,'native stock Body missing');
  const s=body.skeleton,rest=name=>{const i=s.bones.findIndex(b=>boneName(b.name)===name);insist(i>=0,'missing '+name);return new THREE.Vector3().setFromMatrixPosition(s.boneInverses[i].clone().invert());};
  return rest('wrist.R').distanceTo(rest('finger3-1.R'));
}
function ownedWithRestCoordinates(source){
  const m=cloneMaterial(THREE,source);
  if(m.skinU){
    const before=m.onBeforeCompile,key=m.customProgramCacheKey.bind(m);
    m.onBeforeCompile=function(shader,renderer){before.call(m,shader,renderer);
      // Skin detail uses original fitted metric position and normal for
      // its rest-space 3D pore/dye samples. The baked pose should not slide
      // those patterns. Actual display geometry and view normal remain posed.
      const marker='vSP=position;vSN=normal;';
      insist(shader.vertexShader.includes(marker),'native skin shader source changed');
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 studyRestPosition;attribute vec3 studyRestNormal;').replace(marker,'vSP=studyRestPosition;vSN=studyRestNormal;');
    };
    m.customProgramCacheKey=()=>key()+'-neutral-rest-1';
  }
  return m;
}

/** Native-size visual study of a single ordinary handset grip. Restorable
 * material/attribute/group mapping is proved without mutating mesh sources. */
export function createNativeGripStudy(model,pose=GRIP){
  const nativeLength=stockHandLength(model),factor=nativeLength/NOMINAL,pivot=new THREE.Vector3(...pose.knuckle);
  insist(Number.isFinite(factor)&&factor>.5&&factor<1.7,'unexpected stock rig dimensions');
  const g=gripHand(model,'R',pose);insist(g,'existing phone grip extraction failed');
  const parts=[];
  for(const o of g.children){
    const name=o.name.slice('grip.'.length),matches=[];model.traverse(m=>{if(m.isSkinnedMesh&&m.name===name)matches.push(m);});insist(matches.length===1,'ambiguous source mesh '+name);
    const source=matches[0],old=o.geometry,src=source.geometry,original=old.attributes.position.array.slice(),map=cutMapForNativeStudy(source,old),mats=[].concat(source.material),returned=[];
    const copyFields=new Set();
    if(mats.some(m=>m.skinU)){for(const a of skinFields)copyFields.add(a);}
    if(mats.some(m=>m.cloth)){for(const a of clothFields)copyFields.add(a);}
    for(const a of ['color','uv1','uv2','uv3'])if(src.attributes[a])copyFields.add(a);
    // Existing cut already provides exact base UV and transformed normals.
    for(const a of copyFields){
      const originalAttr=src.attributes[a];
      // The live cloth layer may not exist in an ordinary stock preview.
      // Its absent scalar is logically zero; cloth's own GLSL intentionally
      // falls back to fitted geometry.position when no clRest is supplied.
      const fallback=!originalAttr&&['clothUnder','clEdge'].includes(a)?'zero':!originalAttr&&a==='clRest'?'position':null;
      insist(originalAttr||fallback,'shader attribute not available: '+name+'.'+a);
      if(fallback==='zero'){
        old.setAttribute(a,new THREE.Float32BufferAttribute(new Float32Array(map.sourceIndices.length),1));
        returned.push({name:a,components:1,copyMode:'source absent: explicit inactive zero',sourceExact:old.attributes[a].array.every(x=>x===0)});
      }else{
        const inAttr=originalAttr||src.attributes.position;old.setAttribute(a,remapAttribute(inAttr,map.sourceIndices));
        returned.push({name:a,components:inAttr.itemSize,copyMode:fallback?'source absent: source position fallback':'remapped source attribute',sourceExact:attrEqual(inAttr,old.attributes[a],map.sourceIndices)});
      }
    }
    if(mats.some(m=>m.skinU)){
      old.setAttribute('studyRestPosition',remapAttribute(src.attributes.position,map.sourceIndices));old.setAttribute('studyRestNormal',remapAttribute(src.attributes.normal,map.sourceIndices));
      returned.push({name:'studyRestPosition',components:3,sourceExact:attrEqual(src.attributes.position,old.attributes.studyRestPosition,map.sourceIndices)},{name:'studyRestNormal',components:3,sourceExact:attrEqual(src.attributes.normal,old.attributes.studyRestNormal,map.sourceIndices)});
    }
    insist(returned.every(a=>a.sourceExact),'attribute copy failed: '+name);
    old.clearGroups();for(const r of map.ranges){insist(r.materialIndex<mats.length,'source material slot out of range');old.addGroup(r.start,r.count,r.materialIndex);}
    insist(map.ranges.reduce((n,r)=>n+r.count,0)===old.index.count,'cut group coverage mismatch');
    // Diagnostic only: skin-weight dominance labels each retained vertex
    // by source digit (1 thumb, 2 index ... 5 little; 0 palm/forearm).
    const fields=source.geometry.attributes,labels=new Uint8Array(map.sourceIndices.length),segments=new Uint8Array(labels.length);
    for(let i=0;i<labels.length;i++){
      const j=map.sourceIndices[i],w=new Float64Array(6),seg=new Float64Array(24);
      for(let k=0;k<4;k++){const bone=source.skeleton.bones[fields.skinIndex.getComponent(j,k)],m=/^(?:finger|metacarpal)([1-5])(?:-|\.)/.exec(bone?.name||'');const digit=m?+m[1]:0,weight=fields.skinWeight.getComponent(j,k),joint=/^finger[1-5]-([1-3])\./.exec(bone?.name||'');w[digit]+=weight;seg[digit*4+(joint?+joint[1]:0)]+=weight;}
      labels[i]=w.indexOf(Math.max(...w));const a=seg.slice(labels[i]*4,labels[i]*4+4);segments[i]=a.indexOf(Math.max(...a));
    }
    o.userData.studyDigitLabels=labels;o.userData.studySegmentLabels=segments;
    const p=old.attributes.position;
    for(let i=0;i<p.count;i++)p.setXYZ(i,pivot.x+(p.getX(i)-pivot.x)*factor,pivot.y+(p.getY(i)-pivot.y)*factor,pivot.z+(p.getZ(i)-pivot.z)*factor);
    p.needsUpdate=true;old.computeBoundingBox();old.computeBoundingSphere();
    let maxError=0;
    for(let i=0;i<original.length;i++){const target=pivot.getComponent(i%3)+(original[i]-pivot.getComponent(i%3))*factor;maxError=Math.max(maxError,Math.abs(p.array[i]-target));}
    const owned=mats.map(ownedWithRestCoordinates),previous=[].concat(o.material);
    o.material=Array.isArray(source.material)?owned:owned[0];for(const m of previous)m.dispose();
    parts.push({name:o.name,vertices:p.count,triangles:old.index.count/3,sourceGroupsExplicit:src.groups.length,groups:old.groups.map(x=>({...x})),materialSlots:mats.length,retainedMaterialSlots:[...new Set(old.groups.map(x=>x.materialIndex))],normalScaleFactor:factor,scaleFloat32MaximumError_m:maxError,shaderAttributes:returned,sourceSkinShader:mats.some(x=>!!x.skinU),previewSkinShader:owned.some(x=>!!x.skinU),sourceClothShader:mats.some(x=>!!x.cloth),previewClothShader:owned.some(x=>!!x.cloth),sourceTextureReferencesSharedReadOnly:owned.every((m,i)=>m.map===mats[i].map),sourceMaterialIndependent:owned.every((m,i)=>m!==mats[i])});
  }
  // The legacy joint annotations were quantized to 0.1mm, so do not use them
  // to claim sub-mm fitting accuracy. Keep them strictly as visual markers.
  const joints=JSON.parse(JSON.stringify(g.userData.joints));for(const a of Object.values(joints))for(const v of a)if(v)for(let k=0;k<3;k++)v[k]=pivot.getComponent(k)+(v[k]-pivot.getComponent(k))*factor;
  g.userData.joints=joints;
  return {group:g,report:{nativeWristToKnuckle_m:nativeLength,baselineWristToKnuckle_m:NOMINAL,normalizationRemovedFactor:factor,recoveredWristToKnuckle_m:NOMINAL*factor,parts,scope:'static neutral handset grip only, native scale and source rest attributes, no fit/IK/contact guarantee'}};
}
