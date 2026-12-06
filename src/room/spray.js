// Spray-paint wall: stroke ops are replayed deterministically (undo / save / reload), drips optional.
import * as THREE from 'three';
const KEY='n0ise-room-spray';
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const COLORS=['#ff1f4b','#c6ff00','#19e3ff','#ffd400','#ffffff','#111111','#ff2bd6','#7b5cff'];
export function createSpray({paintCv,paintTex,paint,camera,dom,panel,onChange,sfx}){
  const g=paintCv.getContext('2d'),S=paintCv.width/2048;let ops=[],cur=null,active=false,drips=[];
  const st={color:COLORS[0],size:34,drips:true};
  const ray=new THREE.Raycaster(),v=new THREE.Vector2();
  const dab=(op,x,y,k)=>{const r=rng(op.seed+k*977),R=op.r*S,n=Math.round(10+R*.7);g.fillStyle=op.c;
    for(let i=0;i<n;i++){const a=r()*6.283,d=Math.pow(r(),.6)*R,s=(.7+r()*1.6)*Math.max(.6,S);g.globalAlpha=.35+r()*.5;g.fillRect(x+Math.cos(a)*d,y+Math.sin(a)*d,s,s)}g.globalAlpha=1};
  const drawOp=op=>{if(op.t==='d'){g.fillStyle=op.c;g.fillRect(op.x-op.w/2,op.y,op.w,op.l);g.beginPath();g.arc(op.x,op.y+op.l,op.w*.7,0,7);g.fill()}
    else for(let i=0;i<op.p.length;i+=2)dab(op,op.p[i],op.p[i+1],i)};
  const replay=()=>{g.clearRect(0,0,paintCv.width,paintCv.height);ops.forEach(drawOp);paintTex.needsUpdate=true};
  const save=()=>{try{const s=JSON.stringify(ops);if(s.length<1.8e6)localStorage.setItem(KEY,s)}catch(e){}};
  try{ops=JSON.parse(localStorage.getItem(KEY)||'[]')||[];if(ops.length)replay()}catch(e){ops=[]}
  const uv=e=>{const rc=dom.getBoundingClientRect();v.set((e.clientX-rc.left)/rc.width*2-1,-((e.clientY-rc.top)/rc.height)*2+1);ray.setFromCamera(v,camera);const h=ray.intersectObject(paint)[0];return h&&h.uv?[h.uv.x*paintCv.width,(1-h.uv.y)*paintCv.height]:null};
  let last=null,dwell=0;
  const add=(x,y)=>{x=Math.round(x);y=Math.round(y);if(last){const dx=x-last[0],dy=y-last[1],d=Math.hypot(dx,dy),sp=Math.max(3,st.size*S*.35);if(d<sp)return;const n=Math.ceil(d/sp);for(let i=1;i<=n;i++){const px=Math.round(last[0]+dx*i/n),py=Math.round(last[1]+dy*i/n);cur.p.push(px,py);dab(cur,px,py,cur.p.length-2)}dwell=Math.max(0,dwell-d*.02)}
    else{cur.p.push(x,y);dab(cur,x,y,0)}
    last=[x,y];paintTex.needsUpdate=true};
  dom.addEventListener('pointerdown',e=>{if(!active||e.target!==dom)return;const p=uv(e);if(!p)return;dom.setPointerCapture(e.pointerId);cur={t:'s',c:st.color,r:st.size,seed:(Math.random()*1e9)|0,p:[]};last=null;dwell=0;add(p[0],p[1]);sfx&&sfx.spray(true);e.preventDefault()});
  dom.addEventListener('pointermove',e=>{if(!cur)return;const p=uv(e);if(p)add(p[0],p[1]);e.preventDefault()});
  const end=()=>{if(!cur)return;ops.push(cur);if(cur.p.length>1600)cur.p.length=1600;cur=null;last=null;save();onChange&&onChange();sfx&&sfx.spray(false)};
  dom.addEventListener('pointerup',end);dom.addEventListener('pointercancel',end);
  // dwell spawns drips
  const tick=dt=>{if(cur&&last&&st.drips){dwell+=dt;if(dwell>.5){dwell=0;drips.push({x:last[0],y:last[1],l:0,w:Math.max(2,st.size*S*.13),c:st.color,sp:(30+Math.random()*40)*S,max:(60+Math.random()*130)*S})}}
    drips=drips.filter(d=>{d.l+=d.sp*dt;g.fillStyle=d.c;g.fillRect(d.x-d.w/2,d.y+d.l-d.sp*dt,d.w,d.sp*dt+1);paintTex.needsUpdate=true;d.sp*=Math.pow(.6,dt);if(d.l>=d.max||d.sp<2){ops.push({t:'d',c:d.c,x:Math.round(d.x),y:Math.round(d.y),w:d.w,l:Math.round(d.l)});g.beginPath();g.arc(d.x,d.y+d.l,d.w*.7,0,7);g.fill();save();return false}return true})};
  // panel
  panel.innerHTML=`<div class="sw">${COLORS.map(c=>`<button type="button" class="swc" data-c="${c}" style="background:${c}" aria-label="colour ${c}"></button>`).join('')}<input type="color" id="spC" value="${st.color}" aria-label="custom colour"></div>
   <label>size <input type="range" id="spS" min="8" max="90" value="${st.size}"></label><label class="chk"><input type="checkbox" id="spD" checked> drips</label>
   <div class="row"><button type="button" id="spU">undo</button><button type="button" id="spX">clear</button><button type="button" id="spOk" class="pri">done</button></div>`;
  const sel=c=>{st.color=c;panel.querySelectorAll('.swc').forEach(b=>b.classList.toggle('on',b.dataset.c===c))};sel(st.color);
  panel.querySelectorAll('.swc').forEach(b=>b.onclick=()=>sel(b.dataset.c));
  panel.querySelector('#spC').oninput=e=>sel(e.target.value);panel.querySelector('#spS').oninput=e=>st.size=+e.target.value;panel.querySelector('#spD').onchange=e=>st.drips=e.target.checked;
  panel.querySelector('#spU').onclick=()=>{ops.pop();replay();save()};
  panel.querySelector('#spX').onclick=()=>{if(ops.length&&!confirm('Wipe all the paint off the wall?'))return;ops=[];replay();save()};
  return {tick,set active(a){active=a},get active(){return active},get count(){return ops.length},clear(){ops=[];replay();save()},st};
}
