/* The tattoo part of the Skin panel: pick a place, tap a picture and it is on the skin; tap a tattoo in the list to move, turn, size or colour it. */
import {PLACEMENTS} from './skinlayers.js';
import {INKART,inkCanvas,inkId} from './inkart.js';
import {INK_MAX} from './ink.js';
const pics=new Map();
/* small pictures on a skin-coloured card, drawn when first seen */
const pic=id=>{let u=pics.get(id);if(u)return u;const s=inkCanvas(id,224,{text:'Name'}),c=document.createElement('canvas');c.width=c.height=112;const g=c.getContext('2d');g.fillStyle='#d3a585';g.fillRect(0,0,112,112);const k=Math.min(108/s.width,108/s.height);g.imageSmoothingQuality='high';g.drawImage(s,56-s.width*k/2,56-s.height*k/2,s.width*k,s.height*k);pics.set(id,u=c.toDataURL('image/jpeg',.86));return u;};
const LIMB=/^(shoulder|arm|forearm|thigh|calf|full)/;
/* what suits a place comes first */
const sorted=place=>{const limb=LIMB.test(place),full=/^full/.test(place),ids=Object.keys(INKART);const w=id=>{const A=INKART[id];if(A.sleeve)return full?0:limb?5:9;if(A.wrap)return limb?3:8;if(A.wide)return limb?7:0;return 2;};return ids.filter(id=>w(id)<8).sort((a,b)=>w(a)-w(b));};
export function inkPanel(p,{H,el,head,chips,slider,touch,save,bump,redraw,toast}){
  const S=()=>H.S,list=()=>S().tattoos||(S().tattoos=[]),W=window,put=()=>{H.inkPaint();save();bump();};
  head(p,'Tattoos');
  let sel=W.__ts==null||!list()[W.__ts]?-1:W.__ts,place=W.__tp&&PLACEMENTS[W.__tp]?W.__tp:'forearmL';if(sel>=0&&PLACEMENTS[list()[sel].place])place=list()[sel].place;
  if(list().length){const r=el('div','chips');r.setAttribute('role','group');r.setAttribute('aria-label','Your tattoos');list().forEach((t,i)=>{const b=el('button','chip',(PLACEMENTS[t.place]?.label||'Tattoo')+', '+(t.design==='img'?'picture':INKART[inkId(t.design)].label).toLowerCase());b.type='button';b.setAttribute('aria-pressed',String(i===sel));b.addEventListener('click',()=>{W.__ts=i===sel?-1:i;redraw();});r.append(b);});p.append(r);}
  const names=Object.keys(PLACEMENTS);
  chips(p,'Place',names.map(k=>PLACEMENTS[k].label),()=>PLACEMENTS[place].label,n=>{const k=names.find(x=>PLACEMENTS[x].label===n);W.__tp=k;if(sel>=0){list()[sel].place=k;put();}redraw();});
  {const w=p.lastElementChild.querySelector('.chips');w.style.cssText='flex-wrap:nowrap;overflow-x:auto;max-width:100%;scrollbar-width:none';for(const b of w.children)b.style.flex='none';const on=w.querySelector('[aria-pressed=true]');if(on)setTimeout(()=>{w.scrollLeft=on.offsetLeft-w.offsetLeft-60;},0);} /* one row: twenty-five places would push the pictures off a phone */
  {const w=el('div','tiles wrap inkt');w.setAttribute('role','group');w.setAttribute('aria-label','Tattoo design');const cur=sel>=0?inkId(list()[sel].design):'';
    for(const id of sorted(place)){const b=el('button','tile');b.type='button';b.setAttribute('aria-pressed',String(id===cur));const im=el('img');im.alt='';im.loading='lazy';b.append(im,el('small','',INKART[id].label));b.dataset.ink=id;b.title=INKART[id].label;
      b.addEventListener('click',()=>{touch();if(sel>=0)list()[sel].design=id;else{if(list().length>=INK_MAX){toast('That is the most tattoos one person can wear. Remove one first.');return;}list().push({place,design:id,opacity:.92,scale:1,rot:0,dx:0,dy:0});W.__ts=list().length-1;}put();redraw();});w.append(b);}
    p.append(w);const im=[...w.children];let n=0;const step=()=>{if(!w.isConnected&&n)return;const t=performance.now();while(n<im.length&&performance.now()-t<12){im[n].firstChild.src=pic(im[n].dataset.ink);n++;}if(n<im.length)setTimeout(step,16);};setTimeout(step,0);}
  if(sel<0){p.append(el('p','note','Pick a place, then tap a design to add it.'));return;}
  if(!/^(hand|neck|cheek)/.test(list()[sel].place)&&['top','bottom','suit','outer'].some(k=>(S()[k]||{}).style&&S()[k].style!=='none'))p.append(el('p','note','Clothes cover ink. If you cannot see it, change the outfit.'));
  const t=list()[sel],full=/^full/.test(t.place),pct={to:v=>Math.round(v*100),from:v=>v/100};
  if(t.design==='text'){const r=el('label','row'),i=el('input');r.append(el('span','','Words'));i.type='text';i.maxLength=24;i.value=t.text||'';i.placeholder='Your words';i.addEventListener('change',()=>{touch();t.text=i.value;put();});r.append(i);p.append(r);}
  chips(p,'Ink',['Black','Colour'],()=>t.ink==='color'?'Colour':'Black',n=>{t.ink=n==='Colour'?'color':'black';put();});
  const sl=(l,k,d,a,b,o)=>slider(p,l,()=>t[k]??d,v=>{t[k]=v;H.inkPaint();},a,b,null,{def:d,...o});
  sl('Size','scale',1,full?.6:.3,full?1.2:2.2,pct);if(!full)sl('Turn','rot',0,-180,180,{step:1});sl('Up and down','dy',0,-1.5,1.5,pct);sl('Around','dx',0,-1,1,pct);sl('Strength','opacity',.92,.2,1,pct);sl('Aged','old',0,0,1,pct);
  const r=el('div','chips'),btn=(l,f)=>{const b=el('button','chip',l);b.type='button';b.addEventListener('click',()=>{touch();f();put();redraw();});r.append(b);};
  if(/[LR]$/.test(t.place))btn('Copy to the other side',()=>{if(list().length<INK_MAX)list().push({...t,place:t.place.slice(0,-1)+(t.place.endsWith('L')?'R':'L')});});
  btn('Flip',()=>{t.mirror=!t.mirror;});btn('Remove',()=>{list().splice(sel,1);W.__ts=-1;});btn('Done',()=>{W.__ts=-1;});p.append(r);
}
