// UI over the same mission asset commands available to creators and agents.
// No import modifies a scene until the creator explicitly commits the mapping.
import {MISSION_ASSET_BYTES} from './mission-asset.js';
export function missionAssetPanel(app,host){
  const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
  const label=(name,node)=>{const l=el('label');l.className='ws-field';l.append(el('span',name),node);return l;};
  const button=(name,data)=>{const b=el('button',name);b.type='button';b.className='ws-detail-action';b.dataset[data]='';return b;};
  const summary=el('summary','Mission files · .n0mission');
  const hint=el('p','Reuse an ordered checkpoint mission in another level. Files carry objectives, title and timing, not the original map or saved progress.');
  const choose=el('select');choose.dataset.missionExportSelect='';choose.setAttribute('aria-label','Mission to export');
  const download=button('Export mission file','missionAssetDownload');
  const exportNote=el('p');exportNote.role='status';exportNote.dataset.missionAssetExportStatus='';
  const file=el('input');file.type='file';file.accept='.n0mission';file.dataset.missionAssetFile='';file.setAttribute('aria-label','Open mission file');
  const overview=el('p'),rows=el('div'),status=el('p');status.role='status';status.setAttribute('aria-live','polite');status.dataset.missionAssetStatus='';
  const install=button('Import mapped mission','missionAssetImport');install.disabled=true;
  const play=button('Play scene to test selected mission','missionAssetPlay');play.disabled=true;
  const refresh=button('Recheck scene anchors','missionAssetRecheck');refresh.disabled=true;
  host.replaceChildren(summary,hint,label('Mission',choose),download,exportNote,play,label('Open file',file),overview,status,rows,refresh,install);
  let asset=null,bindings,reading=false;
  const editable=()=>app.level&&app.mode==='edit'&&!app.play?.playing&&!app.geo?.active;
  const cmd=(name,data={})=>app.core.exec({cmd:name,...data});
  const updateMissionList=(preferred=choose.value)=>{
    choose.replaceChildren(new Option('Choose a Mission',''));
    for(const r of app.entities.recs.values())if(r.prefab==='logic.mission')choose.add(new Option(r.parameters.title+' · '+r.id,r.id));
    choose.value=preferred||'';if(!choose.value&&choose.options.length===2)choose.selectedIndex=1;
    updateDownload();
  };
  function updateDownload(){
    if(!choose.value){download.disabled=play.disabled=true;exportNote.textContent='Create a Mission with checkpoints first.';return;}
    const r=cmd('mission.asset.export',{id:choose.value});download.disabled=!r.ok||!editable();
    play.disabled=!r.ok||!editable()||!r.asset?.autostart;
    exportNote.textContent=r.ok?(r.asset.checkpoints.length+' checkpoints · '+(r.asset.limit||'Unlimited')+(r.asset.limit?' seconds':'')+(r.asset.autostart?' · starts with Play':' · enable Start with Play in the Mission inspector to test from here.')):r.msg;
  }
  choose.onchange=updateDownload;
  updateMissionList();
  download.onclick=async()=>{
    const r=cmd('mission.asset.export',{id:choose.value});if(!r.ok){exportNote.textContent=r.msg;return;}
    const name=(r.asset.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'mission')+'.n0mission';
    try{const result=await app.files.deliver(name,JSON.stringify(r.asset,null,2)+'\n','application/json','n0ise checkpoint mission');exportNote.textContent=result.how==='cancel'?'Export cancelled.':'Mission file '+(result.how==='file'?'saved.':result.how==='share'?'shared.':'download requested.');}
    catch(e){exportNote.textContent='Could not save mission: '+e.message;}
  };
  play.onclick=()=>{
    const r=cmd('mission.asset.export',{id:choose.value});if(!r.ok||!r.asset.autostart){exportNote.textContent=r.ok?'Enable Start with Play in the Mission inspector first.':r.msg;return;}
    const result=app.lv.play();if(!result.ok)exportNote.textContent=result.msg;
  };
  function recheck(draw=false){
    if(!asset)return null;
    const r=cmd('mission.asset.check',{asset,bindings});
    if(!r.mapping){status.textContent=r.msg;install.disabled=true;return r;}
    if(draw){
      rows.replaceChildren();
      bindings=r.mapping.map(m=>m.zone);
      r.mapping.forEach((m,i)=>{
        const row=el('div');row.style.cssText='padding:8px 0;border-top:1px solid #8884';
        row.append(el('strong','Checkpoint '+(i+1)+' · '+m.anchor),el('p',m.text));
        const select=el('select');select.dataset.missionAssetBinding=String(i);select.setAttribute('aria-label','Checkpoint '+(i+1)+' target zone');
        select.add(new Option('Choose a Trigger zone',''));for(const z of r.zones)select.add(new Option(z.name+' · '+z.id,z.id));
        select.value=m.zone;select.onchange=()=>{bindings[i]=select.value;recheck();};
        const note=el('p');note.dataset.missionAssetBindingNote=String(i);row.append(label('Target',select),note);rows.append(row);
      });
    }
    r.mapping.forEach((m,i)=>{const note=rows.querySelector('[data-mission-asset-binding-note="'+i+'"]');if(note)note.textContent=m.diagnostic;});
    install.disabled=reading||!r.ok||!editable();status.textContent=r.ok?r.msg+' Import commits one undoable edit; Play tests the whole scene.':r.issues.map(x=>x.msg).join(' ');status.classList.toggle('ws-err',!r.ok);
    return r;
  }
  file.onchange=async()=>{
    const f=file.files?.[0];file.value='';if(!f)return;
    reading=true;file.disabled=true;asset=null;bindings=undefined;rows.replaceChildren();install.disabled=refresh.disabled=true;overview.textContent='';status.textContent='Checking mission file…';
    try{
      if(f.size>MISSION_ASSET_BYTES)throw Error('Mission file exceeds 64 KiB.');
      const raw=await f.text();
      const r=cmd('mission.asset.check',{asset:raw});
      if(!r.asset)throw Error(r.msg);
      asset=r.asset;overview.textContent=asset.title+' · '+asset.checkpoints.length+' checkpoints · '+(asset.limit?asset.limit+' s':'unlimited');refresh.disabled=false;recheck(true);
    }catch(e){status.textContent=e.message;}
    finally{reading=false;file.disabled=false;if(asset)recheck();if(host.isConnected)status.scrollIntoView({block:'nearest',inline:'nearest'});}
  };
  refresh.onclick=()=>recheck(true);
  install.onclick=()=>{
    if(reading||!asset)return;
    const r=cmd('mission.asset.import',{asset,bindings});
    status.textContent=r.msg;if(!r.ok){recheck(true);return;}
    updateMissionList(r.id);app.ui.updHist();app.ui.toast(r.msg,4000);if(host.isConnected)status.scrollIntoView({block:'nearest',inline:'nearest'});
  };
}
