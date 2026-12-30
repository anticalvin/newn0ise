// Core uses XYZ Euler degrees; Film uses YXZ Euler degrees. The matrices are
// column-major 3x4 frames, with local offsets transformed before flattening.
const rad = Math.PI/180, deg=1/rad;
const clamp=(x,a,b,d)=>Number.isFinite(x)?Math.max(a,Math.min(b,x)):d;
export const applyFrame=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[i+3]*p[1]+m[i+6]*p[2]+m[i+9]);
export const multiplyFrames=(a,b)=>[...([0,3,6].flatMap(j=>[0,1,2].map(i=>a[i]*b[j]+a[i+3]*b[j+1]+a[i+6]*b[j+2]))),...applyFrame(a,b.slice(9))];
export function coreFrame(p) {
  const [x,y,z]=[0,1,2].map(i=>clamp(p.rot?.[i],-720,720,0)*rad);
  const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
  const s=[0,1,2].map(i=>clamp(Array.isArray(p.scale)?p.scale[i]:p.scale,.01,100,1));
  return [c*e*s[0],(a*f+b*e*d)*s[0],(b*f-a*e*d)*s[0],
    -c*f*s[1],(a*e-b*f*d)*s[1],(b*e+a*f*d)*s[1],
    d*s[2],-b*c*s[2],a*c*s[2],
    ...[0,1,2].map(i=>clamp(p.pos?.[i],-1000,1000,0))];
}
export function filmTRS(m) {
  const scales=[0,3,6].map(j=>Math.hypot(...m.slice(j,j+3)));
  if (scales.some(x=>!Number.isFinite(x)||x<=0)) return null;
  const q=m.slice(0,9).map((x,i)=>x/scales[Math.floor(i/3)]);
  const dot=(a,b)=>q[a]*q[b]+q[a+1]*q[b+1]+q[a+2]*q[b+2];
  if ([dot(0,3),dot(0,6),dot(3,6)].some(x=>Math.abs(x)>1e-6)) return null;
  const x=Math.asin(-clamp(q[7],-1,1,0)), regular=Math.abs(q[7])<.9999999;
  const y=regular?Math.atan2(q[6],q[8]):Math.atan2(-q[2],q[0]);
  const z=regular?Math.atan2(q[1],q[4]):0;
  const turn=[x,y,z].map(v=>Math.abs(v)<1e-10?0:v*deg);
  const scale=scales.every(v=>Math.abs(v-scales[0])<1e-9)?scales[0]:scales;
  return {turn:turn[0]||turn[2]?turn:turn[1],scale};
}
export function worldFrames(instances, report) {
  const byId=new Map(), memo=new Map();
  for (const p of instances) if (p && typeof p.id==='string') {
    if (byId.has(p.id)) report.add('instances','staticTransforms','omitted','Duplicate instance identifier; parent reference is ambiguous.');
    else byId.set(p.id,p);
  }
  const resolve=(p, chain=[])=>{
    if (memo.has(p)) return memo.get(p);
    if (chain.includes(p)||chain.length>4) { report.add('instances','staticTransforms','omitted','Cyclic or over-deep group; descendants skipped.'); return null; }
    let m=coreFrame(p);
    if (p.parent!=null) {
      const parent=byId.get(p.parent);
      if (!parent) {report.add('instances','staticTransforms','approximated','Missing parent; child kept at top level.');}
      else {
        const pm=resolve(parent,[...chain,p]);
        if (!pm) {memo.set(p,null); return null;}
        m=multiplyFrames(pm,m);
      }
    }
    memo.set(p,m);return m;
  };
  return resolve;
}
