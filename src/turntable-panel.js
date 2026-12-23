import {spinDurations,spinRates,spinSizes} from './turntable-video.js';
// Keep options in native selects rather than a horizontal strip on a phone.
// Actions have stable accessible names so people and browser agents use the same path.
export function installTurntablePanel(parent,{el,sec,btn,capture,available}){
  const pane=sec(parent,'Turntable','360°'),hint=el('div','note','Orbit once from your current angle. Portrait, square and wide fit the whole scene for the full turn. Includes scene lights, materials and Surface FX; not Screen FX or moving objects.');
  pane.append(hint);
  if(!available()){pane.append(el('div','note','Spin export needs WebGL 2. Your editable project can still be saved.'));return;}
  const form=el('div');form.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
  const small=matchMedia('(pointer:coarse)').matches;
  function choice(name,values,initial,describe){
    const label=el('label','note'),sel=el('select');
    label.append(document.createTextNode(name+' '));label.style.cssText='display:grid;gap:3px;flex:1 0 62px';
    sel.setAttribute('aria-label',name);sel.style.cssText='width:100%;min-height:44px;max-width:100%';
    for(const v of values)sel.add(new Option(describe(v),String(v)));sel.value=String(initial);label.append(sel);form.append(label);return sel;
  }
  const labels={view:'Current view',portrait:'Portrait · 9:16',square:'Square · 1:1',wide:'Wide · 16:9'};
  const format=choice('Framing',Object.keys(labels),'view',v=>labels[v]);
  const edge=choice('Long edge',small?spinSizes.slice(0,2):spinSizes,small?640:1280,v=>v+' px');
  const seconds=choice('Length',spinDurations,4,v=>v+' s'),fps=choice('Frame rate',spinRates,24,v=>v+' fps');
  const result=el('div','note');result.setAttribute('role','status');result.id='turntable-result';
  const link=el('a','btn','Save spin video');link.hidden=true;link.style.minHeight='44px';let url='';
  const start=btn('Export spin','pri',async()=>{
    const settings={format:format.value,edge:+edge.value,seconds:+seconds.value,fps:+fps.value};
    const ac=new AbortController(),dialog=el('dialog');dialog.setAttribute('aria-label','Exporting spin');
    dialog.style.cssText='padding:20px;border-radius:12px;max-width:min(330px,92vw);color:inherit;background:var(--panel,#26262b);border:1px solid #777';
    const label=el('p','','Preparing the first angle…'),progress=el('progress');progress.setAttribute('aria-label','Frames rendered');progress.max=settings.seconds*settings.fps;progress.value=0;
    const cancel=btn('Cancel spin','',()=>ac.abort());cancel.style.cssText='display:block;margin-top:12px;min-height:44px';
    dialog.append(label,progress,cancel);document.body.append(dialog);
    dialog.addEventListener('cancel',e=>{e.preventDefault();ac.abort();});
    const onHide=()=>{if(document.hidden)ac.abort();};document.addEventListener('visibilitychange',onHide);
    start.disabled=true;
    try{
      dialog.showModal();cancel.focus();
      const r=await capture(settings,ac.signal,(i,n)=>{progress.value=i;label.textContent='Rendering frame '+i+' of '+n+'…';});
      if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(r.blob);link.href=url;link.download=r.name;link.hidden=false;
      result.textContent='Ready: '+r.plan.seconds+' s · '+r.plan.fps+' fps · '+r.plan.width+' × '+r.plan.height+' · WebM. ';
      // A real, persistent link remains available on devices that need a fresh
      // user gesture after encoding. Save only once; never emit partial takes.
      if(!small)link.click();
    }catch(e){result.textContent=e?.name==='AbortError'?'Spin canceled. No partial video was saved.':String(e?.message||'Spin export failed.');}
    finally{document.removeEventListener('visibilitychange',onHide);if(dialog.open)dialog.close();dialog.remove();start.disabled=false;start.focus();}
  });
  start.id='export-turntable-spin';start.style.cssText='min-height:44px;margin-top:8px';pane.append(form,start,result,link);
}
