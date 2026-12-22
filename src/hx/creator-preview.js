import {createFabricMotion} from './fabric-motion.js';
import * as THREE from 'three';
import {createHairRuntime} from './hair-runtime.js';
import {createEnvironment} from './env.js';
import {createStance} from './living.js';
import {createGaze,stepGaze} from './gaze.js';
import {createFaceDriver} from './face.js';
import {createPhysiology,stepPhysiology} from './physiology.js';

// The editor owns the clock. The saved expression and pose remain authoring data.
export function createPreview(H,scene,camera,key,rim,mobile){
  const cloth=createFabricMotion(THREE,H);
  const phys=createPhysiology(3),body=createStance(H,phys),gaze=createGaze(5),face=createFaceDriver({H});
  const env=createEnvironment({seed:3,wind:{dir:[1,0,-.35],speed:0,gust:.6,turbulence:.35}});
  const eye=s=>H.bones.find(b=>b.name==='eye.'+s),l=eye('L'),r=eye('R');
  const left=new THREE.Vector3(),right=left.clone(),head=left.clone(),forward=new THREE.Vector3(0,0,1);
  let hair,config,stamp='',last=0,playing=false,fallback;
  function release(){
    if(playing){cloth.reset();playing=false;H.pose(H.S.pose);H.expr();}
  }
  function clear(){
    if(hair){hair.dispose();hair=null;stamp='';if(fallback)fallback.visible=true;H.setTier(H.portrait.tier);}
  }
  function tick(now,idle,quality,acting=false){ /* acting: a performance owns the body, only the face lives */
    const s=H.S,dt=last?Math.max(0,Math.min(.05,(now-last)/1000)):1/60;last=now;
    if(idle){
      playing=true;
      stepPhysiology(phys,dt,{speed:0,temperature:20});
      l.getWorldPosition(left);r.getWorldPosition(right);
      // Let the viewer orbit into profile without the model chasing the lens.
      head.copy(camera.position).sub(left).normalize();
      const attention=THREE.MathUtils.smoothstep(head.z,.52,.95);
      head.lerpVectors(forward,head,attention).add(left);
      const gz=stepGaze(gaze,dt,{target:head.toArray(),eyeL:left.toArray(),eyeR:right.toArray(),headFwd:[0,0,1],luminance:180,exertion:phys.exertion});
      if(!acting)body.stance(dt,gz);
      const saved=s.expr;
      try{face.update(dt,gz,phys);}finally{s.expr=saved;}
      H.root.updateMatrixWorld(true);
      if(quality==='Low'||(s.cloth?.on!==false))cloth.reset();else cloth.step(dt); /* live cloth (cloth-live.js) replaces the small offset spring */
    }else release();
    const g=s.liveHair;
    if(!g||quality==='Low'||s.head.style!=='none'){clear();return playing;}
    const next=[s.base,s.seed,s.hair.color,g.cut,g.type,g.recession,g.length,H.measure.version,quality].join('/');
    if(stamp!==next){
      clear();
      config={...g,base:s.base,beard:g.beard||'clean',gravity:g.gravity??1,tint:s.hair.color==='#ffffff'?null:s.hair.color};
      hair=createHairRuntime({H,scene,mobile:mobile||quality==='High',env,state:config});
      hair.setupHair();stamp=next;
    }
    fallback=H.root.getObjectByName(s.hair.style);
    if(fallback)fallback.visible=false;
    config.wind=g.wind??0;config.wisps=g.wisps;config.wet=g.wet;config.clump=g.clump;env.wind.speed=config.wind;env.step(dt);
    hair.stepHair(dt);hair.light(key,rim,l.getWorldPosition(head));
    return true;
  }
  return {tick,release,clear,dispose(){clear();release();}};
}
