/* Fabric: a preset is a bundle of physical behaviour (how it drapes) and optical behaviour (how it looks), plus a procedural structure
   (knit, plain weave, twill, slub linen, satin, pile) generated as a tiling height field and turned into a normal map and a cavity map.
   The structure tiles in real centimetres on the garment's second UV set (uv1 = flat pattern position), so the grain follows the cut of every
   panel and stays the same size when the print atlas is resized. Nothing is downloaded; everything is generated here. */

export const FABRICS={
  jersey:{label:'Cotton jersey',gsm:160,weave:'knit',tile:2.4,rough:.9,sheen:.55,sheenRough:.6,normal:1.1,cavity:.55,bend:.08,stretch:.9,friction:.6,thick:.0035,aniso:0},
  heavy:{label:'Heavy cotton',gsm:240,weave:'knit',tile:2.8,rough:.92,sheen:.4,sheenRough:.7,normal:1.2,cavity:.6,bend:.3,stretch:.97,friction:.7,thick:.005,aniso:0},
  poplin:{label:'Cotton poplin',gsm:120,weave:'plain',tile:1.6,rough:.78,sheen:.3,sheenRough:.5,normal:.9,cavity:.5,bend:.22,stretch:.97,friction:.55,thick:.0025,aniso:0},
  linen:{label:'Linen',gsm:170,weave:'slub',tile:3.2,rough:.88,sheen:.2,sheenRough:.6,normal:1.4,cavity:.7,bend:.28,stretch:.98,friction:.65,thick:.0035,aniso:0},
  denim:{label:'Denim',gsm:330,weave:'twill',tile:2.2,rough:.86,sheen:.15,sheenRough:.7,normal:1.5,cavity:.7,bend:.55,stretch:.99,friction:.75,thick:.006,aniso:0},
  satin:{label:'Silk satin',gsm:90,weave:'satin',tile:2.4,rough:.32,sheen:.9,sheenRough:.25,normal:.3,cavity:.15,bend:.012,stretch:.97,friction:.3,thick:.0018,aniso:.65},
  wool:{label:'Wool knit',gsm:280,weave:'knit',tile:6,rough:.95,sheen:.7,sheenRough:.85,normal:1.8,cavity:.8,bend:.18,stretch:.9,friction:.8,thick:.007,aniso:0},
  fleece:{label:'Fleece',gsm:300,weave:'pile',tile:3,rough:1,sheen:1,sheenRough:.9,normal:1.2,cavity:.6,bend:.2,stretch:.95,friction:.85,thick:.008,aniso:0}};
export const FABRIC_IDS=Object.keys(FABRICS);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=(v,d)=>Number.isFinite(+v)&&v!==''&&v!=null?+v:d;

/* a stored fabric is {color, preset, rough?, sheen?, weaveScale?, relief?}; anything missing falls back to the preset (older projects: cotton jersey) */
export function normalizeFabric(f){
  const id=FABRICS[f&&f.preset]?f.preset:'jersey',P=FABRICS[id];
  return {color:/^#[0-9a-f]{6}$/i.test(f&&f.color)?f.color:'#e8e6e1',preset:id,
    rough:clamp(num(f&&f.rough,P.rough),0,1),sheen:clamp(num(f&&f.sheen,P.sheen),0,1),scale:clamp(num(f&&f.scale,1),.4,4),relief:clamp(num(f&&f.relief,1),0,2.5)};
}
/* the solver's numbers for a fabric */
export function clothParams(f){const P=FABRICS[normalizeFabric(f).preset];return {bend:P.bend,stretch:P.stretch,friction:P.friction,thickness:P.thick+.0045}; /* + 4.5 mm: the collision plane is an average of nearby body vertices, which sits slightly inside a convex shape */
}

/* ---- tiling height fields (0..1), size x size ---- */
const hash=(a,b,s=0)=>{let h=(a*374761393+b*668265263+s*1274126177)|0;h=(h^(h>>>13))*1274126177|0;return ((h^(h>>>16))>>>0)/4294967296;};
const sstep=t=>t*t*(3-2*t);
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,t=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
export function heightField(kind,size=256){
  const H=new Float32Array(size*size);
  const put=(fn)=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)H[y*size+x]=fn(x/size,y/size);};
  if(kind==='knit'){const cols=14,rows=16;
    put((u,v)=>{const cu=u*cols,cv=v*rows,ci=Math.floor(cu),ri=Math.floor(cv);let h=0;
      /* each stitch is a V of two slanted legs; legs wrap into the neighbouring cell so the tile closes */
      for(let dc=-1;dc<=1;dc++){const fx=cu-(ci+dc),fy=cv-ri;const jit=.85+.3*hash((ci+dc+cols)%cols,ri,1);
        const dl=segDist(fx,fy,.12,.02,.5,1.0),dr=segDist(fx,fy,.88,.02,.5,1.0);
        h=Math.max(h,jit*Math.max(0,1-dl/.34),jit*Math.max(0,1-dr/.34));}
      return sstep(clamp(h,0,1))*.9+.1*hash(Math.floor(u*size/2),Math.floor(v*size/2),3);});}
  else if(kind==='plain'||kind==='slub'){const n=kind==='slub'?9:20;
    put((u,v)=>{const a=u*n,b=v*n,ia=Math.floor(a),ib=Math.floor(b),t=a-ia,s=b-ib,over=(ia+ib)&1;
      const slubW=kind==='slub'?.55+.9*hash(ia%n,0,5):1,slubF=kind==='slub'?.55+.9*hash(0,ib%n,6):1;
      const warp=Math.sin(Math.PI*t)*(.7+.3*Math.sin(Math.PI*s))*slubW,weft=Math.sin(Math.PI*s)*(.7+.3*Math.sin(Math.PI*t))*slubF;
      return clamp((over?warp:weft)*.6+.2+(kind==='slub'?(hash(Math.floor(u*size),Math.floor(v*size),9)-.5)*.12:0),0,1);});}
  else if(kind==='twill'){const n=26;
    put((u,v)=>{const d=((u+v)*n)%1,ridge=Math.sin(Math.PI*d),thread=.85+.15*hash(Math.floor(u*n*2),Math.floor(v*n*2),2);return clamp(ridge*.85*thread+.1,0,1);});}
  else if(kind==='satin'){put((u,v)=>.5+.08*Math.sin(2*Math.PI*u*40)+.04*(hash(Math.floor(u*size),Math.floor(v*size/8),4)-.5));}
  else if(kind==='pile'){const raw=new Float32Array(size*size);for(let i=0;i<raw.length;i++)raw[i]=hash(i%size,(i/size)|0,7);
    /* two blurs of noise, wrapped so the tile closes */
    const blur=(src,r)=>{const o=new Float32Array(src.length);for(let y=0;y<size;y++)for(let x=0;x<size;x++){let s=0,c=0;for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){s+=src[((y+dy+size)%size)*size+(x+dx+size)%size];c++;}o[y*size+x]=s/c;}return o;};
    const b1=blur(raw,1),b2=blur(raw,4);for(let i=0;i<H.length;i++)H[i]=clamp(.5+(b1[i]-.5)*2.2+(b2[i]-.5)*4,0,1);}
  else put(()=>.5);
  return H;
}

/* height field -> a tangent-space normal map and a cavity map (dark between threads) as canvases */
export function structureMaps(kind,size=256){
  const H=heightField(kind,size),nc=document.createElement('canvas'),cc=document.createElement('canvas');nc.width=nc.height=cc.width=cc.height=size;
  const nctx=nc.getContext('2d'),cctx=cc.getContext('2d'),nim=nctx.createImageData(size,size),cim=cctx.createImageData(size,size),S=6;
  const h=(x,y)=>H[((y+size)%size)*size+(x+size)%size];
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(h(x+1,y)-h(x-1,y))*S,dy=(h(x,y+1)-h(x,y-1))*S,l=Math.hypot(dx,dy,1),i=(y*size+x)*4;
    nim.data[i]=Math.round((-dx/l*.5+.5)*255);nim.data[i+1]=Math.round((dy/l*.5+.5)*255);nim.data[i+2]=Math.round((1/l*.5+.5)*255);nim.data[i+3]=255;
    /* cavity: how far this texel sits below its 5x5 neighbourhood average */
    let s=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)s+=h(x+a,y+b);s/=25;const g=Math.round(clamp(.72+(h(x,y)-s)*1.9+(h(x,y)-.5)*.35,0,1)*255);
    cim.data[i]=cim.data[i+1]=cim.data[i+2]=g;cim.data[i+3]=255;}
  nctx.putImageData(nim,0,0);cctx.putImageData(cim,0,0);
  return {normal:nc,cavity:cc,height:H,size};
}

/* ---- the material: one MeshPhysicalMaterial driven by a fabric recipe ---- */
const cacheMaps=new Map();
export function createFabricMaterial(THREE){
  const mat=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:1,metalness:0,side:THREE.DoubleSide,sheen:.5,sheenRoughness:.6,sheenColor:new THREE.Color(0xffffff)});
  const T={};
  const tex=(canvas,srgb)=>{const t=new THREE.CanvasTexture(canvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.channel=1;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
  return {mat,
    /* apply(fabric, {atlas, rough}) : atlas = the colour+print texture (uv0), rough = the roughness texture carrying the ink finish (uv0) */
    apply(fab,{atlasTex,roughTex}={}){
      const f=normalizeFabric(fab),P=FABRICS[f.preset];
      let m=cacheMaps.get(P.weave);if(!m){m=structureMaps(P.weave);cacheMaps.set(P.weave,m);}
      const key=P.weave;
      if(T.key!==key){for(const k of ['n','c'])if(T[k])T[k].dispose();T.n=tex(m.normal,false);T.c=tex(m.cavity,false);T.key=key;}
      const rep=1/(P.tile*f.scale);
      for(const t of [T.n,T.c])t.repeat.set(rep,rep);
      mat.map=atlasTex||null;mat.normalMap=T.n;mat.normalScale.set(P.normal*f.relief,P.normal*f.relief);
      mat.aoMap=T.c;mat.aoMapIntensity=P.cavity*Math.min(1.5,.5+f.relief*.5);
      mat.roughnessMap=roughTex||null;mat.roughness=roughTex?1:f.rough;
      mat.sheen=f.sheen;mat.sheenRoughness=P.sheenRough;
      if('anisotropy' in mat){mat.anisotropy=P.aniso;mat.anisotropyRotation=Math.PI/2;}
      mat.needsUpdate=true;return mat;},
    dispose(){for(const k of ['n','c'])if(T[k])T[k].dispose();mat.dispose();}};
}
