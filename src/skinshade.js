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
export const FACE_GLSL=`
float skHash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float skNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(skHash(i),skHash(i+vec3(1,0,0)),f.x),mix(skHash(i+vec3(0,1,0)),skHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(skHash(i+vec3(0,0,1)),skHash(i+vec3(1,0,1)),f.x),mix(skHash(i+vec3(0,1,1)),skHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 skHash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float lipSD(vec3 c){float ax=abs(c.x),u=-.925-.03*(1.-smoothstep(0.,.12,ax))-.165*pow(clamp((ax-.12)/.31,0.,1.),1.25),l=-1.285+.195*pow(clamp(ax/.43,0.,1.),2.6);return min(u-c.y,c.y-l)-.3*smoothstep(.405,.5,ax);}
float frDensity(vec3 c,float amt){float ax=abs(c.x),front=smoothstep(-.75,-.15,c.z),lid=1.-smoothstep(.3,.5,length(vec2((ax-.5)*1.1,(c.y-.03)*1.9)));
 float a=(ax-.42)/.72,b=(c.y+.4)/.44,d=(c.y-.85)/.4,e=(c.y+1.5)/.35;
 float face=front*max(exp(-a*a-b*b),max(.42*exp(-d*d-ax*ax*.8),.3*exp(-e*e-ax*ax)))*(1.-lid),body=.75*smoothstep(.3,.8,amt)*(1.-smoothstep(-3.6,-2.7,c.y))*smoothstep(-9.5,-7.,c.y);
 return clamp(max(face,body)*(.25+amt*1.05),0.,1.);}
/* Round marks from little spheres scattered through space: the skin cuts each one into a disc of its own size, so there is no grid, no stretching and no seam. p and cell in mm. */
float skMarks(vec3 p,float cell,float r0,float r1,float dens,float soft){vec3 q=p/cell,b=floor(q-.5);float k=0.;
 for(int i=0;i<8;i++){vec3 g=b+vec3(float(i&1),float((i>>1)&1),float(i>>2)),h=skHash3(g+17.3);if(h.x>dens)continue;vec3 j=skHash3(g+71.9);
  float r=mix(r0,r1,j.x*j.x*j.y),d=length((q-g-.22-.56*h.yzx*vec3(1.,1.,1.)*vec3(1.))*cell);k=max(k,(1.-smoothstep(r*(1.-soft),r*(1.+soft*.6),d))*(.35+.65*j.z));}
 return k;}
`;
