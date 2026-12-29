/* One answer to "how does this hand hold this thing", for the builder and the game: where the thing sits against the hand at rest, and how the fingers close.
   A hand is {sd, J(f,j), F, tip(f), skin, size} in the rest space of its body. */
import * as THREE from 'three';
import {cloud,scatter,seat,close,triggerGap} from './hold.js';
const V=THREE.Vector3,M4=THREE.Matrix4,v3=a=>new V(...a),mat=s=>new M4().makeBasis(v3(s.x),v3(s.y),v3(s.z)).setPosition(v3(s.t));
/* hold.at: the middle of the grip in the thing's own frame; hold.lean: how far the handle leans back from upright (degrees). m carries the thing's frame into the rest space of the hand */
export function grip(h,pts,hold){const o=hold.at||[0,0,0],l=(hold.lean||0)*Math.PI/180,c=Math.cos(l),n=Math.sin(l),into=p=>{const y=p[1]-o[1],z=p[2]-o[2];return[p[0]-o[0],y*c-z*n,y*n+z*c];},P=pts.map(into);
  let s=seat(h.F,P,hold,h.skin,h.size);if(hold.slab&&s.x[0]*h.F.palm[0]+s.x[1]*h.F.palm[1]+s.x[2]*h.F.palm[2]<0)s=seat(h.F,P,{...hold,roll:180,tilt:hold.tilt},h.skin,h.size);
  const C=cloud(P.map(s.at)),at=p=>s.at(into(p)),near=v3(s.x).dot(v3(h.F.palm))>0?-1:1,trg=hold.trigger&&[hold.trigger[0]+near*.0065,hold.trigger[1],hold.trigger[2]],o2={size:h.size,at},full=trg?{...hold,trigger:trg}:hold;
  const shape=hold.quick?close(h.J,h.F,h.tip,C,hold,o2)+triggerGap(h.J,h.F,h.tip,C,full,h.size,at)*1200:close(h.J,h.F,h.tip,C,full,o2);
  return{h,m:mat(s).multiply(new M4().makeRotationX(l)).multiply(new M4().makeTranslation(-o[0],-o[1],-o[2])),shape};}
/* a gun fits every hand a little differently: try a few places on this one and keep the best */
const fits=new Map();
function fitGun(h,pts,hold,id){const k=id+h.sd+h.size.toFixed(3)+h.tip(2).map(v=>v.toFixed(3));if(fits.has(k))return fits.get(k);let b=hold,bv=1e9;for(const dt of [0,8,-8])for(const dy of [0,-.007,.006,-.014])for(const ds of [0,-.008,.008]){if(dt&&dy&&ds)continue;const t={...hold,tilt:hold.tilt+dt,at:[hold.at[0],hold.at[1]+dy,hold.at[2]],slide:[hold.slide[0]+ds,0]},v=grip(h,pts,{...t,quick:true}).shape;if(v<bv-.3){bv=v;b=t;}}fits.set(k,b);if(fits.size>40)fits.delete(fits.keys().next().value);return b;}
/* d: the entry in PROPS. tris: the thing's triangles in its own frame */
export function mainGrip(h,tris,d,id){const o=d.at||[0,0,0],near=scatter(tris,.0034,q=>Math.hypot(q[0]-o[0],q[1]-o[1],q[2]-o[2])<(d.slab?.17:.105)),hold={tilt:d.tilt,slide:d.slide,max:d.max,s:d.s,slab:d.slab,at:d.at,lean:d.lean,...(d.trigger?{trigger:d.trigger,thumb:[8,10,8,14],thumbPull:.00045}:{})};return grip(h,near,d.trigger?fitGun(h,near,hold,id):hold);}
/* the other hand: on the same handle (d.two), under the fore-end of a long gun, or over the fingers that already hold a pistol. frame = its place on the thing */
export function offGrip(h,tris,d,fore){const fr=new M4();let pts;if(d.two){fr.setPosition(...d.two);pts=scatter(tris,.0034,q=>Math.hypot(q[0]-d.two[0],q[1]-d.two[1],q[2]-d.two[2])<.10).map(q=>[q[0]-d.two[0],q[1]-d.two[1],q[2]-d.two[2]]);return{...grip(h,pts,{tilt:d.tilt,s:d.s}),frame:fr};}
  if(d.long){const s=h.sd==='L'?1:-1;fr.makeBasis(new V(0,s,0),new V(0,0,-1),new V(-s,0,0));fr.setPosition(0,fore[1]+.026,fore[2]);const i2=fr.clone().invert(),v=new V();pts=scatter(tris,.0038,q=>Math.abs(q[2]-fore[2])<.075).map(q=>v.set(...q).applyMatrix4(i2).toArray());return{...grip(h,pts,{tilt:16,slide:[.004,0],s:.2}),frame:fr};}
  pts=[];for(let y=-.05;y<=.012;y+=.004)for(let a=0;a<48;a++){const t=a/48*Math.PI*2;pts.push([Math.cos(t)*.031,y,.004+Math.sin(t)*.040]);}return{...grip(h,pts,{tilt:-14,slide:[-.004,.012],s:.1,thumb:[4,12,8,18]}),frame:fr};}
/* the palm of our people as a height map, for a hand whose skin is not at hand: rows run from the wrist to the fingers, columns from the index side to the little finger; 1 cm steps, millimetres */
const PALM=[[-8,[,,,,31,35,40,41,36,,,,]],[-7,[,,,24,36,37,39,39,35,29,,,]],[-6,[,,,13,,42,40,39,37,18,,,]],[-5,[,,,10,,40,39,37,37,26,,,]],[-4,[,,,13,,36,33,32,31,31,,,]],[-3,[,,,,,29,23,25,26,28,19,,]],[-2,[,,23,33,31,23,20,21,22,25,16,,]],[-1,[,,20,24,24,22,19,20,23,21,8,,]],[0,[,,14,20,22,21,19,19,19,18,12,,]],[1,[,,16,16,16,19,13,13,13,13,13,,]],[2,[,,15,15,14,13,11,10,9,2,,,]]];
export function palmSkin(F,size){const o=[];for(const [a,row] of PALM)for(let b=0;b<13;b++){const z=row[b];if(z===undefined)continue;for(const e of [0,.5])for(const g of [0,.5])o.push([0,1,2].map(i=>F.mid[i]+((a+e)*.01*F.along[i]+(b-6+g)*.01*F.across[i]+z*.001*F.palm[i])*size));}return o;}
