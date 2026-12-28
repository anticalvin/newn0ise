import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {foodMesh} from '../projects/templates/open-world/daily.js';
test('only existing Cold drink can receives shared async side label; preserve cap/bit geometry and fallback',()=>{
 let loads=0,img;
 globalThis.document={baseURI:'https://example.invalid/game/'};
 globalThis.Image=class{constructor(){img=this;loads++;}};
 try {
  const a=foodMesh('Cold drink'),b=foodMesh('Cold drink');
  assert.equal(loads,1);assert.equal(a.children.length,b.children.length);assert.equal(a.userData.bits.length,b.userData.bits.length);
  assert(Array.isArray(a.children[0].material));let [side,top,bottom]=a.children[0].material;
  assert.equal(side,b.children[0].material[0]);assert.equal(side.map,null);assert.equal(top.map,null);assert.equal(bottom.map,null);
  assert.match(img.src,/packaging-labels\/fizzytaxi\.png$/);img.naturalWidth=1024;img.naturalHeight=512;img.onload();
  assert.equal(side.map.image,img);assert.equal(side.color.getHex(),0xffffff);assert.equal(top.map,null);assert.equal(bottom.map,null);
  const other=foodMesh('Water');assert(!Array.isArray(other.children[0].material));assert.equal(loads,1);
  const png=fs.readFileSync(new URL('../assets/world/packaging-labels/fizzytaxi.png',import.meta.url));assert.equal(png.readUInt32BE(16),1024);assert.equal(png.readUInt32BE(20),512);
 }finally{delete globalThis.Image;delete globalThis.document;}
});
