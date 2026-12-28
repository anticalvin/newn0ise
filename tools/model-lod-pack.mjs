// Partition only n0ise's own static GLB export into one independently compacted
// asset per LOD. Preserve the legacy candidate geometry, texture pixels and
// node transforms exactly; never reinterpret or resimplify after export.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { toGLB } from '../src/model/export.js';
import { resolveTexturePlan, TEXTURE_PLAN_SCHEMA } from '../src/model/texture-plan.js';
import { hasPattern } from '../src/model/surfaces.js';

export const LOD_PACK_LIMITS=Object.freeze({levels:4,parts:256,sourceTriangles:600000,maxSourceLevelReferences:1800000,maxTextureTexels:80_000_000,maxTotalBytes:512*1024*1024});
const digest=x=>createHash('sha256').update(x).digest('hex'),align4=x=>(x+3)&~3,sorted=s=>[...s].sort((a,b)=>a-b),
  matches=(list,n)=>list?.some(x=>n===x||n.startsWith(x+'.')),safeName=n=>n.replace(/\W+/g,'_'),
  extensions=new Set(['clearcoat','transmission','ior','volume','sheen','iridescence','anisotropy'].map(x=>'KHR_materials_'+x));
const get=(a,i,label)=>{if(!Array.isArray(a)||!Number.isInteger(i)||i<0||i>=a.length)throw new Error('Unexpected '+label+' reference in generated GLB: '+i);return a[i];};
function checkedIndexMap(set) {return new Map(sorted(set).map((old,i)=>[old,i]));}
function idx(map,i,label) {if(!map.has(i))throw new Error('Missing '+label+' dependency in GLB partition.');return map.get(i);}

export function decodeGeneratedGLB(bytes) {
  if(!(bytes instanceof Uint8Array)||bytes.length<28)throw new Error('Expected generated GLB bytes.');
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=d.getUint32(12,true),bo=20+n;
  if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==bytes.length||d.getUint32(16,true)!==0x4e4f534a||n%4||bo+8>bytes.length||d.getUint32(bo+4,true)!==0x004e4942||d.getUint32(bo,true)!==bytes.length-bo-8)throw new Error('Unexpected generated GLB header/chunk layout.');
  const j=JSON.parse(new TextDecoder().decode(bytes.subarray(20,bo))),bin=bytes.subarray(bo+8);
  // Intentionally not a generic third-party GLB optimizer. Fail if the native
  // exporter begins to emit features this simple static partitioner cannot track.
  if(j.asset?.generator!=='n0ise model kit'||j.scene!==0||j.scenes?.length!==1||j.buffers?.length!==1||j.buffers[0].uri||j.buffers[0].byteLength!==bin.length||j.animations||j.skins||j.cameras||j.extensions||
    (j.extensionsUsed||[]).some(k=>!extensions.has(k))||(j.extensionsRequired||[]).some(k=>!extensions.has(k)))throw new Error('LOD pack supports only current self-contained native static GLB output.');
  for(const x of j.nodes||[])if(x.skin!=null||x.camera!=null||x.extensions||x.weights)throw new Error('Unsupported dynamic/extended node in native GLB.');
  for(const x of j.meshes||[])if(x.extensions||x.weights||x.primitives?.some(p=>p.targets||p.extensions||p.mode!==4))throw new Error('Unsupported dynamic/extended primitive in native GLB.');
  for(const x of j.accessors||[])if(x.sparse||x.extensions||x.bufferView==null)throw new Error('Unsupported accessor in native GLB.');
  for(const x of j.bufferViews||[])if(x.buffer!==0||x.extensions||!Number.isInteger(x.byteOffset??0)||!Number.isInteger(x.byteLength)||(x.byteOffset??0)<0||x.byteLength<0||(x.byteOffset??0)+x.byteLength>bin.length)throw new Error('Invalid or unsupported buffer view in native GLB.');
  for(const x of j.images||[])if(x.uri||x.extensions||x.bufferView==null)throw new Error('Unsupported external/extended image in native GLB.');
  for(const x of j.textures||[])if(x.extensions||x.source==null||x.sampler==null)throw new Error('Unsupported external/extended texture in native GLB.');
  for(const x of j.materials||[])if(Object.keys(x.extensions||{}).some(k=>!extensions.has(k)))throw new Error('Unsupported material extension in native GLB.');
  return {j,bin};
}
function eachTexture(v,fn) {
  if(!v||typeof v!=='object')return;
  for(const [k,child] of Object.entries(v)){
    if(k.endsWith('Texture')&&child&&typeof child==='object'&&Object.hasOwn(child,'index'))fn(child);
    else if(child&&typeof child==='object')eachTexture(child,fn);
  }
}
function encodeGLB(j,bin) {
  const jb=new TextEncoder().encode(JSON.stringify(j)),jl=align4(jb.length),bl=bin.length,total=28+jl+bl,
    out=new Uint8Array(total),d=new DataView(out.buffer);
  d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,total,true);d.setUint32(12,jl,true);d.setUint32(16,0x4e4f534a,true);
  out.set(jb,20);out.fill(0x20,20+jb.length,20+jl);d.setUint32(20+jl,bl,true);d.setUint32(24+jl,0x004e4942,true);out.set(bin,28+jl);return out;
}
export function compactNativeRoots(decoded,roots) {
  const {j,bin}=decoded,N=new Set(),M=new Set(),A=new Set(),Mat=new Set(),Tex=new Set(),Img=new Set(),Samp=new Set(),V=new Set(),ext=new Set();
  if(!Array.isArray(roots)||!roots.length||new Set(roots).size!==roots.length||roots.some(r=>!j.scenes[0].nodes.includes(r)))throw new Error('LOD partition requires distinct nonempty native scene roots.');
  const visit=i=>{if(N.has(i))return;N.add(i);const n=get(j.nodes,i,'node');if(n.mesh!=null)M.add(n.mesh);for(const c of n.children||[])visit(c);};
  roots.forEach(visit);
  for(const i of M)for(const p of get(j.meshes,i,'mesh').primitives){for(const a of Object.values(p.attributes))A.add(a);A.add(p.indices);Mat.add(p.material);}
  for(const i of A)V.add(get(j.accessors,i,'accessor').bufferView);
  for(const i of Mat){const m=get(j.materials,i,'material');for(const k of Object.keys(m.extensions||{}))ext.add(k);eachTexture(m,x=>Tex.add(x.index));}
  for(const i of Tex){const t=get(j.textures,i,'texture');Img.add(t.source);Samp.add(t.sampler);}
  for(const i of Img)V.add(get(j.images,i,'image').bufferView);
  for(const i of Samp)get(j.samplers,i,'sampler');
  const nm=checkedIndexMap(N),mm=checkedIndexMap(M),am=checkedIndexMap(A),matm=checkedIndexMap(Mat),tm=checkedIndexMap(Tex),im=checkedIndexMap(Img),sm=checkedIndexMap(Samp),vm=checkedIndexMap(V);
  const out={...j,scenes:[{...j.scenes[0],nodes:roots.map(i=>idx(nm,i,'root'))}],
    nodes:sorted(N).map(i=>{const n={...get(j.nodes,i,'node')};if(n.mesh!=null)n.mesh=idx(mm,n.mesh,'node mesh');if(n.children)n.children=n.children.map(c=>idx(nm,c,'child'));return n;}),
    meshes:sorted(M).map(i=>({...get(j.meshes,i,'mesh'),primitives:get(j.meshes,i,'mesh').primitives.map(p=>({...p,attributes:Object.fromEntries(Object.entries(p.attributes).map(([k,v])=>[k,idx(am,v,'attribute')])),indices:idx(am,p.indices,'indices'),material:idx(matm,p.material,'material')}))})),
    materials:sorted(Mat).map(i=>{const m=structuredClone(get(j.materials,i,'material'));eachTexture(m,x=>{x.index=idx(tm,x.index,'material texture');});return m;}),
    accessors:sorted(A).map(i=>({...get(j.accessors,i,'accessor'),bufferView:idx(vm,get(j.accessors,i,'accessor').bufferView,'accessor view')}))};
  if(Tex.size) {
    out.images=sorted(Img).map(i=>({...get(j.images,i,'image'),bufferView:idx(vm,get(j.images,i,'image').bufferView,'image view')}));
    out.textures=sorted(Tex).map(i=>{const t=get(j.textures,i,'texture');return {...t,source:idx(im,t.source,'texture image'),sampler:idx(sm,t.sampler,'texture sampler')};});
    out.samplers=sorted(Samp).map(i=>get(j.samplers,i,'sampler'));
  }else{delete out.images;delete out.textures;delete out.samplers;}
  if(ext.size)out.extensionsUsed=(j.extensionsUsed||[]).filter(k=>ext.has(k));else delete out.extensionsUsed;
  if(j.extensionsRequired){const e=j.extensionsRequired.filter(k=>ext.has(k));if(e.length)out.extensionsRequired=e;else delete out.extensionsRequired;}
  // Order views by original index, not traversal order. This preserves the
  // original base file byte identity when all source roots are chosen.
  let offset=0;const ordered=sorted(V);
  out.bufferViews=ordered.map(i=>{const v=get(j.bufferViews,i,'buffer view'),res={...v,buffer:0,byteOffset:offset};offset+=align4(v.byteLength);return res;});
  out.buffers=[{byteLength:offset}];
  const body=new Uint8Array(offset);
  for(let i=0;i<ordered.length;i++){const v=get(j.bufferViews,ordered[i],'buffer view');body.set(bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength),out.bufferViews[i].byteOffset);}
  return {bytes:encodeGLB(out,body),json:out,nodeMap:nm};
}

function selectResult(result,{only,hide}={}) {
  const parts=result.parts.filter(p=>(!only?.length||matches(only,p.name))&&!matches(hide,p.name));
  if(!parts.length)throw new Error('No part matches LOD pack selection.');
  if(new Set(parts.map(p=>p.name)).size!==parts.length)throw new Error('LOD pack requires unique source part names.');
  const aliases=new Map();for(const p of parts){const n=safeName(p.name);if(aliases.has(n))throw new Error('Ambiguous LOD export name '+n+' from '+aliases.get(n)+' and '+p.name+'. Select or rename parts.');aliases.set(n,p.name);}
  const chosen=new Set(parts.map(p=>p.name)),leaves=[];
  const walk=t=>{
    if(t.kind==='part'){
      if(!chosen.has(t.part?.name??t.name))return null;
      leaves.push(t.part?.name??t.name);
      return t;
    }
    const children=t.children.map(walk).filter(Boolean);return children.length?{...t,children}:null;
  };
  const tree=result.hasGroups?result.tree.map(walk).filter(Boolean):undefined;
  if(result.hasGroups&&(!tree?.length||leaves.length!==parts.length||leaves.some((n,i)=>n!==parts[i].name)))throw new Error('Native assembly tree and selected part order disagree.');
  return {...result,parts,tree,hasGroups:result.hasGroups};
}
function leafNodes(j) {
  const out=[],walk=(i,parent=[])=>{
    const n=get(j.nodes,i,'node'),names=[...parent,n.name];
    if(n.mesh!=null)out.push({nodeIndex:i,nodePath:names,name:n.name,mesh:n.mesh});
    for(const c of n.children||[])walk(c,names);
  };
  for(const r of j.scenes[0].nodes)walk(r);
  return out;
}
function fileStats(file,packed,parts,sourceMaterials,kind,level,share) {
  const {j}=decodeGeneratedGLB(packed.bytes),leaves=leafNodes(j),nativeMaterialLookup=new Map(sourceMaterials.map((m,i)=>[m.name,i]));
  if(nativeMaterialLookup.size!==sourceMaterials.length)throw new Error('Native material names must be unique.');
  if(leaves.length!==parts.length)throw new Error('Pack leaf count disagrees with selected part inventory.');
  const materials=(j.materials||[]).map((m,index)=>{
    if(!nativeMaterialLookup.has(m.name))throw new Error('Unknown source material in generated GLB: '+m.name);
    return {gltfIndex:index,sourceId:nativeMaterialLookup.get(m.name),name:m.name};
  });
  const rows=leaves.map((leaf,i)=>{
    const p=parts[i],mesh=get(j.meshes,leaf.mesh,'mesh'),byMaterial=new Map(),vertexAccessors=new Set(),triangles=mesh.primitives.reduce((sum,pr)=>{
      const n=get(j.accessors,pr.indices,'index accessor').count/3;if(!Number.isInteger(n))throw new Error('Non-triangle index count in native LOD.');
      const m=materials[pr.material];if(!m)throw new Error('Native material slot missing.');
      const row=byMaterial.get(m.gltfIndex)||{...m,triangleReferences:0};row.triangleReferences+=n;byMaterial.set(m.gltfIndex,row);vertexAccessors.add(pr.attributes.POSITION);return sum+n;
    },0),renderVertexReferences=[...vertexAccessors].reduce((sum,a)=>sum+get(j.accessors,a,'position accessor').count,0),
      sourceTriangles=p.mesh.idx.length/3,requestedTriangles=kind==='render'&&level>0?Math.max(8,Math.round(sourceTriangles*share)):kind==='collision'?64:null;
    const expected=kind==='collision'?'UCX_'+safeName(p.name):level>0?safeName(p.name)+'_LOD'+level:p.name;
    if(kind==='collision'||level>0){if(leaf.name!==expected)throw new Error('Unexpected candidate node '+leaf.name+', expected '+expected);}
    else if(leaf.nodePath.join('.')!==expected)throw new Error('Unexpected base node path '+leaf.nodePath.join('.')+', expected '+expected);
    return {sourcePart:p.name,nodeIndex:leaf.nodeIndex,nodePath:leaf.nodePath,nodeName:leaf.name,sourceTriangles,requestedTriangles,triangles,renderVertexReferences,materialPrimitives:mesh.primitives.length,materials:[...byMaterial.values()].sort((a,b)=>a.gltfIndex-b.gltfIndex)};
  });
  const triangles=rows.reduce((s,p)=>s+p.triangles,0),renderVertexReferences=rows.reduce((s,p)=>s+p.renderVertexReferences,0),materialPrimitives=rows.reduce((s,p)=>s+p.materialPrimitives,0),uniquePositionAccessors=new Set();
  for(const l of leaves)for(const p of j.meshes[l.mesh].primitives)uniquePositionAccessors.add(p.attributes.POSITION);
  return {file,kind,level,requestedShare:share,bytes:packed.bytes.length,sha256:digest(packed.bytes),rootNodes:j.scenes[0].nodes.length,nodeCount:j.nodes.length,
    triangles,renderVertexReferences,uniqueRenderedVertices:[...uniquePositionAccessors].reduce((s,a)=>s+j.accessors[a].count,0),materialPrimitives,
    materials,parts:rows,...(kind==='render'&&level>0?{actualShare:triangles/rows.reduce((s,p)=>s+p.sourceTriangles,0),missedPartTargets:rows.filter(p=>p.triangles>p.requestedTriangles).length}:{})};
}

export function makeLODPack(result,source,o={}) {
  if(typeof source!=='string')throw new Error('LOD pack needs the exact source text for its source hash.');
  const L=LOD_PACK_LIMITS,lods=o.lods??[.5,.2],textures=o.textures??512,collision=!!o.collision;
  if(!Array.isArray(lods)||!lods.length||lods.length>L.levels||lods.some((v,i)=>!Number.isFinite(v)||v<=0||v>=1||(i&&v>=lods[i-1])))throw new Error('LOD pack takes 1–4 distinct descending shares between 0 and 1, like .5,.2.');
  if(!Number.isInteger(textures)||(textures!==0&&(textures<64||textures>2048)))throw new Error('LOD pack textures must be 0 (untextured) or integer 64–2048.');
  const selected=selectResult(result,o),parts=selected.parts,total=parts.reduce((s,p)=>s+p.mesh.idx.length/3,0);
  if(parts.length>L.parts||total>L.sourceTriangles||total*(lods.length+1)>L.maxSourceLevelReferences)throw new Error('LOD pack exceeds source/level work bounds. Select fewer parts or levels.');
  if(!total)throw new Error('LOD pack needs nonempty source meshes.');
  const used=new Set(parts.flatMap(p=>[...new Set(p.mesh.mat)])),mapEstimate=[...used].reduce((n,id)=>{const m=result.materials[id];return n+(textures&&hasPattern(m)?(3+(m.coat&&m.pattern.weather?1:0)+(m.pattern.coatMicro?1:0)):0);},0);
  const texturePlan=resolveTexturePlan(selected,o.texturePlan,{baseSize:textures||512,textures:textures!==0});
  if((texturePlan?.mapTexels??mapEstimate*textures*textures)>L.maxTextureTexels)throw new Error('LOD pack texture work cap exceeded. Lower textures or select fewer parts.');
  // Export once privately to guarantee the exact same decimation, original
  // atlas centres, material order, transform and texture bytes as legacy.
  const combined=toGLB(selected,{deflate:deflateSync,lods,collision,textures:textures!==0,textureSize:textures||undefined,texturePlan:o.texturePlan});
  if(combined.length>L.maxTotalBytes)throw new Error('Combined candidate exceeds LOD pack byte cap.');
  const decoded=decodeGeneratedGLB(combined),r=decoded.j.scenes[0].nodes,
    baseCount=selected.hasGroups?selected.tree.length:parts.length,baseRoots=r.slice(0,baseCount),groups=lods.map(()=>[]),collisionRoots=[],collisionParts=[],missing=[];
  let at=baseCount;
  for(const p of parts) {
    const n=safeName(p.name);
    for(let i=0;i<lods.length;i++){
      const node=r[at++];if(node==null||decoded.j.nodes[node].name!==n+'_LOD'+(i+1))throw new Error('Legacy LOD root sequence changed; refusing to guess.');
      groups[i].push(node);
    }
    if(collision){const node=r[at];if(node!=null&&decoded.j.nodes[node].name==='UCX_'+n){collisionRoots.push(node);collisionParts.push(p);at++;}else missing.push(p.name);}
  }
  if(at!==r.length)throw new Error('Unexpected root sequence in generated combined GLB.');
  const manifest={schema:'n0ise.model-lod-pack.v1',source:{sha256:digest(source),unit:result.unit||'m',selectedTriangles:total,selectedParts:parts.length},
    selection:{only:o.only||[],hide:o.hide||[],resolvedParts:parts.map(p=>p.name)},
    settings:{lods,textures,collision,...(texturePlan?{texturePlan:{schema:TEXTURE_PLAN_SCHEMA,materials:texturePlan.entries},estimatedPlanMapTexels:texturePlan.mapTexels}:{})},levels:[],collision:null,
    note:'Load one render GLB at a time. All are independently self-contained; no automatic runtime switching, distance bands, collision setup or quality guarantee. Collision file is a separate legacy convex-hull candidate, not a validated physical collision system. Use lod-review and authored alternatives for aperture-critical parts.'};
  const files=[],add=(file,roots,parts,kind,level,share)=>{
    const packed=compactNativeRoots(decoded,roots),stats=fileStats(file,packed,parts,result.materials,kind,level,share);
    files.push({file,bytes:packed.bytes});return stats;
  };
  const base=add('lod0.glb',baseRoots,parts,'render',0,1);
  if(base.triangles!==total)throw new Error('Base pack triangle references disagree with source.');
  manifest.levels.push(base);
  for(let i=0;i<groups.length;i++)manifest.levels.push(add('lod'+(i+1)+'.glb',groups[i],parts,'render',i+1,lods[i]));
  if(collision)manifest.collision={...(collisionRoots.length?add('collision.glb',collisionRoots,collisionParts,'collision',null,null):{file:null,triangles:0,parts:[]}),missingSourceParts:missing};
  manifest.totalFileBytes=files.reduce((s,f)=>s+f.bytes.length,0);
  if(manifest.totalFileBytes>L.maxTotalBytes)throw new Error('LOD pack would exceed total output byte cap. Lower textures/levels or select fewer parts.');
  return {manifest,files};
}
export function writeLODPack(result,source,o,out) {
  if(typeof out!=='string'||!out.trim())throw new Error('LOD pack requires a new output folder.');
  if(fs.existsSync(out))throw new Error('LOD pack output folder already exists; choose a new folder.');
  const p=makeLODPack(result,source,o),created=[];
  // New directory is exclusive; publish manifest last. On failure remove only
  // files this call created, never an existing or unrelated directory tree.
  fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.mkdirSync(out);
  try {
    for(const f of p.files){const dest=path.join(out,f.file);const fd=fs.openSync(dest,'wx');created.push(dest);try{fs.writeFileSync(fd,f.bytes);}finally{fs.closeSync(fd);}}
    const dest=path.join(out,'manifest.json'),fd=fs.openSync(dest,'wx');created.push(dest);try{fs.writeFileSync(fd,JSON.stringify(p.manifest,null,2)+'\n');}finally{fs.closeSync(fd);}
  } catch(e){for(const f of created)try{fs.unlinkSync(f);}catch{}try{fs.rmdirSync(out);}catch{}throw e;}
  return p.manifest;
}
