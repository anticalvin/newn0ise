// True native-resolution tiled headless photography. No whole-frame pixel buffers:
// one shared-scene camera, bounded render regions (with AO halos), one scanline band,
// and a streaming zlib PNG written atomically to the requested destination.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { Readable, Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import zlib from 'node:zlib';
import { createPhotoRegionRenderer, PHOTO_VIEW_MODES, PHOTO_TILE_HALO } from '../src/model/photo.js';

export const MAX_TILE_SAMPLES = 1_800_000;
export const MAX_FRAME_SAMPLES = 72_000_000;
export const MAX_TILE_FRAME = 8192;
const TILE_MODES = PHOTO_VIEW_MODES.filter(m => !['wire', 'depth'].includes(m));

// The halo only serves screen-space AO. Unlit/normal outputs never use that
// neighbourhood, so their tiles can be larger without seams. All lit camera,
// shadow, procedural texture and noise sampling uses global image coordinates.
export function planPhotoTiles(opts = {}) {
  const { width = 4096, transparent = false, mode = 'lit' } = opts;
  const height = opts.height ?? Math.round(width * (transparent ? 0.75 : 0.78));
  const aa = opts.aa ?? (width * height > 1.2e6 ? 1 : 2), halo = ['lit', 'clay', 'parts'].includes(mode) ? PHOTO_TILE_HALO : 0;
  if (![width, height].every(v => Number.isInteger(v) && v >= 96 && v <= MAX_TILE_FRAME)) throw new Error('Tiled photo axes need integer sizes from 96 to 8192.');
  if (!Number.isInteger(aa) || aa < 1 || aa > 3) throw new Error('Tiled photo --aa needs 1, 2, or 3 samples per side.');
  if (mode === 'matte' && transparent) throw new Error('Matte plate is RGB coverage data, not transparent.');
  if (!TILE_MODES.includes(mode) || opts.labels || opts.caption) throw new Error('Tiled photos support lit/clay/parts/normal/albedo/roughness/metallic/uv/matte, not global wire, depth ranges, labels or captions.');
  const frameSamples = width * height * aa * aa;
  if (frameSamples > MAX_FRAME_SAMPLES) throw new Error('Tiled photo exceeds 72 million core samples. Reduce frame size or --aa (use --aa 1 for 8K square).');
  const maxTile = Math.min(1280, Math.floor(Math.sqrt(MAX_TILE_SAMPLES) / aa) - 2 * halo);
  const tileSize = opts.tileSize ?? Math.min(960, maxTile);
  if (!Number.isInteger(tileSize) || tileSize < 128 || tileSize > maxTile) throw new Error(`--tile-size must be an integer from 128 to ${maxTile} for this mode/AA. (Including halo, each region is at most 1.8 million samples.)`);
  const columns = Math.ceil(width / tileSize), rows = Math.ceil(height / tileSize), channels = transparent ? 4 : 3;
  return { width, height, aa, halo, mode, tileSize, columns, rows, tiles: columns * rows, channels, frameSamples,
    maxRegionSamples: Math.min(width, tileSize + halo * 2) * Math.min(height, tileSize + halo * 2) * aa * aa,
    maxBandBytes: (width * channels + 1) * Math.min(height, tileSize) };
}

// PNG chunks are small here: every compressed stream chunk gets its own IDAT,
// and CRC is evaluated independently. PNG decoders concatenate IDAT data.
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function chunk(type, data = Buffer.alloc(0)) {
  const b = Buffer.allocUnsafe(data.length + 12); b.writeUInt32BE(data.length); b.write(type, 4, 4, 'ascii'); b.set(data, 8);
  let crc = ~0; for (let i = 4; i < data.length + 8; i++) crc = CRC[(crc ^ b[i]) & 255] ^ (crc >>> 8);
  b.writeUInt32BE(~crc >>> 0, data.length + 8); return b;
}
function writeAll(fd, b) {
  for (let off = 0; off < b.length;) { const n = fs.writeSync(fd, b, off, b.length - off); if (!n) throw new Error('Could not write photo file.'); off += n; }
}

// core rows only (halo never goes to the final image). The output chunks include
// PNG filter byte 0 per scanline; compressor is streamed over successive bands.
function* renderBands(result, opts, plan, record) {
  const { width, height, aa, halo, tileSize, channels } = plan, stride = width * channels + 1;
  const render = createPhotoRegionRenderer(result, { ...opts, width, height, aa });
  for (let y = 0; y < height; y += tileSize) {
    const bh = Math.min(tileSize, height - y), band = new Uint8Array(stride * bh);
    for (let x = 0; x < width; x += tileSize) {
      const bw = Math.min(tileSize, width - x), rx = Math.max(0, x - halo), ry = Math.max(0, y - halo), rw = Math.min(width, x + bw + halo) - rx, rh = Math.min(height, y + bh + halo) - ry;
      let s = render({ x: rx, y: ry, width: rw, height: rh });
      if (!record.camera) { record.camera = s.camera; record.renderedParts = s.renderedParts; if(s.matteParts) { record.matteParts = s.matteParts; record.mattePolicy = s.mattePolicy; } }
      const bytes = channels === 4 ? s.rgba : s.rgb;
      for (let j = 0; j < bh; j++) { const from = ((y - ry + j) * rw + x - rx) * channels; band.set(bytes.subarray(from, from + bw * channels), j * stride + 1 + x * channels); }
      record.done++;
      s = null; // no tile pixels retained across the next allocation
    }
    opts.onProgress?.(record.done, plan.tiles);
    yield band;
  }
}

export async function writeTiledPhoto(result, out, opts = {}) {
  const plan = planPhotoTiles(opts), record = { done: 0 }, final = path.resolve(out), dir = path.dirname(final);
  fs.mkdirSync(dir, { recursive: true });
  const temp = path.join(dir, '.' + path.basename(final) + '.partial-' + randomUUID());
  let fd = null;
  try {
    fd = fs.openSync(temp, 'wx');
    writeAll(fd, Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const hdr = Buffer.alloc(13); hdr.writeUInt32BE(plan.width); hdr.writeUInt32BE(plan.height, 4); hdr[8] = 8; hdr[9] = plan.channels === 4 ? 6 : 2;
    writeAll(fd, chunk('IHDR', hdr));
    await pipeline(Readable.from(renderBands(result, opts, plan, record)), zlib.createDeflate(), new Writable({ write(data, _, cb) { try { writeAll(fd, chunk('IDAT', data)); cb(); } catch (e) { cb(e); } } }));
    if (record.done !== plan.tiles) throw new Error('Tiled photo ended before every core tile was rendered.');
    writeAll(fd, chunk('IEND'));
    fs.closeSync(fd); fd = null;
    fs.renameSync(temp, final);
    return { width: plan.width, height: plan.height, views: [opts.view || 'hero'], cameraFrames: [record.camera], renderedParts: [record.renderedParts], ...(record.matteParts ? { matteParts: record.matteParts, mattePolicy: record.mattePolicy } : {}), tiled: { ...plan, completedTiles: record.done } };
  } catch (e) {
    try { if (fd !== null) fs.closeSync(fd); } catch { /* preserve the original failure */ }
    try { if (fs.existsSync(temp)) fs.unlinkSync(temp); } catch { /* only partial file; prior destination remains */ }
    throw e;
  }
}
