// Reusable touring vehicles. Coordinates stay in the region frame until draw().
import * as THREE from 'three';
import { Car } from './vehicle.js';

const ember = 0xef5124, dark = 0x19232c, ivory = 0xffefd4, alloy = 0x939b9f;
const clamp = THREE.MathUtils.clamp;
function kit(root) {
  const materials = new Map();
  function part(geometry, color, x, y, z) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({
      color, roughness: color === dark ? .66 : .32, metalness: color === alloy ? .72 : .15
    }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(x,y,z);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  const box = (w,h,d,...args) => part(new THREE.BoxGeometry(w,h,d),...args);
  function rod(a,b,r,color) {
    const v = new THREE.Vector3(...a), u = new THREE.Vector3(...b).sub(v);
    const m = part(new THREE.CylinderGeometry(r,r,u.length(),8),color,...v.addScaledVector(u,.5).toArray());
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),u.normalize());
  }
  return {part,box,rod};
}

function trailBike() {
  const root = new THREE.Group(), {part,box,rod} = kit(root);
  const wheels = [];
  for (const s of [-1,1]) {
    const z = s*.79;
    const rim = part(new THREE.TorusGeometry(.31,.077,10,32),dark,0,.39,z);
    rim.rotation.y = Math.PI/2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.234,.022,6,32),new THREE.MeshStandardMaterial({color:alloy}));
    rim.add(ring);
    for (let i=0;i<6;i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(.017,.46,.02),ring.material);
      spoke.rotation.z = i*Math.PI/6;
      rim.add(spoke);
    }
    wheels.push(rim);
    rod([s*.1,.39,.79],[s*.1,1.18,.46],.036,alloy);
    rod([s*.1,.39,-.79],[s*.1,.57,.09],.04,alloy);
    rod([s*.12,.43,-.1],[s*.12,.96,.49],.04,ember);
  }
  box(.35,.34,.42,dark,0,.53,.01);
  box(.34,.13,.91,dark,0,.87,-.28).rotation.x=.1;
  box(.42,.33,.48,ember,0,.9,.29).rotation.x=-.28;
  box(.27,.09,.59,ember,0,.82,.77);
  box(.28,.28,.1,ivory,0,1.04,.61).rotation.x=-.31;
  box(.84,.05,.055,dark,0,1.23,.43);
  rod([.22,.55,-.2],[.22,.83,-.86],.075,alloy);
  return {root,wheels};
}

function bushPlane() {
  const root = new THREE.Group(), {part,box,rod} = kit(root);
  const oval = (x,y,z,w,h,d,c) => {
    const m = part(new THREE.SphereGeometry(1,24,16),c,x,y,z);
    m.scale.set(w,h,d);
    return m;
  };
  oval(0,0,0,.78,.78,3.42,ivory);
  oval(0,.57,.42,.67,.68,1.52,0x244660);
  oval(0,0,2.59,.63,.61,.91,ember);
  box(10.8,.17,1.57,ivory,0,1.14,.42);
  box(4.1,.12,1.04,ember,0,.21,-3.05);
  oval(0,.67,-3.08,.105,1.08,.72,ember);
  for (const s of [-1,1]) {
    box(.63,.18,1.59,ember,s*5.1,1.14,.42);
    box(.14,.18,1.59,dark,s*4.62,1.14,.42);
    box(2.34,.07,.27,alloy,s*3.63,1.1,-.46);
    rod([s*.48,-.4,.63],[s*3.45,1.1,.45],.043,dark);
    for(const z of [-.9,1.25]) rod([s*.46,-.36,z],[s*1.07,-1.33,z],.05,alloy);
    oval(s*1.07,-1.36,.12,.29,.31,2.48,dark);
    oval(s*1.07,-1.25,.12,.3,.23,2.48,ember);
  }
  const prop = box(.13,2.77,.08,dark,0,0,3.52);
  oval(0,0,3.6,.21,.21,.27,alloy);
  return {root,prop};
}

export class Touring {
  constructor(world) { this.world = world; this.mode = null; }
  start(mode) {
    const g = this.world, w = g.walker;
    if (this.mode) return this.stop();
    if (!g.ready || g.driving || g.god || g.storeActive || g.home || g.knocked || g.launch.root.visible ||
        w.swimming || w.m || g.mode !== 'play' || g.ui_blocked) return g.say('Start outdoors on foot');
    const flight = mode === 'plane';
    if (!this[mode]) {
      this[mode] = flight ? bushPlane() : trailBike();
      g.group.add(this[mode].root);
    }
    this.mode = mode;
    this[mode].root.visible = true;
    this.startPoint = {x:w.x,y:w.y,z:w.z,yaw:w.yaw};
    this.camera = {dist:g.a.cam.dist,pitch:g.a.cam.pitch,yaw:g.a.cam.yaw};
    g.brawl.holster();
    this.yaw = w.yaw = g.a.cam.yaw + Math.PI;
    this.speed = this.bank = this.pitch = w.speed = w.vx = w.vz = w.vy = 0;
    if (flight) {
      this.speed = 48;
      w.y = Math.max(w.y + 245, 310);
      g.a.cam.dist = 19;
      g.a.cam.pitch = .21;
      g.say('Floatplane · W/S pitch · A/D bank · Shift boost · Space descend · F return',5000);
    } else {
      const bike = this.physics ||= new Car({physicsOnly:true});
      Object.assign(bike, this.startPoint, { yaw:this.yaw, speed:0, lat:0, vy:0, air:false,
        rise:0, pitch:0, roll:0, steer:0, aLong:0, traction:1, bike:true });
      bike.cls = {...bike.cls, drive:'rwd', wb:1.58, mass:205};
      g.a.cam.dist = 5;
      g.say('Trail bike · WASD ride · Space brake · F dismount');
    }
  }
  stop() {
    if (!this.mode) return;
    const g = this.world, w = g.walker;
    this[this.mode].root.visible = false;
    if (this.mode === 'plane' && !this.landed) Object.assign(w,this.startPoint);
    Object.assign(g.a.cam,this.camera);
    w.speed = w.vx = w.vz = w.vy = 0;
    w.onGround = false;
    this.mode = null;
    this.landed = false;
  }
  step(dt,input) {
    const g = this.world, w = g.walker, keys = g.a.input.keys;
    if (this.mode === 'bike') {
      const b = this.physics;
      if (g.tilePending(b.x+Math.sin(b.yaw)*b.speed*.3,b.z+Math.cos(b.yaw)*b.speed*.3)) return;
      b.update(dt,input.mz,-input.mx,keys.has(' '),g);
      this.speed = b.speed;
      this.yaw = b.yaw;
      Object.assign(w,{x:b.x,y:b.y,z:b.z,yaw:b.yaw});
      this.bank = clamp(-b.steer*b.speed*.22,-.65,.65);
      this.bike.root.rotation.set(b.pitch,b.yaw,this.bank-b.roll,'YXZ');
      for (const wheel of this.bike.wheels) wheel.rotation.z += b.speed*dt/.39;
      return;
    }
    const brake = keys.has(' '), blend = 1-Math.exp(-3*dt);
    this.speed += ((brake ? 14 : input.run || keys.has('shift') ? 82 : 48)-this.speed)*dt;
    this.bank += (input.mx*.91-this.bank)*blend;
    this.pitch += ((brake ? -.34 : input.mz*.49)-this.pitch)*blend;
    this.yaw -= Math.sin(this.bank)*dt*.84;
    const d = this.speed*dt*Math.cos(this.pitch);
    const x = w.x + Math.sin(this.yaw)*d, z = w.z + Math.cos(this.yaw)*d;
    const h = g.heightAt(x,z), water = h < -.75;
    const floor = water ? g.ocean.heightAt(x,z)+1.56 : h+8;
    const roof = g.bi.inside(x,z)?.b.h || 0;
    const min = roof ? Math.max(floor,h+roof+8) : floor;
    this.landed = water && !roof && brake && w.y <= min+.6;
    w.x=x; w.z=z; w.yaw=this.yaw;
    w.y = clamp(w.y + this.speed*Math.sin(this.pitch)*dt,min,3200);
    this.plane.root.rotation.set(this.landed ? 0 : -this.pitch,this.yaw,this.landed ? 0 : this.bank,'YXZ');
    this.plane.prop.rotation.z += dt*41;
  }
  draw(character,dt) {
    const g = this.world, w = g.walker, root = this[this.mode].root;
    root.position.set(w.x-g.origin.x,w.y,w.z-g.origin.z);
    character.root.visible = this.mode === 'bike' && !g.god;
    if (!character.root.visible) return;
    character.root.position.set(0,.39,-.15).applyQuaternion(root.quaternion).add(root.position);
    character.root.quaternion.copy(root.quaternion);
    character.update(dt,{act:'sit',actT:2,actHold:true,onGround:true,speed:0});
  }
}
