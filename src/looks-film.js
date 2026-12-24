/* Screens, lenses, weather and print: single-pass looks with plain controls, so the Effects page and Studio's live effects both offer them.
   Helper names carry a "k" prefix so they never clash with the shared shader library. */
export function installLooksFilm(c) {
  const {defineModule,SS} = c, r = (k,label,min,max,def,sec,hero) => ({k,label,min,max,def,sec,...(hero ? {hero:true} : {})}), M = d => defineModule({...d,frag:SS+KIT+d.frag});

  /* ---- optics ---- */
  M({id:'kpetzval',family:'Optical',name:'Swirl Lens',description:'An old portrait lens: a sharp middle and a background that swirls around it',
    params:[r('swirl','Swirl',0,100,55,'Lens',1),r('blur','Blur',0,100,50,'Lens',1),r('sharp','Sharp area',5,90,35,'Lens',1),r('x','Centre X',0,100,50,'Position'),r('y','Centre Y',0,100,50,'Position'),r('fall','Dark edges',0,100,35,'Lens')],
    frag:`vec4 fx(vec2 uv){vec2 as=vec2(uRes.x/uRes.y,1.),c=vec2(u_x,100.-u_y)/100.,d=(uv-c)*as;float l=length(d),k=smoothstep(u_sharp/140.,u_sharp/140.+.55,l);
  float arc=k*u_swirl/100.*.32,rad=k*u_blur/100.*.03;vec3 a=vec3(0.);float w=0.;vec2 n=l>1e-4?d/l:vec2(1.,0.);
  for(int i=0;i<28;i++){vec2 g=kGold(i,28);float t=g.x*arc;vec2 q=mat2(cos(t),sin(t),-sin(t),cos(t))*d+n*g.y*rad;vec3 s=kLin(texture(uSrc,clamp(c+q/as,0.,1.)).rgb);float b=1.+4.*pow(kY(s),3.);a+=s*b;w+=b;}
  vec3 o=a/w;o*=1.-u_fall/100.*smoothstep(.35,1.05,l);return vec4(kGam(o),1.);}`});
  M({id:'kbokeh',family:'Optical',name:'Shaped Bokeh',description:'Highlights open into hexagons, hearts, stars or rings',
    params:[{k:'shape',label:'Shape',t:'c',opts:['Hexagon','Heart','Star','Ring'],def:0,sec:'Lens',hero:true},r('size','Size',1,100,45,'Lens',1),r('bright','Highlights',0,100,65,'Lens',1),r('keep','Keep sharp picture',0,100,25,'Lens'),r('turn','Turn',0,360,0,'Lens')],
    frag:`float kShape(vec2 p){float a=atan(p.y,p.x),l=length(p);int s=int(u_shape+.5);
  if(s==0){float h=cos(mod(a,1.0472)-.5236);return step(l*h,.82);}if(s==1){vec2 q=vec2(abs(p.x),p.y+.12)*1.25;return step(q.x*q.x+pow(q.y-.75*sqrt(q.x),2.),.62);}
  if(s==2){return step(l,.42+.5*pow(abs(cos(a*2.5+1.5708*3.)),3.));}return step(l,.95)*step(.62,l);}
  vec4 fx(vec2 uv){vec2 px=1./uRes;float R=u_size*.42*S,t=u_turn*.0174533;mat2 m=mat2(cos(t),sin(t),-sin(t),cos(t));vec3 a=vec3(0.),h=vec3(0.);float w=0.;
  for(int y=-6;y<=6;y++)for(int x=-6;x<=6;x++){vec2 p=vec2(x,y)/6.;if(kShape(m*p)<.5)continue;vec3 s=kLin(texture(uSrc,uv+p*R*px).rgb);float k=1.+u_bright*.4*smoothstep(.45,.95,kY(s));a+=s*k;w+=k;h=max(h,s*smoothstep(.55,.95,kY(s)));}
  vec3 o=a/max(w,1.)+h*u_bright/100.*.5;o=mix(o,kLin(texture(uSrc,uv).rgb),u_keep/100.*(1.-smoothstep(.2,.9,kY(o))));return vec4(kGam(o),1.);}`});
  M({id:'kstar',family:'Light',name:'Star Filter',description:'Bright points throw long crossed rays, like a glass filter with fine lines',
    params:[{k:'rays',label:'Rays',t:'c',opts:['4','6','8'],def:0,sec:'Star',hero:true},r('len','Length',0,100,45,'Star',1),r('amt','Strength',0,100,70,'Star',1),r('thr','Only brighter than',20,99,74,'Star'),r('turn','Turn',0,180,20,'Star'),r('hue','Rainbow',0,100,30,'Star')],
    frag:`vec4 fx(vec2 uv){vec3 b=kLin(texture(uSrc,uv).rgb),o=vec3(0.);vec2 px=S/uRes;int n=2+int(u_rays+.5);float L=6.+u_len*3.2,th=u_thr/100.;
  for(int k=0;k<n;k++){float a=u_turn*.0174533+3.14159*float(k)/float(n);vec2 d=vec2(cos(a),sin(a))*px*L/18.;for(int i=-18;i<=18;i++){float t=abs(float(i))/18.;vec3 s=kLin(texture(uSrc,uv+d*float(i)).rgb);s*=smoothstep(th*th,1.,kY(s));vec3 tint=mix(vec3(1.),.35+1.3*kHue(t*300.),u_hue/100.*smoothstep(.1,.5,t));o+=s*tint*pow(max(0.,1.-t),2.6);}}
  return vec4(kGam(b+o*u_amt/100.*.45),1.);}`});
  M({id:'kmacro',family:'Optical',name:'Magnifier',description:'A thick glass lens on the picture, with real edge distortion, colour split and a shine',
    params:[r('zoom','Zoom',10,400,120,'Glass',1),r('size','Size',5,60,24,'Glass',1),r('x','X',0,100,50,'Glass',1),r('y','Y',0,100,50,'Glass',1),r('split','Colour split',0,100,30,'Glass'),r('shade','Shadow',0,100,60,'Glass')],
    frag:`vec4 fx(vec2 uv){vec2 as=vec2(uRes.x/uRes.y,1.),c=vec2(u_x,100.-u_y)/100.,d=(uv-c)*as;float R=u_size/100.,l=length(d)/R;vec3 b=texture(uSrc,uv).rgb;
  if(l>1.){float s=smoothstep(1.5,1.,length((uv-c)*as+vec2(-.02,.03))/R);return vec4(b*(1.-s*u_shade/200.),1.);}
  float bend=1.+.9*pow(l,5.),z=1./(1.+u_zoom/100.);vec3 o;for(int i=0;i<3;i++){float q=z*bend*(1.+(float(i)-1.)*u_split/100.*.09*l*l);o[i]=texture(uSrc,clamp(c+d/as*q,0.,1.))[i];}
  float rim=smoothstep(.93,.985,l);vec2 n=d/R;o=mix(o,vec3(.12,.12,.13)+.75*pow(max(0.,dot(normalize(vec3(n,.5)),normalize(vec3(-.5,.6,.6)))),6.),rim);o+=.22*smoothstep(.75,.2,length(n-vec2(-.38,.45))*1.6)*(1.-rim);return vec4(clamp(o,0.,1.),1.);}`});

  /* ---- weather and air ---- */
  M({id:'ksnow',family:'Light',name:'Snowfall',description:'Layers of falling snow with depth and wind',
    params:[r('amt','Amount',0,100,60,'Snow',1),r('size','Flake size',5,100,35,'Snow',1),r('wind','Wind',-100,100,25,'Snow',1),r('speed','Speed',0,100,40,'Snow'),r('cold','Cold light',0,100,35,'Snow')],
    frag:`vec4 fx(vec2 uv){vec3 b=texture(uSrc,uv).rgb;b=mix(b,b*vec3(.86,.95,1.12)+.03,u_cold/100.);vec2 as=vec2(uRes.x/uRes.y,1.);float o=0.;
  for(int i=0;i<6;i++){float f=float(i),z=3.+f*2.6;vec2 p=uv*as*z*(1.6-u_size/100.);p.y+=uTime*u_speed/100.*(1.6+f*.22);p.x-=uTime*u_wind/100.*(1.+f*.2)+sin(p.y*1.3+f*2.)*.25;
   vec2 g=floor(p),q=fract(p)-.5;vec2 h=kHash2(g+f*17.3);if(h.x>.25+u_amt/100.*.7)continue;vec2 j=(kHash2(g+f*5.1+3.)-.5)*.62;float r=(.05+.1*h.y)*(1.-f*.08);o+=smoothstep(r,r*mix(.15,.75,f/5.),length(q-j))*(1.-f*.1);}
  return vec4(b+(1.-b)*clamp(o,0.,1.)*.92,1.);}`});
  M({id:'khaze',family:'Optical',name:'Heat Haze',description:'Air shimmering over hot ground',
    params:[r('amt','Shimmer',0,100,45,'Heat',1),r('size','Ripple size',5,100,35,'Heat',1),r('top','Rises to',0,100,65,'Heat',1),r('speed','Speed',0,100,45,'Heat'),r('warm','Warmth',0,100,20,'Heat')],
    frag:`vec4 fx(vec2 uv){float k=smoothstep(u_top/100.,max(0.,u_top/100.-.6),uv.y),t=uTime*u_speed/40.;vec2 p=uv*vec2(uRes.x/uRes.y,1.)*(34.-u_size*.28);p.y-=t*2.;
  vec2 d=vec2(vnoise(p)-.5,vnoise(p*1.1+31.)-.5)+.5*vec2(vnoise(p*2.3+7.)-.5,vnoise(p*2.1+53.)-.5);vec2 q=uv+d*k*u_amt/100.*.022;vec3 c=texture(uSrc,q).rgb;c=mix(c,c*vec3(1.1,1.,.86)+vec3(.03,.012,0.),k*u_warm/100.);return vec4(clamp(c,0.,1.),1.);}`});
  M({id:'kunder',family:'Light',name:'Underwater',description:'Depth, drifting light patterns and colour that fades with distance',
    params:[r('depth','Depth',0,100,50,'Water',1),r('caus','Light pattern',0,100,55,'Water',1),r('wave','Sway',0,100,35,'Water',1),r('hue','Water colour',0,100,45,'Water'),r('dust','Floating dust',0,100,35,'Water'),r('speed','Speed',0,100,40,'Water')],
    frag:`float kCaus(vec2 p,float t){float a=1.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<3;i++){p=m*p*1.32+vec2(t*.3,t*.22)+sin(p.yx*1.7+t*.7)*.34;vec2 q=abs(fract(p)-.5);a=min(a,length(q)*1.5);}return pow(1.-a,6.);}
  vec4 fx(vec2 uv){float t=uTime*u_speed/60.;vec2 q=uv+vec2(sin(uv.y*9.+t*2.),cos(uv.x*7.+t*1.6))*u_wave/100.*.008;vec3 c=kLin(texture(uSrc,clamp(q,0.,1.)).rgb);float d=u_depth/100.;vec3 w=mix(vec3(.02,.16,.13),vec3(.01,.09,.24),u_hue/100.);
  c*=exp(-d*vec3(2.6,.55,.34));c=mix(c,w*(.45+uv.y),d*.55);vec2 p=uv*vec2(uRes.x/uRes.y,1.);c+=c*kCaus(p*5.,t)*u_caus/100.*4.+w*kCaus(p*5.,t)*u_caus/100.*.7*uv.y;
  for(int i=0;i<3;i++){vec2 g=p*(14.+float(i)*9.)+vec2(t*.4,-t*.3);vec2 h=kHash2(floor(g)+float(i)*9.);c+=.3*u_dust/100.*step(.86,h.x)*smoothstep(.12,.0,length(fract(g)-.2-h.y*.6));}return vec4(kGam(c),1.);}`});
  M({id:'kfogl',family:'Light',name:'Drifting Fog',description:'Banks of fog that move through the lower part of the picture',
    params:[r('amt','Amount',0,100,60,'Fog',1),r('high','Height',5,100,60,'Fog',1),r('size','Bank size',5,100,55,'Fog',1),r('speed','Drift',0,100,30,'Fog'),{k:'tone',label:'Colour',t:'color',def:'#cfd6dc',sec:'Fog'}],
    frag:`vec4 fx(vec2 uv){vec3 b=texture(uSrc,uv).rgb;vec2 p=uv*vec2(uRes.x/uRes.y,1.)*(7.-u_size*.055);float t=uTime*u_speed/300.;float n=fbm(p+vec2(t*2.,0.)+.7*vec2(fbm(p*1.7-t),fbm(p*1.3+t+4.)));float k=smoothstep(u_high/100.+.25,u_high/100.-.45,uv.y+(n-.5)*.35);return vec4(mix(b,u_tone,clamp(k*smoothstep(.15,.85,n)*u_amt/70.,0.,1.)),1.);}`});

  /* ---- screens ---- */
  M({id:'kcrtmac',family:'Hardware',name:'Slot Mask Monitor',description:'A close look at an arcade tube: red, green and blue slots, scan beams that swell with light, and curved glass',
    params:[r('cell','Slot size',2,16,5,'Tube',1),r('beam','Beam width',10,100,55,'Tube',1),r('glow','Glow',0,100,45,'Tube',1),r('curve','Curve',0,100,30,'Glass'),r('edge','Dark edge',0,100,40,'Glass')],
    frag:`vec4 fx(vec2 uv){vec2 q=uv*2.-1.;q*=1.+dot(q.yx,q.yx)*u_curve/100.*.09;q=q*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec4(0.,0.,0.,1.);float s=u_cell*S;vec2 p=q*uRes,g=vec2(3.*s,2.*s);float col=floor(p.x/g.x);
  vec2 r2=vec2(p.x,p.y+mod(col,2.)*g.y*.5),id=floor(r2/g),f=fract(r2/g);vec3 c=kLin(texture(uSrc,vec2((id.x+.5)*g.x,(id.y+.5)*g.y-mod(col,2.)*g.y*.5)/uRes).rgb);float l=kY(c);vec3 m=vec3(smoothstep(.17,.09,abs(f.x-.17)),smoothstep(.17,.09,abs(f.x-.5)),smoothstep(.17,.09,abs(f.x-.83)));
  float w=mix(.2,.5,u_beam/100.)*(.55+.65*sqrt(l));m*=smoothstep(w,w*.6,abs(f.y-.5));vec3 o=c*m*5.2+kSoft(q,s*3.)*u_glow/100.*.55;vec2 e=q*(1.-q);o*=mix(1.,smoothstep(0.,.045,e.x*e.y),u_edge/100.);return vec4(kGam(o),1.);}`});
  M({id:'koled',family:'Hardware',name:'Phone Pixels',description:'The diamond grid of a phone screen, seen through a loupe',
    params:[r('cell','Pixel size',3,40,12,'Screen',1),r('gap','Black between',0,100,45,'Screen',1),r('power','Brightness',50,400,240,'Screen',1)],
    frag:`vec4 fx(vec2 uv){float s=u_cell*S;vec2 p=uv*uRes/s,g=floor(p),f=fract(p)-.5;vec3 o=vec3(0.);float k=mix(.98,.45,u_gap/100.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=vec2(x,y);vec3 c=kLin(texture(uSrc,(g+n+.5)*s/uRes).rgb);vec2 d=f-n;o.g+=c.g*smoothstep(.27*k,.2*k,length(d));vec2 e=d-.5;float q=smoothstep(.42*k,.34*k,abs(e.x)+abs(e.y));if(mod(g.x+n.x+g.y+n.y,2.)<.5)o.r+=c.r*q*1.5;else o.b+=c.b*q*1.8;}
  return vec4(kGam(o*u_power/45.),1.);}`});
  M({id:'knixie',family:'Hardware',name:'Bulb Board',description:'Rows of small lamps that warm up with the picture',
    params:[r('cell','Lamp size',4,40,14,'Board',1),r('glow','Glow',0,100,55,'Board',1),r('color','Keep colour',0,100,15,'Board',1),r('flick','Flicker',0,100,15,'Board'),{k:'warm',label:'Lamp colour',t:'color',def:'#ffb45e',sec:'Board'}],
    frag:`vec4 fx(vec2 uv){float s=u_cell*S;vec2 p=uv*uRes/s,g=floor(p),f=fract(p)-.5;vec3 o=vec3(.004);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=vec2(x,y),h=kHash2(g+n);vec3 c=kLin(texture(uSrc,(g+n+.5)*s/uRes).rgb);float l=kY(c)*(1.-u_flick/100.*.5*step(.93,fract(h.x+floor(uTime*9.)*h.y)));float d=length(f-n);vec3 w=mix(kLin(u_warm)*l,c,u_color/100.)*1.5;
   if(x==0&&y==0)o+=.03*smoothstep(.44,.4,d)*smoothstep(.34,.4,d);o+=w*(smoothstep(.4,.05,d)*1.15+.55*u_glow/100.*exp(-d*d*3.2));o+=vec3(1.,.9,.7)*l*l*.7*smoothstep(.16,.02,d);}return vec4(kGam(o),1.);}`});
  M({id:'kthermalp',family:'Print',name:'Receipt Printer',description:'Heat-printed on cheap paper: rows of dots, a tired head and faded patches',
    params:[r('dot','Dot size',1,8,2,'Print',1),r('dark','Darkness',0,100,60,'Print',1),r('fade','Fading',0,100,35,'Print',1),r('lines','Dead dots in the head',0,100,25,'Print'),{k:'paper',label:'Paper',t:'color',def:'#f3efe4',sec:'Colour'},{k:'ink',label:'Ink',t:'color',def:'#26222b',sec:'Colour'}],
    frag:`vec4 fx(vec2 uv){float s=max(1.,u_dot*S);vec2 g=floor(uv*uRes/s);float l=luma(texture(uSrc,(g+.5)*s/uRes).rgb);vec2 h=kHash2(g);float b=kBayer(g);float on=step(l,b*.86+.07+(u_dark-50.)/170.);float worn=fbm(uv*vec2(3.,5.)+4.);on*=1.-u_fade/100.*smoothstep(.35,.8,worn)*.85;on*=1.-step(1.-u_lines/100.*.06,kHash2(vec2(g.x,3.)).x)*.9;on*=.86+.14*h.x;vec3 pa=u_paper*(.97+.03*h.y);return vec4(mix(pa,u_ink,on),1.);}`});

  /* ---- drawn and made ---- */
  M({id:'kclay',family:'Paint',name:'Clay Model',description:'The picture pressed into soft clay, with thumb marks and side light',
    params:[r('step','Lump size',4,60,20,'Clay',1),r('relief','Relief',0,100,60,'Clay',1),r('print','Thumb marks',0,100,35,'Clay',1),r('dir','Light from',0,360,130,'Light'),r('gloss','Shine',0,100,25,'Light')],
    frag:`vec3 kLump(vec2 p){float s=u_step*S;vec2 g=floor(p/s),b=vec2(0.);float d=9.,e=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=g+vec2(x,y),q=n+.15+.7*kHash2(n);float l=length(p/s-q);if(l<d){e=d;d=l;b=q;}else e=min(e,l);}return vec3(b*s,smoothstep(0.,.5,e-d));}
  float kH(vec2 p){vec3 l=kLump(p);float t=u_step*S;return sqrt(l.z)*.9+luma(texture(uSrc,l.xy/uRes).rgb)*.8+u_print/100.*.09*sin(length(p-l.xy+t*.4)/t*34.+vnoise(p/t*2.)*3.)*l.z;}
  vec4 fx(vec2 uv){vec2 p=uv*uRes;vec3 l=kLump(p);vec3 c=kSoft(l.xy/uRes,u_step*S*.35);c=mix(c,vec3(kY(c)),-.15);float e=1.2*S,h=kH(p);vec3 n=normalize(vec3(vec2(h-kH(p+vec2(e,0.)),h-kH(p+vec2(0.,e)))*u_relief/100.*5.,1.));float a=u_dir*.0174533;vec3 L=normalize(vec3(cos(a),sin(a),.9));float k=max(0.,dot(n,L));vec3 o=c*(.35+.95*k)*(.7+.3*l.z)+u_gloss/100.*.5*pow(max(0.,dot(n,normalize(L+vec3(0.,0.,1.)))),26.);return vec4(kGam(o),1.);}`});
  M({id:'kfelt',family:'Paint',name:'Needle Felt',description:'Built from short wool fibres that follow the shapes',
    params:[r('len','Fibre length',4,60,24,'Wool',1),r('thick','Fibre width',1,10,3,'Wool',1),r('mess','Messiness',0,100,45,'Wool',1),r('vary','Colour mix',0,100,40,'Wool')],
    frag:`vec4 fx(vec2 uv){vec2 p=uv*uRes;vec3 o=kLin(texture(uSrc,uv).rgb)*.5;float best=0.;float s=u_len*S*.5,w=u_thick*S*.5;for(int k=0;k<4;k++){vec2 off=kHash2(vec2(float(k),7.))*s;vec2 g=floor((p+off)/s);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=g+vec2(x,y),h=kHash2(n+float(k)*13.7),h2=kHash2(n*1.7+float(k)*3.1);vec2 c=(n+h)*s-off,e=2.*S/uRes,u=c/uRes;
    vec2 gr=vec2(luma(texture(uSrc,u+vec2(e.x,0.)).rgb)-luma(texture(uSrc,u-vec2(e.x,0.)).rgb),luma(texture(uSrc,u+vec2(0.,e.y)).rgb)-luma(texture(uSrc,u-vec2(0.,e.y)).rgb));float a=atan(gr.y,gr.x)+1.5708+(h2.x-.5)*6.28*u_mess/100.+(length(gr)<.02?vnoise(c/s*.3)*6.28:0.);vec2 d=p-c;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;d.y+=d.x*d.x/s*(h2.y-.5)*.8;float m=smoothstep(w,w*.35,abs(d.y))*smoothstep(s,s*.75,abs(d.x));float z=h.y+float(k);if(m*z>best){best=m*z;vec3 q=kLin(texture(uSrc,u).rgb);q*=1.+(h2.y-.5)*u_vary/100.;o=mix(o,q*(.72+.45*(1.-abs(d.y)/w)),m);}}}return vec4(kGam(o),1.);}`});
  M({id:'kbead',family:'Pixel',name:'Mosaic Stones',description:'Hand-cut stone pieces set in grout, following the edges of the picture',
    params:[r('size','Stone size',4,60,18,'Mosaic',1),r('grout','Grout',0,100,40,'Mosaic',1),r('tilt','Uneven setting',0,100,50,'Mosaic',1),r('gold','Gold pieces',0,100,12,'Mosaic'),{k:'line',label:'Grout colour',t:'color',def:'#2b2723',sec:'Mosaic'}],
    frag:`vec4 fx(vec2 uv){float s=u_size*S;vec2 p=uv*uRes,g=floor(p/s),id=vec2(0.);float d=9.,e=9.;vec2 at=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=g+vec2(x,y),q=n+.5+(kHash2(n)-.5)*.55;vec2 v=abs(p/s-q);float l=max(v.x,v.y)*.75+(v.x+v.y)*.25;if(l<d){e=d;d=l;id=n;at=q;}else e=min(e,l);}
  float w=.02+u_grout/100.*.2,m=smoothstep(w*.5,w,e-d);vec3 c=kLin(texture(uSrc,at*s/uRes).rgb);vec2 h=kHash2(id+5.),t=(h-.5)*u_tilt/100.;float k=1.+dot(t,vec2(.9,1.2))+.10*(vnoise(p/s*5.)-.5);float gd=step(1.-u_gold/100.,h.x)*smoothstep(.12,.4,kY(c));c=mix(c,vec3(.95,.62,.16)*(.35+kY(c)*1.3),gd);c=c*k+pow(max(0.,k-.55),7.)*(.12+gd*.7);vec3 o=mix(kLin(u_line)*(.8+.4*vnoise(p*.6)),c,m);return vec4(kGam(o),1.);}`});
  M({id:'kneonsign',family:'Light',name:'Neon Sign',description:'Edges bent into glass tubes, with a wall behind and a tube that sometimes fails',
    params:[r('thr','Detail',0,100,45,'Sign',1),r('glow','Glow',0,100,65,'Sign',1),r('wall','Wall',0,100,35,'Sign',1),r('hue','Colour shift',0,360,0,'Sign'),r('fail','Failing tube',0,100,15,'Sign')],
    frag:`float kE(vec2 u){vec2 e=2.2*S/uRes;float a=luma(kSoftG(u+vec2(e.x,0.))),b=luma(kSoftG(u-vec2(e.x,0.))),c=luma(kSoftG(u+vec2(0.,e.y))),d=luma(kSoftG(u-vec2(0.,e.y)));return smoothstep(.34-u_thr*.003,.42-u_thr*.003,length(vec2(a-b,c-d))*1.6);}
  vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;float z=floor(vnoise(uv*2.3+3.)*6.);vec3 col=kHue(z*58.+u_hue+20.);float on=1.-u_fail/100.*step(.8,fract(sin(z*12.9)*43758.5))*step(.45,fract(sin(floor(uTime*11.)*7.3+z)*4375.));float t=kE(uv),g=0.;for(int i=0;i<20;i++){vec2 k=kGold(i,20);g+=kE(uv+k*26.*S/uRes)*(1.-.5*length(k));}g/=14.;
  vec2 b=uv*uRes/(vec2(46.,17.)*S);b.x+=.5*mod(floor(b.y),2.);vec2 f=abs(fract(b)-.5);float br=smoothstep(.5,.46,f.x)*smoothstep(.5,.42,f.y);vec3 w=(vec3(.055,.045,.05)*(.6+.4*br)+kLin(c)*.06)*u_wall/50.;w+=w*col*g*u_glow/100.*14.*on;vec3 o=w+col*g*u_glow/100.*.55*on+t*(mix(col,vec3(1.),.62)*1.15*on+.03);return vec4(kGam(o),1.);}`});
}

/* Shared helpers */
const KIT = `
vec3 kLin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec3 kGam(vec3 c){return pow(clamp(c,0.,1.),vec3(1./2.2));}
float kY(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 kHue(float h){return clamp(abs(mod(h/60.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
vec2 kGold(int i,int n){float r=sqrt((float(i)+.5)/float(n)),a=float(i)*2.39996;return vec2(cos(a),sin(a))*r;}
vec2 kHash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 kSoft(vec2 uv,float R){vec3 a=vec3(0.);for(int i=0;i<12;i++)a+=kLin(texture(uSrc,uv+kGold(i,12)*R/uRes).rgb);return a/12.;}
vec3 kSoftG(vec2 uv){vec2 e=1.4*S/uRes;return (texture(uSrc,uv+e).rgb+texture(uSrc,uv-e).rgb+texture(uSrc,uv+vec2(e.x,-e.y)).rgb+texture(uSrc,uv+vec2(-e.x,e.y)).rgb)/4.;}
float kBayer(vec2 p){float v=0.;vec2 q=mod(p,8.);float s=32.;for(int i=0;i<3;i++){vec2 b=mod(floor(q/pow(2.,float(i))),2.);v+=(b.x+b.y-2.*b.x*b.y)*s+b.y*s*.5;s/=4.;}return (v+.5)/64.;}
`;
