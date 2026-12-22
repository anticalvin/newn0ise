/* Sigil studio: the drawing page of 3D. Same brush engine as the Sigil tab, with its own full-screen layout built for thumbs:
   a tool dock along the bottom, one panel at a time above it, a size strip on the edge. One finger draws, two fingers move the view.
   Also holds the material creator and "my materials". */
import {cleanMP} from './sigil.js';
import {PEN} from './pen.js';
import {photoStudio} from './matstudio.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const PALETTE=['#ffffff','#dfe6ee','#8a8f98','#1a1a1c','#000000','#f5f5f7','#ff3b58','#f0a030','#ffd84a','#4fe39a','#2fb6a7','#3fa7ff','#5a55ff','#b06bff','#ff7ac8','#e8dcc2'];
/* materials by what they are like, not by when they were added */
const FAMILY=[['Metal',['chrome','mercury','silver','gold','rosegold','copper','bronze','titanium']],['Glass',['glass','ice','amber','ruby','jade','wax']],['Gloss',['pearl','porcelain','obsidian','carbon','ink','opal','oilslick','holo']],['Soft',['clay','paper','chalk','rubber','velvet']],['Glow',['light','tube','plasma','ember']]];
const BRUSHES=[['Ink pen',{size:6,smooth:.6,taper:.8,style:'round',jit:0,wob:0,wn:0,press:'auto'}],['Tube',{size:20,smooth:.5,taper:.15,style:'round',jit:0,wob:0,wn:0,press:'even'}],['Ribbon',{size:34,smooth:.55,taper:.5,style:'flat',jit:0,wob:0,wn:0,press:'auto'}],['Marker',{size:16,smooth:.3,taper:.2,style:'round',jit:0,wob:0,wn:0,press:'even'}],['Sketch',{size:5,smooth:.1,taper:.7,style:'round',jit:.5,wob:.3,wn:.3,press:'auto'}],['Hair',{size:3,smooth:.8,taper:1,style:'round',jit:.15,wob:.2,wn:0,press:'auto'}],['Chalk',{size:26,smooth:.3,taper:.1,style:'round',jit:.2,wob:0,wn:.9,press:'even'}],['Brush',{size:28,smooth:.65,taper:1,style:'round',jit:0,wob:0,wn:.1,press:'auto'}]];
const SYMS=[['Off',{mirror:false,mirY:false,mirZ:false,rad:1}],['Mirror',{mirror:true,mirY:false,mirZ:false,rad:1}],['Four-way',{mirror:true,mirY:false,mirZ:true,rad:1}],['Cube',{mirror:true,mirY:true,mirZ:true,rad:1}],['Snowflake',{mirror:true,mirY:false,mirZ:false,rad:6,rax:0}],['Mandala',{mirror:true,mirY:false,mirZ:false,rad:12,rax:0}],['Orbit ring',{mirror:false,mirY:false,mirZ:false,rad:8,rax:1}]];
const UNDO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 010 11h-3"/></svg>',REDO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5l4 4-4 4M20 9H10a5.5 5.5 0 000 11h3"/></svg>',SYM='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18" stroke-dasharray="2 3"/><path d="M9 6L4 17h5zM15 6l5 11h-5z"/></svg>';
const LSK='n0ise.sigil.umats',LSR='n0ise.sigil.recent';
const lsGet=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}};
const hexRGB=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255];};
const rgbHex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>rgbHex(hexRGB(a).map((v,i)=>v+(hexRGB(b)[i]-v)*t));

/* a round preview of a material, drawn with CSS only (no second WebGL context) */
export function previewCSS(col,p){
  const m=p.metalness||0,r=p.roughness!=null?p.roughness:.5,gl=p.emissive?(p.emissive==='self'?col:p.emissive):null;
  const hl=Math.max(.06,(1-r)*.95),sz=14+r*46;
  let base;
  if(m>.5)base=`linear-gradient(160deg,${mix(col,'#ffffff',.65)} 0%,${col} 34%,${mix(col,'#000000',.72)} 58%,${mix(col,'#ffffff',.35)} 100%)`;
  else base=`radial-gradient(circle at 36% 30%,${mix(col,'#ffffff',.28)} 0%,${col} 52%,${mix(col,'#000000',.62)} 100%)`;
  let bg=`radial-gradient(circle at 32% 26%,rgba(255,255,255,${hl}) 0,rgba(255,255,255,0) ${sz}%),${base}`;
  const o=Math.min(p.opacity!=null?p.opacity:1,p.transmission?1-p.transmission*.45:1);
  return {background:bg,opacity:String(Math.max(.4,o)),boxShadow:gl?`0 0 ${10+(p.ei||1)*6}px ${mix(gl,'#000000',.15)}aa, inset 0 0 0 1px rgba(255,255,255,.14)`:'inset 0 0 0 1px rgba(255,255,255,.14)'};
}

export function createSigilStudio(c){
  const {THREE,SG,S,el,btn,sliderRow,chipRow,toast,canvas,controls,stage,setTab,exitStudio,savePic,lookOpen,bump,matOpen}=c;
  const B=SG.B,MATS=SG.MATS;
  let root=null,panel=null,openP='',dock=null,undoB=null,redoB=null,sizeEl=null,sizeFill=null,bubble=null,matDot=null,symB=null,empty=null,spin=false,isOn=false;
  const hap=n=>{try{navigator.vibrate&&navigator.vibrate(n||8);}catch(e){}};
  const mk=(t,cls,txt)=>{const e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;};
  let making=false,umats=lsGet(LSK,[]);let recent=lsGet(LSR,[]);
  const saveU=()=>{if(!lsSet(LSK,umats))toast('Couldn’t save your materials in this browser. They stay until you leave the page.',4000);};
  const props=()=>B.mat==='custom'&&B.mp?B.mp:MATS[B.mat][2];
  function useCustom(p,col,name){B.mat='custom';B.mp=cleanMP(p)||{metalness:.5,roughness:.4};if(col)B.col=col;B.mpName=name||'';paintAll();}
  function pushRecent(col){recent=[col,...recent.filter(x=>x!==col)].slice(0,8);lsSet(LSR,recent);}

  /* ---------- build ---------- */
  function build(){
    root=mk('div');root.id='sgs';root.setAttribute('role','region');root.setAttribute('aria-label','Sigil studio');
    /* top bar */
    const top=mk('div','sg-top glass');
    const back=mk('button','sg-b','Done');back.setAttribute('aria-label','Leave the Sigil studio and go back to the scene editor');back.addEventListener('click',()=>{hap();exitStudio();});
    const brand=mk('div','sg-brand');brand.textContent='Sigil';
    undoB=mk('button','sg-i');undoB.innerHTML=UNDO;undoB.setAttribute('aria-label','Undo');undoB.addEventListener('click',()=>{hap();SG.undo();});
    redoB=mk('button','sg-i');redoB.innerHTML=REDO;redoB.setAttribute('aria-label','Redo');redoB.addEventListener('click',()=>{hap();SG.redo();});
    symB=mk('button','sg-i sg-sym');symB.type='button';symB.innerHTML=SYM+'<span></span>';symB.setAttribute('aria-label','Symmetry');symB.addEventListener('click',()=>{hap();togglePanel('sym');});
    top.append(back,brand,mk('span','sg-grow'),symB,undoB,redoB);
    /* size strip */
    sizeEl=mk('div','sg-size');sizeEl.setAttribute('role','slider');sizeEl.tabIndex=0;sizeEl.setAttribute('aria-label','Brush size');sizeEl.setAttribute('aria-valuemin','2');sizeEl.setAttribute('aria-valuemax','80');
    sizeFill=mk('i');bubble=mk('span','sg-bub');sizeEl.append(sizeFill);
    const setSize=y=>{const r=sizeEl.getBoundingClientRect(),t=1-Math.max(0,Math.min(1,(y-r.top)/r.height));B.size=Math.round(2+t*78);paintSize();};
    sizeEl.addEventListener('pointerdown',e=>{e.stopPropagation();sizeEl.setPointerCapture(e.pointerId);sizeEl.classList.add('on');setSize(e.clientY);});
    sizeEl.addEventListener('pointermove',e=>{if(sizeEl.hasPointerCapture(e.pointerId))setSize(e.clientY);});
    const endS=e=>{sizeEl.classList.remove('on');};sizeEl.addEventListener('pointerup',endS);sizeEl.addEventListener('pointercancel',endS);
    sizeEl.addEventListener('keydown',e=>{if(e.key==='ArrowUp'||e.key==='ArrowRight'){B.size=Math.min(80,B.size+2);paintSize();e.preventDefault();}if(e.key==='ArrowDown'||e.key==='ArrowLeft'){B.size=Math.max(2,B.size-2);paintSize();e.preventDefault();}});
    const sizeWrap=mk('div','sg-sizewrap');sizeWrap.append(sizeEl,bubble);
    /* dock */
    dock=mk('div','sg-dock glass');dock.setAttribute('role','toolbar');dock.setAttribute('aria-label','Sigil tools');
    const tool=(id,label,ico,fn,pressedFn)=>{const b=mk('button','sg-t');b.type='button';b.dataset.id=id;b.setAttribute('aria-label',label);b.innerHTML=`<span class="ic">${ico}</span><span class="lb">${label}</span>`;b.addEventListener('click',()=>{hap();fn();});if(pressedFn)b._p=pressedFn;return b;};
    const modeT=(id,label,ico)=>tool(id,label,ico,()=>{/* tapping the tool you already hold opens its options, like the rest of n0ise */if(id==='draw'&&B.mode==='draw'&&!openP){togglePanel('brush');return;}SG.setMode(id);closePanel();paintAll();},()=>B.mode===id);
    matDot=mk('i','sg-dot');
    const matB=tool('mat','Material','',()=>togglePanel('mat'),()=>openP==='mat');matB.querySelector('.ic').appendChild(matDot);
    dock.append(
      modeT('draw','Draw','<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/></svg>'),
      modeT('erase','Erase','<svg viewBox="0 0 24 24"><path d="M7 17l-3-3 9-9 6 6-6 6z"/><path d="M10 17h9"/></svg>'),
      modeT('orbit','View','<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/></svg>'),
      matB,
      tool('brush','Brush','<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/></svg>',()=>togglePanel('brush'),()=>openP==='brush'),
      tool('layers','Layers','<svg viewBox="0 0 24 24"><path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/></svg>',()=>togglePanel('layers'),()=>openP==='layers'),
      tool('more','More','<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',()=>togglePanel('more'),()=>openP==='more'));
    panel=mk('div','sg-panel glass');panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Sigil panel');
    sheetDrag(panel);
    empty=mk('div','sg-empty');empty.innerHTML='<svg viewBox="0 0 240 110" aria-hidden="true"><path pathLength="1" d="M14 78C40 10 78 12 82 52s-34 46-26 12S118 8 136 46s-30 52-24 20 58-60 78-26 20 40 36 24"/></svg><b>Draw in space</b><span>'+(matchMedia('(pointer:coarse)').matches?'One finger draws. Two fingers move the view.':'Drag to draw. Hold Space and drag to move the view.')+'</span>';
    root.append(empty,top,sizeWrap,panel,dock);stage.appendChild(root);
    SG.sLayers=mk('div');
    SG.hooks.push(paintAll);
  }

  /* ---------- state painting ---------- */
  function paintSize(){
    const t=(B.size-2)/78;sizeFill.style.height=(t*100)+'%';sizeEl.setAttribute('aria-valuenow',B.size);
    const d=Math.max(4,Math.min(64,B.size*.8));bubble.style.cssText=`width:${d}px;height:${d}px;background:${B.col}`;bubble.textContent='';
  }
  function paintAll(){
    if(!root)return;
    const o=SG.target();
    undoB.disabled=!o||!o.meta.sigil.undo.length;redoB.disabled=!o||!o.meta.sigil.redo.length;
    dock.querySelectorAll('.sg-t').forEach(b=>b.setAttribute('aria-pressed',!!(b._p&&b._p())));
    empty.hidden=!!(o&&o.meta.sigil.strokes.length)||!!openP;
    {const on=symName();symB.querySelector('span').textContent=on==='Off'?'':on;symB.classList.toggle('on',on!=='Off');symB.setAttribute('aria-pressed',openP==='sym');}
    const pv=previewCSS(B.col,props());Object.assign(matDot.style,pv);matDot.style.background=pv.background;
    paintSize();
  }
  function closePanel(){openP='';making=false;panel.hidden=true;root.classList.remove('pan');killPreview();paintAll();}
  function togglePanel(id){if(openP===id){closePanel();return;}killPreview();openP=id;panel.hidden=false;root.classList.add('pan');panel.innerHTML='';fill(id);panel.scrollTop=0;paintAll();}
  const head=(t)=>{const h=mk('div','sg-ph');h.appendChild(mk('b','',t));const x=mk('button','sg-x','×');x.type='button';x.setAttribute('aria-label','Close panel');x.addEventListener('click',()=>{hap();closePanel();});h.appendChild(x);panel.appendChild(h);};
  const note=(t)=>mk('div','sg-note',t);
  const group=(t)=>{const g=mk('div','sg-g');if(t)g.appendChild(mk('div','sg-gt',t));panel.appendChild(g);return g;};

  /* folded away until wanted: the panel opens with the few things people reach for */
  const openD=new Set();
  const more=(t,parent)=>{const d=mk('details','sg-d'),b=mk('div','sg-g');d.append(mk('summary','',t),b);d.open=openD.has(t);d.addEventListener('toggle',()=>d.open?openD.add(t):openD.delete(t));(parent||panel).appendChild(d);return b;};
  const symNow=v=>['mirror','mirY','mirZ'].every(k=>!!B[k]===v[k])&&B.rad===v.rad&&(v.rad<2||(B.rax||0)===(v.rax||0));
  const symName=()=>{const h=SYMS.find(x=>symNow(x[1]));return h?h[0]:'Custom';};
  /* pull a panel down from anywhere once it is scrolled to the top; let go past the halfway feel and it leaves */
  function sheetDrag(p){
    let y0=0,x0=0,on=0,dy=0,t0=0;
    p.addEventListener('touchstart',e=>{on=e.touches.length===1&&!e.target.closest('input,canvas.sg-pvc,.sg-scroll')?1:0;y0=e.touches[0].clientY;x0=e.touches[0].clientX;dy=0;t0=performance.now();},{passive:true});
    p.addEventListener('touchmove',e=>{if(!on)return;const y=e.touches[0].clientY-y0,x=e.touches[0].clientX-x0;
      if(on===1){if(Math.hypot(x,y)<8)return;if(y<=0||Math.abs(x)>y||p.scrollTop>0){on=0;return;}on=2;p.style.transition='none';}
      if(e.cancelable)e.preventDefault();dy=Math.max(0,y);p.style.transform='translateY('+dy+'px)';p.style.opacity=String(1-Math.min(.5,dy/420));},{passive:false});
    const end=()=>{if(on!==2){on=0;return;}on=0;const go=dy>90||dy/(performance.now()-t0)>.55;p.style.transition='transform .34s cubic-bezier(.2,.9,.25,1.12),opacity .2s';
      if(go){hap();closePanel();p.style.transition=p.style.transform=p.style.opacity='';}else{p.style.transform='';p.style.opacity='';}};
    p.addEventListener('touchend',end);p.addEventListener('touchcancel',end);
  }

  /* ---------- pictures of things: materials on a real stroke, brushes and symmetry as marks ---------- */
  const SW=new Map();let swJob=null;
  function materialPicture(list){ // [[key,stroke,canvas]]
    list=list.filter(([k,,cv])=>{const h=SW.get(k);if(h)cv.getContext('2d').drawImage(h,0,0);return !h;});
    if(swJob)swJob.stop=true;if(!list.length)return;const job=swJob={stop:false},px=168;
    let rn;try{rn=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){return;}
    rn.setSize(px,px,false);rn.toneMapping=THREE.ACESFilmicToneMapping;
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,20),pm=new THREE.PMREMGenerator(rn);cam.position.set(0,0,4.1);
    sc.environment=pm.fromScene(photoStudio(THREE),.02).texture;pm.dispose();
    const n=44,pts=[],w=[];for(let i=0;i<n;i++){const t=i/(n-1)*Math.PI*2.9-.5;pts.push(Math.cos(t)*(.66-.05*i/n),Math.sin(t)*.6,(i/n-.5)*.9);w.push(1);}
    const geo=SG.tubeGeometry({id:'s',m:'chrome',c:'#fff',st:'round',sm:0,tp:.35,mir:0,rad:1,ly:'L1',r:.235,nrm:[0,0,1],pts,w},1);
    const me=new THREE.Mesh(geo,new THREE.MeshBasicMaterial());me.rotation.set(.12,-.3,-.2);sc.add(me);
    const end=()=>{geo.dispose();me.material.dispose();sc.environment.dispose();rn.dispose();try{rn.forceContextLoss();}catch(e){}if(swJob===job)swJob=null;};
    const step=()=>{if(job.stop||!list.length)return end();const t0=performance.now();
      while(list.length&&performance.now()-t0<10){const [k,st,cv]=list.shift();try{const m=SG.makeMat(st);me.material.dispose();me.material=m;rn.render(sc,cam);const c2=document.createElement('canvas');c2.width=c2.height=px;c2.getContext('2d').drawImage(rn.domElement,0,0);SW.set(k,c2);cv.getContext('2d').drawImage(c2,0,0);}catch(e){console.warn('swatch',k,e);}}
      setTimeout(step,0);};
    setTimeout(step,40);
  }
  const pic=(w=168,h=168)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.setAttribute('aria-hidden','true');return cv;};
  function brushPicture(v){
    const cv=pic(220,96),g=cv.getContext('2d'),n=90;let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647-.5;};
    const at=t=>[18+t*184,48+Math.sin(t*Math.PI*2)*22];g.fillStyle=g.strokeStyle='#f5f5f7';g.lineCap='round';const R=Math.max(1.6,Math.min(15,v.size*.44));let last=null;
    for(let i=0;i<=n;i++){const t=i/n,e=Math.min(1,Math.min(t,1-t)*(2.2+(1-v.taper)*10)),k=(1-v.taper)+v.taper*e;let [x,y]=at(t);x+=rnd()*v.jit*5;y+=rnd()*v.jit*5+Math.sin(t*50)*v.wob*4;const rr=Math.max(.7,R*k*(1+rnd()*v.wn*.7));
      if(last){if(v.style==='flat'){g.beginPath();g.moveTo(last[0]-3,last[1]-last[2]);g.lineTo(x-3,y-rr);g.lineTo(x+3,y+rr);g.lineTo(last[0]+3,last[1]+last[2]);g.fill();}else{g.lineWidth=rr*2;g.beginPath();g.moveTo(last[0],last[1]);g.lineTo(x,y);g.stroke();}}last=[x,y,rr];}
    return cv;
  }
  function symPicture(v){
    const cv=pic(120,120),g=cv.getContext('2d');g.strokeStyle='#f5f5f7';g.lineWidth=v.rad>8?3.5:5;g.lineCap='round';
    const mark=()=>{g.beginPath();g.moveTo(7,-14);g.bezierCurveTo(26,-18,26,-44,7,-46);g.stroke();};
    const flat=v.rax===1;for(let i=0;i<v.rad;i++){g.save();g.translate(60,60);if(flat)g.scale(1,.55);g.rotate(i*Math.PI*2/v.rad);if(v.rad===1&&!v.mirZ&&!v.mirY)g.translate(v.mirror?0:-16,30);
      mark();if(v.mirror){g.scale(-1,1);mark();g.scale(-1,1);}if(v.mirZ||v.mirY){g.scale(1,-1);mark();g.scale(-1,1);mark();}if(v.mirY){g.lineWidth=2.5;g.globalAlpha=.5;g.strokeRect(-46,-46,92,92);}g.restore();}
    return cv;
  }
  const tile=(name,cv,on,fn)=>{const b=mk('button','sg-tile');b.type='button';b.setAttribute('aria-pressed',on);b.append(cv,mk('span','',name));b.addEventListener('click',()=>{hap(6);fn();});return b;};

  function fill(id){({mat:matPanel,brush:brushPanel,sym:symPanel,layers:layersPanel,more:morePanel})[id]();}

  /* ---------- material panel ---------- */
  let fam='All';
  function matPanel(){
    head('Material');const pics=[];
    const sw=mk('div','sg-sw sg-scroll');
    const lab=mk('label','sg-swb sg-pick');lab.title='Any colour';const ci=mk('input');ci.type='color';ci.value=B.col;ci.setAttribute('aria-label','Pick any colour');ci.addEventListener('input',()=>{B.col=ci.value;paintAll();});ci.addEventListener('change',()=>{pushRecent(ci.value);});lab.append(ci);sw.appendChild(lab);
    [...recent.filter(x=>!PALETTE.includes(x)).slice(0,4),...PALETTE].forEach(col=>{const b=mk('button','sg-swb');b.type='button';b.style.background=col;b.setAttribute('aria-label','Colour '+col);b.setAttribute('aria-pressed',B.col.toLowerCase()===col.toLowerCase());b.addEventListener('click',()=>{B.col=col;pushRecent(col);hap(6);matPanelRefresh();});sw.appendChild(b);});
    panel.appendChild(sw);
    const cats=mk('div','sg-cats sg-scroll'),grid=mk('div','sg-lib');cats.setAttribute('role','group');cats.setAttribute('aria-label','Kinds of material');
    const names=['All',...FAMILY.map(f=>f[0]),...(umats.length?['Mine']:[])];if(!names.includes(fam))fam='All';
    const show=()=>{cats.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===fam));grid.querySelectorAll('[data-f]').forEach(b=>b.hidden=fam!=='All'&&b.dataset.f!==fam);};
    names.forEach(n=>{const b=mk('button','',n);b.type='button';b.addEventListener('click',()=>{fam=n;hap(6);show();});cats.appendChild(b);});
    umats.forEach((u,ix)=>{const cv=pic(),w=mk('div','sg-mw');w.dataset.f='Mine';w.append(tile(u.name,cv,B.mat==='custom'&&B.mpName===u.name,()=>{useCustom(u.p,u.c,u.name);matPanelRefresh();}));
      const d=mk('button','sg-md');d.type='button';d.innerHTML='<i>×</i>';d.setAttribute('aria-label','Delete '+u.name);d.addEventListener('click',()=>{umats.splice(ix,1);saveU();matPanelRefresh();toast('Deleted “'+u.name+'”');});w.appendChild(d);grid.appendChild(w);pics.push(['u'+u.id+u.c,{m:'custom',mp:u.p,c:u.c},cv]);});
    FAMILY.forEach(([f,ks])=>ks.forEach(k=>{const cv=pic(),b=tile(MATS[k][0],cv,B.mat===k,()=>{B.mat=k;B.mp=null;B.col=MATS[k][1];matPanelRefresh();});b.dataset.f=f;grid.appendChild(b);pics.push([k,{m:k,c:MATS[k][1]},cv]);}));
    panel.append(cats,grid);show();materialPicture(pics);
    const ar=mk('div','sg-row');
    const cb=mk('button','sg-wide pri',B.mat==='custom'?'Edit this material':'Make your own');cb.type='button';
    const gk=mk('div');cb.addEventListener('click',()=>{hap();if(B.mat!=='custom'){B.mp={...MATS[B.mat][2]};B.mat='custom';B.mpName='';}const first=!making;making=true;creator(gk);cb.remove();paintAll();if(first)requestAnimationFrame(()=>gk.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}));});
    ar.appendChild(cb);panel.append(ar,gk);if(making&&B.mat==='custom')cb.click();
    const ga=group('Already drawn'),rr=mk('div','sg-row');
    const a1=mk('button','sg-wide','Recolour last stroke');a1.type='button';const a2=mk('button','sg-wide','Recolour whole drawing');a2.type='button';
    a1.addEventListener('click',()=>{const o=SG.target();if(!o||!o.meta.sigil.strokes.length){toast('Nothing drawn yet.');return;}const st=o.meta.sigil,a=st.strokes.slice(),l=a[a.length-1];a[a.length-1]={...l,...SG.matOf()};if(a[a.length-1].mp===undefined)delete a[a.length-1].mp;SG.commit(o,a);hap();});
    a2.addEventListener('click',()=>{const o=SG.target();if(!o||!o.meta.sigil.strokes.length){toast('Nothing drawn yet.');return;}SG.commit(o,o.meta.sigil.strokes.map(x=>{const y={...x,...SG.matOf()};if(y.mp===undefined)delete y.mp;return y;}));hap();});
    rr.append(a1,a2);ga.appendChild(rr);
  }
  function matPanelRefresh(){const y=panel.scrollTop;killPreview();panel.innerHTML='';matPanel();panel.scrollTop=y;paintAll();}

  /* a real 3D preview: its own small renderer, lit by the same kind of room the scene uses, so what you tune is what you draw */
  let PV=null;
  function makePreview(host){
    const cv=document.createElement('canvas');cv.className='sg-pvc';cv.setAttribute('role','img');cv.setAttribute('aria-label','Live material preview. Drag to turn it.');
    const dpr=Math.min(2,devicePixelRatio||1),Wd=host.clientWidth||300,Hd=150;
    let r;try{r=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});}catch(e){cv.replaceWith(mk('div','sg-note','Preview needs WebGL. The sliders still work.'));return null;}
    r.setPixelRatio(dpr);r.setSize(Wd,Hd,false);cv.style.width='100%';cv.style.height=Hd+'px';
    const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,Wd/Hd,.05,50);cam.position.set(0,.05,3.1);
    const pm=new THREE.PMREMGenerator(r);const env=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environment=env;pm.dispose();
    const grp=new THREE.Group();sc.add(grp);
    const P={shape:'tube',bg:'dark',mat:null,geo:null,rot:0.4,tilt:.35,drag:false,raf:0,alive:true,spin:true};
    const strokeFor=()=>({m:'custom',mp:B.mp,c:B.col});
    const build=()=>{
      grp.clear();if(P.geo){P.geo.dispose();}if(P.mat){P.mat.dispose();}
      P.mat=SG.makeMat(strokeFor());
      if(P.shape==='sphere'){P.geo=new THREE.SphereGeometry(.95,64,40);}
      else{ // a real Sigil stroke, so pattern scale and relief match what you will draw
        const n=28,pts=[],w=[];for(let i=0;i<n;i++){const t=i/(n-1)*Math.PI*2*1.1;pts.push({x:Math.cos(t)*.42,y:(t/6.9-.5)*.8,z:Math.sin(t)*.42});w.push(1);}
        const st={id:'p',m:'custom',mp:B.mp,c:B.col,st:'round',sm:0,tp:.3,mir:0,rad:1,ly:'L1',r:.07,nrm:[0,0,1],pts:pts.flatMap(q=>[q.x,q.y,q.z]),w};
        P.geo=SG.tubeGeometry(st,1);
      }
      const m=new THREE.Mesh(P.geo,P.mat);if(P.shape==='tube'){m.scale.setScalar(1.35);m.position.y=0;}grp.add(m);
      cv.style.background=P.bg==='dark'?'#101114':P.bg==='light'?'#e8e9ed':'repeating-conic-gradient(#2a2a2e 0 25%,#1b1b1e 0 50%) 0 0/14px 14px';
    };
    const frame=()=>{if(!P.alive)return;P.raf=requestAnimationFrame(frame);if(!cv.isConnected){return;}if(P.spin&&!P.drag)P.rot+=.008;grp.rotation.set(P.tilt,P.rot,0);r.render(sc,cam);};
    let lx=0,ly=0;cv.style.touchAction='none';
    cv.addEventListener('pointerdown',e=>{P.drag=true;lx=e.clientX;ly=e.clientY;cv.setPointerCapture(e.pointerId);});
    cv.addEventListener('pointermove',e=>{if(!P.drag)return;P.rot+=(e.clientX-lx)*.012;P.tilt=Math.max(-1.2,Math.min(1.2,P.tilt+(e.clientY-ly)*.01));lx=e.clientX;ly=e.clientY;});
    const up=()=>{P.drag=false;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    host.appendChild(cv);build();frame();
    P.dbg={sc,cam,r,grp};P.update=build;P.setShape=v=>{P.shape=v;build();};P.setBg=v=>{P.bg=v;build();};
    P.dispose=()=>{P.alive=false;cancelAnimationFrame(P.raf);try{P.geo&&P.geo.dispose();P.mat&&P.mat.dispose();env.dispose();r.dispose();r.forceContextLoss();}catch(e){}};
    return P;
  }
  function killPreview(){if(PV){PV.dispose();PV=null;}}

  function creator(host){
    const box=mk('div','sg-cr');host.appendChild(box);
    const pvHost=mk('div','sg-pv');box.appendChild(pvHost);
    const nameI=mk('input','sg-name');nameI.type='text';nameI.placeholder='Name this material';nameI.maxLength=24;nameI.value=B.mpName||'';nameI.setAttribute('aria-label','Material name');box.appendChild(nameI);
    requestAnimationFrame(()=>{killPreview();try{PV=makePreview(pvHost);window.__sgpv=PV;}catch(e){console.warn('preview',e);window.__sgerr=String(e&&e.stack||e);pvHost.replaceChildren(note('Preview unavailable here. The sliders still work.'));}});
    const repaint=()=>{PV&&PV.update();paintAll();};
    const sl=(label,key,min,max,step,def,fmt)=>sliderRow(box,label,()=>B.mp[key]!=null?B.mp[key]:def,v=>{B.mp[key]=v;if(key==='opacity'){if(v<1)B.mp.transparent=true;else delete B.mp.transparent;}repaint();},min,max,step,fmt||(v=>Math.round(v*100)+'%'));
    const grp=(t)=>{const g=mk('div','sg-gt',t);g.style.marginTop='12px';box.appendChild(g);};
    /* where to start */
    grp('Start from');
    const seeds=[['Metal',{metalness:1,roughness:.2}],['Plastic',{metalness:0,roughness:.35,clearcoat:.8}],['Glass',{metalness:0,roughness:.05,transmission:.9,thickness:.8}],['Rubber',{metalness:0,roughness:.9}],['Pearl',{metalness:.1,roughness:.2,clearcoat:1,iridescence:1}],['Glow',{metalness:0,roughness:.4,emissive:'self',ei:2}]];
    const sr=mk('div','chips');seeds.forEach(([n,p])=>{const b=mk('button','chip',n);b.type='button';b.addEventListener('click',()=>{hap(6);B.mp={...p};matPanelRefresh();});sr.appendChild(b);});box.appendChild(sr);
    grp('Surface');
    const colRow=mk('label','sg-colrow','Colour ');const ci=mk('input');ci.type='color';ci.value=B.col;ci.addEventListener('input',()=>{B.col=ci.value;repaint();});colRow.appendChild(ci);box.appendChild(colRow);
    sl('Metal','metalness',0,1,.05,0);sl('Roughness','roughness',0,1,.05,.5);sl('Clear coat','clearcoat',0,1,.05,0);sl('Brushed','aniso',0,1,.05,0);
    grp('Light through it');
    sl('Glass','transmission',0,1,.05,0);sl('Thickness','thickness',0,3,.1,.5,v=>(+v).toFixed(1));sl('Refraction','ior',1,2.4,.05,1.5,v=>(+v).toFixed(2));
    grp('Sheen and glow');
    sl('Rainbow sheen','iridescence',0,1,.05,0);sl('Soft fuzz','sheen',0,1,.05,0);sl('Glow','ei',0,5,.1,0,v=>(+v).toFixed(1));
    const gl=chipRow(box,[['off','No glow'],['self','Glow in stroke colour'],['own','Own glow colour']],v=>(B.mp.emissive?(B.mp.emissive==='self'?'self':'own'):'off')===v,v=>{if(v==='off'){delete B.mp.emissive;B.mp.ei=0;}else if(v==='self'){B.mp.emissive='self';if(!B.mp.ei)B.mp.ei=1.5;}else{B.mp.emissive=B.mp.emissive&&B.mp.emissive!=='self'?B.mp.emissive:'#ff7a3a';if(!B.mp.ei)B.mp.ei=1.5;}repaint();});
    const ge=mk('label','sg-colrow','Glow colour ');const gi=mk('input');gi.type='color';gi.value=B.mp.emissive&&B.mp.emissive!=='self'?B.mp.emissive:'#ff7a3a';gi.addEventListener('input',()=>{B.mp.emissive=gi.value;if(!B.mp.ei)B.mp.ei=1.5;gl.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',c.dataset.v==='own'));repaint();});ge.appendChild(gi);box.appendChild(ge);
    grp('Pattern and relief');
    chipRow(box,[['none','None'],['stripes','Stripes'],['spiral','Spiral'],['checker','Checker'],['dots','Dots'],['noise','Noise'],['marble','Marble']],v=>(B.mp.pat||'none')===v,v=>{if(v==='none')delete B.mp.pat;else{B.mp.pat=v;if(!B.mp.c2)B.mp.c2='#101114';if(B.mp.pa==null)B.mp.pa=1;}repaint();});
    const c2=mk('label','sg-colrow','Pattern colour ');const c2i=mk('input');c2i.type='color';c2i.value=B.mp.c2||'#101114';c2i.addEventListener('input',()=>{B.mp.c2=c2i.value;repaint();});c2.appendChild(c2i);box.appendChild(c2);
    sl('Pattern strength','pa',0,1,.1,1);sl('Pattern size','ps',.25,8,.25,1,v=>(+v).toFixed(2)+'×');sl('Relief','bump',0,1,.05,0);
    /* preview controls */
    grp('Preview');
    const pc=mk('div','chips');
    [['tube','Stroke'],['sphere','Sphere']].forEach(([v,l])=>{const b=mk('button','chip',l);b.type='button';b.setAttribute('aria-pressed',v==='tube');b.addEventListener('click',()=>{PV&&PV.setShape(v);pc.querySelectorAll('[data-s]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.s===v));});b.dataset.s=v;pc.appendChild(b);});
    [['dark','Dark'],['light','Light'],['grid','Checker']].forEach(([v,l])=>{const b=mk('button','chip',l);b.type='button';b.setAttribute('aria-pressed',v==='dark');b.addEventListener('click',()=>{PV&&PV.setBg(v);pc.querySelectorAll('[data-b]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.b===v));});b.dataset.b=v;pc.appendChild(b);});
    box.appendChild(pc);
    const r=mk('div','sg-row');
    const save=mk('button','sg-wide pri','Save to my materials');save.type='button';
    save.addEventListener('click',()=>{const nm=(nameI.value||'').trim()||('Mine '+(umats.length+1));if(umats.length>=24){toast('You have 24 saved materials. Delete one first.');return;}const ex=umats.findIndex(u=>u.name===nm);const rec={id:'u'+Date.now().toString(36),name:nm,c:B.col,p:cleanMP(B.mp)||{}};if(ex>=0)umats[ex]=rec;else umats.push(rec);B.mpName=nm;saveU();hap(12);toast('Saved “'+nm+'”');matPanelRefresh();});
    const rnd=mk('button','sg-wide','Surprise me');rnd.type='button';
    rnd.addEventListener('click',()=>{const R=Math.random,p={metalness:R()<.55?R():0,roughness:R()*.8+.03};if(R()<.4)p.clearcoat=1;if(R()<.25)p.iridescence=1;if(R()<.2){p.transmission=.4+R()*.6;p.thickness=.4+R();}if(R()<.2){p.emissive='self';p.ei=1+R()*2.5;}if(R()<.3){p.pat=['stripes','spiral','checker','dots','noise','marble'][Math.floor(R()*6)];p.c2=PALETTE[Math.floor(R()*PALETTE.length)];p.pa=1;p.ps=.5+R()*3;if(R()<.5)p.bump=.3+R()*.5;}B.mp=p;B.col=PALETTE[5+Math.floor(R()*9)];hap(10);matPanelRefresh();});
    const evo=mk('button','sg-wide','Nudge it');evo.type='button';evo.title='Small random changes to what you have';
    evo.addEventListener('click',()=>{const j=(k,lo,hi,d)=>{const v=(B.mp[k]!=null?B.mp[k]:d)+(Math.random()-.5)*.3;B.mp[k]=Math.max(lo,Math.min(hi,v));};j('metalness',0,1,0);j('roughness',0,1,.5);if(B.mp.clearcoat!=null)j('clearcoat',0,1,0);if(B.mp.transmission)j('transmission',0,1,0);if(B.mp.iridescence!=null)j('iridescence',0,1,0);hap(8);matPanelRefresh();});
    r.append(rnd,evo,save);box.appendChild(r);
    box.appendChild(note('Drag the preview to turn it. Draw to try it on real strokes. It is saved inside each stroke, so shared files keep the look.'));
    paintAll();
  }

  /* ---------- brush panel ---------- */
  function brushPanel(){
    head('Brush');
    const refreshBrush=()=>{const y=panel.scrollTop;panel.innerHTML='';brushPanel();panel.scrollTop=y;paintAll();SG.guide&&SG.guide();};
    {const lib=mk('div','sg-lib sg-brushes');BRUSHES.forEach(([n,v])=>lib.appendChild(tile(n,brushPicture(v),Object.keys(v).every(k=>B[k]===v[k]),()=>{Object.assign(B,v);refreshBrush();})));panel.appendChild(lib);}
    const main=group('');main.classList.add('sg-card');
    sliderRow(main,'Size',()=>B.size,v=>{B.size=v;paintSize();},2,80,1,v=>Math.round(v)+' px');
    sliderRow(main,'Smoothing',()=>B.smooth,v=>{B.smooth=v;},0,.95,.05,v=>Math.round(v*100)+'%');
    sliderRow(main,'Taper',()=>B.taper,v=>{B.taper=v;},0,1,.05,v=>Math.round(v*100)+'%');
    chipRow(main,[['0','Freehand'],['1','Straight line']],v=>String(+B.line)===v,v=>{B.line=v==='1';});
    const g=more('Pressure and shape');
    sliderRow(g,'Depth from pressure',()=>B.depth,v=>{B.depth=v;},0,1,.05,v=>Math.round(v*100)+'%');
    PEN.ui(g);
    chipRow(g,[['auto','Pen or speed'],['speed','Speed'],['even','Even']],v=>B.press===v,v=>{B.press=v;});
    chipRow(g,[['round','Round'],['flat','Flat ribbon']],v=>B.style===v,v=>{B.style=v;});
    {const gc=more('Colour variety');
      sliderRow(gc,'Hue drift per stroke',()=>B.hue,v=>{B.hue=v;},0,1,.05,v=>Math.round(v*100)+'%');
      chipRow(gc,[['0','Steady'],['1','Rainbow']],v=>String(+B.rb)===v,v=>{B.rb=v==='1';});}
    const ga=more('Hand feel');
    sliderRow(ga,'Shake',()=>B.jit,v=>{B.jit=v;},0,1,.05,v=>Math.round(v*100)+'%');
    sliderRow(ga,'Ripple',()=>B.wob,v=>{B.wob=v;},0,1,.05,v=>Math.round(v*100)+'%');
    sliderRow(ga,'Ink wobble',()=>B.wn,v=>{B.wn=v;},0,1,.05,v=>Math.round(v*100)+'%');
    const gs=more('Snap');
    chipRow(gs,[['ends','Line ends'],['lines','Along lines'],['grid','Grid'],['off','Off']],v=>B.snap===v,v=>{B.snap=v;const o=SG.target();if(o)o.meta.sigil.cand=null;});
    gs.appendChild(note('A ring shows what the line will join, so shapes connect exactly in 3D.'));
  }
  /* ---------- symmetry ---------- */
  function symPanel(){
    head('Symmetry');
    const refreshSym=()=>{const y=panel.scrollTop;panel.innerHTML='';symPanel();panel.scrollTop=y;paintAll();SG.guide&&SG.guide();};
    const lib=mk('div','sg-lib sg-syms');SYMS.forEach(([n,v])=>lib.appendChild(tile(n,symPicture(v),symNow(v),()=>{Object.assign(B,v);refreshSym();})));panel.appendChild(lib);
    const gy=more('Mirror');
    const axes=[['mirror','Left and right'],['mirY','Up and down'],['mirZ','Front and back']];
    const ax=mk('div','sg-row');
    axes.forEach(([k,n])=>{const x=mk('button','sg-wide',n);x.type='button';const sync=()=>x.setAttribute('aria-pressed',String(!!B[k]));sync();x.addEventListener('click',()=>{B[k]=!B[k];sync();hap(8);SG.guide&&SG.guide();refreshSym();});ax.appendChild(x);});
    gy.appendChild(ax);
    gy.appendChild(note('The tinted plane shows where the mirror is.'));
    [['mirror','mox','Left and right plane'],['mirY','moy','Up and down plane'],['mirZ','moz','Front and back plane']].forEach(([k,o,n])=>{if(B[k])sliderRow(gy,n,()=>B[o],v=>{B[o]=v;SG.guide&&SG.guide();},-3,3,.05,v=>(+v).toFixed(2));});
    const gr=more('Spin copies');
    sliderRow(gr,'Copies',()=>B.rad,v=>{B.rad=Math.round(v);},1,16,1,v=>v<2?'Off':Math.round(v)+'×');
    chipRow(gr,[['0','Upright'],['1','Left axis'],['2','Front axis']],v=>String(B.rax||0)===v,v=>{B.rax=+v;});
    gr.appendChild(note('Mirror and spin combine, so Left and right plus 6 copies draws a snowflake.'));
    {const ge=more('Repeat in a line');
      sliderRow(ge,'Copies',()=>B.ec,v=>{B.ec=Math.round(v);},1,12,1,v=>v<2?'Off':Math.round(v)+'×');
      chipRow(ge,[['0','Along X'],['1','Along Y'],['2','Along Z']],v=>String(B.eax||0)===v,v=>{B.eax=+v;});
      sliderRow(ge,'Spacing',()=>B.eo,v=>{B.eo=v;},-3,3,.05,v=>(+v).toFixed(2));
      ge.appendChild(note('Repeats each stroke along a line, like fence posts, columns or a row of leaves.'));}
  }
  /* ---------- layers ---------- */
  function layersPanel(){head('Layers');const g=group('');g.appendChild(SG.sLayers);SG.paintLayers();}
  /* ---------- more ---------- */
  function morePanel(){
    head('More');
    const g4=group('');
    const r4=mk('div','sg-row');
    const sp=mk('button','sg-wide',spin?'Stop spinning':'Spin the drawing');sp.type='button';sp.addEventListener('click',()=>{spin=!spin;S.spin=spin;controls.autoRotate=spin;bump();sp.textContent=spin?'Stop spinning':'Spin the drawing';});
    const sv=mk('button','sg-wide pri','Save picture');sv.type='button';sv.addEventListener('click',()=>{closePanel();savePic();});
    r4.append(sp,sv);g4.appendChild(r4);
    const g0=group('Draw on');
    chipRow(g0,[['view','Screen'],['surface','Surface'],['layer','Layer depth'],['floor','Floor'],['wall','Wall'],['photo','Photo']],v=>B.plane===v,v=>{B.plane=v;});
    sliderRow(g0,'Screen depth',()=>B.off,v=>{B.off=v;},-4,4,.05,v=>(+v).toFixed(2));
    const g1=more('Draw at a point');
    const pr=mk('div','sg-row');
    const pk=mk('button','sg-wide',B.pick?'Tap a spot…':'Pick a point');pk.type='button';pk.addEventListener('click',()=>{B.pick=!B.pick;canvas.style.cursor=B.pick?'cell':'crosshair';closePanel();toast(B.pick?'Tap the spot where the drawing plane should go.':'Cancelled.',2400);});
    const vc=mk('button','sg-wide','Use view centre');vc.type='button';vc.addEventListener('click',()=>{B.anchor=controls.target.toArray().map(v=>Math.round(v*1e4)/1e4);SG.markAnchor&&SG.markAnchor();toast('Drawing plane set to the view centre.',2000);});
    const cl=mk('button','sg-wide','Clear');cl.type='button';cl.addEventListener('click',()=>{B.anchor=null;B.pick=false;SG.markAnchor&&SG.markAnchor();});
    pr.append(pk,vc,cl);g1.appendChild(pr);
    const g2=group('Drawing');
    const r2=mk('div','sg-row');
    const nb=mk('button','sg-wide','New drawing');nb.type='button';nb.addEventListener('click',()=>{const o=SG.create();SG.cur=o.id;S.sel=o.id;toast('New drawing');closePanel();});
    const cb=mk('button','sg-wide','Clear drawing');cb.type='button';cb.addEventListener('click',()=>{const o=SG.target();if(o&&o.meta.sigil.strokes.length){SG.commit(o,[]);toast('Cleared. Undo brings it back.');}});
    r2.append(nb,cb);g2.appendChild(r2);
    const g3=g2;
    const ph=mk('button','sg-wide','Draw on a photo');ph.type='button';ph.addEventListener('click',()=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>i.files[0]&&SG.addPhotoFile(i.files[0]);i.click();});g3.appendChild(ph);
    const g5=g2;
    const lk=mk('button','sg-wide','Look and effects');lk.type='button';lk.addEventListener('click',e=>{lookOpen(e.currentTarget);});g5.appendChild(lk);
    const g6=g2;const dice=mk('button','sg-wide','Surprise me');dice.type='button';
    dice.addEventListener('click',()=>{const ks=Object.keys(MATS),k=ks[Math.floor(Math.random()*ks.length)];B.mat=k;B.mp=null;B.col=MATS[k][1];B.size=8+Math.floor(Math.random()*40);B.style=Math.random()<.2?'flat':'round';B.mirror=Math.random()<.25;B.rad=Math.random()<.3?[3,4,6][Math.floor(Math.random()*3)]:1;hap(14);toast(MATS[k][0]+', '+B.size+' px');paintAll();});g6.appendChild(dice);
  }

  /* ---------- open / close ---------- */
  function open(){
    if(!root)build();
    isOn=true;document.body.dataset.sgs='1';root.hidden=false;
    setTab('draw');if(B.mode==='orbit')SG.setMode('draw');
    const o=SG.target();if(!o){const n=SG.create();SG.cur=n.id;}
    window.dispatchEvent(new Event('resize'));paintAll();
    hap(10);
  }
  function close(){
    if(!isOn)return;isOn=false;delete document.body.dataset.sgs;if(root)root.hidden=true;closePanel();
    if(spin){spin=false;S.spin=false;controls.autoRotate=false;}
    window.dispatchEvent(new Event('resize'));
  }
  addEventListener('keydown',e=>{if(!isOn)return;if(e.key==='Escape'&&openP){closePanel();e.stopPropagation();}},true);
  return {open,close,isOn:()=>isOn,previewCSS};
}
