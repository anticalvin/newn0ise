// Pose-only two-link solve in the rider's local space. No world query or Rapier
// dependency: the board pose already follows the surface under its wheels.
import {Vector3,Quaternion} from 'three';
export const LEG_LENGTH=.42, DECK_TOP=.42, SHOE_Y=.12;
// Ankle at the end of the shin; shoe centre is .01 below it.
const ANKLE_HEIGHT=DECK_TOP+SHOE_Y/2+.01;
const down=new Vector3(0,-1,0),up=new Vector3(0,1,0);
export function makeStanceSolver(){
  const axis=new Vector3(),pole=new Vector3(),knee=new Vector3(),shin=new Vector3();
  const thighQ=new Quaternion(),shinQ=new Quaternion(),local=new Quaternion(),yawInv=new Quaternion(),boardQ=new Quaternion(),boardZ=new Vector3(0,0,1);
  return function plant(leg,bodyYaw,hipY,deckPitch,weight=1){
    if(weight<=0)return;
    const {th,sh,ankle}=leg, x=th.position.x, toe=leg.toe;
    // Track the same ankle mark even as the deck pops nose-up or the hips turn.
    boardQ.setFromAxisAngle(boardZ,deckPitch);
    yawInv.setFromAxisAngle(up,-bodyYaw);
    axis.set(x,ANKLE_HEIGHT,0).applyQuaternion(boardQ).applyQuaternion(yawInv);
    axis.x-=x;axis.y-=hipY;
    const dist=axis.length();axis.multiplyScalar(1/dist);
    const half=Math.min(dist/2,LEG_LENGTH);
    const bend=Math.sqrt(Math.max(0,LEG_LENGTH*LEG_LENGTH-half*half));
    // The knee travels towards this shoe's toes, not through the other knee.
    pole.set(Math.cos(toe),0,-Math.sin(toe)).applyQuaternion(yawInv);
    pole.addScaledVector(axis,-axis.dot(pole)).normalize();
    knee.copy(axis).multiplyScalar(half).addScaledVector(pole,bend).normalize();
    shin.copy(axis).multiplyScalar(half).addScaledVector(pole,-bend).normalize();
    thighQ.setFromUnitVectors(down,knee);shinQ.setFromUnitVectors(down,shin);
    th.quaternion.slerp(thighQ,weight);
    sh.quaternion.slerp(local.copy(thighQ).invert().multiply(shinQ),weight);
    ankle.quaternion.slerp(local.copy(shinQ).invert().multiply(yawInv).multiply(boardQ),weight);
  };
}
