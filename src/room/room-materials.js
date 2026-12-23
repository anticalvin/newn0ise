// Original, deterministic, metre-scaled surface maps. Albedo contains no
// directional lighting; height and roughness are separate linear maps.
import * as THREE from 'three';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const fract=n=>n-Math.floor(n);
const mod=(n,k)=>((n%k)+k)%k;
function hash(x,y,seed){
  let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1274126177);
  n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
}
function smooth(x){return x*x*(3-2*x)}
function grain(u,v,nx,ny,seed) {
  const x=u*nx,y=v*ny,a=Math.floor(x),b=Math.floor(y),f=smooth(fract(x)),g=smooth(fract(y));
  const q=(i,j)=>hash(mod(i,nx),mod(j,ny),seed);
  return (q(a,b)*(1-f)+q(a+1,b)*f)*(1-g)+(q(a,b+1)*(1-f)+q(a+1,b+1)*f)*g;
}
export function sampleRoomSurface(kind,u,v){
  const seed=13, fine=grain(u,v,256,256,seed), soft=grain(u,v,5,5,71), med=grain(u,v,47,47,18);
  let color,height,rough;
  if(kind==='wall'){
    const a=(soft-.5)*7+(med-.5)*4+(fine-.5)*5;
    color=[69+a,75+a,76+a];height=.49+(fine-.5)*.36+(med-.5)*.17;rough=.87+(fine-.5)*.09;
  }else if(kind==='floor'){
    // 2.4 × 1.8 m tile: ten 180 mm boards; stagger 1.2m end joints.
    const y=v*10,row=Math.floor(y),sy=fract(y),shift=hash(1,mod(row,10),41);
    const x=u*2+shift,sx=fract(x),board=hash(mod(Math.floor(x),2),mod(row,10),12);
    const seamX=Math.min(sx,1-sx)*1.2,seamY=Math.min(sy,1-sy)*.18;
    const seam=clamp(Math.min(seamX,seamY)/.0025);
    const flow=grain(u,v,4,84,31), pores=grain(u,v,28,210,43);
    const ring=(.5+.5*Math.sin((sy*21+(flow-.5)*.7)*Math.PI*2))*.45+pores*.55;
    const a=(board-.5)*22+(ring-.5)*18+(fine-.5)*5;
    const plank=[106+a,72+a*.83,45+a*.67];
    color=plank.map(c=>c*(.38+.62*seam));height=(.52+(ring-.5)*.14+(fine-.5)*.07)*seam;rough=.62+(board-.5)*.12+(pores-.5)*.1+(1-seam)*.22;
  }else if(kind==='wood'){
    // 1.2 × .6m material tile. Slow wavy grain and fine longitudinal pores.
    const flow=grain(u,v,5,65,12),pore=grain(u,v,32,200,41),band=.5+.5*Math.sin((v*45+(flow-.5)*1.9)*Math.PI*2);
    const a=(flow-.5)*18+(pore-.5)*10+(band-.5)*7+(fine-.5)*3;
    color=[105+a,72+a*.9,45+a*.72];height=.52+(pore-.5)*.12+(band-.5)*.075;rough=.55+(flow-.5)*.12+(pore-.5)*.06;
  }else{
    // Yarn / textile: warm-neutral so a material tint remains authoritative.
    const a=Math.sin(u*Math.PI*2*64),b=Math.sin(v*Math.PI*2*64),weave=(a+b)*.5;
    const c=232+weave*6+(fine-.5)*8;
    color=[c,c,c];height=.52+weave*.16+(fine-.5)*.12;rough=.88+(fine-.5)*.08;
  }
  return {color:color.map(v=>Math.round(clamp(v/255)*255)),height:Math.round(clamp(height)*255),rough:Math.round(clamp(rough)*255)};
}
export function makeRoomMaps(kind,mobile=false,repeat=null){
  const size=kind==='fabric'?256:mobile?512:768;
  const surfaces=Array.from({length:3},()=>{const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');return {c,g,d:g.createImageData(size,size)};});
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const a=sampleRoomSurface(kind,(x+.5)/size,(y+.5)/size),i=(y*size+x)*4;
    const values=[a.color,[a.height,a.height,a.height],[a.rough,a.rough,a.rough]];
    for(let k=0;k<3;k++){const p=surfaces[k].d.data; p[i]=values[k][0];p[i+1]=values[k][1];p[i+2]=values[k][2];p[i+3]=255;}
  }
  const maps=surfaces.map(({c,g,d},i)=>{g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);if(!i)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=mobile?4:8;if(repeat)t.repeat.set(...repeat);return t;});
  return {map:maps[0],bumpMap:maps[1],roughnessMap:maps[2]};
}
// Give the six planar faces of furniture boxes a consistent grain direction
// and real material scale, instead of stretching a full wood tile per face.
export function furnitureUV(geo,w,h,d){
  const pos=geo.attributes.position,norm=geo.attributes.normal,uv=geo.attributes.uv;
  for(let i=0;i<pos.count;i++){
    const nx=Math.abs(norm.getX(i)),ny=Math.abs(norm.getY(i)),nz=Math.abs(norm.getZ(i));
    const x=pos.getX(i)+w/2,y=pos.getY(i)+h/2,z=pos.getZ(i)+d/2;
    let a,b;if(ny>=nx&&ny>=nz){a=w>=d?x:z;b=w>=d?z:x;}else if(nx>=nz){a=h>=d?y:z;b=h>=d?z:y;}else{a=w>=h?x:y;b=w>=h?y:x;}
    uv.setXY(i,a/1.2,b/.6);
  }
  uv.needsUpdate=true;return geo;
}
