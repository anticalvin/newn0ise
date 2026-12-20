// Builds data/world/za/police.json: the real SAPS police stations in the shipped OpenStreetMap tiles (buildings tagged amenity=police), as region-local metres.
// Buildings within 90 m of each other are one station; the name comes from the tagged building. Run: node tools/build-police.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'data/world/za'), out = [];
for (const region of readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)) {
  const found = [];
  for (const f of readdirSync(join(root, region)).filter(n => /^t_.*\.json$/.test(n))) {
    const d = JSON.parse(readFileSync(join(root, region, f), 'utf8')), T = d.size || 1000;
    for (const p of d.pois || []) if (p.k === 'amenity:police' && !/traffic/i.test(p.n || '')) found.push({ x: +(d.tx * T + p.x / 10).toFixed(1), z: +(d.tz * T + p.z / 10).toFixed(1), name: p.n || null, street: null });   // station tagged on a point rather than a building
    for (const b of d.buildings || []) { if (b.am !== 'police' && b.k !== 'police') continue; const n = b.p.length / 2; let cx = 0, cz = 0; for (let k = 0; k < n; k++) { cx += b.p[k * 2]; cz += b.p[k * 2 + 1]; } found.push({ x: +(d.tx * T + cx / n / 10).toFixed(1), z: +(d.tz * T + cz / n / 10).toFixed(1), name: b.n || null, street: b.st ? (b.hn ? b.hn + ' ' : '') + b.st : null }); }
  }
  const groups = []; for (const s of found) { const g = groups.find(q => Math.hypot(q.x - s.x, q.z - s.z) < 90); if (g) { g.name = g.name || s.name; g.street = g.street || s.street; g.n++; } else groups.push({ ...s, n: 1 }); }
  for (const g of groups) if (!/port of entry|MPECC|traffic/i.test(g.name || '')) out.push({ region, name: g.name || 'Police station', street: g.street, x: g.x, z: g.z });
}
writeFileSync(join(root, 'police.json'), JSON.stringify({ v: 1, source: 'OpenStreetMap contributors, amenity=police buildings in the shipped tiles', stations: out }, null, 1) + '\n'); console.log(out.length + ' stations', out.map(s => s.region + ': ' + s.name).join('; '));
