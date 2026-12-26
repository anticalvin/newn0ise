/* Effects: look closely at the result. A live RGB + luma histogram, a pixel-peep loupe with the colour under it, and zoom / pan
   (Ctrl or Cmd + wheel zooms at the pointer, Space-drag or middle-drag pans, the badge resets). Reads the #gl canvas only
   (it keeps its drawing buffer), uses the CSS scale/translate properties so the camera mirror transform still applies, and never
   touches the effect pipeline. Keys: I histogram, L loupe, 0 fit. Off in camera mode. */
const D=document,cv=D.getElementById('gl'),stage=D.getElementById('stage');
if(cv&&stage){
  const cam=()=>D.body.hasAttribute('data-cam');
  const ic=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const bar=D.createElement('div');bar.className='fxi-tools';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Inspect');
  bar.innerHTML=`<button type="button" class="fxi-b" id="fxiHist" aria-label="Histogram" aria-pressed="false" data-tip="Histogram" aria-keyshortcuts="I">${ic('<path d="M4 20V10M9 20V4M14 20v-8M19 20v-5"/>')}</button>`+
    `<button type="button" class="fxi-b" id="fxiLoupe" aria-label="Loupe" aria-pressed="false" data-tip="Loupe: look at single pixels" aria-keyshortcuts="L">${ic('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.5-4.5M10.5 8v5M8 10.5h5"/>')}</button>`+
    `<button type="button" class="fxi-z" id="fxiZoom" data-tip="Zoom (Ctrl or Cmd + wheel). Click to fit" aria-keyshortcuts="0">100%</button>`;
  stage.append(bar);
  const hist=D.createElement('canvas');hist.className='fxi-hist';hist.width=256;hist.height=96;hist.hidden=true;hist.setAttribute('aria-label','Histogram');stage.append(hist);
  const loupe=D.createElement('div');loupe.className='fxi-loupe';loupe.hidden=true;loupe.innerHTML='<canvas width="15" height="15"></canvas><span></span>';stage.append(loupe);
  const lc=loupe.querySelector('canvas'),lg=lc.getContext('2d',{willReadFrequently:true}),ltxt=loupe.querySelector('span');
  const probe=D.createElement('canvas');probe.width=128;probe.height=128;const pg=probe.getContext('2d',{willReadFrequently:true});
  const hg=hist.getContext('2d');
  const st={hist:false,loupe:false,z:1,x:0,y:0,pan:null,space:false};

  /* ---------- histogram, about 6 times a second while shown ---------- */
  let ht=0;
  function drawHist(){
    if(!st.hist||D.hidden){return;}
    try{const k=Math.min(1,128/Math.max(cv.width,cv.height)),w=Math.max(1,Math.round(cv.width*k)),h=Math.max(1,Math.round(cv.height*k));
      pg.clearRect(0,0,128,128);pg.drawImage(cv,0,0,w,h);const d=pg.getImageData(0,0,w,h).data;
      const R=new Float32Array(64),G=new Float32Array(64),B=new Float32Array(64),L=new Float32Array(64);
      for(let i=0;i<d.length;i+=4){R[d[i]>>2]++;G[d[i+1]>>2]++;B[d[i+2]>>2]++;L[(d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722)>>2]++;}
      let mx=1;for(let i=1;i<63;i++)mx=Math.max(mx,R[i],G[i],B[i],L[i]);
      hg.clearRect(0,0,256,96);hg.globalCompositeOperation='lighter';
      const plot=(a,col)=>{hg.fillStyle=col;hg.beginPath();hg.moveTo(0,96);for(let i=0;i<64;i++)hg.lineTo(i*4+2,96-Math.min(1,a[i]/mx)*90);hg.lineTo(256,96);hg.closePath();hg.fill();};
      plot(R,'rgba(255,90,80,.55)');plot(G,'rgba(110,220,130,.5)');plot(B,'rgba(110,150,255,.55)');
      hg.globalCompositeOperation='source-over';hg.strokeStyle='rgba(245,236,217,.9)';hg.lineWidth=1.2;hg.beginPath();for(let i=0;i<64;i++){const y=96-Math.min(1,L[i]/mx)*90;i?hg.lineTo(i*4+2,y):hg.moveTo(2,y);}hg.stroke();
    }catch(e){}
    ht=setTimeout(()=>requestAnimationFrame(drawHist),160);
  }
  const setHist=on=>{st.hist=on;hist.hidden=!on;bar.querySelector('#fxiHist').setAttribute('aria-pressed',on);clearTimeout(ht);if(on)drawHist();};

  /* ---------- loupe ---------- */
  const setLoupe=on=>{st.loupe=on;bar.querySelector('#fxiLoupe').setAttribute('aria-pressed',on);loupe.hidden=true;stage.classList.toggle('fxi-peeping',on);
    if(on&&window.n0ui)window.n0ui.toast(matchMedia('(pointer:coarse)').matches?'Loupe on: touch and drag over the picture':'Loupe on: move over the picture',{ms:1800});};
  function peep(e){
    const r=cv.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){loupe.hidden=true;return;}
    const mir=getComputedStyle(cv).transform.startsWith('matrix(-1');let u=(e.clientX-r.left)/r.width;if(mir)u=1-u;const v=(e.clientY-r.top)/r.height;
    const px=Math.floor(u*cv.width),py=Math.floor(v*cv.height);
    try{lg.imageSmoothingEnabled=false;lg.clearRect(0,0,15,15);lg.drawImage(cv,px-7,py-7,15,15,0,0,15,15);const c=lg.getImageData(7,7,1,1).data;
      const hex='#'+[c[0],c[1],c[2]].map(x=>x.toString(16).padStart(2,'0')).join('');ltxt.textContent=hex+'  '+px+', '+py;ltxt.style.setProperty('--sw',hex);}catch(err){}
    const sr=stage.getBoundingClientRect();let lx=e.clientX-sr.left+18,ly=e.clientY-sr.top-170;if(ly<6)ly=e.clientY-sr.top+18;if(lx+150>sr.width)lx=e.clientX-sr.left-168;
    loupe.style.translate=lx+'px '+ly+'px';loupe.hidden=false;
  }
  stage.addEventListener('pointermove',e=>{if(st.loupe&&!cam())peep(e);});
  stage.addEventListener('pointerdown',e=>{if(st.loupe&&!cam()&&!e.target.closest('.fxi-tools')){e.stopPropagation();peep(e);}},true);
  stage.addEventListener('pointerleave',()=>{loupe.hidden=true;});

  /* ---------- zoom and pan ---------- */
  const zb=bar.querySelector('#fxiZoom');
  const apply=()=>{
    cv.style.scale=st.z===1?'':String(st.z);cv.style.translate=st.z===1?'':st.x+'px '+st.y+'px';
    zb.textContent=Math.round(st.z*100)+'%';
    zb.setAttribute('aria-label',st.z===1?'Zoom preview to 200%':'Fit preview (currently '+zb.textContent+')');
    zb.dataset.on=st.z!==1?'1':'';stage.classList.toggle('fxi-zoomed',st.z!==1);
  };
  const zoomAt=(f,cx,cy)=>{const r=cv.getBoundingClientRect(),z0=st.z,z=Math.max(1,Math.min(16,z0*f));if(z===z0)return;
    /* keep the point under the cursor still: canvas scales about its centre */
    const ox=r.left+r.width/2,oy=r.top+r.height/2,k=z/z0;st.x+=(cx-ox)*(1-k);st.y+=(cy-oy)*(1-k);st.z=z;if(z===1){st.x=st.y=0;}apply();};
  stage.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey)||cam())return;e.preventDefault();e.stopPropagation();zoomAt(Math.exp(-e.deltaY*.0025),e.clientX,e.clientY);},{passive:false,capture:true});
  const stopPan=e=>{
    if(!st.pan||(e&&st.pan.id!==e.pointerId))return;
    st.pan=null;stage.classList.remove('fxi-panning');
  };
  stage.addEventListener('pointerdown',e=>{
    if(cam()||st.z===1||st.loupe||e.target.closest('button,.wipeline')||!(e.pointerType==='touch'||e.button===1||st.space))return;
    e.preventDefault();e.stopPropagation();
    if(st.pan)return; // extra touches do not tune the effect or steal a pan
    st.pan={id:e.pointerId,x:e.clientX,y:e.clientY,ox:st.x,oy:st.y,touch:e.pointerType==='touch'};
    try{stage.setPointerCapture(e.pointerId);}catch(_){}
    stage.classList.add('fxi-panning');
  },true);
  stage.addEventListener('pointermove',e=>{
    const p=st.pan;if(!p||p.id!==e.pointerId)return;
    st.x=p.ox+e.clientX-p.x;st.y=p.oy+e.clientY-p.y;
    if(p.touch){
      const limit=(n,d)=>Math.max(0,(n*st.z-d)/2);
      const x=limit(cv.offsetWidth,stage.clientWidth),y=limit(cv.offsetHeight,stage.clientHeight);
      st.x=Math.min(x,Math.max(-x,st.x));st.y=Math.min(y,Math.max(-y,st.y));
    }
    apply();
  },true);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,stopPan,true);
  addEventListener('blur',()=>{stopPan();st.space=false;stage.classList.remove('fxi-grab');});
  const fit=()=>{stopPan();st.z=1;st.x=0;st.y=0;apply();};
  zb.addEventListener('click',()=>{
    if(st.z!==1){fit();return;}
    const r=cv.getBoundingClientRect();zoomAt(2,r.left+r.width/2,r.top+r.height/2);
    if(matchMedia('(pointer:coarse)').matches)window.n0ui?.toast('Drag to inspect. Tap 200% to return to the full picture.');
  });
  apply();

  bar.querySelector('#fxiHist').addEventListener('click',()=>setHist(!st.hist));
  bar.querySelector('#fxiLoupe').addEventListener('click',()=>setLoupe(!st.loupe));
  const typing=t=>t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  addEventListener('keydown',e=>{if(typing(e.target)||e.metaKey||e.ctrlKey||e.altKey||D.querySelector('.sheet,#n-cmdk:not([hidden])')||cam())return;
    if(e.key===' '&&st.z!==1){st.space=true;stage.classList.add('fxi-grab');}
    const k=e.key.toLowerCase();if(k==='i'){setHist(!st.hist);}else if(k==='l'){setLoupe(!st.loupe);}else if(k==='0'){fit();}});
  addEventListener('keyup',e=>{if(e.key===' '){st.space=false;stage.classList.remove('fxi-grab');}});
  window.n0ui&&window.n0ui.register([{group:'Effects',label:'Histogram',icon:'quality',keys:'I',run:()=>setHist(!st.hist)},{group:'Effects',label:'Loupe',icon:'search',keys:'L',run:()=>setLoupe(!st.loupe)},{group:'Effects',label:'Zoom to fit',icon:'full',keys:'0',run:fit}]);
}
