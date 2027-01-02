import { paintShelfLabel, loadShelfAtlas } from './package-art.js';
// Places at street level: mapped restaurants, cafés, shops, banks and fuel stations with game display labels
// gets a readable storefront when its tile is near: a lit name sign and an awning on the facade of the building it sits in (the edge that faces the street),
// café tables outside cafés and restaurants, fuel forecourts beside the road. Display names are original fictional identities; signage is text-only pending individually authored artwork.
// Geometry is small and per tile; textures are disposed with the tile.
import { shopGlass } from './shopdepth.js';
import { isGrocery } from './grocerplan.js';
import { shopHours } from './shop-hours.js';
import { FRONTAGE_CLOCK } from './mixed-use-frontage.js';
import { GROUND } from './ground.js';
import { ShopShutters } from './shop-shutters.js';
import { treats } from './hospitals.js';
import { drawStation } from './forecourt.js';
import { kit } from './stalls.js';
import { CLASSES, roadIndex, laneInfo } from './roads.js';
import * as THREE from 'three';
import { hosts } from './bank.js';
import { isBankKind, bankName, bankStyle } from './invented.js';
import { chained, cashConfusersName, cashDisplayAllowed } from './cash-confusers-brand.js';
import { displayBusinessName } from './business-names.js';
import { fictionalBrandStyle } from './fictional-brand-style.js';
import { drawFinancialIdentitySign } from './financial-sign-style.js';
import { retailIdentityStyle, drawRetailIdentity } from './retail-identity-art.js';
import { wave2RetailIdentityStyle, drawWave2RetailIdentity } from './retail-identity-wave2.js';
import { wave3RetailIdentityStyle, drawWave3RetailIdentity } from './retail-identity-wave3.js';

const h2 = (x, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const STYLE = {
  'amenity:restaurant': { bg: '#2a1b14', fg: '#f3d9a4', awn: 0x7c2a22, tables: 3 }, 'amenity:cafe': { bg: '#efe6d4', fg: '#3a2a1e', awn: 0x2f5a4a, tables: 2 },
  'amenity:fast_food': { bg: '#c6362b', fg: '#ffe9a8', awn: 0xd2a32a, tables: 1 }, 'amenity:bar': { bg: '#121417', fg: '#e8b04a', awn: 0x1d2a3a, tables: 2 },
  'amenity:pub': { bg: '#16231a', fg: '#e8d08a', awn: 0x1f3d2a, tables: 2 }, 'amenity:bank': { bg: '#163a6a', fg: '#ffffff', awn: null },
  'amenity:pharmacy': { bg: '#1f7a3a', fg: '#ffffff', awn: 0x1f7a3a }, 'shop:supermarket': { bg: '#b21f24', fg: '#ffffff', awn: 0xb21f24 },
  'shop:convenience': { bg: '#1d4f91', fg: '#ffffff', awn: 0x1d4f91 }, 'shop:bakery': { bg: '#f1e2c4', fg: '#6a3a1a', awn: 0x9a5a2a, tables: 1 },
  'shop:second_hand': { bg: '#22314a', fg: '#f2b53a', awn: 0xd9a033 },
  'shop:alcohol': { bg: '#3a1424', fg: '#f0c9d4', awn: 0x3a1424 },
};
const generic = k => ({ bg: k.startsWith('shop:') ? '#26282c' : '#30343a', fg: '#f2f2ee', awn: k.startsWith('shop:') ? 0x3d4a5c : null });

function drawSign(g, x, y, text, st, W = 256, Hh = 48) {
  if (st.financialArt && drawFinancialIdentitySign(g, x, y, text, st, W, Hh)) return;
  if (st.retailArt && (drawRetailIdentity(g, x, y, text, W, Hh) || drawWave2RetailIdentity(g, x, y, text, W, Hh) || drawWave3RetailIdentity(g, x, y, text, W, Hh))) return;
  g.fillStyle = st.bg; g.fillRect(x, y, W, Hh); g.strokeStyle = st.fg; g.globalAlpha = 0.35; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, W - 6, Hh - 6); g.globalAlpha = 1;
  let fs = 30; g.font = `700 ${fs}px Helvetica, Arial, sans-serif`; while (g.measureText(text).width > W - 18 && fs > 11) { fs -= 2; g.font = `700 ${fs}px Helvetica, Arial, sans-serif`; }
  g.fillStyle = st.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + W / 2, y + Hh / 2 + 1);
}
function signTexture(text, st, W = 256, Hh = 48) { const c = document.createElement('canvas'); c.width = W; c.height = Hh; drawSign(c.getContext('2d'), 0, 0, text, st, W, Hh); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
let _table = null;
function tableGeo() { if (_table) return _table; const parts = [[0, 0.72, 0, 0.8, 0.05, 0.8], [0, 0.36, 0, 0.07, 0.72, 0.07], [0.75, 0.45, 0, 0.42, 0.05, 0.42], [-0.75, 0.45, 0, 0.42, 0.05, 0.42]], P = [], I = [];
  for (const [x, y, z, sx, sy, sz] of parts) { const b = new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), o = P.length / 3; P.push(...b.attributes.position.array); for (const i of b.index.array) I.push(i + o); }
  _table = new THREE.BufferGeometry(); _table.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); _table.setIndex(I); _table.computeVertexNormals(); return _table; }

/* Ground-access roads for a real walk-in frontage, never controlled-access
   carriageways, ramps, tunnels or elevated decks. Index in 40m cells. */
export function frontageRoads(data) {
  const cells = new Map(), C = 40;
  for (const r of data.roads || []) {
    if (!CLASSES[r.c] || /^(motorway|trunk_link|primary_link|secondary_link|tertiary_link|track|cycleway)/.test(r.c) || r.motorroad==='yes' || r.foot==='no' || (r.c==='trunk' && laneInfo(r).sidewalk!=='mapped') ||
        r.deck || (r.bridge && r.bridge !== 'no') || (r.tunnel && r.tunnel !== 'no') || Number(r.layer) > 0) continue;
    for (let i=0;i+3<r.p.length;i+=2) {
      const ax=r.p[i]/10, az=r.p[i+1]/10, bx=r.p[i+2]/10, bz=r.p[i+3]/10, dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz;
      if(!L2)continue; const q={ax,az,dx,dz,L2};
      for(let x=Math.floor((Math.min(ax,bx)-45)/C);x<=Math.floor((Math.max(ax,bx)+45)/C);x++)
        for(let z=Math.floor((Math.min(az,bz)-45)/C);z<=Math.floor((Math.max(az,bz)+45)/C);z++){
          const k=x+','+z;(cells.get(k)||cells.set(k,[]).get(k)).push(q);
        }
    }
  }
  return (x,z,nx,nz) => {
    let b=null, best=45;
    for(const q of cells.get(Math.floor(x/C)+','+Math.floor(z/C))||[]){
      const t=Math.max(0,Math.min(1,((x-q.ax)*q.dx+(z-q.az)*q.dz)/q.L2)), X=q.ax+q.dx*t,Z=q.az+q.dz*t,d=Math.hypot(X-x,Z-z);
      if(d>=best || (X-x)*nx+(Z-z)*nz<d*.15)continue;
      b={x:X,z:Z,d};best=d;
    }
    return b;
  };
}

/* where a shop goes: a wall that faces the street, near its point on the map, with `want` metres of it still free. taken: edge -> [[from, to]] in metres, so two shops never share a piece of wall */
const HOLY = /^(church|cathedral|chapel|mosque|temple|synagogue)$/;   // no shopfronts on these
export function shopWall(data, cent, x, z, maxD, free, roadNear, want, taken, access = frontageRoads(data), clear = null, holy = false) {
  const C = [];
  for (let bi = 0; bi < data.buildings.length; bi++) {
    const parent=data.buildings[bi], [cx, cz] = cent[bi]; if (!parent.parts?.length && (Math.abs(cx - x) > 90 || Math.abs(cz - z) > 90)) continue; if (!holy && HOLY.test(parent.k)) continue;
    // Building renderer emits parts instead of the parent outline. Ground floor
    // tenants must attach to a visible ground-level part, not a phantom outline.
    const actual=parent.parts?.length ? parent.parts : [parent];
    for(let pi=0;pi<actual.length;pi++){
      const b=actual[pi],p=b.p||[],n=p.length/2;if(n<3 || (b.mh||0)>.45 || b.h<3.9 || b.post)continue;
      let turn=0;for(let i=0;i<n;i++){const j=(i+1)%n;turn+=p[i*2]*p[j*2+1]-p[j*2]*p[i*2+1];}
      if(Math.abs(turn)<800)continue;
      const sg=turn>0?1:-1;
      for(let i=0;i<n;i++){
        const j=(i+1)%n,ax=p[i*2]/10,az=p[i*2+1]/10,ex=p[j*2]/10-ax,ez=p[j*2+1]/10-az,L=Math.hypot(ex,ez);
        if(L<3.5)continue;
        const s=Math.max(0,Math.min(L,((x-ax)*ex+(z-az)*ez)/L)),d=Math.hypot(x-ax-ex*s/L,z-az-ez*s/L);
        if(d<=maxD)C.push({key:bi+':'+pi+':'+i,ax,az,ux:ex/L,uz:ez/L,nx:sg*ez/L,nz:-sg*ex/L,L,s,d,building:b,owner:parent});
      }
    }
  }
  C.sort((a,b)=>a.d-b.d);let best=null,bs=1e9;
  for(const c of C.slice(0,28)){
    if(c.d>bs)break;
    const w=Math.min(want,c.L-.5),hw=w/2,T=taken.get(c.key)||[],fits=m=>m>=hw+.2&&m<=c.L-hw-.2&&T.every(([a,b])=>m+hw<a-.15||m-hw>b+.15);
    if(w<2.6)continue;
    let at=null;const s0=Math.max(hw+.2,Math.min(c.L-hw-.2,c.s));
    for(let k=0;k<40&&at===null;k++)for(const e of k?[1,-1]:[1])if(fits(s0+e*k*.6)){at=s0+e*k*.6;break;}
    if(at===null)continue;
    const px=c.ax+c.ux*at,pz=c.az+c.uz*at;
    if(!access(px,pz,c.nx,c.nz))continue;
    // Test the entire door, wall panel and projecting awning footprint. Use
    // the real grade so a high flyover alone is not treated as the street.
    const samples=[-.8,0,.8].flatMap(u=>[.35,1.4,2.5].map(v=>[px+c.ux*hw*u+c.nx*v,pz+c.uz*hw*u+c.nz*v]));
    if(clear && !samples.every(([a,b])=>clear(a,b)))continue;
    if(free && !samples.every(([a,b])=>free(a,b)))continue;
    const r=access(px,pz,c.nx,c.nz),road=r.d;
    const score=c.d+Math.abs(at-s0)*.5+road*.9;
    if(score<bs){bs=score;best={...c,at,w,px,pz};}
  }
  if(best)taken.set(best.key,[...(taken.get(best.key)||[]),[best.at-best.w/2,best.at+best.w/2]]);
  return best;
}

/* A supermarket deep inside a shopping centre has no wall on a street. It still gets its front and its door: on the nearest outside wall that has room, looking over the parking if need be */
export function anyWall(data, cent, x, z, free, roadNear, want, taken, clear) { const yard = () => ({ d: 9 }); return shopWall(data, cent, x, z, 60, free, roadNear, want, taken, yard, clear) || shopWall(data, cent, x, z, 170, free, roadNear, want, taken, yard, null) || shopWall(data, cent, x, z, 170, null, roadNear, 3.4, taken, yard, null); }

/* many painted boxes in one mesh, written straight into arrays: a busy street has thousands of them */
const _bx = new THREE.BoxGeometry(1, 1, 1), _bc = new THREE.Color();
function boxes() { const P = [], N = [], C = [], I = [], bp = _bx.attributes.position.array, bn = _bx.attributes.normal.array, bi = _bx.index.array;
  return { add(x, y, z, sx, sy, sz, yaw, col) { const c = Math.cos(yaw), s = Math.sin(yaw), o = P.length / 3; _bc.set(col); for (let i = 0; i < 24; i++) { const a = bp[i * 3] * sx, b = bp[i * 3 + 2] * sz, u = bn[i * 3], v = bn[i * 3 + 2]; P.push(x + c * a + s * b, y + bp[i * 3 + 1] * sy, z - s * a + c * b); N.push(c * u + s * v, bn[i * 3 + 1], c * v - s * u); C.push(_bc.r, _bc.g, _bc.b); } for (const i of bi) I.push(o + i); },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; } }; }

/* what you see through the glass, by trade: eight painted rooms in one shared texture */
const ROOM = k => /cafe|bakery|ice_cream/.test(k) ? 0 : /restaurant|fast_food/.test(k) ? 1 : /bar|pub|nightclub|alcohol/.test(k) ? 2 : /supermarket|convenience|chemist|pharmacy|kiosk|general/.test(k) ? 3 : /clothes|shoes|fashion|boutique|leather|tailor/.test(k) ? 4 : /hairdresser|beauty|massage/.test(k) ? 5 : /bank|post|clinic|dentist|doctors|police|library|estate|travel|office/.test(k) ? 6 : 7;
let _rooms = null;
function rooms() {
  if (_rooms) return _rooms; const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d');
  const paintRooms = (art = null) => { let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pick = l => l[Math.floor(r() * l.length)];
  const tone = [['#c9a577', '#6b4a30'], ['#a9603c', '#4a2519'], ['#4a3226', '#17110f'], ['#e6e8e2', '#9aa19c'], ['#e9dfd0', '#a39584'], ['#dfd3d6', '#8d7d84'], ['#d7dde2', '#7f8a94'], ['#d8cbb2', '#80705a']];
  for (let k = 0; k < 8; k++) { const X = (k % 4) * 512, Y = Math.floor(k / 4) * 256, f = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(X + x, Y + y, w, h); }; const G = g.createLinearGradient(0, Y, 0, Y + 256); G.addColorStop(0, tone[k][0]); G.addColorStop(1, tone[k][1]); g.fillStyle = G; g.fillRect(X, Y, 512, 256); f('rgba(0,0,0,.28)', 0, 196, 512, 60); for (let i = 0; i < 6; i++) { f('#fff6dc', 34 + i * 82, 14, 44, 5); g.fillStyle = 'rgba(255,238,200,.13)'; g.beginPath(); g.moveTo(X + 34 + i * 82, Y + 19); g.lineTo(X + 78 + i * 82, Y + 19); g.lineTo(X + 108 + i * 82, Y + 200); g.lineTo(X + 4 + i * 82, Y + 200); g.fill(); }
    const shelf = (y0, rows, cols, dy) => { for (let q = 0; q < rows; q++) { for (let x = 14; x < 496;) { const w = 6 + r() * 11, h = dy * (.45 + r() * .4); f(pick(cols), x, y0 + (q + 1) * dy - h, w, h); if (art && k === 3) paintShelfLabel(g, art, k, q, x, X + x, Y + y0 + (q + 1) * dy - h, w, h); x += w + 1 + (r() > .9 ? 9 : 0); } f('rgba(40,28,20,.8)', 8, y0 + (q + 1) * dy, 496, 4); } };
    if (k < 2) { f('#3a2a20', 0, 150, 512, 60); f('#d9c6a3', 0, 146, 512, 6); for (let i = 0; i < 5; i++) { f('#1f2a26', 40 + i * 92, 46, 74, 50); for (let j = 0; j < 4; j++) f('rgba(255,255,255,.55)', 48 + i * 92, 54 + j * 10, 30 + r() * 26, 3); } for (let i = 0; i < 16; i++) f(pick(['#e8d8b4', '#b5672e', '#f3efe6', '#8b3a2a']), 20 + i * 30, 132, 18, 14); }
    else if (k === 2) { shelf(40, 3, ['#5d8f4e', '#b7782d', '#d9b45a', '#7a2e2a', '#c9d3cf', '#2f4f5f'], 34); f('#2a1a12', 0, 160, 512, 50); f('#8a5a34', 0, 156, 512, 6); for (let i = 0; i < 7; i++) f('#120c0a', 30 + i * 70, 182, 22, 66); }
    else if (k === 3) shelf(34, 5, ['#c8342c', '#2c64a8', '#e8b52e', '#3e8f4a', '#f2f2ee', '#e0762c', '#6a4a8a'], 38);
    else if (k === 4) for (let q = 0; q < 2; q++) { f('#555', 14, 46 + q * 92, 484, 3); for (let i = 0; i < 24; i++) f(pick(['#24303f', '#a13f36', '#e6dfcf', '#5f7a63', '#c79a4a', '#2b2b2e', '#8aa3b8']), 18 + i * 20, 49 + q * 92, 16, 56 + r() * 22); }
    else if (k === 5) for (let i = 0; i < 5; i++) { f('#f7f4ef', 26 + i * 98, 44, 62, 92); f('#a9bcc6', 31 + i * 98, 49, 52, 82); f('#2b2529', 40 + i * 98, 160, 34, 40); f('#8f8790', 54 + i * 98, 200, 6, 36); }
    else if (k === 6) { f('#e9edf0', 0, 140, 512, 64); f('#355a80', 0, 136, 512, 6); for (let i = 0; i < 4; i++) { f('#2a3946', 40 + i * 122, 56, 66, 42); f('#c9d6df', 44 + i * 122, 60, 58, 34); } }
    else { shelf(44, 3, ['#b98b52', '#3f5a6b', '#e4d9c3', '#a4513a', '#6d7f56'], 46); for (let i = 0; i < 5; i++) f(pick(['#7f5a3a', '#e0d4ba', '#4b6170']), 30 + i * 96, 196, 58, 40); }
    if (r() > .2) { const px = 90 + r() * 300; f('#1c1a1c', px, 108, 24, 74); g.fillStyle = '#6a4632'; g.beginPath(); g.arc(X + px + 12, Y + 97, 10, 0, 7); g.fill(); } }
  }; paintRooms(); // Old exact seeded fallback before image load.
  _rooms = new THREE.CanvasTexture(c); _rooms.colorSpace = THREE.SRGBColorSpace; _rooms.anisotropy = 4;
  loadShelfAtlas(art => { paintRooms(art); _rooms.needsUpdate = true; }); // Same cached texture identity, one repaint.
  return _rooms;
}

/* Display-only original forecourt colors, derived from the same fictional identity as its sign.
   Unknown styles are neutral; the former real-brand color list is not used. */
export const liveryOf = name => {
  const st = fictionalBrandStyle(displayBusinessName('amenity:fuel', name));
  return st ? [st.band, st.words] : [0x34413b, 0xece7d9];
};
const ATTENDANT = ['Blessing', 'Themba', 'Precious', 'Jabu', 'Nosipho', 'Elias', 'Goodness', 'Petrus'];
const PRIORITY = k => /fuel/.test(k) ? 0 : /restaurant|cafe|fast_food|bar|pub|supermarket|convenience/.test(k) ? 1 : /bank|pharmacy|bakery|ice_cream|alcohol/.test(k) ? 2 : 3;
const MAX_SIGNS = 320, AW = 256, AH = 48, COLS = 4;   // one sign atlas per tile, as tall as the tile has names

export class Places {
  constructor() {
    this.box = new THREE.BoxGeometry(1, 1, 1); this.stats = { signs: 0, fuel: 0 };
    this.mats = { post: new THREE.MeshStandardMaterial({ color: 0xd8d8d4, roughness: 0.5, metalness: 0.4 }), canopy: new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.6 }),
      pump: new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.5, metalness: 0.3 }), table: new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.8 }), slab: new THREE.MeshStandardMaterial({ color: 0x55565a, roughness: 0.95 }),
      awning: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }) };
  }
  /* storefronts for one tile: one atlas texture, one merged sign mesh, one merged awning mesh, instanced tables; fuel forecourts as a few boxes.
     H(x,z) tile-local ground. roadNear(x,z) -> {x,z,yaw} nearest drivable road in tile-local metres, or null. */
  build(...a) { const g = this.open(...a); let r; do r = g.next(); while (!r.done); return r.value; }
  /* the same a few shops at a time, for the loader */
  *open(t, H, roadNear, free = null, pavement = null, hour = 12, visit = null) {
    t.doors = []; t.seats = []; t.pumps = []; const g = new THREE.Group(); g.name = 'places'; const disp = []; g.userData.disp = disp;g.userData.signIds=new Set(); let n = 0;
    const add = (geo, mat, x, y, z, sx, sy, sz, yaw = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.y = yaw; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    const data = t.data, access=frontageRoads(data), ix=roadIndex(data,H), clear=(x,z)=>!ix.coverSame(x,z,.28,null,0,H(x,z)), cent = data._cent || (data._cent = data.buildings.map(b => { let cx = 0, cz = 0; const p = b.p; for (let i = 0; i < p.length; i += 2) { cx += p[i]; cz += p[i + 1]; } return [cx / (p.length / 2) / 10, cz / (p.length / 2) / 10]; }));
    yield; this.fuel(g, t, H, disp); n += t.pumps.length; yield;
    const named = (data.pois || []).map(p => isBankKind(p.k) ? { ...p, n: bankName(p.n) } : cashDisplayAllowed(p.k) && chained(p.n) ? { ...p, k: 'shop:second_hand', n: cashConfusersName(p.n) } : { ...p, n: displayBusinessName(p.k, p.n) });
    const pois = named.filter(p => p.k === 'amenity:fuel' || (p.n && (p.k.startsWith('shop:') || /^amenity:(restaurant|cafe|fast_food|bar|pub|bank|pharmacy|ice_cream|nightclub|cinema|theatre|library|post_office|taxi|bus_station|clinic|dentist|doctors|gym|car_wash|community_centre|police|hospital|school|kindergarten|university|college|fire_station|townhall|courthouse|place_of_worship)$/.test(p.k) || /^(tourism:(hotel|guest_house|hostel|motel|museum)|craft:(winery|brewery))$/.test(p.k)))).sort((a, b) => PRIORITY(a.k) - PRIORITY(b.k));
    const atlas = document.createElement('canvas'); atlas.width = AW * COLS; atlas.height = AH * Math.max(1, Math.ceil(Math.min(MAX_SIGNS, pois.length) / COLS)); const taken = new Map(), fr = boxes(), wp = [], wu = [], wi = [], wl = [], ws = [], wa = []; const ctx = atlas.getContext('2d',{willReadFrequently:true});
    const sp = [], su = [], si = [], schedule=[],inks=[],ap = [], ac = [], ai = [], tables = [], shutters = []; let slot = 0;
    const quad = (P, U, I, c, ux, uz, nx, nz, hw, y0, y1, uv) => { const b = P.length / 3; P.push(c[0] - ux * hw + nx * 0.02, y0, c[1] - uz * hw + nz * 0.02, c[0] + ux * hw + nx * 0.02, y0, c[1] + uz * hw + nz * 0.02, c[0] + ux * hw + nx * 0.02, y1, c[1] + uz * hw + nz * 0.02, c[0] - ux * hw + nx * 0.02, y1, c[1] - uz * hw + nz * 0.02); if (U) U.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    /* cash machines first, on a bit of wall of their own by the bank, the pumps or the supermarket; with no wall, on the pavement (bank.js) */
    t.atms = []; for (const poi of named) { if (!hosts(poi) || t.atms.length > 11) continue; const x = poi.x / 10, z = poi.z / 10, i = Math.floor(h2(poi.id, 71) * 4); if (t.atms.some(a => Math.hypot(a.x - t.ox - x, a.z - t.oz - z) < 45)) continue; const n = isBankKind(poi.k) ? bankName(poi.n) : poi.n || (poi.k === 'amenity:fuel' ? 'the petrol station' : poi.k === 'amenity:bank' ? 'the bank' : 'the shop'), f = shopWall(data, cent, x, z, 40, free, roadNear, 2.6, taken, access, clear);
      if (f) { t.atms.push({ id: poi.id, k: poi.k, n, wall: true, m: 'wall~' + i, x: t.ox + f.px + f.nx * .03, y: H(f.px + f.nx * .9, f.pz + f.nz * .9) + .02, z: t.oz + f.pz + f.nz * .03, yaw: Math.atan2(f.nx, f.nz) }); continue; }
      if (!pavement) continue; let got = null; for (let r = 4; r < 46 && !got; r += 3) for (let k = 0; k < 14 && !got; k++) { const a = k / 14 * 6.283 + r, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, q = roadNear(X, Z); if (!q) continue; const L = Math.hypot(q.x - X, q.z - Z) || 1, nx = (q.x - X) / L, nz = (q.z - Z) / L; if ([[0, 0], [.6, 0], [-.6, 0], [0, 1], [0, -.45]].every(([u, v]) => { const A = X + nz * u + nx * v, B = Z - nx * u + nz * v; return pavement(A, B) && (!free || free(A, B)); }) && !t.doors.some(d => Math.hypot(d.x - t.ox - X, d.z - t.oz - Z) < 2.4)) got = { x: X, z: Z, yaw: Math.atan2(nx, nz) }; }
      if (got) t.atms.push({ id: poi.id, k: poi.k, n, wall: false, m: 'free~' + i, x: t.ox + got.x, y: H(got.x, got.z) + .14, z: t.oz + got.z, yaw: got.yaw }); }
    this.stats.atms = (this.stats.atms || 0) + t.atms.length; yield;
    let turn = 0; for (const poi of pois) {
      if (++turn % 3 === 0) yield; const k = poi.k, x = poi.x / 10, z = poi.z / 10;
      if (k === 'amenity:fuel') { n++; continue; }
      if (slot >= MAX_SIGNS) continue;
      if (/^shop:/.test(k) && t.stations?.some(s => s.shop && Math.hypot(s.shop.x - x, s.shop.z - z) < Math.max(s.shop.hx, s.shop.hz) + 3)) continue;   // the station's own shop carries its name board
      const f = shopWall(data, cent, x, z, 34, free, roadNear, Math.min(9, 4.2 + poi.n.length * 0.2), taken, access, clear, k === 'amenity:place_of_worship') || isGrocery(k, poi.sourceName || poi.n) && anyWall(data, cent, x, z, free, roadNear, Math.min(9, 5 + poi.n.length * .2), taken, clear); if (!f) continue;
      const hours=shopHours(poi), door={ id: poi.id, k, n: poi.n, real: poi.sourceName || poi.n, hours, x: t.ox + f.px + f.nx * 1.4, z: t.oz + f.pz + f.nz * 1.4, yaw: Math.atan2(f.nx, f.nz), w: k === 'amenity:place_of_worship' || treats(poi) ? 0 : f.w }; t.doors.push(door); if (k === 'amenity:place_of_worship' || treats(poi)) { n++; continue; }   // a door you can be sent to, not a shopfront
      const fallback = isBankKind(k) ? bankStyle(poi.n) : STYLE[k] || generic(k), brand = fictionalBrandStyle(poi.n), art = retailIdentityStyle(poi.n,k) || wave2RetailIdentityStyle(poi.n,k) || wave3RetailIdentityStyle(poi.n,k), st = brand || art ? { ...fallback, ...brand, ...art, awn: fallback.awn == null ? null : art?.awn ?? brand?.awn ?? fallback.awn } : fallback, w = f.w, H1 = e => H(f.px + f.nx * 1.2 + f.ux * e * w / 2, f.pz + f.nz * 1.2 + f.uz * e * w / 2), y0 = Math.max(H1(-1), H1(0), H1(1)), low = y0 - Math.min(H1(-1), H1(0), H1(1)) + .25;
      if(hours&&door.w)shutters.push({id:door.id,k,n:door.n,hours,x:f.px,y:y0,z:f.pz,yaw:door.yaw,w});
      // sign: its own cell of the atlas, a quad on the facade facing out (u runs left to right as seen from the street)
      const col = slot % COLS, row = Math.floor(slot / COLS), px = col * AW, py = row * AH; slot++;
      drawSign(ctx, px, py, poi.n, st);g.userData.signIds.add(poi.id);const signStart=sp.length/3,neon=/^amenity:(restaurant|cafe|fast_food|bar|pub|nightclub|ice_cream)$/.test(k),lit=neon?.82:/^(shop:|amenity:(bank|pharmacy))/.test(k)?.31:0,corner=ctx.getImageData?.(px,py,1,1)?.data,bg=new THREE.Color(st.bg||0x30343a);if(corner)bg.setRGB(corner[0]/255,corner[1]/255,corner[2]/255,THREE.SRGBColorSpace);
      const ux = f.nz, uz = -f.nx, sw = Math.min(w * .94, 4.2), H0 = sw * AH / AW, A = atlas.height;
      quad(sp, su, si, [f.px + f.nx * 0.3, f.pz + f.nz * 0.3], ux, uz, f.nx, f.nz, sw / 2, y0 + 3.42 - H0 / 2, y0 + 3.42 + H0 / 2, [px / atlas.width, 1 - (py + AH) / A, (px + AW) / atlas.width, 1 - py / A]);
      { // the front itself, standing a hand's width off the wall: base, pillars, fascia, a door to one side, and glass with a room behind it
        const yaw = Math.atan2(f.nx, f.nz), c = Math.cos(yaw), s = Math.sin(yaw), side = h2(poi.id, 3) > .5 ? 1 : -1, big = w > 3.6, dw = 1.05, dx = big ? side * (w / 2 - .32 - dw / 2) : 0, paint = st.retailArt ? st.trim : [0x1f2226, 0x2c3f38, 0x4a2c26, 0xe4dfd2, 0x26344a, 0x6b5136][Math.floor(h2(poi.id, 9) * 6)], put = (lx, y, lz, sx, sy, sz, col) => fr.add(f.px + c * lx + s * lz, y0 + y, f.pz - s * lx + c * lz, sx, sy, sz, yaw, col), band = new THREE.Color(st.bg).getHex();
        put(0, 3.42, .13, w, .84, .3, band); put(0, 3.87, .16, w + .1, .07, .4, paint); for (const e of [-1, 1]) put(e * (w / 2 - .1), 1.5 - low / 2, .12, .2, 3 + low, .28, paint); const l = big ? (side > 0 ? -w / 2 + .2 : dx + dw / 2) : 0, r = big ? (side > 0 ? dx - dw / 2 : w / 2 - .2) : 0, m = (l + r) / 2, gw = r - l;
        if (big) { put(m, .25 - low / 2, .13, gw, .5 + low, .26, paint); put(dx - side * (dw / 2 + .04), 1.5, .13, .08, 3, .26, paint); const bars = Math.max(1, Math.round(gw / 1.7)); for (let i = 1; i < bars; i++) put(l + gw * i / bars, 1.75, .13, .06, 2.5, .1, paint); put(m, 2.42, .13, gw, .05, .1, paint); }
        put(dx, 2.3, .13, dw, .08, .16, paint); put(dx, .1, .13, dw, .24, .12, paint); for (const e of [-1, 1]) put(dx + e * (dw / 2 - .04), 1.15, .13, .08, 2.3, .14, paint); put(dx - side * .3, 1.12, .23, .04, .5, .05, 0xc9ccd0); put(dx, .03 - low / 2, .5, dw + .3, low, .7, 0x8d8c88);
        const R = ROOM(k), cu = (R % 4) / 4, cv = 1 - (Math.floor(R / 4) + 1) / 2, win = (lx, ww, lo, hi, u0) => quad(wp, wu, wi, [f.px + c * lx + s * .06, f.pz - s * lx + c * .06], ux, uz, f.nx, f.nz, ww / 2, y0 + lo, y0 + hi, [cu + u0 * .25, cv + .02, cu + Math.min(1, u0 + ww / 9) * .25, cv + .48], (wl.push(lx - ww / 2 + w / 2, lo, lx + ww / 2 + w / 2, lo, lx + ww / 2 + w / 2, hi, lx - ww / 2 + w / 2, hi), [0, 1, 2, 3].forEach(() => { ws.push(w, cu, cv, h2(poi.id, 21)); wa.push(ux, uz); }))); if (big) win(m, gw, .5, 3.02, h2(poi.id, 4) * .2); win(dx, dw - .1, .2, 2.26, .7);
        if (h2(poi.id, 6) > .45) { const e = -side * (w / 2 - .25), bx = f.px + c * e, bz = f.pz - s * e, b = [px / atlas.width, 1 - (py + AH) / A, (px + AW) / atlas.width, 1 - py / A]; put(e, 4.42, .95, .07, .42, 1.56, band); put(e, 4.7, .5, .04, .04, 1, 0x25282c); for (const q of [-1, 1]) quad(sp, su, si, [bx + f.nx * .95 + ux * q * .025, bz + f.nz * .95 + uz * q * .025], -f.nx * q, -f.nz * q, ux * q, uz * q, .74, y0 + 4.28, y0 + 4.56, b); } }
      if (st.awn && h2(poi.id, 8) > .4) { const c = new THREE.Color(st.awn), b = ap.length / 3, hw = w / 2 + 0.3, X = f.px, Z = f.pz, out = 1.25; // sloped awning: wall edge high, street edge low, plus a front valance
        ap.push(X - ux * hw, y0 + 3.02, Z - uz * hw, X + ux * hw, y0 + 3.0, Z + uz * hw, X + ux * hw + f.nx * out, y0 + 2.72, Z + uz * hw + f.nz * out, X - ux * hw + f.nx * out, y0 + 2.72, Z - uz * hw + f.nz * out,
          X - ux * hw + f.nx * out, y0 + 2.46, Z - uz * hw + f.nz * out, X + ux * hw + f.nx * out, y0 + 2.46, Z + uz * hw + f.nz * out);
        for (let q = 0; q < 6; q++) ac.push(c.r * (q > 3 ? 0.8 : 1), c.g * (q > 3 ? 0.8 : 1), c.b * (q > 3 ? 0.8 : 1)); ai.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 3, b + 2, b + 5, b + 3, b + 5, b + 4); }
      for (let i = 0; i < (st.tables || 0); i++) { const ox = (i - ((st.tables || 0) - 1) / 2) * 2.2, tx = f.px + f.nx * 2.7 + ux * ox, tz = f.pz + f.nz * 2.7 + uz * ox; if(pavement && [-.96,0,.96].every(a=>[-.4,.4].every(b=>pavement(tx+ux*a+f.nx*b,tz+uz*a+f.nz*b))))
          { tables.push([tx,H(tx,tz)+.13,tz,Math.atan2(-uz,ux)]); for (const q of [-1, 1]) t.seats.push([t.ox + tx + ux * .75 * q, t.oz + tz + uz * .75 * q, Math.atan2(-ux * q, -uz * q), t.seats.length]); } }
      const window=hours||{from:8,to:19};for(let j=signStart;j<sp.length/3;j++){schedule.push(window.from,window.to);inks.push(bg.r,bg.g,bg.b,lit);}n++;
    } this.stats.signs += slot; yield;
    if (si.length) { const tex = new THREE.CanvasTexture(atlas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2));geo.setAttribute('aSchedule',new THREE.Float32BufferAttribute(schedule,2));geo.setAttribute('aInk',new THREE.Float32BufferAttribute(inks,4));geo.setIndex(si); geo.computeVertexNormals();
      const m=new THREE.MeshStandardMaterial({map:tex,roughness:.6,side:THREE.DoubleSide});m.customProgramCacheKey=()=> 'mz-place-sign-night-2';m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,{uFrontHour:FRONTAGE_CLOCK,uFrontNight:GROUND.uNight});sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aSchedule;attribute vec4 aInk;flat varying vec2 vSchedule;flat varying vec4 vInk;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSchedule=aSchedule;vInk=aInk;');sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uFrontHour,uFrontNight;flat varying vec2 vSchedule;flat varying vec4 vInk;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat open=vSchedule.x<vSchedule.y?step(vSchedule.x,uFrontHour)*(1.-step(vSchedule.y,uFrontHour)):max(step(vSchedule.x,uFrontHour),1.-step(vSchedule.y,uFrontHour));vec3 mark=abs(diffuseColor.rgb-vInk.rgb);float mask=smoothstep(.035,.23,max(mark.r,max(mark.g,mark.b)))*smoothstep(.015,.25,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));totalEmissiveRadiance+=diffuseColor.rgb*mask*vInk.a*open*smoothstep(.25,.85,uFrontNight);');};const mesh=new THREE.Mesh(geo,m);mesh.name='signs';g.add(mesh);disp.push(tex,m,geo); }
    if (wi.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(wu, 2)); geo.setAttribute('place', new THREE.Float32BufferAttribute(wl, 2)); geo.setAttribute('shop', new THREE.Float32BufferAttribute(ws, 4)); geo.setAttribute('along', new THREE.Float32BufferAttribute(wa, 2)); geo.setIndex(wi); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, this.mats.room ||= shopGlass(rooms())); m.name = 'shop-windows'; m.receiveShadow = true; g.add(m); disp.push(geo); const fg = fr.done(), fm = new THREE.Mesh(fg, this.mats.awning); fm.name = 'shopfronts'; fm.castShadow = fm.receiveShadow = true; g.add(fm); disp.push(fg); }
    if (ai.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(ap, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(ac, 3)); geo.setIndex(ai); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, this.mats.awning); m.castShadow = true; m.material.side = THREE.DoubleSide; g.add(m); disp.push(geo); }
    if (tables.length) { const geo = tableGeo(), im = new THREE.InstancedMesh(geo, this.mats.table, tables.length), M = new THREE.Matrix4(); tables.forEach(([x,y,z,yaw],i)=>im.setMatrixAt(i,M.makeRotationY(yaw).setPosition(x,y,z))); im.castShadow = true; g.add(im); disp.push(im); }
    const roller=new ShopShutters(shutters,hour,visit);g.userData.shutters=roller;if(roller.n){g.add(roller.group);disp.push(roller);}
    g.userData.count = n; return n ? g : null;
  }
  awnMat(col) { // kept for callers outside build
    this._awn = this._awn || new Map(); let m = this._awn.get(col); if (!m) { m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 }); this._awn.set(col, m); } return m; }
  /* petrol stations were worked out with the tile (stations.js); here they are drawn */
  fuel(g, t, H, disp) {
    const mats = { awning: this.mats.awning, box: this.box, plane: this.plane ||= new THREE.PlaneGeometry(1, 1), lit: this.lit ||= new THREE.MeshBasicMaterial({ color: 0xfffbf0 }) }, hex = v => '#' + v.toString(16).padStart(6, '0');
    for (const s of t.stations || []) { const name = displayBusinessName('amenity:fuel', s.name) || 'the petrol station', brand = fictionalBrandStyle(name), col = liveryOf(name), r = drawStation({ ...s, name }, H, { col, ox: t.ox, oz: t.oz, mats, disp, attendant: ATTENDANT[Math.floor(h2(s.id, 5) * ATTENDANT.length)], sign: (n, c, w, h) => signTexture(n, { ...brand, bg: hex(c[0]), fg: hex(c[1]) }, w, h) }); g.add(r.group); t.pumps.push(r.pump); this.stats.fuel++; }
  }
  drop(g) { if (!g) return; g.removeFromParent(); for (const d of g.userData.disp || []) d.dispose(); this.stats.signs = Math.max(0, this.stats.signs - (g.userData.count || 0)); }
}
