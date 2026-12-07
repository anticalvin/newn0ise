/* Play tools for the 3D page: go to your character, switch between first person and over the shoulder, and checkpoints.
   - Go to character: while editing, flies the view to the player character (making one if there is none); while playing, puts the camera back behind it.
   - View: first person (your own eyes, character hidden) or over the shoulder. V.
   - Checkpoints: saved places in the scene (position and which way you face). K saves one where you stand, N goes to the next one, or use the list.
     They are stored in S.checkpoints, saved with the project, and work while editing (the view flies there and Play starts there) and while playing (you jump there). */
const SVG={
  eye:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  person:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="6" r="3"/><path d="M6 21v-5a6 6 0 0 1 12 0v5"/><path d="M12 12v9"/></svg>',
  flag:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/></svg>'
};
export function createPlayTools(c){
  const {THREE,S,walk,camera,controls,toast,bump,hap,playerObj,frameObj,ensurePlayer,selectObj,markDirty}=c;
  const T={list:null,onChange:null,pop:null};
  S.checkpoints=S.checkpoints||[];
  const css='position:fixed;z-index:61;min-height:44px;min-width:44px;display:none;align-items:center;justify-content:center;border-radius:22px;border:1px solid rgba(255,255,255,.35);background:rgba(20,20,22,.6);color:#fff;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);cursor:pointer;right:calc(12px + env(safe-area-inset-right));padding:0;';
  const mk=(tag,style,txt)=>{const e=document.createElement(tag);if(style)e.style.cssText=style;if(txt!=null)e.textContent=txt;return e;};
  const dockBtn=(top,svg,label,fn)=>{const b=mk('button',css+'top:calc('+top+'px + env(safe-area-inset-top))');b.type='button';b.innerHTML=svg;b.setAttribute('aria-label',label);b.title=label;b.addEventListener('click',e=>{e.stopPropagation();fn();});document.body.appendChild(b);return b;};
  const viewB=dockBtn(180,SVG.eye,'Camera: first person or over the shoulder (V)',()=>toggleView());
  const meB=dockBtn(236,SVG.person,'Back to my character (C)',()=>goToCharacter());
  const flagB=dockBtn(292,SVG.flag,'Checkpoints (K saves one here, N goes to the next)',()=>togglePop());
  const showDock=()=>{const w=!!document.body.dataset.walk,hp=walk.hasPlayer;viewB.style.display=w&&hp?'flex':'none';meB.style.display=w?'flex':'none';flagB.style.display=w?'flex':'none';if(!w&&T.pop)closePop();viewB.setAttribute('aria-pressed',!walk.third);viewB.style.background=!walk.third?'#f2efe9':'rgba(20,20,22,.6)';viewB.style.color=!walk.third?'#111':'#fff';};
  new MutationObserver(showDock).observe(document.body,{attributes:true,attributeFilter:['data-walk']});showDock();
  function toggleView(){if(!walk.on||!walk.hasPlayer)return false;const on=walk.setThird(!walk.third);hap&&hap(10);toast(on?'Over the shoulder':'First person',1200);showDock();return on;}
  async function goToCharacter(){
    hap&&hap(10);
    if(walk.on){walk.recenter();toast('Camera is back on your character',1400);return true;}
    try{let o=playerObj();if(!o)o=await ensurePlayer();if(!o)return false;if(selectObj)selectObj(o.id);frameObj(o);toast('Your character',1400);bump();return true;}catch(e){toast(String(e&&e.message||e),3500);return false;}
  }
  /* ---- checkpoints ---- */
  const here=()=>{
    if(walk.on&&walk.pos){const p=walk.pos;return {pos:[+p.x.toFixed(3),+p.y.toFixed(3),+p.z.toFixed(3)],yaw:Math.round(((walk.yaw*180/Math.PI)%360+360)%360)};}
    const pl=playerObj();if(pl){const q=pl.holder.position;return {pos:[+q.x.toFixed(3),+q.y.toFixed(3),+q.z.toFixed(3)],yaw:Math.round(((pl.holder.rotation.y*180/Math.PI)+180)%360)};}
    const t=controls.target;return {pos:[+t.x.toFixed(3),0,+t.z.toFixed(3)],yaw:0};
  };
  function add(name,at){
    const h=at||here(),n=S.checkpoints.length+1;
    const cp={id:'cp'+Date.now().toString(36)+n,name:name||('Checkpoint '+n),pos:h.pos,yaw:h.yaw||0};
    S.checkpoints.push(cp);changed();hap&&hap(12);toast('Saved '+cp.name,1600);return cp;
  }
  function find(i){return typeof i==='number'?S.checkpoints[i]:S.checkpoints.find(x=>x.id===i||x.name===i);}
  function go(i){
    const cp=find(i);if(!cp){toast('That checkpoint is gone.',2500);return false;}
    const [x,y,z]=cp.pos;hap&&hap(14);
    if(walk.on){walk.teleport(x,y,z,cp.yaw);if(walk.third)walk.recenter();toast('At '+cp.name,1400);return true;}
    S.start=[x,y,z];S.startYaw=cp.yaw||0;
    const pl=playerObj();if(pl){pl.holder.position.set(x,y,z);pl.holder.rotation.y=((cp.yaw||0)+180)*Math.PI/180;}
    const d=camera.position.distanceTo(controls.target),dist=Math.max(4,Math.min(14,d||6)),a=(cp.yaw||0)*Math.PI/180;
    controls.target.set(x,y+1.2,z);camera.position.set(x+Math.sin(a)*dist,y+dist*.45+1.2,z+Math.cos(a)*dist);controls.update&&controls.update();
    toast(cp.name+' is the start now',1800);bump();return true;
  }
  function next(){if(!S.checkpoints.length){toast('No checkpoints yet. Press K to save one.',2200);return false;}T.idx=((T.idx==null?-1:T.idx)+1)%S.checkpoints.length;return go(T.idx);}
  function remove(i){const cp=find(i);if(!cp)return false;S.checkpoints.splice(S.checkpoints.indexOf(cp),1);changed();return true;}
  function rename(i,name){const cp=find(i);if(!cp||!name)return false;cp.name=String(name).slice(0,40);changed();return true;}
  function changed(){markDirty&&markDirty();T.onChange&&T.onChange();paintPop();if(T.list)T.list();}
  /* ---- popover (while playing) ---- */
  function closePop(){if(T.pop){T.pop.remove();T.pop=null;}}
  function paintPop(){
    if(!T.pop)return;const box=T.pop;box.textContent='';
    const head=mk('div','display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;font:700 12px system-ui,sans-serif;letter-spacing:.06em','CHECKPOINTS');
    const addB=mk('button','min-height:44px;padding:0 14px;border-radius:22px;border:0;background:#f2efe9;color:#111;font:700 12px system-ui,sans-serif;cursor:pointer','Save here');addB.type='button';addB.addEventListener('click',e=>{e.stopPropagation();add();});head.appendChild(addB);box.appendChild(head);
    if(!S.checkpoints.length)box.appendChild(mk('div','font:12px system-ui,sans-serif;opacity:.75;padding:4px 2px','Nothing saved yet. Walk somewhere and press Save here, or K.'));
    S.checkpoints.forEach((cp,i)=>{const row=mk('div','display:flex;gap:6px;align-items:center;margin:4px 0');
      const g=mk('button','flex:1;min-height:44px;text-align:left;padding:0 12px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer',(i+1)+'  '+cp.name);g.type='button';g.addEventListener('click',e=>{e.stopPropagation();T.idx=i;go(i);});
      const d=mk('button','min-height:44px;min-width:44px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#fff;font:600 16px system-ui,sans-serif;cursor:pointer','×');d.type='button';d.setAttribute('aria-label','Delete '+cp.name);d.addEventListener('click',e=>{e.stopPropagation();remove(i);});
      row.append(g,d);box.appendChild(row);});
  }
  function togglePop(){
    if(T.pop){closePop();return;}
    const box=mk('div','position:fixed;z-index:62;top:calc(180px + env(safe-area-inset-top));right:calc(68px + env(safe-area-inset-right));width:min(70vw,280px);max-height:60dvh;overflow:auto;padding:10px;border-radius:22px;border:1px solid rgba(255,255,255,.3);background:rgba(20,20,22,.78);color:#fff;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)');
    box.addEventListener('pointerdown',e=>e.stopPropagation());document.body.appendChild(box);T.pop=box;paintPop();
  }
  /* ---- editor section (World tab) ---- */
  function section(parent,mkEl,mkBtn,mkSec){
    const s=mkSec(parent,'Character and checkpoints');
    s.appendChild(mkEl('div','note','Go to your character, or save places in the scene and jump between them. While playing: V switches first person, C puts the camera back, K saves a checkpoint, N goes to the next.'));
    const row=mkEl('div','chips');
    row.append(mkBtn('Go to character','pri',()=>goToCharacter()),mkBtn('Bring character here','',()=>bringHere()),mkBtn('Save checkpoint','',()=>add()));
    s.appendChild(row);
    const list=mkEl('div','');s.appendChild(list);
    T.list=()=>{list.textContent='';if(!S.checkpoints.length){list.appendChild(mkEl('div','note','No checkpoints yet.'));return;}
      S.checkpoints.forEach((cp,i)=>{const r=mkEl('div','chips');const nm=document.createElement('input');nm.value=cp.name;nm.setAttribute('aria-label','Checkpoint name');nm.style.cssText='flex:1;min-height:44px;min-width:0;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.2));background:transparent;color:inherit;padding:0 10px;font:inherit';
        nm.addEventListener('change',()=>rename(i,nm.value));r.append(nm,mkBtn('Go','',()=>{T.idx=i;go(i);}),mkBtn('Delete','',()=>remove(i)));list.appendChild(r);});};
    T.list();return s;
  }
  function bringHere(){const pl=playerObj();if(!pl){goToCharacter();return false;}const t=controls.target;pl.holder.position.set(t.x,0,t.z);S.start=[t.x,0,t.z];bump();toast('Character moved here, and Play starts here',2000);return true;}
  addEventListener('keydown',e=>{
    if(!walk.on||e.repeat||e.ctrlKey||e.metaKey||e.altKey||(e.target&&e.target.matches&&e.target.matches('input,textarea,select')))return;
    if(e.code==='KeyV')toggleView();else if(e.code==='KeyC')goToCharacter();else if(e.code==='KeyK')add();else if(e.code==='KeyN')next();
  });
  Object.assign(T,{toggleView,goToCharacter,add,go,next,remove,rename,bringHere,section,here,showDock});
  Object.defineProperty(T,'all',{get:()=>S.checkpoints}); // live: opening a project replaces the array
  return T;
}
