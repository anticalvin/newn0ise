// n0ise headless model comparison. Exact ordered payload fingerprints plus bounded
// canonical triangles avoid confusing vertex/triangle reordering with a surface edit.
// All measurements and vertex coordinates are normalized to metres; no snapping.
// This is read-only evidence, not mesh correspondence, CSG or an asset migration.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { UNIT_M } from '../src/model/export.js';
import { bbox } from '../src/model/geom.js';
import { photo, text } from '../src/model/photo.js';
import { encodePNG } from '../src/model/png.js';

export const DIFF_MAX_CANONICAL_PART = 500_000;
export const DIFF_MAX_CANONICAL_TOTAL = 2_000_000;
const hash = s => createHash('sha256').update(s).digest('hex');
const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const tidy = x => x === 0 ? 0 : x;
const metric = n => Number.isFinite(n) ? +n.toPrecision(10) : null;
const vec = a => a.map(metric);
const canonicalValue = v => {
  if (v == null || typeof v !== 'object') return typeof v === 'number' ? tidy(v) : v;
  if (Array.isArray(v) || ArrayBuffer.isView(v)) return Array.from(v, canonicalValue);
  return Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, canonicalValue(v[k])]));
};
const stable = v => JSON.stringify(canonicalValue(v));
const matches = (names, n) => names?.some(x => n === x || n.startsWith(x + '.'));
const has = (obj,k) => Object.prototype.hasOwnProperty.call(obj,k);
const filtered = (r, o = {}) => r.parts.filter(p => (!o.only?.length || matches(o.only,p.name)) && !matches(o.hide,p.name));
const phys = r => UNIT_M[r.unit] || 1;

function bufferHash(a, kind, scale = 1) {
  const stride = kind === 'f64' ? 8 : 4, h = createHash('sha256'), page = Buffer.allocUnsafe(8192 * stride);
  for (let i = 0; i < a.length; i += 8192) {
    const n = Math.min(8192, a.length - i);
    for (let j = 0; j < n; j++) if (kind === 'f64') page.writeDoubleLE(tidy(a[i+j] * scale), j*8); else page.writeUInt32LE(a[i+j],j*4);
    h.update(page.subarray(0,n*stride));
  }
  return h.digest('hex');
}

function materialTable(r) {
  return r.materials.map((m, i) => {
    const { name, ...properties } = m, props=canonicalValue(properties), appearance=hash(stable(props)), identity=hash(stable({name,appearance}));
    return { name: name || ('material_' + i), props, appearance, identity, aBytes: Buffer.from(appearance,'hex'), iBytes: Buffer.from(identity,'hex') };
  });
}

function partPayload(p, r, table) {
  const mesh = p.mesh, scale = phys(r), b = p.bbox || bbox(mesh), usage = new Map(), faces = new Map(), a = createHash('sha256'), n = createHash('sha256');
  const nt = mesh.idx.length / 3;
  for (let t=0;t<nt;t++) {
    const m = table[mesh.mat?.[t]] || table[0];
    if (!m) throw new Error('Missing material in ' + p.name);
    a.update(m.aBytes); n.update(m.iBytes);
    const item=usage.get(m.identity); if (item) item.triangles++; else usage.set(m.identity,{name:m.name,appearance:m.appearance,identity:m.identity,triangles:1,properties:m.props});
    faces.set(m.appearance,(faces.get(m.appearance)||0)+1);
  }
  const materials=[...usage.values()].sort((x,y)=>order(x.name,y.name)||order(x.identity,y.identity)), appearanceUsage = [...faces].sort((x,y)=>order(x[0],y[0]));
  const bounds={min:vec(b.min.map(x=>x*scale)),max:vec(b.max.map(x=>x*scale)),size:vec(b.size.map(x=>x*scale)),centre:vec(b.min.map((x,k)=>(x+b.max[k])*0.5*scale))};
  return { part:p, scale, table, meta:{name:p.name,vertices:mesh.pos.length/3,triangles:nt,bounds_m:bounds,fingerprints:{positions:bufferHash(mesh.pos,'f64',scale),indices:bufferHash(mesh.idx,'u32'),faceAppearance:a.digest('hex'),faceIdentity:n.digest('hex')},materials}, appearanceUsage };
}

function byName(parts) {
  const m=new Map();
  for(const p of parts){if(m.has(p.name))throw new Error('Cannot compare ambiguous duplicate part name: '+p.name);m.set(p.name,p);}
  return m;
}

// Exact oriented triangle multiset. Each triangle begins with its lexically
// smallest cyclic vertex ordering (winding is retained); records are sorted by
// coordinates, then material fingerprints for duplicate coincident faces.
// Store 9 doubles/triangle and one order array, not a string/buffer per triangle.
function canonicalTriangles(x) {
  const {part:p,scale,table}=x, {pos,idx,mat}=p.mesh, nt=idx.length/3, coordinates=new Float64Array(nt*9), orderOf=Uint32Array.from({length:nt},(_,i)=>i), candidates=new Array(3);
  const cmpVertex=(i,j)=>{for(let k=0;k<3;k++){const c=order(pos[i*3+k]*scale,pos[j*3+k]*scale);if(c)return c;}return 0;};
  for(let t=0;t<nt;t++) {
    candidates[0]=idx[t*3];candidates[1]=idx[t*3+1];candidates[2]=idx[t*3+2];
    let start=0;
    for(let s=1;s<3;s++){for(let k=0;k<3;k++){const c=cmpVertex(candidates[(s+k)%3],candidates[(start+k)%3]);if(c<0){start=s;break;}if(c>0)break;}}
    for(let j=0;j<3;j++)for(let k=0;k<3;k++)coordinates[t*9+j*3+k]=tidy(pos[candidates[(start+j)%3]*3+k]*scale);
  }
  const mOf=t=>table[mat?.[t]]||table[0];
  orderOf.sort((a,b)=>{
    for(let k=0;k<9;k++){const c=order(coordinates[a*9+k],coordinates[b*9+k]);if(c)return c;}
    const A=mOf(a),B=mOf(b);return order(A.appearance,B.appearance)||order(A.identity,B.identity);
  });
  const geo=createHash('sha256'), appearance=createHash('sha256'), identity=createHash('sha256'), record=Buffer.allocUnsafe(72);
  for(const t of orderOf) {
    for(let j=0;j<9;j++)record.writeDoubleLE(coordinates[t*9+j],j*8);
    const m=mOf(t);geo.update(record);appearance.update(record).update(m.aBytes);identity.update(record).update(m.iBytes);
  }
  return {orientedTriangles:geo.digest('hex'),faceAppearance:appearance.digest('hex'),faceIdentity:identity.digest('hex')};
}

function fieldsChanged(a,b,prefix='') {
  if (stable(a)===stable(b)) return [];
  const plain=v=>v!=null&&typeof v==='object'&&!Array.isArray(v)&&!ArrayBuffer.isView(v);
  if(plain(a)&&plain(b)){
    const out=[];for(const k of [...new Set([...Object.keys(a),...Object.keys(b)])].sort())out.push(...fieldsChanged(a[k],b[k],prefix?prefix+'.'+k:k));return out;
  }
  return [{field:prefix||'properties',before:a===undefined?null:a,after:b===undefined?null:b,beforePresent:a!==undefined,afterPresent:b!==undefined}];
}
function materialDefinitions(A,B) {
  const mapByName=L=>{const m=new Map();for(const x of L)(m.get(x.name)||m.set(x.name,[]).get(x.name)).push(x);return m;}, a=mapByName(A),b=mapByName(B), out=[];
  for(const name of [...new Set([...a.keys(),...b.keys()])].sort()){
    const A=a.get(name)||[],B=b.get(name)||[];
    if(A.length===1&&B.length===1){
      const fields=fieldsChanged(A[0].properties,B[0].properties);if(fields.length)out.push({name,kind:'changed',fields});
    } else {
      for(const x of A)if(!B.some(y=>x.identity===y.identity))out.push({name,kind:'removed',appearance:x.appearance,properties:x.properties});
      for(const x of B)if(!A.some(y=>x.identity===y.identity))out.push({name,kind:'added',appearance:x.appearance,properties:x.properties});
    }
  }
  return out;
}

function orderedVertexDelta(A,B) {
  const x=A.part.mesh.pos,y=B.part.mesh.pos,n=x.length/3;
  if(x.length!==y.length||A.meta.fingerprints.indices!==B.meta.fingerprints.indices||!n)return null;
  const origin=[0,1,2].map(k=>y[k]*B.scale-x[k]*A.scale);let max=0,sum=0,uniform=true,changed=0;
  for(let i=0;i<x.length;i+=3){
    const d=[0,1,2].map(k=>y[i+k]*B.scale-x[i+k]*A.scale),sq=d.reduce((n,v)=>n+v*v,0);if(sq>0)changed++;
    max=Math.max(max,sq);sum+=sq;
    if(d.some((v,k)=>Math.abs(v-origin[k])>1e-12))uniform=false;
  }
  return {count:n,changed,max_m:metric(Math.sqrt(max)),rms_m:metric(Math.sqrt(sum/n)),uniformDisplacement_m:uniform?vec(origin):null,basis:'paired ordered vertices with identical index buffer (not a mesh correspondence solve)'};
}

function comparison(A,B,budget) {
  const f=A.meta.fingerprints,g=B.meta.fingerprints,pos=f.positions!==g.positions,idx=f.indices!==g.indices,rawChanged=pos||idx;
  let orientedTriangleSetChanged=rawChanged?null:false, canonical=null, canonicalStatus=rawChanged?'not-compared (budget)':'not-needed (identical ordered geometry)', faceAppearanceChanged=null,faceIdentityChanged=null;
  if(rawChanged && A.meta.triangles<=DIFF_MAX_CANONICAL_PART && B.meta.triangles<=DIFF_MAX_CANONICAL_PART && A.meta.triangles+B.meta.triangles<=budget.remaining) {
    budget.remaining-=A.meta.triangles+B.meta.triangles;
    const a=canonicalTriangles(A),b=canonicalTriangles(B);canonical={before:a,after:b};canonicalStatus='compared';
    orientedTriangleSetChanged=a.orientedTriangles!==b.orientedTriangles;
    if(!orientedTriangleSetChanged){faceAppearanceChanged=a.faceAppearance!==b.faceAppearance;faceIdentityChanged=a.faceIdentity!==b.faceIdentity;}
  }
  // If index topology/order is unchanged, compare the ordered face slots even
  // when vertices moved. Otherwise do not claim correspondence for a changed surface.
  if(!idx && faceAppearanceChanged===null){faceAppearanceChanged=f.faceAppearance!==g.faceAppearance;faceIdentityChanged=f.faceIdentity!==g.faceIdentity;}
  const a=A.meta.materials,b=B.meta.materials,as=[...new Set(a.map(x=>x.appearance))].sort(),bs=[...new Set(b.map(x=>x.appearance))].sort(),ai=a.map(x=>x.identity).sort(),bi=b.map(x=>x.identity).sort();
  const appearanceDefinitionsChanged=stable(as)!==stable(bs),materialIdentityChanged=stable(ai)!==stable(bi),namedMaterialUsageChanged=stable(a.map(x=>[x.identity,x.triangles]))!==stable(b.map(x=>[x.identity,x.triangles])),appearanceUsageChanged=stable(A.appearanceUsage)!==stable(B.appearanceUsage);
  const definitions=materialDefinitions(a,b), namedDefinitionChanged=definitions.some(x=>x.kind==='changed'), matChanged=appearanceDefinitionsChanged||materialIdentityChanged||faceAppearanceChanged===true||faceIdentityChanged===true||(!rawChanged&&appearanceUsageChanged);
  const changed=rawChanged||matChanged||A.meta.triangles!==B.meta.triangles||A.meta.vertices!==B.meta.vertices;
  return {changed,geometry:{positionsChanged:pos,indicesChanged:idx,orderedPayloadChanged:rawChanged,orientedTriangleSetChanged,canonicalStatus,...(canonical?{canonical}:{}),...(pos&& !idx?{orderedVertexDelta:orderedVertexDelta(A,B)}:{})},material:{appearanceDefinitionsChanged,namedDefinitionChanged,materialIdentityChanged,faceAppearanceChanged,faceIdentityChanged,namedMaterialUsageChanged,appearanceUsageChanged,definitions,assignmentBasis:!idx?'ordered faces with identical index buffer':orientedTriangleSetChanged===false?'canonical oriented triangles':'no correspondence (triangle set differs or not compared)'}};
}

const sizes = b=>b.size.map(x=>+x.toPrecision(5)).join(' × ');
function bitsFor(c) {
  const a=c.before,b=c.after,g=c.geometry,m=c.material,bits=[];
  if(sizes(a.bounds_m)!==sizes(b.bounds_m))bits.push(sizes(a.bounds_m)+' → '+sizes(b.bounds_m)+' m');
  const mv=b.bounds_m.centre.map((v,k)=>metric(v-a.bounds_m.centre[k]));if(mv.some(x=>Math.abs(x)>1e-6))bits.push('moved '+mv.join(', ')+' m');
  if(a.triangles!==b.triangles)bits.push(a.triangles+' → '+b.triangles+' triangles');
  if(a.vertices!==b.vertices)bits.push(a.vertices+' → '+b.vertices+' vertices');
  if(g.orderedPayloadChanged){
    if(g.orientedTriangleSetChanged===false)bits.push('mesh encoding changed; identical oriented triangles');
    else if(g.orientedTriangleSetChanged===null)bits.push('ordered mesh payload changed (canonical comparison bounded)');
    else bits.push('oriented triangle set changed'+(g.positionsChanged?' (positions)':'')+(g.indicesChanged?' (indices)':''));
    if(g.orderedVertexDelta&&g.orderedVertexDelta.max_m>0)bits.push('paired max vertex delta '+g.orderedVertexDelta.max_m+' m');
  }
  if(m.appearanceDefinitionsChanged||m.namedDefinitionChanged){
    const fields=m.definitions.flatMap(x=>x.fields?.map(y=>x.name+'.'+y.field)||[x.name+' '+x.kind]);bits.push('material properties changed'+(fields.length?': '+fields.slice(0,6).join(', '):''));
  } else if(m.materialIdentityChanged)bits.push('material identities/names changed (same used appearance definitions)');
  if(m.faceAppearanceChanged===true)bits.push('per-face resolved material appearance changed');
  else if(m.faceIdentityChanged===true)bits.push('per-face material identity changed');
  return bits.length?bits:['payload changed'];
}

export function modelDiff(before,after,o={}) {
  const A=filtered(before,o),B=filtered(after,o);if(!A.length&&!B.length)throw new Error('No parts match the comparison filters.');
  const ta=materialTable(before),tb=materialTable(after),aa=byName(A),bb=byName(B),names=[...new Set([...aa.keys(),...bb.keys()])].sort(),budget={remaining:DIFF_MAX_CANONICAL_TOTAL},changes=[],unchanged=[];
  const ra=new Map(),rb=new Map(), get=(cache,parts,r,table,name)=>{if(!cache.has(name))cache.set(name,partPayload(parts.get(name),r,table));return cache.get(name);};
  for(const name of names){
    const a=aa.has(name)?get(ra,aa,before,ta,name):null,b=bb.has(name)?get(rb,bb,after,tb,name):null;
    if(!a){changes.push({name,kind:'added',after:b.meta});continue;}
    if(!b){changes.push({name,kind:'removed',before:a.meta});continue;}
    const c=comparison(a,b,budget);
    if(c.changed){const entry={name,kind:'modified',before:a.meta,after:b.meta,geometry:c.geometry,material:c.material};entry.notes=bitsFor(entry);changes.push(entry);}
    else unchanged.push(name);
  }
  const added=changes.filter(x=>x.kind==='added'),removed=changes.filter(x=>x.kind==='removed'),modified=changes.filter(x=>x.kind==='modified'),possibleRenames=[];
  const payloadKey=p=>stable(p.fingerprints), ma=new Map(),mb=new Map();
  for(const x of removed){const k=payloadKey(x.before);(ma.get(k)||ma.set(k,[]).get(k)).push(x.name);}
  for(const x of added){const k=payloadKey(x.after);(mb.get(k)||mb.set(k,[]).get(k)).push(x.name);}
  for(const [k,names] of ma)if(names.length===1&&mb.get(k)?.length===1)possibleRenames.push({before:names[0],after:mb.get(k)[0],reason:'identical ordered normalized mesh and named material payload'});
  const lines=[...added.map(x=>'+ '+x.name+'  '+sizes(x.after.bounds_m)+' m'),...removed.map(x=>'- '+x.name+'  '+sizes(x.before.bounds_m)+' m'),...modified.map(x=>'~ '+x.name+'  '+x.notes.join('; ')),...possibleRenames.map(x=>'= possible rename '+x.before+' → '+x.after)];
  if(before.unit!==after.unit)lines.unshift('units '+before.unit+' → '+after.unit+' (geometry compared in metres)');
  return {schema:'n0ise.model-diff.v1',before:{unit:before.unit||'m',parts:A.length},after:{unit:after.unit||'m',parts:B.length},summary:{added:added.length,removed:removed.length,modified:modified.length,unchanged:unchanged.length,possibleRenames:possibleRenames.length},canonicalBudget:{maxPerPart:DIFF_MAX_CANONICAL_PART,maxTotal:DIFF_MAX_CANONICAL_TOTAL,processedTriangles:DIFF_MAX_CANONICAL_TOTAL-budget.remaining},changes,unchanged,possibleRenames,lines};
}

// Matched-frame comparison. Use union physical bounds, never each scene's own
// auto-frame; otherwise a scale or position change can disappear visually.
function boundsOf(parts,scale,B) {
  for(const p of parts){const b=p.bbox||bbox(p.mesh);for(let k=0;k<3;k++){B.min[k]=Math.min(B.min[k],b.min[k]*scale);B.max[k]=Math.max(B.max[k],b.max[k]*scale);}}
}
export function renderModelComparison(before,after,out,o={}) {
  const mode=o.mode||'lit',views=o.views||['hero'];
  if(!views.length||views.length>6)throw new Error('Comparison sheet needs 1–6 views. Make separate sheets for more angles.');
  if(mode==='depth'||o.labels||o.transparent)throw new Error('Comparison sheets use matched opaque pixels: no labels, transparency or independently-normalized depth mode.');
  const A=filtered(before,o),B=filtered(after,o),F={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
  const focus=p=>!o.focus?.length||matches(o.focus,p.name);boundsOf(A.filter(focus),phys(before),F);boundsOf(B.filter(focus),phys(after),F);
  if(!Number.isFinite(F.min[0]))throw new Error('No matching geometry in either comparison frame.');
  const W=o.width||1800,cw=Math.floor(W/3),head=36,H=o.height||Math.min(2400,views.length*(Math.round(cw*0.7)+head)),rowH=Math.floor(H/views.length),ch=rowH-head,w=cw*3,h=rowH*views.length;
  if(cw<96||ch<96||w*h>6e6)throw new Error('Comparison sheet too small/large for three columns. Use e.g. --size 1800x960 with two views.');
  const centre=o.target?o.target.map(x=>x*phys(before)):F.min.map((x,k)=>(x+F.max[k])/2),diam=Math.max(1e-9,Math.hypot(...F.max.map((v,k)=>v-F.min[k]))),span=o.span==null?diam*1.12*Math.max(1,ch/cw):o.span*phys(before);
  const pixels=new Uint8Array(w*h*3).fill(35), rows=[], copy=(bytes,x,y)=>{for(let j=0;j<ch;j++)pixels.set(bytes.subarray(j*cw*3,(j+1)*cw*3),((y+j)*w+x)*3);};
  const render=(r,parts,view)=>{
    if(!parts.length)return {rgb:new Uint8Array(cw*ch*3).fill(198),camera:null,renderedParts:[]};
    const u=phys(r),section=o.section?[o.section[0],o.section[1]*phys(before)/u,o.section[2]]:undefined;
    return photo({...r,parts},{...o,only:undefined,hide:undefined,focus:undefined,section,view,width:cw,height:ch,orthographic:true,target:centre.map(x=>x/u),span:span/u,mode,transparent:false,labels:false,caption:null,floor:o.floor});
  };
  for(let i=0;i<views.length;i++){
    const view=views[i],a=render(before,A,view),b=render(after,B,view),heat=new Uint8Array(cw*ch*3),compared=!!(a.camera&&b.camera);let count=0,visible=0,max=0,sum=0;
    for(let k=0;k<a.rgb.length;k+=3){
      if(!compared){heat[k]=24;heat[k+1]=27;heat[k+2]=30;continue;}
      const dr=Math.abs(a.rgb[k]-b.rgb[k]),dg=Math.abs(a.rgb[k+1]-b.rgb[k+1]),db=Math.abs(a.rgb[k+2]-b.rgb[k+2]),d=Math.max(dr,dg,db),v=Math.min(1,d*3/255);if(d)count++;if(d>=8)visible++;max=Math.max(max,d);sum+=dr+dg+db;heat[k]=24+231*v;heat[k+1]=27+123*v;heat[k+2]=30+30*v;
    }
    const y=i*rowH;copy(a.rgb,0,y+head);copy(b.rgb,cw,y+head);copy(heat,2*cw,y+head);
    text(pixels,w,h,'BEFORE '+view+(a.renderedParts.length?'':' (absent)'),12,y+24,15,[245,245,245]);
    text(pixels,w,h,'AFTER '+view+(b.renderedParts.length?'':' (absent)'),cw+12,y+24,15,[245,245,245]);
    text(pixels,w,h,compared?'ABS RGB DIFF x3  '+count+' px':'ABSENT SIDE - NO RGB METRIC',2*cw+12,y+24,15,[245,206,128]);
    rows.push({view,pixels:cw*ch,compared,changedPixels:compared?count:null,significantPixels:compared?visible:null,maxChannelDelta:compared?max:null,meanAbsChannelDelta:compared?metric(sum/(cw*ch*3)):null,cameraBefore:a.camera,cameraAfter:b.camera,partsBefore:a.renderedParts,partsAfter:b.renderedParts});
  }
  fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.writeFileSync(out,encodePNG(pixels,w,h,b=>zlib.deflateSync(b)));
  return {file:out,width:w,height:h,cellWidth:cw,cellHeight:ch,mode,target_m:vec(centre),verticalSpan_m:metric(span/(o.zoom||1)),orthographic:true,rows,note:'CPU preview metrics measure visible RGB differences, not geometry equivalence. Depth normalization is not shared; that mode is disabled.'};
}
