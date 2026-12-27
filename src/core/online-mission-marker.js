// Grounded presentation only; never registered as a physics/gameplay actor.
import * as THREE from 'three';
export function createOnlineMissionMarker(world,session){
  const group=new THREE.Group();group.name='mzanzi-mission-waypoint';group.visible=false;world.group.add(group);
  const material=new THREE.MeshBasicMaterial({color:0xf4c579,transparent:true,opacity:.94,depthTest:true,depthWrite:false});
  const disk=new THREE.RingGeometry(.85,1.12,32).rotateX(-Math.PI/2);
  const ring=new THREE.Mesh(disk,material);ring.position.y=.12;
  const postGeo=new THREE.CylinderGeometry(.045,.045,4,8),post=new THREE.Mesh(postGeo,material);post.position.y=2.1;
  const diamondGeo=new THREE.OctahedronGeometry(.48),diamond=new THREE.Mesh(diamondGeo,material);diamond.position.y=4.4;
  group.add(ring,post,diamond);
  return {update(dt){
    const target=session.missionTarget?.();
    group.visible=false;
    if(!target||!world.active||!world.ready||world.loading||world.switching||world.home||world.storeActive||world.god||world.regionKey!==session.region||world.tilePending(target.x,target.z))return;
    const y=world.groundAt(target.x,target.z);if(!Number.isFinite(y))return;
    group.position.set(target.x-world.origin.x,y,target.z-world.origin.z);group.visible=true;
    diamond.rotation.y+=Math.min(.1,Math.max(0,dt||0))*.7;
  },dispose(){group.removeFromParent();disk.dispose();postGeo.dispose();diamondGeo.dispose();material.dispose();}};
}
