/* Garments workspace inside n0ise 3D. One recipe (measurements, fabric, prints) drives the flat pattern canvas, the fitted skinned mesh on the
   character and the texture. The recipe is saved with the project (see projectItem / fromItem) so the garment never depends on this tab. */
import {draftTee,fitTee,bodyProfile,atlasLayout,atlasXY,drawAtlas,normalizeTee,normalizePrint,garmentRecipe,validateRecipe,easeLabel,
  TEE_FIELDS,TEE_ADJUST,TEE_DEFAULT,PIECES,PIECE_NAMES,BLENDS,MAX_PRINT_BYTES,pieceById} from './garment.js';

const BODIES={
  'Male 171':{base:'male',gender:1,stature:171,statureUser:true,age:.5,muscle:.5,weight:.5,prop:.5},
  'Female 160':{base:'female',gender:0,stature:160,statureUser:true,age:.5,muscle:.3,weight:.3,prop:.5},
  'Male 185 broad':{base:'male',gender:1,stature:185,statureUser:true,age:.5,muscle:.85,weight:.65,prop:.5}};
const POSES=[['A-pose','Neutral'],['Relaxed','Relaxed'],['Hands up','Arms up'],['T-pose','T-pose']];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function createGarments(c){
  const {THREE,S,registerObject,objById,removeObj,selectObj,bump,el,sec,btn,sliderRow,chipRow,toast,markDirty,pane}=c;
  const G={m:{...TEE_DEFAULT},fabric:{color:'#e8e6e1',rough:.85},prints:[],assets:{},body:'Male 171',bodyS:null,pose:'A-pose',sel:null};
  let H=null,obj=null,mesh=null,draft=null,fit=null,layout=null,tex=null,profile=null,profileKey='',busy=null,refitQ=false,paintQ=false;
  const images={},atlas=document.createElement('canvas');atlas.width=atlas.height=2048;
  let ui={};

  /* ---- the character the garment is fitted to ---- */
  async function ensureHuman(){
    if(H)return H;
    if(busy)return busy;
    busy=(async()=>{
      const {createHuman}=await import('./human.js');
      H=await createHuman({THREE,onTex:bump});
      const st={...BODIES[G.body],...(G.bodyS||{}),top:{style:'none',color:'#ffffff'},suit:{style:'none',color:'#ffffff'}};
      H.load(st);await H.apply();await H.outfit();H.pose(G.pose);
      obj=registerObject('Garment model',H.root,'mesh',{fit:true,size:1.8,meta:{garm:true,noAuto:true}});
      return H;
    })();
    try{return await busy;}finally{busy=null;}
  }
  function bodyKey(){return H?H.measure.version+'|'+G.body:'';}
  function getProfile(){const k=bodyKey();if(!profile||profileKey!==k){profile=bodyProfile(THREE,H);profileKey=k;}return profile;}

  /* ---- fitting and painting ---- */
  function rebuild(){
    if(!H)return;
    draft=draftTee(G.m);G.m=draft.measurements;
    const f=fitTee(THREE,H,draft,{profile:getProfile()});
    fit=f;layout=f.layout;
    if(!mesh){
      mesh=new THREE.SkinnedMesh(f.geometry,new THREE.MeshStandardMaterial({roughness:G.fabric.rough,metalness:0,side:THREE.DoubleSide}));
      mesh.name='GarmentTee';mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.garment='tee';
      mesh.bind(H.skeleton,new THREE.Matrix4());H.root.add(mesh);
    }else{const old=mesh.geometry;mesh.geometry=f.geometry;old.dispose();}
    paint();bump();refreshInfo();drawPattern();
  }
  function paint(){
    if(!draft||!layout)return;
    drawAtlas(atlas.getContext('2d'),draft,layout,{fabric:G.fabric,prints:G.prints,images});
    if(!tex){tex=new THREE.CanvasTexture(atlas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;tex.flipY=true;}
    tex.needsUpdate=true;
    if(mesh){mesh.material.map=tex;mesh.material.roughness=G.fabric.rough;mesh.material.needsUpdate=true;}
    bump();drawPattern();
  }
  const schedule=()=>{if(refitQ)return;refitQ=true;requestAnimationFrame(()=>{refitQ=false;try{rebuild();}catch(e){console.error(e);toast('The garment could not be rebuilt: '+(e.message||e),5000);}});};
  const schedulePaint=()=>{if(paintQ)return;paintQ=true;requestAnimationFrame(()=>{paintQ=false;paint();});};

  /* ---- recipe in, recipe out ---- */
  const snap=()=>JSON.stringify({m:G.m,fabric:G.fabric,prints:G.prints,body:G.body,bodyS:H?structuredClone(H.S):G.bodyS,pose:G.pose,sel:G.sel});
  function applySnap(js){
    const d=JSON.parse(js);G.m=d.m;G.fabric=d.fabric;G.prints=d.prints;G.pose=d.pose;G.sel=d.sel;
    const bodyChanged=H&&(d.body!==G.body||JSON.stringify(d.bodyS)!==JSON.stringify(H.S));G.body=d.body;
    if(bodyChanged&&H){H.load(d.bodyS);H.apply().then(()=>{H.outfit().then(()=>{H.pose(G.pose);profile=null;schedule();buildUI();});});}
    else{if(H)H.pose(G.pose);schedule();}
    buildUI();
  }
  function projectItem(o){
    const refs=new Set(G.prints.map(p=>p.asset)),assets={};for(const k of refs)if(G.assets[k])assets[k]=G.assets[k];
    const tr={p:o.holder.position.toArray(),r:[o.holder.rotation.x,o.holder.rotation.y,o.holder.rotation.z],s:o.holder.scale.toArray()};
    return {kind:'garm',name:o.name,tr,vis:o.vis,recipe:garmentRecipe({m:G.m,fabric:G.fabric,prints:G.prints,assets}),body:G.body,bodyS:H?structuredClone(H.S):G.bodyS,pose:G.pose};
  }
  async function fromItem(it){
    const v=validateRecipe(it.recipe);if(!v.ok){toast('The garment inside this project could not be read: '+v.errs[0],6000);return null;}
    G.m=normalizeTee(it.recipe.m).m;G.fabric=it.recipe.fabric;G.assets={...it.recipe.assets};G.prints=it.recipe.prints.map(p=>normalizePrint(p));G.body=BODIES[it.body]?it.body:'Male 171';G.bodyS=it.bodyS||null;G.pose=it.pose||'A-pose';G.sel=G.prints[0]?G.prints[0].id:null;
    if(obj&&obj.holder.parent){removeObj(obj.id);}
    H=null;mesh=null;tex=null;profile=null;await ensureHuman();
    await loadImages();rebuild();
    if(it.tr){obj.holder.position.fromArray(it.tr.p);obj.holder.rotation.set(...it.tr.r);obj.holder.scale.fromArray(it.tr.s);}
    if(it.vis===false){obj.vis=false;obj.holder.visible=false;}
    buildUI();return obj;
  }
  async function loadImages(){
    for(const [id,url] of Object.entries(G.assets)){if(images[id])continue;
      images[id]=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('A print picture could not be decoded.'));i.src=url;});}
  }

  /* ---- prints ---- */
  async function addPrintFile(file){
    if(!file)return;
    if(!/^image\/(png|webp|jpeg)$/.test(file.type)){toast('Use a PNG (transparent works best), WebP or JPEG picture.',5000);return;}
    if(file.size>MAX_PRINT_BYTES){toast('That picture is over 4 MB. Make it smaller and add it again.',5000);return;}
    let bm;try{bm=await createImageBitmap(file);}catch(e){toast('That picture could not be read. Try exporting it as a PNG again.',5000);return;}
    const k=Math.min(1,1536/Math.max(bm.width,bm.height)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(bm.width*k));cv.height=Math.max(1,Math.round(bm.height*k));
    cv.getContext('2d').drawImage(bm,0,0,cv.width,cv.height);
    const id='g'+Math.random().toString(36).slice(2,8),url=cv.toDataURL('image/png');
    G.assets[id]=url;images[id]=cv;
    const pr=normalizePrint({id:'p'+id,name:(file.name||'Graphic').replace(/\.[a-z0-9]+$/i,''),piece:PIECES.front,x:0,y:G.m.length*.6,w:Math.min(18,G.m.chest*.35),asset:id});
    G.prints.push(pr);G.sel=pr.id;paint();buildUI();markDirty&&markDirty();return pr;
  }
  const selPrint=()=>G.prints.find(p=>p.id===G.sel)||null;
  const aspectOf=pr=>{const i=images[pr.asset];return i?(i.naturalHeight||i.height)/(i.naturalWidth||i.width):1;};

  /* ---- flat pattern view (the same atlas the 3D mesh is textured with) ---- */
  function drawPattern(){
    const cv=ui.flat;if(!cv||!draft||!layout)return;
    const dpr=Math.min(2,window.devicePixelRatio||1),W=Math.max(200,cv.clientWidth||340),sz=Math.round(W*dpr);
    if(cv.width!==sz){cv.width=sz;cv.height=sz;}
    const g=cv.getContext('2d'),k=sz/layout.size;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,sz,sz);g.fillStyle='#0f0e0d';g.fillRect(0,0,sz,sz);
    g.drawImage(atlas,0,0,sz,sz);
    g.lineWidth=Math.max(1,dpr);g.strokeStyle='rgba(255,255,255,.55)';g.setLineDash([4*dpr,3*dpr]);
    for(const p of draft.pieces){g.beginPath();p.outline.forEach((q,i)=>{const [x,y]=atlasXY(layout,p.id,q[0],q[1]);i?g.lineTo(x*k,y*k):g.moveTo(x*k,y*k);});g.closePath();g.stroke();}
    g.setLineDash([]);g.font=`${11*dpr}px ui-monospace,monospace`;g.fillStyle='#fff';g.textBaseline='top';
    for(const p of draft.pieces){const r=layout.rects[p.id];g.fillStyle='rgba(15,14,13,.7)';const lw=g.measureText(p.name).width+8*dpr;g.fillRect(r.x*layout.px*k+2,r.y*layout.px*k+2,lw,15*dpr);g.fillStyle='#fff';g.fillText(p.name,r.x*layout.px*k+6,r.y*layout.px*k+4);}
    /* seams: a number at the middle of each sewn edge, the same number on its partner */
    g.textAlign='center';g.textBaseline='middle';g.font=`bold ${10*dpr}px ui-monospace,monospace`;
    draft.seams.forEach((s,i)=>{for(const e of [s.a,s.b]){const p=pieceById(draft,e.piece),ed=p.edges.find(x=>x.id===e.edge),m=ed.pts[Math.floor(ed.pts.length/2)],[x,y]=atlasXY(layout,p.id,m[0],m[1]);
      g.fillStyle='#ff5a1f';g.beginPath();g.arc(x*k,y*k,6*dpr,0,7);g.fill();g.fillStyle='#fff';g.fillText(String(i+1),x*k,y*k+.5*dpr);}});
    const pr=selPrint();
    if(pr&&images[pr.asset]){const a=aspectOf(pr),w=pr.w,h=pr.w*a,cs=Math.cos(pr.rot*Math.PI/180),sn=Math.sin(pr.rot*Math.PI/180);
      const pts=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>atlasXY(layout,pr.piece,pr.x+x*cs-y*sn,pr.y+x*sn+y*cs));
      g.strokeStyle='#ff5a1f';g.lineWidth=2*dpr;g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0]*k,q[1]*k):g.moveTo(q[0]*k,q[1]*k));g.closePath();g.stroke();}
  }
  function flatHit(e){
    const cv=ui.flat,r=cv.getBoundingClientRect(),ax=(e.clientX-r.left)/r.width*layout.size,ay=(e.clientY-r.top)/r.height*layout.size;
    for(const p of draft.pieces){const q=layout.rects[p.id],x0=q.x*layout.px,y0=q.y*layout.px,x1=x0+q.w*layout.px,y1=y0+q.h*layout.px;
      if(ax>=x0&&ax<=x1&&ay>=y0&&ay<=y1)return {piece:p.id,x:ax/layout.px-q.ox,y:q.oy-ay/layout.px};}
    return null;
  }
  function bindFlatDrag(cv){
    let drag=null;
    cv.addEventListener('pointerdown',e=>{const h=flatHit(e),pr=selPrint();if(!h)return;
      const onSel=pr&&pr.piece===h.piece&&Math.hypot(h.x-pr.x,h.y-pr.y)<=Math.max(pr.w,pr.w*aspectOf(pr))*.75;
      if(onSel){drag={dx:pr.x-h.x,dy:pr.y-h.y};cv.setPointerCapture(e.pointerId);e.preventDefault();}
      else{const hit=[...G.prints].reverse().find(p=>p.piece===h.piece&&Math.hypot(h.x-p.x,h.y-p.y)<=p.w*.6);if(hit){G.sel=hit.id;buildUI();drawPattern();}}});
    cv.addEventListener('pointermove',e=>{if(!drag)return;const h=flatHit(e),pr=selPrint();if(!pr)return;
      const p=pieceById(draft,pr.piece),bb=p.bbox,r=layout.rects[pr.piece],cvr=cv.getBoundingClientRect(),ax=(e.clientX-cvr.left)/cvr.width*layout.size,ay=(e.clientY-cvr.top)/cvr.height*layout.size;
      const x=ax/layout.px-r.ox,y=r.oy-ay/layout.px;
      pr.x=clamp(x+drag.dx,bb[0],bb[2]);pr.y=clamp(y+drag.dy,bb[1],bb[3]);schedulePaint();ui.sync&&ui.sync.forEach(f=>f());});
    const end=()=>{if(drag){drag=null;markDirty&&markDirty();}};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
    cv.style.touchAction='none';
  }

  /* ---- panel ---- */
  function refreshInfo(){
    if(!ui.info||!fit)return;
    const r=fit.report,rows=[['This body, around the chest',(r.bodyChestPerimeter*100).toFixed(0)+' cm'],['This tee, around the chest',(r.garmentChestPerimeter*100).toFixed(0)+' cm'],['Fit',r.label+' ('+(r.rawEase>=1?'+':'')+Math.round((r.rawEase-1)*100)+'%)']];
    ui.info.innerHTML='';rows.forEach(([a,b])=>{const d=el('div','');d.textContent=a+': '+b;ui.info.appendChild(d);});
    ui.warn.innerHTML='';
    const w=[...fit.warnings];if(!w.length)ui.warn.hidden=true;else{ui.warn.hidden=false;w.forEach(x=>{const d=el('div','note');d.textContent=x.msg;ui.warn.appendChild(d);});}
  }
  function buildUI(){
    const p=pane;if(!p)return;p.innerHTML='';ui={sync:[]};
    const s0=sec(p,'Garments','tee');
    s0.appendChild(el('div','note','A tee drafted from the measurements of one you own, fitted to the character and printed with your artwork. Four measurements give a starting pattern, not an exact copy of the original. Fabric simulation is not part of this version.'));
    if(!H){s0.appendChild(btn('Dress a character','pri',async()=>{try{toast('Loading the character…',1500);await ensureHuman();rebuild();buildUI();}catch(e){console.error(e);toast('The character could not be loaded: '+(e.message||e),5000);}}));return;}
    const bodyRow=el('div','chips');const bodyChips=chipRow(s0,Object.keys(BODIES).map(k=>[k,k]),v=>G.body===v,async v=>{G.body=v;G.bodyS=null;H.load({...BODIES[v],top:{style:'none',color:'#ffffff'},suit:{style:'none',color:'#ffffff'}});await H.apply();await H.outfit();H.pose(G.pose);profile=null;rebuild();markDirty&&markDirty();});
    s0.insertBefore(el('div','sub','Body'),bodyChips);
    s0.appendChild(el('div','sub','Pose'));chipRow(s0,POSES.map(([k,l])=>[k,l]),v=>G.pose===v,v=>{G.pose=v;H.pose(v);bump();markDirty&&markDirty();});
    ui.info=el('div','note');s0.appendChild(ui.info);
    const sm=sec(p,'Measure a tee');
    sm.appendChild(el('div','note','Finished garment, laid flat. These are the tee’s measurements, not the body’s: the difference is what makes it fitted or oversized.'));
    for(const f of TEE_FIELDS){
      const r=el('div','row');const id='gm_'+f.k;r.innerHTML=`<label for="${id}">${f.l}</label><input id="${id}" type="number" inputmode="decimal" step="0.5" min="${f.min}" max="${f.max}" value="${G.m[f.k]}" style="width:100%"><output>${f.u}</output>`;
      const inp=r.querySelector('input');inp.addEventListener('change',()=>{G.m={...G.m,[f.k]:+inp.value};schedule();markDirty&&markDirty();});sm.appendChild(r);
      sm.appendChild(el('div','note',f.how));
    }
    sm.appendChild(el('div','sub','Fit from this body'));
    const row=el('div','chips');
    [['Fitted',1.07],['Regular',1.14],['Oversized',1.36]].forEach(([l,k])=>row.appendChild(btn(l,'',()=>{const per=bodyProfile?getProfile().chestPerim():1;G.m={...G.m,chest:Math.round(per*k/2*100*2)/2};schedule();buildUI();markDirty&&markDirty();})));
    sm.appendChild(row);sm.appendChild(btn('Starter tee','',()=>{G.m={...TEE_DEFAULT};schedule();buildUI();markDirty&&markDirty();}));
    sm.appendChild(el('div','sub','Shape'));
    for(const f of TEE_ADJUST){const r=sliderRow(sm,f.l,()=>G.m[f.k],v=>{G.m={...G.m,[f.k]:v};schedule();},f.min,f.max,f.u==='cm'?.5:1,v=>(+v).toFixed(f.u==='cm'?1:0)+' '+(f.u==='cm'?'cm':'%'));ui.sync.push(r.sync);}
    ui.warn=el('div','');sm.appendChild(ui.warn);
    const sp=sec(p,'Flat pattern');
    sp.appendChild(el('div','note','The same panels the 3D garment is cut from. Orange dots are seams: the same number sits on the edge it is sewn to. Drag the selected print to move it.'));
    ui.flat=el('canvas','');ui.flat.style.cssText='width:100%;aspect-ratio:1;border-radius:10px;display:block';sp.appendChild(ui.flat);bindFlatDrag(ui.flat);
    const sf=sec(p,'Fabric');
    const cr=el('div','row');cr.innerHTML='<label>Colour</label><input type="color" style="width:100%;height:28px;border:1px solid var(--line);background:none;padding:0"><output></output>';
    const ci=cr.querySelector('input');ci.value=G.fabric.color;ci.addEventListener('input',()=>{G.fabric={...G.fabric,color:ci.value};schedulePaint();});ci.addEventListener('change',()=>markDirty&&markDirty());sf.appendChild(cr);
    sliderRow(sf,'Roughness',()=>G.fabric.rough,v=>{G.fabric={...G.fabric,rough:v};schedulePaint();},0,1,.01);
    sf.appendChild(el('div','note','Changing the fabric never moves or removes a print.'));
    const sg=sec(p,'Prints','on the fabric');
    const file=document.createElement('input');file.type='file';file.accept='image/png,image/webp,image/jpeg';file.hidden=true;file.addEventListener('change',async()=>{await addPrintFile(file.files[0]);file.value='';});
    sg.append(file,btn('Add a PNG','pri',()=>file.click()));
    G.prints.forEach(pr=>{const b=el('button','chip',(G.sel===pr.id?'▾ ':'▸ ')+pr.name+' · '+PIECE_NAMES[pr.piece]);b.style.margin='4px 0';b.addEventListener('click',()=>{G.sel=G.sel===pr.id?null:pr.id;buildUI();drawPattern();});sg.appendChild(b);
      if(G.sel!==pr.id)return;
      const box=el('div');box.style.cssText='padding:4px 0 8px';
      box.appendChild(el('div','sub','Panel'));chipRow(box,Object.entries(PIECE_NAMES),v=>pr.piece===v,v=>{pr.piece=v;const bb=pieceById(draft,v).bbox;pr.x=clamp(pr.x,bb[0],bb[2]);pr.y=clamp(pr.y,bb[1],bb[3]);schedulePaint();ui.sync.forEach(f=>f());markDirty&&markDirty();});
      const S1=(l,get,set,lo,hi,st,fmt)=>{const r=sliderRow(box,l,get,v=>{set(v);schedulePaint();},lo,hi,st,fmt);ui.sync.push(r.sync);};
      S1('Across',()=>pr.x,v=>{pr.x=v;},-45,45,.1,v=>(+v).toFixed(1)+' cm');S1('Up from hem',()=>pr.y,v=>{pr.y=v;},0,110,.1,v=>(+v).toFixed(1)+' cm');
      S1('Size',()=>pr.w,v=>{pr.w=v;},1,60,.1,v=>(+v).toFixed(1)+' cm');S1('Rotate',()=>pr.rot,v=>{pr.rot=v;},0,360,1,v=>Math.round(v)+'°');S1('Opacity',()=>pr.opacity,v=>{pr.opacity=v;},0,1,.01);
      box.appendChild(el('div','sub','Blend'));chipRow(box,Object.keys(BLENDS).map(k=>[k,k[0].toUpperCase()+k.slice(1)]),v=>pr.blend===v,v=>{pr.blend=v;schedulePaint();markDirty&&markDirty();});
      const fl=el('button','chip','Flip');fl.setAttribute('aria-pressed',!!pr.flip);fl.addEventListener('click',()=>{pr.flip=!pr.flip;fl.setAttribute('aria-pressed',pr.flip);schedulePaint();markDirty&&markDirty();});box.appendChild(fl);
      box.appendChild(btn('Delete print','',()=>{G.prints=G.prints.filter(x=>x!==pr);G.sel=null;paint();buildUI();markDirty&&markDirty();}));
      sg.appendChild(box);});
    sg.appendChild(el('div','note','A print belongs to a panel of the pattern and is clipped to it, so it cannot reach the skin, another panel or another garment. The picture and its placement stay editable. Baking it into a texture is the explicit button below.'));
    sg.appendChild(btn('Export texture (PNG)','',()=>{atlas.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='tee-texture.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);});}));
    refreshInfo();requestAnimationFrame(drawPattern);
  }
  async function open(){buildUI();}
  return {G,open,buildUI,ensureHuman,rebuild:()=>rebuild(),snap,applySnap,projectItem,fromItem,addPrintFile,
    get human(){return H;},get object(){return obj;},get mesh(){return mesh;},get fit(){return fit;},get draft(){return draft;},get layout(){return layout;},atlas,
    isGarmObject:o=>!!(o&&o.meta&&o.meta.garm),drawPattern,images};
}
