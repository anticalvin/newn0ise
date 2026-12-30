// A walk, three low-weight crossings and a view within the existing Second Moon.
// No replacement world, global gravity rule, gate, quest or save migration.
const P=Math.PI,T=P*2;
const mat=(color,rough=.65,metal=0)=>({color,rough,metal});
const shell=mat('#c5c4c4',.46,.15), hull=mat('#27323b',.45,.53), copper=mat('#c79d63',.31,.62), floor=mat('#a0a5a8',.76), glow={color:'#d8f3f3',glow:'#b4e8ee',power:.46};
const mesh=(id,fn,at=[0,0,0])=>({id,mesh:fn,at});
const sample=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
export const LIBRATION = Object.freeze([
 {x:42,z:11,y:3.4,r:3.45},
 {x:42,z:-1,y:5.2,r:3.55},
 {x:42,z:-13,y:6.9,r:3.65},
 {x:42,z:-25,y:8.6,r:4.65}
].map(Object.freeze));
export const LIBRATION_ACCESS=Object.freeze([[42,.68,25],[42,1.35,22],[42,2.60,18],[42,3.43,15.5],[42,3.43,13.45]].map(Object.freeze));
export const LIBRATION_RETURN=Object.freeze([[45.7,8.63,-25],[50.5,8.31,-25],[54.9,7.67,-19],[56.0,6.25,-9],[56.0,4.6,3],[55.0,2.1,14],[52.0,-1.07,24],[52.0,-.68,25.35],[52.0,-.22,26.6],[52.0,.07,28.0]].map(Object.freeze));
const rings = (m,r,y) => {
 m.use(copper).lathe([[r-.08,y],[r,y],[r,y+.026],[r-.08,y+.026]],{seg:64});
 m.use(glow).lathe([[r-.23,y+.003],[r-.20,y+.003],[r-.20,y+.016],[r-.23,y+.016]],{seg:64});
};
const DECK=(i,p)=>mesh('libration-terrace-v1-'+i,m=>m.at([p.x,p.y,p.z],()=>{
 const {x,y,z,r}=p;
 // The profile is a true shallow saucer with a continuous flat top suitable for a
 // Rapier capsule; its cradle is shaped, not a box pedestal.
 m.use(hull).lathe([[0,-.65],[r*.48,-.65],[r*.79,-.46],[r*.96,-.26],[r,-.16],[r-.06,-.04],[0,-.04]],{seg:64});
 m.use(shell).lathe([[r-.09,-.27],[r+.015,-.18],[r,.012],[r-.22,.012]],{seg:64});
 m.use(floor).lathe([[0,-.015],[r-.22,-.015],[r-.22,0],[0,0]],{seg:64});
 rings(m,r-.05,.017);
 // Visible radial joints are shallow and smooth — the walking surface does not
 // have spikes, gaps or thin collision obstacles.
 for(let j=0;j<12;j++){
  const a=j*T/12;
  m.use(hull).tube([[Math.cos(a)*.45,.022,Math.sin(a)*.45],[Math.cos(a)*(r-.35),.022,Math.sin(a)*(r-.35)]],.012,{seg:5});
 }
 for(const s of [-1,1]){
  if(i===3&&s===1)continue; // the walking return's open eastern mouth
  // Short crescent rail: side safety, open north/south launch mouths.
  const centre=s>0?0:P, points=sample(20,t=>{const a=centre+(.55-t*1.1);return[(r-.38)*Math.cos(a),.86,(r-.38)*Math.sin(a)];});
  m.use(copper).tube(points,.048,{seg:7});
  for(let j=0;j<points.length;j+=5){const [x,y,z]=points[j];m.use(hull).tube([[x,.02,z],[x,y,z]],.033,{seg:6});}
 }
 // Three long brace legs reach into the existing crater surface; they are outside
 // the jump corridor, with a clear surface below gaps for an unpunished landing.
 for(let j=0;j<3;j++){
  const a=(j+.5)*T/3, X=Math.cos(a),Z=Math.sin(a), bottom=-y-1.4;
  m.use(hull).tube([[X*r*.60,-.48,Z*r*.60],[X*r*.35,bottom*.54,Z*r*.35],[X*r*.9,bottom+.6,Z*r*.9]],.14,{seg:9});
  m.use(copper).tube([[X*r*.42,-.52,Z*r*.42],[X*r*.77,bottom*.70,Z*r*.77]],.055,{seg:7});
  m.at([X*r*.9,bottom+.38,Z*r*.9],()=>m.use(hull).cyl(.37,.26,{seg:18,bevel:.04}));
 }
}));
function smooth(points) {
 const out=[];
 for(let j=0;j<points.length-1;j++){
  const a=points[Math.max(0,j-1)],b=points[j],c=points[j+1],d=points[Math.min(points.length-1,j+2)];
  const dist=(p,q)=>Math.hypot(p[0]-q[0],p[2]-q[2]),len=dist(b,c),steps=Math.max(1,Math.ceil(len/.65));
  for(let i=0;i<steps;i++){
   const t=i/steps,t2=t*t,t3=t2*t,H=[2*t3-3*t2+1,t3-2*t2+t,-2*t3+3*t2,t3-t2];
   out.push(b.map((_,k)=>k===1?b[k]+(c[k]-b[k])*t:H[0]*b[k]+H[1]*(c[k]-a[k])*len/(dist(a,b)+len||1)+H[2]*c[k]+H[3]*(d[k]-b[k])*len/(len+dist(c,d)||1)));
  }
 }
 out.push(points.at(-1));return out;
}
export function librationRampPoints(points){return smooth(points);}
function ramp(id,controls,width=2.75){
 return mesh(id,m=>{
  const p=smooth(controls),lr=p.map(([x,y,z],i)=>{
   const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1;
   const offset=width/2;return [[x-dz/l*offset,y,z+dx/l*offset],[x+dz/l*offset,y,z-dx/l*offset]];
  });
  for(let i=0;i<lr.length-1;i++){
   const [l,r]=lr[i],[u,v]=lr[i+1],lo=q=>[q[0],q[1]-.19,q[2]];
   m.use(floor).quad(l,u,v,r);
   m.use(hull).quad(lo(l),lo(u),u,l);m.quad(r,v,lo(v),lo(r));
   m.use(shell).quad(lo(r),lo(v),lo(u),lo(l));
  }
  for(let s=0;s<2;s++){
   const low=lr.map(q=>[q[s][0],q[s][1]+.025,q[s][2]]),rail=low.map(([x,y,z])=>[x,y+.81,z]);
   m.use(copper).tube(low,.027,{seg:6});m.tube(rail,.045,{seg:6});
   for(let i=5;i<rail.length-5;i+=5){
    m.use(hull).tube([low[i],rail[i]],.033,{seg:7});
   }
  }
  // Supports rest below the deck; open walking approaches have no abrupt stairs.
  for(let i=9;i<p.length-7;i+=12){const [x,y,z]=p[i];if(y<1.4)continue;
   m.use(hull).tube([[x,y-.18,z],[x,Math.min(-1.6,y-1.6),z]],.14,{seg:9});
   for(const s of [-1,1]){
    const q=lr[i][s>0?0:1];m.use(copper).tube([[q[0],q[1]-.18,q[2]],[x,y-1.15,z]],.052,{seg:6});
   }
  }
 });
}
const viewing=mesh('libration-orbit-viewpoint-v1',m=>m.at([40.0,8.64,-25],()=>{
 // A compact crescent settee with open inward seating, and a noninteractive
 // instrument whose aperture points at the existing moon sky.
 m.use(hull).box(2.45,.43,.78,{at:[0,0,0],bevel:.11});
 m.use(shell).box(2.38,.12,.75,{at:[0,.43,0],bevel:.06});
 m.use(copper).tube([[-1.19,.54,-.34],[-1.19,.78,-.34],[-.94,.83,-.34],[.94,.83,-.34],[1.19,.78,-.34],[1.19,.54,-.34]],.065,{seg:8});
}));
const scope=mesh('libration-terminator-instrument-v1',m=>m.at([43.7,8.64,-26.4],()=>{
 m.use(hull).lathe([[.29,0],[.45,.06],[.42,.13],[.12,.23],[.10,1.06]],{seg:32});
 m.use(copper).tube([[0,1.06,0],[.32,1.43,-.19]],.075,{seg:8});
 m.at({at:[.32,1.43,-.19],turn:[60,0,0]},()=>{
  m.use(shell).lathe([[.20,0],[.24,.07],[.21,.44],[.29,.69],[.33,.86],[.26,.92]],{seg:32});
  m.use(hull).lathe([[.255,.91],[.235,.93],[.12,.94],[0,.94]],{seg:32});
  m.use(glow).lathe([[.14,.945],[.21,.945],[.21,.96],[.14,.96]],{seg:32});
 });
}));
export function attachLibration(worlds){
 const w=worlds.moon;if(!w)return;
 const prior=w.spec;w.spec=()=>{const s=prior();s.things.push(...LIBRATION.map((p,i)=>DECK(i,p)),ramp('libration-access-v1',LIBRATION_ACCESS),ramp('libration-gentle-return-v1',LIBRATION_RETURN,2.85),viewing,scope);return s;};
 w.things={...w.things,
  librationSeat:{at:[40.0,-25],y:8.6,floorY:8.6,seat:[.55,P],label:'Sit above the crater'},
  librationSurvey:{at:[43.7,-26.4],y:8.6,floorY:8.6,act:'survey',label:'Read the terminator survey',reach:2.3,note:'LIBRATION PIER / These gaps and rising decks are made possible by this moon’s light gravity. Its weight changes the time in the air, not the size of your body. Take the long walking ramp back if you wish.'}};
 w.signs=[...(w.signs||[]),
  ['LIBRATION PIER',42,1.85,25.0,0,.31],['JUMP ROUTE · WALKING RETURN TO THE EAST',42,4.36,11.0,0,.21],['02',42,6.20,-1,0,.19],['03',42,7.9,-13,0,.19],
  ['THE TERMINATOR',42,9.88,-25,0,.30],['GENTLE WAY BACK',48,9.15,-25,90,.20],['WALKING ROUTE BOTH WAYS',52,1.22,28,180,.22]];
}
