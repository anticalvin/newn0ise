/* Persistent hair identity and the barber system. Plain JS (node-testable). Units: metres, days.
   A person's hair is not a mesh you swap: it is a set of follicles on the scalp (or face) with natural traits that never change (position, growth direction,
   pigment, thickness, curl type), and a groom state that does change (length per follicle, styling, wetness). A haircut is an operation on the length field.
   Follicles are generated once from the unmorphed base mesh (stable triangle + barycentric bindings), so the hairline follows any body morph and a seed
   always gives the same person. They are ordered by farthest point sampling: every prefix of the list is evenly spread over the scalp, so a lower quality
   level draws the first K follicles of the same head of hair instead of a different random set. Guides are the first G follicles. */
import {rng} from '../hair-groom.js';

export const GROWTH={scalp:.00035,beard:.00027};          /* m/day: scalp ~1 cm/month, beard ~0.8 cm/month (typical adult values) */
/* natural hair types are different generators, not one straight strand bent: wavy = planar wave, curly = ringlet helix, coily = tight coil with shrinkage */
export const HAIR_TYPES={
  straight:{wave:0,waveLen:.1,coil:0,pitch:.03,shrink:0,stiff:.25,volume:.0},
  wavy:{wave:.009,waveLen:.085,coil:0,pitch:.03,shrink:.08,stiff:.3,volume:.004},
  curly:{wave:0,waveLen:.1,coil:.0075,pitch:.024,shrink:.35,stiff:.45,volume:.012,ringlet:.011},
  coily:{wave:0,waveLen:.1,coil:.0028,pitch:.0065,shrink:.65,stiff:.8,volume:.03,ringlet:.004}
};
/* hair pigment to reflectance: eumelanin and pheomelanin absorption coefficients from Chiang et al. 2016 ("A practical and controllable hair and fur model"),
   reduced to a single-scatter albedo for real-time shading. Grey hairs have no pigment. */
export function pigmentRGB(eu,pheo,k=.9){const s=[eu*.419+pheo*.187,eu*.697+pheo*.4,eu*1.37+pheo*1.05];return s.map(x=>Math.exp(-x*k));}

export function defaultHairIdentity(o={}){
  return {version:1,seed:o.seed??1,type:o.type||'straight',density:o.density??1,thickness:o.thickness??75e-6,
    pigment:{eu:o.eu??3.2,pheo:o.pheo??.5,grey:o.grey??0},hairline:{recession:o.recession??0,temple:o.temple??.3,nape:o.nape??0},
    part:o.part||'left',whorl:o.whorl??[.012,.055,-.06],growth:GROWTH.scalp*(o.growthK??1),terminal:o.terminal??.75,
    beard:{density:o.beardDensity??.9,pigment:o.beardPigment||null,growth:GROWTH.beard,coverage:o.beardCoverage??.85}};
}

/* head frame from vertex positions (any mesh in the head's bind space): skull centre and radius from the top of the head and the slice 6 cm below it */
export function headFrameOf(pos,count=pos.length/3){
  let top=-1e9,tx=0,tz=0;for(let i=0;i<count;i++)if(pos[i*3+1]>top){top=pos[i*3+1];tx=pos[i*3];tz=pos[i*3+2];}
  let zmin=1e9,zmax=-1e9,xmax=0;for(let i=0;i<count;i++){const y=pos[i*3+1];if(Math.abs(y-(top-.06))<.006&&Math.abs(pos[i*3])<.12){const z=pos[i*3+2];if(Math.abs(z-tz)<.15){zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);}}}
  for(let i=0;i<count;i++){const y=pos[i*3+1];if(Math.abs(y-(top-.08))<.006&&Math.abs(pos[i*3+2]-(zmin+zmax)/2)<.03)xmax=Math.max(xmax,Math.abs(pos[i*3]));}
  const R=Math.max(.07,(zmax-zmin)/2*.96),hc=[0,top-R*1.02,(zmin+zmax)/2];return {hc,R,width:xmax,top};
}

/* region fields in skull-centred coordinates (u = p - hc, y up, z forward, a = |azimuth| from the front, 0..π). Returns density 0..1 and a region id. */
export const SCALP_REGIONS=['top','front','crown','sides','back','nape'];
export const BEARD_REGIONS=['upperLip','chin','jaw','cheeks','sideburns','neck'];
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const lerpTab=(tab,a)=>{for(let i=1;i<tab.length;i++)if(a<=tab[i][0]){const [a0,v0]=tab[i-1],[a1,v1]=tab[i];return v0+(v1-v0)*(a-a0)/(a1-a0);}return tab[tab.length-1][1];};
export function scalpField(u,id,R=.095){
  const x=u[0]/R*.095,y=u[1]/R*.095,z=u[2]/R*.095,a=Math.abs(Math.atan2(x,z)),hl=id.hairline;
  /* lower edge of the hair by azimuth: forehead, temples (recede), above the ear, behind the ear, nape */
  const yl=lerpTab([[0,.052+hl.recession*.045],[.55,.04+hl.temple*.035+hl.recession*.02],[1.05,.012],[1.25,-.03],[1.4,-.004],[1.95,-.006],[2.25,-.045],[Math.PI,-.075+hl.nape*.03]],a);
  let d=sstep(yl-.004,yl+.01,y);
  if(a>1.3&&a<2.0&&y<.0&&y>-.075)d*=sstep(.0,.02,Math.min(a-1.3,2.0-a)*.2+(y+.075)*0); /* the ear */
  if(a>1.3&&a<1.95&&y<-.002)d=0;
  if(y<-.11)d=0;
  const reg=y>.06?(a<.7?1:a>2.2?2:0):a<1.3?(y>.03?1:3):a>2.3?(y<-.03?5:4):3;
  return {d,reg};
}
export function beardField(u,id,R=.095){
  const x=u[0]/R*.095,y=u[1]/R*.095,z=u[2]/R*.095,ax=Math.abs(x),a=Math.abs(Math.atan2(x,z));
  if(z<-.035||y>.0||y<-.185)return {d:0,reg:0};
  let d=0,reg=2;
  if(a>1.15&&a<1.42&&y>-.06&&y<-.0){d=1;reg=4;}                                                   /* sideburns, in front of the ear */
  else if(y<-.128&&z>-.03){d=sstep(-.185,-.15,y);reg=5;}                                             /* neck under the jaw */
  else if(z>.04&&ax<.03&&y>-.068&&y<-.05){d=1;reg=0;}                                               /* upper lip */
  else if(z>.04&&ax<.026&&y>=-.085&&y<=-.068){d=0;}                                                  /* the lips themselves */
  else if(ax<.034&&y<-.083){d=1;reg=1;}                                                              /* chin */
  else if(a<1.3&&y<-.05){d=1;reg=2;}                                                                 /* jaw line */
  else if(a>.55&&a<1.3&&y<-.028){d=sstep(-.02,-.04,y);reg=3;}                                        /* cheeks, below the cheekbone line */
  return {d:d*(id.beard?id.beard.coverage:1)+(d>0?.15:0)*0,reg};
}

/* candidate follicles on the reference mesh, farthest-point ordered. mesh: {pos Float32Array (metres, head bind space), idx}. Returns stable bindings. */
export function buildFollicles(mesh,frame,id,kind='scalp',max=3000){
  const {pos,idx}=mesh,r=rng((id.seed|0)*7919+(kind==='beard'?17:3)),field=kind==='beard'?beardField:scalpField,hc=frame.hc,R=frame.R;
  const T=[],W=[];let tot=0;const u=[0,0,0];
  for(let t=0;t<idx.length;t+=3){const a=idx[t]*3,b=idx[t+1]*3,c=idx[t+2]*3;
    for(let k=0;k<3;k++)u[k]=(pos[a+k]+pos[b+k]+pos[c+k])/3-hc[k];
    if(Math.hypot(u[0],u[1],u[2])>R*2.3)continue;
    /* outward facing only (skip the mouth bag, eye sockets, inner ear folds) */
    const e1=[pos[b]-pos[a],pos[b+1]-pos[a+1],pos[b+2]-pos[a+2]],e2=[pos[c]-pos[a],pos[c+1]-pos[a+1],pos[c+2]-pos[a+2]],n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],ar=Math.hypot(...n)/2;
    if(ar<1e-9)continue;const out=(n[0]*u[0]+n[1]*u[1]+n[2]*u[2])/(2*ar*Math.hypot(u[0],u[1],u[2]));if(out<(kind==='beard'?-.2:.15))continue;
    const f=field(u,id,R);if(f.d<=0)continue;T.push(t);W.push(ar*f.d);tot+=ar*f.d;}
  if(!T.length)return {N:0,kind,tri:new Uint32Array(0),bary:new Float32Array(0),region:new Uint8Array(0),edge:new Float32Array(0),trait:new Float32Array(0),ref:new Float32Array(0)};
  const cdf=new Float64Array(W.length);let s=0;for(let i=0;i<W.length;i++){s+=W[i];cdf[i]=s/tot;}
  const C=Math.round(max*1.8),cp=new Float32Array(C*3),ct=new Uint32Array(C*3),cb=new Float32Array(C*3),cd=new Float32Array(C),cr=new Uint8Array(C);
  for(let i=0;i<C;i++){const x=r();let lo=0,hi=cdf.length-1;while(lo<hi){const m=(lo+hi)>>1;if(cdf[m]<x)lo=m+1;else hi=m;}const t=T[lo];let p=r(),q=r();if(p+q>1){p=1-p;q=1-q;}
    const bw=[1-p-q,p,q];for(let k=0;k<3;k++){ct[i*3+k]=idx[t+k];cb[i*3+k]=bw[k];}
    for(let c=0;c<3;c++){cp[i*3+c]=bw[0]*pos[idx[t]*3+c]+bw[1]*pos[idx[t+1]*3+c]+bw[2]*pos[idx[t+2]*3+c];u[c]=cp[i*3+c]-hc[c];}
    const f=field(u,id,R);cd[i]=f.d;cr[i]=f.reg;}
  /* farthest point sampling: O(C·N), deterministic. Start from the candidate nearest the crown. */
  const N=Math.min(max,C),order=new Int32Array(N),md=new Float32Array(C).fill(1e9);let cur=0,best=1e9;
  for(let i=0;i<C;i++){const d=Math.hypot(cp[i*3]-hc[0]-id.whorl[0],cp[i*3+1]-hc[1]-id.whorl[1],cp[i*3+2]-hc[2]-id.whorl[2]);if(d<best){best=d;cur=i;}}
  for(let n=0;n<N;n++){order[n]=cur;md[cur]=-1;let far=-1,fi=0;const x=cp[cur*3],y=cp[cur*3+1],z=cp[cur*3+2];
    for(let i=0;i<C;i++){if(md[i]<0)continue;const d=(cp[i*3]-x)**2+(cp[i*3+1]-y)**2+(cp[i*3+2]-z)**2;if(d<md[i])md[i]=d;if(md[i]>far){far=md[i];fi=i;}}cur=fi;}
  const F={N,kind,tri:new Uint32Array(N*3),bary:new Float32Array(N*3),region:new Uint8Array(N),edge:new Float32Array(N),trait:new Float32Array(N*4),ref:new Float32Array(N*3),frame};
  for(let n=0;n<N;n++){const i=order[n];for(let k=0;k<3;k++){F.tri[n*3+k]=ct[i*3+k];F.bary[n*3+k]=cb[i*3+k];F.ref[n*3+k]=cp[i*3+k];}F.region[n]=cr[i];F.edge[n]=cd[i];
    /* natural per-follicle traits: length variation, thickness variation, grey selector, curl phase */
    F.trait[n*4]=.9+r()*.2;F.trait[n*4+1]=.75+r()*.5;F.trait[n*4+2]=r();F.trait[n*4+3]=r()*6.2832;}
  return F;
}
/* follicle positions and normals on any mesh with the reference topology (the current morphed bind mesh, or the skinned mesh) */
export function follicleAt(F,i,pos,out=[0,0,0]){const a=F.tri[i*3]*3,b=F.tri[i*3+1]*3,c=F.tri[i*3+2]*3,w=F.bary;for(let k=0;k<3;k++)out[k]=w[i*3]*pos[a+k]+w[i*3+1]*pos[b+k]+w[i*3+2]*pos[c+k];return out;}
export function follicleNormal(F,i,pos,out=[0,0,0]){const a=F.tri[i*3]*3,b=F.tri[i*3+1]*3,c=F.tri[i*3+2]*3;const e1=[pos[b]-pos[a],pos[b+1]-pos[a+1],pos[b+2]-pos[a+2]],e2=[pos[c]-pos[a],pos[c+1]-pos[a+1],pos[c+2]-pos[a+2]];
  out[0]=e1[1]*e2[2]-e1[2]*e2[1];out[1]=e1[2]*e2[0]-e1[0]*e2[2];out[2]=e1[0]*e2[1]-e1[1]*e2[0];const l=Math.hypot(...out)||1;out[0]/=l;out[1]/=l;out[2]/=l;return out;}

/* ---- groom state: the part that changes. Length is per follicle; style is how it is combed or tied. ---- */
export function createGroom(id,F,{length=.12}={}){
  const L=new Float32Array(F.N);for(let i=0;i<F.N;i++)L[i]=Math.min(id.terminal,length*F.trait[i*4])*(.35+.65*sstep(0,.6,F.edge[i]));
  return {kind:F.kind,lengths:L,style:{flow:'natural',part:id.part,tie:null,volume:.5,lift:.5},wet:0,days:0,history:[]};
}
const log=(g,op,a)=>{g.history.push({op,...a,day:+g.days.toFixed(2)});if(g.history.length>60)g.history.shift();};
/* every op takes a field: a function (u,region,i) -> cap length in metres (u is skull-centred). Lengths only ever go down in a cut. */
export function cut(g,F,cap,name='cut'){const u=[0,0,0];for(let i=0;i<F.N;i++){for(let k=0;k<3;k++)u[k]=F.ref[i*3+k]-F.frame.hc[k];const c=cap(u,F.region[i],i);if(c<g.lengths[i])g.lengths[i]=Math.max(0,c);}log(g,name,{});return g;}
export function trim(g,F,amount=.01){for(let i=0;i<F.N;i++)g.lengths[i]=Math.max(0,g.lengths[i]-amount);log(g,'trim',{amount});return g;}
export function shave(g,F,regions=null){for(let i=0;i<F.N;i++)if(!regions||regions.includes(F.region[i]))g.lengths[i]=.0002;log(g,'shave',{regions});return g;}
/* growth: per follicle rate (natural variation), capped by the terminal length the follicle can reach (the anagen limit) */
export function grow(g,F,id,days){const rate=F.kind==='beard'?id.beard.growth:id.growth,term=F.kind==='beard'?.3:id.terminal;
  for(let i=0;i<F.N;i++){const e=.35+.65*sstep(0,.6,F.edge[i]);g.lengths[i]=Math.min(term*F.trait[i*4]*e,g.lengths[i]+rate*days*F.trait[i*4]*e);}g.days+=days;log(g,'grow',{days});return g;}
/* a fade: length rises with height on the sides and back, from lo at y0 to hi at y1 (skull-centred metres) */
export function fade(g,F,{lo=.001,hi=.02,y0=-.07,y1=.03}={}){return cut(g,F,(u,reg)=>reg===1||(reg===0&&u[1]>y1)?1e9:lo+(hi-lo)*sstep(y0,y1,u[1]),'fade');}
/* a hanging line: hair is cut so that, combed down, the tips end at height yLine (skull-centred); top hair travels over the head first */
export function lineCut(g,F,yLine,{front=null}={}){return cut(g,F,(u)=>{const over=Math.max(0,u[1])*.9+Math.max(0,-u[2])*.2;let c=Math.max(.003,u[1]-yLine+over);
  if(front!=null&&u[2]>.03)c=Math.min(c,front);return c;},'line');}
export function setStyle(g,s){Object.assign(g.style,s);log(g,'style',s);return g;}

/* barber presets: sequences of operations on the same identity (never a different asset). Order matters: grow first if a cut needs length. */
export const HAIRCUTS={
  long:{label:'Long',ops:[['ensure',.5],['line',-.36],['style',{flow:'natural',tie:null}]]},
  shoulder:{label:'Shoulder length',ops:[['ensure',.32],['line',-.23,{front:.2}],['style',{flow:'natural',tie:null}]]},
  bob:{label:'Bob',ops:[['ensure',.2],['line',-.115,{front:.07}],['style',{flow:'natural',tie:null}]]},
  layered:{label:'Layered',ops:[['ensure',.36],['line',-.25],['cap',u=>u[1]>.05?.16+(.1-u[1])*.6:1e9],['style',{flow:'natural',tie:null}]]},
  crew:{label:'Crew cut',ops:[['ensure',.04],['fade',{lo:.004,hi:.022,y0:-.06,y1:.035}],['cap',u=>u[2]>.03?.035:.028],['style',{flow:'forward',tie:null}]]},
  undercut:{label:'Undercut',ops:[['ensure',.16],['fade',{lo:.002,hi:.004,y0:-.06,y1:.03}],['cap',u=>u[1]>.03?.14:1e9],['style',{flow:'back',tie:null}]]},
  quiff:{label:'Quiff',ops:[['ensure',.1],['fade',{lo:.003,hi:.012,y0:-.06,y1:.03}],['cap',u=>.06+Math.max(0,u[2])*.5],['style',{flow:'up',tie:null}]]},
  buzz:{label:'Buzz (#2)',ops:[['cap',()=>.006],['style',{flow:'natural',tie:null}]]},
  shaved:{label:'Shaved',ops:[['shave']]},
  ponytail:{label:'Ponytail',ops:[['ensure',.42],['line',-.34],['style',{flow:'back',tie:{at:[0,-.005,-.1],kind:'pony'}}]]},
  bun:{label:'Bun',ops:[['ensure',.38],['style',{flow:'back',tie:{at:[0,.06,-.105],kind:'bun'}}]]}
};
export const BEARDS={
  clean:{label:'Clean shave',ops:[['shave']]},
  stubble:{label:'Stubble',ops:[['shave'],['grow',5]]},
  short:{label:'Short beard',ops:[['ensure',.012],['cap',()=>.012]]},
  full:{label:'Full beard',ops:[['ensure',.045],['cap',(u,r)=>r===5?.02:r===0?.02:.05]]},
  goatee:{label:'Goatee',ops:[['ensure',.02],['cap',(u,r)=>r===0||r===1?.02:.0002]]},
  moustache:{label:'Moustache',ops:[['ensure',.015],['cap',(u,r)=>r===0?.015:.0002]]}
};
/* apply a preset. 'ensure' grows (in simulated days) until most follicles reach the needed length, it never invents length: what grows is this person's hair. */
export function applyCut(g,F,id,preset){
  for(const [op,a,b] of preset.ops){
    if(op==='ensure'){const rate=F.kind==='beard'?id.beard.growth:id.growth;let need=0;for(let i=0;i<F.N;i++)need=Math.max(need,(a-g.lengths[i])/(rate*F.trait[i*4]));if(need>0)grow(g,F,id,Math.min(need,4000));}
    else if(op==='line')lineCut(g,F,a,b);else if(op==='fade')fade(g,F,a);else if(op==='cap')cut(g,F,a);else if(op==='shave')shave(g,F);
    else if(op==='grow')grow(g,F,id,a);else if(op==='style')setStyle(g,a);}
  log(g,'preset',{name:preset.label});return g;
}

/* growth direction at a follicle, in head space: away from the crown whorl (with a spiral), forward on the front, down the sides and back.
   Styles comb it: back, forward, up, side part. Beard hair grows down and out along the face. */
export function flowDir(F,i,id,style,out=[0,0,0]){
  const hc=F.frame.hc,u=[F.ref[i*3]-hc[0],F.ref[i*3+1]-hc[1],F.ref[i*3+2]-hc[2]],l=Math.hypot(...u)||1,n=u.map(x=>x/l);
  let d;
  if(F.kind==='beard'){d=[n[0]*.4,-1,n[2]*.3];}
  else{const w=id.whorl,v=[u[0]-w[0],u[1]-w[1],u[2]-w[2]];const sp=[n[1]*v[2]-n[2]*v[1],n[2]*v[0]-n[0]*v[2],n[0]*v[1]-n[1]*v[0]];
    d=[v[0]+sp[0]*.35,v[1]+sp[1]*.35-.02,v[2]+sp[2]*.35];
    const f=style.flow;if(f==='back')d=[u[0]*.25,-.1+(u[2]>0?.25:0),-1];else if(f==='forward')d=[u[0]*.3,-.15,1];else if(f==='up')d=[u[0]*.2,.9,u[2]>0?.5:-.4];
    /* parting: hair on either side of the part line is combed away from it */
    const px=style.part==='left'?.025:style.part==='right'?-.025:0;if(f==='natural'&&u[1]>.02&&u[2]>-.05){const side=Math.sign(u[0]-px)||1;d[0]+=side*.3*sstep(.02,.08,u[1]);d[2]-=.5*sstep(.0,.06,u[2]);}}
  const dn=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];for(let k=0;k<3;k++)out[k]=d[k]-n[k]*dn;const ol=Math.hypot(...out)||1;for(let k=0;k<3;k++)out[k]/=ol;return out;
}

/* rest curve for one strand in head space: leaves the scalp along normal and flow (short hair stands more), bends toward gravity, stays outside the
   skull shell (offset by root height for volume), carries the natural curl type. M points, uniform arc length. With a tie, the strand runs over the head
   to the tie point first; pinned = number of points held by the tie. */
export function restCurve(F,i,id,g,M,out,{sag=1}={}){
  const hc=F.frame.hc,R=F.frame.R,L=g.lengths[i],ty=HAIR_TYPES[id.type]||HAIR_TYPES.straight,st=g.style,root=[F.ref[i*3],F.ref[i*3+1],F.ref[i*3+2]];
  const u=root.map((x,k)=>x-hc[k]),ul=Math.hypot(...u)||1,n=u.map(x=>x/ul),f=flowDir(F,i,id,st),Le=Math.max(1e-4,L*(1-ty.shrink*.5)),seg=Le/(M-1),wet=g.wet||0;
  const shell=R+.004+(ty.volume+(st.volume-.5)*.01)*(1-wet*.7)+Math.max(0,u[1])*.006;
  const stand=st.tie?0:Math.max(0,1-L/.05)*(st.flow==='up'?1:.45),lift=.08+st.lift*.12+stand;
  let d=[n[0]*lift+f[0],n[1]*lift+f[1],n[2]*lift+f[2]];let dl=Math.hypot(...d);d=d.map(x=>x/dl);
  let p=root.slice(),pinned=1;out[0]=p[0];out[1]=p[1];out[2]=p[2];
  const tie=st.tie&&F.kind!=='beard'&&L>.03?st.tie.at.map((x,k)=>x+hc[k]):null;let tied=false,hang=0;
  for(let k=1;k<M;k++){
    if(tie&&!tied){const v=[tie[0]-p[0],tie[1]-p[1],tie[2]-p[2]],vl=Math.hypot(...v);if(vl<seg*1.2){p=tie.slice();tied=true;pinned=k+1;}
      else{for(let c=0;c<3;c++)p[c]+=v[c]/vl*seg;const q=p.map((x,c)=>x-hc[c]),ql=Math.hypot(...q);if(ql<shell)for(let c=0;c<3;c++)p[c]=hc[c]+q[c]/ql*shell;pinned=k+1;}
      out[k*3]=p[0];out[k*3+1]=p[1];out[k*3+2]=p[2];if(tied&&st.tie.kind==='bun'){/* a bun: the rest coils around the tie point */hang=1;}continue;}
    if(hang&&st.tie&&st.tie.kind==='bun'){const th=k*.9,rr=.025;p=[tie[0]+Math.cos(th)*rr,tie[1]+Math.sin(th)*rr*.6,tie[2]-.02-Math.sin(th)*rr*.4];out[k*3]=p[0];out[k*3+1]=p[1];out[k*3+2]=p[2];pinned=k+1;continue;}
    /* gravity pull grows along the strand; stiff types resist */
    const gk=(.16+.9*(k/M))*sag*(1-ty.stiff*.6)*(st.flow==='up'?.25:1)*(1+wet);d=[d[0],d[1]-gk,d[2]];dl=Math.hypot(...d);d=d.map(x=>x/dl);
    for(let c=0;c<3;c++)p[c]+=d[c]*seg;
    const q=p.map((x,c)=>x-hc[c]),ql=Math.hypot(...q);if(ql<shell){for(let c=0;c<3;c++)p[c]=hc[c]+q[c]/ql*shell;const qn=q.map(x=>x/ql),dn=d[0]*qn[0]+d[1]*qn[1]+d[2]*qn[2];if(dn<0){d=d.map((x,c)=>x-qn[c]*dn);dl=Math.hypot(...d)||1;d=d.map(x=>x/dl);}}
    /* below the jaw the strand rests on the shoulders and back: a soft floor so long hair does not hang through the torso */
    if(p[1]<hc[1]-.2&&p[2]>hc[2]-.11&&p[2]<hc[2]+.06&&Math.abs(p[0])<.2)p[2]=Math.min(p[2],hc[2]-.11+(Math.abs(p[0])>.12?.15:0));
    /* low-frequency natural curl on the guide (ringlets, waves); the fine coil is added per follower at render time */
    const s=k*seg,ph=F.trait[i*4+3];
    if(ty.wave){const side=[-d[2],0,d[0]],sl=Math.hypot(...side)||1;const w=Math.sin(s/ty.waveLen*6.2832+ph)*ty.wave*Math.min(1,s/.04)*(1-wet*.5);for(let c=0;c<3;c++)p[c]+=side[c]/sl*(w-(out[(k-1)*3+c]!==undefined?0:0))*.0+side[c]/sl*w*.25;}
    if(ty.ringlet){const a1=[-d[2],0,d[0]],l1=Math.hypot(...a1)||1,a2=[d[1]*a1[2]/l1-d[2]*0,d[2]*a1[0]/l1-d[0]*a1[2]/l1,d[0]*0-d[1]*a1[0]/l1],th=s/ty.pitch*.5*6.2832+ph,rr=ty.ringlet*Math.min(1,s/.03)*(1-wet*.6);
      for(let c=0;c<3;c++)p[c]+=(a1[c]/l1*Math.cos(th)+a2[c]*Math.sin(th))*rr*.3;}
    out[k*3]=p[0];out[k*3+1]=p[1];out[k*3+2]=p[2];}
  /* exact arc length: every free segment is set to Le/(M-1), so the solver's rest lengths and the drawn length agree */
  for(let k=Math.max(1,pinned);k<M;k++){const a=(k-1)*3,b=k*3,dx=out[b]-out[a],dy=out[b+1]-out[a+1],dz=out[b+2]-out[a+2],dd=Math.hypot(dx,dy,dz)||1e-9,e=seg/dd;out[b]=out[a]+dx*e;out[b+1]=out[a+1]+dy*e;out[b+2]=out[a+2]+dz*e;}
  return {pinned,length:Le};
}

/* scalp visibility: how much of the scalp each follicle hides (0 bare .. 1 covered), from length and density. Used to tint the scalp under short hair. */
export function coverage(g,F,i,id){const L=g.lengths[i];return Math.min(1,(L<.0005?L/.0005*.15:.15+Math.min(.85,(L-.0005)/.02*.85))*id.density*(F.kind==='beard'?id.beard.density:1)*(.4+.6*F.edge[i]));}

/* compact save: identity is small; lengths are quantized to 0.1 mm (Uint16, 6.5 m max) and base64 encoded */
const b64=u8=>typeof Buffer!=='undefined'?Buffer.from(u8).toString('base64'):btoa(String.fromCharCode(...u8));
const unb64=s=>typeof Buffer!=='undefined'?new Uint8Array(Buffer.from(s,'base64')):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export function serializeGroom(g){const q=new Uint16Array(g.lengths.length);for(let i=0;i<q.length;i++)q[i]=Math.min(65535,Math.round(g.lengths[i]*1e4));
  return {kind:g.kind,n:q.length,lengths:b64(new Uint8Array(q.buffer)),style:structuredClone(g.style),wet:g.wet,days:g.days,history:g.history.slice(-20).map(h=>({...h}))};}
export function deserializeGroom(o){const u8=unb64(o.lengths),q=new Uint16Array(u8.buffer,u8.byteOffset,u8.byteLength/2),L=new Float32Array(o.n);for(let i=0;i<o.n;i++)L[i]=q[i]/1e4;
  return {kind:o.kind,lengths:L,style:{flow:'natural',part:'left',tie:null,volume:.5,lift:.5,...o.style},wet:o.wet||0,days:o.days||0,history:o.history||[]};}
