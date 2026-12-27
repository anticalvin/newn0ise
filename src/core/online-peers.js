// Presentation-only: no combat, collisions, economy, NPC identity or authority.
import * as THREE from 'three';
export function createOnlinePeers(world,session){
  const layer=new THREE.Group();layer.name='mzanzi-online-peers';world.group.add(layer);
  // Lightweight neutral team stand-ins. Shared geometry, four small animated
  // limbs per peer, no cloned high-resolution Character or personal appearance.
  const body=new THREE.CapsuleGeometry(.23,.39,3,8), head=new THREE.SphereGeometry(.16,8,6),
    arm=new THREE.CapsuleGeometry(.075,.37,3,6),leg=new THREE.CapsuleGeometry(.095,.54,3,6),pointerGeo=new THREE.ConeGeometry(.10,.24,4);
  const material=new THREE.MeshLambertMaterial({color:0xcba15e,emissive:0x3c2b16,emissiveIntensity:.35}),dark=new THREE.MeshLambertMaterial({color:0x303238,emissive:0x161719,emissiveIntensity:.35}),skin=new THREE.MeshLambertMaterial({color:0xada198,emissive:0x372c24,emissiveIntensity:.35});
  const indicator=new THREE.MeshBasicMaterial({color:0xf4c579,depthTest:true});
  const rows=new Map();
  function add(peer){
    const root=new THREE.Group();root.name='Online friend';
    const b=new THREE.Mesh(body,material);b.position.y=1.09;const h=new THREE.Mesh(head,skin);h.position.y=1.60;
    const limbs=[];
    for(const side of [-1,1]){
      const hip=new THREE.Group(),shoulder=new THREE.Group(),foot=new THREE.Mesh(leg,dark),hand=new THREE.Mesh(arm,material);
      hip.position.set(side*.13,.74,0);shoulder.position.set(side*.27,1.34,0);
      foot.position.y=-.32;hand.position.y=-.23;hip.add(foot);shoulder.add(hand);
      root.add(hip,shoulder);limbs.push({hip,shoulder,side});
    }
    const pointer=new THREE.Mesh(pointerGeo,indicator);pointer.rotation.x=Math.PI/2;pointer.position.set(0,.10,.38);
    const c=document.createElement('canvas');c.width=512;c.height=72;const ctx=c.getContext('2d');
    ctx.fillStyle='#181818e8';ctx.fillRect(0,0,512,72);ctx.fillStyle='#f5f1e9';ctx.font='600 28px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(peer.display_name||'Player',256,36,490);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:true,transparent:true}));label.position.y=2.04;label.scale.set(2.5,.35,1);
    root.add(b,h,pointer,label);layer.add(root);const row={root,label,tex,limbs,phase:0,gait:0,x:peer.x,z:peer.z,yaw:peer.yaw};rows.set(peer.user_id,row);return row;
  }
  function remove(id,row){row.tex.dispose();row.label.material.dispose();layer.remove(row.root);rows.delete(id);}
  return {
    update(dt){
      const found=new Set();
      for(const peer of session.update()){
        if(world.tilePending(peer.x,peer.z))continue;
        const row=rows.get(peer.user_id)||add(peer);found.add(peer.user_id);
        const k=Math.min(1,Math.max(0,dt)*7),px=row.x,pz=row.z;
        if(Math.hypot(peer.x-row.x,peer.z-row.z)>25){row.x=peer.x;row.z=peer.z;}else{row.x+=(peer.x-row.x)*k;row.z+=(peer.z-row.z)*k;}
        const moved=Math.hypot(row.x-px,row.z-pz),speed=moved/Math.max(.001,dt||0);
        row.phase+=Math.min(.45,moved*5);row.gait+=(Math.min(1,speed/2)-row.gait)*k;
        for(const {hip,shoulder,side} of row.limbs){const swing=Math.sin(row.phase)*.55*row.gait*side;hip.rotation.x=swing;shoulder.rotation.x=-swing*.8;}
        row.yaw+=Math.atan2(Math.sin(peer.yaw-row.yaw),Math.cos(peer.yaw-row.yaw))*k;
        const y=world.groundAt(row.x,row.z);row.root.visible=Number.isFinite(y)&&!world.tilePending(row.x,row.z);
        row.root.position.set(row.x-world.origin.x,y,row.z-world.origin.z);row.root.rotation.y=row.yaw;
      }
      for(const [id,row] of rows)if(!found.has(id))remove(id,row);
    },
    dispose(){for(const [id,row] of rows)remove(id,row);body.dispose();head.dispose();arm.dispose();leg.dispose();pointerGeo.dispose();material.dispose();dark.dispose();skin.dispose();indicator.dispose();layer.removeFromParent();}
  };
}
