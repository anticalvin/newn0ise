/* Where things are on a face, and how they are drawn. One set of masks, used per pixel by the skin shader (viewer and game) and per texel by the bake (Low tier and export).

   Everything is placed in CANONICAL face coordinates: the position each vertex has on the undeformed base head, in eye distances from the point between the eyes (about 61.5 mm
   per unit; x left and right, y up, z forward; mouth line y -1.09, chin -1.7). A morph or an expression moves the vertex, never its canonical place, so a lip border, a freckle or
   a mole stays exactly where it belongs on every face shape and in every expression. The measurements are taken from our own base mesh. */
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);};
export const FACE_MM=61.5,MOUTH_Y=-1.09;
/* signed distance to the edge of the red of the lips: cupid's bow, the fall to the corners, the fuller curve below. Positive inside. */
export function lipSD(x,y){const ax=Math.abs(x),u=-.925-.03*(1-ss(0,.12,ax))-.165*Math.pow(cl((ax-.12)/.31),1.25),l=-1.285+.195*Math.pow(cl(ax/.43),2.6);return Math.min(u-y,y-l)-.3*ss(.405,.5,ax);}
export const lipMask=(x,y,z)=>Math.abs(x)<.52&&y>-1.36&&y<-.86?ss(-.012,.022,lipSD(x,y))*ss(-.35,-.1,z):0;
/* where the sun leaves freckles: cheeks and nose first, then forehead, then shoulders, chest and forearms as the amount goes up */
export function freckleDensity(x,y,z,amt){
  const ax=Math.abs(x),front=ss(-.75,-.15,z),lid=(1-ss(.3,.5,Math.hypot((ax-.5)*1.1,(y-.03)*1.9)));
  const a=(ax-.42)/.72,b=(y+.4)/.44,c=(y-.85)/.4,d=(y+1.5)/.35;
  const face=front*Math.max(Math.exp(-a*a-b*b),.42*Math.exp(-c*c-ax*ax*.8),.3*Math.exp(-d*d-ax*ax))*(1-lid);
  const body=.75*ss(.3,.8,amt)*(1-ss(-3.6,-2.7,y))*ss(-9.5,-7,y);
  return cl(Math.max(face,body)*(.25+amt*1.05));
}
/* skCrease's shade (how dark each line is), for the picture that goes into a file: same lines, same places. n: a 0..1 noise */
export function creaseShade(x,y,z,age,n){
  const ax=Math.abs(x),fr=ss(-.55,.05,z),L=(d,w)=>Math.exp(-(d/w)*(d/w)),wob=n(x*2.3,y*2.3,1)-.5,fine=n(x*9,y*9,6);let k=0;if(age<.01||y<-4.6||y>1.75)return 0;
  if(y>.5){const f=fr*(1-ss(.85,1.25,ax)),yy=y+.10*wob-.055*Math.cos(ax*3.1)+.012*(fine-.5),up=age*.85;for(let i=0;i<4;i++)k+=f*ss(.28,.55,n(x*1.9+i*7,i*3,2)+.25*up)*(1-.16*i)*up*.62*L(yy-(.80+i*.185+.03*Math.sin(i*5)),.02);}
  if(y>.05&&y<1)k+=fr*ss(.10,.26,y)*(1-ss(.40,.66+.16*fine,y))*age*.7*(x>0?1:.8)*.6*L(ax-(.115+.10*(y-.35)+.09*wob)-(x>0?.012:0),.018);
  if(ax>.7&&ax<1.35&&Math.abs(y)<.5){const px=ax-.7,py=y+.02,r=Math.hypot(px,py),a=Math.atan2(py,px)+.25*wob,w=a*2.9+.5,q=Math.abs(w-Math.floor(w)-.5)/2.9*r;k+=ss(.08,.15,r)*(1-ss(.17+.16*wob,.40,r+.14*(fine-.5)))*(1-ss(.55,.85,Math.abs(a)))*age*.9*.36*L(q,.012);}
  if(ax>.15&&ax<.9&&y<.05&&y>-.75){const p=(ax-.5)/.34,r=Math.hypot(p,(y+.02)/.32);k+=fr*(1-ss(-.12,0,y))*(1-ss(.75,1,Math.abs(p)))*age*.42*L(r-1.05,.09);}
  if(y<-.45&&y>-1.75){const t=cl((-.62-y)/.62),nl=.1+age*.95;k+=fr*nl*ss(.55,.70,-y)*(1-ss(1.10,1.34,-y))*.6*L(ax-(.30+.25*t+.05*t*t+.02*wob),.026);k+=fr*Math.max(0,nl-.35)*ss(1.18,1.28,-y)*(1-ss(1.42,1.6,-y))*.5*L(ax-(.47+.05*ss(1.2,1.6,-y))-.02*wob,.022);}
  if(y<-2.2){const yy=y+.12*wob+.04*Math.cos(x*2),w=age*ss(-1.2,-.4,z)*(1-ss(1,1.4,ax));for(let i=0;i<3;i++)k+=w*.45*L(yy+2.55+i*.42,.02);}
  return cl(k*(.62+.76*fine));
}
export const FACE_GLSL=`
float skHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float skNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(skHash(i),skHash(i+vec3(1,0,0)),f.x),mix(skHash(i+vec3(0,1,0)),skHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(skHash(i+vec3(0,0,1)),skHash(i+vec3(1,0,1)),f.x),mix(skHash(i+vec3(0,1,1)),skHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 skHash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float lipSD(vec3 c){float ax=abs(c.x),u=-.925-.03*(1.-smoothstep(0.,.12,ax))-.165*pow(clamp((ax-.12)/.31,0.,1.),1.25),l=-1.285+.195*pow(clamp(ax/.43,0.,1.),2.6);return min(u-c.y,c.y-l)-.3*smoothstep(.405,.5,ax);}
float frDensity(vec3 c,float amt){float ax=abs(c.x),front=smoothstep(-.75,-.15,c.z),lid=1.-smoothstep(.3,.5,length(vec2((ax-.5)*1.1,(c.y-.03)*1.9)));
 float a=(ax-.42)/.72,b=(c.y+.4)/.44,d=(c.y-.85)/.4,e=(c.y+1.5)/.35;
 float face=front*max(exp(-a*a-b*b),max(.42*exp(-d*d-ax*ax*.8),.3*exp(-e*e-ax*ax)))*(1.-lid),body=.75*smoothstep(.3,.8,amt)*(1.-smoothstep(-3.6,-2.7,c.y))*smoothstep(-9.5,-7.,c.y);
 return clamp(max(face,body)*(.25+amt*1.05),0.,1.);}
/* Creases. Every line is placed on the canonical face and broken up, so no two are parallel for long. age 0..1; mv: brows raised, brows drawn together, smile, unused.
   x: depth in metres, y: how much light it loses */
float crL(float d,float w){d/=w;return exp(-d*d);}
vec2 skCrease(vec3 c,float age,vec4 mv){float ax=abs(c.x),fr=smoothstep(-.55,.05,c.z),h=0.,k=0.;vec3 n3=vec3(c.x*2.3,c.y*2.3,1.);float wob=(skNoise(n3)-.5),fine=skNoise(vec3(c.xy*9.,6.));
 float up=clamp(age*.85+mv.x,0.,1.35);
 if(up>.01&&c.y>.5&&c.y<1.75){float f=fr*(1.-smoothstep(.85,1.25,ax)),yy=c.y+.10*wob-.055*cos(ax*3.1)+.012*(fine-.5);for(int i=0;i<4;i++){float fi=float(i),y0=.80+fi*.185+.03*sin(fi*5.),br=smoothstep(.28,.55,skNoise(vec3(c.x*1.9+fi*7.,fi*3.,2.))+.25*up);float s=f*br*(1.-.16*fi)*up;h+=s*(.00062*crL(yy-y0,.026)-.00020*crL(yy-y0-.055,.04));k+=s*.62*crL(yy-y0,.017);}}
 float fw=clamp(age*.7+mv.y*1.1,0.,1.4);
 if(fw>.01&&c.y>.05&&c.y<1.){float f=fr*smoothstep(.10,.26,c.y)*(1.-smoothstep(.40,.66+.16*fine,c.y)),d=ax-(.115+.10*(c.y-.35)+.09*wob)-(c.x>0.?.012:0.);float s=f*fw*(c.x>0.?1.:.8);h+=s*.00075*crL(d,.024);k+=s*.6*crL(d,.016);h+=fr*fw*.0004*crL(c.y-.10,.03)*(1.-smoothstep(.10,.2,ax));}
 float cf=clamp(age*.9+mv.z*.8,0.,1.35);
 if(cf>.01&&ax>.7&&ax<1.35&&abs(c.y)<.5){vec2 p=vec2(ax-.70,c.y+.02);float r=length(p),a=atan(p.y,p.x)+.25*wob,s=smoothstep(.08,.15,r)*(1.-smoothstep(.17+.16*wob,.40,r+.14*(fine-.5)))*(1.-smoothstep(.55,.85,abs(a)))*cf;float q=abs(fract(a*2.9+.5)-.5)/2.9*r;h+=s*.00032*crL(q,.013);k+=s*.36*crL(q,.010);}
 float bg=clamp(age*1.05,0.,1.);
 if(bg>.01&&ax>.15&&ax<.9&&c.y<.05&&c.y>-.75){vec2 p=vec2((ax-.50)/.34,(c.y+.02)/.32);float r=length(p),s=fr*(1.-smoothstep(-.12,0.,c.y))*(1.-smoothstep(.75,1.,abs(p.x)));h+=s*bg*(.00080*crL(r-1.05,.13)-.00055*crL(r-.75,.2));k+=s*bg*.42*crL(r-1.05,.09);h+=s*bg*.00022*crL(abs(fract(r*4.5+wob)-.5),.14)*(1.-smoothstep(.9,1.05,r));}
 float nl=clamp(.10+age*.95+mv.z*.6,0.,1.4)*step(.01,age+mv.z);
 if(nl>.01&&c.y<-.45&&c.y>-1.75){float t=clamp((-.62-c.y)/.62,0.,1.),x0=.30+.25*t+.05*t*t+.02*wob,d=ax-x0;float s=fr*nl*smoothstep(.55,.70,-c.y);s*=1.-smoothstep(1.10,1.34,-c.y);h+=s*(.00105*crL(d,.035)-.00055*crL(d-.075,.07));k+=s*.6*crL(d,.024);
  float d2=ax-(.47+.05*smoothstep(1.2,1.6,-c.y))-.02*wob,s2=fr*max(0.,nl-.35)*smoothstep(1.18,1.28,-c.y)*(1.-smoothstep(1.42,1.6,-c.y));h+=s2*.0008*crL(d2,.03);k+=s2*.5*crL(d2,.02);}
 if(age>.05&&c.y<-2.2){float yy=c.y+.12*wob+.04*cos(c.x*2.),s=age*smoothstep(-1.2,-.4,c.z)*(1.-smoothstep(1.,1.4,ax));for(int i=0;i<3;i++){float d=yy+2.55+float(i)*.42;h+=s*.00065*crL(d,.028);k+=s*.45*crL(d,.018);}}
 return vec2(h,k)*(.62+.76*fine);}
/* Round marks from little spheres scattered through space: the skin cuts each one into a disc of its own size, so there is no grid, no stretching and no seam. p and cell in mm. */
float skMarks(vec3 p,float cell,float r0,float r1,float dens,float soft){vec3 q=p/cell,b=floor(q-.5);float k=0.;
 for(int i=0;i<8;i++){vec3 g=b+vec3(float(i&1),float((i>>1)&1),float(i>>2)),h=skHash3(g+17.3);if(h.x>dens)continue;vec3 j=skHash3(g+71.9);
  float r=mix(r0,r1,j.x*j.x*j.y),d=length((q-g-.22-.56*h.yzx*vec3(1.,1.,1.)*vec3(1.))*cell);k=max(k,(1.-smoothstep(r*(1.-soft),r*(1.+soft*.6),d))*(.35+.65*j.z));}
 return k;}
`;
