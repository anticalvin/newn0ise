// Direct: the camera-and-performance panel of the Scene workspace. Shot cards, a playhead you can scrub, Add Shot From Here, trim, reorder, cut type, framing,
// one line of dialogue, one audio cue, one actor action per shot; a tray of takes and stills from the phone; the roles and what they are bound to; and the drafts an agent proposed.
// It owns no data: every control calls the same n0.exec gateway the agent uses, so an edit here and an edit there are the same edit, undoable the same way.
import { DIRECTION } from './direction.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CSS = `#dr{position:fixed;left:max(8px,env(safe-area-inset-left));right:max(8px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));z-index:10002;max-height:min(72vh,620px);max-height:min(72dvh,620px);overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;border-radius:20px;border:1px solid rgba(255,255,255,.16);background:rgba(16,17,19,.82);backdrop-filter:blur(22px) saturate(1.3);-webkit-backdrop-filter:blur(22px) saturate(1.3);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 18px 50px rgba(0,0,0,.45);color:#ece8df;font:500 13px/1.35 system-ui,sans-serif;padding:0 14px 14px;box-sizing:border-box;display:none}
#dr.on{display:block}#dr h4{margin:12px 0 6px;font:700 11px system-ui;letter-spacing:.09em;text-transform:uppercase;color:#a9a59b}#dr button,#dr select,#dr input{font:inherit;color:inherit}
#dr .dr-b{min-height:44px;min-width:44px;padding:0 14px;border-radius:13px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);cursor:pointer}#dr .dr-b:hover{background:rgba(255,255,255,.13)}#dr .dr-b.pri{background:#ece8df;color:#111;font-weight:700}#dr .dr-b:disabled{opacity:.4;cursor:default}
#dr :focus-visible{outline:2px solid #ece8df;outline-offset:2px}#dr .dr-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}#dr .dr-head{position:sticky;top:0;z-index:2;margin:0 -14px 6px;padding:10px 14px 8px;display:grid;gap:6px;background:#1a1b1d;border-bottom:1px solid rgba(255,255,255,.15);box-shadow:0 3px 10px #0003;border-radius:19px 19px 0 0}#dr .dr-head-main{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}#dr .dr-title{font:700 15px system-ui;min-width:0;overflow-wrap:anywhere}#dr-status{margin:0;white-space:normal;overflow-wrap:anywhere;font-size:12px}#dr [data-do=close]{margin-left:auto}#dr .dr-summary{margin:4px 0 8px;color:#a9a59b;line-height:1.45}#dr .dr-empty{border:1px dashed #ffffff30;border-radius:12px;padding:12px;line-height:1.45;color:#d9d5cc;margin:0 0 6px}#dr .dr-empty p{margin:0 0 6px}#dr .dr-empty small{color:#b9b6ae}
#dr .dr-strip{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x proximity}#dr .dr-card{flex:0 0 132px;min-height:44px;border-radius:14px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);padding:6px;text-align:left;cursor:pointer;scroll-snap-align:start}
#dr .dr-card[aria-pressed=true]{border-color:#ece8df;background:rgba(255,255,255,.14)}#dr .dr-th{height:62px;border-radius:9px;background:#26282b center/cover no-repeat;margin-bottom:5px;display:grid;place-items:center;color:#7d8186;font-size:11px}
#dr .dr-chip{display:inline-block;padding:1px 7px;border-radius:99px;background:rgba(255,255,255,.12);font-size:11px;margin-right:4px}#dr .dr-warn{color:#f0b86a}#dr .dr-bad{color:#f08a7d}#dr .dr-ok{color:#8fd1a4}
#dr label{display:flex;flex-direction:column;gap:3px;font-size:11px;color:#a9a59b}#dr input[type=number],#dr input[type=text],#dr select{min-height:44px;border-radius:11px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.28);padding:0 10px;color:#ece8df}#dr input[type=range]{width:100%;min-height:44px}
#dr .dr-prev{width:min(160px,100%);height:90px;border-radius:12px;background:#1d1f22 center/cover no-repeat;flex:none}#dr .dr-draft{border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:9px 10px;margin-bottom:8px;background:rgba(255,255,255,.05)}#dr pre{margin:4px 0;white-space:pre-wrap;font:12px/1.4 ui-monospace,monospace;color:#cfcabe}
@media (min-width:900px){#dr{left:auto;width:560px}}@media (max-width:600px){#dr{max-height:min(70vh,620px);max-height:min(70dvh,620px)}#dr .dr-head{padding:8px 14px 6px}#dr .dr-head-main{gap:5px}#dr .dr-title{flex:1;min-width:80px}#dr .dr-head-main .dr-row{gap:5px}#dr .dr-head-main .dr-b{padding:0 10px}#dr .dr-prev{height:75px;width:130px}#dr input[type=text],#dr input[type=number],#dr select{max-width:100%;box-sizing:border-box}}@media (prefers-reduced-motion:no-preference){#dr{transition:opacity .16s}}`;

export function mountDirect(n0) {
  const app = n0.app; if (n0.direct) return n0.direct;
  const x = c => n0.exec(c), $ = s => root.querySelector(s);
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const root = document.createElement('section'); root.id = 'dr'; root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'Direct'); document.body.appendChild(root);
  let isOpen = false, sel = null, t = 0, status = '', tone = 'ok', sig = '', timer = 0, thumbs = new Map(), busy = false, thumbJobs = [], thumbEpoch = 0, prevT = 0, previewTicket = 0, focused = false, opener = null, renderTimer = 0, pointerDown = false;
  const ownFocus = on => { if (focused === on) return; focused = on;
    if (on) { app.input?.keys?.clear(); app.input?.clearEdges?.(); app.session.enter('direct'); }
    else app.session.leave('direct');
  };
  // Stable focus keys allow state-driven renders after commits or agent edits
  // without making the next Tab jump to the beginning of the page.
  const focusKey = el => !el ? '' : el.id ? 'id:' + el.id : el.dataset?.do ? 'do:' + el.dataset.do + ':' + (el.dataset.id || '') : el.dataset?.f ? 'f:' + el.dataset.f + ':' + (el.dataset.id || '') : el.dataset?.k ? 'field:' + el.closest('[data-g]')?.dataset.g + ':' + el.dataset.k : '';
  const controls = () => [...root.querySelectorAll('button,input,select,textarea')];
  let deferred = false;
  const scheduleRender = () => { deferred = true; clearTimeout(renderTimer); renderTimer = setTimeout(() => { if (pointerDown || !isOpen) return; deferred = false; render(true); }, 0); };
  const say = (m, k = 'ok') => { status = m; tone = k; const e = $('#dr-status'); if (e) { e.textContent = m; e.className = 'dr-' + k; } };
  const nextId = (p, list) => { let i = 1; while (list.includes(p + i)) i++; return p + i; };
  const run = (c, okMsg, defer = false) => { const r = x(c); if (!r.ok) say((r.msg || 'Not done') + (r.path ? ' (' + r.path + ')' : ''), 'bad'); else if (okMsg) say(okMsg); defer ? scheduleRender() : render(true); return r; };
  const starts = S => { let a = 0; return S.shots.map(s => { const o = a; a += s.dur; return o; }); };
  const fmt = v => (Math.round(v * 10) / 10).toFixed(1) + ' s';
  // Generate one thumbnail at a time. Paint only the matching card, never
  // replace the whole panel while someone is typing, scrolling or dragging.
  const thumbKey = (s, S) => JSON.stringify([s, S.anchors[s.from] || '', S.anchors[s.to] || '', s.take ? S.takes.find(q => q.id === s.take)?.stab : null]);
  function pumpThumbs() {
    if (busy || !isOpen || !app.sequence.stage() || !thumbJobs.length) return;
    const job = thumbJobs.shift(), epoch = thumbEpoch; if (thumbs.has(job.key)) return pumpThumbs();
    busy = true;
    setTimeout(async () => { let url = null;
      try { if (isOpen && epoch === thumbEpoch) { const f = x({ cmd: 'direction.frame', t: job.time }); if (f.camera?.shot === job.id) url = await app.sequence.renderFrame(f); } } catch (e) { /* show numbered placeholder */ }
      if (isOpen && epoch === thumbEpoch) {
        // Failed render is a placeholder, not an endless repaint loop.
        const cell = [...root.querySelectorAll('[data-thumb]')].find(e => e.dataset.thumb === job.key);
        if (cell) { thumbs.set(job.key, url); if (url) { cell.style.backgroundImage = 'url(' + url + ')'; cell.textContent = ''; } }
      }
      busy = false; pumpThumbs();
    }, 60);
  }
  function render(force) {
    if (!isOpen) return; const S = x({ cmd: 'direction.state' }), D = x({ cmd: 'direction.drafts' }), dr = D.ok ? D.drafts : [], active = app.sequence.active;
    const key = JSON.stringify([S.rev, dr.map(d => [d.id, d.stale]), sel, active, app.capture.recording, app.capture.viewfinderOpen, app.sequence.route()]);
    if (!force && key === sig) { pumpThumbs(); return; }
    if (!force && (pointerDown || root.contains(document.activeElement) && document.activeElement.matches('input,select,textarea'))) return;
    sig = key;
    const restore = root.contains(document.activeElement) ? focusKey(document.activeElement) : '', scrollTop = root.scrollTop, stripLeft = $('#dr-strip')?.scrollLeft || 0;
    const shots = S.shots, sh = sel && shots.find(s => s.id === sel), idx = sh ? shots.indexOf(sh) : -1, roles = Object.keys(S.roles), anchors = Object.keys(S.anchors), dur = S.duration, st0 = starts(S);
    const opt = (list, cur, none) => (none ? '<option value="">' + none + '</option>' : '') + list.map(v => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(v) + '</option>').join('');
    thumbJobs = shots.map((s, i) => ({ key: thumbKey(s, S), id: s.id, time: st0[i] + s.dur / 2 })).filter(j => !thumbs.has(j.key));
    const card = (s, i) => { const k = thumbKey(s, S), th = thumbs.get(k), tk = s.take ? S.takes.find(q => q.id === s.take) : null, warn = S.problems.some(p => p.startsWith('shot ' + s.id + ':'));
      return `<button class="dr-card" data-do="pick" data-id="${esc(s.id)}" aria-pressed="${s.id === sel}" aria-label="Shot ${i + 1}, ${esc(s.id)}, ${fmt(s.dur)}"><div class="dr-th" data-thumb="${esc(k)}" style="${th ? 'background-image:url(' + th + ')' : ''}">${th ? '' : (i + 1)}</div><b>${esc(s.id)}</b> <span class="dr-chip">${fmt(s.dur)}</span>${s.cut === 'dissolve' ? '<span class="dr-chip">dissolve</span>' : ''}${s.dialogue ? '<span class="dr-chip" title="dialogue">“”</span>' : ''}${s.audio ? '<span class="dr-chip" title="audio">♪</span>' : ''}${s.action ? '<span class="dr-chip" title="action">' + esc(s.action.do) + '</span>' : ''}${warn ? '<span class="dr-chip dr-bad">!</span>' : ''}${tk ? '<span class="dr-chip">' + esc(tk.id) + '</span>' : ''}</button>`; };
    const take = tk => `<div class="dr-draft"><div class="dr-row"><b>${esc(tk.label)}</b><span class="dr-chip">${fmt(tk.dur)}</span><span class="dr-chip">${tk.kind === 'camera' ? 'camera path only' : 'camera + actions'}</span><span class="dr-chip">${tk.markers} mark${tk.markers === 1 ? '' : 's'}</span></div>
      <div class="dr-row"><label style="flex:1;min-width:140px">Stabilise ${tk.stab ? tk.stab.amount.toFixed(1) + ' s' : 'off'} (the recording is kept as played)<input type="range" min="0" max="1.5" step="0.1" value="${tk.stab ? tk.stab.amount : 0}" data-f="stab" data-id="${esc(tk.id)}" aria-label="Stabilise ${esc(tk.label)}"></label><button class="dr-b" data-do="takeshot" data-id="${esc(tk.id)}">Add shot</button><button class="dr-b" data-do="rmtake" data-id="${esc(tk.id)}" ${shots.some(s => s.take === tk.id) ? 'disabled title="A shot uses this take"' : ''}>Remove</button></div></div>`;
    const still = s => `<div class="dr-draft"><div class="dr-row"><div class="dr-prev" style="width:96px;height:54px;${DIRECTION.stills[s.id] && DIRECTION.stills[s.id].thumb ? 'background-image:url(' + DIRECTION.stills[s.id].thumb + ')' : ''}"></div><b>${esc(s.label)}</b><button class="dr-b" data-do="goto" data-id="${esc(s.id)}">Go to</button><button class="dr-b" data-do="stillshot" data-id="${esc(s.id)}">Add shot</button><button class="dr-b" data-do="rmstill" data-id="${esc(s.id)}">Remove</button></div></div>`;
    const insp = !sh ? '<p class="dr-ok">Pick a shot card to edit it.</p>' : `<div class="dr-row" role="group" aria-label="Shot ${esc(sh.id)}">
      ${sh.take ? `<div data-g="trim" class="dr-row"><label>Trim in (s)<input type="number" step="0.1" min="0" data-k="in" value="${sh.trim ? sh.trim[0] : 0}"></label><label>Trim out (s)<input type="number" step="0.1" min="0" data-k="out" value="${sh.trim ? sh.trim[1] : S.takes.find(q => q.id === sh.take).dur}"></label></div>` : `<div data-g="dur"><label>Length (s)<input type="number" step="0.5" min="0.1" max="120" data-k="dur" value="${sh.dur}"></label></div>`}
      <div data-g="cut"><label>Cut to next<select data-k="cut">${opt(['cut', 'dissolve'], sh.cut || 'cut')}</select></label></div>
      <div data-g="fov"><label>Lens (fov °)<input type="number" step="1" min="10" max="120" data-k="fov" value="${sh.fov == null ? '' : sh.fov}" placeholder="from take"></label></div>
      <div data-g="look"><label>Look at<select data-k="look">${opt(roles, sh.look, 'nothing')}</select></label></div></div>
      <div class="dr-row" data-g="dialogue"><label>Dialogue by<select data-k="role">${opt(roles, sh.dialogue ? sh.dialogue.role : roles[0])}</select></label><label style="flex:1;min-width:150px">Line<input type="text" maxlength="240" data-k="text" value="${esc(sh.dialogue ? sh.dialogue.text : '')}" placeholder="what they say"></label><label>At ${Math.round((sh.dialogue ? sh.dialogue.at : 0) * 100)}%<input type="range" min="0" max="1" step="0.05" data-k="at" value="${sh.dialogue ? sh.dialogue.at : 0}"></label></div>
      <div class="dr-row" data-g="audio"><label>Audio<select data-k="id">${opt(['bell', 'till', 'click', 'street'], sh.audio ? sh.audio.id : '', 'none')}</select></label><label>Kind<select data-k="mode">${opt(['cue', 'ambience'], sh.audio ? sh.audio.mode : 'cue')}</select></label><label>At ${Math.round((sh.audio ? sh.audio.at : 0) * 100)}%<input type="range" min="0" max="1" step="0.05" data-k="at" value="${sh.audio ? sh.audio.at : 0}"></label></div>
      <div class="dr-row" data-g="action"><label>Actor<select data-k="role">${opt(roles, sh.action ? sh.action.role : roles[0])}</select></label><label>Does<select data-k="do">${opt(['walk', 'face', 'door.open', 'door.close', 'wait'], sh.action ? sh.action.do : '', 'nothing')}</select></label><label>Anchor<select data-k="to">${opt(anchors, sh.action ? sh.action.to : '', 'none')}</select></label><label>Door<input type="text" data-k="target" value="${esc(sh.action && sh.action.target || '')}" placeholder="store.door" style="width:110px"></label><label>At ${Math.round((sh.action ? sh.action.at : 0) * 100)}%<input type="range" min="0" max="1" step="0.05" data-k="at" value="${sh.action ? sh.action.at : 0}"></label></div>
      <div class="dr-row"><button class="dr-b" data-do="earlier" ${idx <= 0 ? 'disabled' : ''}>Move earlier</button><button class="dr-b" data-do="later" ${idx >= shots.length - 1 ? 'disabled' : ''}>Move later</button><button class="dr-b" data-do="rmshot">Remove shot</button></div>`;
    const cut = S.cuts.map(c => '<span class="dr-chip">cut ' + c + ' s</span>').join('');
    t = Math.max(0, Math.min(t, dur));
    root.innerHTML = `<header class="dr-head"><div class="dr-head-main"><span class="dr-title">Direct <span class="dr-chip">${esc((S.scene && S.scene.name) || app.sequence.route())}</span></span><span class="dr-row"><button class="dr-b" data-do="undo" aria-label="Undo">Undo</button><button class="dr-b" data-do="redo" aria-label="Redo">Redo</button><button class="dr-b" data-do="close" aria-label="Close Direct">Close</button></span></div><p id="dr-status" role="status" aria-live="polite" class="dr-${tone}">${esc(status)}</p></header>
      <p class="dr-summary">${shots.length ? shots.length + (shots.length === 1 ? " shot" : " shots") + " · " + fmt(dur) : "Make your first shot from the current camera."} ${cut}</p>
      <div class="dr-row" style="margin-top:8px"><button class="dr-b pri" id="dr-play" data-do="${active ? 'skip' : 'play'}" ${!active && !shots.length ? "disabled" : ""}>${active ? 'Skip' : 'Play in world'}</button><button class="dr-b" id="dr-add-here" data-do="here">Add shot from here</button><button class="dr-b" id="dr-cam" data-do="viewfinder">${app.capture.viewfinderOpen ? 'Close camera' : 'Open camera'}</button>${app.capture.recording ? '<span class="dr-bad">● recording</span>' : ''}</div>
      <h4>Playhead</h4><div class="dr-row"><div class="dr-prev" id="dr-prev" style="${prevThumb ? 'background-image:url(' + prevThumb + ')' : ''}"></div><div style="flex:1;min-width:160px"><input type="range" id="dr-scrub" min="0" max="${Math.max(0.1, dur)}" step="0.05" value="${Math.min(t, dur)}" aria-label="Playhead" ${dur ? '' : 'disabled'}><div id="dr-t">${fmt(t)} ${(() => { const f = dur ? x({ cmd: 'direction.frame', t }) : null; return f && f.camera ? '· shot ' + esc(f.camera.shot) : ''; })()}</div></div></div>
      <h4>Shots</h4><div class="dr-strip" id="dr-strip">${shots.length ? shots.map(card).join('') : '<div class="dr-empty"><p>No shots yet.</p><small>Add a shot from here to use the current view, or open the camera to record a walk.</small></div>'}</div>${insp}
      <h4>Takes</h4>${S.takes.length ? S.takes.map(take).join('') : '<p>No takes. Open the camera (phone, or C in First Light), press Rec, walk, press Stop.</p>'}
      <h4>Stills</h4>${S.stills.length ? S.stills.map(still).join('') : '<p>No stills. Take one with the shutter in the camera.</p>'}
      <h4>Roles</h4>${roles.length ? roles.map(r => `<div class="dr-row" style="margin-bottom:6px"><b style="min-width:92px">${esc(S.roles[r].label)}</b><input type="text" data-f="bind" data-id="${esc(r)}" value="${esc(S.roles[r].bind || '')}" aria-label="What ${esc(r)} is bound to" style="flex:1;min-width:130px"><button class="dr-b" data-do="swap" data-id="${esc(r)}">Swap</button></div>`).join('') : '<p>No roles yet. Add roles like shopkeeper and player with the command line or an agent.</p>'}
      <h4>Drafts from an agent ${dr.length ? '<span class="dr-chip">' + dr.length + '</span>' : ''}</h4>${dr.length ? dr.map(d => `<div class="dr-draft"><div class="dr-row"><b>${esc(d.label)}</b><span class="dr-chip">${esc(d.by)}</span>${d.stale ? '<span class="dr-chip dr-warn">stale: edited since</span>' : ''}</div><pre>${esc(d.diff.join('\n'))}</pre><div class="dr-row"><button class="dr-b pri" data-do="apply" data-id="${esc(d.id)}">Apply</button><button class="dr-b" data-do="discard" data-id="${esc(d.id)}">Discard</button>${d.stale ? `<button class="dr-b" data-do="rebase" data-id="${esc(d.id)}">Rebase</button>` : ''}</div></div>`).join('') : '<p>None waiting.</p>'}
      ${S.problems.length || S.warnings.length ? '<h4>Warnings</h4>' + S.problems.map(p => '<div class="dr-bad">' + esc(p) + '</div>').join('') + S.warnings.map(p => '<div class="dr-warn">' + esc(p) + '</div>').join('') : ''}
      `;
    // Preserve scroll and active controls after a data-driven refresh. Focus
    // with preventScroll so the sticky toolbar and horizontal strip stay put.
    if (restore) {
      const target = controls().find(e => focusKey(e) === restore && !e.disabled) || controls().find(e => e.dataset.do === 'pick' && e.dataset.id === sel) || $('#dr-add-here');
      target?.focus({ preventScroll: true });
    }
    root.scrollTop = scrollTop;
    if ($('#dr-strip')) $('#dr-strip').scrollLeft = stripLeft;
    if (!root.contains(document.activeElement)) ownFocus(false);
    pumpThumbs();
  }
  let prevThumb = '';
  const preview = async (tt, ticket) => { try { const f = x({ cmd: 'direction.frame', t: tt }); if (!f.camera) return; const url = await app.sequence.renderFrame(f); if (url && isOpen && ticket === previewTicket) { prevThumb = url; const p = $('#dr-prev'); if (p) p.style.backgroundImage = 'url(' + url + ')'; } } catch (e) { /* a preview is optional */ } };
  const group = g => { const el = root.querySelector('[data-g="' + g + '"]'), o = {}; el.querySelectorAll('[data-k]').forEach(i => { o[i.dataset.k] = i.type === 'number' || i.type === 'range' ? (i.value === '' ? null : +i.value) : i.value; }); return o; };
  root.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b) return; const id = b.dataset.id, S = x({ cmd: 'direction.state' }), act = b.dataset.do;
    if (act === 'close') return api.close();
    if (act === 'play') { const r = x({ cmd: 'sequence.play' }); say(r.msg, r.ok ? 'ok' : 'bad'); return render(true); }
    if (act === 'skip') { const r = x({ cmd: 'sequence.skip' }); say(r.msg, r.ok ? 'ok' : 'bad'); return render(true); }
    if (act === 'undo' || act === 'redo') { x({ cmd: act }); return render(true); }
    if (act === 'viewfinder') { const C = app.capture; if (C.viewfinderOpen) C.closeViewfinder(); else if (app.phone && app.sequence.route() === 'core' && app.mode === 'explore') { app.phone.show('camera'); } else C.viewfinder(); return render(true); }
    if (act === 'pick') { sel = id; return render(true); }
    if (act === 'here') { const st = app.sequence.stage(); if (!st) return say('Start the scene first.', 'bad'); const p = st.cameraPose(), sid = nextId('s', S.shots.map(s => s.id)); const r = run({ cmd: 'direction.shotfrom', id: sid, pose: p, dur: 3 }, 'Added ' + sid + ' from the camera as it is now.'); if (r.ok) { sel = sid; render(true); } return; }
    if (act === 'takeshot') { const sid = nextId('s', S.shots.map(s => s.id)); const r = run({ cmd: 'direction.shotfrom', id: sid, take: id }, 'Added ' + sid + ' from the take.'); if (r.ok) { sel = sid; render(true); } return; }
    if (act === 'stillshot') { const sid = nextId('s', S.shots.map(s => s.id)); const r = run({ cmd: 'direction.shotfrom', id: sid, still: id, dur: 3 }, 'Added ' + sid + ' from the still.'); if (r.ok) { sel = sid; render(true); } return; }
    if (act === 'goto') { const s = S.stills.find(q => q.id === id); if (s && app.sequence.goto) { const r = app.sequence.goto(s.mark); say(r.msg, r.ok ? 'ok' : 'bad'); } return; }
    if (act === 'rmtake') return run({ cmd: 'direction.remove', kind: 'take', id }, 'Removed take.'); if (act === 'rmstill') return run({ cmd: 'direction.remove', kind: 'still', id }, 'Removed still.');
    if (act === 'rmshot') { const r = run({ cmd: 'direction.remove', kind: 'shot', id: sel }, 'Removed shot.'); if (r.ok) sel = null; return render(true); }
    if (act === 'earlier' || act === 'later') { const i = S.shots.findIndex(s => s.id === sel); return run({ cmd: 'direction.reorder', id: sel, index: i + (act === 'earlier' ? -1 : 1) }, 'Moved ' + sel + '.'); }
    if (act === 'swap') { const v = root.querySelector('[data-f="bind"][data-id="' + id + '"]').value.trim(); return run({ cmd: 'direction.swap', id, bind: v || null }, id + ' now plays ' + (v || 'nothing') + '.'); }
    if (act === 'apply') { const r = x({ cmd: 'direction.apply', draft: id }); say(r.ok ? r.msg + ' ' + (r.changed || []).join(', ') : r.msg, r.ok ? 'ok' : 'warn'); return render(true); }
    if (act === 'discard') { const r = x({ cmd: 'direction.discard', draft: id }); say(r.msg, r.ok ? 'ok' : 'bad'); return render(true); }
    if (act === 'rebase') { const r = x({ cmd: 'direction.rebase', draft: id }); say(r.msg, r.ok ? 'ok' : 'warn'); return render(true); }
  });
  root.addEventListener('change', e => { const f = e.target; if (f.id === 'dr-scrub') return; const sub = f.dataset.f;
    if (sub === 'stab') { const v = +f.value; return run({ cmd: 'direction.patch', kind: 'take', id: f.dataset.id, set: { stab: v > 0 ? { amount: v } : null } }, v > 0 ? 'Stabilising ' + v.toFixed(1) + ' s. The recording is unchanged.' : 'Stabilising off.', true); }
    const g = f.closest('[data-g]'); if (!g || !sel) return; const name = g.dataset.g, v = group(name); let set;
    if (name === 'trim') set = { trim: [v.in, v.out] }; else if (name === 'dur') set = { dur: v.dur }; else if (name === 'cut') set = { cut: v.cut === 'cut' ? null : v.cut }; else if (name === 'fov') set = { fov: v.fov }; else if (name === 'look') set = { look: v.look || null };
    else if (name === 'dialogue') set = { dialogue: v.text.trim() ? { role: v.role, text: v.text, at: v.at } : null }; else if (name === 'audio') set = { audio: v.id ? { id: v.id, mode: v.mode, at: v.at } : null };
    else if (name === 'action') set = { action: v.do ? { role: v.role, do: v.do, ...(v.to ? { to: v.to } : {}), ...(v.target ? { target: v.target } : {}), at: v.at } : null };
    run({ cmd: 'direction.patch', kind: 'shot', id: sel, set }, 'Saved ' + name + ' on ' + sel + '.', true); });
  root.addEventListener('input', e => { if (e.target.id === 'dr-scrub') { t = +e.target.value; const l = $('#dr-t'); if (l) l.textContent = fmt(t); clearTimeout(prevT); const ticket = ++previewTicket; prevT = setTimeout(() => preview(t, ticket), 120); } });
  // Direct is non-modal: the world remains usable when focus is outside,
  // but a focused button, slider or field must never send game shortcuts.
  root.addEventListener('focusin', () => ownFocus(true));
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) ownFocus(false); });
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); api.close(); }
    e.stopPropagation();
  });
  root.addEventListener('pointerdown', () => { pointerDown = true; }, true);
  const releasePointer = () => { if (!pointerDown) return; pointerDown = false; if (deferred) scheduleRender(); };
  addEventListener('pointerup', releasePointer, true); addEventListener('pointercancel', releasePointer, true);
  const api = { get isOpen() { return isOpen; }, open() {
    if (isOpen) return { ok: true }; opener = document.activeElement; isOpen = true; root.classList.add('on'); sig = ''; thumbs.clear(); ++thumbEpoch; render(true); $('#dr-add-here')?.focus({ preventScroll: true });
    clearInterval(timer); timer = setInterval(() => render(false), 700);
    return { ok: true };
  }, close() {
    const restore = root.contains(document.activeElement); isOpen = false; root.classList.remove('on'); clearInterval(timer); clearTimeout(renderTimer); clearTimeout(prevT); ++previewTicket; ++thumbEpoch; thumbJobs = []; deferred = pointerDown = false; ownFocus(false);
    if (restore && opener?.isConnected) opener.focus({ preventScroll: true });
    return { ok: true };
  }, toggle() { return isOpen ? api.close() : api.open(); }, select(id) { sel = id; render(true); }, render: () => render(true) };
  addEventListener('keydown', e => {
    if (e.key === 'F9') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) api.toggle(); }
    else if (e.key === 'Escape' && isOpen && root.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) api.close(); }
  }, true);
  n0.direct = api; return api;
}
