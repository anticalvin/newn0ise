/* The .n0world file, version 1 container. Pure (no DOM, no three.js): the apps, the viewer page and Node tests all use this file.
   A .n0world is either
     - plain JSON (the original format: one world document, "format":"n0ise-world"), or
     - a ZIP package (this file writes it): `mimetype`, `manifest.json`, `world.json`, `thumbnail.png`, `preview.png`,
       `Thumbnails/thumbnail.png` (a small copy, the place OpenDocument-style readers look), and optional `export/scene.glb` plus `assets/…`. See docs/N0WORLD_FORMAT.md.
   Old files keep opening: plain JSON and the stored-only ZIP that tools/n0world-pack.mjs wrote (world.json + assets/) are both read here.
   Reading never throws partial state: it returns {ok:false,error} with a message a person can act on. */
export const MIME = 'application/vnd.n0ise.world+zip';
export const MIMETYPE = 'application/vnd.n0ise.world+zip';
export const CONTAINER_VERSION = 1;
export const READ_LIMITS = { zip: 64 * 1048576, file: 48 * 1048576, files: 256, json: 4 * 1048576, ratio: 200 };

const te = new TextEncoder(), td = new TextDecoder();
let crcT = null;
export function crc32(b) {
  if (!crcT) { crcT = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; } }
  let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0;
}
const u8 = x => x instanceof Uint8Array ? x : x instanceof ArrayBuffer ? new Uint8Array(x) : ArrayBuffer.isView(x) ? new Uint8Array(x.buffer, x.byteOffset, x.byteLength) : te.encode(String(x));
async function pipe(bytes, stream) {
  const w = stream.writable.getWriter(); w.write(bytes).catch(() => { }); w.close().catch(() => { });
  const out = []; const r = stream.readable.getReader(); let n = 0;
  for (; ;) { const { done, value } = await r.read(); if (done) break; out.push(value); n += value.length; }
  const o = new Uint8Array(n); let p = 0; for (const c of out) { o.set(c, p); p += c.length; } return o;
}
const canDeflate = typeof CompressionStream === 'function';
export const deflateRaw = b => pipe(b, new CompressionStream('deflate-raw'));
export const inflateRaw = b => pipe(b, new DecompressionStream('deflate-raw'));

/* ---------- ZIP writer: entries [{name,data}] in order; `mimetype` first and stored so tools can sniff the type from the first 100 bytes ---------- */
export async function zipWrite(entries, { compress = true } = {}) {
  const parts = [], cen = []; let off = 0; const stamp = dosTime(new Date());
  for (const e of entries) {
    const name = te.encode(e.name), data = u8(e.data), crc = crc32(data);
    let method = 0, body = data;
    if (compress && canDeflate && e.name !== 'mimetype' && data.length > 128 && !/\.(png|jpe?g|webp|zip|mp4|webm)$/i.test(e.name)) {
      const d = await deflateRaw(data); if (d.length < data.length * 0.95) { method = 8; body = d; }
    }
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, method, true); h.setUint16(10, stamp.t, true); h.setUint16(12, stamp.d, true);
    h.setUint32(14, crc, true); h.setUint32(18, body.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
    parts.push(new Uint8Array(h.buffer), name, body);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, method, true); c.setUint16(12, stamp.t, true); c.setUint16(14, stamp.d, true);
    c.setUint32(16, crc, true); c.setUint32(20, body.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), name); off += 30 + name.length + body.length;
  }
  const cdLen = cen.reduce((a, b) => a + b.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, cdLen, true); end.setUint32(16, off, true);
  return concat([...parts, ...cen, new Uint8Array(end.buffer)]);
}
function dosTime(d) { return { t: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), d: (Math.max(0, d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() }; }
function concat(a) { let n = 0; for (const x of a) n += x.length; const o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; }

/* ---------- ZIP reader (stored and deflate, no zip64, no encryption). Checks sizes and CRC, refuses decompression bombs. ---------- */
export async function zipRead(bytes, lim = READ_LIMITS) {
  const b = u8(bytes), dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length > lim.zip) throw new Error('That file is larger than ' + Math.round(lim.zip / 1048576) + ' MB.');
  let e = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('This isn’t a complete package (the end of the file is missing). Download it again.');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const files = {}; let total = 0;
  if (n > lim.files) throw new Error('The package has too many files (' + n + ').');
  for (let i = 0; i < n; i++) {
    if (p + 46 > b.length || dv.getUint32(p, true) !== 0x02014b50) throw new Error('The package is damaged (bad directory).');
    const flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true), crc = dv.getUint32(p + 16, true), csz = dv.getUint32(p + 20, true), usz = dv.getUint32(p + 24, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
    const name = td.decode(b.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (name.endsWith('/')) continue;
    if (flags & 1) throw new Error('The package is encrypted. n0ise can’t open it.');
    if (/(^|\/)\.\.(\/|$)|^\//.test(name)) continue;   // never let a name climb out
    if (usz > lim.file) throw new Error('"' + name + '" is larger than ' + Math.round(lim.file / 1048576) + ' MB inside the package.');
    total += usz; if (total > lim.zip * 2) throw new Error('The package expands to far more than its size. Not opened.');
    if (usz > 1024 * 1024 && usz / Math.max(1, csz) > lim.ratio) throw new Error('"' + name + '" expands suspiciously. Not opened.');
    if (lo + 30 > b.length || dv.getUint32(lo, true) !== 0x04034b50) throw new Error('The package is damaged (bad entry "' + name + '").');
    const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
    if (start + csz > b.length) throw new Error('The package is cut short ("' + name + '"). Download it again.');
    const raw = b.subarray(start, start + csz); let data;
    if (method === 0) data = raw; else if (method === 8) {
      if (typeof DecompressionStream !== 'function') throw new Error('This browser can’t unpack compressed packages. Update it, or open the .n0world on a newer browser.');
      data = await inflateRaw(raw);
    } else throw new Error('"' + name + '" uses a compression method n0ise doesn’t support (' + method + ').');
    if (data.length !== usz || crc32(data) !== crc) throw new Error('"' + name + '" is damaged (checksum does not match). Download the file again.');
    files[name] = data;
  }
  return files;
}

/* ---------- the manifest ---------- */
export function makeManifest({ title, doc, stats, thumb, preview, extras = [], app = 'n0ise', appVersion = '', created = new Date() }) {
  return {
    format: 'n0ise-world-package', container: CONTAINER_VERSION, mimetype: MIMETYPE,
    app, appVersion, created: created.toISOString(),
    title: String(title || (doc && doc.scene && doc.scene.name) || 'World').slice(0, 120),
    world: { file: 'world.json', format: doc && doc.format || 'n0ise-world', version: doc && doc.version || 1 },
    stats: stats || {},
    preview: preview ? { file: 'preview.png', width: preview.width || 0, height: preview.height || 0 } : null,
    thumbnail: thumb ? { file: 'thumbnail.png', width: thumb.width || 0, height: thumb.height || 0 } : null,
    exports: extras.map(x => ({ file: x.name, type: x.type, note: x.note || '' })),
    note: 'This is a ZIP archive. Rename it to .zip to look inside. world.json is the world; preview.png is a picture of it; export/ holds standard files other software can open.',
  };
}

/* Pack a world. thumb/preview are {bytes,width,height} PNGs (optional), glb is an ArrayBuffer/Uint8Array (optional),
   extras [{name,data,type,note}] go under export/ or assets/. Returns {bytes: Uint8Array, manifest}. */
export async function packWorld({ doc, title, stats, thumb, preview, glb, extras = [], appVersion = '' }) {
  if (!doc || typeof doc !== 'object') throw new Error('Nothing to pack: the world is empty.');
  const exp = []; if (glb) exp.push({ name: 'export/scene.glb', data: glb, type: 'model/gltf-binary', note: 'The scene as one GLB for Blender, Windows 3D Viewer, Quick Look (via Reality Converter) and game engines.' });
  for (const x of extras) exp.push(x);
  const manifest = makeManifest({ title, doc, stats, thumb, preview, extras: exp, appVersion });
  const entries = [
    { name: 'mimetype', data: te.encode(MIMETYPE) },
    { name: 'manifest.json', data: te.encode(JSON.stringify(manifest, null, 1)) },
    { name: 'world.json', data: te.encode(JSON.stringify(doc, null, 1)) },
  ];
  if (thumb) { entries.push({ name: 'thumbnail.png', data: thumb.bytes }, { name: 'Thumbnails/thumbnail.png', data: thumb.bytes }); }
  if (preview) { entries.push({ name: 'preview.png', data: preview.bytes }); }
  for (const x of exp) entries.push({ name: x.name, data: x.data });
  return { bytes: await zipWrite(entries), manifest };
}

/* ---------- reading any .n0world ---------- */
export const isZip = b => b.length > 3 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 3 || b[2] === 5);
/* -> {ok:true, kind:'json'|'package', text (world JSON), manifest|null, thumb|null, preview|null, glb|null, files, notes[]}  or  {ok:false, error} */
export async function readWorldFile(input) {
  try {
    const b = u8(input instanceof Blob ? new Uint8Array(await input.arrayBuffer()) : input);
    if (!b.length) return { ok: false, error: 'The file is empty.' };
    if (!isZip(b)) {
      if (b.length > READ_LIMITS.json) return { ok: false, error: 'That file is larger than ' + (READ_LIMITS.json / 1048576) + ' MB. A world file is text, so this is probably the wrong file.' };
      const text = td.decode(b).replace(/^﻿/, '');
      if (!/^\s*\{/.test(text)) return { ok: false, error: 'This isn’t a .n0world file. It should start with { (JSON) or be a package saved by n0ise.' };
      try { JSON.parse(text); } catch (e) { return { ok: false, error: 'The world file is not valid JSON (' + String(e.message).slice(0, 80) + '). If it came from an AI, ask it for the JSON only.' }; }
      return { ok: true, kind: 'json', text, manifest: null, thumb: null, preview: null, glb: null, files: {}, notes: [] };
    }
    const files = await zipRead(b), notes = [];
    if (!files['world.json']) return { ok: false, error: 'This package has no world.json, so there is no world in it. It may be from a different app.' };
    if (files['world.json'].length > READ_LIMITS.json) return { ok: false, error: 'world.json inside the package is too large to be a world.' };
    let manifest = null;
    if (files['manifest.json']) { try { manifest = JSON.parse(td.decode(files['manifest.json'])); } catch (e) { notes.push('manifest.json could not be read; using the world only.'); } }
    else notes.push('This is an older package without a manifest or preview.');
    if (files.mimetype && td.decode(files.mimetype) !== MIMETYPE) notes.push('The package’s mimetype is different from n0ise’s; reading world.json anyway.');
    if (manifest && manifest.container > CONTAINER_VERSION) notes.push('Saved by a newer n0ise (container ' + manifest.container + '). Reading the world; some extras may be ignored.');
    const png = n => files[n] || null;
    return { ok: true, kind: 'package', text: td.decode(files['world.json']).replace(/^﻿/, ''), manifest, thumb: png('thumbnail.png') || png('Thumbnails/thumbnail.png'), preview: png('preview.png') || png('mergedimage.png')   /* mergedimage.png: tolerated from other writers, never written */, glb: png('export/scene.glb'), files, notes };
  } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
}
/* the world JSON text from a File/Blob/bytes, or throws a clear Error: for code that only needs the document */
export async function worldTextOf(input) { const r = await readWorldFile(input); if (!r.ok) throw new Error(r.error); return r.text; }

/* a file name for a world: letters, digits and dashes */
export const worldFileName = (title, ext = 'n0world') => (String(title || 'world').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'world') + '.' + ext;
