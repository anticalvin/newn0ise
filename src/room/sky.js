// Outside the window: a physically based sky (three's Sky, with clouds) plus night stars and moon,
// and a real 3D street three floors down: road, cars, street lamps, trees and a city skyline with lit windows.
// Everything is driven by an hour of day (0..24).
import * as THREE from 'three';
import {Sky} from 'three/addons/objects/Sky.js';
const C=h=>new THREE.Color(h);
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export const localHour=()=>{const d=new Date();return d.getHours()+d.getMinutes()/60+d.getSeconds()/3600};
const STREET=-9.5; // street level (the room is on the third floor)
export function createSky(scene,{center,mobile}){
  const g=new THREE.Group();scene.add(g);
  /* ---------- sky dome ---------- */
  const sky=new Sky();sky.scale.setScalar(900);g.add(sky);
  const su=sky.material.uniforms;Object.assign(su.turbidity,{value:4.5});su.rayleigh.value=1.4;su.mieCoefficient.value=.004;su.mieDirectionalG.value=.82;
  su.cloudCoverage.value=.42;su.cloudDensity.value=.5;su.cloudElevation.value=.6;
  su.gain={value:1};su.night={value:0};su.moonDir={value:new THREE.Vector3(0,1,0)};
  sky.material.fragmentShader=sky.material.fragmentShader
   .replace('uniform float time;','uniform float time;uniform float gain;uniform float night;uniform vec3 moonDir;\nfloat hs(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}')
   .replace('gl_FragColor = vec4( texColor, 1.0 );',`
     vec3 dir=normalize(vWorldPosition-cameraPosition);
     texColor*=gain;
     // night: deep blue base, stars that twinkle, a moon with a soft halo
     vec3 nb=mix(vec3(.012,.018,.04),vec3(.002,.004,.012),clamp(dir.y*1.6,0.,1.));
     texColor+=nb*night;
     vec3 sp=floor(dir*420.);float st=hs(sp);float s=step(.9965,st)*smoothstep(.02,.25,dir.y);
     texColor+=vec3(.9,.95,1.)*s*night*(.5+.5*sin(time*3.+st*90.))*1.4;
     float md=dot(dir,normalize(moonDir));
     texColor+=vec3(.95,.97,1.)*smoothstep(.99985,.9999,md)*night*3.;
     texColor+=vec3(.35,.45,.7)*pow(max(md,0.),900.)*night*.5;
     gl_FragColor = vec4( texColor, 1.0 );`);
  /* ---------- the street and the city ---------- */
  const std=o=>new THREE.MeshStandardMaterial(o);
  const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
  let seed=9;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
  // asphalt road with lines, sidewalks
  const road=cv(1024,256,(x,w,h)=>{x.fillStyle='#2b2b2e';x.fillRect(0,0,w,h);for(let i=0;i<9000;i++){x.fillStyle=`rgba(${120+r()*80|0},${120+r()*80|0},${120+r()*80|0},.08)`;x.fillRect(r()*w,r()*h,2,2)}
    x.fillStyle='#d8c890';for(let i=0;i<w;i+=64)x.fillRect(i,h/2-3,34,6);x.fillStyle='#bbb';x.fillRect(0,10,w,4);x.fillRect(0,h-14,w,4)});
  road.wrapS=THREE.RepeatWrapping;road.repeat.set(12,1);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(240,9),std({map:road,roughness:.85}));ground.rotation.x=-Math.PI/2;ground.position.set(0,STREET,-9);ground.receiveShadow=true;g.add(ground);
  const walkM=std({color:0x77736c,roughness:.9});
  [[-3.2,4],[-14.8,4]].forEach(([z,d])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(240,.18,d),walkM);m.position.set(0,STREET+.09,z);m.receiveShadow=true;g.add(m)});
  const lawn=new THREE.Mesh(new THREE.PlaneGeometry(600,600),std({color:0x22261e,roughness:1}));lawn.rotation.x=-Math.PI/2;lawn.position.set(0,STREET-.02,-200);g.add(lawn);
  // facade texture: windows with frames; emissive map lights them at night
  const facade=(lit,tint)=>cv(256,512,(x,w,h)=>{x.fillStyle=lit?'#000':tint;x.fillRect(0,0,w,h);
    if(!lit){for(let i=0;i<4000;i++){x.fillStyle=`rgba(0,0,0,${r()*.08})`;x.fillRect(r()*w,r()*h,3,3)}}
    for(let y=14;y<h-20;y+=32)for(let xx=12;xx<w-20;xx+=30){
      if(lit){if(r()<.24){x.fillStyle=['#ffcf86','#ffe4b0','#bcd8ff','#ffb070','#fff3d6'][(r()*5)|0];x.globalAlpha=.55+r()*.45;x.fillRect(xx+3,y+4,13,15);x.globalAlpha=1;if(r()<.4){x.fillStyle='rgba(0,0,0,.6)';x.fillRect(xx+2,y+2,7,20)}}}
      else{x.fillStyle='#1b2028';x.fillRect(xx,y,20,24);x.fillStyle='rgba(160,190,220,.25)';x.fillRect(xx+2,y+2,8,10);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(xx-1,y+24,22,2)}}});
  const tints=['#8a5a44','#7a6a5a','#a07a5a','#5b5550','#9a8f80','#6e4a3a','#b8a890'];
  const blds=[];
  const addB=(x,z,w,d,h,ti)=>{const day=facade(false,tints[ti%tints.length]),lit=facade(true);[day,lit].forEach(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(Math.max(.3,w/20),h/45)});
    const m=std({map:day,emissiveMap:lit,emissive:0xffffff,emissiveIntensity:0,roughness:.85});
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,STREET+h/2,z);b.castShadow=b.receiveShadow=true;g.add(b);blds.push(m);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.3,.4,d+.3),std({color:0x3a3836,roughness:.9}));roof.position.set(x,STREET+h+.2,z);g.add(roof);
    if(r()<.5){const t=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,1.6,12),std({color:0x5a4a3a,roughness:.9}));t.position.set(x+w*.2,STREET+h+1.2,z);g.add(t)}};
  // row of buildings across the street, then taller blocks behind, then a skyline
  let px=-70;while(px<70){const w=7+r()*10;addB(px+w/2,-25,12,w,7+r()*9,(r()*9)|0);px+=w+.15}
  for(let i=0;i<26;i++)addB(-110+i*9+r()*4,-60-r()*30,9+r()*8,10+r()*8,22+r()*50,(r()*9)|0);
  // far skyline: silhouettes with lit windows, as one big curved band
  const sky2=cv(2048,256,(x,w,h)=>{let p=0;while(p<w){const bw=20+r()*50,bh=40+r()*190;x.fillStyle='#fff';x.fillRect(p,h-bh,bw,bh);if(r()<.2){x.fillRect(p+bw/2-1,h-bh-30,2,30)}p+=bw+r()*4}});
  const sky2L=cv(2048,256,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){x.fillStyle=['#ffd890','#fff0c8','#9fc8ff'][(r()*3)|0];x.globalAlpha=r();x.fillRect(r()*w,h-r()*180,2,2)}x.globalAlpha=1});
  const farM=new THREE.MeshBasicMaterial({map:sky2,transparent:true,color:0x6b7484,fog:false,depthWrite:false,side:THREE.BackSide,alphaTest:.5});
  const farL=new THREE.MeshBasicMaterial({map:sky2L,transparent:true,blending:THREE.AdditiveBlending,fog:false,depthWrite:false,side:THREE.BackSide,opacity:0});
  const band=new THREE.CylinderGeometry(260,260,60,64,1,true,Math.PI*.65,Math.PI*.7);
  const far=new THREE.Mesh(band,farM),farLit=new THREE.Mesh(band,farL);far.position.set(0,STREET+28,0);farLit.position.copy(far.position);farLit.scale.setScalar(.999);g.add(far,farLit);
  // street lamps (glowing heads at night), trees
  const lampM=std({color:0x2a2c30,metalness:.6,roughness:.5}),headM=new THREE.MeshStandardMaterial({color:0x222,emissive:0xffb35c,emissiveIntensity:0});
  const glowT=cv(64,64,(x)=>{const gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,200,130,1)');gr.addColorStop(.25,'rgba(255,170,90,.45)');gr.addColorStop(1,'rgba(255,150,60,0)');x.fillStyle=gr;x.fillRect(0,0,64,64)});
  const glowM=new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,fog:false});
  const pools=[];
  for(let i=-5;i<=5;i++){const x=i*14+3,z=-4.6;const p=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,6,8),lampM);p.position.set(x,STREET+3,z);g.add(p);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,1.4),lampM);arm.position.set(x,STREET+5.95,z-.65);g.add(arm);
    const hd=new THREE.Mesh(new THREE.BoxGeometry(.4,.14,.6),headM);hd.position.set(x,STREET+5.9,z-1.3);g.add(hd);
    const s=new THREE.Sprite(glowM);s.scale.set(3,3,1);s.position.set(x,STREET+5.75,z-1.3);g.add(s);pools.push([x,z-1.3])}
  // light pools on the road (decals, additive)
  const poolT=cv(128,128,(x)=>{const gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,180,100,.9)');gr.addColorStop(1,'rgba(255,150,60,0)');x.fillStyle=gr;x.fillRect(0,0,128,128)});
  const poolM=new THREE.MeshBasicMaterial({map:poolT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0,fog:false});
  pools.forEach(([x,z])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(9,9),poolM);m.rotation.x=-Math.PI/2;m.position.set(x,STREET+.2,z);g.add(m)});
  const trunkM=std({color:0x3b2d22,roughness:1}),leafM=std({color:0x2e4a26,roughness:.9});
  for(let i=-6;i<=6;i++){const x=i*14-4+r()*3,z=-16;const t=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,3.4,7),trunkM);t.position.set(x,STREET+1.7,z);t.castShadow=true;g.add(t);
    for(let k=0;k<3;k++){const l=new THREE.Mesh(new THREE.IcosahedronGeometry(1.5+r()*.8,1),leafM);l.position.set(x+(r()-.5)*1.4,STREET+4+r()*1.6,z+(r()-.5)*1.4);l.castShadow=true;g.add(l)}}
  // parked and moving cars
  const carCols=[0x8a1c1c,0x1c2c4a,0xd8d8d0,0x222222,0x50606a,0xb08a2a];
  const mkCar=c=>{const o=new THREE.Group();const body=std({color:c,metalness:.6,roughness:.35});
    const b=new THREE.Mesh(new THREE.BoxGeometry(4.2,.75,1.8),body);b.position.y=.65;o.add(b);
    const top=new THREE.Mesh(new THREE.BoxGeometry(2.2,.6,1.6),std({color:0x101418,metalness:.8,roughness:.15}));top.position.set(-.2,1.3,0);o.add(top);
    const wh=std({color:0x111,roughness:.8});[[-1.3,.85],[1.3,.85],[-1.3,-.85],[1.3,-.85]].forEach(([x,z])=>{const w=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.25,12),wh);w.rotation.x=Math.PI/2;w.position.set(x,.34,z);o.add(w)});
    o.traverse(m=>{if(m.isMesh)m.castShadow=true});return o};
  for(let i=0;i<7;i++){const c=mkCar(carCols[i%6]);c.position.set(-50+i*15+r()*5,STREET,-5.9);g.add(c)}
  const hlM=new THREE.SpriteMaterial({map:glowT,color:0xeef4ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}),tlM=new THREE.SpriteMaterial({map:glowT,color:0xff2020,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false});
  const movers=[0,1,2,3].map(i=>{const c=mkCar(carCols[(i*2+1)%6]);const dir=i%2?1:-1;c.userData={dir,sp:8+r()*6,x:-80+r()*160,lane:dir>0?-7.6:-10.4};c.rotation.y=dir>0?0:Math.PI;
    [[2.15,.55],[2.15,-.55]].forEach(([x,z])=>{const s=new THREE.Sprite(hlM);s.position.set(x,.7,z);s.scale.setScalar(.9);c.add(s)});
    [[-2.15,.6],[-2.15,-.6]].forEach(([x,z])=>{const s=new THREE.Sprite(tlM);s.position.set(x,.75,z);s.scale.setScalar(.5);c.add(s)});g.add(c);return c});
  // people on the pavements, some walking dogs
  const peds=[];{const coats=[0x2a2a30,0x6a2a2a,0x2a4a6a,0xc8b89a,0x3a5a3a,0x8a6a2a,0x111111,0xb04a6a],skinC=[0xe0b08a,0x8a5a3a,0xc89a7a,0x5a3a2a,0xf0c8a0];
   for(let i=0;i<18;i++){const p=new THREE.Group();const coat=std({color:coats[i%coats.length],roughness:.85}),leg=std({color:0x22242a,roughness:.9});
    const b=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.62,4,8),coat);b.position.y=1.15;p.add(b);const hd=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),std({color:skinC[i%skinC.length],roughness:.7}));hd.position.y=1.68;p.add(hd);
    const L=[0,1].map(k=>{const l=new THREE.Group();l.position.set(0,.85,k?.1:-.1);const m=new THREE.Mesh(new THREE.BoxGeometry(.12,.85,.12),leg);m.position.y=-.42;l.add(m);p.add(l);return l});
    if(i%4===0){const d=new THREE.Mesh(new THREE.BoxGeometry(.6,.3,.22),std({color:[0x8a6a4a,0x222,0xe8e0d0][i%3],roughness:.9}));d.position.set(.9,.35,.25);p.add(d)}
    if(i%5===1){const u=new THREE.Mesh(new THREE.ConeGeometry(.55,.25,12),std({color:0x111,roughness:.5}));u.position.y=2.1;p.add(u)}
    p.traverse(m=>{if(m.isMesh)m.castShadow=true});const dir=i%2?1:-1;p.userData={dir,sp:1.1+r()*.6,x:-70+r()*140,z:i%2?-2.6-r()*1.2:-14.2-r()*1.2,L,ph:r()*6};p.rotation.y=dir>0?0:Math.PI;g.add(p);peds.push(p)}}
  // birds by day (a few V shapes drifting), planes blink at night
  const plane=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:0xff4040,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));plane.scale.setScalar(1.5);g.add(plane);
  scene.fog=new THREE.FogExp2(0x9fb4cc,.0042);
  /* ---------- lights ---------- */
  const sunL=new THREE.DirectionalLight(0xfff0c0,0);sunL.castShadow=true;sunL.target.position.set(-.5,.6,-1.2);scene.add(sunL,sunL.target);
  Object.assign(sunL.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30});sunL.shadow.bias=-.0003;sunL.shadow.normalBias=.03;
  const moonL=new THREE.DirectionalLight(0x8aa0ff,0);moonL.castShadow=!mobile;moonL.shadow.mapSize.set(1024,1024);Object.assign(moonL.shadow.camera,{left:-4.5,right:4.5,top:4.5,bottom:-4.5,near:.5,far:30});moonL.shadow.normalBias=.03;
  scene.add(moonL,moonL.target);moonL.target.position.copy(sunL.target.position);
  const hemi=new THREE.HemisphereLight(0x3a4270,0x140e0a,.4);scene.add(hemi);
  const spill=new THREE.PointLight(0x9fb0ff,0,7,2);spill.position.set(center.x+.3,center.y-.1,center.z+.6);scene.add(spill);
  const night={hem:C(0x2a3258)},dusk={hem:C(0xb08a8a)},day={hem:C(0xcfe4ff)};
  const out={hour:12,day:1,sunEl:60,exposure:1,group:g};
  const L=(a,e,d)=>new THREE.Vector3(Math.sin(a*Math.PI/180)*Math.cos(e*Math.PI/180),Math.sin(e*Math.PI/180),-Math.cos(a*Math.PI/180)*Math.cos(e*Math.PI/180)).multiplyScalar(d);
  const sunDir=new THREE.Vector3();
  function setHour(hr){
    hr=((hr%24)+24)%24;out.hour=hr;
    const el=Math.sin((hr-6)/12*Math.PI)*62,mh=(hr+12)%24,mel=Math.sin((mh-6)/12*Math.PI)*50;
    // the sun crosses the window from left to right; azimuth 0 = straight out of the window
    const az=(hr-12)*9,maz=(mh-12)*9;
    const dayk=sm(-6,10,el),duskk=Math.exp(-Math.pow((el-2)/9,2));
    out.day=dayk;out.sunEl=el;out.dusk=duskk;
    sunDir.copy(L(az,el,1));su.sunPosition.value.copy(sunDir);su.moonDir.value.copy(L(maz,Math.max(mel,4),1));
    su.gain.value=sm(-12,2,el);su.night.value=1-sm(-8,6,el);
    su.cloudCoverage.value=.38+.1*Math.sin(hr*.7);
    sunL.position.copy(center).add(L(az,Math.max(5,el),14));sunL.intensity=3.2*sm(0,12,el);
    sunL.color.set(0xfff1d8).lerp(C(0xff8840),duskk);
    moonL.position.copy(center).add(L(maz,Math.max(10,mel),14));moonL.intensity=(.35+.9*sm(-2,10,mel))*(1-dayk);
    hemi.color.copy(night.hem).lerp(day.hem,dayk).lerp(dusk.hem,duskk*.6);hemi.groundColor.set(0x0c0a08).lerp(C(0x6a5a4a),dayk);hemi.intensity=.42+.68*dayk;
    spill.color.set(0x7f95d8).lerp(C(0xcfe2ff),dayk).lerp(C(0xffa070),duskk*.7);spill.intensity=.6+2*dayk;
    const nightk=1-sm(-6,6,el);
    blds.forEach((m,i)=>m.emissiveIntensity=nightk*1.15);farL.opacity=nightk;farM.color.set(0x8a96a8).lerp(C(0x0b0e16),nightk);
    headM.emissiveIntensity=nightk*6;glowM.opacity=nightk;poolM.opacity=nightk*.55;hlM.opacity=.15+nightk*.85;tlM.opacity=.2+nightk*.8;
    scene.fog.color.set(0x0a0e18).lerp(C(0xa9bfd8),dayk).lerp(C(0xc89080),duskk*.5);
    out.exposure=1.3-.5*dayk;out.nightk=nightk;
    return out;
  }
  out.setHour=setHour;out.sunL=sunL;out.moonL=moonL;out.hemi=hemi;out.spill=spill;out.sky=sky;
  let pt=0;
  out.tick=(t,dt=.016)=>{su.time.value=t;
    movers.forEach(c=>{const u=c.userData;u.x+=u.dir*u.sp*dt;if(u.x>90)u.x=-90;if(u.x<-90)u.x=90;c.position.set(u.x,STREET,u.lane)});
    peds.forEach(p=>{const u=p.userData;u.x+=u.dir*u.sp*dt;if(u.x>75)u.x=-75;if(u.x<-75)u.x=75;u.ph+=dt*u.sp*3.6;p.position.set(u.x,STREET+.18+Math.abs(Math.sin(u.ph))*.04,u.z);u.L[0].rotation.z=Math.sin(u.ph)*.5;u.L[1].rotation.z=-Math.sin(u.ph)*.5});
    pt+=dt;const a=(pt*.012)%1;plane.position.set(-200+a*400,80+Math.sin(a*6)*4,-180);plane.material.opacity=(Math.sin(t*6)>.6?1:0)*out.nightk};
  setHour(localHour());
  return out;
}
