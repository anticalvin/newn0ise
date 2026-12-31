// Metric-scale blade curves shared by streamed close grass, Film/Neural-Net
// authored tufts and the inexpensive Blank grass impostor. No new texture assets.
// Each blade is a tapered, twisted ribbon with a living inward-facing curvature;
// count and segment budget are selected by the caller.
const tau = Math.PI * 2;
const norm = (x,y,z) => {const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l];};
export function grassBlade(random, {height=1, spread=.15, width=.007, lean=.55, index=0}={}) {
  const a=random()*tau,r=Math.sqrt(random())*spread,b=random()*tau;
  const x=Math.cos(a)*r,z=Math.sin(a)*r,H=height*(.48+.56*random());
  const bend=lean*(.24+.96*random()),W=width*(.65+.7*random());
  const twist=(random()-.5)*1.25, side=(random()-.5)*.25, shade=.78+.22*random();
  const old=index%7===5, dx=Math.cos(b),dz=Math.sin(b), curve=(t,s)=> {
    const yaw=b+twist*t, w=W*(1-.88*t*t)*Math.min(1.,(1-t)*8);
    const y=H*t*(1-.24*bend*t*t);
    return [x+dx*H*bend*t*t-dz*H*side*t*t-Math.sin(yaw)*w*s,
      y,z+dz*H*bend*t*t+dx*H*side*t*t+Math.cos(yaw)*w*s];
  };
  const normal=t=>{const yaw=b+twist*t;return norm(Math.cos(yaw)*(.63+.10*t), .68+.34*t,Math.sin(yaw)*(.63+.10*t));};
  const color=t=>{const k=shade*(.46+.54*Math.pow(t,.63));return old?[k*1.07,k*.94,k*.72]:[k,k,k*.96];};
  const root=[x,z];
  const triangles=(emit,segments=3)=> {
    let L=curve(0,-1),R=curve(0,1),t0=0;
    for(let j=1;j<=segments;j++){
      const t=j/segments, l=curve(t,-1),r=curve(t,1);
      if(j===segments)emit([L,R,curve(1,0)],[t0,t0,1]);
      else {emit([L,R,l],[t0,t0,t]);emit([l,R,r],[t,t0,t]);}
      L=l;R=r;t0=t;
    }
  };
  return {root,curve,normal,color,triangles};
}

// Seamlessly wrapped top-down mat of individually tapered overlapping blades.
// A 0.64-m tile. R is local pigment+root occlusion, G/B are the tilted blade
// surface normal; mipmaps provide the inexpensive far transition.
export function grassMatPixels(N=512) {
 let state=0x79af231d;const r=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296;
 const data=new Uint8Array(N*N*4),height=new Float32Array(N*N);
 for(let i=0;i<N*N;i++){data[i*4]=92;data[i*4+1]=128;data[i*4+2]=128;data[i*4+3]=255;}
 const pow2=(N&(N-1))===0,mask=N-1,wrap=pow2?v=>Math.round(v)&mask:v=>(Math.round(v)%N+N)%N;
 for(let k=0;k<6500;k++){
  const x=r()*N,y=r()*N,a=r()*tau,L=(8+22*r())*N/512,W=(.65+1.9*r())*N/512,bend=(r()-.5)*L*.7,shade=.65+r()*.35,h0=r()*.65,dx=Math.cos(a),dy=Math.sin(a),steps=Math.ceil(L*2);
  for(let j=0;j<=steps;j++){
   const t=j/steps,w=W*(1-t*t),left=x+dx*t*L,top=y+dy*t*L,cv=bend*t*t,qw=Math.max(.5,w),pigBase=(112+110*shade)*(.64+.36*Math.min(1,t*3.5)),hh=h0+t*.3;
   for(let s=-w;s<=w+.05;s+=.55){
    const p=wrap(top+dx*(cv+s))*N+wrap(left-dy*(cv+s)),q1=s/qw,ridge=1-Math.min(1,Math.abs(q1)),h=hh+ridge*.035;
    if(h<height[p])continue;height[p]=h;const i=p*4;
    data[i]=Math.floor(pigBase*(.83+.17*ridge));data[i+1]=128+(-dy*q1)*70;data[i+2]=128+(dx*q1)*70;
   }
  }
 }
 return data;
}
