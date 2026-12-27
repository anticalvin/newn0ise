import fs from 'node:fs';
import assert from 'node:assert/strict';
const root=process.argv[2]||'.';
const L={'hairline.js':'src/hx/hairline.js','groom.js':'src/hx/groom.js','portrait.js':'src/portrait.js','hair-runtime.js':'src/hx/hair-runtime.js','human.js':'src/human.js','human.json':'assets/human/human.json','human.bin':'assets/human/human.bin'};
const resolve=p=>fs.existsSync(root+'/'+L[p])?root+'/'+L[p]:root+'/'+p;
const read=p=>fs.readFileSync(resolve(p),'utf8');
const sources={hairline:read('hairline.js'),groom:read('groom.js'),portrait:read('portrait.js'),runtime:read('hair-runtime.js'),human:read('human.js')};
const load=txt=>import('data:text/javascript;base64,'+Buffer.from(txt).toString('base64'));
const hairline=await load(sources.hairline);
const groom=await load(sources.groom.replace("import {rng} from '../hair-groom.js';","const rng=()=>{throw Error('Unexpected RNG use in deterministic fields')};"));
const m=JSON.parse(read('human.json')), b=fs.readFileSync(resolve('human.bin'));
const buf=b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),P=new Float32Array(buf,m.base,m.nv*3),vm=new Uint16Array(buf,m.vmap,m.n);
const avg=n=>{let h=m.bones.find(b=>b.n===n).h,o=[0,0,0];for(const i of h)for(let c=0;c<3;c++)o[c]+=P[i*3+c]/h.length;return o;};
const a=avg('eye.L'),d=avg('eye.R'),ip=Math.hypot(...a.map((x,i)=>x-d[i])),off=-Math.min(...Array.from({length:m.nvBody},(_,i)=>P[i*3+1])),pos=new Float32Array(m.n*3),FB=new Float32Array(m.n*3);
for(let i=0;i<m.n;i++)for(let c=0;c<3;c++){pos[i*3+c]=(P[vm[i]*3+c]+(c===1?off:0))*.1;FB[i*3+c]=(P[vm[i]*3+c]-(a[c]+d[c])/2)/ip;}
class Attr{constructor(a,n){this.array=a;this.itemSize=n;this.count=a.length/n;this.version=0;}setUsage(){return this;}setXYZ(i,x,y,z){this.array.set([x,y,z],i*this.itemSize);}setW(i,w){this.array[i*this.itemSize+3]=w;}getW(i){return this.array[i*this.itemSize+3];}getX(i){return this.array[i*this.itemSize];}getY(i){return this.array[i*this.itemSize+1];}getZ(i){return this.array[i*this.itemSize+2];}}
const THREE={BufferAttribute:Attr,DynamicDrawUsage:0};
const vec=p=>({x:p[0]*.1,y:(p[1]+off)*.1,z:p[2]*.1,distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)}});
const geo={attributes:{position:new Attr(pos,3)},setAttribute(k,v){this.attributes[k]=v;}};
const start=sources.portrait.indexOf('const sstep='),end=sources.portrait.indexOf('/* Skin.',start);
const skinZones=new Function('earSet',sources.portrait.slice(start,end).replace('export function skinZones','function skinZones')+'\nreturn skinZones;')(hairline.earSet);
skinZones(THREE,geo,vec(a),vec(d),vm,FB);
const z=geo.attributes.skinZone,orig=new Float32Array(z.array),f=geo.attributes.faceCoord,headFrame=groom.headFrameOf(pos);
const H={body:{geometry:geo},portrait:{uniforms:{uScalp:{value:0},uScalpCol:{value:{setRGB(...v){this.rgb=v}}}}}};
const hf=sources.runtime.slice(sources.runtime.indexOf('function scalpTint(){'),sources.runtime.indexOf('function refreshGuides(){'));
const hid=groom.defaultHairIdentity({seed:4,type:'wavy',eu:7.3,pheo:.35,recession:.12,temple:.55});
new Function('H','headFrame','hid','scalpField','pigmentRGB','F','groom',hf+'\nscalpTint();')(H,headFrame,hid,groom.scalpField,groom.pigmentRGB,{N:2},{lengths:[.05,.08]});
const mutated=new Float32Array(z.array);let changed=0,earNear=0,nearChanged=0,crossClear=0,crossBlocked=0,rootMaskChanged=0,mean=0,relevant=0,relevantBlocked=0,affected=[];
for(let i=0;i<m.n;i++){
 const o=orig[i*4+3],n=mutated[i*4+3],x=f.getX(i),y=f.getY(i),zz=f.getZ(i);
 if(Math.abs(o-n)>1e-6)changed++;
 if(o<.1){earNear++;if(Math.abs(o-n)>1e-6)nearChanged++;}
 if(o<.055&&n>=.055)crossClear++;
 if(o>=.055&&n<.055)crossBlocked++;if(Math.abs(x)>.8&&y>-2.4&&y<2.6){relevant++;if(o>=.055&&n<.055)relevantBlocked++;}
 const u=hairline.hairlineAt(x,y,zz,{ln:hairline.HAIRLINES.Natural},o);
 const v=hairline.hairlineAt(x,y,zz,{ln:hairline.HAIRLINES.Natural},n);
 if(Math.abs(u-v)>.1){rootMaskChanged++;mean+=Math.abs(u-v);affected.push({vertex:i,face:[x,y,zz],earDistance:o,legacyDensity:n,referenceCoverage:u,after:v});}
}
assert(changed>1000&&rootMaskChanged>0);
console.log(JSON.stringify({vertices:m.n,earVertices:hairline.earSet(vm,FB).length,changedEarDistanceChannel:changed,nearEarVertices:earNear,changedNearEarVertices:nearChanged,crossedEarClearanceAsClear:crossClear,crossedEarClearanceAsBlocked:crossBlocked,relevantSideHeadVertices:relevant,relevantSideHeadClearanceFalseBlocked:relevantBlocked,currentCpuHairlineMaskChangedMoreThanPointOne:rootMaskChanged,meanChangedCoverage:mean/rootMaskChanged,seededLegacyScalpColor:H.portrait.uniforms.uScalpCol.value.rgb,exampleAffected:affected.slice(0,6),note:'Real packed base positions + source skinZones and scalpTint; CPU field, not a full browser shader render or user character.'},null,2));
