import * as THREE from 'three';
import {grassMatPixels} from './grass-blades.js';
// Lazily shared by editable terrain and streamed land; context restoration
// can reupload the original texels. No network, per-tile duplication or atlas.
let texture;
export function grassSurface() {
 if(texture)return texture;
 texture=new THREE.DataTexture(grassMatPixels(),512,512,THREE.RGBAFormat);
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.generateMipmaps=true;
 texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
 texture.anisotropy=4;texture.needsUpdate=true;
 return texture;
}
