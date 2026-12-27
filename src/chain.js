/* Neck chains: real links laid along the line a chain takes on this body. It rests on the back of the neck, goes over the slope of the shoulders and hangs down the chest; every point is found by
   casting onto the current skin (and the top, when worn over it), so a thicker neck gets a longer chain. One skinned mesh: each link takes the bone weights of the skin under it and stays rigid. */
import {METALS} from './jewel.js';
export const CHAINS={cuban:'Cuban link',rope:'Rope',fine:'Fine'},LENGTHS={short:'Collar',mid:'Chest',long:'Long'},PENDANTS={none:'None',disc:'Medallion',cross:'Cross',tag:'Tag'};
const DROP={short:3.55,mid:4.35,long:5.5};
export function createChains({THREE,parent,skeleton,bind,pos,index,skinI,skinW,eyes,cover}){
  const V=THREE.Vector3,made=[];let sig='';
  const mats=new Map(),mat=m=>{if(!mats.has(m)){const d=METALS[m]||METALS.gold;mats.set(m,new THREE.MeshStandardMaterial({color:m==='gold'?'#d9a441':d.color,metalness:d.metal,roughness:.19,envMapIntensity:1.5}));}return mats.get(m);};
  function clear(){for(const m of made){m.parent&&m.parent.remove(m);m.geometry.dispose();}made.length=0;}
  /* outermost hit along one axis: axis 0..2, sign +1 looks for the largest coordinate */
  function caster(over,yLo,yHi){const T=[],add=(P,I)=>{for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;if(Math.max(P[a+1],P[b+1],P[c+1])<yLo||Math.min(P[a+1],P[b+1],P[c+1])>yHi||Math.abs(P[a])>.24)continue;T.push(P[a],P[a+1],P[a+2],P[b],P[b+1],P[b+2],P[c],P[c+1],P[c+2]);}};
    add(pos,index());if(over)for(const g of cover())add(g.attributes.position.array,g.index.array);
    return (ax,sg,u,v)=>{const iu=ax===2?0:0,iv=ax===2?1:2;let best=null;for(let t=0;t<T.length;t+=9){const ux=T[t+iu],uy=T[t+iv],bx=T[t+3+iu]-ux,by=T[t+3+iv]-uy,cx=T[t+6+iu]-ux,cy=T[t+6+iv]-uy,d=bx*cy-by*cx;if(Math.abs(d)<1e-12)continue;const px=u-ux,py=v-uy,s=(px*cy-py*cx)/d,q=(bx*py-by*px)/d;if(s<0||q<0||s+q>1)continue;const z=T[t+ax]+s*(T[t+3+ax]-T[t+ax])+q*(T[t+6+ax]-T[t+ax]);if(best===null||z*sg>best*sg)best=z;}return best;};}
  function path(c,k){const [a,b]=eyes(),em=a.clone().add(b).multiplyScalar(.5),ip=a.distanceTo(b)||.06,yF=em.y-(DROP[c.length]||DROP.mid)*ip-k*.012,hit=caster(!!c.over,yF-.03,em.y-1.95*ip);
    const nx=1.12*ip;let zc=0,n=0;for(let i=0;i<pos.length;i+=3){if(Math.abs(pos[i+1]-(em.y-2.5*ip))<.012&&Math.abs(pos[i])<.09){zc+=pos[i+2];n++;}}zc=n?zc/n:em.z-1.4*ip;
    const yN=hit(1,1,nx,zc)??em.y-3*ip,yB=Math.min(yN+.55*ip,em.y-2.05*ip),P=[],M=26;
    for(let i=-M;i<=M;i++){const x=nx*i/M,y=yF+(yN-yF)*Math.pow(Math.abs(i/M),2.05);const z=hit(2,1,x,y);if(z!=null)P.push(new V(x,y,z));}
    for(let i=M-1;i>-M;i--){const x=nx*i/M,y=yB+(yN-yB)*Math.pow(Math.abs(i/M),2.2);const z=hit(2,-1,x,y);if(z!=null)P.push(new V(x,y,z));}
    return {P,ip,front:new V(0,yF,0)};}
  const geos={cuban:s=>{const g=new THREE.TorusGeometry(.0041*s,.00155*s,8,18);g.scale(1.32,1,1.0);return g;},fine:s=>{const g=new THREE.TorusGeometry(.0013*s,.00042*s,5,10);g.scale(1.5,1,1);return g;},rope:s=>{const g=new THREE.SphereGeometry(.0017*s,8,6);g.scale(1.7,.75,.75);return g;}};
  function build(c,k){
    const {P,ip}=path(c,k);if(P.length<20)return;const s=c.size||1,thick=(c.style==='cuban'?.0030:c.style==='rope'?.0022:.0010)*s;
    /* smooth out the little steps of the skin, then lift the line by half its own thickness */
    let L=P;for(let r=0;r<5;r++)L=L.map((p,i)=>p.clone().multiplyScalar(2).add(L[(i+1)%L.length]).add(L[(i+L.length-1)%L.length]).multiplyScalar(.25));
    const cen=L.reduce((a,p)=>a.add(p),new V()).multiplyScalar(1/L.length),out=(p)=>{const o=new V(p.x-cen.x*0,0,p.z-cen.z);return o.normalize();};
    L=L.map(p=>{const o=out(p);const up=Math.max(0,1-Math.abs(o.z)*1.4);return p.clone().addScaledVector(o,thick*1.15).add(new V(0,up*thick*1.2,0));});
    const curve=new THREE.CatmullRomCurve3(L,true),len=curve.getLength(),pitch=(c.style==='cuban'?.0074:c.style==='rope'?.00125:.0031)*s,n=Math.round(len/pitch),pts=curve.getSpacedPoints(n),parts=[],base=(geos[c.style]||geos.cuban)(s);
    const X=new V(),Y=new V(),Z=new V(),m=new THREE.Matrix4(),tw=new THREE.Matrix4(),pv=[],nv=[],si=[],sw=[],ix=[],bp=base.attributes.position,bn=base.attributes.normal,bi=base.index.array,p=new V(),q=new V();
    const near=o=>{let b=0,bd=1e9;for(let i=0;i<pos.length;i+=3){const dx=pos[i]-o.x,dy=pos[i+1]-o.y,dz=pos[i+2]-o.z,d=dx*dx+dy*dy+dz*dz;if(d<bd){bd=d;b=i/3;}}return b;};
    const put=(geoP,geoN,geoI,mx,vi)=>{const o=pv.length/3;for(let j=0;j<geoP.count;j++){p.fromBufferAttribute(geoP,j).applyMatrix4(mx);q.fromBufferAttribute(geoN,j).transformDirection(mx);pv.push(p.x,p.y,p.z);nv.push(q.x,q.y,q.z);for(let w=0;w<4;w++){si.push(skinI[vi*4+w]);sw.push(skinW[vi*4+w]/255);}}for(let j=0;j<geoI.length;j++)ix.push(geoI[j]+o);};
    let vi=0,fi=0,fy=1e9;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n],z=pts[(i+n-1)%n];X.copy(b).sub(z).normalize();Z.copy(out(a));Z.addScaledVector(X,-Z.dot(X)).normalize();Y.crossVectors(Z,X).normalize();m.makeBasis(X,Y,Z);if(i%(c.style==='rope'?6:2)===0)vi=near(a);if(a.y<fy&&a.z>cen.z){fy=a.y;fi=i;}
      const ang=c.style==='cuban'?.72:c.style==='fine'?(i%2?Math.PI/2:.15):i*.62;m.multiply(tw.makeRotationX(ang));if(c.style==='rope')m.multiply(tw.makeRotationY(.55)).multiply(tw.makeTranslation(0,0,.0009*s));m.setPosition(m.elements[12]+a.x,m.elements[13]+a.y,m.elements[14]+a.z);
      if(c.style==='rope'){const o=new V(0,.0011*s,0).applyAxisAngle(new V(1,0,0),ang);const w=X.clone().multiplyScalar(o.x).addScaledVector(Y,o.y).addScaledVector(Z,o.z);m.elements[12]=a.x+w.x;m.elements[13]=a.y+w.y;m.elements[14]=a.z+w.z;}
      put(bp,bn,bi,m,vi);}
    if(c.pendant&&c.pendant!=='none'){const a=pts[fi],v=near(a),o=new V(0,.12,1).normalize(),R=.0105*(.8+.4*s);const G=[];const T=(g,x,y,z)=>{g.translate(x,y,z);G.push(g);};
      const bail=new THREE.TorusGeometry(.0026,.0008,6,14);bail.rotateY(Math.PI/2);T(bail,0,-.003,0);
      if(c.pendant==='disc'){const g=new THREE.CylinderGeometry(R,R,.0020,36);g.rotateX(Math.PI/2);T(g,0,-.0055-R,0);T(new THREE.TorusGeometry(R,.0010,8,40),0,-.0055-R,.0006);T(new THREE.TorusGeometry(R*.68,.0005,6,32),0,-.0055-R,.0012);const e=new THREE.OctahedronGeometry(R*.34,0);e.scale(1,1,.4);const ei=new THREE.BufferGeometry();ei.setAttribute('position',e.attributes.position);ei.computeVertexNormals();ei.setIndex([...Array(e.attributes.position.count).keys()]);T(ei,0,-.0055-R,.0014);}
      else if(c.pendant==='cross'){T(new THREE.BoxGeometry(.0042,R*2.7,.0024),0,-.005-R*1.35,0);T(new THREE.BoxGeometry(R*1.7,.0042,.0024),0,-.005-R*.85,0);}
      else{T(new THREE.BoxGeometry(R*1.35,R*2.3,.0014),0,-.005-R*1.15,0);T(new THREE.BoxGeometry(R*1.1,R*2.05,.0006),0,-.005-R*1.15,.0009);}
      Y.set(0,1,0);Z.copy(o);X.crossVectors(Y,Z).normalize();Y.crossVectors(Z,X);m.makeBasis(X,Y,Z).setPosition(a.x,a.y,a.z+.0016);for(const g of G){put(g.attributes.position,g.attributes.normal,g.index.array,m,v);g.dispose();}}
    base.dispose();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nv,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.setIndex(ix);
    const o=new THREE.SkinnedMesh(g,mat(c.metal||'gold'));o.name='Chain.'+k;o.bind(skeleton,bind);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;parent.add(o);made.push(o);
  }
  return {set(list,force){const l=(Array.isArray(list)?list:[]).filter(c=>c&&CHAINS[c.style]).slice(0,3),s=JSON.stringify(l)+(l.some(c=>c.over)?cover().map(g=>g.uuid).join():'');if(s===sig&&!force)return;sig=s;clear();l.forEach(build);},meshes:made,dispose:clear};
}
