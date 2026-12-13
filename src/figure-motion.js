// Preview the same humanoid mapping and procedural controller as Core without
// editing the source skeleton, its inverse bind matrices or its saved pose.
import * as THREE from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {Character} from './core/character.js';
import {prepareTemplate,instantiate} from './core/rigimport.js';

export async function motionPreview(human,scene) {
  const pose=human.S.pose;
  let root;
  try {
    human.pose('Relaxed');
    root=clone(human.root);
  } finally { human.pose(pose); }
  root.visible=true;
  const template=await prepareTemplate({root,name:'Preview',warnings:[]},{height:(human.S.stature||171)/100,solve:false});
  if(!template.rigged) throw Error(template.warnings[0]||'Cannot map this skeleton');
  const ch=new Character({});
  ch.useModel(instantiate(template,ch));
  const helper=new THREE.SkeletonHelper(ch.model.group);
  helper.material.depthTest=false;
  helper.renderOrder=100;
  helper.visible=false;
  scene.add(ch.root,helper);
  human.root.visible=false;
  let t=0,last=performance.now(),mode='Walk';
  return {
    ch,helper,
    select(name){mode=name;t=0;},
    update(now,rate){
      const dt=Math.max(0,Math.min(.05,(now-last)/1000))*rate;
      last=now;
      if(!dt)return;
      t+=dt;
      const speed=({Walk:1.7,Jog:3.6,Sprint:6.2})[mode]||0;
      const boxing=mode==='Box', time=t%2.4;
      const act=boxing?(time<.34?'jab':time>=.5&&time<.9?'cross':time>=1.1&&time<1.6?'hook':null):null;
      ch.reach=.5*Math.sin(t*1.4);ch.plant=Math.sin(ch.ph);
      ch.update(dt,{speed,vf:speed,onGround:true,stance:boxing?1:0,act,
        actT:act==='hook'?time-1.1:act==='cross'?time-.5:time,blocking:mode==='Guard',leanF:speed*.04});
    },
    dispose(){
      human.root.visible=true;
      scene.remove(ch.root,helper);
      helper.dispose();
      ch.model.group.traverse(n=>{if(n.isSkinnedMesh)n.skeleton.dispose();});
      ch.clearModel();
      ch.root.traverse(n=>n.geometry?.dispose());
      ch.mats.forEach(m=>m.dispose());
    }
  };
}
