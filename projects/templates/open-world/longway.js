// The long way up. Leave the tar in anything with wheels, keep going, and the game gets out of the way: the screen goes quiet, nobody bothers you, the radio plays on and your head clears.
// High places with a drop round them are outlooks. Park there and sit on the bonnet: the light moves, the clouds go over, and the place is written down as yours.
// lonely(), outlook(), place() and lift() are pure (tools/longway-test.mjs). Nothing here is a mission and nothing can be failed.
import { h1 } from './stalls.js';

const RING = [[60, .12], [160, .22], [420, .3], [1100, .36]], WAYS = 12;
/* how much of a view there is from here, 0..1: how many ways the land falls away, and how far. at(x, z) gives heights */
export function outlook(at, x, z) {
  const y = at(x, z); if (!Number.isFinite(y)) return 0; let s = 0; for (let i = 0; i < WAYS; i++) { const a = i / WAYS * 6.2832, c = Math.cos(a), q = Math.sin(a); let open = 0, top = -1e9; for (const [r, w] of RING) { const h = at(x + c * r, z + q * r); if (!Number.isFinite(h)) continue; const slope = (h - y) / r; top = Math.max(top, slope); if (top < .02) open += w * Math.min(1, Math.max(0, -slope) / (r < 200 ? .1 : .055)); } s += open; }
  return Math.min(1, s / WAYS);
}
/* is this that kind of drive? off the tar or on a dirt road, nobody after you, no job, not in a town */
export const lonely = s => !!s.driving && !s.town && !s.stars && !s.job && (s.rough || s.high > 250) && s.speed > 1.2;
/* how much better you feel a minute: a slow road beats a fast one, and climbing beats both */
export const lift = (speed, climb, music) => .9 + (speed < 14 ? .9 : .2) + Math.min(1.6, Math.max(0, climb) * 1.2) + (music ? .7 : 0);
const WORDS = [['Windy', 'Blue', 'Long', 'Quiet', 'Old', 'Red', 'Far', 'Baboon', 'Kestrel', 'Aloe', 'Shepherd’s', 'Cloud'], ['Nek', 'Ledge', 'Kop', 'Lookout', 'Bend', 'Shoulder', 'Rest', 'Corner', 'Step', 'Saddle']];
/* a name of your own for a place that has none: the same one every time you come back */
export const place = (lat, lon) => { const a = Math.round(lat * 300), b = Math.round(lon * 300); return WORDS[0][Math.floor(h1(a, b, 611) * 12)] + ' ' + WORDS[1][Math.floor(h1(a, b, 613) * 10)]; };
const THOUGHTS = ['Engine ticking as it cools. Nothing else.', 'Somebody showed you a road like this once.', 'You can see where you came from.', 'No signal up here. Good.', 'The dust is still hanging over the last bend.', 'One more song, then down.', 'It looks small from here. All of it.'];

export class LongWay {
  constructor(life) { this.l = life; this.w = life.w; this.t = 0; this.on = false; this.view = 0; this.lookT = 0; this.y = null; this.up = 0; this.tick = 0; this.sat = 0; }
  get me() { return this.l.data.me.longway ||= { up: 0, far: 0, views: [] }; }
  get high() { const w = this.w, f = w.focus(); return w.heightAt(f.x, f.z); }
  at() { const w = this.w; return (x, z) => w.heightAt(x, z); }
  /* standing at your own car, up somewhere with a view */
  aim() { const w = this.w, c = w.car, m = w.walker; if (w.driving || w.home || w.sitting.on || !c?.root?.visible || w.police?.stars || this.view < .34 || Math.abs(c.speed || 0) > .3) return null; const L = (c.mesh?.userData.model?.dims?.L || 4.3) / 2, x = c.x + Math.sin(c.yaw) * L * .8, z = c.z + Math.cos(c.yaw) * L * .8; return Math.hypot(m.x - x, m.z - z) < 2.1 ? { kind: 'bonnet', text: 'Sit on the bonnet' } : null; }
  sit() {
    const w = this.w, c = w.car, L = (c.mesh?.userData.model?.dims?.L || 4.3) / 2, s = Math.sin(c.yaw), q = Math.cos(c.yaw), ok = w.sitting.sit({ x: c.x + s * (L - .42), z: c.z + q * (L - .42), y: c.y + .93, h: .93, yaw: c.yaw, bonnet: true }); if (!ok) return; this.sat = 0; this.said = 0; const f = w.focus(), g = w.frame.toLatLon(f.x, f.z), n = this.near?.n || place(g.lat, g.lon), M = this.me, id = Math.round(g.lat * 300) + '_' + Math.round(g.lon * 300), fresh = !M.views.some(v => v[0] === id);
    if (fresh) { M.views.unshift([id, n, Math.round(this.high), +g.lat.toFixed(4), +g.lon.toFixed(4)]); M.views.length = Math.min(60, M.views.length); this.l.mood?.shift(12, -1, 'Sat a while at ' + n); this.l.save(); } w.shell.card(n, Math.round(this.high) + ' m up · ' + (fresh ? 'yours now' : 'you have been here before'), false); this.l.event = 'outlook';
  }
  update(dt) {
    const w = this.w, c = w.car, f = w.focus(), S = w.sitting.on;
    if ((this.lookT -= dt) < 0) { this.lookT = 1.6; this.view = w.inTown || w.home ? 0 : outlook(this.at(), f.x, f.z); }
    if (S?.bonnet) { this.calm(true); this.sat += dt; if ((this.tick -= dt) < 0) { this.tick = .5; w.a.env.set({ time: (w.a.env.p.time + .5 / 60 * 1.6) % 24 }); w.nightfall(); this.l.mood && add(this.l.mood, .05); } if (this.sat > 9 + this.said * 17) w.say(THOUGHTS[(this.said++ + Math.floor(f.x)) % THOUGHTS.length], 5200); return; }
    const rough = w.driving && (c.terrain === 'Gravel' || c.terrain === 'Off-road' || c.terrain === 'Sand'), go = lonely({ driving: w.driving, town: w.inTown, stars: w.police?.stars, job: !!this.l.quest || !!this.l.rides?.on, rough, high: w.driving ? this.high : 0, speed: Math.abs(c?.speed || 0) });
    if (go) this.t = Math.min(30, this.t + dt); else this.t = Math.max(0, this.t - dt * (w.driving && !w.police?.stars && !w.inTown ? .6 : 6)); const on = this.on ? this.t > 6 : this.t > 16; if (on !== this.on) { this.on = on; this.calm(on); if (on) { this.up = 0; this.y = c.y; if (!w.radio?.station && !w.radio?.liveChoice) w.say('Put something on the radio. There is nowhere to be', 4200); } }
    if (!on || !go) { this.y = null; return; }
    const y = c.y, dy = this.y === null ? 0 : y - this.y; this.y = y; const M = this.me; M.far += Math.abs(c.speed) * dt; if (dy > 0 && dy < 6) { const was = Math.floor(this.up / 100); this.up += dy; M.up += dy; if (Math.floor(this.up / 100) > was) { w.say(Math.floor(this.up / 100) * 100 + ' m higher than where you left the road', 2800); w.a.hap?.(); } }
    if (this.l.mood) add(this.l.mood, lift(Math.abs(c.speed), dy / Math.max(dt, .004), !!(w.radio?.station || w.radio?.liveChoice)) * dt / 60); if (this.l.incidents) this.l.incidents.next = Math.max(this.l.incidents.next, 40);
    if (this.view > .42 && !this.told) { this.told = true; w.say('That is a view. Stop, get out, sit on the bonnet', 3600); } else if (this.view < .25) this.told = false;
  }
  calm(v) { if (this.quiet === v) return; this.quiet = v; globalThis.document?.body.classList.toggle('za-calm', v); }
  leave() { this.on = false; this.t = 0; this.calm(false); }
  page(row) { const M = this.me; return M.far > 500 || M.views.length ? row('The long way', M.views.length ? 'Last sat at ' + M.views[0][1] + ', ' + M.views[0][2] + ' m up' : 'Climb something, stop, and sit on the bonnet', (M.far / 1000).toFixed(1) + ' km · ' + Math.round(M.up) + ' m') : ''; }
}
const add = (mood, joy) => { const m = mood.me; m.joy = Math.min(100, m.joy + joy); };
