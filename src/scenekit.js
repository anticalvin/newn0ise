/* Scene kit for the 3D area: clearer scaling, a Models tab, and layers (the parts of a dropped model).
   Everything here works on plain three objects and writes small JSON into o.meta.layers, so a saved project reopens with the same edits.
   - Scale: a proportion lock (S.scaleLock), numeric X/Y/Z factors and real sizes in metres, quick steps, character heights, and the same
     lock applied to the gizmo (axis handles stay proportional while it is on) and to a floating scale bar for touch.
   - Layers: every node of an imported model as a list: select, show or hide, isolate, rename, move/turn/scale one part, edit its materials.
   - Models: the Sketchfab model browser, mounted inline as a tab. */
import {mountModelBrowser} from './sketchfab.js';
import {layerRecords,searchLayers,visibleLayerRecords,bindLayerActivation} from './layer-search.js';

const AX=['x','y','z'],MIN_S=.001,MAX_S=1000;
const clampS=v=>Math.min(MAX_S,Math.max(MIN_S,v));
const fmt=(v,d=3)=>{const n=+(+v).toFixed(d);return String(n);};
const LOCK_ICON=on=>on?'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/></svg>';

export const CHAR_HEIGHTS=[['Child',1.2],['Teen',1.55],['Average',1.75],['Tall',1.95],['Giant',3]];
export const isCharacter=o=>!!(o&&(o.meta&&(o.meta.player||o.meta.isCharacter)||o.rig||/human|character|player/i.test(o.name||'')));

/* ---- pure helpers (tested without a page) ---- */
export function pathOf(root,n){const idx=[];while(n&&n!==root){const p=n.parent;if(!p)return null;idx.push(p.children.indexOf(n));n=p;}return idx.reverse().join('.');}
export function nodeAt(root,path){if(!path)return root;let n=root;for(const i of path.split('.')){n=n&&n.children[+i];if(!n)return null;}return n;}
/* new scale for one axis. Locked: every axis follows with the same ratio. Free: only that axis. */
export function scaleAxis(cur,axis,v,locked){
  v=clampS(v);const old=cur[axis]||1,out=cur.slice?cur.slice():[...cur];
  const i=typeof axis==='number'?axis:AX.indexOf(axis);
  if(locked){const r=v/(out[i]||1);return out.map(x=>clampS(x*r));}
  out[i]=v;return out;
}
/* the gizmo moved some axes: with the lock on the biggest change wins and the rest follows, so the proportions of the drag start are kept */
export function lockedFromDrag(start,now){
  let best=1,mag=0;for(let i=0;i<3;i++){const r=now[i]/(start[i]||1),m=Math.abs(Math.log(Math.max(1e-9,r)));if(m>mag){mag=m;best=r;}}
  return start.map(x=>clampS(x*best));
}

/* Editor-only reset baselines must never become exported glTF extras or native metadata. */
export function createLayerBaselines(THREE){
  const nodes=new WeakMap(),materials=new WeakMap();
  return {
    node(n){if(!nodes.has(n))nodes.set(n,{name:n.name,vis:n.visible,p:n.position.toArray(),q:n.quaternion.toArray(),s:n.scale.toArray()});return nodes.get(n);},
    material(m){if(!materials.has(m))materials.set(m,{c:m.color?m.color.getHex():null,e:m.emissive?m.emissive.getHex():null,r:m.roughness,m:m.metalness,o:m.opacity,t:m.transparent,ds:m.side===THREE.DoubleSide,w:!!m.wireframe});return materials.get(m);},
    nodePeek:n=>nodes.get(n),materialPeek:m=>materials.get(m)
  };
}

export function createSceneKit(ctx){
  const {THREE,S,tc,overlay,el,btn,sec,chipRow,sliderRow,bump,toast,objById,refreshInspector,applyView,importFiles,setTab,stage}=ctx;
  const markDirty=()=>{try{ctx.markDirty();setTimeout(ctx.uPush,0);}catch(e){}};
  try{S.scaleLock=localStorage.getItem('n0.scalelock')!=='0';}catch(e){S.scaleLock=true;}
  const syncs=[];const addSync=f=>{ctx.addSync(f);syncs.push(f);};
  const lockBtns=new Set();

  /* ---------- number fields ---------- */
  function numField(label,get,set,{step=.01,min=null,max=null,unit=''}={}){
    const w=el('label','nf');const sp=el('span','',label);const i=document.createElement('input');
    i.type='number';i.step=String(step);i.inputMode='decimal';i.setAttribute('aria-label',label);if(min!=null)i.min=min;if(max!=null)i.max=max;
    w.append(sp,i);if(unit)w.appendChild(el('em','',unit));
    const paint=()=>{if(document.activeElement!==i)i.value=fmt(get());};
    const commit=()=>{const v=parseFloat(String(i.value).replace(',','.'));if(isFinite(v)){set(v);}paint();};
    i.addEventListener('change',commit);i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){commit();i.blur();}});
    i.addEventListener('input',()=>{const v=parseFloat(i.value);if(isFinite(v)&&i.dataset.live!=='0')set(v,true);});
    paint();w.sync=paint;return w;
  }
  const triple=(parent,title,fields)=>{const r=el('div','nf3');r.appendChild(el('div','nft',title));fields.forEach(f=>r.appendChild(f));parent.appendChild(r);return r;};

  /* ---------- the proportion lock ---------- */
  function setLock(v){S.scaleLock=!!v;try{localStorage.setItem('n0.scalelock',v?'1':'0');}catch(e){}paintLocks();}
  function paintLocks(){lockBtns.forEach(b=>{if(b.isConnected)b._seen=true;else if(b._seen){lockBtns.delete(b);return;}b.setAttribute('aria-pressed',S.scaleLock);b.querySelector('.lt')&&(b.querySelector('.lt').textContent=S.scaleLock?'Proportions locked':'Free stretch');const ic=b.querySelector('.li');if(ic)ic.innerHTML=LOCK_ICON(S.scaleLock);b.title=S.scaleLock?'Locked: every axis scales together. Tap to stretch one axis.':'Unlocked: each axis scales on its own. Tap to keep proportions.';});}
  function lockButton(compact){
    const b=el('button','lockbtn'+(compact?' compact':''));b.type='button';b.innerHTML='<span class="li"></span>'+(compact?'':'<span class="lt"></span>');
    b.setAttribute('aria-label','Lock proportions');b.addEventListener('click',()=>setLock(!S.scaleLock));lockBtns.add(b);paintLocks();return b;
  }

  /* ---------- scale one object ---------- */
  function localSize(h){const r=h.rotation.clone();h.rotation.set(0,0,0);h.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(h);h.rotation.copy(r);h.updateMatrixWorld(true);return b.isEmpty()?new THREE.Vector3(1,1,1):b.getSize(new THREE.Vector3());}
  const setScaleArr=(h,a)=>{h.scale.set(a[0],a[1],a[2]);h.updateMatrixWorld(true);bump();};
  function multiply(h,r){setScaleArr(h,h.scale.toArray().map(x=>clampS(x*r)));markDirty();}
  function setHeight(h,m){const sz=localSize(h);if(sz.y>1e-6)multiply(h,m/sz.y);}

  /* 100% is the size the model was added at */
  const base=h=>{if(!h.userData._s0)h.userData._s0=h.scale.clone();return h.userData._s0;};
  const rel=(h,a)=>h.scale[a]/(base(h)[a]||1);
  function scalePanel(parent,o){
    syncs.length=0;const h=o.holder,s=sec(parent,'Scale',o.name);s.classList.add('scalesec');
    const top=el('div','scaletop');top.append(lockButton(false));
    const tool=el('button','chip','Scale handles');tool.type='button';tool.setAttribute('aria-pressed',S.gizmo==='scale');
    tool.addEventListener('click',()=>{S.pivot=false;S.gizmo=S.gizmo==='scale'?null:'scale';if(S.gizmo){tc.attach(h);tc.setMode('scale');}else tc.detach();bump();refreshInspector();});
    top.appendChild(tool);s.appendChild(top);
    s.appendChild(el('div','note','Locked keeps the shape and scales every axis together. Unlock to stretch one axis. The handles on the model follow the same lock.'));
    base(h);
    addSync(sliderRow(s,'All axes',()=>rel(h,'x'),v=>{const r=v*base(h).x/(h.scale.x||1);if(isFinite(r)&&r>0)multiply(h,r);},.05,6,.01,v=>Math.round(v*100)+'%').sync);
    const f=AX.map(a=>numField(a.toUpperCase(),()=>rel(h,a),(v,live)=>{if(v<=0)return;setScaleArr(h,scaleAxis(h.scale.toArray(),a,v*base(h)[a],S.scaleLock));if(!live)markDirty();syncAll();},{step:.01,min:MIN_S,unit:'×'}));
    triple(s,'Scale',f);f.forEach(x=>addSync(x.sync));
    const sizeF=AX.map((a,i)=>numField(['W','H','D'][i],()=>localSize(h)[a],(v,live)=>{if(v<=0)return;const cur=localSize(h)[a];if(cur<1e-6)return;const k=v/cur;setScaleArr(h,scaleAxis(h.scale.toArray(),a,h.scale[a]*k,S.scaleLock));if(!live)markDirty();syncAll();},{step:.05,min:.001,unit:'m'}));
    triple(s,'Size in metres',sizeF);sizeF.forEach(x=>addSync(x.sync));
    const q=el('div','chips');
    [['½',.5],['−10%',.9],['+10%',1.1],['×2',2]].forEach(([l,k])=>{const b=btn(l,'',()=>{multiply(h,k);syncAll();});b.setAttribute('aria-label','Scale by '+l);q.appendChild(b);});
    q.appendChild(btn('Reset 100%','',()=>{setScaleArr(h,base(h).toArray());markDirty();syncAll();}));s.appendChild(q);
    if(isCharacter(o)){
      s.appendChild(el('div','note','Character height. This sizes the whole character in the world; everything else keeps its size.'));
      const c=el('div','chips');CHAR_HEIGHTS.forEach(([l,m])=>{const b=btn(l+' '+m+' m','',()=>{setHeight(h,m);syncAll();});c.appendChild(b);});s.appendChild(c);
    }
    return s;
  }
  const syncAll=()=>{syncs.forEach(f=>{try{f();}catch(e){}});scaleBar.update();};

  /* ---------- gizmo: keep proportions while locked ---------- */
  let dragStart=null;
  tc.addEventListener('dragging-changed',e=>{const h=tc.object;dragStart=e.value&&h&&tc.mode==='scale'?h.scale.toArray():null;if(!e.value)markDirty();});
  tc.addEventListener('objectChange',()=>{
    const h=tc.object;if(!h||tc.mode!=='scale'||!h.userData||h.userData.objId==null)return;
    if(S.scaleLock&&dragStart){const n=lockedFromDrag(dragStart,h.scale.toArray());h.scale.set(n[0],n[1],n[2]);}
    else{h.scale.set(clampS(h.scale.x),clampS(h.scale.y),clampS(h.scale.z));}
    bump();try{syncAll();}catch(e){}
  });

  /* ---------- floating scale bar (touch and mouse) ---------- */
  const scaleBar=(()=>{
    const bar=el('div','scalebar glass');bar.id='scalebar';bar.hidden=true;bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Scale');
    const lock=lockButton(true);const read=el('button','sbread','100%');read.type='button';read.title='Tap to reset to 100%';
    const mk=(t,l,fn)=>{const b=el('button','sbb',t);b.type='button';b.setAttribute('aria-label',l);b.addEventListener('click',fn);return b;};
    const cur=()=>{const o=objById(S.sel);return o||null;};
    const minus=mk('−','Smaller',()=>{const o=cur();if(o){multiply(o.holder,1/1.1);syncAll();}});
    const plus=mk('+','Bigger',()=>{const o=cur();if(o){multiply(o.holder,1.1);syncAll();}});
    read.addEventListener('click',()=>{const o=cur();if(o){setScaleArr(o.holder,base(o.holder).toArray());markDirty();syncAll();}});
    bar.append(lock,minus,read,plus);(stage||document.body).appendChild(bar);
    return {el:bar,update(){const o=cur(),on=!!o&&S.gizmo==='scale'&&!S.walk;bar.hidden=!on;if(!on)return;const h=o.holder,rx=rel(h,'x'),ry=rel(h,'y'),rz=rel(h,'z'),u=Math.abs(rx-ry)<1e-3&&Math.abs(ry-rz)<1e-3;read.textContent=u?Math.round(rx*100)+'%':fmt(rx,2)+' · '+fmt(ry,2)+' · '+fmt(rz,2);}};
  })();

  /* ================= LAYERS ================= */
  const inspection=ctx.inspection;
  const lay={sel:null,open:new Set(),host:null,o:null,matIdx:0,boxH:null,query:'',page:0,treePage:0,root:null};
  // Opening/choosing a layer is inspection, not a change to glTF extras.
  const baselines=createLayerBaselines(THREE);
  const L=o=>{o.meta=o.meta||{};return o.meta.layers||(o.meta.layers={});};
  const E=(o,p)=>{const l=L(o);return l[p]||(l[p]={});};
  const zero=baselines.node;
  const matOf=n=>{const m=n.userData&&n.userData._mat||n.material;return Array.isArray(m)?m:m?[m]:[];};
  const isBone=n=>n.isBone;
  const hasLayers=o=>o&&o.kind==='mesh'&&o.root&&!(o.meta&&(o.meta.build||o.meta.garm||o.meta.form||o.meta.sigil||o.meta.n0w));
  function nodesOf(o){const out=[];const walk=(n,d)=>{if(isBone(n))return;out.push({n,d,path:pathOf(o.root,n)});n.children.forEach(c=>walk(c,d+1));};
    if(o.root.children.length||o.root.isMesh)walk(o.root,0);return out;}
  const kids=n=>n.children.filter(c=>!isBone(c));
  const meshCount=o=>{let k=0;o.root.traverse(n=>{if(n.isMesh)k++;});return k;};
  function materialCount(o){const s=new Set();o.root.traverse(n=>{if(n.isMesh)matOf(n).forEach(m=>s.add(m));});return s.size;}

  /* Eye state is document state; part solo is an independent render scope. */
  function applyVis(o){
    const walk=n=>{const p=pathOf(o.root,n),e=L(o)[p];if(n.userData._base==null)n.userData._base=n.visible;
      n.visible=(e&&e.vis===false?false:n.userData._base!==false);n.children.forEach(walk);};
    walk(o.root);inspection.prune(S.objs);bump();
  }
  function setNodeVis(o,n,v){const p=pathOf(o.root,n);zero(n);const e=E(o,p);if(v){delete e.vis;}else e.vis=false;if(n.userData._base==null)n.userData._base=true;applyVis(o);markDirty();}

  function applyTransformEdit(n,e){if(e.p)n.position.fromArray(e.p);if(e.r)n.rotation.set(e.r[0],e.r[1],e.r[2]);if(e.s)n.scale.fromArray(e.s);n.updateMatrixWorld(true);}
  function saveTransform(o,n){const e=E(o,pathOf(o.root,n));zero(n);e.p=n.position.toArray();e.r=[n.rotation.x,n.rotation.y,n.rotation.z];e.s=n.scale.toArray();n.updateMatrixWorld(true);bump();markDirty();updateBox();}

  /* materials */
  const m0=baselines.material;
  function applyMatEdit(n,idx,e){
    let arr=matOf(n);let m=arr[idx];if(!m)return;
    if(e.u&&!m.userData._unique){const c=m.clone();c.userData={...m.userData,_unique:true};if(Array.isArray(n.userData._mat||n.material)){const a=(n.userData._mat||n.material).slice();a[idx]=c;n.userData._mat=a;}else n.userData._mat=c;if(S.view==='shaded')n.material=n.userData._mat;m=c;}
    m0(m);
    if(e.c!=null&&m.color)m.color.setHex(e.c);if(e.e!=null&&m.emissive)m.emissive.setHex(e.e);
    if(e.r!=null&&'roughness' in m)m.roughness=e.r;if(e.m!=null&&'metalness' in m)m.metalness=e.m;
    if(e.o!=null){m.opacity=e.o;m.transparent=e.o<1||m0(m).t;m.depthWrite=e.o>=1;}
    if(e.ds!=null)m.side=e.ds?THREE.DoubleSide:THREE.FrontSide;if(e.w!=null)m.wireframe=!!e.w;
    m.needsUpdate=true;
  }
  const matUsers=m=>{let k=0;ctx.allRoots().forEach(r=>r.traverse(n=>{if(n.isMesh&&matOf(n).includes(m))k++;}));return k;};
  function editMat(o,n,idx,patch){const p=pathOf(o.root,n),e=E(o,p);e.mat=e.mat||{};const me=e.mat[idx]=e.mat[idx]||{};Object.assign(me,patch);applyMatEdit(n,idx,patch);bump();markDirty();}

  /* restore the saved edits after a project loads (original order: unique copies first, then values) */
  function restore(o,layers){
    if(!layers)return;o.meta=o.meta||{};o.meta.layers=JSON.parse(JSON.stringify(layers));
    for(const [p,e] of Object.entries(o.meta.layers)){const n=nodeAt(o.root,p);if(!n)continue;zero(n);
      if(e.name!=null)n.name=e.name;applyTransformEdit(n,e);
      if(e.mat)for(const [i,me] of Object.entries(e.mat)){applyMatEdit(n,+i,me.u?{...me}:{...me});}}
    applyVis(o);
  }
  function resetAll(o){
    o.root.traverse(n=>{const z=baselines.nodePeek(n);if(z){n.name=z.name;n.position.fromArray(z.p);n.quaternion.fromArray(z.q);n.scale.fromArray(z.s);n.userData._base=z.vis;n.visible=z.vis;}
      matOf(n).forEach(m=>{const z0=baselines.materialPeek(m);if(!z0)return;if(m.color&&z0.c!=null)m.color.setHex(z0.c);if(m.emissive&&z0.e!=null)m.emissive.setHex(z0.e);if(z0.r!=null)m.roughness=z0.r;if(z0.m!=null)m.metalness=z0.m;m.opacity=z0.o;m.transparent=z0.t;m.depthWrite=true;m.side=z0.ds?THREE.DoubleSide:THREE.FrontSide;m.wireframe=z0.w;m.needsUpdate=true;});});
    delete o.meta.layers;inspection.clearPart();bump();markDirty();
  }

  /* selection box for the chosen part, drawn on top like the object's own */
  function dropIso(){if(inspection.clearPart())bump();}
  function clearSel(){dropIso();lay.o=null;lay.sel=null;lay.query='';lay.page=lay.treePage=0;lay.root=null;updateBox();}
  function updateBox(){
    if(lay.boxH){overlay.remove(lay.boxH);lay.boxH.geometry.dispose();lay.boxH=null;}
    const o=lay.o&&objById(lay.o.id);if(!o||!lay.sel)return;const n=nodeAt(o.root,lay.sel);if(!n||n===o.root&&!n.isMesh)return;
    const b=new THREE.BoxHelper(n,0xe9dfcb);b.material.depthTest=false;b.material.transparent=true;b.userData.noView=true;b.renderOrder=999;lay.boxH=b;overlay.add(b);
  }
  function tick(){if(lay.boxH){const o=lay.o&&objById(lay.o.id),n=o&&lay.sel!=null?nodeAt(o.root,lay.sel):null;if(!n){updateBox();return;}lay.boxH.visible=!S.exporting&&!S.walk&&inspection.nodeVisible(o,n);lay.boxH.update();}}

  /* ---------- the panel ---------- */
  function layersPanel(parent,o){
    if(!hasLayers(o)){if(lay.o&&lay.o.id===o.id)updateBox();return null;}
    if(lay.o!==o||lay.root!==o.root){dropIso();lay.sel=null;lay.o=o;lay.root=o.root;lay.matIdx=0;lay.query='';lay.page=lay.treePage=0;lay.open=new Set();{const all=nodesOf(o);all.forEach(x=>{if(all.length<=60||x.d<3)lay.open.add(x.path);});}}
    const nodes=nodesOf(o),mc=meshCount(o);
    const s=sec(parent,'Layers',mc+' part'+(mc===1?'':'s')+' · '+materialCount(o)+' material'+(materialCount(o)===1?'':'s'));s.classList.add('layersec');
    const listHost=el('div','lhost'),edHost=el('div','led');
    const search=el('div','lsearch'),input=document.createElement('input');
    input.type='search';input.value=lay.query;input.placeholder='Find parts or materials';input.autocomplete='off';input.setAttribute('aria-label','Find parts or materials');
    const clear=btn('Clear','',()=>{input.value='';lay.query='';lay.page=0;renderList(o);input.focus();});clear.type='button';clear.setAttribute('aria-label','Clear part search');
    const status=el('div','note lsearch-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    search.append(input,clear);s.append(search,status,listHost,edHost);
    input.addEventListener('input',()=>{lay.query=input.value;lay.page=0;renderList(o);});
    input.addEventListener('keydown',ev=>{
      ev.stopPropagation();
      if(ev.key==='Escape'&&lay.query){ev.preventDefault();input.value='';lay.query='';lay.page=0;renderList(o);}
      if(ev.key==='Enter'){ev.preventDefault();listHost.querySelector('.lrow .ln')?.focus();}
    });
    s.appendChild(el('div','note',(o.meta&&o.meta.src&&o.meta.src.ext==='glb'?'Edits are saved with the project.':'Edits last while this scene is open. Import a .glb to keep them in the project.')+' Inspecting a part is view only; eye toggles change the saved model.'));
    lay.host={list:listHost,ed:edHost,input,status,clear,o};
    renderList(o);renderEditor(o);updateBox();
    return s;
  }
  const isOpen=p=>lay.open.has(p);
  function renderList(o){
    const {list:host,status,clear,input}=lay.host,active=document.activeElement,oldList=host.querySelector('.llist'),scroll=oldList?.scrollTop||0;
    const activeRow=active?.closest?.('.lrow'),focusPath=activeRow?.dataset.path,focusClass=activeRow&&['lc','le','ln','li'].find(c=>active.classList.contains(c));
    const focusPage=active?.dataset?.layerPage;
    host.innerHTML='';
    const list=el('div','llist');list.setAttribute('role','tree');list.setAttribute('aria-label','Layers of '+o.name);
    const all=layerRecords(o.root,o.name,matOf),searching=!!lay.query.trim();
    const visible=searching?all:visibleLayerRecords(all,lay.open);
    // The ordinary expanded tree is also bounded for wide imports (e.g. thousands
    // of seam/rivet meshes); searching never relies on the visible tree page.
    const page=searchLayers(visible,searching?lay.query:'',searching?lay.page:lay.treePage);
    if(searching)lay.page=page.page;else lay.treePage=page.page;
    clear.disabled=!lay.query;
    status.textContent=searching?(page.total?('Showing '+page.first+'–'+page.last+' of '+page.total+' parts and nodes'):'No matching parts or materials'):(page.pages>1?'Showing '+page.first+'–'+page.last+' of '+page.total+' expanded nodes. ':'')+'Search all names, materials and nested parts. Use # followed by a tree path for an exact match.';
    page.rows.forEach(({n,d,path,name,kind,crumb,materials})=>{
      const e=(o.meta?.layers?.[path]||{}),off=e.vis===false;
      const row=el('div','lrow'+(searching?' lmatch':''));row.style.setProperty('--d',searching?0:d);row.setAttribute('role','treeitem');row.setAttribute('aria-level',searching?1:d+1);row.setAttribute('aria-selected',lay.sel===path);row.dataset.path=path;
      const k=kids(n),fold=!searching&&k.length>0;
      const car=el('button','lc',fold?(isOpen(path)?'▾':'▸'):'');car.type='button';car.tabIndex=fold?0:-1;car.setAttribute('aria-label',fold?(isOpen(path)?'Collapse':'Expand'):'');
      if(fold)car.addEventListener('click',()=>{isOpen(path)?lay.open.delete(path):lay.open.add(path);renderList(o);});else car.disabled=true;
      const eye=el('button','le',off?'○':'◉');eye.type='button';eye.title=off?'Show':'Hide';eye.setAttribute('aria-label',(off?'Show ':'Hide ')+(n.name||'part'));eye.addEventListener('click',()=>{setNodeVis(o,n,off);renderList(o);});
      const nm=el('button','ln');nm.type='button';nm.innerHTML='<span></span><small></small>';nm.querySelector('span').textContent=name;nm.querySelector('small').textContent=kind;
      if(searching){
        let authored=o.vis!==false;for(let a=n;a&&authored;a=a.parent){authored=a.visible!==false;if(a===o.holder)break;}
        const detail=el('span','lcrumb',[crumb,'#'+path,materials.join(', '),authored?'':'Hidden in model'].filter(Boolean).join(' · '));nm.append(detail);
        nm.title=[crumb,name,'#'+path,...materials,authored?'':'Hidden in model'].filter(Boolean).join(' / ');
        nm.setAttribute('aria-label','Select '+name+', '+(crumb?crumb+', ':'')+'tree path '+(path||'root')+(materials.length?', materials '+materials.join(', '):'')+(authored?'':', hidden in model'));
      }
      bindLayerActivation(nm,()=>{if(inspection.part?.object===o&&!inspection.nodeVisible(o,n)){inspection.clearPart();bump();}lay.sel=lay.sel===path?null:path;lay.matIdx=0;renderList(o);renderEditor(o);updateBox();});
      const isolated=inspection.part?.object===o&&inspection.part?.node===n;
      const iso=el('button','li'+(isolated?' on':''),'◎');iso.type='button';iso.title='Temporarily inspect this part (model exports unchanged)';iso.setAttribute('aria-label','Isolate '+(n.name||'part')+(searching?', tree path '+(path||'root'):''));iso.setAttribute('aria-pressed',isolated);
      iso.addEventListener('click',()=>{if(isolated)inspection.clearPart();else if(!inspection.soloPart(o,n)){toast('Show the part and its parents before inspecting it.');return;}bump();renderList(o);});
      row.append(car,eye,nm,iso);list.appendChild(row);
    });
    host.appendChild(list);
    if(page.pages>1){
      const nav=el('div','chips lsearch-nav'),go=(d)=>{if(searching)lay.page+=d;else lay.treePage+=d;renderList(o);listHostScroll();};
      const listHostScroll=()=>{host.querySelector('.llist').scrollTop=0;};
      const prev=btn('Previous','',()=>go(-1)),next=btn('Next','',()=>go(1));
      prev.type=next.type='button';prev.disabled=page.page===0;next.disabled=page.page===page.pages-1;prev.dataset.layerPage='prev';next.dataset.layerPage='next';
      prev.setAttribute('aria-label',searching?'Previous matching parts':'Previous layers');next.setAttribute('aria-label',searching?'Next matching parts':'Next layers');
      nav.append(prev,el('span','note',(page.page+1)+' / '+page.pages),next);host.appendChild(nav);
    }
    const a=el('div','chips');
    a.append(btn('Show all','',()=>{const l=L(o);Object.values(l).forEach(e=>delete e.vis);inspection.clearPart();applyVis(o);renderList(o);markDirty();}),
      btn('Expand all','',()=>{nodesOf(o).forEach(x=>lay.open.add(x.path));lay.treePage=0;renderList(o);}),
      btn('Collapse','',()=>{lay.open=new Set();lay.treePage=0;renderList(o);}),
      btn('Reset layers','',()=>{resetAll(o);renderList(o);renderEditor(o);updateBox();}));
    if(inspection.part?.object===o)a.prepend(btn('Show everything','pri',()=>{inspection.clearPart();bump();renderList(o);}));
    host.appendChild(a);list.scrollTop=scroll;
    // Re-rendering after keyboard activation must not strand focus on <body>.
    if(focusClass){
      const row=[...list.children].find(r=>r.dataset.path===focusPath),control=row?.querySelector('.'+focusClass);
      if(control&&!control.disabled)control.focus({preventScroll:true});else input.focus({preventScroll:true});
    }else if(focusPage){
      const control=host.querySelector('[data-layer-page="'+focusPage+'"]');
      if(control&&!control.disabled)control.focus({preventScroll:true});else host.querySelector('.lrow .ln')?.focus({preventScroll:true});
    }
  }
  function renderEditor(o){
    const host=lay.host.ed;host.innerHTML='';if(lay.sel==null)return;
    const n=nodeAt(o.root,lay.sel);if(!n){lay.sel=null;return;}
    zero(n);const p=lay.sel;
    const head=el('div','lhead');head.appendChild(el('b','','Selected part'));host.appendChild(head);
    const nameRow=el('label','nf wide');nameRow.append(el('span','','Name'));const ni=document.createElement('input');ni.type='text';ni.value=n.name||'';ni.placeholder='Name';ni.setAttribute('aria-label','Layer name');
    ni.addEventListener('keydown',ev=>{ev.stopPropagation();if(ev.key==='Enter')ni.blur();});
    ni.addEventListener('change',()=>{n.name=ni.value.trim();E(o,p).name=n.name;markDirty();renderList(o);});
    nameRow.appendChild(ni);host.appendChild(nameRow);
    const t=el('div','nf-group');host.appendChild(t);
    const lk=lockButton(false);t.appendChild(lk);
    const posF=AX.map(a=>numField(a.toUpperCase(),()=>n.position[a],(v)=>{n.position[a]=v;saveTransform(o,n);},{step:.01}));
    triple(t,'Move',posF);
    const rotF=AX.map(a=>numField(a.toUpperCase(),()=>THREE.MathUtils.radToDeg(n.rotation[a]),(v)=>{n.rotation[a]=THREE.MathUtils.degToRad(v);saveTransform(o,n);},{step:1,unit:'°'}));
    triple(t,'Turn',rotF);
    const sF=AX.map(a=>numField(a.toUpperCase(),()=>n.scale[a],(v)=>{if(v<=0)return;const ns=scaleAxis(n.scale.toArray(),a,v,S.scaleLock);n.scale.set(ns[0],ns[1],ns[2]);saveTransform(o,n);sF.forEach(x=>x.sync());},{step:.01,min:MIN_S,unit:'×'}));
    triple(t,'Scale',sF);
    const qa=el('div','chips');qa.append(btn('Reset part','',()=>{const z=zero(n);n.position.fromArray(z.p);n.quaternion.fromArray(z.q);n.scale.fromArray(z.s);const e=E(o,p);delete e.p;delete e.r;delete e.s;n.updateMatrixWorld(true);bump();markDirty();updateBox();renderEditor(o);}),
      btn('Fit view to part','',()=>{if(ctx.frameBox){const b=new THREE.Box3().setFromObject(n);if(!b.isEmpty())ctx.frameBox(b);}}));host.appendChild(qa);
    if(n.isMesh)materialEditor(host,o,n);
  }
  function materialEditor(host,o,n){
    const arr=matOf(n);if(!arr.length)return;
    if(lay.matIdx>=arr.length)lay.matIdx=0;
    const idx=lay.matIdx,m=arr[idx];m0(m);
    const h=el('div','lhead');h.appendChild(el('b','','Material'));if(m.name)h.appendChild(el('span','',m.name));host.appendChild(h);
    if(arr.length>1)chipRow(host,arr.map((x,i)=>[String(i),x.name||('Material '+(i+1))]),v=>String(lay.matIdx)===v,v=>{lay.matIdx=+v;renderEditor(o);});
    const users=matUsers(m);
    if(users>1){const r=el('div','chips');r.appendChild(el('span','note','Shared by '+users+' parts. Editing changes all of them.'));r.appendChild(btn('Make unique','',()=>{editMat(o,n,idx,{u:1});renderEditor(o);}));host.appendChild(r);}
    const colorRow=(label,get,set)=>{const r=el('div','row');r.innerHTML='<label>'+label+'</label><input type="color" aria-label="'+label+'"><output></output>';const i=r.querySelector('input'),out=r.querySelector('output');i.value=get();out.textContent=i.value;i.addEventListener('input',()=>{out.textContent=i.value;set(parseInt(i.value.slice(1),16));});host.appendChild(r);};
    if(m.color)colorRow('Colour',()=>'#'+m.color.getHexString(),v=>editMat(o,n,idx,{c:v}));
    if(m.emissive)colorRow('Glow',()=>'#'+m.emissive.getHexString(),v=>editMat(o,n,idx,{e:v}));
    if('roughness' in m)sliderRow(host,'Roughness',()=>m.roughness,v=>editMat(o,n,idx,{r:Math.min(1,Math.max(0,v))}),0,1,.01);
    if('metalness' in m)sliderRow(host,'Metalness',()=>m.metalness,v=>editMat(o,n,idx,{m:Math.min(1,Math.max(0,v))}),0,1,.01);
    sliderRow(host,'Opacity',()=>m.opacity,v=>editMat(o,n,idx,{o:Math.min(1,Math.max(0,v))}),0,1,.01);
    const c=el('div','chips');
    const tg=(label,get,key)=>{const b=el('button','chip',label);b.type='button';b.setAttribute('aria-pressed',!!get());b.addEventListener('click',()=>{const v=!get();editMat(o,n,idx,{[key]:v});b.setAttribute('aria-pressed',!!get());});c.appendChild(b);};
    tg('Double-sided',()=>m.side===THREE.DoubleSide,'ds');tg('Wireframe',()=>!!m.wireframe,'w');host.appendChild(c);
    if(m.map)host.appendChild(el('div','note','This material has a colour texture. Colour tints it.'));
  }

  /* ================= MODELS TAB ================= */
  let browser=null;
  function modelsPane(host){
    const s=sec(host,'Models');
    s.appendChild(el('div','note','The same models as Browse models. Search, then Import to put one in the scene.'));
    const row=el('div','chips');
    row.append(btn('Import files','pri',()=>document.querySelector('#file').click()),btn('Edit in Scene','',()=>setTab('scene')));
    const cnt=el('span','badge','');cnt.id='mdlcount';row.appendChild(cnt);s.appendChild(row);
    const mount=el('div','mdlmount');s.appendChild(mount);
    browser=mountModelBrowser(mount,{importFiles,toast,onImported:()=>{try{ctx.afterImport&&ctx.afterImport();}catch(e){}}});
    return {show(){browser&&browser.load();const c=document.getElementById('mdlcount');if(c)c.textContent=S.objs.length+' in scene';}};
  }

  return {scalePanel,layersPanel,restore,tick,modelsPane,scaleBar,setLock,lockButton,numField,applyVis,
    onChange(){scaleBar.update();},hasLayers,resetAll,clearSel,tc,dims:h=>localSize(h),state:lay};
}
