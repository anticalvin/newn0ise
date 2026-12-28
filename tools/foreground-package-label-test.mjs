import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as THREE from 'three';
import {shopGlass} from '../projects/templates/open-world/shopdepth.js';
import {foregroundShelfUV,shelfArtFor,shelfRoomFromCell} from '../projects/templates/open-world/package-art.js';
const compile=m=>{const s={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};m.onBeforeCompile(s);return s;};
test('all 28 actual atlas rects map foreground product faces, no neighboring cells or other rooms',()=>{
 const seen=new Set();for(let n=0;n<24;n++)for(let row=0;row<4;row++)for(let i=0;i<2;i++){
  const a=foregroundShelfUV(3,row,n,i,.68,0,0),b=foregroundShelfUV(3,row,n,i,.68,1,1);seen.add(a.id);assert.equal(a.id,b.id);
  const x=a.cell%4*256,y=Math.floor(a.cell/4)*256;assert(Math.abs(a.uv[0]*1024-(x+21.5))<1e-8);assert(Math.abs(b.uv[0]*1024-(x+233.5))<1e-8);assert(Math.abs((1-a.uv[1])*2048-(y+249.5))<1e-8);assert(Math.abs((1-b.uv[1])*2048-(y+6.5))<1e-8);
 }
 assert.equal(seen.size,28);for(let room=0;room<8;room++)assert.equal(shelfRoomFromCell((room%4)/4,1-(Math.floor(room/4)+1)/2),room);for(let k=0;k<8;k++)if(k!==3)assert.equal(foregroundShelfUV(k,1,2,0,.3,.5,.5),null);
 const png=fs.readFileSync(new URL('../assets/world/packaging-shelf.png',import.meta.url));assert.equal(png.readUInt32BE(16),1024);assert.equal(png.readUInt32BE(20),2048);
});
test('actual material uses one shared ready-gated foreground texture, stable fallback and room 3 only',()=>{
 let loads=0,im;globalThis.document={baseURI:'https://example.invalid/game/'};globalThis.Image=class {constructor(){im=this;loads++;}};
 try{const bg=new THREE.Texture(),a=shopGlass(bg),b=shopGlass(bg),s=compile(a),t=compile(b);assert.equal(loads,1);assert.equal(s.uniforms.uFrontLabelsReady.value,0);assert.equal(s.uniforms.uFrontLabelsReady,t.uniforms.uFrontLabelsReady);assert.equal(s.uniforms.uFrontLabels,t.uniforms.uFrontLabels);
 assert.match(s.fragmentShader,/bool labeled = labelRoom == 3\. && uFrontLabelsReady > \.5/);assert.match(s.fragmentShader,/textureGrad\(uFrontLabels,uv,sx,sy\)/);assert.match(s.fragmentShader,/!labeled && inl/);assert.equal(a.map,bg);
 im.naturalWidth=1024;im.naturalHeight=2048;im.onload();assert.equal(s.uniforms.uFrontLabelsReady.value,1);assert.equal(s.uniforms.uFrontLabels.value.image,im);assert.equal(b.map,bg);assert.match(a.customProgramCacheKey(),/front-labels/);
 }finally{delete globalThis.Image;delete globalThis.document;}
});
