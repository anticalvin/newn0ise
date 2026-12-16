// A damped spring per garment driven by its attachment point. Offsets are
// preview-only. Neither the fitted mesh nor its inverse binds are modified.
export function createFabricMotion(THREE,H){
  const states=new Map(),point=new THREE.Vector3();
  const anchors=Object.fromEntries(['spine02','spine05'].map(name=>[name,H.bones.find(b=>b.name===name)]));
  function reset(){
    for(const [mesh,s] of states)mesh.material.fabricOffset.value.setScalar(0);
    states.clear();
  }
  function step(dt){
    for(const mesh of states.keys())if(!mesh.parent)states.delete(mesh);
    for(const slot of ['top','outer','bottom','suit']){
      const mesh=H.slotMesh(slot),uniform=mesh?.material.fabricOffset;
      const anchor=anchors[slot==='bottom'?'spine05':'spine02'];
      if(!uniform||!anchor)continue;
      anchor.getWorldPosition(point);
      let s=states.get(mesh);
      if(!s){
        s={last:point.clone(),velocity:new THREE.Vector3(),offset:uniform.value};
        states.set(mesh,s);
      }
      const fabric=H.S.mat?.[slot]?.fabric||mesh.name;
      const w=/denim|leather|jeans|trouser/.test(fabric)?24:/wool|knit|sweater/.test(fabric)?17:13;
      const q=s.offset;
      if(point.distanceToSquared(s.last)>.0025){q.setScalar(0);s.velocity.setScalar(0);}
      else q.addScaledVector(s.last,.42).addScaledVector(point,-.42);
      s.last.copy(point);
      for(let left=Math.min(dt,.05);left>0;left-=.008){
        const h=Math.min(.008,left);
        s.velocity.addScaledVector(q,-w*w*h);
        s.velocity.y-=.34*h;
        s.velocity.multiplyScalar(Math.exp(-1.22*w*h));
        q.addScaledVector(s.velocity,h).clampLength(0,.004);
      }
    }
  }
  return {step,reset};
}
