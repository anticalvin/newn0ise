// Agent drafts for Direction: propose a bounded edit, look at it, then apply it as ONE undoable step, or discard it.
// The agent and the person edit the same project through the same gateway; a draft never changes anything until it is applied, and a draft made before someone else edited
// stops for review instead of overwriting (it names the ids both sides touched). Rebase is allowed only when those sets do not overlap, and it still needs a second apply.
import { DIRECTION, Direction, runOne, runDirection, BATCHABLE, diffIds, diffLines } from './direction.js';
import { compile } from './sequence.js';

export const MAX_COMMANDS = 40, MAX_OPEN = 12;
const drafts = new Map(); let seq = 0;
const bad = (msg, path, code = 'direction.invalid') => ({ ok: false, code, msg, path });
const clone = D => { const c = new Direction(); c.import(JSON.parse(JSON.stringify(D.project()))); return c; };
const stale = (D, d) => D.epoch !== d.epoch || D.rev !== d.baseRev;
// run the commands on a copy. Returns {ok:false,...} with the failing command's path, or {ok:true, copy}
function trial(D, commands, a) {
  if (!Array.isArray(commands) || !commands.length) return bad('commands must be a non-empty list.', 'commands');
  if (commands.length > MAX_COMMANDS) return bad('A draft holds at most ' + MAX_COMMANDS + ' commands. Split it.', 'commands');
  const copy = clone(D), had = new Set(D.check());
  for (let i = 0; i < commands.length; i++) {
    const k = commands[i]; if (!BATCHABLE(k)) return bad('Command ' + i + ' is not an editing command a draft may hold (' + (k && k.cmd) + ').', 'commands[' + i + ']');
    const r = runOne(k, copy, a); if (!r.ok) return bad('Command ' + i + ' (' + k.cmd + '): ' + r.msg, 'commands[' + i + '].' + (r.path || ''), r.code);
  }
  const fresh = copy.check().filter(p => !had.has(p)); if (fresh.length) return bad('The draft would leave a broken reference: ' + fresh[0] + (fresh.length > 1 ? ' (+' + (fresh.length - 1) + ' more)' : '') + '.', 'commands');
  return { ok: true, copy };
}
const view = (D, d) => ({ id: d.id, label: d.label, by: d.by, base: d.baseRev, changed: d.ids, diff: d.diff, stale: stale(D, d), commands: d.commands.length });
function frames(copy, times, a) { const plan = compile(copy, a && a.initPoses ? a.initPoses(copy) : {}); return times.map(t => { const f = plan.frame(t); return { t, shot: f.camera && f.camera.shot, camera: f.camera && { pos: f.camera.pos.map(v => Math.round(v * 1000) / 1000), yaw: Math.round(f.camera.yaw * 1000) / 1000, pitch: Math.round((f.camera.pitch || 0) * 1000) / 1000, fov: f.camera.fov }, roles: Object.fromEntries(Object.entries(f.roles).map(([k, p]) => [k, { pos: p.pos.map(v => Math.round(v * 1000) / 1000), yaw: Math.round(p.yaw * 1000) / 1000 }])) }; }); }

export function runDraft(core, c, D = DIRECTION, a = null) {
  switch (c.cmd) {
    case 'direction.propose': {
      const t = trial(D, c.commands, a); if (!t.ok) return t;
      const before = JSON.parse(D.snap()), after = JSON.parse(t.copy.snap()), ids = diffIds(before, after);
      if (!ids.length) return { ok: true, msg: 'No change: the draft matches the project already.', draft: null, changed: [], diff: [] };
      while (drafts.size >= MAX_OPEN) drafts.delete(drafts.keys().next().value);
      const d = { id: 'd' + (++seq), label: String(c.label || 'draft').slice(0, 80), by: String(c.by || 'agent').slice(0, 24), baseRev: D.rev, epoch: D.epoch, commands: JSON.parse(JSON.stringify(c.commands)), ids, diff: diffLines(before, after), after: JSON.stringify(after) };
      drafts.set(d.id, d); return { ok: true, msg: 'Draft ' + d.id + ' ready: ' + ids.length + ' ids change. Preview it, then apply or discard.', draft: d.id, base: d.baseRev, changed: ids, diff: d.diff };
    }
    case 'direction.drafts': return { ok: true, msg: '', rev: D.rev, drafts: [...drafts.values()].map(d => view(D, d)) };
    case 'direction.discard': { const d = drafts.get(c.draft); if (!d) return bad('No open draft "' + c.draft + '".', 'draft', 'direction.nodraft'); drafts.delete(d.id); return { ok: true, msg: 'Discarded ' + d.id + '. Nothing was changed.' }; }
    case 'direction.preview': {
      let copy = D, label = 'project'; if (c.draft) { const d = drafts.get(c.draft); if (!d) return bad('No open draft "' + c.draft + '".', 'draft', 'direction.nodraft'); copy = new Direction(); copy.import({ ...JSON.parse(d.after), rev: D.rev }); label = 'draft ' + d.id; }
      let times = Array.isArray(c.times) ? c.times.map(Number).filter(Number.isFinite) : null;
      if (!times) { if (c.shot) { let st = 0, s = null; for (const x of copy.shots) { if (x.id === c.shot) { s = x; break; } st += x.dur; } if (!s) return bad('No shot "' + c.shot + '".', 'shot'); times = [0.05, 0.5, 0.95].map(k => Math.round((st + s.dur * k) * 1000) / 1000); } else times = [0, 0.25, 0.5, 0.75, 1].map(k => Math.round(copy.duration * k * 1000) / 1000); }
      times = times.slice(0, 12); const out = { ok: true, msg: 'Preview of ' + label + ' at ' + times.length + ' times.', of: label, duration: copy.duration, frames: frames(copy, times, a) };
      if (c.render && a && a.renderFrame) return Promise.all(out.frames.map(f => a.renderFrame(f, copy).catch(() => null))).then(imgs => { out.frames.forEach((f, i) => { if (imgs[i]) f.image = imgs[i]; }); out.rendered = imgs.filter(Boolean).length; return out; });
      return out;
    }
    case 'direction.apply': case 'direction.rebase': {
      const d = drafts.get(c.draft); if (!d) return bad('No open draft "' + c.draft + '".', 'draft', 'direction.nodraft');
      if (c.cmd === 'direction.apply') {
        if (D.epoch !== d.epoch) return { ok: false, code: 'direction.stale', msg: 'The project was replaced since this draft was made. Nothing was applied. Discard it and propose again.', draft: d.id, canRebase: false };
        if (D.rev !== d.baseRev) { const human = D.changedSince(d.baseRev), overlap = d.ids.filter(i => human.includes(i)); return { ok: false, code: 'direction.stale', msg: 'The project changed since this draft was made (rev ' + d.baseRev + ' → ' + D.rev + '). Nothing was applied. ' + (overlap.length ? 'Both sides touched ' + overlap.join(', ') + ': review before doing anything.' : 'The draft touches none of what changed; rebase it, then apply.'), draft: d.id, base: d.baseRev, rev: D.rev, humanChanged: human, draftTouches: d.ids, overlap, canRebase: !overlap.length }; }
        const r = runDirection(core, { cmd: 'direction.batch', label: d.by + ': ' + d.label, commands: d.commands }, D, a); if (!r.ok) return { ...r, draft: d.id };
        drafts.delete(d.id); return { ok: true, msg: 'Applied ' + d.id + ' as one undoable step.', draft: d.id, changed: r.changed, diff: d.diff, rev: D.rev };
      }
      const human = D.epoch === d.epoch ? D.changedSince(d.baseRev) : null, overlap = human ? d.ids.filter(i => human.includes(i)) : d.ids;
      if (!human || overlap.length) return { ok: false, code: 'direction.overlap', msg: 'This draft and the latest edits touch the same ids (' + overlap.slice(0, 6).join(', ') + '). Rebase would hide one side, so it needs a person to review.', draft: d.id, overlap };
      const t = trial(D, d.commands, a); if (!t.ok) return { ...t, draft: d.id, msg: 'Cannot rebase: ' + t.msg };
      const before = JSON.parse(D.snap()), after = JSON.parse(t.copy.snap()); d.ids = diffIds(before, after); d.diff = diffLines(before, after); d.after = JSON.stringify(after); d.baseRev = D.rev; d.epoch = D.epoch; d.rebased = true;
      return { ok: true, msg: 'Rebased ' + d.id + ' onto rev ' + D.rev + '. Review the diff, then apply.', draft: d.id, base: D.rev, changed: d.ids, diff: d.diff };
    }
  }
  return null;
}
export const DRAFT_COMMANDS = ['direction.propose', 'direction.drafts', 'direction.preview', 'direction.apply', 'direction.rebase', 'direction.discard'];
export const clearDrafts = () => drafts.clear();
