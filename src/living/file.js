/* The .n0live file: a ZIP like .n0world, with life.json, state.bin, memories.bin and a picture.
   The same bytes also travel inside a single web page and inside a PNG, so a picture can be opened and go on living. */
import {zipWrite, zipRead, isZip, crc32, deflateRaw, inflateRaw} from '../n0world-file.js';
import {RUNTIME, MAX_LOG, birth, genome, lifeId, restore, snapshot, step, noMemories} from './core.js';
export const MIMETYPE = 'application/vnd.n0ise.live+zip', FORMAT = 1;
const te = new TextEncoder(), td = new TextDecoder(), LIMITS = {zip: 24 * 1048576, file: 20 * 1048576, files: 40, json: 8 * 1048576, ratio: 1200}, KNOWN = ['format', 'version', 'runtime', 'id', 'title', 'genome', 'look', 'senses', 'log', 'state', 'memories', 'family', 'seen', 'born'];

/* live = {L, M, title, look, senses, family, born, extra} */
export async function pack(live, {thumb, now = Date.now()} = {}) {
  const {L, M} = live, s = snapshot(L), doc = {...(live.extra || {}), format: 'n0live', version: FORMAT, runtime: RUNTIME, id: L.id, title: live.title || '', genome: L.g, look: live.look, senses: live.senses, log: L.log, state: {tick: s.tick, cursor: s.cursor, hash: s.hash, plan: s.plan}, memories: {every: M.every, next: M.next, at: M.at}, family: live.family || {parents: []}, born: live.born || now, seen: now};
  const mem = new Uint8Array(M.d.length * L.N); M.d.forEach((d, i) => mem.set(d, i * L.N));
  const entries = [{name: 'mimetype', data: te.encode(MIMETYPE)}, {name: 'life.json', data: te.encode(JSON.stringify(doc))}, {name: 'state.bin', data: s.bytes}, {name: 'memories.bin', data: mem}]; if (thumb) entries.push({name: 'thumbnail.png', data: thumb}); for (const f of live.files || []) entries.push(f);
  return zipWrite(entries);
}
const plain = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
/* -> a live thing at the tick it was saved. `onSlow` hears about it when the state has to be grown again from birth */
export async function unpack(input, {onSlow} = {}) {
  let b = input instanceof Blob ? new Uint8Array(await input.arrayBuffer()) : new Uint8Array(input); if (!b.length) throw new Error('The file is empty.');
  if (b[0] === 0x89 && b[1] === 0x50) { b = fromPNG(b); if (!b) throw new Error('This picture has no life inside. Some apps remove it when they send a picture. Ask for the .n0live file.'); }
  else if (!isZip(b)) { const t = td.decode(b), m = /<script type="application\/n0live">([^<]*)</.exec(t); if (!m) throw new Error('This isn’t a living file. Choose a .n0live file, a living page or a picture saved from here.'); b = unbase(m[1]); }
  const files = await zipRead(b, LIMITS); if (!files['life.json']) throw new Error('There is no life in this file. It may be from a different app.'); let doc; try { doc = JSON.parse(td.decode(files['life.json'])); } catch (e) { throw new Error('This living file is damaged. Download it again.'); }
  if (doc.format !== 'n0live') throw new Error('There is no life in this file. It may be from a different app.'); if (doc.runtime > RUNTIME || doc.version > FORMAT) throw new Error('This was saved by a newer n0ise. Update n0ise and open it again.');
  const st = plain(doc.state), log = (Array.isArray(doc.log) ? doc.log : []).slice(0, MAX_LOG); let last = 0; for (const e of log) { if (!Array.isArray(e) || e.length !== 4 || !e.every(Number.isInteger) || e[0] < last) throw new Error('The history in this file is damaged.'); last = e[0]; }
  const g = genome(doc.genome); let L = birth(g, log); const tick = Number.isInteger(st.tick) && st.tick >= 0 && st.tick < 1e9 ? st.tick : 0; if (doc.id !== L.id) throw new Error('This living file was changed after it was saved, so it can’t be trusted.');
  const cursor = Number.isInteger(st.cursor) && st.cursor >= 0 && st.cursor <= log.length ? st.cursor : -1;
  if (cursor < 0 || !files['state.bin'] || !Array.isArray(st.plan) || !restore(L, {plan: st.plan, bytes: files['state.bin'], tick, cursor, hash: st.hash})) { L = birth(g, log); if (onSlow) onSlow(tick); const max = Math.min(tick, 40000); let t0 = Date.now(); while (L.tick < max) { step(L); if (Date.now() - t0 > 40) { await new Promise(r => setTimeout(r)); t0 = Date.now(); } } }
  const M = noMemories(), md = plain(doc.memories), at = Array.isArray(md.at) ? md.at : [], mb = files['memories.bin']; if (mb && at.length <= 200 && mb.length === at.length * L.N && at.every(Number.isInteger)) { M.every = Math.max(1, md.every | 0); M.next = Math.max(0, md.next | 0); M.at = at.slice(); M.d = at.map((_, i) => mb.slice(i * L.N, (i + 1) * L.N)); }
  const extra = {}; for (const k of Object.keys(doc)) if (!KNOWN.includes(k)) extra[k] = doc[k];
  const look = plain(doc.look), fam = plain(doc.family);
  return {L, M, title: String(doc.title || '').slice(0, 120), look: {...look, palette: String(look.palette || 'bone'), skin: String(look.skin || 'wet'), colours: colours(look.colours)}, senses: plain(doc.senses), family: {...fam, parents: (Array.isArray(fam.parents) ? fam.parents : []).map(String).slice(0, 8)}, born: +doc.born || Date.now(), seen: +doc.seen || Date.now(), extra, files: Object.entries(files).filter(([n]) => !['mimetype', 'life.json', 'state.bin', 'memories.bin', 'thumbnail.png'].includes(n)).map(([name, data]) => ({name, data}))};
}
const colours = c => { const o = {}; for (const [k, v] of Object.entries(plain(c))) if (/^#[0-9a-f]{6}$/i.test(v)) o[k] = v; return Object.keys(o).length ? o : undefined; };
export {lifeId};

export function base(b) { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }
export function unbase(t) { const s = atob(t.trim()), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }

/* ---------- PNG: readable notes in iTXt, and the whole living file in a private chunk ---------- */
const be = n => Uint8Array.of(n >>> 24, n >>> 16 & 255, n >>> 8 & 255, n & 255), cat = a => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const chunk = (type, data) => { const t = cat([te.encode(type), data]); return cat([be(data.length), t, be(crc32(t))]); };
export function* chunks(b) { let p = 8; const v = new DataView(b.buffer, b.byteOffset, b.byteLength); while (p + 12 <= b.length) { const n = v.getUint32(p); if (p + 12 + n > b.length) return; yield {type: td.decode(b.subarray(p + 4, p + 8)), data: b.subarray(p + 8, p + 8 + n), at: p}; p += 12 + n; } }
export function intoPNG(png, notes, live) { let end = png.length - 12; for (const c of chunks(png)) if (c.type === 'IEND') end = c.at; const note = Object.entries(notes).map(([k, v]) => chunk('iTXt', cat([te.encode(k), Uint8Array.of(0, 0, 0, 0, 0), te.encode(String(v))]))); return cat([png.subarray(0, end), ...note, ...(live ? [chunk('nlIv', live)] : []), png.subarray(end)]); }
export function fromPNG(b) { for (const c of chunks(b)) if (c.type === 'nlIv') return c.data.slice(); return null; }

/* ---------- one web page that needs nothing else ---------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
export const webPage = (bytes, code, title) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title || 'Alive')}</title><meta name="generator" content="n0ise"></head><body><script type="application/n0live">${base(bytes)}</script><script>${code.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
