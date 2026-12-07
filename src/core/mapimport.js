// Map from Studio: core.html?start=blank&from=map takes the hand-off 'geomap' (one GLB per layer: terrain, buildings, roads, water, green areas)
// and places each as an ordinary asset entity in the blank scene, so the layers are selectable, movable and deletable like anything else.
// Each GLB carries its own pivot (Core centres imported models on x/z and rests them on y=0), so it is placed back where it was and the layers line up.
// Data is OpenStreetMap (ODbL) and Terrarium elevation; the licence is recorded on every asset. See docs/MAP.md.
import { take } from '../handoff.js';

const SOLID = new Set(['terrain', 'buildings']);   // only these collide (real geometry); roads, water and green sit on the terrain
export async function importMap(app) {
  const rec = await take('geomap');
  if (!rec || !rec.meta || !Array.isArray(rec.meta.layers) || !rec.meta.layers.length) return { ok: false, msg: 'No map to bring in. It is kept for ten minutes, so build it again in Studio and tap Open in Core.' };
  for (const m of app.importer.list()) if (m.id.startsWith('geomap-')) await app.importer.remove(m.id);
  const gy = app.terrain && app.terrain.hAt ? app.terrain.hAt(0, 0) : 0, placed = [], R = (rec.meta.origin && rec.meta.origin.radius) || 500;
  for (const L of rec.meta.layers) {
    const id = 'geomap-' + L.id;
    const r = await app.importer.import({ id, name: 'Map ' + L.name.toLowerCase(), bytes: new Uint8Array(await L.blob.arrayBuffer()), scale: 1, collider: SOLID.has(L.id) ? 'mesh' : 'none', category: 'Map', tags: ['map', 'osm'], license: 'ODbL-1.0', licenseEvidence: 'https://www.openstreetmap.org/copyright', source: 'OpenStreetMap contributors, Terrarium elevation' });
    if (!r.ok) return { ok: false, msg: 'Could not bring in ' + L.name.toLowerCase() + ': ' + (r.msg || 'unknown error') };
    const p = app.core.exec({ cmd: 'asset.place', assetId: id, id: 'map_' + L.id, position: [L.pivot[0], L.pivot[1] + gy, L.pivot[2]] });
    if (!p.ok) return { ok: false, msg: 'Could not place ' + L.name.toLowerCase() + ': ' + p.msg };
    placed.push(p.id || 'map_' + L.id);
  }
  app.rig.setView(0.6, 0.55, Math.max(60, R * 1.4)); app.rig.snap();
  return { ok: true, placed, name: rec.meta.name || 'Map', msg: 'Map from Studio: ' + placed.length + ' objects. Select any of them to move, scale or delete.' };
}
