// Explicit local baseline and native-model diff. The panel never writes scene,
// script, history or export state. A stale result cannot produce a new report.
import {COMPARE_LIMITS,COMPARE_VIEWS,COMPARE_MODES,comparisonBudget,pinComparison,compareRecipes,compareChangedPart,comparisonCell} from './compare-helpers.js';
const CSS=`
.mk-compare{border:1px solid var(--line,#ffffff26);border-radius:12px;padding:0 10px;color:var(--ink,#eee)}
.mk-c-toggle{width:100%;min-height:44px;box-sizing:border-box;padding:12px 0;cursor:pointer;font:650 13px var(--f-ui,system-ui);display:flex;justify-content:space-between;align-items:center;border:0;background:none;color:inherit;text-align:left}
.mk-c-toggle::after{content:'⌄';font-size:16px}.mk-c-toggle[aria-expanded=true]::after{content:'⌃'}
.mk-c-body[hidden],.mk-c-body [hidden]{display:none!important}.mk-c-body{padding:0 0 12px;display:flex;flex-direction:column;gap:8px}
.mk-c-note{font-size:12px;color:var(--mute,#aaa);line-height:1.4;margin:0;overflow-wrap:anywhere}
.mk-c-status.bad{color:#ff8a7a}.mk-c-actions,.mk-c-nav,.mk-c-sides{display:flex;gap:6px;flex-wrap:wrap}.mk-c-actions .btn,.mk-c-nav .btn,.mk-c-sides button{min-height:44px;flex:1}
.mk-c-body input,.mk-c-body select{width:100%;min-width:0;min-height:44px;box-sizing:border-box;padding:8px;border:1px solid var(--line,#ffffff26);border-radius:10px;background:rgba(0,0,0,.26);color:inherit;font:inherit;font-size:16px}
.mk-c-list{max-height:224px;overflow:auto;overscroll-behavior:contain;border:1px solid var(--line,#ffffff26);border-radius:10px;display:flex;flex-direction:column}
.mk-c-list button{min-height:44px;display:flex;gap:8px;align-items:center;justify-content:space-between;text-align:left;padding:7px 9px;background:none;color:inherit;border:0;border-bottom:1px solid var(--line,#ffffff26);font:inherit;cursor:pointer}
.mk-c-list button span{overflow-wrap:anywhere;min-width:0}.mk-c-list button small{flex:none;font-size:10px}
.mk-c-list button[aria-pressed=true],.mk-c-sides button[aria-pressed=true]{background:var(--n-sel,#ffffff22);color:var(--n-on-sel,var(--ink,#eee))}
.mk-c-sides button{background:none;border:1px solid var(--line,#ffffff26);color:inherit;border-radius:10px;font:600 11px var(--f-ui,system-ui);cursor:pointer;overflow-wrap:anywhere}
.mk-c-detail{font-size:12px;border:1px solid var(--line,#ffffff26);border-radius:10px;padding:9px;line-height:1.5;overflow-wrap:anywhere}
.mk-c-detail p{margin:0 0 7px}.mk-c-detail ul{padding-left:17px;margin:0 0 8px}.mk-c-detail li{margin:2px 0}
.mk-c-controls{display:grid;grid-template-columns:1fr 1fr;gap:5px}.mk-c-controls label{font-size:11px;color:var(--mute,#aaa);min-width:0}
.mk-c-picture{width:100%;height:auto;aspect-ratio:1;background:#252528;border:1px solid var(--line,#ffffff26);border-radius:10px}
.mk-compare button:focus-visible,.mk-compare input:focus-visible,.mk-compare select:focus-visible{outline:2px solid var(--accent,#b9d);outline-offset:-2px}
`;
const number=v=>v==null?'—':Number(v).toLocaleString(undefined,{maximumSignificantDigits:7});
const dims=b=>b?b.size.map(x=>number(x*1000)).join(' × ')+' mm':'absent';
const short=v=>{const t=JSON.stringify(v);return t?.length>100?t.slice(0,97)+'…':t??'—';};
const modeNames={lit:'Lit',clay:'Clay',parts:'Parts',normal:'Normals',wire:'Wire',albedo:'Albedo',roughness:'Roughness',metallic:'Metallic',uv:'UV'};
const afterPaint=fn=>requestAnimationFrame(()=>setTimeout(fn,0));

export function createRecipeComparison(host,{el,btn,toast=()=>{},name=()=>''}){
 if(!document.getElementById('mk-compare-css')){const s=document.createElement('style');s.id='mk-compare-css';s.textContent=CSS;document.head.append(s);}
 const root=el('div','mk-compare'),body=el('div','mk-c-body'),toggle=el('button','mk-c-toggle','Compare recipes');toggle.type='button';body.id='mk-compare-body';body.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',body.id);root.append(toggle,body);host.append(root);
 const intro=el('p','mk-c-note','Pin one successful model in this tab, edit its native recipe, then compare. The baseline is temporary; nothing is written to the scene or saved project.');
 const baselineNote=el('p','mk-c-note mk-c-baseline'),status=el('p','mk-c-note mk-c-status'),summary=el('p','mk-c-note mk-c-summary');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const actions=el('div','mk-c-actions'),pin=btn('Pin baseline','',pinNow),clear=btn('Clear baseline','',clearNow),run=btn('Compare current','pri',compareNow);
 pin.type=clear.type=run.type='button';pin.classList.add('mk-c-pin');clear.classList.add('mk-c-clear');run.classList.add('mk-c-run');actions.append(pin,clear,run);
 const query=document.createElement('input');query.type='search';query.setAttribute('aria-label','Find changed part');query.placeholder='Find a changed part';query.autocomplete='off';
 const list=el('div','mk-c-list'),nav=el('div','mk-c-nav'),count=el('span','mk-c-note');count.setAttribute('role','status');
 const prev=btn('Previous','',()=>{state.page--;drawRows();}),next=btn('Next','',()=>{state.page++;drawRows();});prev.type=next.type='button';nav.append(prev,count,next);
 const detail=el('div','mk-c-detail'),controls=el('div','mk-c-controls'),view=document.createElement('select'),mode=document.createElement('select'),render=btn('Render matched view','pri',renderNow),sides=el('div','mk-c-sides'),image=document.createElement('canvas'),caption=el('p','mk-c-note');
 view.setAttribute('aria-label','Comparison angle');mode.setAttribute('aria-label','Comparison channel');for(const v of COMPARE_VIEWS)view.append(new Option(v[0].toUpperCase()+v.slice(1),v));for(const m of COMPARE_MODES)mode.append(new Option(modeNames[m],m));
 for(const [t,c] of [['Angle',view],['Channel',mode]]){const l=el('label','',t);l.append(c);controls.append(l);}render.type='button';render.classList.add('mk-c-render');
 image.className='mk-c-picture';image.width=image.height=COMPARE_LIMITS.cell;image.setAttribute('role','img');image.setAttribute('aria-label','Matched model comparison image');
 for(const [side,label] of [['before','Baseline'],['after','Current'],['difference','Difference']]){const b=el('button','',label);b.type='button';b.dataset.side=side;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{state.side=side;drawImage();});sides.append(b);}
 body.append(intro,baselineNote,actions,status,summary,query,list,nav,detail,controls,render,sides,image,caption);
 const state={baseline:null,current:null,report:null,selected:null,page:0,generation:0,busy:false,picture:null,side:'before'};
 function message(t='',bad=false){status.textContent=t;status.classList.toggle('bad',bad);}
 function invalidate(){state.generation++;state.busy=false;}
 function clearPicture(){state.picture=null;image.hidden=true;sides.hidden=true;caption.hidden=true;}
 function clearReport(){state.report=null;state.selected=null;state.page=0;summary.textContent='';list.replaceChildren();detail.replaceChildren();clearPicture();}
 function update(){
   const a=comparisonBudget(state.current),b=state.baseline,r=state.report,selected=!!state.selected;
   pin.disabled=state.busy||!a.ok||!a.parts;pin.textContent=b?'Replace baseline':'Pin baseline';
   clear.disabled=state.busy||!b;run.disabled=state.busy||!b||!a.ok;run.textContent=state.busy?'Working…':'Compare current';
   baselineNote.textContent=b?'Baseline: '+b.label+' · '+b.budget.parts+' parts · '+number(b.budget.triangles)+' triangles':'No baseline pinned.';
   query.hidden=list.hidden=nav.hidden=!r?.changes.length;detail.hidden=controls.hidden=render.hidden=!selected;
   render.disabled=state.busy||!selected||!a.ok||!b;
   view.disabled=mode.disabled=state.busy;
   sides.hidden=image.hidden=caption.hidden=!state.picture;
 }
 function pinNow(){if(pin.disabled)return;try{invalidate();state.baseline=pinComparison(state.current,name());query.value='';clearReport();message('Baseline pinned. Make your next recipe edit, then compare.');}catch(e){message(e.message,true);}update();}
 function clearNow(){invalidate();state.baseline=null;query.value='';clearReport();message('Baseline cleared.');update();}
 function compareNow(){
   if(run.disabled)return;invalidate();clearReport();state.busy=true;const gen=state.generation;message('Comparing exact mesh and material payloads…');update();
   afterPaint(()=>{if(gen!==state.generation)return;try{
     state.report=compareRecipes(state.baseline,state.current);
     const s=state.report.summary;summary.textContent=s.modified+' modified · '+s.added+' added · '+s.removed+' removed · '+s.unchanged+' unchanged'+(s.possibleRenames?' · '+s.possibleRenames+' possible rename(s)':'')+(state.report.before.unit!==state.report.after.unit?' · units '+state.report.before.unit+' → '+state.report.after.unit:'');
     state.selected=state.report.changes[0]?.name||null;query.value='';message(state.selected?'Choose a changed part to compare details.':'No changed parts found.');drawRows();drawDetail();
   }catch(e){message(e.message,true);}finally{if(gen===state.generation){state.busy=false;update();}}});
 }
 function drawRows(){
   const q=query.value.trim().toLowerCase(),all=(state.report?.changes||[]).filter(c=>!q||c.name.toLowerCase().includes(q)||c.kind.includes(q)),n=COMPARE_LIMITS.page,pages=Math.max(1,Math.ceil(all.length/n));state.page=Math.max(0,Math.min(state.page,pages-1));
   list.replaceChildren();if(!all.length)list.append(el('p','mk-c-note','No matching changed parts.'));
   for(const c of all.slice(state.page*n,state.page*n+n)){const b=el('button');b.type='button';b.dataset.part=c.name;b.setAttribute('aria-pressed',String(c.name===state.selected));b.append(el('span','',c.name),el('small','',c.kind));b.addEventListener('click',()=>{invalidate();state.selected=c.name;clearPicture();drawRows();drawDetail();update();});list.append(b);}
   count.textContent=all.length?((state.page*n+1)+'–'+Math.min(all.length,(state.page+1)*n)+' of '+all.length):'0 matches';prev.disabled=state.page<=0;next.disabled=state.page>=pages-1;
 }
 function drawDetail(){
   detail.replaceChildren();const c=state.report?.changes.find(x=>x.name===state.selected);if(!c)return;
   const head=el('p');head.append(el('strong','',c.name+' · '+c.kind));detail.append(head);
   detail.append(el('p','','Size: '+dims(c.before?.bounds_m)+' → '+dims(c.after?.bounds_m)),el('p','','Triangles: '+number(c.before?.triangles)+' → '+number(c.after?.triangles)+' · vertices: '+number(c.before?.vertices)+' → '+number(c.after?.vertices)));
   if(c.before&&c.after){
     const shift=c.after.bounds_m.centre.map((x,i)=>(x-c.before.bounds_m.centre[i])*1000);
     if(shift.some(x=>Math.abs(x)>0.001))detail.append(el('p','','Centre shift: '+shift.map(number).join(', ')+' mm (X, Y, Z).'));
   }
   if(c.geometry){const g=c.geometry;detail.append(el('p','',g.orderedPayloadChanged?(g.orientedTriangleSetChanged===false?'Ordered mesh changed; oriented triangle set identical.':g.orientedTriangleSetChanged===true?'Oriented triangle set changed.':'Ordered mesh changed; canonical comparison bounded.'):'Ordered positions and indices unchanged.'));
     if(g.orderedVertexDelta)detail.append(el('p','','Paired max vertex delta: '+number(g.orderedVertexDelta.max_m*1000)+' mm (same index buffer).'));}
   if(c.material){const m=c.material,changes=m.definitions.flatMap(x=>x.fields?.map(f=>x.name+'.'+f.field+': '+short(f.before)+' → '+short(f.after))||[x.name+' '+x.kind]);
     detail.append(el('p','',m.faceAppearanceChanged===true?'Resolved material assignments changed.':m.faceAppearanceChanged===false?'Resolved material assignments unchanged.':'Material face correspondence unavailable.'));
     if(changes.length){const ul=el('ul');for(const t of changes.slice(0,8))ul.append(el('li','',t));if(changes.length>8)ul.append(el('li','',('… '+(changes.length-8)+' more in headless --details.')));detail.append(ul);}}
 }
 function renderNow(){
   if(render.disabled)return;invalidate();clearPicture();state.busy=true;const gen=state.generation,part=state.selected,opts={view:view.value,mode:mode.value};message('Rendering matched physical-scale views…');update();
   afterPaint(()=>{if(gen!==state.generation)return;try{state.picture=compareChangedPart(state.baseline,state.current,part,opts);state.side='before';drawImage();message('Matched views ready. Flip between baseline, current and RGB difference.');}catch(e){message(e.message,true);}finally{if(gen===state.generation){state.busy=false;update();}}});
 }
 function drawImage(){
   if(!state.picture)return;const {rgba,width,height}=comparisonCell(state.picture,state.side),meta=state.picture.meta,row=meta.rows[0];image.width=width;image.height=height;image.getContext('2d').putImageData(new ImageData(rgba,width,height),0,0);
   const name=state.side==='before'?'Baseline':state.side==='after'?'Current':'RGB difference';
   image.setAttribute('aria-label',name+' '+state.selected+' matched view');image.dataset.side=state.side;
   caption.textContent=name+' · '+row.view+' · '+modeNames[meta.mode]+' · '+number(meta.verticalSpan_m*1000)+' mm span · '+(row.compared?number(row.changedPixels)+' / '+number(row.pixels)+' changed RGB pixels (not a geometry metric)':'part absent on one side; no RGB metric');
   for(const b of sides.children)b.setAttribute('aria-pressed',String(b.dataset.side===state.side));sides.hidden=image.hidden=caption.hidden=false;
 }
 function setResult(r){
   invalidate();state.current=r?.ok?r:null;clearReport();query.value='';
   const a=comparisonBudget(state.current);
   message(!a.ok?a.reason:state.baseline?'Successful current recipe. Compare against your pinned baseline.':'Pin this successful recipe as a baseline.');
   update();
 }
 toggle.addEventListener('click',()=>{body.hidden=!body.hidden;toggle.setAttribute('aria-expanded',String(!body.hidden));if(!body.hidden)update();});
 query.addEventListener('input',()=>{state.page=0;drawRows();});for(const c of [view,mode])c.addEventListener('change',()=>{invalidate();clearPicture();update();});
 root.addEventListener('keydown',e=>{const b=e.target.closest?.('button');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();if(!e.repeat&&!b.disabled)b.click();}else if(e.target.matches?.('input,select,textarea'))e.stopPropagation();});
 root.addEventListener('keyup',e=>{if(e.target.closest?.('button')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();}else if(e.target.matches?.('input,select,textarea'))e.stopPropagation();});
 setResult(null);
 return {setResult,root,get report(){return state.report;},get baseline(){return state.baseline?{label:state.baseline.label,budget:{...state.baseline.budget}}:null;},get selected(){return state.selected;},get picture(){return state.picture?.meta||null;}};
}
