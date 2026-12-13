import * as THREE from 'three';

// Inspection finish on the actual skinned geometry. Retain every original
// material and attachment so toggling this never edits the saved character.
export function mannequin(driver) {
  if (!driver?.rigged) return null;
  const original=new Map(), markers=[];
  const ceramic=new THREE.MeshStandardMaterial({color:0xc9d7dc,roughness:.38,metalness:.21});
  const graphite=new THREE.MeshStandardMaterial({color:0x192632,roughness:.42,metalness:.48});
  const copper=new THREE.MeshStandardMaterial({color:0xff7235,roughness:.35,metalness:.32});
  const sphere=new THREE.SphereGeometry(1,16,12);
  const band=new THREE.TorusGeometry(1,.09,7,24);
  driver.group.traverse(node=>{
    if(!node.isSkinnedMesh)return;
    original.set(node,node.material);
    node.material=Array.isArray(node.material)?node.material.map(()=>ceramic):ceramic;
  });
  for(const [role,name] of Object.entries(driver.bones)){
    const radius={upArm:.075,lowArm:.052,hand:.038,lowLeg:.071,foot:.053}[role.split('.')[0]];
    const bone=driver.group.getObjectByName(name);
    if(!radius || !bone)continue;
    const socket=new THREE.Mesh(sphere,graphite);
    const scale=bone.getWorldScale(new THREE.Vector3());
    socket.scale.set(radius/scale.x,radius/scale.y,radius/scale.z);
    const ring=new THREE.Mesh(band,copper);
    ring.rotation.x=Math.PI/2;
    socket.add(ring);bone.add(socket);markers.push(socket);
  }
  return ()=>{
    for(const [mesh,material] of original)mesh.material=material;
    for(const m of markers)m.removeFromParent();
    for(const r of [sphere,band,ceramic,graphite,copper])r.dispose();
  };
}
