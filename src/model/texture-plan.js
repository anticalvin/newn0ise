// Explicit opt-in material bake sizes. No file I/O, no automatic resolution
// changes, and no mutation of a model's authored material or UV specification.
import { hasPattern, checkCoatMicroSize } from './surfaces.js';
export const TEXTURE_PLAN_SCHEMA='n0ise.texture-plan.v1';
export const TEXTURE_PLAN_LIMITS=Object.freeze({materials:256,nameLength:256,minSize:64,maxSize:2048,mapTexels:80_000_000});
const validSize=n=>Number.isInteger(n)&&n>=TEXTURE_PLAN_LIMITS.minSize&&n<=TEXTURE_PLAN_LIMITS.maxSize;
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);

// Conservative map count: every pattern may have colour, ORM and normal, and
// weathered coating may have a fourth combined coverage/roughness map.
const mapCount=m=>hasPattern(m)?3+(m.coat&&m.pattern.weather?1:0)+(m.pattern.coatMicro?1:0):0;

export function resolveTexturePlan(result,plan,{baseSize=512,textures=true}={}) {
  if(plan==null)return null;
  const L=TEXTURE_PLAN_LIMITS;
  if(!textures)throw new Error('A texture plan cannot be used with textures disabled.');
  if(!validSize(baseSize))throw new Error('Texture plan base size must be an integer from 64 to 2048.');
  if(!plain(plan)||plan.schema!==TEXTURE_PLAN_SCHEMA||Object.keys(plan).some(k=>!['schema','materials'].includes(k))||!Array.isArray(plan.materials)||!plan.materials.length||plan.materials.length>L.materials)throw new Error('Texture plan needs schema "'+TEXTURE_PLAN_SCHEMA+'" and 1–256 material rows.');
  const mats=result.materials,used=new Set();
  for(const p of result.parts)for(const id of p.mesh.mat)used.add(id);
  const names=new Map();for(const [id,m] of mats.entries()){const row=names.get(m.name)||[];row.push(id);names.set(m.name,row);}
  const byId=new Map(),entries=[],seen=new Set();
  for(const [i,row] of plan.materials.entries()){
    if(!plain(row)||Object.keys(row).length!==2||!Object.hasOwn(row,'name')||!Object.hasOwn(row,'size')||typeof row.name!=='string'||!row.name.length||row.name.length>L.nameLength||!validSize(row.size))throw new Error('Texture plan row '+(i+1)+' needs an exact material name and integer size 64–2048.');
    if(seen.has(row.name))throw new Error('Duplicate texture plan material: '+row.name+'.');
    seen.add(row.name);
    const matches=names.get(row.name);
    if(!matches||!matches.some(id=>used.has(id)))throw new Error('Texture plan material is not used by the exported selection: '+row.name+'.');
    if(matches.length!==1)throw new Error('Ambiguous texture plan material name: '+row.name+'.');
    const id=matches[0];
    if(!hasPattern(mats[id]))throw new Error('Texture plan material has no baked pattern maps: '+row.name+'.');
    byId.set(id,row.size);entries.push({name:row.name,size:row.size});
  }
  let mapTexels=0;
  for(const id of used){const n=byId.get(id)??baseSize;checkCoatMicroSize(mats[id],n);mapTexels+=mapCount(mats[id])*n*n;}
  if(mapTexels>L.mapTexels)throw new Error('Texture plan exceeds the conservative 80-million map-texel work cap. Lower sizes or select fewer parts.');
  return {byId,entries,baseSize,mapTexels};
}
