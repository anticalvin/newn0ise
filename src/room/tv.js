// A small wall-mounted TV that plays any YouTube / Vimeo link (or a direct video file) inside the room.
// The player is a real iframe placed in 3D with CSS3DRenderer, layered over the WebGL canvas at the screen's position.
import * as THREE from 'three';
import {CSS3DRenderer,CSS3DObject} from 'three/addons/renderers/CSS3DRenderer.js';
const KEY='n0ise-room-tv';
export const TVPOS={x:0,y:1.89,z:-2.47,w:1.04,h:.585};
export function parseVideo(u){u=(u||'').trim();if(!u)return null;
  let m=u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if(m){
    const t=u.match(/[?&#](?:t|start)=([0-9hms]+)/)?.[1]||'0';
    const start=[...t.matchAll(/(\d+)([hms]?)/g)].reduce((n,[,v,k])=>n+Number(v)*(k==='h'?3600:k==='m'?60:1),0);
    const q=new URLSearchParams({autoplay:1,playsinline:1,rel:0,start,origin:location.origin});
    return {kind:'frame',src:'https://www.youtube.com/embed/'+m[1]+'?'+q,watch:'https://www.youtube.com/watch?v='+m[1]+'&t='+start};
  }
  m=u.match(/vimeo\.com\/(?:video\/)?(\d+)/);if(m)return {kind:'frame',src:`https://player.vimeo.com/video/${m[1]}?autoplay=1`};
  m=u.match(/twitch\.tv\/(\w+)/);if(m)return {kind:'frame',src:`https://player.twitch.tv/?channel=${m[1]}&parent=${location.hostname}`};
  if(/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(u))return {kind:'video',src:u};
  if(/^https:\/\//.test(u))return {kind:'frame',src:u};
  return null}
export function createTV(scene,{interactive}){
  const g=new THREE.Group();g.position.set(TVPOS.x,TVPOS.y,TVPOS.z);scene.add(g);
  const body=new THREE.Mesh(new THREE.BoxGeometry(TVPOS.w+.018,TVPOS.h+.018,.022),new THREE.MeshPhysicalMaterial({color:0x0c0c0e,roughness:.35,clearcoat:.4}));g.add(body);
  const scrM=new THREE.MeshPhysicalMaterial({color:0x050506,roughness:.08,clearcoat:1,clearcoatRoughness:.05,emissive:0x000000});
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(TVPOS.w,TVPOS.h),scrM);scr.position.z=.0116;scr.userData.glow='tv';g.add(scr);
  const led=new THREE.Mesh(new THREE.SphereGeometry(.003,8,8),new THREE.MeshBasicMaterial({color:0xff2020}));led.position.set(TVPOS.w/2-.01,-TVPOS.h/2-.005,.012);g.add(led);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,.04),new THREE.MeshStandardMaterial({color:0x222,metalness:.6,roughness:.4}));arm.position.z=-.03;g.add(arm);
  body.castShadow=true;g.traverse(o=>o.userData.action='tv');interactive.push(g);
  // Closed circuit from the ceiling. Hide the screen during capture to avoid feedback.
  const feed=new THREE.WebGLRenderTarget(480,270);
  const cam=new THREE.PerspectiveCamera(58,16/9,.05,12);
  cam.position.set(-2.65,2.83,1.6);
  const live=new THREE.MeshBasicMaterial({map:feed.texture,color:0xa8e4ff});
  const label=document.createElement('canvas');label.width=512;label.height=288;
  const ctx=label.getContext('2d'),overlay=new THREE.CanvasTexture(label);
  const osd=new THREE.Mesh(scr.geometry,new THREE.MeshBasicMaterial({map:overlay,transparent:true,depthWrite:false}));
  osd.position.z=.012;osd.userData.action='tv';g.add(osd);
  let next=0;
  function preview(renderer,t,target,fast=false){
    if(obj||t<next)return;
    next=t+(fast?.5:.125);
    cam.lookAt(target.x*.55,.75,target.z*.55-.55);
    const previous=renderer.getRenderTarget();
    scr.visible=osd.visible=false;
    try{renderer.setRenderTarget(feed);renderer.render(scene,cam)}
    finally{renderer.setRenderTarget(previous);scr.visible=osd.visible=true}
    scr.material=live;
    ctx.clearRect(0,0,512,288);
    ctx.fillStyle='rgba(0,0,0,.2)';
    for(let y=0;y<288;y+=4)ctx.fillRect(0,y,512,1);
    ctx.fillStyle='#fa4639';ctx.fillRect(20,20,14,14);
    ctx.font='bold 20px monospace';ctx.fillStyle='white';
    ctx.fillText('LIVE  /  01',46,34);
    ctx.fillText(new Date().toTimeString().slice(0,8),392,266);
    overlay.needsUpdate=true;
  }
  const light=new THREE.PointLight(0x9fc0ff,0,2.2,2);light.position.set(TVPOS.x,TVPOS.y,TVPOS.z+.35);scene.add(light);
  // CSS3D layer
  const r=new CSS3DRenderer();r.setSize(innerWidth,innerHeight);const dom=r.domElement;dom.id='css3d';document.body.insertBefore(dom,document.getElementById('grain'));
  const css=new THREE.Scene();let obj=null;const PX=1280;
  const watch=document.getElementById('tvWatch');
  function mount(v){unmount();
    watch.hidden=!v.watch;
    if(v.watch)watch.onclick=()=>window.open(v.watch,'_blank','noopener');
const wrap=document.createElement('div');wrap.className='tvwrap';wrap.style.width=PX+'px';wrap.style.height=Math.round(PX*TVPOS.h/TVPOS.w)+'px';
    let m;if(v.kind==='video'){m=document.createElement('video');m.src=v.src;m.autoplay=true;m.controls=true;m.playsInline=true;m.loop=true}
    else{m=document.createElement('iframe');
      // The service worker isolates returning visits. Grant third-party players
      // their own ephemeral context while keeping Core's isolation intact.
      if(window.crossOriginIsolated&&new URL(v.src,location.href).origin!==location.origin)m.setAttribute('credentialless','');
      m.referrerPolicy='strict-origin-when-cross-origin';m.src=v.src;m.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';m.allowFullscreen=true;m.title='TV'}
    scr.material=scrM;osd.visible=false;wrap.appendChild(m);obj=new CSS3DObject(wrap);const s=TVPOS.w/PX;obj.scale.setScalar(s);obj.position.set(TVPOS.x,TVPOS.y,TVPOS.z+.012);css.add(obj);
    led.material.color.set(0x30ff60);light.intensity=.5;scrM.emissive.set(0x0a1020)}
  function unmount(){watch.hidden=true;watch.onclick=null;if(obj){css.remove(obj);obj.element.remove();obj=null}led.material.color.set(0xff2020);light.intensity=0;scrM.emissive.set(0)}
  let last=null;try{last=localStorage.getItem(KEY)}catch(e){}
  let visible=true;
  return {preview,group:g,get on(){return !!obj},get last(){return last},
    play(u){const v=parseVideo(u);if(!v)return false;last=u;try{localStorage.setItem(KEY,u)}catch(e){}mount(v);return true},
    off:unmount,
    setVisible(v){visible=v;dom.style.visibility=v?'visible':'hidden'},
    setInteractive(on){dom.classList.toggle('live',on)},
    render(camera){if(obj&&visible){light.intensity=.35+Math.random()*.15;r.render(css,camera)}},
    resize(){r.setSize(innerWidth,innerHeight)},
    viewPose(){return {pos:new THREE.Vector3(TVPOS.x-.15,TVPOS.y-.05,TVPOS.z+1.25),look:new THREE.Vector3(TVPOS.x,TVPOS.y,TVPOS.z),fov:50}}};
}
