import * as THREE from 'three';

// A wall-mounted bedroom mini-hoop, in room metres. Physics and artwork
// share these dimensions; all ball motion uses a single fixed step.
export const HOOP=Object.freeze({x:2.2,y:2.10,z:-2.16,r:.145,tube:.009,ball:.063,boardZ:-2.41,boardW:.66,boardH:.47,boardY:2.27});
const DT=1/240,G=9.81,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const START=new THREE.Vector3(1.35,1.46,.43);
const R=HOOP.ball, RIM=new THREE.Vector3(HOOP.x,HOOP.y,HOOP.z);
const AABBS=[
  // rear board, desk top and CRT enclosure: prevent rolling through furniture
  [HOOP.x-HOOP.boardW/2,HOOP.boardY-HOOP.boardH/2,HOOP.boardZ-.018,HOOP.x+HOOP.boardW/2,HOOP.boardY+HOOP.boardH/2,HOOP.boardZ+.018],
  [-.95,.74,-2.5,.95,.775,-1.7],[-.25,.775,-2.43,.25,1.19,-1.91]
];
function mesh(parent,geo,mat,x=0,y=0,z=0){
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
const material=(color,roughness=.75,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
export function createBasketball(scene,{onScore=()=>{},onShot=()=>{},onBounce=()=>{}}={}){
  const root=new THREE.Group();root.name='Desk mini basketball hoop';scene.add(root);
  const white=material(0xe9e4d8,.44),edge=material(0x252827,.43),orange=material(0xd55623,.38,.35),rope=material(0xd9d6c7,.96);
  const box=(w,h,d,m,x,y,z)=>mesh(root,new THREE.BoxGeometry(w,h,d),m,x,y,z);
  const board=box(HOOP.boardW,HOOP.boardH,.032,white,HOOP.x,HOOP.boardY,HOOP.boardZ);
  const front=HOOP.boardZ+.017, bottom=HOOP.boardY-HOOP.boardH/2;
  for(const s of [-1,1]){
    box(.017,HOOP.boardH,.007,edge,HOOP.x+s*(HOOP.boardW-.017)/2,HOOP.boardY,front);
    box(HOOP.boardW,.017,.007,edge,HOOP.x,HOOP.boardY+s*(HOOP.boardH-.017)/2,front);
    box(.009,.17,.006,orange,HOOP.x+s*.115,bottom+.11,front+.004);
    box(.24,.009,.006,orange,HOOP.x,bottom+.11+s*.085,front+.004);
  }
  box(.11,.085,.08,edge,HOOP.x,HOOP.y-.04,HOOP.boardZ-.048);
  box(.065,.028,.14,orange,HOOP.x,HOOP.y-.02,HOOP.z-.19);
  const rim=mesh(root,new THREE.TorusGeometry(HOOP.r,HOOP.tube,8,48),orange,HOOP.x,HOOP.y,HOOP.z);
  rim.rotation.x=Math.PI/2;
  // Real net silhouette: crossed cords, tighter lower mouth, no expensive cloth.
  const net=new THREE.Group();net.position.copy(RIM);root.add(net);
  for(let i=0;i<12;i++){
    for(const sign of [-1,1]){
      const points=[];
      for(let row=0;row<5;row++){
        const a=(i+sign*row*.47)*Math.PI/6;
        const r=HOOP.r-(HOOP.r-.091)*row/4;
        points.push(new THREE.Vector3(Math.cos(a)*r,-row*.054,Math.sin(a)*r));
      }
      mesh(net,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),8,.0022,4,false),rope);
    }
  }
  const netLip=mesh(net,new THREE.TorusGeometry(.091,.0034,5,36),rope,0,-.217,0);netLip.rotation.x=Math.PI/2;
  root.traverse(o=>o.userData.action='basketball');
  const ball=new THREE.Group();ball.name='Mini basketball';scene.add(ball);
  const leather=material(0xbf612a,.92),seam=material(0x46271d,.95);
  mesh(ball,new THREE.SphereGeometry(R,32,20),leather);
  // Narrow black seams are part of the model, not camera overlays.
  for(let i=0;i<3;i++){
    const ring=mesh(ball,new THREE.TorusGeometry(R-.0009,.0014,5,48),seam);
    if(i===1)ring.rotation.y=Math.PI/2;if(i===2)ring.rotation.x=Math.PI/2;
  }
  ball.traverse(o=>o.userData.action='basketball');
  const velocity=new THREE.Vector3(),normal=new THREE.Vector3(),closest=new THREE.Vector3();
  let active=false,score=0,attempts=0,scored=false,armed=false,acc=0,age=0,rest=0,netHit=0;
  const idle=new THREE.Vector3(.92,R,-1.33);
  ball.position.copy(idle);
  const resetBall=()=>{active=false;ball.position.copy(idle);ball.rotation.set(0,0,0);velocity.set(0,0,0);acc=age=rest=0};
  function shoot({aimX=0,aimY=0,power=.6}={}){
    if(active||![aimX,aimY,power].every(Number.isFinite))return false;
    // Solve a nominal arc. Aim offsets and power change the actual launch
    // vector; there is no steering, target snap, or forced scoring afterward.
    const flight=.90, target=RIM.clone().add(new THREE.Vector3(clamp(aimX,-.85,.85),clamp(aimY,-.7,.7),0));
    velocity.copy(target).sub(START).divideScalar(flight);velocity.y+=.5*G*flight;
    velocity.multiplyScalar(.72+clamp(power,0,1)*(.28/.6));
    ball.position.copy(START);ball.rotation.set(0,0,0);active=true;scored=armed=false;acc=age=rest=0;attempts++;onShot({attempts,score});return true;
  }
  function bounce(n,restitution,kind){
    const v=velocity.dot(n);if(v>=0)return;
    velocity.addScaledVector(n,-(1+restitution)*v);
    if(v<-.8)onBounce(kind,Math.abs(v));
  }
  function hitBox(p,b){
    closest.set(clamp(p.x,b[0],b[3]),clamp(p.y,b[1],b[4]),clamp(p.z,b[2],b[5]));
    normal.copy(p).sub(closest);const d=normal.length();
    if(d>=R)return;
    if(d>1e-8)normal.divideScalar(d);
    else{const ds=[p.x-b[0],p.y-b[1],p.z-b[2],b[3]-p.x,b[4]-p.y,b[5]-p.z],i=ds.indexOf(Math.min(...ds));normal.set(0,0,0);normal.setComponent(i%3,i<3?-1:1);closest.setComponent(i%3,b[i]);}
    p.copy(closest).addScaledVector(normal,R+.00001);bounce(normal,.64,b===AABBS[0]?'backboard':'desk');
  }
  function step(){
    const p=ball.position,oldY=p.y;
    velocity.y-=G*DT;p.addScaledVector(velocity,DT);
    for(const b of AABBS)hitBox(p,b);
    // Sphere vs round tube, using the closest point on the hoop centerline.
    const dx=p.x-HOOP.x,dz=p.z-HOOP.z,dist=Math.hypot(dx,dz);
    if(dist>1e-8){
      closest.set(HOOP.x+dx/dist*HOOP.r,HOOP.y,HOOP.z+dz/dist*HOOP.r);
      normal.copy(p).sub(closest);const d=normal.length(),limit=R+HOOP.tube;
      if(d<limit&&d>1e-8){normal.divideScalar(d);p.copy(closest).addScaledVector(normal,limit+.00001);bounce(normal,.58,'rim');}
    }
    if(p.y>HOOP.y+R)armed=true;
    if(!scored&&armed&&oldY>HOOP.y&&p.y<=HOOP.y&&velocity.y<0&&Math.hypot(p.x-HOOP.x,p.z-HOOP.z)<HOOP.r-HOOP.tube-R){
      score++;scored=true;netHit=1;velocity.multiplyScalar(.82);onScore({score,attempts});
    }
    // Keep all ball bounces inside room; carpet absorbs low-energy rolls.
    for(const [axis,min,max] of [['x',-3+R,3-R],['y',R,3-R],['z',-2.49+R,2-R]]){
      const value=p[axis];if(value<min||value>max){normal.set(0,0,0);normal[axis]=value<min?1:-1;p[axis]=clamp(value,min,max);bounce(normal,axis==='y'&&value<min?.52:.62,axis==='y'&&value<min?'floor':'wall');}
    }
    if(p.y<=R+.003){velocity.x*=Math.exp(-5*DT);velocity.z*=Math.exp(-5*DT);if(Math.abs(velocity.y)<.16)velocity.y=0;}
    ball.rotateX(velocity.z*DT/R);ball.rotateZ(-velocity.x*DT/R);
    age+=DT;rest=velocity.length()<.12?rest+DT:0;
    if(age>=7||rest>.45)resetBall();
  }
  return {root,ball,
    viewPose(){return {pos:new THREE.Vector3(START.x,1.60,.76),look:new THREE.Vector3(HOOP.x,HOOP.y,HOOP.z),fov:49}},
    shoot,shootRay(ray,power=.6){
      // Intersect vertical plane through the rim, using the visible pointer.
      const z=ray.direction.z;if(Math.abs(z)<1e-6)return false;
      const t=(HOOP.z-ray.origin.z)/z;if(t<=0)return false;
      const aim=ray.origin.clone().addScaledVector(ray.direction,t);
      return shoot({aimX:aim.x-HOOP.x,aimY:aim.y-HOOP.y,power});
    },
    tick(dt){const elapsed=clamp(dt,0,.12);netHit=Math.max(0,netHit-elapsed*2.5);net.scale.y=1+Math.sin(netHit*9)*netHit*.08;
      if(!active)return;acc+=elapsed;while(active&&acc>=DT){acc-=DT;step();}},
    reset(){score=attempts=0;resetBall();netHit=0;net.scale.y=1;onShot({score,attempts})},
    get score(){return score},get attempts(){return attempts},get active(){return active}
  };
}
