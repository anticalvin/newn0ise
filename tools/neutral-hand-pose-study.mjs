// Standalone ordinary phone visual authoring only. No live character input,
// game logic, pointing or other props. The existing phone grip extractor
// already poses the actual native fingers. This study changes only the
// root direction of the thumb/index as articulated chains.
import * as THREE from 'three';
import {GRIP} from '../src/core/phone/grip.js';
const deg=Math.PI/180, V=a=>new THREE.Vector3(...a);
const metrics=(dirs)=>dirs.slice(1).map((d,i)=>V(d).angleTo(V(dirs[i]))/deg);
function tiltChain(directions,target,angle){
  if(!angle)return directions.map(v=>v.slice());
  const axis=V(directions[0]).normalize().cross(V(target).normalize());
  if(axis.lengthSq()<1e-12)throw Error('Degenerate ordinary phone chain rotation.');
  const q=new THREE.Quaternion().setFromAxisAngle(axis.normalize(),angle*deg);
  return directions.map(v=>V(v).applyQuaternion(q).toArray());
}
/** Rotate the existing ordinary phone's index/thumb directional chains as
 * units about their inferred base hinge. All downstream segment angles
 * relative to one another stay unchanged. The native pose solver still
 * preserves the actual source-bone chain lengths. This is a visual
 * perturbation, not a full anatomical joint-limit or contact solver. */
export function ordinaryPhonePose({indexRear_deg=0,indexMiddleForward_deg=0,thumb_deg=0,thumbDirection='rear'}={}){
  if(!Number.isFinite(indexRear_deg)||indexRear_deg<0||indexRear_deg>18||!Number.isFinite(indexMiddleForward_deg)||indexMiddleForward_deg<0||indexMiddleForward_deg>18||!Number.isFinite(thumb_deg)||thumb_deg<0||thumb_deg>15||!['rear','outward','diagonal'].includes(thumbDirection))throw Error('Outside bounded ordinary phone study angles.');
  const p=structuredClone(GRIP),thumbTarget={rear:[0,0,-1],outward:[1,0,0],diagonal:[.7071,0,-.7071]}[thumbDirection];
  p.fingers[2]=tiltChain(p.fingers[2],[0,0,-1],indexRear_deg);
  if(indexMiddleForward_deg){
    // A modest middle-joint counter-bend lets the index remain close to
    // the rear shell instead of lifting the whole straight finger away.
    // Both downstream directions turn together, preserving distal bend.
    const axis=V(GRIP.fingers[2][0]).normalize().cross(new THREE.Vector3(0,0,-1)).normalize(),q=new THREE.Quaternion().setFromAxisAngle(axis,-indexMiddleForward_deg*deg);
    for(let i=1;i<3;i++)p.fingers[2][i]=V(p.fingers[2][i]).applyQuaternion(q).toArray();
  }
  p.thumb=tiltChain(p.thumb,thumbTarget,thumb_deg);
  const chainAngleError=Math.max(...[GRIP.fingers[2],GRIP.thumb].flatMap((o,i)=>metrics(i?p.thumb:p.fingers[2]).map((v,j)=>Math.abs(v-metrics(o)[j]))));
  const maxDirectionChange=Math.max(...[GRIP.fingers[2],GRIP.thumb].flatMap((o,i)=>o.map((v,j)=>V(v).angleTo(V((i?p.thumb:p.fingers[2])[j]))/deg)));
  return {pose:p,authoring:{indexRear_deg,indexMiddleForward_deg,thumb_deg,thumbDirection,maxDirectionChange_deg:maxDirectionChange,maxRelativeSegmentAngleChange_deg:chainAngleError,indexDistalAngleChange_deg:Math.abs(metrics(p.fingers[2])[1]-metrics(GRIP.fingers[2])[1])}};
}
export const THUMB_CANDIDATES=[{thumb_deg:0,thumbDirection:'rear'},...['rear','outward','diagonal'].flatMap(thumbDirection=>[3,6,9,12,15].map(thumb_deg=>({thumb_deg,thumbDirection})))];
export function ordinaryPhonePoseGrid(){
  return [0,3,6,9,12,15,18].flatMap(indexRear_deg=>THUMB_CANDIDATES.map(thumb=>ordinaryPhonePose({indexRear_deg,...thumb}))).filter(x=>x.authoring.indexRear_deg||x.authoring.thumb_deg);
}
export function articulatedOrdinaryPhonePoseGrid(){
  const thumbs=THUMB_CANDIDATES.filter(t=>t.thumb_deg<=9);
  return [6,12,18].flatMap(indexRear_deg=>[6,12,18].flatMap(indexMiddleForward_deg=>thumbs.map(thumb=>ordinaryPhonePose({indexRear_deg,indexMiddleForward_deg,...thumb}))));
}
export function measuredMarkerLengthChange(a,b){
  let maximum=0,compared=0,chains=[];
  for(const id of [1,2,3,4,5]){
    const A=a[id],B=b[id],pairs=[];
    for(let i=0;i<3;i++)if(A?.[i]&&A?.[i+1]&&B?.[i]&&B?.[i+1]){
      const d=V(A[i]).distanceTo(V(A[i+1])),e=V(B[i]).distanceTo(V(B[i+1])),delta=Math.abs(d-e);
      pairs.push({baseline_m:d,candidate_m:e,absoluteDifference_m:delta});maximum=Math.max(maximum,delta);compared++;
    }
    chains.push({digit:id,segments:pairs});
  }
  return {maximumAbsoluteDifference_m:maximum,compared,chains,measurement:'legacy visual joint markers rounded to 0.1mm before inverse normalizing; not exact joint contact'};
}
