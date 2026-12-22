/* Anatomical hands. Every knuckle turns on its own hinge: the axis square to the finger and to the palm, read from the rest skeleton of this body. (Turning all of them about one world axis,
   as before, fanned the fingers instead of closing them.) Values are degrees per knuckle: [base, middle, end]. */
import {qAxis,qMul,eulerFromQ} from './joints.js';
const D=Math.PI/180;
/* t: thumb [base, middle, end] curl, o: thumb opposition (swing across the palm), s: spread (1 = rest fan) */
export const HAND_SHAPES={
  relaxed:{f:[[14,24,12],[20,30,16],[25,34,18],[29,36,20]],t:[8,12,14],o:14,s:.35},
  soft:{f:[[6,12,6],[10,16,8],[14,20,10],[18,24,12]],t:[4,8,8],o:8,s:.45},
  flat:{f:[[2,3,2],[2,3,2],[2,3,2],[3,4,2]],t:[4,6,4],o:12,s:.12},
  open:{f:[[-4,4,2],[-3,4,2],[-2,5,3],[-1,7,4]],t:[-6,2,0],o:-6,s:1.25},
  fist:{f:[[78,98,58],[82,100,60],[84,100,60],[86,98,58]],t:[22,38,44],o:44,s:0},
  grip:{f:[[42,58,30],[48,62,34],[52,64,36],[54,62,36]],t:[14,24,24],o:32,s:.15},
  point:{f:[[2,4,2],[72,96,56],[80,98,58],[84,96,56]],t:[22,36,36],o:42,s:0},
  peace:{f:[[0,3,2],[0,3,2],[78,98,58],[82,96,56]],t:[24,40,40],o:50,s:.9},
  grace:{f:[[4,8,4],[16,20,10],[14,18,10],[2,8,6]],t:[6,10,6],o:20,s:.6}
};
/* legacy {curl, thumb}: 1.32 was the relaxed hand */
export const handShape=h=>{if(!h)return HAND_SHAPES.relaxed;if(typeof h==='string')return HAND_SHAPES[h]||HAND_SHAPES.relaxed;if(h.f)return h;const k=(h.curl??1.32)/1.32,r=HAND_SHAPES.relaxed;return {f:r.f.map(a=>a.map(v=>v*k)),t:r.t.map(v=>v*(h.thumb??1)),o:r.o*k,s:r.s};};
const sub=(a,b)=>[a.x-b.x,a.y-b.y,a.z-b.z],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);};
/* rest: name -> rest position of a bone head. set: H.setBoneEuler */
export function applyHand(rest,set,side,h,add=0){
  const s=handShape(h),R=(f,j)=>rest(`finger${f}-${j}.${side}`),k2=R(2,1),k5=R(5,1),k3=R(3,1);if(!k2||!k5)return;
  const along=norm(sub(R(3,2),k3)),across=norm(sub(k5,k2));let palm=norm(cross(along,across));if(dot(palm,sub(R(1,3),k3))<0)palm=palm.map(v=>-v); /* the thumb lies on the palm side */
  for(let f=2;f<=5;f++){const c=s.f[f-2];for(let j=1;j<=3;j++){const d=norm(j<3?sub(R(f,j+1),R(f,j)):sub(R(f,3),R(f,2)));let q=qAxis(cross(d,palm),(c[j-1]+add*(j===1?.6:1))*D);
      if(j===1){const n=palm,p=d.map((v,i)=>v-n[i]*dot(d,n)),a=along.map((v,i)=>v-n[i]*dot(along,n)),x=cross(a,p),an=Math.atan2(dot(x,n),dot(a,p));q=qMul(q,qAxis(n,-an*(1-s.s)));}
      const e=eulerFromQ(q);set(`finger${f}-${j}.${side}`,e[0],e[1],e[2]);}}
  for(let j=1;j<=3;j++){const d=norm(j<3?sub(R(1,j+1),R(1,j)):sub(R(1,3),R(1,2))),into=norm(palm.map((v,i)=>v*.35+across[i]*.95));let q=qAxis(cross(d,into),(s.t[j-1]+add*.4)*D);if(j===1)q=qMul(q,qAxis(along,(dot(cross(along,d),palm)>0?1:-1)*s.o*D));const e=eulerFromQ(q);set(`finger1-${j}.${side}`,e[0],e[1],e[2]);}
}
