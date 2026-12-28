// Read-only inspection of the *evaluated Model script*, before it is placed.
// The report and orthographic diagnostic image use the same engine as
// N0Model.inspect/photo and the headless CLI. No live-scene or history writes.
import { bbox } from './geom.js';
import { UNIT_M } from './export.js';
import { inspectionReport } from './inspection.js';
import { photo, PHOTO_VIEW_MODES, VIEWS } from './photo.js';

export const INSPECT_PAGE=24, INSPECT_TRI_LIMIT=250000, MACRO_TRI_LIMIT=50000, MACRO_SIZE=384;
const nfmt=n=>Number.isFinite(n)?String(+n.toPrecision(5)):'—';
const metric=n=>!Number.isFinite(n)?'—':Math.abs(n)<1?nfmt(n*1000)+' mm':nfmt(n)+' m';
const tris=p=>p?.mesh?.idx?.length/3||0;
const scaleOf=r=>UNIT_M[r.unit]||1;
const validPart=(r,i)=>r?.ok&&Number.isInteger(i)&&i>=0&&i<r.parts.length&&tris(r.parts[i])>0;
const normal=s=>String(s??'').toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[._/-]+/g,' ').trim();
export function inspectPartPage(result,query='',page=0){
  const terms=normal(query).split(/\s+/).filter(Boolean),parts=result?.ok?result.parts:[];
  const found=[];parts.forEach((p,i)=>{if(terms.every(t=>normal(p.name).includes(t)))found.push({index:i,name:p.name,triangles:tris(p)});});
  const pages=Math.max(1,Math.ceil(found.length/INSPECT_PAGE));page=Math.max(0,Math.min(pages-1,Number.isFinite(page)?Math.floor(page):0));
  return {rows:found.slice(page*INSPECT_PAGE,(page+1)*INSPECT_PAGE),total:found.length,page,pages};
}
export function inspectOne(result,index){
  if(!validPart(result,index))throw new Error('Build a valid part first.');
  const p=result.parts[index],count=tris(p),scale=scaleOf(result),box=bbox(p.mesh);
  if(count>INSPECT_TRI_LIMIT)return {name:p.name,index,partial:true,triangles:count,vertices:p.mesh.pos.length/3,bounds:{min:box.min,max:box.max,target:box.center,size_m:box.size.map(x=>x*scale)},materials:[]};
  // Exact one part, not prefix selectors: a named child must not inflate its parent.
  const q=inspectionReport({...result,parts:[p]},{textureSize:512});
  return {...q.parts[0],index,partial:false,textureSize:q.textureSize};
}
export function macroPlan(result,index,{context=false,triangle=null,mode='lit',view='hero',size=MACRO_SIZE}={}){
  if(!validPart(result,index))throw new Error('Build a valid part first.');
  if(!PHOTO_VIEW_MODES.includes(mode)||!Object.hasOwn(VIEWS,view))throw new Error('Choose a valid view and diagnostic channel.');
  if(!Number.isInteger(size)||size<96||size>MACRO_SIZE)throw new Error('Macro image needs 96–384 pixels.');
  const part=result.parts[index],scope=context?result:{...result,parts:[part]},count=scope.parts.reduce((n,p)=>n+tris(p),0);
  if(count>MACRO_TRI_LIMIT)throw new Error('This '+(context?'context':'part')+' has '+count.toLocaleString()+' triangles. Use 3D Detail or the headless model view for more than '+MACRO_TRI_LIMIT.toLocaleString()+'.');
  const b=bbox(part.mesh),diagonal=Math.hypot(...b.size);let target=b.center.slice(),span=Math.max(1e-9,1.2*diagonal);
  if(triangle!=null){
    const {idx,pos}=part.mesh;
    if(!Number.isInteger(triangle)||triangle<0||triangle>=tris(part))throw new Error('The triangle no longer exists in this result.');
    const xyz=[0,1,2].map(j=>Array.from(pos.slice(idx[triangle*3+j]*3,idx[triangle*3+j]*3+3)));
    target=[0,1,2].map(k=>(xyz[0][k]+xyz[1][k]+xyz[2][k])/3);
    const edge=(a,b)=>Math.hypot(...xyz[a].map((v,k)=>v-xyz[b][k]));
    span=Math.max(1e-9,Math.min(span,Math.max(diagonal*.015,Math.max(edge(0,1),edge(1,2),edge(2,0))*2.5)));
  }
  return {scope,count,part:part.name,triangle,options:{view,mode,target,span,orthographic:true,width:size,height:size,aa:mode==='matte'?2:1,floor:false,transparent:mode!=='matte',...(mode==='matte'?{matte:[part.name]}:{})},span_m:span*scaleOf(result)};
}
export function renderMacro(result,index,opts){
  const plan=macroPlan(result,index,opts),picture=photo(plan.scope,plan.options);
  return {picture,plan};
}
const CSS=`
.mk-inspect{border:1px solid var(--line,#ffffff26);border-radius:12px;padding:0 10px;color:var(--ink,#eee)}
.mk-inspect>.mk-i-toggle{width:100%;min-height:44px;box-sizing:border-box;padding:12px 0;cursor:pointer;font:650 13px var(--f-ui,system-ui);display:flex;justify-content:space-between;align-items:center;border:0;background:none;color:inherit;text-align:left}.mk-inspect>.mk-i-toggle::after{content:'⌄';font-size:16px}.mk-inspect>.mk-i-toggle[aria-expanded=true]::after{content:'⌃'}.mk-inspect>.mk-i-toggle:focus-visible{outline:2px solid var(--accent,#b9d);outline-offset:-2px}
.mk-i-body[hidden]{display:none!important}.mk-i-body{padding:0 0 12px;display:flex;flex-direction:column;gap:8px}
.mk-i-body [hidden]{display:none!important}
.mk-i-body input,.mk-i-body select{width:100%;min-width:0;min-height:44px;box-sizing:border-box;padding:8px;border:1px solid var(--line,#ffffff26);border-radius:10px;background:rgba(0,0,0,.26);color:inherit;font:inherit}
.mk-i-parts{max-height:225px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--line,#ffffff26);border-radius:10px;display:flex;flex-direction:column}
.mk-i-parts button{min-height:44px;display:flex;gap:8px;align-items:center;justify-content:space-between;text-align:left;padding:7px 9px;background:none;color:inherit;border:0;border-bottom:1px solid var(--line,#ffffff26);font:inherit;cursor:pointer}
.mk-i-parts button[aria-pressed=true]{background:var(--n-sel,#ffffff20);color:var(--n-on-sel,var(--ink,#eee))}
.mk-i-parts button span{min-width:0;overflow-wrap:anywhere}
.mk-i-parts button small{flex:none;font-size:10px}
.mk-i-nav,.mk-i-actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.mk-i-nav .btn,.mk-i-actions .btn,.mk-i-modes button,.mk-i-controls .btn{min-height:44px}
.mk-i-nav .btn{flex:1}
.mk-i-info{font-size:12px;color:var(--mute,#aaa);line-height:1.4;margin:0}
.mk-i-report{display:grid;grid-template-columns:minmax(80px,1fr) minmax(0,1.5fr);gap:5px 8px;margin:0;font-size:12px}
.mk-i-report dt{color:var(--mute,#aaa)}.mk-i-report dd{margin:0;overflow-wrap:anywhere;color:var(--ink,#eee)}
.mk-i-materials{display:flex;flex-direction:column;gap:6px;max-height:230px;overflow:auto;overscroll-behavior:contain}
.mk-i-material{border:1px solid var(--line,#ffffff26);border-radius:9px;padding:8px;overflow-wrap:anywhere;font-size:12px}
.mk-i-controls{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.mk-i-controls label{font-size:11px;color:var(--mute,#aaa);min-width:0}
.mk-i-controls select{font-size:12px}
.mk-i-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.mk-i-modes button{white-space:normal;overflow-wrap:anywhere;border:1px solid var(--line,#ffffff26);border-radius:9px;color:inherit;background:none;font:600 11px var(--f-ui,system-ui);cursor:pointer;padding:4px}
.mk-i-modes button[aria-pressed=true]{background:var(--n-sel,#ffffff2b);color:var(--n-on-sel,var(--ink,#eee))}
.mk-i-picture{width:100%;height:auto;aspect-ratio:1/1;background:#252528;border:1px solid var(--line,#ffffff26);border-radius:10px}
.mk-i-body button:focus-visible,.mk-i-body input:focus-visible,.mk-i-body select:focus-visible{outline:2px solid var(--accent,#b9d);outline-offset:-2px}
`;
const option=(value,text)=>{const o=document.createElement('option');o.value=value;o.textContent=text;return o;};
export function createScriptInspector(host,{el,btn,toast=()=>{}}){
  if(!document.getElementById('mk-inspect-css')){const st=document.createElement('style');st.id='mk-inspect-css';st.textContent=CSS;document.head.append(st);}
  const root=el('div','mk-inspect'),body=el('div','mk-i-body'),toggle=el('button','mk-i-toggle','Inspect result');toggle.type='button';body.id='mk-inspect-body';body.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',body.id);root.append(toggle,body);host.append(root);
  const intro=el('p','mk-i-info','Measure one evaluated part, then render a fixed-scale macro. This view never changes the scene or the script.');
  const query=document.createElement('input');query.type='search';query.autocomplete='off';query.setAttribute('aria-label','Find evaluated part');query.placeholder='Find a part by name';
  const list=el('div','mk-i-parts'),nav=el('div','mk-i-nav'),count=el('div','mk-i-info');count.setAttribute('role','status');
  const status=el('p','mk-i-info');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const report=el('dl','mk-i-report'),materials=el('div','mk-i-materials'),matNav=el('div','mk-i-nav'),actions=el('div','mk-i-actions');
  const modeRow=el('div','mk-i-modes'),controls=el('div','mk-i-controls'),image=document.createElement('canvas');image.className='mk-i-picture';image.width=image.height=MACRO_SIZE;image.hidden=true;image.setAttribute('role','img');image.setAttribute('aria-label','Orthographic model diagnostic image');
  const caption=el('p','mk-i-info');caption.hidden=true;
  const state={result:null,index:-1,selectedName:null,page:0,materialPage:0,report:null,generation:0,busy:false,mode:'lit',picture:null};
  const pageText=el('span','mk-i-info');
  const prev=btn('Previous','',()=>{state.page--;drawRows();}),next=btn('Next','',()=>{state.page++;drawRows();});prev.type=next.type='button';nav.append(prev,pageText,next);
  const measure=btn('Measure part','pri',()=>performMeasure());measure.type='button';actions.append(measure);
  const view=document.createElement('select'),target=document.createElement('select'),scope=btn('Nearby context','',()=>{state.context=!state.context;clearPicture();paintControls();}),worst=btn('Worst triangle','',()=>{target.value=String(state.report?.worstTriangles?.[0]?.triangle??'');clearPicture();paintControls();});
  state.context=false;scope.type=worst.type='button';scope.classList.add('mk-i-context');worst.classList.add('mk-i-worst');scope.setAttribute('aria-label','Show nearby model context');worst.setAttribute('aria-label','Focus worst triangle');
  for(const v of ['hero','front','back','right','left','top','bottom'])view.append(option(v,v[0].toUpperCase()+v.slice(1)));
  view.setAttribute('aria-label','Macro angle');target.setAttribute('aria-label','Macro target');target.append(option('','Whole part'));
  for(const [label,control] of [['Angle',view],['Target',target]]){const l=el('label','',label);l.append(control);controls.append(l);}controls.append(scope,worst);
  const modeNames={lit:'Lit',clay:'Clay',parts:'Parts',normal:'Normals',wire:'Wire',albedo:'Albedo',roughness:'Roughness',metallic:'Metallic',uv:'UV',depth:'Depth',matte:'Part matte'};
  for(const mode of PHOTO_VIEW_MODES){const b=el('button','',modeNames[mode]);b.type='button';b.dataset.mode=mode;b.setAttribute('aria-label','Macro '+modeNames[mode]);b.setAttribute('aria-pressed',mode===state.mode);b.addEventListener('click',()=>{state.mode=mode;clearPicture();paintControls();});modeRow.append(b);}
  const render=btn('Render macro','pri',()=>performRender());render.type='button';render.classList.add('mk-i-render');
  controls.addEventListener('change',()=>{clearPicture();paintControls();});
  body.append(intro,query,count,list,nav,actions,status,report,materials,matNav,controls,modeRow,render,image,caption);
  const ownFocus=(b,fn)=>{b.addEventListener('click',fn);b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!e.repeat)fn();}});b.addEventListener('keyup',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();}});};
  function clearPicture(){image.hidden=true;caption.hidden=true;state.picture=null;image.removeAttribute('data-span-m');image.removeAttribute('data-part');}
  function clearReport(){state.report=null;state.materialPage=0;report.replaceChildren();materials.replaceChildren();matNav.replaceChildren();target.replaceChildren(option('','Whole part'));clearPicture();}
  function invalidateJob(){state.generation++;state.busy=false;}
  function choose(i){
    invalidateJob();state.index=i;state.selectedName=state.result?.parts[i]?.name||null;clearReport();status.textContent=state.selectedName?'Selected '+state.selectedName+'. Measure to see its geometry and materials.':'Choose a part.';
    drawRows();paintControls();
  }
  function drawRows(){
    const p=inspectPartPage(state.result,query.value,state.page);state.page=p.page;
    const focused=document.activeElement?.dataset?.partIndex,was=list.contains(document.activeElement);
    list.replaceChildren();for(const row of p.rows){const b=el('button');b.type='button';b.dataset.partIndex=String(row.index);b.setAttribute('aria-label','Inspect '+row.name);b.setAttribute('aria-pressed',row.index===state.index);b.append(el('span','',row.name),el('small','',row.triangles.toLocaleString()+' tris'));ownFocus(b,()=>choose(row.index));list.append(b);}
    count.textContent=state.result?(p.total?p.total.toLocaleString()+' matching parts':'No matching evaluated parts.'):('Build a valid script first.');
    nav.hidden=p.pages<=1;pageText.textContent=(p.page+1)+' / '+p.pages;prev.disabled=p.page===0;next.disabled=p.page===p.pages-1;
    if(was){const same=[...list.children].find(b=>b.dataset.partIndex===focused);(same||query).focus({preventScroll:true});}
  }
  function paintControls(){
    query.disabled=!state.result;measure.disabled=state.busy||!validPart(state.result,state.index);
    const usable=!!state.report;
    controls.hidden=modeRow.hidden=render.hidden=!usable;render.disabled=state.busy||!usable;
    view.disabled=target.disabled=scope.disabled=state.busy;worst.disabled=state.busy||!state.report?.worstTriangles?.length;scope.setAttribute('aria-pressed',String(state.context));
    modeRow.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.mode===state.mode);b.disabled=state.busy;});
  }
  function row(k,v){report.append(el('dt','',k),el('dd','',String(v)));}
  function paintMaterials(){
    const list=state.report?.materials||[],size=12,pages=Math.max(1,Math.ceil(list.length/size));state.materialPage=Math.min(pages-1,Math.max(0,state.materialPage));materials.replaceChildren();matNav.replaceChildren();
    for(const m of list.slice(state.materialPage*size,(state.materialPage+1)*size)){
      const d=el('div','mk-i-material');d.append(el('b','',m.name||('Material '+m.id)),el('p','mk-i-info',m.triangles.toLocaleString()+' tris · '+nfmt(m.area_m2)+' m² · rough '+nfmt(m.roughness)+' · metal '+nfmt(m.metallic)+' · opacity '+nfmt(m.opacity)));
      if(m.anisotropy)d.append(el('p','mk-i-info','Directional finish '+nfmt(m.anisotropy.strength)+' · '+nfmt(m.anisotropy.angle_deg)+'°'));
      if(m.pattern){const p=m.pattern,density=p.estimated_texels_per_m_uv? p.estimated_texels_per_m_uv.map(nfmt).join(' × '):nfmt(p.estimated_texels_per_m);d.append(el('p','mk-i-info',p.kind+' · repeat '+metric(p.repeat_m)+' · bump '+metric(p.bump_m)+' · estimated '+density+' texels/m (512px map, projection estimate)'));}
      else d.append(el('p','mk-i-info','No projected pattern assigned.'));
      materials.append(d);
    }
    if(pages>1){const a=btn('Previous material','',()=>{state.materialPage--;paintMaterials();}),b=btn('Next material','',()=>{state.materialPage++;paintMaterials();});a.type=b.type='button';a.disabled=state.materialPage===0;b.disabled=state.materialPage===pages-1;matNav.append(a,el('span','mk-i-info',(state.materialPage+1)+' / '+pages),b);}
  }
  function paintReport(){
    const r=state.report;report.replaceChildren();row('Part',r.name);row('Dimensions X × Y × Z',r.bounds.size_m.map(metric).join(' × '));row('Triangles',r.triangles.toLocaleString());row(r.partial?'Position entries':'Used vertices',r.vertices.toLocaleString());
    if(r.partial){row('Deep report','Use headless model inspect for >'+INSPECT_TRI_LIMIT.toLocaleString()+' tris.');}
    else{
      row('Topology',r.watertight?(r.inverted?'Closed, inverted winding':'Watertight'):'Open or non-manifold');row('Connected pieces',r.components);row('Boundary / non-manifold edges',r.boundaryEdges+' / '+r.nonManifoldEdges);row('Zero-area / sliver faces',r.zeroArea+' / '+r.sliverTriangles);row('Edge min / max',metric(r.minEdge_m)+' / '+metric(r.maxEdge_m));row('Surface area',nfmt(r.area_m2)+' m²');if(r.volume_m3!=null)row('Volume',nfmt(r.volume_m3)+' m³');
      for(const t of r.worstTriangles)target.append(option(String(t.triangle),'Triangle '+t.triangle+' · quality '+nfmt(t.quality)));
    }
    paintMaterials();
  }
  const afterPaint=fn=>requestAnimationFrame(()=>setTimeout(fn,0));
  function performMeasure(){
    if(measure.disabled)return;invalidateJob();clearReport();state.busy=true;const gen=state.generation;status.textContent='Measuring selected part…';paintControls();
    afterPaint(()=>{if(gen!==state.generation)return;try{state.report=inspectOne(state.result,state.index);paintReport();status.textContent=state.report.partial?'Basic measurements ready. Deep topology is bounded in this panel.':'Measurements ready. Render a fixed-scale diagnostic crop below.';}catch(e){status.textContent=e.message;state.report=null;}finally{if(gen===state.generation){state.busy=false;paintControls();}}});
  }
  function performRender(){
    if(render.disabled)return;invalidateJob();clearPicture();state.busy=true;const gen=state.generation;
    const opts={view:view.value,mode:state.mode,context:state.context,triangle:target.value===''?null:Number(target.value)};
    status.textContent='Rendering diagnostic crop…';paintControls();
    afterPaint(()=>{if(gen!==state.generation)return;try{
      const {picture,plan}=renderMacro(state.result,state.index,opts);const c=image.getContext('2d');image.width=picture.width;image.height=picture.height;
      const rgba=picture.rgba?new Uint8ClampedArray(picture.rgba):new Uint8ClampedArray(picture.width*picture.height*4);
      if(!picture.rgba)for(let i=0,j=0;i<picture.rgb.length;i+=3,j+=4){rgba[j]=picture.rgb[i];rgba[j+1]=picture.rgb[i+1];rgba[j+2]=picture.rgb[i+2];rgba[j+3]=255;}
      c.putImageData(new ImageData(rgba,picture.width,picture.height),0,0);
      state.picture={part:plan.part,span_m:plan.span_m,camera:picture.camera,mode:opts.mode,triangle:plan.triangle,renderedParts:picture.renderedParts};
      image.dataset.spanM=String(plan.span_m);image.dataset.part=plan.part;image.hidden=false;caption.hidden=false;caption.textContent=plan.part+' · '+modeNames[opts.mode]+' · '+metric(plan.span_m)+' vertical span · '+picture.renderedParts.length+' part(s)'+(plan.triangle!=null?' · triangle '+plan.triangle+' location (may be occluded; change angle)':'');status.textContent='Orthographic diagnostic ready.';
    }catch(e){status.textContent=e.message;toast(e.message,4000);}finally{if(gen===state.generation){state.busy=false;paintControls();}}});
  }
  query.addEventListener('input',()=>{state.page=0;drawRows();});query.addEventListener('keydown',e=>e.stopPropagation());
  function setResult(r){
    invalidateJob();clearReport();state.result=r?.ok&&r.parts.length?r:null;state.page=0;
    state.index=state.result?Math.max(0,state.result.parts.findIndex(p=>p.name===state.selectedName)):-1;
    if(state.result)state.selectedName=state.result.parts[state.index].name;
    status.textContent=state.result?'Selected '+state.selectedName+'. Measure to see its geometry and materials.':'Build a current valid script to inspect it.';
    // Keep compact on ordinary builds; inventory is drawn once when opened.
    if(!body.hidden)drawRows();else {list.replaceChildren();count.textContent='Open to choose an evaluated part.';nav.hidden=true;}
    paintControls();
  }
  toggle.addEventListener('click',()=>{body.hidden=!body.hidden;toggle.setAttribute('aria-expanded',String(!body.hidden));if(!body.hidden)drawRows();});
  // Explicit activation keeps panel controls accessible despite editor-wide
  // compare-view/shortcut keys; native click remains available to touch and AT.
  root.addEventListener('keydown',e=>{
    const b=e.target.closest?.('button');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();if(!e.repeat)b.click();}
    else if(e.target.matches?.('input,select,textarea'))e.stopPropagation();
  });
  root.addEventListener('keyup',e=>{
    if(e.target.closest?.('button')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();}
    else if(e.target.matches?.('input,select,textarea'))e.stopPropagation();
  });
  setResult(null);
  return {setResult,root,get selected(){return state.index;},get report(){return state.report;},get picture(){return state.picture;}};
}
