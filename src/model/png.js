// n0ise modeling kit: a small PNG writer (no canvas, no dependency). Pass deflate (zlib) for a compressed file.
function crcTable() { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; }
const CRC = crcTable();
const crc32 = (b, s = 0, e = b.length) => { let c = ~0; for (let i = s; i < e; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
function adler(b) { let a = 1, s = 0; for (let i = 0; i < b.length; i++) { a = (a + b[i]) % 65521; s = (s + a) % 65521; } return ((s << 16) | a) >>> 0; }
function storedZlib(raw) {   // valid zlib stream made of uncompressed blocks (no dependency; pass opts.deflate for a smaller file)
  const blocks = Math.ceil(raw.length / 65535) || 1, out = new Uint8Array(2 + raw.length + blocks * 5 + 4); let o = 0; out[o++] = 0x78; out[o++] = 0x01;
  for (let i = 0; i < blocks; i++) { const s = i * 65535, n = Math.min(65535, raw.length - s), last = i === blocks - 1 ? 1 : 0; out[o++] = last; out[o++] = n & 255; out[o++] = n >> 8; out[o++] = ~n & 255; out[o++] = (~n >> 8) & 255; out.set(raw.subarray(s, s + n), o); o += n; }
  const a = adler(raw); out[o++] = a >>> 24; out[o++] = (a >>> 16) & 255; out[o++] = (a >>> 8) & 255; out[o++] = a & 255; return out;
}
export function encodePNG(rgb, w, h, deflate, ch = 3) {   // ch 4 = RGBA
  const raw = new Uint8Array((w * ch + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * ch + 1)] = 0; raw.set(rgb.subarray(y * w * ch, (y + 1) * w * ch), y * (w * ch + 1) + 1); }
  const z = deflate ? deflate(raw) : storedZlib(raw), chunks = [];
  const chunk = (type, data) => { const b = new Uint8Array(12 + data.length), dv = new DataView(b.buffer); dv.setUint32(0, data.length); for (let i = 0; i < 4; i++) b[4 + i] = type.charCodeAt(i); b.set(data, 8); dv.setUint32(8 + data.length, crc32(b, 4, 8 + data.length)); return b; };
  const ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer); dv.setUint32(0, w); dv.setUint32(4, h); ihdr[8] = 8; ihdr[9] = ch === 4 ? 6 : 2;
  chunks.push(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', z), chunk('IEND', new Uint8Array(0)));
  const len = chunks.reduce((s, c) => s + c.length, 0), out = new Uint8Array(len); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } return out;
}
