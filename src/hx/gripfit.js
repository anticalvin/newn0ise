/* One answer to "how does this hand hold this thing", for the builder and the game: where the thing sits against the hand at rest, and how the fingers close.
   A hand is {sd, J(f,j), F, tip(f), skin, size} in the rest space of its body. */
import * as THREE from 'three';
import {cloud,scatter,seat,close} from './hold.js';
const V=THREE.Vector3,M4=THREE.Matrix4,v3=a=>new V(...a),mat=s=>new M4().makeBasis(v3(s.x),v3(s.y),v3(s.z)).setPosition(v3(s.t));
/* hold.at: the middle of the grip in the thing's own frame; hold.lean: how far the handle leans back from upright (degrees). m carries the thing's frame into the rest space of the hand */
export function grip(h,pts,hold){const o=hold.at||[0,0,0],l=(hold.lean||0)*Math.PI/180,c=Math.cos(l),n=Math.sin(l),into=p=>{const y=p[1]-o[1],z=p[2]-o[2];return[p[0]-o[0],y*c-z*n,y*n+z*c];},P=pts.map(into);
  let s=seat(h.F,P,hold,h.skin,h.size);if(hold.slab&&s.x[0]*h.F.palm[0]+s.x[1]*h.F.palm[1]+s.x[2]*h.F.palm[2]<0)s=seat(h.F,P,{...hold,roll:180,tilt:hold.tilt},h.skin,h.size);
  const C=cloud(P.map(s.at)),shape=close(h.J,h.F,h.tip,C,hold,{size:h.size});
  return{h,m:mat(s).multiply(new M4().makeRotationX(l)).multiply(new M4().makeTranslation(-o[0],-o[1],-o[2])),shape};}
export function mainGrip(h,tris,d){const o=d.at||[0,0,0],near=scatter(tris,.0034,q=>Math.hypot(q[0]-o[0],q[1]-o[1],q[2]-o[2])<(d.slab?.17:.105));return grip(h,near,{tilt:d.tilt,slide:d.slide,max:d.max,s:d.s,slab:d.slab,at:d.at,lean:d.lean});}
