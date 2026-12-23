// All coordinates below are metres in the Cape Town UTM frame. Models are
// original approximations. Static details share one instanced batch per site.
import * as T from 'three';
const cream=0xf4e7cc,steel=0x354453,blue=0x15649b,glass=0x183448,red=0xc03526,yellow=0xffb81a;
const cargo=[0xa33925,0xcabf9c,0x34716e,0x243f66,0xb26c33,0x537993];
const V=(x,y,z)=>new T.Vector3(x,y,z);
const add=(group,mesh,x,y,z)=>{group.add(mesh);mesh.position.set(x,y,z);return mesh;};
function batch(group,build){
  const boxes=[];
  const box=(x,y,z,sx,sy,sz,c,yaw=0,roll=0,pitch=0)=>{
    const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'));
    boxes.push([new T.Matrix4().compose(V(x,y,z),q,V(sx,sy,sz)),c]);
  };
  build(box);
  if(!boxes.length)return;
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.78}),boxes.length);
  boxes.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));});
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
}
function sign(group,label,x,y,z,width,yaw=0){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
  const c=canvas.getContext('2d');c.fillStyle='#092941';c.fillRect(0,0,1024,128);
  c.fillStyle='#ffc340';c.fillRect(0,118,1024,10);
  c.fillStyle='white';c.font='bold 80px sans-serif';c.textAlign='center';c.fillText(label,512,89,960);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const panel=new T.Mesh(new T.PlaneGeometry(width,width/8),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
  add(group,panel,x,y,z).rotation.y=yaw;
}
function vessel(parent,x,z,yaw,liner=false){
  const g=add(parent,new T.Group(),x,0,z);g.rotation.y=yaw;
  const shape=new T.Shape();
  shape.moveTo(-13,-77);shape.lineTo(13,-77);shape.lineTo(15,47);
  shape.quadraticCurveTo(15,66,0,86);shape.quadraticCurveTo(-15,66,-15,47);shape.closePath();
  const hull=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:10,bevelSize:1,bevelThickness:1}),new T.MeshStandardMaterial({color:liner?cream:glass}));
  add(g,hull,0,-3,0).rotation.x=-Math.PI/2;
  batch(g,b=>{
    b(0,1,0,30,1.8,132,liner?blue:red);
    if(liner){
      for(let i=0;i<7;i++){
        b(0,9+i*3,0,26-i*.8,3,121-i*5,cream);
        b(0,9+i*3,0,26.3-i*.8,1.45,120-i*5,glass);
      }
      b(0,32,26,9,12,11,red);
      for(let i=-4;i<=4;i++)for(const s of [-1,1])b(s*14.3,14,i*11,3,2.7,8,0xf37622);
    }else{
      for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)for(let k=0;k<3+(i*j%2);k++)
        b(i*2.8,9.4+k*2.7,j*12.4-6,2.62,2.56,12,cargo[(i*5+j+40+k)%6]);
      b(0,18,59,23,21,12,cream);b(0,27,59,26,2,13,glass);b(0,34,59,.65,16,.65,steel);
    }
  });
  return g;
}
function port(g,tick){
  // Origin on the container quay. Ships face down the channel.
  const dock=add(g,new T.Group(),0,0,0);dock.rotation.y=.48;
  quay(dock);
  const ship=vessel(dock,-94,0,0),liner=vessel(g,-1610,-195,.28,true);
  const outbound=vessel(g,240,-1400,1.2);
  tick.push(t=>{ship.position.y=.25*Math.sin(t);liner.rotation.z=.012*Math.sin(.45*t);outbound.position.x=240+900*Math.sin(t*.01);});
}
/* Durban: the container pier in the bay, a liner at the Point, a ship working the channel and others waiting at anchor off the beachfront.
   The pier, the channel and the roadstead are where they really are; the ships are invented. */
const CHANNEL=[[1700,2790],[2300,2790],[2850,2660],[3060,2540],[3140,2320],[3270,2080],[3440,1945],[3590,1790],[3640,1480],[3900,700],[5200,-400]];
function durbanPort(g,tick){
  const dock=add(g,new T.Group(),1190,0,2950);dock.rotation.y=Math.PI;quay(dock);
  const ship=vessel(dock,-96,40,0),liner=vessel(g,2400,2712,Math.PI/2,true);
  const route=new T.CatmullRomCurve3(CHANNEL.map(([x,z])=>V(x,0,z)),false,'centripetal'),mover=vessel(g,0,0,0),p=V(0,0,0),d=V(0,0,0);
  const waiting=[[6300,1500,.5],[7100,300,.62],[6000,-900,.44],[7700,2300,.56]].map(([x,z,a])=>vessel(g,x,z,a));
  tick.push(t=>{
    // out to sea, then back in, ten minutes each way; it turns round out of sight at the ends
    const u=(t/600)%2,k=u<1?u:2-u,s=u<1?1:-1;route.getPointAt(k,p);route.getTangentAt(k,d);
    mover.position.set(p.x,.2*Math.sin(t*.6),p.z);mover.rotation.y=Math.atan2(-d.x*s,-d.z*s);
    ship.position.y=.12*Math.sin(t*.7);liner.rotation.z=.006*Math.sin(.45*t);
    waiting.forEach((v,i)=>{v.position.y=.5*Math.sin(t*.5+i);v.rotation.z=.014*Math.sin(t*.4+i*2);});
  });
}
function quay(dock){
  batch(dock,b=>{
    b(0,1,0,140,8,520,0x817d72);
    for(let j=0;j<4;j++)b(18+j*14,5.06,0,.3,.08,510,cream);
    for(let i=-9;i<=9;i++)for(let j=0;j<9;j++)for(let k=0;k<2+(i*j%2);k++)
      b(4+j*6,6.4+k*2.76,i*23,3.4,2.67,12,cargo[(i+j*3+k+19)%6]);
    for(let i=-2;i<=2;i++){
      const z=i*91;
      for(const s of [-1,1])for(const u of [-1,1]){
        b(-40+s*17,27,z+u*11,3.5,46,3.5,red,0,s*.11);
        b(-40+s*19,7,z+u*11,6,5,10,steel);
      }
      b(-49,49,z,137,4,6,red);b(-41,63,z,4,27,4,red);
      b(-77,62,z,77,.8,.8,steel,0,.35);b(-13,62,z,64,.8,.8,steel,0,-.43);
      b(-72,44,z,7,5,6,cream);b(-72,35,z,.35,16,.35,steel);b(-72,27,z,4,2,12,yellow);
    }
  });
  // work lamps on the crane beams and along the yard, bright enough to read as a working port at night
  const lamps=[];for(let i=-2;i<=2;i++)for(const [x,y] of [[-96,46],[-72,46],[-40,46],[-10,46],[-41,77]])lamps.push([x,y,i*91]);
  for(let i=-5;i<=5;i++)lamps.push([62,18,i*46]);
  const bulbs=new T.InstancedMesh(new T.BoxGeometry(1.5,.7,1.5),new T.MeshBasicMaterial({color:0xfff1cf}),lamps.length);
  lamps.forEach(([x,y,z],i)=>bulbs.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z)));dock.add(bulbs);
}
function rail(g,tick,w,data){
  const curve=new T.CatmullRomCurve3(data.track.map(([x,z])=>V(x,w.heightAt(x,z)+.27,z)));
  const points=curve.getSpacedPoints(400);
  batch(g,b=>{
    for(let i=1;i<points.length;i++){
      const a=points[i-1],d=points[i].clone().sub(a),m=a.clone().addScaledVector(d,.5),yaw=Math.atan2(d.x,d.z);
      for(const off of [-6,0,6]){
        const x=m.x+off*Math.cos(yaw),z=m.z-off*Math.sin(yaw);
        b(x,m.y-.17,z,4,.28,d.length()+.3,0x595852,yaw,0,-Math.asin(d.y/d.length()));
        for(const s of [-.73,.73])b(x+s*Math.cos(yaw),m.y,z-s*Math.sin(yaw),.17,.19,d.length()+.2,0x989796,yaw,0,-Math.asin(d.y/d.length()));
      }
      if(i%7===0){b(m.x,m.y+7,m.z,25,.28,.28,steel,yaw);for(const s of [-11,11])b(m.x+s*Math.cos(yaw),m.y+3,m.z-s*Math.sin(yaw),.32,8,.32,steel);}
    }
  });
  for(const [x,z,heading,name] of [[-917,4538,.89,'CAPE TOWN'],[923,4812,1.61,'WOODSTOCK']]){
    const central=x<0,station=add(g,new T.Group(),x,w.heightAt(x,z),z);
    station.rotation.y=heading;
    batch(station,b=>{
      for(const s of [-1,1]){
        b(s*14,0,0,8,1.3,188,0x99988d);b(s*10.5,.7,0,.36,.1,188,yellow);
        b(s*14,5,0,10,.4,152,blue);
        for(let i=-6;i<=6;i++)b(s*14,2.6,i*12,.44,5,.44,cream);
      }
      if(central){
        b(0,5,-76,178,15,45,cream);
        b(0,14,-76,189,2,52,0x96958c);
        b(0,4,-99,172,8,1,glass);
        for(let i=-12;i<=12;i++)b(i*7,5,-102,1,15,1,cream);
        for(let i=0;i<100;i++)for(let j=0;j<5;j++)
          b(i*1.7-84,9+j*.84,-99.7,1.64,.79,.3,cargo[(j+Math.round(3+Math.sin(i*.23)*3))%6]);
      }
    });
    if(central)sign(station,name,0,11,-103,43,Math.PI);
    for(const s of [-1,1])sign(station,name,s*14,3,22,12,s*Math.PI/2);
  }
  const length=curve.getLength();
  for(let i=0;i<5;i++){
    const coach=add(g,new T.Group(),0,0,0);
    batch(coach,b=>{
      b(0,2,0,3.1,3.4,18.4,cream);b(0,2.45,0,3.2,1.3,18.5,glass);
      b(0,1,0,3.24,.85,18.5,blue);b(0,3.85,0,3,.35,17,steel);
      for(const j of [-6,0,6])b(0,1.9,j,3.3,3,1.55,0x52a7bd);
      if(i===0)b(0,1.2,9.3,3,1.8,.4,yellow);
    });
    tick.push(t=>{
      const u=T.MathUtils.clamp((.5-.62*Math.cos(t*.046)),0,1);
      const f=(89-i*19+u*(length-101))/length,dir=curve.getTangentAt(f);
      coach.position.copy(curve.getPointAt(f));coach.rotation.y=Math.atan2(dir.x,dir.z);
    });
  }
}
function jet(parent,x,y,z,yaw){
  const plane=add(parent,new T.Group(),x,y,z);plane.rotation.y=yaw;
  const body=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:cream}));
  body.scale.set(2.25,2.25,21);plane.add(body);
  batch(plane,b=>{
    for(const s of [-1,1]){
      b(9*s,0,1,19,.6,5,0xcad3d7,-s*.32, s*.06);
      b(5*s,.9,16,11,.42,3,cream,-s*.26);
      b(6*s,-1.3,-1,2.6,2.5,5,blue);
      for(let j=-12;j<=12;j++)b(s*2.23*Math.sqrt(1-j*j/441),.4,j,.15,.43,.56,glass);
    }
    b(0,3,16,.52,7,5,blue,0,0,.29);b(0,1,-17,2.3,.5,1,glass);
  });
  return plane;
}
function air(g,tick,w,data,islandOnly=false){
  for(const r of data.lines){
    if((r.p[0][0]<0)!==islandOnly)continue;
    const [x,z]=r.p[0],[X,Z]=r.p.at(-1),length=Math.hypot(X-x,Z-z),angle=Math.atan2(X-x,Z-z);
    const island=x<0,width=island?19:48;
    batch(g,b=>{
      const n=Math.ceil(length/18);
      for(let i=0;i<n;i++){
        const u=(i+.5)/n,a=x+(X-x)*u,c=z+(Z-z)*u;
        const y=w.heightAt(a,c);
        b(a,y-.45,c,width,1.28,length/n+1,0x454b4f,angle);
        b(a,y+.22,c,.9,.05,10,cream,angle);
        for(const s of [-1,1])b(a+s*width*.47*Math.cos(angle),y+.21,c-s*width*.47*Math.sin(angle),.48,.08,length/n,cream,angle);
      }
    });
  }
  if(islandOnly){jet(g,-7060,w.heightAt(-7060,-8848)+3,-8848,.25);return;}
  const terminal=add(g,new T.Group(),14990,w.heightAt(14990,9460),9460);terminal.rotation.y=.26;
  batch(terminal,b=>{
    b(0,6,0,90,21,312,glass);
    for(let i=-15;i<=15;i++){
      b(0,10,i*10,93,23,1,cream);
      for(let j=-4;j<=4;j++)b(j*12,24-j*j*.29,i*10,12.25,1.2,10,0xb4bfc2,0,-j*.048);
    }
    b(149,-.6,0,210,1.2,354,0x87847b);
    for(let i=-3;i<=3;i++){
      b(63,7,i*41,42,5,6,cream);
      b(160,.15,i*41,130,.06,.48,yellow);
    }
    b(123,21,189,11,48,11,cream);b(123,46,189,24,8,24,glass);b(123,51,189,26,2,26,cream);
  });
  sign(terminal,'CAPE TOWN INTERNATIONAL',-47,15,0,78,-Math.PI/2);
  for(let i=-3;i<=3;i++)jet(terminal,100,4,i*41,1.58);
  const flying=jet(g,0,0,0,.28);
  tick.push(t=>{const d=(t*74)%7900-3950;flying.position.set(15680+d*.278,53+Math.max(0,d)*.19+Math.max(0,-d-1000)*.06,9840+.96*d);});
}
function beach(g,tick,w){
  // Balcony bands follow the axes of the three mapped beachfront blocks.
  for(const [x,z,depth,yaw] of [[3594,-6545,80,.46],[3650,-6460,79,.52],[3702,-6362,72,.54]]){
    const block=add(g,new T.Group(),x,w.heightAt(x,z),z);
    block.rotation.y=yaw;
    batch(block,b=>{
      b(0,12,0,15,31,depth,cream);
      for(let i=0;i<9;i++){
        b(-7.6,2+i*3,0,1,2.25,depth-2,glass);
        b(-8.9,1+i*3,0,3,.37,depth,cream);
        b(-10.3,1.6+i*3,0,.17,.75,depth,0x8cbac6);
      }
      for(let j=-3;j<=3;j++)b(-8,13,j*9,3,28,.44,cream);
    });
  }
  for(let i=0;i<22;i++){
    const z=-9860+i*105,x=1050+Math.max(0,z+9400)*.56-(i*79)%680;
    const kite=new T.Mesh(new T.TorusGeometry(4.7,1.22,5,18,2.55),new T.MeshStandardMaterial({color:[red,blue,yellow,0x45dab5][i%4]}));
    add(g,kite,x,27,z);
    const board=add(g,new T.Group(),x,0,z);
    batch(board,b=>{b(0,0,0,.7,.25,3,cream);b(0,.98,0,.52,1.7,.48,steel,0,.22);});
    tick.push(t=>{kite.position.set(x+19*Math.sin(t*.45+i),25+9*Math.cos(t*.36+i),z+15*Math.sin(t*.25+i));kite.rotation.z=.5*Math.sin(t+i);
      board.position.set(x,kite.position.y*.02,kite.position.z+9);});
  }
  const ship=vessel(g,-2200,-6300,-.7);
  tick.push(t=>{ship.position.z=-6300+850*Math.sin(t*.006);});
}
const districts=[
  [0,4670,1950,rail],[1240,3420,3300,(g,t)=>port(add(g,new T.Group(),1240,0,3420),t)],
  [14980,9450,3400,air],[-7060,-8848,1250,(...args)=>air(...args,true)],[1800,-8750,2800,beach],[3000,1700,5200,durbanPort,'durban']
];
export class CapeLife{
  constructor(w){this.w=w;this.live=new Map();}
  update(){
    const w=this.w,data=w.provider.cape;
    const p=w.focus();
    for(const d of districts){
      const [x,z,r,build,city='capetown']=d,dist=Math.hypot(p.x-x,p.z-z);
      if(w.regionKey!==city||(!data&&city==='capetown')||dist>r+350){this.drop(d);continue;}
      if(!this.live.has(d)&&dist<r){
        const group=new T.Group(),tick=[];
        build(group,tick,w,data);
        w.group.add(group);this.live.set(d,{group,tick});
      }
      const site=this.live.get(d);
      if(site){
        site.group.position.set(-w.origin.x,0,-w.origin.z);
        for(const f of site.tick)f(w.sim.time);
      }
    }
  }
  drop(d){
    const site=this.live.get(d);if(!site)return;
    site.group.removeFromParent();
    site.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
    this.live.delete(d);
  }
  clear(){for(const d of districts)this.drop(d);}
}
