// A local Workshop notebook is data, never a publication. Keep it apart from the network identity, room saves and Archive.
import { fromCore, FORMAT } from './fromcore.js';
const fail = message => { throw new Error(message); };
const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const finite = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
const vec = (v, n, a, b) => Array.isArray(v) && v.length === n && v.every(x => finite(x, a, b));
const clean = (v, n) => Array.from(String(v ?? '').normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,' ').trim()).slice(0,n).join('');
export const NOTEBOOK = 'n0.neural-workshop/1', MAX_GLBS = 10, GLB_BYTES = 4 * 1024 * 1024, WORLD_BYTES = 10 * 1024 * 1024;
export const STUDIO_STYLES = ['painted','photo','gouache','film','console','console2','handheld','etching','print','deep','memory'];
const SHAPES = ['box','sphere','cylinder','cone','plane','wall','torus'], TYPES = ['cube','wall','floor','platform','pillar','ball','capsule','knot','sphere','torus','plane','cylinder','cone'];
const PREFABS = ['spawn','platform','stairs','room','door','ladder','target'];
const PROPS = ['crate','bench','streetlamp','chair','table','bin','vending','phonebooth'];
const SCENE_KEYS = ['things','ground','lamps','materials','time','weather','sky','fog','water','seed','look','grade','exposure','light','about'];
export function plainData(x, budget = 400000) {
  let size = 0, nodes = 0;
  function walk(v, depth) {
    if (++nodes > 16000 || depth > 12) fail('The scene has too many nested parts.');
    if (v === null || typeof v === 'boolean') return;
    if (typeof v === 'number') { if (!Number.isFinite(v) || Math.abs(v) > 1e9) fail('A number is outside the supported range.'); return; }
    if (typeof v === 'string') { if (v.length > 1024 || /:\/\/|^(?:data|blob|javascript|file):/i.test(v)) fail('External files, URLs and embedded code are not supported.'); size += v.length; return; }
    if (!isObj(v) && !Array.isArray(v)) fail('The scene must contain JSON only.');
    for (const [k,q] of Object.entries(v)) {
      if (/^(?:__proto__|constructor|prototype|uri|url|mesh|script|scripts|pictures|picture|path|asset|assetId|offsetPath)$/i.test(k)) fail('Unsupported scene field: ' + k + '.');
      size += k.length; walk(q,depth+1);
      if (size > budget) fail('The scene is too large.');
    }
  }
  walk(x,0); if (JSON.stringify(x).length > budget) fail('The scene is too large.');
}
// Film compilation itself checks names and parameters. Bound the cost before handing it to that compiler.
// Explicit primitive-based scenes only; arbitrary generators, scatter, repeat and procedural presets are not imported yet.
export function manifest(doc) {
  if (!isObj(doc)) fail('Choose a Core world or Film scene JSON.');
  if (doc.format === 'n0ise-world') {
    plainData(doc);
    if(doc.rules?.length || doc.looks?.length || Object.keys(doc.assets||{}).length || Object.keys(doc.prefabs||{}).length || (doc.instances||[]).some(p=>p.parent || p.phys?.type==='dynamic' || p.phys?.type==='kinematic' || p.climb || p.params?.weapon)) fail('This Core project uses unsupported behavior, hierarchy or embedded assets. Export static geometry as GLB or remove those capabilities.');
    if (Object.values(doc.materials||{}).some(m=>m?.pattern)) fail('Patterned Core materials require a baked GLB texture in Workshop v1.');
    if (!Array.isArray(doc.instances) || doc.instances.length > 240 || Object.keys(doc.materials || {}).length > 64 || (doc.lights || []).length > 16) fail('Too many Core parts (240), materials (64) or lights (16).');
    for (const p of doc.instances) {
      if (!isObj(p)) fail('A Core part is not valid.');
      if (p.visible === false) continue;
      if (p.prefab ? !PREFABS.includes(p.prefab) : !TYPES.includes(p.type)) fail('Unsupported Core part: ' + clean(p.prefab || p.type || 'model',40) + '. Import its GLB separately.');
      if (['capsule','knot'].includes(p.type)) fail('Capsules and knots cannot yet be transferred exactly; import their GLB instead.');
      if (p.scale != null && !(finite(p.scale, .01, 20))) fail('Only uniform scales can be transferred from Core.');
      if (p.pos && !vec(p.pos,3,-180,180) || p.dims && !vec(p.dims,3,.01,100) || p.rot && !vec(p.rot,3,-360,360)) fail('A Core part is outside the Workshop bounds.');
      if (p.prefab && p.params?.openings && (!Array.isArray(p.params.openings) || p.params.openings.length > 12)) fail('A room has too many openings.');
    }
  }
  // Reject unsupported fields rather than quietly dropping imported behavior.
  if(doc.format===FORMAT && (doc.links?.length || doc.capabilities?.some?.(c=>!['staticScene','staticGLB','gravity'].includes(c)))) fail('This notebook contains unsupported links or capabilities.');
  if(doc.format !== FORMAT && doc.format !== 'n0ise-world' && (doc.shots?.length || doc.cuts?.length || doc.clock || doc.pictures)) fail('Camera timelines and picture layers are not supported in this static Workshop.');
  const converted = fromCore(doc), s = converted.scene;
  if (!isObj(s) || !Array.isArray(s.things) || s.things.length > 900 || (s.lamps || []).length > 16) fail('Use an explicit scene with up to 900 shapes and 16 lamps.');
  if (Object.keys(s).some(k => !SCENE_KEYS.includes(k))) fail('Only static explicit Film scenes are supported. Remove procedural presets, pictures and timelines.');
  plainData(s);
  for (const t of s.things) {
    if (!isObj(t) || !(SHAPES.includes(t.shape) || PROPS.includes(t.kit)) || t.shape && t.kit) fail('Use supported static shapes or small Film props. Import other models as GLB.');
    // Avoid array/grid/scatter/line/external generation paths and huge dimensions.
    if (Object.keys(t).some(k => /^(count|scatter|repeat|grid|line|path|instanc|along|children|atMany|place|copies|motion|animate)/i.test(k))) fail('Repeating, moving and scattered Film pieces are not supported in private worlds.');
    if (t.at && !(vec(t.at,2,-180,180) || vec(t.at,3,-180,180))) fail('A shape sits outside the Workshop bounds.');
    if (t.size && !(finite(t.size,.01,100) || vec(t.size,3,.01,100))) fail('A shape is outside the supported size.');
    if (t.scale != null && !(finite(t.scale,.01,20) || vec(t.scale,3,.01,20))) fail('A shape is outside the supported scale.');
    if (t.bevel != null && !finite(t.bevel,0,1)) fail('Unsupported bevel.');
  }
  const start = converted.start || [0, 6, Math.PI];
  if (!vec(start,3,-200,200)) fail('The starting point is not valid.');
  const radius = finite(converted.size,10,200) ? converted.size : 60;
  if(s.ground?.shape && s.ground.shape!=='flat')fail('Workshop v1 supports explicit flat ground; import real terrain as static GLB.');
  if(s.ground?.size != null&&!finite(s.ground.size,1,1000))fail('Ground is outside the Workshop size budget.');
  return { format: FORMAT, name: clean(converted.name,40) || 'Untitled world', scene: structuredClone(s), start: [Math.max(-radius+1,Math.min(radius-1,start[0])),Math.max(-radius+1,Math.min(radius-1,start[1])),Math.max(-Math.PI*2,Math.min(Math.PI*2,start[2]))], size: radius, style: clean(converted.style,20) || 'photo', laws: { g: finite(converted.laws?.g,.05,3)?converted.laws.g:1, jump:1, swim:false, time:1 } };
}
export function newNotebook() {
  return { format: NOTEBOOK, id: crypto.randomUUID(), rev: crypto.randomUUID(), name: 'A new world', scene: manifest({ format: FORMAT, name: 'A new world', size: 30, start:[0,6,Math.PI], style:'photo', scene:{time:'dusk',weather:'clear',ground:{shape:'flat',material:'limestone',size:80},things:[],lamps:[]} }), models: [] };
}
export const recordAddress = r => 'private:' + r.id.slice(0,8) + '-' + r.rev.slice(0,8);
const uuid = v => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
export function checkedRecord(record) {
  if (!isObj(record) || record.format !== NOTEBOOK || !uuid(record.id) || !uuid(record.rev) || !Array.isArray(record.models) || record.models.length > MAX_GLBS) fail('Not a valid Workshop notebook.');
  if(record.capabilities !== undefined && (!Array.isArray(record.capabilities) || record.capabilities.some(c=>!['staticScene','staticGLB','gravity'].includes(c)))) fail('This notebook requires a newer Workshop.');
  const name = clean(record.name,40); if (!name) fail('Name your world.');
  const scene = manifest(record.scene); let bytes = 0, tris = 0, pixels = 0; const ids = new Set();
  const models = record.models.map(m => {
    if (!uuid(m?.id) || ids.has(m.id) || !(m.bytes instanceof ArrayBuffer) || !vec(m.at,3,-150,150) || !finite(m.turn,-360,360) || !finite(m.scale,.05,10)) fail('Invalid model placement.');
    const info = inspectGLB(m.bytes); ids.add(m.id); bytes += m.bytes.byteLength; tris += info.tris; pixels += info.pixels;
    if (bytes > WORLD_BYTES || tris > 250000 || pixels > 12e6) fail('The models exceed the world budget (10 MB / 250,000 triangles / 12 million texture pixels).');
    if (Math.hypot(m.at[0],m.at[2]) > scene.size - .5) fail('Place the model inside the world boundary.');
    return { id:m.id, name:clean(m.name,60) || 'Model', bytes:m.bytes, at:[...m.at], turn:m.turn, scale:m.scale, info };
  });
  const source=record.source?.kind==='creator-copy'&&uuid(record.source.id)&&uuid(record.source.authorId)&&clean(record.source.author,32)?{kind:'creator-copy',id:record.source.id,authorId:record.source.authorId,author:clean(record.source.author,32)}:null;
  return { format:NOTEBOOK, capabilities:['staticScene','staticGLB','gravity'], id:record.id, rev:record.rev, name, scene:{ ...scene, name }, models, ...(source?{source}:{}) };
}
export function makeModel(bytes,name,at=[0,0,0]) { return { id:crypto.randomUUID(), name:clean(name,60), bytes, at, scale:1, turn:0, info:inspectGLB(bytes) }; }

// GLB 2.0, one BIN chunk. No external URI, sparse buffers, compressed geometry, animation, lights or instancing.
export function inspectGLB(bytes) {
  if (!(bytes instanceof ArrayBuffer) || bytes.byteLength > GLB_BYTES || bytes.byteLength < 28) fail('Use a single GLB no larger than 4 MB.');
  const d = new DataView(bytes); if (d.getUint32(0,true)!==0x46546c67 || d.getUint32(4,true)!==2 || d.getUint32(8,true)!==bytes.byteLength) fail('Not a valid GLB 2.0 file.');
  const jsonSize=d.getUint32(12,true), end=20+jsonSize;
  if (jsonSize>250000 || jsonSize%4 || d.getUint32(16,true)!==0x4e4f534a || end+8>bytes.byteLength || d.getUint32(end+4,true)!==0x004e4942 || end+8+d.getUint32(end,true)!==bytes.byteLength) fail('Malformed GLB chunks.');
  let j; try { j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(bytes,20,jsonSize))); } catch { fail('The GLB JSON is unreadable.'); }
  if (!isObj(j) || j.asset?.version!=='2.0' || j.animations?.length || j.skins?.length || j.cameras?.length) fail('Only static glTF 2.0 props are supported (no animation, skin or camera).');
  const ext = new Set(['KHR_materials_unlit','KHR_texture_transform']);
  if ([...(j.extensionsUsed||[]),...(j.extensionsRequired||[])].some(e=>!ext.has(e))) fail('Unsupported GLB extension. Re-export as ordinary static GLB without compression.');
  // Scan all fields, not just the top-level buffers. glTF materials and extras cannot point outside.
  let terms=0;
  function scan(v,depth=0) {
    if (++terms>18000 || depth>18) fail('GLB metadata is too complex.');
    if (typeof v==='number' && (!Number.isFinite(v)||Math.abs(v)>1e9)) fail('An invalid GLB number.');
    if (!v || typeof v!=='object') return;
    for(const [k,q] of Object.entries(v)) {
      if (['uri','__proto__','constructor','prototype','sparse','targets','skin','camera'].includes(k)) fail('External, sparse, animated or executable model data is not allowed.');
      if (k==='extensions' && Object.keys(q||{}).some(e=>!ext.has(e))) fail('Unsupported GLB extension.');
      scan(q,depth+1);
    }
  }
  scan(j);
  const bin= d.getUint32(end,true), arr=(v,n,section)=>{if(!Array.isArray(v)||v.length>n)fail('Invalid or too many GLB '+section+'.');return v;}, idx=(v,a)=>Number.isInteger(v)&&v>=0&&v<a.length;
  const buffers=arr(j.buffers,1,'buffers'), views=arr(j.bufferViews,256,'buffer views'), access=arr(j.accessors,256,'accessors'), meshes=arr(j.meshes,64,'meshes'), nodes=arr(j.nodes,128,'nodes'), scenes=arr(j.scenes,1,'scenes');
  if (buffers.length!==1 || !finite(buffers[0]?.byteLength,1,bin) || bin-buffers[0].byteLength>3) fail('Only a self-contained GLB buffer is supported.');
  const viewsValid=views.every(v=>isObj(v)&&v.buffer===0&&Number.isInteger(v.byteLength)&&v.byteLength>0&&Number.isInteger(v.byteOffset||0)&&(v.byteOffset||0)>=0&&(v.byteOffset||0)+v.byteLength<=buffers[0].byteLength&&(!v.byteStride||Number.isInteger(v.byteStride)&&v.byteStride>=4&&v.byteStride<=252));
  if (!viewsValid) fail('A GLB buffer view is out of bounds.');
  const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}, comp={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
  let decoded=0;
  for(const a of access) {
    if(!idx(a.bufferView,views)||!width[a.type]||!comp[a.componentType]||!Number.isInteger(a.count)||a.count<1||a.count>300000) fail('Invalid GLB accessor.');
    const v=views[a.bufferView], item=width[a.type]*comp[a.componentType], offset=a.byteOffset||0, stride=v.byteStride||item; decoded+=item*a.count;if(decoded>16e6)fail('The GLB decoded geometry exceeds its memory budget.');
    if (!Number.isInteger(offset)||offset<0||stride<item || offset+(a.count-1)*stride+item>v.byteLength) fail('A GLB accessor is out of bounds.');
  }
  let triangles=[], totalTriangles=0, totalVertices=0, scanned=new Set();
  for(const mesh of meshes) {
    const ps=arr(mesh.primitives,16,'primitives'); let count=0;
    for(const p of ps) {
      const a=p.attributes;
      if (p.mode!==undefined&&p.mode!==4 || !isObj(a) || !idx(a.POSITION,access) || access[a.POSITION].type!=='VEC3' || access[a.POSITION].componentType!==5126) fail('Only ordinary triangle meshes with float positions are supported.');
      for(const [k,v] of Object.entries(a)) if (!/^(POSITION|NORMAL|TANGENT|TEXCOORD_[01]|COLOR_0)$/.test(k)||!idx(v,access)||access[v].count!==access[a.POSITION].count) fail('Unsupported vertex attribute.');
      if (p.indices!==undefined && (!idx(p.indices,access)||access[p.indices].type!=='SCALAR'||![5121,5123,5125].includes(access[p.indices].componentType))) fail('Invalid triangle indices.');
      const n=p.indices===undefined?access[a.POSITION].count:access[p.indices].count;
      if(n%3) fail('Incomplete triangles.'); count+=n/3;totalTriangles+=n/3;if(totalTriangles>100000)fail('This GLB exceeds 100,000 triangles.');
      // Scan coordinates and indices before allocating Three.js objects.
      const coords=access[a.POSITION], bv=views[coords.bufferView], p0=end+8+(bv.byteOffset||0)+(coords.byteOffset||0), stride=bv.byteStride||12;
      if(!scanned.has(a.POSITION)){totalVertices+=coords.count;if(totalVertices>400000)fail('The GLB has too many vertices.');for(let i=0;i<coords.count;i++)for(let axis=0;axis<3;axis++)if(!finite(d.getFloat32(p0+i*stride+axis*4,true),-10000,10000))fail('Non-finite or oversized geometry.');scanned.add(a.POSITION);}
      if(p.indices!==undefined){const a2=access[p.indices], b=views[a2.bufferView], bytesPer=comp[a2.componentType], base=end+8+(b.byteOffset||0)+(a2.byteOffset||0);for(let i=0;i<a2.count;i++){const pos=base+i*(b.byteStride||bytesPer), v=bytesPer===1?d.getUint8(pos):bytesPer===2?d.getUint16(pos,true):d.getUint32(pos,true);if(v>=coords.count)fail('A triangle index is outside the vertices.');}}
      if(p.material!==undefined&&!idx(p.material,j.materials||[]))fail('Invalid material.');
    } triangles.push(count);
  }
  arr(j.materials||[],64,'materials'); arr(j.textures||[],16,'textures'); const images=arr(j.images||[],12,'images'); let pixels=0;
  for(const im of images) {
    if(!idx(im.bufferView,views)||!['image/png','image/jpeg'].includes(im.mimeType))fail('Only embedded PNG/JPEG textures are supported.');
    const v=views[im.bufferView], size=imageSize(new Uint8Array(bytes,end+8+(v.byteOffset||0),v.byteLength),im.mimeType);
    if(!size||size.some(x=>!finite(x,1,2048)))fail('A texture must fit within 2048 × 2048.'); pixels+=size[0]*size[1];
    if(pixels>12e6)fail('The textures exceed the image budget.');
  }
  if(scenes.length!==1 || j.scene!==undefined&&j.scene!==0)fail('Use one scene per GLB.');
  let tris=0, used=new Set();
  function node(i,depth=0){if(!idx(i,nodes)||depth>16||used.has(i))fail('The GLB node hierarchy is invalid.');used.add(i);const n=nodes[i];if(n.mesh!==undefined){if(!idx(n.mesh,meshes))fail('Invalid mesh index.');tris+=triangles[n.mesh];if(tris>100000)fail('This GLB exceeds 100,000 triangles.');}for(const c of n.children||[])node(c,depth+1);}
  for(const i of scenes[0].nodes||[])node(i);
  if(!tris)fail('There are no triangles in this model.');
  return {tris, nodes:used.size, textures:images.length, pixels};
}
function imageSize(b,mime) {
  const d=new DataView(b.buffer,b.byteOffset,b.byteLength);
  if(mime==='image/png'){if(b.length<24||d.getUint32(0)!==0x89504e47||d.getUint32(4)!==0x0d0a1a0a||d.getUint32(12)!==0x49484452)return null;return [d.getUint32(16),d.getUint32(20)];}
  if(b.length<4||b[0]!==255||b[1]!==216)return null;let p=2;
  while(p+4<b.length){if(b[p++]!==255)return null;const k=b[p++];if(k===255){p--;continue;}if(k===0xd8||k===0x01||k>=0xd0&&k<=0xd7)continue;if(k===0xda||k===0xd9)break;const l=d.getUint16(p);if(l<2||p+l>b.length)return null;if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(k)&&l>=7)return [d.getUint16(p+5),d.getUint16(p+3)];p+=l;}return null;
}
export function encodeNotebook(r) {
  const q=checkedRecord(r), base64 = b=>{const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);};
  return JSON.stringify({...q,models:q.models.map(m=>({...m,bytes:base64(m.bytes)}))});
}
export function decodeNotebook(text) {
  if(typeof text!=='string'||text.length>15e6)fail('The notebook is too large.');
  let r;try{r=JSON.parse(text);}catch{fail('The file is not readable JSON.');}
  if(r?.format===NOTEBOOK){if(!Array.isArray(r.models)||r.models.length>MAX_GLBS)fail('Invalid notebook models.');return checkedRecord({...r,id:crypto.randomUUID(),rev:crypto.randomUUID(),models:r.models.map(m=>{if(typeof m.bytes!=='string'||m.bytes.length>5.6e6)fail('Invalid embedded model.');let b;try{b=atob(m.bytes);}catch{fail('Invalid model bytes.');}return {...m,bytes:Uint8Array.from(b,c=>c.charCodeAt(0)).buffer};})});}
  const q=newNotebook();q.scene=manifest(r);q.name=q.scene.name;return q;
}
// The database is deliberately separate. A successful return means the transaction completed, not merely a put request.
export class WorkshopStore {
  constructor(factory=globalThis.indexedDB){this.factory=factory;this.db=null;}
  async open(){if(!this.factory)fail('Browser storage is unavailable. Export your notebook to keep it.');if(this.db)return this.db;this.db=await new Promise((yes,no)=>{const req=this.factory.open('n0-neural-workshop',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('worlds'))req.result.createObjectStore('worlds',{keyPath:'id'});};req.onerror=()=>no(req.error);req.onblocked=()=>no(Error('Storage is open in another tab.'));req.onsuccess=()=>yes(req.result);});return this.db;}
  async run(mode,op){const db=await this.open();return new Promise((yes,no)=>{const tx=db.transaction('worlds',mode);let result;try{const req=op(tx.objectStore('worlds'));req.onsuccess=()=>{result=req.result;};}catch(e){try{tx.abort();}catch{}no(e);return;}tx.oncomplete=()=>yes(result);tx.onabort=tx.onerror=()=>no(tx.error||Error('Could not save the workshop.'));});}
  async list(){const rows=await this.run('readonly',s=>s.getAll());return rows.map(r=>({id:r.id,name:r.name,rev:r.rev,changed:r.changed||0})).sort((a,b)=>b.changed-a.changed);}
  async read(id){const r=await this.run('readonly',s=>s.get(id));return r?checkedRecord(r):null;}
  async save(r){const q=checkedRecord(r);await this.run('readwrite',s=>s.put({...q,changed:Date.now()}));return q;}
  async delete(id){await this.run('readwrite',s=>s.delete(id));}
}
