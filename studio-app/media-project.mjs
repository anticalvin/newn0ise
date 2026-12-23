/* Portable Studio motion project. The layout keeps the existing document schema;
   each unique file-backed video source is stored only once, even after splitting
   or duplicating clips/artboards. Live cameras remain reconnectable, never recorded. */
import {zipWrite,zipRead} from '../src/n0world-file.js';

export const PORTABLE_LIMIT = 64 * 1048576;
const limits = {zip:PORTABLE_LIMIT,file:PORTABLE_LIMIT,files:256,json:PORTABLE_LIMIT,ratio:1};
const enc = new TextEncoder(), dec = new TextDecoder();
const typeOf = blob => /^(video|audio)\/[a-z0-9.+_-]+$/i.test(blob.type) ? blob.type : 'video/mp4';
export function videoGroups(doc) {
  const groups = new Map();
  const layers = [...(doc.layers || []),...(doc.artboards || []).filter(a => a.id !== doc.activeArtboard).flatMap(a => a.layers || [])];
  for (const layer of layers) if (layer.type === 'video' && !layer.videoId.startsWith('live:')) {
    if (!groups.has(layer.videoId)) groups.set(layer.videoId,[]);
    groups.get(layer.videoId).push(layer);
  }
  if (doc.sound?.id && !groups.has(doc.sound.id)) groups.set(doc.sound.id,[doc.sound]);
  return groups;
}

async function validateSource(layers,data) {
  const sizes=new Set(layers.map(l=>l.videoBytes).filter(Boolean)),hashes=new Set(layers.map(l=>l.videoHash).filter(Boolean));
  if(sizes.size>1||hashes.size>1)throw Error('Conflicting source metadata for '+layers[0].name+'. Reconnect the original video.');
  if(sizes.size && !sizes.has(data.length))throw Error('Video source size does not match the project.');
  if(hashes.size) {
    if(!globalThis.crypto?.subtle)throw Error('This browser cannot verify the original video fingerprint.');
    const found=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('');
    if(!hashes.has(found))throw Error('Video source fingerprint does not match the project.');
  }
}

export async function packStudioMedia(doc,getBlob) {
  const groups = videoGroups(doc);
  if (!groups.size) return null;
  const layout = enc.encode(JSON.stringify(doc));
  if (groups.size > limits.files-2) throw Error('Too many video sources for one portable project. Save a layout copy and keep the original media.');
  let total = layout.length, i = 0;
  const sources = [], entries = [];
  for (const [id,layers] of groups) {
    const blob = await getBlob(id);
    if (!blob?.size) throw Error('Missing video source: '+layers[0].name+'. Reconnect it in Timeline → Reconnect media, then save again.');
    total += blob.size;
    if (total > PORTABLE_LIMIT-65536) throw Error('Portable project exceeds 64 MB. Save a layout copy and keep the original media files.');
    const path = 'media/'+(++i);
    const data=new Uint8Array(await blob.arrayBuffer());
    await validateSource(layers,data);
    sources.push({id,path,type:typeOf(blob)});
    entries.push({name:path,data});
  }
  const manifest = enc.encode(JSON.stringify({format:'n0ise-studio-media',version:1,sources}));
  const bytes = await zipWrite([{name:'manifest.json',data:manifest},{name:'project.n0studio.json',data:layout},...entries],{compress:false});
  if (bytes.length > PORTABLE_LIMIT) throw Error('Portable project exceeds 64 MB. Save a layout copy and keep the original media files.');
  return new Blob([bytes],{type:'application/zip'});
}

/* Our writer is store-only. Reject compressed entries up front instead of
   allowing an arbitrary ZIP to allocate unbounded decompressed data. */
function checkStored(bytes) {
  if (bytes.length < 22 || bytes.length > PORTABLE_LIMIT) throw Error('Invalid or oversized Studio package.');
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength), e = bytes.length-22;
  if (view.getUint32(e,true) !== 0x06054b50 || view.getUint16(e+20,true) !== 0) throw Error('Choose a Studio package saved by n0ise, not an edited ZIP.');
  const n = view.getUint16(e+10,true);
  let p = view.getUint32(e+16,true);
  if (n > limits.files || p > e || view.getUint32(e+12,true) !== e-p) throw Error('Invalid Studio package directory.');
  const names = new Set();
  for(let i=0;i<n;i++){
    if(p+46>e || view.getUint32(p,true)!==0x02014b50 || view.getUint16(p+10,true)!==0 || view.getUint32(p+20,true)!==view.getUint32(p+24,true)) throw Error('Studio packages must contain stored, uncompressed files.');
    const nl=view.getUint16(p+28,true),next=p+46+nl+view.getUint16(p+30,true)+view.getUint16(p+32,true);
    if(next>e) throw Error('Invalid Studio package directory.');
    const name=dec.decode(bytes.subarray(p+46,p+46+nl));
    if(names.has(name) || !/^(manifest\.json|project\.n0studio\.json|media\/[1-9][0-9]*)$/.test(name)) throw Error('Invalid Studio package entry.');
    names.add(name);p=next;
  }
  if(p!==e) throw Error('Invalid Studio package directory.');
}
export async function readStudioMedia(file,normalize) {
  if (file.size > PORTABLE_LIMIT) throw Error('Studio package is larger than 64 MB.');
  const bytes=new Uint8Array(await file.arrayBuffer());
  checkStored(bytes);
  const files=await zipRead(bytes,limits);
  if (!files['manifest.json'] || !files['project.n0studio.json']) throw Error('Studio package is incomplete.');
  const manifest=JSON.parse(dec.decode(files['manifest.json']));
  if (manifest?.format!=='n0ise-studio-media'||manifest.version!==1||!Array.isArray(manifest.sources)) throw Error('Choose a supported Studio media package.');
  const doc=normalize(JSON.parse(dec.decode(files['project.n0studio.json'])));
  const groups=videoGroups(doc), blobs=new Map(), paths=new Set();
  for (const source of manifest.sources) {
    if (!groups.has(source?.id) || blobs.has(source.id) || !/^media\/[1-9][0-9]*$/.test(source.path) || paths.has(source.path) ||
        !/^(video|audio)\/[a-z0-9.+_-]+$/i.test(source.type) || !files[source.path]?.length) throw Error('Invalid video source in Studio package.');
    const data=files[source.path],layers=groups.get(source.id);
    await validateSource(layers,data);
    blobs.set(source.id,new Blob([data],{type:source.type})); paths.add(source.path);
  }
  if(blobs.size!==groups.size||Object.keys(files).length!==paths.size+2) throw Error('Studio package is missing video sources.');
  return {doc,blobs};
}
