// When you talk to somebody in the street the camera does what it does in a film: over your shoulder, then their face, then the two of you from the side. It never goes through a wall, and gives the view back when you are done.
import * as THREE from 'three';
import { LOBBY, toHome } from './homeplan.js';
/* where the camera is and what it looks at, for two people at p and q ({x, z, y}), as offsets anybody can check: three shots */
export function frame(p, q, shot) {
  const dx = q.x - p.x, dz = q.z - p.z, L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L, rx = -fz, rz = fx, at = (a, s, y) => ({ x: p.x + fx * a + rx * s, z: p.z + fz * a + rz * s, y: p.y + y }), look = (a, s, y) => ({ x: p.x + fx * a + rx * s, z: p.z + fz * a + rz * s, y: q.y + y });
  return shot === 1 ? { from: at(L - 1.15, -.42, 1.6), to: look(L, .16, 1.5), fov: 36 } : shot === 2 ? { from: at(L * .5, 2.9, 1.34), to: { ...look(L * .5, 0, 1.12), y: (p.y + q.y) / 2 + 1.12 }, fov: 42 } : { from: at(-1.3, .72, 1.68), to: look(L, -.1, 1.36), fov: 38 };
}
// Only a real, active welcome lobby may request indoor framing. Conservative
// plan bounds and actual rendered-mesh rays reject uncertain camera positions.
export function lobbyFrame(w,L,f,q) {
  const [u,v]=toHome(L,f.from.x+w.origin.x,f.from.z+w.origin.z);
  if(Math.abs(u)>LOBBY.half-.2||v< -4.65||v>4.65||f.from.y<L.y+.35||f.from.y>L.y+2.95||LOBBY.solid.some(([x,z,a,b])=>Math.abs(u-x)<a+.13&&Math.abs(v-z)<b+.13))return false;
  if(!L.group?.isObject3D)return false;
  L.group.updateWorldMatrix(true,true);
  const from=new THREE.Vector3(f.from.x,f.from.y,f.from.z);
  return [f.to,{x:q.x,y:q.y+1.5,z:q.z}].every(t=>{
    const target=new THREE.Vector3(t.x,t.y,t.z),delta=target.clone().sub(from),dist=delta.length();if(dist<.1)return false;
    const ray=new THREE.Raycaster(from,delta.normalize(),.04,dist-.05);return !ray.intersectObject(L.group,true).some(hit=>hit.object.visible&&hit.object.material?.transparent!==true);
  });
}
export class TalkCam {
  constructor(world) { this.w = world; this.k = 0; this.o = null; this.n = 0; this.v = new THREE.Vector3(); this.e = new THREE.Vector3(); this.f = new THREE.Vector3(); }
  /* who you talk to now ({ ac }), and which shot */
  shot(o, i = 0) { if(this.lobbyBack)this.endLobby(); this.o = o?.ac ? o : null; this.n = [0, 1, 0, 2][i % 4]; this.at = null; this.no=0; if (!this.o) return; const w = this.w, a = o.ac.pos;
    if(o.lobby){const c=w.a.cam,root=w.a.character.root,actor=o.ac.character?.root||o.ac.root;this.lobbyBack={yaw:c.yaw,pitch:c.pitch,dist:c.dist,fov:w.a.camera.fov,walkerYaw:w.walker.yaw,rootYaw:root.rotation.y,visible:root.visible,actor,actorYaw:o.ac.yaw,actorRootYaw:actor?.rotation.y,host:o.ac};return;}
    w.walker.yaw = Math.atan2(a.x + w.origin.x - w.walker.x, a.z + w.origin.z - w.walker.z); }
  endLobby(){const b=this.lobbyBack;if(!b)return;const w=this.w,cam=w.a.camera,root=w.a.character.root;Object.assign(w.a.cam,{yaw:b.yaw,pitch:b.pitch,dist:b.dist});w.walker.yaw=b.walkerYaw;root.rotation.y=b.rootYaw;root.visible=b.visible;if(b.actor)b.actor.rotation.y=b.actorRootYaw;b.host.yaw=b.actorYaw;cam.fov=b.fov;cam.updateProjectionMatrix();w.shell.$.bars?.classList.remove('on');w.shell.el?.classList.remove('filming');document.body.classList.remove('za-film');if(w.brawl?.flash)w.brawl.flash.intensity=0;this.lobbyBack=null;this.o=null;this.at=null;this.was=false;}

  get live() { const w = this.w, o = this.o; return !!o?.ac && w.play.panel === 'talk' && !w.driving && (!w.home || (o.lobby && w.home===o.lobby && w.homes?.L===o.lobby && w.homes.host===o.ac && w.homes.welcome.pending?.host===o.ac)) && !w.inShop && !w.god && !w.shell.$.talk.classList.contains('side') && o.ac.state !== 'dead'; }
  /* a shot nobody and nothing stands in front of, or none at all: then the view stays as it is, without the black bars */
  fits() {
    if (this.at) return true; if (this.no > this.w.sim.time) return false; const w = this.w, a = this.o.ac.pos, p = { x: w.walker.x - w.origin.x, z: w.walker.z - w.origin.z, y: w.walker.y }, q = { x: a.x, z: a.z, y: a.y }; let s = null;
    if (Math.hypot(p.x - q.x, p.z - q.z) >= .5 && this.o.lobby) { s=[this.n,0,2].filter(i=>i!==1).map(i=>frame(p,q,i)).find(f=>lobbyFrame(w,this.o.lobby,f,q))||null; } else if (Math.hypot(p.x - q.x, p.z - q.z) >= .5) { const clear = f => { const X = f.from.x + w.origin.x, Z = f.from.z + w.origin.z, x = (p.x + q.x) / 2 + w.origin.x, z = (p.z + q.z) / 2 + w.origin.z; for (let i = 1; i <= 6; i++) if (w.bi.inside(x + (X - x) * i / 6, z + (Z - z) * i / 6)) return false; return true; }; s = [this.n, 0, 1, 2].map(i => frame(p, q, i)).find(clear) || null; }
    if (!s) { this.no = w.sim.time + .6; return false; } this.at = s; this.age = 0; return true;
  }
  place(cam, dt) {
    const w = this.w; if(this.lobbyBack&&!this.live){this.endLobby();return false;} const on = this.live && this.fits(), bars = w.shell.$?.bars; if (bars && bars.classList.contains('on') !== on) { bars.classList.toggle('on', on); w.shell.el.classList.toggle('filming', on); document.body.classList.toggle('za-film', on); if (!on && w.brawl?.flash) w.brawl.flash.intensity = 0; } if (!on) { if (w.play.panel !== 'talk') this.o = null; if (this.was) { this.was = false; cam.fov = w.fov0 || cam.fov; cam.updateProjectionMatrix(); } this.at = null; return false; }
    const a = this.o.ac.pos, p = { x: w.walker.x - w.origin.x, z: w.walker.z - w.origin.z, y: w.walker.y }, q = { x: a.x, z: a.z, y: a.y }; 
       this.age += dt; const s = this.at, slide = this.o.lobby ? 0 : Math.min(1, this.age / 14), y = this.o.lobby ? s.from.y : Math.max(s.from.y, w.heightAt(s.from.x + w.origin.x, s.from.z + w.origin.z) + .5); cam.position.set(s.from.x + (s.to.x - s.from.x) * slide * .12, y, s.from.z + (s.to.z - s.from.z) * slide * .12); cam.lookAt(this.v.set(s.to.x, s.to.y, s.to.z)); if (Math.abs(cam.fov - s.fov) > .01) { cam.fov = s.fov; cam.updateProjectionMatrix(); } this.was = true; const C = w.a.character.root, O = this.o.ac.character?.root || this.o.ac.root, face = Math.atan2(q.x - p.x, q.z - p.z); C.visible = true; C.rotation.y = w.walker.yaw = face; if (O) O.rotation.y = this.o.ac.yaw = face + Math.PI; w.life.beacon.visible = false;
    /* a little light on the faces, from beside the camera, as much as the hour needs */
    { const F = w.brawl?.flash; if (F && !this.o.lobby) { F.position.set((p.x + q.x) / 2 * .5 + cam.position.x * .5, y + .25, (p.z + q.z) / 2 * .5 + cam.position.z * .5); F.intensity = .5 + 1.1 * (1 - w.a.env.day); } } return true;
  }
}
