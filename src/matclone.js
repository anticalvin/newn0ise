/* three.js copies a material's settings but not the shader work hung on it, so a cloned character lost its lips, pores, thread, fine lashes and wet eyes on the way into the game.
   This clone keeps them. Skin, eyes and cloth get their own set of numbers, because the builder goes on to dress somebody else with the originals. */
import {patchSkinShader,patchEyeShader} from './portrait.js';
import {patchCloth} from './clothshade.js';
const own=U=>{const o={};for(const [k,u] of Object.entries(U)){const v=u.value;o[k]={value:Array.isArray(v)?v.map(x=>x&&x.clone?x.clone():x):v&&v.isTexture?v:v&&v.clone?v.clone():v};}return o;};
export function cloneMaterial(THREE,m){
  const c=m.clone();
  if(m.skinU){c.skinU=own(m.skinU);patchSkinShader(THREE,c,c.skinU);}
  else if(m.eyeU){c.eyeU=own(m.eyeU);patchEyeShader(THREE,c,c.eyeU);}
  else if(m.cloth){c.cloth=own(m.cloth);if(m.clothBase)c.onBeforeCompile=c.clothBase=m.clothBase;patchCloth(c,c.cloth);}
  else if(Object.hasOwn(m,'onBeforeCompile')){c.onBeforeCompile=m.onBeforeCompile;if(Object.hasOwn(m,'customProgramCacheKey'))c.customProgramCacheKey=m.customProgramCacheKey;}
  return c;
}
