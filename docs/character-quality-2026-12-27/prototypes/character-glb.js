// Editable n0ise metadata inside a standard GLB 2.0 root-node extras.
// The importer reads only local file header/chunk headers and JSON, never loads meshes, URIs or extensions.
export const EDITABLE_EXTRA='n0iseEditableCharacterV1';
export const MAX_NATIVE_BYTES=16*1024*1024,MAX_GLTF_JSON=32*1024*1024,MAX_GLB_BYTES=512*1024*1024;
const NATIVE_KEYS=new Set(['format','version','base','morphology','rig','wardrobe','materials','decals','groom','cloth','animation','look','assets','gear']);
const bad=new Set(['__proto__','prototype','constructor']);
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function validateNativeLook(value,{legacy=false}={}){
 if(!obj(value)||value.format!=='n0character')throw Error('Not an editable n0ise character file.');
 if(!Number.isInteger(value.version)||value.version<1||value.version>3)throw Error('Unsupported n0ise character version. Export from a compatible Character Builder.');
 if(!legacy&&Object.keys(value).some(k=>!NATIVE_KEYS.has(k)))throw Error('Unrecognised character metadata.');
 const l=value.look;if(!obj(l)||!legacy&&(!obj(l.hair)||typeof l.hair.style!=='string'||(!['male','female'].includes(l.base)&&!(typeof l.gender==='number'&&Number.isFinite(l.gender)))))throw Error('The file has no usable editable character look.');
 const inlineImage=v=>typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\s]*$/i.test(v);
 if(value.decals!==undefined&&(!Array.isArray(value.decals)||value.decals.some(d=>!obj(d)||!inlineImage(d.img))))throw Error('Character decals must be embedded PNG, JPEG or WebP.');
 // Native load2 also consumes these nested image references directly; no remote images
 // should be fetched by restoring GLB or native character metadata.
 if(l.decal?.img&&!inlineImage(l.decal.img))throw Error('Character decal is not an embedded image.');
 if(l.skinx?.imgs&&(!obj(l.skinx.imgs)||Object.values(l.skinx.imgs).some(v=>!inlineImage(v))))throw Error('Character tattoo images must be embedded PNG, JPEG or WebP.');
 let count=0;function walk(v,depth){
  if(++count>200000||depth>48)throw Error('Character metadata is too complex.');
  if(v===null||typeof v==='boolean'||typeof v==='string')return;
  if(typeof v==='number'){if(!Number.isFinite(v))throw Error('Non-finite character parameter.');return}
  if(!v||typeof v!=='object')throw Error('Invalid character value.');
  if(Array.isArray(v)){if(v.length>100000)throw Error('Character array is too large.');for(const x of v)walk(x,depth+1);return}
  for(const [k,x] of Object.entries(v)){if(bad.has(k))throw Error('Unsafe character metadata key.');walk(x,depth+1)}
 }
 walk(value,0);
 const bytes=new TextEncoder().encode(JSON.stringify(value)).length;if(bytes>MAX_NATIVE_BYTES)throw Error('Editable character metadata exceeds 16 MB. Save a native JSON backup and reduce oversized decals.');
 return value;
}
export async function withEditableCharacter(root,value,render){
 const clean=validateNativeLook(JSON.parse(JSON.stringify(value))),u=root.userData,had=Object.hasOwn(u,EDITABLE_EXTRA),previous=u[EDITABLE_EXTRA];
 u[EDITABLE_EXTRA]={version:1,character:clean};
 try{return await render()}finally{if(had)u[EDITABLE_EXTRA]=previous;else delete u[EDITABLE_EXTRA]}
}
export async function readEditableGLB(file){
 const fail=()=>{throw Error('Invalid or truncated GLB 2.0 file.')};
 if(!Number.isInteger(file?.size)||file.size<20||file.size>MAX_GLB_BYTES)throw Error('Unsupported GLB size. Maximum character GLB is 512 MB.');
 const bytes=async(a,b)=>new DataView(await file.slice(a,b).arrayBuffer());
 const h=await bytes(0,20);if(h.byteLength!==20||h.getUint32(0,true)!==0x46546c67||h.getUint32(4,true)!==2||h.getUint32(8,true)!==file.size||h.getUint32(16,true)!==0x4e4f534a)fail();
 const n=h.getUint32(12,true);if(!n||n%4||n>MAX_GLTF_JSON||20+n>file.size)throw Error('Invalid or oversized GLB JSON metadata.');
 let offset=20+n,chunks=1;while(offset<file.size){if(++chunks>16||offset+8>file.size)fail();const b=await bytes(offset,offset+8);const len=b.getUint32(0,true);if(len%4||b.getUint32(4,true)===0x4e4f534a||offset+8+len>file.size)fail();offset+=8+len}if(offset!==file.size)fail();
 let doc;try{doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.slice(20,20+n).arrayBuffer()))}catch{throw Error('Could not read GLB JSON.')}
 if(!obj(doc)||doc.asset?.version!=='2.0'||!Array.isArray(doc.scenes)||!Array.isArray(doc.nodes))fail();
 const scene=doc.scenes[doc.scene??0],roots=scene?.nodes;if(!Array.isArray(roots)||roots.some(i=>!Number.isInteger(i)||i<0||i>=doc.nodes.length))fail();
 const tagged=roots.filter(i=>obj(doc.nodes[i]?.extras)&&Object.hasOwn(doc.nodes[i].extras,EDITABLE_EXTRA)).map(i=>doc.nodes[i].extras[EDITABLE_EXTRA]);
 if(tagged.length===0)throw Error('This GLB contains a mesh, not an editable n0ise look. Use its original .n0character JSON or open the model in the 3D editor. New Character Builder GLBs include the editable look.');
 if(tagged.length!==1||!obj(tagged[0])||tagged[0].version!==1)throw Error('Unknown or ambiguous editable n0ise character metadata.');
 return validateNativeLook(tagged[0].character);
}
export async function readCharacterFile(file){
 if(!file||typeof file.name!=='string')throw Error('Choose a character file.');
 if(/\.glb$/i.test(file.name))return readEditableGLB(file);
 if(file.size>MAX_NATIVE_BYTES)throw Error('Character JSON exceeds 16 MB.');
 let v;try{v=JSON.parse(await file.text())}catch{throw Error('Invalid character JSON.')}
 return validateNativeLook(v,{legacy:true});
}
