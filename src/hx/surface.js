/* HUMAN runtime: living skin surface state. Visual game simulation, not medical prediction.
   Two kinds of state, both stored in the body's UV space so they stay on the same patch of skin through any pose or expression:
   - marks: localised events (bruise, redness, pressure mark, scar, blemish, tan patch, local dirt/dust smudge, local wet/sweat patch) with a UV centre,
     radius, intensity and age. Each kind has its own time course: bruises go red/purple -> blue -> green -> yellow -> gone over ~2-3 weeks,
     redness and pressure marks fade in minutes, scars never heal (they only mature paler), dirt and dust only leave by washing.
   - fields: coarse UV grids (G x G) for sweat, wetness, dirt and dust. Deposition is weighted per cell (forehead and torso sweat more, upward faces
     catch rain, low parts catch dust); evaporation is exponential with a rate that doubles every 10 C. Integrated with the exact exponential solution,
     so large simulated time steps give the same answer as many small ones.
   The core is plain JS (node-testable); createSurfaceLayer() draws it onto two overlay meshes that share the body's geometry and skeleton. */

export const G=32;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,DAY=86400,MIN=60;
const lerp=(a,b,t)=>a+(b-a)*t;

/* stage tables are [ageDays, r, g, b, alphaScale]; halfLife in seconds for exponential kinds */
export const KINDS={
  bruise:{label:'Bruise',stages:[[0,.55,.1,.14,.85],[1,.36,.1,.3,1],[3,.22,.16,.36,.95],[6,.36,.44,.22,.75],[10,.62,.52,.22,.55],[15,.6,.48,.3,.25],[19,.6,.48,.3,0]],lifeDays:19},
  redness:{label:'Redness',rgb:[.82,.24,.2],halfLife:20*MIN,alpha:.5},
  pressure:{label:'Pressure mark',rgb:[.86,.46,.42],halfLife:8*MIN,alpha:.45},
  scar:{label:'Scar',persistent:true,stages:[[0,.75,.3,.3,.7],[30,.82,.55,.52,.55],[180,.88,.74,.68,.45]]},
  blemish:{label:'Blemish',rgb:[.72,.3,.26],lifeDays:5,alpha:.6},
  tan:{label:'Tan',rgb:[.42,.27,.17],halfLife:20*DAY,alpha:.35},
  dirt:{label:'Dirt',rgb:[.26,.19,.12],washable:true,alpha:.75},
  dust:{label:'Dust',rgb:[.66,.58,.46],washable:true,alpha:.55},
  sweat:{label:'Sweat',wet:true,halfLife:6*MIN},
  wet:{label:'Wet',wet:true,halfLife:10*MIN}
};
const KIND_LIST=Object.keys(KINDS);

/* deterministic per-cell weights so a field never needs a mesh to be testable; createSurfaceLayer replaces them with weights from the real body */
function defaultWeights(seed){const w=new Float32Array(G*G);let a=seed|0;for(let i=0;i<w.length;i++){a=Math.imul(a^a>>>15,2246822507)+i|0;w[i]=.6+.4*((a>>>0)%1000)/1000;}return w;}

export function createSurfaceState(seed=1){
  const d=defaultWeights(seed);
  return {seed,t:0,nextId:1,version:0,marks:[],
    fields:{sweat:new Float32Array(G*G),wet:new Float32Array(G*G),dirt:new Float32Array(G*G),dust:new Float32Array(G*G)},
    weights:{sweat:d,wet:Float32Array.from(d),dust:Float32Array.from(d),dirt:Float32Array.from(d)}};
}

export function addMark(s,{kind='bruise',uv=[.5,.5],radius=.02,intensity=1}={}){
  if(!KINDS[kind])throw new Error('Unknown surface kind '+kind);
  const m={id:s.nextId++,kind,uv:[clamp(uv[0]),clamp(uv[1])],radius:clamp(radius,.002,.2),intensity:clamp(intensity),age:0};
  s.marks.push(m);s.version++;return m;
}

/* life left in 0..1 for a mark, by kind */
function envelope(m){const K=KINDS[m.kind];
  if(K.persistent||K.wet||K.washable)return 1;
  if(K.stages){const life=K.lifeDays*(.75+.35*m.intensity);return m.age/DAY>=life?0:1;}
  if(K.lifeDays){const t=m.age/DAY/K.lifeDays;return t>=1?0:Math.sin(Math.PI*Math.min(1,t*1.6+.15))*(t<.85?1:(1-t)/.15);}
  if(K.halfLife)return Math.pow(.5,m.age/K.halfLife);
  return 1;
}
export function markColor(m){const K=KINDS[m.kind];let rgb=K.rgb||[0,0,0],a=K.alpha??1;
  if(K.stages){/* bruise stages are stretched with intensity: a harder impact lasts longer */
    const st=K.stages,scale=K.persistent?1:(.75+.35*m.intensity),d=m.age/DAY/scale;let i=0;while(i<st.length-2&&d>=st[i+1][0])i++;
    const A=st[i],B=st[i+1],t=clamp((d-A[0])/(B[0]-A[0]||1));rgb=[lerp(A[1],B[1],t),lerp(A[2],B[2],t),lerp(A[3],B[3],t)];a=lerp(A[4],B[4],t);}
  return {rgb,alpha:clamp(a*m.intensity*envelope(m))};
}

/* exact solution of dF/dt = k*(Fss - F) over dt */
const relax=(F,ss,k,dt)=>ss+(F-ss)*Math.exp(-k*dt);

export function stepSurface(s,dt,{sweatRate=0,wetExposure=0,dustExposure=0,temperature=20,wash=0}={}){
  if(!(dt>0))return s;
  const heat=Math.pow(2,(temperature-20)/10),F=s.fields,W=s.weights,lnh=Math.LN2;
  const kSweat=lnh/KINDS.sweat.halfLife*heat,kWet=lnh/KINDS.wet.halfLife*heat;
  for(let i=0;i<G*G;i++){
    /* sweat: steady state = rate x regional weight; wetness: rain/immersion fills fast (tau 20 s), then evaporates; washing wets the skin */
    F.sweat[i]=clamp(relax(F.sweat[i],sweatRate*W.sweat[i],kSweat,dt));
    const wetIn=clamp(Math.max(wetExposure*W.wet[i],wash)),kw=wetIn>0?1/20+kWet:kWet,wss=wetIn>0?wetIn/(1+kWet*20):0;
    F.wet[i]=clamp(relax(F.wet[i],wss,kw,dt));
    /* dust settles over ~10 minutes of exposure, never evaporates; washing removes dust and dirt (tau 5 s) */
    if(dustExposure>0)F.dust[i]=clamp(F.dust[i]+(1-F.dust[i])*(1-Math.exp(-dustExposure*W.dust[i]*dt/600)));
    if(wash>0){const r=Math.exp(-wash*dt/5);F.dust[i]*=r;F.dirt[i]*=r;}
  }
  const keep=[];
  for(const m of s.marks){m.age+=dt;const K=KINDS[m.kind];
    if(K.washable&&wash>0)m.intensity*=Math.exp(-wash*dt/5);
    if(K.wet){m.intensity*=Math.exp(-lnh/K.halfLife*heat*dt);}
    if(!K.persistent&&(envelope(m)<=.002||m.intensity<.003))continue;keep.push(m);}
  s.marks=keep;s.t+=dt;s.version++;return s;
}

/* compact save: marks as rows, fields quantised to bytes (4 x 1 KB), base64; weights are rebuilt from the body, never saved */
const b64=u8=>typeof btoa==='function'?btoa(String.fromCharCode(...u8)):Buffer.from(u8).toString('base64');
const unb64=s=>typeof atob==='function'?Uint8Array.from(atob(s),c=>c.charCodeAt(0)):new Uint8Array(Buffer.from(s,'base64'));
export function serializeSurface(s){
  const f={};for(const k in s.fields){const q=new Uint8Array(G*G);let any=0;for(let i=0;i<q.length;i++){q[i]=Math.round(s.fields[k][i]*255);any|=q[i];}if(any)f[k]=b64(q);}
  return {v:1,seed:s.seed,t:Math.round(s.t),marks:s.marks.map(m=>[KIND_LIST.indexOf(m.kind),+m.uv[0].toFixed(4),+m.uv[1].toFixed(4),+m.radius.toFixed(4),+m.intensity.toFixed(3),Math.round(m.age)]),fields:f};
}
export function deserializeSurface(o,base){
  const s=base||createSurfaceState(o&&o.seed||1);if(!o||o.v!==1)return s;
  s.t=o.t||0;s.marks=(o.marks||[]).filter(r=>KIND_LIST[r[0]]).map(r=>({id:s.nextId++,kind:KIND_LIST[r[0]],uv:[clamp(r[1]),clamp(r[2])],radius:clamp(r[3],.002,.2),intensity:clamp(r[4]),age:Math.max(0,r[5]||0)}));
  for(const k in s.fields){s.fields[k].fill(0);if(o.fields&&o.fields[k]){const q=unb64(o.fields[k]);for(let i=0;i<G*G&&i<q.length;i++)s.fields[k][i]=q[i]/255;}}
  s.version++;return s;
}

/* ---------- THREE layer: two overlays sharing the body's geometry and skeleton ---------- */
export function createSurfaceLayer({THREE,H,size=1024,seed}={}){
  const body=H.body,geo=body.geometry,state=createSurfaceState(seed??((H.S&&H.S.seed)||1));
  const mk=()=>{const c=document.createElement('canvas');c.width=c.height=size;return c;};
  const tintC=mk(),wetC=mk(),tctx=tintC.getContext('2d'),wctx=wetC.getContext('2d');
  const small=document.createElement('canvas');small.width=small.height=G;const sctx=small.getContext('2d'),img=sctx.createImageData(G,G);
  const tintTex=new THREE.CanvasTexture(tintC),wetTex=new THREE.CanvasTexture(wetC);tintTex.colorSpace=THREE.SRGBColorSpace;
  const tint=new THREE.MeshStandardMaterial({map:tintTex,transparent:true,depthWrite:false,roughness:.9,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});
  /* wet layer: black dielectric with water's IOR, additive, specular intensity masked by the wet map's alpha: only highlights where the skin is wet */
  const wet=new THREE.MeshPhysicalMaterial({color:0x000000,roughness:.14,metalness:0,ior:1.33,specularIntensity:1,specularIntensityMap:wetTex,clearcoat:0,
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8});
  const overlay=(mat,name)=>{const m=new THREE.SkinnedMesh(geo,mat);m.name=name;m.frustumCulled=false;m.renderOrder=2;m.bind(H.skeleton,body.bindMatrix);
    m.morphTargetInfluences=body.morphTargetInfluences;m.morphTargetDictionary=body.morphTargetDictionary;body.parent.add(m);return m;};
  const tintMesh=overlay(tint,'SurfaceTint'),wetMesh=overlay(wet,'SurfaceWet');

  /* indexed vertices only (helper geometry is never drawn) */
  const used=new Uint8Array(geo.attributes.position.count);{const ix=geo.index.array;for(let i=0;i<ix.length;i++)used[ix[i]]=1;}
  /* regional deposition weights from the real body in bind space: forehead and torso sweat most, upward faces catch rain, low parts catch dust */
  {const P=geo.attributes.position,N=geo.attributes.normal,UV=geo.attributes.uv;let y0=1e9,y1=-1e9;for(let i=0;i<P.count;i++)if(used[i]){const y=P.getY(i);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    const acc={sweat:new Float32Array(G*G),wet:new Float32Array(G*G),dust:new Float32Array(G*G)},cnt=new Float32Array(G*G);
    for(let i=0;i<P.count;i++){if(!used[i])continue;const u=UV.getX(i),v=UV.getY(i),c=Math.min(G-1,Math.max(0,Math.floor(u*G)))+Math.min(G-1,Math.max(0,Math.floor(v*G)))*G,h=(P.getY(i)-y0)/(y1-y0||1);
      acc.sweat[c]+=h>.88?1:h>.55&&h<.83?.8:h>.83?.6:.25;acc.wet[c]+=.4+.6*Math.max(0,N?N.getY(i):0);acc.dust[c]+=clamp(1.15-h*1.2,.1,1);cnt[c]++;}
    for(const k in acc){const w=state.weights[k];for(let c=0;c<G*G;c++)w[c]=cnt[c]?acc[k][c]/cnt[c]:0;}state.weights.dirt=state.weights.dust;}

  let dirty=true,lastDraw=-1,clock=0,lastVer=-1;
  function drawField(ctx,fn){for(let j=0;j<G;j++)for(let i=0;i<G;i++){const c=i+j*G,o=(i+(G-1-j)*G)*4,[r,g,b,a]=fn(c);img.data[o]=r;img.data[o+1]=g;img.data[o+2]=b;img.data[o+3]=a;}
    sctx.putImageData(img,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(small,0,0,size,size);}
  function redraw(){const F=state.fields;
    tctx.clearRect(0,0,size,size);wctx.clearRect(0,0,size,size);
    /* tint: dirt over dust, plus a slight darkening of wet skin */
    drawField(tctx,c=>{const d=F.dirt[c],u=F.dust[c],w=Math.max(F.wet[c],F.sweat[c]*.6),a=clamp(d*.75+u*.55+w*.12);if(a<.004)return [0,0,0,0];
      const t=(d*.75)/(d*.75+u*.55+w*.12||1),s=(u*.55)/(d*.75+u*.55+w*.12||1);return [255*(.26*t+.66*s+.1*(1-t-s)),255*(.19*t+.58*s+.07*(1-t-s)),255*(.12*t+.46*s+.06*(1-t-s)),255*a];});
    drawField(wctx,c=>[255,255,255,255*clamp(Math.max(F.wet[c],F.sweat[c]*.8))]);
    for(const m of state.marks){const K=KINDS[m.kind],x=m.uv[0]*size,y=(1-m.uv[1])*size,r=m.radius*size;
      if(K.wet){const g=wctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(255,255,255,${m.intensity})`);g.addColorStop(1,'rgba(255,255,255,0)');wctx.fillStyle=g;wctx.fillRect(x-r,y-r,2*r,2*r);continue;}
      const {rgb,alpha}=markColor(m);if(alpha<.003)continue;const col=rgb.map(v=>Math.round(v*255)).join(',');
      /* bruises spread as they age; scars are sharper */
      const rr=m.kind==='bruise'?r*(1+Math.min(.6,m.age/DAY/12)):r,g=tctx.createRadialGradient(x,y,m.kind==='scar'?rr*.5:0,x,y,rr);
      g.addColorStop(0,`rgba(${col},${alpha})`);g.addColorStop(m.kind==='scar'?.9:.55,`rgba(${col},${alpha*.6})`);g.addColorStop(1,`rgba(${col},0)`);tctx.fillStyle=g;tctx.fillRect(x-rr,y-rr,2*rr,2*rr);}
    tintTex.needsUpdate=true;wetTex.needsUpdate=true;dirty=false;lastDraw=clock;lastVer=state.version;}

  /* the nearest drawn body vertex to a world point, in the current pose (skinning and morphs included) */
  const tv=new THREE.Vector3();
  function nearestUV(p){let best=1e9,bi=-1;body.updateMatrixWorld();const P=geo.attributes.position;
    for(let i=0;i<P.count;i++){if(!used[i])continue;body.getVertexPosition(i,tv);tv.applyMatrix4(body.matrixWorld);const d=tv.distanceToSquared(p);if(d<best){best=d;bi=i;}}
    return bi<0?null:{uv:[geo.attributes.uv.getX(bi),geo.attributes.uv.getY(bi)],vertex:bi,dist:Math.sqrt(best)};}
  function addAtUV(uv,{kind='bruise',radius=.018,intensity=1}={}){const m=addMark(state,{kind,uv,radius,intensity});dirty=true;return m;}
  function impactAt(p,{kind='bruise',energy=1}={}){const n=nearestUV(p.isVector3?p:tv.set(p[0],p[1],p[2]).clone());if(!n)return null;
    return addAtUV(n.uv,{kind,radius:.008+.014*clamp(energy,0,2),intensity:clamp(.35+.5*energy)});}
  function update(dt,env={},physio){
    stepSurface(state,dt,{sweatRate:physio?physio.sweatRate:0,wetExposure:env.water||0,dustExposure:env.dust||0,temperature:env.temperature??20,wash:env.wash||0});
    clock+=dt;if((dirty||state.version!==lastVer)&&clock-lastDraw>=.25)redraw();}
  function dispose(){for(const m of [tintMesh,wetMesh])m.parent&&m.parent.remove(m);tint.dispose();wet.dispose();tintTex.dispose();wetTex.dispose();}
  redraw();
  return {state,tint:tintMesh,wet:wetMesh,materials:[tint,wet],impactAt,addAtUV,nearestUV,update,redraw,dispose,
    save:()=>serializeSurface(state),load:o=>{deserializeSurface(o,state);dirty=true;redraw();}};
}
