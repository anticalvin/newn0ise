// Bounded geometric occlusion for existing native practical spot emitters.
// Shadows subtract the light at the material, not by darkening a finished image.
// One perspective depth pass at most; point shadows (six views) deliberately
// excluded. Existing point lights remain an honest unoccluded approximation.
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export class PracticalShadow {
  constructor({mapSize=512,range=40,hysteresis=1.35}={}) {
    this.size=mapSize;this.range=range;this.hysteresis=hysteresis;this.chosen=null;
    this.configured=new WeakSet();
  }
  score(light,eye) {
    if(!light?.isSpotLight||!light.visible||!(light.intensity>.02)||!(light.distance>0))return 0;
    // World coordinates, including streamed parent transforms and camera origin.
    light.updateWorldMatrix(true,false);
    const m=light.matrixWorld.elements,dx=eye.x-m[12],dy=eye.y-m[13],dz=eye.z-m[14],q=dx*dx+dy*dy+dz*dz;
    const reach=Math.min(this.range,light.distance*1.35);
    if(q>reach*reach)return 0;
    return light.intensity/(q+4);
  }
  update(lights,eye,enabled=true) {
    let chosen=null,score=0;
    if(enabled&&eye) {
      for(const light of lights){const s=this.score(light,eye);if(s>score){chosen=light;score=s;}}
      // Retain the current emitter until the next one is appreciably more
      // important; avoids swapping maps when walking along a lamp boundary.
      const old=lights.includes(this.chosen)?this.score(this.chosen,eye):0;
      if(old>0&&old*this.hysteresis>=score)chosen=this.chosen;
    }
    if(this.chosen&&this.chosen!==chosen)this.release(this.chosen);
    for(const light of lights)if(light?.isSpotLight&&light!==chosen&&light.castShadow)this.release(light);
    if(chosen) {
      const sh=chosen.shadow;
      if(!this.configured.has(chosen)){
        sh.mapSize.set(this.size,this.size);sh.camera.near=.15;sh.bias=-.00035;sh.normalBias=.025;sh.radius=2;
        this.configured.add(chosen);
      }
      // SpotLightShadow maintains the frustum from the native distance and
      // cone angle. Do not mutate emitter energy, colour or material response.
      const far=clamp(chosen.distance,.5,65);
      if(sh.camera.far!==far){sh.camera.far=far;sh.camera.updateProjectionMatrix();}
      if(!chosen.castShadow){chosen.castShadow=true;sh.needsUpdate=true;}
    }
    this.chosen=chosen;return chosen;
  }
  release(light){light.castShadow=false;const sh=light.shadow;sh.dispose?.();sh.map=null;sh.mapPass=null;}
  off(){if(this.chosen)this.release(this.chosen);this.chosen=null;}
}
