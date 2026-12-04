/* Face Sculpt: a mode of the Character editor that edits the existing MakeHuman morphs by pointing at the face instead of hunting through a slider list.
   It adds no second avatar system and no new morphs. Every control writes the same H.S.detail values the Face tab writes, so saved looks, .n0character files,
   Core hand-off and GLB export are unchanged. See docs/FACE_SCULPT.md.

   What it does
   - Tap the jaw, nose, eyes or brow on the model (or pick the region in the panel). The camera moves to that region and remembers where it was.
   - Each region has two drag gestures (horizontal and vertical, locked after 8 px) plus a few extra sliders. Every gesture is a visible slider with an exact value.
   - A drag, a slider drag, a key press and a typed value are each ONE undo step. Reset region is one undo step.
   - Before / After at a fixed camera. Blink / Smile / Neutral preview. Front / three-quarter / profile.
   - Keyboard: focus the model, then arrow keys (Shift = fine). Escape leaves the region.
   Honest limit: every morph used here is symmetric (one value moves both sides). The data has no independent left/right shape morphs, so none are offered. */

/* group and name as they appear in human.json; lo/hi words come from the data */
const SPEC=[
  {id:'jaw',label:'Jaw and chin',at:[0,-2.45],dist:.62,
    x:['chin','chin-width','Jaw width'],y:['chin','chin-height','Chin height'],
    more:[['chin','chin-prominent','Chin projection'],['chin','chin-jaw-drop','Jaw drop'],['chin','chin-cleft','Chin cleft']]},
  {id:'nose',label:'Nose',at:[0,-.95],dist:.42,
    x:['nose','nose-scale-horiz','Nose width'],y:['nose','nose-scale-vert','Nose length'],
    more:[['nose','nose-scale-depth','Projection'],['nose','nose-hump','Bridge hump'],['nose','nose-point-down-up','Tip height'],['nose','nose-nostrils-width','Nostril width']]},
  {id:'eyes',label:'Eyes',at:[0,0],dist:.38,
    x:['eyes','eye-push1','Eye spacing'],y:['eyes','eye-height1','Eye opening'],
    more:[['eyes','eye-scale','Eye size'],['eyes','eye-corner1','Outer corner'],['eyes','eye-bag-height','Eye bags']]},
  {id:'brows',label:'Brows',at:[0,.75],dist:.42,
    x:['eyebrows','eyebrows-angle','Brow angle'],y:['eyebrows','eyebrows-trans-down-up','Brow height'],
    more:[['forehead','forehead-nubian','Brow ridge'],['eyebrows','eyebrows-trans-backward-forward','Brow depth']]}
];
const VIEWS={Front:[0,.04,1],'Three-quarter':[.62,.06,.78],Profile:[1,.04,.02]};
const PX_PER_UNIT=140,LOCK_PX=8,TAP_PX=8;

export function createFaceSculpt(o){
  const {THREE,H,camera,controls,canvas,el,toast,bump,save,edit,frameTo,goCam,EXPRESSIONS}=o;
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),V=new THREE.Vector3(),V2=new THREE.Vector3();
  const regions=SPEC.map(r=>{const f=a=>{const d=H.man.detail.find(x=>x.id===a[0]+'/'+a[1])||H.man.detail.find(x=>x.group===a[0]&&x.name===a[1]);return d?{id:d.id,label:a[2],lo:d.lo,hi:d.hi}:null;};
    return {id:r.id,label:r.label,at:r.at,dist:r.dist,x:f(r.x),y:f(r.y),more:r.more.map(f).filter(Boolean)};}).filter(r=>r.x&&r.y);
  const params=r=>[r.x,r.y,...r.more];
  const st={on:false,region:null,view:'Front',saved:null,before:null,showing:'after',afterDetail:null,drag:null,tap:null,panel:null,exprPreview:'Neutral'};
  const live=document.getElementById('fsh')||(()=>{const d=el('div','');d.id='fsh';d.setAttribute('role','status');d.setAttribute('aria-live','polite');d.className='glass';d.hidden=true;document.body.appendChild(d);return d;})();
  const ring=document.getElementById('fsring')||(()=>{const d=el('div','');d.id='fsring';d.hidden=true;document.body.appendChild(d);return d;})();
  const say=t=>{live.textContent=t;live.hidden=!t;};
  const val=id=>H.S.detail[id]||0;
  const fmt=v=>(v>0?'+':'')+Math.round(v*100);

  /* head landmarks: the model is shown in a neutral stance while sculpting, so offsets from the eye midpoint in inter-pupil units are stable */
  function eyes(){const a=H.root.getObjectByName('Eye.L'),b=H.root.getObjectByName('Eye.R');if(!a||!b)return null;H.root.updateMatrixWorld(true);const p=a.getWorldPosition(new THREE.Vector3()),q=b.getWorldPosition(new THREE.Vector3());return {mid:p.clone().add(q).multiplyScalar(.5),ipd:p.distanceTo(q)};}
  function regionPoint(r){const e=eyes();if(!e)return null;const t=e.mid.clone();t.y+=r.at[1]*e.ipd;t.x+=r.at[0]*e.ipd;return t;}
  function regionAt(p){const e=eyes();if(!e)return null;const dy=(p.y-e.mid.y)/e.ipd,dx=Math.abs(p.x-e.mid.x)/e.ipd;
    if(dy>1.9||dy<-3.6||dx>1.9)return null;
    if(dy>.45)return 'brows';if(dy>-.5)return dx>1.35?null:'eyes';if(dy>-1.55&&dx<.9)return 'nose';if(dy>-1.55)return null;return 'jaw';}
  function pick(clientX,clientY){const r=canvas.getBoundingClientRect();ndc.set((clientX-r.left)/r.width*2-1,-((clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);const h=ray.intersectObject(H.body,false)[0];if(!h)return null;const reg=regionAt(h.point);return reg?{region:reg,point:h.point}:null;}

  /* ---- editing: one undo step per gesture, shape work coalesced by H.apply (it re-runs on the latest state and shares one promise), final geometry committed on release ---- */
  let appliedFor=0;
  function setValue(id,v){v=Math.max(-1,Math.min(1,v));if(Math.abs(v)<.004)delete H.S.detail[id];else H.S.detail[id]=Math.round(v*1000)/1000;const tok=++appliedFor;H.apply().then(()=>{if(tok===appliedFor){save();bump();}});}
  const settle=()=>H.apply().then(()=>{save();bump();});
  function nudge(p,dv){edit.begin();setValue(p.id,val(p.id)+dv);edit.end();syncRows();say(p.label+' '+fmt(val(p.id)));}

  /* ---- pointer: capture phase on window so it runs before OrbitControls; a drag that starts on the current region sculpts, anything else orbits, a tap selects ---- */
  function down(e){
    if(!st.on||e.target!==canvas||e.button>0||!e.isPrimary)return;
    if(st.showing==='before')return;
    const hit=pick(e.clientX,e.clientY),cur=st.region;
    if(hit&&cur&&hit.region===cur.id){
      controls.enabled=false;edit.begin();
      st.drag={x0:e.clientX,y0:e.clientY,axis:null,p:null,v0:0,id:e.pointerId};try{canvas.setPointerCapture(e.pointerId);}catch(_){}
      e.preventDefault();
    }else st.tap={x:e.clientX,y:e.clientY,region:hit?hit.region:null};
  }
  function move(e){
    const d=st.drag;if(!d||e.pointerId!==d.id)return;const dx=e.clientX-d.x0,dy=e.clientY-d.y0;
    if(!d.axis){if(Math.max(Math.abs(dx),Math.abs(dy))<LOCK_PX)return;d.axis=Math.abs(dx)>=Math.abs(dy)?'x':'y';d.p=st.region[d.axis];d.v0=val(d.p.id);if(navigator.vibrate)try{navigator.vibrate(6);}catch(_){}}
    const dv=(d.axis==='x'?dx:-dy)/PX_PER_UNIT;setValue(d.p.id,d.v0+dv);syncRows();say(d.p.label+' '+fmt(val(d.p.id)));
  }
  function up(e){
    const d=st.drag;
    if(d&&e.pointerId===d.id){st.drag=null;controls.enabled=true;edit.end();try{canvas.releasePointerCapture(e.pointerId);}catch(_){}
      if(d.axis)settle(); /* the one commit of the final geometry */
      else{ /* a tap with no drag inside the active region: nothing to do */ }
      syncRows();setTimeout(()=>say(''),1400);return;}
    const t=st.tap;st.tap=null;
    if(t&&e.target===canvas&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<TAP_PX&&t.region)select(t.region);
  }
  function key(e){
    if(!st.on||!st.region)return;
    const p=st.region,step=e.shiftKey?.01:.05;let k=null;
    if(e.key==='ArrowRight')k=[p.x,step];else if(e.key==='ArrowLeft')k=[p.x,-step];else if(e.key==='ArrowUp')k=[p.y,step];else if(e.key==='ArrowDown')k=[p.y,-step];
    else if(e.key==='Escape'){select(null);e.preventDefault();return;}
    if(!k)return;e.preventDefault();e.stopPropagation();if(st.showing==='before')return;nudge(k[0],k[1]);settle();
  }
  addEventListener('pointerdown',down,true);addEventListener('pointermove',move,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
  canvas.addEventListener('keydown',key);

  /* ---- panel ---- */
  const rows=new Map();
  function syncRows(){for(const [id,r] of rows){r.i.value=val(id);r.n.value=Math.round(val(id)*100);}}
  function row(box,p){
    const r=el('label','row');const sp=el('span','',p.label);sp.title='Double-click to reset';r.append(sp);
    const i=el('input');i.type='range';i.min=-1;i.max=1;i.step=.01;i.value=val(p.id);i.setAttribute('aria-label',p.label);i.setAttribute('aria-valuetext',fmt(val(p.id))+' '+(val(p.id)<0?p.lo:p.hi));
    const n=el('input','num');n.type='number';n.min=-100;n.max=100;n.step=1;n.value=Math.round(val(p.id)*100);n.setAttribute('aria-label',p.label+' value');
    let held=false;
    i.addEventListener('input',()=>{if(!held){held=true;edit.begin();}setValue(p.id,+i.value);n.value=Math.round(+i.value*100);i.setAttribute('aria-valuetext',fmt(+i.value)+' '+(+i.value<0?p.lo:p.hi));});
    i.addEventListener('change',()=>{if(held){held=false;edit.end();}settle();});
    n.addEventListener('change',()=>{if(n.value==='')return;edit.begin();setValue(p.id,(+n.value)/100);edit.end();settle();i.value=val(p.id);});
    sp.addEventListener('dblclick',()=>{edit.begin();setValue(p.id,0);edit.end();settle();syncRows();});
    r.append(i,n);box.appendChild(r);rows.set(p.id,{i,n});
  }
  const btn=(label,fn,pressed)=>{const b=el('button','chip',label);b.type='button';if(pressed!=null)b.setAttribute('aria-pressed',String(pressed));b.addEventListener('click',fn);return b;};
  function group(p,label,items,get,set){const r=el('div','row sw');r.append(el('span','',label));const w=el('div','chips');items.forEach(n=>{const b=el('button','chip',n);b.type='button';b.setAttribute('aria-pressed',String(get()===n));b.addEventListener('click',()=>{set(n);w.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));});w.appendChild(b);});r.appendChild(w);p.appendChild(r);}

  function panel(p){
    st.panel=p;rows.clear();
    const hd=el('h3','','Face sculpt');p.appendChild(hd);
    p.appendChild(el('p','note','Tap the jaw, nose, eyes or brow on the model, or pick a region. Drag across or up and down to sculpt; the sliders show the exact values.'));
    const rs=el('div','chips');
    regions.forEach(r=>{const b=btn(r.label,()=>select(st.region&&st.region.id===r.id?null:r.id),st.region&&st.region.id===r.id);rs.appendChild(b);});p.appendChild(rs);
    if(st.region){
      const r=st.region;
      p.appendChild(el('p','note','Drag left and right: '+r.x.label+'. Drag up and down: '+r.y.label+'. With the model focused, use the arrow keys (Shift for fine steps). Escape leaves the region.'));
      params(r).forEach(q=>row(p,q));
      p.appendChild(el('p','note','Both sides move together. This model has no independent left and right face shapes yet, so none are offered.'));
      const act=el('div','chips');
      act.appendChild(btn('Reset '+r.label.toLowerCase(),()=>{edit.begin();for(const q of params(r))delete H.S.detail[q.id];edit.end();settle();syncRows();say(r.label+' reset');setTimeout(()=>say(''),1400);}));
      p.appendChild(act);
    }
    group(p,'View',Object.keys(VIEWS),()=>st.view,n=>{st.view=n;reframe();});
    group(p,'Compare',['Before','After'],()=>st.showing==='before'?'Before':'After',n=>compare(n==='Before'));
    p.appendChild(el('p','note','Before is the face as it was when you entered Face sculpt. The camera does not move.'));
    group(p,'Test expression',['Neutral','Blink','Smile'],()=>st.exprPreview,n=>{st.exprPreview=n;H.S.expr={...(EXPRESSIONS[n]||{})};H.expr();bump();});
    p.appendChild(el('p','note','Expressions here are a preview. Leaving Face sculpt restores your own expression and pose.'));
    const done=btn('Done',()=>exit().then(()=>o.refresh&&o.refresh()));done.className='chip';p.appendChild(done);
  }
  function rebuild(){if(st.panel){const y=st.panel.scrollTop;st.panel.innerHTML='';panel(st.panel);st.panel.scrollTop=y;}}

  /* ---- modes ---- */
  function reframe(){if(!st.on)return;if(!st.region){if(st.saved)goCam(st.saved.t,st.saved.d,st.saved.dir);return;}
    const t=regionPoint(st.region);if(!t)return;const dv=VIEWS[st.view],dir=new THREE.Vector3(dv[0],dv[1],dv[2]).normalize();frameTo(t,st.region.dist,dir);}
  function select(id){
    if(id==null){st.region=null;say('');}else{st.region=regions.find(r=>r.id===id)||null;}
    if(st.region&&st.showing==='before')compare(false);
    reframe();rebuild();if(st.region)say(st.region.label+': drag across for '+st.region.x.label.toLowerCase()+', up and down for '+st.region.y.label.toLowerCase()+'.');setTimeout(()=>{if(!st.drag)say('');},2600);
  }
  async function compare(before){
    if(before===(st.showing==='before'))return;
    if(before){st.afterDetail=structuredClone(H.S.detail);H.S.detail=structuredClone(st.before);st.showing='before';}
    else{H.S.detail=st.afterDetail||H.S.detail;st.showing='after';}
    await H.apply();bump();rebuild();
  }
  function enter(){
    if(st.on)return;
    st.on=true;st.region=null;st.view='Front';st.showing='after';st.exprPreview='Neutral';
    st.saved={pose:H.S.pose,expr:structuredClone(H.S.expr||{}),t:controls.target.clone(),d:camera.position.distanceTo(controls.target),dir:camera.position.clone().sub(controls.target).normalize()};
    st.before=structuredClone(H.S.detail);
    H.pose('A-pose');H.S.expr={};H.expr();bump();ring.hidden=false;
    canvas.setAttribute('aria-label','Face sculpt. Tap the jaw, nose, eyes or brow. Arrow keys adjust the selected region.');
  }
  async function exit(){
    if(!st.on)return;
    if(st.showing==='before')await compare(false);
    st.on=false;st.drag=null;controls.enabled=true;say('');ring.hidden=true;
    const s=st.saved;H.pose(s.pose);H.S.expr=s.expr;H.expr();bump();
    goCam(s.t,s.d,s.dir);st.saved=null;st.region=null;
    canvas.setAttribute('aria-label','Character preview. Drag to turn, pinch or scroll to zoom.');
  }
  /* what the persisted and undo snapshots should hold while the stance is borrowed */
  const persisted=()=>st.on&&st.saved?{...H.S,pose:st.saved.pose,expr:st.saved.expr,detail:st.showing==='before'?(st.afterDetail||H.S.detail):H.S.detail}:H.S;
  function tick(){if(!st.on||!st.region){ring.hidden=true;return;}const t=regionPoint(st.region);if(!t){ring.hidden=true;return;}V.copy(t).project(camera);const r=canvas.getBoundingClientRect(),vo=camera.view;
    const x=(V.x*.5+.5)*r.width+r.left,y=(-V.y*.5+.5)*r.height+r.top;ring.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';ring.hidden=V.z>1;}
  return {enter,exit,select,panel,tick,persisted,regions,regionAt,pick,eyes,regionPoint,get on(){return st.on;},get region(){return st.region;},state:st,compare,params,val};
}
