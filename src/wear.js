/* Wear garment: the Character editor's cloth tee. A controller around the SAME engine the 3D Garments tab uses (garment.js pattern + fit, cloth.js solver, fabric.js materials):
   no second fitting engine. It replaces the old body-cut top (which is skin-tight geometry cut out of the body and cannot hang, fold or move) with the measured tee,
   draped by the position-based cloth solver on the live body, then re-draped when the body or pose changes. The authored top choice is not touched: turning Wear off brings it back.
   State lives in H.S.wear so it is saved with the look, undone with it, and survives reload. Not shared with Studio yet (docs/GARMENTS.md: Wear Garment / Update from 3D are later slices). */
import {draftTee,fitTee,bodyProfile,atlasLayout,drawAtlas,skinTransfer,TEE_DEFAULT} from './garment.js';
import {buildCollider,buildCloth,mergeMeshes,smoothSkin} from './cloth.js';
import {FABRICS,FABRIC_IDS,normalizeFabric,clothParams,createFabricMaterial} from './fabric.js';

const GRAV=4,MAX_FRAMES=150,MIN_FRAMES=50;
export const EASE={Fitted:1.06,Regular:1.14,Relaxed:1.26};
export const WEAR_DEFAULT={on:false,fabric:{preset:'jersey',color:'#d8d4cc'},ease:'Regular',length:0}; /* 0 = auto: .37 x stature, hem at the hip */

export function createWear({THREE,H,bump,toast,onState}){
  let collar=null,neckIdx=null,ribTex=null,mesh=null,fm=null,fit=null,sim=null,raf=0,rest=null,phase='rest',pinMask=null,Minv=null,xb=null,seq=0,timer=0,info={state:'off'},waiters=[];
  const atlas=document.createElement('canvas'),ratlas=document.createElement('canvas');atlas.width=atlas.height=ratlas.width=ratlas.height=1024;let tex=null,rtex=null;
  const W=()=>{const w=Object.assign({},WEAR_DEFAULT,H.S.wear||{});w.fabric=normalizeFabric(w.fabric);if(H.isNude&&H.isNude(H.S))w.on=false;return w;}; /* read-only: absent state is never created by looking at it */
  const params=()=>({...clothParams(W().fabric),gravity:GRAV,iterations:16,limitPasses:10});
  const isPart=c=>c.isSkinnedMesh&&c!==mesh&&['Body','Bottom','Suit'].includes(c.name)&&c.visible!==false;
  /* the body-cut top is hidden while the cloth tee is worn (re-applied after every outfit rebuild through the hook) */
  function hideOld(){H.root.traverse(c=>{if(c.isSkinnedMesh&&c.name==='Top')c.visible=!W().on;});}
  function skinMatrices(inverse){
    H.root.updateMatrixWorld(true);mesh.updateMatrixWorld(true);mesh.skeleton.update();
    const bm=mesh.skeleton.boneMatrices,g=mesh.geometry,si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array,n=g.attributes.position.count,out=new Float32Array(n*16),S=new THREE.Matrix4(),T=new THREE.Matrix4();
    for(let v=0;v<n;v++){S.elements.fill(0);for(let j=0;j<4;j++){const w=sw[v*4+j];if(!w)continue;const o=si[v*4+j]*16;for(let k=0;k<16;k++)S.elements[k]+=bm[o+k]*w;}
      T.multiplyMatrices(mesh.bindMatrixInverse,S).multiply(mesh.bindMatrix);if(inverse)T.invert();out.set(T.elements,v*16);}
    return out;
  }
  function isPosed(){const M=skinMatrices(false),P=mesh.geometry.attributes.position.array,n=P.length/3;let mx=0;
    for(let v=0;v<n;v+=7){const m=v*16,X=P[v*3],Y=P[v*3+1],Z=P[v*3+2];mx=Math.max(mx,Math.abs(M[m]*X+M[m+4]*Y+M[m+8]*Z+M[m+12]-X),Math.abs(M[m+1]*X+M[m+5]*Y+M[m+9]*Z+M[m+13]-Y),Math.abs(M[m+2]*X+M[m+6]*Y+M[m+10]*Z+M[m+14]-Z));}
    return mx>.004;}
  function colliderRest(){const parts=[];H.root.traverse(c=>{if(isPart(c))parts.push({P:c.geometry.attributes.position.array,index:c.geometry.index&&c.geometry.index.array});});const mg=mergeMeshes(parts);return buildCollider(mg.P,mg.index);}
  function colliderPosed(){H.root.updateMatrixWorld(true);const v=new THREE.Vector3(),parts=[];
    H.root.traverse(c=>{if(isPart(c)){c.skeleton.update();const n=c.geometry.attributes.position.count,P=new Float32Array(n*3);for(let i=0;i<n;i++){c.getVertexPosition(i,v);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z;}parts.push({P,index:c.geometry.index&&c.geometry.index.array});}});
    const mg=mergeMeshes(parts);return buildCollider(mg.P,mg.index);}

  /* ---- sewn rib collar: a closed tube following the cloth's neck edge, skinned like the nearest cloth vertices, rebuilt whenever the cloth moves ---- */
  function neckLoop(){const fl=fit.flat,po=fit.pieceOfVertex,d=draftOf,nw=d.measurements.neck/2,out=[];
    for(const [pid,drop] of [["tee.front",d.measurements.neckDrop],['tee.back',2.5]]){const bins=new Map(),L=d.measurements.length;
      for(let v=0;v<po.length;v++){if(po[v]!==pid)continue;const x=fl[v*2]*100,y=fl[v*2+1]*100;if(Math.abs(x)>nw+.01)continue;
        const t=Math.min(1,Math.abs(x)/nw),ny=L-drop*Math.pow(1-t*t,.75);if(Math.abs(y-ny)>.03)continue;const k=Math.round(x/.7);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(v);}
      out.push([...bins.entries()].sort((a,b)=>a[0]-b[0]).map(e=>e[1]));}
    const P=mesh.geometry.attributes.position.array,c=g=>{const q=[0,0,0];g.forEach(v=>{q[0]+=P[v*3];q[1]+=P[v*3+1];q[2]+=P[v*3+2];});return q.map(z=>z/g.length);};
    let [f,b]=out;if(!f.length||!b.length)return null;const df=(a,z)=>Math.hypot(a[0]-z[0],a[1]-z[1],a[2]-z[2]);
    if(df(c(f[f.length-1]),c(b[0]))>df(c(f[f.length-1]),c(b[b.length-1])))b=b.slice().reverse();
    return f.concat(b);}
  function ribMap(){if(ribTex)return ribTex;const cv=document.createElement('canvas');cv.width=64;cv.height=8;const g=cv.getContext('2d');
    for(let x=0;x<64;x++){const t=.5+.5*Math.cos(x/64*Math.PI*2*8);g.fillStyle=`rgb(${Math.round(205+50*t)},${Math.round(205+50*t)},${Math.round(205+50*t)})`;g.fillRect(x,0,1,8);}
    ribTex=new THREE.CanvasTexture(cv);ribTex.wrapS=ribTex.wrapT=THREE.RepeatWrapping;ribTex.repeat.set(6,1);ribTex.colorSpace=THREE.SRGBColorSpace;return ribTex;}
  function updateCollar(){
    if(!mesh||!fit||!neckIdx||neckIdx.length<6){if(collar)collar.visible=false;return;}
    const P=mesh.geometry.attributes.position.array,SI=mesh.geometry.attributes.skinIndex.array,SW=mesh.geometry.attributes.skinWeight.array,n=neckIdx.length,pts=[];
    for(const g of neckIdx){const q=[0,0,0];g.forEach(v=>{q[0]+=P[v*3];q[1]+=P[v*3+1];q[2]+=P[v*3+2];});pts.push(q.map(z=>z/g.length));}
    for(let it=0;it<2;it++){const c=pts.map(p=>p.slice());for(let i=0;i<n;i++){const a=c[(i+n-1)%n],b=c[(i+1)%n];for(let k=0;k<3;k++)pts[i][k]=.5*c[i][k]+.25*(a[k]+b[k]);}}
    const ctr=[0,0,0];pts.forEach(p=>{ctr[0]+=p[0]/n;ctr[1]+=p[1]/n;ctr[2]+=p[2]/n;});
    const crew=W().crewNeck,M=8,pos=new Float32Array(n*M*3),uv=new Float32Array(n*M*2),si=new Uint16Array(n*M*4),sw=new Float32Array(n*M*4),idx=[];
    for(let i=0;i<n;i++){const p=pts[i],nx=p[0]-ctr[0],nz=p[2]-ctr[2],l=Math.hypot(nx,nz)||1,ox=nx/l,oz=nz/l,v0=neckIdx[i][0];
      for(let j=0;j<M;j++){const a=j/M*Math.PI*2,hw=.0032,hh=crew?.006:.0105,cy=crew?.001:.0045;
        const h=Math.cos(a)*hw,v=Math.sin(a)*hh+cy,o=(i*M+j)*3;
        pos[o]=p[0]+ox*h;pos[o+1]=p[1]+v;pos[o+2]=p[2]+oz*h;
        uv[(i*M+j)*2]=i/n;uv[(i*M+j)*2+1]=j/M;for(let k=0;k<4;k++){si[(i*M+j)*4+k]=SI[v0*4+k];sw[(i*M+j)*4+k]=SW[v0*4+k];}
        const a2=(i+1)%n;idx.push(i*M+j,a2*M+j,i*M+(j+1)%M,a2*M+j,a2*M+(j+1)%M,i*M+(j+1)%M);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(idx);g.computeVertexNormals();
    const col=W().fabric.color||'#d8d4cc';
    if(!collar){collar=new THREE.SkinnedMesh(g,new THREE.MeshPhysicalMaterial({color:col,roughness:.9,sheen:1,sheenRoughness:.6,sheenColor:new THREE.Color(col),map:ribMap(),side:THREE.DoubleSide}));
      collar.name='ClothCollar';collar.frustumCulled=false;collar.castShadow=true;collar.receiveShadow=true;collar.bind(H.skeleton,new THREE.Matrix4());H.root.add(collar);}
    else{const o=collar.geometry;collar.geometry=g;o.dispose();collar.material.color.set(col);collar.material.sheenColor.set(col);}
    collar.visible=mesh.visible;bump();}

  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;sim=null;}
  function applySim(){const g=mesh.geometry,P=g.attributes.position,N=g.attributes.normal;
    if(phase==='pose'){sim.writeBind(P.array,Minv,xb);sim.normals(N.array,xb);}else{sim.write(P.array);sim.normals(N.array);}P.needsUpdate=true;N.needsUpdate=true;updateCollar();bump();}
  function finish(){
    const g=mesh.geometry;applySim();
    if(phase==='rest'){const prof=bodyProfile(THREE,H),{sidx,swt}=skinTransfer(prof,g.attributes.position.array);smoothSkin(sim,sidx,swt,2,.5);
      g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(sidx,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(swt,4));
      rest={pos:Float32Array.from(g.attributes.position.array),nrm:Float32Array.from(g.attributes.normal.array),sidx:Uint16Array.from(sidx),swt:Float32Array.from(swt)};}
    g.computeBoundingSphere();updateCollar();
    const r={state:'done',phase,frames:sim.frames,metrics:sim.metrics(),restFrames:info.restFrames};sim=null;raf=0;
    if(phase==='rest'){r.restFrames=r.frames;info=r;if(startPose())return;}
    info=r;bump();onState&&onState(info);const w=waiters;waiters=[];w.forEach(f=>f(info));
  }
  function tick(){raf=0;if(!sim)return;for(let i=0;i<2;i++)sim.step();applySim();info.frames=sim.frames;if(sim.frames>=MAX_FRAMES||(sim.settled&&sim.frames>=MIN_FRAMES)){finish();return;}raf=requestAnimationFrame(tick);}
  function startRest(){
    stop();phase='rest';const g=mesh.geometry,pa=g.attributes.position.array;pinMask=new Uint8Array(g.attributes.position.count);for(let v=0;v<pinMask.length;v++)pinMask[v]=pa[v*3+1]>=fit.report.pinY?1:0;
    sim=buildCloth({pos:Float32Array.from(pa),index:g.index.array,flat:fit.flat,piece:fit.pieceOfVertex},colliderRest(),{pinMask,params:params()});info={state:'draping',phase:'rest',frames:0};onState&&onState(info);raf=requestAnimationFrame(tick);
  }
  function restore(){const g=mesh.geometry;g.attributes.position.array.set(rest.pos);g.attributes.position.needsUpdate=true;g.attributes.normal.array.set(rest.nrm);g.attributes.normal.needsUpdate=true;
    g.attributes.skinIndex.array.set(rest.sidx);g.attributes.skinIndex.needsUpdate=true;g.attributes.skinWeight.array.set(rest.swt);g.attributes.skinWeight.needsUpdate=true;}
  function startPose(){
    stop();if(!rest||!mesh)return false;restore();updateCollar();if(!isPosed()){info={...info,state:'done',phase:'rest'};return false;}
    phase='pose';const g=mesh.geometry,M=skinMatrices(false),Pb=g.attributes.position.array,n=Pb.length/3,P0=new Float32Array(n*3);
    for(let v=0;v<n;v++){const m=v*16,X=Pb[v*3],Y=Pb[v*3+1],Z=Pb[v*3+2];P0[v*3]=M[m]*X+M[m+4]*Y+M[m+8]*Z+M[m+12];P0[v*3+1]=M[m+1]*X+M[m+5]*Y+M[m+9]*Z+M[m+13];P0[v*3+2]=M[m+2]*X+M[m+6]*Y+M[m+10]*Z+M[m+14];}
    Minv=skinMatrices(true);sim=buildCloth({pos:P0,index:g.index.array,flat:fit.flat,piece:fit.pieceOfVertex},colliderPosed(),{pinMask,params:params()});xb=new Float32Array(sim.np*3);
    info={state:'draping',phase:'pose',frames:0,restFrames:info.restFrames};onState&&onState(info);raf=requestAnimationFrame(tick);return true;
  }
  function paint(){const w=W();if(!fit)return;const d=fit.draft||null;
    drawAtlas(atlas.getContext('2d'),draftOf,layoutOf,{fabric:w.fabric,prints:[],images:{},rctx:ratlas.getContext('2d')});
    if(!tex){tex=new THREE.CanvasTexture(atlas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;rtex=new THREE.CanvasTexture(ratlas);rtex.anisotropy=4;}
    tex.needsUpdate=true;rtex.needsUpdate=true;if(fm)fm.apply(w.fabric,{atlasTex:tex,roughTex:rtex});bump();}
  let draftOf=null,layoutOf=null;
  /* fit to the current body and drape. Debounced; a newer request cancels an older one (stale results are dropped by the sequence number). */
  async function build(){
    const my=++seq,w=W();hideOld();
    if(!w.on){stop();if(mesh)mesh.visible=false;if(collar)collar.visible=false;info={state:'off'};onState&&onState(info);bump();return;}
    const prof=bodyProfile(THREE,H),chest=Math.round(prof.chestPerim()/2*100*EASE[w.ease]*10)/10;
    draftOf=draftTee({...TEE_DEFAULT,chest,length:w.length||Math.round((H.S.stature||171)*.37),shoulder:Math.round(Math.max(38,Math.min(60,chest*.88))),sleeve:20,neck:w.crewNeck?14:15,neckDrop:w.crewNeck?5:7});
    const f=fitTee(THREE,H,draftOf,{profile:prof,crewNeck:w.crewNeck});if(my!==seq)return;fit=f;layoutOf=f.layout;neckIdx=null;
    if(!fm)fm=createFabricMaterial(THREE);
    if(!mesh){mesh=new THREE.SkinnedMesh(f.geometry,fm.mat);mesh.name='ClothTee';mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.garment='tee';mesh.bind(H.skeleton,new THREE.Matrix4());H.root.add(mesh);}
    else{stop();const old=mesh.geometry;mesh.geometry=f.geometry;old.dispose();mesh.visible=true;}
    neckIdx=neckLoop();rest=null;paint();startRest();
  }
  const later=(ms=350)=>{clearTimeout(timer);timer=setTimeout(()=>build().catch(e=>{console.error(e);toast&&toast('The cloth tee could not be fitted: '+(e.message||e),4800);}),ms);};
  return {
    async fitNow(){
      clearTimeout(timer);
      await build();
      return this.drapeNow();
    },
    state:W,get info(){return info;},get mesh(){return mesh;},
    set(patch){H.S.wear={...W(),...patch};later(60);},
    /* hooks from human.js: outfit rebuilt (old top reappears), body reshaped (refit), pose changed (re-drape in the pose) */
    onOutfit(){hideOld();},
    onBody(){if(W().on)later(500);},
    onPose(){if(!W().on||!rest||!mesh)return;clearTimeout(timer);timer=setTimeout(()=>{if(!rest)return;startPose()||bump();},250);},
    refresh(){hideOld();later(60);},
    whenDraped:()=>new Promise(ok=>{if(info.state!=='draping')ok(info);else waiters.push(ok);}),
    FABRICS,FABRIC_IDS,
    /* draping needs a frame loop; the test can run it to completion */
    drapeNow(){if(!fit||!mesh)return info;if(raf){cancelAnimationFrame(raf);raf=0;}if(!sim)startRest();cancelAnimationFrame(raf);raf=0;
      for(let ph=0;ph<2&&sim;ph++){while(sim.frames<MAX_FRAMES&&!(sim.settled&&sim.frames>=MIN_FRAMES))sim.step();const was=phase;finish();if(was==='pose'||!sim)break;if(raf){cancelAnimationFrame(raf);raf=0;}}return info;}
  };
}
