// Day/night for the room window: sky shader, city, sun and moon lights, all driven by an hour of day (0..24).
import * as THREE from 'three';
const C=(h)=>new THREE.Color(h);
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(o,a,b,t)=>o.copy(a).lerp(b,t);
export const localHour=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600};
export function createSky(scene,{center,size=[1.1,1.2]}){
  const g=new THREE.Group();scene.add(g);
  const W=3.4,H=3.0,Z=center.z-1.4;
  const uni={top:{value:C(0x05070f)},hor:{value:C(0x141a38)},sun:{value:new THREE.Vector3(.5,.5,0)},moon:{value:new THREE.Vector3(.5,.5,0)},sunC:{value:C(0xfff0c0)},stars:{value:1},cloud:{value:0},t:{value:0}};
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.ShaderMaterial({uniforms:uni,fog:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 v;uniform vec3 top,hor,sunC;uniform vec3 sun,moon;uniform float stars,cloud,t;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){float k=pow(clamp(v.y,0.,1.),.7);vec3 c=mix(hor,top,k);
    float ds=distance(v*vec2(1.13,1.),sun.xy*vec2(1.13,1.));c+=sunC*(smoothstep(.07,.045,ds)*2.5+exp(-ds*7.)*.5*sun.z);
    float dm=distance(v*vec2(1.13,1.),moon.xy*vec2(1.13,1.));c=mix(c,vec3(.93,.95,1.),smoothstep(.034,.03,dm)*moon.z);c+=vec3(.5,.6,1.)*exp(-dm*9.)*.18*moon.z;
    vec2 sp=v*vec2(90.,70.);float s=step(.985,h(floor(sp)))*smoothstep(.0,.6,v.y)*stars;c+=vec3(s)*(.6+.4*sin(t*2.+h(floor(sp))*20.));
    float cl=smoothstep(.55,.8,n(v*vec2(3.,5.)+vec2(t*.01,0.))*n(v*vec2(7.,9.)+3.));c=mix(c,mix(hor,vec3(1.),.5+.4*(1.-stars)),cl*.5*cloud);
    gl_FragColor=vec4(c,1.);}`}));
  sky.position.set(center.x,center.y,Z);g.add(sky);
  // buildings (silhouette) and their lit windows
  const mk=(lit)=>{const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');let seed=7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
   for(let layer=0;layer<2;layer++){let px=-10;while(px<1024){const bw=40+r()*70,bh=(70+r()*230)*(layer?1:.6),top=512-bh;
    if(!lit){x.fillStyle=layer?'#fff':'#bbb';x.fillRect(px,top,bw,bh)}
    else for(let wy=top+10;wy<512;wy+=14)for(let wx=px+6;wx<px+bw-6;wx+=12)if(r()<(layer?.24:.1)){x.fillStyle=['#ffd27a','#9fd8ff','#ff9be0','#fff2c0'][(r()*4)|0];x.fillRect(wx,wy,6,7)}
    else r();
    px+=bw+r()*8}}
   const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
  const bm=new THREE.MeshBasicMaterial({map:mk(false),transparent:true,fog:false,color:0x07060f,depthWrite:false});
  const lm=new THREE.MeshBasicMaterial({map:mk(true),transparent:true,fog:false,blending:THREE.AdditiveBlending,depthWrite:false});
  // lit-window texture also needs the silhouette's alpha; additive black is invisible so it works as is
  const bld=new THREE.Mesh(new THREE.PlaneGeometry(W,H*.62),bm),lit=new THREE.Mesh(new THREE.PlaneGeometry(W,H*.62),lm);
  bld.position.set(center.x,center.y-H*.19,Z+.02);lit.position.set(center.x,center.y-H*.19,Z+.025);g.add(bld,lit);
  // lights
  const sunL=new THREE.DirectionalLight(0xfff0c0,0);sunL.castShadow=true;sunL.target.position.set(0,.6,-1.2);scene.add(sunL,sunL.target);
  Object.assign(sunL.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:22});sunL.shadow.bias=-.0004;sunL.shadow.normalBias=.02;
  const moonL=new THREE.DirectionalLight(0x7f95ff,0);scene.add(moonL,moonL.target);moonL.target.position.copy(sunL.target.position);
  const hemi=new THREE.HemisphereLight(0x3a4270,0x140e0a,.4);scene.add(hemi);
  const spill=new THREE.PointLight(0x9fb0ff,0,6,2);spill.position.set(center.x,center.y,center.z+.3);scene.add(spill);
  const night={top:C(0x04060d),hor:C(0x161c3c),hem:C(0x3a4270)},dusk={top:C(0x2a3866),hor:C(0xff8a50),hem:C(0xb08a8a)},day={top:C(0x3f84dc),hor:C(0xbfe2ff),hem:C(0xcfe4ff)};
  const out={hour:12,day:1,sunEl:60,exposure:1};const tmp=new THREE.Color();
  function setHour(hr){
    hr=((hr%24)+24)%24;out.hour=hr;
    const el=Math.sin((hr-6)/12*Math.PI)*66,mh=(hr+12)%24,mel=Math.sin((mh-6)/12*Math.PI)*58;
    const az=(hr-12)*5,maz=(mh-12)*5;
    const dayk=sm(-6,10,el),dusk_=Math.exp(-Math.pow((el-2)/9,2));
    out.day=dayk;out.sunEl=el;
    // sky palette: night -> day, blended with a dusk band around the horizon crossing
    mix(uni.top.value,night.top,day.top,dayk);mix(tmp,uni.top.value,dusk.top,dusk_*.8);uni.top.value.copy(tmp);
    mix(uni.hor.value,night.hor,day.hor,dayk);mix(tmp,uni.hor.value,dusk.hor,dusk_);uni.hor.value.copy(tmp);
    uni.stars.value=1-sm(-10,4,el);uni.cloud.value=.35+.3*dayk;
    const pos=(a,e)=>[.5+Math.sin(a*Math.PI/180)*.42,.16+Math.max(-.2,e)/66*.7];
    const [sx,sy]=pos(az,el),[mx,my]=pos(maz,mel);
    uni.sun.value.set(sx,sy,sm(-4,3,el));uni.moon.value.set(mx,my,sm(-4,3,mel)*(1-dayk));
    uni.sunC.value.set(0xfff0c0).lerp(C(0xff7a30),dusk_);
    // buildings: silhouettes tint toward the sky; windows lit after dusk
    bm.color.copy(night.top).lerp(C(0x4a5878),dayk).lerp(C(0x3a2a40),dusk_*.5);lm.opacity=1-sm(-4,8,el);
    // sun and moon lights: shine from outside the window into the room
    const L=(a,e,d)=>new THREE.Vector3(Math.sin(a*Math.PI/180)*Math.cos(e*Math.PI/180),Math.sin(e*Math.PI/180),-Math.cos(a*Math.PI/180)*Math.cos(e*Math.PI/180)).multiplyScalar(d);
    sunL.position.copy(center).add(L(az,Math.max(4,el),10));sunL.intensity=1.5*sm(0,14,el);
    sunL.color.set(0xfff4dd).lerp(C(0xff8a40),dusk_);
    moonL.position.copy(center).add(L(maz,Math.max(8,mel),10));moonL.intensity=2.2*sm(-2,10,mel)*(1-dayk);
    hemi.color.copy(night.hem).lerp(day.hem,dayk).lerp(dusk.hem,dusk_*.6);hemi.groundColor.set(0x140e0a).lerp(C(0x6a5a4a),dayk);hemi.intensity=.4+.75*dayk;
    spill.color.copy(uni.hor.value);spill.intensity=.5+1.2*dayk;
    out.exposure=1.2-.3*dayk;out.sunL=sunL;out.moonL=moonL;out.hemi=hemi;
    return out;
  }
  out.setHour=setHour;out.tick=t=>{uni.t.value=t};out.sunL=sunL;
  setHour(localHour());
  return out;
}
