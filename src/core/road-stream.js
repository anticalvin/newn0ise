// Stateless signed-coordinate road profile. The renderer, ground sampler,
// collision corridor and vehicle controller all consult the same centerline.
// Monotone longitudinal route, not a circular track or claimed infinite world.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function hash(seed,i,octave){let n=(Math.imul(i|0,0x9e3779b1)^Math.imul(seed|0,0x85ebca77)^Math.imul(octave|0,0xc2b2ae3d))>>>0;n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b);n^=n>>>16;return(n>>>0)/4294967296;}
const ease=t=>t*t*t*(t*(6*t-15)+10),dEase=t=>30*t*t*(t-1)*(t-1),ddEase=t=>60*t*(t-1)*(2*t-1);
function oct(z,seed,span,amplitude,ordinal){
 const i=Math.floor(z/span),t=clamp((z-i*span)/span,0,1);
 const f=k=>k===0?0:(hash(seed,k,ordinal)*2-1)*amplitude,a=f(i),b=f(i+1),d=b-a;
 return {x:a+d*ease(t),dx:d*dEase(t)/span,ddx:d*ddEase(t)/(span*span)};
}
export function createWindingRoad({seed=0x614f,span=240,amplitude=14,detailSpan=120,detailAmplitude=2}={}){
 for(const [n,min,max] of [[span,72,2000],[amplitude,0,32],[detailSpan,72,2000],[detailAmplitude,0,8]])if(!Number.isFinite(n)||n<min||n>max)throw Error('Invalid road envelope');
 if(!Number.isSafeInteger(seed))throw Error('Invalid road seed');
 function sample(z){
  if(!Number.isFinite(z)||Math.abs(z)>4e7)throw Error('Road coordinate out of bounds');
  const a=oct(z,seed,span,amplitude,1),b=oct(z,seed,detailSpan,detailAmplitude,2),x=a.x+b.x,dx=a.dx+b.dx,ddx=a.ddx+b.ddx;
  return {x,heading:Math.atan(dx),dx,curvature:ddx/Math.pow(1+dx*dx,1.5)};
 }
 return Object.freeze({seed,span,amplitude,detailSpan,detailAmplitude,sample,centre:z=>sample(z).x,heading:z=>sample(z).heading});
}
export function climateAt(z,{seed=0x614f,span=900}={}){
 if(!Number.isFinite(z)||!Number.isFinite(span)||span<100)throw Error('Invalid climate coordinate');
 const i=Math.floor(z/span),t=(z-i*span)/span;
 const target=k=>k===0?0:Math.abs(k)===1?.42:Math.abs(k)===2?1:Math.abs(k)===3?.82:hash(seed,k,3);
 const dryness=target(i)+(target(i+1)-target(i))*ease(t);
 return {dryness,biome:dryness<.30?'woodland':dryness<.68?'dry scrub':'desert'};
}
