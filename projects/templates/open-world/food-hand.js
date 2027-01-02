// Presentation-only ordinary food attachment. Nothing here changes inventory,
// consumption, health, or other held props.
import * as THREE from 'three';
const V=()=>new THREE.Vector3();
export const foodGripKind=shape=>['bowl','wrap','tri','pie','kit','block'].includes(shape)?'tray':shape==='stick'?'small':'food';
export function actualPalm(ch){
 const actual=ch.model?.palmFrame?.('R');if(actual)return actual;
 const hand=ch.armR?.end,fore=ch.armR?.lo;if(!hand||!fore)return null;
 const position=hand.getWorldPosition(V()),forward=position.clone().sub(fore.getWorldPosition(V())).normalize(),normal=V().set(1,0,0).applyQuaternion(hand.getWorldQuaternion(new THREE.Quaternion()));
 normal.addScaledVector(forward,-normal.dot(forward)).normalize();if(normal.lengthSq()<.5)normal.set(0,0,1).addScaledVector(forward,-forward.z).normalize();
 return {position,forward,normal,across:V().crossVectors(forward,normal).normalize(),palm:.075};
}
// Food meshes have authored dimensions and origins. The contact point is
// in the actual palm's frame, not at a guessed forearm endpoint.
export function foodHandPose(ch,shape,bite=0){
 const frame=actualPalm(ch);if(!frame)return null;
 const kind=foodGripKind(shape);
 if(kind==='tray'&&!ch.model?.palmFrame){frame.normal.set(0,1,0);frame.forward.y=0;if(frame.forward.lengthSq()<.04)frame.forward.set(0,0,1);frame.forward.normalize();frame.across.crossVectors(frame.forward,frame.normal).normalize();}
 const {position,forward:f,normal:n,across:t}=frame,thickness=Math.max(.008,frame.palm*.14);
 let x,y,z,offset,center;
 if(shape==='cup'||shape==='can'){
  // Keep the drink's long axis as upright as the actual palm permits.
  y=V().set(0,1,0).addScaledVector(n,-n.y);if(y.lengthSq()<.04)y=t.clone();y.normalize();
  if(bite>0)y.applyAxisAngle(n,Math.max(0,Math.min(1,bite))*1.1);
  x=n.clone();z=V().crossVectors(x,y).normalize();y.crossVectors(z,x).normalize();
  offset=shape==='cup'?.036:.032;center=V().set(0,.02,0);
 }else if(kind==='tray'){
  y=n.clone();z=f.clone();x=V().crossVectors(y,z).normalize();z.crossVectors(x,y).normalize();
  offset=shape==='bowl'||shape==='wrap'?.024:shape==='kit'?.06:shape==='block'?.039:.008;
  center=V().set(0,0,shape==='tri'||shape==='pie'?-.018:.02);
 }else{
  z=t.clone();y=n.clone();x=V().crossVectors(y,z).normalize();z.crossVectors(x,y).normalize();
  offset=shape==='roll'?.036:shape==='stick'?.013:.046;
  center=V().set(0,shape==='round'?.02:0,shape==='round'?.02:shape==='roll'?-.026:0);
 }
 const rotation=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
 return {position:position.clone().addScaledVector(n,offset+thickness).sub(center.applyQuaternion(rotation)),rotation,frame,contact:position.clone().addScaledVector(n,thickness),offset};
}
