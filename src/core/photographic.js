// Shared scene-referred HDR -> display transform. This is a display curve, not a measured
// camera/sensor model. A linear .18 mid-gray is unchanged, and the soft shoulder starts at
// .5 with continuous unit slope: every additional stop retains a visible tonal interval.
// No image-content readback or event-driven auto-exposure, no persistent renderer state.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const PHOTO_WHITE=.5;
export const PHOTO_HDR_MAX=64;
export const PHOTO_SURFACE={value:0}; // streamed glazing BRDF; set once per rendered route
export const photoExposure=e=>Number.isFinite(e)?clamp(e,.025,16):1;
export function photoCurve(x){x=Number.isFinite(x)?clamp(x,0,PHOTO_HDR_MAX):0;return x<=PHOTO_WHITE?x:1-(1-PHOTO_WHITE)**2/(x+1-2*PHOTO_WHITE);}
export function photoRGB(rgb,exposure=1){const q=rgb.map(x=>Number.isFinite(x)?clamp(x*photoExposure(exposure),0,PHOTO_HDR_MAX):0),p=Math.max(...q),v=photoCurve(p),u=clamp((p-2)/22,0,1),bleach=.15*u*u*(3-2*u);return q.map(x=>(x/Math.max(p,1e-6)*v)*(1-bleach)+v*bleach);}
export const PHOTO_GLSL=`
float n0PhotoCurve(float x){x=clamp(x,0.,64.);return x<=.5?x:1.-.25/x;}
vec3 n0Photo(vec3 x){x=clamp(x,0.,64.);float p=max(x.r,max(x.g,x.b)),v=n0PhotoCurve(p);return mix(x/max(p,1e-6)*v,vec3(v),.15*smoothstep(2.,24.,p));}
vec3 n0PhotoBloom(vec3 x,float threshold){x=clamp(x,0.,64.);float p=max(x.r,max(x.g,x.b));float e=max(0.,p-threshold);return x/max(p,1e-6)*min(2.5,e)*smoothstep(0.,.6,e);}
vec3 n0BoundBounce(vec3 bounce,vec3 lit){float cap=.025+.42*max(0.,dot(lit,vec3(.2126,.7152,.0722)));float l=max(1e-6,dot(max(bounce,0.),vec3(.2126,.7152,.0722)));return max(bounce,0.)*min(1.,cap/l);}
`;
// Keep the streamed world's intentional room/cloud adaptation, without camera-facing
// exposure pumping when an otherwise identical scene is viewed from different directions.
export function photoEye({day=1,cloud=0,over=0,up=1,room=false}={}){
 const n=(v,d)=>Number.isFinite(v)?clamp(v,0,1):d,sm=(a,b,x)=>{const k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k);};
 if(room)return 1.1;day=n(day,1);cloud=n(cloud,0);over=n(over,0);up=n(up,1);const open=day*(1-sm(.55,1,cloud));
 return clamp(1.02+.07*day-.2*open*sm(.05,.6,up)+.1*open*over,.74,1.12);
}
