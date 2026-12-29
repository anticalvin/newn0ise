/* Puts a thing in a character's hand and keeps it there: the grip comes from hold.js, the arms reach for the stance, and a second hand goes to its own place on the thing.
   S.held = {id, hand:'R'|'L', stance, color}. The thing hangs on the wrist bone, so it poses, exports and saves with the person. */
import * as THREE from 'three';
import {handFrame} from './hold.js';import {mainGrip,offGrip} from './gripfit.js';import {applyHand} from './hands.js';import {PROPS,makeProp} from './props.js';
const V=THREE.Vector3,Q=THREE.Quaternion,M4=THREE.Matrix4,v3=a=>new V(...a);
/* p: where the grip is, from the middle of the shoulders, in arm lengths (right-handed; mirrored for the left). dir: the way it points, y: the way the handle goes, x: the way its face looks */
export const STANCES={
  low:{p:[-.06,-.50,.50],dir:[.30,-.72,.62],up:[.1,.6,.75],el:[-.8,-.7,-.5],two:1},aim:{p:[-.05,.27,.80],dir:[0,0,1],up:[0,1,0],el:[-.55,-1,0],two:1},one:{p:[-.24,.27,.88],dir:[.02,0,1],up:[-.12,1,0],el:[-.5,-1,0]},
  shoulder:{butt:[-.27,.10,.15],dir:[.07,-.02,1],up:[0,1,0],el:[-1,-.75,-.1],two:1},
  rest:{p:[-.30,-.30,.44],y:[-.10,.74,-.66],dir:[.25,.6,.7],el:[-.6,-1,-.1]},swing:{p:[-.30,.02,.40],y:[-.26,.86,-.42],dir:[.55,.35,.75],el:[-1,-.45,-.25],two:1},
  guard:{p:[-.05,-.40,.62],y:[.10,.88,.44],dir:[.05,-.45,.89],el:[-.9,-.7,-.3],two:1},guard1:{p:[-.30,-.28,.62],y:[.16,.90,.36],dir:[.1,-.4,.9],el:[-.7,-1,-.2]},
  look:{p:[-.14,-.16,.62],y:[.06,.90,.40],x:[.10,.38,-.90],el:[-.6,-1,-.1]},tuck:{p:[-.52,-.96,.10],y:[0,.05,1],x:[1,0,.04],el:[-.6,0,-1]},open:{p:[-.16,-.42,.60],y:[-1,0,.0],x:[0,1,-.05],el:[-.5,-1,-.4]},
  reach:{p:[-.26,.10,.86],y:[0,1,0],dir:[.12,0,1],el:[-.6,-1,0]},sip:{p:[-.18,-.10,.56],y:[0,1,.03],dir:[.55,0,.83],el:[-.7,-1,-.1]},sing:{p:[-.09,.07,.44],y:[.16,.72,-.68],dir:[.75,.35,.55],el:[-.8,-1,0]},point:{p:[-.46,-.70,.36],y:[.05,-.06,1],dir:[.05,-1,0],el:[-.5,-.2,-1]}
};
export function createHeld({H,root}){
  let cur=null,key='',busy=0;const inv=()=>H.body.skeleton.boneInverses,ix=n=>H.bones.findIndex(b=>b.name===n),restM=n=>inv()[ix(n)].clone().invert(),J0=n=>{const i=ix(n);return i<0?null:new V().setFromMatrixPosition(inv()[i].clone().invert());};
  const main=(si,sw,i)=>{let b=0,w=-1;for(let k=0;k<4;k++){const x=sw.getComponent(i,k);if(x>w){w=x;b=si.getComponent(i,k);}}return b;};
  /* this hand at rest: joints, fingertips and the skin of the palm */
  const HC=new Map();function hand(sd){const at=H.body.geometry.attributes.position,ck=sd+at.version+'/'+at.array[1]+'/'+at.array[at.array.length>>1];if(HC.has(ck))return HC.get(ck);if(HC.size>4)HC.clear();const h=readHand(sd);HC.set(ck,h);return h;}
  function readHand(sd){const J=(f,j)=>{const p=J0(`finger${f}-${j}.${sd}`);return p.toArray();},g=H.body.geometry.attributes,names=H.bones.map(b=>b.name),end={},skin=[],F=handFrame(J);
    for(let i=0;i<g.position.count;i++){const n=names[main(g.skinIndex,g.skinWeight,i)];if(!n.endsWith('.'+sd))continue;const m=/^finger(\d)-(\d)/.exec(n),p=[g.position.getX(i),g.position.getY(i),g.position.getZ(i)];if(m&&m[2]==='3'){const o=J(+m[1],3),d=J(+m[1],2),u=[0,1,2].map(k=>o[k]-d[k]),l=Math.hypot(...u),h=[0,1,2].reduce((a,k)=>a+(p[k]-o[k])*u[k]/l,0);if(!end[m[1]]||h>end[m[1]])end[m[1]]=h;end['d'+m[1]]=u.map(x=>x/l);}
      if(/^(wrist|metacarpal|finger[2-5]-1)/.test(n))skin.push(p);}
    const tip=f=>{const o=J(f,3),h=(end[f]||.022)-.006,d=end['d'+f]||[0,-1,0];return o.map((x,k)=>x+d[k]*h);},size=Math.hypot(...[0,1,2].map(k=>J(3,1)[k]-J0('wrist.'+sd).toArray()[k]))/.092;return{sd,J,F,tip,skin,size};}
  async function set(e,force){const k=e&&PROPS[e.id]?JSON.stringify(e)+H.body.geometry.attributes.position.version:'';if(k===key&&!force)return;key=k;const my=++busy;if(!k){drop();return;}
    const sd=e.hand==='L'?'L':'R',st=PROPS[e.id].how.includes(e.stance)?e.stance:PROPS[e.id].how[0],p=await makeProp(e.id,{color:e.color,open:st==='open'});if(my!==busy){p&&p.dispose();return;}drop();if(!p)return;const d=p.def,tris=p.tris(),h=hand(sd),A=mainGrip(h,tris,d,e.id),S=STANCES[st],o=sd==='R'?'L':'R',B2=S&&S.two&&(p.fore||d.two)?offGrip(hand(o),tris,d,p.fore):null;
    const w=H.bones[ix('wrist.'+sd)],m=inv()[ix('wrist.'+sd)].clone().multiply(A.m);p.group.matrixAutoUpdate=true;m.decompose(p.group.position,p.group.quaternion,p.group.scale);w.add(p.group);cur={p,A,B2,sd,o,S,st};}
  function drop(){if(cur){cur.p.dispose();cur=null;}}
  /* ---- arms: every bone gets the rotation that carries its rest direction and its rest hinge onto the wanted ones ---- */
  const q1=new Q(),e1=new THREE.Euler(),glob=n=>{const i=ix(n);H.bones[i].updateWorldMatrix(true,false);return new M4().copy(root.matrixWorld).invert().multiply(H.bones[i].matrixWorld).multiply(inv()[i]);},rotOf=m=>new Q().setFromRotationMatrix(new M4().extractRotation(m));
  const put=(n,G,P)=>{q1.copy(P).invert().multiply(G);e1.setFromQuaternion(q1,'XYZ');H.setBoneEuler(n,e1.x,e1.y,e1.z);};
  const frame=(u,n)=>{const a=u.clone().normalize(),c=n.clone().addScaledVector(a,-n.dot(a)).normalize();return new M4().makeBasis(a,c,new V().crossVectors(a,c));};
  function reach(sd,Gw,Pw,pole){/* Gw: rotation of the hand, Pw: where the wrist goes */
    const par=glob('clavicle.'+sd),S0=J0('upperarm01.'+sd),E0=J0('lowerarm01.'+sd),W0=J0('wrist.'+sd),S=S0.clone().applyMatrix4(par),a=E0.distanceTo(S0),b=W0.distanceTo(E0),T=Pw.clone().sub(S),d=Math.min(T.length(),(a+b)*.996),u=T.normalize(),W=S.clone().addScaledVector(u,d),x=(a*a-b*b+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-x*x)),pl=pole.clone().addScaledVector(u,-pole.dot(u)).normalize(),E=S.clone().addScaledVector(u,x).addScaledVector(pl,h);
    const u0=E0.clone().sub(S0),f0=W0.clone().sub(E0),u1=E.clone().sub(S),f1=W.clone().sub(E);let n0=new V().crossVectors(u0,new V(0,0,1)),n1=new V().crossVectors(u1,f1);if(n1.lengthSq()<1e-9)n1.crossVectors(u1,new V(0,0,1));/* an elbow bends forwards: its hinge at rest is square to the arm and to straight ahead */
    const Gu=rotOf(frame(u1,n1).multiply(frame(u0,n0).invert())),Gf=rotOf(frame(f1,n1).multiply(frame(f0,n0).invert())),P=rotOf(par);put('upperarm01.'+sd,Gu,P);const hasU2=ix('upperarm02.'+sd)>=0;if(hasU2)H.setBoneEuler('upperarm02.'+sd,0,0,0);put('lowerarm01.'+sd,Gf,Gu);
    /* the turn of the hand is shared: half of it happens along the forearm */
    const D=Gw.clone().multiply(Gf.clone().invert()),ax=f1.clone().normalize(),tw=2*Math.atan2(D.x*ax.x+D.y*ax.y+D.z*ax.z,D.w),t=Math.atan2(Math.sin(tw),Math.cos(tw)),G2=new Q().setFromAxisAngle(ax,t*.62).multiply(Gf);if(ix('lowerarm02.'+sd)>=0){put('lowerarm02.'+sd,G2,Gf);put('wrist.'+sd,Gw,G2);}else put('wrist.'+sd,Gw,Gf);}
  function apply(){if(!cur)return;const {A,B2,sd,o,S,p}=cur,s=sd==='R'?1:-1,mir=a=>new V(a[0]*s,a[1],a[2]);
    const rest=n=>{const q=J0(n);return q;};applyHand(rest,H.setBoneEuler,sd,A.shape);if(!S)return;
    const c=glob('spine01'),R=rotOf(c),SL=J0('upperarm01.L').applyMatrix4(c),SR=J0('upperarm01.R').applyMatrix4(c),O=SL.add(SR).multiplyScalar(.5),L=J0('upperarm01.R').distanceTo(J0('lowerarm01.R'))+J0('lowerarm01.R').distanceTo(J0('wrist.R')),yaw=R;
    /* the frame the thing should have */
    let X,Y,Z;const fwd=S.dir&&mir(S.dir).normalize();if(S.up){Z=fwd.clone().negate();Y=mir(S.up);Y.addScaledVector(Z,-Y.dot(Z)).normalize();}else{Y=mir(S.y).normalize();if(S.x){X=mir(S.x);X.addScaledVector(Y,-X.dot(Y)).normalize();const face=A.m.elements,pal=v3(A.h.F.palm),f=new V(face[0],face[1],face[2]).dot(pal)>0?1:-1;Z=new V().crossVectors(X.multiplyScalar(f),Y);}else{Z=fwd.negate();Z.addScaledVector(Y,-Z.dot(Y)).normalize();}}X=new V().crossVectors(Y,Z);
    const pos=S.butt?mir(S.butt).multiplyScalar(L).addScaledVector(mir(S.dir).normalize(),p.butt||.3):mir(S.p).multiplyScalar(L);const T=new M4().makeBasis(X,Y,Z);T.setPosition(pos);T.premultiply(new M4().makeRotationFromQuaternion(yaw).setPosition(O));
    const go=(h,t,m)=>{const G=t.clone().multiply(m.clone().invert());reach(h,rotOf(G),J0('wrist.'+h).applyMatrix4(G),mir(S.el).multiply(new V(h===sd?1:-1,1,1)).applyQuaternion(yaw));};go(sd,T,A.m);
    if(B2){/* where the thing really ended up: an arm that is too short brings it closer */H.bones[ix('wrist.'+sd)].updateWorldMatrix(true,false);const t=glob('wrist.'+sd).multiply(A.m).multiply(B2.frame);go(o,t,B2.m);applyHand(rest,H.setBoneEuler,o,B2.shape);}}
  return{set,apply,drop,hand,get active(){return cur;}};
}
