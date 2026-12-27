// Presentation-only: no combat, collisions, economy, NPC identity or authority.
import * as THREE from 'three';
export function createOnlinePeers(world,session){
  const layer=new THREE.Group();layer.name='mzanzi-online-peers';world.group.add(layer);
  const body=new THREE.CapsuleGeometry(.23,1.05,4,8), head=new THREE.SphereGeometry(.17,8,6), pointerGeo=new THREE.ConeGeometry(.11,.28,4);
  const material=new THREE.MeshBasicMaterial({color:0xdfb277,transparent:true,opacity:.87,depthTest:true});
  const rows=new Map();
  function add(peer){
    const root=new THREE.Group();root.name='Online friend';
    const b=new THREE.Mesh(body,material);b.position.y=.76;const h=new THREE.Mesh(head,material);h.position.y=1.6;
    const pointer=new THREE.Mesh(pointerGeo,material);pointer.rotation.x=Math.PI/2;pointer.position.set(0,1,.29);
    const c=document.createElement('canvas');c.width=512;c.height=72;const ctx=c.getContext('2d');
    ctx.fillStyle='#181818e8';ctx.fillRect(0,0,512,72);ctx.fillStyle='#f5f1e9';ctx.font='600 28px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(peer.display_name||'Player',256,36,490);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:true,transparent:true}));label.position.y=2.04;label.scale.set(2.5,.35,1);
    root.add(b,h,pointer,label);layer.add(root);const row={root,label,tex,x:peer.x,z:peer.z,yaw:peer.yaw};rows.set(peer.user_id,row);return row;
  }
  function remove(id,row){row.tex.dispose();row.label.material.dispose();layer.remove(row.root);rows.delete(id);}
  return {
    update(dt){
      const found=new Set();
      for(const peer of session.update()){
        if(world.tilePending(peer.x,peer.z))continue;
        const row=rows.get(peer.user_id)||add(peer);found.add(peer.user_id);
        const k=Math.min(1,Math.max(0,dt)*7);
        if(Math.hypot(peer.x-row.x,peer.z-row.z)>25){row.x=peer.x;row.z=peer.z;}else{row.x+=(peer.x-row.x)*k;row.z+=(peer.z-row.z)*k;}
        row.yaw+=Math.atan2(Math.sin(peer.yaw-row.yaw),Math.cos(peer.yaw-row.yaw))*k;
        const y=world.groundAt(row.x,row.z);row.root.visible=Number.isFinite(y)&&!world.tilePending(row.x,row.z);
        row.root.position.set(row.x-world.origin.x,y,row.z-world.origin.z);row.root.rotation.y=row.yaw;
      }
      for(const [id,row] of rows)if(!found.has(id))remove(id,row);
    },
    dispose(){for(const [id,row] of rows)remove(id,row);body.dispose();head.dispose();pointerGeo.dispose();material.dispose();layer.removeFromParent();}
  };
}
