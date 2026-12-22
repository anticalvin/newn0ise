import cape from './cape.json';
// Outside the window: a physically based sky (three's Sky, with clouds) plus night stars and moon,
// and a real 3D street three floors down: road, cars, street lamps, trees and a city skyline with lit windows.
// Everything is driven by an hour of day (0..24).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {capeRockMap} from './cape-rock.js';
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
  const c0=g.children.length;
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
  const shopT=['#1d3b2f','#3b1d24','#22283b','#3a2f1a','#2a2a2a'].map((bg,i)=>cv(256,128,(x,w,h)=>{x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=['#e9d8a6','#f2f2f2','#ffcf86','#a6e3d8','#ff8f70'][i];x.font='bold 30px Arial';x.textAlign='center';x.fillText(['KLOOF DELI','WASH CLUB','INK BOOKS','LONG ST VINYL','SLICE 021'][i],w/2,38);
    x.fillStyle='#0d1014';x.fillRect(10,52,w-20,h-58);x.fillStyle='rgba(255,220,160,.5)';for(let k=0;k<7;k++)x.fillRect(20+r()*(w-60),60+r()*40,10+r()*24,8+r()*20);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(14,56,w*.35,4)}));
  const shopL=shopT.map(t=>{const c=t.image,l=document.createElement('canvas');l.width=c.width;l.height=c.height;const x=l.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='multiply';x.fillStyle='#bbb';x.fillRect(0,0,l.width,l.height);const tt=new THREE.CanvasTexture(l);tt.colorSpace=THREE.SRGBColorSpace;return tt});
  const shopMs=shopT.map((t,i)=>std({map:t,emissiveMap:shopL[i],emissive:0xffffff,emissiveIntensity:0,roughness:.4}));
  const trimM=std({color:0x4a4440,roughness:.8}),escM=std({color:0x1c1d20,metalness:.5,roughness:.6}),awnC=[0x7a1f1f,0x1f4a2e,0x22304f,0x6b5420];
  // Coarse Cape elevation tiles, facing south from the city bowl.
  const rock=new THREE.PlaneGeometry(1,1,276,118),pos=rock.attributes.position;
  for(let j=0;j<119;j++)for(let i=0;i<277;i++)
    pos.setXYZ(j*277+i,(i-137)*2.05,STREET+cape[j][i]*.052,-87-j*1.48);
  rock.computeVertexNormals();
  const colors=[], normal=rock.attributes.normal, rockUV=rock.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const f=.49+.33*normal.getX(i)+.07*normal.getY(i);
    colors.push(.34*f,.304*f,.326*f);
    // Elevation keeps the beds climbing the actual rock face rather than stretching a top-down image down it.
    rockUV.setXY(i,pos.getX(i)/72+pos.getZ(i)*.0015,pos.getY(i)/39-pos.getZ(i)/82);
  }
  rock.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const mountainMaterial=new THREE.MeshBasicMaterial({map:capeRockMap(mobile),vertexColors:true,side:THREE.DoubleSide});
  const mountain=new THREE.Mesh(rock,mountainMaterial);mountain.name='Room Table Mountain';g.add(mountain);
  const rockMoon=new THREE.Color().setRGB(.28,.39,.61),rockDay=new THREE.Color().setRGB(1.23,1.23,1.23),
    rockDusk=new THREE.Color().setRGB(.84,.63,.61);
  const timber=std({color:0x573023}),frame=std({color:0x14202b}),litPane=std({color:0xffdc96,emissive:0xffbb62,emissiveIntensity:.65});
  function trim(x,y,z,w,h,d,m){
    const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,STREET+y,z);g.add(o);
  }
  let frontage=0;
  let px=-70;while(px<70){const w=7+r()*10,h=6.5+r()*6.5,x0=px+w/2,fz=-19;addB(x0,-25,w,12,h,(r()*9)|0);
    const si=frontage++%5,sf=new THREE.Mesh(new THREE.PlaneGeometry(w*.86,3),shopMs[si]);sf.position.set(x0,STREET+1.7,fz+.03);g.add(sf);
    if(Math.abs(x0)<26){
      // Recessed bays with counters, backlit product shelves, stools and street glazing.
      const width=w*.84;
      trim(x0,.15,fz+.64,width,.24,1.25,trimM);
      trim(x0,1,fz+.69,width*.74,.16,.46,timber);
      for(let j=-2;j<=2;j++){
        const cx=x0+j*width*.17;
        trim(cx,1.62,fz+.19,width*.15,1.4,.1,litPane);
        for(let k=0;k<3;k++){
          trim(cx,1+k*.44,fz+.33,width*.15,.06,.28,timber);
          for(let l=-1;l<=1;l++)trim(cx+l*.25,1.17+k*.44,fz+.34,.14,.26,.13,(j+k+l+4)%4===0?frame:timber);
        }
        trim(cx,.52,fz+1,.08,.6,.08,frame);trim(cx,.8,fz+1,.38,.08,.33,timber);
      }
      for(let k=0;k<=4;k++)trim(x0+width*(k/4-.5),1.34,fz+1.23,.075,2.5,.09,frame);
      trim(x0,2.48,fz+1.23,width,.1,.09,frame);
      const sign=sf.clone();sign.position.z=fz+1.24;sign.geometry=new THREE.PlaneGeometry(width,.88);
      const uv=sign.geometry.attributes.uv;
      for(let k=0;k<uv.count;k++)uv.setY(k,.61+.39*uv.getY(k));
      sign.position.y=STREET+2.95;g.add(sign);
      // Apartment balconies with sliding doors and lit rooms.
      for(let y=4;y+2.4<h;y+=3.1)for(let k=-1;k<=1;k++){
        const cx=x0+k*w*.29;
        trim(cx,y,fz+.53,w*.26,.16,1.08,trimM);
        trim(cx,y+1.13,fz+.08,w*.21,2.2,.1,(k+frontage)%3?frame:litPane);
        trim(cx,y+1.12,fz+.17,.08,2.2,.08,trimM);
        for(let n=0;n<3;n++)trim(cx,y+.33+n*.32,fz+1,w*.25,.04,.04,escM);
        for(const side of [-1,1])trim(cx+side*w*.12,y+.5,fz+1,.06,1,.06,escM);
        trim(cx-.55,y+.31,fz+.55,.65,.44,.54,timber);
      }
    }
    const aw=new THREE.Mesh(new THREE.BoxGeometry(w*.8,.08,1.1),std({color:awnC[(r()*4)|0],roughness:.9}));aw.position.set(x0,STREET+3.35,fz+.55);aw.rotation.x=.25;g.add(aw);
    [[STREET+3.6,.25,.3],[STREET+h-.25,.5,.6]].forEach(([y,hh,dd])=>{const c=new THREE.Mesh(new THREE.BoxGeometry(w+.1,hh,dd),trimM);c.position.set(x0,y,fz+dd/2);g.add(c)});
    if(r()<.5&&h>8.5){const ex=x0+(r()-.5)*w*.3;for(let fy=STREET+6.2;fy<STREET+h-1;fy+=2.9){const pl=new THREE.Mesh(new THREE.BoxGeometry(2.6,.06,1),escM);pl.position.set(ex,fy,fz+.5);g.add(pl);const rl=new THREE.Mesh(new THREE.BoxGeometry(2.6,.9,.03),escM);rl.position.set(ex,fy+.45,fz+1);g.add(rl);
      const ld=new THREE.Mesh(new THREE.BoxGeometry(.4,3.1,.04),escM);ld.position.set(ex+.9,fy-1.4,fz+.75);ld.rotation.x=.3;g.add(ld)}}
    px+=w+.1}
  for(let i=0;i<26;i++)addB(-110+i*9+r()*4,-60-r()*30,9+r()*8,10+r()*8,6+r()*9,(r()*9)|0);
  // far skyline: silhouettes with lit windows, as one big curved band
  const sky2=cv(2048,256,(x,w,h)=>{let p=0;while(p<w){const bw=20+r()*50,bh=40+r()*190;x.fillStyle='#fff';x.fillRect(p,h-bh,bw,bh);if(r()<.2){x.fillRect(p+bw/2-1,h-bh-30,2,30)}p+=bw+r()*4}});
  const sky2L=cv(2048,256,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){x.fillStyle=['#ffd890','#fff0c8','#9fc8ff'][(r()*3)|0];x.globalAlpha=r();x.fillRect(r()*w,h-r()*180,2,2)}x.globalAlpha=1});
  const farM=new THREE.MeshBasicMaterial({map:sky2,transparent:true,color:0x6b7484,fog:false,depthWrite:false,side:THREE.BackSide,alphaTest:.5});
  const farL=new THREE.MeshBasicMaterial({map:sky2L,transparent:true,blending:THREE.AdditiveBlending,fog:false,depthWrite:false,side:THREE.BackSide,opacity:0});
  const band=new THREE.CylinderGeometry(260,260,60,64,1,true,Math.PI*.65,Math.PI*.7);
  const far=new THREE.Mesh(band,farM),farLit=new THREE.Mesh(band,farL);far.position.set(0,STREET+28,0);farLit.position.copy(far.position);farLit.scale.setScalar(.999);far.scale.y=.23;far.position.y=-2;farLit.scale.copy(far.scale);farLit.position.copy(far.position);g.add(far,farLit);
  // street lamps (glowing heads at night), trees
  const lampM=std({color:0x2a2c30,metalness:.6,roughness:.5}),headM=new THREE.MeshStandardMaterial({color:0x222,emissive:0xffb35c,emissiveIntensity:0});
  const glowT=cv(64,64,(x)=>{const gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,200,130,1)');gr.addColorStop(.25,'rgba(255,170,90,.45)');gr.addColorStop(1,'rgba(255,150,60,0)');x.fillStyle=gr;x.fillRect(0,0,64,64)});
  const glowM=new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,fog:false});
  const pools=[];
  [[-4.6,-1,3],[-13.4,1,-2]].forEach(([z,sd,o])=>{for(let i=-7;i<=7;i++){const x=i*10+o;const p=new THREE.Mesh(new THREE.CylinderGeometry(.07,.12,6,8),lampM);p.position.set(x,STREET+3,z);g.add(p);
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.7,8),lampM);base.position.set(x,STREET+.35,z);g.add(base);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,1.4),lampM);arm.position.set(x,STREET+5.95,z+sd*.65);g.add(arm);
    const hd=new THREE.Mesh(new THREE.BoxGeometry(.4,.14,.6),headM);hd.position.set(x,STREET+5.9,z+sd*1.3);g.add(hd);
    const s=new THREE.Sprite(glowM);s.scale.set(3,3,1);s.position.set(x,STREET+5.75,z+sd*1.3);g.add(s);pools.push([x,z+sd*1.3])}})
  // light pools on the road (decals, additive)
  const poolT=cv(128,128,(x)=>{const gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,180,100,.9)');gr.addColorStop(1,'rgba(255,150,60,0)');x.fillStyle=gr;x.fillRect(0,0,128,128)});
  const poolM=new THREE.MeshBasicMaterial({map:poolT,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0,fog:false});
  pools.forEach(([x,z])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(9,9),poolM);m.rotation.x=-Math.PI/2;m.position.set(x,STREET+.2,z);g.add(m)});
  const trunkM=std({color:0x3b2d22,roughness:1});
  const leafT=cv(256,256,(x,w,h)=>{x.clearRect(0,0,w,h);for(let i=0;i<150;i++){const a=r()*6.28,d=Math.sqrt(r())*108,px=128+Math.cos(a)*d,py=128+Math.sin(a)*d;x.save();x.translate(px,py);x.rotate(r()*6.28);
    const gC=60+r()*70|0;x.fillStyle=`rgb(${gC*.45|0},${gC},${gC*.35|0})`;x.beginPath();x.ellipse(0,0,7+r()*4,3.5+r()*2,0,0,6.28);x.fill();x.restore()}});
  const windT={value:0};const leafM=std({map:leafT,alphaTest:.45,side:THREE.DoubleSide,roughness:.8});
  leafM.onBeforeCompile=sh=>{sh.uniforms.uT=windT;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vec3 ip=instanceMatrix[3].xyz;float gw=sin(uT*.9+ip.x*.07)*.5+.5;float w=(sin(uT*1.6+ip.x*.4+ip.y*.9)*.07+sin(uT*4.3+ip.z*2.1+position.x*3.)*.025)*(.4+gw);transformed.x+=w*(1.+position.y*.6);transformed.y+=w*.4*position.x;')};
  const TREES=[];for(let i=-7;i<=7;i++){TREES.push([i*11-4+r()*3,-16.2]);if(Math.abs(i*11+2)>6)TREES.push([i*11+2+r()*2,-2.6])}
  const CARDS=34,leaves=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5,1.5),leafM,TREES.length*CARDS);leaves.castShadow=true;
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S1=new THREE.Vector3();let li=0;const trees=[];
  TREES.forEach(([x,z])=>{const ht=3+r()*1.2,cr=1.7+r()*.6,tr=new THREE.Group();tr.position.set(x,STREET,z);g.add(tr);trees.push(tr);
    const t=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,ht,7),trunkM);t.position.y=ht/2;t.castShadow=true;tr.add(t);
    for(let k=0;k<4;k++){const bl=1.2+r()*.6,br=new THREE.Mesh(new THREE.CylinderGeometry(.04,.08,bl,5),trunkM);const a=k*1.57+r()*.6;br.position.set(Math.cos(a)*bl*.3,ht-.3+r()*.5,Math.sin(a)*bl*.3);br.rotation.set(Math.sin(a)*.8,0,-Math.cos(a)*.8);tr.add(br)}
    for(let k=0;k<CARDS;k++){const a=r()*6.28,u=r()*2-1,rr=Math.cbrt(r());V.set(x+Math.cos(a)*Math.sqrt(1-u*u)*cr*rr,STREET+ht+.7+u*cr*.8*rr,z+Math.sin(a)*Math.sqrt(1-u*u)*cr*rr);
      E.set(r()*6.28,r()*6.28,r()*6.28);Q.setFromEuler(E);const sc=.8+r()*.6;S1.set(sc,sc,sc);M.compose(V,Q,S1);leaves.setMatrixAt(li++,M)}});
  leaves.instanceMatrix.needsUpdate=true;g.add(leaves);
  // grass verge and planters along the near sidewalk
  const verge=new THREE.Mesh(new THREE.BoxGeometry(240,.12,.9),std({color:0x2f4024,roughness:1}));verge.position.set(0,STREET+.2,-1.6);g.add(verge);
  // merge the static street into one draw per material
  {g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),by=new Map();
   g.children.slice(c0).forEach(c=>c.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&o.geometry.index){(by.get(o.material)||by.set(o.material,[]).get(o.material)).push(o)}}));
   by.forEach((list,m)=>{if(list.length<2)return;const geos=list.map(o=>{const q=o.geometry.clone();for(const k of Object.keys(q.attributes))if(!['position','normal','uv'].includes(k))q.deleteAttribute(k);return q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld))});
     const mg=mergeGeometries(geos,false);if(!mg)return;const mm=new THREE.Mesh(mg,m);mm.castShadow=list.some(o=>o.castShadow);mm.receiveShadow=list.some(o=>o.receiveShadow);mm.renderOrder=list[0].renderOrder;
     list.forEach(o=>o.parent.remove(o));g.add(mm)})}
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
  // One signal cycle controls both lanes and the pedestrians crossing below the window.
  const crossing=new THREE.Mesh(new THREE.PlaneGeometry(3,7.6),std({map:cv(128,256,x=>{
    x.fillStyle='#303033';x.fillRect(0,0,128,256);x.fillStyle='#dad6be';
    for(let j=5;j<256;j+=26)x.fillRect(6,j,116,12);
  })}));
  crossing.rotation.x=-Math.PI/2;crossing.position.set(4,STREET+.015,-9);g.add(crossing);
  const signal=new THREE.MeshBasicMaterial();
  for(const [x,z] of [[1,-4.8],[7,-13.2]]){
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,3,6),lampM);
    pole.position.set(x,STREET+1.5,z);g.add(pole);
    const light=new THREE.Mesh(new THREE.BoxGeometry(.34,.46,.34),signal);
    light.position.set(x,STREET+3,z);g.add(light);
  }
  // people on the pavements, some walking dogs
  const peds=[];{const coats=[0x2a2a30,0x6a2a2a,0x2a4a6a,0xc8b89a,0x3a5a3a,0x8a6a2a,0x111111,0xb04a6a],skinC=[0xe0b08a,0x8a5a3a,0xc89a7a,0x5a3a2a,0xf0c8a0];
   for(let i=0;i<18;i++){const p=new THREE.Group();const coat=std({color:coats[i%coats.length],roughness:.85}),leg=std({color:0x22242a,roughness:.9});
    const b=new THREE.Mesh(new THREE.CapsuleGeometry(.205,.39,5,9),coat);b.position.y=1.15;p.add(b);const hd=new THREE.Mesh(new THREE.SphereGeometry(.148,10,8),std({color:skinC[i%skinC.length],roughness:.7}));hd.position.y=1.68;p.add(hd);
    const L=[0,1].map(k=>{const l=new THREE.Group();l.position.set(0,.85,k?.1:-.1);const m=new THREE.Mesh(new THREE.BoxGeometry(.12,.85,.12),leg);m.position.y=-.42;l.add(m);p.add(l);return l});
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.159,9,6,0,Math.PI*2,0,1.45),leg);
    hair.position.set(-.023,1.71,0);p.add(hair);
    b.scale.z=1.13;
    for(const side of [-1,1]){
      const arm=new THREE.Group();arm.position.set(0,1.43,side*.237);p.add(arm);
      const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.07,.39,3,6),coat);sleeve.position.y=-.22;arm.add(sleeve);
      const hand=new THREE.Mesh(new THREE.SphereGeometry(.07,7,6),hd.material);hand.position.y=-.52;arm.add(hand);
      const foot=new THREE.Mesh(new THREE.BoxGeometry(.29,.11,.135),trimM);foot.position.set(.06,-.79,0);
      const limb=L[side>0?1:0];limb.add(foot);limb.userData.arm=arm;
    }
    if(i%4===0){const d=new THREE.Mesh(new THREE.BoxGeometry(.6,.3,.22),std({color:[0x8a6a4a,0x222,0xe8e0d0][i%3],roughness:.9}));d.position.set(.9,.35,.25);p.add(d)}
    if(i%5===1){const u=new THREE.Mesh(new THREE.ConeGeometry(.55,.25,12),std({color:0x111,roughness:.5}));u.position.y=2.1;p.add(u)}
    p.traverse(m=>{if(m.isMesh)m.castShadow=true});const dir=i%2?1:-1;p.userData={dir,sp:1.1+r()*.6,x:-70+r()*140,z:i%2?-2.6-r()*1.2:-14.2-r()*1.2,L,ph:r()*6};p.rotation.y=dir>0?0:Math.PI;g.add(p);peds.push(p)}}
  // birds by day (a few V shapes drifting), planes blink at night
  const plane=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:0xff4040,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));plane.scale.setScalar(1.5);g.add(plane);
  scene.fog=new THREE.FogExp2(0x9fb4cc,.0026);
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
    mountainMaterial.color.copy(rockMoon).lerp(rockDay,dayk).lerp(rockDusk,duskk*.36);
    const nightk=1-sm(-6,6,el);
    blds.forEach((m,i)=>m.emissiveIntensity=nightk*1.15);farL.opacity=nightk;farM.color.set(0x8a96a8).lerp(C(0x0b0e16),nightk);
    headM.emissiveIntensity=nightk*6;shopMs.forEach(m=>m.emissiveIntensity=.15+nightk*1.4);glowM.opacity=nightk;poolM.opacity=nightk*.55;hlM.opacity=.15+nightk*.85;tlM.opacity=.2+nightk*.8;
    scene.fog.color.set(0x0a0e18).lerp(C(0xa9bfd8),dayk).lerp(C(0xc89080),duskk*.5);
    out.exposure=1.3-.5*dayk;out.nightk=nightk;
    return out;
  }
  out.setHour=setHour;out.sunL=sunL;out.moonL=moonL;out.hemi=hemi;out.spill=spill;out.sky=sky;
  let pt=0;
  out.tick=(t,dt=.016)=>{su.time.value=t;windT.value=t;
    const phase=t%26;
    signal.color.set(phase<8?0xff2711:phase>24?0xffab00:0x36ff93);
    // Integrate a two-second acceleration and braking ramp over a 90 m block.
    const drive=Math.max(0,phase-8);
    const distance=90/16*(drive<2?drive*drive/4:drive<16?drive-1:16-(18-drive)**2/4);
    movers.forEach((c,i)=>{
      const u=c.userData,offset=(distance+90*(Math.floor(t/26)+Math.floor(i/2)))%180;
      c.position.set(4+u.dir*(offset-5-(offset>95?180:0)),STREET,u.lane);
    });
    peds.forEach((p,i)=>{
      const u=p.userData;
      let walking=true;
      if(i<2){
        const dir=Math.floor(t/26)%2?-1:1;
        const k=Math.max(0,Math.min(1,(phase-.4-i*.6)/6.6));
        walking=k>0&&k<1;u.x=3.4+i*1.2;u.z=-9+dir*(.5-k)*10;
        p.rotation.y=dir*Math.PI/2;
      }else{
        u.x+=u.dir*u.sp*dt;if(u.x>75)u.x=-75;if(u.x<-75)u.x=75;
      }
      if(walking)u.ph+=dt*u.sp*3.6;
      const stride=walking?Math.sin(u.ph):0;
      p.position.set(u.x,STREET+(u.z<-5.2&&u.z>-12.8?0:.18)+Math.abs(stride)*.04,u.z);
      u.L[0].rotation.z=stride*.5;u.L[1].rotation.z=-stride*.5;for(const leg of u.L)leg.userData.arm.rotation.z=-leg.rotation.z*.75;
    });
    pt+=dt;const a=(pt*.012)%1;plane.position.set(-200+a*400,80+Math.sin(a*6)*4,-180);plane.material.opacity=(Math.sin(t*6)>.6?1:0)*out.nightk};
  setHour(localHour());
  return out;
}
