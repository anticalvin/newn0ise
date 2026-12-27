/* Where hair grows. One description of the human hairline, used by the strand hair, the card hair and the skin shader, so roots, cards and the shadow of roots on the skin always agree.

   Everything is in eye-distance units from the point between the eyes (the mean brow-to-hairline height of about 6.5 cm is y 1.2 here). Going round the head: the frontal edge, the temple
   corner where it sets back, the temple peak that comes forward again, the sideburn in front of the ear, a few millimetres clear of the ear itself, behind the ear, and the nape.
   The ear is the real one: distance to the ear's own vertices, not an oval, so hair follows any ear shape or size.
   No real hairline is a clean curve. Two scales of wander move the edge, and it fades from sparse single hairs to full density over 5 to 10 mm. Only a line-up is crisp. */
const EAR_RUNS=[[7564,1],[7570,4],[7577,5],[7634,1],[11712,2],[11973,1],[11983,1],[12001,142],[12161,207],[859,1],[865,4],[872,5],[932,1],[5097,2],[5372,1],[5383,1],[5402,142],[5564,207]];
/* Those runs also hold the ring of flat skin the ear is sewn into, 8 to 15 mm wide in front and above: measured from there, hair kept that far away from the ear and left a bare halo round it.
   Only what lies inside the outline of the ear itself counts (canonical z, y: front of the helix, over the top, down the back, lobe, tragus). */
const EAR_OUT=[[-1.02,.06],[-1.12,.135],[-1.25,.135],[-1.39,.06],[-1.49,-.1],[-1.49,-.3],[-1.42,-.5],[-1.27,-.7],[-1.1,-.75],[-1.03,-.68],[-1,-.5],[-.965,-.3],[-.98,-.1]];
const inEar=(z,y)=>{let c=false;for(let i=0,j=EAR_OUT.length-1;i<EAR_OUT.length;j=i++){const [a,b]=EAR_OUT[i],[d,e]=EAR_OUT[j];if((b>y)!==(e>y)&&z<(d-a)*(y-b)/(e-b)+a)c=!c;}return c;};
let earIds=null;
export function earSet(vmap,FB){if(earIds&&earIds.vmap===vmap)return earIds;const h=new Set();for(const [a,n] of EAR_RUNS)for(let i=0;i<n;i++)h.add(a+i);const ids=[];for(let i=0;i<vmap.length;i++)if(h.has(vmap[i])&&(!FB||inEar(FB[i*3+2],FB[i*3+1])))ids.push(i);ids.vmap=vmap;return earIds=ids;}

/* height of the front edge, how far the temple corners set back, how far the temple peak comes forward, how wide the soft edge is, centre point (widow's peak) */
export const HAIRLINES={
  Natural:[0,.35,.3,1,.15],Rounded:[-.04,0,.6,1,0],"Widow's peak":[0,.55,.55,1,1],Mature:[.09,.8,.25,1.15,.3],Receding:[.2,1.7,-.1,1.5,.75],Low:[-.13,.15,.8,1,.1],High:[.2,.35,.4,1.1,.1],'Line-up':[-.02,.12,.65,.22,0]
};
export const lineOf=(id,base)=>HAIRLINES[id]||(base==='male'?HAIRLINES.Natural:HAIRLINES.Rounded.map((v,i)=>i===0?0:i===1?.12:v));

const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
/* signed distance (positive inside the hair) and the local softness */
export function hairlineSD(x,y,z,ear,ln,sb,out,rootOnly=false){
  const ax=Math.abs(x),[hi,re,pk,,wp]=ln;
  const w=Math.min(1,ln[3]),wob=(.018*Math.sin(x*5.1+1.1)+.01*Math.sin(x*13.7+z*5+.4)+.006*Math.sin(x*37+y*21+2.3))*w,wobS=(.016*Math.sin(y*5.3+x*2+.7)+.007*Math.sin(y*17+z*11))*w;
  /* the front: level in the middle, up and back into the temple corner */
  const fore=1.16+hi+.05*ss(0,.45,ax)+re*(.03+.22*ss(.3,.82,ax))-wp*.13*(1-ss(0,.2,ax))+.5*ss(.86,1.1,ax);
  const top=(y-fore)*1.15+wob;
  /* the side: temple corner, peak, sideburn */
  const temple=rootOnly?0:.075*ss(.8,1.15,ax)*ss(-1.19,-.65,z)*(1-ss(.85,1.4,y));
  const zf=temple+mix(mix(-.79,-.68,ss(-.3,.2,y)),mix(-.36+.17*pk,-.3-.2*re,ss(.6,1.3,y)),ss(.0,.8,y));
  const nape=-1.62+.2*ax+.6*ss(.55,1,ax)+wob,low=mix(sb+wobS*.6,nape,ss(-1.15,-1.45,z));
  const back=mix(-1.47,-1.72,ss(-.35,-1.3,y))-z+3*ss(-1.3,-1.12,z)+3*ss(-.25,.05,y)+wobS;
  const side=Math.min(zf-z+wobS,y-low,back);
  let d=Math.max(top,side);
  if(ax>.8)d=Math.min(d,rootOnly?(ear-.055)*1.5:(ear-.028)*2.35);
  if(out)out.soft=ln[3]*mix(mix(.12,mix(.09,.24,ss(.15,.6,y)),ss(.6,1,ax)),.19,ss(-1.3,-1.7,z)*ss(.1,-.5,y));
  return y<-2.4?-1:d;
}
const tmp={soft:.1};
export function hairlineAt(x,y,z,s,ear,rootOnly=false){
  if(ear==null)ear=Math.max(0,(Math.hypot((z+1.2)/.36,(y+.22)/.56)-1)*.4);
  const d=hairlineSD(x,y,z,ear,s&&s.ln||HAIRLINES.Natural,-.28-.5*(s&&s.sb||0),tmp,rootOnly);
  let k=ss(-tmp.soft*.55,tmp.soft*1.25,d);
  // Protect the ear surface itself. The short transition is outside the helix, not a skin-coloured halo.
  if(!rootOnly&&Math.abs(x)>.8)k*=ss(.012,.065,ear);
  if(s&&s.special==='mohawk')k*=1-ss(.32,.5,Math.abs(x));
  return k;
}
/* Keep the original deterministic geometry roots on every renderer; coverage is the denser paint/cap around them. */
export const hairGeometryRootAt=(x,y,z,s,ear)=>hairlineAt(x,y,z,s,ear,true);
/* the fuller curve for the skin shader */
export const HAIRLINE_GLSL=`
uniform vec4 uLine;uniform vec2 uLine2;
float skHair(vec3 f,float ear){float ax=abs(f.x),x=f.x,y=f.y,z=f.z,hi=uLine.x,re=uLine.y,pk=uLine.z,w=min(1.,uLine.w);
 float wob=(.018*sin(x*5.1+1.1)+.01*sin(x*13.7+z*5.+.4)+.006*sin(x*37.+y*21.+2.3))*w,wobS=(.016*sin(y*5.3+x*2.+.7)+.007*sin(y*17.+z*11.))*w;
 float fore=1.16+hi+.05*smoothstep(0.,.45,ax)+re*(.03+.22*smoothstep(.3,.82,ax))-uLine2.x*.13*(1.-smoothstep(0.,.2,ax))+.5*smoothstep(.86,1.1,ax),top=(y-fore)*1.15+wob;
 float temple=.075*smoothstep(.8,1.15,ax)*smoothstep(-1.19,-.65,z)*(1.-smoothstep(.85,1.4,y));
 float zf=temple+mix(mix(-.79,-.68,smoothstep(-.3,.2,y)),mix(-.36+.17*pk,-.3-.2*re,smoothstep(.6,1.3,y)),smoothstep(.0,.8,y));
 float rear=1.-smoothstep(-1.45,-1.15,z),nape=-1.62+.2*ax+.6*smoothstep(.55,1.,ax)+wob,low=mix(uLine2.y+wobS*.6,nape,rear);
 float back=mix(-1.72,-1.47,smoothstep(-1.3,-.35,y))-z+3.*smoothstep(-1.3,-1.12,z)+3.*smoothstep(-.25,.05,y)+wobS;
 float d=max(top,min(min(zf-z+wobS,y-low),back));if(ax>.8)d=min(d,(ear-.028)*2.35);
 float soft=uLine.w*mix(mix(.12,mix(.09,.24,smoothstep(.15,.6,y)),smoothstep(.6,1.,ax)),.19,(1.-smoothstep(-1.7,-1.3,z))*(1.-smoothstep(-.5,.1,y)));
 return smoothstep(-soft*.55,soft*1.25,d)*step(-2.4,y)*(ax>.8?smoothstep(.012,.065,ear):1.);}
`;
