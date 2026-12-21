// Build the map search index from the same OSM points as the streamed streets.
import {readFileSync,writeFileSync} from 'node:fs';
import {RegionFrame} from '../../projects/templates/open-world/georef.js';
const root = new URL('../../data/world/za/',import.meta.url);
const {regions} = JSON.parse(readFileSync(new URL('manifest.json',root)));
const index = new Map();
const landmarks = new Map([
  [158441581,'Waterfront Clock Tower'],[1524822758,'Cape Town City Hall'],[23346037,'Good Hope Centre'],
  [759354705,'Ponte Tower'],[223646718,'Sandton City'],[62930800,'Hillbrow Tower'],[540452153,'Carlton Centre'],[144032498,'Old Fort Prison'],[472092336,'Johannesburg Art Gallery'],
  [172893308,'Moses Mabhida Stadium'],[25636797,'Durban City Hall'],[93059100,'uShaka Sea World']
]);
for (const [region,r] of Object.entries(regions)) {
  const frame = new RegionFrame(r.zone,r.e0,r.n0);
  for (const {file} of Object.values(r.tiles)) {
    const t = JSON.parse(readFileSync(new URL(file,root)));
    for (const b of t.buildings) {
      if(!landmarks.has(b.id))continue;
      const centre=axis=>{
        const points=b.p.filter((_,i)=>i%2===axis);
        return (Math.max(...points)+Math.min(...points))/20;
      };
      const ll=frame.toLatLon(t.tx*r.tile+centre(0),t.tz*r.tile+centre(1));
      index.set('way/'+b.id,{n:landmarks.get(b.id),k:'landmark',way:b.id,region,lat:ll.lat,lon:ll.lon});
    }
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
