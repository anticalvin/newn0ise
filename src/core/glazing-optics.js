// Opaque distant facade impostor optics. Interior radiance is authored and
// parallax-simulated; actual specular sky comes from the renderer's existing
// PMREM. A smooth low-frequency horizon masks part of that radiance as an
// approximate urban skyline, NOT a reflection of neighboring geometry.
export const WINDOW_OPTICS={value:1};
export const glassFresnel=(cosine,f0=.075)=>{const c=Math.max(0,Math.min(1,Number.isFinite(cosine)?cosine:0));return f0+(1-f0)*Math.pow(1-c,5);};
export const GLASS_OPTICS_GLSL=`
float n0PaneFresnel(float c,float f0){return f0+(1.-f0)*pow(1.-clamp(c,0.,1.),5.);}
float n0HorizonMask(vec3 r,float height){
  // Direction only, continuous around the world and stable after origin rebase.
  // This is a proxy for blocked sky near roof level, not mapped geometry.
  float a=atan(r.z,r.x);float roof=.085+.047*sin(a*7.+.4)+.036*sin(a*13.-.8)+.019*sin(a*23.+.6);
  roof-=.065*smoothstep(1.,35.,height);
  float edge=max(.018,min(.075,fwidth(r.y)*1.4));
  return mix(.38,1.,smoothstep(roof-edge,roof+edge,r.y));
}
// Two or three small pieces behind open glass, intersected by the same eye ray.
 // This is a virtual interior, not actual furnishings or occupied apartments.
void n0RoomBox(vec3 ro,vec3 rd,vec3 lo,vec3 hi,vec3 col,inout float best,inout vec3 hit,inout vec3 room){
  vec3 iv=1./(sign(rd+vec3(1e-7))*max(abs(rd),vec3(1e-5)));
  vec3 a=(lo-ro)*iv,b=(hi-ro)*iv,c=min(a,b),d=max(a,b);
  float t=max(c.x,max(c.y,c.z)),end=min(d.x,min(d.y,d.z));
  if(t>0.&&t<best&&t<end){best=t;hit=ro+rd*t;float face=c.y>max(c.x,c.z)?1.18:c.x>c.z?.78:1.;room=col*face;}
}
bool n0RoomFurnish(vec3 ro,vec3 rd,float limit,int style,float seed,float seed2,inout vec3 hit,inout vec3 room){
  // Offices: desk/cabinet. Residential-type bays: low upholstered seating or
  // sideboard. All dimensions are sub-window and bounded inside the ray box.
  float t=limit,x=mix(.35,.63,seed2);
  if(style==0||style==1||style==4){
    vec3 wood=mix(vec3(.23,.15,.095),vec3(.32,.29,.24),seed);
    n0RoomBox(ro,rd,vec3(x,.70,2.53),vec3(x+1.47,.82,3.15),wood,t,hit,room);
    n0RoomBox(ro,rd,vec3(x+.07,0.,2.57),vec3(x+.24,.7,3.10),wood*.78,t,hit,room);
    n0RoomBox(ro,rd,vec3(2.34,0.,3.05),vec3(2.77,1.26,3.81),vec3(.17,.19,.18),t,hit,room);
  }else{
    vec3 cloth=mix(vec3(.29,.25,.21),vec3(.16,.24,.25),seed);
    n0RoomBox(ro,rd,vec3(x,0.,2.35),vec3(x+1.38,.43,3.16),cloth,t,hit,room);
    n0RoomBox(ro,rd,vec3(x,.43,2.97),vec3(x+1.38,.94,3.16),cloth*.89,t,hit,room);
    n0RoomBox(ro,rd,vec3(2.15,0.,3.28),vec3(2.75,1.05,3.82),vec3(.28,.19,.12),t,hit,room);
  }
  return t<limit;
}
vec3 n0PaneRoom(vec3 inside,vec3 room,vec3 lamp,vec3 hit,float shade,float night,float lit,float F,float seed,float seed2){
  // Back wall receives less window light; practical lamp radiance is separate.
  // Soft corners, thin skirting and ceiling-edge shade sell the existing ray-box
  // depth, rather than a uniformly luminous square pasted onto the building.
  float day=1.-night,depth=exp(-max(0.,hit.z)*.29),corner=smoothstep(0.,.22,min(hit.x,2.95-hit.x));
  float wallShading=mix(.76,1.,corner),floorEdge=.78+.22*smoothstep(.035,.17,hit.y);
  float daylight=(.94+.35*depth)*wallShading*floorEdge;
  vec3 dayRoom=inside*daylight+room*.035*depth*shade;
  vec3 nightRoom=mix(inside*.07,room*lamp*(.88+.36*depth)*wallShading*floorEdge,lit);
  vec3 transmit=mix(vec3(.93,.96,.97),vec3(.88,.94,.91),seed2*.65);
  return max(vec3(0.),mix(dayRoom,nightRoom,night))*transmit*(1.-F)*(.90+.06*seed);
}
`;
