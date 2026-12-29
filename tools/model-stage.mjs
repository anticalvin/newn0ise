// One copy of each asset, instanced with native model assembly matrices.
import fs from 'node:fs';
import path from 'node:path';
import {evaluate} from '../src/model/index.js';
import {EXAMPLES} from '../src/model/examples.js';
import {REGISTRY} from '../src/model/parts.js';
import {UNIT_M} from '../src/model/export.js';
import {matTranslate,matScale,matMul,matRotate} from '../src/model/geom.js';
import {readPack} from './studio-material.mjs';

function triple(v,name) {
  if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite)) throw Error(name+' needs three numbers');
  return v;
}
function placement({at=[0,0,0],rotate=[0,0,0],scale=1},unit) {
  let m=matTranslate(...triple(at,'at'));
  const [x,y,z]=triple(rotate,'rotate');
  for(const [axis,angle] of [['z',z],['y',y],['x',x]]) m=matMul(m,matRotate(axis,angle));
  const s=triple(typeof scale==='number'?[scale,scale,scale]:scale,'scale');
  if(s.some(v=>v<=0)) throw Error('Scale must be positive');
  return matMul(m,matScale(...s.map(v=>v*unit)));
}
export function dress(materials,bindings,base,packs=new Map(),unit=1) {
  for(const [name,ref] of Object.entries(bindings)){
    const targets=materials.filter(m=>name==='*'||m.name===name);
    if(!targets.length) throw Error('Unknown material '+name+'. Available: '+materials.map(m=>m.name).join(', '));
    const {pack,meters=1}=typeof ref==='string'?{pack:ref}:ref;
    if(!Number.isFinite(meters)||meters<=0) throw Error('meters must be positive');
    const dir=path.resolve(base,pack);
    if(!packs.has(dir)) packs.set(dir,readPack(dir));
    for(const m of targets){
      m.pattern={kind:'plain',scale:meters/unit,grain:'auto'};
      m.studioMaps=packs.get(dir);
    }
  }
}

const worldFile=ext=>new URL('../data/world/za/kit.'+ext,import.meta.url);
function catalog(){return JSON.parse(fs.readFileSync(worldFile('json'),'utf8')).models;}
export function coreAssets(term=''){
  return Object.entries(catalog()).filter(([name])=>name.toLowerCase().includes(term.toLowerCase()))
    .map(([name,r])=>({model:'core:'+name,bounds:r.b,triangles:r.i[1]/3,farTriangles:(r.I||r.i)[1]/3}));
}
async function worldKit(){
  const {Kit}=await import('../projects/templates/open-world/stage.js');
  const b=fs.readFileSync(worldFile('bin')), j=JSON.parse(fs.readFileSync(worldFile('json'),'utf8'));
  return new Kit('').unpack(j,b.byteOffset===0?b.buffer:b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
}
function packedAsset(kit,key,lod='full'){
  if(!['full','far'].includes(lod)||!Object.hasOwn(kit.m,key)) throw Error('Unknown Core asset or LOD: '+key);
  const g=kit.m[key][lod];
  const mesh={pos:g.p,idx:Uint32Array.from(g.i),mat:new Uint16Array(g.i.length/3),
    packed:{normals:g.n,colors:Float32Array.from(g.c,c=>c/65535)}};
  return {ok:true,unit:'m',parts:[{name:key,mesh}],materials:[
    {name:key,color:[1,1,1],emissive:[0,0,0],roughness:.72,metallic:0,opacity:1}
  ]};
}

export async function stage(file) {
  const spec=JSON.parse(fs.readFileSync(file,'utf8')),base=path.dirname(file);
  if(!Array.isArray(spec.assets)||!spec.assets.length||spec.assets.length>128) throw Error('Expected 1–128 assets');
  const result={unit:'m',materials:[],parts:[],tree:[],hasGroups:true};
  const packs=new Map(), names=new Set();
  let triangles=0, kit;
  for(const asset of spec.assets) {
    const {name,model,instances=[asset],materials={}}=asset;
    if(!name||typeof name!=='string'||names.has(name)) throw Error('Each asset needs a unique name');
    names.add(name);
    if(typeof model!=='string'||!Array.isArray(instances)||!instances.length||result.tree.length+instances.length>4096)
      throw Error('Expected a model and 1–4096 total placements');
    const source=model.endsWith('.pipe')?fs.readFileSync(path.resolve(base,model),'utf8'):
      [...EXAMPLES,...REGISTRY].find(e=>e.id===model)?.script??model;
    const r=model.startsWith('core:')?packedAsset(kit??=await worldKit(),model.slice(5),asset.lod):evaluate(source);
    if(!r.ok||!r.parts.length) throw Error(name+': '+(r.errors[0]?.message||'empty asset'));
    const unit=UNIT_M[r.unit]||1, offset=result.materials.length;
    if(offset+r.materials.length>65535) throw Error('Too many materials');
    dress(r.materials,materials,base,packs,unit);
    result.materials.push(...r.materials);
    const children=r.parts.map(({name,mesh})=>{
      triangles+=mesh.idx.length/3*instances.length;
      if(triangles>12000000) throw Error('Stage exceeds 12 million placed triangles');
      const mapped={...mesh,mat:Uint16Array.from(mesh.mat,i=>i+offset)};
      result.parts.push({name,mesh:mapped});
      return {kind:'part',name,mesh:mapped};
    });
    instances.forEach((p,i)=>result.tree.push({kind:'group',name:instances.length===1?name:name+'_'+i,matrix:placement(p,unit),children}));
  }
  const lights=spec.lights??[];
  if(!Array.isArray(lights)||lights.length>128) throw Error('Use at most 128 lights');
  result.lights=lights.map(({at,color=[1,1,1],power=1,radius=.12})=>{
    if(!Number.isFinite(power)||power<0||!Number.isFinite(radius)||radius<0||triple(color,'color').some(v=>v<0||v>1))
      throw Error('Use linear RGB 0–1, nonnegative power and radius');
    return {at:triple(at,'at'),color,power,radius};
  });
  if(spec.target) result.target=triple(spec.target,'target');
  return {result,triangles,instances:result.tree.length};
}
