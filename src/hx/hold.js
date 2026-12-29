/* Hands that really hold things. The thing is laid in the palm of this very hand (it slides out until it rests on the skin), then every finger closes knuckle by knuckle and stops
   where it touches the thing's own surface. No poses per object: a thicker handle gives a wider fist, a bigger hand wraps further round.
   Everything is worked out in the rest pose, with plain arrays, so the builder and the game can use the same answer. */
import {qAxis,qMul} from './joints.js';
const D=Math.PI/180,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
const rot=(q,v)=>{const u=[q[0],q[1],q[2]],t=cross(u,v).map(x=>x*2),c=cross(u,t);return[v[0]+q[3]*t[0]+c[0],v[1]+q[3]*t[1]+c[1],v[2]+q[3]*t[2]+c[2]];};

/* the frame of a hand at rest: along the fingers, across from index to little finger, out of the palm. J(f,j) = joint position, tip(f) = end of the finger */
export function handFrame(J){const k2=J(2,1),k3=J(3,1),k5=J(5,1),along=norm(sub(J(3,2),k3)),ac=norm(sub(k5,k2));let palm=norm(cross(along,ac));if(dot(palm,sub(J(1,3),k3))<0)palm=palm.map(v=>-v);const across=norm(sub(ac,along.map(v=>v*dot(ac,along))));
  const mid=[2,3,4,5].map(f=>J(f,1)).reduce((a,b)=>add(a,b),[0,0,0]).map(v=>v/4);return{along,across,rawAcross:ac,palm,mid};}
/* the same hinges applyHand turns (hands.js): base, middle and end knuckle of finger f */
function hinges(J,F,f){return [1,2,3].map(j=>{const d=norm(j<3?sub(J(f,j+1),J(f,j)):sub(J(f,3),J(f,2)));return{d,ax:norm(f===1?cross(d,norm(add(F.palm.map(v=>v*.35),F.rawAcross,.95))):cross(d,F.palm))};});}
const spreadQ=(F,h,s)=>{const n=F.palm,p=add(h.d,n,-dot(h.d,n)),a=add(F.along,n,-dot(F.along,n)),x=cross(a,p);return qAxis(n,-Math.atan2(dot(x,n),dot(a,p))*(1-s));};
/* joints of one finger for given angles (degrees). returns the four points: three knuckles and the tip */
export function chain(J,F,f,ang,{s=.15,o=0,tip}={}){const M=J.memo||(J.memo={}),H=M[f]||(M[f]=hinges(J,F,f)),K=M['p'+f]||(M['p'+f]=[J(f,1),sub(J(f,2),J(f,1)),sub(J(f,3),J(f,2)),sub(tip(f),J(f,3))]),P=[K[0]];let Q=[0,0,0,1];for(let j=0;j<3;j++){let q=qAxis(H[j].ax,ang[j]*D);if(!j)q=qMul(q,f===1?qAxis(F.along,(dot(cross(F.along,H[0].d),F.palm)>0?1:-1)*o*D):spreadQ(F,H[0],s));Q=qMul(Q,q);P.push(add(P[j],rot(Q,K[j+1])));}return P;}

/* a small grid of surface points, for "how close is this finger bone to the thing" */
export function cloud(points,cell=.013){const G=new Map(),k=(x,y,z)=>((x+512)*1024+(y+512))*1024+z+512;for(const p of points){const q=k(Math.floor(p[0]/cell),Math.floor(p[1]/cell),Math.floor(p[2]/cell));let l=G.get(q);if(!l)G.set(q,l=[]);l.push(p[0],p[1],p[2]);}
  /* the distance from p to the nearest point, or r when nothing is that close (r up to one cell) */
  return{points,near(p,r=cell){let b=r*r;const X=p[0],Y=p[1],Z=p[2],x0=Math.floor((X-r)/cell),x1=Math.floor((X+r)/cell),y0=Math.floor((Y-r)/cell),y1=Math.floor((Y+r)/cell),z0=Math.floor((Z-r)/cell),z1=Math.floor((Z+r)/cell);for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++)for(let l=z0;l<=z1;l++){const c=G.get(k(i,j,l));if(c)for(let q=0;q<c.length;q+=3){const a=c[q]-X,d=c[q+1]-Y,e=c[q+2]-Z,m=a*a+d*d+e*e;if(m<b)b=m;}}return Math.sqrt(b);}};}
const segGap=(C,a,b,r,from=0,n=5)=>{let m=9;for(let i=from;i<=n;i++){const t=i/n;m=Math.min(m,C.near([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],r*1.9)-r);}return m;};

/* lay the thing in the palm. pts: its surface in its own frame (y up the handle, -z the way it points). hold: {tilt, roll, slide:[along, across], press}
   skin: palm vertices of this hand. returns {x,y,z axes, t} = where the thing sits in the rest space of the body */
export function seat(F,pts,hold,skin,size=1){const T=(hold.tilt||0)*D,R=(hold.roll||0)*D;let y=F.across.map(v=>-v),z=F.along.map(v=>-v);{const a=y,b=z;y=norm(add(a.map(v=>v*Math.cos(T)),b,-Math.sin(T)));z=norm(add(b.map(v=>v*Math.cos(T)),a,Math.sin(T)));}
  let x=norm(cross(y,z));if(R){const a=x,b=z;x=norm(add(a.map(v=>v*Math.cos(R)),b,Math.sin(R)));z=norm(add(b.map(v=>v*Math.cos(R)),a,-Math.sin(R)));}
  const sl=hold.slide||[-.008,0],o=add(add(F.mid,F.along,sl[0]*size),F.across,sl[1]*size),at=p=>[0,1,2].map(i=>o[i]+x[i]*p[0]+y[i]*p[1]+z[i]*p[2]);
  /* how high the palm stands under every point of the thing: it rests on the highest contact */
  const cell=.006,H=new Map(),key=(p)=>{const d=sub(p,F.mid);return[Math.round(dot(d,F.along)/cell),Math.round(dot(d,F.across)/cell),dot(d,F.palm)];};for(const p of skin){const[a,b,h]=key(p);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=(a+i)+','+(b+j);if(!(H.get(k)>=h))H.set(k,h);}}
  const need=[];for(const p of pts){const[a,b,h]=key(at(p)),g=H.get(a+','+b);if(g!==undefined)need.push(g-h);}need.sort((a,b)=>b-a);const lift=need.length?need[Math.floor(need.length*.004)]-(hold.press??.0022)*size:.03;
  return{x,y,z,t:add(o,F.palm,lift),at:p=>add(at(p),F.palm,lift)};}

/* close the hand on it. hold.free: fingers that stay out (index along a trigger guard); hold.trigger: a point in the thing's frame the index finger reaches for
   returns a hand shape hands.js understands: {f,t,o,s} in degrees, and how far each fingertip ended from the surface */
/* how well the index finger gets to the trigger, without closing the hand: metres */
export function triggerGap(J,F,tip,C,hold,size,at){const g=at(hold.trigger),r=.0082*size,opt={s:hold.s??.12,tip};let bd=9;for(let a=-6;a<=62;a+=8)for(let m=2;m<=86;m+=10){const P=chain(J,F,2,[a,m,m*.35],opt),pad=add(P[3],norm(sub(P[2],P[3])),.008*size),d=len(sub(pad,g));if(d>bd)continue;const v=d+2.2*Math.max(0,-Math.min(segGap(C,P[1],P[2],r*.8),segGap(C,P[2],P[3],r*.7,0,3)));if(v<bd)bd=v;}return bd;}
export function close(J,F,tip,C,hold,{size=1,at}={}){const RAD=[.0098,.0082,.0084,.0080,.0070].map(r=>r*size),LIM=hold.max||[88,104,66],s=hold.s??.12,f=[],gap=[],opt={s,tip};
  for(const k of hold.quick?[3,4,5]:[2,3,4,5]){const r=RAD[k-1],A=[hold.open??-4,2,2];
    if(k===2&&hold.trigger&&at){const g=at(hold.trigger);let b=null,bd=9;for(let a=-6;a<=80;a+=4)for(let m=2;m<=92;m+=5)for(const e of [.35,.6]){const P=chain(J,F,k,[a,m,m*e],opt),pad=add(P[3],norm(sub(P[2],P[3])),.008*size),d=len(sub(pad,g)),hit=Math.max(0,-Math.min(segGap(C,P[1],P[2],r*.8),segGap(C,P[2],P[3],r*.7,0,3))),v=d+hit*2.2;if(v<bd){bd=v;b=[a,m,m*e];}}f.push(b);gap.push(bd);continue;}
    if(hold.free&&hold.free.includes(k)){f.push(hold.freeAt||[14,16,8]);gap.push(0);continue;}
    /* all three knuckles turn together; a bone that meets the thing, and would only sink deeper, stops every knuckle before it. What is left goes on closing */
    /* a finger can lead with its base or with its middle knuckle. Each way is tried; the one that wraps best wins, so a trigger guard in the way makes it curl under instead of sticking out */
    const gapOf=(P,q)=>segGap(C,P[q],P[q+1],r*(q===2?.88:1),q===0?2:1);let best=null,bv=1e9;
    for(const RT of [[2,2.5,1.5],[1,3,1.8],[2.6,1.8,1.2]]){const B=A.slice();let lock=0;const touch=q=>{const g=gapOf(chain(J,F,k,B,opt),q);if(g>.0002)return false;const D2=B.slice();for(let w=lock;w<=q;w++)D2[w]+=RT[w];return gapOf(chain(J,F,k,D2,opt),q)<g-1e-5;};
      for(let n=0;n<110&&lock<3;n++){for(let q=2;q>=lock;q--)if(touch(q)){lock=q+1;break;}if(lock>2)break;let moved=false;for(let w=lock;w<3;w++)if(B[w]<LIM[w]){B[w]=Math.min(LIM[w],B[w]+RT[w]);moved=true;}if(!moved)break;}
      const P=chain(J,F,k,B,opt),g=[0,1,2].map(q=>gapOf(P,q)),v=g.reduce((a,x)=>a+Math.max(0,x)+Math.max(0,-x-.0015)*3,0)*1000+Math.max(0,75-B[0]-B[1])*.16+Math.abs(B[2]-B[1]*.6)*.02;if(v<bv-.2){bv=v;best=B;}}
    A.splice(0,3,...best);
    f.push(A);const P=chain(J,F,k,A,opt);gap.push(Math.max(0,segGap(C,P[2],P[3],r*.9)));}
  if(hold.quick){let v=0;f.forEach((a,i)=>{v+=gap[i]*600+Math.max(0,80-a[0]-a[1])*(i?.2:.45);});return v;}
  /* the thumb looks for the closest spot on the other side */
  let T=[14,24,24],O=32,b=9;const want=hold.thumb||[16,22,20,40];for(let o=-8;o<=58;o+=6)for(let a=-8;a<=46;a+=6)for(let m=0;m<=60;m+=10){const A=[a,m,m*.8],P=chain(J,F,1,A,{tip,o}),r=RAD[0],g2=segGap(C,P[1],P[2],r,1),g3=segGap(C,P[2],P[3],r*.92),pen=Math.max(0,-g2)+Math.max(0,-g3),v=pen*9+Math.abs(g3)*2.4+Math.max(0,g2)*.3+(hold.thumbPull??.00022)*(Math.abs(a-want[0])+.5*Math.abs(m-want[1])+.7*Math.abs(o-want[3]));if(v<b){b=v;T=A;O=o;gap[4]=Math.max(0,g3);}}
  return{f,t:T,o:O,s,gap};}

/* points spread evenly over a set of triangles: [ax,ay,az,bx,...]. step = distance between points */
export function scatter(tris,step=.0032,inside=()=>true){const o=[],seen=new Set(),c=step*.7;for(let i=0;i<tris.length;i+=9){const a=[tris[i],tris[i+1],tris[i+2]],u=[tris[i+3]-a[0],tris[i+4]-a[1],tris[i+5]-a[2]],v=[tris[i+6]-a[0],tris[i+7]-a[1],tris[i+8]-a[2]],n=Math.max(1,Math.ceil(Math.max(len(u),len(v),len(sub(u,v)))/step));if(n>160)continue;for(let p=0;p<=n;p++)for(let q=0;q<=n-p;q++){const w=[a[0]+u[0]*p/n+v[0]*q/n,a[1]+u[1]*p/n+v[1]*q/n,a[2]+u[2]*p/n+v[2]*q/n];const k=((Math.round(w[0]/c)+512)*1024+Math.round(w[1]/c)+512)*1024+Math.round(w[2]/c)+512;if(seen.has(k)||!inside(w))continue;seen.add(k);o.push(w);}}return o;}
