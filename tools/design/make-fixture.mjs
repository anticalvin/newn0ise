/* Writes the owned test subject: a stylised figure with soft alpha edges (no licence needed). node tools/design/make-fixture.mjs */
import {deflateSync} from 'node:zlib';
import {writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const W = 640, H = 800, px = Buffer.alloc(W*H*4);
const smooth = (d,w) => Math.max(0,Math.min(1,.5-d/w));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const head = Math.hypot(x-320,y-250)-120, body = Math.hypot((x-320)/1.0,(y-610)/1.45)-215;
  const a = Math.max(smooth(head,2),smooth(Math.max(body,y < 470 ? 1e3 : -1e3),2));
  const i = (y*W+x)*4, t = y/H;
  px[i] = 230-90*t+20*Math.sin(x/38); px[i+1] = 120+60*t; px[i+2] = 90+110*t; px[i+3] = Math.round(a*255);
}
const crc = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return b => { let c = ~0; for (const v of b) c = t[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; }; })();
const chunk = (type,data) => { const b = Buffer.alloc(12+data.length); b.writeUInt32BE(data.length,0); b.write(type,4,'ascii'); data.copy(b,8); b.writeUInt32BE(crc(b.subarray(4,8+data.length)),8+data.length); return b; };
const raw = Buffer.alloc((W*4+1)*H); for (let y = 0; y < H; y++) { raw[y*(W*4+1)] = 0; px.copy(raw,y*(W*4+1)+1,y*W*4,(y+1)*W*4); }
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W,0); ihdr.writeUInt32BE(H,4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
const out = join(dirname(fileURLToPath(import.meta.url)),'..','..','studio-app','starter','design-subject.png'); mkdirSync(dirname(out),{recursive:true}); writeFileSync(out,png); console.log('wrote',out,png.length,'bytes');
