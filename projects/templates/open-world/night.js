import { media, CALM } from '../../../src/core/media.js';
// After midnight. Things from a bar or a corner shop that change how the night looks, and nothing else: no strength, no speed, no reward. Take too much and the evening ends for you: you wake up hours later somewhere in the same streets, with everything you had.
// All of it is made up for this game: the names, the looks and how long they last say nothing about real things. You can turn it down or off (You · Night effects). add(), look(), fade(), corner() are pure (tools/night-test.mjs).
export const NIGHT = {
  'Moonlight lager': { kind: 'glow', k: .24, say: 'Everything is a bit warmer' }, 'Klipspringer': { kind: 'glow', k: .38, say: 'The floor has opinions' },
  'Corner smokes': { kind: 'ash', k: .1, say: 'Your chest does not like that' }, 'Slow Sunday': { kind: 'haze', k: .5, say: 'The street has gone soft at the edges' }, 'Violet hour': { kind: 'violet', k: .62, say: 'The lamps are breathing' }
};
export const LEVELS = ['Full', 'Calm', 'Off'], LAST = 150;
/* taking one: { glow, haze, violet, … } each 0..1, and `sum`, how far gone you are */
export function add(s, name) { const N = NIGHT[name]; if (!N) return s; const o = { ...s }; if (N.kind !== 'ash') o[N.kind] = Math.min(1, (o[N.kind] || 0) + N.k); o.sum = Math.min(1.2, (o.sum || 0) + N.k * (N.kind === 'ash' ? 0 : .72)); return o; }
/* it wears off by itself */
export function fade(s, dt) { const o = {}; for (const k in s) { const v = s[k] - dt / LAST; if (v > 0) o[k] = v; } return o; }
/* what the picture does: a CSS filter, how much the view sways (degrees), how dark the edges are and in what colour. level: 0 full, 1 calm, 2 off */
export function look(s, t, level = 0) {
  const g = s.glow || 0, h = s.haze || 0, v = s.violet || 0, top = Math.max(g, h, v); if (level > 1 || top < .02) return null; const m = level ? .45 : 1, breathe = level ? 0 : Math.sin(t * .55), f = n => +n.toFixed(3);
  return { filter: `saturate(${f(1 + (g * .5 - h * .32 + v * .85) * m)}) sepia(${f((g * .2 + h * .42) * m)}) hue-rotate(${f((-g * 8 + h * -10 + v * (46 + breathe * 26)) * m)}deg) contrast(${f(1 + (v * .2 - h * .14) * m)}) brightness(${f(1 + (g * .05 + h * .07 + v * .06 * breathe) * m)})${h > .3 && !level ? ` blur(${f((h - .3) * 1.5)}px)` : ''}`, sway: level ? 0 : f(g * 2.1 + v * 1.2 + h * .8), zoom: level ? 0 : f(v * 5 * breathe + h * 2.5), edge: f(top * .62 * m), tone: v >= g && v >= h ? '40,8,70' : h > g ? '70,38,10' : '48,20,4' };
}
/* somewhere to wake up: a stretch of pavement 70 to 320 m away, the same one for the same night. list: [{ x, z }], me */
export function corner(list, me, r) { const l = list.filter(p => { const d = Math.hypot(p.x - me.x, p.z - me.z); return d > 70 && d < 320; }); return l[Math.floor(r * l.length) % l.length] || null; }
const LINES = ['There is a pigeon looking at you. It looks disappointed.', 'You are holding somebody else’s menu.', 'A man sweeping the pavement sweeps round you.', 'Your shoes are on. That is something.', 'Somebody has put a jacket over you. It is not yours.', 'You know three new songs and none of the words.'];

export class Night {
  constructor(life) { this.l = life; this.w = life.w; this.s = {}; this.t = 0; this.stats = { had: 0, out: 0 }; }
  get level() { return this.l.data.me.night || 0; }
  turn() { this.l.data.me.night = (this.level + 1) % LEVELS.length; this.l.save(); }
  had(name) { const N = NIGHT[name]; if (!N) return false; this.s = add(this.s, name); this.stats.had++; this.w.say(N.say, 2600); return true; }
  clear() { this.s = {}; this.show(null); }
  /* not while something that matters is going on */
  get free() { const w = this.w; return !w.driving && !w.police?.stars && !this.l.quest && !this.l.daily.law.struggle && !this.l.daily.law.led && !w.knocked && !w.indoors?.H && !w.tour.mode && !w.swimming && !w.walker.swimming && !w.play.panel && !this.going && !this.l.foes.length && !this.l.haul.on; }
  update(dt) {
    this.t += dt; if (this.s.sum) { this.s = fade(this.s, dt); if (this.s.sum >= .98 && this.free) this.out(); } const L = this.w.play.panel || this.w.shell.paused ? this.shown && this.last : look(this.s, this.t, media(CALM).matches ? Math.max(1, this.level) : this.level); this.show(L || null);
  }
  show(L) {
    const w = this.w, c = w.a.renderer?.domElement, e = w.shell.$?.haze; this.last = L; if (!c || !L && !this.shown) return; this.shown = !!L; const f = L?.filter || ''; if (c.style.filter !== f) c.style.filter = f; if (e) { e.style.opacity = L ? L.edge : 0; if (L) e.style.background = `radial-gradient(ellipse at 50% 46%,transparent 42%,rgba(${L.tone},.92) 118%)`; }
  }
  /* the view leans and swims a little; aiming stays true */
  lean(cam) { const L = this.last; if (!L || !L.sway || this.w.aim?.in[0] > .1 || this.w.play.panel) return; const k = L.sway * Math.PI / 180, t = this.t; cam.rotateZ(Math.sin(t * .9) * k); cam.rotateX(Math.sin(t * .63 + 1) * k * .45); if (L.zoom) { cam.fov += L.zoom; cam.updateProjectionMatrix(); } }
  out() {
    const w = this.w, me = w.walker; this.going = true; this.stats.out++; const list = []; for (const [, l] of w.graph.byTile) for (const e of l) if (e.cls.car && e.len > 16 && !/^(motorway|trunk|service|track)/.test(e.c)) { const p = this.l.spot(e, .5, 1); if (!w.bi.inside(p.x, p.z) && !w.tilePending(p.x, p.z)) list.push(p); }
    w.shell.fade(() => {
      const p = corner(list, me, Math.random()); if (p) { const [x, z] = this.l.room(p.x, p.z, p); Object.assign(me, { x, z, vx: 0, vz: 0, vy: 0, speed: 0, yaw: p.yaw }); me.y = w.groundAt(x, z); w.a.cam.yaw = p.yaw + Math.PI; } this.clear(); const h = w.a.env.p.time, up = h >= 5 && h < 17 ? (h + 5) % 24 : 6.4; w.a.env.set({ time: up }); w.nightfall(); this.l.gyms.rested(3); this.l.save(); w.save(); this.going = false;
      w.shell.card(up < 12 ? 'The next morning' : 'Some time later', LINES[Math.floor(Math.random() * LINES.length)], true);
    });
  }
  page(row) { return row('Night effects', ['Colours and a swaying view after a drink or a smoke', 'Colours only, and softer', 'Nothing changes how you see'][this.level], LEVELS[this.level], 'life:night'); }
}
