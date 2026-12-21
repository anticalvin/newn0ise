/* Infinite looks. Three engines, each one shader shared by many named presets:
   - Infinite: an operator chain (warp → filter → colour → texture → mix), the way a TouchDesigner network is wired, with a seed
     that re-rolls the palette and noise, so every preset is a starting point for endless variations.
   - Grade: a colour-science grade (white balance, tone curve, split tone, fade, grain) behind dozens of named looks.
   - Palette: a gradient map from a procedural cosine palette; its seed gives a new palette every time.
   Each preset compiles on first use only. */

export const INF_WARPS=['None','Kaleidoscope','Mirror','Polar','Twirl','Ripple','Noise flow','Pixelate','Tile','Fisheye','Wave','Slice shift','Tunnel','Hex tiles','Shatter','Swirl rings'];
export const INF_FILTERS=['None','Edges','Glow edges','Emboss','Soft blur','Channel split','Posterize','Threshold','Halftone','Scanlines','Luma displace','Sharpen','Bloom','Smear','Dither','Outline ink'];
export const INF_COLOURS=['Original','Cosine palette','Duotone','Hue cycle','Invert','Thermal','Sepia','False colour','Solarize','Mono','Saturate','Night vision','Gold','Cyanotype','Chrome','Pastel'];
export const INF_TEXTURES=['None','Grain','Vignette','Scan grid','Paper','Dot screen','Light leak','Grid lines','Noise field','Voronoi cells','Plasma','Stripes','Rings','Sparkle','Fog','Frame'];

const LIB=`
float iH(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 iH3(float n){return vec3(iH(n),iH(n+1.7),iH(n+3.1));}
vec2 iWrap(vec2 u){return 1.-abs(1.-mod(u,2.));}
vec3 iS(vec2 q){return texture(uSrc,iWrap(q)).rgb;}
float iL(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 iPalette(float t,float seed,float hue){vec3 d=iH3(seed*1.37)+hue/360.;vec3 cc=vec3(1.)+floor(iH3(seed+9.)*2.);vec3 b=.35+.2*iH3(seed+4.2);return clamp(.5+b*cos(6.28318*(cc*t+d)),0.,1.);}
vec2 iGold(int i,int n){float r=sqrt((float(i)+.5)/float(n));float a=float(i)*2.39996;return vec2(cos(a),sin(a))*r;}
vec3 iBlur(vec2 q,float R){vec2 px=1./uRes;vec3 a=vec3(0.);for(int i=0;i<16;i++)a+=iS(q+iGold(i,16)*R*px);return a/16.;}
vec2 iVor(vec2 p,float seed){vec2 i=floor(p);float d1=9.,d2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(float(x),float(y));vec2 s=g+h22(g+seed);float d=length(p-s);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return vec2(d1,d2);}
`;

const ENGINE=`
vec2 iWarp(vec2 uv,float t){
  int w=int(u_warp+.5);float a=u_wamt/100.;float ar=uRes.x/uRes.y;vec2 p=(uv-.5)*vec2(ar,1.);float sc=.5+u_scale/25.;
  if(w==0)return uv;
  if(w==1){float n=floor(3.+a*9.);float an=atan(p.y,p.x)+t*.3;float r=length(p);float s=6.28318/n;an=mod(an,s);an=abs(an-s*.5);p=vec2(cos(an),sin(an))*r;}
  else if(w==2){p.x=abs(p.x);if(a>.5)p.y=abs(p.y);p*=1.-a*.3;}
  else if(w==3){float an=atan(p.y,p.x);float r=length(p);return vec2(fract(an/6.28318+.5+t*.05),clamp(r*(1.2+a*1.5),0.,1.));}
  else if(w==4){float r=length(p);float an=a*7.*(1.-smoothstep(0.,.75,r))+t;float c=cos(an),s=sin(an);p=mat2(c,-s,s,c)*p;}
  else if(w==5){float r=length(p);p+=p/max(r,1e-3)*sin(r*sc*30.-t*6.)*a*.035;}
  else if(w==6){vec2 q=p*sc*2.;p+=a*.16*vec2(fbm(q+t*.5)-.5,fbm(q+7.3-t*.5)-.5);}
  else if(w==7){float px=mix(.004,.09,a);p=floor(p/px+.5)*px;}
  else if(w==8){float n=1.+floor(a*6.);return fract(uv*n+vec2(t*.05,0.));}
  else if(w==9){float r=length(p);p*=mix(1.,.35+r*r*2.2,a);}
  else if(w==10){p.x+=sin(p.y*sc*12.+t*3.)*a*.05;p.y+=cos(p.x*sc*9.+t*2.)*a*.035;}
  else if(w==11){float row=floor(uv.y*(6.+sc*8.));p.x+=(iH(row+floor(t*4.)+u_seed)-.5)*a*.35;}
  else if(w==12){float r=length(p);float an=atan(p.y,p.x);return vec2(an/6.28318+.5,fract(.25/max(r,.02)*(.2+a)+t*.2));}
  else if(w==13){float sz=mix(.02,.12,a);vec2 hp=p/sz;vec2 rr=vec2(1.,1.732),hh=rr*.5;vec2 ga=mod(hp,rr)-hh,gb=mod(hp-hh,rr)-hh;vec2 g=dot(ga,ga)<dot(gb,gb)?ga:gb;p=(hp-g)*sz;}
  else if(w==14){vec2 v=iVor(p*sc*3.,u_seed);vec2 cell=floor(p*sc*3.);p+=(h22(cell+u_seed)-.5)*a*.12;}
  else if(w==15){float r=length(p);float an=sin(r*sc*25.-t*2.)*a*.6;float c=cos(an),s=sin(an);p=mat2(c,-s,s,c)*p;}
  return p/vec2(ar,1.)+.5;}

vec3 iFilter(vec2 q,float t){
  int f=int(u_filt+.5);float a=u_famt/100.;vec2 px=1./uRes;vec3 c=iS(q);
  if(f==0)return c;
  if(f==1){float e=length(sobel(uSrc,iWrap(q),px*(1.+a*3.)*S));return vec3(smoothstep(.04,.35,e));}
  if(f==2){float e=length(sobel(uSrc,iWrap(q),px*(1.+a*2.)*S));return c*.25+iPalette(iL(c)+t*.05,u_seed,u_hue)*smoothstep(.03,.3,e)*1.8;}
  if(f==3){vec2 d=vec2(1.5)*S*px;return vec3(.5+(iL(iS(q-d))-iL(iS(q+d)))*(2.+a*6.));}
  if(f==4)return iBlur(q,(1.+a*22.)*S);
  if(f==5){vec2 o=vec2(a*.02,a*.006);return vec3(iS(q+o).r,c.g,iS(q-o).b);}
  if(f==6){float n=2.+floor((1.-a)*10.);return floor(c*n+.5)/n;}
  if(f==7){float th=.25+.5*a;return vec3(step(th,iL(c)));}
  if(f==8){float sz=(4.+u_scale/8.)*S;vec2 g=q*uRes/sz;vec2 ce=(floor(g)+.5)*sz/uRes;float l=iL(iS(ce));float r=sqrt(1.-l)*.62*(.6+a*.6);return mix(vec3(1.),c*.15,smoothstep(r+.06,r-.06,length(fract(g)-.5)));}
  if(f==9)return c*(.55+.45*sin(q.y*uRes.y*3.14159/(1.5+a*4.)/S));
  if(f==10){vec2 o=(iL(c)-.5)*a*.1*vec2(cos(u_seed),sin(u_seed));return iS(q+o);}
  if(f==11){vec3 b=iBlur(q,2.*S);return c+(c-b)*a*3.;}
  if(f==12){vec3 b=iBlur(q,(6.+a*20.)*S);return c+max(b-.45,0.)*a*2.5;}
  if(f==13){vec3 m=c;for(int i=1;i<10;i++){vec3 s=iS(q-vec2(float(i)*a*.006,0.));m=max(m,s*(1.-float(i)*.06));}return m;}
  if(f==14){float th=fract(52.9829189*fract(dot(q*uRes/S,vec2(.06711056,.00583715))));float n=2.+floor((1.-a)*6.);return floor(c*n+th)/n;}
  if(f==15){float e=length(sobel(uSrc,iWrap(q),px*1.5*S));float n=4.;vec3 flat0=floor(iBlur(q,3.*S)*n+.5)/n;return mix(flat0,vec3(0.),smoothstep(.08,.25,e)*(.4+a*.6));}
  return c;}

vec3 iColour(vec3 c,vec2 uv,float t){
  int k=int(u_col+.5);float l=iL(c);vec3 o=c;
  if(k==1)o=iPalette(l*(.6+u_scale/100.)+t*.03,u_seed,u_hue);
  else if(k==2)o=mix(iPalette(.08,u_seed,u_hue)*.35,iPalette(.85,u_seed+3.,u_hue)*1.1,smoothstep(.05,.95,l));
  else if(k==3)o=hueRot(c,radians(u_hue)+t*1.2);
  else if(k==4)o=1.-c;
  else if(k==5)o=clamp(vec3(smoothstep(.2,.7,l),smoothstep(.45,.9,l),smoothstep(.75,1.,l)+smoothstep(0.,.3,l)*(1.-smoothstep(.3,.5,l))*.6),0.,1.);
  else if(k==6)o=vec3(l)*vec3(1.07,.93,.74)+vec3(.04,.02,0.);
  else if(k==7)o=vec3(c.g,c.b,c.r)*1.1;
  else if(k==8)o=mix(c,1.-c,step(.5,c));
  else if(k==9)o=vec3(l);
  else if(k==10)o=mix(vec3(l),c,2.2);
  else if(k==11)o=vec3(.1,1.,.25)*pow(l,.8)*1.3;
  else if(k==12)o=mix(vec3(.12,.06,.02),vec3(1.,.82,.42),smoothstep(0.,1.,l))+pow(l,8.)*.3;
  else if(k==13)o=mix(vec3(.02,.12,.32),vec3(.92,.96,1.),smoothstep(.05,.95,l));
  else if(k==14){float r=sin(l*12.+uv.y*3.)*.5+.5;o=vec3(mix(.15,1.,r))*mix(vec3(.85,.9,1.),vec3(1.),l);}
  else if(k==15)o=mix(vec3(l),c,.5)*.6+.42;
  return mix(c,o,u_camt/100.);}

vec3 iTexture(vec3 c,vec2 uv,float t){
  int k=int(u_tex+.5);float a=u_tamt/100.;float ar=uRes.x/uRes.y;vec2 p=(uv-.5)*vec2(ar,1.);float sc=.5+u_scale/25.;
  if(k==0)return c;
  if(k==1)return c+(h21(uv*uRes/S+floor(uTime*24.)*13.1)-.5)*a*.35;
  if(k==2)return c*(1.-smoothstep(.3,1.,length(p)*1.2)*a);
  if(k==3){vec2 g=fract(uv*uRes/(3.*S));return c*mix(1.,.55+.45*step(.34,g.x)*step(.25,g.y),a);}
  if(k==4)return c*paperLook(uv*uRes/S,vec3(.98,.96,.92),a,a*.7);
  if(k==5){vec2 g=fract(uv*uRes/(5.*S))-.5;return c*mix(1.,smoothstep(.5,.3,length(g))*.6+.4,a);}
  if(k==6){vec3 lk=iPalette(.1,u_seed+2.,u_hue+20.)*smoothstep(.9,0.,length(uv-vec2(.9+sin(t)*.1,.15)));return 1.-(1.-c)*(1.-lk*a*1.2);}
  if(k==7){vec2 g=abs(fract(uv*uRes/(40.*S*sc))-.5);return mix(c,vec3(1.)-c*.3,smoothstep(.49,.5,max(g.x,g.y))*a);}
  if(k==8)return mix(c,iPalette(fbm(p*sc*3.+t*.3),u_seed,u_hue),a*.85);
  if(k==9){vec2 v=iVor(p*sc*5.+t*.2,u_seed);vec3 cell=iPalette(iH(floor(v.x*40.))+u_seed,u_seed,u_hue);return mix(c,cell*(.6+.4*smoothstep(0.,.1,v.y-v.x)),a*.8);}
  if(k==10){float v=sin(p.x*sc*8.+t)+sin(p.y*sc*7.-t*1.3)+sin(length(p)*sc*10.+t*.7);return mix(c,iPalette(v*.15+.5,u_seed,u_hue),a*.8);}
  if(k==11)return mix(c,c*(.5+.5*step(.5,fract((p.x+p.y)*sc*12.+t*.2))),a);
  if(k==12)return mix(c,c*(.6+.4*sin(length(p)*sc*60.-t*4.)),a);
  if(k==13){float s=pow(max(0.,h21(floor(uv*uRes/(3.*S))+floor(t*8.))-.985)*66.,3.);return c+s*a*(.5+iL(c));}
  if(k==14){float f=fbm(p*sc*2.+vec2(t*.2,0.));return mix(c,vec3(.85,.87,.9),a*smoothstep(.3,.9,f)*.8);}
  if(k==15){vec2 e=abs(p/vec2(ar,1.)*2.);float m=step(1.-a*.12,max(e.x,e.y));return mix(c,iPalette(.9,u_seed,u_hue)*.15,m);}
  return c;}

vec4 fx(vec2 uv){float t=uTime*u_speed/100.;vec3 src=texture(uSrc,uv).rgb;vec2 q=iWarp(uv,t);vec3 c=iFilter(q,t);c=iColour(c,uv,t);c=iTexture(c,uv,t);
  return vec4(clamp(mix(src,c,u_mix/100.),0.,1.),1.);}`;

const opt=(k,label,opts,def,sec)=>({k,t:'c',label,opts,def,sec});
const rng=(k,label,min,max,def,sec,hero,step)=>({k,label,min,max,def,sec,...(hero?{hero:true}:{}),...(step?{step}:{})});
function infParams(v={}){
  return [opt('warp','Warp',INF_WARPS,v.warp??0,'Chain'),rng('wamt','Warp amount',0,100,v.wamt??50,'Chain',true),
    opt('filt','Filter',INF_FILTERS,v.filt??0,'Chain'),rng('famt','Filter amount',0,100,v.famt??50,'Chain',true),
    opt('col','Colour',INF_COLOURS,v.col??0,'Chain'),rng('camt','Colour amount',0,100,v.camt??80,'Chain',true),
    opt('tex','Texture',INF_TEXTURES,v.tex??0,'Chain'),rng('tamt','Texture amount',0,100,v.tamt??40,'Chain'),
    rng('seed','Seed',0,999,v.seed??7,'Variation',false,1),rng('hue','Hue',0,360,v.hue??0,'Variation',false,1),
    rng('scale','Scale',0,100,v.scale??40,'Variation'),rng('speed','Motion',0,100,v.speed??0,'Variation'),rng('mix','Mix',0,100,v.mix??100,'Variation')];
}

/* deterministic generator for the named chains */
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const ADJ=['Velvet','Molten','Silent','Hollow','Static','Lunar','Feral','Glass','Paper','Neon-free','Quiet','Burnt','Frozen','Electric','Soft','Brutal','Liquid','Rusted','Golden','Ghost','Mirror','Broken','Sacred','Tidal','Solar','Dust','Iron','Cobalt','Amber','Ink','Chalk','Ember','Polar','Coral','Smoke','Opal'];
const NOUN=['Signal','Bloom','Orbit','Relic','Prism','Tide','Circuit','Garden','Echo','Archive','Mantra','Lattice','Engine','Weave','Vessel','Monolith','Fresco','Spectre','Cascade','Halo','Atlas','Specimen','Totem','Nebula','Facet','Drift','Fold','Rift','Pulse','Vault','Choir','Grid','Mirage','Bloomfield','Lens','Shrine'];
const ADJ_SAFE=ADJ.filter(a=>a!=='Neon-free');

/* hand-tuned chains first: these are the ones worth opening on their own */
const CURATED=[
  ['Kaleido prism',{warp:1,wamt:45,filt:5,famt:40,col:1,camt:55,tex:2,tamt:35}],
  ['Thermal sight',{filt:12,famt:30,col:5,camt:100,tex:1,tamt:25}],
  ['Ink outlines',{filt:15,famt:70,col:9,camt:0,tex:4,tamt:55}],
  ['Cyanotype print',{filt:6,famt:45,col:13,camt:100,tex:4,tamt:60}],
  ['Gold leaf',{filt:3,famt:50,col:12,camt:100,tex:13,tamt:45}],
  ['Polar planet',{warp:3,wamt:55,col:10,camt:60,tex:2,tamt:40}],
  ['Tunnel vision',{warp:12,wamt:50,filt:12,famt:40,col:3,camt:50,speed:40}],
  ['Night scope',{filt:9,famt:50,col:11,camt:100,tex:1,tamt:45}],
  ['Chrome melt',{warp:6,wamt:55,filt:3,famt:30,col:14,camt:100}],
  ['Pixel garden',{warp:7,wamt:40,filt:14,famt:50,col:1,camt:70}],
  ['Shattered glass',{warp:14,wamt:60,filt:11,famt:30,tex:9,tamt:25}],
  ['Hex hive',{warp:13,wamt:45,filt:15,famt:40,col:12,camt:50}],
  ['Signal slices',{warp:11,wamt:55,filt:5,famt:55,col:3,camt:30,tex:3,tamt:40,speed:45}],
  ['Glow wire',{filt:2,famt:60,col:0,tex:2,tamt:50}],
  ['Plasma dream',{warp:10,wamt:30,tex:10,tamt:55,col:3,camt:40,speed:30}],
  ['Voronoi stained glass',{tex:9,tamt:70,filt:15,famt:40}],
  ['Risograph duo',{filt:14,famt:40,col:2,camt:100,tex:4,tamt:40}],
  ['Solar flare',{col:8,camt:80,filt:12,famt:60,tex:6,tamt:60}],
  ['Mirror temple',{warp:2,wamt:80,col:1,camt:45,tex:2,tamt:45}],
  ['Ripple pond',{warp:5,wamt:60,filt:4,famt:15,col:13,camt:40,speed:35}],
  ['Fog of war',{tex:14,tamt:70,col:9,camt:60,filt:4,famt:25}],
  ['Comic dots',{filt:8,famt:50,col:10,camt:60,tex:5,tamt:0}],
  ['Spinning rings',{warp:15,wamt:45,tex:12,tamt:30,col:1,camt:40,speed:40}],
  ['Data smear',{filt:13,famt:70,col:7,camt:50,tex:3,tamt:30}],
  ['Pastel haze',{filt:4,famt:20,col:15,camt:100,tex:1,tamt:20}],
  ['Woodcut',{filt:7,famt:45,col:6,camt:100,tex:4,tamt:65}],
  ['Lens bubble',{warp:9,wamt:70,filt:12,famt:30,tex:2,tamt:50}],
  ['Tiled memory',{warp:8,wamt:30,col:2,camt:70,tex:7,tamt:40}],
  ['Sparkle dust',{tex:13,tamt:80,filt:12,famt:35}],
  ['Liquid chrome',{warp:6,wamt:80,col:14,camt:100,filt:12,famt:40,speed:20}]
];

export function installLooksInfinite(c){
  const {defineModule,SS}=c;
  const infFrag=SS+LIB+ENGINE;
  defineModule({id:'inf_engine',family:'Infinite',name:'Infinite engine',description:'Build your own chain: warp, filter, colour and texture operators with a seed for endless variations',params:infParams({warp:1,filt:2,col:1,tex:2}),frag:infFrag});
  const used=new Set();
  const add=(name,v)=>{const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');if(used.has(slug))return;used.add(slug);
    const parts=[v.warp?INF_WARPS[v.warp]:'',v.filt?INF_FILTERS[v.filt]:'',v.col?INF_COLOURS[v.col]:'',v.tex?INF_TEXTURES[v.tex]:''].filter(Boolean);
    defineModule({id:'inf_'+slug,family:'Infinite',name,description:(parts.join(' → ')||'Clean')+(v.speed?' · moving':''),params:infParams(v),frag:infFrag});};
  CURATED.forEach(([n,v],i)=>add(n,{seed:i*37%997,hue:i*23%360,...v}));
  const r=mulberry(20261221);
  for(let i=0;used.size<CURATED.length+240&&i<2000;i++){
    const pick=(n,p)=>r()<p?1+Math.floor(r()*(n-1)):0;
    const v={warp:pick(INF_WARPS.length,.55),filt:pick(INF_FILTERS.length,.7),col:pick(INF_COLOURS.length,.8),tex:pick(INF_TEXTURES.length,.6),
      wamt:20+Math.round(r()*60),famt:20+Math.round(r()*70),camt:40+Math.round(r()*60),tamt:15+Math.round(r()*60),
      seed:Math.floor(r()*1000),hue:Math.floor(r()*360),scale:Math.round(r()*100),speed:r()<.3?Math.round(10+r()*50):0};
    if(!v.warp&&!v.filt&&!v.col&&!v.tex)continue;
    add(ADJ_SAFE[Math.floor(r()*ADJ_SAFE.length)]+' '+NOUN[Math.floor(r()*NOUN.length)],v);
  }

  /* ---- Grade: named colour grades on one engine ---- */
  const gradeFrag=SS+LIB+`
vec3 gK(float k){float t=k/100.;vec3 c;c.r=t<=66.?1.:clamp(1.292936*pow(t-60.,-.1332047),0.,1.);c.g=t<=66.?clamp(.3900816*log(t)-.6318414,0.,1.):clamp(1.1298909*pow(t-60.,-.0755148),0.,1.);c.b=t>=66.?1.:t<=19.?0.:clamp(.5432068*log(t-10.)-1.1962541,0.,1.);return c;}
vec3 gHue(float h){return clamp(abs(mod(h/60.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
vec4 fx(vec2 uv){vec3 c0=texture(uSrc,uv).rgb;vec3 c=pow(c0,vec3(2.2));
  vec3 k=gK(6500.-u_temp*30.)/gK(6500.);c/=k;c.g*=1.-u_tint/100.*.12;c=pow(max(c,0.),vec3(1./2.2));
  float l=iL(c);c=mix(vec3(l),c,1.+u_sat/100.);
  vec3 s=c*c*(3.-2.*c);c=mix(c,s,u_con/100.);c=mix(c,c*.6+.4*sqrt(max(c,0.)),max(-u_con,0.)/100.);
  l=iL(c);c+=(gHue(u_shh)-.5)*u_sha/100.*.3*pow(1.-l,2.)+(gHue(u_hih)-.5)*u_hia/100.*.25*l*l;
  c=u_fade/100.*.12+c*(1.-u_fade/100.*.17);
  c+=(h21(uv*uRes/(1.3*S)+floor(uTime*24.)*7.)-.5)*u_grain/100.*.22*(.3+2.4*l*(1.-l));
  return vec4(clamp(mix(c0,c,u_amt/100.),0.,1.),1.);}`;
  const gradeParams=g=>[rng('amt','Strength',0,100,100,'Grade',true),rng('temp','Temperature',-100,100,g[0],'Grade',true),rng('con','Contrast',-100,100,g[2],'Grade',true),
    rng('tint','Tint',-100,100,g[1],'Tone'),rng('sat','Saturation',-100,100,g[3],'Tone'),rng('fade','Fade',0,100,g[4],'Tone'),
    rng('shh','Shadow hue',0,360,g[5],'Split',false,1),rng('sha','Shadow amount',0,100,g[6],'Split'),rng('hih','Highlight hue',0,360,g[7],'Split',false,1),rng('hia','Highlight amount',0,100,g[8],'Split'),
    rng('grain','Grain',0,100,g[9],'Tone')];
  /* temp, tint, contrast, saturation, fade, shadow hue, shadow amount, highlight hue, highlight amount, grain */
  const GRADES={
    'Golden hour':[45,0,25,15,5,30,10,40,30,8],'Blue hour':[-45,5,20,-5,5,215,35,200,10,8],'Overcast calm':[-10,0,-15,-20,20,210,15,40,5,10],
    'Desert noon':[35,-5,35,10,0,25,20,45,25,6],'Arctic':[-55,0,15,-35,10,205,40,195,20,6],'Forest floor':[5,-15,20,5,10,120,25,60,15,12],
    'Teal night':[-25,5,35,0,0,190,45,30,25,10],'Sodium street':[60,10,30,-10,5,25,35,35,40,14],'Moonlit':[-60,0,10,-50,15,220,40,210,15,10],
    'Faded summer':[25,0,-25,-10,45,190,15,45,20,12],'Muted editorial':[5,0,10,-40,25,210,10,35,10,6],'Bleached denim':[-20,0,15,-30,35,205,30,45,10,10],
    'Kodak-free warm print':[30,0,15,10,20,25,15,40,25,10],'Matte portrait':[15,-5,-10,-10,40,30,10,30,15,8],'Crisp product':[0,0,30,5,0,0,0,0,0,0],
    'Noir':[0,0,60,-100,5,0,0,0,0,20],'Silver gelatin':[5,0,40,-100,10,30,15,40,10,25],'Selenium tone':[-10,0,35,-100,8,280,30,30,10,18],
    'Sepia archive':[40,0,15,-100,25,30,40,40,40,22],'Platinum print':[15,0,20,-100,20,35,20,45,20,14],'Cyan print':[-30,0,15,-100,10,200,60,195,30,12],
    'Infrared pink':[20,-60,20,20,5,330,30,300,30,10],'Cross process':[-15,-25,35,30,5,180,40,60,40,12],'Lomo pop':[10,-10,45,40,0,200,25,50,30,16],
    'Polaroid fade':[20,-10,-20,-15,45,180,25,50,25,14],'Expired roll':[35,-20,-10,-5,40,160,35,40,40,25],'Super 8 home':[40,-5,20,10,25,30,25,45,30,30],
    'VHS memory':[10,-10,-10,25,25,200,20,330,15,30],'Camcorder 98':[0,-15,15,20,15,210,15,40,10,22],'Digicam 2004':[-15,-5,25,20,5,200,15,190,10,12],
    'Phone night':[-20,0,15,-10,10,230,30,40,25,20],'Cinema warm':[30,5,30,-5,5,195,35,35,35,10],'Cinema cool':[-30,0,35,-15,5,200,45,40,20,10],
    'Blockbuster':[0,0,40,10,0,185,50,30,45,8],'Thriller green':[-5,-30,35,-25,8,150,35,80,15,12],'Horror bleach':[-15,-10,50,-60,5,180,20,60,10,18],
    'Romance pastel':[15,-5,-25,-15,40,320,20,40,25,8],'Western dust':[50,5,30,-30,15,30,35,40,40,16],'Sci-fi steel':[-40,-5,40,-40,5,200,50,190,20,10],
    'Cyber dusk':[-10,-25,35,15,5,260,45,320,35,10],'Vaporwave haze':[0,-35,-10,10,30,280,35,330,35,10],'Retro arcade':[0,-15,40,45,0,250,30,330,30,8],
    'Kodachrome-free slide':[15,-5,40,25,0,220,25,30,30,10],'Velvet green':[-5,-25,30,30,0,140,25,60,20,8],'Tropical':[25,-10,30,45,0,170,25,40,30,6],
    'Autumn':[45,5,25,20,8,20,30,35,40,10],'Winter morning':[-40,0,5,-30,25,210,30,45,15,8],'Spring bloom':[10,-15,10,20,20,320,15,60,20,6],
    'Overexposed':[10,0,-30,-10,55,40,10,50,15,8],'Underexposed mood':[-10,0,30,-20,0,220,40,30,10,14],'High key white':[5,0,-35,-20,50,0,0,40,10,4],
    'Low key amber':[50,5,55,-10,0,20,45,35,40,14],'Duotone red':[30,10,45,-80,5,0,60,20,40,10],'Duotone blue':[-40,0,45,-80,5,220,60,200,30,10],
    'Emerald':[-15,-35,30,20,5,160,40,140,20,8],'Rose gold':[30,-20,10,-15,20,340,25,30,40,8],'Copper':[55,5,30,-25,10,20,45,30,45,12],
    'Ice queen':[-65,5,25,-40,15,200,45,190,30,6],'Smoky jazz':[30,0,35,-55,15,30,30,35,30,20],'Nightclub':[-10,-30,45,20,0,270,50,320,40,10],
    'Sunset strip':[45,-15,30,25,5,280,25,30,45,8],'Sea glass':[-30,-10,-10,-10,30,175,35,160,25,8],'Desert night':[-35,5,25,-30,5,230,45,35,30,14],
    'Old map':[40,0,5,-45,35,35,35,45,40,20],'Newsprint':[10,0,25,-100,25,0,0,45,15,30],'Blueprint':[-60,0,30,-100,10,215,80,205,50,8],
    'Chlorophyll':[-10,-45,25,35,5,130,30,90,25,8],'Magenta shift':[0,-50,20,15,10,300,30,320,30,10],'Bronze statue':[45,0,40,-50,10,30,50,40,50,12],
    'Antique silver':[0,0,25,-80,30,210,20,40,20,22],'Clean skin':[10,-5,5,-5,10,25,5,30,15,4],'Deep shadows':[0,0,55,-10,0,220,30,40,15,10]
  };
  for(const [name,g] of Object.entries(GRADES)){
    const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
    defineModule({id:'grade_'+slug,family:'Grade',name:name.replace('Kodak-free ','').replace('Kodachrome-free ',''),description:'Colour grade: '+(g[0]>15?'warm':g[0]<-15?'cool':'neutral')+(g[3]<=-100?' monochrome':'')+(g[4]>25?', faded':'')+(g[2]>30?', punchy contrast':g[2]<-10?', soft contrast':''),params:gradeParams(g),frag:gradeFrag});
  }

  /* ---- Palette: gradient maps from procedural palettes ---- */
  const palFrag=SS+LIB+`
vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float l=iL(c);l=clamp((l-.5)*(1.+u_con/100.)+.5,0.,1.);
  float t=l*(u_spread/100.)+u_shift/100.+uTime*u_speed/1000.;vec3 o=iPalette(t,u_seed,u_hue);o=mix(o,o*(.4+l*.9),u_shade/100.);
  return vec4(clamp(mix(c,o,u_amt/100.),0.,1.),1.);}`;
  const PAL=['Aurora','Ember','Lagoon','Orchid','Citrus','Abyss','Saffron','Glacier','Fig','Moss','Dune','Candy','Storm','Rust','Peacock','Lilac',
    'Volcano','Mint','Plum','Honey','Cobalt','Coral','Sage','Indigo','Tangerine','Slate','Rosewood','Pistachio','Midnight','Apricot','Jade','Mauve',
    'Sunflower','Teal','Garnet','Pewter','Marigold','Lavender','Pine','Flamingo','Ochre','Sapphire','Clay','Seafoam','Wine','Lemon','Cedar','Iris',
    'Copperleaf','Frost','Berry','Olive','Neptune','Peach','Charcoal','Lotus','Topaz','Kelp','Blush','Thunder'];
  PAL.forEach((name,i)=>{
    defineModule({id:'pal_'+name.toLowerCase(),family:'Palette',name:name+' map',description:'Gradient map from a procedural palette; change the seed for a new one',
      params:[rng('amt','Strength',0,100,100,'Map',true),rng('seed','Palette seed',0,999,(i*61+13)%1000,'Map',true,1),rng('hue','Hue shift',0,360,(i*47)%360,'Map',true,1),
        rng('spread','Spread',10,300,80+(i*13)%120,'Advanced'),rng('shift','Offset',0,100,(i*17)%100,'Advanced'),rng('con','Contrast',-100,100,10,'Advanced'),
        rng('shade','Keep shading',0,100,35,'Advanced'),rng('speed','Cycle speed',0,100,0,'Advanced')],frag:palFrag});
  });
}
