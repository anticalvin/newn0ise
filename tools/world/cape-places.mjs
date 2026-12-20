// Build the map search index from the same OSM points as the streamed streets.
import {readFileSync,writeFileSync} from 'node:fs';
import {RegionFrame} from '../../projects/templates/open-world/georef.js';
const root = new URL('../../data/world/za/',import.meta.url);
const {regions} = JSON.parse(readFileSync(new URL('manifest.json',root)));
const index = new Map();
for (const [region,r] of Object.entries(regions)) {
  const frame = new RegionFrame(r.zone,r.e0,r.n0);
  for (const {file} of Object.values(r.tiles)) {
    const t = JSON.parse(readFileSync(new URL(file,root)));
    for (const p of t.pois || []) {
      if (!p.n?.trim()) continue;
      const ll = frame.toLatLon(t.tx*r.tile+p.x/10,t.tz*r.tile+p.z/10);
      index.set(p.id,{n:p.n,k:p.k,region,lat:+ll.lat.toFixed(6),lon:+ll.lon.toFixed(6)});
    }
  }
}
console.log(index.size,'named destinations');
writeFileSync(new URL('destinations.json',root), JSON.stringify({
  source:'© OpenStreetMap contributors · ODbL 1.0', places:[...index.values()]
}));
