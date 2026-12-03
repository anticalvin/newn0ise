// Rebuilds studio-app/vendor/three.mjs: the few three.js pieces Studio's Spatial renderer uses, tree-shaken from node_modules/three (pinned in package.json).
// node tools/build-studio-three.mjs
import {build} from 'esbuild';
import fs from 'node:fs';
const entry=`export {DirectionalLight,HemisphereLight,LinearFilter,Mesh,MeshStandardMaterial,NeutralToneMapping,PMREMGenerator,PerspectiveCamera,RGBAFormat,Scene,SRGBColorSpace,TorusGeometry,UnsignedByteType,Vector2,WebGLRenderTarget,WebGLRenderer,
  BufferGeometry,BufferAttribute,Texture,RepeatWrapping,DoubleSide,FrontSide} from 'three';
export {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
export {TransformControls} from 'three/addons/controls/TransformControls.js';`;
fs.mkdirSync('tmp',{recursive:true});fs.writeFileSync('tmp/studio-three-entry.mjs',entry);
await build({entryPoints:['tmp/studio-three-entry.mjs'],outfile:'studio-app/vendor/three.mjs',bundle:true,minify:true,format:'esm',target:'es2022',legalComments:'none',logLevel:'info'});
fs.rmSync('tmp/studio-three-entry.mjs');
