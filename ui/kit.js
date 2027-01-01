/* n0ise shared UI behaviour, loaded on every page as <script type="module" src="ui/kit.js">.
   window.n0ui = {install, canInstall, toast, icon, ICONS, register, palette, switcher, shortcuts, padmap, settings, veil, empty, stagger, PAGES}.
   One focus ring that glides between elements (keyboard and controller), tooltips from data-tip / title, toasts, the command palette
   (Ctrl or Cmd + K, or the controller's View / Create button), the tool switcher (Ctrl or Cmd + . , or the launcher button),
   the shortcut overlay (?), the controller map and the settings sheet. Pages add their own actions with n0ui.register([...]). */
const D=document,R=D.documentElement;
if(window.n0ui)throw new Error('kit.js loaded twice');

/* ---------- icons: one set, 24px grid, 1.7 stroke ---------- */
export const ICONS={
  desktop:'<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M12 18v3m-4 0h8"/>',
  room:'<path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  hub:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  camera:'<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  effects:'<path d="M5 7h8M17 7h2M5 17h2M11 17h8M5 12h3M12 12h7"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/><circle cx="10" cy="12" r="2"/>',
  studio:'<path d="M4 7h10v10H4z"/><path d="M10 4h10v10"/><path d="m4 17 4-4 3 3 3-3"/>',
  lab:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M8 15h8"/>',
  cube:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5M12 12v9"/>',
  core:'<path d="M12 2.5 21 7.5v9L12 21.5 3 16.5v-9z"/><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v6.3M21 16.5l-6.2-3M3 16.5l6.2-3"/>',
  library:'<path d="M4 4.5h3.5v15H4zM9.5 4.5H13v15H9.5z"/><path d="m15 5.2 3.3-.9 3.2 14.6-3.3.8z"/>',
  board:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="m7.5 15 3-4 2.5 2.5 3.5-5"/><circle cx="8" cy="8.6" r=".9" fill="currentColor"/>',
  living:'<path d="M12 21v-9M12 14c-4 0-6.5-2.2-6.5-6 4 0 6.5 2 6.5 6ZM12 11c0-4.2 2.4-7 6.5-7.5.2 4.5-2.3 7.5-6.5 7.5Z"/>',
  signals:'<circle cx="5" cy="12" r="2.2"/><circle cx="19" cy="5.500" r="2.200"/><circle cx="19" cy="18.500" r="2.200"/><path d="M7.200 12c6 0 4-6.500 9.600-6.500M7.200 12c6 0 4 6.500 9.600 6.500"/>',
  sculpt:'<path d="M12 3 4 8v8l8 5 8-5V8z"/><path d="M4 8l8 5 8-5M12 13v8"/>',
  time:'<path d="M4 5h16v14H4z"/><path d="M4 15c5 0 5-7 9-7s3 4 7 4"/>',
  breed:'<circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><path d="M6 9c0 5 6 4 6 9M18 9c0 5-6 4-6 9"/><circle cx="12" cy="20" r="1.6"/>',
  nodes:'<circle cx="5" cy="6" r="2.2"/><circle cx="5" cy="18" r="2.2"/><circle cx="19" cy="12" r="2.2"/><path d="M7.2 6C13 6 11 12 16.8 12M7.2 18C13 18 11 12 16.8 12"/>',
  character:'<circle cx="12" cy="6" r="3"/><path d="M12 9v6m0 0-3 6m3-6 3 6M6 12h12"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  keyboard:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  pad:'<path d="M7 7h10a5 5 0 0 1 4.8 6.4l-1.2 4a2.5 2.5 0 0 1-4.3.9L14 16h-4l-2.3 2.3a2.5 2.5 0 0 1-4.3-.9l-1.2-4A5 5 0 0 1 7 7z"/><path d="M7 10.5v3M5.5 12h3"/><circle cx="16" cy="11" r=".6" fill="currentColor"/><circle cx="17.5" cy="13" r=".6" fill="currentColor"/>',
  sound:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18.2 7a7 7 0 0 1 0 10"/>',
  mute:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="m16 9 5 6M21 9l-5 6"/>',
  motion:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  full:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  alert:'<path d="M12 8v5M12 16.5h.01"/><circle cx="12" cy="12" r="9"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  grid:'<path d="M4 4h16v16H4zM4 12h16M12 4v16"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  spark:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  quality:'<path d="M3 17l5-6 4 4 3-3 6 5"/><rect x="3" y="4" width="18" height="16" rx="2"/>',
  glass:'<rect x="4" y="4" width="16" height="16" rx="5"/><path d="M8 8.5c1.5-1.3 3.5-1.6 5-1.2"/>',
  launch:'<circle cx="6" cy="6" r="1.6"/><circle cx="12" cy="6" r="1.6"/><circle cx="18" cy="6" r="1.6"/><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/><circle cx="6" cy="18" r="1.6"/><circle cx="12" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/>'
};
export const icon=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]||ICONS.arrow}</svg>`;

/* every tool, in switcher order */
export const PAGES=[
  {id:'room',label:'Room',href:'index.html?skip',icon:'room',hint:'The start screen'},
  {id:'hub',label:'Apps',href:'hub.html',icon:'hub',hint:'All tools'},
  {id:'camera',label:'Camera',href:'effects.html?cam=1',icon:'camera',hint:'Shoot through a camera body'},
  {id:'effects',label:'Effects',href:'effects.html',icon:'effects',hint:'CRT, dither, glitch, print'},
  {id:'studio',label:'Studio',href:'studio-app.html',icon:'studio',hint:'Layers, vectors and graphs'},
  {id:'lab',label:'Lab',href:'lab.html',icon:'lab',hint:'p5 sketches, live'},
  {id:'3d',label:'3D',href:'3d.html',icon:'cube',hint:'Build, sculpt and paint'},
  {id:'board',label:'Board',href:'board.html',icon:'board',hint:'Canvas for everything you make'},
  {id:'library',label:'Library',href:'library.html',icon:'library',hint:'Everything you saved, in every tool'},
  {id:'core',label:'Core',href:'core.html',icon:'core',hint:'Game engine and worlds'},
  {id:'living',label:'Living',href:'living.html',icon:'living',hint:'Words and pictures that are alive'},
  {id:'signals',label:'Signals',href:'signals.html',icon:'signals',hint:'One sound moves every tool at once'},
  {id:'sculpt',label:'Sculpt',href:'sculpt.html',icon:'sculpt',hint:'Sounds, shadows and mountains as solids'},
  {id:'time',label:'Time',href:'time.html',icon:'time',hint:'Cut a video with a line you draw'},
  {id:'breed',label:'Breed',href:'breed.html',icon:'breed',hint:'Cross two unlike things, get nine children'},
  {id:'nodes',label:'Nodes',href:'nodes.html',icon:'nodes',hint:'How your work is wired'},
  {id:'character',label:'Character',href:'character.html',icon:'character',hint:'Make a person'},
  {id:'physics',label:'Physics',href:'physics.html',icon:'cube',hint:'Physics playground'},
  {id:'after',label:'After Hours',href:'after-hours.html',icon:'core',hint:'Play After Hours'}
];
const mobileLauncher=window.n0Device?.mobile ?? (innerWidth<700||matchMedia('(pointer:coarse) and (max-width:1099px)').matches);
if(mobileLauncher){
  for(let i=PAGES.length-1;i>=0;i--)if(['room','core','after','physics'].includes(PAGES[i].id))PAGES.splice(i,1);
  PAGES.push({id:'desktop',label:'Desktop',href:'desktop.html',icon:'desktop',hint:'Windowed workspace'});
}
/* page file for a path: the clean address (/lab, /studio, /3d, /) and the old .html one both map to the file name */
function pageFile(path){const s=path.split('/').pop()||'index.html',f=/\./.test(s)?s:s+'.html';return f==='studio.html'?'studio-app.html':f;}
const here=(()=>{const p=pageFile(location.pathname),q=location.search;
  if(p==='effects.html')return /cam=1/.test(q)?'camera':'effects';
  const m={'index.html':'room','hub.html':'hub','studio-app.html':'studio','lab.html':'lab','3d.html':'3d','core.html':'core','physics.html':'physics','after-hours.html':'after','nodes.html':'nodes','board.html':'board','living.html':'living','signals.html':'signals','sculpt.html':'sculpt','time.html':'time','breed.html':'breed','library.html':'library','character.html':'character','human.html':'human'};return m[p]||'';})();

const el=(tag,attrs={},html='')=>{const e=D.createElement(tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(html)e.innerHTML=html;return e;};
const reduced=()=>R.dataset.motion==='reduce'||(R.dataset.motion!=='full'&&matchMedia('(prefers-reduced-motion:reduce)').matches);
const snd=n=>{try{window.n0iseSound&&window.n0iseSound.play(n);}catch(e){}};
const typing=t=>!!t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&!/^(button|checkbox|radio|range|submit|reset)$/.test(t.type||'')||!!(t.closest&&t.closest('.cm-editor,.CodeMirror,[contenteditable]')));

/* ---------- stored preferences ---------- */
const PREF='n0.prefs';
const prefs=(()=>{try{return Object.assign({quality:'high',motion:'system',glass:'full',tips:true},JSON.parse(localStorage.getItem(PREF)||'{}'));}catch(e){return {quality:'high',motion:'system',glass:'full',tips:true};}})();
const savePrefs=()=>{try{localStorage.setItem(PREF,JSON.stringify(prefs));}catch(e){}apply();dispatchEvent(new CustomEvent('n0:prefs',{detail:{...prefs}}));};
function apply(){
  if(prefs.motion==='reduce'||prefs.motion==='full')R.dataset.motion=prefs.motion;else delete R.dataset.motion;
  if(prefs.glass==='lite')R.dataset.glass='lite';else delete R.dataset.glass;
  R.dataset.quality=prefs.quality;
}
apply();

/* ---------- toasts ---------- */
let stack=null;
export function toast(msg,opt={}){
  if(typeof opt==='number')opt={ms:opt};
  const kind=opt.kind||(/^(could not|can't|cannot|failed|error|no )/i.test(msg)?'error':/^(saved|exported|copied|done|sent)/i.test(msg)?'ok':'info');
  if(!stack){stack=el('div',{id:'n-toasts','aria-live':'polite'});D.body.append(stack);}
  const t=el('div',{class:'n-toast','data-kind':kind,role:kind==='error'?'alert':'status'},'<i>'+icon(kind==='ok'?'check':kind==='error'||kind==='warn'?'alert':'info')+'</i><span></span>');
  t.querySelector('span').textContent=msg;
  if(opt.action){const b=el('button',{type:'button'});b.textContent=opt.action.label;b.onclick=()=>{opt.action.run();close();};t.append(b);}
  stack.append(t);while(stack.children.length>3)stack.firstChild.remove();
  if(kind==='error')snd('error');else if(kind==='ok')snd('success');
  let tm;const close=()=>{clearTimeout(tm);if(t.dataset.out!==undefined)return;t.dataset.out='';setTimeout(()=>t.remove(),reduced()?0:240);};
  tm=setTimeout(close,opt.ms||(kind==='error'?4200:2600));
  t.addEventListener('pointerenter',()=>clearTimeout(tm));t.addEventListener('pointerleave',()=>{tm=setTimeout(close,1600);});
  return close;
}

/* ---------- the focus ring: one element that glides to whatever has keyboard or controller focus ---------- */
const ring=el('div',{id:'n-ring','aria-hidden':'true'});
let ringFor=null,ringRaf=0,ringAt='';
function placeRing(t){
  if(!t||!t.isConnected||t===D.body){ring.removeAttribute('data-on');R.removeAttribute('data-ring');ringFor=null;return;}
  const r=t.getBoundingClientRect();if(r.width<2||r.height<2){ring.removeAttribute('data-on');return;}
  const cs=getComputedStyle(t);let rad=parseFloat(cs.borderTopLeftRadius)||8;rad=Math.min(rad+3,Math.min(r.width,r.height)/2+3);
  const pad=3;ring.style.width=(r.width+pad*2)+'px';ring.style.height=(r.height+pad*2)+'px';ring.style.transform=`translate(${r.left-pad}px,${r.top-pad}px)`;ring.style.borderRadius=rad+'px';
  ringAt=[r.left,r.top,r.width,r.height].map(v=>Math.round(v*2)).join();const first=ringFor!==t;ring.dataset.on='';R.dataset.ring='';ringFor=t;if(first)track();
}
/* It is measured again on every frame for as long as it shows: a button that grows, slides in or is scrolled takes its ring along, where a ring placed once was left hanging over the middle of the icons. */
const track=()=>{cancelAnimationFrame(ringRaf);if(!ringFor)return;ringRaf=requestAnimationFrame(()=>{const was=ringFor;if(!was)return;const r=was.getBoundingClientRect(),k=[r.left,r.top,r.width,r.height].map(v=>Math.round(v*2)).join();if(k!==ringAt||!was.isConnected){ring.style.transition='none';placeRing(was);}track();});};
D.addEventListener('focusin',e=>{const t=e.target;let fv=false;try{fv=t.matches(':focus-visible');}catch(_){}
  if(fv&&!t.matches('input[type=text],input[type=search],input:not([type]),textarea,[contenteditable],.cm-content,canvas,svg[role=application]'))placeRing(t);else placeRing(null);},true);
D.addEventListener('focusout',()=>setTimeout(()=>{if(!D.activeElement||D.activeElement===D.body)placeRing(null);},0),true);
addEventListener('scroll',track,true);addEventListener('resize',track);
D.addEventListener('pointerdown',()=>placeRing(null),true);
/* the controller cursor's hover target gets the same ring */
new MutationObserver(ms=>{for(const m of ms){const t=m.target;if(t.classList&&t.classList.contains('gp-hot'))placeRing(t);else if(t===ringFor&&!t.classList.contains('gp-hot')&&D.activeElement!==t)placeRing(null);}})
  .observe(D.documentElement,{subtree:true,attributes:true,attributeFilter:['class']});

/* ---------- tooltips ---------- */
const tip=el('div',{id:'n-tip',role:'tooltip'});let tipT=0,tipFor=null;
const fine=matchMedia('(hover:hover) and (pointer:fine)');
D.addEventListener('pointerover',e=>{
  if(!fine.matches||!prefs.tips)return;
  const t=e.target.closest&&e.target.closest('[data-tip],button[title],a[title],[role=button][title],[role=tab][title]');
  if(!t||t===tipFor)return;
  if(t.title){t.dataset.tip=t.title;t.removeAttribute('title');}
  tipFor=t;clearTimeout(tipT);tip.removeAttribute('data-on');
  tipT=setTimeout(()=>{if(tipFor!==t||!t.isConnected)return;tip.textContent=t.dataset.tip;const k=t.getAttribute('aria-keyshortcuts');
    if(k){const kb=el('kbd',{class:'n-kbd'});kb.textContent=k.split(' ')[0].replace('Control','Ctrl').replace('Meta','⌘');tip.append(kb);}
    const r=t.getBoundingClientRect(),w=tip.offsetWidth||120,h=tip.offsetHeight||28;let x=r.left+r.width/2-w/2,y=r.bottom+8;
    if(y+h>innerHeight-6)y=r.top-h-8;x=Math.max(6,Math.min(innerWidth-w-6,x));tip.style.left=x+'px';tip.style.top=y+'px';tip.dataset.on='';},480);
},true);
D.addEventListener('pointerout',e=>{if(tipFor&&!tipFor.contains(e.relatedTarget)){tipFor=null;clearTimeout(tipT);tip.removeAttribute('data-on');}},true);
D.addEventListener('pointerdown',()=>{tipFor=null;clearTimeout(tipT);tip.removeAttribute('data-on');},true);

/* ---------- dialogs on phones are sheets: pull one down from its top edge, or from anywhere while its content is at the top, to close it ---------- */
const phoneSheet=matchMedia('(max-width:680px)');
{let g=null;
const sheetOf=t=>{const d=t.closest&&t.closest('dialog[open]');return d&&phoneSheet.matches&&d.matches('.modal,.n-dialog')?d:null;};
const settle=(d,y,then)=>{d.style.transition=reduced()?'none':'transform .34s cubic-bezier(.2,.9,.25,1)';d.style.transform=y?`translateY(${y}px)`:'';let done=0;const f=()=>{if(done++)return;d.style.transition='';d.style.transform='';then&&then();};if(reduced())f();else setTimeout(f,y?210:350);};
D.addEventListener('touchstart',e=>{g=null;if(e.touches.length>1)return;const d=sheetOf(e.target);if(!d)return;
  const t=e.target,p=e.touches[0],top=p.clientY-d.getBoundingClientRect().top<44;
  if(!top&&t.closest('input,textarea,select,canvas,iframe,[contenteditable],[role=slider],[data-nodrag]'))return;
  for(let n=t;n&&n!==d.parentNode;n=n.parentElement)if(n.scrollTop>0&&!top)return;
  g={d,x:p.clientX,y:p.clientY,t:performance.now(),dy:0,on:false};},{passive:true});
D.addEventListener('touchmove',e=>{if(!g)return;const p=e.touches[0],dx=p.clientX-g.x,dy=p.clientY-g.y;
  if(!g.on){if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)||dy<-6){g=null;return;}if(dy<8)return;if(getSelection&&String(getSelection())){g=null;return;}g.on=true;g.y=p.clientY;g.d.style.transition='none';}
  if(e.cancelable)e.preventDefault();g.dy=Math.max(0,p.clientY-g.y);g.v=(p.clientY-(g.ly??p.clientY))/Math.max(1,e.timeStamp-(g.lt??e.timeStamp-16));g.ly=p.clientY;g.lt=e.timeStamp;g.d.style.transform=`translateY(${g.dy}px)`;},{passive:false});
const end=e=>{if(!g||!g.on){g=null;return;}const {d,dy,v}=g;g=null;
  if(e.type==='touchend'&&(dy>Math.min(140,d.offsetHeight*.3)||v>.6&&dy>24)){if(navigator.vibrate)navigator.vibrate(8);
    settle(d,d.offsetHeight+40,()=>{if(d.open&&d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();});}
  else settle(d,0);};
D.addEventListener('touchend',end);D.addEventListener('touchcancel',end);}

/* ---------- range fill: sliders show how far along they are ---------- */
const fill=r=>{const mn=+r.min||0,mx=r.max===''?100:+r.max,v=+r.value;r.style.setProperty('--fill',(mx>mn?(v-mn)/(mx-mn)*100:0)+'%');};
D.addEventListener('input',e=>{if(e.target.type==='range')fill(e.target);},true);
let fillQ=0;const fillAll=()=>{fillQ=0;D.querySelectorAll('input[type=range]').forEach(fill);};
const qFill=()=>{if(!fillQ)fillQ=requestAnimationFrame(fillAll);};
new MutationObserver(qFill).observe(D.documentElement,{childList:true,subtree:true});
setInterval(()=>{if(!D.hidden)fillAll();},1200);

/* ---------- staggered entry: when a panel renders a list (4+ items at once), the items rise in one after another ---------- */
const lastStag=new WeakMap();let pdown=false;
D.addEventListener('pointerdown',()=>{pdown=true;},true);D.addEventListener('pointerup',()=>{setTimeout(()=>{pdown=false;},120);},true);
new MutationObserver(ms=>{
  if(reduced()||pdown)return;const by=new Map();
  for(const m of ms){if(m.type!=='childList'||!m.addedNodes.length)continue;const t=m.target;if(!(t instanceof HTMLElement))continue;
    let n=by.get(t)||[];for(const a of m.addedNodes)if(a.nodeType===1)n.push(a);by.set(t,n);}
  const now=performance.now();
  for(const [t,n] of by){
    if(n.length<4||n.length>80||!t.closest('aside,.dock,#insp,.insp,.panel,dialog,.n-overlay,.sheet,#sheet,#panel,.launch,[data-stagger]')||t.closest('[data-no-stagger],svg,canvas'))continue;
    if(now-(lastStag.get(t)||-1e9)<2500){lastStag.set(t,now);continue;}lastStag.set(t,now);
    n.slice(0,18).forEach((c,i)=>{try{c.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:320,delay:i*24,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});}catch(e){}});
  }
}).observe(D.documentElement,{childList:true,subtree:true});

/* ---------- scrim shared by the overlays ---------- */
const scrim=el('div',{id:'n-scrim',hidden:''});
let openLayer=null,opener=null;
function show(layer){if(openLayer&&openLayer!==layer)hide();opener=D.activeElement;openLayer=layer;scrim.hidden=false;layer.hidden=false;snd('open');}
function hide(){if(!openLayer)return;const l=openLayer;openLayer=null;l.hidden=true;scrim.hidden=true;snd('close');if(opener&&opener.isConnected)try{opener.focus({preventScroll:true});}catch(e){}}
scrim.addEventListener('click',hide);

/* ---------- workspace grid ---------- */
const sw=el('nav',{id:'n-switch','aria-label':'Switch tool',hidden:''});
if(mobileLauncher)sw.classList.add('phone');
sw.innerHTML='<div class="switch-head"><strong>Workspaces</strong><button type="button" aria-label="Close workspaces">×</button></div>'+PAGES.map(p=>`<a href="${p.href}" ${p.id===here?'aria-current="page"':''} data-workspace="${p.id}" data-tip="${p.hint}">${icon(p.icon)}<span>${p.label}</span><small>${p.hint}</small></a>`).join('');
sw.querySelector('button').onclick=hide;
sw.addEventListener('click',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&e.target.closest('[aria-current=page]')){e.preventDefault();hide();}});
if(self!==top&&!mobileLauncher)sw.querySelector('a').target='_top';
function moveWorkspace(key){
  const links=[...sw.querySelectorAll('a')],i=links.indexOf(D.activeElement);
  const columns=getComputedStyle(sw).gridTemplateColumns.split(' ').length;
  const step={ArrowRight:1,ArrowLeft:-1,ArrowUp:-columns,ArrowDown:columns}[key];
  if(!step)return false;
  let next=i+step;
  if(i<0)next=0;
  else if(key==='ArrowUp'&&next<0)next=i+Math.floor((links.length-1-i)/columns)*columns;
  else if(key==='ArrowDown'&&next>=links.length)next=i%columns;
  links[(next+links.length)%links.length].focus();
  return true;
}
sw.addEventListener('keydown',e=>{if(moveWorkspace(e.key)){e.preventDefault();e.stopPropagation();}});
export function switcher(on=sw.hidden){if(!on)return hide();show(sw);(sw.querySelector('[aria-current]')||sw.querySelector('a')).focus();}

/* ---------- command palette ---------- */
const extra=[];
export function register(items){for(const it of [].concat(items))extra.push(it);}
const pal=el('div',{id:'n-cmdk',role:'dialog','aria-modal':'true','aria-label':'Command palette',hidden:''});
pal.innerHTML=`<div class="q">${icon('search')}<input type="text" placeholder="Go to a tool or run an action" aria-label="Search tools and actions" role="combobox" aria-expanded="true" aria-controls="n-cmdk-list" autocomplete="off" spellcheck="false"><kbd class="n-kbd">esc</kbd></div><ul id="n-cmdk-list" role="listbox"></ul><div class="foot"><span><kbd class="n-kbd">↑</kbd><kbd class="n-kbd">↓</kbd> move</span><span><kbd class="n-kbd">↵</kbd> run</span><span><kbd class="n-kbd">?</kbd> shortcuts</span></div>`;
const pin=pal.querySelector('input'),plist=pal.querySelector('ul');let rows=[],sel=0;
function harvest(){
  /* the page's own visible, labelled buttons become "On this page" actions */
  const out=[],seen=new Set();
  D.querySelectorAll('header button,header a[href],.header button,[role=toolbar] button,.desk-btn,#dialog-body button,.bar button,#top button,.top button').forEach(b=>{
    if(b.closest('#n-cmdk,#n-switch,.n-overlay,nav.nav')||b.disabled||b.matches('.wordmark,a.wordmark'))return;
    if(b.tagName==='A'&&PAGES.some(p=>b.getAttribute('href')===p.href))return;
    const lb=(b.getAttribute('aria-label')||b.dataset.tip||b.title||b.textContent||'').replace(/\s+/g,' ').trim();
    if(!lb||lb.length>40||seen.has(lb.toLowerCase()))return;seen.add(lb.toLowerCase());
    out.push({group:'On this page',label:lb,icon:'arrow',run:()=>b.click()});});
  return out.slice(0,40);
}
/* install prompt: the browser offers it once; keep it for the palette and the settings sheet */
let installEv=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;});
addEventListener('appinstalled',()=>{installEv=null;toast('n0ise installed',{kind:'ok'});});
export const canInstall=()=>!!installEv;
export async function install(){if(!installEv){toast('Use Share, then Add to Home Screen, or your browser menu to install',{kind:'warn'});return;}const e=installEv;installEv=null;e.prompt();try{await e.userChoice;}catch(x){}}
function allItems(){
  const go=PAGES.filter(p=>p.id!==here).map(p=>({group:'Go to',label:p.label,hint:p.hint,icon:p.icon,run:()=>{if(p.id==='room'&&self!==top)top.location.href=p.href;else location.href=p.href;}}));
  const app=[
    {group:'App',label:'Settings',icon:'settings',keys:',',run:()=>settings()},
    {group:'App',label:'Keyboard shortcuts',icon:'keyboard',keys:'?',run:()=>shortcuts()},
    {group:'App',label:'Controller map',icon:'pad',run:()=>padmap()},
    {group:'App',label:'Switch tool',icon:'launch',keys:'Ctrl .',run:()=>switcher(true)},
    {group:'App',label:window.n0iseSound&&window.n0iseSound.level!=='off'?'Mute sounds':'Turn sounds on',icon:'sound',run:()=>{const s=window.n0iseSound;if(!s)return;s.setLevel(s.level==='off'?1:0);D.getElementById('n0iseSound')&&D.getElementById('n0iseSound').dispatchEvent(new Event('n0:sync'));toast(s.level==='off'?'Sounds off':'Sounds on');}},
    ...(installEv?[{group:'App',label:'Install app',icon:'full',run:()=>install()}]:[]),
    {group:'App',label:'Full screen',icon:'full',run:()=>{D.fullscreenElement?D.exitFullscreen():R.requestFullscreen&&R.requestFullscreen().catch(()=>toast('Full screen is not available here',{kind:'warn'}));}}
  ];
  return [...extra.map(x=>({group:x.group||'This tool',icon:'spark',...x})),...harvest(),...go,...app];
}
function score(q,s){if(!q)return 1;s=s.toLowerCase();if(s.startsWith(q))return 3;if(s.includes(' '+q))return 2.5;if(s.includes(q))return 2;let i=0;for(const c of s)if(c===q[i])i++;return i===q.length?1:0;}
function renderPal(){
  const q=pin.value.trim().toLowerCase();
  rows=allItems().map(x=>({...x,sc:Math.max(score(q,x.label),score(q,(x.hint||'')+' '+(x.group||''))*.5)})).filter(x=>x.sc>0);
  if(q)rows.sort((a,b)=>b.sc-a.sc);
  sel=Math.min(sel,Math.max(0,rows.length-1));plist.textContent='';
  if(!rows.length){plist.innerHTML='<li class="none">Nothing matches. Try a tool name, like Lab.</li>';return;}
  let g='';rows.forEach((x,i)=>{if(!q&&x.group!==g){g=x.group;const h=el('li',{class:'h',role:'presentation'});h.textContent=g;plist.append(h);}
    const li=el('li',{class:'o',role:'option',id:'n-o'+i,'aria-selected':i===sel?'true':'false'},`<span class="ic">${icon(x.icon)}</span><b></b>${x.keys?`<small>${x.keys}</small>`:x.hint&&!q?'':''}`);
    li.querySelector('b').textContent=x.label;li.addEventListener('click',()=>runRow(i));li.addEventListener('pointermove',()=>{if(sel!==i){sel=i;mark();}});plist.append(li);});
  pin.setAttribute('aria-activedescendant','n-o'+sel);
}
function mark(){plist.querySelectorAll('li.o').forEach((li,i)=>li.setAttribute('aria-selected',i===sel?'true':'false'));const c=plist.querySelector('#n-o'+sel);c&&c.scrollIntoView({block:'nearest'});pin.setAttribute('aria-activedescendant','n-o'+sel);}
function runRow(i){const x=rows[i];if(!x)return;hide();snd('confirm');setTimeout(()=>x.run(),0);}
pin.addEventListener('input',()=>{sel=0;renderPal();});
pin.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();sel=Math.min(rows.length-1,sel+1);mark();snd('nav');}else if(e.key==='ArrowUp'){e.preventDefault();sel=Math.max(0,sel-1);mark();snd('nav');}
  else if(e.key==='Enter'){e.preventDefault();runRow(sel);}});
export function palette(on=pal.hidden){if(!on)return hide();show(pal);pin.value='';sel=0;renderPal();pin.focus();}

/* ---------- shortcuts overlay ---------- */
const PAGE_KEYS={
  effects:[['Hold original','H'],['Compare','C'],['Undo','Ctrl Z'],['Redo','Ctrl Shift Z'],['Find an effect','Ctrl K']],
  camera:[['Shutter','Space'],['Flip camera','F']],
  studio:[['Move','V'],['Text','T'],['Undo','Ctrl Z'],['Zoom to fit','Shift 1'],['Delete layer','Delete']],
  lab:[['Run sketch','Ctrl Enter'],['Pause','Space']],
  '3d':[['Grab','G'],['Rotate','R'],['Scale','S'],['Undo','Ctrl Z'],['Frame selection','F']],
  core:[['Move','W A S D'],['Jump','Space'],['Gizmo: move / rotate / scale','W E R'],['Play / stop','P'],['Restart','R']],
  nodes:[['Fit graph','F'],['Find node','Tab'],['Pan','Drag'],['Zoom','Wheel']],
  character:[['Randomise','R'],['Turntable','T']]
};
const ov=(id,title,ic)=>{const o=el('section',{id,class:'n-overlay',role:'dialog','aria-modal':'true','aria-label':title,hidden:''},`<header>${icon(ic)}<h2></h2><button class="n-icon-btn" type="button" aria-label="Close">${icon('close')}</button></header><div class="body"></div>`);o.querySelector('h2').textContent=title;o.querySelector('header button').onclick=hide;return o;};
const keysOv=ov('n-keys','Keyboard shortcuts','keyboard'),padOv=ov('n-padmap','Controller','pad'),setOv=ov('n-settings','Settings','settings');
/* a page-owned dialog in the shared style: panel(id,title,iconName) -> {el, body, open, close} */
export function panel(id,title,ic='spark'){const o=ov(id,title,ic);D.body.appendChild(o);return {el:o,body:o.querySelector('.body'),open:()=>show(o),close:()=>{if(openLayer===o)hide();}};}
const kb=s=>s.split(' ').map(k=>`<kbd class="n-kbd">${k}</kbd>`).join('');
export function shortcuts(){
  const g=[['Everywhere',[['Command palette','Ctrl K'],['Switch tool','Ctrl .'],['Settings','Ctrl ,'],['This list','?'],['Close / back','Esc']]]];
  if(PAGE_KEYS[here])g.push([PAGES.find(p=>p.id===here).label,PAGE_KEYS[here]]);
  keysOv.querySelector('.body').innerHTML='<div class="n-keys">'+g.map(([h,ks])=>`<section><h3>${h}</h3><dl>${ks.map(([a,k])=>`<dt>${kb(k)}</dt><dd>${a}</dd>`).join('')}</dl></section>`).join('')+'</div>';
  show(keysOv);keysOv.querySelector('header button').focus();
}
export function padmap(){
  const rows=[['A / ✕','Click, hold to drag'],['B / ○','Back, close'],['X / □','Undo'],['Y / △','Show or hide panel; hold for pie menu'],['Left stick','Move the cursor'],['Right stick','Scroll, orbit or look'],['D-pad','Step through controls'],['LB / RB','Previous / next tab'],['LT / RT','Zoom'],['View / Create','Command palette'],['Menu / Options','Controller help and settings']];
  padOv.querySelector('.body').innerHTML='<div class="n-pad">'+rows.map(([k,v])=>`<div><b>${k}</b><span>${v}</span></div>`).join('')+'</div>';
  show(padOv);padOv.querySelector('header button').focus();
}

/* ---------- settings ---------- */
export function settings(){
  const gp=(()=>{try{return JSON.parse(localStorage.getItem('n0.gpcfg')||'{}');}catch(e){return {};}})();
  const seg=(name,val,opts)=>`<div class="n-seg" role="radiogroup" data-k="${name}">${opts.map(([v,l])=>`<button type="button" role="radio" data-v="${v}" aria-checked="${v===val}">${l}</button>`).join('')}</div>`;
  const tg=(k,on,lab)=>`<label class="n-toggle"><input type="checkbox" data-g="${k}" ${on?'checked':''} aria-label="${lab}"></label>`;
  const lvl=window.n0iseSound?window.n0iseSound.level:'off';
  setOv.querySelector('.body').innerHTML=`<div class="n-set">
    <h3>Display</h3>
    <div class="r"><span>Quality<small>Render scale and post effects in 3D and Effects</small></span>${seg('quality',prefs.quality,[['low','Low'],['med','Med'],['high','High'],['ultra','Ultra']])}</div>
    <div class="r"><span>Glass<small>Lite drops the blur on slower devices</small></span>${seg('glass',prefs.glass,[['full','Full'],['lite','Lite']])}</div>
    <div class="r"><span>Motion<small>Reduce turns off springs and transitions</small></span>${seg('motion',prefs.motion,[['system','System'],['full','Full'],['reduce','Reduce']])}</div>
    <div class="r"><span>Tooltips<small>Labels when you hover a control</small></span>${seg('tips',String(prefs.tips),[['true','On'],['false','Off']])}</div>
    <h3>Sound</h3>
    <div class="r"><span>Interface sounds<small>Navigate, confirm, back and error cues</small></span>${seg('sound',lvl,[['off','Off'],['low','Low'],['medium','Medium']])}</div>
    <h3>Controller</h3>
    <div class="r"><span>Swap sticks<small>For left-handed play</small></span>${tg('swap',gp.swap,'Swap sticks')}</div>
    <div class="r"><span>Invert look<small>Up and down on the right stick</small></span>${tg('invY',gp.invY,'Invert look')}</div>
    <div class="r"><span>Vibration</span>${tg('rumble',gp.rumble!==false,'Vibration')}</div>
    <div class="r"><span>Button map</span><button class="n-btn" type="button" data-a="pad">${icon('pad')}Show</button></div>
    ${installEv?`<h3>App</h3>
    <div class="r"><span>Install n0ise<small>Opens full screen from your home screen and works offline</small></span><button class="n-btn" type="button" data-a="install">${icon('full')}Install</button></div>`:''}
    <h3>Data</h3>
    <div class="r"><span>Clear local data<small>Projects, looks and settings saved in this browser</small></span><button class="n-btn danger" type="button" data-a="clear">${icon('trash')}Clear</button></div>
  </div>`;
  const b=setOv.querySelector('.body');
  b.querySelectorAll('.n-seg').forEach(s=>s.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',x===t?'true':'false'));
    const k=s.dataset.k,v=t.dataset.v;
    if(k==='sound'){window.n0iseSound&&window.n0iseSound.setLevel(v);window.n0iseSound&&window.n0iseSound.play('toggle');}
    else{prefs[k]=k==='tips'?v==='true':v;savePrefs();if(k==='quality')toast('Quality: '+t.textContent+'. Some tools apply it on reload.');}}));
  b.querySelectorAll('[data-g]').forEach(i=>i.addEventListener('change',()=>{const c={...gp,[i.dataset.g]:i.checked};Object.assign(gp,c);try{localStorage.setItem('n0.gpcfg',JSON.stringify(c));}catch(e){}snd('toggle');}));
  b.querySelector('[data-a=pad]').onclick=()=>padmap();
  {const ib=b.querySelector('[data-a=install]');if(ib)ib.onclick=()=>{hide();install();};}
  b.querySelector('[data-a=clear]').onclick=async e=>{const btn=e.currentTarget;
    if(!btn.dataset.armed){btn.dataset.armed='1';btn.lastChild.textContent='Tap again to clear';setTimeout(()=>{if(btn.isConnected){delete btn.dataset.armed;btn.lastChild.textContent='Clear';}},3500);return;}
    try{localStorage.clear();sessionStorage.clear();if(indexedDB.databases){for(const d of await indexedDB.databases())d.name&&indexedDB.deleteDatabase(d.name);}if(window.caches)for(const k of await caches.keys())await caches.delete(k);}catch(err){}
    toast('Cleared. Reloading.',{kind:'ok'});setTimeout(()=>location.reload(),900);};
  show(setOv);setOv.querySelector('header button').focus();
}

/* ---------- loading veil: never a blank screen while a page boots ---------- */
export const veil={el:null,
  show(label='Loading'){if(this.el){this.label(label);return this;}const v=el('div',{id:'n-veil',role:'progressbar','aria-label':label},`<div class="n-veil-card"><div class="n-veil-mark">n0ise</div><div class="n-progress" data-indet><i></i></div><div class="n-veil-label"></div></div>`);
    v.querySelector('.n-veil-label').textContent=label;(D.body||R).append(v);this.el=v;return this;},
  label(t){if(this.el)this.el.querySelector('.n-veil-label').textContent=t;return this;},
  progress(p){if(!this.el)return this;const b=this.el.querySelector('.n-progress');b.removeAttribute('data-indet');b.style.setProperty('--p',Math.round(p*100)+'%');return this;},
  done(){const v=this.el;if(!v)return;this.el=null;v.dataset.done='';setTimeout(()=>v.remove(),600);}
};

/* ---------- empty state helper ---------- */
export function empty({icon:ic='spark',title,text,action}){const e=el('div',{class:'n-empty'},`<div class="n-empty-art">${icon(ic)}</div><h3></h3><p></p>`);
  e.querySelector('h3').textContent=title;e.querySelector('p').textContent=text||'';
  if(action){const b=el('button',{class:'n-btn primary',type:'button'});b.textContent=action.label;b.onclick=action.run;e.append(b);}return e;}
export function stagger(root){[...root.children].forEach((c,i)=>c.style.setProperty('--i',Math.min(i,16)));root.classList.add('n-stagger');}

/* ---------- keys and controller ---------- */
D.addEventListener('keydown',e=>{
  const mod=e.metaKey||e.ctrlKey;
  if(e.key==='Escape'&&openLayer){e.preventDefault();e.stopPropagation();hide();return;}
  if(mod&&!e.shiftKey&&!e.altKey&&(e.key==='k'||e.key==='K')){
    if(here==='effects'&&!openLayer&&D.getElementById('find'))return; /* Effects keeps its effect finder on Ctrl K; it lists the palette too */
    e.preventDefault();e.stopPropagation();palette();return;}
  if(mod&&e.key==='.'){e.preventDefault();switcher();return;}
  if(mod&&e.key===','){e.preventDefault();settings();return;}
  if(e.key==='?'&&!typing(e.target)&&!mod){if(here==='studio'&&!openLayer&&D.getElementById('modal'))return; /* Studio opens its own, fuller shortcut list */
    e.preventDefault();openLayer===keysOv?hide():shortcuts();}
},true);
/* trap Tab inside an open layer */
D.addEventListener('keydown',e=>{if(e.key!=='Tab'||!openLayer)return;const f=[...openLayer.querySelectorAll('button,a[href],input,select,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent);if(!f.length)return;
  const a=f[0],z=f[f.length-1];if(e.shiftKey&&D.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&D.activeElement===z){e.preventDefault();a.focus();}});
/* controller: View / Create (button 8) opens the palette; B closes any open layer; d-pad moves through the switcher */
let padPrev={};
function padPoll(){const p=navigator.getGamepads?[...navigator.getGamepads()].find(Boolean):null;if(!p){padPrev={};return;}
  const b=i=>!!(p.buttons[i]&&p.buttons[i].pressed),now={sel:b(8),b:b(1),l:b(14),r:b(15),u:b(12),d:b(13),a:b(0)},edge=k=>now[k]&&!padPrev[k];
  if(edge('sel'))palette();
  else if(openLayer){
    if(edge('b'))hide();
    else if(openLayer===pal&&(edge('d')||edge('u'))){sel=Math.max(0,Math.min(rows.length-1,sel+(now.d?1:-1)));mark();}
    else if(openLayer===pal&&edge('a'))runRow(sel);
    else if(openLayer===sw&&(edge('l')||edge('r')||edge('u')||edge('d'))){
      moveWorkspace(edge('l')?'ArrowLeft':edge('r')?'ArrowRight':edge('u')?'ArrowUp':'ArrowDown');snd('nav');
    }
    else if(openLayer===sw&&edge('a')&&D.activeElement&&sw.contains(D.activeElement))D.activeElement.click();
  }
  padPrev=now;requestAnimationFrame(padPoll);}
addEventListener('gamepadconnected',()=>requestAnimationFrame(padPoll));
if(navigator.getGamepads&&[...navigator.getGamepads()].some(Boolean))requestAnimationFrame(padPoll);

/* ---------- launcher: pages without a tool switcher of their own get one button ---------- */
function launcher(){
  const nav=D.querySelector('.header nav.nav');
  if(nav){
    const trigger=el('button',{type:'button',class:'workspace-picker','aria-label':'Switch workspace','aria-controls':'n-switch'},icon('hub')+'<span></span>');
    const sync=()=>{trigger.lastChild.textContent=here==='camera'?'Camera':nav.querySelector('[aria-current=page]')?.textContent||'Apps'};
    new MutationObserver(sync).observe(nav,{attributes:true,subtree:true,attributeFilter:['aria-current']});
    sync();trigger.onclick=()=>switcher(true);nav.append(trigger);
  }
  if(D.querySelector('nav.nav,[data-no-launch]')||here==='room'||here==='hub')return;
  const host=D.querySelector('[data-n-launch]')||
    (here==='character'?D.querySelector('#top'):null);
  const b=el('button',{type:'button',id:host?'n-launch-in':'n-launch','aria-label':'Switch tool','aria-keyshortcuts':'Control+. Meta+.','data-tip':'Switch tool',class:host?'n-icon-btn':''},icon('launch'));
  b.addEventListener('click',()=>switcher(true));
  if(host)host.append(b);else D.body.append(b);
  if(here==='studio'){
    const dock=D.querySelector('.mobilebar'),header=D.querySelector('.topright');
    if(dock&&header){
      const phone=matchMedia('(max-width:680px)');
      const place=()=> (phone.matches?dock:header).append(b);
      place();phone.addEventListener('change',place);
    }
  }
}

function mount(){D.body.append(ring,tip,scrim,sw,pal,keysOv,padOv,setOv);import('./board-entry.js').then(m=>m.boardEntry({here,el,icon})).catch(()=>{});launcher();fillAll();
  /* a page that ships a static #n-veil (painted before any script runs) has it lifted once the page has loaded and drawn a frame */
  const sv=D.getElementById('n-veil');
  if(sv){veil.el=sv;const lift=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{if(!R.dataset.veilHeld)veil.done();},120)));
    if(D.readyState==='complete')lift();else addEventListener('load',lift,{once:true});setTimeout(()=>{if(!R.dataset.veilHeld)veil.done();},12000);}}
if(D.body)mount();else addEventListener('DOMContentLoaded',mount,{once:true});

window.n0ui={setPref:(k,v)=>{prefs[k]=v;savePrefs();},panel,install,canInstall,toast,icon,ICONS,PAGES,here,register,palette,switcher,shortcuts,padmap,settings,veil,empty,stagger,prefs};
