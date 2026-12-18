/* "Make 3D from a closed path": the panel for an object made by outline_volume(). It rebuilds a light preview while a slider moves and the full mesh when it
   stops, keeps the last good shape if a value cannot be built, and never touches the source outline. */
import {volumeScript,effectiveInsert} from './model/volume.js';
import {SHAPES,svgPoints} from './model/inserts.js';
export function createVolumePanel({el,sec,sliderRow,chipRow,btn,toast,parent,getObj,rebuild,view,pick,look,pending,applyPending,dismissPending}){
  const root=el('div');parent.appendChild(root);let timer=0,status=null,seq=0;
  const spec=()=>{const o=getObj();return o&&o.meta&&o.meta.volume?o.meta.volume:null;};
  const apply=(detail,final)=>{const o=getObj(),s=spec();if(!o||!s)return;
    const res=rebuild(o,volumeScript(s,detail),{final});const m=!res.ok&&/"([^"]+)" does not sit/.exec(res.message||'');s.error=res.ok?null:(m?{insert:m[1],message:res.message,next:res.next}:null);if(final&&s.error)refresh();
    if(status){status.textContent=res.ok?(res.triangles.toLocaleString()+' triangles'+(final?'':' · preview')+' · '+s.pts.length+' outline points kept'):('Could not rebuild: '+res.message+' '+(res.next||'')+' The previous shape is still in place.');status.dataset.ok=res.ok?'1':'0';}};
  const live=()=>{apply(0.3,false);clearTimeout(timer);const my=++seq;timer=setTimeout(()=>{if(my===seq)apply(1,true);},320);};
  const uid=base=>{const have=new Set((spec()?.inserts||[]).map(i=>i.id));let n=base.replace(/[^a-z0-9_]/gi,'_').toLowerCase(),k=2,t=n;while(have.has(t))t=n+'_'+k++;return t;};
  const bbox=s=>{const xs=s.pts.map(p=>p[0]),ys=s.pts.map(p=>p[1]);return {x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)};};
  function addInsert(s,patch){s.inserts=s.inserts||[];const b=bbox(s),w=b.x1-b.x0,id=uid(patch.name||'insert');const ins={id,name:patch.name||id,shape:'circle',mode:'conform',at:[(b.x0+b.x1)/2,(b.y0+b.y1)/2],size:w*0.18,aspect:1,rot:0,flip:false,color:'#111111',parent:'cloth',...patch};s.inserts.push(ins);refresh();apply(1,true);return ins;}
  const effectiveParent=(s,i)=>{const par=(s.inserts||[]).find(x=>x.id===i.parent);return par?effectiveInsert(s,par).at:null;};
  function insertsUI(s){
    const S=sec(root,'Place on surface','');const hint=el('div','hint');hint.textContent='Shapes follow the body’s curve. Conform is a thin skin, Inset is recessed flush, Raise stands proud. Each has its own colour. A mirrored copy follows its source.';S.appendChild(hint);
    const ins=s.inserts||[],b=bbox(s),w=b.x1-b.x0,h=b.y1-b.y0;
    ins.forEach((i,k)=>{
      const card=el('div','insert');card.dataset.id=i.id;const bad=s.error&&s.error.insert===i.name;card.setAttribute('aria-invalid',bad?'true':'false');if(bad)card.style.outline='1px solid #e07a5f';
      const head=el('div','row');const name=el('input');name.type='text';name.value=i.name;name.setAttribute('aria-label','Insert name');name.maxLength=30;name.addEventListener('change',()=>{i.name=name.value.trim()||i.id;apply(1,true);});head.appendChild(name);card.appendChild(head);
      if(i.suspended){const h=el('div','hint');h.setAttribute('role','alert');h.textContent='Not built: it '+(i.suspendedWhy||'does not fit the body.')+' Move or resize it, then try again. Nothing was moved for you.';card.appendChild(h);const tr=el('div','row');tr.appendChild(btn('Try again','',()=>{i.suspended=false;const res=rebuild(getObj(),volumeScript(s,1),{final:true});if(!res.ok){i.suspended=true;i.suspendedWhy=res.message;toast('Still does not fit. Move it further onto the body.',4000);}refresh();}));card.appendChild(tr);}
      if(bad){const e=el('div','hint');e.textContent=s.error.message+' '+(s.error.next||'');e.setAttribute('role','alert');card.appendChild(e);}
      const src=i.mirrorOf?ins.find(x=>x.id===i.mirrorOf):null;
      if(src){const m=el('div','hint');m.textContent='Mirrors “'+src.name+'”. Change that one and this follows.';card.appendChild(m);}
      else{
        chipRow(card,[['conform','Conform'],['inset','Inset'],['raise','Raise']],v=>i.mode===v,v=>{i.mode=v;live();});
        chipRow(card,SHAPES.map(x=>[x,x[0].toUpperCase()+x.slice(1)]),v=>!i.svg&&i.shape===v,v=>{i.shape=v;delete i.svg;live();});
        const child=i.parent&&i.parent!=='cloth';sliderRow(card,child?'Across (from parent)':'Across',()=>i.at[0],v=>{i.at[0]=v;live();},child?-w/4:b.x0,child?w/4:b.x1,0.005);sliderRow(card,child?'Up (from parent)':'Up',()=>i.at[1],v=>{i.at[1]=v;live();},child?-h/4:b.y0,child?h/4:b.y1,0.005);
        sliderRow(card,'Size',()=>i.size,v=>{i.size=Math.max(0.005,v);live();},0.01,Math.max(w,h),0.005);sliderRow(card,'Stretch',()=>i.aspect||1,v=>{i.aspect=Math.max(0.2,v);live();},0.2,3,0.05);sliderRow(card,'Turn',()=>i.rot||0,v=>{i.rot=v;live();},-180,180,1);
        if(i.mode==='inset')sliderRow(card,'Depth',()=>i.depth||i.size*0.12,v=>{i.depth=Math.max(0.001,v);live();},0.002,0.2,0.002);else sliderRow(card,'Height',()=>i.height||i.size*0.06,v=>{i.height=Math.max(0.001,v);live();},0.002,0.2,0.002);
        const rp=el('div','row');rp.appendChild(btn('Tap the body to move it','',async()=>{const p=await pick();if(p){const pa=i.parent&&i.parent!=='cloth'?effectiveParent(s,i):null;i.at=pa?[p[0]-pa[0],p[1]-pa[1]]:[p[0],p[1]];refresh();apply(1,true);}}));card.appendChild(rp);
      }
      const col=el('div','row');const lab=el('label','','Colour');const ci=el('input');ci.type='color';ci.value=i.color||'#111111';ci.setAttribute('aria-label',i.name+' colour');ci.addEventListener('input',()=>{i.color=ci.value;live();});lab.appendChild(ci);col.appendChild(lab);card.appendChild(col);
      const parents=[['cloth','On the body'],...ins.filter(x=>x.id!==i.id&&x.parent!==i.id&&x.mirrorOf!==i.id&&!x.mirrorOf).map(x=>[x.id,'On '+x.name])];
      const pr=el('div','row');const pl=el('label','','Sits on');const sel=el('select');sel.setAttribute('aria-label','Sits on');for(const [v,t] of parents){const o=el('option','',t);o.value=v;if(v===(i.parent||'cloth'))o.selected=true;sel.appendChild(o);}sel.addEventListener('change',()=>{i.parent=sel.value;apply(1,true);});pl.appendChild(sel);pr.appendChild(pl);card.appendChild(pr);
      const ar=el('div','row');
      ar.appendChild(btn('Duplicate','',()=>{const c=JSON.parse(JSON.stringify(i));c.id=uid(i.id+'_copy');c.name=i.name+' copy';delete c.mirrorOf;c.at=[i.at[0]+i.size*1.2,i.at[1]];s.inserts.splice(k+1,0,c);refresh();apply(1,true);}));
      if(!i.mirrorOf)ar.appendChild(btn('Mirror','',()=>{const m={id:uid(i.id+'_mirror'),name:i.name+' mirror',mirrorOf:i.id,parent:'cloth',color:i.color};s.inserts.splice(k+1,0,m);refresh();apply(1,true);}));
      ar.appendChild(btn('Remove','',()=>{const gone=i.id;s.inserts=s.inserts.filter(x=>x.id!==gone&&x.mirrorOf!==gone);s.inserts.forEach(x=>{if(x.parent===gone)x.parent='cloth';});refresh();apply(1,true);}));
      card.appendChild(ar);S.appendChild(card);
    });
    const add=el('div','row');
    add.appendChild(btn('Add eye','',()=>addInsert(s,{name:'Eye',shape:'ellipse',aspect:1.4,mode:'inset',color:'#111111',at:[(b.x0+b.x1)/2-w*0.12,(b.y0+b.y1)/2+h*0.12]})));
    add.appendChild(btn('Add plus','',()=>{const on=ins.filter(x=>!x.mirrorOf).slice(-1)[0];addInsert(s,{name:'Plus',shape:'plus',mode:'raise',color:'#fff8e6',size:on?on.size*0.55:w*0.08,at:on?[0,0]:undefined,parent:on?on.id:'cloth'});}));
    add.appendChild(btn('Add shape','',()=>addInsert(s,{name:'Shape',shape:'rounded',mode:'conform'})));
    S.appendChild(add);
    const sv=el('div','row');const ta=el('input');ta.type='text';ta.placeholder='Paste an SVG path (M … Z)';ta.setAttribute('aria-label','SVG path');sv.appendChild(ta);
    sv.appendChild(btn('Place SVG','',()=>{const pts=svgPoints(ta.value,w*0.15);if(!pts){toast('That is not a closed SVG path. Paste the d="…" of a shape that ends with Z.',5000);return;}addInsert(s,{name:'SVG',shape:'circle',svg:ta.value.trim(),mode:'conform'});}));S.appendChild(sv);
  }
  function refresh(){
    root.textContent='';const s=spec();if(!s)return;
    {const pd=pending&&pending(getObj());
      if(pd){const P=sec(root,'New outline from Lab','');P.classList.add('pending');const pl=pd.plan,f=n=>(Math.round(n*100)/100);
        const t=el('div','hint');t.setAttribute('role','status');t.textContent='Nothing has changed yet. Size '+f(pl.before.w)+' × '+f(pl.before.h)+' → '+f(pl.after.w)+' × '+f(pl.after.h)+'; outline points '+pl.before.points+' → '+pl.after.points+'; about '+Math.round(pl.triangles).toLocaleString()+' triangles at preview detail. Its place, camera, colours and looks stay as they are.';P.appendChild(t);
        const bad=pl.inserts.filter(r=>r.status==='misses'||r.status==='blocked');
        if(bad.length){const w=el('div','hint');w.setAttribute('role','alert');w.style.outline='1px solid #e07a5f';w.textContent=bad.length+' attached '+(bad.length===1?'part no longer fits':'parts no longer fit')+': '+bad.map(r=>'“'+r.name+'” '+r.message).join(' ')+' If you apply, they are kept but not built, so you can move each one yourself.';P.appendChild(w);}
        else{const ok=el('div','hint');ok.textContent=pl.inserts.length?'All '+pl.inserts.length+' attached parts still fit.':'No attached parts.';P.appendChild(ok);}
        const pr=el('div','row');pr.appendChild(btn('Apply update','pri',()=>{applyPending(getObj());}));pr.appendChild(btn('Keep current','',()=>{dismissPending(getObj());refresh();}));P.appendChild(pr);}}
    const S=sec(root,'Make 3D from path','');S.classList.add('volume');
    const note=el('div','hint');note.textContent='Your outline is kept exactly. Change how it gets its depth; only the changes below rebuild the shape.';S.appendChild(note);
    chipRow(S,[['rounded','Rounded volume'],['extrude','Extrude']],v=>s.mode===v,v=>{s.mode=v;live();});
    sliderRow(S,'Depth',()=>s.depth,v=>{s.depth=Math.max(0.01,v);live();},0.02,2,0.01);
    sliderRow(S,'Edge roundness',()=>s.roundness,v=>{s.roundness=Math.max(0.005,v);live();},0.005,1,0.005);
    sliderRow(S,'Front / back',()=>s.bias,v=>{s.bias=Math.max(-1,Math.min(1,v));live();},-1,1,0.05);
    const fs=sec(root,'Fold guides','');
    s.folds.forEach((f,i)=>{const row=el('div','row');const lab=el('span','',`Fold ${i+1}`);row.appendChild(lab);
      const rm=btn('Remove','',()=>{s.folds.splice(i,1);refresh();apply(1,true);});row.appendChild(rm);fs.appendChild(row);
      sliderRow(fs,'Depth',()=>f.depth,v=>{f.depth=v;live();},-0.5,0.5,0.01);sliderRow(fs,'Width',()=>f.width||0.06,v=>{f.width=Math.max(0.01,v);live();},0.01,0.4,0.01);
      sliderRow(fs,'Start x',()=>f.x1,v=>{f.x1=v;live();},-1.5,1.5,0.01);sliderRow(fs,'Start y',()=>f.y1,v=>{f.y1=v;live();},-1.5,1.5,0.01);sliderRow(fs,'End x',()=>f.x2,v=>{f.x2=v;live();},-1.5,1.5,0.01);sliderRow(fs,'End y',()=>f.y2,v=>{f.y2=v;live();},-1.5,1.5,0.01);});
    fs.appendChild(btn('Add fold guide','',()=>{const xs=s.pts.map(p=>p[0]),ys=s.pts.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,w=Math.max(...xs)-Math.min(...xs);s.folds.push({x1:cx-w*0.25,y1:cy,x2:cx+w*0.25,y2:cy-w*0.1,depth:-0.06,width:0.06});refresh();apply(1,true);}));
    insertsUI(s);
    {const L=sec(root,'Surface look','');const h=el('div','hint');h.textContent='Give the cloth a Dither or another surface look without touching the eyes. This opens Material, Surface shader for that part.';L.appendChild(h);
      const r=el('div','row');r.appendChild(btn('Dither the body only','',()=>look(getObj(),'cloth')));r.appendChild(btn('Whole object','',()=>look(getObj(),null)));L.appendChild(r);}
    const vs=sec(root,'Views','');const row=el('div','row');row.appendChild(btn('Front','',()=>view('front')));row.appendChild(btn('Three-quarter','',()=>view('three-quarter')));vs.appendChild(row);
    status=el('div','hint');status.setAttribute('role','status');S.appendChild(status);
  }
  return {refresh};
}
