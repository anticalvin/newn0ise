// Geographic import, the pure part: a GeoJSON FeatureCollection (OpenStreetMap style properties) becomes feature records with PERSISTENT ids, authored overrides live beside them
// keyed by those ids, and a re-import merges new source data without losing the overrides. No three.js, so node tests cover it.
// Projection: equirectangular around the set's origin, x east, z south (north is -z), metres. Good to a few cm over a district; the streamed GeoWorld keeps its own UTM frame.

export class GeoError extends Error { constructor(code, msg, path) { super(msg); this.code = code; this.path = path; } }
const bad = (code, msg, path) => { throw new GeoError(code, msg, path); };
export const MAX_FEATURES = 5000;
const r2 = v => Math.round(v * 100) / 100;
export const hash8 = s => { let h1 = 0xdeadbeef ^ s.length, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')).slice(0, 8); };

export function project(lat, lon, origin) { const k = Math.cos(origin.lat * Math.PI / 180); return [r2((lon - origin.lon) * 111320 * k), r2(-(lat - origin.lat) * 110574)]; }

const ROAD_WIDTH = { motorway: 12, trunk: 11, primary: 10, secondary: 8, tertiary: 7, residential: 6, unclassified: 6, living_street: 5, service: 4, track: 3, path: 2, footway: 2, cycleway: 2, pedestrian: 4 };
const numOf = v => { const n = parseFloat(String(v)); return Number.isFinite(n) ? n : null; };

// the id a feature keeps across re-imports: its OpenStreetMap id when the data has one, else a hash of what it is and where
export function featureId(f, kind, ring) {
  const p = f.properties || {}, raw = f.id != null ? String(f.id) : p['@id'] != null ? String(p['@id']) : p.osm_id != null ? ('way/' + p.osm_id) : p.id != null && /^(node|way|relation)\//.test(String(p.id)) ? String(p.id) : null;
  if (raw && /^(node|way|relation)\/\d+$/.test(raw)) return 'osm:' + raw;
  if (raw && /^\d+$/.test(raw)) return 'osm:' + (f.geometry && f.geometry.type === 'Point' ? 'node/' : 'way/') + raw;
  return 'g:' + kind + ':' + hash8(kind + '|' + ring.map(c => c[0].toFixed(6) + ',' + c[1].toFixed(6)).join(';'));
}

function ringOf(geom) {
  if (!geom) return null;
  if (geom.type === 'Polygon') return geom.coordinates[0];
  if (geom.type === 'MultiPolygon') return geom.coordinates[0] && geom.coordinates[0][0];
  if (geom.type === 'LineString') return geom.coordinates;
  if (geom.type === 'Point') return [geom.coordinates];
  return null;
}

// FeatureCollection → {origin, features: {fid: record}, skipped, counts}
export function readGeoJSON(fc, opt = {}) {
  if (!fc || fc.type !== 'FeatureCollection' || !Array.isArray(fc.features)) bad('geo.format', 'Expected a GeoJSON FeatureCollection ({"type":"FeatureCollection","features":[...]}). OpenStreetMap data from Overpass or osmtogeojson works.', 'geojson');
  const feats = fc.features.slice(0, MAX_FEATURES * 2);
  let origin = opt.origin;
  const kindOf = (p, g) => { if (g.type === 'Polygon' || g.type === 'MultiPolygon') return p.building ? 'building' : (p.landuse || p.natural || p.leisure || p.water || p.waterway) ? 'area' : null; if (g.type === 'LineString') return p.highway ? 'road' : null; if (g.type === 'Point') return (p.name || p.amenity || p.shop) ? 'poi' : null; return null; };
  if (!origin) { // the middle of the bounding box of everything we will keep
    let la0 = Infinity, la1 = -Infinity, lo0 = Infinity, lo1 = -Infinity, n = 0;
    for (const f of feats) { const r = ringOf(f.geometry); if (!r || !kindOf(f.properties || {}, f.geometry)) continue; for (const c of r) { if (!Number.isFinite(c[0]) || !Number.isFinite(c[1])) continue; la0 = Math.min(la0, c[1]); la1 = Math.max(la1, c[1]); lo0 = Math.min(lo0, c[0]); lo1 = Math.max(lo1, c[0]); n++; } }
    if (!n) bad('geo.empty', 'No usable coordinates in that file.', 'geojson'); origin = { lat: Math.round((la0 + la1) / 2 * 1e5) / 1e5, lon: Math.round((lo0 + lo1) / 2 * 1e5) / 1e5 };
  }
  if (!(Math.abs(origin.lat) <= 85 && Math.abs(origin.lon) <= 180)) bad('geo.origin', 'origin needs lat within ±85 and lon within ±180.', 'origin');
  const features = {}, skipped = [], counts = { building: 0, road: 0, area: 0, poi: 0 };
  for (const f of feats) {
    if (Object.keys(features).length >= MAX_FEATURES) { skipped.push('limit'); break; }
    const p = f.properties || {}, g = f.geometry; const ring = ringOf(g); if (!ring || !ring.length) { skipped.push('nogeom'); continue; }
    const kind = kindOf(p, g);
    if (!kind) { skipped.push('kind'); continue; }
    if (!ring.every(c => Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]))) { skipped.push('coords'); continue; }
    const fid = featureId(f, kind, ring); if (features[fid]) { skipped.push('duplicate'); continue; }
    const pts = ring.map(c => project(c[1], c[0], origin)); if (kind === 'building' && pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop();
    const rec = { kind, name: p.name ? String(p.name).slice(0, 60) : '', pts };
    if (kind === 'building') { const lv = numOf(p['building:levels']), h = numOf(p.height); rec.levels = lv ? Math.max(1, Math.min(60, Math.round(lv))) : h ? Math.max(1, Math.round(h / 3)) : 2; rec.height = h ? Math.min(250, Math.max(2, h)) : null; rec.type = String(p.building === 'yes' ? '' : p.building).slice(0, 24); }
    if (kind === 'road') { rec.class = String(p.highway).slice(0, 24); rec.width = ROAD_WIDTH[rec.class] || 5; rec.oneway = p.oneway === 'yes'; }
    if (kind === 'area') rec.type = String(p.landuse || p.natural || p.leisure || p.water || p.waterway).slice(0, 24);
    if (kind === 'poi') rec.type = String(p.amenity || p.shop || '').slice(0, 24);
    features[fid] = rec; counts[kind]++;
  }
  if (!Object.keys(features).length) bad('geo.empty', 'Nothing in that file is a building, road, area or named place. Check that it is OpenStreetMap-style GeoJSON.', 'geojson');
  return { origin, features, skipped, counts };
}

// merge a fresh read into an existing set: overrides stay on the features that still exist; report the rest
export function mergeRead(prev, next) {
  const added = [], removed = [], changed = [], same = [];
  for (const [id, f] of Object.entries(next.features)) { if (!prev.features[id]) added.push(id); else if (JSON.stringify(prev.features[id]) !== JSON.stringify(f)) changed.push(id); else same.push(id); }
  for (const id of Object.keys(prev.features)) if (!next.features[id]) removed.push(id);
  const overrides = {}, orphaned = [];
  for (const [id, o] of Object.entries(prev.overrides || {})) { if (next.features[id]) overrides[id] = o; else orphaned.push(id); }
  return { set: { ...prev, features: next.features, overrides, rev: (prev.rev || 1) + 1 }, added, removed, changed, unchanged: same.length, orphaned };
}

const OV = { hidden: v => v === true, name: v => typeof v === 'string' && v.length <= 60, levels: v => Number.isInteger(v) && v >= 1 && v <= 60, height: v => typeof v === 'number' && v >= 2 && v <= 250, dx: v => Number.isFinite(v) && Math.abs(v) <= 500, dz: v => Number.isFinite(v) && Math.abs(v) <= 500, yawDeg: v => Number.isFinite(v) && Math.abs(v) <= 360, replace: v => typeof v === 'string' && /^[A-Za-z0-9_.-]{1,48}$/.test(v), color: v => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) };
export function cleanOverride(patch) {
  const out = {}; for (const [k, v] of Object.entries(patch || {})) { if (!(k in OV)) bad('geo.override', `Unknown override "${k}". Use: ${Object.keys(OV).join(', ')}.`, k); if (v === null) { out[k] = null; continue; } if (!OV[k](v)) bad('geo.override', `"${k}" has an invalid value.`, k); out[k] = v; }
  return out;
}
export function applyOverride(prev, patch) { const o = { ...(prev || {}) }; for (const [k, v] of Object.entries(patch)) { if (v === null || v === false) delete o[k]; else o[k] = v; } return Object.keys(o).length ? o : null; }

// oriented bounding rectangle (smallest area over the polygon's edge directions)
export function obb(pts) {
  if (pts.length < 3) { const x = pts.reduce((s, p) => s + p[0], 0) / pts.length, z = pts.reduce((s, p) => s + p[1], 0) / pts.length; return { cx: x, cz: z, w: 4, d: 4, yaw: 0 }; }
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(-ang), s = Math.sin(-ang);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const p of pts) { const x = p[0] * c - p[1] * s, z = p[0] * s + p[1] * c; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const area = (x1 - x0) * (z1 - z0); if (!best || area < best.area) best = { area, ang, x0, x1, z0, z1, c, s };
  }
  const mx = (best.x0 + best.x1) / 2, mz = (best.z0 + best.z1) / 2, c = Math.cos(best.ang), s = Math.sin(best.ang);
  return { cx: r2(mx * c - mz * s), cz: r2(mx * s + mz * c), w: r2(Math.max(1, best.x1 - best.x0)), d: r2(Math.max(1, best.z1 - best.z0)), yaw: r2(best.ang * 180 / Math.PI) };
}

// the entities a set becomes: [{key, prefab, position, rotationDeg, parameters, fid, replace?}] (ground y is added by the caller). Overrides are applied here.
export function planSet(set, opt = {}) {
  const kinds = new Set(opt.kinds || ['building', 'road']), max = opt.max || 400, bbox = opt.bbox || null, out = [], skipped = { hidden: 0, outside: 0, limit: 0 };
  const inBox = (x, z) => !bbox || (x >= bbox[0] && x <= bbox[2] && z >= bbox[1] && z <= bbox[3]);
  for (const [fid, f] of Object.entries(set.features)) {
    if (!kinds.has(f.kind)) continue; const o = (set.overrides || {})[fid] || {};
    if (o.hidden) { skipped.hidden++; continue; }
    const dx = o.dx || 0, dz = o.dz || 0;
    if (f.kind === 'building') {
      const b = obb(f.pts), cx = b.cx + dx, cz = b.cz + dz; if (!inBox(cx, cz)) { skipped.outside++; continue; }
      if (out.length >= max) { skipped.limit++; continue; }
      const levels = o.levels || f.levels, h = o.height || f.height || levels * 3, yaw = -(b.yaw) + (o.yawDeg || 0);
      if (o.replace) out.push({ key: 'b' + hash8(fid), fid, prefab: 'prefab.instance', replace: o.replace, position: [cx, 0, cz], rotationDeg: [0, yaw, 0] });
      else out.push({ key: 'b' + hash8(fid), fid, prefab: 'prim.box', position: [cx, 0, cz], rotationDeg: [0, yaw, 0], parameters: { size: [b.w, r2(h), b.d], color: o.color || (f.type === 'industrial' || f.type === 'warehouse' ? '#8e949b' : '#d8d2c6') } });
    } else if (f.kind === 'road') {
      const w = f.width; if (o.hidden) continue;
      for (let i = 0; i + 1 < f.pts.length; i++) {
        const a = f.pts[i], c = f.pts[i + 1], len = Math.hypot(c[0] - a[0], c[1] - a[1]); if (len < 0.5) continue;
        const mx = (a[0] + c[0]) / 2 + dx, mz = (a[1] + c[1]) / 2 + dz; if (!inBox(mx, mz)) { skipped.outside++; continue; }
        if (out.length >= max) { skipped.limit++; continue; }
        out.push({ key: 'r' + hash8(fid + ':' + i), fid, prefab: 'prim.box', position: [r2(mx), 0.02, r2(mz)], rotationDeg: [0, r2(-Math.atan2(c[1] - a[1], c[0] - a[0]) * 180 / Math.PI), 0], parameters: { size: [r2(len), 0.04, w], color: o.color || '#4a4d52' } });
      }
    }
  }
  return { items: out, skipped };
}
