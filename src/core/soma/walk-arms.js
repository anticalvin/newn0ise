// Free locomotion clearance, after the animator/retargeter has posed its bones.
// Preserve the authored swing. A bounded local forearm/shoulder adjustment
// only responds to centreline penetration into the inner trunk.
// All contact measurements use the capsule's bind/root units. The correction
// rotates joints, never changes an arm's lengths or the character's stature.
import * as THREE from 'three';
const V=THREE.Vector3,Q=THREE.Quaternion,M=THREE.Matrix4;
const OUT=new V(1,0,0);
// Test the arm centreline through the protected *inner* trunk, not every
// sleeve/capsule overlap. The old inflated hull interpreted ordinary nearby
// shoulders and thick garments as collisions and spread both arms out.
const samples=[[0,.85,.20],[0,1,.20],[1,.25,.18],[1,.5,.18],[1,.75,.18],[1,1,.18],[2,.5,.15],[2,1,.15]];
const SHOULDER_MAX=.16, FOREARM_MAX=.22, DEEP=.035, CLEAR=.015;

/** centre/radii/halfLine are in the capsule's neutral root/local units.
 * bind is optional: imported bone-local -> character-root transform at rest.
 */
export function armVolume(node,centre,radii,halfLine,bind=null){
 return {node,centre:new V(...centre),radii:new V(...radii),halfLine,bind,inverse:new M()};
}
export class WalkArmClearance{
 constructor(volumes,armRadius=.059,handLength=0){
  this.volumes=volumes;this.radius=armRadius;this.handLength=handLength;
  this.shoulder=new V();this.elbow=new V();this.wrist=new V();this.tip=new V();this.elbowDelta=new V();
  this.samples=samples.map(()=>new V());this.probe=new V();this.local=new V();this.axis=new V();this.elbowAxis=new V();this.out=new V();this.along=new V();this.q=new Q();this.qElbow=new Q();this.parentQ=new Q();this.rot=new Q();this.rootQ=new Q();
 }
 prepare(){for(const c of this.volumes){c.node.updateWorldMatrix(true,false);c.inverse.copy(c.node.matrixWorld).invert();if(c.bind)c.inverse.premultiply(c.bind);}}
 capture(arm,root,side){
  arm.up.getWorldPosition(this.shoulder);arm.lo.getWorldPosition(this.elbow);arm.end.getWorldPosition(this.wrist);this.elbowDelta.copy(this.elbow).sub(this.shoulder);
  const rs=root.getWorldScale(this.out).x;
  if(arm.tipLocal)this.along.copy(arm.tipLocal).applyQuaternion(arm.end.getWorldQuaternion(this.q)).normalize();else this.along.copy(this.wrist).sub(this.elbow).normalize();
  this.tip.copy(this.wrist).addScaledVector(this.along,this.handLength*rs);
  for(let i=0;i<samples.length;i++){const [seg,t]=samples[i],s=seg===0?this.shoulder:seg===1?this.elbow:this.wrist,e=seg===0?this.elbow:seg===1?this.wrist:this.tip;this.samples[i].lerpVectors(s,e,t).sub(this.shoulder);}
  root.getWorldQuaternion(this.rootQ);this.out.copy(OUT).applyQuaternion(this.rootQ).multiplyScalar(side);
  this.along.copy(this.elbowDelta).normalize();this.axis.crossVectors(this.along,this.out);
  if(this.axis.lengthSq()<1e-8)this.axis.set(0,0,side).applyQuaternion(this.rootQ);else this.axis.normalize();
  this.along.copy(this.wrist).sub(this.elbow).normalize();this.elbowAxis.crossVectors(this.along,this.out);
  if(this.elbowAxis.lengthSq()<1e-8)this.elbowAxis.copy(this.axis);else this.elbowAxis.normalize();
 }
 // Centreline penetration into a modest internal torso proxy. Garment
 // contact at the edge and anatomically attached shoulders are not phasing.
 score(shoulder=0,elbow=0){
  this.q.setFromAxisAngle(this.axis,shoulder);this.qElbow.setFromAxisAngle(this.elbowAxis,elbow);let hit=0;
  for(let i=0;i<this.samples.length;i++){
   this.probe.copy(this.samples[i]);if(samples[i][0]>0&&elbow)this.probe.sub(this.elbowDelta).applyQuaternion(this.qElbow).add(this.elbowDelta);
   this.probe.applyQuaternion(this.q).add(this.shoulder);
   const m=this.radius*samples[i][2];
   for(const c of this.volumes){
    this.local.copy(this.probe).applyMatrix4(c.inverse).sub(c.centre);
    const yd=Math.max(0,Math.abs(this.local.y)-c.halfLine*.86);
    const x=this.local.x/(c.radii.x*.83+m),y=yd/(c.radii.y*.86+m),z=this.local.z/(c.radii.z*.86+m);
    const n=x*x+y*y+z*z;if(n<1)hit=Math.max(hit,1-Math.sqrt(n));
   }
  }
  return hit;
 }
 apply(arm,root,side){
  if(!arm?.up||!arm.lo||!arm.end||!arm.up.parent)return 0;
  this.capture(arm,root,side);const initial=this.score();this.lastShoulder=this.lastElbow=0;if(initial<=DEEP)return 0;
  // Forearm-first search, with at most 9.2° shoulder correction. A modest
  // residual on an unusual wide garment is preferable to ruining gait.
  let bestS=0,bestE=0,bestScore=initial,bestCost=Infinity;
  for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){
    if(!i&&!j)continue;const s=i*SHOULDER_MAX/4,e=j*FOREARM_MAX/4,hit=this.score(s,e),cost=s*3+e;
    if(hit<=CLEAR){if(bestScore>CLEAR||cost<bestCost){bestS=s;bestE=e;bestScore=hit;bestCost=cost;}}
    else if(bestScore>CLEAR&&hit<bestScore-.004){bestS=s;bestE=e;bestScore=hit;bestCost=cost;}
  }
  if(initial-bestScore<.02)return 0;
  if(bestS){
    this.q.setFromAxisAngle(this.axis,bestS);this.elbowAxis.applyQuaternion(this.q);
    arm.up.parent.getWorldQuaternion(this.parentQ);this.local.copy(this.axis).applyQuaternion(this.parentQ.invert()).normalize();this.rot.setFromAxisAngle(this.local,bestS);arm.up.quaternion.premultiply(this.rot);arm.up.updateWorldMatrix(true,true);
  }
  if(bestE){arm.lo.parent.getWorldQuaternion(this.parentQ);this.local.copy(this.elbowAxis).applyQuaternion(this.parentQ.invert()).normalize();this.rot.setFromAxisAngle(this.local,bestE);arm.lo.quaternion.premultiply(this.rot);arm.lo.updateWorldMatrix(true,true);}
  this.lastShoulder=bestS;this.lastElbow=bestE;return Math.max(bestS,bestE);
 }
}

/** Basic body volumes are its three authored capsule meshes. */
export function blockWalkArms(ch){
 return new WalkArmClearance([
  armVolume(ch.hips,[0,.02,0],[.18,.15,.12],.03),
  armVolume(ch.spine,[0,.1,0],[.16675,.145,.1131],.05),
  armVolume(ch.chest,[0,.13,0],[.2125,.17,.136],.06),
 ],.059);
}

/** Measure actual fitted body and clothes in the neutral root frame, once per
 * template. Torso-weighted vertices only; arms, legs and carried items must not
 * expand the torso. Fallback to conservative proportions on unusual rigs.
 */
export function measureWalkTorso(scene,roles,rootInv){
 const by=Object.fromEntries(roles.map(x=>[x.role,x.bone])),at=b=>b.getWorldPosition(new V()).applyMatrix4(rootInv);
 const hip=at(by.hips),L=at(by['upArm.L']),R=at(by['upArm.R']),sh=L.clone().add(R).multiplyScalar(.5);
 const span=Math.max(.18,sh.y-hip.y),half=Math.max(span*.33,Math.abs(L.x-R.x)*.5),centerX=(L.x+R.x)*.5;
 const specs=[[-.28,.30,'hips'],[.20,.68,'spine'],[.59,1.04,'upperChest']];
 const bands=specs.map(([a,b,role])=>({lo:hip.y+a*span,hi:hip.y+b*span,role,rx:0,z0:Infinity,z1:-Infinity,n:0}));
 const mapped=new Set(['hips','spine','chest','upperChest'].map(k=>by[k]).filter(Boolean)),v=new V(),p=new V(),delta=new V();
 const segments=[];for(const side of ['L','R'])for(const [start,end,first] of [['upArm','lowArm',.36],['lowArm','hand',.12]]){
  const a=by[start+'.'+side],b=by[end+'.'+side];if(!a||!b)continue;const o=at(a),line=at(b).sub(o);
  segments.push({bone:a,side,upper:start==='upArm',o,line,first,n:0,r:0});
 }
 let hand=span*.24;scene.traverse(b=>{const m=b.isBone&&/^finger[2-5]-3\.?([LR])$/i.exec(b.name||'');if(m&&by['hand.'+m[1].toUpperCase()])hand=Math.max(hand,at(b).distanceTo(at(by['hand.'+m[1].toUpperCase()]))+.018);});
 scene.traverse(m=>{
  if(!m.isSkinnedMesh||!m.geometry?.attributes.skinIndex||!m.geometry.attributes.skinWeight)return;
  const g=m.geometry,I=g.attributes.skinIndex,W=g.attributes.skinWeight,position=g.attributes.position;
  const boneMask=m.skeleton.bones.map(b=>mapped.has(b)||/^(?:root|pelvis|spine|breast|clavicle|shoulder|hip(?:s|\d|$))/i.test(b.name||''));
  const armMask=m.skeleton.bones.map(b=>{
   const exact=segments.findIndex(s=>s.bone===b);if(exact>=0)return exact;
   const n=/^(upperarm|lowerarm|forearm)[^a-z]*[._ ]?([LR])$/i.exec(b.name||'');return n?segments.findIndex(s=>s.upper===(n[1].toLowerCase()==='upperarm')&&s.side===n[2].toUpperCase()):-1;
  }),weights=new Float32Array(segments.length);
  for(let i=0;i<position.count;i++){
   let weight=0;weights.fill(0);for(let j=0;j<4;j++){const k=I.getComponent(i,j),w=W.getComponent(i,j);if(boneMask[k])weight+=w;else if(armMask[k]>=0)weights[armMask[k]]+=w;}
   const seg=weights.findIndex(w=>w>.72);
   if(weight<.72&&seg<0)continue;
   m.getVertexPosition(i,v);p.copy(v).applyMatrix4(m.matrixWorld).applyMatrix4(rootInv);
   if(seg>=0){const s=segments[seg],t=delta.copy(p).sub(s.o).dot(s.line)/(s.line.lengthSq()||1);if(t>s.first&&t<.93){s.n++;s.r=Math.max(s.r,delta.addScaledVector(s.line,-t).length());}}
   if(weight<.72||Math.abs(p.x-centerX)>half+span*.2)continue;
   for(const b of bands)if(p.y>=b.lo&&p.y<=b.hi){b.n++;b.rx=Math.max(b.rx,Math.abs(p.x-centerX));b.z0=Math.min(b.z0,p.z);b.z1=Math.max(b.z1,p.z);}
  }
 });
 const armSamples=segments.reduce((a,b)=>a+b.n,0),radius=Math.min(.095,Math.max(.042,half*.25,...segments.filter(s=>s.n>5).map(s=>s.r*(s.upper?1:1.2))));
 return {radius,hand:Math.min(span*.46,hand),armSamples,bands:bands.map((b,i)=>{
  const rx=b.n>5?Math.min(half+span*.13,b.rx):half*[.95,.83,.91][i];
  const cz=b.n>5?(b.z0+b.z1)*.5:hip.z,rz=b.n>5?Math.max(span*.13,(b.z1-b.z0)*.5):span*.26;
  const ry=(b.hi-b.lo)*.28,role=by[b.role]?b.role:by.chest?'chest':by.spine?'spine':'hips';
  return {role,centre:[centerX,(b.lo+b.hi)*.5,cz],radii:[rx+.004,ry,rz+.004],halfLine:(b.hi-b.lo)*.5-ry,samples:b.n};
 })};
}

export function importedWalkArms(profile,roles,rootInv){
 const by=Object.fromEntries(roles.map(x=>[x.role,x.bone]));
 const volumes=profile.bands.map(b=>{
  const node=by[b.role];return armVolume(node,b.centre,b.radii,b.halfLine,new M().multiplyMatrices(rootInv,node.matrixWorld));
 });
 const arm=side=>({up:by['upArm.'+side],lo:by['lowArm.'+side],end:by['hand.'+side]});
 return {guard:new WalkArmClearance(volumes,profile.radius,profile.hand),R:arm('R'),L:arm('L')};
}
