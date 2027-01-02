import * as THREE from 'three';
let texture;
// A point sprite's footprint is circular rather than an opaque square.
// Existing particle colour, point size, lifetime, count and motion stay intact.
export function softPointMap(){
 if(texture)return texture;
 const n=32,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,r=Math.hypot((x+.5-n/2)/(n/2),(y+.5-n/2)/(n/2)),a=Math.max(0,Math.min(1,(1-r)/.46));
  data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*a*a*(3-2*a));
 }
 texture=new THREE.DataTexture(data,n,n);texture.name='Soft round particle sprite';texture.magFilter=texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;return texture;
}
