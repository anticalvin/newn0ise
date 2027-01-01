import {gameStorage} from '../../../src/core/game-storage.js';
// WorldDataProvider + WorldStorage. Provider: manifest, national index, coarse DEM, region tiles (abortable, LRU of parsed tiles).
// Storage: player-authored world state (position, vehicle, actors, edits) kept apart from the packaged source data, so re-importing OSM never erases user work.
import { markTight, soften } from './roads.js';
import { whole } from './whole.js';
import { Airfields } from './airfields.js';
import { Relief } from './relief.js';
export const BASE = new URL('data/world/za/', document.baseURI).href;

export class DataProvider {
  constructor(base = BASE) { this.base = base; this.manifest = null; this.national = null; this.dem = null; this.relief = new Relief(base); this.lru = new Map(); this.inflight = new Map(); this.stats = { fetches: 0, bytes: 0, cancelled: 0, ms: [] }; }
  async getManifest() {
    /* No ?v= on any file whose stamp is not its own hash: the service worker keeps a stamped address for ever, so somebody who had played before kept the old list of squares, and old squares were laid beside new ones. */
    if (!this.manifest) { const r = await fetch(this.base + 'manifest.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('World data not found at ' + this.base + ' (run tools/world/import.py).'); this.manifest = await r.json(); }
    return this.manifest;
  }
  async getNational() {
    if (this.national) return this.national;
    const m = await this.getManifest(), d = m.national.dem;
    const [air, cape,n3, local, extra, j, buf] = await Promise.all([
      fetch(this.base+'airfields.json').then(r=>r.json()).catch(()=>null),
      fetch(this.base+'cape-life.json').then(r=>r.json()).catch(()=>null),
      fetch(this.base + 'n3.json').then(r=>r.json()).catch(()=>null),
      fetch(this.base + 'localities.json').then(r => r.json()).catch(() => null),
      fetch(this.base + 'destinations.json').then(r => r.json()).catch(() => null),
      fetch(this.base + m.national.file + '?v=' + m.national.sha256.slice(0,10)).then(r => r.json()), fetch(this.base + d.file + '?v=' + d.sha256.slice(0, 10)).then(r => r.arrayBuffer()), this.relief.open(), fetch(this.base + 'lakes.json').then(r => r.json()).then(q => { this.lakes = q; }).catch(() => null)]);
    if(n3?.roads){
      this.n3=n3;
      j.roads=j.roads.filter(r=>!r.n?.split(';').includes('N3')).concat(n3.roads,n3.local||[]);
    }
    this.cape=cape;
    this.airfields = new Airfields(air?.fields || []);
    this.destinations = [...(cape?.places||[]),...(extra?.places||[])];
    const known = new Set(j.places.map(p=>p.id));
    this.localities = (local?.places||[]).filter(p=>!known.has(p.id) && p.lat>=-35.2 && p.lat<=-21.9 && p.lon>=16.3 && p.lon<=33.1);
    this.national = j; this.dem = { ...d, data: new Int16Array(buf) };
    return j;
  }
  /* metres above the sea, negative in it: the fine relief where it is loaded, the national grid elsewhere */
  demAt(lat, lon) { return this.relief.at(lat, lon, this.coarseAt(lat, lon)); }
  coarseAt(lat, lon) {
    const d = this.dem; if (!d) return 0;
    const fx = (lon - d.west) / d.step, fy = (d.north - lat) / d.step;
    if (fx < 0 || fy < 0 || fx >= d.cols - 1 || fy >= d.rows - 1) return -50;
    const x = Math.floor(fx), y = Math.floor(fy), tx = fx - x, ty = fy - y, D = d.data, c = d.cols;
    return (D[y * c + x] * (1 - tx) + D[y * c + x + 1] * tx) * (1 - ty) + (D[(y + 1) * c + x] * (1 - tx) + D[(y + 1) * c + x + 1] * tx) * ty;
  }
  /* the same relief, interpolated with a Catmull-Rom cubic so slopes are continuous across the national cells */
  demCubic(lat, lon) { return this.relief.at(lat, lon, this.coarseCubic(lat, lon)); }
  coarseCubic(lat, lon) {
    const d = this.dem; if (!d) return 0;
    const fx = (lon - d.west) / d.step, fy = (d.north - lat) / d.step;
    if (fx < 1 || fy < 1 || fx >= d.cols - 2 || fy >= d.rows - 2) return this.coarseAt(lat, lon);
    const x = Math.floor(fx), y = Math.floor(fy), tx = fx - x, ty = fy - y, D = d.data, c = d.cols;
    const cr = (a, b, q, r, t) => b + 0.5 * t * (q - a + t * (2 * a - 5 * b + 4 * q - r + t * (3 * (b - q) + r - a)));
    const row = j => cr(D[j * c + x - 1], D[j * c + x], D[j * c + x + 1], D[j * c + x + 2], tx);
    const v = cr(row(y - 1), row(y), row(y + 1), row(y + 2), ty);
    const lo = Math.min(D[y * c + x], D[y * c + x + 1], D[(y + 1) * c + x], D[(y + 1) * c + x + 1]), hi = Math.max(D[y * c + x], D[y * c + x + 1], D[(y + 1) * c + x], D[(y + 1) * c + x + 1]);
    return Math.max(lo - 0.25 * (hi - lo), Math.min(hi + 0.25 * (hi - lo), v));   // a cubic can ring beside a cliff or a coast: keep it within a quarter range of the cell
  }
  /* the streets just over the edge of each tile (tools/world/bake_edges.mjs), so what is laid at a seam knows about both sides. A city without them still loads. */
  edges(regionKey) { const e = this.manifest.regions[regionKey].edges, all = this.seams ||= new Map(); if (!e) return null; if (!all.has(regionKey)) all.set(regionKey, fetch(this.base + e.file + '?v=' + e.sha256.slice(0, 10)).then(r => r.ok ? r.json() : null).catch(() => { all.delete(regionKey); return null; })); return all.get(regionKey); }
  /* A region tile, or null if it was cancelled. Parsed tiles are kept in a small LRU so walking back is instant. */
  async tile(regionKey, key, signal) {
    const id = regionKey + '/' + key, hit = this.lru.get(id);
    if (hit) { this.lru.delete(id); this.lru.set(id, hit); return hit; }
    const m = await this.getManifest(), ent = m.regions[regionKey].tiles[key];
    if (!ent) return null;
    const t0 = performance.now();
    try {
      const seams = this.edges(regionKey), get = async q => { const r = await fetch(this.base + ent.file + q, { signal, ...(q ? {} : { cache: 'no-cache' }) }); if (!r.ok) throw new Error('tile ' + id + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()); };
      let raw = await get(ent.sha256 ? "?v="+ent.sha256.slice(0,10) : ""); if (ent.bytes && raw.length !== ent.bytes) raw = await get('');   // another edition of this square was kept under the new name (a release half way out): ask for the real one
      const txt = new TextDecoder().decode(raw); this.stats.fetches++; this.stats.bytes += txt.length;
      const j = whole(markTight(soften(JSON.parse(txt)))); j.near = (await seams)?.[key] || []; this.stats.ms.push(performance.now() - t0); if (this.stats.ms.length > 40) this.stats.ms.shift();
      this.lru.set(id, j); while (this.lru.size > 14) this.lru.delete(this.lru.keys().next().value);
      return j;
    } catch (e) { if (e.name === 'AbortError') { this.stats.cancelled++; return null; } throw e; }
  }
}

const KEY = 'n0ise.world.save.v1';
export const Storage = {
  entry(value) { return { key: KEY, value }; },
  load() { try { return JSON.parse(gameStorage.getItem(KEY) || 'null'); } catch { return null; } },
  save(d) { try { gameStorage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } },
  clear() { try { gameStorage.removeItem(KEY); } catch {} },
  has() { try { return !!gameStorage.getItem(KEY); } catch { return false; } }
};
