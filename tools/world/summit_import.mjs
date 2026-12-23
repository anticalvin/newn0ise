// Decode the SUMMIT preview's mapped Platteklip-style trail (OSM ways 23750040, 221908338, 479583040, 221908339; ODbL) into data/world/za/capetown/summit.json.
// Run: node tools/world/summit_import.mjs <summit-preview-src>/data.js
// Output coordinates are Cape Town region-local metres (x east, z south), the same frame as the world tiles. Heights are NOT stored: the game samples the DEM so the trail follows whatever terrain is loaded.
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(process.argv[2], 'utf8');
const route = /const ROUTE="([^"]+)"/.exec(src)[1];
function decode(s) { const a = []; let v = 0, n = 0; for (const c of Buffer.from(s, 'base64')) { v |= (c & 127) << n; if (c & 128) n += 7; else { a.push(v & 1 ? -(v + 1) / 2 : v / 2); n = v = 0; } } return a; }
const ds = decode(route), pts = []; let px = 0, pz = 0, len = 0;
for (let i = 0; i < ds.length; i += 2) { px += ds[i]; pz += ds[i + 1]; const x = px / 10, z = pz / 10; if (i) len += Math.hypot(x - pts.at(-1)[0], z - pts.at(-1)[1]); pts.push([x, z, +len.toFixed(2)]); }
if (pts.length !== 334 || Math.abs(len - 2054.2449) > 1) throw new Error('route validation failed ' + pts.length + ' ' + len);
const out = {
  format: 'n0ise.world.trail', version: 1, region: 'capetown', name: 'Platteklip Gorge route', frame: 'region-local metres, x east, z south',
  source: { osmWays: [23750040, 221908338, 479583040, 221908339], license: 'ODbL 1.0', attribution: '© OpenStreetMap contributors', confidence: 'surveyed polyline (OSM mapped way), 0.1 m quantised; tread, steps and plants are generated proxies' },
  lengthM: +len.toFixed(1),
  // Placed by hand against the DEM (probe script in the PR notes): approximate, NOT surveyed. The summit is the highest DEM sample on the table (1084 m); the real beacon is 1086 m.
  summit: { x: -1020, z: 1930, name: "Maclear's Beacon", confidence: 'inferred from the DEM maximum, within about 30 m' },
  cableway: { lower: { x: -1986, z: 455, y: 355.6, name: 'Lower cableway station', dock: { x: -1984, y: 363.6, z: 486 } }, upper: { x: -1982, z: 1493.5, y: 1068.5, name: 'Upper cableway station', dock: { x: -1982, y: 1067.4, z: 1475 } }, confidence: 'stations at their OpenStreetMap footprints (ways 28198399 and 28198401); deck heights fitted to the terrain, not surveyed' }, pts: pts.map(p => [p[0], p[1]]),
};
// Rebase the original preview's UTM origin into the current street grid.
const {e0,n0} = JSON.parse(readFileSync('data/world/za/manifest.json')).regions.capetown;
for (const p of [out.summit,out.cableway.lower,out.cableway.upper,out.cableway.lower.dock,out.cableway.upper.dock]) {
  p.x += 262000-e0; p.z += n0-6241000;
}
out.pts = out.pts.map(([x,z]) => [+(x+(262000-e0)).toFixed(1),+(z+(n0-6241000)).toFixed(1)]);
writeFileSync('data/world/za/capetown/summit.json', JSON.stringify(out));
console.log(pts.length, 'points', len.toFixed(1), 'm; start', pts[0], 'end', pts.at(-1));
