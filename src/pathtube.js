/* A path from a user's own p5 sketch becomes real geometry in 3D.
   The sketch calls publishPath(points, {name, closed}); Lab turns the points into scene units and a generator recipe (a FORM that sweeps a tube along them).
   The path travels as the recipe's `data`, so the 3D object is an ordinary generated object: moving it, painting it, its material and look all stay when Lab
   publishes a new path, and a path that fails to build leaves the last good tube in place. */
export const MAX_POINTS=4000;
export const PATH_TUBE_CODE=`export const params = [
  { k: "radius", label: "Radius", min: 0.005, max: 0.4, def: 0.04, step: 0.005 },
  { k: "sides", label: "Sides", min: 3, max: 32, def: 12, step: 1 },
  { k: "smooth", label: "Smooth", min: 0, max: 3, def: 1, step: 1 },
  { k: "taper", label: "Taper", min: 0, max: 1, def: 0, step: 0.05 }
];

export default function create({ geometry, params, data }) {
  if (!data || !data.length) throw new Error("No path yet. Call publishPath(points) in your p5 sketch and press Update in Lab.");
  let text = "";
  for (let i = 0; i < data.length; i++) text += String.fromCharCode(data[i]);
  const doc = JSON.parse(text), f = doc.p || [];
  let pts = [];
  for (let i = 0; i + 2 < f.length; i += 3) pts.push([f[i], f[i + 1], f[i + 2]]);
  if (pts.length < 2) throw new Error("The path needs at least 2 points.");
  const closed = !!doc.closed;
  const n = params.smooth | 0;
  if (n > 0) {
    const out = [], N = pts.length, at = i => closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))];
    const segs = closed ? N : N - 1, steps = 1 << n;
    for (let i = 0; i < segs; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        out.push([0, 1, 2].map(k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    if (!closed) out.push(pts[N - 1]);
    pts = out;
  }
  const g = geometry.group("Path tube"), r = params.radius, k = params.taper;
  g.tube({ points: pts, radius: k > 0 ? (t => r * (1 - k * t * 0.9)) : r, radialSegments: params.sides, closed, material: "tube" });
  return g;
}`;
/* sketch points (pixels, y down) to scene units: the canvas centre is the origin, y is up, and the longer canvas side is 2 units, so editing a path never rescales it */
export function pathFromSketch(m){
  const w=+m.w||700,h=+m.h||700,k=2/Math.max(w,h,1),src=Array.isArray(m.pts)?m.pts:[],p=[];
  for(let i=0;i+2<src.length&&p.length<MAX_POINTS*3;i+=3){const x=+src[i],y=+src[i+1],z=+src[i+2];if(!isFinite(x)||!isFinite(y)||!isFinite(z))continue;
    p.push(+((x-w/2)*k).toFixed(4),+(-(y-h/2)*k).toFixed(4),+(z*k).toFixed(4));}
  if(p.length<6)return null;
  return {name:String(m.name||'Path').slice(0,40),closed:!!m.closed,p};
}
export const dataOf=path=>btoa(JSON.stringify({p:path.p,closed:path.closed}));
/* a .n0form document for the 3D page. `id` ties later updates to the same object. */
export function pathDoc(path,id){
  return {n0form:1,id:'me.path-tube',name:path.name||'Path tube',version:'1.0.0',apiVersion:1,author:'me',licence:'CC0-1.0',seed:1,
    params:[{k:'radius',label:'Radius',t:'r',min:.005,max:.4,def:.04,step:.005},{k:'sides',label:'Sides',t:'r',min:3,max:32,def:12,step:1},{k:'smooth',label:'Smooth',t:'r',min:0,max:3,def:1,step:1},{k:'taper',label:'Taper',t:'r',min:0,max:1,def:0,step:.05}],
    code:PATH_TUBE_CODE,data:dataOf(path),labPath:{id,rev:Date.now()}};
}
