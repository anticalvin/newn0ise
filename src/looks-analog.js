/* Analog video built from what the machines really do, not from random blocks: a tape deck, an aerial, a scrambled cable channel, a set that lost
   sync, a LaserDisc, a studio monitor and a dither that works in light. Single pass, plain controls. Helper names carry an "a" prefix. */
const KIT = `
const mat3 aToY=mat3(.299,.5959,.2115,.587,-.2746,-.5227,.114,-.3213,.3112),aToR=mat3(1.,1.,1.,.956,-.272,-1.106,.619,-.647,1.703);
float aH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float aN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(aH(i),aH(i+vec2(1.,0.)),f.x),mix(aH(i+vec2(0.,1.)),aH(i+1.),f.x),f.y);}
float aS(vec2 p){return aN(p)*2.-1.;}
vec3 aIn(float x,float y){return aToY*texture(uSrc,vec2(clamp(x,.001,.999),clamp(y,.001,.999))).rgb;}
vec3 aLin(vec3 c){return pow(max(c,0.),vec3(2.2));}
vec3 aGam(vec3 c){return pow(clamp(c,0.,1.),vec3(1./2.2));}
float aL1(float g){return pow(max(g,0.),2.2);}
`;
const VHS = `vec4 fx(vec2 uv){float L=480.,t=uTime,fr=floor(t*29.97),ln=floor((1.-uv.y)*L),y=1.-(ln+.5)/L,g=u_gen+u_speed*.7,wob=u_wob/100.;
  /* the deck cannot hold every line in time: slow sway, fast flutter, and a bend at the top where tape tension is wrong */
  float off=(aS(vec2(ln*.017,t*.8))*.0032+aS(vec2(ln*.11,t*7.))*.0011+(aH(vec2(ln,fr))-.5)*.0009)*wob*(1.+g*.35)+exp(-ln/13.)*.02*wob*aS(vec2(t*.6,3.));
  /* tracking: the head reads between two tracks, so a band of the picture turns to noise */
  float tb=fract(t*.045+.35*aN(vec2(t*.21,8.))),d=abs(uv.y-tb);d=min(d,1.-d);float tr=u_track/100.,bw=.035+.09*tr,band=smoothstep(bw,bw*.25,d+.02*aS(vec2(ln*.09,fr)))*min(1.,tr*1.6);off+=band*(aS(vec2(ln*.31,fr*3.))*.03+.012*sin(ln*.21+t*9.));
  /* the last lines of a field are where one head hands over to the other */
  float hs=u_head/100.*smoothstep(L-15.,L-7.,ln);off+=hs*(.045+.05*aN(vec2(ln*.35,fr))+.012*(ln-L+15.)*aH(vec2(fr,2.)));
  float x=uv.x+off,sY=.0011*(1.+.55*g),wide=0.,Y=0.,w=0.,w2=0.;
  for(int i=-6;i<=6;i++){float k=float(i),s=aIn(x+k*sY*.8,y).x,a=exp(-k*k/5.),b=exp(-k*k/26.);Y+=s*a;w+=a;wide+=s*b;w2+=b;}Y/=w;wide/=w2;
  /* colour is recorded with about a tenth of the detail, arrives late and slides down with every copy */
  vec2 C=vec2(0.);w=0.;float sC=.0042*(1.+.3*g),dl=.0035+.0016*g;for(int i=-6;i<=6;i++){float k=float(i),a=exp(-k*k/14.);C+=a*.5*(aIn(x-dl+k*sC*.62,y+(1.+g)/L).yz+aIn(x-dl+k*sC*.62,y+(3.+g)/L).yz);w+=a;}C/=w;
  float sh=u_sharp/100.;Y+=(Y-wide)*(1.1+.5*g)*sh;Y+=sh*.22*(Y-aIn(x-sY*7.,y).x)*exp(-abs(Y-wide)*3.)*.5;
  float nz=u_noise/100.*(1.+.35*g),dark=mix(1.25,.7,clamp(Y,0.,1.)),fn=aN(vec2(uv.x*330.,ln*1.7+fr*31.))-.5+.6*(aN(vec2(uv.x*95.,ln+fr*17.))-.5);Y+=fn*nz*.17*dark;
  C+=vec2(aS(vec2(uv.x*17.,ln*.22+fr*5.)),aS(vec2(uv.x*17.+40.,ln*.22+fr*5.)))*nz*.05;C*=1.+aS(vec2(ln*.5,fr))*nz*.12;
  float e=max(band,hs*.8);Y=mix(Y,.32+.75*(aN(vec2(uv.x*140.,ln*3.+fr*13.))-.35),e*.8*step(.3,aN(vec2(uv.x*6.+fr,ln*.6))));C*=1.-.85*e;
  /* a dropout is a flake of missing coating: the line flashes and the deck slowly recovers */
  float dr=u_drop/100.*(1.+.3*g);for(int i=0;i<3;i++){float q=float(i),id=floor((ln+q*2.)/3.),ev=floor(t*15.+q*.33);if(aH(vec2(id,ev+q*7.))<dr*.012){float a=aH(vec2(id,ev+3.)),l=.02+.16*pow(aH(vec2(id,ev+5.)),3.),k=(uv.x-a)/l;if(k>0.&&k<4.)Y=mix(Y,1.02,exp(-k*1.7)*(.55+.45*aH(vec2(floor(uv.x*420.),ln))));}}
  Y=.035+Y*.95;Y=Y>.86?.86+.13*(1.-exp(-(Y-.86)/.13)):Y;return vec4(clamp(aToR*vec3(Y,C*u_sat/100.*.95),0.,1.),1.);}`;
export function installLooksAnalog(c) {
  const {defineModule,SS} = c, r = (k,label,min,max,def,sec,hero) => ({k,label,min,max,def,sec,...(hero ? {hero:true} : {})}), pick = (k,label,opts,def,sec) => ({k,label,t:'c',opts,def,sec,hero:true}), M = d => defineModule({...d,frag:SS+KIT+d.frag});

  M({id:'avhs',family:'Signal / CRT',name:'VHS Deck',description:'A real tape deck: soft picture, colour that lags and bleeds, unsteady lines, head switching at the bottom edge',
    params:[pick('speed','Tape speed',['SP','LP','EP'],0,'Tape'),r('gen','Copies of copies',0,6,1,'Tape',1),r('wob','Unsteady lines',0,100,35,'Tape',1),r('noise','Tape noise',0,100,22,'Tape',1),r('track','Tracking error',0,100,0,'Deck',1),r('head','Head switching',0,100,55,'Deck'),r('drop','Dropouts',0,100,12,'Tape'),r('sharp','Deck sharpness',0,100,50,'Deck'),r('sat','Colour',0,200,100,'Deck')],
    frag:VHS});

  M({id:'tapewobble',family:'Signal / CRT',name:'Tape Wobble',description:'Only the unsteady part of tape: swaying lines, dropouts and the torn strip at the bottom',
    params:[r('wob','Wobble',0,100,40,'Tape',1),r('drop','Dropouts',0,100,30,'Tape',1),r('head','Head noise',0,100,50,'Tape',1)],
    frag:VHS.replace(/u_(speed|gen|noise|track|sharp|sat)\b/g,(_,k) => ({speed:'0.',gen:'0.',noise:'12.',track:'0.',sharp:'35.',sat:'100.'})[k])});

  M({id:'aaerial',family:'Signal / CRT',name:'Aerial TV',description:'Colour television through a roof aerial: crawling dots, rainbow edges, echoes from hills and real reception noise',
    params:[r('recep','Reception',0,100,68,'Aerial',1),r('ghost','Echo',0,100,25,'Aerial',1),r('delay','Echo distance',1,100,30,'Aerial'),r('dots','Dot crawl',0,100,55,'Colour',1),r('rain','Rainbows',0,100,45,'Colour',1),r('hum','Mains hum',0,100,15,'Aerial'),r('tint','Tint',-60,60,0,'Colour'),r('sat','Colour',0,200,105,'Colour')],
    frag:`vec4 fx(vec2 uv){float L=480.,W=754.,t=uTime,fr=floor(t*29.97),ln=floor((1.-uv.y)*L),y=1.-(ln+.5)/L,bad=1.-u_recep/100.,X=uv.x*W+aS(vec2(ln*.05,t*3.))*bad*bad*5.;
  float lp=3.14159265*(ln+mod(fr,2.)),Y=0.,wY=0.,wC=0.,Yn=0.,wn=0.;vec2 C=vec2(0.);
  /* the whole picture travels as one wave; colour rides on it at a quarter of the sample rate, and the set has to pull them apart again */
  for(int i=-8;i<=8;i++){float k=float(i),xs=floor(X)+k,ph=1.5707963*xs+lp;vec3 q=aIn(xs/W,y);vec3 e=aIn((xs-4.-u_delay*.8)/W,y);q+=e*u_ghost/100.*.38;
    float s=q.x+(q.y*cos(ph)+q.z*sin(ph));float n=aH(vec2(xs,ln+fr*7.))-.5;s+=n*(.06*bad+1.15*bad*bad*bad)+.35*bad*bad*(aN(vec2(xs*.19,ln+fr*3.))-.5);
    float a=exp(-k*k/7.),b=exp(-k*k/24.),m=exp(-k*k/1.1);Y+=s*a;wY+=a;Yn+=s*m;wn+=m;float lk=mix(0.,1.,u_rain/100.);C+=2.*b*vec2(cos(ph),sin(ph))*mix(s-q.x*(1.-lk),s,lk);wC+=b;}
  Y/=wY;Yn/=wn;C/=wC;Y=mix(Y,Yn,u_dots/100.*.75);float a=u_tint*.0174533;C=mat2(cos(a),sin(a),-sin(a),cos(a))*C;C*=smoothstep(.98,.55,bad)*u_sat/100.;
  Y*=1.-bad*.12;Y+=u_hum/100.*.09*sin(6.2831853*(uv.y*1.5+t*.31));
  /* sparks from a passing engine */
  float sp=step(1.-.06*bad*bad*bad,aH(vec2(ln,fr+5.))),s0=aH(vec2(ln,fr+6.));Y+=sp*exp(-abs(uv.x-s0)*(9.+30.*aH(vec2(ln,fr+8.))))*aN(vec2(uv.x*260.,ln+fr))*1.1;
  return vec4(clamp(aToR*vec3(Y,C),0.,1.),1.);}`});

  M({id:'ascramble',family:'Glitch',name:'Scrambled Channel',description:'A pay channel without the box: hidden sync bends the picture, brightness flips and colours are wrong',
    params:[r('bend','Bend',0,100,60,'Scramble',1),r('flip','Flipped brightness',0,100,40,'Scramble',1),r('hue','Wrong colour',0,100,60,'Scramble',1),r('bar','Sync bar',0,100,70,'Scramble'),r('rate','Speed',0,100,35,'Scramble',1),r('noise','Noise',0,100,25,'Scramble')],
    frag:`vec4 fx(vec2 uv){float L=480.,t=uTime*(.15+u_rate/50.),fr=floor(uTime*29.97),ln=floor((1.-uv.y)*L),y=1.-(ln+.5)/L,b=u_bend/100.;
  /* without a sync edge the set guesses where a line starts from the picture itself, so bright areas pull it aside */
  float pull=0.;for(int i=0;i<6;i++)pull+=aIn(.08+float(i)*.16,y).x;pull=pull/6.-.4;float off=b*(.16*aS(vec2(ln*.006,t))+.06*aS(vec2(ln*.03,t*2.3))+.22*pull+.004*aS(vec2(ln*.9,fr)));float jump=step(.72,aN(vec2(ln*.012+5.,floor(t*1.7))));off+=jump*b*.31;
  float x=fract(uv.x+off+.04*t*b)*1.17,blank=step(1.,x)*u_bar/100.;x=min(x,.999);vec3 q=vec3(0.);float w=0.;for(int i=-3;i<=3;i++){float k=float(i),a=exp(-k*k/4.);vec3 s=aIn(x+k*.0014,y);q.x+=s.x*a;s=aIn(x-.006+k*.005,y);q.yz+=s.yz*a;w+=a;}q/=w;
  float inv=smoothstep(.45,.55,aN(vec2(ln*.009-t*.4,t*.7)))*u_flip/100.;q.x=mix(q.x,.92-q.x,inv);float a=6.2831853*(aS(vec2(ln*.004,t*.5))+.5*inv)*u_hue/100.;q.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.yz*(1.+.5*u_hue/100.);
  /* what a hidden sync bar looks like: grey shoulders, a black pulse and the colour reference */
  float bx=(x-1.)/.17;bx=(fract(uv.x+off+.04*t*b)*1.17-1.)/.17;vec3 bar=vec3(.28,0.,0.);if(bx>.12&&bx<.5)bar.x=.02;if(bx>.58&&bx<.8)bar=vec3(.3,-.16*sin(uv.x*uRes.x*.9/S),.08);q=mix(q,bar,blank);
  q.x+=(aN(vec2(uv.x*420.,ln+fr*19.))-.5)*u_noise/100.*.4;return vec4(clamp(aToR*q,0.,1.),1.);}`});

  M({id:'ahold',family:'Glitch',name:'Lost Hold',description:'A set that cannot lock on: the picture rolls past its black frame bar and leans over sideways',
    params:[r('roll','Vertical roll',0,100,35,'Hold',1),r('lean','Sideways lean',0,100,16,'Hold',1),r('catch','Tries to lock',0,100,60,'Hold',1),r('burst','Colour loss',0,100,40,'Hold'),r('soft','Soft picture',0,100,30,'Picture')],
    frag:`vec4 fx(vec2 uv){float t=uTime,L=525.,fr=floor(t*29.97),cy=fract(t*.23),lock=mix(1.,smoothstep(.0,.25,cy)*smoothstep(1.,.7,cy),u_catch/100.),k=floor(t*.23);
  float roll=u_roll/100.*(t*.55+lock*.35*sin(t*1.7+k)),yy=fract(uv.y*1.0+roll*step(.001,u_roll))*1.085,ln=floor(yy*L);
  float lean=u_lean/100.*lock*(1.2*sin(k*2.1+t*.7)),skew=(uv.y-.5)*lean+.012*u_lean/100.*aS(vec2(ln*.06,t*4.))+.1*u_lean/100.*exp(-uv.y*0.-(1.-uv.y)*9.)*sin(t*2.3);float xx=fract(uv.x+skew*1.0+(abs(lean)>.55?floor(uv.y*3.)*.0:0.))*mix(1.,1.18,step(.001,abs(lean)));
  float s=.0006+.0028*u_soft/100.;vec3 q=vec3(0.);float w=0.;for(int i=-3;i<=3;i++){float j=float(i),a=exp(-j*j/4.);q.x+=aIn(xx+j*s,yy).x*a;q.yz+=aIn(xx-.004+j*s*3.,yy).yz*a;w+=a;}q/=w;
  float lost=u_burst/100.*lock*smoothstep(.35,.65,aN(vec2(ln*.02,t*1.9)));q.yz*=1.-lost;
  if(xx>1.){float b=(xx-1.)/.18;q=vec3(b>.15&&b<.5?.0:.07,0.,0.);if(b>.58&&b<.82)q=vec3(.1,-.12*step(.5,fract(uv.x*uRes.x/S/4.)),.03);}
  /* the frame bar: black, with the brighter hammer-shaped sync pulses inside it */
  if(yy>1.){float b=(yy-1.)/.085,p=fract(uv.x*2.+skew*2.);q=vec3(.055,0.,0.);if(b>.32&&b<.62&&p>.08)q.x=.0;if(b<.08||b>.92)q.x=.09;}
  return vec4(clamp(aToR*q,0.,1.),1.);}`});

  M({id:'alaserdisc',family:'Signal / CRT',name:'LaserDisc',description:'The sharpest home video of its time: clean picture, shimmering colour in fine detail, and disc rot if you want it',
    params:[r('comb','Colour shimmer',0,100,45,'Disc',1),r('cross','Neighbour track',0,100,15,'Disc'),r('rot','Disc rot',0,100,10,'Disc',1),r('noise','Colour noise',0,100,25,'Disc',1),r('sharp','Sharpness',0,100,45,'Disc',1)],
    frag:`vec4 fx(vec2 uv){float L=480.,W=850.,t=uTime,fr=floor(t*29.97),ln=floor((1.-uv.y)*L),y=1.-(ln+.5)/L,X=uv.x*W;vec3 q=vec3(0.);float w=0.,wc=0.,hi=0.;vec2 cr=vec2(0.);
  for(int i=-5;i<=5;i++){float k=float(i),xs=X+k;vec3 s=aIn(xs/W,y);float a=exp(-k*k/1.4),b=exp(-k*k/9.),ph=1.5707963*xs+3.14159265*(ln+fr);q.x+=s.x*a;w+=a;q.yz+=s.yz*b;wc+=b;cr+=s.x*vec2(cos(ph),sin(ph))*b;hi+=s.x*b;}
  q.x/=w;q.yz/=wc;hi/=wc;cr/=wc;q.yz+=cr*u_comb/100.*2.2;q.x+=(q.x-hi)*u_sharp/100.*1.1;float up=aIn(uv.x,y+2./L).x-q.x;q.x+=up*u_cross/100.*.14*sin(uv.x*90.+ln*1.3+t*11.);
  q.yz+=vec2(aS(vec2(uv.x*48.,ln*.8+fr*7.)),aS(vec2(uv.x*48.+9.,ln*.8+fr*7.)))*u_noise/100.*.05;
  float rr=u_rot/100.;vec2 cell=vec2(floor(uv.x*230.),ln);float h=aH(cell+vec2(fr*3.,fr));if(h<rr*rr*.03){float k=aH(cell+fr);q.x=k>.4?1.:.0;q.yz=vec2(k-.5,.5-aH(cell*1.7))*.5;}
  return vec4(clamp(aToR*q,0.,1.),1.);}`});

  M({id:'amonitor',family:'Signal / CRT',name:'Studio Monitor',description:'A tube drawn in real light: every line is a beam that widens as it brightens, seen through a grille, slots or dots',
    params:[pick('mask','Tube',['Grille','Slots','Dots'],0,'Tube'),r('lines','Lines',120,720,300,'Beam',1),r('beam','Line gaps',0,100,60,'Beam',1),r('pitch','Mask size',2,16,4,'Tube',1),r('str','Mask strength',0,100,55,'Tube',1),r('glow','Glass glow',0,100,35,'Glass',1),r('curve','Curve',0,100,18,'Glass'),r('conv','Colour alignment',0,100,12,'Tube'),r('gain','Brightness',50,200,110,'Beam')],
    frag:`vec3 aLine(float x,float n,float L){float y=1.-(n+.5)/L;vec3 a=vec3(0.);float w=0.,s=.55/L*uRes.y/uRes.x,cv=u_conv/100.*.0016;for(int i=-2;i<=2;i++){float k=float(i),g=exp(-k*k/2.2);a+=g*aLin(vec3(texture(uSrc,vec2(x+k*s-cv,y)).r,texture(uSrc,vec2(x+k*s,y)).g,texture(uSrc,vec2(x+k*s+cv,y)).b));w+=g;}return a/w;}
  vec4 fx(vec2 uv){float L=u_lines;vec2 p=uv*2.-1.;float cu=u_curve/100.*.16;p*=1.+cu*vec2(p.y*p.y,p.x*p.x);vec2 q=p*.5+.5;vec2 as=vec2(uRes.x/uRes.y,1.),rr=vec2(.02+.05*u_curve/100.),bx=abs(p)*as-as+rr;float in_=1.-smoothstep(-1.5/uRes.y,2.5/uRes.y,length(max(bx,0.))-rr.x);
  float f=(1.-q.y)*L-.5,n0=floor(f);vec3 o=vec3(0.);float gap=u_beam/100.,fine=smoothstep(1.6,3.2,uRes.y/L);
  for(int i=-1;i<=2;i++){float n=n0+float(i),d=f-n;vec3 c=aLine(q.x,n,L),sg=mix(vec3(.52),mix(vec3(.2),vec3(.46),sqrt(clamp(c,0.,1.))),gap*fine);o+=c*exp(-d*d/(2.*sg*sg))/(sg*2.5066);}
  vec2 m=gl_FragCoord.xy/S;float P=max(u_pitch,3./S);vec3 k;float sm=.9;if(u_mask<.5){vec3 ph=fract(vec3(m.x/P)+vec3(0.,.6667,.3333));k=.5+.5*cos(6.2831853*(ph-.5));k=pow(k,vec3(sm));}
  else if(u_mask<1.5){float col=floor(m.x/P);vec3 ph=fract(vec3(m.x/P)+vec3(0.,.6667,.3333));k=.5+.5*cos(6.2831853*(ph-.5));float sy=abs(fract(m.y/(P*1.5)+.5*mod(col,2.))-.5);k*=smoothstep(.5,.36,sy);}
  else{vec2 g=vec2(m.x/P,m.y/(P*.8660254));float row=floor(g.y);vec3 a=vec3(0.);for(int c=0;c<3;c++){vec2 h=vec2(fract(g.x+.5*mod(row,2.)+float(c)*.33333)-.5,(fract(g.y)-.5)*.866);a[c]=smoothstep(.34,.12,length(h*vec2(1.2,1.)));}k=a;}
  float avg=u_mask<.5?.52:u_mask<1.5?.43:.27;vec3 ms=mix(vec3(1.),k/avg,u_str/100.);vec3 lit=o*ms;vec3 gl=vec3(0.);for(int i=0;i<20;i++){float r=sqrt((float(i)+.5)/20.),a=float(i)*2.39996;gl+=aLin(texture(uSrc,clamp(q+vec2(cos(a),sin(a))*r*.035*vec2(uRes.y/uRes.x,1.),0.,1.)).rgb);}gl/=20.;
  lit=lit*(1.-.12*u_glow/100.)+gl*vec3(1.05,.95,.9)*u_glow/100.*.16;lit*=u_gain/100.*(1.-.22*dot(p,p)*.5);lit=lit/(1.+.18*max(lit-.7,0.));return vec4(aGam(lit)*in_,1.);}`});

  M({id:'adither',family:'Dither',name:'Reference Dither',description:'Dither worked out in real light, so tones stay true from black to white, with a noise that has no pattern',
    params:[pick('pat','Pattern',['Blue noise','Fine grid','Print dots','Lines'],0,'Dither'),pick('ink','Colours',['Picture','Black and white','Two inks'],0,'Colour'),r('lev','Levels',2,16,4,'Dither',1),r('cell','Dot size',1,16,2,'Dither',1),r('con','Contrast',0,200,110,'Colour',1),r('dark','Dark ink',0,360,235,'Colour'),r('light','Light ink',0,360,45,'Colour'),{k:'live',label:'Moving grain',t:'b',def:false,sec:'Dither'}],
    frag:`float aBlue(vec2 p){float c=aH(p),s=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){if(x==0&&y==0)continue;float g=exp(-float(x*x+y*y)/1.9);s+=g*aH(p+vec2(x,y));w+=g;}float v=(c-s/w)/.315;return clamp(.5+.5*sign(v)*sqrt(1.-exp(-.63662*v*v)),.004,.996);}
  float aGrid(vec2 p){float v=0.,a=.25;vec2 q=mod(p,16.);for(int i=0;i<4;i++){vec2 b=mod(q,2.);v+=a*(b.x<.5?(b.y<.5?0.:3.):(b.y<.5?2.:1.));q=floor(q/2.);a*=.25;}return v+.002;}
  float aHueC(float h,int c){return clamp(abs(mod(h/60.+(c==0?0.:c==1?4.:2.),6.)-3.)-1.,0.,1.);}
  float aThr(vec2 c,float k){float s=u_live>.5?floor(uTime*12.)*17.:0.;if(u_pat<.5)return aBlue(c+k*61.+s);if(u_pat<1.5)return aGrid(c+k*3.);float an=k*.5236+.7854;vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*c/(u_pat<2.5?5.6:5.);if(u_pat<2.5)return .5+.249*(cos(q.x*6.2832)+cos(q.y*6.2832));return .5+.499*cos(q.y*6.2832);}
  vec4 fx(vec2 uv){float z=max(1.,floor(u_cell*S+.5));vec2 c=floor(gl_FragCoord.xy/z),m=(c+.5)*z/uRes,e=z*.25/uRes;m+=uv-gl_FragCoord.xy/uRes;vec3 a=vec3(0.);for(int i=0;i<4;i++)a+=aLin(texture(uSrc,clamp(m+e*vec2(i%2==0?-1.:1.,i<2?-1.:1.),0.,1.)).rgb);a=aGam(a/4.);a=clamp((a-.5)*u_con/100.+.5,0.,1.);
  float N=u_lev-1.;if(u_ink>.5)a=vec3(aGam(vec3(dot(aLin(a),vec3(.2126,.7152,.0722)))).x);vec3 o;for(int i=0;i<3;i++){float k=u_ink>.5?0.:float(i),lo=floor(min(a[i],.99999)*N)/N,hi=lo+1./N,pr=(aL1(a[i])-aL1(lo))/(aL1(hi)-aL1(lo));o[i]=aThr(c,k)<pr?hi:lo;}
  if(u_ink>1.5){vec3 d,l;for(int i=0;i<3;i++){d[i]=mix(.05,.3,aHueC(u_dark,i));l[i]=mix(.72,1.,aHueC(u_light,i));}o=mix(d,l,o.x);}return vec4(o,1.);}`});
}
