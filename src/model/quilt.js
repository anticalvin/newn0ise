// Decorative quilted padding: bounded visual membrane relaxation in each sewn
// patch. Explicit seam lattice and closed positive-thickness geometry; not a
// material-strength, sewing-process, pressure or garment-conformance simulation.
import {LibError,rng} from './lib.js';
const fail=(msg,hint='')=>{throw new LibError('quilt_panel(): '+msg,hint);};
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const frac=x=>x-Math.floor(x),dist=x=>Math.min(frac(x),1-frac(x)),TAU=Math.PI*2,noop=()=>{};

export function quiltPanel(w,d,h,{cols=4,rows=4,res=24,pattern='diamond',base=h*.18,channel=Math.max(.14,2/res),rounding=.14,fullness=1,gather=.095,seed=0,passes=360,maxTris=400000,check=noop}={}){
 if(![w,d,h,base,channel,rounding,fullness,gather].every(Number.isFinite)||Math.min(w,d)<1e-5||Math.max(w,d)>1e8||h<=0||base<h*.01||base>=h*.9)
   fail('positive bounded w,d,h and base 1% to less than 90% of h required.');
 if(![cols,rows,res,passes].every(Number.isInteger)||cols<1||rows<1||cols>24||rows>24||res<12||res>48||res%2||passes<32||passes>1000)
   fail('cols and rows 1..24, even res 12..48 samples per nominal cell, and passes 32..1000.');
 if(!['square','diamond'].includes(pattern))fail('pattern must be "square" or "diamond".');
 if(channel<2/res||channel>.44||rounding<0||rounding>.4||fullness<.75||fullness>1.6||gather<0||gather>.2||!Number.isSafeInteger(seed)||Math.abs(seed)>2147483647)
   fail('channel must span at least two logical samples and at most 0.44; rounding 0..0.4, fullness .75..1.6, gather 0..0.2 and a signed 32-bit seed.','Increase res to use a narrower channel.');
 const nx=cols*res,nz=rows*res,nxv=nx+1,n=nxv*(nz+1),triangles=4*nx*nz+4*(nx+nz);
 if(n>18000||triangles>maxTris)fail('requested grid exceeds node or triangle budget.','Use fewer cells or lower subdivision, not fewer checks.');
 const cw=w/cols,cd=d/rows,aspect=Math.max(cw/cd,cd/cw);
 if(aspect>6||h-base>Math.min(cw,cd)*.65)fail('padded cells are too elongated or tall for this bounded visual bake.','Increase cell size or lower relief; subdivide a long strip along its length.');
 const pinned=new Uint8Array(n),field=new Float64Array(n),local=new Float64Array(n*3),cellU=new Int16Array(n),cellV=new Int16Array(n),diamond=pattern==='diamond';
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const k=j*nxv+i, u=(diamond?i+j:i)/res,v=(diamond?i-j:j)/res;
   const gap=Math.min(dist(u),dist(v),i/res,j/res,(nx-i)/res,(nz-j)/res);
   pinned[k]=Number(gap<=channel*.5+1e-12);
   local[k*3]=frac(u);local[k*3+1]=frac(v);local[k*3+2]=gap;
   cellU[k]=Math.floor(u);cellV[k]=Math.floor(v);
 }
 // The two line families are exact fixed values on this discretization. They
 // break the panel into individually clamped visual patch membranes, including
 // partial diamonds at the border. We solve the bounded scalar relief field.
 const dx=w/nx,dz=d/nz,m=Math.min(dx,dz),wx=(m/dx)**2,wz=(m/dz)**2,sum=2*(wx+wz),source=1/(res*res),omega=Math.min(1.9,2/(1+Math.sin(Math.PI/res)));
 const residual=()=>{let r=0;for(let j=1;j<nz;j++)for(let i=1;i<nx;i++){const k=j*nxv+i;if(pinned[k])continue;
   const rhs=wx*(field[k-1]+field[k+1])+wz*(field[k-nxv]+field[k+nxv])+source;
   r=Math.max(r,Math.abs(rhs-sum*field[k])/source);
 }return r;};
 for(let pass=0;pass<passes;pass++){
   if(pass%8===0)check();
   for(let c=0;c<2;c++)for(let j=1;j<nz;j++)for(let i=1+((1+j+c)&1);i<nx;i+=2){
     const k=j*nxv+i;if(pinned[k])continue;
     const rhs=wx*(field[k-1]+field[k+1])+wz*(field[k-nxv]+field[k+nxv])+source;
     field[k]+=omega*(rhs/sum-field[k]);
   }
   if(pass%16===15&&residual()<1e-5)break;
 }
 if(residual()>.025||!field.every(Number.isFinite))fail('visual patch relaxation did not converge within the pass budget.','Raise passes or reduce sampling/cell aspect ratio.');
 const peak=field.reduce((a,b)=>Math.max(a,b),0);if(!(peak>0))fail('channels leave no raised cell interior.');
 const params=new Map(), relief=new Float64Array(n);
 function cell(a,b){const k=a*128+b;if(!params.has(k)){const r=rng((seed^Math.imul(a,0x456ec7d5)^Math.imul(b,0x3e801fa9))|0);params.set(k,[2*r()-1,r()*TAU,r()*TAU,2*r()-1]);}return params.get(k);}
 let maxRelief=0;
 for(let k=0;k<n;k++){
   if(k%1024===0)check();if(pinned[k])continue;
   const u=local[k*3],v=local[k*3+1],gap=local[k*3+2],f=Math.pow(clamp(field[k]/peak),fullness);
   // Soften the groove shoulders. Per-cell organic gathers have a continuous
   // zero envelope at seams and fade out toward the pad's centre.
   const envelope=smooth((gap-channel*.5)/.13)*(1-smooth((gap-.22)/.24));
   const [amp,p,q,tilt]=cell(cellU[k],cellV[k]);
   const wave=.66*Math.sin(TAU*(2.0*u+1.25*v)+p)+.34*Math.sin(TAU*(u-2.0*v)+q);
   const fold=gather*Math.min(f*.7,envelope*.6)*wave;
   const bulge=f*(1+gather*(.45*amp+.28*tilt*(u-v)))*smooth((gap-channel*.5)/(2.5/res));
   const value=Math.max(0,bulge+fold);relief[k]=value;maxRelief=Math.max(maxRelief,value);
 }
 if(!Number.isFinite(maxRelief)||!(maxRelief>0))fail('no valid raised padding interior.');
 const pos=new Float64Array(n*6),idx=[];
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const k=j*nxv+i,u=2*i/nx-1,v=2*j/nz-1,x=w*.5*u*Math.sqrt(1-rounding*v*v),z=d*.5*v*Math.sqrt(1-rounding*u*u),y=-h*.5+base+(h-base)*relief[k]/maxRelief;
   if(!Number.isFinite(x+y+z)||y<=-h*.5)fail('invalid local padding thickness.');
   pos.set([x,y,z],k*3);pos.set([x,-h*.5,z],(k+n)*3);
 }
 function top(a,b,c){
   const x=pos[b*3]-pos[a*3],z=pos[b*3+2]-pos[a*3+2],xx=pos[c*3]-pos[a*3],zz=pos[c*3+2]-pos[a*3+2];
   if(!(z*xx-x*zz>0))fail('projected padding tessellation collapsed.');
   idx.push(a,b,c,n+a,n+c,n+b);
 }
 for(let j=0;j<nz;j++){
   check();for(let i=0;i<nx;i++){
     const a=j*nxv+i,b=a+1,c=a+nxv,e=c+1;
     // Keep each diagonal seam as actual triangle edges, not zig-zag chords.
     const alongAE=diamond&&(i-j)%res===0,alongBC=diamond&&(i+j+1)%res===0;
     if(alongAE||(!alongBC&&(i+j)%2===0)){top(a,c,e);top(a,e,b);}else{top(a,c,b);top(b,c,e);}
   }
 }
 const side=(a,b)=>idx.push(b,a,n+a,b,n+a,n+b);
 for(let i=nx;i>0;i--)side(i,i-1);
 for(let j=0;j<nz;j++)side(j*nxv,(j+1)*nxv);
 for(let i=0;i<nx;i++)side(nz*nxv+i,nz*nxv+i+1);
 for(let j=nz;j>0;j--)side(j*nxv+nx,(j-1)*nxv+nx);
 if(idx.length!==triangles*3)fail('unexpected closed padding topology.');
 return {pos,idx:Uint32Array.from(idx),mat:new Uint16Array(triangles)};
}
