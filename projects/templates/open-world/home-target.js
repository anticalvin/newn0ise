import * as THREE from 'three';
import {toHome} from './homeplan.js';
const ray=new THREE.Raycaster(), local=new THREE.Vector3(), eye=new THREE.Vector3(), dir=new THREE.Vector3(), target=new THREE.Vector3();
// Test genuinely intervening authored partitions, not furniture or a wide
// collision margin. Anchors are interaction positions rather than mesh centres.
function clear(walls,x,z,u,v){
  for(const [a,b,rx,rz] of walls||[]){let lo=.02,hi=.98;for(const [p,d,c,r] of [[x,u-x,a,rx],[z,v-z,b,rz]]){if(Math.abs(d)<1e-7){if(Math.abs(p-c)>=r){lo=1;hi=0;break;}}else{let t=(c-r-p)/d,s=(c+r-p)/d;if(t>s)[t,s]=[s,t];lo=Math.max(lo,t);hi=Math.min(hi,s);}}if(lo<hi)return false;}return true;
}
export function selectHomeSpot(w,h,spots){
  if(!h||h.loftHeight&&w.walker.y-h.y>1.1)return null;
  const [u,v]=toHome(h,w.walker.x,w.walker.z), camera=w.a?.camera, group=h.group;
  let best=null, score=Infinity, aimed=false;
  if(camera&&group){camera.updateWorldMatrix(true,false);group.updateWorldMatrix(true,false);camera.getWorldPosition(eye);group.worldToLocal(eye);camera.getWorldDirection(dir);dir.applyAxisAngle(THREE.Object3D.DEFAULT_UP,-h.angle);aimed=true;}
  for(const [x,z,r,text,id] of spots){const d=Math.hypot(u-x,v-z);if(d>=r||!clear(h.interactionWalls,u,v,x,z))continue;
    let s=d;if(aimed){target.set(x-eye.x,1-eye.y,z-eye.z).normalize();s+=1.2*(1-dir.dot(target));}
    if(s<score){score=s;best={kind:'home',id,text};}
  }
  // The actual display sits on the opposite side of a partition from the
  // shelf. Use the physical screen ray, its front face and near-player reach.
  // A nearby couch is also a valid place to initiate its seated viewing flow.
  if(aimed&&h.tvScreen&&h.couchSeat){
    h.tvScreen.updateWorldMatrix(true,false);ray.setFromCamera({x:0,y:0},camera);const hit=ray.intersectObject(h.tvScreen,false)[0];
    if(hit){local.copy(hit.point);group.worldToLocal(local);const origin=h.tvScreen.position;
      const near=Math.hypot(u-origin.x,v-origin.z)<=2.25||Math.hypot(u-(h.couchSeat.x+1.03),v-h.couchSeat.z)<1.45;
      if(near&&u<origin.x && clear(h.interactionWalls,u,v,local.x,local.z)&&clear(h.interactionWalls,eye.x,eye.z,local.x,local.z))return {kind:'home',id:'tv-view',text:'Sit and watch TV'};
    }
  }
  return best;
}
