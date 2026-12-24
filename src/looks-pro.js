/* Pro looks: physically minded grades, film stocks, optics, blurs, paint, print, glass and display effects.
   Every one is single pass with range, choice, switch or colour controls only, so the Effects page and Studio's live effects
   both offer them (Studio picks up any look that fits that shape). Helper names carry a "p" prefix so they never clash with
   the shared shader library (luma, lum, vnoise, fbm, sobel…). */
export function installLooksPro(c){
  const {defineModule,SS}=c;
  const M=(d)=>defineModule({...d,frag:SS+PRO+d.frag});

  /* ---------------- colour and tone ---------------- */
  M({id:'whitebal',family:'Color',name:'White Balance',description:'Warm or cool the light by colour temperature, then correct green or magenta tint',
    params:[{k:'temp',label:'Temperature',min:-100,max:100,def:0,sec:'Balance',hero:true},{k:'tint',label:'Tint',min:-100,max:100,def:0,sec:'Balance',hero:true},{k:'keep',label:'Keep brightness',min:0,max:100,def:100,sec:'Balance',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=pLin(texture(uSrc,uv).rgb);float l0=pY(c);
  vec3 k=pKelvin(6500.-u_temp*38.);k/=pKelvin(6500.);c/=k;c*=vec3(1.,1.+u_tint/100.*-.18,1.);
  c*=mix(1.,l0/max(pY(c),1e-4),u_keep/100.);return vec4(clamp(pGam(c),0.,1.),1.);}`});

  M({id:'vibrance',family:'Color',name:'Vibrance',description:'Boost muted colours first while protecting skin and already saturated areas',
    params:[{k:'vib',label:'Vibrance',min:-100,max:100,def:35,sec:'Colour',hero:true},{k:'sat',label:'Saturation',min:-100,max:100,def:0,sec:'Colour',hero:true},{k:'skin',label:'Protect skin',min:0,max:100,def:60,sec:'Colour',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;vec3 k=pOk(c);float ch=length(k.yz);
  float sk=pSkin(c)*u_skin/100.;float v=u_vib/100.*(1.-smoothstep(0.,.22,ch))*(1.-sk*.8);
  k.yz*=max(0.,1.+v*1.4+u_sat/100.);return vec4(clamp(pOkInv(k),0.,1.),1.);}`});

  M({id:'shadhi',family:'Color',name:'Shadows and Highlights',description:'Recover detail in dark and bright areas using the local light level',
    params:[{k:'sh',label:'Shadows',min:-100,max:100,def:40,sec:'Recover',hero:true},{k:'hi',label:'Highlights',min:-100,max:100,def:-35,sec:'Recover',hero:true},{k:'rad',label:'Radius',min:0,max:100,def:45,sec:'Recover',hero:true},
      {k:'col',label:'Colour correction',min:0,max:100,def:50,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float R=(4.+u_rad/100.*40.)*S;float b=pDiscL(uv,R);
  float sm=1.-smoothstep(.0,.55,b),hm=smoothstep(.45,1.,b);float l=luma(c);
  float t=l+u_sh/100.*.45*sm*(1.-l)+u_hi/100.*.45*hm*l;t=clamp(t,0.,1.);
  vec3 o=c*(t/max(l,1e-3));o=mix(vec3(t),o,mix(1.,1.+(u_sh/100.)*sm*.4,u_col/100.));return vec4(clamp(o,0.,1.),1.);}`});

  M({id:'dehaze',family:'Color',name:'Dehaze',description:'Cut through haze and fog by estimating the airlight, or add atmosphere with negative values',
    params:[{k:'amt',label:'Amount',min:-100,max:100,def:45,sec:'Air',hero:true},{k:'rad',label:'Radius',min:0,max:100,def:40,sec:'Air',hero:true},{k:'sat',label:'Colour',min:0,max:100,def:40,sec:'Air',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;vec2 px=1./uRes;float R=(3.+u_rad/100.*16.)*S;float dk=1.;
  for(int i=0;i<16;i++){vec2 o=pGolden(i,16)*R*px;vec3 s=texture(uSrc,uv+o).rgb;dk=min(dk,min(s.r,min(s.g,s.b)));}
  float a=u_amt/100.;vec3 A=vec3(.92,.94,.97);
  if(a>=0.){float t=max(1.-a*.92*dk,.12);c=(c-A)/t+A;c=mix(vec3(luma(c)),c,1.+a*u_sat/100.*.4);}
  else{float f=-a*.55*(1.-luma(c)*.5);c=mix(c,A,f);}
  return vec4(clamp(c,0.,1.),1.);}`});

  M({id:'colorbal',family:'Color',name:'Colour Balance',description:'Push shadows, midtones and highlights toward any hue, like grading wheels',
    params:[{k:'shh',label:'Shadow hue',min:0,max:360,def:205,step:1,sec:'Shadows',hero:true},{k:'sha',label:'Shadow amount',min:0,max:100,def:30,sec:'Shadows',hero:true},
      {k:'hih',label:'Highlight hue',min:0,max:360,def:40,step:1,sec:'Highlights',hero:true},{k:'hia',label:'Highlight amount',min:0,max:100,def:25,sec:'Highlights'},
      {k:'mih',label:'Midtone hue',min:0,max:360,def:30,step:1,sec:'Midtones'},{k:'mia',label:'Midtone amount',min:0,max:100,def:0,sec:'Midtones'},{k:'keep',t:'b',label:'Preserve luminosity',def:true,sec:'Midtones'}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float l=luma(c);
  float ws=pow(1.-l,2.),wh=pow(l,2.),wm=1.-ws-wh;
  vec3 o=c+(pHue(u_shh)-.5)*u_sha/100.*.35*ws+(pHue(u_mih)-.5)*u_mia/100.*.3*max(wm,0.)+(pHue(u_hih)-.5)*u_hia/100.*.3*wh;
  if(u_keep>.5)o*=l/max(luma(o),1e-3);return vec4(clamp(o,0.,1.),1.);}`});

  M({id:'duotone',family:'Color',name:'Duotone',description:'Map the picture onto two inks with real contrast control',
    params:[{k:'a',t:'color',label:'Shadow ink',def:'#1b1f3a',sec:'Inks',hero:true},{k:'b',t:'color',label:'Highlight ink',def:'#f3c98b',sec:'Inks',hero:true},{k:'con',label:'Contrast',min:-100,max:100,def:15,sec:'Inks',hero:true},
      {k:'mix',label:'Mix with original',min:0,max:100,def:0,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float l=luma(c);l=clamp((l-.5)*(1.+u_con/100.)+.5,0.,1.);
  vec3 o=pGam(mix(pLin(u_a),pLin(u_b),l));return vec4(mix(o,c,u_mix/100.),1.);}`});

  M({id:'posterize',family:'Color',name:'Posterize',description:'Reduce each channel to a few flat levels, with optional soft steps',
    params:[{k:'n',label:'Levels',min:2,max:16,def:5,step:1,sec:'Levels',hero:true},{k:'soft',label:'Soft steps',min:0,max:100,def:0,sec:'Levels',hero:true},{k:'pre',label:'Smooth first',min:0,max:100,def:30,sec:'Levels',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=mix(texture(uSrc,uv).rgb,pDisc(uv,3.*S),u_pre/100.);float n=u_n-1.;vec3 x=c*n,f=floor(x),r=x-f;
  float w=u_soft/100.*.5;vec3 s=smoothstep(.5-w-.001,.5+w+.001,r);return vec4(clamp((f+s)/n,0.,1.),1.);}`});

  M({id:'mattefade',family:'Color',name:'Matte Fade',description:'Lift the blacks and roll the whites for a printed matte finish',
    params:[{k:'lift',label:'Lift blacks',min:0,max:100,def:40,sec:'Fade',hero:true},{k:'roll',label:'Roll whites',min:0,max:100,def:25,sec:'Fade',hero:true},{k:'tone',label:'Shadow tone',min:-100,max:100,def:20,sec:'Fade',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float lo=u_lift/100.*.16,hi=1.-u_roll/100.*.12;
  vec3 o=lo+c*(hi-lo);o+=vec3(-.02,.0,.03)*u_tone/100.*(1.-luma(c));return vec4(clamp(o,0.,1.),1.);}`});

  /* ---------------- film stocks ---------------- */
  M({id:'kodachrome',family:'Film',name:'Slide Film K',description:'Classic slide film: dense blacks, deep blue skies and warm, saturated reds',
    params:[{k:'amt',label:'Strength',min:0,max:100,def:85,sec:'Stock',hero:true},{k:'con',label:'Contrast',min:0,max:100,def:55,sec:'Stock',hero:true},{k:'grain',label:'Grain',min:0,max:100,def:18,sec:'Stock',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c0=texture(uSrc,uv).rgb,c=c0;
  c=vec3(dot(c,vec3(1.12,-.08,-.04)),dot(c,vec3(-.04,1.06,-.02)),dot(c,vec3(-.06,-.12,1.18)));
  c=pFilmCurve(c,.9+u_con/100.*.9);c*=vec3(1.03,.99,.95);c=mix(vec3(luma(c)),c,1.12);
  c=pGrain(c,uv,u_grain,1.2);return vec4(clamp(mix(c0,c,u_amt/100.),0.,1.),1.);}`});

  M({id:'velvia',family:'Film',name:'Slide Film V',description:'Vivid landscape slide film with rich greens, magenta-leaning shadows and punch',
    params:[{k:'amt',label:'Strength',min:0,max:100,def:80,sec:'Stock',hero:true},{k:'sat',label:'Saturation',min:0,max:100,def:65,sec:'Stock',hero:true},{k:'grain',label:'Grain',min:0,max:100,def:10,sec:'Stock',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c0=texture(uSrc,uv).rgb;vec3 k=pOk(c0);k.yz*=1.+u_sat/100.*.7;k.y+=.012*(1.-k.x);
  vec3 c=pOkInv(k);c=pFilmCurve(c,1.25);c=pGrain(c,uv,u_grain,1.);return vec4(clamp(mix(c0,c,u_amt/100.),0.,1.),1.);}`});

  M({id:'cinestill',family:'Film',name:'Tungsten 800',description:'Night cinema film: cool tungsten balance with red halation glowing around every light',
    params:[{k:'hal',label:'Halation',min:0,max:100,def:65,sec:'Stock',hero:true},{k:'spread',label:'Spread',min:0,max:100,def:50,sec:'Stock',hero:true},{k:'grain',label:'Grain',min:0,max:100,def:30,sec:'Stock',hero:true},
      {k:'thr',label:'Light threshold',min:0,max:100,def:62,sec:'Advanced'},{k:'cool',label:'Tungsten balance',min:0,max:100,def:45,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;vec2 px=1./uRes;float R=(6.+u_spread/100.*34.)*S;float t=u_thr/100.;vec3 h=vec3(0.);float W=0.;
  for(int i=0;i<40;i++){vec2 o=pGolden(i,40);float r=length(o);vec3 s=texture(uSrc,uv+o*R*px).rgb;float w=exp(-r*r*2.);h+=max(s-t,0.)*w;W+=w;}
  h/=W;float e=dot(h,vec3(.4,.4,.2))/(1.-t+.01);
  vec3 o=c*mix(vec3(1.),vec3(.9,.98,1.12),u_cool/100.);o=pFilmCurve(o,1.1);
  o+=vec3(1.,.22,.08)*e*u_hal/100.*1.6+vec3(1.,.55,.3)*e*u_hal/100.*.25;
  o=pGrain(o,uv,u_grain,1.4);return vec4(clamp(o,0.,1.),1.);}`});

  M({id:'pushbw',family:'Film',name:'Pushed Mono',description:'High-speed black and white pushed two stops: gritty grain and hard blacks',
    params:[{k:'push',label:'Push',min:0,max:100,def:60,sec:'Mono',hero:true},{k:'grain',label:'Grain',min:0,max:100,def:55,sec:'Mono',hero:true},{k:'flt',t:'c',label:'Filter',opts:['None','Yellow','Red','Green'],def:1,sec:'Mono',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;int f=int(u_flt+.5);vec3 w=f==1?vec3(.45,.5,.05):f==2?vec3(.8,.2,0.):f==3?vec3(.15,.75,.1):vec3(.3,.59,.11);
  float l=dot(c,w)*(1.+u_push/100.*.6);l=pFilmCurve(vec3(l),1.+u_push/100.*1.2).x;
  vec3 o=pGrain(vec3(l),uv,u_grain,1.8);o=vec3(luma(o));return vec4(clamp(o,0.,1.),1.);}`});

  M({id:'bleachbp',family:'Film',name:'Bleach Bypass',description:'Skip the bleach: silver stays in the print for low colour and hard, metallic contrast',
    params:[{k:'amt',label:'Strength',min:0,max:100,def:70,sec:'Process',hero:true},{k:'con',label:'Contrast',min:0,max:100,def:55,sec:'Process',hero:true},{k:'grain',label:'Grain',min:0,max:100,def:12,sec:'Process',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float l=luma(c);vec3 b=vec3(l);
  vec3 ov=mix(2.*c*b,1.-2.*(1.-c)*(1.-b),step(.5,b));vec3 o=mix(c,ov,u_amt/100.);o=mix(vec3(luma(o)),o,1.-u_amt/100.*.55);
  o=pFilmCurve(o,1.+u_con/100.);o=pGrain(o,uv,u_grain,1.);return vec4(clamp(o,0.,1.),1.);}`});

  M({id:'infrared',family:'Film',name:'Infrared',description:'False-colour infrared film: foliage turns pink and red, skies go deep',
    params:[{k:'amt',label:'Strength',min:0,max:100,def:80,sec:'Infrared',hero:true},{k:'glow',label:'Foliage glow',min:0,max:100,def:45,sec:'Infrared',hero:true},{k:'mode',t:'c',label:'Film',opts:['Colour','Mono'],def:0,sec:'Infrared',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float veg=clamp((c.g-max(c.r,c.b))*3.+.2,0.,1.);float ir=clamp(c.g*1.1+veg*.5*u_glow/100.,0.,1.);
  vec3 col=vec3(ir,c.r*.9,c.g*.55+c.b*.25);col.r+=veg*.25;vec3 mono=vec3(clamp(ir*1.1-c.b*.25,0.,1.));
  vec3 o=u_mode>.5?mono:col;vec3 b=pDisc(uv,8.*S);o+=max(b.g-.55,0.)*u_glow/100.*.5;return vec4(clamp(mix(c,o,u_amt/100.),0.,1.),1.);}`});

  M({id:'emulsion',family:'Film',name:'Film Emulsion Grain',description:'Real film grain: dye clouds that peak in the midtones, with size, roughness and colour',
    params:[{k:'amt',label:'Amount',min:0,max:100,def:35,sec:'Grain',hero:true},{k:'size',label:'Size',min:0,max:100,def:35,sec:'Grain',hero:true},{k:'col',label:'Colour',min:0,max:100,def:25,sec:'Grain',hero:true},
      {k:'rough',label:'Roughness',min:0,max:100,def:50,sec:'Advanced'},{k:'anim',t:'b',label:'Animate',def:true,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float sz=(.7+u_size/100.*2.6)*S;vec2 p=uv*uRes/sz;float fr=u_anim>.5?floor(uTime*24.):0.;
  vec3 n;for(int k=0;k<3;k++){float fk=float(k);vec2 q=p+fr*vec2(17.3,9.1)+fk*31.7;n[k]=(vnoise(q)-.5)*.7+(vnoise(q*2.13+5.)-.5)*.3*(.5+u_rough/100.)+(h21(floor(q*1.7))-.5)*.25*u_rough/100.;}
  float m=(n.r+n.g+n.b)/3.;n=mix(vec3(m),n,u_col/100.);float l=luma(c);float resp=.35+2.4*l*(1.-l);
  vec3 o=c+n*u_amt/100.*.38*resp;return vec4(clamp(o,0.,1.),1.);}`});

  /* ---------------- light and optics ---------------- */
  M({id:'bloom',family:'Light',name:'Bloom',description:'Bright areas spill light across the frame with a soft knee, like a real lens and sensor',
    params:[{k:'amt',label:'Intensity',min:0,max:100,def:45,sec:'Bloom',hero:true},{k:'thr',label:'Threshold',min:0,max:100,def:60,sec:'Bloom',hero:true},{k:'rad',label:'Radius',min:0,max:100,def:50,sec:'Bloom',hero:true},
      {k:'tint',t:'color',label:'Tint',def:'#fff3e6',sec:'Advanced'},{k:'knee',label:'Soft knee',min:0,max:100,def:50,sec:'Advanced'}],
    frag:`vec3 pBright(vec3 s){float b=max(s.r,max(s.g,s.b)),t=u_thr/100.,k=t*u_knee/100.+1e-4;float r=clamp(b-t+k,0.,2.*k);r=r*r/(4.*k);return s*max(r,b-t)/max(b,1e-4);}
vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;vec2 px=1./uRes;float R=(8.+u_rad/100.*70.)*S;vec3 acc=vec3(0.);float W=0.;
  for(int i=0;i<48;i++){vec2 o=pGolden(i,48);float r=length(o);float w=exp(-r*r*3.)+.15*exp(-r*r*.6);acc+=pBright(texture(uSrc,uv+o*R*px).rgb)*w;W+=w;}
  vec3 b=acc/W*u_tint*u_amt/100.*2.2;return vec4(clamp(1.-(1.-c)*(1.-b),0.,1.),1.);}`});

  M({id:'orton',family:'Light',name:'Orton Glow',description:'The dreamy landscape technique: a sharp frame blended with an overexposed soft copy',
    params:[{k:'amt',label:'Glow',min:0,max:100,def:45,sec:'Glow',hero:true},{k:'rad',label:'Softness',min:0,max:100,def:50,sec:'Glow',hero:true},{k:'dark',label:'Deepen',min:0,max:100,def:35,sec:'Glow',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;vec3 b=pDisc(uv,(6.+u_rad/100.*30.)*S);b=1.-(1.-b)*(1.-b);
  vec3 o=mix(c,b*c*1.2,u_dark/100.*.6);o=1.-(1.-o)*(1.-b*u_amt/100.*.75);return vec4(clamp(o,0.,1.),1.);}`});

  M({id:'godrays',family:'Light',name:'Light Rays',description:'Volumetric shafts of light streaming from a bright point through the scene',
    params:[{k:'x',label:'Source X',min:0,max:100,def:50,sec:'Rays',hero:true},{k:'y',label:'Source Y',min:0,max:100,def:20,sec:'Rays',hero:true},{k:'amt',label:'Intensity',min:0,max:100,def:55,sec:'Rays',hero:true},
      {k:'len',label:'Length',min:0,max:100,def:60,sec:'Advanced'},{k:'thr',label:'Threshold',min:0,max:100,def:55,sec:'Advanced'},{k:'tint',t:'color',label:'Colour',def:'#ffe2b0',sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;vec2 s=vec2(u_x,100.-u_y)/100.;vec2 d=(uv-s)*(u_len/100.*.9+.05)/48.;vec2 p=uv;float dec=1.,acc=0.;
  float j=ign(uv*uRes);p-=d*j;for(int i=0;i<48;i++){p-=d;float l=luma(texture(uSrc,p).rgb);acc+=max(l-u_thr/100.,0.)*dec;dec*=.965;}
  acc/=48.;return vec4(clamp(c+u_tint*acc*u_amt/100.*9.,0.,1.),1.);}`});

  M({id:'flare',family:'Light',name:'Lens Flare',description:'A photographic flare from one light: halo, ghosts and a starburst',
    params:[{k:'x',label:'Light X',min:0,max:100,def:72,sec:'Flare',hero:true},{k:'y',label:'Light Y',min:0,max:100,def:24,sec:'Flare',hero:true},{k:'amt',label:'Intensity',min:0,max:100,def:60,sec:'Flare',hero:true},
      {k:'ghost',label:'Ghosts',min:0,max:100,def:55,sec:'Advanced'},{k:'star',label:'Starburst',min:0,max:100,def:45,sec:'Advanced'},{k:'warm',label:'Warmth',min:0,max:100,def:55,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float ar=uRes.x/uRes.y;vec2 L=vec2(u_x,100.-u_y)/100.;vec2 p=(uv-L)*vec2(ar,1.);float r=length(p);
  vec3 tint=mix(vec3(.85,.92,1.),vec3(1.,.82,.6),u_warm/100.);float a=atan(p.y,p.x);
  vec3 f=tint*(exp(-r*14.)*1.4+exp(-r*3.)*.18);f+=tint*pow(max(0.,cos(a*6.))*1.,40.)*exp(-r*4.)*u_star/100.*1.2;
  float ring=exp(-pow((r-.32)*28.,2.))*.12;f+=vec3(.6,.8,1.)*ring;vec2 axis=vec2(.5)-L;
  for(int i=1;i<6;i++){float fi=float(i);vec2 g=L+axis*(fi*.42);float gs=.02+.03*h11(fi*7.3);float gd=length((uv-g)*vec2(ar,1.));
    vec3 gc=.5+.5*cos(fi*1.7+vec3(0.,2.,4.));f+=gc*smoothstep(gs,gs*.6,gd)*.12*u_ghost/100.;}
  return vec4(clamp(c+f*u_amt/100.*1.4,0.,1.),1.);}`});

  M({id:'reallens',family:'Optical',name:'Real Lens',description:'Barrel distortion, lateral colour fringing, corner softness and natural light falloff',
    params:[{k:'dist',label:'Distortion',min:-100,max:100,def:20,sec:'Lens',hero:true},{k:'ca',label:'Colour fringing',min:0,max:100,def:35,sec:'Lens',hero:true},{k:'fall',label:'Light falloff',min:0,max:100,def:45,sec:'Lens',hero:true},
      {k:'soft',label:'Corner softness',min:0,max:100,def:30,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){float ar=uRes.x/uRes.y;vec2 p=(uv-.5)*vec2(ar,1.);float r2=dot(p,p);float k=u_dist/100.*.22;
  vec2 q=p*(1.+k*r2);float ca=u_ca/100.*.012*r2;vec2 bq=q*(1.+ca),rq=q*(1.-ca);
  vec2 to=vec2(1./ar,1.);vec2 u0=q*to+.5,ur=rq*to+.5,ub=bq*to+.5;float bl=u_soft/100.*r2*10.*S;
  vec3 c=vec3(pSoftAt(ur,bl).r,pSoftAt(u0,bl).g,pSoftAt(ub,bl).b);
  float th=atan(sqrt(r2)*.9);float fo=pow(cos(th),4.);c*=mix(1.,fo,u_fall/100.*1.6);
  if(u0.x<0.||u0.y<0.||u0.x>1.||u0.y>1.)c=vec3(0.);return vec4(clamp(c,0.,1.),1.);}`});

  M({id:'lensblur',family:'Blur',name:'Lens Blur',description:'Optical bokeh: bright points open into round discs instead of smudging, with a focus area',
    params:[{k:'rad',label:'Blur',min:0,max:100,def:45,sec:'Bokeh',hero:true},{k:'hi',label:'Bright bokeh',min:0,max:100,def:60,sec:'Bokeh',hero:true},{k:'focus',t:'c',label:'Focus',opts:['Whole frame','Centre','Bottom band'],def:0,sec:'Bokeh',hero:true},
      {k:'fsize',label:'Focus size',min:0,max:100,def:35,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){vec2 px=1./uRes;float m=1.;int f=int(u_focus+.5);float fs=u_fsize/100.*.5;
  if(f==1)m=smoothstep(fs,fs+.25,length((uv-.5)*vec2(uRes.x/uRes.y,1.)));if(f==2)m=smoothstep(fs*.5,fs*.5+.2,abs(uv.y-.3));
  float R=u_rad/100.*36.*S*m;vec3 acc=vec3(0.);float W=0.;
  for(int i=0;i<64;i++){vec2 o=pGolden(i,64);vec3 s=texture(uSrc,uv+o*R*px).rgb;float w=1.+pow(luma(s),4.)*u_hi/100.*24.;acc+=s*w;W+=w;}
  return vec4(clamp(acc/W,0.,1.),1.);}`});

  M({id:'motionblur',family:'Blur',name:'Motion Blur',description:'Blur along one direction, as if the camera or subject moved during the exposure',
    params:[{k:'ang',label:'Angle',min:0,max:180,def:0,step:1,sec:'Motion',hero:true},{k:'dist',label:'Distance',min:0,max:100,def:35,sec:'Motion',hero:true},{k:'shut',t:'c',label:'Shutter',opts:['Even','Front','Rear'],def:0,sec:'Motion',hero:true}],
    frag:`vec4 fx(vec2 uv){float a=radians(u_ang);vec2 d=vec2(cos(a),sin(a))*u_dist/100.*80.*S/uRes;vec3 acc=vec3(0.);float W=0.;int sh=int(u_shut+.5);float j=ign(uv*uRes)-.5;
  for(int i=0;i<40;i++){float t=(float(i)+j)/39.-.5;float w=sh==1?1.-t-.5+.3:sh==2?t+.5+.3:1.;acc+=texture(uSrc,uv+d*t).rgb*w;W+=w;}
  return vec4(acc/W,1.);}`});

  M({id:'spinblur',family:'Blur',name:'Spin Blur',description:'Rotational blur around a point, like a spinning wheel or a twisted lens',
    params:[{k:'amt',label:'Angle',min:0,max:100,def:25,sec:'Spin',hero:true},{k:'x',label:'Centre X',min:0,max:100,def:50,sec:'Spin',hero:true},{k:'y',label:'Centre Y',min:0,max:100,def:50,sec:'Spin',hero:true}],
    frag:`vec4 fx(vec2 uv){float ar=uRes.x/uRes.y;vec2 C=vec2(u_x,100.-u_y)/100.;vec2 p=(uv-C)*vec2(ar,1.);float A=u_amt/100.*.6;vec3 acc=vec3(0.);float j=ign(uv*uRes)-.5;
  for(int i=0;i<40;i++){float t=((float(i)+j)/39.-.5)*A;float cs=cos(t),sn=sin(t);vec2 q=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs);acc+=texture(uSrc,q/vec2(ar,1.)+C).rgb;}
  return vec4(acc/40.,1.);}`});

  M({id:'denoise',family:'Blur',name:'Denoise',description:'Edge-aware smoothing that removes sensor noise but keeps outlines sharp',
    params:[{k:'amt',label:'Strength',min:0,max:100,def:50,sec:'Noise',hero:true},{k:'rad',label:'Radius',min:0,max:100,def:40,sec:'Noise',hero:true},{k:'det',label:'Keep detail',min:0,max:100,def:35,sec:'Noise',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;vec2 px=1./uRes;float R=(1.5+u_rad/100.*7.)*S;float sig=.02+u_amt/100.*.14;vec3 acc=c;float W=1.;
  for(int i=0;i<32;i++){vec2 o=pGolden(i,32);vec3 s=texture(uSrc,uv+o*R*px).rgb;vec3 dd=s-c;float w=exp(-dot(dd,dd)/(sig*sig))*exp(-dot(o,o)*1.5);acc+=s*w;W+=w;}
  vec3 o=acc/W;o=mix(o,c,u_det/100.*.5);return vec4(o,1.);}`});

  /* ---------------- paint and drawing ---------------- */
  M({id:'oilpaint',family:'Paint',name:'Oil Paint',description:'Anisotropic Kuwahara filter: flat, directional brush strokes that keep edges',
    params:[{k:'rad',label:'Brush size',min:1,max:100,def:35,sec:'Paint',hero:true},{k:'sharp',label:'Stroke sharpness',min:0,max:100,def:60,sec:'Paint',hero:true},{k:'relief',label:'Paint relief',min:0,max:100,def:30,sec:'Paint',hero:true}],
    frag:`vec4 fx(vec2 uv){vec2 px=1./uRes;float R=(2.+u_rad/100.*9.)*S;vec3 m[4];vec3 s2[4];float n[4];
  for(int k=0;k<4;k++){m[k]=vec3(0.);s2[k]=vec3(0.);n[k]=0.;}
  for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){vec2 o=vec2(float(x),float(y))/4.;if(dot(o,o)>1.05)continue;vec3 s=texture(uSrc,uv+o*R*px).rgb;
    if(o.x>=0.&&o.y>=0.){m[0]+=s;s2[0]+=s*s;n[0]+=1.;}if(o.x<=0.&&o.y>=0.){m[1]+=s;s2[1]+=s*s;n[1]+=1.;}
    if(o.x>=0.&&o.y<=0.){m[2]+=s;s2[2]+=s*s;n[2]+=1.;}if(o.x<=0.&&o.y<=0.){m[3]+=s;s2[3]+=s*s;n[3]+=1.;}}
  vec3 acc=vec3(0.);float W=0.;float qk=1.+u_sharp/100.*14.;
  for(int k=0;k<4;k++){vec3 mu=m[k]/max(n[k],1.);vec3 v=abs(s2[k]/max(n[k],1.)-mu*mu);float sg=v.r+v.g+v.b;float w=1./(1.+pow(sg*255.,qk*.5));acc+=mu*w;W+=w;}
  vec3 o=acc/W;vec2 g=sobel(uSrc,uv,px*R*.5);o+=(g.x+g.y)*u_relief/100.*.35;return vec4(clamp(o,0.,1.),1.);}`});

  M({id:'watercolor',family:'Paint',name:'Watercolour',description:'Pigment pooling at edges, soft bleeding washes and cold-press paper texture',
    params:[{k:'wash',label:'Wash',min:0,max:100,def:55,sec:'Paint',hero:true},{k:'edge',label:'Edge darkening',min:0,max:100,def:55,sec:'Paint',hero:true},{k:'paper',label:'Paper',min:0,max:100,def:50,sec:'Paint',hero:true},
      {k:'bleed',label:'Bleed',min:0,max:100,def:40,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){vec2 px=1./uRes;vec2 w=(vec2(vnoise(uv*uRes/(40.*S)),vnoise(uv*uRes/(40.*S)+9.))-.5)*u_bleed/100.*14.*S*px;
  vec3 b=pDisc(uv+w,(2.+u_wash/100.*10.)*S);vec3 c=floor(b*6.+.5)/6.;c=mix(b,c,.35);
  float e=length(sobel(uSrc,uv+w,px*2.*S));c*=1.-smoothstep(.02,.25,e)*u_edge/100.*.45;
  c=mix(c,1.-(1.-c)*.85,.25);vec3 pap=paperLook(uv*uRes/S,vec3(1.,.985,.96),u_paper/100.,u_paper/100.*.6);
  float g=vnoise(uv*uRes/(2.5*S));c*=pap*(1.-(g-.5)*u_paper/100.*.12);return vec4(clamp(c,0.,1.),1.);}`});

  M({id:'pencil',family:'Paint',name:'Pencil Sketch',description:'Graphite drawing from the photo: dodge-blend lines with directional hatching',
    params:[{k:'line',label:'Line weight',min:0,max:100,def:50,sec:'Pencil',hero:true},{k:'hatch',label:'Hatching',min:0,max:100,def:45,sec:'Pencil',hero:true},{k:'col',label:'Keep colour',min:0,max:100,def:0,sec:'Pencil',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float l=luma(c);float b=luma(pDisc(uv,(2.+u_line/100.*8.)*S));
  float d=clamp(l/max(b,1e-3),0.,1.);d=pow(d,1.+u_line/100.*4.);vec2 p=uv*uRes/S;
  float h1=smoothstep(.35,.55,abs(fract((p.x+p.y)*.18)-.5)*2.+vnoise(p*.3)*.4),h2=smoothstep(.35,.55,abs(fract((p.x-p.y)*.18)-.5)*2.+vnoise(p*.31+3.)*.4);
  float sh=1.-(1.-h1)*smoothstep(.55,.2,l)*u_hatch/100.-(1.-h2)*smoothstep(.3,.05,l)*u_hatch/100.;
  float g=clamp(d*sh,0.,1.)*(.95+vnoise(p*1.7)*.05);vec3 o=vec3(g)*vec3(.98,.97,.95);o=mix(o,o*mix(vec3(1.),c/max(l,.05),.6),u_col/100.);return vec4(clamp(o,0.,1.),1.);}`});

  M({id:'crosshatch',family:'Lines',name:'Crosshatch',description:'Ink engraving made of crossing lines whose density follows the tone',
    params:[{k:'sp',label:'Line spacing',min:2,max:30,def:7,sec:'Lines',hero:true},{k:'ang',label:'Angle',min:0,max:180,def:45,step:1,sec:'Lines',hero:true},{k:'w',label:'Line width',min:0,max:100,def:45,sec:'Lines',hero:true},
      {k:'ink',t:'color',label:'Ink',def:'#151515',sec:'Colour'},{k:'paper',t:'color',label:'Paper',def:'#f4efe6',sec:'Colour'}],
    frag:`float pLine(vec2 p,float a,float sp,float t){float cs=cos(a),sn=sin(a);float v=abs(fract((p.x*cs+p.y*sn)/sp)-.5)*2.;return smoothstep(t-.12,t+.12,v);}
vec4 fx(vec2 uv){float l=luma(pDisc(uv,1.2*S));vec2 p=uv*uRes/S;float a=radians(u_ang);float w=u_w/100.;float ink=1.;
  ink*=mix(1.,pLine(p,a,u_sp,1.-w*(1.-l)),step(l,.85));ink*=mix(1.,pLine(p,a+1.5708,u_sp,1.-w*(1.-l)*.9),step(l,.6));
  ink*=mix(1.,pLine(p,a+.785,u_sp*.8,1.-w*(1.-l)*.8),step(l,.38));ink*=mix(1.,pLine(p,a-.785,u_sp*.7,1.-w*(1.-l)*.8),step(l,.18));
  return vec4(mix(u_ink,u_paper,ink),1.);}`});

  /* ---------------- print and texture ---------------- */
  M({id:'offset',family:'Print',name:'Offset Print',description:'Four-colour halftone with rotated screens, dot gain, misregistration and paper',
    params:[{k:'size',label:'Dot size',min:2,max:40,def:7,sec:'Print',hero:true},{k:'mis',label:'Misregistration',min:0,max:100,def:20,sec:'Print',hero:true},{k:'paper',label:'Paper',min:0,max:100,def:45,sec:'Print',hero:true},
      {k:'gain',label:'Dot gain',min:0,max:100,def:35,sec:'Advanced'}],
    frag:`float pDot(vec2 p,float a,float sz,float v,float g){float cs=cos(a),sn=sin(a);vec2 q=mat2(cs,-sn,sn,cs)*p/sz;vec2 f=fract(q)-.5;float r=sqrt(clamp(v*(1.+g*.4),0.,1.))*.7071;return smoothstep(r+.06,r-.06,length(f));}
vec4 fx(vec2 uv){vec2 p=uv*uRes/S;vec2 m=vec2(1.,-.6)*u_mis/100.*3.*S/uRes;float g=u_gain/100.;
  vec3 a=texture(uSrc,uv+m).rgb,b=texture(uSrc,uv-m).rgb,d=texture(uSrc,uv).rgb;
  float k=1.-max(d.r,max(d.g,d.b));float C=(1.-a.r-k)/max(1.-k,1e-3),Mg=(1.-d.g-k)/max(1.-k,1e-3),Y=(1.-b.b-k)/max(1.-k,1e-3);
  float cD=pDot(p,.2618,u_size,C,g),mD=pDot(p,1.309,u_size,Mg,g),yD=pDot(p,0.,u_size,Y,g),kD=pDot(p,.7854,u_size,k,g);
  vec3 pap=paperLook(p,vec3(.97,.955,.93),u_paper/100.,u_paper/100.*.7);vec3 o=pap*(1.-cD*vec3(1.,.15,0.)*.95)*(1.-mD*vec3(.05,1.,.15)*.9)*(1.-yD*vec3(0.,.05,1.)*.9)*(1.-kD*.92);
  return vec4(clamp(o,0.,1.),1.);}`});

  M({id:'emboss',family:'Print',name:'Emboss',description:'Raised relief lit from one side, in grey or keeping the picture colour',
    params:[{k:'ang',label:'Light angle',min:0,max:360,def:135,step:1,sec:'Relief',hero:true},{k:'depth',label:'Depth',min:0,max:100,def:55,sec:'Relief',hero:true},{k:'col',label:'Keep colour',min:0,max:100,def:0,sec:'Relief',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float a=radians(u_ang);vec2 d=vec2(cos(a),sin(a))*1.5*S/uRes;
  float e=luma(texture(uSrc,uv-d).rgb)-luma(texture(uSrc,uv+d).rgb);float g=.5+e*u_depth/100.*4.;vec3 o=mix(vec3(g),c*(g+.5),u_col/100.);return vec4(clamp(o,0.,1.),1.);}`});

  M({id:'crystal',family:'Pixel',name:'Crystallize',description:'Break the picture into irregular cells of flat colour, like stained glass',
    params:[{k:'size',label:'Cell size',min:4,max:120,def:26,sec:'Cells',hero:true},{k:'edge',label:'Lead lines',min:0,max:100,def:35,sec:'Cells',hero:true},{k:'jit',label:'Irregularity',min:0,max:100,def:80,sec:'Cells',hero:true}],
    frag:`vec4 fx(vec2 uv){vec2 p=uv*uRes/(u_size*S);vec2 i=floor(p);float d1=9.,d2=9.;vec2 best=vec2(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(float(x),float(y));vec2 s=g+.5+(h22(g)-.5)*u_jit/100.;float d=length(p-s);if(d<d1){d2=d1;d1=d;best=s;}else if(d<d2)d2=d;}
  vec3 c=texture(uSrc,best*u_size*S/uRes).rgb;float e=smoothstep(0.,.08+u_edge/100.*.1,d2-d1);c*=mix(1.,e,u_edge/100.);return vec4(c,1.);}`});

  M({id:'hexmosaic',family:'Pixel',name:'Hex Mosaic',description:'Large hexagonal tiles, each the average colour beneath it',
    params:[{k:'size',label:'Tile size',min:4,max:120,def:22,sec:'Tiles',hero:true},{k:'gap',label:'Gap',min:0,max:100,def:10,sec:'Tiles',hero:true},{k:'bevel',label:'Bevel',min:0,max:100,def:25,sec:'Tiles',hero:true}],
    frag:`vec4 fx(vec2 uv){vec2 p=uv*uRes/(u_size*S);vec2 r=vec2(1.,1.732);vec2 h=r*.5;vec2 a=mod(p,r)-h,b=mod(p-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;vec2 ctr=p-g;
  vec3 c=texture(uSrc,ctr*u_size*S/uRes).rgb;vec2 q=abs(g);float e=max(dot(q,normalize(vec2(1.,1.732))),q.x);float edge=smoothstep(.5,.5-u_gap/100.*.15-.005,e);
  c*=1.+(g.y-g.x)*u_bevel/100.*.6;return vec4(clamp(c*edge,0.,1.),1.);}`});

  M({id:'paper',family:'Print',name:'Paper Texture',description:'Print onto fibrous paper: tooth, fibres and a slight warm tone',
    params:[{k:'tooth',label:'Tooth',min:0,max:100,def:45,sec:'Paper',hero:true},{k:'fiber',label:'Fibres',min:0,max:100,def:40,sec:'Paper',hero:true},{k:'tone',t:'color',label:'Paper colour',def:'#f6f1e7',sec:'Paper',hero:true}],
    frag:`vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;vec3 p=paperLook(uv*uRes/S,u_tone,u_tooth/100.,u_fiber/100.);return vec4(clamp(c*p,0.,1.),1.);}`});

  /* ---------------- glass and distortion ---------------- */
  M({id:'reeded',family:'Warp',name:'Reeded Glass',description:'Fluted glass panel: vertical ribs that refract and repeat the picture behind',
    params:[{k:'w',label:'Rib width',min:4,max:120,def:28,sec:'Glass',hero:true},{k:'ref',label:'Refraction',min:0,max:100,def:55,sec:'Glass',hero:true},{k:'ang',label:'Angle',min:0,max:180,def:0,step:1,sec:'Glass',hero:true},
      {k:'frost',label:'Frost',min:0,max:100,def:20,sec:'Advanced'},{k:'shine',label:'Highlights',min:0,max:100,def:35,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){float a=radians(u_ang);vec2 dir=vec2(cos(a),sin(a));vec2 p=uv*uRes/S;float t=dot(p,dir)/(u_w);float f=fract(t)-.5;
  float off=f*u_ref/100.*u_w*1.6;vec2 q=uv+dir*off*S/uRes;vec3 c=u_frost>0.?pDisc(q,u_frost/100.*5.*S):texture(uSrc,q).rgb;
  float sh=pow(max(0.,1.-abs(f+.22)*6.),3.)*u_shine/100.*.35;c=c*(1.-abs(f)*.12)+sh;return vec4(clamp(c,0.,1.),1.);}`});

  M({id:'frosted',family:'Warp',name:'Frosted Glass',description:'Sandblasted glass: fine scattering refraction and a soft milky veil',
    params:[{k:'amt',label:'Scatter',min:0,max:100,def:45,sec:'Glass',hero:true},{k:'milk',label:'Milkiness',min:0,max:100,def:25,sec:'Glass',hero:true},{k:'grain',label:'Grain size',min:0,max:100,def:30,sec:'Glass',hero:true}],
    frag:`vec4 fx(vec2 uv){vec2 px=1./uRes;float gs=(1.+u_grain/100.*6.)*S;vec3 acc=vec3(0.);
  for(int i=0;i<12;i++){vec2 n=h22(floor(uv*uRes/gs)+float(i)*13.1)-.5;acc+=texture(uSrc,uv+n*u_amt/100.*28.*S*px).rgb;}
  vec3 c=acc/12.;c=mix(c,vec3(.93,.95,.97),u_milk/100.*.4);return vec4(clamp(c,0.,1.),1.);}`});

  M({id:'wave',family:'Warp',name:'Wave',description:'Sine wave displacement in one or both directions',
    params:[{k:'amp',label:'Amplitude',min:0,max:100,def:25,sec:'Wave',hero:true},{k:'len',label:'Wavelength',min:2,max:100,def:30,sec:'Wave',hero:true},{k:'dir',t:'c',label:'Direction',opts:['Horizontal','Vertical','Both'],def:0,sec:'Wave',hero:true},
      {k:'spd',label:'Animate',min:0,max:100,def:0,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){float L=u_len/100.*.4+.01;float A=u_amp/100.*.03;float t=uTime*u_spd/100.*4.;int d=int(u_dir+.5);vec2 o=vec2(0.);
  if(d!=1)o.x=sin(uv.y/L*6.283+t)*A;if(d!=0)o.y=sin(uv.x/L*6.283*uRes.y/uRes.x+t)*A;return vec4(texture(uSrc,uv+o).rgb,1.);}`});

  M({id:'polar',family:'Warp',name:'Polar Coordinates',description:'Wrap the picture into a circle, or unwrap a circle into a strip',
    params:[{k:'mode',t:'c',label:'Mode',opts:['Rectangular to polar','Polar to rectangular'],def:0,sec:'Polar',hero:true},{k:'rot',label:'Rotate',min:0,max:360,def:0,step:1,sec:'Polar',hero:true},{k:'zoom',label:'Zoom',min:50,max:200,def:100,sec:'Polar',hero:true}],
    frag:`vec4 fx(vec2 uv){float ar=uRes.x/uRes.y;vec2 q;if(u_mode<.5){vec2 p=(uv-.5)*vec2(ar,1.)*100./u_zoom;float a=atan(p.y,p.x)+radians(u_rot);q=vec2(fract(a/6.2832+.5),1.-clamp(length(p)*2.,0.,1.));}
  else{float a=(uv.x-.5)*6.2832-radians(u_rot);float r=(1.-uv.y)*.5*u_zoom/100.;q=vec2(cos(a),sin(a))*r/vec2(ar,1.)+.5;}
  return vec4(texture(uSrc,q).rgb,1.);}`});

  /* ---------------- signal and display ---------------- */
  M({id:'blockglitch',family:'Glitch',name:'Block Glitch',description:'A digital tape with a bad patch: runs of blocks keep an old, coarse piece of the picture until the next clean frame',
    params:[{k:'amt',label:'Corruption',min:0,max:100,def:45,sec:'Glitch',hero:true},{k:'size',label:'Block size',min:4,max:120,def:32,sec:'Glitch',hero:true},{k:'rgb',label:'Wrong colour',min:0,max:100,def:35,sec:'Glitch',hero:true},
      {k:'spd',label:'Speed',min:0,max:100,def:40,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){vec2 bs=vec2(u_size)*S/uRes,b=floor(uv/bs);float t=uTime*(.25+u_spd/40.),vx=0.;vec3 c=texture(uSrc,uv).rgb;
  /* errors come in runs along a row, start at a random block and stay until the picture refreshes */
  for(int i=0;i<3;i++){float q=float(i),e=floor(t+q*.37+h21(vec2(b.y,q))),r=h21(vec2(b.y*1.7+q*13.,e+uSeed)),a=u_amt/100.;if(r>a*.42)continue;
    float n=1./bs.x,s=floor(h21(vec2(e,b.y+q))*n),l=2.+floor(pow(h21(vec2(b.y,e+4.)),2.)*n*.7*(.4+a));if(b.x<s||b.x>s+l)continue;
    vec2 mv=(vec2(h21(vec2(b.y,e+7.)),h21(vec2(b.y+3.,e+8.)))-.5)*vec2(7.,3.)*bs;float det=h21(b+e*3.1);
    vec2 g=det>.55?vec2(8.):det>.2?vec2(3.):vec2(1.),f=fract(uv/bs),fq=(floor(f*g)+.5)/g;vec2 p=(b+fq)*bs+mv;vec3 o=vec3(0.);for(int k=0;k<4;k++)o+=texture(uSrc,clamp(p+bs/g*vec2(k%2==0?-.25:.25,k<2?-.25:.25),0.,1.)).rgb;o*=.25;
    /* the leftover fine detail of the block shows as a faint cosine pattern, the way real codecs fail */
    o+=.05*cos(3.14159*(f.x+.06)*floor(1.+h21(b+e)*6.))*cos(3.14159*(f.y+.06)*floor(1.+h21(b.yx+e)*5.));
    float y=dot(o,vec3(.299,.587,.114));vec2 cr=(vec2(h21(vec2(b.y,e+21.)),h21(vec2(b.y,e+22.)))-.5)*u_rgb/100.*.5;c=mix(o,vec3(y),.25*u_rgb/100.)+vec3(cr.x,-.3*cr.x-.3*cr.y,cr.y);}
  return vec4(clamp(c,0.,1.),1.);}`});

  M({id:'lcd',family:'Hardware',name:'LCD Subpixels',description:'Seen up close: red, green and blue stripes, the pixel grid and screen glare',
    params:[{k:'size',label:'Pixel size',min:3,max:40,def:9,sec:'Screen',hero:true},{k:'grid',label:'Pixel grid',min:0,max:100,def:55,sec:'Screen',hero:true},{k:'glow',label:'Brightness',min:0,max:100,def:55,sec:'Screen',hero:true},
      {k:'layout',t:'c',label:'Layout',opts:['Stripes','Triad'],def:0,sec:'Advanced'}],
    frag:`vec4 fx(vec2 uv){float sz=u_size*S;vec2 p=uv*uRes/sz;vec2 cell=floor(p);if(u_layout>.5)p.y+=step(1.,mod(cell.x,2.))*.5;cell=floor(p);vec2 f=fract(p);
  vec3 c=texture(uSrc,(cell+.5)*sz/uRes).rgb;float sub=floor(f.x*3.);vec3 m=sub<.5?vec3(1.,0.,0.):sub<1.5?vec3(0.,1.,0.):vec3(0.,0.,1.);
  float fx3=fract(f.x*3.);float g=smoothstep(0.,.12,fx3)*smoothstep(1.,.88,fx3)*smoothstep(0.,.1,f.y)*smoothstep(1.,.9,f.y);g=mix(1.,g,u_grid/100.);
  vec3 o=c*m*g*(1.6+u_glow/100.*1.6);o+=c*.08;return vec4(clamp(o,0.,1.),1.);}`});
}

/* Shared helpers, prefixed so they never collide with the common shader library. */
const PRO=`
vec3 pLin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec3 pGam(vec3 c){return pow(max(c,0.),vec3(1./2.2));}
float pY(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 pHue(float h){return clamp(abs(mod(h/60.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
vec2 pGolden(int i,int n){float r=sqrt((float(i)+.5)/float(n));float a=float(i)*2.39996;return vec2(cos(a),sin(a))*r;}
vec3 pDisc(vec2 uv,float R){vec2 px=1./uRes;vec3 a=vec3(0.);for(int i=0;i<24;i++)a+=texture(uSrc,uv+pGolden(i,24)*R*px).rgb;return a/24.;}
float pDiscL(vec2 uv,float R){vec2 px=1./uRes;float a=0.;for(int i=0;i<24;i++)a+=dot(texture(uSrc,uv+pGolden(i,24)*R*px).rgb,vec3(.299,.587,.114));return a/24.;}
vec3 pSoftAt(vec2 uv,float R){if(R<.3)return texture(uSrc,uv).rgb;vec2 px=1./uRes;vec3 a=vec3(0.);for(int i=0;i<12;i++)a+=texture(uSrc,uv+pGolden(i,12)*R*px).rgb;return a/12.;}
vec3 pOk(vec3 c){c=pLin(c);float l=.4122214708*c.r+.5363325363*c.g+.0514459929*c.b,m=.2119034982*c.r+.6806995451*c.g+.1073969566*c.b,s=.0883024619*c.r+.2817188376*c.g+.6299787005*c.b;
  l=pow(max(l,0.),1./3.);m=pow(max(m,0.),1./3.);s=pow(max(s,0.),1./3.);
  return vec3(.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s);}
vec3 pOkInv(vec3 k){float l=k.x+.3963377774*k.y+.2158037573*k.z,m=k.x-.1055613458*k.y-.0638541728*k.z,s=k.x-.0894841775*k.y-1.291485548*k.z;l*=l*l;m*=m*m;s*=s*s;
  return pGam(vec3(4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s));}
float pSkin(vec3 c){return smoothstep(.02,.08,c.r-c.g)*smoothstep(0.,.05,c.g-c.b)*(1.-smoothstep(.3,.45,c.r-c.g));}
vec3 pKelvin(float k){float t=k/100.;vec3 c;c.r=t<=66.?1.:clamp(1.292936*pow(t-60.,-.1332047),0.,1.);
  c.g=t<=66.?clamp(.3900816*log(t)-.6318414,0.,1.):clamp(1.1298909*pow(t-60.,-.0755148),0.,1.);c.b=t>=66.?1.:t<=19.?0.:clamp(.5432068*log(t-10.)-1.1962541,0.,1.);return pLin(c);}
vec3 pFilmCurve(vec3 c,float k){vec3 x=clamp(c,0.,1.);vec3 s=x*x*(3.-2.*x);return clamp(mix(x,s,k*.6),0.,1.);}
vec3 pGrain(vec3 c,vec2 uv,float amt,float sz){if(amt<=0.)return c;vec2 p=uv*uRes/(sz*S);float fr=floor(uTime*24.);float n=(vnoise(p+fr*13.7)-.5)*.75+(vnoise(p*2.1+fr*5.3)-.5)*.35;
  float l=dot(c,vec3(.299,.587,.114));return c+n*amt/100.*.3*(.3+2.6*l*(1.-l));}
`;
