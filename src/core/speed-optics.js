// Perceptual speed cue, not motion-vector blur. Translational speed only; no history buffer.
const sat=x=>Math.max(0,Math.min(1,x));
export function speedCue(speed,policy={}){if(!Number.isFinite(speed)||policy.reduced||policy.legacy||!policy.full)return 0;const u=sat((Math.abs(speed)-14)/27);return u*u*(3-2*u);}
// Detect actual scene/vehicle discontinuities; a fast first frame, a respawn or origin shift
// never smears an old image over the new one. The cue is immediately zero at walking speed.
export class SpeedOptics{
 constructor(){this.clear();}
 clear(){this.car=null;this.route=null;this.x=this.y=this.z=NaN;this.amount=0;return 0;}
 sample({car,route,policy,dt=.016,blocked=false,position=car?.pos,speed=car?.speed}={}){
  const a=blocked?0:speedCue(speed,policy);if(!car||blocked||!Number.isFinite(speed))return this.clear();
  const x=position?.x,y=position?.y,z=position?.z,valid=[x,y,z].every(Number.isFinite),same=this.car===car&&this.route===route;
  const jump=valid&&Number.isFinite(this.x)&&Math.hypot(x-this.x,y-this.y,z-this.z)>Math.max(10,Math.abs(speed)*Math.max(.01,Math.min(.1,dt))*3+4);
  this.car=car;this.route=route;this.x=x;this.y=y;this.z=z;
  if(!same||jump||!a)return this.amount=0;
  return this.amount+=(a-this.amount)*(1-Math.exp(-Math.max(0,Math.min(.08,dt))*10));
 }
}
// Fixed centre dead zone, bounded peripheral radial offsets, tiny stationary pixel grain.
// Only four additional bilinear samples for affected pixels, on an already-rendered frame.
export const SPEED_GLSL=`
vec3 n0Speed(sampler2D tex,vec2 uv,vec3 original,float amount,vec2 pixel){
 if(amount<.001)return original;
 vec2 p=uv-vec2(.5,.49);float aspect=clamp(pixel.y/max(pixel.x,1e-6),.75,2.4);
 float edge=smoothstep(.24,.59,length(p*vec2(aspect,1.)));if(edge<.001)return original;
 vec2 d=p*(.024*amount*edge);vec3 b=texture2D(tex,clamp(uv-d,vec2(.001),vec2(.999))).rgb*.17+texture2D(tex,clamp(uv-d*.5,vec2(.001),vec2(.999))).rgb*.22+original*.22+texture2D(tex,clamp(uv+d*.5,vec2(.001),vec2(.999))).rgb*.22+texture2D(tex,clamp(uv+d,vec2(.001),vec2(.999))).rgb*.17;
 vec2 ip=floor(uv/max(pixel,vec2(1e-6)));float grain=fract(sin(dot(ip,vec2(12.9898,78.233)))*43758.5453)-.5;
 return max(vec3(0.),mix(original,b,.86*edge*amount)+grain*.005*edge*amount);
}`;
