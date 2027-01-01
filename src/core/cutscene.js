// Plays a cutscene record (logic.cutscene) through the sequence player. The story world does the steps, so a door opened in a film is the same door opened by a rule.
import { parseCut, toDirection, shotAt } from './cutdata.js';
import { aimCamera } from './stage.js';
import { TUNE } from './tune.js';
import { nameOf } from './names.js';
const ONE_SHOT = ['sound', 'effect', 'shake', 'slow', 'title', 'bubble'];

// where the camera is at time t: the shot's own path, turned to keep its subject in the middle, with a little hand shake when asked
export function frameAt(D, cut, t, subject, clock = t) {
  const v = D.cameraAt(Math.min(t, Math.max(0, D.duration - 1e-6))), h = shotAt(cut, t); if (!v || !h) return null; const s = h.shot, p = s.look && subject(s.look);
  if (p) { const dx = p.x - v.pos[0], dy = p.y - v.pos[1], dz = p.z - v.pos[2]; v.yaw = Math.atan2(dx, dz); v.pitch = Math.atan2(dy, Math.hypot(dx, dz)); }
  if (s.shake) { const k = s.shake * .018, c = clock; v.yaw += (Math.sin(c * 1.7) + Math.sin(c * 3.1 + 1) * .5) * k; v.pitch += (Math.sin(c * 2.3 + 2) + Math.sin(c * 4.3) * .4) * k; }
  // a shot that fades in comes up from black; the one before it goes down to black
  const next = cut.shots[h.i + 1], in_ = s.cut === 'fade' ? 1 - Math.min(1, (t - h.start) / .5) : 0, out = next?.cut === 'fade' ? 1 - Math.min(1, (h.start + s.dur - t) / .5) : 0; v.dark = Math.max(0, in_, out); return v;
}
export const captionAt = (cut, t) => cut.cues.filter(q => q.text && t >= q.t && t < q.t + readTime(q.text)).pop() || null;
export const readTime = text => Math.max(1.8, 1 + text.length * .055);

export function playCutscene(app, story, id, onEnd) {
  const rec = app.entities.recs.get(id); if (!rec || rec.prefab !== 'logic.cutscene') return { ok: false, msg: 'There is no cutscene called ' + id + '.' }; const cut = parseCut(rec.parameters.data), D = toDirection(cut, r => r === 'player' ? '' : nameOf(app.entities, story.ids(r)[0] || r));
  const subject = ref => { const i = story.ids(ref)[0]; if (!i) return null; const p = story.where(i), act = story.actorOf(i); if (p) p.y += act ? 1.5 * (act.scale || 1) : .6; return p; };
  let ai = TUNE.ai, cam = null, shown = false; const stage = {
    route: 'cutscene', caps: {}, poses: () => ({}), place() {}, control() {}, outcome: () => ({ cutscene: id }), canBind: () => true,
    begin() { ai = TUNE.ai; TUNE.ai = false; app.cinematic = true; document.body.classList.add('n0-film'); }, camera() {}, effect(e, o) { if (e.kind === 'caption') { if (o.live) app.sequence.say(e.by, e.text, readTime(e.text)); } else if (e.kind === 'story') story.cue(e.do, o.live); },
    applyCamera(camera) { cam = frameAt(D, cut, app.sequence.player.t, subject); if (!cam) return; aimCamera(camera, cam); app.sequence.dark(cam.dark); }, end() { document.body.classList.remove('n0-film'); TUNE.ai = ai; app.cinematic = shown; app.rig.snap(); },
  };
  return app.sequence.play({ D, stage, id, skip: rec.parameters.skip !== false, bars: rec.parameters.bars !== false, onEnd });
}
export const isOneShot = a => ONE_SHOT.some(k => a[k] !== undefined);
