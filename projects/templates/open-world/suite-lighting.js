// The Bree penthouse shares the city scene, but its glass-enclosed rooms
// cannot receive full outdoor hemisphere/IBL and direct sun through a roof.
// Keep the city and terrace unchanged; filter only suite-local fragments.
import * as THREE from 'three';
export const SUITE_ENVELOPE=Object.freeze({half:6.6,front:4.87,back:-7.90,top:5.74});
export function suiteInside(u,v,y=1.6){return Math.abs(u)<SUITE_ENVELOPE.half&&v>SUITE_ENVELOPE.back&&v<SUITE_ENVELOPE.front&&y>=-.08&&y<SUITE_ENVELOPE.top;}
const vertex=`
uniform mat4 uSuiteInverse;
varying vec3 vSuiteRoom;
`;
const fragment=`
uniform mat4 uSuiteInverse;
uniform float uSuiteLightDay, uSuiteLightMix;
varying vec3 vSuiteRoom;
float suiteRoom(){
  vec3 p=vSuiteRoom;
  return step(abs(p.x),6.65)*step(-7.94,p.z)*step(p.z,4.90)*step(-.08,p.y)*step(p.y,5.76)*uSuiteLightMix;
}
float suiteWindowDistance(vec3 p){
  return max(0.,min(6.6-abs(p.x),4.87-p.z));
}
// Ray to actual envelope exit. Allow sun through the side/front glazing
// or open portals, not opaque rear wall, ceiling or floor. Scene shadows
// still apply to this energy and handle partitions on shadow-enabled tiers.
float suiteSun(vec3 viewDirection){
  float mask=suiteRoom();if(mask<=0.)return 1.;
  vec3 d=normalize(mat3(uSuiteInverse)*inverseTransformDirection(viewDirection,viewMatrix));
  vec3 p=vSuiteRoom;
  float tx=abs(d.x)<.0001?1.e6:((d.x>0.?6.65:-6.65)-p.x)/d.x;
  float tz=abs(d.z)<.0001?1.e6:((d.z>0.?4.90:-7.94)-p.z)/d.z;
  float ty=abs(d.y)<.0001?1.e6:((d.y>0.?5.74:0.)-p.y)/d.y;
  tx=tx<-.03?1.e6:max(0.,tx);tz=tz<-.03?1.e6:max(0.,tz);ty=ty<-.03?1.e6:max(0.,ty);
  float t=min(tx,min(tz,ty));
  vec3 q=p+d*t;
  float vertical=smoothstep(.05,.20,q.y)*(1.-smoothstep(5.55,5.72,q.y));
  float through=0.;
  if(tx<ty&&tx<=tz){
    through=vertical*smoothstep(-7.92,-7.72,q.z)*(1.-smoothstep(4.76,4.88,q.z));
  }else if(tz<ty&&tz<tx&&d.z>0.){
    through=vertical*(1.-smoothstep(6.48,6.62,abs(q.x)));
  }
  return mix(1.,mix(.018,.76,through),mask);
}
`;
export function suiteLighting(group){
  const U={uSuiteInverse:{value:new THREE.Matrix4()},uSuiteLightDay:{value:1},uSuiteLightMix:{value:1}};
  const patched=new WeakSet(),meshes=new WeakSet();
  const sync=()=>{group.updateWorldMatrix(true,false);U.uSuiteInverse.value.copy(group.matrixWorld).invert();};
  function material(m){
    if(!m||patched.has(m)||!(m.isMeshStandardMaterial||m.isMeshBasicMaterial))return;
    patched.add(m);
    const before=m.onBeforeCompile,cache=m.customProgramCacheKey.bind(m),key=cache();
    m.onBeforeCompile=function(shader,renderer){
      before?.call(this,shader,renderer);Object.assign(shader.uniforms,U);
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\n'+vertex).replace('#include <project_vertex>',`
        vec4 suiteWorld=vec4(transformed,1.);
        #ifdef USE_BATCHING
          suiteWorld=batchingMatrix*suiteWorld;
        #endif
        #ifdef USE_INSTANCING
          suiteWorld=instanceMatrix*suiteWorld;
        #endif
        vSuiteRoom=(uSuiteInverse*modelMatrix*suiteWorld).xyz;
        #include <project_vertex>`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+fragment);
      if(m.isMeshStandardMaterial){
        // Copy Three's existing chunk; alter directional lights only, without
        // dimming motivated point lamps or changing the exterior renderer.
        const lit=THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n directLight.color *= suiteSun(directLight.direction);').replace('getSunLightInfo( sunLight, directLight );','getSunLightInfo( sunLight, directLight );\n directLight.color *= suiteSun(directLight.direction);');
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',lit).replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          float suiteMask=suiteRoom();
          if(suiteMask>0.){
            float suiteFill=mix(.19,.31,uSuiteLightDay)+.30*exp(-suiteWindowDistance(vSuiteRoom)/2.8)*uSuiteLightDay;
            reflectedLight.indirectDiffuse*=mix(1.,suiteFill,suiteMask);
            reflectedLight.indirectSpecular*=mix(1.,.42+.18*uSuiteLightDay,suiteMask);
          }
        `);
      }else{
        // Built-in glow surfaces (not TV playback or external glass) stay
        // readable without becoming flat white rectangles at night.
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb *= mix(1.,.63,suiteRoom());');
      }
    };
    m.customProgramCacheKey=()=>key+'|bree-room-local-1';m.needsUpdate=true;
  }
  function attach(root){
    root.traverse(o=>{
      if(!o.isMesh||meshes.has(o)||o.name==='Suite television display'||o.name==='Roof pool'||o.name==='Suite clear glazing')return;
      meshes.add(o);for(const m of [].concat(o.material||[]))material(m);
    });
  }
  return {attach,sync,update(day){U.uSuiteLightDay.value=THREE.MathUtils.clamp(day??1,0,1);sync();},setProofMix(value){U.uSuiteLightMix.value=THREE.MathUtils.clamp(value,0,1);}};
}
