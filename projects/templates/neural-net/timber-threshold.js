// Original architectural fretwork kit. All apertures are actual geometry (no texture opacity, no hidden wall).
// Film units metres, local XY panel, thickness along Z; native editable source.
const TAU=Math.PI*2,PI=Math.PI;
const dark={from:'darkwood',color:'#3c2a1d',rough:.67},inner={from:'oak',color:'#875334',rough:.63},
  trim={from:'darkwood',color:'#482d22',rough:.62},gold={from:'oak',color:'#b17c43',rough:.59};
const tang=(r,a,cy,z)=>[Math.cos(a)*r,cy+Math.sin(a)*r,z];
const col=(c,rough=.8)=>({color:c,rough});
function ring(m,R,r,cy,depth){
  const z=depth/2,n=96;
  // A solid open annulus with four stepped bevel shoulders, cut through the floor so no sill obstructs feet.
  const prof=[[r,-z+.022],[r+.018,-z],[R-.018,-z],[R,-z+.024],[R,z-.024],[R-.018,z],[r+.018,z],[r,z-.022]];
  for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n;
    for(let j=0;j<prof.length;j++){const [ra,za]=prof[j],[rb,zb]=prof[(j+1)%prof.length];m.use(j===0||j===6?gold:j===2||j===4?trim:j===7?inner:((Math.floor(i/8)%3===1)?{from:'oak',color:'#98603a',rough:.64}:inner));m.quad(tang(ra,a,cy,za),tang(ra,b,cy,za),tang(rb,b,cy,zb),tang(rb,a,cy,zb));}
  }
  // Fine radial joinery seams read as actual shallow dark inlays between the twelve curved timber segments.
  for(let i=0;i<12;i++){const a=i*TAU/12,c=Math.cos(a),s=Math.sin(a);
    for(const zz of [-z-.001,z+.001]){m.use(trim).tube([[c*(r+.035),cy+s*(r+.035),zz],[c*(R-.037),cy+s*(R-.037),zz]],.0028,{seg:6});}}
}
function outsideCircle(a,b,cx,cy,r){
  const dx=b[0]-a[0],dy=b[1]-a[1],ox=a[0]-cx,oy=a[1]-cy,A=dx*dx+dy*dy,B=2*(ox*dx+oy*dy),C=ox*ox+oy*oy-r*r,D=B*B-4*A*C;
  if(A<1e-9)return [];
  const cuts=[0,1];if(D>0)for(const t of [(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)])if(t>0&&t<1)cuts.push(t);cuts.sort((a,b)=>a-b);
  const at=t=>[a[0]+dx*t,a[1]+dy*t],out=[];
  for(let i=1;i<cuts.length;i++){const t=cuts[i-1],u=cuts[i],mid=at((t+u)/2);if(Math.hypot(mid[0]-cx,mid[1]-cy)>=r)out.push([at(t),at(u)]);}
  return out;
}
function rectangleClip(a,b,x0,x1,y0,y1){
  let t0=0,t1=1;const dx=b[0]-a[0],dy=b[1]-a[1];
  for(const [p,q] of [[-dx,a[0]-x0],[dx,x1-a[0]],[-dy,a[1]-y0],[dy,y1-a[1]]]){
    if(Math.abs(p)<1e-9){if(q<0)return null;continue;}const r=q/p;if(p<0){if(r>t1)return null;t0=Math.max(t0,r);}else{if(r<t0)return null;t1=Math.min(t1,r);}
  }
  return [[a[0]+dx*t0,a[1]+dy*t0],[a[0]+dx*t1,a[1]+dy*t1]];
}
function strut(m,a,b,w=.036,d=.088){
 const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<.012)return;
 m.at({at:[a[0],a[1],0],turn:[0,0,-Math.atan2(dx,dy)*180/PI]},()=>m.box(w,L,d,{bevel:0}));
}
// Alternately mirrored rectangular key-fret cells; every meander starts on its tile border.
// Circle clipping creates precisely fitted ring-side ends and preserves actual through apertures.
export function fretSegments(width=4.54,height=3.04,R=1.55,cy=1.31,open=true){
 const x0=-width/2+.10,x1=width/2-.10,y0=.10,y1=height-.10,u=.12,tile=u*4,map=new Map();
 const add=(a,b)=>{const clipped=rectangleClip(a,b,x0,x1,y0,y1);if(!clipped)return;for(const [p,q] of open?outsideCircle(...clipped,0,cy,R-.012):[clipped]){
   if(Math.hypot(p[0]-q[0],p[1]-q[1])<.025)continue;const enc=v=>v.map(x=>Math.round(x*100000)).join(',');const key=[enc(p),enc(q)].sort().join(';');map.set(key,[p,q]);}};
 for(let j=0;y0+j*tile<y1;j++)for(let i=0;x0+i*tile<x1;i++){
   const cx=x0+i*tile,yy=y0+j*tile,flip=(i+j)%2;
   const P=([x,y])=>[cx+x*u,yy+y*u],F=([x,y])=>P(flip?[4-x,4-y]:[x,y]);
   const lines=[[[0,0],[4,0]],[[0,0],[0,4]],[[4,0],[4,4]],[[0,4],[4,4]]];
   for(const [a,b] of lines)add(P(a),P(b));
   const paths=[[[0,1],[3,1],[3,3],[1,3],[1,2],[2,2]],[[4,3],[4,2],[3.65,2]],[[2,4],[2,3]]];
   for(const line of paths)for(let k=1;k<line.length;k++)add(F(line[k-1]),F(line[k]));
 }
 return [...map.values()];
}
export function timberThreshold({id='ring-fret-threshold',at=[0,0,0],turn=0,width=4.54,height=3.04,outer=1.55,innerRadius=1.36,center=1.31,depth=.25}={}){
 if(!(width>outer*2+.3&&height>outer+center+.13&&innerRadius>1.1&&outer>innerRadius+.09&&center<innerRadius&&depth>=.16))throw Error('Invalid threshold proportions');
 const bars=fretSegments(width,height,outer,center,true);
 return {id,at,turn,mesh:m=>{
   // Deep dark surround: rails are above and at the side; the center has no sill.
   m.use(dark);for(const x of [-width/2+.055,width/2-.055])m.box(.11,height,.24,{at:[x,0,0],bevel:.008});m.box(width,.13,.24,{at:[0,height-.13,0],bevel:.009});
   for(const s of [-1,1])m.box(width/2-innerRadius*.48,.075,.24,{at:[s*(width/2+innerRadius*.48)/2,-.01,0],bevel:.005});
   m.use(dark);for(const [a,b] of bars)strut(m,a,b);
   ring(m,outer,innerRadius,center,depth);
   // Narrow brass locating pins and solid timber rail on the top and sides, not the opening.
   for(const x of [-width/2+.06,width/2-.06])for(const y of [.25,height-.30])m.use(gold).box(.025,.025,.014,{at:[x,y,depth*.51],bevel:.005});
 }};
}
// A standalone screen uses the same original fret vocabulary, designed for book/display niches.
export function timberScreen({id='open-fret-screen',at=[0,0,0],turn=0,width=1.54,height=2.34}={}){
 const bars=fretSegments(width,height,0,0,false);
 return {id,at,turn,mesh:m=>{m.use(dark);for(const x of [-width/2+.045,width/2-.045])m.box(.09,height,.14,{at:[x,0,0],bevel:.006});for(const y of [0,height-.09])m.box(width,.09,.14,{at:[0,y,0],bevel:.006});for(const [a,b] of bars)strut(m,a,b,.032,.075);}};
}
export function thresholdDiningChair(){return m=>{m.use(dark);for(const x of [-.195,.195])for(const z of [-.185,.185])m.box(.04,.44,.04,{at:[x,0,z],bevel:.004});m.box(.46,.075,.45,{at:[0,.39,0],bevel:.014});m.use({from:'cloth',color:'#74463c',rough:.94}).box(.408,.048,.403,{at:[0,.426,.015],bevel:.018});m.use(dark);for(const x of [-.198,.198])m.box(.043,.69,.045,{at:[x,.44,-.208],bevel:.004});m.box(.44,.07,.05,{at:[0,1.05,-.208],bevel:.005});for(const y of [.63,.83])m.box(.4,.028,.037,{at:[0,y,-.208]});m.box(.05,.42,.035,{at:[0,.65,-.208]});};}
export function timberPendant(){return m=>{m.use(dark).tube([[0,0,0],[0,-.50,0]],.009,{seg:8});for(const [r,y] of [[.14,-.55],[.21,-.67],[.30,-.78]]){m.use(dark).lathe([[r*.70,y+.07],[r,y],[r,y-.026],[r*.85,y-.03]],{seg:32,crease:55});m.use(gold).lathe([[r,y-.021],[r,y-.036]],{seg:32});}m.use(col('#d9bb83',.82)).lathe([[.18,-.80],[.145,-.90],[.133,-.905],[.169,-.80]],{seg:32});m.use({color:'#f8d7a4',glow:'#ffd6a0',power:.6,rough:.4}).sphere(.035,{seg:18,at:[0,-.84,0]});m.lamp([0,-.93,0],'#ffd6a0',7,{size:.07,night:false,aim:[0,-1,0],cone:76});};}
