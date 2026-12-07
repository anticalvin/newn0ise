/* In-game camera for the 3D page: photos and videos taken from play (first person or over the shoulder), through a camera "body" that sets the
   lens, the frame shape and the look (iPhone, 35mm film, disposable, Polaroid, DSLR, cinema, VHS, CCTV, action cam).
   It builds on the walk photo mode (the PHOTO button, the shutter, lenses and frame shapes): this adds the Body row, the video button and the look.
   The look is a cheap 2D pass over the cropped frame (colour filter, tint, grain, vignette, scanlines, low resolution, border), so a photo and a video frame
   get the same treatment, and it runs on a phone. It is a stylised look, not a physical sensor simulation. */
export const BODIES=[
  {id:'none',name:'Clean',mm:0,asp:0},
  {id:'iphone',name:'iPhone',mm:26,asp:4/3,filter:'contrast(1.06) saturate(1.12)',vig:.1,grain:.03},
  {id:'film35',name:'35mm film',mm:35,asp:3/2,filter:'sepia(.16) contrast(1.12) saturate(1.1)',tint:['#ffb060',.07],vig:.3,grain:.3,soft:.4},
  {id:'dispo',name:'Disposable',mm:28,asp:3/2,filter:'contrast(1.18) saturate(1.25) brightness(1.06)',tint:['#ffe0a0',.1],vig:.45,grain:.36,soft:.6,stamp:true},
  {id:'polaroid',name:'Polaroid',mm:50,asp:1,filter:'contrast(.92) saturate(.85) sepia(.15) brightness(1.08)',tint:['#fff4dc',.1],vig:.3,grain:.16,soft:.5,border:{pad:.06,bottom:.2,color:'#f4f0e6'}},
  {id:'dslr',name:'DSLR',mm:50,asp:3/2,filter:'contrast(1.04) saturate(1.04)',vig:.12,grain:.02},
  {id:'cinema',name:'Cinema',mm:40,asp:2.39,filter:'contrast(1.1) saturate(.95)',tint:['#2a6a7a',.14],vig:.28,grain:.12},
  {id:'vhs',name:'VHS camcorder',mm:30,asp:4/3,filter:'saturate(1.3) contrast(1.1)',tint:['#ff40c0',.05],res:240,scan:.28,grain:.24,vig:.2,osd:'PLAY'},
  {id:'cctv',name:'CCTV',mm:20,asp:16/9,filter:'grayscale(1) contrast(1.2) brightness(.92)',tint:['#60ff80',.14],res:320,scan:.22,grain:.3,vig:.2,osd:'CAM 02'},
  {id:'action',name:'Action cam',mm:16,asp:16/9,filter:'saturate(1.25) contrast(1.12)',vig:.22,grain:.04}
];
export const bodyById=id=>BODIES.find(b=>b.id===id)||BODIES[0];
let noiseTile=null;
const tile=()=>{if(noiseTile)return noiseTile;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),d=g.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=128+(Math.random()-.5)*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255;}g.putImageData(d,0,0);return noiseTile=c;};
/* draw src (a canvas or bitmap, optionally a sub-rectangle sr = [x,y,w,h]) into dst through the body look. dst is resized to the output size. */
export function applyBody(dst,src,sr,body,opt={}){
  const sw=sr?sr[2]:src.width,sh=sr?sr[3]:src.height,sx=sr?sr[0]:0,sy=sr?sr[1]:0;
  const k=Math.min(1,(opt.maxSide||4096)/Math.max(sw,sh));let W=Math.max(2,Math.round(sw*k)),H=Math.max(2,Math.round(sh*k));
  const bd=body&&body.border,pad=bd?Math.round(Math.min(W,H)*bd.pad):0,bot=bd?Math.round(Math.min(W,H)*bd.bottom):0;
  const OW=W+pad*2,OH=H+pad+bot;if(dst.width!==OW||dst.height!==OH){dst.width=OW;dst.height=OH;}
  const g=dst.getContext('2d');g.save();g.setTransform(1,0,0,1,0,0);
  if(bd){g.fillStyle=bd.color;g.fillRect(0,0,OW,OH);}
  g.translate(pad,pad);g.beginPath();g.rect(0,0,W,H);g.clip();
  const evf=opt.ev?'brightness('+Math.pow(2,opt.ev).toFixed(3)+') ':'';
  if(!body||body.id==='none'){if(evf&&'filter' in g)g.filter=evf;g.drawImage(src,sx,sy,sw,sh,0,0,W,H);g.filter='none';g.restore();return dst;}
  if(body.res&&Math.max(W,H)>body.res*Math.max(W,H)/Math.min(W,H)){ // low resolution: draw small, then blow it up
    const lw=Math.round(body.res*W/H),lh=body.res,t=opt.tmp||(opt.tmp=document.createElement('canvas'));t.width=lw;t.height=lh;const tg=t.getContext('2d');tg.drawImage(src,sx,sy,sw,sh,0,0,lw,lh);
    g.imageSmoothingEnabled=false;if('filter' in g&&body.filter)g.filter=evf+body.filter;g.drawImage(t,0,0,lw,lh,0,0,W,H);g.filter='none';g.imageSmoothingEnabled=true;
  }else{
    if('filter' in g){g.filter=evf+(body.filter||'')+(body.soft?' blur('+Math.max(.3,body.soft*W/1400).toFixed(2)+'px)':'');if(g.filter==='')g.filter='none';}
    g.drawImage(src,sx,sy,sw,sh,0,0,W,H);g.filter='none';
  }
  if(body.tint){g.globalCompositeOperation='soft-light';g.globalAlpha=Math.min(1,body.tint[1]*4);g.fillStyle=body.tint[0];g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';g.globalAlpha=1;}
  if(body.vig){const r=Math.hypot(W,H)/2,gr=g.createRadialGradient(W/2,H/2,r*.45,W/2,H/2,r);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,'+Math.min(.9,body.vig*1.6)+')');g.fillStyle=gr;g.fillRect(0,0,W,H);}
  if(body.grain){const n=tile(),ox=Math.floor(Math.random()*256),oy=Math.floor(Math.random()*256),ps=Math.max(1,Math.round(W/900)*256);g.globalCompositeOperation='overlay';g.globalAlpha=Math.min(1,body.grain);
    g.save();g.beginPath();g.rect(0,0,W,H);g.clip();for(let y=-oy;y<H;y+=ps)for(let x=-ox;x<W;x+=ps)g.drawImage(n,x,y,ps,ps);g.restore();g.globalCompositeOperation='source-over';g.globalAlpha=1;}
  if(body.scan){g.fillStyle='rgba(0,0,0,'+body.scan+')';const st=Math.max(2,Math.round(H/body.res*1.2)||3);for(let y=0;y<H;y+=st*2)g.fillRect(0,y,W,st);}
  const txt=(s,x,y,al)=>{g.font='700 '+Math.max(11,Math.round(H*.045))+'px ui-monospace,Menlo,monospace';g.textAlign=al||'left';g.fillStyle='rgba(255,255,255,.9)';g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=3;g.fillText(s,x,y);g.shadowBlur=0;};
  const now=new Date(),ds=now.toLocaleDateString(undefined,{year:'numeric',month:'2-digit',day:'2-digit'})+' '+now.toLocaleTimeString(undefined,{hour12:false});
  if(body.osd){txt(body.osd+(opt.rec?'  ● REC':''),W*.04,H*.1);txt(ds,W*.96,H*.94,'right');}
  if(body.stamp)g.globalAlpha=.9,txt("'"+String(now.getFullYear()).slice(2)+' '+String(now.getMonth()+1).padStart(2,'0')+' '+String(now.getDate()).padStart(2,'0'),W*.95,H*.95,'right'),g.globalAlpha=1;
  g.restore();return dst;
}
export function installInGameCam(c){
  const {PH,THREE,camera,canvas,stRec,toast,bump,deliver,walk,hap}=c,X=PH&&PH.tools;if(!X)return null;
  const {T,bar,pill,mark,sep,setLens,paintFrame,frame}=X;
  const S={body:'none',ev:0,onRec:null,rec:false,loop:0,comp:document.createElement('canvas'),tmp:null};
  const bodyBtns=[];
  const info=()=>PH.label&&PH.label();
  function setBody(id,quiet){
    const b=bodyById(id);S.body=b.id;bodyBtns.forEach(([i,btn])=>mark(btn,i===b.id));
    if(b.mm){if(!camera._std)camera._std=camera.fov;setLens(b.mm);}else if(camera._std){camera.fov=camera._std;camera._std=null;camera.updateProjectionMatrix();setLens(0);}
    T.asp=b.asp||T.asp;if(b.id==='none'&&!b.asp)T.asp=0;paintFrame();try{localStorage.setItem('n0ise.ingame.body',b.id);}catch(e){}
    if(!quiet){hap&&hap(8);toast(b.name,1200);}bump();info();
  }
  /* Body row sits first in the camera bar, then a divider, then the lens and shape pills that were already there */
  const first=bar.firstChild;
  BODIES.forEach(b=>{const btn=pill(b.name,'Camera body: '+b.name,()=>setBody(b.id));bodyBtns.push([b.id,btn]);bar.insertBefore(btn,first);});
  bar.insertBefore(sep(),first);
  /* stills: the existing crop to the frame shape, then the look */
  const crop0=PH.crop;
  PH.crop=async blob=>{blob=await crop0(blob);const b=bodyById(S.body);if(b.id==='none'&&!S.ev)return blob;
    try{const bm=await createImageBitmap(blob),cv=document.createElement('canvas');applyBody(cv,bm,null,b,{ev:S.ev});return await new Promise(r=>cv.toBlob(o=>r(o||blob),'image/png'));}catch(e){return blob;}};
  /* video: a button beside the shutter; the recorder takes a canvas that is redrawn each frame from the game canvas, cropped to the frame and run through the look */
  const vbtn=document.createElement('button');vbtn.type='button';vbtn.setAttribute('aria-label','Record video');
  vbtn.style.cssText='position:fixed;z-index:61;left:calc(50% + 56px);bottom:calc(36px + env(safe-area-inset-bottom));min-width:52px;min-height:52px;border-radius:26px;border:3px solid #fff;background:rgba(220,40,40,.8);color:#fff;font:700 11px system-ui,sans-serif;letter-spacing:.06em;display:none;cursor:pointer;backdrop-filter:blur(10px)';
  vbtn.textContent='VIDEO';document.body.appendChild(vbtn);PH.videoBtn=vbtn;
  const sync=()=>{vbtn.style.display=document.body.dataset.walk&&PH.on?'block':'none';};
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-walk']});PH.onChange=(f=>on=>{f&&f(on);sync();if(on&&S.body!=='none')setBody(S.body,true);})(PH.onChange);sync();
  function draw(){
    const r=frame(),cr=canvas.getBoundingClientRect(),cw=canvas.width/cr.width,ch=canvas.height/cr.height,b=bodyById(S.body);
    applyBody(S.comp,canvas,[Math.round((r.x-cr.left)*cw),Math.round((r.y-cr.top)*ch),Math.round(r.w*cw),Math.round(r.h*ch)],b,{ev:S.ev,maxSide:1280,tmp:S.tmp||(S.tmp=document.createElement('canvas')),rec:true});
    S.loop=requestAnimationFrame(draw);
  }
  async function toggleRec(){
    if(S.rec){stRec.stop('user');return;}
    if(stRec.busy||stRec.state!=='idle')return;
    S.rec=true;S.onRec&&S.onRec(true);vbtn.textContent='● STOP';vbtn.style.background='#fff';vbtn.style.color='#c00';
    draw();
    try{
      const ok=await stRec.start({canvas:S.comp,fps:30,copy:true,
        end:()=>{S.rec=false;S.onRec&&S.onRec(false);cancelAnimationFrame(S.loop);vbtn.textContent='VIDEO';vbtn.style.background='rgba(220,40,40,.8)';vbtn.style.color='#fff';},
        onDone:async r=>{deliver(r.blob,'n0ise-video-'+Date.now().toString(36)+'.'+r.ext);toast('Video saved',2000);}});
      if(!ok){S.rec=false;S.onRec&&S.onRec(false);cancelAnimationFrame(S.loop);vbtn.textContent='VIDEO';vbtn.style.background='rgba(220,40,40,.8)';vbtn.style.color='#fff';}
    }catch(e){S.rec=false;cancelAnimationFrame(S.loop);toast(String(e&&e.message||e),4000);}
  }
  vbtn.addEventListener('click',e=>{e.stopPropagation();toggleRec();});
  addEventListener('keydown',e=>{if(!document.body.dataset.walk||e.repeat||e.ctrlKey||e.metaKey||(e.target&&e.target.matches&&e.target.matches('input,textarea')))return;if(e.key==='b'||e.key==='B'){const i=BODIES.findIndex(x=>x.id===S.body);setBody(BODIES[(i+1)%BODIES.length].id);}});
  try{const id=localStorage.getItem('n0ise.ingame.body');S.body=bodyById(id).id;}catch(e){}
  bodyBtns.forEach(([i,btn])=>mark(btn,i===S.body));
  return {setEv(v){S.ev=v;},set onRec(f){S.onRec=f;},setBody,toggleRec,applyBody,get body(){return S.body;},get recording(){return S.rec;},BODIES};
}
