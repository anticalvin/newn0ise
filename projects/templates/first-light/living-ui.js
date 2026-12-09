// FIRST LIGHT, living block UI: the activity overlay (what a player sees while training), the progress screen (the mirror at home), and the People / Reactions / Activities /
// Progression editor (what a designer uses). All thin: every change goes through the same `person.*`, `reaction.*`, `activity.*`, `progression.*` commands an agent uses (execLiving).
import { sharedLiving, execAuthored } from './living.js';
import { RULESETS } from '../../../src/core/activities.js';
import { EVENTS, DOS, GESTURES } from '../../../src/core/people.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RX = /^(people|person|reaction|activity|progression)\./;
export function execLiving(session, c) {
  if (!c || typeof c.cmd !== 'string' || !RX.test(c.cmd)) return undefined;
  let r = execAuthored(session ? session.living : sharedLiving(), c); if (r === null && session) { r = session.people.exec(c); if (r === null) r = session.activities.exec(c); }
  if ((r === null || r === undefined) && !session) return { ok: false, msg: '"' + c.cmd + '" needs a running world. Open First Light, then run it again. Authoring commands work now.' };
  return r === null || r === undefined ? { ok: false, msg: 'Unknown command "' + c.cmd + '". Try person.list, reaction.list, activity.list, progression.get, people.explain, activity.state.' } : r;
}
const kinds = (k, extra) => ({ [k + '.list']: '{} -> every authored ' + k + ' (id, name, rev).', [k + '.get']: '{id} -> the whole record.', [k + '.validate']: '{id | record} -> problems in plain words.', [k + '.create']: '{record:{...}} -> a new ' + k + '; missing parts get a working default.', [k + '.set']: '{id, path, value} -> change one field. Validated as a whole; one undo step.', [k + '.remove']: '{id} -> remove (the id is retired, never reused).', [k + '.undo']: '{}', [k + '.redo']: '{}', [k + '.reset']: '{} -> back to the shipped ones.', [k + '.export']: '{} -> the set as one document.', [k + '.import']: '{doc} -> replace the set.', ...extra });
export const LIVING_COMMANDS = {
  ...kinds('person'), ...kinds('reaction'), ...kinds('activity', { 'activity.move': '{id, x, z} -> move the activity marker.', 'activity.ruleset': '{id, ruleset} -> switch rules (params reset to that ruleset\'s defaults).' }), ...kinds('progression'),
  'people.explain': '{id?, log?} -> for each person: profile, task, memories, last decision, and a dry-run of every rule with why-not.', 'people.preview': '{id, event} -> what they would do now, and why each other rule does not apply.', 'people.react': '{id, event} -> make them react now (greet, approach, crowd, bump, weather).', 'people.greet': '{} -> greet whoever is nearest.', 'people.memory': '{id?}', 'people.progress.reset': '{} -> forget memories and cooldowns (authored people unchanged).',
  'activity.state': '{} -> phase, the live view, what can be started here, and the progress summary.', 'activity.enter': '{id} -> start it if eligible (with the reason when not).', 'activity.input': '{action:"act"|"cancel"|"retry"} -> the one input every device maps to.', 'activity.cancel': '{}', 'activity.exit': '{}', 'activity.retry': '{}', 'activity.summary': '{} -> energy, conditioning, body, best scores, history.', 'activity.progress.reset': '{} -> clear progression (authored activities unchanged).', 'activity.rulesets': '{} -> the rulesets and their parameters.',
};

// ---------- events (barks, mirror) ----------
export function livEvent(g, e) {
  if (e.type === 'people.say') g.session.access.value.captions && g.notify(e.name + ': ' + e.text, 4.5);
  else if (e.type === 'living.progress') g.open('progress');
  else if (e.type === 'activity.resolved') g.audio.event?.({ type: 'activity.resolved' });
}

// ---------- the activity overlay ----------
const meterHtml = v => `<div class="fl-a-meter"><i class="band" style="left:${((v.target - v.band / 2) * 100).toFixed(1)}%;width:${(v.band * 100).toFixed(1)}%"></i><i class="needle" style="left:${(v.meter * 100).toFixed(1)}%"></i></div>`;
export function paintActivity(g, dt) {
  const s = g.session, ar = s.activities, el = g.$('.fl-activity'), v = ar.view(); if (!el) return;
  // camera and body follow the activity state
  const hint = ar.cameraHint(), k = g.accEff && g.accEff.reduce ? 1 : 1 - Math.exp(-3 * dt); if (hint) { if (!g.actCam) g.actCam = { zoom: g.input.zoom }; g.input.zoom += (hint.dist - g.input.zoom) * k; } else if (g.actCam) { g.input.zoom += (g.actCam.zoom - g.input.zoom) * k; if (Math.abs(g.input.zoom - g.actCam.zoom) < .03) { g.input.zoom = g.actCam.zoom; g.actCam = null; } }
  const root = g.visual && g.visual.player && g.visual.player.root; if (root) { const b = ar.pg.body(); root.scale.set(1 + (b.shoulders - 1) * .5, 1, 1 + (b.chest - 1) * .5); }
  if (!v) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; el.dataset.sig = ''; } g.actPhase = null; return; }
  if (v.phase === 'result' && g.actPhase !== 'result') g.actResultAt = performance.now(); g.actPhase = v.phase;
  const sig = v.phase + v.run + (v.phase === 'result' ? v.result.score : ''); el.hidden = false;
  if (el.dataset.sig !== sig) {
    el.dataset.sig = sig;
    if (v.phase === 'running') el.innerHTML = `<div class="fl-a-head"><span class="fl-kicker">${esc(v.name)}</span><b data-a="score"></b></div><p class="fl-a-hint">${esc(v.hint)}</p><div class="fl-a-stage" data-a="stage"></div><div class="fl-a-actions"><button type="button" class="fl-a-press" data-act="act:press">${esc(v.state && v.state.beats ? 'Press' : v.state && v.state.meter !== undefined ? 'Stop' : 'Step')} <kbd>Space</kbd></button><button type="button" data-act="act:cancel">Cancel <kbd>Esc</kbd></button></div>`;
    else { const r = v.result; el.innerHTML = `<div class="fl-a-head"><span class="fl-kicker">${esc(v.name)}</span><b>${esc(r.summary)}</b></div><p class="fl-a-hint">${r.granted ? Object.entries(r.gains).filter(([, x]) => x > 0).map(([k, x]) => '+' + x.toFixed(1) + ' ' + k).join(' · ') || 'No gain this time' : 'Already counted'} · energy ${r.energy}</p><div class="fl-a-actions"><button type="button" class="fl-a-press" data-act="act:retry">Again <kbd>R</kbd></button><button type="button" data-act="act:exit">Done <kbd>Space</kbd></button></div>`; }
  }
  if (v.phase === 'running' && v.state) {
    const st = v.state, sc = el.querySelector('[data-a=score]'), stage = el.querySelector('[data-a=stage]');
    sc.textContent = st.shots ? 'shot ' + Math.min(st.shot + 1, st.shots) + '/' + st.shots + ' · ' + st.score + ' potted' : st.score + ' / ' + st.max;
    if (st.beats) { stage.className = 'fl-a-stage rhythm'; if (stage.children.length !== st.beats.length + 1) stage.innerHTML = '<i class="mark"></i>' + st.beats.map(() => '<i class="beat"></i>').join(''); st.beats.forEach((b, i) => { const n = stage.children[i + 1], x = 12 + (b.at - st.t) * 38; n.style.left = x + '%'; n.dataset.s = b.state; n.hidden = x > 104 || x < -4; }); }
    else if (st.meter !== undefined) { stage.className = 'fl-a-stage'; stage.innerHTML = meterHtml(st); }
    else if (st.duration) { stage.className = 'fl-a-stage pace'; const hz = ar.run.def.params.hz, on = Math.floor(st.t * hz * 2) % 2 === 0; stage.innerHTML = `<div class="fl-a-bar"><u style="width:${(st.t / st.duration * 100).toFixed(1)}%"></u></div><i class="tick" data-on="${on}"></i>`; }
    el.dataset.flash = st.flash || '';
  }
}
// a button or key on the overlay (data-act="act:...")
export function livAction(g, a) {
  const s = g.session, ar = s.activities, cmd = a.slice(4);
  if (cmd === 'press') { if (ar.phase === 'running') { const r = ar.input('act'); g.hap?.(); return r; } return; }
  if (cmd === 'cancel') { const r = ar.input('cancel'); if (r.msg) g.notify(r.msg); return r; }
  if (cmd === 'retry') { if (ar.phase !== 'result') return; const r = ar.input('retry'); if (!r.ok) g.notify(r.msg); return r; }
  if (cmd === 'exit') { if (ar.phase !== 'result') return; return ar.input('act'); }
  if (cmd === 'space') { if (!ar.capturing) return; if (ar.phase === 'result') { if (performance.now() - (g.actResultAt || 0) > 500) ar.input('act'); return; } return ar.input('act'); }
}

// ---------- the progress screen ----------
const bar = (label, v, max) => `<div class="fl-p-row"><span>${esc(label)}</span><div class="fl-a-bar"><u style="width:${Math.max(0, Math.min(100, v / max * 100)).toFixed(1)}%"></u></div><b>${Math.round(v)}</b></div>`;
export function renderProgress(g) {
  const sm = g.session.activities.summary(), a = g.session.activities, names = Object.fromEntries(g.session.living.activities.list.map(x => [x.id, x.name]));
  g.modalEl.innerHTML = `<div class="fl-screen fl-prog"><header><button type="button" class="fl-close" data-act="resume" aria-label="Close">✕</button><h2>Your progress</h2></header><div class="fl-body">
   <p class="fl-prog-sub">Day ${sm.day + 1} · looking in the mirror</p>
   ${bar('Energy', sm.energy, sm.energyMax)}${bar('Fatigue', sm.fatigue, 100)}${bar('Strength', sm.conditioning.strength, sm.max)}${bar('Endurance', sm.conditioning.endurance, sm.max)}
   <p class="fl-prog-body">Build: shoulders ×${sm.body.shoulders.toFixed(2)} · chest ×${sm.body.chest.toFixed(2)} · waist ×${sm.body.waist.toFixed(2)}. Conditioning fades if you stop training; energy comes back with rest and sleep.</p>
   <h3>Best scores</h3><ul class="fl-prog-list">${Object.keys(sm.best).map(k => `<li><b>${esc(names[k] || k)}</b> ${sm.best[k]} <small>${sm.counts[k] || 0} runs</small></li>`).join('') || '<li><small>Nothing yet. Try the bench press, treadmill or pool table in the yard.</small></li>'}</ul>
   <h3>Recent</h3><ul class="fl-prog-list">${sm.history.map(h => `<li><b>${esc(h.name)}</b> ${esc(h.summary)} <small>day ${h.day + 1}${Object.entries(h.gains).filter(([, x]) => x > 0).map(([k, x]) => ' · +' + x.toFixed(1) + ' ' + k).join('')}</small></li>`).join('') || '<li><small>No sessions yet.</small></li>'}</ul></div></div>`;
}

// ---------- the editor ----------
const TABS = [['people', 'People'], ['reactions', 'Reactions'], ['activities', 'Activities'], ['progression', 'Progression']], SETKEY = { people: 'person', reactions: 'reaction', activities: 'activity', progression: 'progression' };
const field = (label, body) => `<label class="fl-enc-f"><span>${esc(label)}</span>${body}</label>`;
const num = (path, v, o = {}) => `<input type="number" inputmode="decimal" data-set="${path}" data-type="number" value="${esc(v)}" step="${o.step || 1}" ${o.min !== undefined ? `min="${o.min}"` : ''} ${o.max !== undefined ? `max="${o.max}"` : ''}>`;
const txt = (path, v) => `<input type="text" data-set="${path}" data-type="text" value="${esc(v)}" maxlength="140">`;
const pick = (path, v, opts) => `<select data-set="${path}" data-type="text">${opts.map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
const setOf = (g, tab) => g.session.living[tab === 'reactions' ? 'profiles' : tab];
export function renderLivingEditor(g) {
  const st = g.liv = g.liv || { tab: 'people', sel: {}, msg: '' }, L = g.session.living, set = setOf(g, st.tab), sel = st.sel[st.tab] = set.get(st.sel[st.tab]) ? st.sel[st.tab] : set.list[0] && set.list[0].id, e = set.get(sel), P = g.session.player;
  const list = st.tab === 'progression' ? '' : set.list.map(x => `<button type="button" class="fl-enc-item${x.id === sel ? ' on' : ''}" data-act="liv:pick:${esc(x.id)}"><b>${esc(x.name)}</b><small>${esc(st.tab === 'people' ? (x.task || x.profile) : st.tab === 'activities' ? x.kind + ' · ' + x.ruleset : x.rules.length + ' rules')}</small></button>`).join('');
  let body = '<p class="fl-enc-empty">Nothing here yet.</p>';
  if (e && st.tab === 'people') {
    const pv = g.session.people.preview(e.id, 'greet'), mem = g.session.people.memories(e.id);
    body = `<div class="fl-enc-why"><b>${esc(e.name)}</b> ${esc(e.task || 'no task')}<small>Would do now: <b>${esc(pv.do)}</b>${pv.rule ? ' (rule ' + esc(pv.rule) + ')' : ' (fallback)'} · remembers ${mem.length ? esc(mem.map(m => (m.encounter || m.kind) + ' → ' + (m.label || m.outcome)).join('; ')) : 'nothing yet'}</small></div>
    <div class="fl-enc-grid">${field('Name', txt('name', e.name))}${field('Reaction profile', pick('profile', e.profile, L.profiles.list.map(p => p.id)))}${field('What they are doing', txt('task', e.task || ''))}${field('Remembers up to', num('memoryLimit', e.memoryLimit ?? 4, { min: 0, max: 20 }))}${field('Memory lasts (s)', num('memoryTtl', e.memoryTtl ?? 3600, { min: 0, max: 86400 }))}</div>
    <h3>Why each rule does or does not apply right now</h3><ul class="fl-liv-why">${pv.rows.map(r => `<li data-m="${r.matches}"><b>${esc(r.label)}</b> <small>${esc(r.why)}</small></li>`).join('')}</ul>
    <div class="fl-enc-actions"><button type="button" data-act="liv:greet">Greet test</button></div>`;
  } else if (e && st.tab === 'reactions') {
    body = `<div class="fl-enc-grid">${field('Name', txt('name', e.name))}${field('When nothing matches', pick('fallback.do', e.fallback.do, DOS))}</div><h3>Rules (first match wins)</h3>` + e.rules.map((r, i) => `<div class="fl-enc-beat"><span class="fl-kicker">${esc(r.id)}</span><div class="fl-enc-grid">${field('Label', txt(`rules.${i}.label`, r.label))}${field('Event', pick(`rules.${i}.when.event`, r.when.event, EVENTS))}${field('Within (m)', num(`rules.${i}.when.near`, r.when.near ?? '', { min: 0, max: 60, step: .5 }))}${field('Does', pick(`rules.${i}.do`, r.do, DOS))}${field('Gesture', pick(`rules.${i}.gesture`, r.gesture || 'none', GESTURES))}${field('Cooldown (s)', num(`rules.${i}.cooldown`, r.cooldown ?? 20, { min: 0, max: 3600 }))}</div>${field('Lines (one per line)', `<textarea data-set="rules.${i}.lines" data-type="lines" rows="2" maxlength="400">${esc((r.lines || []).join('\n'))}</textarea>`)}<button type="button" data-act="liv:rmrule:${i}" ${e.rules.length < 2 ? 'disabled' : ''}>Remove rule</button></div>`).join('') + `<div class="fl-enc-actions"><button type="button" data-act="liv:addrule">Add rule</button></div>`;
  } else if (e && st.tab === 'activities') {
    const rs = RULESETS[e.ruleset];
    body = `<div class="fl-enc-why"><b>${esc(e.name)}</b> at ${e.place.x.toFixed(1)}, ${e.place.z.toFixed(1)}<small>${esc(rs ? rs.label : e.ruleset)} · costs ${e.energyCost} energy · trains ${Object.entries(e.reward).filter(([, v]) => v).map(([k, v]) => k + ' ×' + v).join(', ') || 'nothing'}</small></div>
    <div class="fl-enc-grid">${field('Name', txt('name', e.name))}${field('Button text', txt('prompt', e.prompt || ''))}${field('Kind', pick('kind', e.kind, ['gym', 'pool', 'sport', 'game']))}
    ${field('Rules', `<select data-ruleset>${Object.values(RULESETS).map(r => `<option value="${r.name}"${r.name === e.ruleset ? ' selected' : ''}>${esc(r.label)}</option>`).join('')}</select>`)}
    <div class="fl-enc-f"><span>Position</span><div class="fl-enc-pos"><code>${e.place.x.toFixed(1)}, ${e.place.z.toFixed(1)}</code><button type="button" data-act="liv:here">Move here</button></div></div>${field('Stand within (m)', num('place.radius', e.place.radius, { min: .8, max: 12, step: .2 }))}
    ${field('Energy needed', num('when.energyMin', e.when.energyMin ?? 0, { min: 0, max: 100 }))}${field('Energy cost', num('energyCost', e.energyCost, { min: 0, max: 100 }))}${field('Strength gain ×', num('reward.strength', e.reward.strength ?? 0, { min: 0, max: 10, step: .5 }))}${field('Endurance gain ×', num('reward.endurance', e.reward.endurance ?? 0, { min: 0, max: 10, step: .5 }))}
    ${(rs ? rs.params : []).map(q => field(q.label, num('params.' + q.name, e.params[q.name], { min: q.min, max: q.max, step: q.max <= 5 ? .05 : 1 }))).join('')}</div>
    <div class="fl-enc-actions"><button type="button" data-act="liv:go">Go there</button><button type="button" data-act="liv:remove" class="danger">Delete activity</button></div>`;
  } else if (e && st.tab === 'progression') {
    const f = (k, lo, hi, st2 = 1) => field(k, num(k, e[k], { min: lo, max: hi, step: st2 }));
    body = `<div class="fl-enc-grid">${f('energyMax', 10, 1000)}${f('recoveryPerMin', 0, 200)}${f('fatigueRecoveryPerMin', 0, 200)}${f('gainPerRun', 0, 50, .1)}${f('fatiguePenalty', 0, 1, .05)}${f('diminishing', 0, .95, .05)}${f('maxConditioning', 10, 1000)}${f('dayLength', 30, 86400, 10)}${f('graceDays', 0, 30)}${field('decayPerDay.strength', num('decayPerDay.strength', e.decayPerDay.strength, { min: 0, max: 100, step: .5 }))}${field('decayPerDay.endurance', num('decayPerDay.endurance', e.decayPerDay.endurance, { min: 0, max: 100, step: .5 }))}</div><p class="fl-prog-body">Energy and fatigue are temporary (they recover); conditioning is lasting and fades after idle days. Seconds of play per day: dayLength.</p><div class="fl-enc-actions"><button type="button" data-act="liv:resetprog">Clear my progress</button></div>`;
  }
  g.modalEl.innerHTML = `<div class="fl-screen fl-enc fl-liv"><header><button type="button" class="fl-close" data-act="resume" aria-label="Close the editor">✕</button><h2>People and activities</h2><div class="fl-enc-tools"><button type="button" data-act="liv:undo" ${set.undoStack.length ? '' : 'disabled'}>Undo</button><button type="button" data-act="liv:redo" ${set.redoStack.length ? '' : 'disabled'}>Redo</button>${['reactions', 'activities'].includes(st.tab) ? '<button type="button" data-act="liv:new">Add' + (st.tab === 'activities' ? ' here' : '') + '</button>' : ''}</div></header>
   <div class="fl-liv-tabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${k === st.tab}" data-act="liv:tab:${k}">${n}</button>`).join('')}</div>
   <div class="fl-body fl-enc-body"><nav class="fl-enc-list" aria-label="${esc(st.tab)}">${list}</nav><section class="fl-enc-detail" aria-live="polite"><p class="fl-enc-msg" role="status">${esc(st.msg)}</p>${body}</section></div></div>`;
}
const run = (g, c) => { const r = execLiving(g.session, c); g.liv.msg = r.ok === false ? r.msg : (r.msg || ''); renderLivingEditor(g); return r; };
const kindOf = g => SETKEY[g.liv.tab];
export function livActionBtn(g, a) {
  const st = g.liv = g.liv || { tab: 'people', sel: {}, msg: '' }, [, cmd, arg] = a.match(/^liv:([a-z]+):?(.*)$/) || [], k = kindOf(g), sel = st.sel[st.tab], P = g.session.player;
  if (cmd === 'tab') { st.tab = arg; st.msg = ''; return renderLivingEditor(g); }
  if (cmd === 'pick') { st.sel[st.tab] = arg; st.msg = ''; return renderLivingEditor(g); }
  if (cmd === 'undo') return run(g, { cmd: k + '.undo' }); if (cmd === 'redo') return run(g, { cmd: k + '.redo' });
  if (cmd === 'new') { const r = st.tab === 'activities' ? run(g, { cmd: 'activity.create', record: { name: 'New activity', place: { x: +P.x.toFixed(1), z: +P.z.toFixed(1) } } }) : run(g, { cmd: 'reaction.create', record: { name: 'New reaction' } }); if (r.ok) { st.sel[st.tab] = r.id; renderLivingEditor(g); } return; }
  if (cmd === 'here') return run(g, { cmd: 'activity.move', id: sel, x: +P.x.toFixed(1), z: +P.z.toFixed(1) });
  if (cmd === 'remove') return run(g, { cmd: 'activity.remove', id: sel });
  if (cmd === 'go') { const a2 = g.session.living.activities.get(sel); if (a2) { g.open(null); Object.assign(P, { x: a2.place.x, z: a2.place.z - 1.2, vx: 0, vz: 0 }); g.notify('Standing at ' + a2.name); } return; }
  if (cmd === 'greet') { g.open(null); const r = g.session.people.react(sel, 'greet'); if (r.blocked) g.notify(r.blocked); return; }
  if (cmd === 'addrule') { const p = g.session.living.profiles.get(sel); return run(g, { cmd: 'reaction.set', id: sel, path: 'rules', value: [...p.rules, { id: 'r' + (Math.max(0, ...p.rules.map(r => +r.id.slice(1) || 0)) + 1), label: 'New rule', when: { event: 'greet', near: 3.5 }, do: 'greet', lines: ['Hello.'], gesture: 'nod', cooldown: 20 }] }); }
  if (cmd === 'rmrule') { const p = g.session.living.profiles.get(sel); return run(g, { cmd: 'reaction.set', id: sel, path: 'rules', value: p.rules.filter((_, i) => i !== +arg) }); }
  if (cmd === 'resetprog') { const r = g.session.activities.exec({ cmd: 'activity.progress.reset' }); st.msg = r.msg; return renderLivingEditor(g); }
}
export function livChange(g, el) {
  const st = g.liv; if (!st) return; const k = kindOf(g), id = st.tab === 'progression' ? 'prog.config' : st.sel[st.tab]; if (!id) return;
  if (el.matches('[data-ruleset]')) return run(g, { cmd: 'activity.ruleset', id, ruleset: el.value });
  if (!el.dataset.set) return; let v = el.value; if (el.dataset.type === 'number') { v = el.value === '' ? undefined : +v; if (v === undefined) return; } else if (el.dataset.type === 'lines') v = v.split('\n').map(x => x.trim()).filter(Boolean);
  return run(g, { cmd: k + '.set', id, path: el.dataset.set, value: v });
}
