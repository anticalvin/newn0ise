// Renders the menu score and the start-up sound offline in Chrome and checks level, clipping, silence and that the piece keeps moving. Usage: node tools/music-test.mjs [out.wav]
import { writeFile } from 'node:fs/promises'; import { launch } from './cdp.mjs';
const b = await launch({ width: 400, height: 300 }); await b.open('/404.html', 'document.readyState==="complete"');
const run = kind => b.eval(`(async()=>{const m=await import('/ui/music.js');const S=${kind === 'score' ? 56 : 7},R=32000,c=new OfflineAudioContext(2,S*R,R);const M=m.createMusic(c,c.destination);M.out.gain.value=1;
 ${kind === 'score' ? 'M.next=.05;M.schedule(S);' : 'M.startup();'}const buf=await c.startRendering(),L=buf.getChannelData(0),Q=buf.getChannelData(1);let peak=0,dc=0;const rms=[];for(let s=0;s<S;s++){let e=0;for(let i=s*R;i<(s+1)*R;i++){const v=L[i];peak=Math.max(peak,Math.abs(v),Math.abs(Q[i]));dc+=v;e+=v*v}rms.push(+Math.sqrt(e/R).toFixed(4))}
 let jump=0;for(let i=1;i<L.length;i++)jump=Math.max(jump,Math.abs(L[i]-L[i-1]));
 let wav='';${process.argv[2] ? `{const o=new Uint8Array(L.length*4);const d=new DataView(o.buffer);for(let i=0;i<L.length;i++){d.setInt16(i*4,Math.max(-1,Math.min(1,L[i]))*32767,true);d.setInt16(i*4+2,Math.max(-1,Math.min(1,Q[i]))*32767,true)}for(let i=0;i<o.length;i+=32768)wav+=String.fromCharCode(...o.subarray(i,i+32768));wav=btoa(wav)}` : ''}
 return{peak,dc:dc/L.length,rms,jump,wav}})()`);
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
const parts = [];
for (const k of ['startup', 'score']) {
  const r = await run(k); console.log(k, 'peak', r.peak.toFixed(3), 'rms', r.rms.join(' '), 'largest step', r.jump.toFixed(3));
  ok(r.peak < .95, k + ' does not clip'); ok(r.peak > .08, k + ' is audible'); ok(Math.abs(r.dc) < .002, k + ' has no DC offset'); ok(r.jump < .35, k + ' has no clicks');
  if (k === 'score') ok(Math.min(...r.rms.slice(4)) > .008, 'the score never drops to silence');
  if (r.wav) parts.push(Buffer.from(r.wav, 'base64'));
}
if (process.argv[2]) { const d = Buffer.concat(parts), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(32000, 24); h.writeUInt32LE(128000, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); await writeFile(process.argv[2], Buffer.concat([h, d])); }
await b.close(); process.exit(bad ? 1 : 0);
