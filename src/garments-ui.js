/* Garments workspace inside n0ise 3D. One recipe (measurements, fabric, prints) drives the flat pattern canvas, the fitted skinned mesh on the
   character and the texture. The recipe is saved with the project (see projectItem / fromItem) so the garment never depends on this tab. */
import {draftTee,fitTee,bodyProfile,atlasLayout,atlasXY,drawAtlas,normalizeTee,normalizePrint,normalizeText,renderTextImage,skinTransfer,garmentRecipe,validateRecipe,easeLabel,
  TEE_FIELDS,TEE_ADJUST,TEE_DEFAULT,PIECES,PIECE_NAMES,BLENDS,PRINT_FONTS,FINISHES,MAX_PRINT_BYTES,MAX_TEXT,pieceById} from './garment.js';
import {buildCollider,buildCloth,mergeMeshes,smoothSkin} from './cloth.js';
import {FABRICS,FABRIC_IDS,normalizeFabric,clothParams,createFabricMaterial} from './fabric.js';
/* The solver's gravity is scaled to 0.4 g: PBD stretch is not stiff enough for a whole shirt hanging at 9.8 m/s2 and would stretch like rubber.
   This is a tuned look, not a calibrated fabric. */
const GRAV=4,MAX_FRAMES=150,MIN_FRAMES=50;

const BODIES={
  'Male 171':{base:'male',gender:1,stature:171,statureUser:true,age:.5,muscle:.5,weight:.5,prop:.5},
  'Female 160':{base:'female',gender:0,stature:160,statureUser:true,age:.5,muscle:.3,weight:.3,prop:.5},
  'Male 185 broad':{base:'male',gender:1,stature:185,statureUser:true,age:.5,muscle:.85,weight:.65,prop:.5}};
const POSES=[['A-pose','Neutral'],['Relaxed','Relaxed'],['Hands up','Arms up'],['T-pose','T-pose']];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

export function createGarments(c){
  const {THREE,S,registerObject,objById,removeObj,selectObj,bump,el,sec,btn,sliderRow,chipRow,toast,markDirty,pane}=c;
  const G={m:{...TEE_DEFAULT},fabric:normalizeFabric({}),drape:true,prints:[],assets:{},body:'Male 171',bodyS:null,pose:'A-pose',sel:null};
  let H=null,obj=null,mesh=null,draft=null,fit=null,layout=null,tex=null,rtex=null,profile=null,profileKey='',busy=null,refitQ=false,paintQ=false,collider=null,colliderKey='',sim=null,simRaf=0,simInfo={state:'off'},fm=null,drapeWaiters=[];
  const images={},textSig={},atlas=document.createElement('canvas'),ratlas=document.createElement('canvas');atlas.width=atlas.height=ratlas.width=ratlas.height=2048;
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
  /* what the cloth can touch: the body and the trousers, in the rest pose (hair and eyes are left out) */
  function getCollider(){
    const k=bodyKey()+'|'+JSON.stringify(H.S.bottom||{});
    if(collider&&colliderKey===k)return collider;
    const parts=[];H.root.traverse(c=>{if(c.isSkinnedMesh&&c!==mesh&&['Body','Top','Bottom','Suit'].includes(c.name))parts.push({P:c.geometry.attributes.position.array,index:c.geometry.index&&c.geometry.index.array});});
    const mg=mergeMeshes(parts);collider=buildCollider(mg.P,mg.index);colliderKey=k;return collider;
  }

  /* ---- cloth: the fitted garment is the starting point, the solver lets it hang from the shoulders and settle on the body ----
     Phase 1 drapes in the character's rest pose. Phase 2, when the character is posed, drapes again starting from the skinned shape against the
     posed body, then writes the result back to bind space through each vertex's inverse skin matrix, so the posed cloth shows exactly and still
     follows the bones if the pose changes (the next pose re-drapes from the rest drape, never from a previous pose). */
  let rest=null,pinMask=null,phase='rest';
  function stopSim(){if(simRaf)cancelAnimationFrame(simRaf);simRaf=0;sim=null;}
  const params=()=>({...clothParams(G.fabric),gravity:GRAV,iterations:16,limitPasses:10});
  /* the blended skin matrix of every vertex (bone matrices x weights), or its inverse */
  function skinMatrices(inverse){
    H.root.updateMatrixWorld(true);mesh.updateMatrixWorld(true);mesh.skeleton.update();
    const bm=mesh.skeleton.boneMatrices,g=mesh.geometry,si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array,n=g.attributes.position.count,out=new Float32Array(n*16),S=new THREE.Matrix4(),T=new THREE.Matrix4();
    for(let v=0;v<n;v++){S.elements.fill(0);for(let j=0;j<4;j++){const w=sw[v*4+j];if(!w)continue;const o=si[v*4+j]*16;for(let k=0;k<16;k++)S.elements[k]+=bm[o+k]*w;}
      T.multiplyMatrices(mesh.bindMatrixInverse,S).multiply(mesh.bindMatrix);if(inverse)T.invert();out.set(T.elements,v*16);}
    return out;
  }
  const isPosed=()=>{if(!mesh||!H)return false;const M=skinMatrices(false),P=mesh.geometry.attributes.position.array,n=P.length/3;let mx=0;
    for(let v=0;v<n;v+=7){const m=v*16,X=P[v*3],Y=P[v*3+1],Z=P[v*3+2];mx=Math.max(mx,Math.abs(M[m]*X+M[m+4]*Y+M[m+8]*Z+M[m+12]-X),Math.abs(M[m+1]*X+M[m+5]*Y+M[m+9]*Z+M[m+13]-Y),Math.abs(M[m+2]*X+M[m+6]*Y+M[m+10]*Z+M[m+14]-Z));}
    return mx>.004;};
  /* the body and trousers where they are now (posed), as root-local positions */
  function posedCollider(){
    const k=bodyKey()+'|'+G.pose+'|'+JSON.stringify(H.S.bottom||{});if(posedCol&&posedKey===k)return posedCol;
    H.root.updateMatrixWorld(true);const v=new THREE.Vector3(),parts=[];
    H.root.traverse(c=>{if(c.isSkinnedMesh&&c!==mesh&&['Body','Top','Bottom','Suit'].includes(c.name)){c.skeleton.update();const n=c.geometry.attributes.position.count,P=new Float32Array(n*3);for(let i=0;i<n;i++){c.getVertexPosition(i,v);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z;}parts.push({P,index:c.geometry.index&&c.geometry.index.array});}});
    const mg=mergeMeshes(parts);posedCol=buildCollider(mg.P,mg.index);posedKey=k;return posedCol;
  }
  function startSim(){
    stopSim();phase='rest';
    if(!G.drape||!fit||!mesh){simInfo={state:'off'};refreshInfo();settleWaiters();return false;}
    const g=mesh.geometry;pinMask=new Uint8Array(g.attributes.position.count);for(let v=0;v<pinMask.length;v++)pinMask[v]=g.attributes.position.array[v*3+1]>=fit.report.pinY?1:0;
    sim=buildCloth({pos:Float32Array.from(g.attributes.position.array),index:g.index.array,flat:fit.flat,piece:fit.pieceOfVertex},getCollider(),{pinMask,params:params()});
    simInfo={state:'draping',phase:'rest',frames:0};refreshInfo();simRaf=requestAnimationFrame(tickSim);return true;
  }
  /* phase 2: from the rest drape, skinned into the current pose, against the posed body */
  let posedCol=null,posedKey='',Minv=null,xb=null;
  function startPoseSim(){
    stopSim();
    if(!G.drape||!rest||!mesh)return false;
    restore();
    if(!isPosed()){simInfo={...simInfo,state:'done',phase:'rest'};refreshInfo();bump();settleWaiters();return false;}
    phase='pose';const g=mesh.geometry,M=skinMatrices(false),Pb=g.attributes.position.array,n=Pb.length/3,P0=new Float32Array(n*3);
    for(let v=0;v<n;v++){const m=v*16,X=Pb[v*3],Y=Pb[v*3+1],Z=Pb[v*3+2];P0[v*3]=M[m]*X+M[m+4]*Y+M[m+8]*Z+M[m+12];P0[v*3+1]=M[m+1]*X+M[m+5]*Y+M[m+9]*Z+M[m+13];P0[v*3+2]=M[m+2]*X+M[m+6]*Y+M[m+10]*Z+M[m+14];}
    Minv=skinMatrices(true);
    sim=buildCloth({pos:P0,index:g.index.array,flat:fit.flat,piece:fit.pieceOfVertex},posedCollider(),{pinMask,params:params()});xb=new Float32Array(sim.np*3);
    simInfo={state:'draping',phase:'pose',frames:0};refreshInfo();simRaf=requestAnimationFrame(tickSim);return true;
  }
  function restore(){if(!rest||!mesh)return;const g=mesh.geometry;g.attributes.position.array.set(rest.pos);g.attributes.position.needsUpdate=true;g.attributes.normal.array.set(rest.nrm);g.attributes.normal.needsUpdate=true;
    g.attributes.skinIndex.array.set(rest.sidx);g.attributes.skinIndex.needsUpdate=true;g.attributes.skinWeight.array.set(rest.swt);g.attributes.skinWeight.needsUpdate=true;}
  function applySim(){
    const g=mesh.geometry,P=g.attributes.position,N=g.attributes.normal;
    if(phase==='pose'){sim.writeBind(P.array,Minv,xb);sim.normals(N.array,xb);}else{sim.write(P.array);sim.normals(N.array);}
    P.needsUpdate=true;N.needsUpdate=true;bump();
  }
  function finishSim(){
    const g=mesh.geometry;applySim();
    if(phase==='rest'){
      /* skin again for where the cloth ended up, then smooth the weights so a bent joint does not pinch the sleeve */
      const {sidx,swt}=skinTransfer(getProfile(),g.attributes.position.array);smoothSkin(sim,sidx,swt,2,.5);
      g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(sidx,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(swt,4));
      rest={pos:Float32Array.from(g.attributes.position.array),nrm:Float32Array.from(g.attributes.normal.array),sidx:Uint16Array.from(sidx),swt:Float32Array.from(swt)};
    }
    g.computeBoundingSphere();
    const info={state:'done',phase,frames:sim.frames,metrics:sim.metrics(),restFrames:simInfo.restFrames};sim=null;simRaf=0;
    if(phase==='rest'){info.restFrames=info.frames;simInfo=info;if(startPoseSim())return;}
    simInfo=info;bump();refreshInfo();settleWaiters();
  }
  function settleWaiters(){const w=drapeWaiters;drapeWaiters=[];w.forEach(f=>f());}
  function tickSim(){
    simRaf=0;if(!sim)return;
    for(let i=0;i<2;i++)sim.step();applySim();simInfo.frames=sim.frames;
    if(sim.frames>=MAX_FRAMES||(sim.settled&&sim.frames>=MIN_FRAMES)){finishSim();return;}
    simRaf=requestAnimationFrame(tickSim);
  }
  /* the pose changed: the rest drape is kept, the posed drape is redone */
  function poseChanged(){if(!G.drape||!rest||!mesh||simInfo.state==='draping'&&phase==='rest')return;startPoseSim();}
  /* run the whole drape (both phases) at once: tests, and "Drape again" in a hurry */
  function drapeNow(){
    if(!startSim())return simInfo;cancelAnimationFrame(simRaf);simRaf=0;
    for(let ph=0;ph<2&&sim;ph++){while(sim.frames<MAX_FRAMES&&!(sim.settled&&sim.frames>=MIN_FRAMES))sim.step();const was=phase;finishSim();if(was==='pose'||!sim)break;if(simRaf){cancelAnimationFrame(simRaf);simRaf=0;}}
    return simInfo;}
  const whenDraped=()=>new Promise(ok=>{if(simInfo.state!=='draping')ok(simInfo);else drapeWaiters.push(()=>ok(simInfo));});

  /* ---- fitting and painting ---- */
  function rebuild(){
    if(!H)return;
    draft=draftTee(G.m);G.m=draft.measurements;
    const f=fitTee(THREE,H,draft,{profile:getProfile()});
    fit=f;layout=f.layout;
    if(!fm)fm=createFabricMaterial(THREE);
    if(!mesh){
      mesh=new THREE.SkinnedMesh(f.geometry,fm.mat);
      mesh.name='GarmentTee';mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.garment='tee';
      mesh.bind(H.skeleton,new THREE.Matrix4());H.root.add(mesh);
    }else{stopSim();const old=mesh.geometry;mesh.geometry=f.geometry;old.dispose();}
    rest=null;paint();bump();refreshInfo();drawPattern();
    startSim();
  }
  /* typed text is rendered to a picture when its words or style change; the recipe keeps the words, not the pixels */
  function ensureTextImages(){
    for(const pr of G.prints){if(!pr.text)continue;const k='t:'+pr.id,sig=JSON.stringify(pr.text);if(textSig[pr.id]!==sig||!images[k]){images[k]=renderTextImage(pr.text);textSig[pr.id]=sig;}}
    for(const k of Object.keys(textSig))if(!G.prints.some(p=>p.id===k&&p.text)){delete textSig[k];delete images['t:'+k];}
  }
  function paint(){
    if(!draft||!layout)return;
    ensureTextImages();
    drawAtlas(atlas.getContext('2d'),draft,layout,{fabric:G.fabric,prints:G.prints,images,rctx:ratlas.getContext('2d')});
    if(!tex){tex=new THREE.CanvasTexture(atlas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;tex.flipY=true;}
    if(!rtex){rtex=new THREE.CanvasTexture(ratlas);rtex.anisotropy=4;rtex.flipY=true;}
    tex.needsUpdate=true;rtex.needsUpdate=true;
    if(mesh&&fm){fm.apply(G.fabric,{atlasTex:tex,roughTex:rtex});}
    bump();drawPattern();
  }
  const schedule=()=>{if(refitQ)return;refitQ=true;requestAnimationFrame(()=>{refitQ=false;try{rebuild();}catch(e){console.error(e);toast('The garment could not be rebuilt: '+(e.message||e),5000);}});};
  const schedulePaint=()=>{if(paintQ)return;paintQ=true;requestAnimationFrame(()=>{paintQ=false;paint();});};

  /* ---- recipe in, recipe out ---- */
  const snap=()=>JSON.stringify({m:G.m,fabric:G.fabric,drape:G.drape,prints:G.prints,body:G.body,bodyS:H?structuredClone(H.S):G.bodyS,pose:G.pose,sel:G.sel});
  function applySnap(js){
    const d=JSON.parse(js);G.m=d.m;G.fabric=normalizeFabric(d.fabric);G.drape=d.drape!==false;G.prints=d.prints;G.pose=d.pose;G.sel=d.sel;
    const bodyChanged=H&&(d.body!==G.body||JSON.stringify(d.bodyS)!==JSON.stringify(H.S));G.body=d.body;
    if(bodyChanged&&H){H.load(d.bodyS);H.apply().then(()=>{H.outfit().then(()=>{H.pose(G.pose);profile=null;collider=null;schedule();buildUI();});});}
    else{if(H){H.pose(G.pose);if(d.pose!==undefined)poseChanged();}schedule();}
    buildUI();
  }
  function projectItem(o){
    const refs=new Set(G.prints.map(p=>p.asset)),assets={};for(const k of refs)if(G.assets[k])assets[k]=G.assets[k];
    const tr={p:o.holder.position.toArray(),r:[o.holder.rotation.x,o.holder.rotation.y,o.holder.rotation.z],s:o.holder.scale.toArray()};
    return {kind:'garm',name:o.name,tr,vis:o.vis,recipe:garmentRecipe({m:G.m,fabric:G.fabric,drape:G.drape,prints:G.prints,assets}),body:G.body,bodyS:H?structuredClone(H.S):G.bodyS,pose:G.pose};
  }
  async function fromItem(it){
    const v=validateRecipe(it.recipe);if(!v.ok){toast('The garment inside this project could not be read: '+v.errs[0],6000);return null;}
    G.m=normalizeTee(it.recipe.m).m;G.fabric=normalizeFabric(it.recipe.fabric);G.drape=it.recipe.drape!==false;G.assets={...it.recipe.assets};G.prints=it.recipe.prints.map(p=>normalizePrint(p));G.body=BODIES[it.body]?it.body:'Male 171';G.bodyS=it.bodyS||null;G.pose=it.pose||'A-pose';G.sel=G.prints[0]?G.prints[0].id:null;
    if(obj&&obj.holder.parent){removeObj(obj.id);}
    stopSim();H=null;mesh=null;tex=null;rtex=null;profile=null;collider=null;await ensureHuman();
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
  function addText(){
    const pr=normalizePrint({id:'pt'+Math.random().toString(36).slice(2,8),piece:PIECES.front,x:0,y:G.m.length*.62,w:Math.min(26,G.m.chest*.5),text:{s:'Your text',font:'display',weight:700,color:'#111111'}});
    G.prints.push(pr);G.sel=pr.id;paint();buildUI();markDirty&&markDirty();return pr;
  }
  const selPrint=()=>G.prints.find(p=>p.id===G.sel)||null;
  const aspectOf=pr=>{const i=images[pr.asset||('t:'+pr.id)];return i?(i.naturalHeight||i.height)/(i.naturalWidth||i.width):1;};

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
    if(pr&&images[pr.asset||('t:'+pr.id)]){const a=aspectOf(pr),w=pr.w,h=pr.w*a,cs=Math.cos(pr.rot*Math.PI/180),sn=Math.sin(pr.rot*Math.PI/180);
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
    const di=simInfo,dm=di.metrics;
    rows.push(['Drape',di.state==='draping'?'settling'+(di.phase==='pose'?' in this pose':'')+'… frame '+di.frames:di.state==='done'?'settled in '+(di.restFrames||di.frames)+(di.phase==='pose'?' + '+di.frames+' frames (re-draped in this pose)':' frames')+'; fabric stretched '+(dm.meanStrain*100).toFixed(1)+'% on average, '+Math.round(dm.minGap*1000)+' mm clear of the skin at the closest point':'off (shape from the cut only)']);
    ui.info.innerHTML='';rows.forEach(([a,b])=>{const d=el('div','');d.textContent=a+': '+b;ui.info.appendChild(d);});
    ui.warn.innerHTML='';
    const w=[...fit.warnings];if(!w.length)ui.warn.hidden=true;else{ui.warn.hidden=false;w.forEach(x=>{const d=el('div','note');d.textContent=x.msg;ui.warn.appendChild(d);});}
  }
  function buildUI(){
    const p=pane;if(!p)return;p.innerHTML='';ui={sync:[]};
    const s0=sec(p,'Garments · Beta','tee');
    s0.appendChild(el('div','note','A tee drafted from the measurements of one you own, fitted to the character and printed with your artwork. Four measurements give a starting pattern, not an exact copy of the original. The garment is draped by a cloth solver: panels sewn at the seams, hung from the shoulders and settled by gravity and the body.'));
    if(!H){s0.appendChild(btn('Dress a character','pri',async()=>{try{toast('Loading the character…',1500);await ensureHuman();rebuild();buildUI();}catch(e){console.error(e);toast('The character could not be loaded: '+(e.message||e),5000);}}));return;}
    const bodyRow=el('div','chips');const bodyChips=chipRow(s0,Object.keys(BODIES).map(k=>[k,k]),v=>G.body===v,async v=>{G.body=v;G.bodyS=null;H.load({...BODIES[v],top:{style:'none',color:'#ffffff'},suit:{style:'none',color:'#ffffff'}});await H.apply();await H.outfit();H.pose(G.pose);profile=null;collider=null;rebuild();markDirty&&markDirty();});
    s0.insertBefore(el('div','sub','Body'),bodyChips);
    s0.appendChild(el('div','sub','Pose'));chipRow(s0,POSES.map(([k,l])=>[k,l]),v=>G.pose===v,v=>{G.pose=v;H.pose(v);bump();poseChanged();markDirty&&markDirty();});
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
    const sf=sec(p,'Fabric','cloth + material');
    sf.appendChild(el('div','note','A fabric sets how the cloth drapes (stiffness, stretch, friction, thickness) and how it looks (weave or knit relief that follows the grain of each panel, cavity shading, sheen, roughness).'));
    chipRow(sf,FABRIC_IDS.map(k=>[k,FABRICS[k].label]),v=>G.fabric.preset===v,v=>{G.fabric=normalizeFabric({color:G.fabric.color,preset:v,scale:G.fabric.scale,relief:G.fabric.relief});paint();startSim();buildUI();markDirty&&markDirty();});
    {const P=FABRICS[G.fabric.preset];sf.appendChild(el('div','note',P.label+', about '+P.gsm+' g/m². '+({knit:'Knitted: V-shaped stitches in rows.',plain:'Plain weave: threads over and under.',slub:'Slub linen: uneven threads.',twill:'Twill: diagonal ribs.',satin:'Satin: smooth, with a long highlight.',pile:'Pile: soft and napped.'})[P.weave]));}
    const cr=el('div','row');cr.innerHTML='<label>Colour</label><input type="color" style="width:100%;height:28px;border:1px solid var(--line);background:none;padding:0"><output></output>';
    const ci=cr.querySelector('input');ci.value=G.fabric.color;ci.addEventListener('input',()=>{G.fabric={...G.fabric,color:ci.value};schedulePaint();});ci.addEventListener('change',()=>markDirty&&markDirty());sf.appendChild(cr);
    for(const [l,k,lo,hi,st] of [['Roughness','rough',0,1,.01],['Sheen','sheen',0,1,.01],['Weave size','scale',.4,4,.05],['Relief','relief',0,2.5,.05]]){const r=sliderRow(sf,l,()=>G.fabric[k],v=>{G.fabric={...G.fabric,[k]:v};schedulePaint();},lo,hi,st,v=>(+v).toFixed(2));ui.sync.push(r.sync);}
    sf.appendChild(el('div','sub','Drape'));
    const dr=el('div','chips');
    const dOn=el('button','chip','Drape on');dOn.setAttribute('aria-pressed',!!G.drape);dOn.addEventListener('click',()=>{G.drape=!G.drape;if(G.drape)startSim();else{stopSim();simInfo={state:'off'};rebuild();}buildUI();markDirty&&markDirty();});dr.appendChild(dOn);
    dr.appendChild(btn('Drape again','',()=>{rebuild();}));sf.appendChild(dr);
    sf.appendChild(el('div','note','The cloth drapes in the neutral pose first, then drapes again whenever you change the pose, so raised arms pull the sleeves up instead of leaving them hanging. Cloth does not collide with itself, and gravity is scaled down so the shirt does not stretch.'));
    sf.appendChild(el('div','note','Changing the fabric never moves or removes a print.'));
    const sg=sec(p,'Prints','on the fabric');
    const file=document.createElement('input');file.type='file';file.accept='image/png,image/webp,image/jpeg';file.hidden=true;file.addEventListener('change',async()=>{await addPrintFile(file.files[0]);file.value='';});
    sg.append(file,btn('Add a PNG','pri',()=>file.click()),btn('Add text','pri',()=>addText()));
    G.prints.forEach(pr=>{const b=el('button','chip');b.textContent=(G.sel===pr.id?'▾ ':'▸ ')+pr.name+' · '+PIECE_NAMES[pr.piece]; /* textContent: a print name is a file name or typed text, never markup */b.style.margin='4px 0';b.addEventListener('click',()=>{G.sel=G.sel===pr.id?null:pr.id;buildUI();drawPattern();});sg.appendChild(b);
      if(G.sel!==pr.id)return;
      const box=el('div');box.style.cssText='padding:4px 0 8px';
      if(pr.text){const T=pr.text,ta=el('textarea');ta.value=T.s;ta.rows=3;ta.maxLength=MAX_TEXT;ta.setAttribute('aria-label','Text on the garment');ta.style.cssText='width:100%;box-sizing:border-box;min-height:64px;font:inherit;padding:8px;border-radius:10px;border:1px solid var(--line);background:transparent;color:inherit';
        ta.addEventListener('input',()=>{T.s=ta.value;pr.name=(T.s.split('\n')[0]||'Text').slice(0,24);schedulePaint();});ta.addEventListener('change',()=>{buildUI();markDirty&&markDirty();});box.appendChild(ta);
        box.appendChild(el('div','sub','Type'));chipRow(box,Object.entries(PRINT_FONTS).map(([k,v])=>[k,v.l]),v=>T.font===v,v=>{T.font=v;schedulePaint();markDirty&&markDirty();});
        chipRow(box,[['b','Bold'],['r','Regular']],v=>(T.weight===700)===(v==='b'),v=>{T.weight=v==='b'?700:400;schedulePaint();markDirty&&markDirty();});
        chipRow(box,[['left','Left'],['center','Centre'],['right','Right']],v=>T.align===v,v=>{T.align=v;schedulePaint();markDirty&&markDirty();});
        const ti=el('button','chip','Italic');ti.setAttribute('aria-pressed',!!T.italic);ti.addEventListener('click',()=>{T.italic=!T.italic;ti.setAttribute('aria-pressed',T.italic);schedulePaint();markDirty&&markDirty();});box.appendChild(ti);
        const tc=el('div','row');tc.innerHTML='<label>Ink</label><input type="color" style="width:100%;height:28px;border:1px solid var(--line);background:none;padding:0"><output></output>';const tci=tc.querySelector('input');tci.value=T.color;tci.addEventListener('input',()=>{T.color=tci.value;schedulePaint();});tci.addEventListener('change',()=>markDirty&&markDirty());box.appendChild(tc);
        const S2=(l,get,set,lo,hi,st)=>{const r=sliderRow(box,l,get,v=>{set(v);schedulePaint();},lo,hi,st,v=>(+v).toFixed(2));ui.sync.push(r.sync);};S2('Letter space',()=>T.track,v=>{T.track=v;},-.05,.4,.01);S2('Line height',()=>T.lh,v=>{T.lh=v;},.8,2,.05);}
      box.appendChild(el('div','sub','Panel'));chipRow(box,Object.entries(PIECE_NAMES),v=>pr.piece===v,v=>{pr.piece=v;const bb=pieceById(draft,v).bbox;pr.x=clamp(pr.x,bb[0],bb[2]);pr.y=clamp(pr.y,bb[1],bb[3]);schedulePaint();ui.sync.forEach(f=>f());markDirty&&markDirty();});
      const S1=(l,get,set,lo,hi,st,fmt)=>{const r=sliderRow(box,l,get,v=>{set(v);schedulePaint();},lo,hi,st,fmt);ui.sync.push(r.sync);};
      S1('Across',()=>pr.x,v=>{pr.x=v;},-45,45,.1,v=>(+v).toFixed(1)+' cm');S1('Up from hem',()=>pr.y,v=>{pr.y=v;},0,110,.1,v=>(+v).toFixed(1)+' cm');
      S1('Size',()=>pr.w,v=>{pr.w=v;},1,60,.1,v=>(+v).toFixed(1)+' cm');S1('Rotate',()=>pr.rot,v=>{pr.rot=v;},0,360,1,v=>Math.round(v)+'°');S1('Opacity',()=>pr.opacity,v=>{pr.opacity=v;},0,1,.01);
      box.appendChild(el('div','sub','Ink finish'));chipRow(box,Object.entries(FINISHES).map(([k,v])=>[k,v.l]),v=>pr.finish===v,v=>{pr.finish=v;schedulePaint();markDirty&&markDirty();});
      box.appendChild(el('div','sub','Blend'));chipRow(box,Object.keys(BLENDS).map(k=>[k,k[0].toUpperCase()+k.slice(1)]),v=>pr.blend===v,v=>{pr.blend=v;schedulePaint();markDirty&&markDirty();});
      const fl=el('button','chip','Flip');fl.setAttribute('aria-pressed',!!pr.flip);fl.addEventListener('click',()=>{pr.flip=!pr.flip;fl.setAttribute('aria-pressed',pr.flip);schedulePaint();markDirty&&markDirty();});box.appendChild(fl);
      box.appendChild(btn('Delete print','',()=>{G.prints=G.prints.filter(x=>x!==pr);G.sel=null;paint();buildUI();markDirty&&markDirty();}));
      sg.appendChild(box);});
    sg.appendChild(el('div','note','A print belongs to a panel of the pattern and is clipped to it, so it cannot reach the skin, another panel or another garment. The picture and its placement stay editable. Baking it into a texture is the explicit button below.'));
    const sm2=sec(p,'What you can print','your own design');
    for(const [ok,t] of [[1,'PNG, WebP or JPEG up to 4 MB (downscaled to 1536 px). A transparent PNG keeps its transparency, so only the artwork is printed.'],[1,'Type directly: write the words, pick a typeface, weight, colour, spacing. The text stays editable and is never turned into a picture in the file.'],[1,'Move, scale, rotate, flip, opacity and blend per print; the ink finish (matte, soft, plastisol) changes how it catches light.'],[1,'Each print belongs to one panel and is clipped to it. Prints do not wrap across a seam.'],
      [0,'SVG, PDF or AI files: export a PNG first. Not read directly.'],[0,'A print across the front and a sleeve in one piece, or an all-over repeat pattern.'],[0,'Painting on the 3D shirt, or dragging a print on the 3D view: place it on the flat pattern for now.'],[0,'Importing a Studio design straight onto the shirt. Export it as a PNG from Studio and add it here.']]){
      const d=el('div','note');d.textContent=(ok?'Works: ':'Not yet: ')+t;sm2.appendChild(d);}
    sg.appendChild(btn('Export texture (PNG)','',()=>{atlas.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='tee-texture.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);});}));
    refreshInfo();requestAnimationFrame(drawPattern);
  }
  async function open(){buildUI();}
  return {G,open,buildUI,ensureHuman,rebuild:()=>rebuild(),snap,applySnap,projectItem,fromItem,addPrintFile,addText,repaint:()=>paint(),drapeNow,whenDraped,get sim(){return simInfo;},get cloth(){return sim;},
    get human(){return H;},get object(){return obj;},get mesh(){return mesh;},get fit(){return fit;},get draft(){return draft;},get layout(){return layout;},atlas,
    isGarmObject:o=>!!(o&&o.meta&&o.meta.garm),drawPattern,images};
}
