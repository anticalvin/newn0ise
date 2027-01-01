// Reusable touring vehicles. Coordinates stay in the region frame until draw().
import { ride, rider, standing, unpark, cycleContact, resetCycleRide } from './cycle.js';
import * as THREE from 'three';
import { Car } from './vehicle.js';
import { fly, hover } from './crafts.js';
import { craftMesh } from './craftmodels.js';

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
    if (!g.ready || g.driving || g.god || g.inStore() || g.home || g.knocked || g.launch.root.visible ||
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
        rise:0, pitch:0, roll:0, steer:0, aLong:0, traction:1, bike:true,pedal:false,pedalAccel:0,roadWay:null });
      bike.cls = {...bike.cls, drive:'rwd', wb:1.58, mass:205};
      g.a.cam.dist = 5;
      g.say('Trail bike · WASD ride · Space brake · F dismount');
    }
  }
  /* Take a parked craft (venues.js): an aeroplane or helicopter flown from the ground, or a bike from a track. It stays where you leave it. */
  board(item) {
    const g = this.world, w = g.walker, c = item.c; if (this.mode || !g.ready || g.driving || g.home || g.knocked || g.inStore()) return false; this.hold = false;
    if (item.from) unpark(g, item);   // out of its rack
    this.cycleLift=0; this.item = item; item.busy = true; this.mode = c.kind === 'bike' ? 'bike' : 'plane'; this.camera = { dist: g.a.cam.dist, pitch: g.a.cam.pitch, yaw: g.a.cam.yaw }; g.brawl.holster();
    item.mesh ||= craftMesh(item.id, item.paint); g.group.add(item.mesh); this.yaw = w.yaw = item.yaw; this.speed = this.bank = this.pitch = w.speed = w.vx = w.vz = w.vy = 0; w.x = item.x; w.z = item.z; w.y = item.y; this.startPoint = { x: w.x, y: w.y, z: w.z, yaw: w.yaw };
    g.a.cam.dist = c.dist; g.a.cam.pitch = c.kind === 'bike' ? .16 : .2; g.a.cam.yaw = item.yaw + Math.PI;
    if (c.kind === 'bike') { const b = this.physics ||= new Car({ physicsOnly: true }); Object.assign(b, this.startPoint, { speed: 0, lat: 0, vy: 0, air: false, rise: 0, pitch: 0, roll: 0, steer: 0, aLong: 0, traction: 1, bike: !c.flat,pedal:!!c.pedal,pedalAccel:0,roadWay:null }); b.cls = { ...b.cls, drive: c.drive, wb: c.wb, mass: c.mass }; this.track = Object.create(g, { boost: { value: c.boost }, roadAt: { value: (x, z) => g.venues?.trackAt(x, z) || g.roadAt(x, z) } }); if (c.pedal) { resetCycleRide(); const ch = g.a.character, pose = ch.poser = q => { if (this.item !== item) { if (q.poser === pose) q.poser = null; return; } rider(q, item.mesh, standing()); }; } g.say(c.pedal ? 'Bicycle · WASD ride · Shift stand on the pedals · Space brake · F get off' : `${c.name} · WASD ride · Space brake · F get off`, 3600); }
    else {
      this.air = { x: w.x, y: w.y, z: w.z, yaw: item.yaw, pitch: 0, bank: 0, speed: 0, throttle: 0, sink: 0, ground: true };
      if (c.kind === 'heli') g.say(`${c.name} · Shift up · Space down · W S fly · A D turn · F get out`, 7000);
      else { const r = this.runway(item); this.hint = `Hold W to take off · A D steer · W climbs, S dives · Space slows · F get out`; if (r) this.lineUp(r, item); else g.say(this.hint, 7000); }
    }
    return true;
  }
  /* the nearest runway long enough for this aircraft, and the end with the most room in front of it; null when you are already standing on one or there is none */
  runway(item) {
    const g = this.world, c = item.c, need = 1.7 * c.vr * c.vr / (2 * c.thrust * .72); let best = null, bd = 3600;
    for (const s of g.venues.sites) { if (s.r.k !== 'runway' || !s.q || s.len < Math.min(need, 1500)) continue; const d = Math.min(...[0, s.q.length >> 1, s.q.length - 1].map(i => Math.hypot(s.q[i][0] - item.x, s.q[i][1] - item.z))) - (s.st.paved ? 200 : 0); if (d < bd) { bd = d; best = s; } }
    if (!best) return null; const q = best.q, n = q.length - 1, near = q.reduce((m, p, i) => { const d = Math.hypot(p[0] - item.x, p[1] - item.z); return d < m.d ? { d, i } : m; }, { d: 1e9, i: 0 }), along = Math.sin(item.yaw) * (q[n][0] - q[0][0]) + Math.cos(item.yaw) * (q[n][1] - q[0][1]);
    if (near.d < best.st.w / 2 + 3 && (along > 0 ? n - near.i : near.i) * best.gap > need) return null;
    const from = near.i <= n / 2 ? 0 : n, dir = from ? -1 : 1, i = from + dir * Math.min(3, n >> 1), a = q[i], b = q[i + dir * Math.min(4, n >> 1)]; return { x: a[0], z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), name: best.r.n || best.r.ref || '' };
  }
  /* taxi there in the blink of an eye */
  lineUp(r, item) {
    const g = this.world, w = g.walker; this.hold = true; g.shell.fade(() => { this.hold = false; if (this.item !== item) return; const y = g.groundAt(r.x, r.z, 1e5); Object.assign(this.air, { x: r.x, z: r.z, y, yaw: r.yaw }); Object.assign(w, { x: r.x, z: r.z, y, yaw: r.yaw }); this.yaw = r.yaw; g.a.cam.yaw = r.yaw + Math.PI; g.say((r.name ? 'Runway ' + r.name + ' · ' : 'On the runway · ') + this.hint, 8000); });
  }
  get aloft() { return !!this.item && !!this.air && !this.air.ground; }
  /* it is over: the aircraft goes back to its stand and you walk away, sore */
  wreck() { const g = this.world, w = g.walker, o = this.item, P = g.a.player; g.a.fx?.play?.('rock', 1, { x: w.x - g.origin.x, y: w.y, z: w.z - g.origin.z }); Object.assign(o, o.home); this.air.ground = true; const at = { x: this.air.x, z: this.air.z }; this.lost = true; this.stop(); Object.assign(w, at); w.y = g.groundAt(w.x, w.z); if (P) P.hp = Math.max(8, (P.hp ?? 120) - 55); g.say('You walked away from that one. It did not', 4200); }
  stop() {
    if (!this.mode) return;
    const g = this.world, w = g.walker;
    if (this.item) {
      const o = this.item, c = o.c, a = this.air; if (!this.lost) { if (c.kind === 'bike') Object.assign(o, { x: w.x, y: w.y, z: w.z, yaw: this.yaw }); else if (a.ground) Object.assign(o, { x: a.x, y: a.y, z: a.z, yaw: a.yaw }); else { Object.assign(o, o.home); Object.assign(w, this.startPoint); } }
      if (c.pedal) { g.a.character.poser = null; o.mesh.userData.kick = 0; } o.busy = false; o.mesh.rotation.set(0, o.yaw, 0); o.mesh.position.set(o.x, o.y, o.z); g.venues.group.add(o.mesh); if (!this.lost) for (const k of [1, -1]) { const d = c.out || 1.1, x = o.x + Math.cos(o.yaw) * d * k, z = o.z - Math.sin(o.yaw) * d * k; if (g.bi.inside(x, z)) continue; Object.assign(w, { x, z, y: g.groundAt(x, z, o.y + .5) }); break; }
      Object.assign(g.a.cam, this.camera); w.speed = w.vx = w.vz = w.vy = 0; w.onGround = false; this.mode = this.item = this.air = this.track = null; this.lost = this.landed = false; g.a.character.root.visible = true; return;
    }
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
      if (this.item?.c.pedal) ride(g, b, this.item.mesh, { mz: input.mz, mx: input.mx, run: input.run || keys.has('shift') }, keys.has(' ') || !!input.handbrake, this.track || g, dt);
      else b.update(dt,input.mz,-input.mx,keys.has(' ')||!!input.handbrake,this.track||g);
      this.speed = b.speed;
      this.yaw = b.yaw;
      Object.assign(w,{x:b.x,y:b.y,z:b.z,yaw:b.yaw});
      this.cycleLift=0;
      this.bank = clamp(-b.steer*b.speed*.22,-.65,.65);
      if (this.item) { if (this.item.c.flat) this.bank *= -.12; this.item.mesh.rotation.set(b.pitch,b.yaw,this.bank-b.roll,'YXZ'); if(this.item.c.pedal&&!b.air){const ground=(x,z,y)=>g.cycleGroundAt?g.cycleGroundAt(x,z,y,b.roadWay):g.groundAt(x,z,y);const contact=cycleContact(b.x,b.z,b.y,b.pitch,b.yaw,this.bank,ground);this.cycleLift=contact.offset;this.item.mesh.rotation.x=contact.pitch;} this.item.mesh.userData.tick(dt,0,0,b.speed); return; }
      this.bike.root.rotation.set(b.pitch,b.yaw,this.bank-b.roll,'YXZ');
      for (const wheel of this.bike.wheels) wheel.rotation.z += b.speed*dt/.39;
      return;
    }
    if (this.item) {
      const s = this.air, c = this.item.c; if (this.hold || s.ground && g.tilePending(s.x, s.z)) return; if (!s.ground && s.pitch < 0 && s.y - g.heightAt(s.x, s.z) < 60 && g.tilePending(s.x + Math.sin(s.yaw) * s.speed, s.z + Math.cos(s.yaw) * s.speed)) s.pitch = 0;   // in the air nothing waits for the land to load; it only will not dive into land that is not there yet
     
      const env = this.env ||= { ground: (x, z) => Math.max(g.groundAt(x, z, 1e5), g.heightAt(x, z), 0), wet: (x, z) => g.heightAt(x, z) < -.6 && (g.venues.deckAt(x, z) ?? -1) < 0, solid: (x, y, z) => { const b = g.bi.inside(x, z)?.b; return !!b && y < g.heightAt(x, z) + (b.h || 4) + .5; } };
      const ev = (c.kind === 'heli' ? hover : fly)(s, c, { mx: input.mx, mz: input.mz, up: input.run || keys.has('shift'), down: keys.has(' ') || !!input.handbrake }, dt, env); this.speed = s.speed; this.yaw = s.yaw; this.bank = s.bank; Object.assign(w, { x: s.x, y: s.y, z: s.z, yaw: s.yaw });
      this.item.mesh.rotation.set(-s.pitch, s.yaw, s.bank, 'YXZ'); this.item.mesh.userData.tick(dt, c.kind === 'heli' ? s.throttle : .25 + s.throttle * .75, 0, s.ground ? s.speed : 0);
      if (ev === 'crash') this.wreck(); else if (ev === 'airborne') g.say(c.kind === 'heli' ? 'Up you go' : 'Off the ground', 1600); else if (ev === 'touchdown') g.say(c.kind === 'heli' ? 'Down' : 'Touchdown · hold Space to stop', 2200); return;
    }
    const brake = keys.has(' ') || !!input.handbrake, blend = 1-Math.exp(-3*dt);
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
    const g = this.world, w = g.walker, root = this.item ? this.item.mesh : this[this.mode].root, seat = this.item?.c.seat;
    root.position.set(w.x-g.origin.x,w.y+(this.item?.c.pedal?(this.cycleLift||0):0),w.z-g.origin.z);
    character.root.visible = this.mode === 'bike' && !g.god;
    if (!character.root.visible) return;
    character.root.position.set(...(seat || [0,.39,-.15])).applyQuaternion(root.quaternion).add(root.position);
    character.root.quaternion.copy(root.quaternion);
    if (this.item?.c.pedal) { character.root.updateMatrixWorld(true); return character.update(dt, { onGround: true, speed: 0 }); }   // the rider's own pose (cycle.js)
    character.update(dt,{act:'sit',actT:2,actHold:true,onGround:true,speed:0});
  }
}
