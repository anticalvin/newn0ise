import {roadGeometry,roadEdge} from './driving-road.js';
// SurfaceMask: the authoritative "what is the ground here" answer for CORE's entity worlds (local terrain, city preset, imported districts).
// One source: the same entity records and the same generator dimensions that draw roads, pavements, slabs and buildings. Vegetation (JS and Rust
// grass, random palm scatter), and any later consumer (audio, traction, navigation) ask this instead of guessing from height and slope.
// Layered: a footprint only covers GROUND if its underside is near the terrain, so an elevated road or bridge does not erase the grass beneath it
// while its pillars (buildings) do. Pure module, no three.js, so it runs in node tests and in the page.

/** Semantic classes. `veg`: vegetation may grow. `friction`: dry tyre/foot grip. `nav`: walkable by default. */
export const SURFACES = {
  asphalt:  { veg: false, friction: 0.9,  nav: true,  sound: 'hard' },
  paving:   { veg: false, friction: 0.8,  nav: true,  sound: 'hard' },
  concrete: { veg: false, friction: 0.85, nav: true,  sound: 'hard' },
  building: { veg: false, friction: 0.8,  nav: false, sound: 'hard' },
  grass:    { veg: true,  friction: 0.6,  nav: true,  sound: 'soft' },
  soil:     { veg: false, friction: 0.65, nav: true,  sound: 'soft' },
};
// the terrain's painted urban classes (surf.js), so ground that has no entity of its own (courtyards, pavement between lots, car parks) is still classed correctly.
// Only the classes below are SOFT ground: park, lawn and landscaped beds. Everything else a city paints is hard.
const SURF_CLASS = { 1: 'asphalt', 2: 'paving', 3: 'paving', 4: 'concrete', 5: 'paving', 6: 'asphalt', 7: 'concrete', 8: 'paving', 9: 'paving', 10: 'grass', 11: 'grass', 12: 'grass', 13: 'soil', 14: 'concrete' };
const MAT_CLASS = { asphalt: 'asphalt', paving: 'paving', curb: 'paving', concrete: 'concrete', paint: 'asphalt' };

const CELL = 16;
/** Edge margin so a blade never pokes out from under a kerb or a wall. */
const MARGIN = 0.5;

// Roads may be grouped or scaled. Compose the same YXZ transform as Entities.apply,
 // without Three or a live scene, so the semantic mask also follows editor transforms.
const local=([x,y,z],t={})=>{const [sx,sy,sz]=t.scale||[1,1,1], [rx,ry,rz]=t.rotation||[0,0,0],p=t.position||[0,0,0];x*=sx;y*=sy;z*=sz;let c=Math.cos(rz),s=Math.sin(rz);[x,y]=[x*c-y*s,x*s+y*c];c=Math.cos(rx);s=Math.sin(rx);[y,z]=[y*c-z*s,y*s+z*c];c=Math.cos(ry);s=Math.sin(ry);[x,z]=[x*c+z*s,-x*s+z*c];return [x+p[0],y+p[1],z+p[2]];};
function roadWorldPoint(rec,point,index){let p=point,q=rec,n=0;const seen=new Set();while(q&&n++<24&&!seen.has(q.id)){seen.add(q.id);p=local(p,q.transform);q=index.get(q.parent);}return p;}
function footprintsOf(rec, out,index) {
  const T = rec.transform || {}, P = T.position || [0, 0, 0], yaw = (T.rotation || [0, 0, 0])[1] || 0, p = rec.parameters || {}, y0 = P[1];
  if (rec.visible === false) return;
  const add = (lx, lz, hw, hd, cls, base = y0) => {   // local centre offset, half sizes, rotated by yaw about Y
    const c = Math.cos(yaw), s = Math.sin(yaw);
    out.push({ cx: P[0] + lx * c + lz * s, cz: P[2] - lx * s + lz * c, c, s, hw: hw + MARGIN, hd: hd + MARGIN, cls, y: base, id: rec.id });
  };
  switch (rec.prefab) {
    case 'drive.road': {
      let path;try{path=roadGeometry(p);}catch{return;}
      const world=(q,u)=>roadWorldPoint(rec,roadEdge(q,u,0),index);
      for(let i=0;i<path.steps;i++){const a=path.samples[i],b=path.samples[i+1],points=[world(a,-path.half),world(b,-path.half),world(b,path.half),world(a,path.half)],poly=points.map(q=>[q[0],q[2]]),base=points.reduce((n,q)=>n+q[1]/4,0),X=poly.map(q=>q[0]),Z=poly.map(q=>q[1]),loX=Math.min(...X),hiX=Math.max(...X),loZ=Math.min(...Z),hiZ=Math.max(...Z);out.push({cx:(loX+hiX)/2,cz:(loZ+hiZ)/2,c:1,s:0,hw:(hiX-loX)/2+.02,hd:(hiZ-loZ)/2+.02,poly,cls:'asphalt',y:base,id:rec.id,driveRoad:true});}
      break;
    }
    case 'district.road': {
      const L = +p.length || 100, w = +p.width || 8.4, side = p.pavement === false ? 0 : 2.2;
      add(0, 0, L / 2, w / 2 + side, 'asphalt');
      break;
    }
    case 'district.junction': { const z = (+p.size || 12) / 2; add(0, 0, z, z, 'asphalt'); break; }
    case 'district.slab': { const s = p.size || [10, .15, 10]; add(0, 0, s[0] / 2, s[2] / 2, MAT_CLASS[p.mat] || 'concrete'); break; }
    case 'district.promenade': add(0, 0, (+p.length || 100) / 2, (+p.width || 4) / 2 + 0.2, 'paving'); break;
    case 'district.building': case 'district.tower': case 'district.room': {
      const s = p.size || [20, 10, 14]; add(0, 0, s[0] / 2 + 0.5, s[2] / 2 + 0.5, 'building'); break;   // 0.5 m apron: no grass hugging the wall
    }
    case 'district.cluster': {
      let a = []; try { a = JSON.parse(p.boxes || '[]'); } catch (e) { /* invalid clusters are rejected at validation */ }
      for (const b of a) if (b[3] * b[5] > 0.5 && b[1] < 1.5) add(b[0], b[2], b[3] / 2, b[5] / 2, MAT_CLASS[b[6]] || 'building');
      break;
    }
    default:
  }
}

const inPoly=(f,x,z)=>{if(!f.poly)return true;let sign=0;for(let i=0;i<f.poly.length;i++){const a=f.poly[i],b=f.poly[(i+1)%f.poly.length],d=(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);if(Math.abs(d)<1e-6)continue;if(sign&&Math.sign(d)!==sign)return false;sign=Math.sign(d);}return true;};
export class SurfaceMask {
  /** @param {Iterable<object>} records entity records ({prefab, transform, parameters}) */
  constructor(records = [], terrain = null) {
    this.items = []; this.grid = new Map(); this.terrain = terrain;
    const list=[...records],index=new Map(list.map(r=>[r.id,r]));for (const r of list) footprintsOf(r,this.items,index);
    this.items.forEach((f, i) => {
      const ext = Math.abs(f.c * f.hw) + Math.abs(f.s * f.hd), exz = Math.abs(f.s * f.hw) + Math.abs(f.c * f.hd);   // world AABB of the rotated rectangle
      for (let gx = Math.floor((f.cx - ext) / CELL); gx <= Math.floor((f.cx + ext) / CELL); gx++)
        for (let gz = Math.floor((f.cz - exz) / CELL); gz <= Math.floor((f.cz + exz) / CELL); gz++) {
          const k = gx * 73856093 ^ gz * 19349663; let l = this.grid.get(k); if (!l) this.grid.set(k, l = []); l.push(i);
        }
    });
  }
  get size() { return this.items.length; }
  /** Semantic class of the ground at (x, z) with terrain height gy. Layers: a footprint counts only when its base is within 1.5 m of the ground. */
  classify(x, z, gy = 0) {
    const l = this.grid.get(Math.floor(x / CELL) * 73856093 ^ Math.floor(z / CELL) * 19349663), T = this.terrain, base = T && T.hasSurf ? SURF_CLASS[T.surfAt(x, z)] || 'grass' : 'grass';   // painted urban ground is the floor under every footprint
    if (!l) return base;
    let hit = null;
    for (const i of l) {
      const f = this.items[i]; if (f.y - gy > 1.5 || gy - f.y > 6) continue;   // elevated deck above the ground, or a footprint far below it
      const dx = x - f.cx, dz = z - f.cz, lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c;
      if (Math.abs(lx) <= f.hw && Math.abs(lz) <= f.hd && inPoly(f,x,z)) { if (f.cls === 'building') return 'building'; hit = hit || f.cls; }
    }
    return hit || base;
  }
  driveRoadAt(x,z,gy=0){const l=this.grid.get(Math.floor(x/CELL)*73856093^Math.floor(z/CELL)*19349663);return !!l&&l.some(i=>{const f=this.items[i];return f.driveRoad&&Math.abs(f.y-gy)<=.35&&Math.abs(x-f.cx)<=f.hw&&Math.abs(z-f.cz)<=f.hd&&inPoly(f,x,z);});}
  /** May vegetation grow here? */
  vegetationOk(x, z, gy = 0) { return SURFACES[this.classify(x, z, gy)].veg; }
}
