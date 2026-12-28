/* What the cloth shader draws, painted into ordinary pictures, for a .glb (3D, downloads): a file cannot carry our shader. The print goes into the colour, the cable knit into colour and relief.
   Swaps the pictures in, returns a function that puts everything back. Works in the garment's own UVs, using the same millimetres and the same up as the shader. */
import {PRINTS,printCanvas} from './prints.js';
import {blockAt} from './clothshade.js';
/* the same plait as clCable in clothshade.js */
const cable=(mx,my)=>{const x=mx/11,fx=Math.floor(x),c=x-fx-.5,a=Math.abs(c),st=(p,q,v)=>{const t=Math.max(0,Math.min(1,(v-p)/(q-p)));return t*t*(3-2*t);},row=my/7.5+((fx%2)+2)%2*.5,g=st(.40,.47,a),r=row-a*1.05,v=r-Math.floor(r)-.5;
  return Math.max(Math.sqrt(Math.max(0,1-3.7*v*v))*Math.sqrt(Math.max(0,1-Math.pow(a/.45,4)))*(1-.35*(1-st(0,.07,a)))*(1-g),.22*(.5+.5*Math.sin(my*3.6))*g);};
/* fills the pixels whose point on the body belongs to the second colour, triangle by triangle in UV space */
function block(g,Z,geo,U,n,raw){const A=geo.attributes,P=(A.clRest||A.position).array,V=A.uv.array,I=geo.index.array,im=g.getImageData(0,0,Z,Z),D=im.data,col=(raw||U.clBlkC.value).getHexString(),C=[0,2,4].map(i=>parseInt(col.slice(i,i+2),16)),pit=U.clPit.value.toArray(),el=U.clElb.value.toArray(),kn=U.clKne.value.toArray(),an=U.clAnk.value.toArray();
  for(let t=0;t<I.length;t+=3){const [a,b,c]=[I[t],I[t+1],I[t+2]],x=[a,b,c].map(i=>V[i*2]*Z),y=[a,b,c].map(i=>(1-V[i*2+1])*Z),d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2]);if(Math.abs(d)<1e-6)continue;
    for(let Y=Math.max(0,Math.floor(Math.min(...y))-1);Y<=Math.min(Z-1,Math.ceil(Math.max(...y))+1);Y++)for(let X=Math.max(0,Math.floor(Math.min(...x))-1);X<=Math.min(Z-1,Math.ceil(Math.max(...x))+1);X++){const u=((y[1]-y[2])*(X+.5-x[2])+(x[2]-x[1])*(Y+.5-y[2]))/d,v=((y[2]-y[0])*(X+.5-x[2])+(x[0]-x[2])*(Y+.5-y[2]))/d,w=1-u-v;if(u<-.02||v<-.02||w<-.02)continue;const p=k=>P[a*3+k]*u+P[b*3+k]*v+P[c*3+k]*w;if(blockAt(n,p(0),p(1),p(2),pit,el,kn,an)){const o=(Y*Z+X)*4;D[o]=C[0];D[o+1]=C[1];D[o+2]=C[2];}}}
  g.putImageData(im,0,0);}
export function bakeCloth(THREE,entries){
  const undo=[],made=[];
  for(const {mesh,print,size=1,knit,color} of entries){
    const mat=mesh&&mesh.material,U=mat&&mat.cloth;const blk=U&&U.clBlk.value;if(!U||!(print&&PRINTS[print]?.tile||knit||blk||U.clLift.value>1.01))continue;const mm=U.clMM.value,[a,b,c,d]=U.clUp.value.toArray(),Z=knit?1536:2048,cv=document.createElement('canvas');cv.width=cv.height=Z;const g=cv.getContext('2d'),keep={map:mat.map,normalMap:mat.normalMap,ns:mat.normalScale.clone(),col:mat.color.clone()};
    const bi=mat.map&&mat.map.image,decal=mat.map&&mat.map===mesh.userData.decalTex;
    g.fillStyle=decal?'#ffffff':color||'#ffffff';g.fillRect(0,0,Z,Z);
    if(print&&PRINTS[print]?.tile){const pc=printCanvas(print,color),N=pc.width,k=N*mm/(PRINTS[print].tile*size),p=g.createPattern(pc,'repeat');
      /* canvas pixel to print pixel, then turned round, because a pattern wants the way back */
      p.setTransform(new DOMMatrix([k*a/Z,-k*c/Z,-k*b/Z,k*d/Z,k*b,N-k*d]).inverse());g.fillStyle=p;g.fillRect(0,0,Z,Z);}
    if(blk&&!decal&&mesh.geometry.index)block(g,Z,mesh.geometry,U,blk);
    if(bi&&(bi.width||bi.naturalWidth)){const lf=U.clLift.value;let src=bi;if(lf>1.01){/* the same lift the shader gives a picture painted nearly black */src=document.createElement('canvas');src.width=src.height=1024;const q=src.getContext('2d');q.drawImage(bi,0,0,1024,1024);const m=q.getImageData(0,0,1024,1024),D=m.data,T=new Float32Array(256).map((_,i)=>Math.pow(i/255,2.2));const kp=lf>12?0:.3;for(let i=0;i<D.length;i+=4){const r=T[D[i]],e=T[D[i+1]],b=T[D[i+2]],l=.2126*r+.7152*e+.0722*b;D[i]=255*Math.pow(Math.min(1,(r*kp+l*(1-kp))*lf),1/2.2);D[i+1]=255*Math.pow(Math.min(1,(e*kp+l*(1-kp))*lf),1/2.2);D[i+2]=255*Math.pow(Math.min(1,(b*kp+l*(1-kp))*lf),1/2.2);}q.putImageData(m,0,0);}
      g.globalCompositeOperation='multiply';g.drawImage(src,0,0,Z,Z);g.globalCompositeOperation='source-over';}
    if(blk&&decal&&mesh.geometry.index)block(g,Z,mesh.geometry,U,blk,U.clBlkRaw); /* a graphic is already drawn on the cloth in the cloth's own colour: the second colour goes over it, not through it */
    if(knit){const h=new Float32Array(Z*Z),sz=Math.max(.05,U.clSize.value),im=g.getImageData(0,0,Z,Z),nc=document.createElement('canvas');nc.width=nc.height=Z;const ng=nc.getContext('2d'),ni=ng.createImageData(Z,Z),px=mm/Z;
      for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const u=x/Z*mm/sz,v=(1-y/Z)*mm/sz,q=cable(a*u+b*v,c*u+d*v),o=y*Z+x,s=1.14-.62*(1-q)*(1-q);h[o]=q*1.3;for(let i=0;i<3;i++)im.data[o*4+i]*=s;}
      g.putImageData(im,0,0);for(let y=0;y<Z;y++)for(let x=0;x<Z;x++){const o=y*Z+x,dx=(h[y*Z+(x+1)%Z]-h[y*Z+(x+Z-1)%Z])/(2*px),dy=(h[((y+Z-1)%Z)*Z+x]-h[((y+1)%Z)*Z+x])/(2*px),l=1/Math.hypot(dx,dy,1);ni.data[o*4]=(.5-dx*l*.5)*255;ni.data[o*4+1]=(.5-dy*l*.5)*255;ni.data[o*4+2]=(.5+l*.5)*255;ni.data[o*4+3]=255;}
      ng.putImageData(ni,0,0);const nt=new THREE.CanvasTexture(nc);nt.wrapS=nt.wrapT=THREE.RepeatWrapping;mat.normalMap=nt;mat.normalScale.set(1,1);made.push(nt);}
    const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;mat.map=t;mat.color.set('#ffffff');made.push(t);
    undo.push(()=>{mat.map=keep.map;mat.normalMap=keep.normalMap;mat.normalScale.copy(keep.ns);mat.color.copy(keep.col);mat.needsUpdate=true;});
  }
  return ()=>{undo.forEach(f=>f());made.forEach(t=>t.dispose());};
}
