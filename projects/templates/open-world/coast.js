import * as THREE from 'three';
import { headOf } from './lighting.js';
import { CRAFT, sail, sailPower } from './crafts.js';
import { craftMesh } from './craftmodels.js';

// The boat you are in: the speedboat you can call for anywhere at sea, or any boat taken from its mooring (venues.js). The hull rides the same ocean samples as the swimmer.
export class Launch {
  constructor(group) { this.group=group; this.root=new THREE.Group(); group.add(this.root); this.root.visible=false; this.item=null; this.c=CRAFT.launch; this.speed=0; }
  hull(id,paint){ const k=id+paint; if(this.key===k)return; this.key=k; this.root.clear(); this.root.add(this.mesh=craftMesh(id,paint)); }
  /* climb into a moored boat */
  take(g,item){ const w=g.walker; this.item=item; this.c=item.c; item.busy=true; this.hull(item.id,item.paint); if(item.mesh)item.mesh.visible=false; Object.assign(w,{x:item.x,z:item.z,yaw:item.yaw}); this.start(w); g.a.cam.yaw=item.yaw+Math.PI; g.a.cam.dist=item.c.dist; }
  start(w){ this.root.visible=true; this.speed=this.lean=0; this.yaw=w.yaw; this.timer=0; w.vx=w.vz=w.vy=w.speed=w.swim=0; w.swimming=false; }
  toggle(w){
    if(!this.root.visible){ this.item=null; this.c=CRAFT.launch; this.hull('launch',5); this.start(w); return; }
    this.root.visible=false; w.vx=w.vz=w.vy=w.speed=w.swim=0; w.swimming=false; const o=this.item; this.item=null;
    if(o){ Object.assign(o,{x:w.x,z:w.z,yaw:this.yaw,busy:false}); if(o.mesh)o.mesh.visible=true; }
    this.c=CRAFT.launch;
  }
  /* the wind of the shared environment, as a direction it comes from */
  static wind(g){ const p=g.a.env.p,a=p.windAng||0; return {from:Math.atan2(-Math.cos(a),-Math.sin(a)),force:p.wind??.5}; }
  step(g,dt,input){
    const w=g.walker,c=this.c,s=this.s||={},wind=Launch.wind(g);
    Object.assign(s,{x:w.x,z:w.z,yaw:this.yaw,speed:this.speed,lean:this.lean});
    const ev=sail(s,c,input,dt,wind,this.env||={clear:(x,z,d)=>g.heightAt(x,z)<-d&&!g.bi.inside(x,z)&&(g.venues?.deckAt(x,z)??null)===null&&!g.venues?.moor.blocks(x,z,.5)});
    this.speed=s.speed;this.yaw=s.yaw;this.lean=s.lean;w.x=s.x;w.z=s.z;w.yaw=s.yaw;
    if(ev==='bump')g.a.fx?.play?.('thud',.8);
    this.dead=c.sail&&input.mz>0&&!sailPower(s.yaw-wind.from);
    if(this.dead&&!(this.told>0)){this.told=14;g.say('No wind in the sails · turn across it',2600);}this.told-=dt;
    const sx=Math.sin(this.yaw),sz=Math.cos(this.yaw),L=c.len*.33,wave=d=>g.ocean.heightAt(w.x+sx*d,w.z+sz*d),y=wave(0);
    // a light hull thrown off a crest falls back; a heavy one ploughs through
    if(c.hop&&this.y!==undefined&&this.speed>14){this.vy=(this.vy||0)-9.8*dt;const fly=this.y+this.vy*dt;if(fly>y){this.y=fly;}else{this.vy=Math.max(0,(y-this.y)/Math.max(dt,.005))*.55;this.y=y;}}else{this.y=y;this.vy=0;}
    w.y=this.y;
    this.root.position.set(w.x-g.origin.x,w.y,w.z-g.origin.z);
    this.root.rotation.set((wave(-L)-wave(L))/L*.42*c.ride-Math.max(0,this.speed)/c.vmax*(c.len<7?.07:.02),this.yaw,this.lean+Math.sin(performance.now()/900)*.016,'YXZ');
    this.mesh.userData.tick(dt,0,Math.sin(s.yaw-wind.from),this.speed);
    const pace=Math.abs(this.speed);
    if((this.timer-=dt)<0 && pace>2 && w.y<y+.4){
      this.timer=.14;const back=c.len*.5,size=.55+c.len*.08*Math.min(1,pace/8);
      for (const side of [-1,1]) { const spread=side*(c.len*.17+pace*.046); g.ocean.water.splash(this.root.position.x-back*1.2*sx+sz*spread,this.root.position.z-back*1.2*sz-sx*spread,size); }
      if(!c.sail&&!c.paddle)g.ocean.water.splash(this.root.position.x-back*sx,this.root.position.z-back*sz,size*1.5);
    }
  }
}
export class NightDrive {
  constructor(group,car){
    const beam=this.beam=new THREE.SpotLight(0xfff2d7,0,64,.48,.55,1.55);
    beam.position.set(0,.86,2.28);beam.target.position.set(0,-.7,20);
    car.model.add(beam,beam.target);
    this.delay=0;
    this.pool=Array.from({length:6},()=>{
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
      for(const l of t.lampPoints){
        const [lx,y,lz]=headOf(l),x=lx+t.ox,z=lz+t.oz,d=(x-g.walker.x)**2+(z-g.walker.z)**2;
        if(d<3600)near.push({x,y,z,d,k:l[4]||0});
      }
    }
    near.sort((a,b)=>a.d-b.d);
    this.pool.forEach((l,i)=>{
      const p=near[i];l.intensity=p?dark*[95,170,420][p.k]:0;
      if(!p)return;l.distance=[17,26,42][p.k];l.color.setHex([0xffb469,0xffc88c,0xeaf0ff][p.k]);l.position.set(p.x-this.origin,p.y-.15,p.z-this.z);
    });
  }
}
