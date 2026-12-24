/* Effects on a phone: the picture gets the screen, and one thumb does the rest.
   From the bottom up: the section bar, collections, a filmstrip of your own picture in every look, and one big control for the look you are on.
   Everything else (search, the full grid, favourites) opens from the filmstrip and closes with a drag down. */
export const COLLECTIONS=['Film','Glitch','Print','Dither','Light','Signal / CRT','Y2K','Glyph','Lines','Pixel','Toon','Paint','Optical','Warp','Color','Blur','Hardware','Time','Studio','Subject','Source','Mix','Face','Grade','Palette','Infinite','Mine'];
const NAME={'Signal / CRT':'Screens','Color':'Colour','Hardware':'Devices','Subject':'People','Source':'Generate','Mix':'Combine','Grade':'Grades','Palette':'Palettes'};
/* where a new visitor starts: strong, different from each other, and quick to draw */
const START=['cinestill','riso','psort','ascii','bloom','tapewobble','engrave','dither','watercolor','anamorph','blockglitch','cmyk','lumatype','chromepour','reeded','portra','knit','thermalink','oilpaint','godrays'];
export function createPhone(X){
  const {el,buzz,allEffects,effectId,layer,MODULES,controls,pick,thumb,lsGet,lsSet,toggleFav,version,stack,setDock,commit,more,recipes,pickRecipe}=X;
  const S={fam:lsGet('n0ise.fxfam','Start'),param:'',root:null,sig:'',io:null,sheet:null,lid:''};
  const name=f=>NAME[f]||f;
  const queue=[];let pump=0;
  /* thumbnails are drawn a few per frame in reading order once scrolling stops, so a fast fling never holds up the picture */
  const watch=root=>new IntersectionObserver(es=>{for(const e of es){const t=e.target;if(e.isIntersecting){if(!queue.includes(t))queue.push(t);}else{const i=queue.indexOf(t);if(i>=0)queue.splice(i,1);}}run();},{root,rootMargin:'0px 160px'});
  let scrolled=0;addEventListener('scroll',()=>{scrolled=performance.now();},{capture:true,passive:true});
  function run(){if(pump||!queue.length)return;const wait=140-(performance.now()-scrolled);if(wait>0){pump=setTimeout(()=>{pump=0;run();},wait);return;}pump=requestAnimationFrame(()=>{pump=0;const t0=performance.now();while(queue.length&&performance.now()-t0<9){const t=queue.shift();if(!t.isConnected||t._v===version())continue;let c=null;try{c=thumb(t.dataset.id);}catch(e){}if(c){const cv=t.querySelector('canvas');cv.width=c.width;cv.height=c.height;cv.getContext('2d').drawImage(c,0,0);t._v=version();cv.dataset.on='1';}}run();});}
  function sets(){
    const all=allEffects().filter(e=>e.id!=='fuse'),by=new Map(all.map(e=>[e.id,e])),g={};
    const get=ids=>ids.map(i=>by.get(i)).filter(Boolean),fav=get(lsGet('n0ise.fav',[])),rec=get(lsGet('n0ise.recent',[]));
    const start=[...rec.slice(0,4),...get(START)];g.Start=[...new Set(start)];if(fav.length)g['★']=fav;
    for(const e of all)(g[e.fam]=g[e.fam]||[]).push(e);
    const mine=recipes().map(r=>({id:'recipe:'+r.id,name:r.name,fam:'Mine',rec:r}));if(mine.length)g.Mine=mine.concat(g.Mine||[]);
    const order=['Start','★',...(g.Mine?['Mine']:[]),...COLLECTIONS.filter(f=>f!=='Mine')],keys=order.filter(f=>g[f]);
    return{g,keys:keys.concat(Object.keys(g).filter(k=>!keys.includes(k))),all};
  }
  function tile(e,io){
    const b=el('button','fxt');b.type='button';b.dataset.id=e.id;const cv=document.createElement('canvas');cv.width=90;cv.height=112;b.append(cv,el('span','',''));b.lastChild.textContent=e.name;
    let hold=0,held=false;b.addEventListener('pointerdown',()=>{held=false;hold=setTimeout(()=>{held=true;if(!e.rec){toggleFav(e.id);buzz(14);}},480);});
    for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>clearTimeout(hold));b.addEventListener('contextmenu',v=>v.preventDefault());
    b.addEventListener('click',()=>{if(held)return;buzz(6);S.param='';if(e.rec)pickRecipe(e.rec);else pick(e.id);if(S.sheet)close();});io.observe(b);return b;
  }
  const cur=()=>effectId(layer());
  function mark(root,center){for(const t of root.querySelectorAll('.fxt')){const on=t.dataset.id===cur();t.setAttribute('aria-pressed',on);if(on&&center)t.scrollIntoView({inline:'center',block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});}}
  function strip(){
    const {g,keys}=sets();if(!g[S.fam])S.fam=keys[0];S.keys=keys;
    const s=S.root.querySelector('.fxp-strip'),c=S.root.querySelector('.fxp-fams');S.io?.disconnect();queue.length=0;S.io=watch(s);
    s.replaceChildren(...g[S.fam].map(e=>tile(e,S.io)));s.scrollLeft=0;
    const all=el('button','fxp-all');all.type='button';all.setAttribute('aria-label','Search all effects');all.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>';all.onclick=()=>browse();
    c.replaceChildren(all,...keys.map(f=>{const b=el('button','fxp-fam','');b.type='button';b.textContent=name(f);b.setAttribute('aria-pressed',f===S.fam);if(f==='★')b.setAttribute('aria-label','Favourites');b.onclick=()=>{S.fam=f;lsSet('n0ise.fxfam',f);buzz(5);strip();};return b;}));
    c.querySelector('[aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'});mark(s,true);
  }
  /* ---- the control: one parameter at a time, each with the widget it deserves ---- */
  function control(){
    const host=S.root.querySelector('.fxp-ctl'),l=layer(),C=controls(l),list=C.list;host.replaceChildren();
    if(!list.length){host.append(el('p','fxp-none','This look has nothing to adjust.'));return;}
    if(!list.some(p=>p.k===S.param))S.param=(list.find(p=>p.hero)||list[0]).k;
    const p=list.find(x=>x.k===S.param),row=el('div','fxp-params');
    for(const x of list){const b=el('button','fxp-param','');b.type='button';b.textContent=x.label;b.setAttribute('aria-pressed',x===p);b.onclick=()=>{S.param=x.k;buzz(4);control();};row.append(b);}
    if(more)row.append(Object.assign(el('button','fxp-param quiet','More'),{type:'button',onclick:()=>setDock('layers')}));
    const V=C.V,box=el('div','fxp-val');
    if(p.t==='c'){const o=el('div','fxp-opts');o.setAttribute('role','group');o.setAttribute('aria-label',p.label);p.opts.forEach((t,i)=>{const b=el('button','','');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',+V[p.k]===i);b.onclick=()=>{V[p.k]=i;buzz(5);commit();[...o.children].forEach((z,j)=>z.setAttribute('aria-pressed',j===i));};o.append(b);});box.append(o);requestAnimationFrame(()=>o.querySelector('[aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'}));}
    else if(p.t==='b'){const b=el('button','fxp-switch','');b.type='button';b.setAttribute('role','switch');const s=()=>{b.setAttribute('aria-checked',!!V[p.k]);b.textContent=V[p.k]?'On':'Off';};b.setAttribute('aria-label',p.label);b.onclick=()=>{V[p.k]=typeof p.def==='number'?(V[p.k]?0:1):!V[p.k];s();buzz(6);commit();};s();box.append(b);}
    else if(p.t==='color'){const i=document.createElement('input');i.type='color';i.value=V[p.k];i.setAttribute('aria-label',p.label);i.oninput=()=>{V[p.k]=i.value;};i.onchange=commit;box.append(i,el('span','fxp-hex',V[p.k]));}
    else{
      const i=document.createElement('input'),o=el('output','','');i.type='range';i.min=p.min;i.max=p.max;i.step=p.step||(p.max-p.min>=20?1:(p.max-p.min)/200);i.value=V[p.k];i.setAttribute('aria-label',p.label);
      const paint=()=>{i.style.setProperty('--p',((i.value-p.min)/(p.max-p.min)*100)+'%');const v=+i.value;o.textContent=Math.abs(v)>=100||v%1===0?Math.round(v):v.toFixed(2).replace(/0$/,'');};
      let side=null;i.oninput=()=>{V[p.k]=+i.value;const d=p.def!==undefined&&Math.abs(+i.value-p.def)<(p.max-p.min)*.012;if(d&&side===false)buzz(10);side=d;paint();};i.onchange=commit;
      const back=el('button','fxp-reset','');back.type='button';back.setAttribute('aria-label','Reset '+p.label);back.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.300-5.200M5 5v4h4"/></svg>';back.onclick=()=>{if(p.def===undefined)return;i.value=p.def;i.oninput();commit();};
      paint();box.append(i,o,back);S.sync=()=>{if(document.activeElement!==i||+i.value!==V[p.k]){i.value=V[p.k];paint();}};
    }
    host.append(row,box);const on=row.querySelector('[aria-pressed=true]');if(on)row.scrollLeft=Math.max(0,on.offsetLeft-60);
  }
  /* ---- the whole library, as a sheet ---- */
  function close(){const s=S.sheet;if(!s)return;S.sheet=null;S.gio?.disconnect();s.classList.add('out');setTimeout(()=>s.remove(),matchMedia('(prefers-reduced-motion:reduce)').matches?0:240);S.root?.querySelector('.fxp-all')?.focus({preventScroll:true});}
  function browse(){
    if(S.sheet)return;const {g,keys,all}=sets(),sh=S.sheet=el('div','fxall');sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-label','All effects');
    sh.innerHTML='<div class="fxall-card"><div class="fxall-grab" aria-hidden="true"></div><div class="fxall-top"><input type="search" placeholder="Search '+all.length+' effects" aria-label="Search effects" autocomplete="off" enterkeyhint="search"><button type="button" class="fxall-x">Done</button></div><div class="fxall-list"></div></div>';
    const card=sh.firstChild,list=sh.querySelector('.fxall-list'),q=sh.querySelector('input');S.gio=watch(list);
    const group=(f,es,open)=>{const s=el('section',''),h=el('h3','','');h.textContent=name(f)==='★'?'Favourites':name(f)==='Start'?'Start here':name(f);const gr=el('div','fxall-grid');s.append(h,gr);const first=open?es:es.slice(0,6);gr.append(...first.map(e=>tile(e,S.gio)));if(first.length<es.length){const m=el('button','fxall-more','');m.type='button';m.textContent='Show all '+es.length;m.onclick=()=>{gr.append(...es.slice(6).map(e=>tile(e,S.gio)));m.remove();mark(list);};s.append(m);}return s;};
    const fill=()=>{const w=q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);S.gio.disconnect();list.scrollTop=0;
      if(!w.length)list.replaceChildren(...keys.map(f=>group(f,g[f])));
      else{const hit=all.filter(e=>{const t=(e.name+' '+e.fam+' '+name(e.fam)+' '+(MODULES[e.id]?.tags||'')).toLowerCase();return w.every(x=>t.includes(x));}).sort((a,b)=>b.name.toLowerCase().startsWith(w[0])-a.name.toLowerCase().startsWith(w[0]));
        list.replaceChildren(hit.length?group(hit.length+(hit.length===1?' effect':' effects'),hit.slice(0,120),true):el('p','fxp-none','No effect matches that. Try print, glitch, film or light.'));}
      mark(list);};
    q.oninput=fill;sh.querySelector('.fxall-x').onclick=close;sh.addEventListener('pointerdown',e=>{if(e.target===sh)close();});sh.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close();}});
    /* drag down from anywhere when the list is at its top; sideways and scrolling keep working */
    let d=null;card.addEventListener('touchstart',e=>{d=e.touches.length===1&&!e.target.closest('input')?{x:e.touches[0].clientX,y:e.touches[0].clientY,t:performance.now()}:null;},{passive:true});
    card.addEventListener('touchmove',e=>{if(!d)return;const dx=e.touches[0].clientX-d.x,dy=e.touches[0].clientY-d.y;if(!d.lock){if(Math.hypot(dx,dy)<8)return;if(dy>Math.abs(dx)&&(list.scrollTop<=0||!list.contains(e.target)))d.lock=true;else{d=null;return;}}e.preventDefault();d.dy=Math.max(0,dy);card.style.transition='none';card.style.transform='translateY('+d.dy+'px)';},{passive:false});
    const up=()=>{if(!d)return;const v=(d.dy||0)/Math.max(1,performance.now()-d.t);card.style.transition='';card.style.transform='';if(d.lock&&(d.dy>110||v>.6)){card.style.transform='translateY(100%)';close();}d=null;};card.addEventListener('touchend',up);card.addEventListener('touchcancel',up);
    fill();document.body.append(sh);sh.querySelector('.fxall-x').focus({preventScroll:true});
  }
  /* called after every change; only touches what is different */
  function render(host){
    if(!S.root||S.root.parentNode!==host){S.root=el('div','fxp fxp-dock','');S.root.innerHTML='<div class="fxp-ctl"></div><div class="fxp-strip" role="group" aria-label="Looks"></div><div class="fxp-fams" role="group" aria-label="Collections"></div>';host.replaceChildren(S.root);S.sig='';S.lid='';}
    const sig=[Object.keys(MODULES).length,JSON.stringify(lsGet('n0ise.fav',[])),recipes().length].join('|'),moved=S.lid!==layer().uid+cur();
    if(S.sig!==sig){S.sig=sig;S.ver=version();strip();}
    else if(S.ver!==version()){S.ver=version();for(const t of S.root.querySelectorAll('.fxt'))S.io.unobserve(t),S.io.observe(t);}
    if(moved){S.lid=layer().uid+cur();mark(S.root,true);control();}
    else S.sync?.();
  }
  function step(d){const l=[...S.root.querySelectorAll('.fxt')],i=l.findIndex(t=>t.dataset.id===cur()),t=l[(i+d+l.length)%l.length];if(!t)return false;pick(t.dataset.id);buzz(10);return true;}
  return{render,browse,close,step,sync:()=>S.sync?.(),refreshControl:()=>{if(S.root?.isConnected)control();},get param(){return S.param;}};
}
