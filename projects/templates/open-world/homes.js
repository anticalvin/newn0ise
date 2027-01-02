import {RoomAssets,roomAssetStatus} from './room-readiness.js';
// The way home: a lit lobby cut into each building's own street wall, a lift you walk into, and flats in Johannesburg and Durban. The penthouse itself is penthouse.js. Numbers live in homeplan.js.
import * as THREE from 'three';
import { Kit, weld } from './stage.js';
import { inShadow, HOLE } from './ground.js';
import { FIXTURE } from './fixture-surface.js';
import { ROOM_SURFACE_GLSL } from './roomlight.js';
import { suite } from './penthouse.js';
import { arrive } from './arrival.js';
import { parking } from './parking.js';
import { HomeWelcome } from './homewelcome.js';
import { HOMES, LOBBY, FLATS, DRESS, RIDE, POST, TALK, clear, inLobby, toWorld, toHome, floorAt, landing } from './homeplan.js';
const N = 8, PI = Math.PI;
/* each city's own finish: colours in the lobby kit and what they become */
const PAINT = {
  jozi: { 0xb7a38c: 0x8d5742, 0xd6cbb8: 0x6b6762, 0xede6d8: 0xcdbfa9, 0x866348: 0x54392a, 0xb08b51: 0x8f9491 },
  salt: { 0xb7a38c: 0x9dbcae, 0xd6cbb8: 0xcfc8b6, 0xede6d8: 0xf2efe4, 0x866348: 0xb18a61, 0x25292b: 0x2f5550 },
};
const rgb = h => new THREE.Color(h).toArray();
/* Lamps worked out in the material itself, in the room's own space. Real lights would change how many the scene has, and every material on the street would compile again as you walk in. */
export function lampLit(m, lamps, closed = null) {
  const at = Array.from({ length: N }, (_, i) => new THREE.Vector4(...(lamps[i] || [0, 0, 0, 0])));
  m.onBeforeCompile = sh => {
    sh.uniforms.uLampAt = { value: at }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoom; varying vec3 vRoomN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoom=position; vRoomN=normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoom; varying vec3 vRoomN; uniform vec4 uLampAt[' + N + '];').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec3 roomL=vec3(.075,.07,.066), rn=normalize(vRoomN); for(int i=0;i<${N};i++){ vec3 d=uLampAt[i].xyz-vRoom; float q=dot(d,d); roomL+=vec3(1.,.83,.62)*uLampAt[i].w*(max(dot(rn,d/sqrt(q+.01)),0.)*.8+.2)/(1.+q*.24); } totalEmissiveRadiance+=diffuseColor.rgb*roomL;`);
  };
  // Only the actual closed part of these fixed flats gets room-local fill.
  // Salt Air's open veranda and other Room hosts retain their existing PBR.
  if(closed){
    const base=m.onBeforeCompile;
    m.onBeforeCompile=sh=>{
      base(sh);
      sh.uniforms.uFlatBounds={value:new THREE.Vector4(closed.half,closed.back,closed.front,closed.high)};
      sh.uniforms.uFlatFrontInset={value:closed.window==='front'?-.18:.05};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float packedFinish;varying float vFlatFinish;varying vec3 vFlatEye;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFlatEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vFlatFinish=packedFinish;');
      sh.fragmentShader=sh.fragmentShader.replace('varying vec3 vRoom; varying vec3 vRoomN; uniform vec4 uLampAt['+N+'];',`varying vec3 vRoom; varying vec3 vRoomN; uniform vec4 uLampAt[${N}];
        varying vec3 vFlatEye;varying float vFlatFinish;uniform vec4 uFlatBounds;uniform float uFlatFrontInset;
        ${ROOM_SURFACE_GLSL}
        float flatMask(){return step(abs(vRoom.x),uFlatBounds.x+.14)*step(uFlatBounds.y-.12,vRoom.z)*step(vRoom.z,uFlatBounds.z+uFlatFrontInset)*step(-.12,vRoom.y)*step(vRoom.y,uFlatBounds.w+.03);}
        `)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        float flatLocal=flatMask();vec3 flatSurface=diffuseColor.rgb,flatNormal=normalize(vRoomN);float flatGloss=0.;
        if(!gl_FrontFacing)flatNormal=-flatNormal;
        if(flatLocal>.5)made(flatSurface,flatNormal,vRoom,vRoom.y,distance(vRoom,vFlatEye),vFlatFinish,flatGloss);
        diffuseColor.rgb=mix(diffuseColor.rgb,flatSurface,flatLocal);`)
      .replace('vec3 roomL=vec3(.075,.07,.066)', 'vec3 roomL=mix(vec3(.075,.07,.066),vec3(.024,.023,.022),flatLocal)')
      .replace('(max(dot(rn,d/sqrt(q+.01)),0.)*.8+.2)/(1.+q*.24)','(max(dot(rn,d/sqrt(q+.01)),0.)*mix(.8,.72,flatLocal)+mix(.2,.07,flatLocal))/(1.+q*mix(.24,.42,flatLocal))')
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        float fm=flatMask();float wd=abs(vRoom.z-${closed.window==='back'?'uFlatBounds.y':'uFlatBounds.z'});
        reflectedLight.directDiffuse*=mix(1.,.035,fm);reflectedLight.directSpecular*=mix(1.,.08,fm);
        reflectedLight.indirectDiffuse*=mix(1.,.18+.26*exp(-wd/2.),fm);reflectedLight.indirectSpecular*=mix(1.,.42,fm);`);
    };
  }
  m.customProgramCacheKey = () => closed?'flat-room-local-'+closed.window:'room-lamps-1'; m.userData.lamps = at; return m;
}
/* sawn stone slabs for the landing */
const slabs = () => { const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d'); g.fillStyle = '#5d574e'; g.fillRect(0, 0, n, n); [['#8f877a', 0, 0], ['#867e72', 1, 0], ['#8a8276', .5, 1], ['#938b7d', -.5, 1], ['#938b7d', 1.5, 1]].forEach(([f, x, y]) => { g.fillStyle = f; g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124); }); for (let i = 0; i < 900; i++) { g.fillStyle = i & 1 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(Math.random() * n, Math.random() * n, 2, 2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
/* one room: models and plain boxes joined into a solid mesh and a glass one */
export class Room {
  constructor(kit, name) { this.kit = kit; this.g = new THREE.Group(); this.g.name = name; this.list = []; this.glass = []; this.glow = []; this.solid = []; }
  put(m, x, z, deg = 0, block = false, y = 0) {
    const a = deg * PI / 180; this.list.push([m, x, y, z, a, 0xffffff]); if (this.kit.get(m + '#glass')) this.glass.push([m + '#glass', x, y, z, a, 0xffffff]);
    if (block) { const b = this.kit.get(m).b, c = Math.cos(a), s = Math.sin(a), mx = (b[0] + b[3]) / 2, mz = (b[2] + b[5]) / 2, w = (b[3] - b[0]) / 2, d = (b[5] - b[2]) / 2; this.solid.push([x + mx * c + mz * s, z - mx * s + mz * c, Math.abs(w * c) + Math.abs(d * s), Math.abs(w * s) + Math.abs(d * c)]); }
  }
  box(x, y, z, w, h, d, col, glow = false, a = 0, finish = 0) {
    const k = '=' + [w, h, d, col, glow,finish].join(); if (!this.kit.extra[k]) { const g = new THREE.BoxGeometry(w, h, d), n = g.attributes.position.count, c = new Uint16Array(n * 3), q = rgb(col); for (let i = 0; i < c.length; i++) c[i] = Math.round(q[i % 3] * 65535); this.kit.extra[k] = { b: [-w / 2, -h / 2, -d / 2, w / 2, h / 2, d / 2], full: { p: g.attributes.position.array, n: g.attributes.normal.array, i: g.index.array, c, ...(finish?{finish:new Uint8Array(n).fill(finish)}:{}) } }; }
    (glow === 2 ? this.glass : glow ? this.glow : this.list).push([k, x, y, z, a, 0xffffff]);
  }
  finish(lamps, paint, own = null) {
    const mesh = (l, m) => { if (!l.length) return null; const o = new THREE.Mesh(weld(this.kit, l, false, 0, 0).g, m); this.g.add(o); return o; }; const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }); this.mat = own ? own(plain) : lampLit(plain, lamps);
    const o = mesh(this.list, this.mat); o.receiveShadow = true; if (paint) repaint(o.geometry, paint); mesh(this.glass, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .08, transparent: true, opacity: .16, depthWrite: false })); mesh(this.glow, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); this.paint = paint; return this;
  }
  leaf(m, x, z) { const g = weld(this.kit, [[m, 0, 0, 0, 0, 0xffffff]], false, 0, 0).g; if (this.paint) repaint(g, this.paint); const o = new THREE.Mesh(g, this.mat); o.position.set(x, 0, z); this.g.add(o); return o; }
  dispose() { this.g.removeFromParent(); this.g.getObjectByName('landing')?.material.map.dispose(); const mats = new Set(); this.g.traverse(o => { o.geometry?.dispose(); if (o.material) mats.add(o.material); }); for (const m of mats) { m.map?.dispose(); m.dispose(); } }
}
function repaint(g, map) { const c = g.attributes.color, l = Object.entries(map).map(([a, b]) => [rgb(+a), rgb(b)]); for (let i = 0; i < c.count; i++) for (const [a, b] of l) if (Math.abs(c.getX(i) - a[0]) + Math.abs(c.getY(i) - a[1]) + Math.abs(c.getZ(i) - a[2]) < .035) { c.setXYZ(i, ...b); break; } }
/* a word on a plate, drawn once */
export function plate(text, w, h, ink, back, size = .62) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d'), draw = t => { x.fillStyle = back; x.fillRect(0, 0, c.width, c.height); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = c.height * size; x.font = `600 ${s}px system-ui,sans-serif`; const m = x.measureText(t).width; if (m > c.width * .9) x.font = `600 ${s * c.width * .9 / m}px system-ui,sans-serif`; x.fillText(t, c.width / 2, c.height * .54); }; draw(text); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); o.write = s => { if (o.said !== s) { o.said = s; draw(s); t.needsUpdate = true; } }; return o; }

export class Homes {
  constructor(world, base) { this.w = world; this.kit = new Kit(base, 'rooms'); this.L = null; this.ride = null; this.open = 0; this.hole = HOLE; this.at = null; this.welcome = new HomeWelcome(this); }
  get here() { return HOMES[this.w.regionKey] || null; }
  get door() { const h = this.here; if (!h) return null; const p = toWorld(h, 0, 1.3); return { x: p.x, z: p.z }; }
  ready() { const h = this.here, t = h && this.w.tiles.get(h.tile); return !!(t?.hf && t.data && !this.w.tilePending(h.x, h.z)); }
  /* cut the wall open round a box in the home's own space: [middle x, middle z, half width, half depth], from y0 to y1 */
  cut(h, yaw, [u, v, w, d], y0, y1) { this.at = { ...toWorld({ x: h.x, z: h.z, yaw }, u, v), yaw, w, d, y0, y1 }; this.move(); }
  uncut() { this.at = null; this.move(); if (this.L) this.wall(); }
  move() { const a = this.at, o = this.w.origin; if (!a) { this.hole.uHole.value.set(0, 0, 0, 0); return; } this.hole.uHole.value.set(a.x - o.x, a.z - o.z, a.w, a.d); this.hole.uHoleYaw.value = a.yaw; this.hole.uHoleY.value.set(a.y0, a.y1); }
  /* the highest the pavement gets along the glass: the lobby floor and the landing are laid at that height */
  level(h) { let y = -1e9; for (let u = -5; u <= 5; u += .5) for (let v = 0; v <= 1.6; v += .4) y = Math.max(y, this.w.heightAt(...Object.values(toWorld(h, u, v)))); return y; }
  /* the landing at a spot, or null away from it. g: the ground there */
  step(x, z, g) { const L = this.L; if (!L || Math.abs(x - L.h.x) > 11 || Math.abs(z - L.h.z) > 11) return null; const [u, v] = toHome(L.h, x, z), k = landing(u, v); return k > 0 ? Math.max(g, g + (L.y + .016 - g) * k) : null; }
  apron(R, h, y) { const w = this.w, W = 8, D = 4.6, nu = 40, nv = 14, p = [], n = [], c = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = -W + 2 * W * i / nu, v = -.05 + (D + .05) * j / nv, q = toWorld(h, u, v), g = w.heightAt(q.x, q.z), k = landing(u, v); p.push(u, Math.max(g, g + (y - g) * k) - y + (k > .02 ? .018 : -.03), v + LOBBY.front); n.push(0, 1, 0); c.push(u / 1.6, v / 1.6); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(c, 2)); G.setIndex(ix); G.computeVertexNormals(); const m = new THREE.Mesh(G, inShadow(new THREE.MeshStandardMaterial({ map: slabs(), roughness: .9 }))); m.receiveShadow = true; m.name = 'landing'; R.g.add(m); }
  build() {
    const h = this.here, w = this.w, base = toWorld(h, 0, -LOBBY.front), y = this.level(h) + .014, R = new Room(this.kit, h.name + ' lobby'), P = PAINT[h.look];
    for (const [m, x, z, r] of [['bree-lobby-shell', 0, 0, 0], ['bree-reception', -3, -2.24, 0], ['bree-mail-wall', -3.25, -4.52, 0], ['bree-waiting-sofa', 3.15, -1.9, 0], ['bree-waiting-sofa', 3.15, 2.8, 180], ['bree-coffee-table', 3.15, .48, 0], ['bree-planter', -3.8, 3.6, 0], ['bree-planter', 4.2, -3.7, 0], ['bree-lift-frame', 0, -4.78, 0], ['bree-lift-cab', 0, -6.06, 0], ['bree-rug', 0, 1.55, 0], ['bree-ceiling', 0, 0, 0], ['bree-lift-ceiling', 0, -6.06, 0]]) R.put(m, x, z, r);
    R.box(0, 3.3, 0, 10, .12, 10, 0xefe9dc); R.box(0, 2.92, -4.91, 1.7, .6, .18, 0xb7a38c); R.box(0, 2.52, -6.1, 2.3, .08, 2.5, 0x849196); R.box(0, 2.44, -6.06, .9, .02, .9, 0xfff0d2, true); for (const [x, z] of [[-3, -1.8], [3, -1.6], [-3, 2.2], [3, 2.2], [0, 0]]) R.box(x, 3.21, z, .5, .02, .5, 0xfff0d2, true);
    /* the door to the parking level, beside the lift */ R.box(2.7, 1.08, -4.79, .98, 2.16, .05, 0x2f5550); R.box(2.7, 1.1, -4.8, 1.12, 2.26, .04, 0x4a4f52); R.box(3.08, 1.05, -4.74, .05, .16, .06, 0xc9c4b8);
    R.box(0, 2.71, 5.17, 2.2, .02, .5, 0xffe6b8, true); R.box(0, -.35, 5.35, 2.6, .7, .7, 0x8f8a80);
    R.finish([[-3, 2.8, -1.4, 1.1], [3, 2.8, -1.4, .9], [-3, 2.8, 2.4, .8], [3, 2.8, 2.4, .8], [0, 2.8, 0, .9], [0, 2.2, -6, .8], [0, 2.5, 5.6, .8], [0, 2.4, -4, .5]], P);
    this.apron(R, h, y);
    this.leaves = [-1, 1].map(s => R.leaf('bree-lift-door', s * .36, LOBBY.leaf)); this.panel = plate('G', .4, .12, '#ffe2ad', '#12191e'); this.panel.position.set(0, 2.56, -4.6); R.g.add(this.panel); this.inside = plate('G', .5, .2, '#ffe2ad', '#12191e'); this.inside.position.set(0, 2.28, -4.98); this.inside.rotation.y = PI; R.g.add(this.inside);
    const level = plate('Parking', .7, .15, '#fff1d6', '#2f5550'); level.position.set(2.7, 2.4, -4.77); R.g.add(level);
    const sign = plate(h.name, 2.3, .3, '#fff1d6', '#1b2022'); sign.position.set(0, 2.98, 5.03); sign.name = 'old sign'; R.g.add(sign); R.g.position.set(base.x - w.origin.x, y, base.z - w.origin.z); R.g.rotation.y = h.yaw; w.group.add(R.g);
    this.L = { key: w.regionKey, R, h, x: base.x, z: base.z, y, angle: h.yaw, lobby: true, name: h.name, group: R.g, groundAt: () => y + .016, spots: LOBBY.spots, dispose() {} }; const L = this.L; L.resolve = (x, z) => { const [u, v] = toHome(L, x, z), q = inLobby(u, v, this.open > .85 && !this.ride), p = toWorld(L, ...q); return { ...p, moved: Math.hypot(p.x - x, p.z - z) > 1e-4 }; };
    L.returnTo = { ...this.door, y: w.groundAt(this.door.x, this.door.z), vx: 0, vz: 0, vy: 0, yaw: h.yaw }; this.wall();
  }
  /* the street wall opens for the lobby whenever you are not upstairs */
  wall() { const L = this.L; if (!L) return; this.cut(L, L.angle, [0, 0, 5, 5.7], L.y - 1, L.y + 3.2); const P = this.w.pitU; if (!this.w.storeActive) { const c = toWorld(L, 0, -1.2); this.pit = { x: c.x, z: c.z }; P.uPitYaw.value = L.angle; } this.move(); }
  staff() { const w = this.w, L = this.L, p = toWorld(L, -3.1, -3.05), pal = { bree: { jacket: 0x2d3b36, pants: 0x20242a, trim: 0xb08b51, skin: 0x6e452e }, jozi: { jacket: 0x34506b, pants: 0x2a2c30, trim: 0xc9b26a, skin: 0x553422 }, salt: { jacket: 0xb0563f, pants: 0x34313a, trim: 0xe2c25c, skin: 0x9a6a48 } }[L.h.look], ac = w.a.combat.add('civilian', p.x - w.origin.x, p.z - w.origin.z, L.angle, { y: L.y + .016, palette: pal }); ac.brain = null; ac.noRespawn = ac.civilian = true; ac.name = L.h.host[0]; ac.streetFloor = () => L.y + .016; ac.groundFn = () => ac.streetFloor; this.host = ac; }
  unstaff() { if (this.host) this.w.a.combat.remove(this.host); this.host = null; }
  drop() { if(this.welcome.pending)this.w.play.close(); this.unstaff(); this.ride?.next?.dispose?.(); if (this.L) { const P = this.w.pitU; if (!this.w.storeActive) P.uPit.value.set(0, 0, 0, 0); this.L.R.dispose(); } this.L = null; this.pit = null; this.at = null; this.ride = null; this.open = 0; this.move(); }
  leave() { this.drop(); }
  /* the piers, posts and pots outside the door, for whoever walks or drives into them */
  boxes(x, z) { const L = this.L; return L?.front?.boxes && Math.hypot(L.h.x - x, L.h.z - z) < 24 ? L.front.boxes : []; }
  /* ---- in and out of the front door, without a cut ---- */
  enter() { const w = this.w, L = this.L; if (!L || w.home) return false; if (w.storeActive) w.deactivateStore(); w.home = L; w.a.camera.near = .06; w.a.camera.updateProjectionMatrix(); w.hud.querySelector('#ghome').textContent = 'Street'; return true; }
  out(jump) { const w = this.w; if (w.home !== this.L) return; if(this.welcome.pending)w.play.close(); if(this.ride){this.ride.next?.dispose?.();this.ride=null;} w.home = null; if (jump) Object.assign(w.walker, this.L.returnTo); w.a.camera.near = .4; w.a.camera.updateProjectionMatrix(); w.a.character.root.visible = true; w.hud.querySelector('#ghome').textContent = 'Home'; }
  /* ---- the lift ---- */
  go() { if (!this.ride) { this.ride = { t: 0, down: false }; this.w.a.hap?.(); this.w.a.fx?.play?.('click', .7); } }
  down() { const w = this.w, h = w.home; if (!h || h.lobby || this.ride) return; w.shell.computer.close(false); w.shell.tv.stand(false); if (!this.L) { w.street(); return; } w.shell.fade(() => { if (w.home !== h) return; h.dispose(); w.home = this.L; this.wall(); this.open = 0; this.ride = { t: RIDE.doors + 1, down: true }; this.stand(this.L, ...LOBBY.lift, 0); w.hud.querySelector('#ghome').textContent = 'Street'; }); }
  stand(h, u, v, face) { const w = this.w, p = toWorld(h, u, v), a = (h.yaw ?? h.angle) + face; Object.assign(w.walker, { ...p, y: h.y + .02, vx: 0, vy: 0, vz: 0, speed: 0, yaw: a }); w.a.cam.yaw = a + PI; w.a.cam.pitch = .06; }
  /* you turn round to watch the doors, as everybody does */
  face(yaw, dt) { const w = this.w, c = w.a.cam, d = Math.atan2(Math.sin(yaw + PI - c.yaw), Math.cos(yaw + PI - c.yaw)), k = 1 - Math.exp(-5 * dt); c.yaw += d * k; c.pitch += (.02 - c.pitch) * k; w.walker.yaw = c.yaw - PI; }
  room(L) { return L.h.flat === 'suite' ? suite(this.w) : this.flat(L.h); }
  /* the rooms upstairs are built while the lift is moving, and their materials readied, so the doors open on them and not on a black screen */
  prepare(R) { R.asked = true; const w = this.w, h = R.next = this.room(this.L); if (h) try { w.a.renderer.compileAsync?.(h.group, w.a.camera, w.a.scene)?.catch?.(() => {}); } catch {} }
  up() {
    const w = this.w, L = this.L, ride=this.ride; w.shell.fade(() => { if(w.home!==L||this.ride!==ride)return; const h=ride?.next; this.ride = null; if (!h) { this.open = 0; w.say('The lift is out of breath. Try again in a moment', 3000); return; }
      h.returnTo = L.returnTo; w.home = h; w.group.add(h.group); if (h.enter) this.stand(h, ...h.enter, h.face); else this.stand(h, 0, -6.2, 0); w.hud.querySelector('#ghome').textContent = 'Street'; const a=roomAssetStatus(h);w.say(a.timedOut||a.failed?'Some room furnishings are unavailable right now. Your room is safe to use.':h.name+' · floor '+L.h.floor,3000); const ready=w.coverRoomReveal?.(h);if(ready)ready.then(()=>{if(w.home===h)this.welcome.upstairs(h);});else this.welcome.upstairs(h); });
  }
  // Resume is not a lift cutscene, and must not advance or replay the
  // optional arrival quest. Use the same authored flat and return point.
  wakeFlat(){
    const w=this.w,L=this.L;if(!L||w.home&&w.home!==L||L.key!==w.regionKey||!this.kit.ok||!w.tiles.get(L.h.tile)?.data?.buildings?.some(b=>b.id===L.h.id))return false;
    if(L.h.flat==='suite'){w.home=null;w.upstairs();if(w.home){w.home.returnTo=L.returnTo;return true;}return false;}
    const h=this.room(L);if(!h)return false;
    h.returnTo=L.returnTo;w.home=h;w.group.add(h.group);w.a.camera.near=.06;w.a.camera.updateProjectionMatrix();this.stand(h,...h.enter,h.face);w.hud.querySelector('#ghome').textContent='Street';return true;
  }
  /* the stairs down the back to where your cars are, and the ramp out of it */
  park() { const w = this.w, L = this.L; w.shell.fade(() => { if (w.home !== L) return; const h = parking(this); h.returnTo = L.returnTo; w.home = h; w.group.add(h.group); this.stand(h, ...h.enter, h.face); w.life.event = 'home:parking'; w.say(w.life.garages.kept.length ? 'Your cars' : 'Six bays, all yours', 2600); }); }
  drive(said) { const w = this.w, L = this.L, h = w.home; if (!L || !h?.dispose) return; w.shell.fade(() => { if (w.home !== h) return; h.dispose(); w.home = L; this.out(true); this.wall(); w.life.valet(0); w.life.save(); w.life.event = 'home:drive'; if (said) w.say(said + '. It is at the kerb', 3400); }); }
  flat(h) {
    const w = this.w, F = FLATS[h.flat], R = new Room(this.kit, h.name + ' flat'), jozi = h.flat === 'jozi', angle = jozi ? h.yaw + PI : h.yaw, o = toWorld(h, 0, jozi ? -3.62 : -4.56), y = this.L.y + h.up; R.put(jozi ? 'jhb-flat-shell' : 'durban-shell', 0, 0); for (const [m, x, z, r, b] of F.things) R.put(m, x, z, r, b);
    if (jozi) { R.box(0, 2.62, 0, 6.4, .12, 7.2, 0xe9e4d8); R.box(2.01, 1.08, 3.5, 1.06, 2.16, .06, 0x6a4a35); R.box(1.62, 1.05, 3.45, .05, .14, .05, 0xc9c4b8); R.box(-.6, 2.5, .3, .3, .06, .3, 0xffedc8, true); R.box(-1.9, .02, 1.1, 1.9, .02, 1.5, 0x8a4f3a); }
    else { R.box(0, 2.77, .85, 6.5, .12, 7.5, 0xf1eee2); R.box(0, .43, 4.47, 1.3, .86, .1, 0xbacdc1); R.box(0, .89, 4.47, 1.3, .06, .16, 0x547975); R.box(3.03, 1.06, 1.3, .05, 2.12, .95, 0x547975); R.box(2.98, 1.05, .95, .05, .14, .05, 0xc9c4b8); R.box(-.4, 2.66, .4, .34, .06, .34, 0xffedc8, true); R.box(-.4, .02, .5, 2.3, .02, 1.6, 0x5b8a92); }
    R.finish(F.lamps,null,m=>lampLit(m,F.lamps,{...F,front:jozi?F.front:2.82,window:jozi?'back':'front'})); const solid = [...F.solid, ...R.solid]; this.cut({ x: o.x, z: o.z }, angle, F.hole, y - .1, y + F.high + .1); R.g.position.set(o.x - w.origin.x, y, o.z - w.origin.z); R.g.rotation.y = angle;
    const me = { x: o.x, z: o.z, y, angle, name: h.name, small: true, group: R.g, spots: F.spots, enter: F.enter, face: F.face, groundAt: () => y + .01, dispose: () => { me.gone = true;me.assets?.cancel(); me.extra?.dispose(); R.dispose(); } }; this.dress(me, h.flat, F, solid); me.resolve = (X, Z) => { let [u, v] = toHome(me, X, Z); [u, v] = clear(u, v, solid, .26); u = Math.max(-F.half + .26, Math.min(F.half - .26, u)); v = Math.max(F.back + .26, Math.min(F.front - .26, v)); const p = toWorld(me, u, v); return { ...p, moved: Math.hypot(p.x - X, p.z - Z) > 1e-4 }; }; return me;
  }
  /* The flat's shared dressing kit must settle before revealing this room. If its request expires, keep this visit's shell and core furniture stable. */
  dress(me, name, F, solid) {
    const D = DRESS[name], I = this.w.indoors; if (!D || !I?.furnish) return; const assets=me.assets=new RoomAssets(1); const set = () => { if (me.gone || me.extra || assets.sealed) return; if(!I.furn.ok){assets.finish(false);return;} const R = new Room(this.kit, 'dressing'); for (const [m, x, z, r, b, hang] of D.things) { const q = I.furn.m[m]; if (!q) continue; this.kit.extra[m] ||= q; R.put(m, x, z, r, !!b, hang ? hang - (q.b[4] + q.b[1]) / 2 : 0); }
      const [a, b] = D.bulbs, n = 15; for (let i = 0; i < n; i++) { const t = i / (n - 1), sag = Math.sin(t * PI * 3) ** 2 * .1; R.box(a[0] + (b[0] - a[0]) * t, a[1] - sag, a[2] + (b[2] - a[2]) * t, .045, .06, .045, i % 3 ? 0xffd89a : 0xffb765, true); }
      { const [cols, x0, x1, z0, z1, bx, bz] = D.boards, W = .24; for (let x = x0, i = 0; x < x1 - .02; x += W, i++) { const w = Math.min(W, x1 - x), from = x + w > bx ? bz : z0, cut = from + (z1 - from) * (.28 + .44 * ((i * 7 % 5) / 5)); R.box(x + w / 2, .006, (from + cut) / 2, w - .008, .012, cut - from - .008, cols[i % 3],false,0,FIXTURE.WOOD); R.box(x + w / 2, .006, (cut + z1) / 2, w - .008, .012, z1 - cut - .008, cols[(i + 1) % 3],false,0,FIXTURE.WOOD); }
        R.box(x0 - .005, 1.3, (z0 + z1) / 2, .012, 2.58, z1 - z0, D.wall); R.box(x0 + .012, .06, (z0 + z1) / 2, .025, .12, z1 - z0, D.skirt); R.box(x1 - .012, .06, (bz + z1) / 2, .025, .12, z1 - bz, D.skirt); const [xs, z, y, h, col] = D.drapes; for (const x of xs) for (let k = -2; k < 3; k++) R.box(x + k * .06, y, z + (k & 1 ? .025 : 0), .062, h, .05, k & 1 ? col : new THREE.Color(col).multiplyScalar(.86).getHex()); R.box((xs[0] + xs[1]) / 2, y + h / 2 + .02, z, xs[1] - xs[0] + .5, .03, .03, 0x3a332c); }
      R.finish(F.lamps,null,m=>lampLit(m,F.lamps,{...F,front:name==='jozi'?F.front:2.82,window:name==='jozi'?'back':'front'})); solid.push(...R.solid); me.extra = R; me.group.add(R.g); assets.finish(true); }; if (I.furn.ok) set(); else Promise.resolve(I.furnish()).then(set).catch(()=>assets.finish(false));
  }
  /* ---- what E does in the lobby ---- */
  use(id) {
    const w = this.w, L = this.L, sh = w.shell; this.n = (this.n || 0) + 1; if (id === 'up') { this.go(); return true; } if (id === 'park') { this.park(); return true; } if (id === 'rest') { w.life.daily.errands?.use({ s: { q: { do: 'sit' }, s: { seed: 1 }, x: L.x, z: L.z } }); return true; }
    if (id === 'post') { w.say(POST[(this.n * 5 + w.life.daily.me.nights) % POST.length], 4200); return true; }
    if (id === 'host') { if(this.welcome.offer())return true; const l = TALK[L.h.look]; sh.talk(L.h.host[0], L.h.host[1], l[this.n % l.length], [['close', 'Thank you']], L.name); return true; } return false;
  }
  update(dt) {
    const w = this.w, h = this.here, f = w.focus(); if (this.L && (this.L.key !== w.regionKey || !w.ready)) { if (w.home) w.street(); this.drop(); } if (!h || !w.ready) return; const d = Math.hypot(f.x - h.x, f.z - h.z);
    if (!this.L) { if (d < 150 && this.ready()) { if (this.kit.ok) this.build(); else this.kit.load().catch(e => { if (!this.told) { this.told = true; console.warn('homes', e); } }); } return; }
    if (d > 260 && !w.home) return this.drop(); this.move(); const L = this.L, me = w.walker, P = w.pitU; L.group.position.set(L.x - w.origin.x, L.y, L.z - w.origin.z); if (!w.storeActive && this.pit) { P.uPit.value.set(this.pit.x - w.origin.x, this.pit.z - w.origin.z, 5, 6.1); P.uPitYaw.value = L.angle; }
    if (!L.front) { const K = w.stage?.kit; if (K?.ok) { const A = new Room(this.kit, 'arrival'); L.front = arrive(L, A, K, w, plate, LOBBY.front) || {}; if (L.front.boxes) { const o = L.group.getObjectByName('old sign'); if (o) o.visible = false; } L.group.add(A.g); } else K?.load().catch(() => 0); } L.front?.night?.(.12 + .88 * (1 - w.a.env.day));
    L.group.visible = !w.home || !!w.home.lobby; const want = d < 45 && L.group.visible; if (want && !this.host) this.staff(); else if (!want && this.host) this.unstaff();
    const [u, v] = toHome(L, me.x, me.z), foot = !w.driving && !w.tour.mode && !w.god; if (!w.home && foot && Math.abs(me.y - L.y) < 1.2 && Math.abs(u) < .95 && v > 4 && v < 5.62) { const s = Math.sin(L.angle), c = Math.cos(L.angle); if (me.vx * s + me.vz * c < -.2 || v < 5) this.enter(); } else if (w.home === L && v > 5.66) this.out();
    const R = this.ride; let to = 0; if (R) { R.t += dt; if (!R.down && R.t < 1.3) this.face(L.angle, dt); if (R.down) { if (R.t > RIDE.up) this.ride = null; } else if (R.t > 1.35 && !R.asked) this.prepare(R); else if (R.t > RIDE.up && !R.sent) { const a=roomAssetStatus(R.next); if(a.ready){R.sent=true;this.up();}else if(!R.waiting){R.waiting=true;w.say("Preparing your room…",3500);} } const s = String(floorAt(R.t, L.h.floor, R.down) || 'G'); this.panel.write(s); this.inside.write(s); } else { this.panel.write('G'); this.inside.write('G'); to = w.home === L && Math.hypot(u, v + 5.4) < 2.7 ? 1 : 0; if (w.home === L && v < -4.3 && v > -5.3) to = 1; }
    this.open += Math.max(-dt / RIDE.doors, Math.min(dt / RIDE.doors, to - this.open)); const e = this.open * this.open * (3 - 2 * this.open); this.leaves.forEach((o, i) => { o.position.x = (i ? 1 : -1) * (.36 + .62 * e); });
  }
}
