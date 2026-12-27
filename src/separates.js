/* Separates: the old one-piece outfits were several garments modelled in one file (jacket, shirt, tie, trousers, buttons). Each is its own closed shell, so a top and a bottom can be worn
   on their own without cutting any cloth. Nothing is stored twice: a separate is a name for "these shells of that file", taken apart when it loads. Pure data work, no three.js. */
const T='top',B='bottom';
/* [id, slot, source file, name, tags, group]. `cut_jacket_` keeps its layers exactly as modelled (see layered in human.js). */
export const SEPARATES=[
  ['cut_jacket_navy',T,'toigo_male_suit_3','Navy suit jacket, shirt and tie','suit formal smart blazer'],
  ['cut_jacket_pinstripe',T,'toigo_male_double-breasted_suit','Double-breasted pinstripe jacket','suit formal smart blazer'],
  ['cut_jacket_charcoal',T,'toigo_male_suit_tie_and_jacket','Charcoal jacket, shirt and tie','suit formal smart blazer'],
  ['cut_jacket_dinner',T,'toigo_suit_with_dinner_jacket','White dinner jacket and bow tie','suit formal evening tuxedo'],
  ['cut_jacket_bowtie',T,'toigo_suit_with_jacket_and_bowtie','Grey tweed jacket and bow tie','suit formal evening tuxedo'],
  ['cut_jacket_black',T,'male_elegantsuit01','Black suit jacket, shirt and tie','suit formal smart blazer'],
  ['cut_jacket_open',T,'mindfront_m_suit_01','Midnight jacket, open collar','suit smart blazer'],
  ['cut_jacket_plum',T,'toigo_female_double-breasted_suit','Double-breasted plum jacket (f)','suit formal smart blazer'],
  ['cut_jacket_office',T,'toigo_female_suit','Charcoal fitted jacket (f)','suit formal smart blazer'],
  ['cut_jacket_field',T,'male_casualsuit05','Field jacket over striped shirt','utility army cargo'],
  /* plain: the picture had a logo printed on it, so these take a clean cloth and whatever colour is picked */
  ['cut_tee_crew',T,'male_casualsuit06','Crew-neck tee','t-shirt basic plain',1],
  ['cut_tee_fitted',T,'female_casualsuit01','Fitted tee (f)','t-shirt basic plain',1],
  ['cut_tee_long',T,'male_casualsuit02','Long-sleeve tee','t-shirt basic plain',1],
  ['cut_shirt_stripe',T,'male_casualsuit03','Striped shirt','button shirt'],
  ['cut_blouse_stripe',T,'female_elegantsuit01','Striped blouse (f)','button shirt blouse'],
  ['cut_jeans_faded',B,'male_casualsuit03','Faded jeans','denim jeans'],
  ['cut_jeans_slim',B,'female_casualsuit01','Faded slim jeans (f)','denim jeans'],
  ['cut_trousers_navy',B,'toigo_male_suit_3','Navy suit trousers','suit formal smart'],
  ['cut_trousers_pinstripe',B,'toigo_male_double-breasted_suit','Pinstripe trousers','suit formal smart'],
  ['cut_trousers_charcoal',B,'toigo_male_suit_tie_and_jacket','Charcoal trousers','suit formal smart'],
  ['cut_trousers_dinner',B,'toigo_suit_with_dinner_jacket','Dinner trousers','suit formal evening'],
  ['cut_trousers_tweed',B,'toigo_suit_with_jacket_and_bowtie','Grey tweed trousers','suit formal'],
  ['cut_trousers_black',B,'male_elegantsuit01','Black suit trousers','suit formal smart'],
  ['cut_trousers_midnight',B,'mindfront_m_suit_01','Midnight trousers','suit formal smart'],
  ['cut_trousers_plum',B,'toigo_female_double-breasted_suit','Plum trousers (f)','suit formal smart'],
  ['cut_skirt_office',B,'toigo_female_suit','Charcoal pencil skirt (f)','suit formal skirt'],
  ['cut_skirt_olive',B,'female_elegantsuit01','Olive pencil skirt (f)','skirt'],
].map(([id,slot,from,name,tags,plain])=>({id,slot,from,name,plain:!!plain,tags:tags.split(' '),kind:'clothes'}));
const BY=new Map(SEPARATES.map(x=>[x.id,x]));
export const separate=id=>BY.get(id)||null;
/* adds them to a loaded library, with the author and licence of the file they come from */
export function addSeparates(lib){if(lib.clothes.some(x=>x.id===SEPARATES[0].id))return lib;for(const s of SEPARATES){const src=lib.clothes.find(x=>x.id===s.from);if(src)lib.clothes.push({...src,...s,tags:s.tags});}return lib;}
/* a person saved in a one-piece that now comes apart: which two pieces it was */
export const apart=style=>{const t=SEPARATES.find(x=>x.from===style&&x.slot===T),b=SEPARATES.find(x=>x.from===style&&x.slot===B);return t&&b?{top:t.id,bottom:b.id}:null;};

/* pm, A: a loaded garment file; base: the rest body (xyz per vertex). Returns the same two for the shells on one side of the waist. */
export function takeApart(s,pm,A,base){
  const nv=pm.nv,p=new Int32Array(nv);for(let i=0;i<nv;i++)p[i]=i;const f=x=>{while(p[x]!==x){p[x]=p[p[x]];x=p[x];}return x;};
  for(let t=0;t<pm.tris;t+=3){const a=f(A.pv[A.idx[t]]);p[f(A.pv[A.idx[t+1]])]=a;p[f(A.pv[A.idx[t+2]])]=a;}
  const lo=new Map(),hi=new Map(),Y=new Float32Array(nv);
  for(let i=0;i<nv;i++){const w=i*3,X=k=>A.w[w]*base[A.ia[i]*3+k]+A.w[w+1]*base[A.ib[i]*3+k]+A.w[w+2]*base[A.ic[i]*3+k],y=Y[i]=X(1),r=f(i);lo.set(r,Math.min(lo.get(r)??1e9,y));hi.set(r,Math.max(hi.get(r)??-1e9,y));}
  /* whatever reaches the knees hangs from the waist */
  const legs=r=>lo.get(r)<-2.5,low=s.slot===B,keep=new Int32Array(nv).fill(-1),ks=[];
  let waist=-9;for(const r of lo.keys())if(lo.get(r)<-2.5)waist=Math.max(waist,hi.get(r));
  for(let i=0;i<nv;i++)if(legs(f(i))===low){keep[i]=ks.length;ks.push(i);}
  const n2=ks.length,ren=new Int32Array(pm.n).fill(-1),rs=[];for(let i=0;i<pm.n;i++)if(keep[A.pv[i]]>=0){ren[i]=rs.length;rs.push(i);}
  const ix=[];for(let t=0;t<pm.tris;t+=3)if(ren[A.idx[t]]>=0)ix.push(ren[A.idx[t]],ren[A.idx[t+1]],ren[A.idx[t+2]]);
  const by=(src,w,C)=>{const o=new C(n2*w);for(let i=0;i<n2;i++)for(let k=0;k<w;k++)o[i*w+k]=src[ks[i]*w+k];return o;},uv=new Float32Array(rs.length*2);rs.forEach((r,i)=>{uv[i*2]=A.uv[r*2];uv[i*2+1]=A.uv[r*2+1];});
  /* the file also lists the skin it covers: each piece keeps its own side of the waistband */
  const del=[],cutY=waist-.25;for(const [a,b] of pm.del)for(let v=a;v<=b;v++){const y=base[v*3+1];if(low?y<cutY:y>cutY+(s.id.includes('jacket')?-.6:.25))del.push([v,v]);}
  return {pm:{...pm,name:s.id,tex:s.plain?null:pm.tex,nv:n2,n:rs.length,tris:ix.length,del},A:{ia:by(A.ia,1,Uint16Array),ib:by(A.ib,1,Uint16Array),ic:by(A.ic,1,Uint16Array),w:by(A.w,3,Float32Array),off:by(A.off,3,Float32Array),pv:Uint16Array.from(rs,r=>keep[A.pv[r]]),uv,idx:rs.length>65535?Uint32Array.from(ix):Uint16Array.from(ix)}};
}
/* pieces that do not hold up next to the rest: they still load for anyone saved in them, but nobody is offered them */
export const RETIRED=new Set(['elvs_crude_t-shirt_male','joepal_crude_t-shirt_female','elvs_male_shirt_tie_tucked1','drednicolson_short-tail_camo_tee','elvs_disco_top_1_butterfly','elvs_male_athletic_tank1','elvs_male_logo_tshirt1','elvs_male_muscle_shirt1','elvs_male_tankshirt1','toigo_bodice-style_top']);
