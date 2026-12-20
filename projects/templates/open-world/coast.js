import * as THREE from 'three';

// Single local craft. The hull rides the same ocean samples as the swimmer.
export class Launch {
  constructor(group) {
    this.root=new THREE.Group();
    group.add(this.root);
    this.root.visible=false;
    const part=(geo,color,x,y,z)=>{
      const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.38}));
      m.position.set(x,y,z);this.root.add(m);return m;
    };
    const box=(w,h,d,...args)=>part(new THREE.BoxGeometry(w,h,d),...args);
    const hull=new THREE.Shape();
    hull.moveTo(-1,-2.7);hull.lineTo(1,-2.7);hull.lineTo(1,1);
    hull.quadraticCurveTo(.9,2.3,0,3.35);hull.quadraticCurveTo(-.9,2.3,-1,1);hull.closePath();
    for(const [y,d,color] of [[-.38,.64,0x123746],[.27,.08,0xe26336],[.35,.07,0xfff3d6]]){
      const geo=new THREE.ExtrudeGeometry(hull,{depth:d,bevelThickness:.025,bevelSize:.03,bevelSegments:1});
      geo.rotateX(Math.PI/2);part(geo,color,0,y+d,0);
    }
    box(1.76,.04,3.5,0x986844,0,.45,-.67);
    for(const s of [-1,1]){
      box(.14,.32,3.9,0xeeeade,.94*s,.58,-.65);
      box(.62,.23,.68,0xffeacd,.46*s,.58,-.42);
      box(.62,.62,.14,0xffeacd,.46*s,.83,-.78);
    }
    box(1.74,.48,.43,0x223236,0,.7,.67);
    box(1.81,.48,.07,0x438795,0,1.12,.71).rotation.x=.45;
    box(.52,1.25,.52,0x202328,0,.13,-2.91);
  }
  toggle(w){
    this.root.visible=!this.root.visible;
    this.speed=0;this.yaw=w.yaw;this.timer=0;
    w.vx=w.vz=w.vy=w.speed=w.swim=0;w.swimming=false;
  }
  step(g,dt,input){
    const w=g.walker;
    this.speed+=(input.mz*(input.mz<0?5:24)-this.speed)*(1-Math.exp(-dt*1.05));
    this.yaw-=input.mx*dt*(1.35-.025*Math.abs(this.speed));
    const sx=Math.sin(this.yaw),sz=Math.cos(this.yaw);
    const x=w.x+sx*this.speed*dt,z=w.z+sz*this.speed*dt;
    const lead=Math.sign(this.speed)*3;
    if([0,lead].every(d=>g.heightAt(x+sx*d,z+sz*d)<-.45 && !g.bi.inside(x+sx*d,z+sz*d))){
      w.x=x;w.z=z;
    }else this.speed=0;
    const wave=d=>g.ocean.heightAt(w.x+sx*d,w.z+sz*d);
    w.y=wave(0);w.yaw=this.yaw;
    this.root.position.set(w.x-g.origin.x,w.y,w.z-g.origin.z);
    this.root.rotation.set((wave(-2)-wave(2))*.22-this.speed*.003,this.yaw,-input.mx*this.speed*.008,'YXZ');
    if((this.timer-=dt)<0 && Math.abs(this.speed)>2){
      this.timer=.14;
      for (const side of [-1,1]) {
        const spread = side*(1+Math.abs(this.speed)*.046);
        g.ocean.water.splash(this.root.position.x-4*sx+sz*spread,this.root.position.z-4*sz-sx*spread,1.05);
      }
      g.ocean.water.splash(this.root.position.x-3*sx,this.root.position.z-3*sz,1.6);
    }
  }
}

export class NightDrive {
  constructor(group,car){
    const beam=this.beam=new THREE.SpotLight(0xfff2d7,0,64,.48,.55,1.55);
    beam.position.set(0,.86,2.28);beam.target.position.set(0,-.7,20);
    car.model.add(beam,beam.target);
    this.delay=0;
    this.pool=Array.from({length:3},()=>{
      const lamp=new THREE.PointLight(0xffbf78,0,13,1.65);group.add(lamp);return lamp;
    });
  }
  update(g,dt){
    const dark=THREE.MathUtils.clamp((.44-g.a.env.day)*5,0,1);
    const model=g.car.mesh.userData.model;
    model.update(dt);
    model.setLamps(dark>.15 && g.driving,g.driving && g.car.aLong < -2);
    this.beam.intensity=g.driving?dark*460:0;
    if(!dark || g.home){for(const light of this.pool)light.intensity=0;return;}
    if((this.delay-=dt)>0 && this.origin===g.origin.x && this.z===g.origin.z)return;
    this.delay=.18;this.origin=g.origin.x;this.z=g.origin.z;
    const near=[];
    for(const t of g.tiles.values())if(t.props&&t.lampPoints){
      for(const [lx,y,lz] of t.lampPoints){
        const x=lx+t.ox,z=lz+t.oz,d=(x-g.walker.x)**2+(z-g.walker.z)**2;
        if(d<2500)near.push({x,y,z,d});
      }
    }
    near.sort((a,b)=>a.d-b.d);
    this.pool.forEach((l,i)=>{
      const p=near[i];l.intensity=p?dark*52:0;
      if(p)l.position.set(p.x-this.origin,p.y+4.65,p.z-this.z);
    });
  }
}
