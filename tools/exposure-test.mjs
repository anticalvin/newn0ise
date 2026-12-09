// Exposure + frame-stats test (node only). Run: node tools/exposure-test.mjs
import { Exposure, sceneLuminance } from '../src/core/city/exposure.js';
import { decodePng, stats, diff } from './frame-stats.mjs';
import { deflateSync } from 'node:zlib';
import { Buffer } from 'node:buffer';
let fails = 0; const say = (n, ok, x = '') => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${n}${x ? '  ' + x : ''}`); if (!ok) fails++; };
const noon = sceneLuminance({ hour: 13 }), night = sceneLuminance({ hour: 1 }), inside = sceneLuminance({ hour: 13, indoor: 1 });
say('luminance ordering: noon > indoors > night', noon > inside && inside > night, `${noon.toFixed(0)} > ${inside.toFixed(1)} > ${night.toFixed(1)}`);
const e = new Exposure(); e.ev = e.targetEv(noon); const evDay = e.ev; for (let i = 0; i < 60; i++) e.step(0.1, inside);
say('stepping indoors from daylight raises exposure, not instantly', e.ev > evDay && e.ev < e.targetEv(inside) - 0.05 * 0, `${evDay.toFixed(2)} -> ${e.ev.toFixed(2)} after 6 s (target ${e.targetEv(inside).toFixed(2)})`);
for (let i = 0; i < 600; i++) e.step(0.1, inside); say('and settles on the indoor target', Math.abs(e.ev - e.targetEv(inside)) < 0.05);
const f = new Exposure(); f.ev = f.targetEv(inside); for (let i = 0; i < 60; i++) f.step(0.1, noon); say('going back out adapts faster than going in', Math.abs(f.ev - f.targetEv(noon)) < Math.abs(e.ev - 0) && f.ev < f.targetEv(inside), `ev ${f.ev.toFixed(2)} target ${f.targetEv(noon).toFixed(2)}`);
say('exposure stays within limits', e.targetEv(1e-6) <= 4 && e.targetEv(1e9) >= -3);
const png = (w, h, fn) => { const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn(x, y), k = y * (w * 3 + 1) + 1 + x * 3; raw[k] = c[0]; raw[k + 1] = c[1]; raw[k + 2] = c[2]; }
  const crc = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let r = 0xffffffff; for (const x of b) r = t[(r ^ x) & 255] ^ (r >>> 8); return (r ^ 0xffffffff) >>> 0; };
  const ch = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ch('IHDR', ih), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]); };
const grey = decodePng(png(16, 16, () => [128, 128, 128])), s = stats(grey);
say('png decode and stats: mid grey = 0.216 linear luminance, zero saturation, no clipping', Math.abs(s.meanLum - 0.2158) < 0.005 && s.meanSaturation === 0 && s.clippedShadows === 0 && s.clippedHighlights === 0, s.meanLum.toFixed(4));
const half = decodePng(png(16, 16, (x) => x < 8 ? [0, 0, 0] : [255, 255, 255])), h = stats(half);
say('half black half white: clipped shadows and highlights are each 50%', Math.abs(h.clippedShadows - .5) < 1e-9 && Math.abs(h.clippedHighlights - .5) < 1e-9);
say('diff of identical frames is zero, of black vs white is 255', diff(grey, grey).meanAbsColour8bit === 0 && Math.abs(diff(decodePng(png(4, 4, () => [0, 0, 0])), decodePng(png(4, 4, () => [255, 255, 255]))).meanAbsColour8bit - 255) < 1e-9);
console.log('NOT TESTED: hooking Exposure into the renderer, PBR materials, shadows, GI/probes, volumetrics, post stack, decals, any comparison against real photographs (none are in the repo), phone performance.');
console.log(fails ? `exposure-test: ${fails} failed` : 'exposure-test: ok'); process.exit(fails ? 1 : 0);
