/* The phone: a camera app you take out in play (first person or over the shoulder).
   It is the in-game version of setting up a camera for the scene. Three modes:
     Photo   a quick still of what you see, through the camera body (iPhone, 35mm, Polaroid...)
     Render  a path-traced picture from exactly where you stand: real light bounces, reflections, depth of field.
             Lens, aperture, focus, exposure, quality and size are the same controls as Render scene in the editor.
     Video   records the viewfinder, through the body look
   The traditional route stays: "Classic tools" in the Pro sheet brings back the old lens/frame/grid bar, shutter and video button.
   The path-traced render does not include shader effects or screen effects (same as Render scene), and takes seconds to a minute. */
const MODES=[['photo','Photo'],['render','Render'],['video','Video']];
const FSTOPS=[1.4,2,2.8,4,5.6,8,11,16];
const QUAL=[[60,'Draft'],[150,'Good'],[400,'Fine']];
const SIZES=[[720,'Phone'],[1280,'HD'],[1920,'Large']];
const FOCUS=[[0,'Auto'],[.6,'0.6 m'],[1.5,'1.5 m'],[3,'3 m'],[6,'6 m'],[15,'15 m'],[80,'Far']];
const LENS=[14,18,24,26,35,50,85,135];
const css=`
body[data-phonecam]:not([data-classic]) [data-oldui]{display:none!important}
.n0p{position:fixed;inset:0;z-index:63;pointer-events:none;display:none;font:600 12px system-ui,-apple-system,sans-serif;color:#fff}
.n0p[data-on]{display:block}
.n0p .bz{position:fixed;border-radius:28px;box-shadow:0 0 0 7px rgba(8,8,10,.94),0 0 0 8px rgba(255,255,255,.22),0 20px 60px rgba(0,0,0,.5);transition:opacity .25s,transform .35s cubic-bezier(.2,.9,.25,1.05);transform-origin:50% 100%}
.n0p:not([data-up]) .bz{opacity:0;transform:translateY(60px) scale(.94)}
.n0p .isl{position:absolute;left:50%;top:9px;width:64px;height:16px;margin-left:-32px;border-radius:9px;background:#050506;box-shadow:0 0 0 1px rgba(255,255,255,.12)}
.n0p .st{position:absolute;left:50%;top:32px;transform:translateX(-50%);white-space:nowrap;font:700 11px ui-monospace,Menlo,monospace;letter-spacing:.06em;text-shadow:0 1px 3px #000;opacity:.95}
.n0p .ret{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border:1.5px solid rgba(255,255,255,.75);border-radius:6px;opacity:.0;transition:opacity .2s}
.n0p[data-mode=render] .ret{opacity:.9}
.n0p .dock{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));width:min(94vw,440px);transform:translateX(-50%) translateY(0);pointer-events:auto;padding:8px 10px 10px;border-radius:34px;background:rgba(20,20,22,.62);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.28);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 12px 40px rgba(0,0,0,.4);transition:transform .38s cubic-bezier(.2,.9,.25,1.05),opacity .25s}
.n0p:not([data-up]) .dock{transform:translateX(-50%) translateY(140%);opacity:0}
.n0p .seg{display:flex;justify-content:center;gap:2px;margin:0 auto 8px;width:max-content;padding:3px;border-radius:22px;background:rgba(0,0,0,.28)}
.n0p button{font:inherit;color:inherit;cursor:pointer;border:0;background:transparent;-webkit-tap-highlight-color:transparent}
.n0p .seg button{min-height:44px;min-width:76px;padding:0 14px;border-radius:19px;letter-spacing:.06em;font-weight:700}
.n0p button[aria-pressed=true]{background:#f2efe9;color:#111}
.n0p .row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.n0p .sh{width:72px;height:72px;border-radius:50%;border:4px solid #fff;background:rgba(255,255,255,.2);padding:0;position:relative;transition:background .2s,border-radius .2s}
.n0p .sh::after{content:"";position:absolute;inset:6px;border-radius:50%;background:#fff;transition:background .2s,border-radius .2s,inset .2s}
.n0p[data-mode=render] .sh::after{background:conic-gradient(#fff,#bbb,#fff,#bbb,#fff)}
.n0p[data-mode=video] .sh::after{background:#e03030}
.n0p[data-mode=video][data-rec] .sh::after{border-radius:8px;inset:20px}
.n0p .sh[disabled]{opacity:.5}
.n0p .side{width:56px;height:56px;flex:none;border-radius:50%;border:1px solid rgba(255,255,255,.3)!important;background:rgba(255,255,255,.1);display:grid;place-items:center;overflow:hidden;padding:0;font-size:11px;letter-spacing:.05em}
.n0p .side img{width:56px;height:56px;object-fit:cover;display:block}
.n0p .sheet{position:fixed;left:50%;bottom:calc(168px + env(safe-area-inset-bottom));width:min(94vw,440px);max-height:min(48dvh,420px);overflow-y:auto;transform:translateX(-50%);pointer-events:auto;padding:12px;border-radius:26px;background:rgba(20,20,22,.7);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.28);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 12px 40px rgba(0,0,0,.4);display:none;overscroll-behavior:contain}
.n0p .sheet[data-open]{display:block}
.n0p .sheet h4{margin:10px 2px 6px;font:700 10px system-ui;letter-spacing:.12em;text-transform:uppercase;opacity:.65}
.n0p .sheet h4:first-child{margin-top:0}
.n0p .pills{display:flex;flex-wrap:wrap;gap:4px}
.n0p .pills button{min-height:44px;min-width:44px;padding:0 11px;border-radius:22px;border:1px solid rgba(255,255,255,.22);font-weight:700}
.n0p .sheet input[type=range]{width:100%;min-height:44px}
.n0p .note{font-weight:500;opacity:.6;font-size:11px;margin:4px 2px}
.n0p .dev{position:fixed;display:none;place-items:center;text-align:center;background:rgba(6,6,8,.72);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-radius:28px;pointer-events:auto}
.n0p .dev[data-open]{display:grid}
.n0p .dev .bar{width:62%;height:4px;border-radius:2px;background:rgba(255,255,255,.2);margin:10px auto 14px;overflow:hidden}
.n0p .dev .bar i{display:block;height:100%;width:0;background:#fff}
.n0p .dev button{min-height:44px;padding:0 18px;border-radius:22px;border:1px solid rgba(255,255,255,.4);font-weight:700}
.n0p .cd{position:fixed;inset:0;display:none;place-items:center;font:800 120px system-ui;text-shadow:0 4px 30px rgba(0,0,0,.6)}
@media (prefers-reduced-motion:reduce){.n0p *{transition:none!important}}
`;
export function installPhoneCam(c){
  const {PH,THREE,camera,canvas,scene,S,walk,ingame,toast,bump,hap,pathTraceStill,getHdr}=c,X=PH&&PH.tools;
  if(!X||!ingame||!PH.addShot)return null;
  const {T,bar,mark,setLens,paintFrame,frame}=X;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const L={mode:'photo',fstop:2.8,focus:0,ev:0,q:150,w:1280,open:false,busy:false,cancel:false,up:false,classic:false};
  try{Object.assign(L,JSON.parse(localStorage.getItem('n0ise.phone')||'{}'),{busy:false,cancel:false,up:false,open:false,classic:false});}catch(e){}
  const save=()=>{try{localStorage.setItem('n0ise.phone',JSON.stringify({mode:L.mode,fstop:L.fstop,focus:L.focus,ev:L.ev,q:L.q,w:L.w}));}catch(e){}};
  const mk=(tag,cls,txt,attrs)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(attrs)for(const k in attrs)e.setAttribute(k,attrs[k]);return e;};
  const root=mk('div','n0p',null,{role:'group','aria-label':'Phone camera'});
  const bz=mk('div','bz'),isl=mk('i','isl'),status=mk('div','st'),ret=mk('div','ret');bz.append(isl,status,ret);
  const dev=mk('div','dev',null,{role:'status','aria-live':'polite'}),devT=mk('div',null,'Developing'),devB=mk('div','bar'),devI=document.createElement('i'),devC=mk('button',null,'Cancel');devB.appendChild(devI);dev.append(devT,devB,devC);
  const cd=mk('div','cd');
  const dock=mk('div','dock'),seg=mk('div','seg',null,{role:'tablist','aria-label':'Camera mode'}),row=mk('div','row');
  const modeB=MODES.map(([id,l])=>{const b=mk('button',null,l,{type:'button',role:'tab','aria-label':l+' mode'});b.addEventListener('click',e=>{e.stopPropagation();setMode(id);});seg.appendChild(b);return [id,b];});
  const pro=mk('button','side','Pro',{type:'button','aria-label':'Camera settings'}),sh=mk('button','sh',null,{type:'button','aria-label':'Shutter'}),thumb=mk('button','side','Roll',{type:'button','aria-label':'Save the last picture'});
  row.append(pro,sh,thumb);dock.append(seg,row);
  const sheet=mk('div','sheet',null,{role:'region','aria-label':'Camera settings'});
  root.append(bz,dev,cd,sheet,dock);document.body.appendChild(root);
  /* tag the old controls so they hide unless Classic tools is on */
  [bar,PH.shut,PH.vf,PH.videoBtn].forEach(e=>e&&e.setAttribute('data-oldui',''));
  document.body.setAttribute('data-phonecam','');
  if(PH.toggle){PH.toggle.textContent='CAMERA';PH.toggle.setAttribute('aria-label','Take out the camera (P)');}
  /* settings sheet */
  const pills=(title,items,get,set,note)=>{const h=mk('h4',null,title);sheet.appendChild(h);const p=mk('div','pills');const bs=items.map(([v,l])=>{const b=mk('button',null,l,{type:'button'});b.addEventListener('click',e=>{e.stopPropagation();set(v);paint();});p.appendChild(b);return [v,b];});sheet.appendChild(p);if(note)sheet.appendChild(mk('div','note',note));return ()=>bs.forEach(([v,b])=>b.setAttribute('aria-pressed',String(get(v))));};
  const slider=(title,min,max,step,get,set,fmt,note)=>{sheet.appendChild(mk('h4',null,title));const i=mk('input',null,null,{type:'range',min,max,step,'aria-label':title});const o=mk('div','note');i.value=get();const f=()=>{o.textContent=fmt(+i.value);};f();i.addEventListener('input',e=>{e.stopPropagation();set(+i.value);f();paint();});i.addEventListener('pointerdown',e=>e.stopPropagation());sheet.append(i,o);if(note)sheet.appendChild(mk('div','note',note));return ()=>{i.value=get();f();};};
  const currentMm=()=>Math.round(36/Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)*.364);
  const refresh=[];
  refresh.push(pills('Body',ingame.BODIES.map(b=>[b.id,b.name]),v=>ingame.body===v,v=>ingame.setBody(v)));
  refresh.push(slider('Lens',14,135,1,()=>currentMm(),v=>{if(!camera._std)camera._std=camera.fov;setLens(Math.round(v));paint();},v=>v+' mm',null));
  refresh.push(pills('Frame',[[0,'Full'],[3/2,'3:2'],[4/3,'4:3'],[4/5,'4:5'],[1,'1:1'],[16/9,'16:9'],[9/16,'9:16'],[2.39,'2.39']],v=>Math.abs(T.asp-v)<.01,v=>{T.asp=v;paintFrame();}));
  refresh.push(pills('Aperture (Render)',FSTOPS.map(f=>[f,'ƒ/'+f]),v=>L.fstop===v,v=>{L.fstop=v;save();},'A wide aperture blurs what is nearer or farther than the focus.'));
  refresh.push(pills('Focus (Render)',FOCUS,v=>L.focus===v,v=>{L.focus=v;save();},'Auto focuses on whatever is in the middle of the frame.'));
  refresh.push(slider('Exposure',-2,2,.1,()=>L.ev,v=>{L.ev=v;ingame.setEv(v);liveEv();save();},v=>(v>0?'+':'')+v.toFixed(1)+' EV'));
  refresh.push(pills('Render quality',QUAL,v=>L.q===v,v=>{L.q=v;save();},'Fine takes the longest. A render keeps going until it reaches its samples.'));
  refresh.push(pills('Render size',SIZES.map(([v,l])=>[v,l+' '+v]),v=>L.w===v,v=>{L.w=v;save();}));
  refresh.push(pills('Other',[['grid','Grid'],['timer','3 s timer'],['classic','Classic tools']],v=>v==='grid'?T.grid:v==='timer'?T.timer:L.classic,v=>{if(v==='grid'){T.grid=!T.grid;paintFrame();}else if(v==='timer'){T.timer=!T.timer;}else{L.classic=!L.classic;document.body.toggleAttribute('data-classic',L.classic);}},'Classic tools brings back the lens, frame and shutter bar.'));
  function paint(){modeB.forEach(([id,b])=>b.setAttribute('aria-selected',String(id===L.mode)),modeB.forEach(([id,b])=>b.setAttribute('aria-pressed',String(id===L.mode))));refresh.forEach(f=>f());root.dataset.mode=L.mode;status.textContent=currentMm()+' mm · ƒ/'+L.fstop+' · '+(L.mode==='render'?(L.focus?L.focus+' m':'auto focus'):L.mode==='video'?(ingame.recording?'● REC':'video'):'photo');}
  function liveEv(){canvas.style.filter=L.ev&&L.up?'brightness('+Math.pow(2,L.ev).toFixed(3)+')':'';}
  function setMode(m){if(L.busy||ingame.recording)return;L.mode=m;hap&&hap(8);save();paint();}
  pro.addEventListener('click',e=>{e.stopPropagation();L.open=!L.open;sheet.toggleAttribute('data-open',L.open);pro.setAttribute('aria-pressed',String(L.open));hap&&hap(6);});
  /* layout: the bezel sits on the frame rect */
  let raf=0;
  function lay(){
    const r=frame(),i=T.asp?0:14,x=r.x+i,y=r.y+i,w=r.w-i*2,h=r.h-i*2;
    for(const el of [bz,dev]){el.style.left=x+'px';el.style.top=y+'px';el.style.width=w+'px';el.style.height=h+'px';}
    if(L.up)raf=requestAnimationFrame(lay);
  }
  function sync(){
    const on=!!document.body.dataset.walk&&PH.on;
    if(PH.strip)PH.strip.style.bottom=on&&!L.classic?'calc(176px + env(safe-area-inset-bottom))':'calc(20px + env(safe-area-inset-bottom))';
    if(on&&!L.up){L.up=true;root.setAttribute('data-on','');requestAnimationFrame(()=>root.setAttribute('data-up',''));paint();lay();liveEv();hap&&hap(10);}
    else if(!on&&L.up){L.up=false;root.removeAttribute('data-up');cancelAnimationFrame(raf);canvas.style.filter='';L.open=false;sheet.removeAttribute('data-open');pro.setAttribute('aria-pressed','false');setTimeout(()=>{if(!L.up)root.removeAttribute('data-on');},380);}
  }
  const prevCh=PH.onChange;PH.onChange=o=>{prevCh&&prevCh(o);sync();};
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-walk']});sync();
  /* what is in the middle of the frame, for auto focus */
  const rc=new THREE.Raycaster();
  function focusDist(){
    if(L.focus)return L.focus;
    try{rc.setFromCamera({x:0,y:0},camera);rc.far=300;
      const hits=rc.intersectObjects(scene.children,true);
      for(const h of hits){const o=h.object;let p=o,hid=false;while(p){if(p.visible===false){hid=true;break;}p=p.parent;}if(hid||!o.isMesh||(o.userData&&(o.userData.noView||o.userData.helper))||(o.material&&o.material.depthWrite===false&&o.material.transparent))continue;if(h.distance>.2)return h.distance;}
    }catch(e){}
    return 8;
  }
  /* shutters */
  const flashMsg=(m,t)=>toast(m,t||2200);
  async function shoot(){
    if(L.busy||!L.up)return;
    if(L.mode==='video'){await ingame.toggleRec();return;}
    if(L.mode==='photo'){await PH.take();paint();return;}
    return develop();
  }
  async function develop(){
    L.busy=true;L.cancel=false;sh.disabled=true;
    const pos=new THREE.Vector3(),quat=new THREE.Quaternion();camera.getWorldPosition(pos);camera.getWorldQuaternion(quat);
    const pose={pos,quat,fov:camera.fov,aspect:camera.aspect||canvas.clientWidth/Math.max(1,canvas.clientHeight)};
    const fd=focusDist();
    dev.setAttribute('data-open','');devT.textContent='Developing';devI.style.width='0';hap&&hap(14);
    const t0=performance.now();
    let res;
    try{res=await pathTraceStill({THREE,scene,camera,S,getHdr,pose,W:L.w,q:L.q,bounces:5,exp:Math.pow(2,L.ev),fStop:L.fstop,focus:fd,
      onProgress:(d,t)=>{devT.textContent='Developing '+Math.round(d/t*100)+'%';devI.style.width=(d/t*100)+'%';},isCancelled:()=>L.cancel});}
    catch(e){res={error:String(e&&e.message||e)};}
    dev.removeAttribute('data-open');L.busy=false;sh.disabled=false;
    if(!res||res.cancelled){flashMsg('Render cancelled');return;}
    if(res.error||!res.blob){flashMsg(res.error||'The render failed. Try a smaller size.',4200);return;}
    /* the render already has the exposure; the body look is applied after the crop like a photo (without a second exposure change) */
    const ev0=L.ev;ingame.setEv(0);let blob;try{blob=await PH.crop(res.blob);}finally{ingame.setEv(ev0);}
    PH.addShot(blob||res.blob,'render');hap&&hap([20,40,20]);
    flashMsg('Render done in '+Math.round((performance.now()-t0)/1000)+' s. Tap the roll to save it.',3200);
  }
  devC.addEventListener('click',e=>{e.stopPropagation();L.cancel=true;});
  let tmr=0;
  function press(){
    if(!L.up)return;
    if(T.timer&&!tmr&&L.mode!=='video'||T.timer&&!tmr&&!ingame.recording){let n=3;cd.style.display='grid';cd.textContent=n;tmr=setInterval(()=>{n--;if(n<=0){clearInterval(tmr);tmr=0;cd.style.display='none';shoot();}else cd.textContent=n;},1000);return;}
    shoot();
  }
  sh.addEventListener('click',e=>{e.stopPropagation();press();});
  thumb.addEventListener('click',e=>{e.stopPropagation();const r=PH.roll[PH.roll.length-1];if(r)c.deliver(r.blob,r.name);else flashMsg('Nothing in the roll yet');});
  PH.onShot=r=>{thumb.textContent='';const im=document.createElement('img');im.alt='Last picture';im.src=r.url;thumb.appendChild(im);};
  ingame.onRec=on=>{root.toggleAttribute('data-rec',on);sh.setAttribute('aria-label',on?'Stop recording':'Shutter');paint();};
  /* keys: P raises the phone, then it is the shutter. M changes mode. */
  addEventListener('keydown',e=>{if(!document.body.dataset.walk||e.repeat||e.ctrlKey||e.metaKey||(e.target&&e.target.matches&&e.target.matches('input,textarea')))return;
    if(e.key==='m'||e.key==='M'){if(L.up){setMode(MODES[(MODES.findIndex(m=>m[0]===L.mode)+1)%MODES.length][0]);}}},true);
  PH.press=()=>{if(!PH.on){PH.set(true);return;}press();};
  PH.phone={get state(){return L;},setMode,press,shoot,focusDist,paint,root,sheet,dock,sh,pro,thumb};
  return PH.phone;
}
