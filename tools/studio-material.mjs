// Studio image → repeatable game maps. Colour is sRGB; data maps are linear.
import fs from 'node:fs';
import path from 'node:path';
import {deflateSync} from 'node:zlib';
import {readPNG} from './film/env.mjs';
import {encodePNG} from '../src/model/png.js';

const byte = x => Math.min(255,Math.max(0,Math.round(x)));
const png = (data,n) => encodePNG(data,n,n,deflateSync);
function readImage(bytes) {
  const b=Buffer.from(bytes);
  if (b.length<33 || b.readUInt32BE(16)*b.readUInt32BE(20)>16777216) throw Error('Use a PNG up to 16 MP');
  const image=readPNG(b);
  if (!image?.w || !image.h) throw Error('Expected an 8-bit, non-interlaced PNG');
  return image;
}
export function surface(bytes,{size=512,roughness=.55,metal=0,relief=2,variation=.25,tile=false,heightMap,metalMap,roughMap}={}) {
  if (![64,128,256,512,1024,2048].includes(size)) throw Error('Use a power of two from 64 to 2048');
  for (const [name,x] of Object.entries({roughness,metal,variation,relief}))
    if (!(Number.isFinite(x)&&x>=0&&x<=(name==='relief'?30:1))) throw Error('Invalid '+name);
  const n=size, len=n*n, color=new Uint8Array(len*3), height=new Float32Array(len);
  const normal=new Uint8Array(len*3), orm=new Uint8Array(len*3), gray=new Uint8Array(len*3);
  // Mirrored quadrants preserve exact edge continuity. Default preserves lettering.
  function resample(data, rgb) {
    const {w,h,rgba}=readImage(data), out=rgb?color:new Float32Array(len);
    const axis=(i,m)=>Math.min(m-1,Math.floor((tile?Math.abs(2*(i+.5)/n-1):(i+.5)/n)*m));
    for (let y=0;y<n;y++) for(let x=0;x<n;x++) {
      const i=y*n+x,k=4*(axis(y,h)*w+axis(x,w)),a=rgba[k+3]/255;
      if(rgb) for(let c=0;c<3;c++) out[i*3+c]=byte(rgba[k+c]*a);
      else out[i]=a*(.2126*rgba[k]+.7152*rgba[k+1]+.0722*rgba[k+2])/255;
    }
    return out;
  }
  resample(bytes,true);
  const rough=roughMap&&resample(roughMap), metallic=metalMap&&resample(metalMap);
  if(heightMap) height.set(resample(heightMap));
  else for(let i=0;i<len;i++) height[i]=(.2126*color[i*3]+.7152*color[i*3+1]+.0722*color[i*3+2])/255;
  const at=(x,y)=>height[((y+n)%n)*n+(x+n)%n];
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const i=y*n+x, k=i*3, h=height[i];
    const dx=relief*(at(x-1,y)-at(x+1,y)),dy=relief*(at(x,y+1)-at(x,y-1)),z=127.5/Math.hypot(dx,dy,1);
    normal[k]=byte(127.5+dx*z); normal[k+1]=byte(127.5+dy*z); normal[k+2]=byte(127.5+z);
    let cavity=0;
    for(const r of [1,3,9]) cavity+=Math.max(0,(at(x+r,y)+at(x-r,y)+at(x,y+r)+at(x,y-r))/4-h);
    orm[k]=byte(255*(1-Math.min(.8,cavity*relief/6)));
    orm[k+1]=byte(255*(rough?rough[i]:roughness+variation*(.5-h)));
    orm[k+2]=byte(255*(metallic?metallic[i]:metal));
    gray[k]=gray[k+1]=gray[k+2]=byte(255*h);
  }
  return {size,color,normal,orm,height:gray};
}
export function writePack(dir, maps) {
  const files={};
  for (const name of ['color','normal','orm','height']) files[name+'.png']=png(maps[name],maps.size);
  fs.mkdirSync(path.dirname(dir),{recursive:true});
  fs.mkdirSync(dir);
  for(const [name,data] of Object.entries(files)) fs.writeFileSync(path.join(dir,name),data);
  fs.writeFileSync(path.join(dir,'material.json'),JSON.stringify({format:'n0-material-1',size:maps.size,
    color:'sRGB',normal:'OpenGL',orm:['occlusion','roughness','metalness']},null,2)+'\n');
}
export function readPack(dir) {
  const {format,size}=JSON.parse(fs.readFileSync(path.join(dir,'material.json'),'utf8'));
  if(format!=='n0-material-1'||![64,128,256,512,1024,2048].includes(size)) throw Error('Invalid Studio material pack');
  const maps={size};
  for(const key of ['color','normal','orm']) {
    const {w,h,rgba}=readImage(fs.readFileSync(path.join(dir,key+'.png')));
    if(w!==size||h!==size) throw Error('Incorrect dimensions for '+key);
    const rgb=maps[key]=new Uint8Array(w*h*3);
    for(let i=0;i<w*h;i++) for(let j=0;j<3;j++) rgb[i*3+j]=rgba[i*4+j];
  }
  return maps;
}
