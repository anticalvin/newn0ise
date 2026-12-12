// The monitor's real screen: a launcher plus an iframe of the live n0ise pages, wrapped in CRT optics (CSS/SVG layers) or shown flat.
export const APPS=[
  ['Camera','effects.html?cam=1','◉'],['Studio','studio-app.html','✎'],['Effects','effects.html','▦'],['Lab','lab.html','ƒ'],
  ['3D','studio.html','◇'],['Character','character.html','☺'],['Nodes','nodes.html','⌘'],['Core','core.html','▶'],['After Hours','after-hours.html','☾'],['Physics','physics.html','⚛'],['Hub','hub.html','⌂']];
const KEY='n0ise-room-crt';
export function createScreen({$,getRect,onExit,sfx}){
  const crt=$('crt'),tube=$('tube'),vp=$('vp'),frame=$('site'),launch=$('launcher'),title=$('apptitle');
  let crtOn=true,full=false,open=false,app=null;
  try{crtOn=localStorage.getItem(KEY)!=='0'}catch(e){}
  const VW=1024,VH=768;
  launch.innerHTML=`<div class="lh"><b>n0ise</b><span>signal · static · art</span></div><div class="lg">${APPS.map(([n,u,i])=>`<button type="button" class="ic" data-u="${u}" data-n="${n}"><i>${i}</i><span>${n}</span></button>`).join('')}</div><div class="lf"><span id="clk"></span><span>click an icon · esc returns to the room</span></div>`;
  for(const ev of['pointerover','focusin','touchstart'])launch.addEventListener(ev,e=>{const b=e.target.closest&&e.target.closest('.ic');if(b&&window.n0Prefetch)window.n0Prefetch(b.dataset.u)},{passive:true});
  const clk=launch.querySelector('#clk');const tickClock=()=>{const d=new Date();clk.textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})};tickClock();setInterval(tickClock,15000);
  function layout(){
    if(!open)return;const vw=innerWidth,vh=innerHeight;let r;
    if(!crtOn||full){const top=46;r={x:0,y:top,w:vw,h:vh-top}}else r=getRect();
    tube.style.cssText=`left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`;
    // the page renders in a 1024x768 viewport scaled to the glass; flat/expanded modes use the real viewport size
    if(!crtOn||full){vp.style.cssText=`width:${r.w}px;height:${r.h}px;transform:none`}
    else{const k=Math.min(1,Math.max(.62,r.w/VW)),w=Math.round(r.w/k),h=Math.round(r.h/k);vp.style.cssText=`width:${w}px;height:${h}px;transform:scale(${r.w/w},${r.h/h});`}
  }
  function setCRT(on,save=true){crtOn=on;crt.classList.toggle('flat',!on);if(save)try{localStorage.setItem(KEY,on?'1':'0')}catch(e){}$('btnCrt').setAttribute('aria-pressed',on);$('btnCrt').textContent='CRT '+(on?'on':'off');layout()}
  function setFull(f){full=f;crt.classList.toggle('full',f);$('btnFull').setAttribute('aria-pressed',f);layout()}
  function go(u,n){app={u,n};title.textContent=n;frame.src=u;crt.classList.add('app');sfx&&sfx.click();frame.onload=()=>crt.classList.add('loaded')}
  function home(){app=null;title.textContent='desktop';crt.classList.remove('app','loaded');frame.src='about:blank'}
  launch.addEventListener('click',e=>{const b=e.target.closest('.ic');if(b)go(b.dataset.u,b.dataset.n)});
  $('btnHome').onclick=home;$('btnCrt').onclick=()=>setCRT(!crtOn);$('btnFull').onclick=()=>setFull(!full);$('btnRoom').onclick=()=>onExit();
  $('btnTab').onclick=()=>{if(app)open_(app.u)};const open_=u=>window.open(u,'_blank','noopener');
  setCRT(crtOn,false);
  return {
    get open(){return open},get crtOn(){return crtOn},setCRT,layout,
    show(){open=true;crt.style.display='block';home();layout();requestAnimationFrame(()=>crt.classList.add('vis'));tube.classList.remove('off');tube.classList.add('on');setTimeout(()=>tube.classList.remove('on'),900)},
    hide(cb){if(!open)return cb&&cb();open=false;tube.classList.add('off');setTimeout(()=>{crt.classList.remove('vis');crt.style.display='none';tube.classList.remove('off');frame.src='about:blank';cb&&cb()},crtOn?420:120)},
    home};
}
