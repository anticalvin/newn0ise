// Pure functions extracted verbatim from 649d6f0 main. No runtime modifications.
const h1 = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const SPARED = /church|cathedral|chapel|mosque|temple|synagogue|shrine|monastery|school|kindergarten|college|university|hospital|clinic|museum|memorial|monument|embassy|police|fire_station|government|courthouse|townhall|greenhouse|roof|carport|shed|hut|stadium|grandstand/;
const PLAIN = /industrial|warehouse|retail|commercial|parking|garage|service|supermarket|construction|train_station|transportation/;
/* walls worth painting in a tile: [x, y, z, yaw, width, height, cell]. `open(x, z)` is true where nothing is built; alleys and blank commercial sides get most of it. */
function walls(tile, H, open, spared = () => false, max = 560) {
  const out = []; for (const b of tile.buildings) {
    if (b.h < 2.8 || b.mh || SPARED.test(b.k || '') || spared(b.id)) continue; const p = b.p, n = p.length / 2, plain = PLAIN.test(b.k || ''), id = b.id % 1000003; let A = 0, made = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; A += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } const s = A > 0 ? 1 : -1; if (Math.abs(A) / 200 < 45) continue;
    for (let i = 0; i < n && made < 5; i++) {
      const j = (i + 1) % n, ax = p[i * 2] / 10, az = p[i * 2 + 1] / 10, dx = p[j * 2] / 10 - ax, dz = p[j * 2 + 1] / 10 - az, L = Math.hypot(dx, dz); if (L < 3.4) continue; const nx = s * dz / L, nz = -s * dx / L, mx = ax + dx / 2, mz = az + dz / 2; if (mx < 2 || mz < 2 || mx > 998 || mz > 998 || !open(mx + nx * .7, mz + nz * .7)) continue;
      const alley = !open(mx + nx * 5.5, mz + nz * 5.5) || !open(mx + nx * 3.2, mz + nz * 3.2), want = alley ? .92 : plain ? .72 : b.h > 9 ? .3 : .13; if (h1(id, i, 211) > want) continue;
      const k = Math.min(alley || plain ? 4 : 2, Math.floor(L / 4.5) || 1); for (let q = 0; q < k; q++) {
        const r = t => h1(id, i * 7 + q, t), kind = r(223), c = kind < .62 ? Math.floor(r(227) * 15) : kind < .9 ? 15 + Math.floor(r(227) * 11) : 26 + Math.floor(r(227) * 6), w = Math.min(L / k - .3, c < 15 ? 1.3 + r(229) * 1.5 : c < 26 ? 2.4 + r(229) * 1.4 : 4.2 + r(229) * 1.6); if (w < 1.1) continue; const h = w / 2, u = (q + .5) / k + (r(233) - .5) * Math.max(0, L / k - w - .3) / L, x = ax + dx * u, z = az + dz * u, e = w / 2 / L;
        const g = [-1, 0, 1].map(t => H(ax + dx * (u + e * t) + nx * .3, az + dz * (u + e * t) + nz * .3)), top = Math.max(...g); if (top - Math.min(...g) > .5 || !open(x + nx * .7, z + nz * .7)) continue; const y = top + (c < 15 ? .5 + r(239) * .8 : .12 + r(239) * .25); if (y + h > top + b.h - .3) continue; out.push([x + nx * .045, y, z + nz * .045, Math.atan2(nx, nz), w, h, c]); made++;
      }
    }
    if (out.length >= max) break;
  } return out;
}


// Single synthetic 80m x 8m rectangle, constant ground, all exterior open.
// Orient p CCW as the source expects; select the two long faces by yaw and z.
const out=[];
for(let id=1;id<=1000;id++){
 const tile={buildings:[{id,k:'warehouse',h:7,p:[1000,1000,1800,1000,1800,1080,1000,1080]}]};
 const marks=walls(tile,()=>0,()=>true);
 for(const z of [100,108]) {
  const face=marks.filter(m=>Math.abs(m[2]-z)<.1);
  out.push({id,z,count:face.length,coverage:face.reduce((s,m)=>s+m[4],0)/80,y:[...new Set(face.map(m=>Math.round(m[1]*10)/10))]});
 }
}
const sums=out.reduce((s,x)=>[s[0]+x.count,s[1]+x.coverage,s[2]+(x.count===0)], [0,0,0]);
console.log(JSON.stringify({seedCount:1000,longFaces:out.length,maxCount:Math.max(...out.map(x=>x.count)),meanCount:sums[0]/out.length,averageHorizontalCoverage:sums[1]/out.length,emptyFraction:sums[2]/out.length,example:out.find(x=>x.count===4)},null,2));
