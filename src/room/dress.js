// The room's furniture and soft things, modelled in metres: chair, bed, curtains, rug, neon, door, trim.
// Cloth is simulated once (tools/room-cloth.mjs); surfaces are painted by the engine (tools/room-surfaces.mjs).
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),loader=new THREE.TextureLoader();
/* one of the engine-painted surfaces as an ordinary PBR material. `rep` counts tiles across the mesh's own 0..1 uv */
export function surface(name,{rep=[1,1],color=0xffffff,normal=1,...o}={}){
  const t=(k,srgb)=>{const x=loader.load(`assets/room-surf/${name}-${k}.webp`);x.wrapS=x.wrapT=THREE.RepeatWrapping;x.repeat.set(...rep);x.anisotropy=8;if(srgb)x.colorSpace=THREE.SRGBColorSpace;return x};
  const r=t('r');return new THREE.MeshStandardMaterial({color,map:t('c',true),normalMap:t('n'),normalScale:new THREE.Vector2(normal,normal),roughnessMap:r,roughness:1,...o});
}
const std=o=>new THREE.MeshStandardMaterial(o);
/* world-sized uv: one tile per `m` metres on whichever plane a face looks along */
export function boxUV(g,m=1){const p=g.attributes.position,n=g.attributes.normal,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i));const [x,y]=b>=a&&b>=c?[p.getX(i),p.getZ(i)]:a>=c?[p.getZ(i),p.getY(i)]:[p.getX(i),p.getY(i)];u[i*2]=x/m;u[i*2+1]=y/m}g.setAttribute('uv',new THREE.BufferAttribute(u,2));return g}
export const NEON=0xff3a5c;
export function dress(scene,{mat,interactive,WIN}){
  const add=(g,m,x=0,y=0,z=0,p=scene)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
  const rb=(w,h,d,r=.01,s=4)=>new RoundedBoxGeometry(w,h,d,s,Math.min(r,w/2.01,h/2.01,d/2.01));
  const tube=(pts,r,m,p=scene,seg=64,closed=false)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a=>V(...a)),closed),seg,r,10,closed),m,0,0,0,p);
  const steel=std({color:0xb8babd,metalness:1,roughness:.26}),black=std({color:0x17181a,roughness:.55}),rubber=std({color:0x121213,roughness:.9}),white=std({color:0xe9e6df,roughness:.42});
  /* ---- trim: a moulded cornice and a tall skirting, extruded round the room ---- */
  {const run=(pts,m,y,flip)=>{const sh=new THREE.Shape();pts.forEach(([a,b],i)=>i?sh.lineTo(a,b):sh.moveTo(a,b));const gs=[];
      for(const [x,z,len,ry] of [[0,-2.5,6,0],[0,2,6,Math.PI],[-3,-.25,4.5,Math.PI/2],[3,-.25,4.5,-Math.PI/2]]){const g=new THREE.ExtrudeGeometry(sh,{depth:len,bevelEnabled:false,curveSegments:8});g.translate(0,0,-len/2);g.rotateY(-Math.PI/2);g.rotateY(ry);g.translate(x,y,z);gs.push(g)}
      const o=add(mergeGeometries(gs),m);o.material.side=THREE.DoubleSide;void flip;return o};
    const arc=[];for(let i=0;i<=10;i++){const a=i/10*Math.PI/2;arc.push([.02+.075*(1-Math.cos(a)),-.105+.085*Math.sin(a)])}
    run([[0,-.13],[.012,-.13],[.012,-.118],[.02,-.115],...arc,[.105,-.018],[.105,0],[0,0]],std({color:0xd9d5cb,roughness:.7}),3);
    run([[0,0],[.022,0],[.022,.1],[.018,.108],[.018,.118],[.011,.132],[0,.135]],white,0)}
  /* ---- the bed ---- */
  const bed=new THREE.Group();bed.position.set(-2.39,0,.87);scene.add(bed);
  {const oak=mat.wood;const bx=(w,h,d,x,y,z,r=.008)=>{const g=boxUV(rb(w,h,d,r),1.2);return add(g,oak,x,y,z,bed)};
    bx(1.1,.1,2.04,0,.2,0);for(const [x,z] of [[-.47,-.9],[.47,-.9],[-.47,.9],[.47,.9]])bx(.07,.15,.07,x,.075,z);
    for(let i=0;i<9;i++)bx(.075,.62,.03,-.44+i*.11,.6,1.02,.012);bx(1.1,.09,.055,0,.94,1.02,.02);bx(1.1,.06,.05,0,.34,1.02);
    const linen=surface('linen',{rep:[4,4],normal:.8}),g=rb(1,.21,1.9,.06,8);add(boxUV(g,.3),surface('linen',{color:0xf3efe6,normal:.7}),0,.355,0,bed);
    fetch('assets/room-surf/cloth.bin').then(r=>r.arrayBuffer()).then(b=>{const d=new DataView(b);let at=0;
      const piece=()=>{const nx=d.getUint16(at,true),nz=d.getUint16(at+2,true);at+=4;const g=new THREE.PlaneGeometry(1,1,nx-1,nz-1),p=g.attributes.position;for(let i=0;i<nx*nz;i++,at+=6)p.setXYZ(i,d.getInt16(at,true)/1e4,d.getInt16(at+2,true)/1e4,d.getInt16(at+4,true)/1e4);p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();return g};
      const cloth=(g,m,p,sh=true)=>{m.side=THREE.DoubleSide;const o=add(g,m,0,0,0,p);o.castShadow=sh;o.receiveShadow=true;api.late&&api.late(o);return o};
      const flip=g=>{const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}g.computeVertexNormals();return g};
      cloth(flip(piece()),surface('denim',{rep:[5,5],color:0x4d6a86}),bed).name='duvet';cloth(flip(piece()),surface('denim',{rep:[2,4],color:0xc45f35,normal:1.4}),bed).name='throw';
      const cur=piece(),cm=surface('linen',{rep:[3,7],color:0xb9b2a2,normal:.6});for(const [x,s] of [[-2.985,.8],[-1.865,.62]]){const o=cloth(cur,cm,scene);o.position.set(x,2.47,-2.385);o.scale.set(s,1.05,1);o.name='curtain';o.userData.action='blinds'}
      api.ready=true;api.onReady&&api.onReady()});
    /* pillows: a superellipsoid pinched at the seams, with a few stress folds */
    const pillow=(x,y,z,ry,rx,w=.62,d=.4,h=.15,s=0)=>{const g=new THREE.SphereGeometry(1,64,40),p=g.attributes.position;for(let i=0;i<p.count;i++){let a=p.getX(i),b=p.getY(i),c=p.getZ(i);const sg=(v,e)=>Math.sign(v)*Math.abs(v)**e;a=sg(a,.55);c=sg(c,.55);const m=Math.max(Math.abs(a),Math.abs(c)),fat=(1-m**3.2)*.92+.08*(1-m),k=Math.sin(a*9+c*4+s)*Math.sin(c*8-a*3+s)*.05*(m**2);
        p.setXYZ(i,a*w/2*(1-.05*c*c),(Math.sign(b)*fat**.8*.5*(.35+.65*Math.abs(b)**.4)+k)*h,c*d/2*(1-.06*a*a))}g.computeVertexNormals();const o=add(g,linen,x,y,z,bed);o.rotation.set(rx,ry,0,'YXZ');return o};
    pillow(-.2,.56,.69,.05,-.42);pillow(.24,.545,.62,-.16,-.22,.6,.4,.15,2);}
  /* curtain pole and rings, radiator under the window */
  {const pole=add(new THREE.CylinderGeometry(.011,.011,1.6,16),black,-2.24,2.49,-2.385);pole.rotation.z=Math.PI/2;for(const x of [-3.0+.02,-1.44])add(new THREE.SphereGeometry(.02,20,14),black,x,2.49,-2.385);
    const rg=new THREE.TorusGeometry(.017,.0022,8,20);for(let i=0;i<22;i++){const o=add(rg,steel,i<11?-2.97+i*.034:-1.85+(i-11)*.026,2.485,-2.385);o.rotation.y=Math.PI/2-.2}
    const rad=new THREE.Group();rad.position.set(-2.32,.13,-2.43);scene.add(rad);const cols=[];for(let i=0;i<20;i++){const g=rb(.03,.58,.05,.012,3);g.translate(-.41+i*.043,.31,0);cols.push(g)}for(const y of [.05,.57]){const g=new THREE.CylinderGeometry(.018,.018,.87,14);g.rotateZ(Math.PI/2);g.translate(0,y,0);cols.push(g.toNonIndexed())}
    add(mergeGeometries(cols.map(g=>g.index?g.toNonIndexed():g)),white,0,0,0,rad);add(new THREE.CylinderGeometry(.013,.013,.22,12),steel,.46,-.05,0,rad);const v=add(new THREE.CylinderGeometry(.024,.02,.06,18),white,.46,.08,0,rad);void v}
  /* ---- the chair: a moulded shell on a five-star base ---- */
  function chair(g){
    const mesh=new THREE.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,64,64);x.fillStyle='#000';for(let j=0;j<4;j++)for(let i=0;i<4;i++){x.beginPath();x.ellipse(i*16+(j%2?8:0),j*16+8,4.4,5.6,0,0,7);x.fill()}return c})());mesh.wrapS=mesh.wrapT=THREE.RepeatWrapping;mesh.repeat.set(26,30);
    const back=new THREE.PlaneGeometry(1,1,28,34),p=back.attributes.position,curve=(u,v)=>{const w=.215*(1-.16*v**2-.1*Math.max(0,-v))*(1-.25*Math.max(0,Math.abs(v)-.85)/.15*Math.abs(u)**4);return [u*w,.845+v*.27,.235-.055*Math.cos(u*1.3)-.035*Math.sin((v+.35)*2.6)+.05*v*v]};
    for(let i=0;i<p.count;i++)p.setXYZ(i,...curve(p.getX(i)*2,p.getY(i)*2));back.computeVertexNormals();const o=add(back,std({color:0x2a2d30,roughness:.72,alphaMap:mesh,alphaTest:.5,side:THREE.DoubleSide}),0,0,0,g);o.userData.solidBake=true;
    const rim=[];for(let i=0;i<72;i++){const a=i/72*Math.PI*2,c=Math.cos(a),s=Math.sin(a),k=1/Math.max(Math.abs(c)**5+Math.abs(s)**5,1e-9)**(1/5);rim.push(curve(c*k,s*k))}tube(rim,.0095,black,g,160,true);
    const spine=[[0,.44,.1],[0,.45,.24],[0,.56,.292],[0,.74,.27],[0,.88,.235]];tube(spine,.021,black,g,40);for(const y of [.72,.9])tube([[-.16,y+.02,.215],[0,y,.25],[.16,y+.02,.215]],.009,black,g,24);
    const s=rb(.49,.085,.47,.04,10),q=s.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i)/.245,z=q.getZ(i)/.235,top=q.getY(i)>0?1:.25;q.setY(i,q.getY(i)-top*.02*Math.exp(-(x*x*2+(z-.1)**2*2))-Math.max(0,-z-.5)*.045);q.setX(i,q.getX(i)*(1-.07*Math.max(0,-z)))}s.computeVertexNormals();
    add(boxUV(s,.3),surface('denim',{color:0x3c4146,normal:1.3}),0,.485,-.015,g);tube([...Array(48)].map((_,i)=>{const a=i/48*Math.PI*2,c=Math.cos(a),n=Math.sin(a),k=1/(Math.abs(c)**7+Math.abs(n)**7)**(1/7);return [c*k*.232,.462-Math.max(0,-n*k-.5)*.04,-.015+n*k*.222]}),.007,black,g,120,true);
    add(rb(.3,.03,.3,.012),black,0,.435,0,g);
    for(const x of [-1,1]){tube([[x*.13,.43,.03],[x*.25,.42,.03],[x*.285,.47,.03],[x*.285,.66,.03]],.014,black,g,30);const a=add(rb(.075,.028,.24,.013,6),rubber,x*.285,.675,-.01,g);a.rotation.x=.03}
    add(new THREE.CylinderGeometry(.027,.027,.2,24),black,0,.33,0,g);add(new THREE.CylinderGeometry(.017,.017,.16,24),steel,0,.17,0,g);add(new THREE.CylinderGeometry(.042,.05,.05,28),black,0,.1,0,g);
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.3,c=Math.cos(a),n=Math.sin(a);const sh=tube([[c*.03,.108,n*.03],[c*.16,.098,n*.16],[c*.285,.074,n*.285]],.017,black,g,18);sh.scale.y=1;for(const k of [-1,1]){const w=add(new THREE.CylinderGeometry(.026,.026,.016,22),rubber,c*.29-n*.014*k,.0265,n*.29+c*.014*k,g);w.rotation.set(Math.PI/2,0,-a+Math.PI/2+.5,'YXZ');w.rotation.set(0,0,0);w.lookAt(w.position.clone().add(V(-n,0,c)));w.rotateX(Math.PI/2)}add(new THREE.SphereGeometry(.021,16,10,0,Math.PI*2,0,Math.PI/2),black,c*.29,.036,n*.29,g)}
  }
  /* ---- neon: one bent glass tube per stroke, on standoffs, with its own transformer ---- */
  const neon=new THREE.Group();neon.position.set(0,2.52,-2.462);scene.add(neon);const neonM=new THREE.MeshBasicMaterial({color:NEON}),offM=std({color:0xd8c9c4,roughness:.2});void offM;
  {const arc=(x,y,rx,ry,a,b,n=14)=>[...Array(n+1)].map((_,i)=>{const t=a+(b-a)*i/n;return [x+Math.cos(t)*rx,y+Math.sin(t)*ry,.03]}),P=Math.PI,h=.075;
    const L=[[[-.44,-h,.03],[-.44,h,.03],...arc(-.375,.02,.055,.062,P*.86,0),[-.32,-h,.03]],arc(-.2,.035,.07,.115,P*.5,P*2.44,34),[[-.225,-.02,.03],[-.17,.095,.03]],[[-.07,-h,.03],[-.07,h,.03]],arc(-.07,.13,.008,.008,0,P*1.8,10),
      [...arc(.085,.042,.052,.036,P*.12,P*1.4,14),...arc(.09,-.04,.055,.038,P*.42,-P*.86,14)],[[.215,.006,.03],[.33,.006,.03],...arc(.272,0,.06,.078,.05,P*1.72,24)]];
    for(const s of L){const o=tube(s,.0068,neonM,neon,Math.max(24,s.length*4));o.userData.glow='neon';for(const e of [s[0],s[s.length-1]]){const c=add(new THREE.CylinderGeometry(.0085,.0085,.03,12),black,e[0],e[1],.018,neon);c.rotation.x=P/2}}
    add(rb(.12,.045,.035,.006),black,.52,-.08,.012,neon);tube([[.47,-.08,.012],[.41,-.1,.01],[.345,-.05,.012]],.0025,rubber,neon);tube([[.58,-.08,.01],[.66,-.13,.006],[.7,-.35,.004],[.7,-.62,.004]],.0028,rubber,neon);
    neon.traverse(o=>{o.userData.action='neon'});interactive.push(neon)}
  /* ---- the rug: printed pile, combed one way ---- */
  {const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.fillStyle='#c9b594';x.fillRect(0,0,1024,1024);
    const ring=(cx,cy,r0,r1,a,b,col)=>{x.fillStyle=col;x.beginPath();x.arc(cx,cy,r1,a,b);x.arc(cx,cy,r0,b,a,true);x.fill()};const P=Math.PI;
    for(const [cx,cy,a] of [[300,512,-P/2],[724,512,P/2]])[['#20333b',560,430],['#b5532c',415,320],['#d39a45',305,225],['#20333b',212,140],['#b5532c',128,0]].forEach(([col,o,i])=>ring(cx,cy,i,o,a+P,a+P*2,col));
    x.globalCompositeOperation='destination-in';x.beginPath();x.arc(512,512,506,0,7);x.fill();
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const base=surface('carpet',{rep:[4.4,4.4],normal:1.6});base.map=t;base.roughness=1;
    const rug=add(new THREE.CircleGeometry(1.1,96),base,.3,.008,-.8);rug.rotation.x=-P/2;rug.rotation.z=.25;rug.receiveShadow=true;rug.userData.noCast=true;rug.name='rug';
    const fz=document.createElement('canvas');fz.width=fz.height=256;const q=fz.getContext('2d');q.fillStyle='#000';q.fillRect(0,0,256,256);const id=q.getImageData(0,0,256,256);let sd=5;const rn=()=>((sd=Math.imul(sd^sd>>>15,2246822519)+0x9e3779b9>>>0)/2**32);for(let i=0;i<256*256;i++){const v=rn()*255;id.data[i*4]=id.data[i*4+1]=id.data[i*4+2]=v}q.putImageData(id,0,0);
    const al=new THREE.CanvasTexture(fz);al.wrapS=al.wrapT=THREE.RepeatWrapping;al.repeat.set(9,9);al.minFilter=THREE.LinearMipmapLinearFilter;const pile=[];
    for(let i=1;i<=7;i++){const m=base.clone();m.normalMap=null;m.roughnessMap=null;m.alphaMap=al;m.alphaTest=.3+.075*i;const k=.5+i*.075;m.color.setRGB(k,k,k);const o=add(new THREE.CircleGeometry(1.1+.001*i,96),m,.3+i*.0004,.008+i*.0017,-.8);o.rotation.copy(rug.rotation);o.receiveShadow=true;o.userData.noCast=o.userData.noBake=true;pile.push(o)}base.color.setRGB(.5,.5,.5);api0.pile=pile}
  /* ---- the door you came in by ---- */
  const door=new THREE.Group();door.position.set(1.56,0,1.985);scene.add(door);
  {const dm=std({color:0xd8d3c6,roughness:.42});const frame=(w,h,d,x,y,z)=>add(boxUV(rb(w,h,d,.006),1),dm,x,y,z);for(const x of [.62,1.62+.02])frame(.09,2.16,.05,x+.0,1.08,1.975);frame(1.12,.09,.05,1.13,2.16,1.975);
    door.position.x=1.6;const L=.92,leaf=(w,h,d,x,y,z,m=dm)=>add(boxUV(rb(w,h,d,.005),1),m,x,y,z,door);leaf(L,2.08,.03,-L/2,1.045,.012);
    for(const [y,h] of [[1.56,.86],[.62,.72]])for(const x of [-.255,-.665]){leaf(.33,h,.012,x,y,-.006);leaf(.27,h-.06,.014,x,y,-.012)}
    const kn=add(new THREE.CylinderGeometry(.026,.026,.008,28),steel,-L+.07,1.02,-.012,door);kn.rotation.x=Math.PI/2;tube([[-L+.07,1.02,-.014],[-L+.07,1.02,-.055],[-L+.1,1.02,-.062],[-L+.19,1.02,-.058]],.0085,steel,door,30)}
  /* ---- the mess that proves somebody lives here ---- */
  {const cab=(pts,r=.0028,m=rubber)=>tube(pts,r,m,scene,90);cab([[-.32,.012,-2.38],[-.5,.006,-2.1],[-.2,.005,-1.72],[.14,.006,-1.95],[.3,.006,-1.6],[.02,.006,-1.42],[-.4,.012,-1.5],[-.62,.03,-1.42]]);cab([[.3,.006,-2.4],[.12,.006,-2.0],[.33,.007,-1.8],[.55,.006,-1.72],[.85,.006,-1.9],[1.02,.006,-2.36]],.0034);
    const strip=new THREE.Group();strip.position.set(-.3,.02,-2.33);strip.rotation.y=.16;scene.add(strip);add(rb(.36,.04,.06,.008),white,0,0,0,strip);for(let i=0;i<5;i++)add(rb(.036,.03,.036,.006),black,-.13+i*.062,.034,0,strip);const red=add(rb(.02,.008,.028,.003),new THREE.MeshBasicMaterial({color:0xff4422}),.155,.021,0,strip);red.userData.noBake=true;
    /* a stack of game cases and one left open */
    const cols=[0x24428c,0x8d1f1f,0x1f1f22,0x2f7a4a,0xc9c4b8,0xb8651f];for(let i=0;i<6;i++){const o=add(rb(.135,.0145,.19,.002,2),std({color:cols[i],roughness:.35}),-1.17+.006*Math.sin(i*4),.0085+i*.0149,-1.3+.004*Math.cos(i*7));o.rotation.y=.35+.16*Math.sin(i*2.3)}
    const mug=add(new THREE.CylinderGeometry(.036,.032,.088,36,1,true),std({color:0xd9a13f,roughness:.3,side:THREE.DoubleSide}),1.52,.775+.002-.077,-.0);mug.visible=false}
  const api=Object.assign(api0,{chair,bed,neon,neonM,door,late:null,ready:false,onReady:null});return api;
}
const api0={};
