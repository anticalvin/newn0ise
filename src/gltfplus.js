/* glTF loader extras for the 3D page, so downloaded models keep their textures.
   Why models came in white: three.js r187 dropped KHR_materials_pbrSpecularGlossiness (the material model many older Sketchfab downloads still use),
   so those materials fell back to plain white. It also ships no KTX2 (Basis) reader unless one is attached. Both are added here.
   specGloss: diffuseFactor/diffuseTexture become the base colour (sRGB), glossiness becomes roughness (1 - glossiness), metalness 0.
   Approximated: the specular colour and the glossiness texture are not used, so shiny metals come out as satin plastic. */
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
export const BASIS_PATH='https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/basis/';
const SG='KHR_materials_pbrSpecularGlossiness';
export function specGlossPlugin(THREE){
  return function(parser){return{
    name:SG,
    getMaterialType(i){const d=parser.json.materials[i];return d&&d.extensions&&d.extensions[SG]?THREE.MeshStandardMaterial:null;},
    extendMaterialParams(i,p){
      const d=parser.json.materials[i],e=d&&d.extensions&&d.extensions[SG];if(!e)return Promise.resolve();
      const f=e.diffuseFactor||[1,1,1,1],job=[];
      p.color=new THREE.Color().setRGB(f[0],f[1],f[2],THREE.LinearSRGBColorSpace);p.opacity=f[3];
      if(e.diffuseTexture)job.push(parser.assignTexture(p,'map',e.diffuseTexture,THREE.SRGBColorSpace));
      p.metalness=0;const g=e.glossinessFactor!==undefined?e.glossinessFactor:1;p.roughness=e.specularGlossinessTexture?Math.min(.85,Math.max(.35,1-g)):Math.max(.05,1-g);
      return Promise.all(job);
    }};};
}
/* every loader the studio uses goes through here: the spec/gloss plugin and a KTX2 reader (when a renderer exists to ask what the GPU supports) */
export function extendGltfLoader(THREE,loader,{manager,renderer}={}){
  loader.register(specGlossPlugin(THREE));
  try{if(renderer){const k=new KTX2Loader(manager).setTranscoderPath(BASIS_PATH).detectSupport(renderer);loader.setKTX2Loader(k);}}catch(e){console.warn('KTX2 textures are not available:',e.message);}
  return loader;
}
/* how many materials ended up with a texture */
export function textureReport(root){
  const mats=new Set();let textured=0;
  root.traverse(n=>{if(!n.isMesh)return;(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{if(!m||mats.has(m))return;mats.add(m);if(m.map||m.emissiveMap||m.normalMap)textured++;});});
  return {materials:mats.size,textured};
}
