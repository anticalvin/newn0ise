import { galleryImageURL } from './gallery.js';
const node=(doc,tag,text,cls)=>{const e=doc.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(doc,text,fn,cls)=>{const b=node(doc,'button',text,cls);b.type='button';b.onclick=fn;return b;};
function panel(g,title,subtitle){
 const H=g.hud,doc=H.root.ownerDocument||document;H.side(null);H.dial(false);doc.exitPointerLock?.();
 const dial=node(doc,'div',null,'nn-dial'),card=node(doc,'div',null,'nn-card nn-gallery-panel'),head=node(doc,'header',null,'nn-dial-head'),text=node(doc,'div');dial.dataset.gallery='1';dial.setAttribute('role','dialog');dial.setAttribute('aria-label',title);
 text.append(node(doc,'strong',title,'nn-wordmark'),node(doc,'small',subtitle,'nn-context'));
 const close=button(doc,'×',()=>H.dial(false),'x');close.setAttribute('aria-label','Close');head.append(text,close);
 const content=node(doc,'div',null,'nn-gallery-content'),status=node(doc,'p',null,'nn-gallery-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 card.append(head,status,content);dial.append(card);H.root.append(dial);H.dialEl=dial;close.focus({preventScroll:true});
 dial.addEventListener('click',e=>{if(e.target===dial)H.dial(false);});
 const style=node(doc,'style');style.textContent='.nn-gallery-panel{grid-template-columns:minmax(0,1fr)!important;width:min(760px,100%)!important;padding:14px 20px 20px!important}.nn-gallery-panel .nn-dial-head{margin:-14px -20px 4px!important;padding:10px 20px!important}.nn-gallery-content,.nn-gallery-status{grid-column:1/-1;min-width:0}.nn-gallery-status{color:#a6ded1!important;min-height:1.4em}.nn-gallery-content{display:grid;gap:14px}.nn-gallery-content h2,.nn-gallery-content h3,.nn-gallery-content p{margin:0}.nn-gallery-image{width:100%;max-height:44vh;object-fit:contain;display:block;background:#151a22;border:1px solid #88a3b340;border-radius:12px}.nn-gallery-actions{display:flex;gap:8px;flex-wrap:wrap}.nn-gallery-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px}.nn-gallery-item{display:grid;gap:6px;min-width:0;text-align:left!important}.nn-gallery-item img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:6px;display:block}.nn-gallery-caption{font:500 11px ui-monospace,monospace;color:#e0ba85;letter-spacing:.06em;text-transform:uppercase}.nn-gallery-item small{font-size:11px}.nn-gallery-empty{border:1px dashed #88a3b340;padding:14px;border-radius:8px}.nn-gallery-headline{display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap}.nn-gallery-headline b{font-size:13px;color:#9be5d3}@media(max-width:480px){.nn-gallery-panel{padding:12px!important}.nn-gallery-panel .nn-dial-head{margin:-12px -12px 4px!important;padding:8px 12px!important}.nn-gallery-list{grid-template-columns:repeat(2,minmax(0,1fr))}.nn-gallery-actions>button{flex:1 1 100%}}';card.prepend(style);
 return {doc,content,status,close};
}
const show=(p,doc)=>{const img=node(doc,'img',null,'nn-gallery-image');img.alt=p.kind==='memory'?'Your local photograph of '+p.name:'Authored reference view of '+p.name;img.src=galleryImageURL(p,doc.baseURI);img.loading='lazy';return img;};
const visit=(g,id)=>{if(g.sector===id)return;g.hud.dial(false);g.depart({k:'dial',to:id});};
export function openArchivePanel(g,key=null){
 const B=g.gallery;if(!B||g.sector!=='archive'||g.privateWorld)return false;
 const {doc,content,status}=panel(g,'ARCHIVE / FIELD CATALOGUE','Personal collection · this device only');
 let selected=key;
 const draw=()=>{
  content.replaceChildren();const p=selected&&B.get(selected),actions=node(doc,'div',null,'nn-gallery-actions');
  if(p){
   content.append(node(doc,'div',p.kind==='memory'?'YOUR PHOTOGRAPH':'AUTHORED REFERENCE','nn-gallery-caption'),node(doc,'h2',p.name),show(p,doc),node(doc,'p',p.description));
   const keep=button(doc,B.has(p.key)?'Remove from collection':'Keep in collection',()=>{if(B.has(p.key)){status.textContent=B.remove(p.key)?'Removed from the local collection.':'Could not save that change.';}else status.textContent=B.keep(p.key).note;g.P()?.hang?.(B.frames());draw();});actions.append(keep);
   const go=button(doc,'Revisit '+p.name,()=>visit(g,p.id),'go');go.disabled=p.id===g.sector;actions.append(go,button(doc,'Back to catalogue',()=>{selected=null;draw();}));
   content.append(actions,node(doc,'p',g.together()&&g.meRow?.party?'You are travelling with a real party. Companions who have not chosen to stay can follow existing travel links. Your collection and photographs are not shared.':'Visits use normal travel and home access rules. Your personal collection is never uploaded.'));
   return;
  }
  const heading=node(doc,'div',null,'nn-gallery-headline');heading.append(node(doc,'h2','Collected memories'),node(doc,'b',B.kept.length+' / 6 kept · '+B.tended.length+' grown'));content.append(heading,node(doc,'p','Keep a reference exhibit or one of your own photographs. Take a retained memory to the Memory Garden to tend it.'));
  const list=(title,entries)=>{content.append(node(doc,'h3',title));const row=node(doc,'div',null,'nn-gallery-list');for(const r of entries){const b=button(doc,null,()=>{selected=r.key;draw();},'nn-gallery-item');b.append(show(r,doc),node(doc,'strong',r.name),node(doc,'small',(r.kind==='memory'?'Your photograph':'Reference')+(B.tended.includes(r.key)?' · grown':'')));row.append(b);}if(!entries.length)row.append(node(doc,'div','Nothing kept here yet. Explore the exhibits below.','nn-gallery-empty'));content.append(row);};
  list('On your wall',B.kept);list('Recent photographs',B.recent);list('Authored exhibits',B.references());
  content.append(button(doc,'Walk to the Memory Garden',()=>visit(g,'memory'),'go'));
 };
 draw();return true;
}
export function openMemoryGarden(g){
 const B=g.gallery;if(!B||g.sector!=='memory'||g.privateWorld)return false;
 const {doc,content,status}=panel(g,'MEMORY GARDEN / TEND','Your personal ritual · visible only on this device');
 const draw=()=>{
  content.replaceChildren(node(doc,'h2','What will you tend?'),node(doc,'p','Retained memories can grow once here. Each saved memory adds a small flower marker to your own garden. This is personal, not a shared server garden.'));
  const choices=node(doc,'div',null,'nn-gallery-list');for(const p of B.kept){const item=node(doc,'article',null,'nn-gallery-item');item.append(show(p,doc),node(doc,'strong',p.name));const b=button(doc,B.tended.includes(p.key)?'Already grown':'Tend this memory',()=>{const r=B.tend(p.key);status.textContent=r.note;if(r.ok){const P=g.P();P?.gardenTending?.(B.tended.length);for(const s of P?.glass?.src.values()||[])s.life?.poke(9);g.sound.play('ding',0.6);}draw();},'go');b.disabled=B.tended.includes(p.key);item.append(b);choices.append(item);}
  if(!B.kept.length)choices.append(node(doc,'p','There is nothing to tend yet. Keep a photograph or reference at the Archive first.','nn-gallery-empty'));content.append(choices,node(doc,'p',B.tended.length+' retained memories have grown here.'),button(doc,'Return to the Archive',()=>visit(g,'archive')));
 };draw();return true;
}
