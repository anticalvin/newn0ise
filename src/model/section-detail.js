// Deterministic detail builders for both the Model workspace and the headless model kit.
// All geometry is indexed, closed and outward-wound. No Boolean approximations, helper
// geometry or texture stand-ins; a metal grille really has through-openings.
import { ShapeError } from './shapes.js';

const TAU = 2 * Math.PI, MIN = 1e-7;
const fail = (name, message, hint) => { throw new ShapeError(name + '(): ' + message, hint); };
const positive = (name, n, label) => { if (!Number.isFinite(Math.fround(n)) || n <= MIN) fail(name, label + ' must be greater than ' + MIN + '.'); };
const count = (name, n, label, lo, hi) => { if (!Number.isInteger(n) || n < lo || n > hi) fail(name, label + ' must be from ' + lo + ' to ' + hi + '.'); };
const budget = (name, n, maxTris) => { if (n > maxTris) fail(name, 'the requested detail needs ' + n + ' triangles (limit ' + maxTris + ').', 'Lower the cell, sample or step count.'); };
const make = (p, i) => ({ pos: Float64Array.from(p), idx: Uint32Array.from(i), mat: new Uint16Array(i.length / 3) });

// cols × rows are empty cells. X/Y are measured across the complete frame, Z its thickness.
// The front/back skins share vertices with each hole's inside wall and the outside edge.
// No internal faces where bars meet and no coincident overlapping rods.
export function openGrid(w, h, cols, rows, bar, depth, border = 0, maxTris = 400000) {
  const name = 'open_grid';
  positive(name, w, 'width'); positive(name, h, 'height');
  positive(name, bar, 'bar width'); positive(name, depth, 'depth');
  count(name, cols, 'cols', 1, 256); count(name, rows, 'rows', 1, 256);
  const edge = border === 0 ? bar : border;
  positive(name, edge, 'border');
  const holeW = (w - 2 * edge - (cols - 1) * bar) / cols, holeH = (h - 2 * edge - (rows - 1) * bar) / rows;
  if (!(holeW > MIN && holeH > MIN)) fail(name, 'bars and border leave no open cells.', 'Use thinner bars or fewer openings.');
  const axis = (size, n, hole) => {
    const points = [-size / 2, -size / 2 + edge];
    for (let k = 0; k < n; k++) {
      points.push(-size / 2 + edge + k * (hole + bar) + hole);
      if (k < n - 1) points.push(-size / 2 + edge + (k + 1) * (hole + bar));
    }
    points.push(size / 2);
    for (let k = 1; k < points.length; k++) if (!(Math.fround(points[k]) > Math.fround(points[k - 1]))) fail(name, 'a cell or bar is too small for GLB precision at this size.');
    return points;
  };
  const X = axis(w, cols, holeW), Y = axis(h, rows, holeH), nx = X.length - 1, ny = Y.length - 1;
  const expected = 4 * (nx * ny - cols * rows) + 4 * (nx + ny) + 8 * cols * rows;
  budget(name, expected, maxTris);
  const pos = [], idx = [], ids = new Map();
  const vertex = (x, y, z) => {
    const key = (x * Y.length + y) * 2 + z;
    if (!ids.has(key)) { ids.set(key, pos.length / 3); pos.push(X[x], Y[y], (z ? 1 : -1) * depth / 2); }
    return ids.get(key);
  };
  const face = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  const filled = (x, y) => x >= 0 && x < nx && y >= 0 && y < ny && !(x % 2 && y % 2);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    if (!filled(x, y)) continue;
    const ring = [[x,y], [x+1,y], [x+1,y+1], [x,y+1]], front = ring.map(q => vertex(...q, 1)), back = ring.map(q => vertex(...q, 0));
    face(...front); face(back[0], back[3], back[2], back[1]);
    const adjacent = [[x,y-1], [x+1,y], [x,y+1], [x-1,y]];
    for (let j = 0; j < 4; j++) if (!filled(...adjacent[j])) {
      const k = (j + 1) % 4; face(front[j], back[j], back[k], front[k]);
    }
  }
  return make(pos, idx);
}

const angle = p => (Math.atan2(p[1], p[0]) + TAU) % TAU;
const cross2 = (a, b) => a[0] * b[1] - a[1] * b[0];
// A star-shaped polygon has exactly one radial intersection in every direction from
// its centre. The ordered vertex angles then wind around exactly once, and every
// edge advances by less than pi. This guards crossing, folded and off-centre outlines.
function section(st, i) {
  const name = 'loft_sections', label = 'station ' + (i + 1);
  if (!Array.isArray(st) || ![2, 4].includes(st.length) || !Number.isFinite(st[0]) || (st.length === 4 && !st.slice(2).every(Number.isFinite)) || st[1]?.kind !== 'profile') fail(name, label + ' should be [y, profile] or [y, profile, xOffset, zOffset].');
  const raw = st[1].pts;
  if (!Array.isArray(raw) || raw.length < 3 || raw.length > 512 || raw.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite))) fail(name, label + ' needs a 2D profile of 3–512 finite points.');
  const c = raw.reduce((a, p) => [a[0] + p[0] / raw.length, a[1] + p[1] / raw.length], [0, 0]);
  let pts = raw.map(p => [p[0] - c[0], p[1] - c[1]]);
  let a2 = pts.reduce((s, p, k) => s + cross2(p, pts[(k+1) % pts.length]), 0);
  if (a2 < 0) { pts.reverse(); a2 = -a2; }
  if (!Number.isFinite(a2) || a2 <= MIN * MIN || pts.some(p => !(Math.hypot(...p) > MIN))) fail(name, label + ' is flat, collapsed or too small.');
  let total = 0;
  const rays = pts.map(angle);
  for (let k = 0; k < pts.length; k++) {
    const a = pts[k], b = pts[(k+1) % pts.length], gap = (rays[(k+1) % pts.length] - rays[k] + TAU) % TAU;
    if (!(gap > 1e-9 && gap < Math.PI - 1e-9) || Math.hypot(b[0]-a[0], b[1]-a[1]) <= MIN) fail(name, label + ' must be an uncrossed outline visible from its vertex-average centre.', 'Use convex or star-shaped outlines; split deeply concave parts into separate sections.');
    total += gap;
  }
  if (Math.abs(total - TAU) > 1e-6) fail(name, label + ' winds around the centre more than once.', 'Use an uncrossed polygon.');
  const pivot = rays.indexOf(Math.min(...rays)), rotate = list => list.slice(pivot).concat(list.slice(0, pivot));
  return { y: st[0], x: c[0] + (st[2] ?? 0), z: c[1] + (st[3] ?? 0), pts: rotate(pts), rays: rotate(rays) };
}

const distanceAngle = (a, b) => Math.min(Math.abs(a-b), TAU-Math.abs(a-b));
// All corner angles and additional evenly spaced rays. Include the union of angular
// directions, rather than resampling profiles by perimeter (which can erase corners
// or twist a body when the profiles' first vertices differ).
function sampleAngles(sections, samples) {
  const vertices = sections.flatMap(s => s.rays).sort((a,b) => a-b), out = [];
  const eps = 1e-7;
  for (const a of vertices) if (!out.length || distanceAngle(a, out[out.length - 1]) > eps) out.push(a);
  if (out.length > 1 && distanceAngle(out[0], out[out.length - 1]) < eps) out.pop();
  for (let k = 0; k < samples; k++) { const a = k * TAU / samples; if (out.every(b => distanceAngle(a,b) > eps)) out.push(a); }
  out.sort((a,b) => a-b);
  if (out.length > 2048) fail('loft_sections', 'the sections need more than 2,048 common profile rays.', 'Use fewer polygon/spline points or split the model into several parts.');
  return out;
}

function radiusAt(s, a) {
  const r = s.rays, N = r.length;
  let lo = 0, hi = N;
  while (lo < hi) { const m = (lo+hi) >> 1; if (r[m] <= a) lo = m + 1; else hi = m; }
  const va = s.pts[(lo + N - 1) % N], vb = s.pts[lo % N], ray = [Math.cos(a), Math.sin(a)], edge = [vb[0]-va[0], vb[1]-va[1]];
  const t = cross2(va, edge) / cross2(ray, edge);
  if (!(Number.isFinite(t) && t > MIN)) fail('loft_sections', 'a profile ray misses the outline or is collapsed.');
  return t;
}

// Opt-in balanced sampling: measure the average *fractional perimeter* of all
// stations on their common rays. This spaces the initial points by the actual
// curved/flat boundary rather than angular distance, which is especially
// important for long, thin housings. Rays are still shared by every section.
const pointAt = (s,a) => { const r=radiusAt(s,a%TAU); return [r*Math.cos(a), r*Math.sin(a)]; };
const dist2 = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const upperBound = (a,x) => {let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m]<=x)lo=m+1;else hi=m;}return lo;};
function sharedPerimeter(sections) {
  const rays=[...new Set([0,...sections.flatMap(s=>s.rays),TAU])].sort((a,b)=>a-b);
  const weights=sections.map(s=>1/(sections.length*s.pts.reduce((sum,p,i)=>sum+dist2(p,s.pts[(i+1)%s.pts.length]),0)));
  const arc=new Float64Array(rays.length);
  for(let j=0;j<sections.length;j++) {
    const s=sections[j],w=weights[j];let prev=pointAt(s,0);
    for(let k=1;k<rays.length;k++){const p=pointAt(s,rays[k]);arc[k]+=dist2(prev,p)*w;prev=p;}
  }
  for(let k=1;k<arc.length;k++)arc[k]+=arc[k-1];
  const total=arc.at(-1);
  if(!(total>0)||!Number.isFinite(total))fail('loft_sections','balanced perimeter is outside finite precision.');
  const insideArc=(a,k)=>arc[k]+sections.reduce((sum,s,j)=>sum+dist2(pointAt(s,rays[k]),pointAt(s,a))*weights[j],0);
  const atAngle=a=>a===TAU?1:insideArc(a,upperBound(rays,a)-1)/total;
  const atFraction=f=>{
    const goal=f*total,k=upperBound(arc,goal)-1;
    if(k<0)return 0;if(k>=rays.length-1)return TAU;
    let lo=rays[k],hi=rays[k+1];
    // On each vertex-to-vertex angular interval every profile lies on a
    // straight edge, so this cumulative perimeter is monotone in the angle.
    for(let n=0;n<28;n++){const a=(lo+hi)/2;if(insideArc(a,k)<goal)lo=a;else hi=a;}
    return (lo+hi)/2;
  };
  return {atAngle,atFraction};
}
const segmentDistance=(v,a,b)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],q=dx*dx+dy*dy;
  const t=q>0?Math.max(0,Math.min(1,((v[0]-a[0])*dx+(v[1]-a[1])*dy)/q)):0;
  return Math.hypot(v[0]-a[0]-t*dx,v[1]-a[1]-t*dy);
};
// Between consecutive sampled directions the authored station boundary is a
// polygonal chain with the same endpoints as the new chord. Distance to a
// segment is convex: testing all authored corners bounds the whole chain;
// continuity of its projection back onto the chord bounds the reverse error
// as well. This tolerance is about the *authored stations*, not a guarantee
// on the interpolated surface between stations or an unseen CAD reference.
function worstCorner(sections,a,b) {
  let error=0,ray=0;
  for(const s of sections) {
    const A=pointAt(s,a),B=pointAt(s,b);
    for(let k=upperBound(s.rays,a);k<s.rays.length&&s.rays[k]<b;k++) {
      const d=segmentDistance(s.pts[k],A,B);
      if(d>error){error=d;ray=s.rays[k];}
    }
  }
  return {error,ray};
}
function balancedAngles(sections,samples,tolerance,limit) {
  let n=samples;
  const checkLimit=()=>{if(n>limit)fail('loft_sections','balanced sampling exceeds the common-ray or triangle limit.','Raise tolerance, reduce samples/steps or split the model into parts.');};
  checkLimit();
  if(sections.some(s=>![s.x,s.y,s.z].every(v=>Number.isFinite(Math.fround(v)))||s.pts.some(p=>!p.every(v=>Number.isFinite(Math.fround(v))))))fail('loft_sections','balanced sampling is outside finite GLB precision.');
  const arc=sharedPerimeter(sections),seeds=[0,...Array.from({length:samples-1},(_,i)=>arc.atFraction((i+1)/samples)),TAU];
  const out=[0];
  // Keep gaps well below pi even on asymmetric or extremely elongated star
  // sections. Iterative splitting has a strict vertex/triangle budget.
  const maxSpan=Math.PI*.75;
  for(let k=1;k<seeds.length;k++) {
    const pending=[[seeds[k-1],seeds[k]]];
    while(pending.length){
      const [a,b]=pending.pop(),w=worstCorner(sections,a,b);
      const split=b-a>maxSpan?(a+b)/2:(w.error>tolerance?w.ray:null);
      if(split===null){out.push(b);continue;}
      if(!(split>a&&split<b))fail('loft_sections','balanced sampling cannot resolve the requested contour tolerance.');
      n++;checkLimit();pending.push([split,b],[a,split]);
    }
  }
  // Remove a redundant short interval born from a corner close to a seed,
  // but only if the combined interval maintains the stated contour error and
  // reasonable sampling density. Do not silently drop the base sample count.
  const fraction=out.map(arc.atAngle),maxArc=1.6/samples,shortArc=.4/samples;
  for(let k=1;k+1<out.length&&out.length>samples+1;) {
    if(Math.min(fraction[k]-fraction[k-1],fraction[k+1]-fraction[k])<shortArc&&fraction[k+1]-fraction[k-1]<=maxArc&&out[k+1]-out[k-1]<=maxSpan&&worstCorner(sections,out[k-1],out[k+1]).error<=tolerance){out.splice(k,1);fraction.splice(k,1);k=Math.max(1,k-1);}
    else k++;
  }
  out.pop();return out;
}
// PCHIP-like monotone cubic Hermite interpolation. Every coordinate stays in the
// interval's endpoint range, so radii cannot overshoot through zero or cause pinches.
function slopes(ys, values) {
  const h = ys.slice(1).map((y,i) => y-ys[i]), d = h.map((v,i) => (values[i+1]-values[i])/v);
  if (values.length === 2) return [0,0];
  const out = [0];
  for (let i=1;i<d.length;i++) {
    const a=d[i-1], b=d[i], w1=2*h[i]+h[i-1], w2=h[i]+2*h[i-1];
    out.push(a*b<=0 ? 0 : (w1+w2)/(w1/a+w2/b));
  }
  // End tangents are straight along Y so the cap meets a crisp, stable lip,
  // rather than one sector of a sharply sloped end being accidentally blended.
  out.push(0);
  return out;
}
function interp(v, m, ys, i, t, smooth) {
  const a=v[i], b=v[i+1];
  if (!smooth) return a+(b-a)*t;
  const h=ys[i+1]-ys[i], t2=t*t, t3=t*t*t;
  const q=(2*t3-3*t2+1)*a + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*b + (t3-t2)*h*m[i+1];
  return Math.min(Math.max(q,Math.min(a,b)),Math.max(a,b)); // numerical safety
}

export function loftSections(stations, samples=48, steps=6, smooth=true, maxTris=400000, tolerance=0) {
  const name = 'loft_sections';
  if (!Array.isArray(stations) || stations.length<2 || stations.length>32) fail(name, 'give 2–32 ordered stations.');
  count(name,samples,'samples',4,256); count(name,steps,'steps per interval',1,64);
  const sections=stations.map(section), ys=sections.map(s=>s.y);
  for (let i=1;i<ys.length;i++) if (!(ys[i]-ys[i-1] > MIN) || !(Math.fround(ys[i])>Math.fround(ys[i-1]))) fail(name,'stations must have strictly increasing, distinguishable heights.', 'Order the stations by y and do not repeat heights.');
  if(!Number.isFinite(tolerance)||tolerance<0)fail(name,'tolerance must be a finite non-negative distance in model units.');
  const layers=(sections.length-1)*steps+1;
  const angles=tolerance>0?balancedAngles(sections,samples,tolerance,Math.min(2048,Math.floor(maxTris/(2*layers)))):sampleAngles(sections,samples), n=angles.length;
  budget(name, 2*n*layers, maxTris);
  const channels=[sections.map(s=>s.x), sections.map(s=>s.z), ...angles.map(a=>sections.map(s=>radiusAt(s,a)))];
  const derivatives=channels.map(v=>slopes(ys,v)), pos=[], idx=[];
  const pushLayer=(i,t) => {
    const values=channels.map((v,j)=>interp(v,derivatives[j],ys,i,t,smooth)), y=ys[i]+(ys[i+1]-ys[i])*t;
    for (let j=0;j<n;j++) {
      const x=values[0]+Math.cos(angles[j])*values[j+2], z=values[1]+Math.sin(angles[j])*values[j+2];
      if (![x,y,z].every(v=>Number.isFinite(Math.fround(v)))) fail(name,'one of the sampled coordinates is outside finite GLB precision.');
      pos.push(x,y,z);
    }
  };
  for (let i=0;i<sections.length-1;i++) for (let k=0;k<steps;k++) pushLayer(i,k/steps);
  pushLayer(sections.length-2,1);
  const edge=(u,v)=>(pos[u*3]-pos[v*3])**2+(pos[u*3+1]-pos[v*3+1])**2+(pos[u*3+2]-pos[v*3+2])**2;
  for(let k=0;k<layers-1;k++) for(let j=0;j<n;j++) {
    const a=k*n+j,b=k*n+(j+1)%n,c=(k+1)*n+(j+1)%n,d=(k+1)*n+j;
    // In balanced mode use the shorter diagonal of the side quad. The legacy
    // mode retains its exact vertex/index bytes and fan convention.
    if(tolerance>0&&edge(b,d)<edge(a,c))idx.push(a,d,b,b,d,c);else idx.push(a,d,c,a,c,b);
  }
  const cap0=pos.length/3, cap1=cap0+1, last=(layers-1)*n;
  pos.push(sections[0].x,ys[0],sections[0].z,sections.at(-1).x,ys.at(-1),sections.at(-1).z);
  for(let j=0;j<n;j++) {const k=(j+1)%n; idx.push(cap0,j,k,cap1,last+k,last+j);}
  // A valid radial polygon can become degenerate only through tiny edges/large
  // shifts or heights that collapse on f32 export. Refuse rather than emit cracks.
  const f=Float32Array.from(pos);
  for(let k=0;k<idx.length;k+=3) {
    const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3;
    const u=[f[b]-f[a],f[b+1]-f[a+1],f[b+2]-f[a+2]],v=[f[c]-f[a],f[c+1]-f[a+1],f[c+2]-f[a+2]];
    const area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);
    if (!(area>0) || !Number.isFinite(area)) fail(name,'detail collapses at GLB precision.', 'Reduce samples/steps or use local coordinates before moving the finished part.');
  }
  return make(pos,idx);
}
