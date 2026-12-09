// Frame statistics and comparison for PNGs (node only, no dependencies). Usage:
//   node tools/frame-stats.mjs a.png [reference.png]
// Prints luminance mean, p5/p50/p95, clipped-shadow and clipped-highlight share and mean saturation; with a reference also the mean abs luminance and colour difference.
// This measures a frame. It is NOT a photoreal score and no reference photographs are checked into the repo; the reference must be supplied by the person judging.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
export function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a png');
  let o = 8, w, h, bd, ct, il; const idat = [];
  while (o < buf.length) { const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len); if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; il = d[12]; } else if (type === 'IDAT') idat.push(d); o += 12 + len; }
  if (bd !== 8 || il !== 0 || (ct !== 2 && ct !== 6)) throw new Error('only 8-bit non-interlaced RGB/RGBA png supported');
  const bpp = ct === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, out = new Uint8Array(w * h * 4);
  let prev = new Uint8Array(stride), p = 0;
  for (let y = 0; y < h; y++) {
    const f = raw[p++], cur = new Uint8Array(raw.subarray(p, p + stride)); p += stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      if (f === 1) cur[i] += a; else if (f === 2) cur[i] += b; else if (f === 3) cur[i] += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); cur[i] += (pa <= pb && pa <= pc) ? a : pb <= pc ? b : c; }
    }
    for (let x = 0; x < w; x++) { const k = (y * w + x) * 4; out[k] = cur[x * bpp]; out[k + 1] = cur[x * bpp + 1]; out[k + 2] = cur[x * bpp + 2]; out[k + 3] = bpp === 4 ? cur[x * bpp + 3] : 255; }
    prev = cur;
  }
  return { w, h, data: out };
}
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function stats(img) {
  const n = img.w * img.h, L = new Float32Array(n); let sat = 0, lo = 0, hi = 0, mean = 0;
  for (let i = 0; i < n; i++) { const r = img.data[i * 4], g = img.data[i * 4 + 1], b = img.data[i * 4 + 2], y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); L[i] = y; mean += y; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); sat += mx ? (mx - mn) / mx : 0; if (y < 0.002) lo++; if (y > 0.95) hi++; }
  const s = [...L].sort((a, b) => a - b), q = f => s[Math.min(n - 1, Math.floor(f * n))];
  return { meanLum: mean / n, p5: q(0.05), p50: q(0.5), p95: q(0.95), contrast: (q(0.95) + 0.01) / (q(0.05) + 0.01), clippedShadows: lo / n, clippedHighlights: hi / n, meanSaturation: sat / n };
}
export function diff(a, b) {
  if (a.w !== b.w || a.h !== b.h) throw new Error(`size mismatch ${a.w}x${a.h} vs ${b.w}x${b.h}`);
  let d = 0, dl = 0; const n = a.w * a.h; for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) d += Math.abs(a.data[i * 4 + c] - b.data[i * 4 + c]); dl += Math.abs(0.2126 * lin(a.data[i * 4]) + 0.7152 * lin(a.data[i * 4 + 1]) + 0.0722 * lin(a.data[i * 4 + 2]) - 0.2126 * lin(b.data[i * 4]) - 0.7152 * lin(b.data[i * 4 + 1]) - 0.0722 * lin(b.data[i * 4 + 2])); }
  return { meanAbsColour8bit: d / (n * 3), meanAbsLuminance: dl / n };
}
if (import.meta.url === `file://${process.argv[1]}` && process.argv[2]) {
  const A = decodePng(readFileSync(process.argv[2])); console.log(process.argv[2], A.w + 'x' + A.h, stats(A));
  if (process.argv[3]) { const B = decodePng(readFileSync(process.argv[3])); console.log(process.argv[3], stats(B)); console.log('difference', diff(A, B)); }
}
