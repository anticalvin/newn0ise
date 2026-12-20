// Adds land cover and built-up density to the distant backdrop (capetown/horizon.json) so far districts read as places, not as bare green with a few white boxes.
// Per 83 m sample (the same 13x13 grid as `relief`): three bytes, kind / building cover / mean building height. Reads tiles only; never rewrites them.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {landMask} from '../../projects/templates/open-world/terrain.js';
const root=new URL('../../data/world/za/',import.meta.url), mpath=new URL('manifest.json',root);
const manifest=JSON.parse(fs.readFileSync(mpath)), region=manifest.regions.capetown;
const horizon=JSON.parse(fs.readFileSync(new URL(region.horizon.file,root)));
const KIND={residential:1,commercial:2,industrial:3,park:4,pitch:4,grass:5,wood:6,scrub:7,rock:8,beach:9,water:10};
const land={};let built=0;
for(const [key,entry] of Object.entries(region.tiles)){
  const t=JSON.parse(fs.readFileSync(new URL(entry.file,root)));
  const mask=landMask(t), n=t.grid+1, stride=t.grid/12;
  const area=new Float32Array(144), hsum=new Float32Array(144), cnt=new Float32Array(144), cell=t.size/12;
  for(const b of t.buildings){
    const p=b.p; let A=0,cx=0,cz=0; const m=p.length/2;
    for(let i=0;i<m;i++){const j=(i+1)%m,x0=p[i*2]/10,z0=p[i*2+1]/10,x1=p[j*2]/10,z1=p[j*2+1]/10;A+=x0*z1-x1*z0;cx+=x0;cz+=z0;}
    A=Math.abs(A)/2; cx/=m; cz/=m;
    const ci=Math.min(11,Math.max(0,Math.floor(cx/cell))), cj=Math.min(11,Math.max(0,Math.floor(cz/cell))), k=cj*12+ci;
    area[k]+=A; hsum[k]+=(b.h||6)*A; cnt[k]++;
  }
  const out=new Uint8Array(169*3);
  for(let j=0;j<=12;j++)for(let i=0;i<=12;i++){
    let a=0,h=0,c=0;   // a vertex takes the mean of the (up to four) cells that touch it
    for(const [di,dj] of [[-1,-1],[0,-1],[-1,0],[0,0]]){const ci=i+di,cj=j+dj;if(ci<0||cj<0||ci>11||cj>11)continue;const k=cj*12+ci;a+=area[k];h+=hsum[k];c++;}
    const cover=Math.min(1,a/(c*cell*cell)/0.55), mean=a>0?h/a:0, o=(j*13+i)*3;
    out[o]=KIND[mask[Math.round(j*stride)*n+Math.round(i*stride)]]||0;
    out[o+1]=Math.round(cover*255); out[o+2]=Math.min(255,Math.round(mean*4));
    if(cover>0.04)built++;
  }
  land[key]=Buffer.from(out).toString('base64');
}
horizon.land=land;
const bytes=Buffer.from(JSON.stringify(horizon));
fs.writeFileSync(new URL(region.horizon.file,root),bytes);
region.horizon.bytes=bytes.length;region.horizon.sha256=createHash('sha256').update(bytes).digest('hex');
fs.writeFileSync(mpath,JSON.stringify(manifest,null,1));
console.log({tiles:Object.keys(land).length,builtSamples:built,bytes:bytes.length});
