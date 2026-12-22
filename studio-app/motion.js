/* n0ise Studio Motion: the timeline view. It is an option beside Canvas / Split / Graph / Spatial and opens by itself when a video
   is imported. One row per Studio layer; each clip is that layer's time range (start, dur) and, for video, its trim into the file.
   Everything edits the same document through window.n0iseMotion (undo, save, graph and inspector all keep working). */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stage = $('stage');
  if (!stage || $('nst-timeline')) return;
  const M = () => window.n0iseMotion;
  const doc = () => M().doc;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const clipOf = l => ({ start: l.start ?? 0, dur: l.dur ?? doc().duration });
  const fps = () => doc().fps || 30;
  const MIN = 0.1;

  /* ---- video files survive reloads in IndexedDB (a saved .json project keeps layout only) ---- */
  const idb = () => new Promise((res, rej) => { const q = indexedDB.open('n0ise-media', 1); q.onupgradeneeded = () => q.result.createObjectStore('b'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const mediaPut = async (id, blob) => { try { const db = await idb(); await new Promise((res, rej) => { const tx = db.transaction('b', 'readwrite'); tx.objectStore('b').put(blob, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); } catch {} };
  const mediaGet = async id => { try { const db = await idb(); return await new Promise(res => { const r = db.transaction('b').objectStore('b').get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); } catch { return null; } };
  const missing = new Set(), loading = new Set();
  function ensureMedia(l) {
    if (M().R.media.live(l.videoId)) { if (!M().R.media.has(l.videoId)) missing.add(l.videoId); else missing.delete(l.videoId); return; }
    if (M().R.media.has(l.videoId) || loading.has(l.videoId)) return;
    loading.add(l.videoId);
    mediaGet(l.videoId).then(blob => {
      loading.delete(l.videoId);
      if (blob) { M().R.media.register(l.videoId, blob); missing.delete(l.videoId); M().schedule(); } else missing.add(l.videoId);
      queueRefresh();
    });
  }

  /* ---- panel ---- */
  const toggle = el('button', 'nst-toggle', '◷ Timeline');
  toggle.type = 'button'; toggle.title = 'Show or hide the timeline (Shift T)';
  toggle.setAttribute('aria-expanded', 'false');
  $('viewtabs')?.after(toggle);
  const panel = el('section', 'nst-timeline');
  panel.id = 'nst-timeline'; panel.hidden = true; panel.setAttribute('aria-label', 'Studio timeline');
  panel.innerHTML = `
    <div class="nst-top">
      <div class="nst-left"><span class="nst-kicker">TIMELINE</span><span class="nst-sequence" id="nst-seq"></span></div>
      <div class="nst-actions">
        <button data-nst="back" title="Back to start (Home)" aria-label="Back to start">|◀</button>
        <button data-nst="play" title="Play or pause (Space)" aria-label="Play">▶</button>
        <span class="nst-time" id="nst-clock">00:00:00:00</span>
        <span class="nst-sep"></span>
        <button data-nst="animate" title="Animate a title or edit its opacity keys">Animate…</button>
        <button data-nst="split" title="Split at playhead (S)" aria-label="Split at playhead">✂</button>
        <button data-nst="delete" title="Delete selected clip" aria-label="Delete selected clip">⌫</button>
        <button data-nst="loop" title="Loop playback" aria-label="Loop" aria-pressed="false">↻</button>
        <span class="nst-sep"></span>
        <button data-nst="zoomout" title="Zoom out" aria-label="Zoom out">−</button>
        <button data-nst="zoomin" title="Zoom in" aria-label="Zoom in">+</button>
        <button data-nst="fit" title="Fit the whole sequence" aria-label="Fit sequence">Fit</button>
        <button data-nst="fitsel" title="Zoom to the selected clip" aria-label="Fit selection">Sel</button>
        <label class="nst-duration">LENGTH <input id="nst-length" type="number" min="1" max="600" step="1" value="8" aria-label="Timeline length in seconds">s</label>
        <button class="nst-export" data-nst="export" title="Record the timeline to a video file">Export video</button>
        <button data-nst="close" title="Close timeline" aria-label="Close timeline">×</button>
      </div>
    </div>
    <div class="nst-content" id="nst-content">
      <div class="nst-body">
        <div class="nst-names" id="nst-names"></div>
        <div class="nst-scroll" id="nst-scroll"><div class="nst-canvas" id="nst-canvas"></div></div>
      </div>
    </div>
    <div class="nst-bottom"><span id="nst-status"></span><span>DRAG CLIPS TO MOVE · DRAG EDGES TO TRIM · DRAG THE RULER TO SCRUB</span></div>`;
  stage.append(panel);

  let open = false, playing = false, loop = false, pps = 60, raf = 0, t0 = 0, drag = null, exporting = false, pending = 0, autoFit = true;
  const TV = StudioTimelineView;
  const q = s => panel.querySelector(s);
  const status = msg => { q('#nst-status').textContent = msg; };
  const time = () => doc().time || 0;
  const fmt = t => { const r = fps(), f = Math.max(0, Math.round(t * r)), s = Math.floor(f / r); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60, f % r].map(v => String(v).padStart(2, '0')).join(':'); };

  function setOpen(v) {
    open = v; panel.hidden = !v;
    stage.classList.toggle('nst-open', v);
    toggle.classList.toggle('nst-active', v); toggle.setAttribute('aria-expanded', v);
    if (v) refresh(); else pause();
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }
  toggle.onclick = () => setOpen(!open);

  /* An additive motion starter and a real per-title opacity track. The project owns
     the keys; scrubbing/recording are read-only and mutate no text styling. */
  const motionDialog = el('dialog','nst-animate');
  motionDialog.setAttribute('aria-labelledby','nst-animate-title');
  motionDialog.innerHTML = `
    <div class="nst-dialog-head"><h2 id="nst-animate-title">Animate a title</h2><button type="button" aria-label="Close animation editor" data-act="done">×</button></div>
    <p>Add two editable layers: a slowly pulsing title and a full-frame moving ink background.</p>
    <button type="button" data-act="starter">＋ Add motion title and background</button>
    <hr><label>Text layer<select data-field="layer"></select></label>
    <fieldset><legend>Opacity keyframes</legend>
      <label>Saved keys<select data-field="keys"></select></label>
      <div class="nst-pair"><label>Time (seconds)<input data-field="time" type="number" min="0" step="any" inputmode="decimal"></label>
      <label>Opacity (% of layer)<input data-field="value" type="number" min="0" max="100" step="1" inputmode="decimal"></label></div>
      <div class="nst-pair"><button type="button" data-act="write">Set key</button><button type="button" data-act="remove">Remove key</button></div>
    </fieldset><p class="nst-key-status" role="status"></p>`;
  document.body.append(motionDialog);
  const field = id => motionDialog.querySelector('[data-field="'+id+'"]'), act = id => motionDialog.querySelector('[data-act="'+id+'"]');
  const feedback = msg => motionDialog.querySelector('[role=status]').textContent = msg;
  const keyLayer = () => doc().layers.find(l => l.type === 'text' && l.id === field('layer').value);
  const snapFrame = t => StudioDocument.keyTick(Math.round(t*fps())/fps());
  const absTime = (l,key) => StudioDocument.keyTick(key.t+(l.start || 0)-(l.opacityKeyOffset || 0));
  const onClip = (l,t) => { const c = clipOf(l); return t >= c.start-.000001 && t <= Math.min(doc().duration,c.start+c.dur)+.000001; };
  const matchKey = (l,t) => (l.opacityKeys || []).find(k => Math.abs(absTime(l,k)-t)<.5/fps());
  function loadKey(t) {
    const l = keyLayer(); if (!l) return;
    const c = clipOf(l), end = Math.min(doc().duration,c.start+c.dur);
    if (c.start > end) { motionDialog.querySelector('fieldset').disabled = true; feedback('This clip starts after the end of the sequence.'); return; }
    t = clamp(t,c.start,end); const key = matchKey(l,t);
    field('time').min = c.start; field('time').max = end;
    field('time').value = StudioDocument.keyTick(t); field('value').value = Math.round(StudioDocument.keyValue(l,t));
    field('keys').value = key ? String(absTime(l,key)) : '';
    act('remove').disabled = !key; act('write').textContent = key ? 'Update key' : 'Set key';
  }
  function keyEditor(selected,t) {
    const texts = doc().layers.filter(l => l.type === 'text'), sel = field('layer');
    sel.replaceChildren(...texts.map(l => new Option(l.name+(l.locked ? ' · locked' : ''),l.id)));
    if (texts.some(l => l.id === selected)) sel.value = selected;
    const l = keyLayer(); motionDialog.querySelector('fieldset').disabled = !l || l.locked;
    const keys = (l?.opacityKeys || []).filter(k => onClip(l,absTime(l,k)));
    field('keys').replaceChildren(new Option('Choose a key…',''),...keys.map(k => new Option(absTime(l,k)+'s · '+k.v+'%',String(absTime(l,k)))));
    if (l) loadKey(t);
    else { field('time').value = ''; field('value').value = ''; }
    feedback(!l ? 'Add a motion title, or select a text layer in your project.' : l.locked ? 'Unlock this text layer to edit its keys.' : 'Values interpolate between keys. Edits are undoable.');
  }
  function showAnimate() {
    if (exporting) return; pause();
    keyEditor(M().selection.find(id => doc().layers.some(l => l.id === id && l.type === 'text')),time());
    motionDialog.showModal();
  }
  act('done').onclick = () => motionDialog.close();
  field('layer').onchange = () => { const l = keyLayer(); if (l) { M().select([l.id]); keyEditor(l.id,time()); } };
  field('time').onchange = () => { const v = field('time').valueAsNumber; if (Number.isFinite(v)) { loadKey(snapFrame(v)); seek(+field('time').value); } };
  field('keys').onchange = () => { if (field('keys').value !== '') { const t = +field('keys').value; loadKey(t); seek(t); } };
  function editKey(remove) {
    const l = keyLayer(), t = +field('time').value, v = field('value').valueAsNumber;
    if (!l || l.locked || !Number.isFinite(t) || !field('time').value || !onClip(l,t) || !remove && (!Number.isFinite(v) || v < 0 || v > 100)) {
      feedback('Enter a time inside the clip and an opacity from 0 to 100%.'); return;
    }
    const at = matchKey(l,t), keys = (l.opacityKeys || []).filter(k => k !== at);
    if (!remove) {
      if (keys.length >= 256) { feedback('This track already has 256 keys. Remove one before adding another.'); return; }
      keys.push({t:at ? at.t : StudioDocument.localKeyTime(l,t),v});
    } else if (!at) return;
    M().change(() => { if (keys.length) l.opacityKeys = StudioDocument.cleanOpacityKeys(keys); else { delete l.opacityKeys; delete l.opacityKeyOffset; } });
    seek(t); keyEditor(l.id,t); feedback(remove ? 'Key removed.' : 'Key saved. The text is still editable.');
  }
  act('write').onclick = () => editKey(false); act('remove').onclick = () => editKey(true);
  act('starter').onclick = () => {
    const [w,h] = M().dims(), d = doc().duration, cycles = clamp(Math.round(d/2),1,64);
    const graph = StudioProc.templates['Tidal lines']();
    const ink = graph.nodes.find(n => n.type === 'threshold');
    Object.assign(ink.params,{dark:'#101d2a',light:'#286451',soft:.29});
    const title = StudioDocument.layer('text',{name:'Signal title',text:'SIGNAL / 01',fill:'#fff3d8',
      font:'sans-serif',fontWeight:700,fontSize:clamp(Math.round(Math.min(w*.125,h*.22)),8,600),strokeWidth:0,
      opacityKeys:StudioDocument.cleanOpacityKeys(Array.from({length:cycles*2+1},(_,i) => ({t:clamp(snapFrame(i*d/(cycles*2)),0,d),v:i%2 ? 18 : 100})))});
    const back = StudioDocument.layer('procgraph',{name:'Moving ink',graph});
    M().add([title,back]); M().select([title.id]); seek(0); keyEditor(title.id,0);
    feedback('Added Signal title and Moving ink. Choose a saved key to change the pulse.');
  };

  /* ---- playback: one wall clock drives doc.time; videos follow it ---- */
  let actx = null, adest = null; const tapped = new WeakSet();
  function tap(v) { /* route the clip's sound through one audio graph so Export can record it */
    try {
      if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); adest = actx.createMediaStreamDestination(); }
      if (actx.state === 'suspended') actx.resume();
      if (!tapped.has(v)) { const n = actx.createMediaElementSource(v); n.connect(actx.destination); n.connect(adest); tapped.add(v); }
    } catch {}
  }
  function syncVideos(t, play) {
    for (const l of doc().layers) {
      if (l.type !== 'video') continue;
      ensureMedia(l);
      if (M().R.media.live(l.videoId)) { const v = M().R.media.video(l); if (v?.paused) v.play().catch(() => {}); continue; }
      const v = M().R.media.video(l);
      if (!v) continue;
      const c = clipOf(l), on = l.visible && t >= c.start && t < c.start + c.dur, want = (l.trim || 0) + (t - c.start);
      v.volume = clamp(l.volume ?? 1, 0, 1);
      v.muted = !!l.muted || !play;
      if (on) {
        if (play) {
          tap(v);
          if (Math.abs(v.currentTime - want) > 0.6) v.currentTime = want;
          if (v.paused) v.play().catch(() => {});
        } else {
          if (!v.paused) v.pause();
          if (Math.abs(v.currentTime - want) > 0.02) v.currentTime = want;
        }
      } else if (!v.paused) v.pause();
    }
  }
  function seek(t) {
    const d = doc(); t = clamp(t, 0, d.duration);
    M().setTime(t);
    syncVideos(t, false);
    paintHead();
  }
  function tick(now) {
    if (!playing) return;
    let t = (now - t0) / 1000;
    /* the playing video is the master clock: ease the timeline toward it so frames are never skipped or re-seeked */
    for (const l of doc().layers) {
      if (l.type !== 'video' || !l.visible) continue;
      const v = M().R.media.video(l), c = clipOf(l);
      if (!v || v.paused || v.readyState < 2 || t < c.start || t >= c.start + c.dur) continue;
      const tv = c.start + v.currentTime - (l.trim || 0);
      if (Math.abs(tv - t) > 0.5) break;
      t0 -= (tv - t) * 1000 * 0.35; t += (tv - t) * 0.35;
      break;
    }
    const d = doc().duration;
    if (t >= d) {
      if (loop && !exporting) { t0 = now; t = 0; } else { M().setTime(d); pause(); paintHead(); onEnd?.(); return; }
    }
    syncVideos(t, true);
    M().setTime(t, true);
    paintHead();
    raf = requestAnimationFrame(tick);
  }
  let onEnd = null;
  function play() {
    if (playing) return;
    if (time() >= doc().duration - 0.02) M().setTime(0);
    playing = true; window.dispatchEvent(new CustomEvent('n0ise-motion',{detail:{playing:true}}));
    t0 = performance.now() - time() * 1000;
    q('[data-nst=play]').textContent = '❚❚'; q('[data-nst=play]').setAttribute('aria-label', 'Pause');
    raf = requestAnimationFrame(tick);
  }
  function pause() {
    playing = false; cancelAnimationFrame(raf); window.dispatchEvent(new CustomEvent('n0ise-motion',{detail:{playing:false}}));
    const b = q('[data-nst=play]'); b.textContent = '▶'; b.setAttribute('aria-label', 'Play');
    if (doc()) syncVideos(time(), false);
  }

  /* ---- drawing the rows ---- */
  const x = t => t * pps;
  const visibleW = () => Math.max(q('#nst-scroll').clientWidth, 200);
  const limits = () => TV.limits(doc()?.duration || 8, visibleW(), fps());
  /* zoom and scroll move together; the view is UI state (the clips themselves stay in the document and its undo history) */
  let viewNext = null, viewRaf = 0;
  function applyView(v) {
    pps = v.pps; viewNext = v;
    if (viewRaf) return;
    viewRaf = requestAnimationFrame(() => { viewRaf = 0; const n = viewNext; viewNext = null; if (!n) return; refresh(); q('#nst-scroll').scrollLeft = n.scrollLeft; paintHead(); });
  }
  const here = () => ({ pps, scrollLeft: q('#nst-scroll').scrollLeft });
  /* while playing, zoom about the playhead if it is on screen; otherwise about the middle of the window */
  function anchorPx() { const sc = q('#nst-scroll'), px = x(time()) - sc.scrollLeft; return playing && px >= 0 && px <= sc.clientWidth ? px : sc.clientWidth / 2; }
  function zoomBy(f, at = anchorPx()) { autoFit = false; applyView(TV.zoomAround(here(), f, at, limits())); }
  function fitSequence() { autoFit = true; applyView(TV.fitSequence(doc().duration, visibleW(), limits())); }
  function fitSelection() {
    const sel = doc().layers.filter(l => M().selection.includes(l.id));
    if (!sel.length) { M().notice('Select a clip to zoom to it.'); return; }
    let a = Infinity, b = -Infinity; for (const l of sel) { const c = clipOf(l); a = Math.min(a, c.start); b = Math.max(b, c.start + c.dur); }
    autoFit = false; applyView(TV.fitRange(a, b, visibleW(), limits()));
  }
  function niceStep() { for (const s of [.1, .25, .5, 1, 2, 5, 10, 30, 60, 120]) if (s * pps >= 56) return s; return 300; }
  function paintHead() {
    const t = time();
    q('#nst-clock').textContent = fmt(t);
    const head = q('.nst-playhead'); if (head) head.style.transform = `translateX(${x(t)}px)`;
    const sc = q('#nst-scroll');
    if (playing) { const next = TV.followPlayhead({ pps, scrollLeft: sc.scrollLeft }, t, sc.clientWidth, 40); if (next !== sc.scrollLeft) sc.scrollLeft = next; }
  }
  function queueRefresh() { if (!open || drag || pending) return; pending = requestAnimationFrame(() => { pending = 0; refresh(); }); }
  window.n0iseMotionRefresh = queueRefresh;
  function refresh() {
    if (!open || !M()) return;
    const d = doc(), canvas = q('#nst-canvas'), names = q('#nst-names');
    q('#nst-length').value = d.duration;
    q('#nst-seq').textContent = d.name || 'Composition';
    if (autoFit) pps = TV.fitSequence(d.duration, visibleW(), limits()).pps;      /* until you zoom yourself, the whole sequence fits the width */
    const width = Math.max(visibleW(), x(d.duration) + 60);
    canvas.style.width = width + 'px';
    canvas.replaceChildren(); names.replaceChildren();
    names.append(el('div', 'nst-label-head', 'Tracks'));
    const ruler = el('div', 'nst-ruler'); ruler.dataset.scrub = '1';
    const step = niceStep();
    for (let s = 0; s <= d.duration + 1e-6; s += step) { const tk = el('span', 'nst-tick', (Math.round(s * 100) / 100) + 's'); tk.style.left = x(s) + 'px'; ruler.append(tk); }
    const endMark = el('div', 'nst-end'); endMark.style.left = x(d.duration) + 'px';
    canvas.append(ruler);
    const sel = new Set(M().selection);
    if (!d.layers.length) { names.append(el('div', 'nst-empty', 'Add a layer or import a video.')); }
    for (const l of d.layers) {
      const label = el('button', 'nst-track-name', l.name); label.type = 'button'; label.title = l.name;
      label.classList.toggle('selected', sel.has(l.id));
      label.onclick = () => M().select([l.id]);
      names.append(label);
      const lane = el('div', 'nst-lane'); lane.dataset.scrub = '1';
      const c = clipOf(l);
      const clip = el('div', 'nst-clip nst-' + l.type); clip.dataset.id = l.id; clip.tabIndex = 0; clip.setAttribute('role', 'button');
      clip.classList.toggle('selected', sel.has(l.id)); clip.classList.toggle('off', !l.visible);
      clip.style.left = x(c.start) + 'px'; clip.style.width = Math.max(6, x(c.dur)) + 'px';
      const miss = l.type === 'video' && missing.has(l.videoId);
      clip.classList.toggle('missing', miss);
      clip.append(el('i', 'nst-h nst-hl'), el('span', 'nst-clipname', (miss ? '⚠ ' : '') + l.name + ' · ' + (Math.round(c.dur * 10) / 10) + 's'), el('i', 'nst-h nst-hr'));
      clip.setAttribute('aria-label', `${l.name}, starts ${fmt(c.start)}, lasts ${Math.round(c.dur * 10) / 10} seconds`);
      if (l.type === 'text') for (const key of l.opacityKeys || []) {
        const t = absTime(l,key);
        if (!onClip(l,t)) continue;
        const mark = el('i','nst-key-dot'); mark.style.left = x(t-c.start)+'px'; mark.setAttribute('aria-hidden','true'); clip.append(mark);
      }
      lane.append(clip); canvas.append(lane);
      if (l.type === 'video') ensureMedia(l);
    }
    canvas.append(endMark, el('div', 'nst-playhead'));
    const missingCount = d.layers.filter(l => l.type === 'video' && missing.has(l.videoId)).length;
    status(missingCount ? `${missingCount} video source${missingCount > 1 ? 's' : ''} missing. Import again or reconnect the camera` : `${d.layers.length} layers · ${fps()} fps · ${d.duration}s`);
    paintHead();
  }

  /* ---- clip dragging: move, trim, snap ---- */
  function snapTo(v, skipId) {
    const points = [0, time(), doc().duration];
    for (const l of doc().layers) { if (l.id === skipId) continue; const c = clipOf(l); points.push(c.start, c.start + c.dur); }
    const tol = 8 / pps;
    let best = v, bd = tol;
    for (const p of points) { const dd = Math.abs(p - v); if (dd < bd) { best = p; bd = dd; } }
    if (drag && drag.mode !== 'scrub') { const hit = best !== v ? best : null; if (hit !== null && hit !== drag.snapAt) navigator.vibrate?.(5); drag.snapAt = hit; }
    return best;
  }
  const canvasX = e => e.clientX - q('#nst-canvas').getBoundingClientRect().left;
  q('#nst-canvas').addEventListener('pointerdown', e => {
    const clipEl = e.target.closest('.nst-clip');
    if (!clipEl) {
      if (e.target.closest('[data-scrub]') && e.button === 0) { drag = { mode: 'scrub' }; try { q('#nst-canvas').setPointerCapture(e.pointerId); } catch {} if (playing) pause(); seek(canvasX(e) / pps); }
      return;
    }
    if (e.button !== 0) return;
    const l = doc().layers.find(a => a.id === clipEl.dataset.id);
    if (!l || l.locked) return;
    /* on touch the first tap only selects, so panning across clips never moves or trims them; edit a selected clip */
    if (e.pointerType === 'touch' && !M().selection.includes(l.id)) { M().select([l.id]); return; }
    if (!M().selection.includes(l.id)) M().select([l.id]);
    const c = clipOf(l);
    const mode = e.target.classList.contains('nst-hl') ? 'l' : e.target.classList.contains('nst-hr') ? 'r' : 'move';
    drag = { mode, l, before: M().capture(), sl: q('#nst-scroll').scrollLeft, sx: e.clientX, start: c.start, dur: c.dur, keyOffset:l.opacityKeyOffset || 0, trim: l.trim || 0, clipEl, moved: false };
    try { q('#nst-canvas').setPointerCapture(e.pointerId); } catch {}
    navigator.vibrate?.(8);
    e.preventDefault();
  });
  q('#nst-canvas').addEventListener('pointermove', e => {
    if (!drag) return;
    drag.cx = e.clientX;
    if (drag.mode === 'scrub') { drag.scrubX = e.clientX; if (!drag.raf) drag.raf = requestAnimationFrame(frameDrag); return; }
    if (Math.abs(e.clientX - drag.sx) > 2) drag.moved = true;
    if (!drag.moved) return;
    if (!drag.raf) drag.raf = requestAnimationFrame(frameDrag);
  });
  /* one update per frame: scrub, move, trim, and edge auto-scroll while a finger holds a clip near the side */
  function frameDrag() {
    const dr = drag; if (!dr) return; dr.raf = 0;
    const sc = q('#nst-scroll'), r = sc.getBoundingClientRect();
    if (dr.mode === 'scrub') {
      const edge = 28, left = dr.scrubX - r.left, right = r.right - dr.scrubX;
      if (left < edge && sc.scrollLeft > 0) sc.scrollLeft -= Math.ceil((edge - left) / 2); else if (right < edge) sc.scrollLeft += Math.ceil((edge - right) / 2);
      seek((dr.scrubX - q('#nst-canvas').getBoundingClientRect().left) / pps);
      if (left < edge || right < edge) dr.raf = requestAnimationFrame(frameDrag);
      return;
    }
    const e = { clientX: dr.cx };
    if (dr.moved) {
      const edge = 36, left = e.clientX - r.left, right = r.right - e.clientX;
      if (left < edge && sc.scrollLeft > 0) { sc.scrollLeft -= Math.ceil((edge - left) / 2); dr.raf = requestAnimationFrame(frameDrag); }
      else if (right < edge) { sc.scrollLeft += Math.ceil((edge - right) / 2); dr.raf = requestAnimationFrame(frameDrag); }
    }
    const dt = (e.clientX - dr.sx + sc.scrollLeft - dr.sl) / pps, { l } = dr;
    const drag = dr;
    const video = l.type === 'video', srcDur = l.srcDur ?? 1e9;
    let start = drag.start, dur = drag.dur, trim = drag.trim;
    if (drag.mode === 'move') start = Math.max(0, snapTo(drag.start + dt, l.id));
    else if (drag.mode === 'l') {
      let ns = snapTo(drag.start + dt, l.id);
      ns = clamp(ns, video ? drag.start - drag.trim : 0, drag.start + drag.dur - MIN);
      const delta = ns - drag.start; start = ns; dur = drag.dur - delta; trim = drag.trim + delta;
    } else {
      let ne = snapTo(drag.start + drag.dur + dt, l.id);
      ne = Math.max(drag.start + MIN, video ? Math.min(ne, drag.start + (srcDur - drag.trim)) : ne);
      dur = ne - drag.start;
    }
    l.start = Math.round(start * 1000) / 1000; l.dur = Math.round(dur * 1000) / 1000;
    if (l.opacityKeys?.length && drag.mode === 'l') l.opacityKeyOffset = StudioDocument.keyTick(drag.keyOffset+l.start-drag.start);
    if (video) l.trim = Math.round(Math.max(0, trim) * 1000) / 1000;
    drag.clipEl.style.left = x(l.start) + 'px'; drag.clipEl.style.width = Math.max(6, x(l.dur)) + 'px';
    drag.clipEl.querySelector('.nst-clipname').textContent = l.name + ' · ' + (Math.round(l.dur * 10) / 10) + 's';
    syncVideos(time(), false); M().schedule();
  }
  const endDrag = () => {
    if (!drag) return;
    const d = drag; drag = null; cancelAnimationFrame(d.raf);
    if (d.mode === 'scrub') return;
    if (d.moved) {
      const end = (d.l.start ?? 0) + (d.l.dur ?? 0);
      if (end > doc().duration) doc().duration = Math.ceil(end);
      M().finish(d.before);
    }
    queueRefresh();
  };
  q('#nst-canvas').addEventListener('pointerup', endDrag);
  q('#nst-canvas').addEventListener('pointercancel', endDrag);
  q('#nst-canvas').addEventListener('keydown', e => {
    const c = e.target.closest?.('.nst-clip'); if (!c) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); M().select([c.dataset.id]); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); e.stopPropagation();
      const l = doc().layers.find(a => a.id === c.dataset.id); if (!l || l.locked) return;
      const dt = (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 1 / fps());
      M().change(() => { const k = clipOf(l); l.start = Math.max(0, Math.round((k.start + dt) * 1000) / 1000); l.dur = k.dur; });
    }
  });

  /* ---- pinch, trackpad pinch and ctrl-wheel zoom, anchored under the fingers ---- */
  const touches = new Map(); let pinch = null;
  const sc = () => q('#nst-scroll');
  sc().addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    touches.set(e.pointerId, { x: e.clientX });
    if (touches.size === 2) {
      /* a second finger cancels any clip drag that was just starting, so zooming never trims */
      if (drag && drag.mode !== 'scrub') { const d = drag; drag = null; if (d.moved) M().finish(d.before), M().schedule(); }
      const [a, b] = [...touches.values()], r = sc().getBoundingClientRect();
      pinch = { dist: Math.abs(a.x - b.x), base: here(), mid: (a.x + b.x) / 2 - r.left };
    }
  }, true);
  sc().addEventListener('pointermove', e => {
    if (!touches.has(e.pointerId)) return;
    touches.get(e.pointerId).x = e.clientX;
    if (pinch && touches.size === 2) {
      const [a, b] = [...touches.values()], dist = Math.abs(a.x - b.x);
      if (pinch.dist < 8) return;
      autoFit = false; applyView(TV.pinch(null, pinch.dist, dist, pinch.mid, limits(), pinch.base));
      e.preventDefault();
    }
  }, true);
  for (const t of ['pointerup', 'pointercancel']) sc().addEventListener(t, e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; }, true);
  sc().addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey)) return;               /* plain wheel and shift-wheel keep scrolling sideways */
    e.preventDefault(); const r = sc().getBoundingClientRect();
    zoomBy(Math.exp(-e.deltaY * .01), e.clientX - r.left);
  }, { passive: false });

  /* ---- commands ---- */
  function split() {
    const d = doc(), t = time();
    const sel = d.layers.filter(l => M().selection.includes(l.id));
    const pick = [...sel, ...d.layers.filter(l => l.type === 'video'), ...d.layers].find(l => { const c = clipOf(l); return !l.locked && t > c.start + 0.05 && t < c.start + c.dur - 0.05; });
    if (!pick) { M().notice('Move the playhead inside a clip to split it.'); return; }
    M().change(() => {
      const c = clipOf(pick), i = d.layers.indexOf(pick);
      const b = JSON.parse(JSON.stringify(pick)); b.id = StudioDocument.id(); b.name = (pick.name + ' B').slice(0, 120);
      pick.start = c.start; pick.dur = Math.round((t - c.start) * 1000) / 1000;
      b.start = Math.round(t * 1000) / 1000; b.dur = Math.round((c.start + c.dur - t) * 1000) / 1000;
      if (b.opacityKeys?.length) b.opacityKeyOffset = StudioDocument.keyTick((pick.opacityKeyOffset || 0)+b.start-c.start);
      if (pick.type === 'video') b.trim = Math.round(((pick.trim || 0) + (t - c.start)) * 1000) / 1000;
      d.layers.splice(i, 0, b);
    });
  }
  async function importVideos(files) {
    const made = [];
    for (const file of files) {
      try {
        const id = StudioDocument.id();
        M().R.media.register(id, file);
        await mediaPut(id, file);
        const probe = document.createElement('video'); probe.preload = 'metadata'; probe.muted = true;
        probe.src = URL.createObjectURL(file);
        await new Promise((res, rej) => { probe.onloadedmetadata = res; probe.onerror = () => rej(new Error('bad')); setTimeout(() => rej(new Error('slow')), 15000); });
        if (!Number.isFinite(probe.duration)) { /* recorder-made files report no length until you seek to the end */
          await new Promise(res => { probe.ontimeupdate = () => { probe.ontimeupdate = null; res(); }; probe.currentTime = 1e9; setTimeout(res, 4000); });
        }
        const [dw, dh] = M().dims(), vw = probe.videoWidth || 1280, vh = probe.videoHeight || 720, k = Math.min(dw / vw, dh / vh);
        const dur = Math.min(Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 5, 600);
        URL.revokeObjectURL(probe.src);
        made.push(StudioDocument.layer('video', { name: file.name.replace(/\.[^.]+$/, '').slice(0, 120), videoId: id, width: Math.round(vw * k), height: Math.round(vh * k), srcDur: dur, trim: 0, start: 0, dur, volume: 1, muted: false }));
      } catch { M().notice(`Could not read ${file.name}. Use an MP4 or WebM that this browser can play.`); }
    }
    if (!made.length) return;
    M().add(made, () => { const need = Math.ceil(Math.max(...made.map(l => l.dur))); if (need > doc().duration) doc().duration = need; });
    setOpen(true);
    seek(0);
    M().notice(`Imported ${made.length} video${made.length > 1 ? 's' : ''}. Timeline opened.`);
  }

  /* ---- export: record the canvas (and clip sound) while the timeline plays once ---- */
  async function exportVideo() {
    if (exporting) return;
    if (!window.MediaRecorder) { M().notice('This browser cannot record video. Try Chrome, Edge or Safari 15+.'); return; }
    const type = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t));
    if (!type) { M().notice('No supported video format in this browser.'); return; }
    pause(); exporting = true;
    const btn = q('[data-nst=export]'), d = doc(); btn.disabled = true;
    for (const l of d.layers) if (l.type === 'video') { const v = M().R.media.video(l); if (v) tap(v); }
    M().holdScale?.(1); M().setTime(M().doc.time, true);
    const stream = M().canvas.captureStream(fps());
    adest?.stream.getAudioTracks().forEach(tr => stream.addTrack(tr));
    const chunks = [], rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8e6 });
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const finished = new Promise(res => { rec.onstop = res; });
    seek(0);
    await new Promise(r => setTimeout(r, 450));
    status('RECORDING · KEEP THIS TAB OPEN AND VISIBLE');
    rec.start(250);
    onEnd = () => { onEnd = null; setTimeout(() => rec.state !== 'inactive' && rec.stop(), 250); };
    play();
    await finished;
    exporting = false; btn.disabled = false; M().holdScale?.(0);
    const blob = new Blob(chunks, { type: type.split(';')[0] });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (d.name || 'n0ise-motion').replace(/[^\w-]+/g, '-') + (type.startsWith('video/mp4') ? '.mp4' : '.webm');
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    seek(0); queueRefresh();
    M().notice(`Exported ${Math.round(blob.size / 1024)} KB`);
  }

  /* ---- context menu: right-click, the menu key, or hold on touch (clip menu on a clip, transport menu on empty track) ---- */
  function runClip(id, l) {
    const t = time(), c = clipOf(l);
    if (id === 'split') { M().select([l.id]); split(); return; }
    if (id === 'delete') { M().select([l.id]); M().remove(); return; }
    M().change(() => {
      if (id === 'trimIn') { const r = TV.trimIn(c, t, l.trim || 0); if (r) { if (l.opacityKeys?.length) l.opacityKeyOffset = StudioDocument.keyTick((l.opacityKeyOffset || 0)+r.start-c.start); l.start = r.start; l.dur = r.dur; if (l.type === 'video') l.trim = r.trim; } }
      else if (id === 'trimOut') { const r = TV.trimOut(c, t); if (r) { l.start = r.start; l.dur = r.dur; } }
      else if (id === 'toPlayhead') { l.start = Math.round(t * 1000) / 1000; l.dur = c.dur; }
      else if (id === 'visible') l.visible = !l.visible;
      else if (id === 'lock') l.locked = !l.locked;
      else if (id === 'duplicate') {
        const b = JSON.parse(JSON.stringify(l)); b.id = StudioDocument.id(); b.name = (l.name + ' copy').slice(0, 120);
        b.start = Math.round((c.start + c.dur) * 1000) / 1000; b.dur = c.dur; b.locked = false;
        const d = doc(); d.layers.splice(d.layers.indexOf(l), 0, b);
        const need = Math.ceil(b.start + b.dur); if (need > d.duration) d.duration = Math.min(600, need);
      }
    });
  }
  function timelineMenu(x, y, clipEl) {
    const l = clipEl && doc().layers.find(a => a.id === clipEl.dataset.id);
    let model, run;
    if (l) {
      if (!M().selection.includes(l.id)) M().select([l.id]);
      model = TV.clipMenu({ clip: clipOf(l), time: time(), locked: !!l.locked, visible: l.visible !== false, duration: doc().duration });
      run = id => runClip(id, l);
    } else {
      model = TV.trackMenu({ playing, hasSelection: M().selection.length > 0 });
      run = id => { if (id === 'play') playing ? pause() : play(); else if (id === 'fit') fitSequence(); else if (id === 'fitSelection') fitSelection(); else if (id === 'import') document.getElementById('imageFile')?.click(); };
    }
    M().menu(x, y, model.map(m => [m.label, () => { if (m.enabled) run(m.id); else M().notice(m.reason || 'Not available right now.'); }]));
  }
  q('#nst-canvas').addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); clearTimeout(hold); drag = null; timelineMenu(e.clientX, e.clientY, e.target.closest('.nst-clip')); });
  let hold = 0;
  q('#nst-canvas').addEventListener('pointerdown', e => {
    clearTimeout(hold);
    if (e.pointerType !== 'touch' || e.target.closest('[data-scrub]')) return;
    const x = e.clientX, y = e.clientY, clipEl = e.target.closest('.nst-clip');
    hold = setTimeout(() => { if (drag && drag.moved) return; drag = null; navigator.vibrate?.(12); timelineMenu(x, y, clipEl); }, 480);
    const cancel = ev => { if (ev && ev.type === 'pointermove' && Math.hypot(ev.clientX - x, ev.clientY - y) < 10) return; clearTimeout(hold); window.removeEventListener('pointermove', cancel); window.removeEventListener('pointerup', cancel); window.removeEventListener('pointercancel', cancel); };
    window.addEventListener('pointermove', cancel); window.addEventListener('pointerup', cancel); window.addEventListener('pointercancel', cancel);
  });

  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-nst]'); if (!b) return;
    const k = b.dataset.nst;
    if (k === 'animate') showAnimate();
    else if (k === 'play') playing ? pause() : play();
    else if (k === 'back') { if (playing) pause(); seek(0); }
    else if (k === 'close') setOpen(false);
    else if (k === 'split') split();
    else if (k === 'delete') M().remove();
    else if (k === 'loop') { loop = !loop; b.setAttribute('aria-pressed', loop); b.classList.toggle('nst-on', loop); }
    else if (k === 'zoomin') zoomBy(1.5);
    else if (k === 'zoomout') zoomBy(1 / 1.5);
    else if (k === 'fit') fitSequence();
    else if (k === 'fitsel') fitSelection();
    else if (k === 'export') exportVideo();
  });
  q('#nst-length').onchange = e => { const v = clamp(Math.round(+e.target.value) || 8, 1, 600); M().change(() => { doc().duration = v; }); };
  new ResizeObserver(() => { if (autoFit && open && M()) { const v = TV.fitSequence(doc().duration, visibleW(), limits()); if (Math.abs(v.pps - pps) > .01) { pps = v.pps; } } queueRefresh(); }).observe(panel);

  document.addEventListener('keydown', e => {
    if (!open || motionDialog.open || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); playing ? pause() : play(); }
    else if (e.key === 'Home') { e.preventDefault(); seek(0); }
    else if ((e.key === 's' || e.key === 'S') && !e.target.closest('#graph')) { e.preventDefault(); split(); }
    else if (e.key === 'ArrowLeft' && !e.target.closest('.nst-clip,#graph')) { e.preventDefault(); seek(time() - (e.shiftKey ? 1 : 1 / fps())); }
    else if (e.key === 'ArrowRight' && !e.target.closest('.nst-clip,#graph')) { e.preventDefault(); seek(time() + (e.shiftKey ? 1 : 1 / fps())); }
  }, true);
  document.addEventListener('keydown', e => { if (e.shiftKey && (e.key === 'T') && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); setOpen(!open); } });

  /* Live camera: asks for the camera, then adds a video layer fed by the stream (or reconnects the layers that already use one).
     The stream is never stored; after a reload, Add › Live camera reconnects it. */
  let facing = 'user';
  async function addCamera(opts = {}) {
    if (!navigator.mediaDevices?.getUserMedia) { M().notice('This browser cannot open a camera here. Use a recent Safari, Chrome or Firefox over https.'); return; }
    if (opts.flip) facing = facing === 'user' ? 'environment' : 'user';
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); }
    catch (e) { M().notice(e?.name === 'NotAllowedError' ? 'Camera access was blocked. Allow the camera for this site in your browser settings, then try again.' : 'No camera could be opened. Check that one is connected and not in use by another app.'); return; }
    const existing = doc().layers.filter(l => l.type === 'video' && M().R.media.live(l.videoId));
    if (existing.length) {
      for (const l of existing) { M().R.media.registerStream(l.videoId, stream); missing.delete(l.videoId); }
      M().schedule(); queueRefresh(); M().notice(opts.flip ? 'Switched camera.' : 'Camera reconnected.'); return;
    }
    const id = 'live:' + StudioDocument.id();
    M().R.media.registerStream(id, stream);
    const s = stream.getVideoTracks()[0]?.getSettings?.() || {};
    const [dw, dh] = M().dims(), vw = s.width || 1280, vh = s.height || 720, k = Math.max(dw / vw, dh / vh);
    const layer = StudioDocument.layer('video', { name: 'Live camera', videoId: id, width: Math.round(vw * k), height: Math.round(vh * k), srcDur: 6000, trim: 0, volume: 0, muted: true });
    M().add([layer]);
    M().notice('Live camera added. Add effects to it like any layer.');
  }
  window.n0iseMotionUI = { importVideos, addCamera, toggle: () => setOpen(!open), seek, get open() { return open; } };
})();
