/* What the cloth shader draws, painted into ordinary pictures, for a .glb (3D, downloads): a file cannot carry our shader. The print goes into the colour, the cable knit into colour and relief.
   Swaps the pictures in, returns a function that puts everything back. Works in the garment's own UVs, using the same millimetres and the same up as the shader. */
import {PRINTS,printCanvas} from './prints.js';
/* the same plait as clCable in clothshade.js */
const cable=(mx,my)=>{const x=mx/11,fx=Math.floor(x),c=x-fx-.5,a=Math.abs(c),st=(p,q,v)=>{const t=Math.max(0,Math.min(1,(v-p)/(q-p)));return t*t*(3-2*t);},row=my/7.5+((fx%2)+2)%2*.5,g=st(.40,.47,a),r=row-a*1.05,v=r-Math.floor(r)-.5;
  return Math.max(Math.sqrt(Math.max(0,1-3.7*v*v))*Math.sqrt(Math.max(0,1-Math.pow(a/.45,4)))*(1-.35*(1-st(0,.07,a)))*(1-g),.22*(.5+.5*Math.sin(my*3.6))*g);};
export function bakeCloth(THREE,entries){
  const undo=[],made=[];
  for(const {mesh,print,size=1,knit,color} of entries){
    const mat=mesh&&mesh.material,U=mat&&mat.cloth;if(!U||!(print&&PRINTS[print]?.tile||knit))continue;const mm=U.clMM.value,[a,b,c,d]=U.clUp.value.toArray(),Z=knit?1536:2048,cv=document.createElement('canvas');cv.width=cv.height=Z;const g=cv.getContext('2d'),keep={map:mat.map,normalMap:mat.normalMap,ns:mat.normalScale.clone(),col:mat.color.clone()};
    const bi=mat.map&&mat.map.image,decal=mat.map&&mat.map===mesh.userData.decalTex;
    g.fillStyle=decal?'#ffffff':color||'#ffffff';g.fillRect(0,0,Z,Z);
    if(print&&PRINTS[print]?.tile){const pc=printCanvas(print,color),N=pc.width,k=N*mm/(PRINTS[print].tile*size),p=g.createPattern(pc,'repeat');
      /* canvas pixel to print pixel, then turned round, because a pattern wants the way back */
      p.setTransform(new DOMMatrix([k*a/Z,-k*c/Z,-k*b/Z,k*d/Z,k*b,N-k*d]).inverse());g.fillStyle=p;g.fillRect(0,0,Z,Z);}
    if(bi&&(bi.width||bi.naturalWidth)){g.globalCompositeOperation='multiply';g.drawImage(bi,0,0,Z,Z);g.globalCompositeOperation='source-over';}
    if(knit){const h=new Float32Array(Z*Z),sz=Math.max(.05,U.clSize.value),im=g.getImageData(0,0,Z,Z),nc=document.createElement('canvas');nc.width=nc.height=Z;const ng=nc.getContext('2d'),ni=ng.createImageData(Z,Z),px=mm/Z;
      for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const u=x/Z*mm/sz,v=(1-y/Z)*mm/sz,q=cable(a*u+b*v,c*u+d*v),o=y*Z+x,s=1.14-.62*(1-q)*(1-q);h[o]=q*1.3;for(let i=0;i<3;i++)im.data[o*4+i]*=s;}
      g.putImageData(im,0,0);for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const o=y*Z+x,dx=(h[y*Z+(x+1)%Z]-h[y*Z+(x+Z-1)%Z])/(2*px),dy=(h[((y+Z-1)%Z)*Z+x]-h[((y+1)%Z)*Z+x])/(2*px),l=1/Math.hypot(dx,dy,1);ni.data[o*4]=(.5-dx*l*.5)*255;ni.data[o*4+1]=(.5-dy*l*.5)*255;ni.data[o*4+2]=(.5+l*.5)*255;ni.data[o*4+3]=255;}
      ng.putImageData(ni,0,0);const nt=new THREE.CanvasTexture(nc);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;mat.normalMap=nt;mat.normalScale.set(1,1);made.push(nt);}
    const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;mat.map=t;mat.color.set('#ffffff');made.push(t);
    undo.push(()=>{mat.map=keep.map;mat.normalMap=keep.normalMap;mat.normalScale.copy(keep.ns);mat.color.copy(keep.col);mat.needsUpdate=true;});
  }
  return ()=>{undo.forEach(f=>f());made.forEach(t=>t.dispose());};
}
