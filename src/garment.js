/* Garments: a flat pattern drafted from finished-garment measurements, a separate fitted skinned mesh built from that pattern for the n0ise
   character rig, and print layers that live on a pattern panel. One recipe feeds the flat view, the 3D mesh and the texture.

   Scope of this first slice (be honest about it): ONE tee. Four finished, laid-flat measurements (chest width, body length, shoulder width,
   sleeve length) give a STARTING pattern, not a reconstruction of the garment they came from. There is no cloth solver: folds are authored,
   the garment hangs where its measurements put it, and a garment that cannot fit a body is flagged, never silently shrunk or grown.
   Drafting is native (see docs/GARMENTS.md for why FreeSewing was not bundled).

   Units: pattern in centimetres (x across, y up from the hem, origin at the hem centre), 3D in metres. */

import {normalizeFabric} from './fabric.js';
export const TEE_VERSION=1;
export const TEE_FIELDS=[
  {k:'chest',l:'Chest width',u:'cm',min:30,max:90,def:52,how:'Lay the tee flat. Measure straight across, from one underarm seam to the other. Not doubled.'},
  {k:'length',l:'Body length',u:'cm',min:30,max:110,def:70,how:'From the highest point of the shoulder, next to the neck, straight down to the hem.'},
  {k:'shoulder',l:'Shoulder width',u:'cm',min:28,max:70,def:46,how:'Across the back, from one shoulder seam end to the other.'},
  {k:'sleeve',l:'Sleeve length',u:'cm',min:5,max:70,def:20,how:'From the shoulder seam end to the sleeve opening, along the top of the sleeve.'}];
export const TEE_ADJUST=[
  {k:'neck',l:'Neckline width',u:'cm',min:10,max:30,def:18},
  {k:'neckDrop',l:'Front neck depth',u:'cm',min:2,max:20,def:8},
  {k:'hem',l:'Hem width',u:'% of chest',min:80,max:115,def:100},
  {k:'cuff',l:'Sleeve opening',u:'% of sleeve top',min:55,max:105,def:85},
  {k:'armhole',l:'Armhole depth',u:'cm',min:16,max:32,def:23}];
export const TEE_DEFAULT=Object.fromEntries([...TEE_FIELDS,...TEE_ADJUST].map(f=>[f.k,f.def]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=(v,d)=>Number.isFinite(+v)&&v!==''&&v!=null?+v:d;
export const PIECES={front:'tee.front',back:'tee.back',sleeveL:'tee.sleeve.L',sleeveR:'tee.sleeve.R'};
export const PIECE_NAMES={'tee.front':'Front','tee.back':'Back','tee.sleeve.L':'Left sleeve','tee.sleeve.R':'Right sleeve'};
export const BLENDS={normal:'source-over',multiply:'multiply',screen:'screen',overlay:'overlay'};

/* clamp every field to its range and report anything that had to move or that makes an odd garment */
export function normalizeTee(m){
  const o={},warnings=[];
  for(const f of [...TEE_FIELDS,...TEE_ADJUST]){const raw=num(m&&m[f.k],f.def),v=clamp(raw,f.min,f.max);o[f.k]=v;if(v!==raw)warnings.push({code:'clamped',field:f.k,msg:f.l+' was '+raw+' '+f.u+'; kept inside '+f.min+' to '+f.max+'.'});}
  if(o.shoulder>o.chest-2){warnings.push({code:'shoulder',field:'shoulder',msg:'Shoulder width is wider than the chest. It was reduced to '+(o.chest-2)+' cm so the armhole can be drafted.'});o.shoulder=o.chest-2;}
  if(o.neck>o.shoulder-6){warnings.push({code:'neck',field:'neck',msg:'The neckline was narrowed to leave a shoulder seam.'});o.neck=o.shoulder-6;}
  const yS=o.length-slopeDrop(o);if(o.armhole>yS-4){warnings.push({code:'armhole',field:'armhole',msg:'Armhole depth is deeper than the body is long. It was shortened.'});o.armhole=Math.max(16,yS-4);}
  return {m:o,warnings};
}
const slopeDrop=m=>(m.shoulder-m.neck)/2*Math.tan(14*Math.PI/180);
const plen=p=>{let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s;};
/* geometry of the front/back outline, shared by the pattern and the 3D mesh */
export function teeShape(m,face){
  const hw=m.chest/2,sw=m.shoulder/2,nw=m.neck/2,L=m.length,yS=L-slopeDrop(m),yA=yS-m.armhole,drop=face==='back'?2.5:m.neckDrop;
  const neckY=x=>{const t=clamp(Math.abs(x)/nw,0,1);return L-drop*Math.pow(1-t*t,.75);};
  /* outer half extent of the panel at height y: side, then the armhole line, then the shoulder line */
  const xe=y=>y<=yA?hw:y<=yS?hw-(hw-sw)*(y-yA)/(yS-yA):sw-(sw-nw)*(y-yS)/Math.max(L-yS,1e-6);
  return {hw,sw,nw,L,yS,yA,drop,neckY,xe};
}
/* ---- the pattern ---- */
export function draftTee(input){
  const {m,warnings}=normalizeTee(input);
  const edgeSample=(a,b,n)=>Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]);
  const panel=(id,face)=>{
    const s=teeShape(m,face),{hw,sw,nw,L,yS,yA}=s,hemw=hw*m.hem/100;
    const neck=[];for(let i=0;i<=24;i++){const x=nw-2*nw*i/24;neck.push([x,s.neckY(x)]);}
    const edges=[
      {id:'hem',pts:[[-hemw,0],[hemw,0]]},
      {id:'side.R',pts:edgeSample([hemw,0],[hw,yA],8)},
      {id:'armhole.R',pts:edgeSample([hw,yA],[sw,yS],8)},
      {id:'shoulder.R',pts:edgeSample([sw,yS],[nw,L],4)},
      {id:'neck',pts:neck},
      {id:'shoulder.L',pts:edgeSample([-nw,L],[-sw,yS],4)},
      {id:'armhole.L',pts:edgeSample([-sw,yS],[-hw,yA],8)},
      {id:'side.L',pts:edgeSample([-hw,yA],[-hemw,0],8)}];
    return {id,name:PIECE_NAMES[id],kind:'body',edges};
  };
  const front=panel(PIECES.front,'front'),back=panel(PIECES.back,'back');
  const La=plen(front.edges.find(e=>e.id==='armhole.R').pts),T=2*La,cuff=T*m.cuff/100,Ls=m.sleeve;
  const sleeve=id=>({id,name:PIECE_NAMES[id],kind:'sleeve',edges:[
    {id:'cuff',pts:[[-cuff/2,0],[cuff/2,0]]},
    {id:'underarm.b',pts:edgeSample([cuff/2,0],[T/2,Ls],6)},
    {id:'top.back',pts:edgeSample([T/2,Ls],[0,Ls],4)},
    {id:'top.front',pts:edgeSample([0,Ls],[-T/2,Ls],4)},
    {id:'underarm.f',pts:edgeSample([-T/2,Ls],[-cuff/2,0],6)}]});
  const pieces=[front,back,sleeve(PIECES.sleeveL),sleeve(PIECES.sleeveR)];
  for(const p of pieces){p.outline=[];for(const e of p.edges){const pts=e.pts;p.outline.push(...(p.outline.length?pts.slice(1):pts));e.len=plen(pts);}
    const xs=p.outline.map(q=>q[0]),ys=p.outline.map(q=>q[1]);p.bbox=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];}
  const ed=(pc,id)=>pieces.find(p=>p.id===pc).edges.find(e=>e.id===id);
  /* seam pairs: one sewn edge to another, by stable piece and edge ids. Back panel is drawn as seen from outside, so its left is the body's right. */
  const seams=[['side.R','tee.front','side.R','tee.back','side.L'],['side.L','tee.front','side.L','tee.back','side.R'],
    ['shoulder.R','tee.front','shoulder.R','tee.back','shoulder.L'],['shoulder.L','tee.front','shoulder.L','tee.back','shoulder.R'],
    ['armhole.front.L','tee.front','armhole.R','tee.sleeve.L','top.front'],['armhole.back.L','tee.back','armhole.L','tee.sleeve.L','top.back'],
    ['armhole.front.R','tee.front','armhole.L','tee.sleeve.R','top.front'],['armhole.back.R','tee.back','armhole.R','tee.sleeve.R','top.back'],
    ['underarm.L','tee.sleeve.L','underarm.f','tee.sleeve.L','underarm.b'],['underarm.R','tee.sleeve.R','underarm.f','tee.sleeve.R','underarm.b']]
    .map(([id,pa,ea,pb,eb])=>({id,a:{piece:pa,edge:ea},b:{piece:pb,edge:eb},lenA:ed(pa,ea).len,lenB:ed(pb,eb).len}));
  return {type:'tee',version:TEE_VERSION,measurements:m,warnings,pieces,seams,armholeLen:La,sleeveTop:T,sleeveCuff:cuff};
}
export const pieceById=(d,id)=>d.pieces.find(p=>p.id===id);

/* ---- atlas: the pieces laid out on one square texture, in pattern centimetres ---- */
export function atlasLayout(d,size=2048){
  const gap=3,by=Object.fromEntries(d.pieces.map(p=>[p.id,p]));const wh=p=>[p.bbox[2]-p.bbox[0],p.bbox[3]-p.bbox[1]];
  const rows=[[PIECES.front,PIECES.back],[PIECES.sleeveL,PIECES.sleeveR]],rects={};let y=gap,maxW=0;
  for(const r of rows){let x=gap,h=0;for(const id of r){const [w,hh]=wh(by[id]);rects[id]={x,y,w,h:hh};x+=w+gap;h=Math.max(h,hh);}maxW=Math.max(maxW,x);y+=h+gap;}
  const span=Math.max(maxW,y),px=size/span;
  for(const id in rects){const r=rects[id],p=by[id];r.ox=r.x-p.bbox[0];r.oy=r.y+r.h+p.bbox[1]; /* canvas x = (ox + px)*k, canvas y = (oy - py)*k */}
  return {size,px,rects};
}
export const atlasXY=(L,id,x,y)=>{const r=L.rects[id];return [(r.ox+x)*L.px,(r.oy-y)*L.px];};
export const atlasUV=(L,id,x,y)=>{const [cx,cy]=atlasXY(L,id,x,y);return [cx/L.size,1-cy/L.size];};

/* ---- print layers ----
   A print is {id,name,piece,x,y,w,rot,opacity,blend,flip,asset}: x,y are the centre in the panel's own centimetres, w the width in cm.
   It is drawn clipped to its panel's outline, so it cannot reach skin, another panel or another garment. */
export const PRINT_FONTS={sans:{l:'Sans',css:'"Helvetica Neue",Helvetica,Arial,sans-serif'},serif:{l:'Serif',css:'Georgia,"Times New Roman",serif'},mono:{l:'Mono',css:'ui-monospace,"SF Mono",Menlo,Consolas,monospace'},
  display:{l:'Heavy',css:'Impact,"Arial Black","Helvetica Neue",sans-serif'},script:{l:'Script',css:'"Snell Roundhand","Brush Script MT","Segoe Script",cursive'}};
export const FINISHES={matte:{l:'Matte',rough:.92},soft:{l:'Soft ink',rough:.7},gloss:{l:'Plastisol',rough:.3}};
export const MAX_TEXT=240;
/* typed text is a print too: {text:{s,font,weight,italic,color,align,lh,track}}; the pixels are generated, never stored, so the words stay editable */
export function normalizeText(t){
  if(!t||typeof t!=='object')return null;
  return {s:String(t.s==null?'':t.s).replace(/\r/g,'').slice(0,MAX_TEXT),font:PRINT_FONTS[t.font]?t.font:'sans',weight:t.weight===400?400:700,italic:!!t.italic,
    color:/^#[0-9a-f]{6}$/i.test(t.color)?t.color:'#111111',align:['left','center','right'].includes(t.align)?t.align:'center',lh:clamp(num(t.lh,1.1),.8,2),track:clamp(num(t.track,0),-.05,.4)};
}
export function renderTextImage(t,px=96){
  const tx=normalizeText(t),lines=(tx.s||' ').split('\n'),font=`${tx.italic?'italic ':''}${tx.weight} ${px}px ${PRINT_FONTS[tx.font].css}`;
  const m=document.createElement('canvas').getContext('2d');m.font=font;
  if('letterSpacing' in m)m.letterSpacing=(tx.track*px)+'px';
  const widths=lines.map(l=>m.measureText(l).width),W=Math.max(8,Math.ceil(Math.max(...widths)+px*.3)),lh=px*tx.lh,Hh=Math.ceil(lh*lines.length+px*.35);
  const cv=document.createElement('canvas');cv.width=Math.min(4096,W);cv.height=Math.min(4096,Hh);const g=cv.getContext('2d');
  g.font=font;if('letterSpacing' in g)g.letterSpacing=(tx.track*px)+'px';g.fillStyle=tx.color;g.textBaseline='middle';
  lines.forEach((l,i)=>{const w=widths[i],x=tx.align==='left'?px*.15:tx.align==='right'?cv.width-px*.15-w:(cv.width-w)/2;g.fillText(l,x,px*.18+lh*(i+.5));});
  return cv;
}
export function normalizePrint(p,pieceIds=Object.values(PIECES)){
  const text=normalizeText(p.text);
  return {id:String(p.id||('p'+Math.random().toString(36).slice(2,8))),name:String(p.name||(text?(text.s.split('\n')[0]||'Text').slice(0,24):'Graphic')).slice(0,60),piece:pieceIds.includes(p.piece)?p.piece:PIECES.front,
    x:num(p.x,0),y:num(p.y,0),w:clamp(num(p.w,15),1,120),rot:((num(p.rot,0)%360)+360)%360,opacity:clamp(num(p.opacity,1),0,1),blend:BLENDS[p.blend]?p.blend:'normal',flip:!!p.flip,
    finish:FINISHES[p.finish]?p.finish:'matte',asset:text?'':String(p.asset||''),...(text?{text}:{})};
}
const sil=new WeakMap();
/* the print's silhouette in one grey, used for the ink-finish roughness map */
function silhouette(img,gray){let m=sil.get(img);if(!m)sil.set(img,m=new Map());let c=m.get(gray);if(c)return c;
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle=`rgb(${gray},${gray},${gray})`;g.fillRect(0,0,w,h);m.set(gray,c);return c;}
/* ctx = colour atlas; rctx (optional) = roughness atlas: the fabric's roughness everywhere, the print's own finish under each print */
export function drawAtlas(ctx,d,L,{fabric,prints=[],images={},rctx=null}={}){
  const S=L.size,fab=normalizeFabric(fabric),baseGray=Math.round(fab.rough*255);
  for(const c of rctx?[ctx,rctx]:[ctx]){c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,S,S);}
  /* the whole sheet starts as fabric colour, so texture filtering at a panel edge never blends in transparent black */
  ctx.fillStyle=fab.color;ctx.fillRect(0,0,S,S);
  if(rctx){rctx.fillStyle=`rgb(${baseGray},${baseGray},${baseGray})`;rctx.fillRect(0,0,S,S);}
  for(const p of d.pieces){
    for(const c of rctx?[ctx,rctx]:[ctx]){c.save();c.beginPath();p.outline.forEach((q,i)=>{const [cx,cy]=atlasXY(L,p.id,q[0],q[1]);i?c.lineTo(cx,cy):c.moveTo(cx,cy);});c.closePath();
      if(c===ctx){c.fillStyle=fab.color;c.fill();}c.clip();}  /* everything below is confined to this panel */
    for(const pr of prints){if(pr.piece!==p.id)continue;const img=images[pr.asset||('t:'+pr.id)];if(!img)continue;
      const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;if(!iw||!ih)continue;
      const [cx,cy]=atlasXY(L,p.id,pr.x,pr.y),w=pr.w*L.px,h=w*ih/iw;
      const draw=(c,src,blend,alpha)=>{c.save();c.globalAlpha=alpha;c.globalCompositeOperation=blend;c.translate(cx,cy);c.rotate(-pr.rot*Math.PI/180);if(pr.flip)c.scale(-1,1);c.drawImage(src,-w/2,-h/2,w,h);c.restore();};
      draw(ctx,img,BLENDS[pr.blend]||'source-over',pr.opacity);
      if(rctx)draw(rctx,silhouette(img,Math.round(FINISHES[pr.finish||'matte'].rough*255)),'source-over',pr.opacity);}
    for(const c of rctx?[ctx,rctx]:[ctx])c.restore();
  }
  for(const c of rctx?[ctx,rctx]:[ctx])c.restore();
}
/* is a point of the panel under a print? used to keep prints on their panel when they are placed or dragged */
export function printCorners(pr,aspect){const w=pr.w,h=pr.w*aspect,c=Math.cos(pr.rot*Math.PI/180),s=Math.sin(pr.rot*Math.PI/180);
  return [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>[pr.x+x*c-y*s,pr.y+x*s+y*c]);}

/* ---- the body, measured from the character's own mesh ---- */
const TORSO=/^(root|spine|breast|clavicle|shoulder01|pelvis|upperleg|lowerleg|foot|toe)/,ARM=/^(upperarm|lowerarm|wrist|finger|metacarpal)/;
const perim=(a,b)=>Math.PI*(3*(a+b)-Math.sqrt((3*a+b)*(a+3*b)));
export function bodyProfile(THREE,H){
  const g=H.body.geometry,P=g.attributes.position.array,SI=g.attributes.skinIndex.array,SW=g.attributes.skinWeight.array,n=g.attributes.position.count;
  const names=H.bones.map(b=>b.name),inv=H.skeleton.boneInverses;
  const bind=nm=>{const i=names.indexOf(nm);return i<0?null:new THREE.Matrix4().copy(inv[i]).invert().elements.slice(12,15);};
  const dom=new Int16Array(n);
  for(let i=0;i<n;i++){let bi=0,bw=-1;for(let k=0;k<4;k++){const w=SW[i*4+k];if(w>bw){bw=w;bi=SI[i*4+k];}}dom[i]=bi;}
  const torso=new Uint8Array(n),arm=new Int8Array(n);
  for(let i=0;i<n;i++){const nm=names[dom[i]]||'';if(TORSO.test(nm))torso[i]=1;else if(ARM.test(nm))arm[i]=/\.L$/.test(nm)?1:-1;}
  let top=0;for(let i=0;i<n;i++)top=Math.max(top,P[i*3+1]);
  const N=Math.ceil(top*100)+1,a=new Float32Array(N),b=new Float32Array(N),cx=new Float32Array(N),cz=new Float32Array(N),has=new Uint8Array(N);
  for(let j=0;j<N;j++){const y=j/100;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,c=0;
    for(let i=0;i<n;i++){if(!torso[i])continue;const vy=P[i*3+1];if(Math.abs(vy-y)>.012)continue;c++;x0=Math.min(x0,P[i*3]);x1=Math.max(x1,P[i*3]);z0=Math.min(z0,P[i*3+2]);z1=Math.max(z1,P[i*3+2]);}
    if(c>3){a[j]=(x1-x0)/2;b[j]=(z1-z0)/2;cx[j]=(x1+x0)/2;cz[j]=(z1+z0)/2;has[j]=1;}}
  for(let j=0;j<N;j++)if(!has[j]){let k=j;while(k<N&&!has[k])k++;let l=j;while(l>=0&&!has[l])l--;const s=has[k]?k:l;if(s>=0&&s<N){a[j]=a[s];b[j]=b[s];cx[j]=cx[s];cz[j]=cz[s];}}
  const sm=arr=>{const o=new Float32Array(N);for(let j=0;j<N;j++){let s=0,c=0;for(let d=-2;d<=2;d++){const k=j+d;if(k>=0&&k<N){s+=arr[k];c++;}}o[j]=s/c;}return o;};
  const A=sm(a),B=sm(b),CX=sm(cx),CZ=sm(cz);
  const at=y=>{const f=clamp(y*100,0,N-1.001),j=Math.floor(f),t=f-j,L=(arr)=>arr[j]+(arr[j+1]-arr[j])*t;return {a:L(A),b:L(B),cx:L(CX),cz:L(CZ)};};
  const joint={L:bind('upperarm01.L'),R:bind('upperarm01.R')},elbow={L:bind('lowerarm01.L'),R:bind('lowerarm01.R')},wrist={L:bind('wrist.L'),R:bind('wrist.R')};
  /* the highest point of the shoulder beside the neck, not the head or the neck itself */
  let hps=0;for(let i=0;i<n;i++){if(!torso[i])continue;const x=Math.abs(P[i*3]);if(x>.05&&x<.12)hps=Math.max(hps,P[i*3+1]);}
  /* the arm: bind-pose path and radius along it, per side */
  const armPath=side=>{const s=side==='L'?1:-1,pts=[joint[side],elbow[side],wrist[side]].map(p=>new THREE.Vector3(...p));
    const d=pts[2].clone().sub(pts[1]).normalize();pts.push(pts[2].clone().addScaledVector(d,.25));return pts;};
  const paths={L:armPath('L'),R:armPath('R')};
  const along=(path,p)=>{let best=1e9,bs=0,cum=0;for(let i=0;i<path.length-1;i++){const a0=path[i],b0=path[i+1],ab=b0.clone().sub(a0),L=ab.length();const t=clamp(p.clone().sub(a0).dot(ab)/(L*L),0,1),q=a0.clone().addScaledVector(ab,t),d=q.distanceTo(p);if(d<best){best=d;bs=cum+t*L;}cum+=L;}return {s:bs,d:best};};
  const pointAt=(path,s)=>{let cum=0;for(let i=0;i<path.length-1;i++){const L=path[i].distanceTo(path[i+1]);if(s<=cum+L||i===path.length-2)return path[i].clone().lerp(path[i+1],clamp((s-cum)/L,0,1.0));cum+=L;}return path[path.length-1].clone();};
  const dirAt=(path,s)=>{let cum=0;for(let i=0;i<path.length-1;i++){const L=path[i].distanceTo(path[i+1]);if(s<=cum+L||i===path.length-2)return path[i+1].clone().sub(path[i]).normalize();cum+=L;}return new THREE.Vector3(1,0,0);};
  const radius={L:new Float32Array(40),R:new Float32Array(40)};
  for(const side of ['L','R']){const sgn=side==='L'?1:-1;
    for(let i=0;i<n;i++){if(arm[i]!==sgn)continue;const q=along(paths[side],new THREE.Vector3(P[i*3],P[i*3+1],P[i*3+2])),bin=Math.min(39,Math.floor(q.s/.02));radius[side][bin]=Math.max(radius[side][bin],q.d);}
    for(let k=1;k<40;k++)if(!radius[side][k])radius[side][k]=radius[side][k-1];}
  const rArm=(side,s)=>radius[side][clamp(Math.floor(s/.02),0,39)];
  const jointY=(joint.L[1]+joint.R[1])/2,underarm=jointY-.07;
  return {at,hps,joint,paths,pointAt,dirAt,along,rArm,jointY,underarm,top,chestPerim:()=>{const q=at(underarm);return perim(q.a,q.b);},
    raw:{P,SI,SW,n,names,dom,torso,arm}};
}
/* garment/body ease summary used by the panel: the difference between a garment and a body measurement made visible */
export function easeLabel(r){return r<1.0?'Tighter than the body':r<1.06?'Fitted':r<1.16?'Regular':r<1.3?'Relaxed':'Oversized';}

/* skin: the 4 nearest body vertices, inverse distance, the body's own weights, so the garment moves with the same bones */
export function skinTransfer(prof,pos){
  const {P,SI,SW,n}=prof.raw,cell=.06,grid2=new Map(),key=(x,y,z)=>Math.floor(x/cell)+','+Math.floor(y/cell)+','+Math.floor(z/cell);
  for(let i=0;i<n;i++){const k=key(P[i*3],P[i*3+1],P[i*3+2]);let l=grid2.get(k);if(!l)grid2.set(k,l=[]);l.push(i);}
  const nv=pos.length/3,sidx=new Uint16Array(nv*4),swt=new Float32Array(nv*4);
  for(let v=0;v<nv;v++){const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2];let cand=[];
    for(let r=1;r<=6&&cand.length<4;r++){cand=[];const cx=Math.floor(x/cell),cy=Math.floor(y/cell),cz=Math.floor(z/cell);
      for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let c=-r;c<=r;c++){const l=grid2.get((cx+a)+','+(cy+b)+','+(cz+c));if(!l)continue;for(const i of l){const dx=P[i*3]-x,dy=P[i*3+1]-y,dz=P[i*3+2]-z;cand.push([i,dx*dx+dy*dy+dz*dz]);}}}
    cand.sort((p,q)=>p[1]-q[1]);const acc=new Map();
    for(const [i,d2] of cand.slice(0,4)){const k=1/(d2+1e-5);for(let j=0;j<4;j++){const w=SW[i*4+j]*k;if(w>0)acc.set(SI[i*4+j],(acc.get(SI[i*4+j])||0)+w);}}
    const top=[...acc].sort((p,q)=>q[1]-p[1]).slice(0,4),t=top.reduce((s,e)=>s+e[1],0)||1;
    for(let j=0;j<4;j++){const e=top[j];sidx[v*4+j]=e?e[0]:0;swt[v*4+j]=e?e[1]/t:(j===0?1:0);}}
  return {sidx,swt};
}
/* each vertex's position in the flat pattern, in metres (from its atlas UV) and in centimetres on the second UV set */
export function flatOfGeometry(layout,pieceOf,uv){const n=pieceOf.length,flat=new Float32Array(n*2);
  for(let v=0;v<n;v++){const r=layout.rects[pieceOf[v]],cx=uv[v*2]*layout.size,cy=(1-uv[v*2+1])*layout.size;flat[v*2]=(cx/layout.px-r.ox)/100;flat[v*2+1]=(r.oy-cy/layout.px)/100;}
  return flat;}

/* ---- the fit: pattern -> 3D mesh on this body ---- */
export function fitTee(THREE,H,draft,opts={}){
  const m=draft.measurements,prof=opts.profile||bodyProfile(THREE,H),warnings=[...draft.warnings],report={};
  const fr=teeShape(m,'front'),bk=teeShape(m,'back');
  const hemY=prof.hps-m.length/100;
  const y3=yf=>hemY+yf/100;
  const bodyHalf=prof.chestPerim()/2,rawK=(m.chest/100)/bodyHalf,KMIN=1.03;
  let kC=rawK;
  if(rawK<KMIN){kC=KMIN;warnings.push({code:'tight',field:'chest',msg:'This tee is '+Math.round((bodyHalf-m.chest/100)*100)+' cm narrower across the chest than this body needs. It was NOT shrunk onto the body: it is drawn at the smallest size that does not sink into the skin. Make the chest wider or pick a smaller body.'});}
  const qSh=prof.at(y3(fr.yS)),shHalf=Math.abs(prof.joint.L[0]),kSh=Math.max(1.02,(m.shoulder/200)/Math.max(qSh.a,.05));
  const kHem=kC*m.hem/100,yAr3=y3(fr.yA),ySh3=y3(fr.yS);
  report.pinY=ySh3-.001;report.ease=kC;report.rawEase=rawK;report.bodyChestPerimeter=bodyHalf*2;report.garmentChestPerimeter=m.chest*2/100;report.label=easeLabel(rawK);
  const ease=y=>{ if(y>=ySh3)return kSh; if(y>=yAr3)return kC+(kSh-kC)*(y-yAr3)/(ySh3-yAr3); const t=clamp((yAr3-y)/Math.max(yAr3-hemY,1e-6),0,1);return kC+(kHem-kC)*t; };
  const EXP=2/2.5,MARGIN=.004;
  const rRoot={L:Math.max(.05,prof.rArm('L',.02)),R:Math.max(.05,prof.rArm('R',.02))};
  const rowInfo=(face,yf,side)=>{
    const s=face>0?fr:bk,y=y3(yf),q=prof.at(y),k=ease(y),A=q.a*k+MARGIN,B=q.b*k+MARGIN;
    let phiLim=Math.PI/2;
    if(yf>s.yA&&yf<s.yS){const Rz=Math.max(rRoot.L,rRoot.R)*1.15+.012,hh=(s.yS-s.yA)/2/100,ym=(s.yS+s.yA)/2,zh=Rz*Math.sqrt(Math.max(0,1-Math.pow((yf-ym)/100/hh,2)));phiLim=Math.acos(clamp(zh/B,0,1));}
    return {xe:s.xe(yf),phiLim,A,B,cx:q.cx,cz:q.cz,Y:y};
  };
  const mapPanel=(face,x,yf)=>{
    const r=rowInfo(face,yf),phi=(x/Math.max(r.xe,1e-6))*r.phiLim,sn=Math.sin(phi),cs=Math.cos(phi);
    const X=r.A*Math.sign(sn)*Math.pow(Math.abs(sn),EXP),Z=r.B*Math.sign(cs)*Math.pow(Math.abs(cs),EXP);
    if(opts.crewNeck && yf>fr.yA){
      // Preserve the drafted width at the neck. Fade into the original
      // armhole mapping before reaching the sleeve seam.
      const u=clamp((Math.abs(x)-fr.nw)/(fr.sw-fr.nw),0,1);
      const v=clamp((yf-fr.yA)/(fr.yS-fr.yA),0,1);
      const blend=(1-u*u*(3-2*u))*v*v*(3-2*v);
      const px=x*.01,depth=Math.min(r.B,.074);
      const pz=depth*Math.sqrt(Math.max(0,1-(x/fr.nw)**2));
      return [r.cx+face*(X+(px-X)*blend),r.Y,r.cz+face*(Z+(pz-Z)*blend)];
    }
    return face>0?[r.cx+X,r.Y,r.cz+Z]:[r.cx-X,r.Y,r.cz-Z];
  };
  const L=atlasLayout(draft,opts.atlas||2048);
  const pos=[],uv=[],idx=[],pieceOf=[]; const V=new Map();
  const add=(pid,fx,fy,p3)=>{const u=atlasUV(L,pid,fx,fy);pos.push(p3[0],p3[1],p3[2]);uv.push(u[0],u[1]);pieceOf.push(pid);return pos.length/3-1;};
  /* front and back panels: rows are heights, columns run side to side; the neckline is cut by clamping rows onto the neck curve */
  const rowsFor=s=>{const keys=[0,s.yA,s.yS,s.L],r=[...keys];const nr=44;
    /* uniform rows, except those that would sit within 4 mm of a key row (slivers make a solver ill-conditioned and add nothing to the shape) */
    for(let i=0;i<=nr;i++){const y=s.L*i/nr;if(keys.every(k=>Math.abs(k-y)>.4))r.push(y);}return r.sort((a,b)=>a-b);};
  const NC=36,grid={};
  for(const [face,pid,s] of [[1,PIECES.front,fr],[-1,PIECES.back,bk]]){
    const rows=rowsFor(s),G=[];
    for(const yf0 of rows){const row=[];
      for(let i=0;i<=NC;i++){const u=-1+2*i/NC,xe=s.xe(yf0),x=u*xe;let yf=yf0;const ny=s.neckY(x);if(Math.abs(x)<s.nw&&yf>ny)yf=ny;
        row.push(add(pid,x,yf,mapPanel(face,x,yf)));}
      G.push(row);}
    for(let j=0;j<G.length-1;j++)for(let i=0;i<NC;i++){const a=G[j][i],b=G[j][i+1],c=G[j+1][i+1],d=G[j+1][i];idx.push(a,c,b,a,d,c);}
    grid[face]={G,rows};
  }
  /* sleeves: the first ring is the armhole loop itself (front edge up, back edge down), so the sleeve is sewn to exactly the nodes of the body panels */
  const sleeveInfo={};
  for(const side of ['L','R']){
    const sgn=side==='L'?1:-1,pid=side==='L'?PIECES.sleeveL:PIECES.sleeveR;
    const fcol=sgn>0?NC:0,bcol=sgn>0?0:NC,F=grid[1],Bk=grid[-1];
    const fr0=F.rows.findIndex(v=>Math.abs(v-fr.yA)<1e-6),fr1=F.rows.findIndex(v=>Math.abs(v-fr.yS)<1e-6);
    const loop=[];  /* [{p3, yf, xf, face}] underarm -> shoulder point (front) -> underarm (back) */
    for(let j=fr0;j<=fr1;j++){const yf=F.rows[j],x=sgn*fr.xe(yf);loop.push({p:mapPanel(1,x,yf),fx:x,fy:yf});}
    for(let j=fr1-1;j>=fr0;j--){const yf=Bk.rows[j],x=-sgn*bk.xe(yf);loop.push({p:mapPanel(-1,x,yf),fx:x,fy:yf});}
    const Mn=loop.length;loop.forEach((q,i)=>{q.f=i/(Mn-1);});
    const path=prof.paths[side],P0=new THREE.Vector3(...loop.reduce((a,q)=>[a[0]+q.p[0]/Mn,a[1]+q.p[1]/Mn,a[2]+q.p[2]/Mn],[0,0,0]));
    const s0=prof.along(path,P0).s,Ls=m.sleeve/100,T=draft.sleeveTop,cuffC=draft.sleeveCuff/100,rc=cuffC/(2*Math.PI);
    const dir0=prof.dirAt(path,s0).clone(),up=new THREE.Vector3(0,1,0),u=new THREE.Vector3().crossVectors(dir0,up).normalize(),v=new THREE.Vector3().crossVectors(dir0,u).normalize();
    const NT=14,ring=[];
    const pathLen=path.reduce((a,p,i)=>i?a+p.distanceTo(path[i-1]):0,0);
    if(s0+Ls>pathLen+.001)warnings.push({code:'sleeve-long',field:'sleeve',msg:'The '+(side==='L'?'left':'right')+' sleeve is longer than this arm. It stops at the end of the arm.'});
    const rows=[];
    for(let t=0;t<=NT;t++){const tt=t/NT,s=Math.min(s0+tt*Ls,pathLen),axis=prof.pointAt(path,s),mm=tt<=0?0:Math.min(1,tt/.8),ms=mm*mm*(3-2*mm);
      const lc=P0.clone().addScaledVector(dir0,s-s0),ctr=lc.clone().lerp(axis,ms);const rowIds=[];
      const rad=Math.max(rc,prof.rArm(side,s)*1.09+.015);
      for(let i=0;i<Mn;i++){const q=loop[i],off=new THREE.Vector3(...q.p).sub(P0);const ax=off.dot(dir0);off.addScaledVector(dir0,-ax);
        const th=Math.atan2(off.dot(v),off.dot(u)),circ=u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v,Math.sin(th));
        const rr=Math.max(rad,prof.rArm(side,s)*1.09+.015);
        const circP=circ.clone().multiplyScalar(rr);
        const p=ctr.clone().add(off.clone().multiplyScalar(1-ms)).addScaledVector(dir0,ax*(1-ms)).add(circP.multiplyScalar(ms));
        /* keep a ring at least an arm's radius from the axis */
        const rel=p.clone().sub(axis),dl=rel.length();if(dl<rr&&tt>0){rel.multiplyScalar(rr/Math.max(dl,1e-6));p.copy(axis).add(rel);}
        const wRow=(1-tt)*T+tt*(cuffC*100),fx=(q.f-.5)*wRow,fy=(1-tt)*Ls*100;
        rowIds.push(add(pid,fx,fy,[p.x,p.y,p.z]));}
      rows.push(rowIds);}
    for(let t=0;t<NT;t++)for(let i=0;i<Mn-1;i++){const a=rows[t][i],b=rows[t][i+1],c=rows[t+1][i+1],d=rows[t+1][i];idx.push(a,b,c,a,c,d);}
    /* underarm seam stays open in the mesh between the first and last column (that is where the sleeve is sewn to itself in the pattern) */
    for(let t=0;t<NT;t++){const a=rows[t][Mn-1],b=rows[t][0],c=rows[t+1][0],d=rows[t+1][Mn-1];idx.push(a,b,c,a,c,d);}
    sleeveInfo[side]={loop:Mn,s0,rc,cuffRadius:rc};
  }
  const {sidx,swt}=skinTransfer(prof,pos);const nv=pos.length/3;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('uv1',new THREE.Float32BufferAttribute(Float32Array.from({length:nv*2},(_,k)=>0),2));geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(sidx,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(swt,4));
  geo.setIndex(idx);const flat=flatOfGeometry(L,pieceOf,uv);{const u1=geo.attributes.uv1.array;for(let v=0;v<nv;v++){u1[v*2]=flat[v*2]*100;u1[v*2+1]=flat[v*2+1]*100;}}geo.computeVertexNormals();geo.computeBoundingSphere();
  report.warnings=warnings;report.pieceOf=pieceOf;report.vertexCount=nv;report.triangleCount=idx.length/3;report.layout=L;report.sleeve=sleeveInfo;
  return {geometry:geo,layout:L,pieceOfVertex:pieceOf,flat,warnings,report,profile:prof};
}

/* ---- project data ---- */
export const GARMENT_FORMAT='n0ise-garment',MAX_PRINT_BYTES=4*1024*1024;
export function garmentRecipe(g){return {format:GARMENT_FORMAT,version:TEE_VERSION,type:'tee',m:normalizeTee(g.m).m,fabric:normalizeFabric(g.fabric),drape:g.drape!==false,
  prints:(g.prints||[]).map(p=>normalizePrint(p)),assets:Object.fromEntries(Object.entries(g.assets||{}).filter(([k,v])=>typeof v==='string'&&/^data:image\/(png|webp|jpeg);base64,/.test(v)&&v.length<MAX_PRINT_BYTES*1.4))};}
export function validateRecipe(r){const errs=[];if(!r||r.format!==GARMENT_FORMAT)errs.push('Not an n0ise garment recipe.');else{if(r.type!=='tee')errs.push('Only the tee is supported in this version.');
  for(const p of r.prints||[]){if(p.asset&&!(r.assets&&r.assets[p.asset]))errs.push('A print points at a picture that is not in the file ('+p.asset+'); remote pictures are not loaded.');}}
  return {ok:!errs.length,errs};}
