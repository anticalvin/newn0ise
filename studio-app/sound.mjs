/* Studio soundtrack: one piece of music under the timeline. It finds the tempo so loops and entrances can land on the beat,
   plays along with the playhead, and mixes itself (with the sound of any video clips) into exact-frame MP4 exports. */
let ctx = null;
const audio = () => ctx ??= new (window.AudioContext || window.webkitAudioContext)();
const decoded = new Map();
export async function decode(id,blob) {
  if (decoded.has(id)) return decoded.get(id);
  const bytes = await blob.arrayBuffer(), off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1,1,48000);
  const buffer = await new Promise((res,rej) => { const p = off.decodeAudioData(bytes,res,rej); p?.catch?.(rej); });
  decoded.set(id,buffer); while (decoded.size > 4) decoded.delete(decoded.keys().next().value);
  return buffer;
}
/* Tempo from the rises in loudness: score every tempo from 70 to 180 by how well the rises repeat at that spacing, then find where the first beat falls. */
export function findBeat(samples,rate) {
  const hop = Math.round(rate/200), n = Math.min(Math.floor(samples.length/hop),200*90); if (n < 400) return null;
  const level = new Float32Array(n); let low = 0;
  for (let i = 0; i < n; i++) { let e = 0; for (let k = i*hop,end = k+hop; k < end; k++) { low += (samples[k]-low)*.06; e += low*low*3+samples[k]*samples[k]; } level[i] = Math.log(1e-6+e/hop); }
  const rise = new Float32Array(n); let mean = 0;
  for (let i = 2; i < n; i++) { rise[i] = Math.max(0,level[i]-level[i-2]); mean += rise[i]/n; }
  if (mean < 1e-4) return null;
  for (let i = 0; i < n; i++) rise[i] = Math.max(0,rise[i]-mean);
  const at = x => { const i = Math.floor(x), f = x-i; return i+1 < n ? rise[i]*(1-f)+rise[i+1]*f : 0; };
  const score = bpm => { const lag = 200*60/bpm; let s = 0; for (let i = 0; i+lag*4 < n; i++) if (rise[i]) s += rise[i]*(at(i+lag)+.5*at(i+lag*2)+.25*at(i+lag*4)); return s*Math.exp(-.5*(Math.log2(bpm/118)/.9)**2); };
  let best = 0, bpm = 120; for (let b = 70; b <= 180; b += .5) { const s = score(b); if (s > best) { best = s; bpm = b; } }
  for (let b = bpm-.5; b <= bpm+.5; b += .05) { const s = score(b); if (s > best) { best = s; bpm = b; } }
  if (!best) return null;
  bpm = Math.abs(bpm-Math.round(bpm)) < .15 ? Math.round(bpm) : Math.round(bpm*10)/10;
  const lag = 200*60/bpm; let phase = 0, top = -1;
  for (let p = 0; p < lag; p++) { let s = 0; for (let x = p; x < n-1; x += lag) s += at(x)+.5*at(x-1 < 0 ? 0 : x-1); if (s > top) { top = s; phase = p; } }
  return {bpm,first:Math.round(phase/200*1000)/1000};
}
export function mono(buffer) { const a = buffer.getChannelData(0); if (buffer.numberOfChannels < 2) return a; const b = buffer.getChannelData(1), out = new Float32Array(a.length); for (let i = 0; i < a.length; i++) out[i] = (a[i]+b[i])/2; return out; }
/* peaks for drawing a waveform */
export function peaks(buffer,count,from = 0,length = buffer.duration) {
  const d = buffer.getChannelData(0), r = buffer.sampleRate, out = new Float32Array(count);
  for (let i = 0; i < count; i++) { const a = Math.floor((from+length*i/count)*r), b = Math.floor((from+length*(i+1)/count)*r); let m = 0; for (let k = a; k < b && k < d.length; k += 16) m = Math.max(m,Math.abs(d[k])); out[i] = m; }
  return out;
}
/* what plays when: the soundtrack, then every audible video clip. `at` and `dur` are timeline seconds, `from` is inside the file. */
export function soundPlan(doc) {
  const out = [], add = (id,name,at,from,dur,gain,fade) => { const d = Math.min(dur,doc.duration-at); if (d > .01 && gain > 0) out.push({id,name,at,from,dur:d,gain,fade}); };
  if (doc.sound) add(doc.sound.id,doc.sound.name,0,doc.sound.trim || 0,doc.duration,doc.sound.volume ?? 1,.6);
  for (const l of doc.layers) if (l.type === 'video' && l.visible !== false && !l.muted && !String(l.videoId).startsWith('live:')) add(l.videoId,l.name,l.start || 0,l.trim || 0,l.dur ?? doc.duration,l.volume ?? 1,0);
  return out;
}
export async function mix(doc,getBlob) {
  const parts = []; let any = false;
  for (const p of soundPlan(doc)) {
    const blob = await getBlob(p.id); if (!blob) throw Error('Missing sound source: '+p.name+'.');
    let buffer = null; try { buffer = await decode(p.id,blob); } catch { if (p.id === doc.sound?.id) throw Error('The soundtrack could not be decoded.'); }   /* a video without an audio track is simply silent */
    if (buffer) { parts.push([p,buffer]); any = true; }
  }
  if (!any) return null;
  const off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2,Math.ceil(doc.duration*48000),48000);
  for (const [p,buffer] of parts) {
    const s = off.createBufferSource(), g = off.createGain(); s.buffer = buffer; g.gain.value = p.gain;
    if (p.fade) { const end = Math.min(p.at+p.dur,p.at+buffer.duration-p.from); g.gain.setValueAtTime(p.gain,Math.max(0,end-p.fade)); g.gain.linearRampToValueAtTime(0.0001,end); }
    s.connect(g); g.connect(off.destination); s.start(p.at,p.from,p.dur);
  }
  return off.startRendering();
}
export async function canMix() { try { return typeof AudioEncoder !== 'undefined' && (await AudioEncoder.isConfigSupported({codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:192000})).supported; } catch { return false; } }

/* live playback beside the playhead. tap() hands the sound to the live recorder. */
let playingNode = null;
export function stop() { if (playingNode) { try { playingNode.src.stop(); } catch {} playingNode = null; } }
export function unlock() { try { audio().resume(); } catch {} }
export function follow(doc,t,play,outputs = []) {
  const s = doc.sound, buffer = s && decoded.get(s.id);
  if (!play || !buffer) { stop(); return; }
  const c = audio(), want = (s.trim || 0)+t, key = s.id+'|'+(s.trim || 0);
  if (playingNode?.key === key) { const now = playingNode.from+c.currentTime-playingNode.at; if (Math.abs(now-want) < .12) { playingNode.gain.gain.value = s.volume ?? 1; return; } }
  stop(); if (want >= buffer.duration) return;
  const src = c.createBufferSource(), gain = c.createGain(); src.buffer = buffer; gain.gain.value = s.volume ?? 1; src.connect(gain); gain.connect(c.destination); src.start(0,want);
  playingNode = {src,gain,key,from:want,at:c.currentTime};
}
