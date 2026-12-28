// Read-only texture inventory on the actual self-contained native GLB.
// Counts encoded payloads and sampler/role reuse, estimates RGBA8 storage, and
// measures projected texture density from transformed triangle positions/UVs.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { matMul, ident } from '../src/model/geom.js';
import { decodeGeneratedGLB } from './model-lod-pack.mjs';

export const TEXTURE_REVIEW_LIMITS=Object.freeze({bytes:512*1024*1024,images:512,materials:512,nodes:10000,triangleReferences:1_500_000,largestImageAxis:8192,sizes:5});
const hash=x=>createHash('sha256').update(x).digest('hex'),f=x=>Number.isFinite(x)?+x.toPrecision(8):null,
  sum=(a,fn=x=>x)=>a.reduce((s,x)=>s+fn(x),0),by=(a,fn)=>{const m=new Map();for(const x of a){const k=fn(x);(m.get(k)||m.set(k,[]).get(k)).push(x);}return m;};
const ROLES={
  baseColorTexture:['sRGB','color','RGB color, A opacity'],
  emissiveTexture:['sRGB','color','RGB emissive'],
  normalTexture:['linear','normal','RGB tangent-space normal'],
  occlusionTexture:['linear','data','R occlusion'],
  metallicRoughnessTexture:['linear','data','G roughness, B metallic'],
  clearcoatTexture:['linear','data','R clearcoat'],
  clearcoatRoughnessTexture:['linear','data','G clearcoat roughness'],
  clearcoatNormalTexture:['linear','normal','RGB clearcoat tangent normal'],
  transmissionTexture:['linear','data','R transmission'],
  thicknessTexture:['linear','data','G thickness'],
  sheenColorTexture:['sRGB','color','RGB sheen color'],
  sheenRoughnessTexture:['linear','data','A sheen roughness'],
  iridescenceTexture:['linear','data','R iridescence'],
  iridescenceThicknessTexture:['linear','data','G iridescence thickness'],
  anisotropyTexture:['linear','direction','RG direction, B strength'],
};
const readView=(g,i)=>{const v=g.j.bufferViews[i];if(!v)throw new Error('Missing buffer view.');return g.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);};
function pngHeader(bytes) {
  if(bytes.length<33||!Buffer.from(bytes.subarray(0,8)).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw new Error('Native texture review expects embedded PNG images.');
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),chunk=new TextDecoder().decode(bytes.subarray(12,16)),
    width=d.getUint32(16),height=d.getUint32(20),bits=bytes[24],type=bytes[25],channels={0:1,2:3,3:1,4:2,6:4}[type];
  if(chunk!=='IHDR'||d.getUint32(8)!==13||!width||!height||width>TEXTURE_REVIEW_LIMITS.largestImageAxis||height>TEXTURE_REVIEW_LIMITS.largestImageAxis||!channels||![1,2,4,8,16].includes(bits))throw new Error('Invalid or out-of-bounds native PNG header.');
  return {width,height,bitDepth:bits,colorType:type,storedChannels:channels,
    // Unfiltered raw sample rows implied by IHDR, excluding PNG filters and
    // palette expansion; not a claim about browser decoder allocation.
    unfilteredSampleBytes:Math.ceil(width*channels*bits/8)*height};
}
export function mipExtents(width,height,full=true) {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)throw new Error('Positive integer mip dimensions required.');
  const extents=[];
  for(;;){extents.push([width,height]);if(!full||(width===1&&height===1))break;width=Math.max(1,Math.floor(width/2));height=Math.max(1,Math.floor(height/2));}
  return {extents,texels:sum(extents,x=>x[0]*x[1]),rgba8Bytes:4*sum(extents,x=>x[0]*x[1])};
}
const samplerOf=s=>({magFilter:s?.magFilter??9729,minFilter:s?.minFilter??9987,wrapS:s?.wrapS??10497,wrapT:s?.wrapT??10497});
const samplerKey=s=>JSON.stringify(samplerOf(s));
const mipFilter=s=>[9984,9985,9986,9987].includes(s.minFilter);
function materialBindings(j) {
  const rows=[];
  for(const [id,m] of (j.materials||[]).entries()){
    function walk(o,pre=[]){
      for(const [k,v] of Object.entries(o)){
        if(k.endsWith('Texture')&&v&&typeof v==='object'&&Object.hasOwn(v,'index')){
          const t=j.textures?.[v.index],image=t&&j.images?.[t.source],sam=t&&j.samplers?.[t.sampler],role=ROLES[k]||['unknown','unknown:'+k,'unclassified'];
          if(!t||!image||!sam)throw new Error('Missing native material texture dependency.');
          const sampler=samplerOf(sam);rows.push({material:id,materialName:m.name,slot:pre.concat(k).join('.'),texture:v.index,image:t.source,samplerIndex:t.sampler,sampler,texCoord:v.texCoord??0,transfer:role[0],roleClass:role[1],channels:role[2]});
        } else if(v&&typeof v==='object')walk(v,pre.concat(k));
      }
    }
    walk(m);
  }
  return rows;
}
const resourceKey=(b,im,payload=false)=>JSON.stringify([payload?im.sha256:b.image,b.transfer,b.roleClass,samplerKey(b.sampler)]);
const nodeMatrix=n=>{
  if(n.matrix){if(n.matrix.length!==16||n.matrix.some(x=>!Number.isFinite(x)))throw new Error('Invalid native node matrix.');return n.matrix;}
  if(n.translation||n.rotation||n.scale)throw new Error('Texture review expects native matrix/static node transforms.');
  return ident();
};
function leaves(j) {
  const out=[],visited=new Set();
  function walk(i,P,names){
    const n=j.nodes[i];if(!n||visited.has(i))throw new Error('Invalid or repeated node in native scene tree.');
    visited.add(i);const M=matMul(P,nodeMatrix(n)),path=names.concat(n.name??String(i));
    if(n.mesh!=null){if(!j.meshes[n.mesh])throw new Error('Missing mesh.');out.push({id:i,name:path.join('.'),mesh:n.mesh,M});}
    for(const c of n.children||[])walk(c,M,path);
  }
  for(const n of j.scenes[0].nodes)walk(n,ident(),[]);
  return out;
}
function accessor(g,i,type,components,integer=false){
  const a=g.j.accessors[i],expected=integer?5125:5126,v=a&&g.j.bufferViews[a.bufferView],width=4*components;
  if(!a||!v||a.type!==type||a.componentType!==expected||!Number.isInteger(a.count)||a.count<0||a.normalized||(v.byteStride!=null&&v.byteStride!==width))throw new Error('Unsupported native geometry accessor in texture review.');
  const offset=(v.byteOffset??0)+(a.byteOffset??0),length=a.count*components;
  if(offset<0||offset+length*4>(v.byteOffset??0)+v.byteLength||offset+length*4>g.bin.length)throw new Error('Native accessor exceeds buffer view.');
  if((g.bin.byteOffset+offset)%4===0)return integer?new Uint32Array(g.bin.buffer,g.bin.byteOffset+offset,length):new Float32Array(g.bin.buffer,g.bin.byteOffset+offset,length);
  const d=new DataView(g.bin.buffer,g.bin.byteOffset+offset,length*4),arr=integer?new Uint32Array(length):new Float32Array(length);
  for(let i=0;i<length;i++)arr[i]=integer?d.getUint32(i*4,true):d.getFloat32(i*4,true);
  return arr;
}
const stats=()=>({triangles:0,area:0,uvArea:0,mappedArea:0,zeroUVArea:0,unmappedArea:0,samples:[]});
function addStats(a,b) {
  for(const k of ['triangles','area','uvArea','mappedArea','zeroUVArea','unmappedArea'])a[k]+=b[k];
  for(const s of b.samples)a.samples.push(s);
  return a;
}
function primitiveDensity(g,p,M,wantsUV) {
  const pos=accessor(g,p.attributes.POSITION,'VEC3',3),
    ix=accessor(g,p.indices,'SCALAR',1,true),
    uv=wantsUV&&p.attributes.TEXCOORD_0!=null?accessor(g,p.attributes.TEXCOORD_0,'VEC2',2):null,
    out=stats(),n=pos.length/3;
  if(ix.length%3||uv&&uv.length/2!==n)throw new Error('Invalid native triangle/UV array length.');
  for(let t=0;t<ix.length;t+=3){
    const ia=ix[t],ib=ix[t+1],ic=ix[t+2];if(ia>=n||ib>=n||ic>=n)throw new Error('Out-of-range triangle index.');
    const x=pos[ib*3]-pos[ia*3],y=pos[ib*3+1]-pos[ia*3+1],z=pos[ib*3+2]-pos[ia*3+2],
      a=pos[ic*3]-pos[ia*3],b=pos[ic*3+1]-pos[ia*3+1],c=pos[ic*3+2]-pos[ia*3+2],
      ux=M[0]*x+M[4]*y+M[8]*z,uy=M[1]*x+M[5]*y+M[9]*z,uz=M[2]*x+M[6]*y+M[10]*z,
      vx=M[0]*a+M[4]*b+M[8]*c,vy=M[1]*a+M[5]*b+M[9]*c,vz=M[2]*a+M[6]*b+M[10]*c,
      area=.5*Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
    if(!Number.isFinite(area))throw new Error('Nonfinite transformed triangle.');
    out.triangles++;out.area+=area;
    if(!wantsUV||!area)continue;
    if(!uv){out.unmappedArea+=area;continue;}
    const u=uv[ib*2]-uv[ia*2],v=uv[ib*2+1]-uv[ia*2+1],
      s=uv[ic*2]-uv[ia*2],vv=uv[ic*2+1]-uv[ia*2+1],ua=.5*Math.abs(u*vv-v*s),d=Math.sqrt(ua/area);
    if(!Number.isFinite(d))throw new Error('Nonfinite UV density.');
    out.uvArea+=ua;out.mappedArea+=area;
    if(ua===0)out.zeroUVArea+=area;
    out.samples.push({d,area});
  }
  return out;
}
function summarize(s) {
  if(!s.mappedArea)return {area_m2:f(s.area),mappedArea_m2:0,unmappedArea_m2:f(s.unmappedArea),zeroUVArea_m2:0,uvArea:0,areaEquivalent_repeats_per_m:null,p10:null,p50:null,p90:null};
  const sorted=s.samples.slice().sort((a,b)=>a.d-b.d),percent=[];let acc=0,j=0,limits=[.1,.5,.9].map(x=>x*s.mappedArea);
  for(const x of sorted){acc+=x.area;while(j<3&&acc>=limits[j]){percent.push(x.d);j++;}}
  while(percent.length<3)percent.push(sorted.at(-1).d);
  return {area_m2:f(s.area),mappedArea_m2:f(s.mappedArea),unmappedArea_m2:f(s.unmappedArea),zeroUVArea_m2:f(s.zeroUVArea),uvArea:f(s.uvArea),
    areaEquivalent_repeats_per_m:f(Math.sqrt(s.uvArea/s.mappedArea)),p10:f(percent[0]),p50:f(percent[1]),p90:f(percent[2])};
}
function scaledDensity(summary,scale,target,s) {
  const density={areaEquivalent:f(summary.areaEquivalent_repeats_per_m==null?NaN:summary.areaEquivalent_repeats_per_m*scale),
    p10:f(summary.p10==null?NaN:summary.p10*scale),p50:f(summary.p50==null?NaN:summary.p50*scale),p90:f(summary.p90==null?NaN:summary.p90*scale)};
  if(target!=null)density.fractionMappedAreaAtOrAboveTarget=s.mappedArea?f(sum(s.samples,x=>x.d*scale>=target?x.area:0)/s.mappedArea):null;
  return density;
}
export function textureReview(bytes,o={}) {
  if(!bytes||bytes.length>TEXTURE_REVIEW_LIMITS.bytes)throw new Error('Native GLB texture review input exceeds 512 MiB.');
  const sizes=o.sizes??[128,256,512,1024],target=o.targetDensity??null;
  if(!Array.isArray(sizes)||!sizes.length||sizes.length>TEXTURE_REVIEW_LIMITS.sizes||new Set(sizes).size!==sizes.length||sizes.some(v=>!Number.isInteger(v)||v<64||v>2048))throw new Error('Texture review sizes need 1–5 distinct integer axes from 64 to 2048.');
  if(target!==null&&(!Number.isFinite(target)||target<=0))throw new Error('Texture density target must be positive texels per metre.');
  const g=decodeGeneratedGLB(bytes),j=g.j,L=TEXTURE_REVIEW_LIMITS;
  if((j.images||[]).length>L.images||(j.materials||[]).length>L.materials||j.nodes.length>L.nodes)throw new Error('Native GLB exceeds texture review inventory limits.');
  const scene=leaves(j),triangleRefs=sum(scene,n=>sum(j.meshes[n.mesh].primitives,p=>j.accessors[p.indices].count/3));
  if(triangleRefs>L.triangleReferences)throw new Error('Native scene exceeds 1.5M triangle references; review independent parts/LOD files.');
  const bindings=materialBindings(j),activeMaterials=new Set(scene.flatMap(n=>j.meshes[n.mesh].primitives.map(p=>p.material))),activeBindings=bindings.filter(b=>activeMaterials.has(b.material)),
    rawImages=(j.images||[]).map((im,i)=>{if(im.mimeType!=='image/png')throw new Error('Texture review supports native embedded PNGs, not '+im.mimeType+'.');
      const b=readView(g,im.bufferView);return {image:i,name:im.name??'image_'+i,byteLength:b.length,sha256:hash(b),...pngHeader(b)};}),
    bByImage=by(bindings,b=>b.image),aByImage=by(activeBindings,b=>b.image);
  const images=rawImages.map(im=>{const b=bByImage.get(im.image)||[],a=aByImage.get(im.image)||[],mip=mipExtents(im.width,im.height);
    return {...im,mipExtents:mip.extents,rgba8BaseBytes:im.width*im.height*4,rgba8FullMipBytes:mip.rgba8Bytes,textureIndices:(j.textures||[]).flatMap((t,i)=>t.source===im.image?[i]:[]),boundTextureIndices:[...new Set(b.map(x=>x.texture))],activeMaterialIndices:[...new Set(a.map(x=>x.material))],
      activeBindings:a.length,allBindings:b.length,transferClasses:[...new Set(b.map(x=>x.transfer))],roleClasses:[...new Set(b.map(x=>x.roleClass))]};});
  const payloadGroups=[...by(images,x=>x.sha256).values()],duplicatePayloads=payloadGroups.filter(a=>a.length>1).map(a=>({sha256:a[0].sha256,imageIndices:a.map(x=>x.image),names:a.map(x=>x.name),byteLengthEach:a[0].byteLength,duplicateEncodedBytes:a[0].byteLength*(a.length-1)}));
  const resList=[...by(activeBindings,b=>resourceKey(b,images[b.image])).values()].map((bs,i)=>{const b=bs[0],im=images[b.image],full=mipFilter(b.sampler),mips=mipExtents(im.width,im.height,full);
    return {id:i,image:b.image,sha256:im.sha256,imageName:im.name,width:im.width,height:im.height,transfer:b.transfer,roleClass:b.roleClass,sampler:b.sampler,textureIndices:[...new Set(bs.map(x=>x.texture))],
      materialIndices:[...new Set(bs.map(x=>x.material))],bindings:bs.map(x=>({material:x.material,slot:x.slot,channels:x.channels,texture:x.texture,texCoord:x.texCoord})),hasMipFilter:full,mipLevels:mips.extents.length,estimatedRGBA8Bytes:mips.rgba8Bytes};});
  const compatible=[...by(resList,r=>JSON.stringify([r.sha256,r.transfer,r.roleClass,samplerKey(r.sampler)])).values()],compatibleDuplicateResources=compatible.filter(g=>g.length>1).map(a=>({sha256:a[0].sha256,transfer:a[0].transfer,roleClass:a[0].roleClass,sampler:a[0].sampler,resources:a.map(x=>x.id),images:a.map(x=>x.image),imageNames:a.map(x=>x.imageName),potentialRGBA8Bytes:a[0].estimatedRGBA8Bytes*(a.length-1)}));
  const bindMat=by(activeBindings,b=>b.material),aggregate=new Map(),partMaterials=[],cache=new Map();
  for(const node of scene){
    const mesh=j.meshes[node.mesh],local=new Map(),linear=[node.M[0],node.M[1],node.M[2],node.M[4],node.M[5],node.M[6],node.M[8],node.M[9],node.M[10]];
    for(const [pi,p] of mesh.primitives.entries()){
      const id=p.material,bs=bindMat.get(id)||[],uvWanted=bs.some(b=>b.texCoord===0),
        key=node.mesh+':'+pi+':'+JSON.stringify(linear);
      if(!cache.has(key))cache.set(key,primitiveDensity(g,p,node.M,uvWanted));
      const q=cache.get(key);addStats(local.get(id)||local.set(id,stats()).get(id),q);addStats(aggregate.get(id)||aggregate.set(id,stats()).get(id),q);
    }
    for(const [id,s] of local){if(!bindMat.has(id))continue;const d=summarize(s);
      partMaterials.push({nodeIndex:node.id,part:node.name,material:id,materialName:j.materials[id].name,triangles:s.triangles,uvDensity:d,
        resolutionPlan:sizes.map(size=>({size,texels_per_m:scaledDensity(d,size,target,s)}))});}
  }
  const materialRows=[...aggregate].map(([id,s])=>{const d=summarize(s),bs=bindMat.get(id)||[],resourceIds=resList.filter(r=>r.materialIndices.includes(id)).map(r=>r.id),
    plan=bs.length?sizes.map(size=>({size,texels_per_m:scaledDensity(d,size,target,s)})):[],
    smallestListedAtTargetP10=target==null?null:plan.filter(p=>p.texels_per_m.p10!=null&&p.texels_per_m.p10>=target).sort((a,b)=>a.size-b.size)[0]?.size??null;
    return {material:id,name:j.materials[id].name,triangles:s.triangles,area_m2:f(s.area),activeBindingCount:bs.length,unsupportedUVBindings:bs.filter(b=>b.texCoord!==0).length,resourceIds,estimatedReferencedRGBA8Bytes:sum(resourceIds,i=>resList[i].estimatedRGBA8Bytes),
      uvDensity:bs.length?d:null,actualBindings:bs.map(b=>({...b,dimensions:[images[b.image].width,images[b.image].height],texels_per_m:b.texCoord===0?scaledDensity(d,Math.sqrt(images[b.image].width*images[b.image].height),target,s):null})),
      resolutionPlan:plan,smallestListedAtTargetP10};}).sort((a,b)=>b.estimatedReferencedRGBA8Bytes-a.estimatedReferencedRGBA8Bytes||b.triangles-a.triangles);
  const textureObjects=(j.textures||[]).map((t,i)=>({texture:i,name:t.name??'texture_'+i,image:t.source,samplerIndex:t.sampler,sampler:samplerOf(j.samplers[t.sampler]),allBindings:bindings.filter(b=>b.texture===i).length,activeBindings:activeBindings.filter(b=>b.texture===i).length}));
  const bytesAuth=sum(resList,x=>x.estimatedRGBA8Bytes),bytesCompatible=sum(compatible,x=>x[0].estimatedRGBA8Bytes),compressedTotal=sum(images,x=>x.byteLength),compressedUnique=sum(payloadGroups,x=>x[0].byteLength);
  const plans=sizes.map(size=>({size,estimatedRGBA8BytesAsAuthored:sum(resList,r=>mipExtents(size,size,r.hasMipFilter).rgba8Bytes),estimatedRGBA8BytesIfCompatiblePayloadsShared:sum(compatible,r=>mipExtents(size,size,r[0].hasMipFilter).rgba8Bytes)}));
  return {schema:'n0ise.model-texture-review.v1',source:{sha256:hash(bytes),byteLength:bytes.length,triangleReferences:triangleRefs,meshNodes:scene.length,materialCount:(j.materials||[]).length,activeMaterialCount:activeMaterials.size},
    settings:{uniformSquareSizes:sizes,targetDensity_texels_per_m:target},
    inventory:{images:images.length,textures:(j.textures||[]).length,uniqueImagePayloads:payloadGroups.length,allMaterialBindings:bindings.length,activeMaterialBindings:activeBindings.length,unsupportedUVBindings:activeBindings.filter(b=>b.texCoord!==0).length,
      encodedImageBytes:compressedTotal,uniqueEncodedImageBytes:compressedUnique,redundantExactEncodedBytes:compressedTotal-compressedUnique,
      activeTextureObjects:new Set(activeBindings.map(b=>b.texture)).size,activeCompatibleResourceGroups:compatible.length,activeAuthoredResourceGroups:resList.length,
      estimatedRGBA8BytesAsAuthored:bytesAuth,estimatedRGBA8BytesIfCompatiblePayloadsShared:bytesCompatible,potentialCompatibleRGBA8Bytes:bytesAuth-bytesCompatible,
      unboundImageIndices:images.filter(i=>!i.allBindings).map(i=>i.image),unboundTextureIndices:(j.textures||[]).map((x,i)=>i).filter(i=>!bindings.some(b=>b.texture===i))},
    uniformResolutionEstimates:plans,duplicatePayloads,compatibleDuplicateResources,images,textureObjects,textureResources:resList,materials:materialRows,partMaterials,
    notes:['PNG dimensions and encoded bytes are from exact embedded payloads. Unfiltered sample bytes are implied by the PNG header, not a measured decode heap. RGBA8 estimates sum every mip extent for authored sampler filters; these are approximate GPU storage, not measured residency/compression/driver allocation.','Active resource grouping uses image index + sampler state + transfer + role class. Compatible potential reuse additionally hashes encoded payload bytes; it is an opportunity, not proof a renderer already deduplicates or a guarantee mip behavior matches. Exact duplicate file payloads can be shared independently of GPU texture semantics.','Density uses actual world-transformed triangle surface area and absolute UV0 triangle area, weighted by surface area. Percentiles are area-equivalent repeats/metre multiplied by sqrt(image pixels); they conceal anisotropy, chart overlap, projected angle, mip filtering and distance. Zero-area UVs and unmapped area are shown.','Uniform square resolution estimates are arithmetic alternatives, not rebaked/compressed files or visual quality scores; target density is a user-selected comparison threshold, not a universal standard. Part/role memory values overlap if resources are shared; do not sum them as global GPU totals.']};
}
export function reviewTextureFile(file,o={}) {
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()||!file.toLowerCase().endsWith('.glb'))throw new Error('Texture review needs a native self-contained .glb file.');
  if(fs.statSync(file).size>TEXTURE_REVIEW_LIMITS.bytes)throw new Error('Native GLB exceeds texture review byte limit.');
  return textureReview(fs.readFileSync(file),o);
}
