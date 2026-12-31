/* n0ise Blender bridge: data-only, bounded, self-contained GLB from the trusted native export add-on.
   No Blender Python, third-party add-on code or script URLs are executed here. */
export const BLENDER_BRIDGE_SUFFIX = '.n0blender.glb';
export const BLENDER_BRIDGE_MAX_BYTES = 64 * 1024 * 1024;
export const isBlenderBridgeFile = name => String(name).toLowerCase().endsWith(BLENDER_BRIDGE_SUFFIX);
const fail = msg => { throw new Error('Blender bridge: ' + msg); };
const JSON_CHUNK = 0x4e4f534a, BIN_CHUNK = 0x004e4942;
const STATIC_EXTENSIONS = new Set(['KHR_materials_unlit','KHR_materials_clearcoat','KHR_materials_ior','KHR_materials_specular','KHR_materials_emissive_strength','KHR_materials_transmission','KHR_materials_volume','KHR_materials_sheen','KHR_materials_iridescence','KHR_materials_anisotropy','KHR_materials_dispersion','KHR_texture_transform','KHR_mesh_quantization','EXT_texture_webp']);
const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
const validIndex = (x, length) => Number.isInteger(x) && x >= 0 && x < length;

export function inspectBlenderBridgeGLB(bytes) {
  const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if(u.byteLength < 28 || u.byteLength > BLENDER_BRIDGE_MAX_BYTES) fail('file must be a GLB of at most 64 MiB.');
  const d = new DataView(u.buffer, u.byteOffset, u.byteLength);
  if(d.getUint32(0,true)!==0x46546c67 || d.getUint32(4,true)!==2 || d.getUint32(8,true)!==u.byteLength) fail('invalid glTF 2.0 binary header.');
  const n = d.getUint32(12,true);
  if(n===0 || n%4 || n>4*1024*1024 || 20+n+8>u.byteLength || d.getUint32(16,true)!==JSON_CHUNK) fail('invalid or oversized scene metadata.');
  const binStart=20+n, binLength=d.getUint32(binStart,true);
  if(binLength%4 || d.getUint32(binStart+4,true)!==BIN_CHUNK || binStart+8+binLength!==u.byteLength) fail('expected exactly one embedded binary chunk.');
  let j;
  try {j=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(u.subarray(20,20+n)));} catch {fail('invalid JSON scene metadata.');}
  if(!isObject(j)||!isObject(j.asset)||j.asset.version!=='2.0')fail('unsupported asset version.');
  for(const [k,max] of [['nodes',2000],['meshes',2000],['materials',512],['textures',512],['images',512],['buffers',1],['bufferViews',16000],['accessors',16000],['scenes',64]]){
    if(j[k]!=null&&(!Array.isArray(j[k])||j[k].length>max||j[k].some(x=>!isObject(x))))fail('invalid or oversized '+k+'.');
  }
  if(!j.meshes?.length||!j.nodes?.length||!j.scenes?.length||j.buffers?.length!==1)fail('no static scene geometry.');
  // Bridge v1 is baked, static output. No external file resolution or executable extras.
  if(j.animations?.length||j.skins?.length)fail('animated or skinned scenes require the ordinary GLB importer.');
  for(const field of ['extensionsUsed','extensionsRequired'])if(j[field]!==undefined&&(!Array.isArray(j[field])||j[field].some(x=>!STATIC_EXTENSIONS.has(x))))fail('unsupported static bridge extension. Re-export as uncompressed standard GLB, or use ordinary GLB import.');
  if(j.scene!==undefined&&!validIndex(j.scene,j.scenes.length))fail('invalid default scene.');
  // The bridge deliberately accepts no URI anywhere in the parsed JSON tree, even inside unknown extensions.
  // It is stricter than generic GLB import and never resolves sibling files or network URLs.
  const pending=[j];let inspected=0;
  while(pending.length){
    const x=pending.pop();if(++inspected>300000)fail('scene metadata is excessively complex.');
    if(!x||typeof x!=='object')continue;
    for(const [k,value] of Object.entries(x)){if(k.toLowerCase()==='uri')fail('external references are not allowed.');if(['__proto__','constructor','prototype'].includes(k))fail('unsafe metadata key.');if(k==='extensions'&&(!isObject(value)||Object.keys(value).some(x=>!STATIC_EXTENSIONS.has(x))))fail('unsupported static bridge extension in metadata.');if(value&&typeof value==='object')pending.push(value);}
  }
  const bu=j.buffers[0];
  if(!Number.isInteger(bu.byteLength)||bu.byteLength<0||bu.byteLength>binLength||binLength-bu.byteLength>3)fail('binary buffer length mismatch.');
  const views=j.bufferViews||[], access=j.accessors||[];
  for(const v of views){
    const off=v.byteOffset??0;
    if(v.buffer!==0||!Number.isInteger(off)||off<0||!Number.isInteger(v.byteLength)||v.byteLength<0||off+v.byteLength>bu.byteLength)fail('buffer view is out of bounds.');
  }
  for(const im of j.images||[])if(!validIndex(im.bufferView,views.length)||!['image/png','image/jpeg','image/webp','image/ktx2'].includes(im.mimeType))fail('images must be embedded supported textures.');
  const bytesOf={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},sizeOf={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};let decoded=0;
  for(const a of access){
    if(!Number.isInteger(a.count)||a.count<0||a.count>6000000||a.sparse!==undefined||!validIndex(a.bufferView,views.length)||!Object.hasOwn(bytesOf,a.componentType)||!Object.hasOwn(sizeOf,a.type))fail('invalid, sparse or oversized accessor.');
    const v=views[a.bufferView],element=bytesOf[a.componentType]*sizeOf[a.type],stride=v.byteStride??element,off=a.byteOffset??0;
    if(!Number.isInteger(off)||off<0||!Number.isInteger(stride)||stride<element||stride>252||off+(a.count?((a.count-1)*stride+element):0)>v.byteLength)fail('accessor exceeds its binary buffer view.');
    decoded+=a.count*element;
    if(decoded>128*1024*1024)fail('decoded accessor budget exceeded.');
  }
  const nodeChildren = j.nodes.map(x=>x.children??[]);
  // Avoid graph recursion loops and fan-out expansion through the native loader.
  const parents=new Uint8Array(j.nodes.length);
  for(const children of nodeChildren){
    if(!Array.isArray(children)||children.length>j.nodes.length||children.some(x=>!validIndex(x,j.nodes.length)))fail('invalid node graph.');
    for(const c of children)if(++parents[c]>1)fail('node graph has multiple parents.');
  }
  const state=new Uint8Array(j.nodes.length);
  function visit(index,depth){
    if(depth>128||state[index]===1)fail('cyclic or excessively deep node graph.');
    if(state[index]===2)return;
    state[index]=1;
    for(const c of nodeChildren[index])visit(c,depth+1);
    state[index]=2;
  }
  for(let i=0;i<j.nodes.length;i++)visit(i,0);
  for(const scene of j.scenes){
    const roots=scene.nodes??[];
    if(!Array.isArray(roots)||new Set(roots).size!==roots.length||roots.some(x=>!validIndex(x,j.nodes.length)||parents[x]))fail('invalid scene roots.');
  }
  let vertices=0,triangles=0,primitives=0;
  const costs=[];
  for(const mesh of j.meshes){
    let mv=0,mt=0;
    if(!Array.isArray(mesh.primitives)||!mesh.primitives.length)fail('mesh contains no renderable primitives.');
    for(const p of mesh.primitives){
      if(!isObject(p)||!isObject(p.attributes)||!validIndex(p.attributes.POSITION,access.length)||p.mode!==undefined&&p.mode!==4)fail('expected triangle mesh primitives.');
      const pos=access[p.attributes.POSITION].count;
      if(Object.values(p.attributes).some(i=>!validIndex(i,access.length))||access[p.attributes.POSITION].type!=='VEC3')fail('invalid vertex attribute accessor.');
      if(p.indices!==undefined&&(!validIndex(p.indices,access.length)||access[p.indices].type!=='SCALAR'||![5121,5123,5125].includes(access[p.indices].componentType)))fail('invalid index accessor.');
      const indices=p.indices===undefined?pos:access[p.indices].count;
      if(indices%3)fail('invalid triangle index count.');
      mv+=pos;mt+=indices/3;vertices+=pos;triangles+=indices/3;primitives++;
    }
    costs.push({vertices:mv,triangles:mt});
  }
  let instancesV=0,instancesT=0;
  for(const node of j.nodes){if(node.mesh===undefined)continue;if(!validIndex(node.mesh,costs.length))fail('invalid mesh reference.');instancesV+=costs[node.mesh].vertices;instancesT+=costs[node.mesh].triangles;}
  if(instancesV>2000000||instancesT>2000000)fail('instanced geometry exceeds the scene budget. Reduce geometry in Blender.');
  if(!vertices||!Number.isInteger(triangles)||triangles>2000000||vertices>2000000||primitives>4000)fail('scene exceeds the two million triangle/vertex budget. Reduce geometry in Blender.');
  return Object.freeze({nodes:j.nodes.length,meshes:j.meshes.length,materials:j.materials?.length||0,vertices,triangles});
}
