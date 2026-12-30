// The Workshop is a private notebook, not a public creation feed. All controls act on its draft.
import {newNotebook, checkedRecord, decodeNotebook, encodeNotebook, makeModel, GLB_BYTES, STUDIO_STYLES} from './workshop.js';
const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
export function workshopUI(g, mount) {
  const state=g.workshopUIState ||= {draft:null,dirty:false,running:false};
  const box=el('section');box.className='nn-workshop full';mount.append(box);
  const style=el('style');style.textContent='.nn-workshop{grid-column:1/-1;display:grid;gap:12px}.nn-workshop .ws-head{border-left:5px solid var(--red);padding:12px;background:#eadbc4}.nn-workshop .ws-head h2{font-size:24px;margin:0}.nn-workshop .ws-controls{display:flex;flex-wrap:wrap;gap:8px}.nn-workshop button{min-height:44px}.nn-workshop label{display:grid;gap:4px;font-size:13px}.nn-workshop input,.nn-workshop select{box-sizing:border-box;min-height:44px;width:100%;color:#30251f;background:#fff6e7;border:1px solid #8b6950;padding:8px}.nn-workshop .ws-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px}.nn-workshop article{border:1px solid #ac8e70;padding:12px;display:grid;gap:8px}.nn-workshop .ws-status{font-weight:bold;white-space:pre-wrap}.nn-workshop .ws-muted{font-size:13px;line-height:1.4}.nn-workshop .ws-file{max-width:100%}';box.append(style);
  const head=el('div');head.className='ws-head';head.append(el('h2','Workshop / Private atlas'),el('p','A world of your own. Build a place, walk inside it, and keep its notebook.'));
  const status=el('div');status.className='ws-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const content=el('div');content.style.display='grid';content.style.gap='12px';
  box.append(head,el('small','Files stay here, on this device. A private visit leaves the shared line; return to reconnect on Sulphur Street. Export a notebook for a portable backup. No publishing or arbitrary scripts.'),status,content);
  const say=m=>{status.textContent=m;};
  const touch=()=>{state.draft.rev=crypto.randomUUID();state.dirty=true;};
  const confirmDiscard=()=>!state.dirty||window.confirm('Discard the unsaved notebook draft? Saved notebooks are not affected.');
  const run=async f=>{if(state.running)return;state.running=true;render();try{await f();}catch(e){say(e?.message||'The action could not finish. Your saved notebook is unchanged.');}finally{state.running=false;render();}};
  const button=(name, fn, disabled=false)=>{const b=el('button',name);b.type='button';b.disabled=state.running||disabled;b.onclick=fn;return b;};
  const group=(...items)=>{const d=el('div');d.className='ws-controls';d.append(...items);return d;};
  const grid=(...items)=>{const d=el('div');d.className='ws-grid';d.append(...items);return d;};
  const field=(name,value,change,type='text',attrs={})=>{const l=el('label',name),i=el('input');i.type=type;Object.assign(i,attrs);i.value=value;i.disabled=state.running;i.addEventListener('change',()=>change(type==='number'?i.valueAsNumber:i.value));l.append(i);return l;};
  const choice=(name,value,items,change)=>{const l=el('label',name),i=el('select');for(const v of items){const o=el('option',v);o.value=v;i.append(o);}i.value=value;i.disabled=state.running;i.onchange=()=>change(i.value);l.append(i);return l;};
  const file=(name,accept,fn)=>{const l=el('label',name),i=el('input');i.type='file';i.accept=accept;i.className='ws-file';i.disabled=state.running;i.onchange=()=>{const f=i.files?.[0];if(f)run(()=>fn(f));};l.append(i);return l;};
  async function list(){state.list=await g.workshop.list();}
  function numeric(name,value,set,min,max,step=.1){return field(name,value,v=>{if(!Number.isFinite(v)||v<min||v>max){say('Use a number between '+min+' and '+max+'.');render();return;}set(v);touch();},'number',{min,max,step});}
  function render(){
    if(!content.isConnected && !box.parentNode)return;
    content.replaceChildren();
    if(g.privateWorld)content.append(group(button('Return to network',()=>{if(!g.returnFromWorkshop())say('Wait until the current journey finishes.');})));
    content.append(group(button('New world',()=>{if(!confirmDiscard())return;state.draft=newNotebook();state.dirty=true;say('A blank world is ready.');render();})),file('Import Core world / Film / Workshop notebook','.n0world,.json,.n0workshop',async f=>{if(!confirmDiscard())return;if(f.size>15e6)throw Error('Choose a file smaller than 15 MB.');const candidate=decodeNotebook(await f.text());state.draft=candidate;state.dirty=true;say('Imported into a new notebook. Your prior saved worlds are unchanged.');}));
    const r=state.draft;
    if(r){
      const h=el('article');h.append(el('strong',state.dirty?'Editing · unsaved changes':'Editing · saved'),field('World name',r.name,v=>{r.name=v;touch();},'text',{maxLength:40}),grid(choice('Picture',r.scene.style,STUDIO_STYLES,v=>{r.scene.style=v;touch();}),numeric('Gravity',r.scene.laws.g,v=>r.scene.laws.g=v,.05,3,.05)),grid(numeric('Arrival X',r.scene.start[0],v=>r.scene.start[0]=v,-r.scene.size+1,r.scene.size-1),numeric('Arrival Z',r.scene.start[1],v=>r.scene.start[1]=v,-r.scene.size+1,r.scene.size-1)));
      if(r.source)h.append(el('small','Local copy attribution: '+r.source.author+' · creator:'+r.source.id+' (not a live approval check).'));
      h.append(group(button('Preview privately',()=>run(async()=>{const p=await g.prepareWorkshop(r);g.visitWorkshop(p);})),button('Save notebook',()=>run(async()=>{const p=await g.prepareWorkshop(r);try{await g.workshop.save(p.r);state.draft=p.r;state.dirty=false;say('Saved on this device.');await list();}finally{g.discardPrepared(p);}})),button('Export notebook',()=>run(async()=>{const a=el('a');a.download=(r.name.replace(/[^a-z0-9_-]+/gi,'-')||'world')+'.n0workshop';const url=URL.createObjectURL(new Blob([encodeNotebook(r)],{type:'application/json'}));a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);say('Portable notebook exported.');}))));
      content.append(h);
      const model=el('article');model.append(el('strong','Imported objects / '+r.models.length),el('small','Static GLB · embedded textures and materials · geometry collision · 4 MB per object. No remote, animated or executable assets.'),file('Add a GLB model','.glb',async f=>{if(f.size>GLB_BYTES)throw Error('The model exceeds 4 MB.');const m=makeModel(await f.arrayBuffer(),f.name,[0,0,-2]);const copy={...r,models:[...r.models,m]};checkedRecord(copy);r.models.push(m);touch();say('Model imported. Adjust its placement, then preview.');}));
      const near=()=>g.privateWorld&&g.pos?[Math.max(-r.scene.size+2,Math.min(r.scene.size-2,g.pos.x+Math.sin(g.yaw)*3)),0,Math.max(-r.scene.size+2,Math.min(r.scene.size-2,g.pos.z+Math.cos(g.yaw)*3))]:[0,0,-2];
      for(const m of r.models){const d=el('article');d.append(el('strong',m.name),el('small',m.info.tris.toLocaleString()+' triangles'),grid(...['X','Y','Z'].map((n,i)=>numeric(n,m.at[i],v=>m.at[i]=v,-r.scene.size+1,r.scene.size-1)),numeric('Angle °',m.turn,v=>m.turn=v,-360,360),numeric('Scale',m.scale,v=>m.scale=v,.05,10,.05)),group(button('Place near me',()=>{m.at=near();touch();render();},!g.privateWorld),button('Remove object',()=>{r.models=r.models.filter(q=>q.id!==m.id);touch();render();})));model.append(d);}
      content.append(model);
      const forms=el('article');forms.append(el('strong','Forms / '+r.scene.scene.things.length),el('small','Create a sculptural form or import a more detailed model from Core. Position and scale after creation.'));
      forms.append(group(...['box','sphere','cylinder','torus'].map(shape=>button('Add '+shape,()=>{if(r.scene.scene.things.length>=900){say('The form limit is reached.');return;}const at=near();at[1]=0;r.scene.scene.things.push({shape,at,size:shape==='torus'?[3,.4,3]:[3,3,3],material:'limestone'});touch();render();}))));
      for(const [i,t] of r.scene.scene.things.slice(-12).map((t,i)=>[r.scene.scene.things.length-Math.min(12,r.scene.scene.things.length)+i,t])){const d=el('article');d.append(el('strong',(i+1)+' · '+(t.shape||t.kit||'shape')));if(t.at?.length===3)d.append(grid(...['X','Y','Z'].map((n,j)=>numeric(n,t.at[j],v=>t.at[j]=v,-r.scene.size+1,r.scene.size-1))));if(Array.isArray(t.size)&&t.size.length===3)d.append(grid(...['Width','Height','Depth'].map((n,j)=>numeric(n,t.size[j],v=>t.size[j]=v,.01,100))));d.append(button('Remove form',()=>{r.scene.scene.things.splice(i,1);touch();render();}));forms.append(d);}
      content.append(forms);
    }
    const saved=el('article');saved.append(el('strong','Saved on this device'));if(!state.list?.length)saved.append(el('small','No saved notebooks yet.'));
    for(const row of state.list||[]){saved.append(group(button(row.name,()=>run(async()=>{if(!confirmDiscard())return;const r=await g.workshop.read(row.id);if(!r)throw Error('That notebook no longer exists.');state.draft=r;state.dirty=false;say('Reopened '+r.name+'.');})),button('Delete',()=>run(async()=>{if(!window.confirm('Delete "'+row.name+'" from this device?'))return;await g.workshop.delete(row.id);await list();say('Notebook deleted.');}))));}content.append(saved);
  }
  render();list().then(render).catch(e=>say(e.message+' Export is still available.'));
}
