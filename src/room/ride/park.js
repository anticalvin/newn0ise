// The places you skate, as real curved surfaces. What you see is what the wheels touch: every solid mesh here is also the collision mesh.
// Units are rider metres; one is 4.5 cm of bedroom, so an 8 cm person rides a table top. Runs without a page (tools/ride-test.mjs).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const S=.045,U=m=>m/S;
export const TABLE={x:U(2.15),y:U(.652),z:U(.1),w:32,d:24.6};
const PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function buildPark(){
  const parts=[],rails=[],hidden=[];
  const T=TABLE;
  /* put a piece somewhere: position, turn about up, and which finish it wears */
  const put=(g,mat,x=0,y=0,z=0,ry=0,o={})=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k);if(ry)q.rotateY(ry);q.translate(x,y,z);parts.push({g:q,mat,solid:o.solid!==false,zone:o.zone||'table'});return q};
  const box=(w,h,d,mat,x,y,z,ry=0,o)=>put(new THREE.BoxGeometry(w,h,d),mat,x,y+h/2,z,ry,o);
  const rail=(pts,name,o={})=>rails.push({pts:pts.map(p=>V(...p)),name,...o});
  const pipe=(pts,r,mat,o={},seg)=>put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),o.closed,'catmullrom',.0),seg||Math.max(2,(pts.length-1)*4),r,14,!!o.closed),mat,0,0,0,0,{solid:false,...o});
  /* a profile [along, up] swept sideways: transitions, banks, kickers. Runs along +x, faces -x */
  const sweep=(prof,w,mat,x,y,z,ry=0,{side='edge',back=true,zone,cap=true}={})=>{
    const n=prof.length,g=new THREE.BufferGeometry(),p=[],ix=[],cols=Math.max(1,Math.round(w/3));
    for(let j=0;j<=cols;j++)for(let i=0;i<n;i++)p.push(prof[i][0],prof[i][1],(j/cols-.5)*w);
    for(let j=0;j<cols;j++)for(let i=0;i<n-1;i++){const a=j*n+i;ix.push(a,a+n,a+1,a+1,a+n,a+n+1)}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();put(g,mat,x,y,z,ry,{zone});
    if(cap){const sh=new THREE.Shape();sh.moveTo(prof[0][0],0);for(const [a,b] of prof)sh.lineTo(a,b);sh.lineTo(prof[n-1][0],0);for(const s of [-1,1]){const q=new THREE.ShapeGeometry(sh);if(s<0){q.scale(1,1,-1);const a=q.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}q.computeVertexNormals()}const c=Math.cos(ry),si=Math.sin(ry),oz=s*w/2;put(q,side,x+si*oz,y,z+c*oz,ry,{zone})}
      if(back){const [bx,bh]=prof[n-1];if(bh>.05){const q=new THREE.PlaneGeometry(w,bh);q.rotateY(PI/2);q.translate(bx,bh/2,0);put(q,side,x,y,z,ry,{zone})}}}
  };
  const at=(x,z,ry,a,b)=>[x+Math.cos(ry)*a+Math.sin(ry)*b,z-Math.sin(ry)*a+Math.cos(ry)*b];
  /* quarter pipe: a true circular transition, then straight up if it is taller than its radius, coping, and a deck to stand on */
  const quarter=(x,y,z,ry,w,H,R,deck,mat='ply',{zone,name='coping'}={})=>{
    const prof=[[-R-.02,0]],top=H>=R?PI/2:Math.acos(1-H/R),n=30;for(let i=0;i<=n;i++){const a=top*i/n;prof.push([-R+R*Math.sin(a),R-R*Math.cos(a)])}
    const lx=prof[prof.length-1][0];if(H>R)prof.push([lx,H]);sweep([...prof],w,mat,x,y,z,ry,{zone,back:false,cap:false});
    const full=[...prof,[lx+.001,H],[lx+deck,H]],sh=new THREE.Shape();sh.moveTo(full[0][0],0);full.forEach(q=>sh.lineTo(...q));sh.lineTo(lx+deck,0);
    for(const s of [-1,1]){const q=new THREE.ShapeGeometry(sh);if(s<0){const a=q.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}}q.computeVertexNormals();const [px,pz]=at(x,z,ry,0,s*w/2);put(q,'edge',px,y,pz,ry,{zone})}
    {const q=new THREE.PlaneGeometry(deck,w);q.rotateX(-PI/2);q.translate(lx+deck/2,H,0);put(q,mat,x,y,z,ry,{zone});const b=new THREE.PlaneGeometry(w,H);b.rotateY(PI/2);b.translate(lx+deck,H/2,0);put(b,'edge',x,y,z,ry,{zone})}
    const a=at(x,z,ry,lx+.02,-w/2),b=at(x,z,ry,lx+.02,w/2);pipe([[a[0],y+H,a[1]],[b[0],y+H,b[1]]],.075,'steel',{zone});rail([[a[0],y+H+.07,a[1]],[b[0],y+H+.07,b[1]]],name,{coping:true});
  };
  const bank=(x,y,z,ry,w,L,h,mat='concrete',curve=t=>t,o={})=>sweep([...Array(17)].map((_,i)=>[L*i/16,h*curve(i/16)]),w,mat,x,y,z,ry,o);
  const ledge=(x,y,z,ry,l,w,h,mat,name,o={})=>{box(l,h,w,mat,x,y,z,ry,o);for(const s of [-1,1]){const a=at(x,z,ry,-l/2,s*(w/2-.03)),b=at(x,z,ry,l/2,s*(w/2-.03));put(new THREE.BoxGeometry(l+.01,.07,.08),'steel',(a[0]+b[0])/2,y+h-.03,(a[1]+b[1])/2,ry,{solid:false,...o});rail([[a[0],y+h+.01,a[1]],[b[0],y+h+.01,b[1]]],name)}};
  /* ---------- the table ---------- */
  const tx=T.x,ty=T.y,tz=T.z;
  /* slab, with a hole-free deck; the pool sits in a raised block */
  {const g=new THREE.PlaneGeometry(T.w,T.d,8,6);g.rotateX(-PI/2);put(g,'slab',tx,ty,tz)}
  for(const [x,z,w,d] of [[0,-T.d/2-.1,T.w+.4,.2],[0,T.d/2+.1,T.w+.4,.2],[T.w/2+.1,0,.2,T.d],[-T.w/2-.1,-3.8,.2,17]])box(w,.3,d,'edge',tx+x,ty-.12,tz+z,0,{solid:false});
  const DH=2.9,D={x0:3.4,x1:16,z0:-12.3,z1:3.4};
  /* the pool: a kidney drawn once, then every ring of the wall is that line stepped inwards */
  {const cx=9.75,cz=-4.7,N=112,R=2.35,ring=[];for(let i=0;i<N;i++){const a=i/N*PI*2,c=Math.cos(a),s=Math.sin(a),bite=1.55*Math.exp(-((a-PI)**2)/.42);ring.push([cx+c*(4.75-bite),cz+s*5.9*(1-.05*c)])}
    const nr=ring.map((p,i)=>{const a=ring[(i+N-1)%N],b=ring[(i+1)%N],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);return [-dz/l,dx/l]});
    const deep=z=>.1+.8*((q=>q*q*(3-2*q))(Math.min(1,Math.max(0,(z-cz+4.2)/8.4))));   // floor height: deep end at the back, shallow at the front
    /* rings step from the lip to the middle; each point drops by how far it really is from the nearest lip, so tight corners never fold over */
    const M=30,VT=.22,mx=cx+.55,p=[],ix=[],far=(x,z)=>{let m=1e9;for(let i=0;i<N;i++){const a=ring[i],b=ring[(i+1)%N],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));m=Math.min(m,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t))}return m};
    ring.forEach(([x,z],i)=>{const reach=Math.hypot(x-mx,z-cz);for(let k=0;k<M;k++){const q=Math.max(0,k-1)/(M-1),d=R*(1-Math.cos(Math.min(1,q/.72)*PI/2))+Math.max(0,q-.72)/.28*(reach-R),t=Math.min(1,d/reach),px=x+(mx-x)*t,pz=z+(cz-z)*t,e=Math.min(R,far(px,pz)),y=k===0?0:VT+Math.sqrt(Math.max(0,R*R-(R-e)**2));p.push(tx+px,ty+DH-y/(VT+R)*(DH-deep(pz)),tz+pz)}});
    for(let i=0;i<N;i++)for(let k=0;k<M-1;k++){const a=i*M+k,b=((i+1)%N)*M+k;ix.push(a,b,a+1,a+1,b,b+1)}
    const c0=p.length/3;p.push(tx+mx,ty+deep(cz),tz+cz);for(let i=0;i<N;i++)ix.push(i*M+M-1,((i+1)%N)*M+M-1,c0);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
    if(g.attributes.normal.getY(c0)<0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t}g.setIndex(ix);g.computeVertexNormals()}put(g,'pool');
    const sh=new THREE.Shape();sh.moveTo(D.x0,-D.z0);sh.lineTo(D.x1,-D.z0);sh.lineTo(D.x1,-D.z1);sh.lineTo(D.x0,-D.z1);const h=new THREE.Path();ring.forEach(([x,z],i)=>i?h.lineTo(x,-z):h.moveTo(x,-z));sh.holes.push(h);
    const d=new THREE.ShapeGeometry(sh);d.rotateX(-PI/2);put(d,'concrete',tx,ty+DH,tz);
    pipe(ring.map(([x,z])=>[tx+x,ty+DH,tz+z]),.085,'stone',{closed:true},N*2);rail(ring.map(([x,z])=>[tx+x,ty+DH+.08,tz+z]),'pool coping',{closed:true,coping:true});
    /* a band of tiles under the coping, the way backyard pools have it */
    const tp=[],ti=[],tn=N*2;for(let i=0;i<=tn;i++){const k=i/2%N,a=Math.floor(k),b=(a+1)%N,t=k-a,x=ring[a][0]*(1-t)+ring[b][0]*t,z=ring[a][1]*(1-t)+ring[b][1]*t,nx=nr[a][0]*(1-t)+nr[b][0]*t,nz=nr[a][1]*(1-t)+nr[b][1]*t;for(const y of [-.06,-.34])tp.push(tx+x+nx*.012,ty+DH+y,tz+z+nz*.012)}
    for(let i=0;i<tn;i++){const a=i*2;ti.push(a,a+1,a+2,a+2,a+1,a+3)}const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));tg.setIndex(ti);tg.computeVertexNormals();put(tg,'tile',0,0,0,0,{solid:false})}
  /* deck block sides */
  const wall=(x0,z0,x1,z1,h,m='edge')=>{const l=Math.hypot(x1-x0,z1-z0),g=new THREE.PlaneGeometry(l,h);put(g,m,tx+(x0+x1)/2,ty+h/2,tz+(z0+z1)/2,Math.atan2(-(z1-z0),x1-x0))};
  wall(D.x1,D.z0,D.x0,D.z0,DH);wall(D.x1,D.z1,D.x1,D.z0,DH);wall(D.x0,D.z0,D.x0,D.z1,DH);
  /* the ways up: a quarter pipe and a bank on the plaza side, a stair set with a handrail and hubbas on the front */
  quarter(tx+D.x0,ty,tz-8.2,0,8.2,DH,2.9,.02,'concrete',{name:'coping'});
  bank(tx+D.x0-5.2,ty,tz-.9,0,4.4,5.2,DH,'concrete',t=>t<.12?t*t/.12*.5:t>.94?1-(1-t)**2/.06*.5*1.0:(t-.06)*1.0);
  {const n=8,run=.46,rise=DH/n,x=tx+9.7,w=5.2,z0=tz+D.z1;for(let i=0;i<n-1;i++)box(w,DH-rise*(i+1),run,'concrete',x,ty,z0+run*(i+.5));
    wall(D.x0,D.z1,9.7-w/2-.9,D.z1,DH);wall(9.7+w/2+.9,D.z1,D.x1,D.z1,DH);
    const len=run*(n-1),top=ty+DH,bot=ty+rise;
    for(const s of [-1,1]){const hx=x+s*(w/2+.45),sh=new THREE.Shape();sh.moveTo(-.9,0);sh.lineTo(-.9,DH+.42);sh.lineTo(.1,DH+.42);sh.lineTo(len+.35,rise+.38);sh.lineTo(len+1.1,rise+.38);sh.lineTo(len+1.1,0);const g=new THREE.ExtrudeGeometry(sh,{depth:.9,bevelEnabled:false});g.translate(0,0,-.45);g.rotateY(-PI/2);put(g,'slab2',hx,ty,z0);
      for(const e of [-.42,.42]){const pts=[[hx+e,top+.44,z0-.9],[hx+e,top+.44,z0+.1],[hx+e,bot+.4,z0+len+.35],[hx+e,bot+.4,z0+len+1.1]];pipe(pts,.03,'steel');rail(pts,'hubba')}}
    const hr=[[x,top+.72,z0-.75],[x,top+.72,z0-.1],[x,bot+.62,z0+len+.35],[x,bot+.62,z0+len+1.0]];pipe(hr,.05,'steel');rail(hr,'handrail');for(const [z,y] of [[z0-.5,top],[z0+len*.5,ty+DH*.53],[z0+len+.7,ty]]){const h=(z<z0?top+.72:z>z0+len?bot+.62:ty+DH*.5+.76)-y;box(.07,h,.07,'steel',x,y,z,0,{solid:false})}}
  /* along the back and the left: the long wall and its little brother */
  quarter(tx-13.4,ty,tz-4.2,PI,16,3.4,3.0,2.58,'ply');
  quarter(tx-4.4,ty,tz-10.4,PI/2,11.6,2.3,2.5,1.88,'ply');
  /* the middle: a funbox with a ledge over it, a flat bar, a manual pad, a long marble ledge */
  {const x=tx-5.4,z=tz-1.4,h=1.05,e=t=>t*t*(3-2*t)*.35+t*.65;box(3.4,h,4.2,'ply',x,ty,z);bank(x-1.7-2.7,ty,z,0,4.2,2.7,h,'ply',e,{back:false});bank(x+1.7+2.7,ty,z,PI,4.2,2.7,h,'ply',e,{back:false});
    ledge(x,ty+h,z-1.55,0,3.4,.8,.42,'stone','funbox ledge');for(const s of [-1,1]){rail([[x-1.7,ty+h+.02,z+s*2.1],[x+1.7,ty+h+.02,z+s*2.1]],'funbox edge');pipe([[x-1.7,ty+h-.01,z+s*2.09],[x+1.7,ty+h-.01,z+s*2.09]],.035,'steel')}}
  {const z=tz+4.6,x0=tx-10.6,x1=tx-3.2,y=ty+.72;pipe([[x0,y,z],[x1,y,z]],.055,'red');rail([[x0,y+.05,z],[x1,y+.05,z]],'flat bar');for(const k of [.08,.92]){const x=x0+(x1-x0)*k;box(.08,.7,.08,'red',x,ty,z,0,{solid:false});box(.5,.03,.5,'red',x,ty,z,0,{solid:false})}}
  ledge(tx-7.6,ty,tz+10.4,0,9.6,1.1,.62,'stone','marble ledge');
  ledge(tx+2.4,ty,tz+8.9,0,5.4,3.2,.34,'slab2','manual pad');
  bank(tx-1.4,ty,tz+4.4,0,2.6,2.2,.95,'ply',t=>t*t*.55+t*.45);
  /* ---------- the drop: orange toy track, off the table, round a loop, over the gap ---------- */
  const TR=1.75,z1=tz+6.65,path=[],zone='track';
  {const x0=tx-T.w/2,L=20.5,H=ty;/* [centre, up] along the ribbon */
    const push=(x,y,z,ux,uy)=>path.push({p:V(x,y,z),u:V(ux,uy,0).normalize()});
    push(x0+2.6,H+.02,z1,0,1);push(x0+.6,H+.02,z1,0,1);const n=46;let last=null;for(let i=1;i<=n;i++){const t=i/n,x=x0+.6-L*t,e=t<.5?2*t*t:1-2*(1-t)**2,y=H*(1-e)+.06;if(last){const dx=x-last[0],dy=y-last[1];push(x,y,z1,dy,-dx)}else push(x,y,z1,0,1);last=[x,y]}
    const xb=x0+.6-L-3,rl=3.7,m=64,shift=TR*2+.55;push(xb+1.5,.06,z1,0,1);for(let i=0;i<=m;i++){const a=i/m*PI*2,k=i/m,e=k*k*(3-2*k);push(xb-Math.sin(a)*rl,.06+rl-Math.cos(a)*rl,z1+shift*e,Math.sin(a),Math.cos(a))}
    const z2=z1+shift;for(const x of [xb-2,xb-6,xb-9])push(x,.06,z2,0,1);
    const kx=xb-9,kl=5.2,kh=2.0;for(let i=1;i<=14;i++){const t=i/14,y=.06+kh*t*t*(1.6-.6*t),dy=kh*(3.2*t-1.8*t*t)/kl;push(kx-kl*t,y,z2,dy,1)}
    path.kick={x:kx-kl,y:.06+kh,z:z2};path.loop={x:xb,y:rl,z:(z1+z2)/2,r:rl};
    const ribbon=(prof,mat,solid)=>{const p=[],ix=[],n=prof.length;for(const q of path)for(const [a,b] of prof)p.push(q.p.x+q.u.x*b,q.p.y+q.u.y*b,q.p.z+a);for(let i=0;i<path.length-1;i++)for(let k=0;k<n-1;k++){const a=i*n+k;ix.push(a,a+1,a+n,a+n,a+1,a+n+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();put(g,mat,0,0,0,0,{solid,zone})};
    ribbon([[TR-.14,0],[-TR+.14,0]],'track',true);ribbon([[-TR,-.06],[TR,-.06]],'track',false);
    for(const s of [-1,1])ribbon((s>0?[[TR,-.06],[TR,.5],[TR-.14,.5],[TR-.14,0]]:[[-TR+.14,0],[-TR+.14,.5],[-TR,.5],[-TR,-.06]]),'track',false);
    /* what holds it up: two clothes pegs on the table, a stack of tapes, and a clamp stand at the loop */
    for(const x of [x0-4.5,x0-9]){const t=(x0+2.8-x)/L,y=H*(1-(t<.5?2*t*t:1-2*(1-t)**2));let h=0,i=0;while(h+.55<y-.15){box(4.2,.54,2.35,['tapeA','tapeB','tapeC'][i%3],x+.12*Math.sin(i*5),h,z1+.1*Math.cos(i*3),.06*Math.sin(i*7),{zone});h+=.55;i++}}
    /* the landing and the far wall, cut from a cardboard box */
    const lx=path.kick.x-17;bank(lx-7.6,0,z2,0,7.4,7.6,2.35,'card',t=>t*t*(3-2*t)*.6+t*.4,{zone,back:true});
    quarter(lx-13.4,0,z2,PI,12,4.4,3.9,1.7,'card',{zone})}
  /* ---------- the floor: whatever was lying around ---------- */
  {const zone='floor',o={zone};
    const f=new THREE.PlaneGeometry(1,1);f.rotateX(-PI/2);f.scale(U(6),1,U(4.5));f.translate(0,0,U(-.25));hidden.push(f.toNonIndexed());
    const book=(x,z,l,w,h,m,ry,y=0)=>{box(l,h,w,m,x,y,z,ry,o);put(new THREE.BoxGeometry(l-.12,h-.16,w-.02),'paper',x+Math.sin(ry)*.08,y+h/2,z+Math.cos(ry)*.08,ry,{solid:false,...o});for(const s of [-1,1]){const a=at(x,z,ry,-l/2,s*w/2),b=at(x,z,ry,l/2,s*w/2);rail([[a[0],y+h+.01,a[1]],[b[0],y+h+.01,b[1]]],'book ledge')}};
    book(-6,4,6.4,4.6,.8,'bookA',.12);book(-5.7,4.1,5.2,3.8,.62,'bookB',.02,.8);
    book(12,1.5,7,1.2,.95,'bookC',-.5);
    /* tapes make a five step */
    for(let i=0;i<5;i++)box(4.2,.36*(5-i),2.35/2.35*.62,['tapeB','tapeA','tapeC'][i%3],-20,0,2+i*.62,0,o);box(4.2,1.8,5.2,'card',-20,0,-.9,0,o);bank(-20,0,-3.5-5.4,-PI/2,4.2,5.4,1.8,'card',t=>t*t*(3-2*t)*.5+t*.5,{zone,back:false});
    {const a=[-20,2.45,1.0],b=[-20,.72,5.6];pipe([[-20,2.45,.1],a,b,[-20,.72,6.4]],.05,'steel',o);rail([[-20,2.5,.1],[-20,2.5,1.0],[-20,.77,5.6],[-20,.77,6.4]],'handrail')}
    /* a steel ruler on two erasers, a pencil on two more */
    {const y=.62,x=2,z=-6.5,r=.3;for(const s of [-1,1]){const [ex,ez]=at(x,z,r,s*4.6,0);box(1.1,y-.05,.6,'eraser',ex,0,ez,r,o)}box(13.3,.045,.62,'ruler',x,y-.045,z,r,{...o,solid:false});for(const s of [-.28,.28]){const a=at(x,z,r,-6.6,s),b=at(x,z,r,6.6,s);rail([[a[0],y+.01,a[1]],[b[0],y+.01,b[1]]],'ruler')}}
    {const x=-8,z=-9,r=-.35,y=.95;const g=new THREE.CylinderGeometry(.14,.14,3.8*2,6);g.rotateZ(PI/2);put(g,'pencil',x,y,z,r,{solid:false,...o});const c=new THREE.ConeGeometry(.14,.55,6);c.rotateZ(PI/2);c.translate(-4.07,0,0);put(c,'ply',x,y,z,r,{solid:false,...o});for(const s of [-1,1]){const [ex,ez]=at(x,z,r,s*2.9,0);box(.6,y-.12,1.1,'eraser',ex,0,ez,r,o)}const a=at(x,z,r,-3.8,0),b=at(x,z,r,3.8,0);rail([[a[0],y+.14,a[1]],[b[0],y+.14,b[1]]],'pencil')}
    /* a real skateboard, upside down on nobody's foot: its deck is the best bank in the house */
    {const x=16,z=-9,r=2.5,L=17.8,W=4.6,pr=[];for(let i=0;i<=24;i++){const t=i/24;pr.push([L*t,.25+2.1*t+(t>.82?(t-.82)**2*24:0)+(t<.1?-(.1-t)*2.2:0)])}sweep(pr,W,'grip',x,0,z,r,{zone,cap:false,back:false});const [wx,wz]=at(x,z,r,L*.78,0);for(const s of [-1,1]){const g=new THREE.CylinderGeometry(.62,.62,.75,28);g.rotateX(PI/2);const [cx,cz]=at(x,z,r,L*.78,s*1.7);put(g,'wheel',cx,.62,cz,r,{solid:false,...o})}box(.9,.9,3.2,'steel',wx,.5,wz,r,{solid:false,...o})}
    /* along the front wall */
    quarter(U(-.35),0,U(1.94)-1.7,-PI/2,26,3.6,3.3,1.66,'card',{zone});
  }
  /* ---------- what only the body of the room gives: things to bump into ---------- */
  for(const [a,b,c,d,h] of [[-2.95,-.17,-1.84,1.9,.58],[-.93,-2.48,-.87,-1.72,.76],[.87,-2.48,.93,-1.72,.76],[-.9,-2.46,-.44,-1.74,.76],[.52,-2.38,.72,-1.92,.46],[-.3,-2.34,0,-2.16,.12],[.21,-1.24,.29,-1.16,.42],[.95,-2.35,1.25,-2.05,.45],[-1.7,-2.3,-1.3,-2,.38],[-2,-2.5,-1.5,-2.1,.8],[-2.8,-.32,-2.4,.08,.45],[-2.85,-1.15,-2.5,-.75,.25],[1.46,.57,1.52,.63,.6],[2.78,.57,2.84,.63,.6],[1.46,-.43,1.52,-.37,.6],[2.78,-.43,2.84,-.37,.6],[2.35,-2.15,2.78,-1.75,.3]]){const g=new THREE.BoxGeometry(U(c-a),U(h),U(d-b));g.translate(U(a+c)/2,U(h)/2,U(b+d)/2);hidden.push(g.toNonIndexed())}
  for(const [x,z,ry] of [[U(-2.96),0,PI/2],[U(2.96),0,-PI/2],[0,U(-2.44),0],[0,U(1.96),PI]]){const g=new THREE.PlaneGeometry(U(7),60);g.rotateY(ry);g.translate(x,30,z);hidden.push(g.toNonIndexed())}
  /* a wire fence between the table and the walls behind it: nobody skates into a two centimetre gap */
  {const H=3.4,run=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),ry=Math.atan2(-(z1-z0),x1-x0),mx=(x0+x1)/2,mz=(z0+z1)/2;const g=new THREE.PlaneGeometry(l,H);put(g,'mesh',mx,ty+H/2+2.7,mz,ry,{solid:false});const w=new THREE.PlaneGeometry(l,44);w.rotateY(ry);w.translate(mx,ty+22,mz);hidden.push(w.toNonIndexed());
      for(let k=0;k<=Math.round(l/4);k++){const t=k/Math.round(l/4);box(.12,H+2.9,.12,'dark',x0+(x1-x0)*t,ty-.1,z0+(z1-z0)*t,0,{solid:false})}for(const y of [2.7,H+2.7])pipe([[x0,ty+y,z0],[x1,ty+y,z1]],.045,'dark',{},1)};
    const b=tz-T.d/2-.05,r=tx+T.w/2+.05;run(tx-T.w/2,b,r,b);run(r,b,r,tz+T.d/2)}
  /* ---------- hand over ---------- */
  const tri=[];for(const p of parts)if(p.solid)tri.push(p.g.attributes.position.array);for(const g of hidden)tri.push(g.attributes.position.array);
  let n=0;for(const t of tri)n+=t.length;const tris=new Float32Array(n);n=0;for(const t of tri){tris.set(t,n);n+=t.length}
  const by=new Map();for(const p of parts){const k=p.mat+'|'+p.zone;by.has(k)?by.get(k).push(p.g):by.set(k,[p.g])}
  const meshes=[...by].map(([k,gs])=>{const [mat,zone]=k.split('|');return {mat,zone,geometry:mergeGeometries(gs)}});
  const kick=path.kick;
  return {tris,rails,meshes,path,table:T,
    spawn:{park:{p:[tx-11,ty,tz+7.4],f:[1,0,0]},free:{p:[U(-.05),0,U(.95)],f:[-.35,0,-1]},mega:{p:[tx-T.w/2+2.4,ty+.05,z1],f:[-1,0,0],v:5.5}},
    letters:[['N',tx+9.75,ty+DH+1.6,tz-4.7],['0',tx-15,ty+3.4+2.2,tz-2.6],['I',path.loop.x,path.loop.y,path.loop.z],['S',kick.x-5,kick.y+2.9,kick.z],['E',tx+9.7,ty+DH+1.7,tz+D.z1+1.4]],
    gaps:[{name:'STAIR SET',a:[tx+6.5,ty+DH-.6,tz+D.z1-9,tx+13,ty+DH+6,tz+D.z1+.4],b:[tx+6,ty-.5,tz+D.z1+3.3,tx+14,ty+.5,tz+13]},{name:'TABLE TO FLOOR',a:[tx-17,ty-1,tz-13,tx+17,ty+9,tz+13],b:[-70,-1,-60,70,4,60],pts:1500},{name:'OVER THE GAP',a:[kick.x-1,kick.y-1,kick.z-3,kick.x+3,kick.y+1.5,kick.z+3],b:[kick.x-30,-1,kick.z-5,kick.x-16.8,3,kick.z+5],pts:900},{name:'DOWN THE TAPES',a:[-23,1,-4,-17,5,1.4],b:[-24,-1,4.9,-16,.6,16]}]};
}
/* rays against the level: triangles in a flat grid of columns. Rays here are short, so only a few columns are ever opened */
export function createHull(tris,cell=2){
  const n=tris.length/9,lo=[1e9,1e9],hi=[-1e9,-1e9];for(let i=0;i<tris.length;i+=3){lo[0]=Math.min(lo[0],tris[i]);hi[0]=Math.max(hi[0],tris[i]);lo[1]=Math.min(lo[1],tris[i+2]);hi[1]=Math.max(hi[1],tris[i+2])}
  const w=Math.ceil((hi[0]-lo[0])/cell)+1,h=Math.ceil((hi[1]-lo[1])/cell)+1,cells=new Map(),big=[],N=new Float32Array(n*3),mark=new Uint32Array(n);let stamp=0;
  const cx=x=>Math.min(w-1,Math.max(0,Math.floor((x-lo[0])/cell))),cz=z=>Math.min(h-1,Math.max(0,Math.floor((z-lo[1])/cell)));
  for(let i=0;i<n;i++){const o=i*9,t=tris,ax=t[o+3]-t[o],ay=t[o+4]-t[o+1],az=t[o+5]-t[o+2],bx=t[o+6]-t[o],by=t[o+7]-t[o+1],bz=t[o+8]-t[o+2];let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const l=Math.hypot(x,y,z);if(l<1e-9)continue;N[i*3]=x/l;N[i*3+1]=y/l;N[i*3+2]=z/l;
    const x0=cx(Math.min(t[o],t[o+3],t[o+6])),x1=cx(Math.max(t[o],t[o+3],t[o+6])),z0=cz(Math.min(t[o+2],t[o+5],t[o+8])),z1=cz(Math.max(t[o+2],t[o+5],t[o+8]));if((x1-x0+1)*(z1-z0+1)>400){big.push(i);continue}
    for(let a=x0;a<=x1;a++)for(let b=z0;b<=z1;b++){const k=b*w+a;cells.has(k)?cells.get(k).push(i):cells.set(k,[i])}}
  /* nearest hit within `max`, from either side; the normal comes back facing the ray */
  function cast(ox,oy,oz,dx,dy,dz,max,out){
    let best=max,id=-1;stamp++;const T=tris;
    const test=i=>{if(mark[i]===stamp)return;mark[i]=stamp;const o=i*9,ax=T[o+3]-T[o],ay=T[o+4]-T[o+1],az=T[o+5]-T[o+2],bx=T[o+6]-T[o],by=T[o+7]-T[o+1],bz=T[o+8]-T[o+2];
      const px=dy*bz-dz*by,py=dz*bx-dx*bz,pz=dx*by-dy*bx,det=ax*px+ay*py+az*pz;if(det>-1e-9&&det<1e-9)return;const q=1/det,sx=ox-T[o],sy=oy-T[o+1],sz=oz-T[o+2],u=(sx*px+sy*py+sz*pz)*q;if(u<-1e-4||u>1.0001)return;
      const rx=sy*az-sz*ay,ry=sz*ax-sx*az,rz=sx*ay-sy*ax,v=(dx*rx+dy*ry+dz*rz)*q;if(v<-1e-4||u+v>1.0001)return;const t=(bx*rx+by*ry+bz*rz)*q;if(t>=0&&t<best){best=t;id=i}};
    const x0=cx(Math.min(ox,ox+dx*max)),x1=cx(Math.max(ox,ox+dx*max)),z0=cz(Math.min(oz,oz+dz*max)),z1=cz(Math.max(oz,oz+dz*max));
    for(let b=z0;b<=z1;b++)for(let a=x0;a<=x1;a++){const c=cells.get(b*w+a);if(c)for(const i of c)test(i)}for(const i of big)test(i);
    if(id<0)return null;const s=N[id*3]*dx+N[id*3+1]*dy+N[id*3+2]*dz>0?-1:1;out=out||{};out.t=best;out.nx=N[id*3]*s;out.ny=N[id*3+1]*s;out.nz=N[id*3+2]*s;out.x=ox+dx*best;out.y=oy+dy*best;out.z=oz+dz*best;return out}
  return {cast,count:n};
}
