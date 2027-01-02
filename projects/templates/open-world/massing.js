// Packed OSM building=yes is not necessarily a residence. The importer uses
// a generic 4–9 m fallback even on 2x3 m unmapped utility footprints.
// Derive a conservative one-storey mass only where no real entry, use,
// elevation, name, part, or measured height has been established.
export const footprintArea = p => {
  let area=0; for(let i=0;i<p.length;i+=2){const j=(i+2)%p.length;area+=p[i]*p[j+1]-p[j]*p[i+1];}
  return Math.abs(area)/200;
};
export function compactMassing(b) {
  if (b.k !== 'yes' || b.hs !== 'inferred' || b.parts?.length || b.mh != null || b.lv || b.n || b.st || b.hn || b.am || b.shop || b.post || b.deck || b.cut || b.gy != null || b.rs || b.rh != null || b.solids || b.gen) return b;
  const area=footprintArea(b.p);
  // The existing exterior entrance resolver requires at least 9 m².
  // The existing skyline pack ignores <20 m², so no proxy is modified.
  if (!(area > 4.01 && area < 9) || b.h <= 3.2) return b;
  return {...b, h:3.2, compactMassing:true, sourceH:b.h};
}
export function normalizeMassing(tile) {
  if(tile.country) return tile;
  const buildings=tile.buildings.map(compactMassing);
  return buildings.some((b,i)=>b!==tile.buildings[i]) ? {...tile,buildings} : tile;
}
