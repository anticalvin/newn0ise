/* Lab sketch gallery: every sketch as a card with a thumbnail and one-tap Open / Send to Effects.
   Thumbnails are taken from the live preview a moment after a sketch starts and kept on this device (they fill in as you open sketches).
   Uses globals from lab-page.js (presets, LABELS, load, current) and the shared panel from ui/kit.js. */
const $=id=>document.getElementById(id);
const KEY='n0ise-lab-thumbs';
let thumbs={};try{thumbs=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){}
const saveThumbs=()=>{try{localStorage.setItem(KEY,JSON.stringify(thumbs));}catch(e){const k=Object.keys(thumbs);if(k.length>6){delete thumbs[k[0]];saveThumbs();}}};
function shrink(url,w=240){return new Promise(res=>{const im=new Image();im.onload=()=>{const r=im.height/im.width,c=document.createElement('canvas');c.width=w;c.height=Math.max(1,Math.round(w*r));c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.72));};im.onerror=()=>res(null);im.src=url;});}
let timer=0,pendingFx=null;
addEventListener('lab-ready',()=>{
  clearTimeout(timer);const name=current;
  timer=setTimeout(()=>{try{$('preview').contentWindow.postMessage({type:'export',to:'thumb'},'*');}catch(e){}window.__thumbFor=name;},1400);
  if(pendingFx&&pendingFx===name){pendingFx=null;setTimeout(()=>$('tofx').click(),1800);}
});
addEventListener('lab-thumb',async e=>{const name=window.__thumbFor||current,t=await shrink(e.detail);if(t){thumbs[name]=t;saveThumbs();if(P&&!P.el.hidden)paint();}});
let P=null;
function paint(){
  const names=Object.keys(LABELS);
  P.body.innerHTML='<p class="lab-gal-note">Thumbnails fill in as you open each sketch. Send to Effects opens the sketch, then hands the still over.</p><ul class="lab-gal" role="list"></ul>';
  const ul=P.body.querySelector('ul');
  names.forEach(n=>{
    const li=document.createElement('li');li.className='lab-card'+(n===current?' on':'');
    const img=thumbs[n]?`<img alt="" src="${thumbs[n]}">`:'<span class="ph" aria-hidden="true"></span>';
    li.innerHTML=`<button type="button" class="open" aria-label="Open ${LABELS[n]}">${img}<b></b></button><button type="button" class="n-btn send" aria-label="Send ${LABELS[n]} to Effects">Send to Effects</button>`;
    li.querySelector('b').textContent=LABELS[n];
    li.querySelector('.open').onclick=()=>{P.close();load(n);};
    li.querySelector('.send').onclick=()=>{P.close();pendingFx=n;load(n);if(window.n0ui)n0ui.toast('Opening '+LABELS[n]+' in Effects…');};
    ul.appendChild(li);
  });
  const on=ul.querySelector('.on .open');if(on&&!P.el.hidden)on.focus({preventScroll:true});
}
function init(){
  if(!window.n0ui||!n0ui.panel){setTimeout(init,80);return;}
  P=n0ui.panel('lab-gallery','Sketch gallery','spark');
  $('gallery').addEventListener('click',()=>{paint();P.open();});
  if(window.n0ui.register)n0ui.register({label:'Sketch gallery',icon:'spark',run:()=>$('gallery').click()});
}
init();
