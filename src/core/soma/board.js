import * as THREE from 'three';

// A lightweight riding mode for Blank. Terrain, collision and jumping still
// belong to Actor. The deck is a visual attachment, not a second collider.
export function setBoard(actor, enabled) {
  if (actor.board) {
    actor.board.removeFromParent();
    actor.board.children.forEach(mesh=>{mesh.geometry.dispose();mesh.material.dispose();});
    actor.board=null;
  }
  if (!enabled) return;
  const board=actor.board=new THREE.Group();
  board.userData.equipment=true;
  const part=(geo,color,x,y,z)=>{
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.68}));
    m.position.set(x,y,z);m.castShadow=true;board.add(m);return m;
  };
  part(new THREE.BoxGeometry(.29,.035,.76),0x26303a,0,0,0);
  for(const sign of [-1,1]){
    part(new THREE.BoxGeometry(.29,.035,.135),0xe76635,0,.02,.435*sign).rotation.x=-sign*.32;
    part(new THREE.BoxGeometry(.25,.032,.045),0x909ba3,0,-.036,.29*sign);
    for(const side of [-1,1]) part(new THREE.CylinderGeometry(.038,.038,.04,14),0xf5db96,.13*side,-.055,.29*sign).rotation.z=Math.PI/2;
  }
  actor.root.add(board);
}

export function ride(actor, dt, x, z, run, brake) {
  const v=actor.vel, speed=Math.hypot(v.x,v.z);
  const input=Math.min(1,Math.hypot(x,z));
  const heading=speed>.1 ? Math.atan2(v.x,v.z) : actor.yaw;
  const turn=input>.04 ? Math.atan2(x,z)-heading : 0;
  const error=Math.atan2(Math.sin(turn),Math.cos(turn));
  const limit=dt*(actor.onGround ? 5/(1+.19*speed) : .65);
  const yaw=heading+THREE.MathUtils.clamp(error,-limit,limit);
  const push=input*(run?6:3.8)*Math.max(0,Math.cos(error));
  const drag=brake?12:.55+.045*speed*speed+Math.max(0,-Math.cos(error))*8;
  const next=actor.onGround ? Math.max(0,speed+(push-drag)*dt) : speed;
  v.x=Math.sin(yaw)*next;v.z=Math.cos(yaw)*next;
  return yaw;
}
