/* Piercings, jewellery and teeth: real metallic and enamel geometry, not paint.
   Every item is a mesh parented to the bone that owns the skin under it (the dominant skin bone of the nearest body vertex: head for ear, nose and brow, jaw for the lower lip, a spine bone for the navel),
   so it follows poses and expressions, exports in the GLB under that bone, and is re-seated on the surface after every shape change (landmarks are searched on the CURRENT mesh in eye-distance units,
   so a bigger nose or a longer ear carries its jewellery with it). Items stack: several entries at one landmark step along the ear rim, the lobe or the brow.
   State (all additive, old saves have none): S.piercings = [{id,side,style,metal,size,gem}], S.teeth = {tone,gap,crowd,canine,grill}.
   Limits: items are rigid (they follow the bone, not the soft skin around it), and teeth only show when the mouth opens (Smile, Open mouth, speech). Nothing here is a medical or anatomical model. */
export const METALS={silver:{label:'Silver',color:'#d6d8dc',metal:1,rough:.2},gold:{label:'Gold',color:'#e0b95c',metal:1,rough:.2},rose:{label:'Rose gold',color:'#d99a86',metal:1,rough:.22},black:{label:'Black steel',color:'#232427',metal:.9,rough:.34},titanium:{label:'Titanium',color:'#8c939c',metal:1,rough:.3},bronze:{label:'Bronze',color:'#a8744a',metal:1,rough:.3}};
/* where each piercing goes. sides: both ears etc. levels: how many stacked positions the landmark offers. styles: what can be worn there. */
export const SITES={
  lobe:{label:'Ear lobe',sided:1,levels:3,styles:['stud','hoop','drop']},
  helix:{label:'Ear helix',sided:1,levels:3,styles:['stud','hoop','barbell']},
  tragus:{label:'Tragus',sided:1,levels:1,styles:['stud','hoop']},
  nostril:{label:'Nostril',sided:1,levels:1,styles:['stud','hoop']},
  septum:{label:'Septum',sided:0,levels:1,styles:['hoop','barbell']},
  brow:{label:'Eyebrow',sided:1,levels:2,styles:['barbell','hoop']},
  lip:{label:'Lip',sided:1,levels:1,styles:['stud','hoop']},
  labret:{label:'Below lip',sided:0,levels:1,styles:['stud','hoop']},
  navel:{label:'Navel',sided:0,levels:1,styles:['barbell','hoop','drop']}
};
export const STYLES_ALL=['stud','hoop','barbell','drop'];
export const TEETH_TONES={natural:'#e9e2d0',bright:'#f4f1e8',warm:'#e3d6b8',smoker:'#d2c08f'};

export function createJewel({THREE,root,skeleton,pos,nrm,cav,eyes,body}){
  const V=THREE.Vector3,grp=new THREE.Group();grp.name='Jewellery';
  const items=[],geoCache=new Map(),matCache=new Map();let sig='',teethSig='',teethGroups=[],lastS=null;
  const metalMat=(m,gem)=>{const k=m+'|'+(gem||'');if(matCache.has(k))return matCache.get(k);const d=METALS[m]||METALS.silver,mat=gem?new THREE.MeshPhysicalMaterial({color:gem,roughness:.06,metalness:0,clearcoat:1,ior:1.7,reflectivity:.9,emissive:gem,emissiveIntensity:.08}):new THREE.MeshStandardMaterial({color:d.color,metalness:d.metal,roughness:d.rough,envMapIntensity:1.6});matCache.set(k,mat);return mat;};
  /* ---- the surface under a point, on the current mesh (character space, metres) ---- */
  const bodyN=pos.length/3;
  function nearest(p,maxD=.06){let b=-1,bd=maxD*maxD;for(let i=0;i<bodyN;i++){const dx=pos[i*3]-p.x,dy=pos[i*3+1]-p.y,dz=pos[i*3+2]-p.z,d=dx*dx+dy*dy+dz*dz;if(d<bd){bd=d;b=i;}}return b;}
  const vAt=i=>new V(pos[i*3],pos[i*3+1],pos[i*3+2]),nAt=i=>new V(nrm[i*3],nrm[i*3+1],nrm[i*3+2]).normalize();
  /* ---- landmarks, searched on the mesh in eye-distance units q = (p - eyeMid)/ip, left side = +x ---- */
  function frame(){const [a,b]=eyes();const em=a.clone().add(b).multiplyScalar(.5);return {em,ip:a.distanceTo(b)||.06};}
  function landmarks(){
    const {em,ip}=frame(),Q=i=>[(pos[i*3]-em.x)/ip,(pos[i*3+1]-em.y)/ip,(pos[i*3+2]-em.z)/ip],out={};
    const pick=(cond,score)=>{let b=-1,bs=-1e9;for(let i=0;i<bodyN;i++){const q=Q(i);if(!cond(q))continue;const s=score(q);if(s>bs){bs=s;b=i;}}return b;};
    for(const sg of [1,-1]){const k=sg>0?'L':'R',ear=q=>q[0]*sg>1.25&&q[0]*sg<2.6&&q[2]>-2.1&&q[2]<-.9&&q[1]>-1.2&&q[1]<1.1;
      out['lobe.'+k]=pick(ear,q=>-q[1]);out['helix.'+k]=pick(ear,q=>q[1]);out['tragus.'+k]=pick(q=>ear(q)&&q[1]>-.45&&q[1]<-.1,q=>q[2]);
      out['nostril.'+k]=pick(q=>q[0]*sg>.15&&q[0]*sg<.36&&q[1]<-.68&&q[1]>-1.0&&q[2]>.2,q=>-Math.hypot(q[0]*sg-.29,q[1]+.84)*2+q[2]*.25);
      out['brow.'+k]=pick(q=>q[0]*sg>.72&&q[0]*sg<1.0&&q[1]>.12&&q[1]<.5,q=>q[2]);
      out['lip.'+k]=pick(q=>q[0]*sg>.2&&q[0]*sg<.45&&q[1]<-1.15&&q[1]>-1.55,q=>q[2]-Math.abs(q[1]+1.38)*2);}
    out.septum=pick(q=>Math.abs(q[0])<.07&&q[2]>.35&&q[1]<-.5&&q[1]>-1.0,q=>-q[1]);
    out.labret=pick(q=>Math.abs(q[0])<.07&&q[1]<-1.4&&q[1]>-1.9,q=>q[2]-Math.abs(q[1]+1.55)*1.5);
    /* navel: the deepest concavity on the front midline between the ribs and the pelvis */
    let nb=-1,ns=0;const H0=Math.max(...Array.from({length:bodyN},(_,i)=>pos[i*3+1]));
    for(let i=0;i<bodyN;i++){if(Math.abs(pos[i*3])>.018||pos[i*3+2]<0||pos[i*3+1]<H0*.5||pos[i*3+1]>H0*.66)continue;const c=cav?cav[i]:0;if(c>ns){ns=c;nb=i;}}
    out.navel=nb;return {out,em,ip};
  }
  /* ---- geometry builders (units: metres, item local frame: +Y out of the skin, +Z along the ring axis) ---- */
  const G=(k,f)=>{if(!geoCache.has(k))geoCache.set(k,f());return geoCache.get(k);};
  const ball=r=>G('ball'+r,()=>new THREE.SphereGeometry(r,16,12));
  const torus=(R,r,arc=Math.PI*2)=>G('t'+R+'_'+r+'_'+arc,()=>new THREE.TorusGeometry(R,r,10,36,arc));
  const post=(L,r)=>G('p'+L+'_'+r,()=>new THREE.CylinderGeometry(r,r,L,10));
  const gemG=r=>G('gem'+r,()=>new THREE.OctahedronGeometry(r,1));
  function build(it,site){
    const g=new THREE.Group(),s=it.size||1,mm=.001,mat=metalMat(it.metal),gm=it.gem?metalMat(it.metal,it.gem):null,mesh=(geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=false;g.add(o);return o;};
    const style=it.style;
    if(style==='stud'){mesh(ball(1.7*mm*s),gm||mat,0,1.2*mm*s,0);mesh(post(3*mm,.45*mm),mat,0,-.2*mm,0);mesh(post(.5*mm,1.6*mm*s),mat,0,-1.6*mm,0);}
    else if(style==='hoop'){const R=(site==='helix'||site==='tragus'?4.2:site==='lobe'?7:site==='septum'?4.6:site==='navel'?5.5:3.6)*mm*s,hang=site==='septum'?[0,R,0]:[R,0,0];
      /* a ring that passes through the skin at one point and hangs from it; the small gap sits at the far side */
      const t=mesh(torus(R,.55*mm*s,Math.PI*2*.93),mat,hang[0],hang[1],hang[2]);t.rotation.z=site==='septum'?-Math.PI/2+.2:Math.PI+.2;
      if(gm){mesh(ball(1.3*mm*s),gm,hang[0]*2,hang[1]*2,0);}}
    else if(style==='barbell'){
      if(site==='helix'){const L=6*mm*s;mesh(post(L,.45*mm*s),mat,0,.7*mm,0,0,0,Math.PI/2);mesh(ball(1.4*mm*s),mat,-L/2,.7*mm,0);mesh(ball(1.4*mm*s),gm||mat,L/2,.7*mm,0);}
      else{ /* curved barbell: an arc that dips under the skin, a ball at each end sitting on the surface (brow, navel, septum) */
        const Lc=(site==='brow'?9:site==='navel'?11:8)*mm*s,phi=.62,R=Lc/(2*Math.sin(phi)),c=R*Math.cos(phi);
        const t=mesh(torus(R,.45*mm*s,2*phi),mat,0,c,0);t.rotation.z=-Math.PI/2-phi;
        mesh(ball(1.35*mm*s),mat,R*Math.sin(phi),.2*mm,0);mesh(ball(1.5*mm*s),gm||mat,-R*Math.sin(phi),.2*mm,0);}}
    else if(style==='drop'){mesh(ball(1.5*mm*s),mat,0,1*mm,0);mesh(post(9*mm*s,.35*mm),mat,-4.5*mm*s,0,0,0,0,Math.PI/2);mesh(gemG(1.9*mm*s),gm||mat,-10*mm*s,0,0);}
    return g;
  }
  function placeOne(it,L,idx,count){
    const siteId=it.id,def=SITES[siteId];if(!def)return null;
    const side=it.side||'both',sides=def.sided?(side==='both'?['L','R']:[side==='R'?'R':'L']):[''];const made=[];
    for(const sd of sides){
      const key=def.sided?siteId+'.'+sd:siteId;let vi=L.out[key];if(vi==null||vi<0)continue;
      const sg=sd==='R'?-1:1,lvl=Math.min(def.levels-1,it.level||0),{ip}=L;
      let p=vAt(vi),n=nAt(vi),up=new V(0,1,0);
      /* stacking: step along the landmark's own direction by whole piercing steps (about 0.13 eye-distance) */
      const step=.15*ip*lvl;
      if(siteId==='lobe')p.y+=.18*ip+step;else if(siteId==='helix')p.y-=.1*ip+step;else if(siteId==='brow')p.x-=sg*step*.9;
      const sv=nearest(p,.05);if(sv>=0){p=vAt(sv);n=nAt(sv);}
      let style=it.style||def.styles[0];if(!def.styles.includes(style))style=def.styles[0];
      const g=build({...it,style},siteId);
      /* orientation: +Y along the surface normal; ring axis (+Z) across the normal and up. Ears: normal points sideways, so the hoop hangs below the hole. */
      const y=n.clone();const z=new V().crossVectors(y,up);if(z.lengthSq()<1e-6)z.set(0,0,1);z.normalize();const x=new V().crossVectors(y,z).normalize();
      const m4=new THREE.Matrix4().makeBasis(x,y,z);
      /* flatten the item onto the skin: studs sit on the surface, rings centre on it */
      const pp=p.clone().addScaledVector(n,siteId==='septum'?-.001:.0008);
      if(siteId==='septum'){y.set(0,-1,.15).normalize();z.set(1,0,0);x.crossVectors(y,z).normalize();m4.makeBasis(x,y,z);pp.copy(p).add(new V(0,.0005,-.0005));}
      m4.setPosition(pp);
      const bi=ownerBone(sv>=0?sv:vi);
      items.push({g,m4,bone:bi,vi:sv>=0?sv:vi});made.push(g);
      skeleton.bones[bi].add(g);
    }
    return made;
  }
  /* the bone that owns the skin at a vertex: highest weight */
  let skinI=null,skinW=null;
  function ownerBone(vi){let b=0,w=-1;for(let k=0;k<4;k++){const ww=skinW[vi*4+k];if(ww>w){w=ww;b=skinI[vi*4+k];}}return b;}
  function seat(){ /* bone-local transform = inverse bind * character-space transform (the same maths the skin uses at rest) */
    for(const it of items){const inv=skeleton.boneInverses[it.bone],m=inv.clone().multiply(it.m4);m.decompose(it.g.position,it.g.quaternion,it.g.scale);it.g.updateMatrix();}}
  function clearItems(){for(const it of items){if(it.g.parent)it.g.parent.remove(it.g);}items.length=0;}
  /* ---- teeth: two arches of enamel built from the mouth landmarks ---- */
  function tooth(kind,w,h,d){const k=kind+w.toFixed(4)+h.toFixed(4)+d.toFixed(4);return G('tooth'+k,()=>{const g=new THREE.SphereGeometry(1,14,10);g.scale(w/2,h/2,d/2);
      const p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        /* flatten the cutting edge, narrow the neck; canines taper to a point */
        if(kind==='canine'){const t=(y+h/2)/h;const k2=1-.55*Math.max(0,t-.45);x*=k2;z*=k2;if(t>.9)y+=h*.12*(t-.9);}
        else if(kind==='incisor'){const t=(y+h/2)/h;if(t>.8)y=Math.min(y,h*.5*(.84));x*=1-.12*(1-t);}
        else if(kind==='molar'){if(y>0)y*=.55;}
        p.setXYZ(i,x,y,z);}
      g.computeVertexNormals();return g;});}
  const archPts=(n,wHalf,depth,fall)=>Array.from({length:n},(_,i)=>{const t=(i+.5)/n*2-1,a=t*Math.PI*.46;return {x:Math.sin(a)*wHalf,z:-(1-Math.cos(a))*depth+fall*0,t};});
  /* tooth sizes in metres (width, height, depth) from the midline outwards: central and lateral incisor, canine, two premolars */
  const TOOTH=[[.0086,.0105,.0070,'incisor'],[.0066,.0090,.0064,'incisor'],[.0076,.0102,.0078,'canine'],[.0070,.0080,.0082,'molar'],[.0068,.0074,.0084,'molar']];
  let lowBase=null,upBase=null,lowRef=-1,upRef=-1;
  function buildTeeth(S){
    disposeTeeth();
    const T=S.teeth;if(!T||T.on===false)return;
    const L=landmarks(),{em,ip}=L,sc=ip/.06;
    const tone=new THREE.Color(T.tone&&TEETH_TONES[T.tone]?TEETH_TONES[T.tone]:(T.tone||TEETH_TONES.natural));
    const enamel=new THREE.MeshPhysicalMaterial({color:tone,roughness:.2,metalness:0,clearcoat:.7,clearcoatRoughness:.14,sheen:.25,sheenColor:new THREE.Color('#fff2d8')});
    const grill=T.grill&&METALS[T.grill]?metalMat(T.grill):null,crowd=T.crowd||0,gap=T.gap||0,can=T.canine||0;
    const seed=Math.sin((S.seed||1)*12.9898)*43758.5453,rr=i=>{const v=Math.sin(seed+i*78.233)*43758.5453;return v-Math.floor(v);};
    const mouthY=em.y-1.19*ip,front=em.z+.40*ip,a=.5*ip,b=.6*ip; /* arch: half width and depth */
    const headB=skeleton.bones.find(x=>x.name==='head'),jawB=skeleton.bones.find(x=>x.name==='jaw')||headB;
    teethGroups=[];
    for(const arch of ['up','low']){
      const g=new THREE.Group();g.name='Teeth.'+arch;
      /* march along the arch ellipse by arc length so neighbours touch; x=a sin t, z=-b(1-cos t) */
      const pt=t=>[a*Math.sin(t),-b*(1-Math.cos(t))];let s=0,t=0,prev=pt(0);
      const advance=len=>{let acc=0;while(acc<len&&t<1.4){const nt=t+.004,p=pt(nt);acc+=Math.hypot(p[0]-prev[0],p[1]-prev[1]);prev=p;t=nt;}};
      const hUp=TOOTH[0][1]*sc*1.0;
      for(const side of [1,-1]){
        s=0;t=0;prev=pt(0);let first=true;
        TOOTH.forEach((d,i)=>{
          const arc=arch==='low'&&i<2?.72:1,w=d[0]*sc*arc*(i===2?1+.12*can:1),h=d[1]*sc*(arch==='low'?.86:1)*(i===2?1+.55*can:1),dp=d[2]*sc;
          const gp=(i===0?gap*.0013*sc:gap*.0004*sc),cr=(rr(i*2+(arch==='up'?0:11)+(side>0?0:5))-.5)*crowd;
          advance(w/2+(first?0:0)+gp);const p=pt(t),ang=Math.atan2(Math.cos(t)*a,Math.sin(t)*b); /* tangent direction */
          const m=new THREE.Mesh(tooth(d[3],w,h,dp),grill||enamel);m.castShadow=false;
          const yc=arch==='up'?-.0012*sc+0*h:-.0012*sc-hUp*.5-h*.5+.0016*sc;
          m.position.set(side*p[0]+cr*.0024*sc*side,yc+(i===2?(arch==='up'?-.0014*can*sc:.0012*can*sc):0),p[1]+Math.abs(cr)*.0016*sc);
          m.rotation.y=-side*(Math.PI/2-ang)+cr*.5;m.rotation.z=cr*.3;g.add(m);advance(w/2);first=false;});}
      g.position.set(0,mouthY,front-.007*sc);
      const bone=arch==='up'?headB:jawB,m4=new THREE.Matrix4().compose(g.position,g.quaternion,g.scale);
      g.userData.base=m4.clone();g.userData.bone=skeleton.bones.indexOf(bone);
      const ml=skeleton.boneInverses[g.userData.bone].clone().multiply(m4);ml.decompose(g.position,g.quaternion,g.scale);bone.add(g);teethGroups.push(g);
    }
    /* which mouth vertices drive them under expressions: the centre of each lip */
    const nv=(q0,q1)=>{let bi=-1,bs=1e9;for(let i=0;i<bodyN;i++){const x=(pos[i*3]-em.x)/ip,y=(pos[i*3+1]-em.y)/ip,z=(pos[i*3+2]-em.z)/ip;if(z<.2)continue;const d=Math.hypot(x-q0,y-q1)-z*.02;if(d<bs){bs=d;bi=i;}}return bi;};
    upRef=nv(0,-1.1);lowRef=nv(0,-1.36);
  }
  function disposeTeeth(){for(const g of teethGroups)if(g.parent)g.parent.remove(g);teethGroups=[];}
  /* expressions are GPU morph targets, so rigid items read the morph deltas at their own vertex and follow the lips and cheeks: teeth follow the lip they sit behind */
  function morphAt(vi){const g=body.geometry,arrs=g.morphAttributes.position,inf=body.morphTargetInfluences;const d=new V();if(!arrs||!inf||vi<0)return d;for(let k=0;k<arrs.length;k++){const w=inf[k];if(w)d.x+=arrs[k].array[vi*3]*w,d.y+=arrs[k].array[vi*3+1]*w,d.z+=arrs[k].array[vi*3+2]*w;}return d;}
  function expression(){
    for(const it of items){const d=it.vi>=0?morphAt(it.vi):new V();const m=new THREE.Matrix4().makeTranslation(d.x,d.y,d.z).multiply(it.m4);skeleton.boneInverses[it.bone].clone().multiply(m).decompose(it.g.position,it.g.quaternion,it.g.scale);it.g.updateMatrix();}
    for(const g of teethGroups){const ref=g.name==='Teeth.up'?upRef:lowRef,d=morphAt(ref),m=new THREE.Matrix4().makeTranslation(d.x,d.y*1.0,d.z).multiply(g.userData.base);skeleton.boneInverses[g.userData.bone].clone().multiply(m).decompose(g.position,g.quaternion,g.scale);g.updateMatrix();}
  }
  /* ---- public ---- */
  function set(S,init){lastS=S;skinI=init&&init.skinI||skinI;skinW=init&&init.skinW||skinW;
    const list=(S.piercings||[]).filter(p=>p&&SITES[p.id]);
    /* stacked levels: the n-th item at one site goes one step further along the landmark */
    const seen={};const withLvl=list.map(p=>{const k=p.id+'|'+(p.side||'both');const lv=seen[k]||0;seen[k]=lv+1;return {...p,level:lv};});
    const s=JSON.stringify(withLvl);
    if(s!==sig){sig=s;clearItems();if(withLvl.length){const L=landmarks();withLvl.forEach((it,i)=>placeOne(it,L,i,withLvl.length));seat();}}
    const ts=JSON.stringify(S.teeth||null)+S.seed;if(ts!==teethSig){teethSig=ts;disposeTeeth();if(S.teeth&&S.teeth.on!==false)buildTeeth(S);}
  }
  function update(){ /* the body changed shape: find the landmarks again on the new surface */
    if(!lastS)return;const list=(lastS.piercings||[]).filter(p=>p&&SITES[p.id]);if(list.length){sig='';}
    if(lastS.teeth&&lastS.teeth.on!==false)teethSig='';
    set(lastS);
  }
  return {set,update,expression,group:grp,sites:SITES,get count(){return items.length;},dispose(){clearItems();disposeTeeth();}};
}
