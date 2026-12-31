// What makes a break-in a job with a beginning and an end: big things you carry out in both arms and put in a car, a card at the end that says how it went, and a name you make by being quiet.
// A clean job is one where nobody in the house knew, no alarm rang and nobody is looking for you. The rules are pure (tools/haul-test.mjs); no word here about how any of it is really done.
import * as THREE from 'three';
import { GOODS, bootOf } from './goods.js';
import { goodMesh } from './belongings.js';
import { h1 } from './stalls.js';

/* the pieces of furniture somebody could carry, what they are once they are yours, and how much they slow you down */
export const BIG = { tv: ['tvset', .62], guitars: ['guitar', .9], bike: ['bicycle', .72], records: ['turntable', .82], sewing: ['sewing', .66], drums: ['drum', .7], desk: ['laptop', .96] };
/* the desks that have a laptop standing open on them: the first two of the five in the home kit (tools/world/bake_home.py). Gives 0, 1 or -1 */
export const DESKS = 5, laptopOn = T => { if (T.k !== 'desk' || T.worn || T.bare || T.gone) return -1; const n = Math.floor(h1(Math.round(T.tone * 9973), 3, 853) * DESKS); return n < 2 ? n : -1; };
/* how each is held: height of its foot, half the distance between the hands, how far up it they are, and how far it leans over */
const GRIP = { tvset: [.84, .44, .14, 0], guitar: [1.02, .24, .02, 1.15], bicycle: [.5, .3, .52, 0], turntable: [1, .21, .03, 0], sewing: [.94, .19, .05, 0], drum: [.86, .23, .12, 0], laptop: [1.02, .15, .01, 0] };
export const RANK = ['Window shopper', 'Light fingers', 'Quiet feet', 'Night shift', 'Nobody saw a thing'], STEPS = [0, 3, 9, 20, 40];
export const level = n => STEPS.reduce((l, s, i) => n >= s ? i : l, 0);
/* boards creak less under somebody who has done this before, and the buyer pays better for a job nobody is talking about */
export const quiet = n => 1 - level(n) * .11;
export const bonus = (worth, clean, n) => clean && worth > 0 ? Math.max(20, Math.round(worth * (.08 + level(n) * .04) / 10) * 10) : 0;
export const grade = ({ clean, worth, big, secs }) => !clean ? worth > 0 ? 'Out with something' : 'Out with nothing' : worth >= 6000 ? 'The big one' : big ? 'Heavy lifting' : secs < 75 && worth >= 300 ? 'In and out' : worth > 0 ? 'Clean job' : 'Just looking';

export class Haul {
  constructor(life) { this.l = life; this.w = life.w; this.on = null; this.lying = null; this.job = null; this.done = null; this.stats = { jobs: 0, big: 0 }; }
  get me() { const m = this.l.data.me.haul; return m && typeof m === 'object' ? m : this.l.data.me.haul = { jobs: 0, clean: 0, best: 0, row: 0 }; }
  get H() { return this.w.indoors?.H; }
  pace() { return this.on ? BIG[this.on.from]?.[1] || .8 : 1; }
  quiet() { return quiet(this.me.clean || 0); }
  /* ---- the job ---- */
  open(I) { this.done = null; this.job = I.kind === 'house' || I.kind === 'flats' ? { id: I.id, name: I.name, t: 0, cash: 0, worth: 0, n: 0, big: 0, known: false } : null; }
  /* something went into your pocket */
  took(c) { const J = this.job; if (!J) return; const v = c.goods.reduce((n, g) => n + (GOODS[g]?.[2] || 0), 0); if (!v && !c.cash) return; J.cash += c.cash || 0; J.worth += v + (c.cash || 0); J.n++; }
  close(H) { const J = this.job; this.job = null; if (!J) return; if (H.known || H.siren > 0 && !H.stopped || this.w.police?.stars) J.known = true; if (J.n || this.on) this.done = { ...J, wait: this.on ? 60 : 1.6 }; }
  tell() {
    const J = this.done, w = this.w, m = this.me; this.done = null; if (!J || !J.n) return; const clean = !J.known && !w.police?.stars, add = bonus(J.worth, clean, m.clean || 0), was = level(m.clean || 0); m.jobs++; this.stats.jobs++; if (clean) { m.clean = (m.clean || 0) + 1; m.row = (m.row || 0) + 1; } else m.row = 0; const best = J.worth > (m.best || 0); if (best) m.best = J.worth;
    const n = Math.round(J.worth), s = `R ${n.toLocaleString('en-ZA').replace(/[, ]/g, ' ')} in ${J.n} ${J.n === 1 ? 'find' : 'finds'}`; if (add) this.l.pay(add); w.shell.card(grade({ clean, worth: J.worth, big: J.big, secs: J.t }), s + (clean ? ` · nobody knew${add ? ' · R ' + add + ' extra from the buyer' : ''}` : ' · they know somebody was there') + (best && m.jobs > 1 ? ' · your best yet' : ''), true);
    const up = level(m.clean || 0); if (up > was) setTimeout(() => w.shell.card(RANK[up], 'Floors creak less for you now, and buyers pay a little more', true), 4200); this.l.event = clean ? 'in:clean' : 'in:done'; this.l.save();
  }
  /* ---- carrying ---- */
  /* pick up what stands at `from` in a room */
  lift(from, def) { if (this.on) return false; const w = this.w; w.brawl.holster?.(); this.on = { from, def: def || BIG[from][0], hp: w.a.player.hp, t: 0 }; this.on.mesh = goodMesh(this.on.def); this.on.mesh.scale.setScalar(.92); this.l.group.add(this.on.mesh); w.a.hap?.(); w.a.fx?.play?.('thud', .35); w.say(this.on.def === 'laptop' ? 'You shut the lid. ' + 'E puts it in your bag' : `${GOODS[this.on.def][0]} · walk it out to a car`, 3200); return true; }
  putDown() {
    if (!this.on || this.w.driving) return;
    if (this.w.ko?.down || this.w.walker.c || this.w.walker.m) return;
    this.drop(false);
    this.w.say('Put down · E / □ to pick up', 1500);
  }
  drop(hard) {
    const o = this.on, w = this.w; if (!o) return; this.on = null; o.mesh.removeFromParent(); o.mesh.traverse(q => q.geometry?.dispose()); const at = w.walker;
    let x = at.x + Math.sin(at.yaw) * .7, z = at.z + Math.cos(at.yaw) * .7;
    if (w.home || w.solidAt?.(x,z) || Math.abs(w.groundAt(x,z) - at.y) > .55) { x = at.x; z = at.z; }
    if (hard && /tvset|turntable|laptop/.test(o.def)) { w.say('It hits the floor. That was glass', 2600); w.a.fx?.play?.('crate', 1); w.indoors?.creak?.(1); return; }
    if (this.lying) (this.otherDrops ||= []).push(this.lying); const y = w.home || x === at.x && z === at.z ? at.y : w.groundAt(x, z), mesh = goodMesh(o.def); this.l.group.add(mesh); this.lying = { ...o, mesh, x, y, z, home: w.home || null }; w.a.fx?.play?.('thud', .5); if (w.home) w.indoors?.creak?.(.35);
  }
  clear(all = true) {
    if (all) while (this.otherDrops?.length) this.removeDrop(this.otherDrops.pop());
    this.removeDrop(this.lying);
    this.lying = this.otherDrops?.pop() || null;
  }
  removeDrop(q) { if (!q) return; q.mesh.removeFromParent(); q.mesh.traverse(o => o.geometry?.dispose()); }
  /* into the car: from now on it is one of your things, and Stoep Market will sell it */
  load() { const o = this.on, w = this.w; if (!o) return; this.on = null; o.mesh.removeFromParent(); const G = this.l.daily.goods, boot = this.nearCar(), to = { by: 'took', cond: 2, place: w.shell.place?.() }, it = boot && (this.l.cargo?this.l.cargo.storeNew(o.def,to):G.add(o.def, { ...to, at: 'car' })) || (o.def === 'laptop' || !boot) && G.add(o.def, to) || null; if (!it) { this.on = o; this.l.group.add(o.mesh); w.say(boot ? `The boot is full: ${G.load} of ${G.boot}. Sell something, or come back with a bigger car` : 'Your bag is full. Put something in the car first', 3400); return; } const J = this.done || this.job; if (J) { J.worth += GOODS[o.def][2]; J.n++; J.big++; if (this.done) J.wait = .8; } this.stats.big++; w.a.fx?.play?.('door', .9); w.a.hap?.(); w.say(`${GOODS[o.def][0]} ${it.at === 'bag' ? 'in your bag' : `in the boot, ${G.load} of ${G.boot}`} · sell it on Stoep Market`, 3400); this.l.event = 'in:big'; this.l.save(); }
  /* is the car you drive right here, or are you in it? */
  nearCar(r = 3.8) { if(this.l.cargo)return this.l.cargo.access(); const w = this.w, c = w.car, me = w.walker; this.l.daily.goods.car ||= () => bootOf(w.car.clsId); return w.driving || !w.home && c.root.visible && Math.hypot(c.x - me.x, c.z - me.z) < r; }
  /* E while your arms are full, or beside something you put down */
  aim() {
    const w = this.w, me = w.walker; if (w.driving) return null;
    if (this.on) { const near = this.nearCar(), fits = near && this.l.daily.goods.fits(this.on.def); return { kind: 'haul', do: near ? 'load' : 'drop', text: near ? fits ? 'Put it in the car' : 'The boot is full' : 'Put it down' , ...(this.on.def === 'laptop' && !near ? { do: 'load', text: 'Put it in your bag' } : {}) }; }
    const q = this.lying; if (q && (q.home || null) === (w.home || null) && Math.hypot(q.x - me.x, q.z - me.z) < 1.7 && Math.abs(q.y - me.y) < 1.6) return { kind: 'haul', do: 'again', text: 'Pick up the ' + GOODS[q.def][0].toLowerCase() }; return null;
  }
  use(t) { if (t.do === 'load') return this.load(); if (t.do === 'drop') return this.drop(); const q = this.lying; if (q) { this.clear(false); this.lift(q.from, q.def); } }
  update(dt) {
    const w = this.w, o = this.on, me = w.walker, P = w.a.player; if (this.job) { this.job.t += dt; if (this.H?.known) this.job.known = true; }
    if (this.done && !w.home) { if (w.police?.stars) this.done.known = true; if ((this.done.wait -= dt) < 0) this.tell(); }
    if (this.lying) {
      const list = this.otherDrops ||= [];
      list.push(this.lying);
      let nearest = Infinity, index = -1;
      for (let i = list.length - 1; i >= 0; i--) {
        const q = list[i], d = Math.hypot(q.x - me.x, q.z - me.z);
        if (d > 160 || q.home && w.home !== q.home) { this.removeDrop(q); list.splice(i,1); continue; }
        q.mesh.visible = q.home === (w.home || null);
        q.mesh.position.set(q.x - w.origin.x, q.y, q.z - w.origin.z);
      }
      for (let i = 0; i < list.length; i++) {
        const q = list[i], d = Math.hypot(q.x-me.x,q.z-me.z);
        if (q.mesh.visible && Math.abs(q.y-me.y)<1.6 && d < nearest) { nearest=d; index=i; }
      }
      this.lying = index < 0 ? list.pop() : list.splice(index,1)[0];
    }
    if (!o) return; o.t += dt; if (w.driving) { this.load(); if (this.on) this.drop(); return; } if (w.ko?.down || w.swimming || me.swimming || P.hp < o.hp - 1 || w.brawl.weapon !== 'fists') return this.drop(P.hp < o.hp - 1); o.hp = P.hp;
    if (o.def === 'laptop') { this.laptopPose(); return; }
    const m = o.mesh, bob = Math.sin(o.t * 9) * Math.min(1, me.speed / 2) * .012; if (w.home && !w.a.character.root.visible) { const c = w.a.camera, f = this.v ||= new THREE.Vector3(); c.getWorldDirection(f); const l = Math.hypot(f.x, f.z) || 1, X = f.x / l, Z = f.z / l; const far = .82; m.position.set(c.position.x + X * far, c.position.y - 1.14 + bob, c.position.z + Z * far); m.rotation.y = Math.atan2(X, Z); } else { const Y = w.eyes?.turn(me.yaw) ?? me.yaw, far = w.home ? .56 : .48; m.position.set(me.x - w.origin.x + Math.sin(Y) * far, me.y + (GRIP[o.def]?.[0] || .82) + (w.home ? .12 : 0) + bob, me.z - w.origin.z + Math.cos(Y) * far); m.rotation.set(0, Y, GRIP[o.def]?.[3] || 0); }
  }
  // The laptop is rigidly shared by both palms; never put a camera-facing
  // copy in front of a body that isn't being drawn. Because charState runs
  // after the current player position is applied, targets and item agree.
  laptopPose() {
    const o=this.on,ch=this.w.a.character;if(o?.def!=='laptop'||!ch?.root)return null;
    const m=o.mesh,r=ch.root,point=this.lp||(this.lp=new THREE.Vector3());
    r.updateWorldMatrix(true,false);point.set(0,1.43,.47);r.localToWorld(point);
    m.position.copy(m.parent.worldToLocal(point));m.rotation.set(0,r.rotation.y,0);
    m.updateWorldMatrix(true,false);return m;
  }
  late() { const o=this.on,ch=this.w.a.character;if(o?.def==='laptop')o.mesh.visible=!!(ch?.root.visible&&(!this.w.eyes?.hid||ch.carryGrips&&(!ch.model||ch.model.boneOf?.('hand.R')&&ch.model.boneOf?.('hand.L')))); }
  /* where the hands go, in scene metres: under both sides of it */
  hands() { const o = this.on; if (!o) return null;
    if(o.def==='laptop'){
      const m=this.laptopPose();if(!m)return null;
      const q=m.getWorldQuaternion(new THREE.Quaternion()),up=new THREE.Vector3(0,1,0).applyQuaternion(q);
      const at=s=>m.localToWorld(new THREE.Vector3(s*.14,0,-.035)),R=at(-1),L=at(1),centre=p=>p.clone().addScaledVector(up,-.046);
      // Hold each side from outside, with the fingertips angled slightly down
      // under the laptop rather than pointed through its thin lid.
      const grip=s=>{const f=new THREE.Vector3(-s,-.72,.18).normalize().applyQuaternion(q),n=up.clone().addScaledVector(f,-up.dot(f)).normalize();return {w:1,p:m.localToWorld(new THREE.Vector3(s*.169,-.027,-.035)),f,n};};
      return {w:1,R:centre(R),L:centre(L),carry:{R:grip(-1),L:grip(1)}};
    }
    const [, half, up] = GRIP[o.def] || [0, .27, .16], m = o.mesh, c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y), at = k => ({ x: m.position.x + c * k - s * .04, y: m.position.y + up, z: m.position.z - s * k - c * .04 }); return { w: 1, R: at(-half), L: at(half) }; }
  page(row) { const m = this.me, L = level(m.clean || 0), next = STEPS[L + 1]; return m.jobs ? '<h4>Houses</h4>' + row(RANK[L], `${m.clean || 0} clean of ${m.jobs}${next ? `, ${next - (m.clean || 0)} more to move up` : ''}`, 'Best R ' + Math.round(m.best || 0)) : ''; }
}
