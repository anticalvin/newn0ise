// The monitor's real screen: the Orchard OS (desktop.html, which hosts every app in its own sandboxed window) in an iframe, wrapped in CRT optics (CSS/SVG layers) or shown flat.
// The desktop is preloaded while the room idles, so zooming into the monitor never waits on a page load. Protocol (same origin only):
//   desktop -> room: n0.desktop.ready | n0.desktop.exit | n0.desktop.title      room -> desktop: n0.desktop.active {active}
import {WALLPAPER_MESSAGE,DESKTOP_STORAGE_KEY,validWallpaper,savedWallpaper} from '../desktop/wallpaper-bridge.js';
const KEY='n0ise-room-crt',DESKTOP='desktop.html';
export function createScreen({$,getRect,onExit,onWallpaper=()=>{},sfx}){
  const crt=$('crt'),tube=$('tube'),vp=$('vp'),frame=$('site'),title=$('apptitle');
  let crtOn=true,full=false,open=false,ready=false,loaded=false,epoch=0;
  const optical=()=>crtOn&&!full;
  const motion=()=>!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  try{crtOn=localStorage.getItem(KEY)!=='0'}catch(e){}
  const VW=1024;
  function layout(){
    if(!open)return;const vw=innerWidth,vh=innerHeight;let r;
    if(!optical()){const top=Math.min(vh-1,$('sitebar').getBoundingClientRect().bottom+6);r={x:0,y:top,w:vw,h:Math.max(1,vh-top)}}else r=getRect();
    if(![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.w<1||r.h<1)return;
    tube.style.cssText=`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
    // the desktop renders in a ~1024px wide viewport scaled to the glass; flat and expanded modes use the real viewport size
    if(!optical()){vp.style.cssText=`width:${r.w}px;height:${r.h}px;transform:none`}
    else{const k=Math.min(1,Math.max(.62,r.w/VW)),w=Math.round(r.w/k),h=Math.round(r.h/k);vp.style.cssText=`width:${w}px;height:${h}px;transform:scale(${r.w/w},${r.h/h});`}
  }
  function setCRT(on,save=true){crtOn=on;crt.classList.toggle('flat',!on);if(save)try{localStorage.setItem(KEY,on?'1':'0')}catch(e){}$('btnCrt').setAttribute('aria-pressed',on);$('btnCrt').textContent='CRT '+(on?'on':'off');layout()}
  function setFull(f){full=f;crt.classList.toggle('full',f);$('btnFull').setAttribute('aria-pressed',f);layout()}
  const post=m=>{try{frame.contentWindow&&frame.contentWindow.postMessage(m,location.origin)}catch(e){}};
  /** Start loading the desktop now (idle time, or the first sign of intent) so the monitor opens onto a finished screen. */
  function preload(){if(loaded)return;loaded=true;frame.src=DESKTOP+'?room=1'}
  let wall=null;
  const syncWall=i=>{if(validWallpaper(i)&&i!==wall){wall=i;onWallpaper(i)}};
  const syncSavedWall=()=>{try{syncWall(savedWallpaper(localStorage))}catch(e){syncWall(0)}};
  // Seed the physical screen before the iframe preloads; the embedded desktop
  // then supplies its current in-memory selection even if storage is blocked.
  syncSavedWall();
  addEventListener('storage',e=>{if(e.key===DESKTOP_STORAGE_KEY||e.key===null)syncSavedWall()});
  addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==frame.contentWindow)return;const d=e.data;if(!d||typeof d!=='object')return;
    if(d.type==='n0.desktop.ready'){ready=true;if(open)post({type:'n0.desktop.active',active:true})}
    else if(d.type===WALLPAPER_MESSAGE)syncWall(d.wall);
    else if(d.type==='n0.desktop.exit'){if(open)onExit()}
    else if(d.type==='n0.desktop.title'&&typeof d.title==='string')title.textContent=d.title.slice(0,40);
  });
  $('btnCrt').onclick=()=>setCRT(!crtOn);$('btnFull').onclick=()=>setFull(!full);$('btnRoom').onclick=()=>onExit();
  $('btnTab').onclick=()=>window.open(DESKTOP,'_blank','noopener');
  setCRT(crtOn,false);
  return {
    get covered(){return !optical()},get open(){return open},get crtOn(){return crtOn},get ready(){return ready},setCRT,layout,preload,
    show(){
      preload();const token=++epoch;open=true;crt.style.display='block';crt.classList.add('app');layout();
      requestAnimationFrame(()=>{if(open&&token===epoch)crt.classList.add('vis')});
      tube.classList.remove('off','on');
      if(optical()&&motion()){tube.classList.add('on');setTimeout(()=>{if(token===epoch)tube.classList.remove('on')},420)}
      post({type:'n0.desktop.active',active:true});
      frame.focus&&setTimeout(()=>{if(open&&token===epoch)try{frame.focus()}catch(e){}},60);
    },
    hide(cb){
      if(!open)return cb&&cb();open=false;const token=++epoch;post({type:'n0.desktop.active',active:false});
      const animated=motion()&&optical();
      tube.classList.remove('on');if(animated)tube.classList.add('off');
      setTimeout(()=>{if(token!==epoch)return;crt.classList.remove('vis');crt.style.display='none';tube.classList.remove('off');cb&&cb()},animated?300:0);
    }
  };
}
