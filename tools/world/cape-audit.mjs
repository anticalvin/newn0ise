// Offline coverage audit. Coordinates stay in region decimetres across tile edges.
import fs from 'node:fs';
const dir = new URL('../../data/world/za/capetown/', import.meta.url);
const buildings = [], food = [], heights = {}, roads = new Set(), bridges = new Set();
let baked = 0, beachPieces = 0;
const files = fs.readdirSync(dir).filter(f => /^t_-?\d+_-?\d+\.json$/.test(f)).sort();
for (const file of files) {
  const t = JSON.parse(fs.readFileSync(new URL(file, dir)));
  const x = t.tx * t.size * 10, z = t.tz * t.size * 10;
  if (t.hc) baked++;
  beachPieces += t.areas.filter(a => a.k === 'beach').length;
  for (const r of t.roads) {
    roads.add(r.id);
    if (r.bridge && r.bridge !== 'no') bridges.add(r.id);
  }
  for (const b of t.buildings) {
    heights[b.hs] = (heights[b.hs] || 0) + 1;
    const p = b.p.map((v,i) => v + (i % 2 ? z : x));
    const xs = p.filter((_,i) => !(i % 2)), zs = p.filter((_,i) => i % 2);
    buildings.push({p, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...zs), bottom: Math.max(...zs)});
  }
  for (const a of t.pois) if (/^amenity:(restaurant|cafe|fast_food)$/.test(a.k)) food.push([x+a.x,z+a.z]);
}
function inside({p,left,right,top,bottom}, x,z) {
  if (x < left || x > right || z < top || z > bottom) return false;
  let hit = false;
  for (let i=0,j=p.length-2; i<p.length; j=i,i+=2) {
    const a=p[i+1], b=p[j+1];
    if ((a>z)!==(b>z) && x<p[i]+(z-a)*(p[j]-p[i])/(b-a)) hit=!hit;
  }
  return hit;
}
const matches = {none:0, single:0, multiple:0};
for (const [x,z] of food) {
  const n = buildings.filter(b => inside(b,x,z)).length;
  matches[n===0?'none':n===1?'single':'multiple']++;
}
console.log({tiles:files.length,baked,ways:roads.size,bridgeWays:bridges.size,beachPieces,
  buildings:buildings.length,heights,foodPoints:food.length,matches});
