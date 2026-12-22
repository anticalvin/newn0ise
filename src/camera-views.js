/* Named authoring cameras. Project data only: no canvas pixels, render settings or selection state. */
export const MAX_CAMERA_VIEWS=12;
const LABEL_LEN=40;
const PT_LIMIT=1e7;
const pt=a=>Array.isArray(a)&&a.length===3&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=PT_LIMIT);
const finiteRange=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const labelOf=s=>typeof s==='string'?s.trim().replace(/\s+/g,' ').slice(0,LABEL_LEN):'';

export function readCameraPose(value){
  if(!value||!pt(value.p)||!pt(value.t)||Math.hypot(...value.p.map((x,i)=>x-value.t[i]))<1e-5)return null;
  const near=finiteRange(value.near,.0001,1e6)?value.near:.05;
  const far=finiteRange(value.far,.0002,1e9)&&value.far>near?value.far:Math.max(200,near*2);
  return {p:[...value.p],t:[...value.t],fov:finiteRange(value.fov,1,170)?value.fov:42,
    zoom:finiteRange(value.zoom,.01,100)?value.zoom:1,near,far};
}
export function readCameraViews(value){
  if(!Array.isArray(value))return [];
  const views=[],ids=new Set(),labels=new Set();
  for(const row of value){
    if(views.length===MAX_CAMERA_VIEWS)break;
    const id=typeof row?.id==='string'&&/^[\w-]{1,48}$/.test(row.id)?row.id:'';
    const label=labelOf(row?.label),pose=readCameraPose(row?.pose),fold=label.toLowerCase();
    if(!id||!label||!pose||ids.has(id)||labels.has(fold))continue;
    ids.add(id);labels.add(fold);views.push({id,label,pose});
  }
  return views;
}
function nextLabel(views){
  const used=new Set(views.map(v=>v.label.toLowerCase()));
  let n=1;while(used.has('view '+n))n++;
  return 'View '+n;
}
export function cameraViewFileLabel(list,pose){
  const actual=readCameraPose(pose);if(!actual)return '';
  const distance=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
  const view=readCameraViews(list).find(({pose:p})=>distance(actual.p,p.p)<1e-5&&distance(actual.t,p.t)<1e-5
    &&['fov','zoom','near','far'].every(k=>Math.abs(actual[k]-p[k])<1e-5));
  return view?.label.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'';
}
let serial=0;
export function changeCameraViews(list,command,pose){
  const items=readCameraViews(list);
  const fail=error=>({ok:false,error});
  const at=items.findIndex(v=>v.id===command.id);
  const name=(label,skip)=>label&&!items.some((v,i)=>i!==skip&&v.label.toLowerCase()===label.toLowerCase());
  if(command.type==='save'){
    if(items.length>=MAX_CAMERA_VIEWS)return fail('12 saved views. Remove one to save another.');
    const label=labelOf(command.label)||nextLabel(items),snap=readCameraPose(pose);
    if(!name(label,-1))return fail('That view name is already in use.');
    if(!snap)return fail('Orbit to a usable angle before saving.');
    let id;do{id='view-'+Date.now().toString(36)+'-'+(++serial).toString(36);}while(items.some(v=>v.id===id));
    items.push({id,label,pose:snap});
    return {ok:true,items,label};
  }
  if(at<0)return fail('That view is no longer in this project.');
  const original=items[at];
  if(command.type==='delete'){items.splice(at,1);return {ok:true,items,label:original.label};}
  if(command.type==='replace'){
    const snap=readCameraPose(pose);if(!snap)return fail('Orbit to a usable angle before updating.');
    items[at]={...original,pose:snap};
    return {ok:true,items,label:original.label};
  }
  if(command.type==='rename'){
    const label=labelOf(command.label);
    if(!label)return fail('Enter a view name.');
    if(!name(label,at))return fail('That view name is already in use.');
    items[at]={...original,label};
    return {ok:true,items,label};
  }
  return fail('Unknown view action.');
}

export function mountCameraViews(section,{get,put,capture,recall,enabled,toast,close}){
  if(!section)return {refresh(){}};
  const list=section.querySelector('[data-view-list]'),form=section.querySelector('form');
  const entry=form.querySelector('input'),save=form.querySelector('button'),note=section.querySelector('[role="status"]');
  let editing=null;
  const mk=(tag,txt,cls)=>{const el=document.createElement(tag);if(txt)el.textContent=txt;if(cls)el.className=cls;return el;};
  function button(label,fn,aria=label,cls='pill'){
    const b=mk('button',label,cls);b.type='button';b.setAttribute('aria-label',aria);b.addEventListener('click',fn);return b;
  }
  function message(value){note.textContent=value;}
  function update(command,focused){
    const result=changeCameraViews(get(),command,['save','replace'].includes(command.type)?capture():null);
    if(!result.ok){message(result.error);return;}
    editing=null;
    put(result.items);
    const label=result.label;
    message(command.type==='delete'?'Removed '+label+'. Undo restores it.':
      command.type==='rename'?'Named '+label+'.':command.type==='replace'?'Updated '+label+'.':'Saved '+label+'.');
    if(command.type==='save'){entry.value='';toast('Saved view · '+label);}
    if(focused)list.querySelector('[data-recall="'+focused+'"]')?.focus();
    else if(command.type==='delete')save.focus();
  }
  form.addEventListener('submit',e=>{e.preventDefault();if(!save.disabled)update({type:'save',label:entry.value});});
  function refresh(){
    const views=readCameraViews(get());
    const on=enabled();
    const label=nextLabel(views);
    save.disabled=!on||views.length===MAX_CAMERA_VIEWS;entry.disabled=save.disabled;
    entry.placeholder=label;
    if(editing&&!views.some(v=>v.id===editing))editing=null;
    list.replaceChildren();
    if(!views.length)list.append(mk('p',on?'Save this camera angle to return to it later.':'Add an object to save a view.','view-empty'));
    for(const view of views){
      const row=mk('li','','saved-view-row');
      if(editing===view.id){
        const rename=mk('form','','view-rename');
        const field=mk('input');field.maxLength=LABEL_LEN;field.value=view.label;field.setAttribute('aria-label','Rename '+view.label);
        const submit=mk('button','Rename','pill');submit.type='submit';
        rename.addEventListener('submit',e=>{e.preventDefault();update({type:'rename',id:view.id,label:field.value},view.id);});
        rename.append(field,submit,button('Cancel',()=>{editing=null;refresh();list.querySelector('[data-recall="'+view.id+'"]')?.focus();}));
        row.append(rename);list.append(row);continue;
      }
      const open=button(view.label,()=>{if(recall(view.pose)){close();toast('View · '+view.label);}},'Recall '+view.label);
      open.dataset.recall=view.id;open.classList.add('view-recall');
      const options=mk('details','','view-options');
      const summary=mk('summary','Edit','pill');summary.setAttribute('aria-label','Edit '+view.label);
      const actions=mk('div','','view-options-actions');
      actions.append(
        button('Rename',()=>{editing=view.id;refresh();const input=list.querySelector('.view-rename input');input?.focus();input?.select();},'Rename '+view.label),
        button('Use current',()=>update({type:'replace',id:view.id},view.id),'Update angle for '+view.label),
        button('Remove',()=>update({type:'delete',id:view.id}),'Remove '+view.label));
      options.append(summary,actions);
      row.append(open,options);list.append(row);
    }
  }
  return {refresh};
}
