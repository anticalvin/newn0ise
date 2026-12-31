// Skating in the room: puts the level, the physics, the rider, the cameras and the sound of it together, and speaks to the page.
import * as THREE from 'three';
import {buildPark,createHull,S,U,TABLE} from './park.js';
import {createSim,len} from './sim.js';
import {createRider,loadHuman} from './rider.js';
import {createChase,createReplay} from './view.js';
import {surface,boxUV} from '../dress.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),std=o=>new THREE.MeshStandardMaterial(o);
const canvas=(w,h,f,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
/* what each part of the level is made of. Tile sizes are in rider metres */
function finishes(){
  const book=(c,t)=>canvas(512,384,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,240,210,.85)';g.font='900 74px Georgia,serif';g.textAlign='center';g.fillText(t,w/2,h/2);g.fillRect(60,h/2+30,w-120,3);g.fillStyle='rgba(0,0,0,.12)';for(let i=0;i<300;i++)g.fillRect(Math.random()*w,Math.random()*h,Math.random()*30,1)});
  const tape=(c,t)=>canvas(512,64,(g,w,h)=>{g.fillStyle='#151517';g.fillRect(0,0,w,h);g.fillStyle='#efe9da';g.fillRect(70,12,372,40);g.fillStyle=c;g.fillRect(70,12,372,9);g.fillStyle='#1b1b2a';g.font='600 21px "Comic Sans MS",cursive';g.fillText(t,84,44)});
  return {slab:[surface('concrete',{color:0xa9a69f,normal:.35}),7],concrete:[surface('concrete',{color:0xb7b2a8,normal:.35}),6],slab2:[surface('concrete',{color:0x7d8481,normal:.35}),6],pool:[surface('concrete',{color:0x9fc3c8,normal:.2}),5],
    stone:[surface('concrete',{color:0xcfc8bc,normal:.25,envMapIntensity:1.2}),7],edge:[std({color:0x2b3136,roughness:.62}),4],ply:[surface('ply',{color:0xd9b98d,normal:.4}),6],card:[std({color:0xb98d5c,roughness:.86,map:canvas(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8){g.fillStyle='rgba(90,60,30,.10)';g.fillRect(0,y,w,3)}for(let i=0;i<900;i++){g.fillStyle=`rgba(80,50,20,${Math.random()*.12})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*7,1)}})}),5],
    tile:[new THREE.MeshPhysicalMaterial({roughness:.18,clearcoat:.8,clearcoatRoughness:.1,map:canvas(256,256,(g,w,h)=>{g.fillStyle='#d8dcd4';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x+y)%2?'#1f6f8a':['#2a8ca6','#175a74','#3aa0b0'][(x*3+y)%3];g.fillRect(x*64+3,y*64+3,58,58)}})}),.56],
    steel:[std({color:0xc7cacd,metalness:1,roughness:.24}),4],red:[std({color:0xc23a26,roughness:.36,metalness:.2}),4],track:[new THREE.MeshPhysicalMaterial({color:0xff5a10,roughness:.3,clearcoat:.55,clearcoatRoughness:.2,side:THREE.DoubleSide}),4],
    tapeA:[std({map:tape('#d9482f','skate mix 03'),roughness:.45}),4.2],tapeB:[std({map:tape('#2f7fb5','late set / do not erase'),roughness:.45}),4.2],tapeC:[std({map:tape('#e0a52c','n0ise pilot'),roughness:.45}),4.2],bookA:[std({map:book('#7a2424','NIGHT'),roughness:.7}),6.4],bookB:[std({map:book('#1f4258','SIGNAL'),roughness:.7}),5.2],bookC:[std({map:book('#c79a3a','TYPE'),roughness:.7}),7],
    paper:[std({color:0xe9e0cb,roughness:.95,map:canvas(64,64,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,64,64);for(let y=0;y<64;y+=2){g.fillStyle='rgba(90,70,40,.18)';g.fillRect(0,y,64,1)}})}),.5],eraser:[std({color:0xe9e4e4,roughness:.9}),2],pencil:[std({color:0xe0a21e,roughness:.4}),2],grip:[std({color:0x1c1d1f,roughness:.96}),3],wheel:[new THREE.MeshPhysicalMaterial({color:0xf2ead2,roughness:.4,clearcoat:.3}),2],dark:[std({color:0x1d2023,roughness:.5,metalness:.6}),2],
    ruler:[std({color:0xd3d6d8,metalness:.9,roughness:.3,map:canvas(1024,48,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#222';for(let i=0;i<150;i++)g.fillRect(i*w/150,0,1.4,i%10?i%5?9:14:20);g.font='bold 15px Arial';for(let i=1;i<15;i++)g.fillText(i,i*w/15+4,34)})}),13.3],
    mesh:[std({color:0x9aa3a8,metalness:.8,roughness:.45,side:THREE.DoubleSide,alphaTest:.4,map:canvas(128,128,(g)=>{g.clearRect(0,0,128,128);g.strokeStyle='#fff';g.lineWidth=7;for(let i=-128;i<=256;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i+128,128);g.moveTo(i+128,0);g.lineTo(i,128);g.stroke()}})}),.7]};
}
export function createRide(scene,{sfx={},onHud=()=>{},onSecret=()=>{},warm=async()=>{},onBody=()=>{}}){
  const park=buildPark(),hull=createHull(park.tris),root=new THREE.Group();root.scale.setScalar(S);scene.add(root);const F=finishes(),table=new THREE.Group();table.name='skate park';root.add(table);const level=[];
  for(const m of park.meshes){const [mat,tile]=F[m.mat]||F.slab;const o=new THREE.Mesh(boxUV(m.geometry,tile),mat);o.castShadow=m.mat!=='mesh';o.receiveShadow=true;o.name='ride '+m.mat;(m.zone==='table'?table:root).add(o);level.push(o)}
  /* letters to find: little brass tokens, turning */
  const brass=std({color:0xffc24a,metalness:1,roughness:.22,emissive:0x6a3c00,emissiveIntensity:.6});const letters=park.letters.map(([c,x,y,z])=>{const g=new THREE.Group(),t=canvas(128,128,(q)=>{q.fillStyle='#ffd27a';q.fillRect(0,0,128,128);q.fillStyle='#3a1c00';q.font='900 98px "Arial Black",Arial';q.textAlign='center';q.fillText(c,64,99)});const coin=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.07,40),[brass,...[0,1].map(()=>std({map:t,metalness:.8,roughness:.3,emissive:0xffa030,emissiveMap:t,emissiveIntensity:.55}))]);coin.rotation.x=Math.PI/2;g.add(coin);g.position.set(x,y,z);g.visible=false;g.userData.noBake=true;g.traverse(o=>o.userData.noBake=true);root.add(g);return g});
  const rider=createRider(root),chase=createChase(hull),replay=createReplay(hull,rider),marker=new THREE.Object3D();rider.root.traverse(o=>o.userData.noBake=true);root.add(marker);
  /* sparks and dust */
  const N=160,sp=new Float32Array(N*3).fill(-99),sv=new Float32Array(N*3),sl=new Float32Array(N),sc=new Float32Array(N*3),sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));sg.setAttribute('color',new THREE.BufferAttribute(sc,3));const sparks=new THREE.Points(sg,new THREE.PointsMaterial({size:.0022,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,map:canvas(32,32,g=>{const r=g.createRadialGradient(16,16,0,16,16,15);r.addColorStop(0,'#fff');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,32,32)})}));sparks.frustumCulled=false;sparks.userData.noBake=true;root.add(sparks);let sn=0;
  const emit=(p,v,hot)=>{const i=sn++%N*3;sp[i]=p[0]+(Math.random()-.5)*.15;sp[i+1]=p[1]+.02;sp[i+2]=p[2]+(Math.random()-.5)*.15;for(let k=0;k<3;k++)sv[i+k]=v[k]*(.3+Math.random()*.4)+(Math.random()-.5)*3;sv[i+1]+=1+Math.random()*2.4;sl[i/3]=.25+Math.random()*.4;sc[i]=hot?3:.12;sc[i+1]=hot?1.6:.1;sc[i+2]=hot?.4:.08};
  const hud=(k,...a)=>onHud(k,...a);let mode='park',clock=0,wanted=null;let best={};try{best=JSON.parse(localStorage.getItem('n0ise.ride')||'{}')}catch{}
  const save=()=>{try{localStorage.setItem('n0ise.ride',JSON.stringify(best))}catch{}};
  const sim=createSim(park,hull,{on:{
    trick:(n,p)=>hud('trick',n,p),combo:c=>hud('combo',c),bank:(t,p)=>{const rec=p>(best.line||0);if(rec){best.line=p;save()}hud('bank',t,p,rec&&p>500)},bail:w=>{sfx.bail?.();sfx.grind?.(false);chase.bump(1);hud('bail',w);replay.mark('bail')},rise:()=>{hud('rise');chase.reset()},
    pop:k=>{sfx.pop?.(k);rumble(.35,.06)},land:(f,c)=>{sfx.land?.(f);chase.bump(Math.min(1,f/16));replay.mark('land');rumble(Math.min(1,.15+f*.05),.12);if(f>7)for(let i=0;i<8;i++)emit(sim.P.p,[0,.2,0],false)},catch:()=>sfx.catch?.(),flip:()=>sfx.flick?.(),grind:(t,n)=>{sfx.grind?.(true,/bar|rail|coping|ruler/.test(n));sfx.land?.(3);hud('grind',t,n);for(let i=0;i<14;i++)emit(sim.P.p,sim.P.v,true);rumble(.5,.1)},grinding:(p,s)=>{if(Math.random()<.055+s*.004)emit(p,sim.P.v,true)},grindEnd:(n,t)=>{sfx.grind?.(false);if(n==='pool coping'&&t>1.6)onSecret('bowl')},
    bump:v=>{if(v>2){sfx.bump?.();rumble(.3,.08)}},gap:n=>{hud('gap',n);if(n==='TABLE TO FLOOR')onSecret('tabletop')},hot:()=>hud('hot'),letter:(c,n)=>{sfx.secret?.();hud('letter',c,n);if(n===5)onSecret('letters')}}});
  const rumble=(s,d)=>{try{for(const g of navigator.getGamepads?.()||[])g?.vibrationActuator?.playEffect('dual-rumble',{duration:d*1000,strongMagnitude:s,weakMagnitude:s*.6})}catch{}};
  let loading=null;const api={root,table,park,hull,sim,rider,replay,level,sk:marker,S,
    get P(){return sim.P},get score(){return sim.st.score},get best(){return best.line||0},get speed(){return sim.speed},get special(){return sim.st.special},letters:()=>sim.st.letters,get mode(){return mode},get inAir(){return sim.P.air},get grinding(){return !!sim.P.grind},
    /* the body arrives when somebody wants to skate, not before */
    prepare(){return loading||=loadHuman().then(async h=>{await warm(h.rootObj);h.rootObj.traverse(o=>o.userData.noBake=true);rider.attach(h);api.own=h.own;onBody(h);return h}).catch(e=>{console.warn('Skater model unavailable, N0BODY rides',e);return null})},
    start(m){mode=m||mode;sim.reset(mode);rider.reset();chase.reset();replay.clear();replay.stop();letters.forEach((g,i)=>g.visible=!sim.st.letters.includes(park.letters[i][0]));rider.root.visible=true;api.update(1/60,{},1.78);chase.reset()},
    stop(){replay.stop();rider.root.visible=false;letters.forEach(g=>g.visible=false);sfx.grind?.(false);sfx.roll?.(0,false)},
    where(o){return o.set(...sim.P.p).multiplyScalar(S)},surface(x,z,y){const h=hull.cast(U(x),U(y)+.3,U(z),0,-1,0,120);return h?h.y*S:0},
    startReplay(){if(!replay.start())return false;sfx.grind?.(false);sfx.roll?.(0,false);return true},stopReplay(){replay.stop();chase.reset();rider.reset()},
    update(dt,input,aspect){clock+=dt;let view;
      if(replay.playing){view=replay.tick(dt);if(!view){hud('replayEnd');replay.stop();chase.reset();rider.reset();view=null}else{marker.position.copy(view.at)}}
      if(!view){sim.update(dt,input);rider.update(sim.P,dt,hull);const c=rider.centre(V());marker.position.copy(c);replay.record(clock,{air:sim.P.air,grind:!!sim.P.grind});view=chase.update(dt,{centre:c,heading:sim.heading(),speed:sim.speed,P:sim.P,aspect});
        const P=sim.P;sfx.roll?.(P.air||P.bail||P.grind?0:Math.min(1,sim.speed/16),!!P.grind,P.slide)}
      for(let i=0;i<N;i++){if(sl[i]<=0)continue;sl[i]-=dt;const k=i*3;sv[k+1]-=14*dt;for(let q=0;q<3;q++)sp[k+q]+=sv[k+q]*dt;for(let q=0;q<3;q++)sc[k+q]*=Math.exp(-3.5*dt);if(sl[i]<=0)sp[k+1]=-99}sg.attributes.position.needsUpdate=sg.attributes.color.needsUpdate=true;
      letters.forEach((g,i)=>{if(g.visible){g.rotation.y+=dt*1.7;if(sim.st.letters.includes(park.letters[i][0]))g.visible=false}});
      void wanted;return {pos:view.pos.multiplyScalar(S),look:view.look.multiplyScalar(S),fov:view.fov,roll:view.roll,focus:view.focus*S,fish:!!view.fish}}};
  rider.root.visible=false;return api;
}
export {S,U,TABLE,len};
