/* Turn an imported model into a drivable car, reusing the arcade driving in mechanics.js (meta.vehicle: speed, len, wid, h, wheels).
   What it does for the selected model:
   1. Orients it: the long horizontal side becomes the length, the front points to -Z (what mechanics.js drives toward). Glb files usually face +Z or +X, so it
      guesses that; "Turn 90°" and "Flip front" fix a car that comes out sideways or backwards. Stored as quarter turns of the model inside its holder.
   2. Finds the wheels: parts named wheel / tyre / tire / rim (a "steering wheel" is skipped), else round, thin, low parts near the corners. You can also tap the
      four wheels yourself. Each wheel gets a pivot (steering) and an axle (spin) at its centre, so it turns and rolls about its own middle.
   3. Fits the vehicle: length, width, height and wheel radius in metres from the model and the holder's scale (refitted whenever you start driving, so rescaling
      the car after converting just works).
   All of it is plain JSON in o.meta.car = {on, turn, wheels:[[path,...]x4]|null, speed}; the wheel pivots are rebuilt from it when a project reopens.
   Approximated: one body for collision circles (not a hull), flat ground only, no suspension, a model baked into a single mesh has no wheels to turn. */
import {pathOf,nodeAt} from './scenekit.js';

const WHEEL=/wheel|tyre|tire|\brim\b|hubcap|felge|reifen|\broue\b|rueda|ruota|pneu/i, NOT=/steer|volant|lenk|spare/i;
const isW=n=>WHEEL.test(n.name||'')&&!NOT.test(n.name||'');
export const SPEEDS=[['12','Slow'],['20','Normal'],['32','Fast']];

/* measure with the holder at identity, so boxes are in the car's own frame (x across, y up, z along), whatever the holder's scale and turn */
export function withIdentity(h,fn){
  const p=h.position.clone(),q=h.quaternion.clone(),s=h.scale.clone();
  h.position.set(0,0,0);h.quaternion.identity();h.scale.set(1,1,1);h.updateMatrixWorld(true);
  try{return fn();}finally{h.position.copy(p);h.quaternion.copy(q);h.scale.copy(s);h.updateMatrixWorld(true);}
}
const boxOf=(THREE,n,precise=false)=>new THREE.Box3().setFromObject(n,precise);
const meshesOf=n=>{const a=[];n.traverse(m=>{if(m.isMesh)a.push(m);});return a;};

/* wheels in the car frame (root already oriented, holder at identity). Returns {wheels:[{nodes,box,c,r}], how} with up to four, one per corner. */
export function detectWheels(THREE,root,car){
  const H=car.max.y-car.min.y,W=car.max.x-car.min.x,L=car.max.z-car.min.z,ctr=car.getCenter(new THREE.Vector3());
  let units=[];
  root.traverse(n=>{if(n===root||!isW(n))return;let top=n,p=n.parent;while(p&&p!==root){if(isW(p))top=p;p=p.parent;}if(!units.includes(top)&&meshesOf(top).length)units.push(top);});
  let how='names';
  const tooBig=u=>{const b=boxOf(THREE,u),s=b.getSize(new THREE.Vector3());return s.x>.55*W||s.z>.45*L;};
  // a node called "Wheels" that holds all four: use its children instead
  for(let k=0;k<2;k++)units=units.flatMap(u=>tooBig(u)&&u.children.length?u.children.filter(ch=>meshesOf(ch).length):[u]);
  if(units.length<4){ // shape: thin round parts, low, out toward the sides
    how='shape';units=[];
    root.traverse(m=>{if(!m.isMesh)return;const b=boxOf(THREE,m),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),d=Math.max(s.y,s.z);
      if(d>.14*H&&d<.7*H&&Math.abs(s.y-s.z)<.22*d&&s.x<.85*d&&c.y<ctr.y&&Math.abs(c.x-ctr.x)>.2*W&&b.min.y<car.min.y+.25*H)units.push(m);});
  }
  // parts at nearly the same spot (tyre + rim + hub) are one wheel
  const items=units.map(u=>{const b=boxOf(THREE,u),s=b.getSize(new THREE.Vector3());return {nodes:[u],box:b,c:b.getCenter(new THREE.Vector3()),d:Math.max(s.y,s.z)};});
  const merged=[];
  for(const it of items){const m=merged.find(g=>g.c.distanceTo(it.c)<.5*Math.max(g.d,it.d));if(m){m.nodes.push(...it.nodes);m.box.union(it.box);m.c=m.box.getCenter(new THREE.Vector3());const s=m.box.getSize(new THREE.Vector3());m.d=Math.max(s.y,s.z);}else merged.push(it);}
  const cand=merged.filter(g=>g.c.y<ctr.y+.1*H&&g.d<.7*H&&g.d>.1*H&&Math.abs(g.c.x-ctr.x)>.15*W);
  const chosen=[];
  for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ // front-left, front-right, rear-left, rear-right (front is -Z)
    const tx=ctr.x+sx*W/2,tz=ctr.z+sz*L/2;let best=null,bd=1e9;
    for(const g of cand){if(chosen.includes(g))continue;if(Math.sign(g.c.x-ctr.x)!==sx)continue;const d=Math.hypot(g.c.x-tx,g.c.z-tz);if(d<bd){bd=d;best=g;}}
    if(best&&bd<.45*L)chosen.push(best);
  }
  const wheels=chosen.map(g=>({nodes:g.nodes,box:g.box,c:g.c,r:Math.max(g.box.max.y-g.box.min.y,g.box.max.z-g.box.min.z)/2}));
  return {wheels:wheels.length===4?wheels:wheels.length>=2?wheels:[],how:wheels.length?how:'none',found:wheels.length};
}

export function createCarTools(c){
  const {THREE,S,bump,toast,objById,renderObjList,refreshInspector,camera,canvas,el,btn,sec,chipRow}=c;
  const ray=new THREE.Raycaster();
  const rec=new WeakMap(); // object -> {wheels:[{pv,w,nodes:[{node,parent,index,matrix}]}]}

  const eligible=o=>!!(o&&o.kind==='mesh'&&o.meta&&o.meta.collide&&!o.meta.player&&!o.meta.form&&!(o.meta.n0w&&o.meta.n0w.prefab));
  const isCar=o=>!!(o&&o.meta&&o.meta.car&&o.meta.car.on&&o.meta.vehicle);

  /* put the root's quarter turn in place and keep it centred over the holder's origin, sitting on the ground */
  function orient(o,cfg){
    const root=o.root,h=o.holder;
    root.rotation.y=0;root.updateMatrixWorld(true);
    const base=withIdentity(h,()=>{const b=boxOf(THREE,root),s=b.getSize(new THREE.Vector3());return s.x>s.z*1.05?1:2;});
    root.rotation.y=((base+(cfg.turn||0))%4)*Math.PI/2;
    withIdentity(h,()=>{const b=boxOf(THREE,root),ct=b.getCenter(new THREE.Vector3());root.position.x-=ct.x;root.position.z-=ct.z;root.updateMatrixWorld(true);});
    return base;
  }

  function revert(o){
    const r=rec.get(o);
    if(r){
      // put the parts back where they were, lowest index first so every sibling lands in its old slot
      for(const x of r.wheels.flatMap(w=>w.nodes).sort((a,b)=>a.index-b.index)){const p=x.parent;if(x.node.parent)x.node.parent.remove(x.node);p.add(x.node);p.children.pop();p.children.splice(Math.min(x.index,p.children.length),0,x.node);x.matrix.decompose(x.node.position,x.node.quaternion,x.node.scale);x.node.updateMatrix();}
      for(const w of r.wheels)if(w.pv.parent)w.pv.parent.remove(w.pv);
      rec.delete(o);
    }
    if(o.meta.vehicle&&o.meta.car){delete o.meta.vehicle;}
    o.holder.updateMatrixWorld(true);
  }

  /* (re)measure the car and its wheels: call whenever the holder's scale may have changed */
  function fit(o){
    const v=o.meta.vehicle,h=o.holder;if(!v)return;
    const dims=withIdentity(h,()=>{const b=boxOf(THREE,h),s=b.getSize(new THREE.Vector3());return {s,y0:b.min.y};});
    const sc=h.scale,sa=(Math.abs(sc.x)+Math.abs(sc.y))/2;
    v.wid=dims.s.x*Math.abs(sc.x);v.len=dims.s.z*Math.abs(sc.z);v.h=dims.s.y*Math.abs(sc.y);
    (v.wheels||[]).forEach(w=>{w.r=Math.max(.05,w.rl*sa);});
  }

  function apply(o,cfg){
    if(!eligible(o))return null;
    revert(o);
    cfg={on:true,turn:0,wheels:null,speed:20,...cfg};
    const root=o.root,h=o.holder;
    orient(o,cfg);
    // wheels: the saved paths (pristine tree), or detection
    let wheels=null,how=cfg.how||'saved';
    if(cfg.wheels&&cfg.wheels.length){
      wheels=withIdentity(h,()=>cfg.wheels.map(paths=>{const nodes=paths.map(p=>nodeAt(root,p)).filter(Boolean);if(!nodes.length)return null;const b=new THREE.Box3();nodes.forEach(n=>b.union(boxOf(THREE,n)));const s=b.getSize(new THREE.Vector3());return {nodes,box:b,c:b.getCenter(new THREE.Vector3()),r:Math.max(s.y,s.z)/2};}).filter(Boolean));
    }else{
      const d=withIdentity(h,()=>detectWheels(THREE,root,boxOf(THREE,root)));
      wheels=d.wheels;how=d.how;
    }
    // pristine facts first: where every wheel part sits in the original tree (paths for saving, parents and slots for undoing)
    const paths=wheels.map(wl=>wl.nodes.map(n=>pathOf(root,n))),recs=wheels.map(wl=>wl.nodes.map(n=>({node:n,parent:n.parent,index:n.parent.children.indexOf(n),matrix:n.matrix.clone()})));
    const meta=o.meta,v={speed:cfg.speed,v:0,occupied:false,imported:true,wheels:[],len:3,wid:1.6,h:1.4,how};
    const saved=[];
    withIdentity(h,()=>{
      let wi=0;
      const zs=wheels.map(w=>w.c.z),zMid=zs.length?(Math.min(...zs)+Math.max(...zs))/2:0;
      for(const wl of wheels){
        const pv=new THREE.Group(),ax=new THREE.Group();pv.name='WheelPivot';ax.name='WheelAxle';pv.userData.carPart=ax.userData.carPart=true;
        pv.position.copy(wl.c);pv.add(ax);h.add(pv);h.updateMatrixWorld(true);
        const nodes=recs[wi++];
        nodes.forEach(x=>ax.attach(x.node));
        v.wheels.push({pv,w:ax,front:wl.c.z<zMid,rl:wl.r,r:wl.r,dir:-1});
        saved.push({pv,w:ax,nodes});
      }
    });
    rec.set(o,{wheels:saved});
    meta.car={on:true,turn:cfg.turn||0,speed:cfg.speed,wheels:paths.length?paths:null,how};
    meta.vehicle=v;
    v.refit=()=>fit(o);
    fit(o);
    meta.collide=meta.collide||'mesh';
    h.updateMatrixWorld(true);bump();
    return {wheels:v.wheels.length,how};
  }

  function remove(o){revert(o);delete o.meta.car;delete o.meta.vehicle;bump();}
  const sideStart=o=>{const b=new THREE.Box3().setFromObject(o.holder),ct=b.getCenter(new THREE.Vector3()),sz=b.getSize(new THREE.Vector3());return [ct.x+sz.x/2+1.3,0,ct.z];};

  /* tap-to-pick wheels: the model goes back to its original tree while you tap, then the four taps become the wheels */
  const PICK={on:false,o:null,units:[],off:null,bar:null};
  function endPick(apply_){
    if(!PICK.on)return;PICK.on=false;window.__placing=false;if(PICK.off)PICK.off();PICK.off=null;if(PICK.bar){PICK.bar.remove();PICK.bar=null;}
    const o=PICK.o;PICK.o=null;
    if(apply_&&PICK.units.length){const cfg={...(o.meta.car||{}),wheels:PICK.units.map(u=>u.map(n=>pathOf(o.root,n)))};apply(o,cfg);toast(PICK.units.length+' wheel'+(PICK.units.length>1?'s':'')+' set.');}
    else if(o.meta.car&&o.meta.car.on)apply(o,o.meta.car);
    refreshInspector&&refreshInspector();
  }
  function startPick(o){
    if(PICK.on)return;
    const cfg=o.meta.car||{on:true};revert(o);PICK.on=true;PICK.o=o;PICK.units=[];window.__placing=true;
    const bar=el('div','');bar.setAttribute('style','position:fixed;left:50%;transform:translateX(-50%);bottom:calc(82px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;flex-direction:column;gap:8px;align-items:center;padding:10px 12px;border-radius:22px;background:rgba(20,20,22,.78);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);color:#fff;font:600 13px/1.3 system-ui;max-width:calc(100vw - 24px)');
    const msg=el('div','','Tap each wheel (0 of 4)'),row=el('div','');row.style.cssText='display:flex;gap:8px';
    const mk=(t,f,pri)=>{const b=el('button','chip'+(pri?' pri':''),t);b.type='button';b.style.minHeight='44px';b.addEventListener('click',f);return b;};
    row.append(mk('Cancel',()=>endPick(false)),mk('Clear',()=>{PICK.units=[];msg.textContent='Tap each wheel (0 of 4)';}),mk('Done',()=>endPick(true),true));bar.append(msg,row);document.body.appendChild(bar);PICK.bar=bar;
    let d0=null;const dn=e=>{if(e.target===canvas)d0={x:e.clientX,y:e.clientY,t:performance.now()};},up=e=>{
      if(!d0||e.target!==canvas)return;const m=Math.hypot(e.clientX-d0.x,e.clientY-d0.y),dt=performance.now()-d0.t;d0=null;if(m>8||dt>500)return;
      const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1)),camera);
      const hit=ray.intersectObject(o.holder,true).find(i=>i.object.isMesh);if(!hit)return;
      const root=o.root,mesh=hit.object;
      // the part you tapped plus parts sitting at the same spot (rim, hub) form the wheel
      const unit=withIdentity(o.holder,()=>{const b=boxOf(THREE,mesh),ct=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3()),d=Math.max(s.y,s.z),list=[mesh];
        meshesOf(root).forEach(m2=>{if(m2===mesh)return;const b2=boxOf(THREE,m2);if(b2.getCenter(new THREE.Vector3()).distanceTo(ct)<.35*d&&Math.max(b2.max.y-b2.min.y,b2.max.z-b2.min.z)<1.6*d)list.push(m2);});return list;});
      const at=PICK.units.findIndex(u=>u.includes(mesh));
      if(at>=0)PICK.units.splice(at,1);else if(PICK.units.length<4)PICK.units.push(unit);else {toast('That is four wheels. Tap one again to remove it, or press Done.');return;}
      msg.textContent='Tap each wheel ('+PICK.units.length+' of 4)'+(PICK.units.length===4?'. Press Done':'');
    };
    document.addEventListener('pointerdown',dn,true);document.addEventListener('pointerup',up,true);PICK.off=()=>{document.removeEventListener('pointerdown',dn,true);document.removeEventListener('pointerup',up,true);};
    toast('Tap each wheel on the car.',3000);
  }

  function panel(parent,o){
    if(!eligible(o))return;
    const on=isCar(o),s=sec(parent,'Role',on?'Car':'Prop');
    chipRow(s,[['prop','Prop'],['car','Car']],v=>(on?'car':'prop')===v,v=>{
      if(v==='car'){const r=apply(o,{on:true});toast(r?(r.wheels>=4?'Car ready: '+r.wheels+' wheels found.':r.wheels?'Car ready, but only '+r.wheels+' wheels found. Use Pick wheels.':'Car ready, no wheels found (it will glide). Use Pick wheels.'):'This model can’t be a car.',4200);}
      else remove(o);
      renderObjList&&renderObjList();refreshInspector&&refreshInspector();});
    if(!on){s.appendChild(el('div','note','Mark a model as a car to drive it: it finds the wheels and fits its size. Then press Drive here, or walk up to it in World and press Drive.'));return;}
    const car=o.meta.car,v=o.meta.vehicle;
    s.appendChild(el('div','note',v.wheels.length?v.wheels.length+' wheel'+(v.wheels.length>1?'s':'')+' '+(v.how==='names'?'found by name':v.how==='shape'?'found by shape':'set by you')+'. '+(v.len).toFixed(1)+' m long, '+(v.wid).toFixed(1)+' m wide.':'No wheels found, so it will glide without turning them. Use Pick wheels.'));
    const row=el('div','chips');
    row.append(btn('Turn 90°','',()=>{apply(o,{...car,turn:((car.turn||0)+1)%4});refreshInspector&&refreshInspector();}),btn('Flip front','',()=>{apply(o,{...car,turn:((car.turn||0)+2)%4});refreshInspector&&refreshInspector();}),btn('Pick wheels','',()=>startPick(o)),btn('Find wheels','',()=>{apply(o,{...car,wheels:null});refreshInspector&&refreshInspector();}));
    s.appendChild(row);
    s.appendChild(el('div','note','The front is the end it drives toward. If it drives backwards, press Flip front.'));
    chipRow(s,SPEEDS,x=>String(v.speed)===x,x=>{v.speed=+x;car.speed=+x;});
    s.appendChild(btn('Drive here','pri',()=>c.driveNow&&c.driveNow(o)));
    s.appendChild(el('div','note','In World: W and S go and reverse, A and D steer, Space brakes, E gets in and out (or the Drive button).'));
  }
  return {eligible,isCar,apply,remove,revert,fit,panel,detectWheels,sideStart,startPick,get picking(){return PICK.on;}};
}
