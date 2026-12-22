import {DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping} from 'three';

const smooth=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
function lattice(x,y,seed){
  let n=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^seed;
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}
// Periodic in both directions so distant cliffs can use ordinary mip filtering.
function noise(u,v,m,n,seed){
  const x=u*m,y=v*n,i=Math.floor(x),j=Math.floor(y);
  const a=(i%m+m)%m,b=(j%n+n)%n,c=(a+1)%m,d=(b+1)%n;
  return mix(mix(lattice(a,b,seed),lattice(c,b,seed),smooth(x-i)),
    mix(lattice(a,d,seed),lattice(c,d,seed),smooth(x-i)),smooth(y-j));
}

export function capeRockTone(u,v){
  const outcrop=noise(u,v,7,6,229)-.5;
  const bedding=v+.093*(noise(u,v,4,5,191)-.5)+.036*(noise(u,v,12,10,419)-.5);
  const phase=7*bedding+.22*Math.sin(4*Math.PI*bedding);
  const bed=(Math.pow(.5+.5*Math.cos(2*Math.PI*phase),3)-.31)*(.30+.70*noise(u,v,5,4,227));
  const jointX=u+.03*(noise(u,v,9,7,857)-.5);
  const joints=noise(jointX,v,26,6,521)-.5;
  const weathering=noise(u,v,32,26,907)-.5;
  const grit=noise(u,v,51,51,107)-.5;
  return Math.max(.47,Math.min(1,.79+.28*outcrop+.23*joints+.11*weathering+.05*grit-.135*bed));
}

export function capeRockMap(mobile){
  const size=mobile?128:256;
  const pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,c=Math.round(255*capeRockTone((x+.5)/size,(y+.5)/size));
    pixels[i]=pixels[i+1]=pixels[i+2]=c;
    pixels[i+3]=255;
  }
  const texture=new DataTexture(pixels,size,size); // linear reflectance, not sRGB artwork
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.generateMipmaps=true;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.magFilter=LinearFilter;
  texture.anisotropy=mobile?2:4;
  texture.needsUpdate=true;
  return texture;
}
