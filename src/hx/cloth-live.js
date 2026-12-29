/* Live cloth: every fitted garment on the character is a simulated sheet, every frame, over the real skinned body.

   build   the garment's display mesh is welded into particles (large meshes are clustered to a budget), and the drawn surface is one Loop subdivision of it, so silhouettes stop being
           faceted. Rest lengths come from the garment let out by its ease and pulled taut over hollows, so a shirt hangs from the chest instead of being painted on it.
   solve   position-based dynamics in WORLD space at a fixed 120 Hz: inertia, gravity, wind drag, stretch, bend, friction. Collision is against the live body: each particle carries the body
           plane it was fitted over (moved by the same skin matrix), plus limb and torso capsules for everything the particle was not fitted over (an arm brushing the shirt, a knee in a skirt).
           Layers know each other: a jacket's floor is the shirt under it. Collars and waistbands hold the garment up; how far cloth may travel grows with its distance from them.
   draw    the sheet is written straight in world space after the pose of the frame is final, so it never lags the body and never passes through a collapsing skin matrix.

   Limits: no cloth-on-itself collision, and folds finer than the mesh come from the fabric's normal map. The fitted mesh stays in the scene (hidden from the camera) for export and saving. */
import {buildCollider} from '../cloth.js';

export const CLOTH_DEFAULT={on:true,ease:1,weight:1,stiffness:.35,wind:0,flow:1};
/* density (gravity feel), bend and damping per fabric family. Tuned by eye, not measured. */
const FEEL={silk:{bend:.02,damp:.992,ease:1.25},satin:{bend:.03,damp:.991,ease:1.15},jersey:{bend:.05,damp:.985,ease:1},cotton:{bend:.08,damp:.984,ease:1},linen:{bend:.12,damp:.984,ease:1.1},
  knit:{bend:.14,damp:.975,ease:1.05},wool:{bend:.2,damp:.975,ease:1},fleece:{bend:.2,damp:.972,ease:1.1},denim:{bend:.42,damp:.97,ease:.8},canvas:{bend:.45,damp:.97,ease:.9},cord:{bend:.35,damp:.97,ease:.9},
  tweed:{bend:.4,damp:.97,ease:.9},leather:{bend:.5,damp:.965,ease:.8},patent:{bend:.5,damp:.965,ease:.7},suede:{bend:.4,damp:.968,ease:.8},nylon:{bend:.15,damp:.985,ease:1.1},rib:{bend:.1,damp:.978,ease:.8},mesh:{bend:.05,damp:.986,ease:1}};
const guess=n=>/jean|denim/.test(n)?'denim':/sweater|knit|lusekofta|cardigan/.test(n)?'knit':/wool|suit|jacket|blazer|coat/.test(n)?'wool':/skirt|dress|robe|disco/.test(n)?'silk':/hood|sweat/.test(n)?'fleece':/trouser|pants|shorts/.test(n)?'cotton':'jersey';
const TIGHT=/skinsuit|bodysuit|swim|bikini|legging|tights|stocking|bra(_|$)|underwear|panties|briefs|cyborg|armor|corset|sport_bra/;
const SKIRT=/skirt|dress|robe|gown|qip|kimono|winter_coat/;
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const STEP=1/120;

/* small binary heap for the geodesic distance from the parts that hold the garment up */
function geodesic(n,adjO,adj,len,seeds){
  const d=new Float32Array(n).fill(1e9),h=[],push=(i,v)=>{let k=h.length;h.push([i,v]);while(k){const p=(k-1)>>1;if(h[p][1]<=v)break;h[k]=h[p];k=p;}h[k]=[i,v];};
  const pop=()=>{const t=h[0],l=h.pop();if(h.length){let k=0;for(;;){let c=2*k+1;if(c>=h.length)break;if(c+1<h.length&&h[c+1][1]<h[c][1])c++;if(h[c][1]>=l[1])break;h[k]=h[c];k=c;}h[k]=l;}return t;};
  for(const s of seeds){d[s]=0;push(s,0);}
  while(h.length){const [i,v]=pop();if(v>d[i])continue;for(let k=adjO[i];k<adjO[i+1];k++){const j=adj[k],w=v+len[k];if(w<d[j]){d[j]=w;push(j,w);}}}
  return d;
}

/* Loop subdivision masks for one triangle mesh whose vertex i belongs to point w[i]: a sparse stencil per point, then one per edge */
function loopMasks(index,w,n,P,hard){
  const eid=new Map(),opp=[],ends=[],ek=(a,b)=>a<b?a*n+b:b*n+a;
  for(let t=0;t<index.length;t+=3){const v=[w[index[t]],w[index[t+1]],w[index[t+2]]];if(v[0]===v[1]||v[1]===v[2]||v[0]===v[2])continue;
    for(let e=0;e<3;e++){const a=v[e],b=v[(e+1)%3],k=ek(a,b);let i=eid.get(k);if(i===undefined){i=ends.length;eid.set(k,i);ends.push([a,b]);opp.push([]);}opp[i].push(v[(e+2)%3]);}}
  const nb=Array.from({length:n},()=>[]),bd=Array.from({length:n},()=>[]),st=new Array(n+ends.length);
  ends.forEach(([a,b],i)=>{nb[a].push(b);nb[b].push(a);if(opp[i].length===1){bd[a].push(b);bd[b].push(a);}});
  for(let i=0;i<n;i++){const m=nb[i].length;
    if(!m||hard&&hard[i]){st[i]=[i,1];continue;}
    if(bd[i].length===2&&P){ /* a corner of a panel (pocket, collar, flap) is cut, not worn round: rounding it would pull a patch off the hole it covers */
      const a=bd[i][0]*3,b=bd[i][1]*3,o=i*3,ux=P[a]-P[o],uy=P[a+1]-P[o+1],uz=P[a+2]-P[o+2],vx=P[b]-P[o],vy=P[b+1]-P[o+1],vz=P[b+2]-P[o+2];if((ux*vx+uy*vy+uz*vz)/((Math.hypot(ux,uy,uz)*Math.hypot(vx,vy,vz))||1)>-.8){st[i]=[i,1];continue;}}
    if(bd[i].length===2){st[i]=[i,.75,bd[i][0],.125,bd[i][1],.125];continue;}
    if(bd[i].length||m<3){st[i]=[i,1];continue;}
    const c=3/8+Math.cos(2*Math.PI/m)/4,be=(5/8-c*c)/m,s=[i,1-m*be];for(const j of nb[i])s.push(j,be);st[i]=s;}
  ends.forEach(([a,b],i)=>{st[n+i]=opp[i].length===2&&!(hard&&hard[a])?[a,3/8,b,3/8,opp[i][0],1/8,opp[i][1],1/8]:[a,.5,b,.5];});
  return {st,val:nb.map((l,i)=>bd[i].length?0:l.length),edge:(a,b)=>eid.get(ek(a,b)),count:n+ends.length};
}
/* the drawn mesh: one subdivision. Positions follow the welded surface; UVs are smoothed with the same masks inside their own seams, so knit ribs and prints stay straight */
function subdivide(index,uv,weldOf,nw,WP,hard){
  const nd=weldOf.length,A=loopMasks(index,weldOf,nw,WP,hard),T=loopMasks(index,Array.from({length:nd},(_,i)=>i),nd,null,Uint8Array.from(weldOf,w=>hard[w])),wf=Array.from(weldOf),par=[],mid=new Map(),out=[],US=[];
  const uvAt=s=>{let u=0,v=0;for(let k=0;k<s.length;k+=2){u+=uv[s[k]*2]*s[k+1];v+=uv[s[k]*2+1]*s[k+1];}US.push(u,v);};
  for(let i=0;i<nd;i++)uvAt(T.val[i]===A.val[weldOf[i]]?T.st[i]:[i,1]); /* where the pattern is cut but the cloth is not (a seam), the print stays put: smoothing the two by different rules swirls it */
  const M=(a,b)=>{const k=a<b?a*nd+b:b*nd+a;let r=mid.get(k);if(r===undefined){r=wf.length;mid.set(k,r);const e=A.edge(weldOf[a],weldOf[b]),q=T.edge(a,b);wf.push(e===undefined?weldOf[a]:nw+e);uvAt(q===undefined?[a,.5,b,.5]:T.st[nd+q]);par.push(a,b);}return r;};
  for(let t=0;t<index.length;t+=3){const a=index[t],b=index[t+1],c=index[t+2],x=M(a,b),y=M(b,c),z=M(c,a);out.push(a,x,z,x,b,y,z,y,c,x,y,z);}
  return {stencil:A.st,weld:Uint32Array.from(wf),uv:Float32Array.from(US),parents:par,index:Uint32Array.from(out),nd,np:A.count};
}

function makeGarment(THREE,H,mesh,slot,o){
  const g=mesh.geometry,P=g.attributes.position.array,SI=g.attributes.skinIndex.array,SW=g.attributes.skinWeight.array,UV=g.attributes.uv.array,I=g.index.array,nd=P.length/3,name=mesh.name||'';
  const fab=(H.S.mat&&H.S.mat[slot]&&H.S.mat[slot].fabric)||guess(name),feel=FEEL[fab]||FEEL.cotton,tight=TIGHT.test(name),tailored=/(^|_)suit(_|$)|tuxedo|blazer|^cut_(jacket|trousers)/.test(name)&&!tight,skirt=SKIRT.test(name);
  /* weld */
  const key=new Map(),weld=new Uint32Array(nd),rep=[];
  for(let i=0;i<nd;i++){const k=Math.round(P[i*3]*2e4)+','+Math.round(P[i*3+1]*2e4)+','+Math.round(P[i*3+2]*2e4);let w=key.get(k);if(w===undefined){w=rep.length;key.set(k,w);rep.push(i);}weld[i]=w;}
  const nw=rep.length,WP=new Float32Array(nw*3);for(let w=0;w<nw;w++)for(let c=0;c<3;c++)WP[w*3+c]=P[rep[w]*3+c];
  const wtri=[];for(let t=0;t<I.length;t+=3){const a=weld[I[t]],b=weld[I[t+1]],c=weld[I[t+2]];if(a!==b&&b!==c&&a!==c)wtri.push(a,b,c);}
  /* connected pieces: buttons, ties and buckles ride on the cloth around them instead of being sheets themselves */
  const root=Int32Array.from({length:nw},(_,i)=>i),find=i=>{while(root[i]!==i){root[i]=root[root[i]];i=root[i];}return i;};
  for(let t=0;t<wtri.length;t+=3){const a=find(wtri[t]);root[find(wtri[t+1])]=a;root[find(wtri[t+2])]=a;}
  const comp=new Map();for(let i=0;i<nw;i++){const r=find(i);let c=comp.get(r);if(!c)comp.set(r,c={v:[],lo:1e9,hi:-1e9,x0:1e9,x1:-1e9});c.v.push(i);c.lo=Math.min(c.lo,WP[i*3+1]);c.hi=Math.max(c.hi,WP[i*3+1]);c.x0=Math.min(c.x0,WP[i*3]);c.x1=Math.max(c.x1,WP[i*3]);}
  const small=new Uint8Array(nw),dep=c=>{let a=1e9,b=-1e9;for(const v of c.v){a=Math.min(a,WP[v*3+2]);b=Math.max(b,WP[v*3+2]);}return b-a;};let big=0;for(const c of comp.values())big=Math.max(big,c.v.length);
  /* an open sheet the size of a hand is a patch pocket: cloth to be sewn on. Closed little solids (buttons, buckles, bows) stay rigid */
  const rim=new Map();{const m=new Map();for(let t=0;t<wtri.length;t+=3)for(let e=0;e<3;e++){const a=wtri[t+e],b=wtri[t+(e+1)%3],k=a<b?a*nw+b:b*nw+a;m.set(k,(m.get(k)||0)+1);}for(const [k,v] of m)if(v===1){const r=find(k%nw);rim.set(r,(rim.get(r)||0)+1);}}
  /* a pocket lies flat on what it is sewn to; a bow or a brooch stands out from it */
  const flat=c=>{const q=new Float32Array(6),l=[];for(const v of c.v){const d=o.body.query(WP[v*3],WP[v*3+1],WP[v*3+2],q);if(d!==Infinity)l.push(d);}if(l.length<4)return true;l.sort((a,b)=>a-b);return l[Math.floor(l.length*.95)]-l[Math.floor(l.length*.05)]<.013;};
  const patch=c=>c.v.length>=12&&(rim.get(find(c.v[0]))||0)>=8&&Math.min(c.hi-c.lo,c.x1-c.x0)>.045&&flat(c);
  for(const c of comp.values())if(!patch(c))if(c.v.length<Math.min(120,big*.5)&&Math.max(c.hi-c.lo,c.x1-c.x0)<.16||c.v.length<big*.5&&Math.max(c.hi-c.lo,c.x1-c.x0,dep(c))<.034)for(const v of c.v)small[v]=1;
  /* overlays (lapels, pockets, belts, appliques) that lie on a bigger piece all over ride on it point by point; panels that only meet it along a seam are stitched to it below */
  /* ride: 1 lies on the sheet, 2 lies under it (a shirt front behind lapels) */
  const ride=new Uint8Array(nw),qq=new Float32Array(6),near=new Int32Array(nw).fill(-1);{const cs=.016,g=new Map(),K=(a,b,c)=>((a+512)*1024+(b+512))*1024+c+512;for(let i=0;i<nw;i++){if(small[i])continue;const k=K(Math.floor(WP[i*3]/cs),Math.floor(WP[i*3+1]/cs),Math.floor(WP[i*3+2]/cs));(g.get(k)||g.set(k,[]).get(k)).push(i);}
    if(comp.size>1&&comp.size<400)for(const [r,c] of comp){if(small[c.v[0]])continue;let hit=0;for(const i of c.v){const x=WP[i*3],y=WP[i*3+1],z=WP[i*3+2],a=Math.floor(x/cs),b=Math.floor(y/cs),d=Math.floor(z/cs);let best=cs*cs,j=-1;for(let q=-1;q<=1;q++)for(let e=-1;e<=1;e++)for(let f=-1;f<=1;f++){const l=g.get(K(a+q,b+e,d+f));if(l)for(const v of l){const rv=find(v);if(rv===r)continue;const D=(WP[v*3]-x)**2+(WP[v*3+1]-y)**2+(WP[v*3+2]-z)**2;if(D<best){best=D;j=v;}}}near[i]=j;if(j>=0&&comp.get(find(j)).v.length>c.v.length*1.6)hit++;}
      if(hit>c.v.length*.8&&c.v.length<nw*.25){let s=0,m=0;for(const i of c.v){const j=near[i];if(j<0)continue;const a=o.body.query(WP[i*3],WP[i*3+1],WP[i*3+2],qq),b=o.body.query(WP[j*3],WP[j*3+1],WP[j*3+2],qq);if(a!==Infinity&&b!==Infinity){s+=a-b;m++;}}const u=m&&s/m<-.0005?2:1;for(const i of c.v)ride[i]=u;}}
    /* nothing may ride on a rider */
    for(let i=0;i<nw;i++)if(near[i]>=0&&ride[near[i]])near[i]=-1;
    for(const i of ride.keys())if(ride[i])small[i]=1;}
  /* the same for cloth folded over itself (lapels, turned cuffs, pocket flaps): the upper layer is stitched to the sheet it is folded onto, and drawn a little proud of it. It stays ordinary cloth */
  const fold=new Uint8Array(nw);if(!skirt){const cs=.014,G=new Map(),K=(a,b,c)=>((a+512)*1024+(b+512))*1024+c+512,F=v=>Math.floor(v/cs),NW=new Float32Array(nw*3),nb=Array.from({length:nw},()=>[]);
    for(let t=0;t<wtri.length;t+=3){const [A,b,c]=[wtri[t],wtri[t+1],wtri[t+2]],a=A*3,q=b*3,r=c*3,ux=WP[q]-WP[a],uy=WP[q+1]-WP[a+1],uz=WP[q+2]-WP[a+2],vx=WP[r]-WP[a],vy=WP[r+1]-WP[a+1],vz=WP[r+2]-WP[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const o of [a,q,r]){NW[o]+=x;NW[o+1]+=y;NW[o+2]+=z;}nb[A].push(b,c);nb[b].push(A,c);nb[c].push(A,b);}
    for(let i=0;i<nw;i++){const l=Math.hypot(NW[i*3],NW[i*3+1],NW[i*3+2])||1;for(let c=0;c<3;c++)NW[i*3+c]/=l;if(small[i])continue;const k=K(F(WP[i*3]),F(WP[i*3+1]),F(WP[i*3+2]));(G.get(k)||G.set(k,[]).get(k)).push(i);}
    const cand=new Uint8Array(nw),host=new Int32Array(nw).fill(-1),mark=new Int32Array(nw).fill(-1);
    for(let i=0;i<nw;i++){if(small[i])continue;const x=WP[i*3],y=WP[i*3+1],z=WP[i*3+2],l=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const q=G.get(K(F(x)+a,F(y)+b,F(z)+c));if(q)for(const j of q){if(j===i)continue;const dx=x-WP[j*3],dy=y-WP[j*3+1],dz=z-WP[j*3+2],h=dx*NW[j*3]+dy*NW[j*3+1]+dz*NW[j*3+2];if(h<.0004||h>.012||NW[i*3]*NW[j*3]+NW[i*3+1]*NW[j*3+1]+NW[i*3+2]*NW[j*3+2]<.5)continue;if(dx*dx+dy*dy+dz*dz-h*h<1.44e-4)l.push(j);}}
      if(!l.length)continue;mark[i]=i;let fr=[i];for(let d=0;d<5;d++){const nx=[];for(const v of fr)for(const u of nb[v])if(mark[u]!==i){mark[u]=i;nx.push(u);}fr=nx;}let bj=-1,bd=1;for(const j of l)if(mark[j]!==i){const d=(x-WP[j*3])**2+(y-WP[j*3+1])**2+(z-WP[j*3+2])**2;if(d<bd){bd=d;bj=j;}}if(bj>=0){cand[i]=1;host[i]=bj;}}
    /* patches of a sensible size only, and never most of the garment (a lined garment is not a fold) */
    const seenF=new Uint8Array(nw),patches=[];for(let i=0;i<nw;i++)if(cand[i]&&!seenF[i]){const l=[i];seenF[i]=1;for(let k=0;k<l.length;k++)for(const u of nb[l[k]])if(cand[u]&&!seenF[u]){seenF[u]=1;l.push(u);}if(l.length>=14)patches.push(l);}
    if(patches.reduce((q,l)=>q+l.length,0)<nw*.3)for(const l of patches)for(const i of l){fold[i]=1;if(near[i]<0)near[i]=host[i];}}
  /* particles: the welded points themselves, or clusters of them when the mesh is heavier than the budget */
  let sid=new Int32Array(nw).fill(-1),n=0,cell=0,count=0;for(let i=0;i<nw;i++)if(!small[i])count++;
  if(!count)return null;
  if(count<=o.max){for(let i=0;i<nw;i++)if(!small[i])sid[i]=n++;}
  else{cell=.012;for(;;){const m=new Map();n=0;for(let i=0;i<nw;i++){if(small[i])continue;const k=find(i)+':'+Math.floor(WP[i*3]/cell)+','+Math.floor(WP[i*3+1]/cell)+','+Math.floor(WP[i*3+2]/cell);let s=m.get(k);if(s===undefined)m.set(k,s=n++);sid[i]=s;}if(n<=o.max)break;cell*=1.14;}}
  const B=new Float32Array(n*3),cnt=new Float32Array(n),si=new Uint16Array(n*4),sw=new Float32Array(n*4),acc=Array.from({length:n},()=>new Map());
  for(let i=0;i<nw;i++){const s=sid[i];if(s<0)continue;cnt[s]++;for(let c=0;c<3;c++)B[s*3+c]+=WP[i*3+c];const v=rep[i]*4;for(let k=0;k<4;k++)if(SW[v+k]>0)acc[s].set(SI[v+k],(acc[s].get(SI[v+k])||0)+SW[v+k]);}
  for(let s=0;s<n;s++){for(let c=0;c<3;c++)B[s*3+c]/=cnt[s];const top=[...acc[s]].sort((a,b)=>b[1]-a[1]).slice(0,4),t=top.reduce((q,e)=>q+e[1],0)||1;top.forEach(([b,w],k)=>{si[s*4+k]=b;sw[s*4+k]=w/t;});}
  const tri=[],seen=new Set();for(let t=0;t<wtri.length;t+=3){const a=sid[wtri[t]],b=sid[wtri[t+1]],c=sid[wtri[t+2]];if(a<0||a===b||b===c||a===c)continue;if(cell){const k=[a,b,c].sort((x,y)=>x-y).join();if(seen.has(k))continue;seen.add(k);}tri.push(a,b,c);}
  /* edges and bends */
  const em=new Map();for(let t=0;t<tri.length;t+=3)for(let e=0;e<3;e++){const a=tri[t+e],b=tri[t+(e+1)%3],c=tri[t+(e+2)%3],k=a<b?a*n+b:b*n+a;let r=em.get(k);if(!r)em.set(k,r=[a,b,c,-1,1]);else{r[3]=c;r[4]++;}}
  const sheet=Int32Array.from({length:nw},(_,i)=>find(i)),tied=[]; /* the panels as they were modelled, before they are sewn together */
  /* seams between panels */
  {const D2=(a,b)=>(B[a*3]-B[b*3])**2+(B[a*3+1]-B[b*3+1])**2+(B[a*3+2]-B[b*3+2])**2;for(let i=0;i<nw;i++){const a=sid[i],v=near[i];if(a<0||v<0)continue;const b=sid[v];if(b<0||a===b||D2(a,b)>4e-4)continue;const k=a<b?a*n+b:b*n+a;if(!em.has(k)){em.set(k,[a,b,-1,-1,3]);root[find(i)]=find(v);}}}
  /* panels sewn edge over surface, with no two points close together (a yoke over the seat of a pair of jeans): each loose border point is tied to the three corners of the triangle it lies on */
  if(comp.size>1&&comp.size<400){const cs=.06,g=new Map(),K=(a,b,c)=>((a+512)*1024+(b+512))*1024+c+512,F=v=>Math.floor(v/cs),pid=new Int32Array(n).fill(-1);for(let i=0;i<nw;i++)if(sid[i]>=0)pid[sid[i]]=find(i);
    for(let t=0;t<tri.length;t+=3){const a=tri[t]*3,b=tri[t+1]*3,c=tri[t+2]*3,lo=[0,1,2].map(q=>F(Math.min(B[a+q],B[b+q],B[c+q])-.018)),hi=[0,1,2].map(q=>F(Math.max(B[a+q],B[b+q],B[c+q])+.018));for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){const k=K(x,y,z);(g.get(k)||g.set(k,[]).get(k)).push(t);}}
    const bd=new Set();for(const r of em.values())if(r[4]===1){bd.add(r[0]);bd.add(r[1]);}
    const size=new Map();for(let i=0;i<n;i++)size.set(pid[i],(size.get(pid[i])||0)+1);
    const T=new THREE.Triangle(),v=new THREE.Vector3(),c=new THREE.Vector3(),tie=[];
    for(const i of bd){v.fromArray(B,i*3);const ps=pid[i]<0?0:size.get(pid[i]);let best=ps<n*.2?.018:.008,j=-1;for(const t of g.get(K(F(v.x),F(v.y),F(v.z)))||[]){if(pid[tri[t]]===pid[i])continue;T.a.fromArray(B,tri[t]*3);T.b.fromArray(B,tri[t+1]*3);T.c.fromArray(B,tri[t+2]*3);const d=T.closestPointToPoint(v,c).distanceTo(v);if(d<best){best=d;j=t;}}if(j>=0){tie.push([i,j]);tied.push(i);}}
    for(const [i,j] of tie)root[find(pid[i])]=find(pid[tri[j]]); /* sewn on: it hangs from what it is sewn to, not from a waistband of its own */
    for(const [i,j] of tie)for(let q=0;q<3;q++){const o=tri[j+q],k=i<o?i*n+o:o*n+i;if(!em.has(k))em.set(k,[i,o,-1,-1,3]);}}
  const E=[...em.values()],ne=E.length,ea=new Int32Array(ne),eb=new Int32Array(ne),el=new Float32Array(ne),open=new Uint8Array(n);
  E.forEach((r,i)=>{ea[i]=r[0];eb[i]=r[1];if(r[4]===1)open[r[0]]=open[r[1]]=1;});
  const BE=E.filter(r=>r[4]===2&&r[2]!==r[3]&&r[2]>=0&&r[3]>=0),nbend=BE.length,ba=Int32Array.from(BE,r=>r[2]),bb=Int32Array.from(BE,r=>r[3]),bl=new Float32Array(nbend);
  const deg=new Uint32Array(n+1);for(let i=0;i<ne;i++){deg[ea[i]+1]++;deg[eb[i]+1]++;}for(let i=0;i<n;i++)deg[i+1]+=deg[i];
  const fill=deg.slice(0,n),adj=new Uint32Array(ne*2),alen=new Float32Array(ne*2);
  const D=(A,a,b)=>Math.hypot(A[a*3]-A[b*3],A[a*3+1]-A[b*3+1],A[a*3+2]-A[b*3+2]);
  for(let i=0;i<ne;i++){const a=ea[i],b=eb[i],l=D(B,a,b);alen[fill[a]]=l;adj[fill[a]++]=b;alen[fill[b]]=l;adj[fill[b]++]=a;}
  const edge=new Uint8Array(n);{const c=new Map(),er=[];for(let t=0;t<wtri.length;t+=3)for(let e=0;e<3;e++){const a=wtri[t+e],b=wtri[t+(e+1)%3],k=a<b?a*nw+b:b*nw+a;c.set(k,(c.get(k)||0)+1);}for(const [k,v] of c)if(v===1){const a=sid[Math.floor(k/nw)],b=sid[k%nw];if(a>=0&&b>=0){edge[a]=edge[b]=1;er.push([a,b]);}}
    /* only real openings count (neck, cuffs, hems): slits, buttonholes and fly seams are closed cloth as far as cover is concerned */
    const r=new Int32Array(n).map((_,i)=>i),f=i=>{while(r[i]!==i)i=r[i]=r[r[i]];return i;},L=new Map();for(const [a,b] of er)r[f(a)]=f(b);for(const [a,b] of er){const k=f(a);L.set(k,(L.get(k)||0)+D(B,a,b));}for(let i=0;i<n;i++)if(edge[i]&&(L.get(f(i))||0)<.115)edge[i]=0;
    /* nor does a hole that another panel lies over (a patch pocket sewn on a cut-out) */
    const ps=new Int32Array(n).fill(-1);for(let i=0;i<nw;i++)if(sid[i]>=0)ps[sid[i]]=sheet[i];const cs=.022,g=new Map(),K=(a,b,c)=>((a+512)*1024+(b+512))*1024+c+512,F=v=>Math.floor(v/cs);for(let i=0;i<n;i++)if(!edge[i]){const k=K(F(B[i*3]),F(B[i*3+1]),F(B[i*3+2]));(g.get(k)||g.set(k,[]).get(k)).push(i);}
    const hit=new Map();for(let i=0;i<n;i++)if(edge[i]){let h=0;const x=F(B[i*3]),y=F(B[i*3+1]),z=F(B[i*3+2]);for(let a=-1;a<=1&&!h;a++)for(let b=-1;b<=1&&!h;b++)for(let c=-1;c<=1&&!h;c++){const l=g.get(K(x+a,y+b,z+c));if(l)for(const j of l)if(ps[j]!==ps[i]&&D(B,i,j)<cs){h=1;break;}}const k=f(i),q=hit.get(k)||[0,0];q[0]+=h;q[1]++;hit.set(k,q);}
    for(let i=0;i<n;i++)if(edge[i]){const k=f(i),q=hit.get(k);if((L.get(k)||0)<.7&&q[0]>q[1]*.65)edge[i]=0;}}
  for(let i=0;i<nw;i++){const v=near[i];if(v>=0&&sid[i]>=0&&(WP[v*3]-WP[i*3])**2+(WP[v*3+1]-WP[i*3+1])**2+(WP[v*3+2]-WP[i*3+2])**2<1e-4)edge[sid[i]]=0;}for(const i of tied)edge[i]=0; /* a seam is not an opening */
  /* every free border (hem, cuff, neckline) as chains of particles with their two neighbours along it: it is a sewn edge, and is drawn as one line */
  const rimL=new Map();{const c=new Map();for(let t=0;t<tri.length;t+=3)for(let e=0;e<3;e++){const a=tri[t+e],b=tri[t+(e+1)%3],k=a<b?a*n+b:b*n+a;c.set(k,(c.get(k)||0)+1);}for(const [k,v] of c)if(v===1){const a=Math.floor(k/n),b=k%n;(rimL.get(a)||rimL.set(a,[]).get(a)).push(b);(rimL.get(b)||rimL.set(b,[]).get(b)).push(a);}}
  const seam=[];for(const [v,l] of rimL)if(l.length===2){const a=l[0]*3,b=l[1]*3,o=v*3,ux=B[a]-B[o],uy=B[a+1]-B[o+1],uz=B[a+2]-B[o+2],vx=B[b]-B[o],vy=B[b+1]-B[o+1],vz=B[b+2]-B[o+2];if((ux*vx+uy*vy+uz*vz)/((Math.hypot(ux,uy,uz)*Math.hypot(vx,vy,vz))||1)<-.5)seam.push(v,l[0],l[1]);}
  /* body plane each particle was fitted over, in bind space */
  const C=new Float32Array(n*3),N=new Float32Array(n*3),gap=new Float32Array(n),q=new Float32Array(6);
  for(let i=0;i<n;i++){const d=o.body.query(B[i*3],B[i*3+1],B[i*3+2],q);if(d===Infinity){gap[i]=.2;N[i*3+2]=1;for(let c=0;c<3;c++)C[i*3+c]=B[i*3+c]-(c===2?.2:0);continue;}gap[i]=d;for(let c=0;c<3;c++){C[i*3+c]=q[c];N[i*3+c]=q[3+c];}}
  /* that plane belongs to the BODY: it moves with the skin weights of the skin under it, not with the garment's own (a robe is weighted very differently from the hip it hangs over) */
  const bsi=new Uint16Array(n*4),bsw=new Float32Array(n*4);{const Q=H.body.geometry.attributes,bP=Q.position.array,bI=Q.skinIndex.array,bW=Q.skinWeight.array,cs=.03,K=(a,b,c)=>((a+512)*1024+(b+512))*1024+c+512,g=o.bodyGrid.map||(o.bodyGrid.map=(()=>{const m=new Map();for(let i=0;i<bP.length/3;i++){const k=K(Math.floor(bP[i*3]/cs),Math.floor(bP[i*3+1]/cs),Math.floor(bP[i*3+2]/cs));(m.get(k)||m.set(k,[]).get(k)).push(i);}return m;})());
    for(let i=0;i<n;i++){const x=C[i*3],y=C[i*3+1],z=C[i*3+2],a=Math.floor(x/cs),b=Math.floor(y/cs),c=Math.floor(z/cs);let best=1e9,j=-1;for(let q=-1;q<=1;q++)for(let e=-1;e<=1;e++)for(let f=-1;f<=1;f++){const l=g.get(K(a+q,b+e,c+f));if(l)for(const v of l){const d=(bP[v*3]-x)**2+(bP[v*3+1]-y)**2+(bP[v*3+2]-z)**2;if(d<best){best=d;j=v;}}}
      for(let k=0;k<4;k++){bsi[i*4+k]=j<0?si[i*4+k]:bI[j*4+k];bsw[i*4+k]=j<0?sw[i*4+k]:bW[j*4+k];}}}
  /* what holds it up: neck opening for tops, waistband for bottoms and skirts */
  const names=H.bones.map(b=>b.name),bp=nm=>{const i=names.indexOf(nm);return new THREE.Vector3().setFromMatrixPosition(H.skeleton.boneInverses[i].clone().invert());},neck=bp('neck01'),hip=bp('upperleg01.L'),wrists=[bp('wrist.L'),bp('wrist.R')];
  const seeds=[],pinned=new Uint8Array(n),pieces=new Map();for(let i=0;i<nw;i++){const s=sid[i];if(s<0)continue;const r=find(i);let l=pieces.get(r);if(!l)pieces.set(r,l=new Set());l.add(s);}
  for(const set of pieces.values()){let hi=-1e9,lo=1e9;for(const s of set){hi=Math.max(hi,B[s*3+1]);lo=Math.min(lo,B[s*3+1]);}
    const waist=hi<neck.y-.24;let any=0;
    for(const s of set){const x=B[s*3],y=B[s*3+1],z=B[s*3+2];if(waist?y>hi-.035||edge[s]&&y>hi-.13&&y>hip.y+.02:Math.hypot(x-neck.x,z-neck.z)<.105&&y>neck.y-.075){seeds.push(s);pinned[s]=1;any=1;}}
    if(!any)for(const s of set)if(B[s*3+1]>hi-.03){seeds.push(s);pinned[s]=1;}}
  /* the band of a neckline holds its curve however wide it is cut: it hardly moves, and the cloth hangs from all of it */
  for(let s=0;s<n;s++)if(edge[s]&&!pinned[s]&&B[s*3+1]>neck.y-.19&&Math.abs(B[s*3])<.165)seeds.push(s);
  const geo=geodesic(n,deg,adj,alen,seeds);
  const limb=new Int8Array(n);for(let i=0;i<n;i++){let b=0,w=0;for(let k=0;k<4;k++)if(sw[i*4+k]>w){w=sw[i*4+k];b=si[i*4+k];}const nm=names[b];limb[i]=/^(upperarm|lowerarm|wrist|finger|metacarpal)/.test(nm)?(/\.L/.test(nm)?1:2):/^(upperleg|lowerleg|foot|toe)/.test(nm)?(/\.L/.test(nm)?3:4):0;}
  const easeK=(tight?0:1)*o.cfg.ease*feel.ease,reach=new Float32Array(n),floor=new Float32Array(n),roof=new Float32Array(n).fill(1e9);
  const R0=new Float32Array(B),lay=o.under;
  /* which sheet each particle belongs to (a jacket and the trousers under it are two), the few big ones by number and every scrap as 0. And: is that sheet outside the body as a whole? */
  const piece=new Uint8Array(n),outer=[true];{const m=new Map();for(let i=0;i<nw;i++)if(sid[i]>=0){const r=sheet[i];let l=m.get(r);if(!l)m.set(r,l=new Set());l.add(sid[i]);}[...m.values()].filter(l=>l.size>n*.05).sort((a,b)=>b.size-a.size).slice(0,6).forEach((l,k)=>{let out=0;for(const i of l){piece[i]=k+1;if(gap[i]>.001)out++;}outer[k+1]=out>l.size*.7;});}
  /* how far off the skin the garments below stand near a point: the outermost of their layers, not the average */
  const proud=new Float32Array(n);for(const u of o.lower||[]){const cs=.026,g=new Map(),K=(a,b,c)=>((a+512)*1024+(b+512))*1024+c+512,F=v=>Math.floor(v/cs);for(let k=0;k<u.n;k++){if(u.gap[k]>.09||u.gap[k]<0)continue;const c=K(F(u.B[k*3]),F(u.B[k*3+1]),F(u.B[k*3+2]));(g.get(c)||g.set(c,[]).get(c)).push(k);}
    for(let i=0;i<n;i++){const x=B[i*3],y=B[i*3+1],z=B[i*3+2];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const l=g.get(K(F(x)+a,F(y)+b,F(z)+c));if(l)for(const k of l){if(u.N[k*3]*N[i*3]+u.N[k*3+1]*N[i*3+1]+u.N[k*3+2]*N[i*3+2]<.6)continue;const dx=u.B[k*3]-x,dy=u.B[k*3+1]-y,dz=u.B[k*3+2]-z,dn=dx*N[i*3]+dy*N[i*3+1]+dz*N[i*3+2];if(dx*dx+dy*dy+dz*dz-dn*dn<cs*cs)proud[i]=Math.max(proud[i],u.gap[k]);}}}}
  for(let i=0;i<n;i++){const y=B[i*3+1],f=smooth(.0,.22,geo[i]),arm=limb[i]===1||limb[i]===2,leg=limb[i]>2;
    let low=Math.min(gap[i],.0045);if(!tight&&outer[piece[i]]&&gap[i]<.003&&gap[i]>-.016)low=edge[i]?.0036:.003; /* a point of an outer sheet that was fitted a little inside the skin belongs outside it (deeper ones are pocket linings) */
    for(const u of lay){const d=u.query(B[i*3],B[i*3+1],B[i*3+2],q);if(d!==Infinity&&d<.07&&d>-.06)low=Math.max(low,gap[i]-d+.0065);}if(proud[i]&&proud[i]+.004-gap[i]<.08)low=Math.max(low,proud[i]+.004);
    floor[i]=low;
    reach[i]=pinned[i]?.0005:deg[i+1]===deg[i]?.004:tight?.003+.004*f:(skirt&&y<hip.y+.06?Math.min(.5,.04+geo[i]*.9):Math.min(arm?.024:leg?.032:.055,.006+geo[i]*.26))*o.cfg.flow;
    if(tailored)reach[i]=Math.min(reach[i],leg||arm?.012:.0025+.03*smooth(neck.y-.3,neck.y-.62,y)); /* a jacket is canvassed: it swings from the waist down */
    if(arm&&edge[i])reach[i]=Math.min(reach[i],.05);for(const w of wrists){const d=Math.hypot(B[i*3]-w.x,y-w.y,B[i*3+2]-w.z);if(d<.075)reach[i]=Math.min(reach[i],.004+.05*smooth(.045,.09,d));}
    const e=easeK*f*(arm?.0065:leg?.007:.012+.012*smooth(neck.y-.2,neck.y-.5,y));
    for(let c=0;c<3;c++)R0[i*3+c]=B[i*3+c]+N[i*3+c]*Math.max(0,e+Math.max(0,low-gap[i]));}
  /* pull the let-out garment taut: relax toward the neighbours, never below the body plane. Hollows (under the bust, small of the back, between the thighs) get bridged */
  if(!tight){const T=new Float32Array(n*3);for(let it=0;it<14;it++){for(let i=0;i<n;i++){if(pinned[i]||open[i]||deg[i+1]===deg[i]){for(let c=0;c<3;c++)T[i*3+c]=R0[i*3+c];continue;}let x=0,y=0,z=0;const m=deg[i+1]-deg[i];for(let k=deg[i];k<deg[i+1];k++){const j=adj[k]*3;x+=R0[j];y+=R0[j+1];z+=R0[j+2];}
      const w=.5*smooth(0,.12,geo[i])*(limb[i]?.35:1);x=R0[i*3]+(x/m-R0[i*3])*w;y=R0[i*3+1]+(y/m-R0[i*3+1])*w*.35;z=R0[i*3+2]+(z/m-R0[i*3+2])*w;
      const d=(x-C[i*3])*N[i*3]+(y-C[i*3+1])*N[i*3+1]+(z-C[i*3+2])*N[i*3+2],p=Math.max(0,Math.max(floor[i],gap[i]*.8)-d);T[i*3]=x+N[i*3]*p;T[i*3+1]=y+N[i*3+1]*p;T[i*3+2]=z+N[i*3+2]*p;}
    R0.set(T);}}
  for(let i=0;i<ne;i++){const l=D(R0,ea[i],eb[i]),b=D(B,ea[i],eb[i]),v=skirt||tight||limb[ea[i]]?0:Math.min(1,((B[ea[i]*3+1]-B[eb[i]*3+1])/(b||1))**2);el[i]=Math.max(l,b*.97)*(1+.018*easeK*Math.min(1,geo[ea[i]]/.2));el[i]+=(Math.min(el[i],b*.965)-el[i])*v;} /* ease is let out round the body; a shirt that hangs straight past the chest needs less length than one drawn over it, or its front hem sags */
  for(let i=0;i<nbend;i++)bl[i]=D(R0,ba[i],bb[i]);

  /* ---- drawn mesh ---- */
  const fine=o.subdiv&&nd<9000?subdivide(I,UV,weld,nw,WP,small.map((v,i)=>v&&!ride[i]?1:0)):null;
  /* binding of each welded point to particles: identity, or the nearest particles for clusters and small parts */
  const bind=new Array(nw);{const need=[];for(let i=0;i<nw;i++)if(sid[i]>=0&&!cell)bind[i]=[sid[i],1];else need.push(i);
    if(need.length){const cs=.05,grid=new Map(),gk=(a,b,c)=>(a+500)*1e6+(b+500)*1e3+c+500;for(let s=0;s<n;s++){const k=gk(Math.floor(B[s*3]/cs),Math.floor(B[s*3+1]/cs),Math.floor(B[s*3+2]/cs));(grid.get(k)||grid.set(k,[]).get(k)).push(s);}
      const centre=new Map();for(const i of need)if(small[i]&&!ride[i]){const r=find(i),c=centre.get(r)||[0,0,0,0];for(let k=0;k<3;k++)c[k]+=WP[i*3+k];c[3]++;centre.set(r,c);}
      const memo=new Map();
      /* an overlay point moves exactly as the three nearest points of the sheet under it do */
      const hs=.02,hg=new Map(),hk=(a,b,c)=>((a+512)*1024+(b+512))*1024+c+512;if(ride.some(v=>v))for(let i=0;i<nw;i++)if(!small[i]){const k=hk(Math.floor(WP[i*3]/hs),Math.floor(WP[i*3+1]/hs),Math.floor(WP[i*3+2]/hs));(hg.get(k)||hg.set(k,[]).get(k)).push(i);}
      const late=[];
      for(const i of need){if(ride[i]){late.push(i);continue;}let x=WP[i*3],y=WP[i*3+1],z=WP[i*3+2],r=-1;if(small[i]&&!ride[i]){r=find(i);if(memo.has(r)){bind[i]=memo.get(r);continue;}const c=centre.get(r);x=c[0]/c[3];y=c[1]/c[3];z=c[2]/c[3];}
        const cand=[];for(let R=1;R<=3&&cand.length<4;R++){cand.length=0;for(let a=-R;a<=R;a++)for(let b=-R;b<=R;b++)for(let c=-R;c<=R;c++){const l=grid.get(gk(Math.floor(x/cs)+a,Math.floor(y/cs)+b,Math.floor(z/cs)+c));if(l)for(const s of l)cand.push([s,(B[s*3]-x)**2+(B[s*3+1]-y)**2+(B[s*3+2]-z)**2]);}}
        cand.sort((a,b)=>a[1]-b[1]);const l=[];let t=0;for(const [s,d] of cand.slice(0,4)){const w=1/(d+1e-6);l.push(s,w);t+=w;}for(let k=1;k<l.length;k+=2)l[k]/=t;bind[i]=l.length?l:[0,0];if(r>=0)memo.set(r,bind[i]);}
      for(const i of late){const x=WP[i*3],y=WP[i*3+1],z=WP[i*3+2],l=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){const q=hg.get(hk(Math.floor(x/hs)+a,Math.floor(y/hs)+b,Math.floor(z/hs)+c));if(q)for(const v of q)l.push([v,(WP[v*3]-x)**2+(WP[v*3+1]-y)**2+(WP[v*3+2]-z)**2]);}
        l.sort((a,b)=>a[1]-b[1]);const m=new Map();let t=0;for(const [v,d] of l.slice(0,3)){const w=1/(d+4e-6);t+=w;const b=bind[v];for(let j=0;j<b.length;j+=2)m.set(b[j],(m.get(b[j])||0)+b[j+1]*w);}
        if(!t){let bs=0,bd=1e9;for(let k=0;k<n;k++){const d=(B[k*3]-x)**2+(B[k*3+1]-y)**2+(B[k*3+2]-z)**2;if(d<bd){bd=d;bs=k;}}bind[i]=[bs,1];continue;}bind[i]=[...m].sort((a,b)=>b[1]-a[1]).flatMap(([k,w])=>[k,w/t]);}}}
  const np=fine?fine.np:nw,rest=new Float32Array(np*3),off=new Uint32Array(np+1),ci=[],cw=[];
  for(let i=0;i<np;i++){const st=fine?fine.stencil[i]:[i,1],m=new Map();for(let k=0;k<st.length;k+=2){const w=st[k+1],v=st[k];for(let c=0;c<3;c++)rest[i*3+c]+=WP[v*3+c]*w;const b=bind[v];for(let j=0;j<b.length;j+=2)m.set(b[j],(m.get(b[j])||0)+b[j+1]*w);}
    for(const [s,w] of [...m].sort((a,b)=>b[1]-a[1])){ci.push(s);cw.push(w);}off[i+1]=ci.length;}
  const dw=fine?fine.weld:weld,nD=dw.length,idx=fine?fine.index:I,G=new THREE.BufferGeometry(),pos=new Float32Array(nD*3),nrm=new Float32Array(nD*3);
  G.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));G.setAttribute('normal',new THREE.BufferAttribute(nrm,3).setUsage(THREE.DynamicDrawUsage));
  G.setAttribute('uv',new THREE.BufferAttribute(fine?fine.uv:UV,2));G.setIndex(new THREE.BufferAttribute(nD>65535?Uint32Array.from(idx):Uint16Array.from(idx),1));
  /* the shader draws creases and hems from the shape the garment was fitted in, not from where the cloth hangs now: otherwise they would crawl as it moves */
  {const r=new Float32Array(nD*3),ce=g.attributes.clEdge&&g.attributes.clEdge.array,e=ce&&new Float32Array(nD);for(let i=0;i<nD;i++){for(let c=0;c<3;c++)r[i*3+c]=rest[dw[i]*3+c];if(e)e[i]=i<nd?ce[i]:(ce[fine.parents[(i-nd)*2]]+ce[fine.parents[(i-nd)*2+1]])/2;}
    G.setAttribute('clRest',new THREE.BufferAttribute(r,3));if(e)G.setAttribute('clEdge',new THREE.BufferAttribute(e,1));}
  G.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),6);const m=new THREE.Mesh(G,mesh.material);m.matrixAutoUpdate=m.matrixWorldAutoUpdate=false;m.name='Cloth.'+slot;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.userData.liveCloth=slot;
  /* what the drawn points add to a plain blend of their particles (only where the mesh was clustered, and on buttons and buckles) */
  const det=new Float32Array(np*3);let hasDet=false;for(let i=0;i<np;i++)for(let c=0;c<3;c++){let v=rest[i*3+c];for(let k=off[i];k<off[i+1];k++)v-=B[ci[k]*3+c]*cw[k];det[i*3+c]=v;if(Math.abs(v)>1e-5)hasDet=true;}
  let lift=null;if(ride.some(v=>v)||fold.some(v=>v)){lift=new Float32Array(np);for(let i=0;i<np;i++){const st=fine?fine.stencil[i]:[i,1];for(let k=0;k<st.length;k+=2)if(ride[st[k]])lift[i]=ride[st[k]]===2?-.004:.0045;else if(fold[st[k]])lift[i]+=.0045*st[k+1];}} /* overlays sit proud of the cloth they ride on */
  const soft=[],softW=new Float32Array(n);for(let i=0;i<n;i++){if(pinned[i]||edge[i])continue;let w=0;for(const k of ['upperarm01.L','upperarm01.R','groin']){const p=k==='groin'?new THREE.Vector3(0,hip.y-.05,hip.z):bp(k);const d=Math.hypot(B[i*3]-p.x,B[i*3+1]-p.y+(k==='groin'?0:.02),B[i*3+2]-p.z);w=Math.max(w,.75*(1-smooth(.05,.15,d))*(k==='groin'?1:1-smooth(-.1,.3,N[i*3+1])));}if(w>.02){soft.push(i);softW[i]=w;}}
  /* turned-over cloth (lapels, collars, plackets) is lined and pressed: it and the sheet round it keep the shape they were cut in, and only the rest of the garment swings */
  {const w=new Int8Array(n).fill(-1);let fr=[];for(let i=0;i<nw;i++)if(sid[i]>=0&&fold[i])for(const s of [sid[i],near[i]>=0?sid[near[i]]:-1])if(s>=0&&w[s]<0){w[s]=0;fr.push(s);}for(let r=1;r<4;r++){const nx=[];for(const i of fr)for(let k=deg[i];k<deg[i+1];k++){const j=adj[k];if(w[j]<0){w[j]=r;nx.push(j);}}fr=nx;}for(let i=0;i<n;i++)if(w[i]>=0)reach[i]=Math.min(reach[i],.004+.005*w[i]);}
  const ftri=new Uint32Array(idx.length);for(let i=0;i<idx.length;i++)ftri[i]=dw[idx[i]];
  return {slot,mesh,src:g,piece,ver:g.attributes.position.version,draw:m,n,B,C,N,gap,floor,roof,reach,pinned,limb,skirt,tight,hipY:hip.y,neckY:neck.y,neckZ:neck.z,si,sw,bsi,bsw,lift,ne,ea,eb,el,nbend,ba,bb,bl,feel,geo,
    x:new Float32Array(n*3),p:new Float32Array(n*3),t:new Float32Array(n*3),tp:new Float32Array(n*3),c:new Float32Array(n*3),nn:new Float32Array(n*3),M:new Float32Array(n*12),s:new Float32Array(n*3),deg,adj,d:new Float32Array(n*3),soft,softW,
    index:G.index.array,rest,det:hasDet?det:null,off,ci:Uint32Array.from(ci),cw:Float32Array.from(cw),np,dw,nD,ftri,edge,seam:Int32Array.from(seam),seamT:new Float32Array(seam.length),under:null,W:new Float32Array(np*3),NA:new Float32Array(np*3),collider:null,fresh:true};
}

export function createLiveCloth({THREE,H}){
  let list=[],body=null,bodyGrid={},bodyVer=-1,acc=0,time=0,frame=0,tier='High',stats={particles:0,ms:0,tris:0},caps=[],key='';
  let gust=0;const cfg=()=>{const c={...CLOTH_DEFAULT,...(H.S.cloth||{})};c.wind+=gust;return c;},mobile=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
  const idx=nm=>H.bones.findIndex(b=>b.name===nm);
  /* limb and torso capsules fitted to this body, in bind space; radii are a percentile of the vertices the bone owns */
  function capsules(){
    const P=H.body.geometry.attributes.position.array,SI=H.body.geometry.attributes.skinIndex.array,SW=H.body.geometry.attributes.skinWeight.array,own=new Map(),V=THREE.Vector3;
    for(let i=0;i<P.length/3;i++){let b=0,w=0;for(let k=0;k<4;k++)if(SW[i*4+k]>w){w=SW[i*4+k];b=SI[i*4+k];}(own.get(b)||own.set(b,[]).get(b)).push(i);}
    const rp=n=>new V().setFromMatrixPosition(H.skeleton.boneInverses[idx(n)].clone().invert()),v=new V(),ab=new V(),out=[];
    const add=(group,a,b,bones,k=.62)=>{const A=rp(a),E=rp(b),r=[];ab.subVectors(E,A);const l2=ab.lengthSq()||1e-9;for(const bn of bones)for(const i of own.get(idx(bn))||[]){v.set(P[i*3],P[i*3+1],P[i*3+2]);const t=v.clone().sub(A).dot(ab)/l2;if(t<0||t>1)continue;r.push(A.clone().addScaledVector(ab,t).distanceTo(v));}
      if(!r.length)return;r.sort((x,y)=>x-y);out.push({group,bone:idx(bones[0]),a:A,b:E,r:r[Math.floor(r.length*k)],A:new V(),E:new V()});};
    for(const [s,arm,leg] of [['.L',1,3],['.R',2,4]]){add(arm,'upperarm01'+s,'lowerarm01'+s,['upperarm01'+s,'upperarm02'+s]);add(arm,'lowerarm01'+s,'wrist'+s,['lowerarm01'+s,'lowerarm02'+s]);
      add(leg,'upperleg01'+s,'lowerleg01'+s,['upperleg01'+s,'upperleg02'+s],.5);add(leg,'lowerleg01'+s,'foot'+s,['lowerleg01'+s,'lowerleg02'+s],.55);}
    return out;
  }
  function dispose(g){g.mesh.layers.enable(0);g.draw.removeFromParent();g.draw.geometry.dispose();}
  function clear(){for(const g of list)dispose(g);list=[];key='';if(H.body.geometry.attributes.clothUnder){H.body.geometry.deleteAttribute('clothUnder');H.bodyHide&&H.bodyHide();H.fuzz&&H.fuzz();}}
  const slots=['bottom','suit','top','outer'];
  function want(){return slots.map(s=>[s,H.slotMesh(s)]).filter(([,m])=>m&&m.isSkinnedMesh&&m.parent&&m.visible&&m.geometry.attributes.uv);}
  function build(){
    const c=cfg(),w=want();for(const g of list)dispose(g);list=[];
    if(bodyVer!==H.measure.version||!body){body=buildCollider(H.body.geometry.attributes.position.array,H.fullIndex());bodyVer=H.measure.version;bodyGrid={};caps=capsules();}
    const under=[];
    for(const [slot,m] of w){const g=makeGarment(THREE,H,m,slot,{cfg:c,body,bodyGrid,under,lower:list.slice(),max:mobile||tier==='Low'?1300:3600,subdiv:!mobile&&tier!=='Low'});if(!g)continue;
      under.push(buildCollider(m.geometry.attributes.position.array,m.geometry.index.array));list.push(g);H.root.add(g.draw);m.layers.disable(0);}
    cover(under);
    stats.particles=list.reduce((s,g)=>s+g.n,0);stats.tris=list.reduce((s,g)=>s+g.ftri.length/3,0);
  }
  /* what a garment covers is drawn slightly inside itself (skin, and any layer below), so a fold that dips never shows skin through cloth. Fades out toward the garment's openings. */
  /* cloth points can lie 5 cm apart on a loose panel, so the reach is wide; what keeps bare skin bare is the distance to the garment's openings */
  function coverage(P,N,list,depth,near){
    const n=P.length/3,out=new Float32Array(n),cs=.05,key=(x,y,z)=>((x+512)*1024+(y+512))*1024+z+512;
    /* sheet by sheet: the hem of a jacket is not an opening of the trousers under it */
    for(const g of list)for(let pc=0,top=Math.max(0,...g.piece);pc<=top;pc++){const m=new Map(),em=new Map();let hem=1e9;for(let i=0;i<g.n;i++){if(g.piece[i]!==pc)continue;if(g.edge[i])hem=Math.min(hem,g.B[i*3+1]);const k=key(Math.floor(g.B[i*3]/cs),Math.floor(g.B[i*3+1]/cs),Math.floor(g.B[i*3+2]/cs));(m.get(k)||m.set(k,[]).get(k)).push(i);if(g.edge[i]){(em.get(k)||em.set(k,[]).get(k)).push(i);}}
      for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],a=Math.floor(x/cs),b=Math.floor(y/cs),c=Math.floor(z/cs);let best=1e9,j=-1,e=1e9;
        for(let q=-1;q<=1;q++)for(let r=-1;r<=1;r++)for(let s=-1;s<=1;s++){const k=key(a+q,b+r,c+s),l=m.get(k);if(l)for(const v of l){const d=(g.B[v*3]-x)**2+(g.B[v*3+1]-y)**2+(g.B[v*3+2]-z)**2;if(d<best){best=d;j=v;}}const h=em.get(k);if(h)for(const v of h){const d=(g.B[v*3]-x)**2+(g.B[v*3+1]-y)**2+(g.B[v*3+2]-z)**2;if(d<e)e=d;}}
        if(near)near[i]=y>g.neckY-.03?0:Math.min(near[i],e);
        if(j>=0&&best>4e-4&&((g.B[j*3]-x)*N[i*3]+(g.B[j*3+1]-y)*N[i*3+1]+(g.B[j*3+2]-z)*N[i*3+2])<(near?.12:.4)*Math.sqrt(best))continue; /* beside the cloth, not under it */
        if(j<0||best>(g.skirt&&y<g.hipY+.12?.0064:e>.0025&&y<g.neckY-.03?.0034:.0012)||(N[i*3]*g.N[j*3]+N[i*3+1]*g.N[j*3+1]+N[i*3+2]*g.N[j*3+2])<.1)continue;out[i]=Math.max(out[i],((d=>depth*(.9*smooth(.006,.034,d)+(g.reach[j]>.085&&!(y>hem+.3&&e>.1)?0:.1)*smooth(.045,depth===.01?.14:.09,d)))(Math.sqrt(Math.min(e,1)))));}}
    return out;
  }
  /* close pinholes: a point whose neighbours are nearly all covered is covered */
  function heal(a,I,hi,n){const c=new Uint16Array(n),t=new Uint16Array(n);for(let p=0;p<3;p++){c.fill(0);t.fill(0);for(let k=0;k<I.length;k+=3)for(let e=0;e<3;e++){const v=I[k+e],x=I[k+(e+1)%3],y=I[k+(e+2)%3];t[v]+=2;c[v]+=(a[x]>=hi)+(a[y]>=hi);}for(let i=0;i<n;i++)if(a[i]<hi&&t[i]&&c[i]>=t[i]*.56)a[i]=hi+1e-5;}return a;}
  /* a small bare patch that is ringed by covered skin and nowhere near an opening is a gap in the test, not in the clothes. Seam copies of a vertex count as one */
  function enclosed(a,I,edgeD){
    const n=a.length,P=H.body.geometry.attributes.position.array,m=new Map(),w=new Int32Array(n);for(let i=0;i<n;i++){const k=Math.round(P[i*3]*2e4)+','+Math.round(P[i*3+1]*2e4)+','+Math.round(P[i*3+2]*2e4);let v=m.get(k);if(v===undefined)m.set(k,v=i);w[i]=v;if(v!==i)a[v]=Math.max(a[v],a[i]);}
    const r=Int32Array.from(w),f=i=>{while(r[i]!==i)i=r[i]=r[r[i]];return i;},bare=i=>a[w[i]]<.0106;
    for(let t=0;t<I.length;t+=3)for(let e=0;e<3;e++){const x=I[t+e],y=I[t+(e+1)%3];if(bare(x)&&bare(y))r[f(w[x])]=f(w[y]);}
    const size=new Map(),open=new Set();for(let i=0;i<n;i++)if(bare(i)){const k=f(w[i]);if(w[i]===i)size.set(k,(size.get(k)||0)+1);if(edgeD[i]<7e-4)open.add(k);}
    for(let i=0;i<n;i++)if(bare(i)){const k=f(w[i]);if(size.get(k)<260&&!open.has(k))a[i]=.01061;}
    for(let i=0;i<n;i++)if(a[w[i]]>a[i])a[i]=a[w[i]];
  }
  /* what is taken away stays four points back from anything that shows, so an edge of cloth never uncovers the cut line of what is under it */
  function inset(off,I,n,rings=4){const keep=new Uint8Array(n);for(let i=0;i<n;i++)keep[i]=off(i)?0:1;for(let r=0;r<rings;r++){const l=[];for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];if((keep[a]||keep[b]||keep[c])&&!(keep[a]&&keep[b]&&keep[c]))l.push(a,b,c);}for(const v of l)keep[v]=1;}return i=>!keep[i];}
  function cover(cols){
    const G=H.body.geometry,edgeD=new Float32Array(G.attributes.position.count).fill(1e9),a=coverage(G.attributes.position.array,G.attributes.normal.array,list,.011,edgeD);heal(a,H.fullIndex(),.0106,a.length);{const Y=G.attributes.position.array;for(const g of list)if(!g.tight)for(let i=0;i<a.length;i++)if(a[i]>.008&&(Y[i*3+1]>g.neckY+.005||Y[i*3+1]>g.neckY-.06&&Math.hypot(Y[i*3],Y[i*3+2]-g.neckZ)<.1))a[i]=.008;} /* the neck stands out of a collar: it is tucked in, never taken away */
    enclosed(a,H.fullIndex(),edgeD);G.setAttribute('clothUnder',new THREE.BufferAttribute(a,1));
    /* skin that is well inside a garment is not drawn at all. Cuffs and collars keep a wide overlap because a sleeve really slides now */
    {const I=H.fullIndex(),k=[],f=H.underFitted?H.underFitted(list.map(g=>g.slot)):()=>false,off=inset(i=>a[i]>=.0106||f(i),I,a.length);for(let t=0;t<I.length;t+=3)if(!(off(I[t])&&off(I[t+1])&&off(I[t+2])))k.push(I[t],I[t+1],I[t+2]);G.setIndex(new THREE.BufferAttribute(a.length>65535?new Uint32Array(k):new Uint16Array(k),1));H.fuzz&&H.fuzz();}
    if(!H.body.customDepthMaterial){const m=new THREE.MeshDepthMaterial();m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float clothUnder;').replace('#include <begin_vertex>','vec3 transformed=position-normal*clothUnder*2.6;');};m.customProgramCacheKey=()=>'n0bodydepth';H.body.customDepthMaterial=m;} /* covered skin must not shade the cloth over it */
    list.forEach((g,i)=>{const up=list.slice(i+1);if(!up.length)return;const f=g.rest,NN=new Float32Array(g.np*3),t=g.ftri;for(let k=0;k<t.length;k+=3){const a=t[k]*3,b=t[k+1]*3,c=t[k+2]*3,ux=f[b]-f[a],uy=f[b+1]-f[a+1],uz=f[b+2]-f[a+2],vx=f[c]-f[a],vy=f[c+1]-f[a+1],vz=f[c+2]-f[a+2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];for(const v of [a,b,c])for(let q=0;q<3;q++)NN[v+q]+=n[q];}
      for(let k=0;k<g.np;k++){const l=Math.hypot(NN[k*3],NN[k*3+1],NN[k*3+2])||1;NN[k*3]/=l;NN[k*3+1]/=l;NN[k*3+2]/=l;}g.under=heal(coverage(f,NN,up,.01),t,.00985,g.np);
      {const D=g.dw,I=g.index,u=g.under,k=[],off0=inset(i=>u[i]>=.00985,t,g.np,3),off=i=>off0(D[i]);for(let t=0;t<I.length;t+=3)if(!(off(I[t])&&off(I[t+1])&&off(I[t+2])))k.push(I[t],I[t+1],I[t+2]);g.draw.geometry.setIndex(new THREE.BufferAttribute(new I.constructor(k),1));} /* and what no one can see is not drawn */
      const c=coverage(g.B,g.N,up,1);for(let k=0;k<g.n;k++)g.reach[k]+=(Math.min(g.reach[k],.012)-g.reach[k])*Math.min(1,c[k]*1.1);
      /* and has a roof: it may billow only as far as the layer over it, less a little air. (That layer in turn stands clear of this one, see floor) */
      const q=new Float32Array(6);for(let k=0;k<g.n;k++){if(c[k]<.04||g.gap[k]>.15)continue;for(let u=i+1;u<list.length;u++){const d=cols[u].query(g.B[k*3],g.B[k*3+1],g.B[k*3+2],q);if(d===Infinity||d>.03||d<-.09)continue;g.roof[k]=Math.min(g.roof[k],Math.max(g.gap[k]+.001,g.gap[k]-d-.002));}g.floor[k]=Math.min(g.floor[k],g.roof[k]);}}); /* cloth under cloth is held by it */
  }
  const sig=()=>{const c=cfg();return [tier,c.ease,c.flow,H.measure.version,...want().map(([s,m])=>m.uuid+m.geometry.attributes.position.version+((H.S.mat&&H.S.mat[s]&&H.S.mat[s].fabric)||''))].join('/');};
  /* per-particle skin matrices (3x4, row major), targets and body planes for the current pose */
  const bm=[];
  function skin(g){
    const {n,si,sw,bsi,bsw,M,B,C,N,t,c,nn}=g;
    for(let i=0;i<n;i++){let a0=0,a1=0,a2=0,a3=0,b0=0,b1=0,b2=0,b3=0,c0=0,c1=0,c2=0,c3=0;
      for(let k=0;k<4;k++){const w=sw[i*4+k];if(!w)continue;const e=bm[si[i*4+k]];a0+=e[0]*w;a1+=e[4]*w;a2+=e[8]*w;a3+=e[12]*w;b0+=e[1]*w;b1+=e[5]*w;b2+=e[9]*w;b3+=e[13]*w;c0+=e[2]*w;c1+=e[6]*w;c2+=e[10]*w;c3+=e[14]*w;}
      const m=i*12,o=i*3;M[m]=a0;M[m+1]=a1;M[m+2]=a2;M[m+3]=a3;M[m+4]=b0;M[m+5]=b1;M[m+6]=b2;M[m+7]=b3;M[m+8]=c0;M[m+9]=c1;M[m+10]=c2;M[m+11]=c3;
      let x=B[o],y=B[o+1],z=B[o+2];t[o]=a0*x+a1*y+a2*z+a3;t[o+1]=b0*x+b1*y+b2*z+b3;t[o+2]=c0*x+c1*y+c2*z+c3;
      a0=a1=a2=a3=b0=b1=b2=b3=c0=c1=c2=c3=0;for(let k=0;k<4;k++){const w=bsw[i*4+k];if(!w)continue;const e=bm[bsi[i*4+k]];a0+=e[0]*w;a1+=e[4]*w;a2+=e[8]*w;a3+=e[12]*w;b0+=e[1]*w;b1+=e[5]*w;b2+=e[9]*w;b3+=e[13]*w;c0+=e[2]*w;c1+=e[6]*w;c2+=e[10]*w;c3+=e[14]*w;}
      x=C[o];y=C[o+1];z=C[o+2];c[o]=a0*x+a1*y+a2*z+a3;c[o+1]=b0*x+b1*y+b2*z+b3;c[o+2]=c0*x+c1*y+c2*z+c3;
      x=N[o];y=N[o+1];z=N[o+2];const nx=a0*x+a1*y+a2*z,ny=b0*x+b1*y+b2*z,nz=c0*x+c1*y+c2*z,l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);nn[o]=nx*l;nn[o+1]=ny*l;nn[o+2]=nz*l;}
  }
  function step(g,h,c,k,wx,wy,wz){
    const {n,x,p,t,tp,nn,reach,floor,pinned,limb,ea,eb,el,ne,ba,bb,bl,nbend,feel}=g,cc=g.c,grav=9.81*c.weight*h*h*(g.tight?0:1),damp=Math.pow(feel.damp,1);
    const mem=(g.tight?.3:.004+.03*c.stiffness*c.stiffness);
    for(let i=0;i<n;i++){const o=i*3;
      /* moving target inside the frame: k runs 0..1 over the substeps, so fast limbs drag the cloth instead of teleporting it */
      const tx=tp[o]+(t[o]-tp[o])*k,ty=tp[o+1]+(t[o+1]-tp[o+1])*k,tz=tp[o+2]+(t[o+2]-tp[o+2])*k;
      if(pinned[i]){p[o]=x[o]=tx;p[o+1]=x[o+1]=ty;p[o+2]=x[o+2]=tz;continue;}
      const vx=(x[o]-p[o])*damp,vy=(x[o+1]-p[o+1])*damp,vz=(x[o+2]-p[o+2])*damp;p[o]=x[o];p[o+1]=x[o+1];p[o+2]=x[o+2];
      /* wind presses on the face of the cloth */
      const wn=(wx*nn[o]+wy*nn[o+1]+wz*nn[o+2])*h*h;
      x[o]+=vx+wx*h*h*.5+nn[o]*wn+(tx-x[o])*mem;x[o+1]+=vy-grav+wy*h*h*.5+nn[o+1]*wn+(ty-x[o+1])*mem;x[o+2]+=vz+wz*h*h*.5+nn[o+2]*wn+(tz-x[o+2])*mem;}
    const its=mobile?2:3,kb=Math.min(.6,feel.bend*(.4+1.7*c.stiffness));
    for(let it=0;it<its;it++){
      for(let e=0;e<ne;e++){const ia=ea[e],ib=eb[e],a=ia*3,b=ib*3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9,r=el[e];
        /* cloth resists stretch hard and compression softly: that difference is what makes folds */
        const s=(l>r?.92:.28)*(l-r)/l,pa=pinned[ia],pb=pinned[ib];if(pa&&pb)continue;const wa=pa?0:pb?1:.5,wb=pb?0:pa?1:.5;
        x[a]+=dx*s*wa;x[a+1]+=dy*s*wa;x[a+2]+=dz*s*wa;x[b]-=dx*s*wb;x[b+1]-=dy*s*wb;x[b+2]-=dz*s*wb;}
      if(it===0)for(let e=0;e<nbend;e++){const ia=ba[e],ib=bb[e],a=ia*3,b=ib*3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-9,s=kb*(l-bl[e])/l*.5;
        if(!pinned[ia]){x[a]+=dx*s;x[a+1]+=dy*s;x[a+2]+=dz*s;}if(!pinned[ib]){x[b]-=dx*s;x[b+1]-=dy*s;x[b+2]-=dz*s;}}
    }
    for(let i=0;i<n;i++){if(pinned[i])continue;const o=i*3,sx=(t[o]-tp[o])*(k-1),sy=(t[o+1]-tp[o+1])*(k-1),sz=(t[o+2]-tp[o+2])*(k-1);
      const tx=t[o]+sx,ty=t[o+1]+sy,tz=t[o+2]+sz;let dx=x[o]-tx,dy=x[o+1]-ty,dz=x[o+2]-tz;const d2=dx*dx+dy*dy+dz*dz,R=reach[i];
      if(d2>R*R){const s=R/Math.sqrt(d2);x[o]=tx+dx*s;x[o+1]=ty+dy*s;x[o+2]=tz+dz*s;}
      /* everything the particle was not fitted over */
      const li=limb[i];for(const q of caps){if(q.group===li||(li===0&&q.group>2&&!g.skirt)||(li>2&&q.group<3&&!g.skirt))continue;if(li>2&&q.group>2&&!g.skirt)continue;
        const ex=q.E.x-q.A.x,ey=q.E.y-q.A.y,ez=q.E.z-q.A.z,ux=x[o]-q.A.x,uy=x[o+1]-q.A.y,uz=x[o+2]-q.A.z,T=(ux*ex+uy*ey+uz*ez)/q.l2;if(T<.12||T>1)continue;
        const nx=ux-ex*T,ny=uy-ey*T,nz=uz-ez*T,dd=nx*nx+ny*ny+nz*nz,rr=q.r*(g.skirt?1.16:1)+.006;if(dd<rr*rr&&dd>1e-10){const D=Math.sqrt(dd),s=Math.min(.012,(rr-D))/D;x[o]+=nx*s;x[o+1]+=ny*s;x[o+2]+=nz*s;}}
      const nx=nn[o],ny=nn[o+1],nz=nn[o+2],d=(x[o]-cc[o]-sx)*nx+(x[o+1]-cc[o+1]-sy)*ny+(x[o+2]-cc[o+2]-sz)*nz,fl=floor[i];
      if(d>g.roof[i]){const s=(d-g.roof[i])*.6;x[o]-=nx*s;x[o+1]-=ny*s;x[o+2]-=nz*s;}
      if(d<fl&&!(g.skirt&&g.gap[i]>.09)){const s=fl-d;x[o]+=nx*s;x[o+1]+=ny*s;x[o+2]+=nz*s;
        /* friction against the moving skin */
        const mu=.55,ux=(t[o]-tp[o])*h*g.rate,uy=(t[o+1]-tp[o+1])*h*g.rate,uz=(t[o+2]-tp[o+2])*h*g.rate;let vx=x[o]-p[o]-ux,vy=x[o+1]-p[o+1]-uy,vz=x[o+2]-p[o+2]-uz;const vn=vx*nx+vy*ny+vz*nz;vx-=vn*nx;vy-=vn*ny;vz-=vn*nz;p[o]+=vx*mu;p[o+1]+=vy*mu;p[o+2]+=vz*mu;}
    }
  }
  function write(g){
    const {n,x,t,M,d,det,off,ci,cw,np,W,NA,ftri,dw,nD,deg,adj,s:S}=g;
    /* fail safe: a point the solver lost goes back to the fitted garment, so cloth can never open up */
    for(let i=0;i<n*3;i++){const v=x[i]-t[i];if(v>-2&&v<2)d[i]=v;else{const o=i-i%3;for(let c=0;c<3;c++){x[o+c]=g.p[o+c]=t[o+c];d[o+c]=0;}}}
    /* one light smoothing pass over the drawn offsets: the solver keeps its folds, the surface loses edge-length noise */
    for(let i=0;i<n;i++){const a=deg[i],b=deg[i+1],m=b-a,o=i*3;if(!m||g.pinned[i]){S[o]=x[o];S[o+1]=x[o+1];S[o+2]=x[o+2];continue;}let X=0,Y=0,Z=0;for(let k=a;k<b;k++){const j=adj[k]*3;X+=d[j];Y+=d[j+1];Z+=d[j+2];}const w=.6/m;S[o]=t[o]+d[o]*.4+X*w;S[o+1]=t[o+1]+d[o+1]*.4+Y*w;S[o+2]=t[o+2]+d[o+2]*.4+Z*w;}
    /* joints that fold hard (armpit, groin) crease the skin itself: relax the sheet there so it bridges the crease */
    for(let it=0;it<2;it++)for(const i of g.soft){const a=deg[i],b=deg[i+1],m=b-a;if(m<3)continue;let X=0,Y=0,Z=0;for(let k=a;k<b;k++){const j=adj[k]*3;X+=S[j];Y+=S[j+1];Z+=S[j+2];}const o=i*3,w=g.softW[i];S[o]+=(X/m-S[o])*w;S[o+1]+=(Y/m-S[o+1])*w;S[o+2]+=(Z/m-S[o+2])*w;}
    {const e=g.seam,T=g.seamT;for(let it=0;it<10;it++){const lam=it%2?-.52:.5;for(let k=0;k<e.length;k+=3){const o=e[k]*3,a=e[k+1]*3,b=e[k+2]*3;for(let c=0;c<3;c++)T[k+c]=S[o+c]+lam*((S[a+c]-t[a+c]+S[b+c]-t[b+c])*.5-(S[o+c]-t[o+c]));}for(let k=0;k<e.length;k+=3){const o=e[k]*3;S[o]=T[k];S[o+1]=T[k+1];S[o+2]=T[k+2];}}}
    for(let i=0;i<np;i++){let X=0,Y=0,Z=0;for(let k=off[i];k<off[i+1];k++){const s=ci[k]*3,w=cw[k];X+=S[s]*w;Y+=S[s+1]*w;Z+=S[s+2]*w;}
      if(det){const m=ci[off[i]]*12,a=det[i*3],b=det[i*3+1],c=det[i*3+2];X+=M[m]*a+M[m+1]*b+M[m+2]*c;Y+=M[m+4]*a+M[m+5]*b+M[m+6]*c;Z+=M[m+8]*a+M[m+9]*b+M[m+10]*c;}
      W[i*3]=X;W[i*3+1]=Y;W[i*3+2]=Z;}
    NA.fill(0);for(let t=0;t<ftri.length;t+=3){const a=ftri[t]*3,b=ftri[t+1]*3,c=ftri[t+2]*3,ux=W[b]-W[a],uy=W[b+1]-W[a+1],uz=W[b+2]-W[a+2],vx=W[c]-W[a],vy=W[c+1]-W[a+1],vz=W[c+2]-W[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      NA[a]+=nx;NA[a+1]+=ny;NA[a+2]+=nz;NA[b]+=nx;NA[b+1]+=ny;NA[b+2]+=nz;NA[c]+=nx;NA[c+1]+=ny;NA[c+2]+=nz;}
    const G=g.draw.geometry,P=G.attributes.position,Q=G.attributes.normal,pa=P.array,na=Q.array;
    for(let i=0;i<nD;i++){const w=dw[i]*3,o=i*3,nx=NA[w],ny=NA[w+1],nz=NA[w+2],l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1),un=((g.under?g.under[dw[i]]:0)-(g.lift?g.lift[dw[i]]:0))*l;pa[o]=W[w]-nx*un;pa[o+1]=W[w+1]-ny*un;pa[o+2]=W[w+2]-nz*un;na[o]=nx*l;na[o+1]=ny*l;na[o+2]=nz*l;}
    P.needsUpdate=Q.needsUpdate=true;
  }
  /* call once a frame, after the pose is final */
  function update(dt){
    if(!(dt>=0))dt=0;
    const c=cfg();if(!c.on||tier==='Off'){if(list.length)clear();return false;}
    const k=sig();if(k!==key){build();key=k;acc=0;}
    if(!list.length)return false;const t0=performance.now();
    H.root.updateMatrixWorld(true);const bones=H.skeleton.bones,inv=H.skeleton.boneInverses;for(let i=0;i<bones.length;i++){const m=bm[i]||(bm[i]=new Float64Array(16)),a=bones[i].matrixWorld.elements,b=inv[i].elements;for(let q=0;q<4;q++)for(let r=0;r<3;r++)m[q*4+r]=a[r]*b[q*4]+a[4+r]*b[q*4+1]+a[8+r]*b[q*4+2]+a[12+r]*b[q*4+3];}
    for(const q of caps){const e=bm[q.bone];for(const [s,o] of [[q.a,q.A],[q.b,q.E]])o.set(e[0]*s.x+e[4]*s.y+e[8]*s.z+e[12],e[1]*s.x+e[5]*s.y+e[9]*s.z+e[13],e[2]*s.x+e[6]*s.y+e[10]*s.z+e[14]);q.l2=q.A.distanceToSquared(q.E)||1e-9;}
    acc+=Math.min(dt,.05);let steps=Math.min(mobile?4:6,Math.floor(acc/STEP));acc-=steps*STEP;if(acc>STEP)acc=0;time+=dt;frame++;
    const w=c.wind,gu=w*(5+3*Math.sin(time*1.3)+2*Math.sin(time*3.7+1)),wx=gu*.9,wy=gu*.12*Math.sin(time*2.3),wz=gu*(-.45+.3*Math.sin(time*.9));
    for(const g of list){
      g.tp.set(g.t);skin(g);let far=0;for(let i=0;i<g.n;i+=13)far=Math.max(far,Math.abs(g.t[i*3]-g.tp[i*3])+Math.abs(g.t[i*3+1]-g.tp[i*3+1])+Math.abs(g.t[i*3+2]-g.tp[i*3+2]));
      let s=steps;if(g.fresh||far>.6){g.tp.set(g.t);if(g.fresh||far>1.6){g.x.set(g.t);g.p.set(g.t);s=50;}g.fresh=false;}
      else{const cy=Math.min(1,Math.max(0,1-steps*STEP/Math.max(dt,1/240),1-3.5*Math.max(dt,1/240)/Math.max(far,1e-6)));if(cy>0)for(let i=0;i<g.n*3;i++){const d=(g.t[i]-g.tp[i])*cy;g.x[i]+=d;g.p[i]+=d;g.tp[i]+=d;}} /* slow frames: carry the sheet with the body instead of whipping it */
      g.rate=1/(Math.max(1,s)*STEP);
      for(let i=1;i<=s;i++)step(g,STEP,c,Math.min(1,i/Math.max(1,s)),wx,wy,wz);
      if(!isFinite(g.x[0]+g.x[g.n*3-1])){g.x.set(g.t);g.p.set(g.t);}
      write(g);}
    stats.ms+=(performance.now()-t0-stats.ms)*.1;return true;
  }
  /* a hand on the cloth: pull every particle near a world point by a world offset */
  function push(point,dir,r=.12){for(const g of list)for(let i=0;i<g.n;i++){if(g.pinned[i])continue;const o=i*3,d=Math.hypot(g.x[o]-point.x,g.x[o+1]-point.y,g.x[o+2]-point.z);if(d<r){const k=1-d/r;g.p[o]-=dir.x*k;g.p[o+1]-=dir.y*k;g.p[o+2]-=dir.z*k;}}}
  return {update,clear,push,set gust(v){gust=v;},setTier(t){tier=t;},reset(){for(const g of list)g.fresh=true;},get active(){return list.length>0;},get list(){return list;},stats,cfg,
    /* thumbnails jump between poses: they show the fitted garments, which the skeleton carries */
    fitted(fn){for(const g of list){g.draw.visible=false;g.mesh.layers.enable(0);}try{return fn();}finally{for(const g of list){g.draw.visible=true;g.mesh.layers.disable(0);}}},
    /* the drawn sheets leave the scene while fn runs (GLB export writes the fitted garments, which any rig can wear) */
    async exporting(fn){const l=list.slice();for(const g of l)g.draw.removeFromParent();try{return await fn();}finally{for(const g of l)if(list.includes(g))H.root.add(g.draw);}}};
}
