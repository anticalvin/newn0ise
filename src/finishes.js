// Periodic value noise keeps the UV tile continuous. All maps sample the same
// wear field so exposed metal, paint thickness and roughness line up.
export const finishes={
  'Verdigris':['#bd7546','#438e80',.95,.06,.29,.77],
  'Oxide':['#78818a','#a34f21',.92,.01,.33,.91],
  'Enamel':['#174460','#b5ac98',.04,.94,.2,.46],
  'Black brass':['#26252b','#d6a450',.18,.96,.5,.24],
  'Porcelain':['#ede4cf','#706056',.01,.01,.14,.61]
};
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=s=>s.slice(1).match(/../g).map(v=>parseInt(v,16));
function hash(x,y,seed){
  let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1274126177);
  h=Math.imul(h^(h>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function noise(x,y,n,seed){
  const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
  const k=(i+1)%n,l=(j+1)%n;
  return mix(mix(hash(i,j,seed),hash(k,j,seed),a),mix(hash(i,l,seed),hash(k,l,seed),a),b);
}
export function bakeFinish(size,{name,scale,wear,seed}){
  const [base,worn,m0,m1,r0,r1]=finishes[name],a=rgb(base),b=rgb(worn);
  const maps={};
  for(const k of ['col','rou','met','hgt'])maps[k]=new ImageData(size,size);
  const {col,rou,met,hgt}=maps;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,grain=hash(x,y,seed)-.5;
    let f=0,n=scale,amp=.52;
    for(let i=0;i<5;i++,n*=2,amp*=.5)f+=amp*noise(u*n,v*n,n,seed+i);
    const t=smooth(clamp((f+grain*.09+wear-1)*15+.5));
    const idx=4*(y*size+x);
    const rough=255*(mix(r0,r1,t)+grain*.13),metal=255*mix(m0,m1,t);
    const height=130+45*(f-.5)+grain*19+(m1>m0?-25:25)*t;
    for(let c=0;c<3;c++){
      col.data[idx+c]=mix(a[c],b[c],t)*(.87+f*.26+grain*.13);
      rou.data[idx+c]=rough;met.data[idx+c]=metal;hgt.data[idx+c]=height;
    }
    col.data[idx+3]=rou.data[idx+3]=met.data[idx+3]=hgt.data[idx+3]=255;
  }
  return maps;
}
