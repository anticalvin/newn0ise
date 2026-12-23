/* Next looks: 48 effects, each with a mechanism of its own rather than another set of colours.
   Every one is single pass with range, choice, switch or colour controls, so Effects, Camera, Studio's live effects and the agent
   catalogue all get it from this one definition. Helper names carry an "n" prefix. Lengths are in S units (1/600 of the height)
   so a look is the same at preview size and at export size. uv.y points up. */
export function installLooksNext(c){
  const {defineModule,SS}=c;
  const r=(k,label,min,max,def,x={})=>({k,label,min,max,def,sec:x.sec||'Look',...x});
  const h=(k,label,min,max,def,x={})=>r(k,label,min,max,def,{hero:true,...x});
  const pick=(k,label,opts,def=0)=>({k,t:'c',label,opts,def,sec:'Look'});
  const ink=(k,label,def)=>({k,t:'color',label,def,sec:'Colour'});
  const M=(id,family,name,description,tags,params,frag)=>defineModule({id,family,name,description,tags,params,frag:SS+NEXT+frag});

  /* ---------------- print and paper ---------------- */
  M('newsprint','Print','Newspaper','Coarse black screen on yellowed newsprint, with the other side of the page showing through','press halftone paper vintage',
    [h('cell','Dot size',3,16,5.5,{step:.5}),h('age','Paper age',0,100,45),h('ghost','Show-through',0,100,30),r('con','Contrast',0,100,45),r('ang','Screen angle',0,90,45)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;float a=radians(u_ang);vec2 q=nRot(p,a)/u_cell,g=floor(q)+.5;vec2 s=nRot(g*u_cell,-a)*S/uRes;
  float l=nCon(luma(nT(s)),u_con/100.);float d=length(q-g)+(vnoise(p*1.3)-.5)*.16;float R=sqrt(1.-l)*.74;float k=smoothstep(R+.09,R-.09,d);
  float b=1.-luma(nT(vec2(1.-uv.x,uv.y)+vec2(.02,.01)));vec3 pa=mix(vec3(.95,.94,.91),vec3(.86,.78,.6),u_age/100.);
  pa=paperLook(p*1.6,pa,.35,.5);pa*=1.-u_ghost/100.*.28*smoothstep(.35,.9,b);return vec4(mix(pa,vec3(.09,.085,.08),k*.93),1.);}`);

  M('silkscreen','Print','Screen Print','Three flat inks pulled through a mesh, with dry patches and a slipped registration','poster ink warhol pop',
    [h('slip','Registration',0,100,35),h('dry','Dry ink',0,100,40),h('lvl','Balance',0,100,50),ink('a','Dark ink','#17171c'),ink('b','Mid ink','#e2412e'),ink('d','Light ink','#f3b43a'),ink('e','Paper','#f2ecdf')],
    `float cover(vec2 uv,float t,float n){float l=luma(nSoft(uv,2.2));return smoothstep(t+.02,t-.02,l+n);}
vec4 fx(vec2 uv){vec2 p=uv*uRes/S;float n=(fbm(p*.09)-.47)*u_dry/100.*.34,m=(h21(floor(p*.8))-.5)*u_dry/100.*.1;vec2 s=vec2(.006,-.004)*u_slip/35.;float o=(u_lvl-50.)/160.;
  vec3 k=paperLook(p,u_e,.25,.2);k=mix(k,k*u_d*1.02,cover(uv+s,.72+o,n+m)*.96);k=mix(k,u_b,cover(uv-s*.7,.47+o,-n+m)*.95);k=mix(k,u_a,cover(uv,.24+o,n*.8+m)*.96);return vec4(k,1.);}`);

  M('cyanotype','Print','Cyanotype','Sun print in Prussian blue with a hand-brushed emulsion edge','blueprint alternative process sun',
    [h('expo','Exposure',0,100,50),h('brush','Brushed edge',0,100,55),h('tone','Tea tone',0,100,0),r('tex','Paper texture',0,100,50)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;float l=luma(nT(uv));l=pow(l,mix(.55,1.8,u_expo/100.));vec3 deep=mix(vec3(.02,.11,.27),vec3(.13,.09,.08),u_tone/100.),lite=mix(vec3(.93,.95,.94),vec3(.95,.88,.74),u_tone/100.);
  vec3 k=mix(deep,vec3(.16,.42,.66)*mix(1.,.9,u_tone/100.),smoothstep(0.,.55,l));k=mix(k,lite,smoothstep(.4,1.,l));k=paperLook(p*1.2,k,u_tex/100.*.7,u_tex/100.*.3);
  vec2 e=min(uv,1.-uv)*uRes/S;float st=vnoise(vec2(p.x*.02,p.y*.35))*30.+vnoise(vec2(p.x*.4,p.y*.03))*26.;float w=u_brush/100.;float in_=smoothstep(-3.,4.,min(e.x,e.y)-st*w-6.*w);
  return vec4(mix(paperLook(p*1.2,lite,.4,.3),k,mix(1.,in_,step(.01,w))),1.);}`);

  M('woodcut','Print','Woodcut','Gouged lines that follow the light, cut thicker where it is bright','block print relief carve',
    [h('gap','Cut spacing',4,18,8,{step:.5}),h('flow','Follow form',0,100,60),h('depth','Cut width',0,100,55),ink('a','Ink','#141210'),ink('b','Paper','#efe6d3')],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;vec2 g=nGrad(uv,7.);float a=mix(.35,atan(g.x,-g.y),smoothstep(.0,.12,length(g))*u_flow/100.);a=floor(a*5.+.5)/5.;vec2 q=nRot(p,a);
  q.y+=(vnoise(q*vec2(.05,.03))-.5)*9.;float row=floor(q.y/u_gap);float x=abs(fract(q.y/u_gap)-.5)*2.;float l=nCon(luma(nSoft(uv,2.)),.35);
  float seg=vnoise(vec2(q.x*.045+row*7.3,row*3.1));float w=clamp((l-.12)*1.25,0.,1.)*mix(.5,1.25,u_depth/100.)*(.7+.6*seg);float cut=smoothstep(.1,-.1,x-w)*step(.1,l);
  cut=max(cut,smoothstep(.86,.93,l));float chat=step(.93,h21(floor(p*.6)))*step(.25,l)*.5;vec3 k=mix(u_a*(.85+.3*vnoise(vec2(p.x*.02,p.y*.7))),paperLook(p,u_b,.3,.3),clamp(cut+chat*(1.-cut),0.,1.));return vec4(k,1.);}`);

  M('mezzotint','Print','Mezzotint','Rocker-tool grain: soft worms of ink instead of dots','grain intaglio worm stochastic',
    [h('size','Grain size',1,12,1.9,{step:.1}),h('worm','Worms',0,100,65),h('con','Contrast',0,100,35),r('col','Keep colour',0,100,0),ink('a','Ink','#15130f'),ink('b','Paper','#f1ebdf')],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/(S*u_size);vec3 c=nT(uv);vec2 w=curl(p*.35)*u_worm/100.*1.6;float n=vnoise(p+w)*.6+vnoise(p*2.1-w+9.)*.4;n=smoothstep(.2,.8,n);
  float l=nCon(luma(c),u_con/100.);float k=smoothstep(-.1,.1,l-n);vec3 a=mix(u_a,c*.35,u_col/100.),b=mix(u_b,min(c*1.5+.1,1.),u_col/100.);return vec4(mix(a,b,k),1.);}`);

  M('photocopy','Print','Photocopy','Tenth-generation office copy: crushed tone, toner specks and drum streaks','xerox zine punk toner',
    [h('gen','Generations',1,10,5,{step:1}),h('dirt','Toner dirt',0,100,45),h('drag','Scan drag',0,100,20),r('cut','Darkness',0,100,50)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;float y=uv.y;uv.x+=sin(y*9.+sin(y*31.)*.6)*smoothstep(.45,.6,vnoise(vec2(y*5.,uSeed+2.)))*u_drag/100.*.12;
  float g=u_gen/10.;float l=luma(nSoft(uv,g*1.6));float ed=luma(nT(uv))-l;l+=ed*(1.+g*3.);float n=(h21(floor(p*1.1))-.5)*.25*g+(vnoise(p*.5)-.5)*.2*g;
  float w=mix(.5,.05,g);float k=smoothstep(.5-w,.5+w,l+n+(50.-u_cut)/110.);float d=u_dirt/100.;k-=step(1.-.012*d,h21(floor(p*.7)+3.))*.9;k-=smoothstep(.985,1.,vnoise(vec2(p.x*.9,4.)))*d*.5*vnoise(vec2(p.x,p.y*.02));
  k+=step(.93,vnoise(vec2(p.x*.35,p.y*.004+8.)))*d*.3;return vec4(vec3(clamp(k,.05,1.)*mix(.98,.93,g)),1.);}`);

  M('banknote','Print','Banknote','Guilloche waves that swell with the shadows, like security engraving','guilloche money currency engraving lines',
    [h('gap','Line spacing',3,12,5,{step:.25}),h('wave','Wave',0,100,50),h('ro','Rosette',0,100,35),ink('a','Ink','#1d4a38'),ink('b','Paper','#e9ecdd')],
    `float gl(float v,float w){float x=abs(fract(v)-.5)*2.;float f=fwidth(v)*2.;return smoothstep(w+f,w-f,x);}
vec4 fx(vec2 uv){vec2 p=uv*uRes/S,c=p-uRes/S*.5;float l=luma(nSoft(uv,1.5));float dk=1.-nCon(l,.55);float W=u_wave/100.*10.;
  float a=p.y+sin(p.x*.05+sin(p.y*.02)*2.)*W,b=p.y*.8+p.x*.6+sin(p.x*.04-p.y*.03)*W;float an=atan(c.y,c.x),R=length(c)+sin(an*12.)*14.*u_ro/100.+sin(an*7.+R0(c))*8.*u_ro/100.;
  float k=gl(a/u_gap,clamp(dk*1.1-.03,0.,.97));k=max(k,gl(b/u_gap,clamp(dk*1.7-.85,0.,.8)));k=max(k,gl(R/(u_gap*2.4),.13)*.38*u_ro/100.);return vec4(mix(u_b*(.97+.03*sin(p.x*.03+p.y*.02)),u_a,k),1.);}`.replace('R0(c)','length(c)*.02'));

  M('benday','Print','Pulp Comic','Big primary dots, flat fills and a heavy black line on cheap stock','lichtenstein pop dots comic',
    [h('cell','Dot size',4,24,9),h('line','Ink line',0,100,60),h('pop','Colour',0,100,75),r('age','Paper age',0,100,30)],
    `vec3 bp(int i){if(i==0)return vec3(.89,.16,.15);if(i==1)return vec3(.99,.83,.18);if(i==2)return vec3(.13,.55,.82);if(i==3)return vec3(.14,.24,.55);if(i==4)return vec3(.2,.62,.38);if(i==5)return vec3(.98,.76,.6);if(i==6)return vec3(.93,.5,.2);return vec3(.55,.6,.68);}
vec4 fx(vec2 uv){vec2 p=uv*uRes/S;vec3 c=nSoft(uv,3.);vec2 q=nRot(p,.5)/u_cell;q.x+=step(1.,mod(floor(q.y),2.))*.5;vec2 g=fract(q)-.5;float d=length(g);vec3 pa=mix(vec3(.98,.97,.94),vec3(.93,.86,.7),u_age/100.);float l=luma(c);vec3 ch=c-l;float s=length(ch);vec3 want=rgb2ok(clamp(l+ch*(1.4+u_pop/100.*2.),0.,1.));
  float bd=9.;vec3 k0=pa;for(int i=0;i<8;i++){vec3 z=bp(i);vec3 df=rgb2ok(z)-want;df.x*=.45;float e=dot(df,df);if(e<bd){bd=e;k0=z;}}float zl=luma(k0);float R=clamp(sqrt(clamp((1.02-l)/(1.02-zl),0.,1.))*.72,0.,.8);float dot_=smoothstep(R+.06,R-.06,d);vec3 k=mix(pa,k0,l<zl+.04?1.:dot_);
  float dk=clamp((zl-l)*1.9,0.,.72);k=mix(k,vec3(.06),smoothstep(dk+.06,dk-.06,length(fract(q+.5)-.5))*step(.05,dk));k=mix(k,vec3(.06),smoothstep(.17,.13,l));
  float e=length(sobel(uSrc,uv,1.7*S/uRes))/(l*.7+.25);k=mix(k,vec3(.05),smoothstep(.1,.24,e)*u_line/100.*1.4*step(.01,u_line));return vec4(clamp(k,0.,1.),1.);}`);

  /* ---------------- glitch ---------------- */
  M('stretch','Glitch','Pixel Stretch','One line of the picture pulled out into streaks','smear drag streak',
    [h('pos','Start',0,100,55),h('len','Length',0,100,70),h('wob','Drift',0,100,20),pick('dir','Direction',['Right','Left','Down','Up'])],
    `vec4 fx(vec2 uv){int d=int(u_dir+.5);bool v=d>1;float s=(d==1||d==2)?-1.:1.;float x=v?uv.y:uv.x,y=v?uv.x:uv.y;float P=u_pos/100.;if(s<0.)P=1.-P;
  float j=(vnoise(vec2(y*40.,uTime*.3+uSeed))-.5)*u_wob/100.*.3+(h21(vec2(floor(y*uRes.x/S/3.),4.))-.5)*u_wob/100.*.05;float a=(x-P-j)*s;float L=u_len/100.*1.05;if(a<=0.)return texture(uSrc,uv);
  float k=a<L?0.:a-L;float m=y+sin(a*14.)*u_wob/100.*.02*smoothstep(0.,.3,a);float X=P+j+k*s;vec2 q=v?vec2(m,X):vec2(X,m);vec3 c=nT(q);return vec4(a<L?c*(1.-.16*a):c,1.);}`);

  M('macroblock','Glitch','Bad Codec','Starved video compression: blocks, ringing and smeared colour that updates in jerks','jpeg compression artifact youtube 144p',
    [h('q','Compression',0,100,65),h('drop','Lost blocks',0,100,25),h('chr','Colour smear',0,100,60),r('rate','Update rate',1,24,8,{step:1})],
    `vec4 fx(vec2 uv){float B=8.*max(1.,S*1.25);vec2 px=uv*uRes,b=floor(px/B),f=fract(px/B);float t=floor(uTime*u_rate),q=u_q/100.;vec2 o=vec2(0.);float hh=h21(floor(b/2.)+t*3.7+uSeed);
  if(hh<u_drop/100.*.3)o=(floor(h22(floor(b/2.)+t)*7.)-3.)*B*1.5;vec2 ctr=(b+.5)*B+o;vec2 u=vec2(1.,0.),w=vec2(0.,1.);float e=B*.32;
  float m=luma(nT(ctr/uRes)),gx=luma(nT((ctr+u*e)/uRes))-luma(nT((ctr-u*e)/uRes)),gy=luma(nT((ctr+w*e)/uRes))-luma(nT((ctr-w*e)/uRes));float st=mix(.004,.16,q*q);
  gx=floor(gx/st+.5)*st;gy=floor(gy/st+.5)*st;m=floor(m/(st*.5)+.5)*st*.5;float lo=m-gx*.75*cos(PI*f.x)-gy*.75*cos(PI*f.y);
  vec3 s=nT(uv+o/uRes);float hi=luma(s)-luma(nSoft(uv+o/uRes,3.));hi=floor(hi/(st*1.4)+.5)*st*1.4;float ring=cos(PI*4.*f.x)*cos(PI*3.*f.y)*abs(gx+gy)*.3*q;
  float Y=mix(luma(s),lo+hi*(1.-q*.6)+ring,smoothstep(0.,.25,q));vec2 cb=(floor(px/(B*2.))+.5)*B*2.+o;vec3 cc=rgb2yiq(mix(s,nT(cb/uRes),u_chr/100.));cc.yz=floor(cc.yz/(st*.7+.01)+.5)*(st*.7+.01);return vec4(clamp(yiq2rgb(vec3(Y,cc.yz)),0.,1.),1.);}`);

  M('bitplanes','Glitch','Bit Mask','Picture bytes combined with their own coordinates, the look of memory read wrong','xor data bend bytebeat',
    [h('amt','Amount',0,100,75),h('scale','Pattern scale',1,12,3,{step:1}),h('bits','Bits touched',1,7,5,{step:1}),pick('op','Operation',['XOR','AND','OR','Add']),r('move','Movement',0,100,20)],
    `vec4 fx(vec2 uv){vec3 c=texture(uSrc,uv).rgb;ivec2 p=ivec2(uv*uRes/(S*u_scale)+uTime*u_move*.3);int mk=(1<<int(u_bits+.5))-1;ivec3 b=ivec3(c*255.);ivec3 k=ivec3(p.x^p.y,p.x+p.y,(p.x*3)^(p.y>>1))&mk;int op=int(u_op+.5);
  ivec3 z=op==0?(b^k):op==1?(b&~(k>>1)):op==2?(b|k):((b+k)&255);return vec4(mix(c,vec3(z)/255.,u_amt/100.),1.);}`);

  M('shuffle','Glitch','Strip Shuffle','The picture cut into strips and dealt back in the wrong order','collage slice shred cut',
    [h('n','Strips',3,60,16,{step:1}),h('amt','Shuffle',0,100,45),h('off','Slip',0,100,25),pick('dir','Strips run',['Down','Across']),r('beat','Reshuffles per second',0,8,0,{step:.5})],
    `vec4 fx(vec2 uv){bool a=u_dir>.5;float x=a?uv.y:uv.x,y=a?uv.x:uv.y;float n=floor(u_n),i=floor(x*n),f=fract(x*n),t=floor(uTime*u_beat)+uSeed;float r0=h21(vec2(i,t+1.));float j=i;if(r0<u_amt/100.)j=floor(h21(vec2(i,t+7.))*n);
  float s=(h21(vec2(i,t+3.))-.5)*u_off/100.*step(.35,h21(vec2(i,t+9.)));float X=(j+f)/n,Y=fract(y+s+1.);vec3 c=nT(a?vec2(Y,X):vec2(X,Y));float ed=smoothstep(0.,.035,f)*smoothstep(1.,.965,f);return vec4(c*mix(.72,1.,ed),1.);}`);

  M('feedback','Glitch','Video Feedback','A camera pointed at its own screen: nested, turning echoes','droste loop tunnel echo trails',
    [h('zoom','Zoom',4,60,24),h('turn','Turn',-45,45,8),h('gain','Echo strength',0,100,90),r('hue','Hue drift',-90,90,24),r('move','Movement',0,100,25)],
    `vec4 fx(vec2 uv){vec2 A=vec2(uRes.x/uRes.y,1.),c=vec2(.5)+vec2(sin(uTime*.31),cos(uTime*.23))*.03*u_move/25.;vec3 o=texture(uSrc,uv).rgb;vec2 q=uv;float g=1.;float z=1.+u_zoom/100.;
  for(int i=1;i<11;i++){q=nRot((q-c)*A,radians(u_turn+sin(uTime*.4)*u_move*.06))/A*z+c;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)break;g*=u_gain/100.;vec3 k=hueRot(texture(uSrc,q).rgb,radians(u_hue)*float(i));float bd=smoothstep(0.,.012,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));o=mix(o,k*mix(.25,1.,bd),mix(.35,1.,g));}
  return vec4(clamp(o,0.,1.),1.);}`);

  M('deadcable','Glitch','Loose Cable','A half-connected video lead: torn lines, colour dropping out and rolling frames','signal analog tear sync',
    [h('loose','Looseness',0,100,50),h('col','Colour loss',0,100,45),h('roll','Roll',0,100,25),r('snow','Snow',0,100,30)],
    `vec4 fx(vec2 uv){float t=floor(uTime*15.)+uSeed*9.;float L=u_loose/100.;float ln=floor(uv.y*240.);float burst=smoothstep(.62-.25*L,.8,vnoise(vec2(uv.y*3.5+t*.21,t*.37)));
  float j=(h21(vec2(ln,t))-.5)*.05*L*(.2+burst*2.4)+burst*L*.12*(vnoise(vec2(uv.y*28.,t))-.5);float rl=step(1.-u_roll/100.*.6,h11(floor(uTime*1.3)+3.))*fract(uTime*1.3);vec2 q=vec2(uv.x+j,fract(uv.y+rl));
  vec3 y=rgb2yiq(nT(vec2(fract(q.x),q.y)));vec3 yl=rgb2yiq(nT(vec2(fract(q.x+.012+.02*burst),q.y)));float cg=1.-u_col/100.*step(.45,vnoise(vec2(uv.y*7.+t*.5,t*.11)))*.95;y.yz=mix(y.yz,yl.yz,.8)*cg;
  vec3 c=yiq2rgb(y);c*=1.-.3*burst*L;c+=(h21(floor(uv*vec2(420.,240.))+t)-.4)*u_snow/100.*(.12+burst*.9);c*=1.-smoothstep(.02,.0,abs(fract(uv.y+rl)-.0))*step(.001,rl);return vec4(clamp(c,0.,1.),1.);}`);

  M('slitwave','Glitch','Scan Drag','The page moved while the scanner was still reading','scanner warp drag copy',
    [h('amt','Drag',0,100,50),h('freq','Jerks',1,20,6,{step:.5}),h('smear','Smear',0,100,35),r('rgb','Colour gap',0,100,30)],
    `float dr(float y){float n=vnoise(vec2(y*u_freq,uSeed*5.+1.)),m=vnoise(vec2(y*u_freq*3.1,uSeed+8.));return ((n-.5)*.5+smoothstep(.6,.75,n)*(m-.5)*.7)*u_amt/100.;}
vec4 fx(vec2 uv){float t=uTime*.05;float sm=smoothstep(.55,.7,vnoise(vec2(uv.y*u_freq*.7+3.,uSeed+t)))*u_smear/100.;float y=mix(uv.y,floor(uv.y*14.)/14.+.03,sm);float g=u_rgb/100.*.02;vec3 c;
  c.r=nT(vec2(uv.x+dr(y+t+g),y)).r;c.g=nT(vec2(uv.x+dr(y+t),y)).g;c.b=nT(vec2(uv.x+dr(y+t-g),y)).b;return vec4(c,1.);}`);

  /* ---------------- pixel, textile and object mosaics ---------------- */
  M('knit','Pixel','Knitwear','Rows of real V stitches in the colours of your picture','wool jumper textile yarn stitch',
    [h('size','Stitch size',5,28,11),h('yarn','Yarns',2,16,8,{step:1}),h('fuzz','Fuzz',0,100,45),r('puff','Depth',0,100,60)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S,z=vec2(u_size,u_size*.78);vec2 q=p/z;float sx=abs(fract(q.x)-.5);float yy=q.y+sx*1.15;vec2 id=vec2(floor(q.x),floor(yy));vec2 ctr=(id+vec2(.5,.25))*z*S/uRes;
  vec3 c=nSoft(ctr,u_size*.35);float yl=luma(c);float yq=floor(yl*u_yarn+.5)/u_yarn;c=clamp(yq+(c-yl)*1.45,0.,1.);float v=fract(yy);float side=fract(q.x)<.5?-1.:1.;float ply=sin((v*2.+sx*7.*1.)*PI*2.2+vnoise(p*.7)*u_fuzz/100.*3.);float th=sin(clamp(v,0.,1.)*PI);float col=smoothstep(.0,.09,sx)*smoothstep(.5,.4,sx);
  float sh=mix(1.,(.35+.75*sqrt(max(th,0.)))*(.55+.5*col)+ply*.07,u_puff/100.);float fz=(vnoise(p*2.4)-.5)*u_fuzz/100.*.25;c=c*(sh+fz)+.03*th*side*.5;return vec4(clamp(c,0.,1.),1.);}`);

  M('beads','Pixel','Fuse Beads','Little plastic tubes on a pegboard, some ironed flatter than others','perler hama craft bead',
    [h('size','Bead size',5,30,12),h('melt','Ironed',0,100,30),h('shine','Shine',0,100,55),r('sat','Colour',0,200,125)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S/u_size,g=floor(p),f=fract(p)-.5;vec3 c=nSoft((g+.5)*u_size*S/uRes,u_size*.3);float l=luma(c);c=clamp((floor(l*9.+.5)/9.)*1.12+(c-l)*u_sat/85.,0.,1.);float d=length(f),m=u_melt/100.;
  float R=mix(.47,.6,m),H=mix(.2,.07,m)*(.8+.5*h21(g));float body=smoothstep(R,R-.05,d),hole=smoothstep(H,H+.05,d);float rim=smoothstep(.0,.2,d-H)*smoothstep(R,R-.2,d);vec2 n=d>0.?f/d:vec2(0.);float lit=dot(n,vec2(-.6,.75))*mix(1.,-1.,step(rim*.24+H,d)*0.);
  vec3 k=c*(.72+.35*rim+.24*lit*(1.-m*.5));k+=pow(max(0.,1.-length(f-vec2(-.17,.2)*.95)*5.),2.)*u_shine/100.*.9;k=mix(c*.16,k,hole);return vec4(mix(vec3(.1),k,body),1.);}`);

  M('flipdots','Pixel','Flip Dots','A bus destination board: discs that turn over as the picture changes','board disc display mechanical',
    [h('size','Dot size',5,26,10),h('cut','Threshold',0,100,48),h('dith','In-between tones',0,100,55),ink('a','Dot','#f4e23c'),ink('b','Board','#101112'),r('flick','Restless dots',0,100,12)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S/u_size,g=floor(p),f=fract(p)-.5;float l=luma(nSoft((g+.5)*u_size*S/uRes,u_size*.35));float th=u_cut/100.+(nBay(g)-.5)*u_dith/100.*.7;float t=uTime*2.+h21(g)*9.;
  float busy=step(1.-u_flick/100.*.35,h21(g+floor(t)));float on=smoothstep(-.02,.02,l-th);float tilt=busy>.5?abs(cos(fract(t)*PI)):1.;vec2 q=nRot(f,.785);q.y/=max(tilt,.06);float d=length(q);float disc=smoothstep(.45,.41,d);
  vec3 face=on>.5?u_a*(.82+.28*(f.y+.5)):u_b*1.7+.02;vec3 k=mix(u_b*(.7+.3*step(.03,min(abs(abs(f.x)-.5),abs(abs(f.y)-.5)))),face,disc);k*=1.-.35*smoothstep(.36,.45,d)*disc;return vec4(k,1.);}`);

  M('tilework','Pixel','Bathroom Tile','Glazed squares with grout, cracks and one that never matched','ceramic mosaic azulejo grout',
    [h('size','Tile size',8,60,22),h('grout','Grout',0,100,40),h('gloss','Glaze',0,100,60),r('odd','Odd tiles',0,100,15),ink('g','Grout colour','#d8d3c8')],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S/u_size,g=floor(p),f=fract(p)-.5;vec2 w=(h22(g)-.5);vec3 c=mix(nSoft((g+.5)*u_size*S/uRes,u_size*.4),nT(uv),.18);c*=.93+.14*h21(g+4.);if(h21(g+11.)<u_odd/100.*.2)c=c.gbr;
  float b=.5-u_grout/100.*.09-.01;vec2 a=abs(f+w*.02);float e=max(a.x,a.y),in_=smoothstep(b,b-.03,length(max(a-(b-.08),0.))+b-.08);vec2 n=smoothstep(b-.14,b,a)*sign(f);float li=dot(n,vec2(-.5,.7));
  vec3 k=c*(1.+li*.4);float gl=smoothstep(.2,.0,abs(f.x+f.y*.7+w.x*.8-.12))*.35+pow(max(0.,1.-length(f-vec2(-.2,.24)+w*.12)*4.),2.);k+=gl*u_gloss/100.*.45;float cr=smoothstep(.02,.0,abs(vnoise(p*2.7+g)-.5))*step(.93,h21(g+2.));k*=1.-cr*.6;return vec4(clamp(mix(u_g*(.8+.2*vnoise(p*30.)),k,in_),0.,1.),1.);}`);

  M('voxels','Pixel','Voxel City','Seen from an angle: every patch of light becomes a block with a height','isometric cube 3d minecraft block',
    [h('size','Block size',8,40,16),h('high','Height',0,100,60),h('shade','Side shade',0,100,60),pick('by','Height from',['Light','Dark'])],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;float z=u_size;vec2 A=vec2(z,z*.5),B=vec2(-z,z*.5);vec3 k=vec3(.03);float H=u_high/100.*z*3.;
  for(int i=0;i<18;i++){float hh=float(17-i)/17.*H;vec2 q=p-vec2(0.,hh);float a=(q.x/z+q.y/(z*.5))*.5,b=(q.y/(z*.5)-q.x/z)*.5;vec2 g=floor(vec2(a,b));vec2 ctr=(g.x+.5)*A+(g.y+.5)*B;vec3 c=nT(ctr*S/uRes);float l=luma(c);if(u_by>.5)l=1.-l;float top=l*H;
    if(top>=hh-H/34.){bool isTop=top<hh+H/17.;vec2 f=vec2(a,b)-g;float s=u_shade/100.;if(isTop){float e=min(min(f.x,f.y),min(1.-f.x,1.-f.y));k=c*(1.05+.12*smoothstep(.09,.03,e));}else k=c*(f.x<f.y?1.-s*.75:1.-s*.4);break;}}
  return vec4(clamp(k,0.,1.),1.);}`);

  M('stamps','Pixel','Stamp Sheet','A sheet of perforated stamps, each printed and inked a little differently','postage perforation grid collage',
    [h('n','Across',2,10,4,{step:1}),h('vary','Colour changes',0,100,60),h('mark','Postmark',0,100,40),ink('p','Paper','#f4efe3')],
    `vec4 fx(vec2 uv){float n=floor(u_n+.5);vec2 p=uv*uRes/uRes.x*n,g=floor(p),f=fract(p);float per=11.;vec2 e=min(f,1.-f);vec2 q=fract(f*per)-.5;float ho=1e9;ho=min(ho,length(vec2(q.x,e.y*per)));ho=min(ho,length(vec2(q.y,e.x*per)));if(ho<.3)return vec4(vec3(.11),1.);
  vec2 m=(f-.5)/.8+.5;vec3 pa=paperLook(uv*uRes/S,u_p,.25,.2);bool in_=m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.;vec3 k=pa;if(in_){float ar=uRes.x/uRes.y;vec2 s=ar<1.?vec2(m.x,(m.y-.5)*ar+.5):vec2((m.x-.5)/ar+.5,m.y);vec3 c=nT(s);float v=u_vary/100.;float hh=h21(g+uSeed);float l=luma(c);
    vec3 duo=mix(hueRot(vec3(.45,.12,.1),hh*6.28),pa,smoothstep(.05,.9,l));k=mix(c,duo,step(1.-v,h21(g+5.)))*(.96+.06*h21(floor(uv*uRes/S)));}
  float r_=length(uv*uRes/S-vec2(.68*uRes.x,.62*uRes.y)/S);float ring=smoothstep(2.,.8,abs(r_-90.))+smoothstep(2.,.8,abs(r_-68.));float wv=smoothstep(1.8,.6,abs(mod(uv.y*uRes.y/S+sin(uv.x*uRes.x/S*.06)*5.,14.)-7.))*step(uv.x,.56)*step(abs(uv.y-.62),.07);k*=1.-clamp(ring+wv,0.,1.)*u_mark/100.*(.55+.45*vnoise(uv*uRes/S*.5));return vec4(k,1.);}`);

  /* ---------------- line ---------------- */
  M('stringart','Lines','String Art','Threads stretched between hundreds of nails, denser where it is dark','thread nails wire tension',
    [h('n','Threads',20,120,64,{step:1}),h('con','Density',0,100,55),h('th','Thread',0,100,40),ink('a','Thread colour','#161616'),ink('b','Board','#f0ece4')],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S,m=uRes/S;float l=nCon(luma(nSoft(uv,3.)),.45);float k=0.;float dk=pow(1.-l,mix(2.2,.7,u_con/100.));
  for(int i=0;i<9;i++){float a=float(i)*PI/9.+.17;vec2 q=nRot(p-m*.5,a);float sp=m.y/u_n*1.7;float v=q.y/sp+(h11(float(i)*3.1)-.5);float id=floor(v);float jit=(h21(vec2(id,float(i)))-.5)*.7;float x=abs(fract(v)-.5+jit*.4)*sp;float on=step(float(i)/9.+h21(vec2(id,float(i)+20.))*.13,dk*1.12);k+=smoothstep(.45+u_th/100.*.8,.1,x)*on;}
  k=1.-exp(-k*.95);return vec4(mix(paperLook(p,u_b,.15,.1),u_a,k),1.);}`);

  M('spiral','Lines','One Line Spiral','A single line from the centre out that swells to make the picture','vinyl engraving mellan continuous',
    [h('gap','Line spacing',4,20,8,{step:.5}),h('swell','Swell',0,100,80),h('wob','Hand wobble',0,100,15),r('spin','Spin',-100,100,0),ink('a','Ink','#111111'),ink('b','Paper','#f3f0ea')],
    `vec4 fx(vec2 uv){vec2 p=(uv-.5)*uRes/S;p+=(vec2(vnoise(p*.05),vnoise(p*.05+40.))-.5)*u_wob*.12;float r_=length(p),a=atan(p.y,p.x)/6.28318+uTime*u_spin*.004;float v=r_/u_gap-a;float x=abs(fract(v)-.5)*2.;float l=nCon(luma(nSoft(uv,u_gap*.3)),.5);
  float w=mix(.12,1.02,pow(1.-l,1.15)*u_swell/100.);float f=2.2/u_gap;return vec4(mix(u_b,u_a,smoothstep(w+f*.5,w-f*.5,x)),1.);}`);

  M('blueprint','Lines','Blueprint','Edges redrawn as white drafting lines on a gridded blue sheet','technical drawing architect grid',
    [h('line','Line weight',0,100,45),h('det','Detail',0,100,72),h('grid','Grid',0,100,45),r('fill','Shading',0,100,35),ink('b','Sheet','#17408b')],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;uv+=(vec2(vnoise(p*.06),vnoise(p*.06+9.))-.5)*1.6*S/uRes;vec2 d=mix(1.,2.2,u_line/100.)*S/uRes;float e=length(sobel(uSrc,uv,d))+.6*length(sobel(uSrc,uv,d*2.));e/=luma(nSoft(uv,5.))*1.2+.12;float t=mix(.7,.05,u_det/100.);
  float k=smoothstep(t,t+.16,e);float l=luma(nT(uv));float hat=smoothstep(.75,.35,abs(fract((p.x+p.y)/7.)-.5)*2.)*smoothstep(.42,.12,l)*u_fill/100.*.5;vec2 g=abs(fract(p/12.)-.5),G=abs(fract(p/60.)-.5);float gr=smoothstep(.45,.5,max(g.x,g.y))*.13+smoothstep(.488,.5,max(G.x,G.y))*.28;
  vec3 b=paperLook(p,u_b*(.9+.2*vnoise(p*.012)),.35,.2);return vec4(mix(b,vec3(.92,.95,1.),clamp(max(k*.94,max(hat,gr*u_grid/100.*1.4)),0.,1.)),1.);}`);

  M('topomap','Lines','Terrain Map','Light read as height: tinted layers, index contours and hill shading','contour elevation atlas map',
    [h('n','Levels',4,24,11,{step:1}),h('smooth','Smoothing',0,100,55),h('hill','Hill shade',0,100,60),pick('pal','Map style',['Survey','Night','Sea chart','Snow'])],
    `vec4 fx(vec2 uv){float R=2.+u_smooth/100.*16.;float l=luma(nSoft(uv,R));float v=l*u_n;float i=floor(v)/u_n;int m=int(u_pal+.5);vec3 a,b,c,k;
  if(m==0){a=vec3(.63,.76,.58);b=vec3(.93,.87,.66);c=vec3(.74,.52,.38);}else if(m==1){a=vec3(.05,.07,.1);b=vec3(.13,.2,.27);c=vec3(.35,.5,.55);}else if(m==2){a=vec3(.2,.44,.62);b=vec3(.62,.82,.86);c=vec3(.95,.92,.78);}else{a=vec3(.52,.63,.72);b=vec3(.85,.9,.93);c=vec3(1.);}
  k=i<.5?mix(a,b,i*2.):mix(b,c,i*2.-1.);vec2 g=nGrad(uv,R*.8);k*=1.+clamp(dot(g,vec2(1.,-1.))*2.2,-.45,.35)*u_hill/100.;float f=max(fwidth(v),.05);float x=abs(fract(v-.5)-.5)/f;float idx=mod(floor(v+.5),5.);float ln=1.-smoothstep(idx<.5?1.1:.4,idx<.5?2.1:1.4,x);ln*=smoothstep(1.2,.5,f);vec3 lc=m==1?vec3(.6,.85,.85):k*.42;return vec4(mix(k,lc,ln*.85),1.);}`);

  M('flowink','Lines','Flow Lines','Ink streams that follow the edges of whatever is in frame','line integral van gogh vector field',
    [h('len','Length',4,40,20),h('scale','Line size',1,8,2.6,{step:.1}),h('con','Bite',0,100,60),r('col','Keep colour',0,100,100),r('move','Flow',0,100,25)],
    `vec4 fx(vec2 uv){vec2 q=uv;float n=0.,w=0.;vec3 c=vec3(0.);float st=u_len/12.;for(int s=0;s<2;s++){q=uv;float dir=s==0?1.:-1.;for(int i=0;i<12;i++){vec2 g=nGrad(q,3.5);vec2 t=vec2(-g.y,g.x);float L=length(t);vec2 fl=normalize(curl(q*uRes/S*.006)+1e-4);t=normalize(mix(fl,t/max(L,1e-4),smoothstep(.01,.08,L)));
    float e=1.-float(i)/13.;n+=vnoise(q*uRes/(S*u_scale)+vec2(uSeed*7.))*e;c+=nT(q).rgb*e;w+=e;q+=t*dir*st*S/uRes;}}
  n/=w;c/=w;float x=smoothstep(.5-.17,.5+.17,n+sin(uTime*u_move*.04+n*30.)*.04);float l=luma(c);vec3 base=mix(vec3(l),c,u_col/100.);float b=u_con/100.;return vec4(clamp(base*mix(1.,mix(.35,1.4,x),b),0.,1.),1.);}`);

  /* ---------------- glyph ---------------- */
  M('lumatype','Glyph','Type Wall','Your picture set in rows of bold letters that change weight with the light','text letters typography words',
    [h('size','Letter size',6,30,11),h('weight','Weight range',0,100,75),h('mix','Letters',1,12,8,{step:1}),pick('mode','Colour',['Ink on paper','White on black','Picture colours']),r('change','Changes per second',0,12,0,{step:.5})],
    `vec4 fx(vec2 uv){vec2 z=vec2(u_size*.78,u_size)*S;vec2 q=uv*uRes/z,g=floor(q),f=fract(q);vec3 c=nSoft((g+.5)*z/uRes,u_size*.35);float l=nCon(luma(c),.5);int m=int(u_mode+.5);float dk=m==0?1.-l:l;float t=floor(uTime*u_change);int ch=int(floor(h21(g+t*1.7+uSeed)*u_mix));
  vec2 a=(f-.5)*vec2(2.5,2.35);float w=mix(.2,.04+.42*dk,u_weight/100.);float d=nGlyph(ch,a);float aa=2.4/u_size;float k=smoothstep(w+aa*.5,w-aa*.5,d)*step(.07,dk);vec3 pa=vec3(.95,.94,.91),in_=vec3(.07);if(m==1){pa=vec3(.03);in_=vec3(.96);}if(m==2){pa=vec3(.03);in_=clamp(c*1.35+.05,0.,1.);}return vec4(mix(pa,in_,k),1.);}`);

  M('punchcard','Glyph','Punch Tape','Rows of punched holes that spell out the light in binary','binary holes data paper computer',
    [h('size','Hole size',5,24,9),h('con','Contrast',0,100,50),ink('a','Card','#d9c79b'),ink('b','Behind','#1a1815'),r('move','Feed',0,100,0)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;p.y+=uTime*u_move*.6;vec2 z=vec2(u_size,u_size*1.5),q=p/z,g=floor(q),f=(fract(q)-.5)*z;float wd=floor(g.x/5.),b=mod(g.x,5.);vec2 c=vec2((wd*5.+2.5)*z.x,(g.y+.5)*z.y-uTime*u_move*.6)*S/uRes;float l=nCon(luma(nSoft(c,u_size*1.2)),u_con/100.);
  float lh=luma(nSoft(vec2((g.x+.5)*z.x*S/uRes.x,c.y),u_size*.4));float v=floor(clamp(1.-l,0.,.999)*31.);float bit=mod(floor(v/exp2(b)),2.);bit=max(bit*step(lh,.72),step(lh,.22));vec2 s=abs(f)-vec2(z.x*.24,z.y*.3);float d=length(max(s,0.))-u_size*.06;float hole=smoothstep(.5,-.5,d)*bit;
  float sh=smoothstep(2.4,0.,d)*bit*(1.-hole);vec3 pa=paperLook(p,u_a,.25,.35)*(1.-.05*step(4.5,b+.6));float mk=(1.-bit)*smoothstep(.7,.2,abs(d))*.12;return vec4(mix(pa*(1.-sh*.3-mk),u_b*(.8+.5*f.y/z.y),hole),1.);}`);

  /* ---------------- optical and material ---------------- */
  M('chromepour','Optical','Liquid Chrome','The picture turned to poured metal with a studio reflected in it','metal mercury y2k silver',
    [h('bump','Depth',0,100,60),h('smooth','Smoothness',0,100,55),h('tint','Keep colour',0,100,15),r('env','Reflections',1,8,2,{step:.1}),r('move','Movement',0,100,20)],
    `vec4 fx(vec2 uv){float R=3.+u_smooth/100.*15.;vec2 dd=R*.6*S/uRes;vec2 g=vec2(luma(nSoft(uv+vec2(dd.x,0.),R))-luma(nSoft(uv-vec2(dd.x,0.),R)),luma(nSoft(uv+vec2(0.,dd.y),R))-luma(nSoft(uv-vec2(0.,dd.y),R)))*mix(1.,7.,u_bump/100.);vec2 p=uv*uRes/S;g+=(curl(p*.004+uTime*.02*u_move/20.))*.22+(luma(nSoft(uv,R))-.5)*vec2(.2,.7);vec3 n=normalize(vec3(-g,1.));vec3 r_=reflect(vec3(0.,0.,-1.),n);float v=r_.y*.5+.5+(r_.x)*.18;float x=v*u_env+uTime*.02*u_move/20.;
  float s=fract(x);float e=mix(.04,.98,smoothstep(.0,.42,s))*(1.-smoothstep(.5,.56,s))+smoothstep(.56,1.,s)*.55;e+=pow(max(0.,dot(n,normalize(vec3(-.4,.6,.75)))),40.)*.8;vec3 c=nSoft(uv,2.);vec3 k=mix(vec3(.1,.11,.13),vec3(.97,.98,1.),e);k*=.6+.6*luma(c);k=mix(k,k*c*1.9,u_tint/100.);return vec4(clamp(k,0.,1.),1.);}`);

  M('dispersion','Optical','Glass Prism','A thick block of glass that splits light into real spectral bands','refraction rainbow spectrum crystal',
    [h('amt','Dispersion',0,100,55),h('facet','Facets',0,100,40),h('ang','Angle',0,360,25),r('glow','Glow',0,100,30)],
    `vec4 fx(vec2 uv){vec2 A=vec2(uRes.x/uRes.y,1.),p=(uv-.5)*A;float a=radians(u_ang);vec2 d=vec2(cos(a),sin(a));float s=dot(p,vec2(-d.y,d.x));float F=mix(1.,9.,u_facet/100.);float fc=floor(s*F),ff=fract(s*F);float tl=(h11(fc+uSeed*3.+2.)-.5)*u_facet/100.;vec2 o=d*(.02+.09*tl)+vec2(-d.y,d.x)*tl*.05;vec3 k=vec3(0.),w=vec3(0.);float am=u_amt/100.*.075;
  for(int i=0;i<16;i++){float t=float(i)/15.;vec3 sp=clamp(vec3(1.5-abs(t-.12)*5.2,1.5-abs(t-.48)*5.2,1.5-abs(t-.86)*5.2),0.,1.);vec3 c=nT(uv+(o+d*(t-.5)*am*2.)/A);k+=c*sp;w+=sp;}k/=w;float ed=smoothstep(.05,.0,min(ff,1.-ff))*step(.01,u_facet);k+=ed*.16*(.5+.5*sin(vec3(0.,2.,4.)+uv.y*9.+fc));k+=max(k-.65,0.)*u_glow/50.;return vec4(clamp(k,0.,1.),1.);}`);

  M('droplets','Optical','Rain on Glass','Beads of water on a cold window, each holding the scene upside down','water window wet condensation',
    [h('amt','Drops',0,100,60),h('size','Drop size',8,60,24),h('fog','Fogged glass',0,100,60),r('run','Running',0,100,30)],
    `vec3 dl(vec2 p,float z,float sd){vec2 q=p/z;float col=floor(q.x);q.y+=uTime*u_run*.006*(.4+h11(col+sd))*step(.55,h11(col+sd+3.));vec2 g=floor(q),f=fract(q)-.5;vec2 r_=h22(g+sd);float on=step(r_.x*.99+.005,u_amt/100.);vec2 o=(h22(g+sd+7.)-.5)*.45;float R=mix(.12,.34,r_.y);vec2 d=f-o;d.y*=.86+.2*step(0.,d.y);float L=length(d)+(vnoise(f*5.+g)-.5)*.05;float m=smoothstep(R,R-.06,L)*on;return vec3(d/R,m);}
vec4 fx(vec2 uv){vec2 p=uv*uRes/S;vec3 a=dl(p,u_size,1.),b=dl(p+13.,u_size*.45,5.),e=dl(p+31.,u_size*1.7,9.);vec3 d=a;if(b.z>d.z)d=b;if(e.z>.1)d=e;float fg=u_fog/100.;vec3 bg=nSoft(uv,fg*11.);bg=mix(bg,vec3(luma(bg))*.6+.34,fg*.32);
  vec3 dr=nT(uv-d.xy*.13);float rr=length(d.xy);dr*=1.12-.65*smoothstep(.55,1.,rr)*smoothstep(-.6,.9,d.y);dr+=pow(max(0.,1.-length(d.xy-vec2(-.35,.42))*2.6),2.)*.75;return vec4(clamp(mix(bg,dr,d.z),0.,1.),1.);}`);

  M('caustics','Optical','Pool Light','Moving water light thrown across the picture, bent as if you were under it','underwater ripple water caustic',
    [h('amt','Light',0,100,60),h('scale','Ripple size',10,120,48),h('bend','Bend',0,100,40),r('deep','Depth tint',0,100,35),r('speed','Speed',0,200,70)],
    `float cs(vec2 p,float t){float k=0.;for(int L=0;L<2;L++){p=nRot(p,.9)*1.3+float(L)*5.;p+=.18*sin(p.yx*2.3+t);vec2 g=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y);vec2 r_=h22(g+o);vec2 c=o+.5+.42*sin(t*.9+6.28*r_)-f;float d=length(c);if(d<a){b=a;a=d;}else if(d<b)b=d;}k+=pow(clamp(1.-(b-a)*1.25,0.,1.),7.)*(L==0?1.:.6);}return k;}
vec4 fx(vec2 uv){float t=uTime*u_speed/100.;vec2 p=uv*uRes/S/u_scale;float a=cs(p,t),b=cs(p+vec2(.05,.0),t),d=cs(p+vec2(0.,.05),t);vec2 n=vec2(b-a,d-a);vec3 c=nT(uv+n*u_bend/100.*.03+(vec2(vnoise(p*1.5+t*.4),vnoise(p*1.5+9.-t*.4))-.5)*u_bend/100.*.05);vec3 tint=mix(vec3(1.),vec3(.45,.86,.95),u_deep/100.);c=c*tint*(1.-.25*u_amt/100.);c+=vec3(a,mix(a,b,.6),d)*u_amt/100.*(.18+c)*1.1*mix(vec3(1.),vec3(.8,1.,1.),u_deep/100.);return vec4(clamp(c,0.,1.),1.);}`);

  M('hologram','Optical','Foil Sticker','Rainbow diffraction foil that slides as you tilt it, printed under your picture','holographic trading card sticker iridescent',
    [h('foil','Foil',0,100,65),h('ang','Tilt',0,360,60),h('pat','Pattern size',6,60,22),pick('kind','Pattern',['Rays','Dots','Cracked ice','Plain'])],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;vec3 c=texture(uSrc,uv).rgb;float t=radians(u_ang)+uTime*.35;int k=int(u_kind+.5);vec2 q=p/u_pat;float ph=0.,sp=0.;if(k==0){vec2 d=uv-.5;ph=atan(d.y,d.x)*6.+length(d)*5.;}else if(k==1){vec2 g=floor(q),f=fract(q)-.5;ph=length(f)*7.+h21(g)*2.;sp=smoothstep(.4,.36,length(f));}else if(k==2){vec2 g=floor(q),f=fract(q);float bd=9.;vec2 id=g;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y);vec2 r_=h22(g+o);float d=length(o+r_-f);if(d<bd){bd=d;id=g+o;}}ph=h21(id)*12.;sp=h21(id+3.);}
  float w=ph+uv.x*5.+uv.y*7.+t;vec3 ir=.5+.5*cos(w+vec3(0.,2.1,4.2));ir=mix(vec3(luma(ir)),ir,1.25);float gl=pow(.5+.5*sin(w*.5+uv.x*3.-t*1.6),5.);float l=luma(c);vec3 o=c+(ir*(.45+.6*gl)+sp*.12*gl)*u_foil/100.*mix(.3,.85,smoothstep(.1,.85,l))*(1.-c*.45);o+=step(.997,h21(floor(p*.9)))*gl*u_foil/100.;return vec4(clamp(o,0.,1.),1.);}`);

  M('lenticular','Optical','Lenticular','Ribbed plastic that flips between two views as you move it','3d card flip ridge parallax',
    [h('rib','Rib width',3,24,8),h('depth','Depth',0,100,50),h('tilt','Tilt',0,100,40),{k:'auto',t:'b',label:'Rock back and forth',def:1,sec:'Look'},r('flip','Second view',0,100,35)],
    `vec4 fx(vec2 uv){float x=uv.x*uRes.x/S/u_rib,i=floor(x),f=fract(x);float t=u_tilt/100.+(u_auto>.5?sin(uTime*1.2)*.35:0.);float v=f-.5+(t-.5)*1.6;float l=luma(nSoft(uv,6.));vec2 q=vec2((i+.5)*u_rib*S/uRes.x+(f-.5)*u_rib*S/uRes.x*.6,uv.y);float par=(l-.45)*u_depth/100.*.05*sin(v*3.);vec3 a=nT(q+vec2(par,0.)),b=nT(vec2(1.-q.x,q.y)+vec2(par,0.));b=mix(b,1.-a,.0).gbr;float k=smoothstep(.12,.32,v-.28)*u_flip/35.;vec3 c=mix(a,b,clamp(k,0.,1.));float s=sin(f*PI);c*=.72+.34*s;c+=pow(max(0.,1.-abs(f-.32-(t-.4)*.3)*6.),2.)*.17;return vec4(clamp(c,0.,1.),1.);}`);

  M('stainedglass','Optical','Stained Glass','Leaded panes of coloured glass with the sun behind them','voronoi window lead church',
    [h('size','Pane size',14,90,38),h('lead','Lead',0,100,45),h('sun','Sunlight',0,100,55),r('sat','Colour',0,250,165)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S/u_size,g=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=g,av=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y);vec2 r_=o+h22(g+o+uSeed)*.9-f;float d=dot(r_,r_);if(d<a){a=d;id=g+o;av=r_;}}
  for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 o=vec2(x,y);vec2 r_=o+h22(g+o+uSeed)*.9-f;vec2 df=r_-av;if(dot(df,df)>1e-4)b=min(b,dot(.5*(av+r_),normalize(df)));}
  vec3 c=nSoft((id+h22(id+uSeed)*.9)*u_size*S/uRes,u_size*.3);float l=luma(c);c=clamp(l+(c-l)*u_sat/100.,0.,1.);c=pow(c,vec3(.85));float tx=vnoise(p*7.+id*3.)*.5+vnoise(vec2(p.x*24.,p.y*3.)+id)*.5;float su=u_sun/100.;vec2 sc=uv-vec2(.62,.7);float g2=exp(-dot(sc,sc)*4.);c*=.72+.4*tx+g2*su*1.1;c+=g2*su*.14*tx;float w=.015+u_lead/100.*.075;float e=smoothstep(w,w+.025,b);float hi=smoothstep(w*.75,w*.3,b)*.22;return vec4(clamp(mix(vec3(.05+hi),c,e),0.,1.),1.);}`);

  /* ---------------- paint and hand ---------------- */
  M('impasto','Paint','Palette Knife','Thick slabs of paint with ridges that catch the light','oil knife texture thick brush',
    [h('size','Stroke size',8,60,24),h('thick','Thickness',0,100,60),h('flow','Follow form',0,100,75),r('vary','Colour variation',0,100,35)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;vec3 k=nSoft(uv,4.);float T=u_thick/60.;for(int L=0;L<3;L++){float z=u_size*(1.5-.42*float(L));vec2 q=p/z+float(L)*3.7,g=floor(q);float best=-1.;vec3 bc=k;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 id=g+vec2(x,y);vec2 r_=h22(id+float(L)*9.+uSeed);vec2 ctr=(id+r_-float(L)*3.7)*z;vec2 cu=ctr*S/uRes;vec2 gr=nGrad(cu,6.);
      float a=mix((h21(id)-.5)*1.6+.5,atan(gr.x,-gr.y),u_flow/100.*smoothstep(.01,.06,length(gr)));vec2 d=nRot(p-ctr,-a)/z;float rag=(vnoise(vec2(d.y*14.,1.)+id*5.)-.5)*.35;float ex=1.-abs(d.x+rag*step(0.,d.x))/.92,ey=1.-abs(d.y)/.42;float o=h21(id+5.);if(min(ex,ey)>.0&&o>best){best=o;vec3 c=nT(cu);float side=d.y/.42;float str=vnoise(vec2(d.x*1.3,d.y*17.)+id*3.)-.5;
        float li=dot(nRot(vec2(0.,1.),a),vec2(-.5,.85))*pow(abs(side),5.)*sign(side)*.55+str*.3+smoothstep(.75,.95,d.x+rag+.1)*.25;bc=c*(1.+(h21(id+8.)-.5)*u_vary/100.*.6);bc*=1.+li*T;bc+=max(li-.12,0.)*.3*T;}}
    if(best>=0.)k=bc;}
  return vec4(clamp(k,0.,1.),1.);}`);

  M('pastel','Paint','Chalk Pastel','Dusty strokes that only catch the high points of rough paper','chalk crayon dry soft',
    [h('press','Pressure',0,100,55),h('grain','Paper grain',1,10,3.4,{step:.1}),h('soft','Blending',0,100,45),ink('p','Paper','#2b2a2d')],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;vec3 c=nSoft(uv,1.+u_soft/100.*7.);float l=luma(c);c=clamp(l+(c-l)*1.35,0.,1.);float t=vnoise(p/u_grain*1.6)*.55+vnoise(p/u_grain*3.7+7.)*.45;vec2 q=nRot(p,.7);float s=vnoise(vec2(q.x*.03,q.y*.42))*.6+vnoise(vec2(q.x*.09+30.,q.y*.95))*.4;float P=u_press/100.;float k=smoothstep(.0,.22,l*.55+P*.75-t*.75-s*.38+.06);vec3 d=c*(.86+.3*s);return vec4(mix(u_p*(.85+.3*t),d,clamp(k,0.,1.)),1.);}`);

  M('inkwash','Paint','Ink Wash','Sumi ink pooling and drying at the edges on soft paper','sumi brush japanese black watercolor',
    [h('water','Water',0,100,55),h('ink','Ink',0,100,55),h('bleed','Bleed',0,100,45),ink('a','Ink colour','#14161a'),ink('b','Paper','#f3eee3')],
    `float iw(vec2 uv,float R,float w){vec2 p=uv*uRes/S;vec2 o=(vec2(fbm(p*.03),fbm(p*.03+50.))-.47)*u_bleed/100.*38.*w;return luma(nSoft(uv+o*S/uRes,R));}
vec4 fx(vec2 uv){vec2 p=uv*uRes/S;float W=u_water/100.;float a=0.;float I=mix(-.16,.2,u_ink/100.);for(int i=0;i<4;i++){float f=float(i);float t=.14+f*.17+I;float l=iw(uv,2.+W*7.-f*1.2,1.-f*.14);float d=t-l;float in_=smoothstep(-.02,.03,d);float edge=smoothstep(.09,.0,abs(d-.015))*in_;a+=in_*(.14+.2*(3.-f)*.5)*(.7+.6*fbm(p*.025+f*9.))+edge*.13*W;}
  float dry=smoothstep(.55,.85,vnoise(vec2(p.x*.03,p.y*.5))*vnoise(p*.02+4.)*1.7)*.3;float e=length(sobel(uSrc,uv,1.4*S/uRes));a+=smoothstep(.22,.5,e)*.35*(1.-dry);a=1.-exp(-a*1.55);return vec4(mix(paperLook(p,u_b,.35,.3),u_a,clamp(a*(1.-dry),0.,.97)),1.);}`);

  M('graffiti','Paint','Spray Stencil','Cut stencil layers sprayed on a wall, with overspray and drips','banksy street wall spray',
    [h('cut','Cut',0,100,50),h('over','Overspray',0,100,45),h('drip','Drips',0,100,40),ink('a','Paint','#121212'),ink('b','Second paint','#d6402c'),ink('w','Wall','#c9c4bb')],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;float c0=u_cut/100.*.5+.1;float br=vnoise(p*.25)*.5+vnoise(p*1.1)*.5;vec2 bk=p/vec2(46.,17.);bk.x+=step(1.,mod(floor(bk.y),2.))*.5;vec2 bf=abs(fract(bk)-.5);float mo=smoothstep(.46,.49,max(bf.x,bf.y*.98+.0));vec3 k=u_w*(.8+.25*br)*(1.-.17*mo)*(.93+.1*h21(floor(bk)));
  float l=luma(nSoft(uv,3.)),wide=luma(nSoft(uv,15.));float sp=h21(floor(p*1.3));float m2=smoothstep(c0+.2,c0+.17,l),m1=smoothstep(c0,c0-.03,l);float os=smoothstep(c0+.18,c0-.15,wide)*u_over/100.;float cx=floor(p.x/9.),fx_=abs(fract(p.x/9.)-.5)*9.;float dr=0.;if(h11(cx+uSeed)<.45){for(int i=1;i<9;i++){float yy=uv.y+float(i)*.018*(.4+h11(cx+9.));float s=luma(nT(vec2((cx+.5)*9.*S/uRes.x,yy)));dr=max(dr,step(s,c0-.04)*step(float(i)/9.,h11(cx+4.)));}dr*=smoothstep(1.7,.9,fx_)*u_drip/100.;}
  k=mix(k,u_b*(.9+.15*br),m2*(.9-.25*step(.8,sp)*br));k=mix(k,u_a,step(1.-os*.55,sp)*.8);k=mix(k,u_a,max(m1*(.96-.1*br),smoothstep(.2,.6,dr)*.95));return vec4(clamp(k,0.,1.),1.);}`);

  /* ---------------- light and energy ---------------- */
  M('neonsign','Light','Neon Tube','Bent glass tubing along the edges, buzzing on a dark wall','sign glow tube night',
    [h('tube','Tube width',1,8,2.6,{step:.1}),h('glow','Glow',0,100,60),h('det','Detail',0,100,70),pick('col','Colour',['From picture','Red','Blue','White']),r('buzz','Buzz',0,100,20)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;float t=mix(.6,.04,u_det/100.),lr=1./(luma(nSoft(uv,8.))*1.1+.16);vec3 g=vec3(0.);float core=0.;for(int i=0;i<20;i++){float r_=float(i)<1.?0.:pow(float(i)/19.,1.7)*30.;float a=float(i)*2.4;vec2 o=vec2(cos(a),sin(a))*r_*S/uRes;float e=smoothstep(t,t+.18,length(sobel(uSrc,uv+o,u_tube*S/uRes))*lr);vec3 c=nT(uv+o);c=c/max(max(c.r,max(c.g,c.b)),.15);c=pow(c,vec3(2.2));int m=int(u_col+.5);if(m==1)c=vec3(1.,.12,.08);if(m==2)c=vec3(.1,.45,1.);if(m==3)c=vec3(1.,.9,.76);if(i==0)core=e;g+=c*e*(1.-r_/32.)*(i==0?1.6:.34);}
  float bz=1.-u_buzz/100.*.6*step(.86,h11(floor(uTime*13.)+floor(p.y/160.)*7.));vec3 wall=nT(uv)*.09*(.7+.5*vnoise(p*.4))+.012;vec3 k=wall+g*(.35+u_glow/100.*.75)*bz*.62;k+=core*vec3(.75)*bz;return vec4(clamp(1.-exp(-k*1.35),0.,1.),1.);}`);

  M('lightning','Light','Plasma Arc','Electric arcs that crawl along bright edges','electric tesla spark energy',
    [h('amt','Arcs',0,100,60),h('jag','Jagged',0,100,55),h('det','Detail',0,100,50),ink('a','Arc colour','#8fb4ff'),r('speed','Speed',0,200,100)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;float t=floor(uTime*18.*u_speed/100.);vec3 c=nT(uv);float k=0.,gl=0.;for(int i=0;i<4;i++){float f=float(i);vec2 w=(vec2(fbm(p*.045+t*1.3+f*17.),fbm(p*.045+t*2.1+f*31.))-.47)*u_jag/100.*46.;float l=luma(nSoft(uv+w*S/uRes,2.));float x=abs(l-(.25+f*.17));float fw=max(fwidth(l),.004);float on=smoothstep(.0045,.012,fwidth(l))*step(.35,vnoise(p*.012+t*.7+f*5.));k+=smoothstep(fw*1.7,0.,x)*on;gl+=exp(-x*mix(46.,16.,u_det/100.))*on*.3;}
  float a=u_amt/100.;vec3 o=c*(1.-a*.62);o+=u_a*gl*a*1.05+(u_a*.4+.6)*clamp(k,0.,1.)*a;return vec4(clamp(o,0.,1.),1.);}`);

  M('longexposure','Light','Light Trails','Highlights drawn out along a path, as if the shutter stayed open','shutter streak hand held trail',
    [h('len','Trail length',0,100,55),h('curve','Curve',-100,100,45),h('ang','Angle',0,360,20),r('thr','Only highlights',0,100,55),r('gain','Brightness',0,100,55)],
    `vec4 fx(vec2 uv){vec3 c=nT(uv);vec2 A=vec2(uRes.y/uRes.x,1.);float a=radians(u_ang);vec2 q=uv;vec3 s=vec3(0.),mx=vec3(0.);float st=u_len/100.*.55/26.;float jt=ign(uv*uRes)*.9;float rf=luma(nSoft(uv,70.));for(int i=0;i<26;i++){float f=(float(i)+jt)/26.;float an=a+(u_curve/100.)*f*2.6;q+=vec2(cos(an),sin(an))*A*st;vec3 k=nT(q);float l=luma(k);float w=smoothstep(u_thr/100.*.85,u_thr/100.*.85+.22,l)*mix(1.,smoothstep(.04,.24,l-rf),u_thr/100.);s+=k*w*(1.-f*.7);mx=max(mx,k*w*(1.-f));}
  s=s/26.*2.4+mx*.5;return vec4(clamp(1.-(1.-c)*(1.-clamp(s*u_gain/55.,0.,1.)),0.,1.),1.);}`);

  M('embers','Light','Burning Edge','The picture as paper catching fire: char, a glowing front and sparks','fire burn paper ash',
    [h('burn','Burned',0,100,45),h('edge','Glow',0,100,60),h('rough','Roughness',0,100,55),r('spark','Sparks',0,100,45)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;vec3 c=nT(uv);float n=fbm(p*.012+uSeed*3.)*.75+fbm(p*.05)*.25*u_rough/50.;float d=n+min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))*.9-u_burn/100.*1.02-.02*sin(uTime*1.3+n*20.);vec3 paper=c*mix(vec3(.28,.17,.1),vec3(1.),smoothstep(.0,.2,d));paper=mix(vec3(.03),paper,smoothstep(.0,.05,d));
  float fl=.7+.5*vnoise(p*.12+vec2(0.,-uTime*3.));float g=exp(-abs(d)*mix(90.,26.,u_edge/100.))*fl;vec3 k=d<0.?vec3(.015)+vec3(.5,.1,.02)*smoothstep(.72,.85,vnoise(p*.35+uTime*.3))*exp(d*14.)*.8:paper;k+=vec3(1.,.42,.08)*g*1.25+vec3(1.,.85,.45)*pow(g,3.)*.6;
  vec2 q=p/26.;q.y-=uTime*(1.2+h11(floor(q.x)));q.x+=sin(q.y*1.7)*.2;vec2 gi=floor(q);float sp=smoothstep(.09,.02,length(fract(q)-.2-h22(gi)*.6))*step(1.-u_spark/100.*.35,h21(gi+4.));k+=vec3(1.,.55,.18)*sp*smoothstep(.5,.0,d);return vec4(clamp(k,0.,1.),1.);}`);

  M('thermalink','Color','Heat Map Pro','Smooth thermal imaging with isotherm lines and a reading for each band','thermal infrared heat flir',
    [h('smooth','Sensor size',1,20,6),h('span','Range',0,100,55),h('iso','Isotherms',0,100,35),pick('pal','Scale',['Iron','Arctic','White hot','Lava'])],
    `vec3 hr(float t,int m){t=clamp(t,0.,1.);if(m==0)return clamp(vec3(sqrt(t)*1.12,t*t*1.05,.55*sin(t*PI*1.9)*step(t,.53)+smoothstep(.78,1.,t)),0.,1.);if(m==1)return mix(mix(vec3(.02,.05,.2),vec3(.1,.6,.85),smoothstep(0.,.5,t)),vec3(1.,.93,.62),smoothstep(.5,1.,t));if(m==2)return vec3(pow(t,1.1));return mix(mix(vec3(.04,.0,.05),vec3(.8,.06,.04),smoothstep(.05,.5,t)),vec3(1.,.9,.35),smoothstep(.5,1.,t));}
vec4 fx(vec2 uv){vec2 z=vec2(u_smooth*.8)*S;vec3 c=nSoft((floor(uv*uRes/z)+.5)*z/uRes,u_smooth*.8);c=mix(nSoft(uv,u_smooth*1.1),c,.35);float t=luma(c)*.7+c.r*.3;t=(t-.5)*mix(.7,1.9,u_span/100.)+.5+(h21(floor(uv*uRes/(S*1.6))+floor(uTime*9.))-.5)*.02;vec3 k=hr(t,int(u_pal+.5));float v=t*9.;float f=max(fwidth(v),.001);k=mix(k,vec3(1.),smoothstep(1.4,.3,abs(fract(v)-.5)/f)*u_iso/100.*.6*step(f,.6));return vec4(k,1.);}`);

  /* ---------------- warp and space ---------------- */
  M('crumple','Warp','Crumpled Paper','Folded, screwed up and flattened out again, with real creases','paper fold wrinkle poster',
    [h('amt','Creases',0,100,60),h('size','Fold size',20,160,70),h('light','Light angle',0,360,130),r('wear','Worn edges',0,100,20)],
    `float cr(vec2 p){float v=0.,a=1.;for(int i=0;i<3;i++){vec2 g=floor(p),f=fract(p);float b=9.,b2=9.;vec2 id=g;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y);float d=length(o+h22(g+o+uSeed)-f);if(d<b){b2=b;b=d;id=g+o;}else if(d<b2)b2=d;}vec2 n=h22(id+3.)-.5;v+=a*(dot(f-(id-g),n)*.9+.35*b);p=p*1.93+7.7;a*=.5;}return v;}
vec4 fx(vec2 uv){vec2 p=uv*uRes/S/u_size;float e=.012;float h0=cr(p);vec2 n=vec2(cr(p+vec2(e,0.))-h0,cr(p+vec2(0.,e))-h0)/e;n=clamp(n,-3.,3.);float A=u_amt/100.;vec3 c=nT(uv+n*A*.006);float a=radians(u_light);float li=dot(n,vec2(cos(a),sin(a)));c*=1.+li*.42*A;float w=smoothstep(1.35,2.4,length(n))*u_wear/100.*A;c=mix(c,vec3(.93,.91,.87),w*.75);return vec4(clamp(c,0.,1.),1.);}`);

  M('droste','Warp','Droste Spiral','Your picture inside itself, winding down forever','escher infinite zoom recursion',
    [h('inner','Inner size',8,60,26),h('twist','Twist',-2,2,1,{step:1}),h('speed','Zoom speed',-100,100,25),r('cx','Centre across',0,100,50),r('cy','Centre up',0,100,50)],
    `vec4 fx(vec2 uv){vec2 A=vec2(uRes.x/uRes.y,1.),C=vec2(u_cx,u_cy)/100.;vec2 p=(uv-C)*A*2.;float r_=max(length(p),1e-4),th=atan(p.y,p.x);float L=log(100./u_inner);float lr=log(r_)-uTime*u_speed/100.*.6;float tw=u_twist*L/6.28318;lr+=th*tw;lr=mod(lr,L)-L;float an=th;float R=exp(lr);vec2 q=vec2(cos(an),sin(an))*R;vec2 s=q/A*.5*1.0;
  vec2 k=s/max(max(abs(s.x),abs(s.y))*2.,1e-4);float m=exp(lr);vec2 u=C+s;u=clamp(u,0.,1.);vec3 c=nT(u);float e=smoothstep(0.,.05,abs(lr+L))*smoothstep(0.,.05,abs(lr));return vec4(c*mix(.82,1.,e),1.);}`);

  M('tinyplanet','Warp','Tiny Planet','The horizon rolled into a little world','stereographic 360 globe sphere',
    [h('zoom','Zoom',10,100,42),h('hor','Horizon',0,100,38),h('spin','Turn',0,360,0),{k:'inv',t:'b',label:'Inside out',def:0,sec:'Look'}],
    `vec4 fx(vec2 uv){vec2 p=(uv-.5)*uRes/uRes.y*2.;float r_=length(p)/(u_zoom/100.*1.2),th=atan(p.x,p.y)/6.28318+.5+u_spin/360.+uTime*.004;float v=2.*atan(r_)/PI;if(u_inv>.5)v=1.-v;v=pow(v,mix(.5,1.6,u_hor/100.));float x=abs(fract(th)*2.-1.);return vec4(nT(vec2(x*.98+.01,clamp(v,.004,.996))),1.);}`);

  M('shards','Warp','Broken Mirror','Cracked into pieces that each catch a slightly different view','glass shatter crack fragment',
    [h('n','Pieces',2,16,6),h('shift','Displacement',0,100,45),h('crack','Cracks',0,100,60),r('cx','Impact across',0,100,55),r('cy','Impact up',0,100,58)],
    `vec4 fx(vec2 uv){vec2 A=vec2(uRes.x/uRes.y,1.),C=vec2(u_cx,u_cy)/100.;vec2 p=(uv-C)*A;float N=floor(u_n+.5)+4.;float r_=length(p),th=fract(atan(p.y,p.x)/6.28318+1.)*N;float i=floor(th);float jl=(h11(mod(i,N)+uSeed)-.5)*.7,jr=(h11(mod(i+1.,N)+uSeed)-.5)*.7;if(th<i+max(jl,0.)){}float lo=i+jl;if(th<lo)i-=1.;else if(th>i+1.+jr)i+=1.;float a0=i+(h11(mod(i,N)+uSeed)-.5)*.7,a1=i+1.+(h11(mod(i+1.,N)+uSeed)-.5)*.7;
  float md=(a0+a1)*.5/N*6.28318;float ch=dot(p,vec2(cos(md),sin(md)));float w0=1e9,ring=0.;float R=.05;for(int k=0;k<7;k++){float rr=R*(.75+.6*h21(vec2(mod(i,N),float(k)+uSeed)));if(ch>rr)ring=float(k)+1.;w0=min(w0,abs(ch-rr));R*=1.62;}
  float ea=min(abs(sin((th-a0)/N*6.28318)),abs(sin((a1-th)/N*6.28318)))*r_;float e=min(w0,ea);vec2 g=vec2(mod(i,N),ring);vec2 o=h22(g+uSeed*2.+3.)-.5;float s=u_shift/100.;vec2 k=nRot((uv+o*.16*s-C)*A,(h21(g+6.)-.5)*.4*s)/A+C;vec3 c=nT(k);c*=1.+(h21(g+9.)-.5)*.55*s;float K=u_crack/100.;float w=.0012+.0035*K;
  c=mix(c,vec3(.95),smoothstep(w,w*.3,e)*K*1.3*(.45+.55*vnoise(p*40.)));c*=1.-smoothstep(w*4.,w,e)*.25*K;c+=smoothstep(.035,.0,r_)*.5*K*h21(floor(p*160.));return vec4(clamp(c,0.,1.),1.);}`);

  M('cubist','Warp','Cubist','Seen from several sides at once, then flattened','picasso facets planes collage',
    [h('size','Plane size',30,200,90),h('view','Viewpoints',0,100,55),h('shade','Plane shading',0,100,55),r('flat','Flatten colour',0,100,35)],
    `vec4 fx(vec2 uv){vec2 p=uv*uRes/S;vec3 c=vec3(0.);float sh=1.;vec2 q=uv;for(int i=0;i<3;i++){float a=h11(float(i)*3.7+uSeed+1.)*3.14;vec2 r_=nRot(p,a)/(u_size*(1.+.45*float(i)));vec2 g=floor(r_),f=fract(r_);float hh=h21(g+float(i)*13.+uSeed);if(f.x*(.5+hh)+f.y>.95)hh=fract(hh+.37);q+=(vec2(hh,fract(hh*7.3))-.5)*.12*u_view/100.;q=(q-uv)*(1.+(hh-.5)*.2*u_view/100.)+uv;float gr=mix(.72,1.2,f.x*(.5+hh)>1.-f.y?f.y:f.x);sh*=mix(1.,gr*(.85+.3*hh),u_shade/100.*.75);}
  c=nT(q);vec3 k=nSoft(q,10.);k=floor(k*5.+.5)/5.;c=mix(c,k,u_flat/100.);return vec4(clamp(c*sh,0.,1.),1.);}`);
}
const NEXT=`
vec3 nT(vec2 uv){return texture(uSrc,clamp(uv,.001,.999)).rgb;}
vec2 nRot(vec2 p,float a){float s=sin(a),c=cos(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float nCon(float l,float k){return clamp((l-.5)*(1.+k*2.)+.5,0.,1.);}
vec3 nSoft(vec2 uv,float R){if(R<.25)return nT(uv);vec2 px=S/uRes;vec3 a=nT(uv);for(int i=0;i<11;i++){float r=sqrt((float(i)+.7)/11.)*R,t=float(i)*2.39996;a+=nT(uv+vec2(cos(t),sin(t))*r*px);}return a/12.;}
vec2 nGrad(vec2 uv,float R){vec2 d=R*S/uRes;float a=luma(nT(uv+vec2(d.x,d.y))),b=luma(nT(uv+vec2(-d.x,d.y))),c=luma(nT(uv+vec2(d.x,-d.y))),e=luma(nT(uv-d));return vec2(a+c-b-e,a+b-c-e)*.5;}
float nBay(vec2 p){ivec2 i=ivec2(mod(p,4.));int v=i.x^i.y;int b=((v&1)<<3)|((i.y&1)<<2)|((v&2))|((i.y&2)>>1);return (float(b)+.5)/16.;}
float nSeg(vec2 p,vec2 a,vec2 b){vec2 u=p-a,v=b-a;return length(u-v*clamp(dot(u,v)/dot(v,v),0.,1.));}
/* twelve letters as strokes: distance to the centre line, so any weight can be drawn */
float nGlyph(int c,vec2 p){vec2 A=vec2(-.62,-.8),B=vec2(.62,-.8),C=vec2(-.62,.8),D=vec2(.62,.8),T=vec2(0.,.8),U=vec2(0.,-.8),L=vec2(-.62,0.),R=vec2(.62,0.);
  if(c==0)return abs(length(p*vec2(1.25,1.))-.8);
  if(c==1)return min(nSeg(p,C,D),nSeg(p,T,U));
  if(c==2)return min(min(nSeg(p,A,C),nSeg(p,B,D)),nSeg(p,L,R));
  if(c==3)return min(min(nSeg(p,A,C),nSeg(p,A,B)),min(nSeg(p,C,D),nSeg(p,L,vec2(.4,0.))));
  if(c==4)return min(min(nSeg(p,A,T),nSeg(p,B,T)),nSeg(p,vec2(-.38,-.25),vec2(.38,-.25)));
  if(c==5)return min(min(nSeg(p,A,C),nSeg(p,B,D)),nSeg(p,C,B));
  if(c==6)return min(nSeg(p,A,D),nSeg(p,C,B));
  if(c==7)return min(min(nSeg(p,A,C),nSeg(p,L,D)),nSeg(p,vec2(-.2,.24),B));
  if(c==8)return min(min(nSeg(p,C,vec2(0.,-.02)),nSeg(p,D,vec2(0.,-.02))),nSeg(p,vec2(0.,-.02),U));
  if(c==9)return min(nSeg(p,A,C),nSeg(p,A,B));
  if(c==10)return min(min(nSeg(p,C,D),nSeg(p,A,B)),nSeg(p,A,D));
  return min(min(nSeg(p,A,C),nSeg(p,B,D)),min(nSeg(p,C,vec2(0.,-.1)),nSeg(p,D,vec2(0.,-.1))));}
`;
