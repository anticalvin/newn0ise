import { districtMist } from '../../../src/core/atmosphere-profile.js';
// Places that are built when somebody goes there. A manifest from worlds.js goes in; out comes the same thing places.js gives for the first four (a scene, a sky, a grade, openings,
// ticks), made by Core's film kit: its procedural materials, its sun and sky, its instancing, and its triangles handed to Rapier so that everything you see can be stood on.
// Three are kept at a time. A place that cannot be built is reported and you stay where you were.
import * as THREE from 'three';
import { loadRapier } from '../../../src/core/phys.js';
import { air, cel, glow, snappy, rand, C } from './paint.js';
import { portal, card } from './places.js';
import { clampTo } from './data.js';
import { resolve, eastOrder, eastSlot } from './worlds.js';
import { weather, glowing } from './surface.js';
import { lampsOf } from './light.js';
import { Screens } from './screens.js';
import { rework, REWORKED } from './rework.js';
import { decorateBroadcast } from './broadcast-art.js';
import { authoredFilm } from './afterline-film.js';
import { SYMBOLS, hash, dice } from './symbols.js';
import { AMBIENT_SPECIES, instanceFish } from './fish-art.js';
import { prop, ambientFishShape, library } from './avatars.js';
import { galleryImageURL } from './gallery.js';
import { localModel, disposeModel } from './workshop-model.js';
const HALL = { terminal: () => import('./hall-terminal.js'), stacks: () => import('./hall-stacks.js'), pictures: () => import('./hall-pictures.js'), museum: () => import('./hall-museum.js') }, HALL_OF = { terminal: 'Terminal', stacks: 'Stacks', pictures: 'PictureHouse', museum: 'Museum' };
const V3 = THREE.Vector3, PI = Math.PI, KEEP = 3, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rest = () => new Promise(r => setTimeout(r, 0));
const FACE = '700 64px Futura, "Avenir Next", "Century Gothic", "Gill Sans", "Trebuchet MS", sans-serif';
/** Words on a wall: sharp, outside the brush, in the same hand as the rest of the network. */
export function sign(text, h, sky, o = {}) { const m = document.createElement('canvas').getContext('2d'); m.font = FACE; const w = Math.ceil(m.measureText(text).width) + 40, t = card(w, 88, g => { if (o.back) { g.fillStyle = o.back; g.fillRect(0, 0, w, 88); } g.font = FACE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.color || '#ffe9b8'; g.fillText(text, w / 2, 47); }), mat = cel({ map: t, clean: true, glow: 0.9, brush: 0, transparent: !o.back }, sky), q = new THREE.Mesh(new THREE.PlaneGeometry(h * w / 88, h), mat); q.userData.text = true; return q; }

export class Realms {
  constructor(app) { this.app = app; this.renderer = app.renderer; this.built = new Map(); this.pending = new Map(); this.kit = null; this.failed = new Map(); this.stats = { built: 0, dropped: 0, ms: {} }; }
  load() { return (this.kit ||= (globalThis.n0THREE = THREE, Promise.all([import(/* @vite-ignore */ new URL('./filmkit.js', import.meta.url).href), loadRapier()])).then(async ([K, R]) => ({ K, R, wasm: await K.engine() })).catch(e => { this.kit = null; throw e; })); }
  get(id) { const p = this.built.get(id); if (p) p.used = performance.now(); return p || null; }
  /** Builds once however many ask. `hold` are places that must not be dropped to make room. */
  open(id, hold = []) { const p = this.get(id); if (p) return Promise.resolve(p); if (!this.pending.has(id)) this.pending.set(id, this.make(id).then(q => { this.built.set(id, q); q.used = performance.now(); this.trim([id, ...(id.startsWith('~w:') ? ['city'] : []), ...hold]); return q; }).finally(() => this.pending.delete(id))); return this.pending.get(id); }
  trim(hold = []) { const all = [...this.built].filter(([k]) => !hold.includes(k)).sort((a, b) => a[1].used - b[1].used); while (this.built.size > KEEP && all.length) { const [k, p] = all.shift(); this.built.delete(k); p.dispose(); this.stats.dropped++; } }
  drop(id) { const p = this.built.get(id); if (p) { this.built.delete(id); p.dispose(); } }
  async make(id) {
    const w = resolve(id); if (!w?.film) throw Error('There is no place called ' + id); if (w.city || w.page || w.hall) { const t = performance.now(), M = await (w.hall ? HALL[w.hall]() : w.city ? import('./citybuild.js') : import('./folio.js')), base = new URL('../../../assets/', import.meta.url), Q = w.hall ? new M[HALL_OF[w.hall]](w, this.app, base) : w.city ? new M.OpenCity(w, this.app, base) : new M.Folio(w, this.app, base); try { await Q.build(); } catch (e) { Q.dispose(); throw e; } this.stats.built++; this.stats.ms[id] = Math.round(performance.now() - t); return Q; } const { K, R, wasm } = await this.load(), t0 = performance.now(), { film, art } = await authoredFilm(w, K.compile); await rest(); const P = new Place(w, film, { K, R, wasm, renderer: this.renderer }); P.art = art; try { await P.build(); } catch (e) { P.dispose(); throw e; } this.stats.built++; this.stats.ms[id] = Math.round(performance.now() - t0); return P;
  }
  dispose() { for (const p of this.built.values()) p.dispose(); this.built.clear(); }
}

class Place {
  constructor(w, film, kit) { this.w = w; this.id = w.id; this.film = film; this.kit = kit; this.scene = new THREE.Scene(); this.sky = air(); this.portals = {}; this.ticks = []; this.pickups = {}; this.own = []; this.cols = []; this.now = 0; this.parts = []; this.local = []; this.made = true; }
  async build() {
    const { K, wasm, renderer, R } = this.kit, w = this.w, film = this.film, S = this.scene, low = w.snap > 0; if(w.workshop && (film.counts.triangles>400000 || film.copies.length>1500)) throw Error('The compiled scene is too heavy. Reduce its detail.'); this.air = K.buildSky({ THREE, renderer, scene: S, film, skyMap: wasm.sky, shadow: 42, mapSize: 2048, width: 512 }); await rest();
    const baked = new Map(); this.bake = (m, n, tile, floor, wet) => { const k = [m.join(), n, tile, floor, wet].join('|'); if (!baked.has(k)) baked.set(k, wasm.bake(m, n, tile, floor, wet)); return baked.get(k); };
    this.live = K.buildWorld({ THREE, film, bake: this.bake, colors: wasm.colors, size: low ? 64 : 256, maxCopies: 30000, lights: 7, detail: film.counts.triangles > 3e6 ? 3 : 1.7, anisotropy: 4, surfaceDetail: !low && w.id === 'market', practicalShadows: !low && renderer.domElement.clientWidth>760, practicalEye: [w.anchors.start?.[0]||0,1.6,w.anchors.start?.[1]||0] }); S.add(this.live.group); const L = w.look, age = { wet: L.wet || 0, grime: L.grime ?? 0.6, time: this.sky.nnTime }; this.age = age; for (const m of this.live.materials) weather(m, age); if (low) for (const m of this.live.materials) { this.sky.nnSnap.value = w.snap; snappy(m, this.sky); for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (m[k]) m[k].magFilter = THREE.NearestFilter; } await rest();
    // the sky's exposure belongs to the picture; figures painted with hard light are told it, so a person looks the same on the moon as at the bar
    if(Number.isFinite(L.environment)) S.environmentIntensity=clamp(L.environment,0,1);
    const e = this.expo = this.air.exposure * (w.look.light || 1); this.sky.nnExp.value = e; const fog = S.fog; if (fog?.isFogExp2 && w.look.fog) fog.density *= w.look.fog; const f = fog ? fog.color.clone().multiplyScalar(e) : C('#000'); this.sky.nnFar.value.copy(f); this.sky.nnHigh.value.copy(f); if(fog && !w.workshop && !w.snap) this.sky.nnMist.value.fromArray(districtMist(w.id)); this.sky.nnAir.value.set(fog ? 0.4 / fog.density : 900, fog ? 2.6 / fog.density : 2000, fog ? 0.95 : 0); this.sky.nnShade.value.set('#2a2440'); this.sky.nnFill.value.set('#3a3a44');
    this.grade = { ...w.look, expo: e, ink: w.look.ink }; { const real = lampsOf(this.live.group), F = film.lights, more = []; for (let i = 0; i < F.length && more.length < 900; i += 12) { const p = Math.max(F[i + 3], F[i + 4], F[i + 5]); if (!real.some(l => Math.abs(l.p.x - F[i]) + Math.abs(l.p.y - F[i + 1]) + Math.abs(l.p.z - F[i + 2]) < 0.01)) more.push({ p: new V3(F[i], F[i + 1], F[i + 2]), c: [F[i + 3] * 0.8, F[i + 4] * 0.8, F[i + 5] * 0.8], r: clamp(4 + Math.sqrt(p), 5, 13) }); } const hum = fog ? 0.004 : 0.0025; this.lit = { lamps: [...real, ...more, ...glowing(film)], sun: this.air.sun, haze: L.haze ?? hum, air: L.air ?? (fog ? 0.012 + Math.min(.009,districtMist(w.id)[0]) : 0.004), wet: L.wet || 0, shine: true, ao: 1, bounce: L.bounce ?? 1, lampK: L.lampK ?? 1 }; } this.phys(R); await rest(); this.openings(); await this.things(); if (w.workshop) { for (const m of w.models) {
      const loaded = await localModel(m);
      // A self-contained static model keeps its material and its actual collision triangle mesh.
      S.add(loaded.group); this.own.push({dispose:()=>disposeModel(loaded.group)});
      const b=loaded.bounds, a=w.anchors.start;
      if (Math.max(Math.abs(b.min.x),Math.abs(b.max.x),Math.abs(b.min.z),Math.abs(b.max.z)) > Math.max(...w.bounds.map(Math.abs)) || b.max.y>110 || b.min.y < -20) throw Error('Model '+m.name+' crosses the world boundary. Move or resize it.');
      if (a[0]>b.min.x-.5&&a[0]<b.max.x+.5&&a[1]>b.min.z-.5&&a[1]<b.max.z+.5&&b.max.y>0.2&&b.min.y<2.2) throw Error('Model '+m.name+' blocks the starting point. Move the model or the start.');
      this.solid(loaded.triangles,null,this.fixed); await rest();
    } } if (w.parts) await this.pieces(); if (REWORKED.includes(w.id)) await rework(this); this.bake = null; S.updateMatrixWorld(true); this.world.step();
  }
  // ---------- what can be stood on ----------
  phys(R) {
    this.R = R; this.world = new R.World({ x: 0, y: 0, z: 0 }); this.fixed = this.world.createRigidBody(R.RigidBodyDesc.fixed()); const w = this.w, B = Math.max(...w.bounds.map(Math.abs)) + 10, n = clamp(Math.round(B * 2 / 0.8), 12, 190), v = new Float32Array((n + 1) ** 2 * 3), ix = new Uint32Array(n * n * 6); let q = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = (i / n - 0.5) * 2 * B, z = (j / n - 0.5) * 2 * B, o = (j * (n + 1) + i) * 3; v[o] = x; v[o + 1] = this.film.groundY(x, z); v[o + 2] = z; if (i < n && j < n) { const a = j * (n + 1) + i; ix.set([a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2], q); q += 6; } }
    this.solid(v, ix, this.fixed); for (const t of triangles(this.film, B)) this.solid(t, null, this.fixed); const c = this.ctrl = this.world.createCharacterController(0.02); c.enableAutostep(0.4, 0.16, true); c.enableSnapToGround(0.35); c.setMaxSlopeClimbAngle(56 * PI / 180); c.setMinSlopeSlideAngle(62 * PI / 180); this.body = this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -500, 0)); this.world.step();
  }
  solid(v, ix, body) { if (!v.length) return null; const c = this.world.createCollider(this.R.ColliderDesc.trimesh(v, ix || new Uint32Array(v.length / 3).map((_, i) => i)), body); return c; }
  size(r, tall) { const k = r.toFixed(2) + tall.toFixed(2); if (k === this.sizeK) return; this.sizeK = k; if (this.capsule) this.world.removeCollider(this.capsule, false); const h = clamp(tall, 0.5, 2.15), rad = Math.min(r, h / 2 - 0.02); this.half = h / 2; this.capsule = this.world.createCollider(this.R.ColliderDesc.capsule(h / 2 - rad, rad), this.body); }
  /** Move a body standing at `pos` (its feet) by `d`. `up` is +1, or -1 for somebody who has agreed that the other city is the ground. */
  step(pos, d, up, snap) {
    const y = pos.y + up * (this.half + 0.02), c = this.ctrl; if (up !== this.upWas) { this.upWas = up; c.setUp({ x: 0, y: up, z: 0 }); } if (snap !== this.snapWas) { this.snapWas = snap; snap ? c.enableSnapToGround(0.35) : c.disableSnapToGround(); } this.body.setTranslation({ x: pos.x, y, z: pos.z }, false); this.capsule.setTranslation({ x: pos.x, y, z: pos.z }); c.computeColliderMovement(this.capsule, d, this.R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, k => k.handle !== this.capsule.handle); const m = c.computedMovement(); pos.x += m.x; pos.y += m.y; pos.z += m.z; clampTo(this.id, pos); return c.computedGrounded();
  }
  ray(from, dir, max) { const h = this.world.castRay(new this.R.Ray(from, dir), max, true, this.R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, undefined, k => k.handle !== this.capsule?.handle); return h ? { d: h.timeOfImpact, body: h.collider.parent()?.handle } : null; }
  /** The floor under a point, looked for from a little above `y`. */
  floor(x, z, y = 1.2, up = 1) { const h = this.ray({ x, y: y + up * 1.1, z }, { x: 0, y: -up, z: 0 }, 90); return h ? y + up * (1.1 - h.d) : up > 0 ? this.film.groundY(x, z) : this.w.laws.flip; }
  // ---------- ways out, words, and things to pick up ----------
  openings() {
    const S = this.scene, wood = cel({ vertex: false, color: '#5a3a2a' }, this.sky), brass = cel({ color: '#d9a93c', glow: 0.2 }, this.sky); this.own.push(wood, brass); for (const [id, l] of Object.entries(this.w.links)) {
      const y = l.y || this.floor(l.at[0], l.at[1], l.up ? 58 : Math.max(0, this.film.groundY(l.at[0], l.at[1])) + 0.9, l.up ? -1 : 1); l.y3 = y; if (l.kind === 'door' || l.kind === 'tv') { const p = this.portals[id] = portal({ ...l, y: l.kind === 'tv' ? l.y : y }, '#e8c890'); p.dim = this.expo; p.u.c.value.multiplyScalar(1 / this.expo); S.add(p.mesh); this.own.push(p.mesh.geometry, p.mesh.material); if (l.kind === 'door') { const c = Math.cos(l.yaw), s = Math.sin(l.yaw), bar = (w, h, d, x, yy, m) => { const g = new THREE.BoxGeometry(w, h, d), b = new THREE.Mesh(g, m); b.position.set(l.at[0] + c * x, y + yy, l.at[1] - s * x); b.rotation.y = l.yaw; b.castShadow = b.receiveShadow = true; S.add(b); this.own.push(g); }; for (const k of [-1, 1]) bar(0.2, l.h + 0.2, 0.36, k * (l.w / 2 + 0.1), l.h / 2 + 0.1, wood); bar(l.w + 0.6, 0.22, 0.42, 0, l.h + 0.11, wood); bar(l.w + 0.4, 0.04, 0.8, 0, 0.02, brass); } }
      else { const g = glow('#ffdf9a', { k: 0.5 / this.expo, frag: 'vec2 q=v-.5;float r=length(q)*2.;float a=smoothstep(1.,.86,r)*smoothstep(.72,.86,r)*(.75+.25*sin(t*1.6));' }), m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), g); m.rotation.x = l.up ? PI / 2 : -PI / 2; m.position.set(l.at[0], y + (l.up ? -0.09 : 0.09), l.at[1]); S.add(m); this.own.push(m.geometry, g); this.ticks.push((dt, t) => { g.uniforms.t.value = t; }); }
    }
    for (const [text, x, y, z, turn, h] of this.w.signs || []) { const s = sign(text, h, this.sky), a = turn * PI / 180; s.position.set(x + Math.sin(a) * 0.09, y, z + Math.cos(a) * 0.09); s.rotation.y = a; S.add(s); this.own.push(s.geometry, s.material.map, s.material); }
    for (const [k, [item, at]] of Object.entries(this.w.pick || {})) { const up = at[1] > 40; this.pickups[k] = [item, new V3(at[0], up ? at[1] - 0.6 : Math.max(at[1] + 0.35, this.floor(at[0], at[2], at[1] + 1) + 0.7), at[2])]; }
  }
  async things() {
    const w = this.w, S = this.scene, r = dice(hash('things', w.id)); if (w.glass || w.floorlife) { this.glass = new Screens(S, this.sky, this.own); for (const g of w.glass || []) this.glass.hang(g); if (w.floorlife) this.glass.carpet(w.floorlife, this.floor(w.floorlife[1], w.floorlife[2], 1.4)); } if(w.broadcast) decorateBroadcast(this);if (w.id === 'still') this.rain();
    if (w.fish) await this.school(w.fish, r);
    if (w.made) { // the smaller things that go with what the place is about, from the shared library, half buried in it
      const L = await library().catch(() => null), list = [...new Set(w.syms.flatMap(s => SYMBOLS[s].lib || []))].filter(id => L?.prop.has(id)); if (list.length) for (let i = 0; i < 16; i++) { const id = list[i % list.length], a = r() * PI * 2, q = r.range(8, 34), x = Math.cos(a) * q, z = Math.sin(a) * q; if (Object.values(w.links).some(l => Math.hypot(l.at[0] - x, l.at[1] - z) < 4) || Math.hypot(x, z - 36) < 5) continue; const m = prop(id, this.sky, {}), big = Math.max(...L.prop.get(id).size), k = big < 0.7 ? r.range(2, 5) : big < 2 ? r.range(0.9, 1.9) : 1; m.scale.setScalar(k); m.position.set(x, this.film.groundY(x, z) - 0.02, z); m.rotation.set(r() < 0.3 ? r.range(-0.3, 0.3) : 0, r() * 6.3, 0); S.add(m); } }
    if (w.frames) for (let i = 0; i < w.frames; i++) { const s = i % 2 ? 1 : -1, z = 24.5 - Math.floor(i / 2) * 7, g = new THREE.Group(), gold = cel({ color: '#c9973a' }, this.sky), blank = cel({ color: '#d8c9a4', clean: true }, this.sky), f = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.4, 0.14), gold), q = new THREE.Mesh(new THREE.PlaneGeometry(2.76, 2.06), blank); q.position.z = 0.085; g.add(f, q); g.position.set(s * 10.6, 2.35, z); g.rotation.y = -s * PI / 2; S.add(g); this.own.push(f.geometry, q.geometry, gold, blank); (this.hung ||= []).push({ q, blank, group:g, at: [s * 9.2, z] }); }
  }
  /** Real authored references and personal snapshots, with inspectable captions. */
  hang(list) { if (!this.hung) return; this.local=[];this.hung.forEach((h,i)=>{const p=list[i],url=galleryImageURL(p);if(p&&h.current===p.key&&h.url===url&&h.pic){this.local.push({at:h.at,reach:2.1,label:'Inspect '+p.name,action:'gallery',id:p.key});return;}h.current=p?.key;h.url=url;h.pic?.dispose();h.pic=null;h.caption?.removeFromParent();if(h.caption){h.caption.geometry.dispose();h.caption.material.map?.dispose();h.caption.material.dispose();h.caption=null;}h.q.material=h.blank;if(!p||!url)return;const t=new THREE.TextureLoader().load(url);t.colorSpace=THREE.SRGBColorSpace;const m=cel({map:t,clean:true,glow:.75,brush:0},this.sky);h.pic={dispose(){t.dispose();m.dispose();}};h.q.material=m;const caption=sign((p.kind==='memory'?'MEMORY / ':'EXHIBIT / ')+p.name,.16,this.sky,{back:'#171821',color:'#ede5d0'});caption.position.set(0,-1.37,.1);const size=caption.geometry.parameters.width||1;if(size>2.9)caption.scale.x=2.9/size;h.group.add(caption);h.caption=caption;this.local.push({at:h.at,reach:2.1,label:'Inspect '+p.name,action:'gallery',id:p.key});}); }
  /** The Memory Garden records personal tending as small persistent markers.
      They are decorative, local and deliberately not server/global progress. */
  gardenTending(count) {if(this.id!=='memory')return;const n=Math.max(0,Math.min(6,Math.floor(count)||0));if(this.tendedCount===n)return;this.clearTending();this.tendedCount=n;const G=this.tendedGroup=new THREE.Group();G.name='local retained memory flowers';const stem=new THREE.CylinderGeometry(.035,.045,.42,8),leaf=new THREE.SphereGeometry(.095,8,6),petal=new THREE.SphereGeometry(.09,8,6),core=new THREE.SphereGeometry(.07,9,6),green=cel({color:'#506c58'},this.sky),warm=cel({color:'#e1b877',glow:.3},this.sky),pale=cel({color:'#dbe7c8'},this.sky);this.tendedMaterials=[stem,leaf,petal,core,green,warm,pale];for(let i=0;i<n;i++){const a=i/6*PI*2+.2,x=Math.cos(a)*4.8,z=Math.sin(a)*4.8,y=this.floor(x,z,1.2),g=new THREE.Group();g.position.set(x,Number.isFinite(y)?y:0,z);const stalk=new THREE.Mesh(stem,green);stalk.position.y=.21;g.add(stalk);for(const side of [-1,1]){const l=new THREE.Mesh(leaf,green);l.position.set(side*.09,.18,0);l.scale.set(1.3,.35,.6);l.rotation.z=side*.5;g.add(l);}for(let k=0;k<6;k++){const a=k/6*PI*2,p=new THREE.Mesh(petal,pale);p.position.set(Math.cos(a)*.085,.44,Math.sin(a)*.085);p.scale.set(1,.45,1);g.add(p);}const heart=new THREE.Mesh(core,warm);heart.position.y=.455;g.add(heart);G.add(g);}this.scene.add(G);}
  clearTending(){this.tendedGroup?.removeFromParent();this.tendedGroup=null;for(const d of this.tendedMaterials||[])d.dispose();this.tendedMaterials=[];}
  rain() { const n = 5200, r = rand(171717), g = new THREE.CylinderGeometry(0.0075, 0.012, 0.3, 5), m = new THREE.MeshBasicMaterial({ color: C('#dfe9f2').multiplyScalar(0.7 / this.expo), transparent: true, opacity: 0.62, depthWrite: false }), q = new THREE.InstancedMesh(g, m, n), M = new THREE.Matrix4(), at = new Float32Array(n * 3); for (let i = 0; i < n; i++) at.set([(r() - 0.5) * 26, r() * 13, (r() - 0.5) * 112], i * 3); const lay = t => { for (let i = 0; i < n; i++) { const y = ((at[i * 3 + 1] - t * 8.5) % 13 + 13) % 13; q.setMatrixAt(i, M.makeTranslation(at[i * 3], y, at[i * 3 + 2])); } q.instanceMatrix.needsUpdate = true; }; lay(0); q.frustumCulled = false; this.scene.add(q); this.own.push(g, m, q); let was = 0; this.ticks.push(() => { if (this.now !== was) lay(was = this.now); }); }
  async school(n,r){
    // Existing three licensed fish body models, bounded to three instance draws.
    const count=Math.min(60,n),species=await Promise.allSettled(AMBIENT_SPECIES.map(ambientFishShape));
    for(const [i,asset] of species.entries()){
      if(asset.status!=='fulfilled')continue;const defs=[];
      for(let j=i;j<count;j+=species.length){
        const phase=r()*6.3,rad=r.range(9,30),size=r.range(.8,1.75),isFlood=this.id==='flood',lanes=!!this.w.lanes;
        defs.push({phase,r:rad,y:isFlood?-.8+r.range(-.32,.15):r.range(2,11),speed:lanes?r.range(1.6,2.7):r.range(.07,.15),scale:isFlood?size*.50:lanes?size*1.4:size,bob:isFlood?.08:.35,dir:j%2?1:-1});
      }
      const F=instanceFish(this.scene,this.sky,asset.value,defs,this.w.lanes?'lanes':'orbit');
      this.ticks.push((dt,t)=>F.update(t));this.own.push(F);
    }
  }
  // ---------- places made of parts that move ----------
  async pieces() {
    const { K, wasm, R } = this.kit, eye = new THREE.PerspectiveCamera(60, 1, 0.1, 500); eye.position.set(0, 9, 40); eye.lookAt(0, 6, 0); eye.updateMatrixWorld(true); const defs = this.w.parts();
    for (const d of defs) { const film = K.compile(d.spec); await rest(); let live = null, hard = null; for (let c = 0; c < (d.copies || 1); c++) { live ||= K.buildWorld({ THREE, film, bake: this.bake, colors: wasm.colors, size: 256, maxCopies: 4000, lights: 0, detail: 2, anisotropy: 4 }); for (const m of live.materials) weather(m, this.age); live.update(eye, 900, 1.6); const g = new THREE.Group(), body0 = c ? live.group.clone() : live.group; g.add(body0); this.scene.add(g); const body = this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()); hard ||= triangles(film, 40); for (const t of hard) this.solid(t, null, body); this.parts[c * defs.length + defs.indexOf(d)] = { d, g, live, body, p: new V3(), yaw: 0, dp: new V3() }; await rest(); } }
  }
  put(q, x, y, z, yaw) { q.dp.set(x, y, z).sub(q.p); q.p.set(x, y, z); q.yaw = yaw; q.g.position.copy(q.p); q.g.rotation.y = yaw; q.body.setTranslation(q.p, true); q.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, true); }
  /** The Eastern District between two orders: k 0..1. Blocks are lifted out, carried along the streets at their own height, and set down. */
  arrange(a, b, k) {
    const A = eastOrder(a), B = eastOrder(b), to = new Map(B.map((o, i) => [o.b, { i, turn: o.turn }])); A.forEach((o, i) => { const q = this.parts[o.b], t = to.get(o.b), [x0, z0] = eastSlot(i), [x1, z1] = eastSlot(t.i), late = (o.b * 7 % 16) / 16 * 0.28, u = clamp((k - late) / 0.72, 0, 1), s = v => { const c = clamp(v, 0, 1); return c * c * c * (c * (c * 6 - 15) + 10); }, lift = 9 + o.b * 2.4, e1 = s((u - 0.2) / 0.32), e2 = s((u - 0.48) / 0.32), y = lift * (s(u / 0.24) - s((u - 0.76) / 0.24)), still = i === t.i && o.turn === t.turn, y0 = o.turn * PI / 2, y1 = t.turn * PI / 2; let dy = y1 - y0; if (dy > PI) dy -= 2 * PI; if (dy < -PI) dy += 2 * PI; this.put(q, x0 + (x1 - x0) * e1, still ? 0 : y, z0 + (z1 - z0) * e2, y0 + dy * s((u - 0.3) / 0.4)); });
    this.moving = k > 0 && k < 1; this.world.step();
  }
  mend(turns, whole, dt) { this.parts.forEach((q, i) => { const d = q.d, to = whole ? d.home : d.at, want = whole ? 0 : turns[i] * PI / 2 + 0.5, k = 1 - Math.exp(-3 * dt); let dy = Math.atan2(Math.sin(want - q.yaw), Math.cos(want - q.yaw)); if (q.fresh !== undefined && Math.abs(dy) < 1e-3 && Math.hypot(to[0] - q.p.x, to[1] - q.p.z) < 1e-3) return; const j = q.fresh === undefined ? 1 : k; q.fresh = 1; this.put(q, q.p.x + (to[0] - q.p.x) * j, 0.03, q.p.z + (to[1] - q.p.z) * j, q.yaw + dy * j); }); this.world.step(); }
  // ---------- a home's own things ----------
  furnish(list) {
    this.set ||= new THREE.Group(); if (!this.set.parent) this.scene.add(this.set); if (this.setBody) this.world.removeRigidBody(this.setBody); this.setBody = this.world.createRigidBody(this.R.RigidBodyDesc.fixed()); const body = this.setBody; for (const o of [...this.set.children]) this.set.remove(o); for (const t of list) { const m = prop(t.p, this.sky, {}); m.position.set(t.x, t.y, t.z); m.rotation.y = t.r; m.scale.setScalar(t.s); m.userData.thing = t; this.set.add(m); m.ready.then(() => { if (this.gone || this.setBody !== body) return; const s = m.geometry.userData.info.size.map(v => v * t.s / 2); if (s[1] < 0.06) return; this.world.createCollider(this.R.ColliderDesc.cuboid(Math.max(0.03, s[0] * 0.94), s[1], Math.max(0.03, s[2] * 0.94)).setTranslation(t.x, t.y + s[1], t.z).setRotation({ x: 0, y: Math.sin(t.r / 2), z: 0, w: Math.cos(t.r / 2) }), body); this.world.step(); }).catch(() => {}); }
  }
  /** env: {camera, tall, p (who the light follows), tick (seconds of stopped time to let through)} */
  update(dt, t, env) { const slow = this.w.laws.time ?? 1, let_ = env?.tick > 0 ? 1 : slow; this.now += dt * let_; this.sky.nnTime.value = this.now; if (env?.p) this.air.aim(env.p); if (env?.camera) { this.live.practicalShadows = !this.w.snap && !!env.practicalShadows; const prev=this.live.shadowBudget?.chosen; this.live.update(env.camera, env.tall || 900); if(this.live.shadowBudget?.chosen!==prev)this.kit.renderer.shadowMap.needsUpdate=true; } this.live.at(this.now); this.glass?.step(dt, this.now, env?.camera?.position); for (const f of this.ticks) f(dt * let_, this.now, env || {}); }
  dispose() { this.dropped = true; if (this.gone) return; this.gone = true; this.live?.dispose(); for (const l of new Set(this.parts.map(q => q?.live))) l?.dispose(); this.air?.dispose(); for (const h of this.hung || []) {h.pic?.dispose();if(h.caption){h.caption.geometry.dispose();h.caption.material.map?.dispose();h.caption.material.dispose();}}this.clearTending(); for (const o of this.own) o.dispose?.(); this.scene.traverse(o => { if (o.isLight) o.shadow?.map?.dispose(); }); this.ctrl && this.world.removeCharacterController(this.ctrl); this.world?.free(); this.world = null; this.scene.clear(); }
}
/** The triangles of a film scene that a body can touch, in batches. Leaves, water, paper and stand-ins for shadows are left out. */
export function triangles(film, B) {
  const M = film.mats, out = []; let pos = [], tris = 0; const flush = () => { if (pos.length) out.push(new Float32Array(pos)); pos = []; };
  for (const c of film.copies) {
    if (c.rays !== undefined && !(c.rays & 1)) continue; const q = film.meshes[c.mesh], P = q.pos, all = c.m.length / 12; let lo = 1e9, hi = -1e9, wide = 0; for (let i = 0; i < P.length; i += 3) { lo = Math.min(lo, P[i + 1]); hi = Math.max(hi, P[i + 1]); wide = Math.max(wide, Math.abs(P[i]), Math.abs(P[i + 2])); } if ((hi - lo < 0.25 && all > 1 && wide < 1) || wide > 700) continue;
    const list = []; for (let t = 0; t < q.mat.length; t++) { const m = q.mat[t] * 32; if (M[m + 26] > 0 || M[m + 11] === 15) continue; const o = t * 9, ys = Math.min(P[o + 1], P[o + 4], P[o + 7]), ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2], area = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2; if (area > 0.3 || (ys < lo + 3.2 && area > 0.0015)) list.push(t); }
    if (!list.length || (list.length * all > 1.2e5 && all > 60)) continue;
    for (let k = 0; k < all; k++) { const m = c.m, o = k * 12, x = m[o + 9], z = m[o + 11], s = Math.max(Math.hypot(m[o], m[o + 1], m[o + 2]), Math.hypot(m[o + 6], m[o + 7], m[o + 8])) * wide; if (Math.abs(x) > B + s || Math.abs(z) > B + s || tris > 4e5) continue; for (const t of list) for (let v = 0; v < 9; v += 3) { const a = P[t * 9 + v], b = P[t * 9 + v + 1], d = P[t * 9 + v + 2]; pos.push(m[o] * a + m[o + 3] * b + m[o + 6] * d + x, m[o + 1] * a + m[o + 4] * b + m[o + 7] * d + m[o + 10], m[o + 2] * a + m[o + 5] * b + m[o + 8] * d + z); } tris += list.length; if (pos.length > 6e5) flush(); }
  } flush(); return out;
}
