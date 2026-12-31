/* A small MP4 writer for Studio: one H.264 picture track and, when there is sound, one AAC track. The index comes first, so the
   file plays while it downloads and phones accept it in Photos and social apps. No dependencies; the browser's own encoders do the work. */
const cat = parts => { const out = new Uint8Array(parts.reduce((n,p) => n+p.byteLength,0)); let at = 0; for (const p of parts) { out.set(p instanceof Uint8Array ? p : new Uint8Array(p.buffer || p),at); at += p.byteLength; } return out; };
const u8 = (...a) => Uint8Array.from(a), u16 = (...a) => cat(a.map(v => u8(v>>8&255,v&255))), u32 = (...a) => cat(a.map(v => u8(v>>>24,v>>>16&255,v>>>8&255,v&255)));
const str = s => new TextEncoder().encode(s), zero = n => new Uint8Array(n);
const box = (type,...parts) => { const body = cat(parts); return cat([u32(body.length+8),str(type),body]); };
const full = (type,version,flags,...parts) => box(type,u8(version,flags>>16&255,flags>>8&255,flags&255),...parts);
const matrix = u32(0x10000,0,0,0,0x10000,0,0,0,0x40000000);
const descriptor = (tag,...parts) => { const body = cat(parts), n = body.length; return cat([u8(tag,n>>21&127|128,n>>14&127|128,n>>7&127|128,n&127),body]); };

function trackBox(t,id,movieScale,offsets) {
  const units = t.samples.length*t.delta-(t.skip || 0), length = Math.round(units/t.scale*movieScale), video = t.kind === 'video';
  const entry = video
    ? box('avc1',zero(6),u16(1),zero(16),u16(t.width,t.height),u32(0x480000,0x480000,0),u16(1),zero(32),u16(24,0xffff),box('avcC',t.config),box('colr',str('nclx'),u16(1,1,1),u8(0)))
    : box('mp4a',zero(6),u16(1),zero(8),u16(t.channels,16,0,0),u32(t.scale*65536),
        full('esds',0,0,descriptor(3,u16(id),u8(0),descriptor(4,u8(0x40,0x15,0,0,0),u32(t.bitrate,t.bitrate),descriptor(5,t.config)),descriptor(6,u8(2)))));
  const keys = video ? [full('stss',0,0,u32(t.samples.filter(s => s.key).length),...t.samples.flatMap((s,i) => s.key ? [u32(i+1)] : []))] : [];
  const stbl = box('stbl',full('stsd',0,0,u32(1),entry),full('stts',0,0,u32(1,t.samples.length,t.delta)),...keys,
    full('stsc',0,0,u32(1,1,1,1)),full('stsz',0,0,u32(0,t.samples.length),...t.samples.map(s => u32(s.data.length))),full('stco',0,0,u32(offsets.length),...offsets.map(o => u32(o))));
  /* the AAC encoder starts with silence; the edit list skips it so sound and picture stay together */
  const edits = t.skip ? [box('edts',full('elst',0,0,u32(1,length,t.skip),u16(1,0)))] : [];
  return box('trak',full('tkhd',0,3,u32(0,0,id,0,length),zero(8),u16(0,video ? 0 : 1,video ? 0 : 0x100,0),matrix,u32((t.width || 0)*65536,(t.height || 0)*65536)),...edits,
    box('mdia',full('mdhd',0,0,u32(0,0,t.scale,t.samples.length*t.delta),u16(0x55c4,0)),full('hdlr',0,0,u32(0),str(video ? 'vide' : 'soun'),zero(12),str('n0ise\0')),
      box('minf',video ? full('vmhd',0,1,zero(8)) : full('smhd',0,0,zero(4)),box('dinf',full('dref',0,0,u32(1),full('url ',0,1))),stbl)));
}
export function muxMp4(tracks) {
  if (!tracks.length || tracks.some(t => !t.samples.length || !t.config?.length)) throw Error('The encoder did not return a complete movie.');
  const scale = 1000, ftyp = box('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41'));
  /* half-second turns between picture and sound keep playback smooth without seeking */
  const order = [];
  { const at = tracks.map(() => 0); let limit = .5;
    while (tracks.some((t,i) => at[i] < t.samples.length)) { tracks.forEach((t,i) => { while (at[i] < t.samples.length && at[i]*t.delta/t.scale < limit) order.push([i,at[i]++]); }); limit += .5; } }
  const build = base => {
    const offsets = tracks.map(t => new Array(t.samples.length)); let at = base;
    for (const [i,n] of order) { offsets[i][n] = at; at += tracks[i].samples[n].data.length; }
    const seconds = Math.max(...tracks.map(t => t.samples.length*t.delta/t.scale));
    return box('moov',full('mvhd',0,0,u32(0,0,scale,Math.round(seconds*scale),0x10000),u16(0x100,0),zero(8),matrix,zero(24),u32(tracks.length+1)),...tracks.map((t,i) => trackBox(t,i+1,scale,offsets[i])));
  };
  const size = build(0).length, moov = build(ftyp.length+size+8), bytes = order.reduce((n,[i,k]) => n+tracks[i].samples[k].data.length,0);
  return new Blob([ftyp,moov,u32(bytes+8),str('mdat'),...order.map(([i,k]) => tracks[i].samples[k].data)],{type:'video/mp4'});
}

const levels = ['64001f','640028','640032','640033','4d0028','42001f','420028','420033'];
export async function videoConfig(plan) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined' || plan.width%2 || plan.height%2) return null;
  for (const level of levels) {
    const config = {codec:'avc1.'+level,width:plan.width,height:plan.height,framerate:plan.fps,bitrate:Math.min(4e7,Math.max(2e6,Math.round(plan.width*plan.height*plan.fps*.14))),latencyMode:'realtime',avc:{format:'avc'}};
    try { if ((await VideoEncoder.isConfigSupported(config)).supported) return config; } catch { /* try the next profile */ }
  }
  return null;
}
/* silence an encoder puts in front: 2112 samples on Apple systems, 1024 elsewhere */
const primed = () => /Mac|iPhone|iPad/.test(globalThis.navigator?.platform || '') ? 2112 : 1024;
async function encodeSound(sound,signal) {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null;
  const channels = Math.min(2,sound.numberOfChannels), rate = sound.sampleRate, config = {codec:'mp4a.40.2',sampleRate:rate,numberOfChannels:channels,bitrate:192000};
  try { if (!(await AudioEncoder.isConfigSupported(config)).supported) return null; } catch { return null; }
  const samples = []; let asc = null, error = null;
  const enc = new AudioEncoder({error:e => { error = e; },output:(c,meta) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); samples.push({data:d}); const desc = meta?.decoderConfig?.description; if (desc) asc = ArrayBuffer.isView(desc) ? new Uint8Array(desc.buffer,desc.byteOffset,desc.byteLength).slice() : new Uint8Array(desc).slice(); }});
  try {
    enc.configure(config);
    for (let at = 0; at < sound.length; at += 4800) {
      if (signal?.aborted) throw new DOMException('Export canceled.','AbortError'); if (error) throw error;
      const n = Math.min(4800,sound.length-at), data = new Float32Array(n*channels);
      for (let c = 0; c < channels; c++) data.set(sound.getChannelData(c).subarray(at,at+n),c*n);
      const block = new AudioData({format:'f32-planar',sampleRate:rate,numberOfFrames:n,numberOfChannels:channels,timestamp:Math.round(at/rate*1e6),data});
      enc.encode(block); block.close();
      if (enc.encodeQueueSize > 24) await enc.flush();
    }
    await enc.flush(); if (error) throw error;
  } finally { if (enc.state !== 'closed') enc.close(); }
  if (!asc) { const i = [96000,88200,64000,48000,44100,32000,24000,22050,16000].indexOf(rate); if (i < 0) return null; asc = u8(2<<3|i>>1,(i&1)<<7|channels<<3); }
  return samples.length ? {kind:'audio',scale:rate,delta:1024,channels,bitrate:192000,config:asc,samples,skip:Math.max(0,Math.min(samples.length*1024-sound.length,primed()))} : null;
}
/* Returns null when this browser has no H.264 encoder, so the caller can use WebM instead. sound is an AudioBuffer or null. */
export async function renderMp4({plan,canvas,draw,signal,onFrame = () => {},yieldFrame = () => new Promise(r => setTimeout(r,0)),sound = null,byteLimit = (globalThis.matchMedia?.('(pointer:coarse)').matches ? 256 : 1024)*1048576}) {
  const config = await videoConfig(plan); if (!config) return null;
  const samples = []; let avcc = null, error = null, used = 0;
  const check = () => { if (signal?.aborted) throw new DOMException('Export canceled.','AbortError'); if (error) throw error; };
  const enc = new VideoEncoder({error:e => { error = e; },output:(c,meta) => {
    const data = new Uint8Array(c.byteLength); c.copyTo(data); used += data.length;
    if (used > byteLimit) error = Error('This movie is too large to finish on this device. Try a shorter timeline or a smaller canvas.');
    if (Math.round(c.timestamp*plan.fps/1e6) !== samples.length) error = Error('The encoder returned frames out of order.');
    samples.push({data,key:c.type === 'key'});
    const d = meta?.decoderConfig?.description; if (d) avcc = ArrayBuffer.isView(d) ? new Uint8Array(d.buffer,d.byteOffset,d.byteLength).slice() : new Uint8Array(d).slice();
  }});
  try {
    enc.configure(config);
    for (let i = 0; i < plan.frames; i++) {
      check(); draw(i); check();
      const ts = Math.round(i*1e6/plan.fps), frame = new VideoFrame(canvas,{timestamp:ts,duration:Math.round((i+1)*1e6/plan.fps)-ts,alpha:'discard'});
      try { enc.encode(frame,{keyFrame:i%Math.max(1,plan.fps*2) === 0}); } finally { frame.close(); }
      if (enc.encodeQueueSize >= 3) await new Promise(r => { const done = () => r(); if ('ondequeue' in enc) enc.addEventListener('dequeue',done,{once:true}); setTimeout(done,250); });
      onFrame(i+1,plan.frames); await yieldFrame();
    }
    await enc.flush(); check();
  } finally { if (enc.state !== 'closed') enc.close(); }
  if (samples.length !== plan.frames) throw Error('A frame did not finish. No partial movie was saved.');
  const tracks = [{kind:'video',width:plan.width,height:plan.height,scale:plan.fps*512,delta:512,config:avcc,samples}];
  if (sound) { const audio = await encodeSound(sound,signal); if (!audio) throw Object.assign(Error('This browser cannot encode sound into an MP4.'),{code:'no-audio'}); tracks.push(audio); }
  return muxMp4(tracks);
}
