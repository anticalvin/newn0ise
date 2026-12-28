// Native 2D artwork and decorative relief on model surfaces. Pure meshes, no DOM,
// no image files/network, and no separate state in the editor. A .pipe script is
// the editable source for both the Model workspace and headless export.
import * as G from './geom.js';
import { ShapeError } from './shapes.js';
import { svgSolid } from './solids.js';
import { svgPoints } from './inserts.js';
import { buildBVH, rayFirst } from './bvh.js';
import { refineLong } from './lib.js';

const error = (name, msg, hint) => { throw new ShapeError(name + '(): ' + msg, hint); };
const finite = v => typeof v === 'number' && Number.isFinite(v);
const SVG_HINT = 'Use closed absolute M/L/H/V/C/Q paths. Convert arcs, shorthand curves and open strokes to outlines first.';
const vectorPath = (d, label, charge) => {
  // Reuse the established filled-path triangulator, whose curve sampling is
  // deterministic, but validate its supported syntax instead of silently
  // simplifying unsupported SVG commands or accepting incomplete paths.
  const bad = msg => error('svg_panel', label + ': ' + msg, SVG_HINT);
  if (typeof d !== 'string' || !d || d.length > 60000) bad('give at most 60,000 path characters.');
  const token = /[A-Za-z]|[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/g;
  const ts=[]; let end=0;
  for(const m of d.matchAll(token)) {
    if (/[^\s,]/.test(d.slice(end,m.index))) bad('unexpected path character.');
    const v=/^[A-Za-z]$/.test(m[0])?m[0]:Number(m[0]);
    if (typeof v==='number'&&!finite(v)) bad('coordinates must be finite.');
    ts.push(v);end=m.index+m[0].length;
  }
  if (/[^\s,]/.test(d.slice(end))) bad('unexpected path character.');
  const sizes={M:2,L:2,H:1,V:1,C:6,Q:4};
  let i=0,open=false,points=0,subpaths=0;
  while(i<ts.length) {
    const cmd=ts[i++];
    if (cmd==='Z'||cmd==='z') {
      if(!open)bad('Z must close an open outline.');
      open=false;continue;
    }
    const arity=sizes[cmd];
    if (!arity) bad('unsupported command ' + cmd + '.');
    if (cmd==='M') { if(open)bad('close each subpath with Z before the next M.'); open=true; subpaths++; }
    if(!open)bad('a subpath must begin with M.');
    let n=0;while(i<ts.length&&typeof ts[i]==='number'){i++;n++;}
    if(!n||n%arity!==0)bad('wrong number of coordinates after '+cmd+'.');
    points+=n/arity*(cmd==='C'||cmd==='Q'?12:1);
    if(points>4000||subpaths>80)bad('too many points or outlines; split this artwork into smaller layers.');
  }
  if(open||!subpaths)bad('every outlined subpath must end in Z.');
  // Canonical formatting also normalizes explicit + signs and decimal forms to
  // the underlying reader's known numeric syntax (same numeric coordinates).
  const normalized=ts.map(x=>x==='z'?'Z':String(x)).join(' ');
  const loops=normalized.split(/(?=M)/).filter(s=>s.trim()).map(s=>svgPoints(s,null));
  if(loops.some(l=>!l||l.length<3))bad('an outline has fewer than three points.');
  const coords=loops.flat(), mn=[Infinity,Infinity],mx=[-Infinity,-Infinity];
  for (const [x,y] of coords) {if(!finite(x)||!finite(y))bad('an outline has invalid coordinates.');mn[0]=Math.min(mn[0],x);mn[1]=Math.min(mn[1],y);mx[0]=Math.max(mx[0],x);mx[1]=Math.max(mx[1],y);}
  charge(coords.length);
  validateLoops(loops,mn,mx,bad);
  return {d:normalized,mn,mx,points};
};

// Filled outlines may nest to create holes, but may not overlap or touch.
// Normalize the coordinates before testing segments to keep tolerance relative
// to the artwork scale, rather than the arbitrary source viewbox units.
function validateLoops(loops,mn,mx,bad) {
  const span=Math.max(mx[0]-mn[0],mx[1]-mn[1]);
  if(!(span>0)||!finite(span))bad('outline has no finite area.');
  const eps=1e-10, edges=[], orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const within=(x,a,b)=>x>=Math.min(a,b)-eps&&x<=Math.max(a,b)+eps;
  loops.forEach((loop,k)=>{
    const L=loop.map(p=>[(p[0]-mn[0])/span,(p[1]-mn[1])/span]);let area=0;
    for(let i=0;i<L.length;i++) {
      const a=L[i],b=L[(i+1)%L.length],c=L[(i+2)%L.length];
      area+=a[0]*b[1]-b[0]*a[1];
      if(Math.abs(orient(a,b,c))<=eps&&(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])< -eps)bad('outline doubles back on an edge.');
      edges.push({a,b,k,i,last:L.length-1});
    }
    if(Math.abs(area)<=eps)bad('outline has no enclosed area.');
  });
  const on=(a,b,c)=>Math.abs(orient(a,b,c))<=eps&&within(c[0],a[0],b[0])&&within(c[1],a[1],b[1]);
  for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){
    const e=edges[i],f=edges[j];
    if(e.k===f.k&&(f.i-e.i===1||f.i-e.i===e.last))continue;
    const {a,b}=e,c=f.a,d=f.b;
    if(Math.max(a[0],b[0])+eps<Math.min(c[0],d[0])||Math.max(c[0],d[0])+eps<Math.min(a[0],b[0])||
      Math.max(a[1],b[1])+eps<Math.min(c[1],d[1])||Math.max(c[1],d[1])+eps<Math.min(a[1],b[1]))continue;
    const abC=orient(a,b,c),abD=orient(a,b,d),cdA=orient(c,d,a),cdB=orient(c,d,b);
    if((abC*abD<0&&cdA*cdB<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b))bad('filled outlines cross or touch.');
  }
}

// All closed path layers use a common viewBox. Their physical size and
// placement therefore survive exporting multiple colors from a design tool.
// Each has one material index, with an optional explicit Z rise at model scale.
export function svgPanel(view, layers, width, depth, materialFor, maxTris=400000) {
  const name='svg_panel', fail=(msg,hint)=>error(name,msg,hint);
  if(!Array.isArray(view)||view.length!==4||!view.every(finite)||!(view[2]>0&&view[3]>0))fail('viewbox must be [minX,minY,width,height] with positive width and height.');
  if(!(finite(width)&&width>1e-7&&finite(depth)&&depth>1e-7&&Number.isFinite(Math.fround(width))&&Number.isFinite(Math.fround(depth))))fail('width and depth must be finite positive sizes.');
  if(!Array.isArray(layers)||!layers.length||layers.length>64)fail('give 1–64 layers: [closedPath, material] or [closedPath, material, rise].');
  const scale=width/view[2], height=view[3]*scale;
  if(!(height>1e-7&&Number.isFinite(Math.fround(height))))fail('the resulting panel height is outside model precision.');
  let pointWork=0,pairWork=0;
  const charge=n=>{pointWork+=n;pairWork+=n*n;if(pointWork>Math.min(30000,maxTris/4)||pairWork>24000000)fail('vector detail exceeds the bounded outline work budget.','Split the artwork or simplify curves.');};
  const prepared=layers.map((l,i)=>{
    const label='layer '+(i+1);
    if(!Array.isArray(l)||![2,3].includes(l.length)||l.length===3&&!finite(l[2]))fail(label+' must be [closedPath, material] or [closedPath, material, rise].');
    const path=vectorPath(l[0],label,charge), tolerance=Math.max(view[2],view[3])*1e-9;
    for(let k=0;k<2;k++)if(path.mn[k]<view[k]-tolerance||path.mx[k]>view[k]+view[k+2]+tolerance)fail(label+' falls outside the viewbox.','Move that artwork inside its canvas or enlarge the viewbox.');
    const size=Math.max(path.mx[0]-path.mn[0],path.mx[1]-path.mn[1])*scale;
    if(!(size>1e-7))fail(label+' is too small after scaling.');
    const rise=l[2]??0;
    if(!Number.isFinite(Math.fround(rise+depth))||Math.fround(rise)===Math.fround(rise+depth))fail(label+' depth collapses at GLB precision.');
    return {path,size,rise,index:materialFor(l[1],i),label};
  });
  if(prepared.reduce((s,l)=>s+l.path.points*4,0)>Math.min(maxTris,240000))fail('the vector detail exceeds the triangle work budget.','Split the panel, simplify path outlines, or use a lower detail design.');
  const meshes=[];let tris=0;
  for(const p of prepared) {
    let m;try {m=svgSolid(p.path.d,p.size,depth);} catch(e) {fail(p.label+': '+e.message,e.hint);}
    const a=G.analyze(m);
    if(!a.watertight||a.inverted)fail(p.label+' is not a closed solid.','Check that outlines do not cross or touch; keep holes inside their outer paths.');
    const xc=(p.path.mn[0]+p.path.mx[0])/2, yc=(p.path.mn[1]+p.path.mx[1])/2;
    m=G.transformMesh(m,G.matTranslate((xc-view[0]-view[2]/2)*scale,(view[1]+view[3]/2-yc)*scale,p.rise+depth/2)); // art back starts at Z=rise
    ensureTriangles(m,name);
    meshes.push(G.setMaterial(m,p.index)); tris+=G.triCount(m);
    if(tris>maxTris)fail('the panel exceeds the triangle budget.');
  }
  return G.mergeMeshes(meshes);
}

// Frame is viewer-oriented and right-handed: seen from each exterior face the
// graphic reads left-to-right, including rear and underside labels.
const FRAMES={
  front:[[1,0,0],[0,1,0],[0,0,1]],
  back:[[-1,0,0],[0,1,0],[0,0,-1]],
  left:[[0,0,1],[0,1,0],[-1,0,0]],
  right:[[0,0,-1],[0,1,0],[1,0,0]],
  top:[[1,0,0],[0,0,-1],[0,1,0]],
  bottom:[[1,0,0],[0,0,1],[0,-1,0]],
};
const mixPoint=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t);
function ensureTriangles(mesh,name) {
  const p=Float32Array.from(mesh.pos);
  for(let i=0;i<mesh.idx.length;i+=3) {
    const a=mesh.idx[i]*3,b=mesh.idx[i+1]*3,c=mesh.idx[i+2]*3,
      u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]], ar=G.len(G.cross(u,v));
    if(!(ar>0)||!Number.isFinite(ar))error(name,'a triangle collapses at GLB precision.','Use local coordinates or a slightly thicker graphic.');
  }
}

export function faceArt(art,body,{face='front',at=null,depth=0,lift=0,detail=0,mode='raise',center=false,maxTris=400000}={}) {
  const name='face_art', fail=(msg,hint)=>error(name,msg,hint);
  const frame=FRAMES[face];
  if(!frame)fail('face should be front, back, left, right, top or bottom.');
  if(at===null)at=[0,0];
  if(!Array.isArray(at)||at.length!==2||!at.every(finite))fail('at is [horizontal,vertical] from the body centre, seen from the selected face.');
  if(!['raise','engrave'].includes(mode))fail('mode should be raise or engrave.','Engrave makes a cutter for cut(); the body is not changed here.');
  if(!finite(depth)||depth<0||!finite(lift)||!finite(detail)||detail<0)fail('depth, lift and detail must be finite; depth and detail cannot be negative.');
  if(!G.triCount(art)||!G.triCount(body))fail('the graphic and body must have geometry.');
  const limit=Math.min(maxTris,100000);
  if(G.triCount(art)>limit||G.triCount(body)>200000)fail('too many input triangles for face projection.','Use a simpler support or smaller artwork.');
  if(!G.analyze(art).watertight)fail('art must be a closed graphic with positive thickness.');
  const B=G.bbox(body),A=G.bbox(art),[U,V,N]=frame, span=Math.max(A.size[0],A.size[1]);
  const thick=depth||A.size[2], edge=detail||span/24;
  if(!(A.size.every(x=>x>1e-7)&&thick>1e-7))fail('graphic must have width, height and positive thickness in its XY plane.');
  if(edge<span/128)fail('requested detail is finer than the 128-sample span limit.','Use a slightly larger detail or split the graphic into smaller pieces.');
  if(mode==='engrave'&&lift<0)fail('engraving cutter lift must be nonnegative.');
  // Probe the art's vertices, subdivided edge midpoints and triangle interiors,
  // rejecting missing support, steep silhouettes and changes in support depth.
  // This is a bounded geometric sampling contract, not an exact intersection test.
  const refined=refineLong(art,edge,limit), tree=buildBVH(body);
  const normalAxis=N.findIndex(v=>v!==0), half=B.size[normalAxis]/2,
    reach=half+Math.max(1e-6,Math.max(...B.size)*1e-5), ray=G.mul(N,-1), cache=new Map();
  let min=Infinity,max=-Infinity;
  const sample=(u,v)=>{
    const key=u+','+v;if(cache.has(key))return cache.get(key);
    const P=G.add(B.center,G.add(G.mul(U,u+at[0]),G.mul(V,v+at[1]))), origin=G.add(P,G.mul(N,reach));
    const h=rayFirst(tree,origin,ray);
    if(!h||G.dot(G.triNormal(body,h.tri),N)<.15)fail('graphic has missing or steep support near ['+u.toPrecision(4)+','+v.toPrecision(4)+'].','Make it smaller, move it within the face, or split across separate surfaces.');
    const z=reach-h.t;
    min=Math.min(min,z);max=Math.max(max,z);cache.set(key,z);return z;
  };
  const ax=center?A.center[0]:0, ay=center?A.center[1]:0;
  const pair=i=>[refined.pos[i*3]-ax,refined.pos[i*3+1]-ay];
  const tolerance=Math.max(1e-7,edge*.045);
  for(let i=0;i<refined.idx.length;i+=3) {
    const P=[pair(refined.idx[i]),pair(refined.idx[i+1]),pair(refined.idx[i+2])], Z=P.map(p=>sample(...p));
    for(let j=0;j<3;j++) {const k=(j+1)%3,z=sample(...mixPoint(P[j],P[k],.5));if(Math.abs(z-(Z[j]+Z[k])/2)>tolerance)fail('support changes too sharply between graphic samples.','Use smaller detail or separate the artwork at the crease.');}
    const c=[(P[0][0]+P[1][0]+P[2][0])/3,(P[0][1]+P[1][1]+P[2][1])/3];
    if(Math.abs(sample(...c)-(Z[0]+Z[1]+Z[2])/3)>tolerance)fail('support changes too sharply under the graphic.','Use smaller detail or separate the artwork at the crease.');
  }
  // A flat surface needs no additional geometry: retain the original text/SVG
  // topology in this common case. Curved surfaces get the sampled mesh.
  const src=max-min<=Math.max(1e-9,span*1e-8)?art:refined, pos=new Float64Array(src.pos.length);
  const lo=mode==='engrave'?-thick:lift, hi=mode==='engrave'?Math.max(lift,thick*.2):lift+thick;
  for(let i=0;i<src.pos.length;i+=3) {
    const u=src.pos[i]-ax,v=src.pos[i+1]-ay,f=(src.pos[i+2]-A.min[2])/A.size[2],z=sample(u,v)+lo+(hi-lo)*f;
    pos.set(G.add(B.center,G.add(G.mul(U,u+at[0]),G.add(G.mul(V,v+at[1]),G.mul(N,z)))),i);
  }
  const out={pos,idx:Uint32Array.from(src.idx),mat:Uint16Array.from(src.mat)};
  ensureTriangles(out,name);
  const check=G.analyze(out);
  if(!check.watertight||check.inverted)fail('projected graphic is not a closed outward solid.');
  return out;
}
