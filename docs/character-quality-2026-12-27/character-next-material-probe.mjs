// Native Three test of latest BuilderChars' cloneMaterial. This is a synthetic texture owner probe, not a rendered scene.
// node character-next-material-probe.mjs /path/to/newn0ise
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const root=resolve(process.argv[2]||'.'),require=createRequire(pathToFileURL(join(root,'package.json'))),T=require('three');
const {patchEyeShader,patchSkinShader,skinUniforms}=await import(pathToFileURL(join(root,'src/portrait.js')));
const {cloneMaterial}=await import(pathToFileURL(join(root,'src/matclone.js')));
const canvas={width:512,height:256,painted:'brown'},map=new T.CanvasTexture(canvas);
const u={uEye:{value:new T.Vector3(48,17,1)},uPar:{value:1},uSz:{value:new T.Vector2(512,256)}};
const original=new T.MeshPhysicalMaterial({map});patchEyeShader(T,original,u);
const clone=cloneMaterial(T,original),skin=new T.MeshPhysicalMaterial();patchSkinShader(T,skin,skinUniforms(T));const cs=cloneMaterial(T,skin);
const shader=()=>({vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader,uniforms:{}});
const es=shader(),ss=shader();clone.onBeforeCompile(es);cs.onBeforeCompile(ss);
u.uEye.value.x=64;canvas.painted='blue';original.map.needsUpdate=true;
console.log(JSON.stringify({eyeHook:es.fragmentShader.includes('eyeReflection'),skinHook:ss.fragmentShader.includes('rootCover'),eyeUniformIndependent:clone.eyeU.uEye.value.x===48,skinUniformIndependent:cs.skinU.uLip.value!==skin.skinU.uLip.value,mapShared:clone.map===original.map,sourceShared:clone.map.source===original.map.source,imageShared:clone.map.image===original.map.image,oldCloneAfterSourceRedraw:clone.map.image.painted},null,2));
