// Spray-paint wall. Each stroke is a list of points replayed deterministically (undo / save / reload).
// A dab is a soft cone of paint (pre-rendered stamp, so it builds up like real aerosol) plus overspray mist,
// and paint that pools where the can lingers runs down the wall as drips. A 3D can follows the cursor and sprays particles.
import * as THREE from 'three';
const KEY='n0ise-room-spray2';
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const COLORS=['#e8152f','#ff6a00','#ffd400','#c6ff00','#19c3ff','#2a44ff','#ff2bd6','#ffffff','#111111','#7b5cff'];
const stamps=new Map();
function stamp(c,R){R=Math.max(2,Math.round(R));const k=c+R;if(stamps.has(k))return stamps.get(k);
  const s=document.createElement('canvas');s.width=s.height=R*2;const g=s.getContext('2d'),gr=g.createRadialGradient(R,R,0,R,R,R);
  const col=new THREE.Color(c).convertLinearToSRGB(),rgb=`${col.r*255|0},${col.g*255|0},${col.b*255|0}`;
  gr.addColorStop(0,`rgba(${rgb},.82)`);gr.addColorStop(.35,`rgba(${rgb},.58)`);gr.addColorStop(.7,`rgba(${rgb},.18)`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(0,0,R*2,R*2);
  stamps.set(k,s);if(stamps.size>200)stamps.delete(stamps.keys().next().value);return s}
export function createSpray({paintCv,paintTex,paint,camera,dom,panel,onChange,sfx,scene}){
  const g=paintCv.getContext('2d'),S=paintCv.width/2048;let ops=[],cur=null,active=false,drips=[],redo=[];
  const st={color:COLORS[0],cap:"soft",size:30,drips:true,flow:.7};
  const ray=new THREE.Raycaster(),v=new THREE.Vector2();
  // one dab: soft core + speckled overspray. k seeds the randomness so replays are identical
  const dab=(op,x,y,k)=>{const r=rng(op.seed+k*977),R=op.r*S,fl=op.f??.7;
    if(op.cap==='chisel'){
      g.fillStyle=op.c;g.globalAlpha=.35+.6*fl;
      g.beginPath();g.ellipse(x,y,R,R*.25,-.72,0,Math.PI*2);g.fill();g.globalAlpha=1;return;
    }
    if(op.cap==='solid'){
      g.fillStyle=op.c;g.globalAlpha=.6*fl;
      g.beginPath();g.arc(x,y,R*.78,0,Math.PI*2);g.fill();
    }
    g.globalAlpha=.42*fl+.16;const sp=stamp(op.c,R*1.25);g.drawImage(sp,x-sp.width/2+(r()-.5)*R*.15,y-sp.height/2+(r()-.5)*R*.15);
    g.fillStyle=op.c;const n=Math.round(14+R*.9);
    for(let i=0;i<n;i++){const a=r()*6.283,u=r(),d=(u<.7?Math.pow(r(),.8)*R*1.1:R*(1.1+r()*1.1)),s=(.5+r()*1.3)*Math.max(.7,S);g.globalAlpha=(op.cap==="solid"?.08:fl)*(u<.7?.22:.4)*(.5+r()*.5);g.fillRect(x+Math.cos(a)*d,y+Math.sin(a)*d,s,s)}
    g.globalAlpha=1};
  const drip=op=>{const r=rng(op.x*31+op.y);g.strokeStyle=op.c;g.fillStyle=op.c;g.lineCap='round';g.globalAlpha=.92;
    g.lineWidth=op.w;g.beginPath();g.moveTo(op.x,op.y);let x=op.x;const n=Math.max(2,op.l/6|0);for(let i=1;i<=n;i++){x+=(r()-.5)*.8*S;g.lineTo(x,op.y+op.l*i/n)}g.stroke();
    g.lineWidth=op.w*.55;g.beginPath();g.moveTo(op.x,op.y);g.lineTo(x,op.y+op.l*.9);g.stroke();
    g.beginPath();g.ellipse(x,op.y+op.l,op.w*.72,op.w*.95,0,0,7);g.fill();g.globalAlpha=1};
  const drawOp=op=>{if(op.t==='d')drip(op);else for(let i=0;i<op.p.length;i+=2)dab(op,op.p[i],op.p[i+1],i)};
  const replay=()=>{g.clearRect(0,0,paintCv.width,paintCv.height);ops.forEach(op=>{drawOp(op);op.runs?.forEach(drip)});paintTex.needsUpdate=true};
  const save=()=>{try{const s=JSON.stringify(ops);if(s.length<2.5e6)localStorage.setItem(KEY,s)}catch(e){}};
  try{ops=JSON.parse(localStorage.getItem(KEY)||'[]')||[];if(ops.length)replay()}catch(e){ops=[]}
  const hitOf=e=>{const rc=dom.getBoundingClientRect();v.set((e.clientX-rc.left)/rc.width*2-1,-((e.clientY-rc.top)/rc.height)*2+1);ray.setFromCamera(v,camera);return ray.intersectObject(paint)[0]};
  const uv=h=>h&&h.uv?[h.uv.x*paintCv.width,(1-h.uv.y)*paintCv.height]:null;
  /* the can in your hand + mist particles */
  const can=new THREE.Group();can.visible=false;scene&&scene.add(can);
  const capM=new THREE.MeshStandardMaterial({color:st.color,roughness:.35});
  {const body=new THREE.MeshPhysicalMaterial({color:0x202024,metalness:.7,roughness:.3,clearcoat:.6});
   const c=new THREE.Mesh(new THREE.CylinderGeometry(.033,.033,.19,24),body);c.rotation.z=Math.PI/2;can.add(c);
   const band=new THREE.Mesh(new THREE.CylinderGeometry(.0335,.0335,.07,24),capM);band.rotation.z=Math.PI/2;band.position.x=-.02;can.add(band);
   const sh=new THREE.Mesh(new THREE.SphereGeometry(.033,20,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xb8bcc4,metalness:1,roughness:.25}));sh.rotation.z=Math.PI/2;sh.position.x=.095;can.add(sh);
   const nz=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.018,12),new THREE.MeshStandardMaterial({color:0xeeeeee,roughness:.6}));nz.rotation.z=Math.PI/2;nz.position.x=.135;can.add(nz)}
  const NP=mistN();function mistN(){return 600}
  const mpos=new Float32Array(NP*3),mvel=new Float32Array(NP*3),mlife=new Float32Array(NP);
  const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(mpos,3));
  const mm=new THREE.PointsMaterial({color:st.color,size:.008,transparent:true,opacity:.6,depthWrite:false,sizeAttenuation:true});
  const mist=new THREE.Points(mg,mm);mist.frustumCulled=false;scene&&scene.add(mist);let mi=0;
  const nrm=new THREE.Vector3(1,0,0),hitP=new THREE.Vector3(),tmp=new THREE.Vector3();let hovering=false;
  function placeCan(h){if(!h)return;hitP.copy(h.point);tmp.copy(camera.position).sub(hitP).normalize();
    // hold the can ~16cm off the wall, angled toward the camera, nozzle pointing at the wall
    const p=hitP.clone().addScaledVector(nrm,.17);p.z+=.11;p.y-=.07;can.position.lerp(p,can.visible?.5:1);
    can.lookAt(hitP);can.rotateY(-Math.PI/2);can.visible=true}
  let last=null,dwell=0,lastT=0;
  const add=(x,y)=>{x=Math.round(x);y=Math.round(y);if(last){const dx=x-last[0],dy=y-last[1],d=Math.hypot(dx,dy),sp=Math.max(1,st.size*S*(cur.cap==="chisel"?.09:.28));if(d<sp){dwell+=.0;return}const n=Math.ceil(d/sp);for(let i=1;i<=n;i++){const px=Math.round(last[0]+dx*i/n),py=Math.round(last[1]+dy*i/n);cur.p.push(px,py);dab(cur,px,py,cur.p.length-2)}dwell=Math.max(0,dwell-d/(st.size*S)*.25)}
    else{cur.p.push(x,y);dab(cur,x,y,0)}
    last=[x,y];paintTex.needsUpdate=true};
  dom.addEventListener('pointerdown',e=>{if(!active||e.target!==dom)return;const h=hitOf(e),p=uv(h);if(!p)return;dom.setPointerCapture(e.pointerId);placeCan(h);
    redo=[];cur={t:'s',cap:st.cap,c:st.color,r:st.size,f:st.flow,seed:(Math.random()*1e9)|0,p:[]};last=null;dwell=0;add(p[0],p[1]);sfx&&sfx.rattle&&sfx.rattle();sfx&&sfx.spray(true);e.preventDefault()});
  dom.addEventListener('pointermove',e=>{if(!active){if(can.visible)can.visible=false;return}const h=hitOf(e);hovering=!!h;if(h)placeCan(h);else if(!cur)can.visible=false;if(!cur)return;const p=uv(h);if(p)add(p[0],p[1]);e.preventDefault()});
  const end=()=>{if(!cur)return;ops.push(cur);cur=null;last=null;save();onChange&&onChange();sfx&&sfx.spray(false)};
  dom.addEventListener('pointerup',end);dom.addEventListener('pointercancel',end);
  // lingering builds paint; past a threshold it runs
  let stamp_t=0;
  const tick=dt=>{
    if(cur&&last){dwell+=dt;stamp_t+=dt;if(stamp_t>.06){stamp_t=0;cur.p.push(last[0],last[1]);dab(cur,last[0],last[1],cur.p.length-2);paintTex.needsUpdate=true}
      if(st.drips&&dwell>.55){dwell=.1;drips.push({owner:cur,x:last[0]+(Math.random()-.5)*st.size*S*.5,y:last[1]+st.size*S*.3,l:0,w:Math.max(2,st.size*S*(.1+Math.random()*.08)),c:st.color,sp:(40+Math.random()*50)*S,max:(70+Math.random()*220)*S})}}
    drips=drips.filter(d=>{d.l+=d.sp*dt;g.fillStyle=d.c;g.globalAlpha=.9;g.beginPath();g.ellipse(d.x,d.y+d.l,d.w/2,d.w*.6,0,0,7);g.fill();g.globalAlpha=1;paintTex.needsUpdate=true;d.sp*=Math.pow(.55,dt);
      if(d.l>=d.max||d.sp<3*S){const op={t:'d',c:d.c,x:Math.round(d.x),y:Math.round(d.y),w:+d.w.toFixed(1),l:Math.round(d.l)};(d.owner.runs??=[]).push(op);drip(op);save();return false}return true});
    // mist
    if(cur&&can.visible){const noz=tmp.set(.14,0,0).applyMatrix4(can.matrixWorld).clone();const dir=hitP.clone().sub(noz);const len=dir.length();dir.normalize();
      for(let k=0;k<14;k++){const i=mi++%NP;mpos[i*3]=noz.x;mpos[i*3+1]=noz.y;mpos[i*3+2]=noz.z;const sp=len/(.09+Math.random()*.05),j=.25;
        mvel[i*3]=(dir.x+(Math.random()-.5)*j)*sp;mvel[i*3+1]=(dir.y+(Math.random()-.5)*j)*sp;mvel[i*3+2]=(dir.z+(Math.random()-.5)*j)*sp;mlife[i]=.12+Math.random()*.1}}
    for(let i=0;i<NP;i++){if(mlife[i]>0){mlife[i]-=dt;mpos[i*3]+=mvel[i*3]*dt;mpos[i*3+1]+=mvel[i*3+1]*dt;mpos[i*3+2]+=mvel[i*3+2]*dt;if(mpos[i*3]<-2.99){mpos[i*3]=-2.99;mvel[i*3]=0;mvel[i*3+1]*=.2;mvel[i*3+2]*=.2}if(mlife[i]<=0)mpos[i*3+1]=-99}}
    mg.attributes.position.needsUpdate=true};
  // panel
  panel.innerHTML=`<div class="ph"><button type="button" id="spFold" aria-expanded="true">− Tools</button><span>Hold still for drips</span></div>
   <div class="sw">${COLORS.map(c=>`<button type="button" class="swc" data-c="${c}" style="background:${c}" aria-label="colour ${c}"></button>`).join('')}<input type="color" id="spC" value="${st.color}" aria-label="custom colour"></div>
   <div class="row"><button id="spCap" type="button">Soft mist</button><button id="spRedo" type="button">Redo</button></div>
   <label>size <input type="range" id="spS" min="6" max="90" value="${st.size}" aria-label="cap size"></label><label>flow <input type="range" id="spF" min="20" max="100" value="${st.flow*100}" aria-label="flow"></label><label class="chk"><input type="checkbox" id="spD" checked> drips</label>
   <div class="row"><button type="button" id="spU">Undo</button><button type="button" id="spX">Clear wall</button><button type="button" id="spOk" class="pri">Done</button></div>`;
  const sel=c=>{st.color=c;capM.color.set(c);mm.color.set(c);panel.querySelectorAll('.swc').forEach(b=>b.classList.toggle('on',b.dataset.c===c))};sel(st.color);
  panel.querySelectorAll('.swc').forEach(b=>b.onclick=()=>{sel(b.dataset.c);sfx&&sfx.rattle&&sfx.rattle()});
  panel.querySelector('#spC').oninput=e=>sel(e.target.value);panel.querySelector('#spS').oninput=e=>st.size=+e.target.value;panel.querySelector('#spF').oninput=e=>st.flow=e.target.value/100;panel.querySelector('#spD').onchange=e=>st.drips=e.target.checked;
  panel.querySelector('#spFold').onclick=e=>{
    const folded=e.currentTarget.getAttribute('aria-expanded')==='true';
    e.currentTarget.setAttribute('aria-expanded',String(!folded));
    e.currentTarget.textContent=folded?'+ Tools':'− Tools';
    for(const item of panel.querySelectorAll(':scope > :not(.ph), .ph span'))item.style.display=folded?'none':'';
  };
  const caps={soft:'Soft mist',solid:'Fat cap',chisel:'Chisel'};
  panel.querySelector('#spCap').onclick=e=>{
    st.cap=({soft:'solid',solid:'chisel',chisel:'soft'})[st.cap];
    e.currentTarget.textContent=caps[st.cap];
  };
  function refresh(){drips=[];replay();save();onChange?.()}
  function undo(){
    if(cur||!ops.length)return;
    let i=ops.length-1;
    while(i>0&&ops[i].t==='d')i--;
    redo.push(ops.splice(i));refresh();
  }
  function restore(){if(!cur&&redo.length){ops.push(...redo.pop());refresh()}}
  panel.querySelector('#spU').onclick=undo;
  panel.querySelector('#spRedo').onclick=restore;
  window.addEventListener('keydown',e=>{
    if(!active||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='z')return;
    e.preventDefault();e.shiftKey?restore():undo();
  });
  panel.querySelector('#spX').onclick=()=>{if(ops.length&&confirm('Wipe all the paint off the wall?')){redo.push(ops);ops=[];refresh()}};
  return {tick,set active(a){active=a;if(!a){end();can.visible=false}},get active(){return active},get count(){return ops.length},clear(){ops=[];redo=[];refresh()},st,sel};
}
