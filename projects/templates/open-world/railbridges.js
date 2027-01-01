// Railway bridges. Where they stand, which way they run and how long they are is mapped (2,735 of them); what they are built of is chosen here from length, height and the way's id.
// The line runs level from one end to the other and the country falls away under it. A bridge that crosses a tile edge is planned whole and each tile draws the members whose middle lies in it.
import * as THREE from 'three';
import {carriageWidth,roadIndex} from './roads.js';

const T = 1000, clamp = (v, a, b) => v < a ? a : v > b ? b : v, STEEL = [0x5d6466, 0x7c4c39, 0x47544d], STONE = 0x9b8f7c, CONCRETE = 0xa7a49b;
export const DECK = 4.4, HALF = 2.4, RISE = 6.6;
export const ROAD_HEADROOM=5.2;
const underside=S=>S.kind==='viaduct'?2.25:S.kind==='girder'?1.25:.85;
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const lowerRoad=r=>(!r.bridge||r.bridge==='no')&&(!r.tunnel||r.tunnel==='no')&&!r.mappedTunnel&&r.p?.length>=4;
/* Only a mapped bridge-way can request a rail-over-carriageway profile.
   Both sides use the whole way, not its clipped tile fragments. */
export function railCrossings(S,roads) {
  const out=[];
  for(const r of roads||[]){if(!lowerRoad(r))continue;const width=carriageWidth({...r,oneway:r.one?'yes':r.oneway})/2;
    for(let i=1;i<S.p.length;i++){const [ax,az]=S.p[i-1],dx=S.p[i][0]-ax,dz=S.p[i][1]-az,L=Math.hypot(dx,dz);if(!L)continue;
      for(let j=0;j+3<r.p.length;j+=2){const bx=r.p[j],bz=r.p[j+1],ex=r.p[j+2]-bx,ez=r.p[j+3]-bz,B=Math.hypot(ex,ez),det=dx*ez-dz*ex;
        if(B<.01||Math.abs(det)<L*B*.12)continue;
        const t=((bx-ax)*ez-(bz-az)*ex)/det,u=((bx-ax)*dz-(bz-az)*dx)/det;
        if(t<-.00001||t>1.00001||u<-.00001||u>1.00001)continue;
        const d=S.s[i-1]+clamp(t,0,1)*L,x=ax+dx*t,z=az+dz*t,half=(width+DECK*.5+.6)/(Math.abs(det)/(L*B));
        if(!out.some(v=>v.id===r.id&&Math.abs(v.d-d)<.2))out.push({id:r.id,d,x,z,half});
      }
    }
  }
  return out.sort((a,b)=>a.d-b.d);
}


/* A whole bridge in tile metres: p its line, ya and yb the ground at its ends, low the greatest drop under it. null when the ground hardly dips: then it is track on an embankment. */
export function span(id, p, road, roads=[]) {
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const len = s.at(-1); if (len < 8) return null;
  const S = { id, p, s, len, ya: road(...p[0]), yb: road(...p.at(-1)) }, n = clamp(Math.ceil(len / 12), 4, 60); let drop = 0; for (let i = 1; i < n; i++) { const [x, z] = at(S, len * i / n); drop = Math.max(drop, level(S, len * i / n) - road(x, z)); } 
  // the surveyed heights often show the bridge itself, or a full dam, where the valley should be: a long bridge then climbs a little at each end to stand clear
  if (len >= 120 && drop < 4) { S.crest = Math.min(7, len * .022); S.ramp = Math.min(len * .3, 260); drop += S.crest; } const crossings=railCrossings(S,roads),naturalSpan=drop>1.4;if(!naturalSpan&&!crossings.length)return null;
  S.drop = drop; S.kind = len >= 700 ? 'viaduct' : len >= 34 && drop >= 2.6 && id % 5 ? 'truss' : 'girder'; S.bay = S.kind === 'truss' ? 46 : S.kind === 'viaduct' ? 44 : 17; S.bays = Math.max(1, Math.round(len / S.bay));
  // Terrain is an estimate, often the raised bridge top itself, not the
  // clearance below. Do not let that flatten an explicitly mapped overpass.
  // Ramps meet the existing rail at zero additional height/slope; where the
  // short span cannot fit both a road and a bounded ramp, retain a diagnostic
  // instead of inventing a discontinuous rail jump or moving the road.
  if(crossings.length){const lifts=[],warnings=[];for(const c of crossings){
    const from=c.d-c.half,to=c.d+c.half,need=road(c.x,c.z)+ROAD_HEADROOM+underside(S)+.25;
    const base=Math.min(baseLevel(S,clamp(from,0,len)),baseLevel(S,c.d),baseLevel(S,clamp(to,0,len))),raise=Math.max(0,need-base);
    if(raise<.03)continue;
    if(Math.min(from,len-to)<2){warnings.push({...c,reason:'crossing at bridge endpoint',raise});continue;}
    const limit=Math.min(from,len-to)*.22/1.5,h=Math.min(raise,limit);if(h>0)lifts.push({from,to,h});
    if(h+1e-4<raise)warnings.push({...c,reason:'short ramp, clearance unresolved',raise:raise-h});
  }if(lifts.length)S.clearance=lifts;if(warnings.length)S.clearanceWarnings=warnings;
    // If the previous model would have no physical bridge, a coarse height
    // field cannot justify creating a new solid deck inside traffic. Keep
    // the prior rail ribbon until its approach elevation can be resolved.
    if(!naturalSpan&&warnings.length)return null;
  }
  return S;
}
export function at(S, d) { let i = 1; while (i < S.s.length - 1 && S.s[i] < d) i++; const a = S.p[i - 1], b = S.p[i], L = S.s[i] - S.s[i - 1] || 1, u = (d - S.s[i - 1]) / L, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, dx, dz]; }
const baseLevel=(S,d)=>{const y=S.ya+(S.yb-S.ya)*clamp(d/S.len,0,1);return y+(S.crest||0)*ease(Math.min(d,S.len-d)/(S.ramp||1));};
export const level = (S,d) => {
  let lift=0;for(const c of S.clearance||[]){const k=d<c.from?ease(d/c.from):d>c.to?ease((S.len-d)/(S.len-c.to)):1;lift=Math.max(lift,c.h*k);}
  return baseLevel(S,d)+lift;
};
/* rail height over a point of the bridge's line */
export function levelAt(S, x, z) { let best = 1e9, d = 0; for (let i = 1; i < S.p.length; i++) { const [ax, az] = S.p[i - 1], L = S.s[i] - S.s[i - 1] || 1, dx = (S.p[i][0] - ax) / L, dz = (S.p[i][1] - az) / L, u = clamp((x - ax) * dx + (z - az) * dz, 0, L), q = Math.hypot(x - ax - dx * u, z - az - dz * u); if (q < best) { best = q; d = S.s[i - 1] + u; } } return level(S, d); }

/* Every member as [ax, ay, az, bx, by, bz, width, depth, colour]. ground(x, z) is asked only for piers in this tile. */
export function members(S, ground, blocked = null) {
  const out = [], mine = (x, z) => x >= 0 && z >= 0 && x < T && z < T, P = (d, o, h) => { const [x, z, dx, dz] = at(S, d); return [x - dz * o, level(S, d) + h, z + dx * o]; }, add = (a, b, w, h, c) => { if (mine((a[0] + b[0]) / 2, (a[2] + b[2]) / 2)) out.push([...a, ...b, w, h, c]); }, steel = STEEL[S.id % 3], n = S.bays, B = S.len / n;
  const pier = (d,w,l,top,c) => {
    const [x,z]=at(S,d);if(!mine(x,z))return;
    const candidate=q=>{const [x,z,dx,dz]=at(S,q);if(!mine(x,z))return null;const y=level(S,q)+top,g=ground(x,z)-1.2;if(y-g<=.6||blocked?.(x,z,Math.hypot(w,l)/2+.15,g,y))return null;return [x,g,z,x+dx*.02,y,z+dz*.02,w,l,c,dx,dz];};
    // Do not invent piers in portions of a bridge resting on terrain.
    if(level(S,d)+top-(ground(x,z)-1.2)<=.6)return;
    let m=candidate(d);
    // A pier belongs to the tile of its original station. Only search this
    // same tile, less than half a bay either way: no duplicate supports at
    // seams and no reordering neighbouring piers. Valid supports are exact.
    // If every nearby foundation is itself roadway, retain the spanning
    // deck and other supports; never leave a solid column in a traffic lane.
    if(!m&&blocked)for(let shift=1;shift<=B*.44&&!m;shift++)for(const sign of [-1,1]){const q=d+sign*shift;if(q>=0&&q<=S.len&&(m=candidate(q)))break;}
    if(m)out.push(m);
  };
  if (S.kind === 'truss') {
    const M = 6, m = B / M; for (let q = 0; q < n; q++) { const at0 = q * B; for (const o of [-HALF, HALF]) { const b = j => P(at0 + j * m, o, -.45), t = j => P(at0 + j * m, o, RISE); for (let j = 0; j < M; j++) { add(b(j), b(j + 1), .3, .62, steel); if (j > 0 && j < M - 1) add(t(j), t(j + 1), .32, .38, steel); } add(b(0), t(1), .32, .38, steel); add(b(M), t(M - 1), .32, .38, steel); for (let j = 1; j < M; j++) add(b(j), t(j), .2, .24, steel); for (const [x, y] of [[1, 2], [2, 3], [4, 3], [5, 4]]) add(t(x), b(y), .13, .2, steel); }
      for (let j = 0; j <= M; j++) { add(P(at0 + j * m, -HALF, -.5), P(at0 + j * m, HALF, -.5), .26, .5, steel); if (j && j < M) add(P(at0 + j * m, -HALF, RISE), P(at0 + j * m, HALF, RISE), .2, .26, steel); if (j > 0 && j < M - 1) for (const e of [-1, 1]) add(P(at0 + j * m, -HALF * e, RISE), P(at0 + (j + 1) * m, HALF * e, RISE), .09, .12, steel); }
      for (const j of [1, M - 1]) add(P(at0 + j * m, -HALF, RISE - .9), P(at0 + j * m, HALF, RISE - .9), .12, .16, steel); }
    for (let q = 0; q <= n; q++) pier(q * B, 5.8, 1.7, -.85, STONE);
  } else {
    const via = S.kind === 'viaduct', c = via ? CONCRETE : steel, k = Math.max(1, Math.round(B / 9)) * n, m = S.len / k; for (let j = 0; j < k; j++) { if (via) add(P(j * m, 0, -1.25), P((j + 1) * m, 0, -1.25), 2.7, 2, c); else for (const o of [-1, 1]) add(P(j * m, o, -.7), P((j + 1) * m, o, -.7), .22, 1.1, c);
      for (const o of [-1, 1]) { add(P(j * m, o * (DECK / 2 - .06), 1.05), P((j + 1) * m, o * (DECK / 2 - .06), 1.05), .05, .06, 0x8d9396); for (const u of [0, .5]) add(P((j + u) * m, o * (DECK / 2 - .06), 0), P((j + u) * m, o * (DECK / 2 - .06), 1.05), .05, .05, 0x8d9396); } }
    for (let q = 0; q <= n; q++) pier(q * B, via ? 3.6 : 3.4, via ? 1.8 : 1.1, via ? -2.2 : -1.2, via ? CONCRETE : STONE);
  } return out;
}
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .1 }); mat.userData.shared = true;
export function bridges(d, H, decks) {
  const seen=new Set(),list=[];let ix=null;for(const r of d.rails||[])if(r.span&&!seen.has(r.span.id)){seen.add(r.span.id);ix ||= roadIndex(d,H);list.push(...members(r.span,H,(x,z,r,lo,hi)=>ix.between(x,z,r,lo-ROAD_HEADROOM,hi+.65)));surface(r.span,decks);}if(!list.length)return null;
  const pos = [], nor = [], col = [], idx = [], c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), w = new THREE.Vector3();
  for (const [ax, ay, az, bx, by, bz, W, D, hex, hx, hz] of list) { a.set(ax, ay, az); b.set(bx, by, bz); w.subVectors(b, a).normalize(); if (hx !== undefined) { v.set(hx, 0, hz); u.crossVectors(v, w).normalize(); } else { u.set(0, 1, 0); if (Math.abs(w.y) > .95) { u.set(d.rails[0].p[2] - d.rails[0].p[0], 0, d.rails[0].p[3] - d.rails[0].p[1]); } u.cross(w).normalize(); v.crossVectors(w, u).normalize(); }
    c.setHex(hex); for (const [q, r, s, e, f] of [[u, v, w, W, D], [v, u, w, D, W]]) for (const g of [1, -1]) { const k = pos.length / 3; for (const [end, o] of [[a, -1], [a, 1], [b, 1], [b, -1]]) { pos.push(end.x + q.x * g * e / 2 + r.x * o * f / 2, end.y + q.y * g * e / 2 + r.y * o * f / 2, end.z + q.z * g * e / 2 + r.z * o * f / 2); nor.push(q.x * g, q.y * g, q.z * g); col.push(c.r, c.g, c.b); } const A = _t.crossVectors(_a.copy(r), s).dot(q) * g > 0; idx.push(...(A ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.kind = 'rail-bridge'; return m;
}
const _t = new THREE.Vector3(), _a = new THREE.Vector3();
/* the walkway you stand on and the sides you cannot step through */
export function surface(S, decks) {
  if (!decks) return; const n = Math.max(1, Math.ceil(S.len / 8)), L = [], ys = [], a = { p: [], i: [] }; for (let k = 0; k <= n; k++) { const d = S.len * k / n, [x, z, dx, dz] = at(S, d), y = level(S, d) + .2; L.push([x, z]); ys.push(y); a.p.push(x - dz * DECK / 2, y, z + dx * DECK / 2, x + dz * DECK / 2, y, z - dx * DECK / 2); if (k) a.i.push(k * 2 - 2, k * 2, k * 2 - 1, k * 2 - 1, k * 2, k * 2 + 1); }
  decks.add(a, 0, { id: 'rail' + S.id }); for (const o of [-1, 1]) decks.wall(L, ys, o * (DECK / 2 - .1));
}
