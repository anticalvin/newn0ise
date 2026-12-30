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

  /* Video bytes are cached locally for reloads and packaged once per source
     when a portable project is saved. Legacy layout-only files can reconnect
     the original source without adding clips or changing edits. */
  const idb = () => new Promise((res, rej) => { const q = indexedDB.open('n0ise-media', 1); q.onupgradeneeded = () => q.result.createObjectStore('b'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  const mediaPut = async (id, blob) => { let db; try { db = await idb(); await new Promise((res, rej) => { const tx = db.transaction('b', 'readwrite'); tx.objectStore('b').put(blob, id); tx.oncomplete = res; tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); return true; } catch { return false; } finally { db?.close(); } };
  const mediaGet = async id => { let db; try { db = await idb(); return await new Promise(res => { const r = db.transaction('b').objectStore('b').get(id); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); }); } catch { return null; } finally { db?.close(); } };
  const missing = new Set(), loading = new Set();
  const allLayers = d => [...d.layers,...(d.artboards || []).filter(a => a.id !== d.activeArtboard).flatMap(a => a.layers || [])];
  const getBlob = async id => M().R.media.blob(id) || await mediaGet(id);
  const sourceHash = async file => {
    if (!globalThis.crypto?.subtle || file.size>64*1048576) return null;
    try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))].map(n=>n.toString(16).padStart(2,'0')).join(''); } catch { return null; }
  };
  // Never overwrite a cached source from a different project on package open.
  // A package import receives new internal media IDs (not new layer IDs).
  function installBlobs(d,blobs) {
    for (const [oldId,blob] of blobs) {
      const id = StudioDocument.id();
      for (const l of allLayers(d)) if (l.type === 'video' && l.videoId === oldId) l.videoId = id;
      if (d.sound?.id === oldId) d.sound.id = id;
      M().R.media.register(id,blob); // The archive itself already stores the bytes.
    }
  }
  function ensureMedia(l) {
    if (M().R.media.has(l.videoId)) { missing.delete(l.videoId); return; }
    if (M().R.media.live(l.videoId)) { missing.add(l.videoId); return; }
    if (missing.has(l.videoId) || loading.has(l.videoId)) return;
    loading.add(l.videoId);
    mediaGet(l.videoId).then(blob => {
      loading.delete(l.videoId);
      if (!allLayers(doc()).some(x=>x.type==='video'&&x.videoId===l.videoId))return;
      if (M().R.media.has(l.videoId)) missing.delete(l.videoId);
      else if (blob) { M().R.media.register(l.videoId, blob); missing.delete(l.videoId); M().schedule(); }
      else if (!missing.has(l.videoId)) {
        missing.add(l.videoId);
        if (allLayers(doc()).some(x => x.type === 'video' && x.videoId === l.videoId)) M().notice('Video source missing: '+l.name+'. Use Timeline → Reconnect media.');
      }
      updateMediaButton(); queueRefresh();
    });
  }
  function restoreMedia() {
    if (!M()) return;
    for (const l of allLayers(doc())) if(l.type === 'video') ensureMedia(l);
    updateMediaButton();
  }
  /* ---- panel ---- */
  const toggle = el('button', 'nst-toggle', '◷ Timeline');
  toggle.type = 'button'; toggle.title = 'Show or hide the timeline (Shift T)';
  toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-controls','nst-timeline');
  $('viewtabs')?.after(toggle);
  const panel = el('section', 'nst-timeline');
  panel.id = 'nst-timeline'; panel.hidden = true; panel.setAttribute('aria-label', 'Studio timeline');
  panel.innerHTML = `
    <div class="nst-top">
      <div class="nst-left"><span class="nst-kicker">TIMELINE</span><span class="nst-sequence" id="nst-seq"></span></div>
      <div class="nst-actions">
        <button data-nst="back" title="Back to start (Home)" aria-label="Back to start">|◀</button>
        <button data-nst="play" title="Play or pause (Space)" aria-label="Play">▶</button>
        <button class="nst-capture" data-nst="record-source" title="Record playback or a live feed directly into a new video clip">● Record source</button>
        <span class="nst-time" id="nst-clock">00:00:00:00</span>
        <span class="nst-sep"></span>
        <button data-nst="animate" title="Edit a title's opacity keys">Title keys…</button>
        <button data-nst="reconnect" hidden>Reconnect media</button>
        <button data-nst="split" title="Split at playhead (S)" aria-label="Split at playhead">✂</button>
        <button data-nst="delete" title="Delete selected clip" aria-label="Delete selected clip">⌫</button>
        <button data-nst="loop" title="Loop playback" aria-label="Loop" aria-pressed="false">↻</button>
        <span class="nst-sep"></span>
        <button data-nst="zoomout" title="Zoom out" aria-label="Zoom out">−</button>
        <button data-nst="zoomin" title="Zoom in" aria-label="Zoom in">+</button>
        <button data-nst="fit" title="Fit the whole sequence" aria-label="Fit sequence">Fit</button>
        <button data-nst="fitsel" title="Zoom to the selected clip" aria-label="Fit selection">Sel</button>
        <label class="nst-duration">LENGTH <input id="nst-length" type="number" min="1" max="600" step="1" value="8" aria-label="Timeline length in seconds">s</label>
        <button class="nst-export" data-nst="export" title="Export frames or record live when needed">Export video</button>
        <button data-nst="live-export" title="Record real-time playback; frame count may vary">Record live</button>
        <button data-nst="silent-export" hidden title="Render file-backed clips frame by frame without sound">Render silent</button>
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
    if (!v && exporting) cancelExport?.('Recording canceled.');
    else if (!v && sourceDialog.open) sourceDialog.close();
    open = v; panel.hidden = !v;
    stage.classList.toggle('nst-open', v);
    toggle.classList.toggle('nst-active', v); toggle.setAttribute('aria-expanded', v);
    if (v) refresh(); else pause();
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }
  toggle.onclick = () => setOpen(!open);

  const unavailable = () => allLayers(doc()).filter(l => l.type === 'video' && !M().R.media.has(l.videoId) && missing.has(l.videoId));
  function updateMediaButton() {
    const btn=q('[data-nst=reconnect]');
    btn.hidden = !M() || !unavailable().some(l => !M().R.media.live(l.videoId));
  }
  const reconnect = el('dialog','nst-animate');
  reconnect.setAttribute('aria-label','Reconnect media');
  reconnect.innerHTML='<div class="nst-dialog-head"><h2>Reconnect media</h2><button type="button" data-close aria-label="Close reconnect media">×</button></div><p>Choose the original file for a missing source. Every clip using that source keeps its timing, edits and layer ID.</p><div data-sources></div><p role="status"></p>';
  document.body.append(reconnect);
  reconnect.querySelector('[data-close]').onclick=()=>reconnect.close();
  const picker=el('input');picker.type='file';picker.accept='video/*,.mp4,.webm,.mov';picker.hidden=true;document.body.append(picker);
  let reconnectTarget=null;
  function showReconnect() {
    restoreMedia();
    const sourceRows=reconnect.querySelector('[data-sources]');sourceRows.replaceChildren();
    reconnect.querySelector('[role=status]').textContent='';
    const groups=new Map();
    for(const l of unavailable()) {
      if(M().R.media.live(l.videoId))continue;
      if(!groups.has(l.videoId))groups.set(l.videoId,[]);
      groups.get(l.videoId).push(l);
    }
    for(const [id,layers] of groups) {
      const row=el('div'), name=layers[0].videoName || layers[0].name;
      row.append(el('p','',name+' · '+layers.length+' clip'+(layers.length===1?'':'s')));
      const button=el('button','','Choose original video'); button.type='button';
      button.setAttribute('aria-label','Choose original video for '+name);
      button.onclick=()=>{reconnectTarget={id,doc:doc()};picker.click();};
      row.append(button);sourceRows.append(row);
    }
    if(!groups.size)sourceRows.append(el('p','','No missing file-backed video sources. Live cameras can be reconnected through Add → Live camera.'));
    if(!reconnect.open)reconnect.showModal();
  }
  picker.onchange=async()=>{
    const file=picker.files[0],target=reconnectTarget;picker.value='';
    if(!file||!target)return;
    const feedback=reconnect.querySelector('[role=status]');
    try {
      const layers=allLayers(target.doc).filter(l=>l.type==='video'&&l.videoId===target.id);
      if(target.doc!==doc()||!layers.length||M().R.media.has(target.id))throw Error('The project or media source changed. Choose the missing source again.');
      if(layers.some(l=>l.videoBytes&&l.videoBytes!==file.size))throw Error('This file size differs from the original. Choose the original video.');
      const hashes=new Set(layers.map(l=>l.videoHash).filter(Boolean));
      if(hashes.size>1)throw Error('Conflicting fingerprints for this source. Recover a known good project copy.');
      if(hashes.size && !hashes.has(await sourceHash(file)))throw Error('This file is not the original video. Choose the original source.');
      const info=await probeVideo(file,true);
      if(layers.some(l=>Number.isFinite(info.duration)&&info.duration+.1<Math.min(l.srcDur,l.trim+(l.dur || 0))))throw Error('This video is shorter than the original source. Choose the original video.');
      if(target.doc!==doc()||M().R.media.has(target.id))throw Error('The project or media source changed. Choose the missing source again.');
      M().R.media.register(target.id,file);missing.delete(target.id);M().schedule();queueRefresh();updateMediaButton();
      const cached=await mediaPut(target.id,file);
      if(target.doc!==doc())return;
      showReconnect();feedback.textContent='Reconnected '+layers.length+' clip'+(layers.length===1?'':'s')+(cached?'. Save a portable project to keep the source.':'. Browser storage is full; save a portable project now.');
    }catch(e){feedback.textContent=e.message || 'Could not reconnect this video.';}
  };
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
  let actx = null, adest = null, tapped = new WeakSet();
  function tap(v) { /* route the clip's sound through one audio graph so Export can record it */
    try {
      if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); adest = actx.createMediaStreamDestination(); }
      if (actx.state === 'suspended') actx.resume();
      if (!tapped.has(v)) { const n = actx.createMediaElementSource(v); n.connect(actx.destination); n.connect(adest); tapped.add(v); }
    } catch {}
  }
  /* ---- soundtrack ---- */
  let Sound = null; const soundReady = import('./sound.mjs').then(m => Sound = m).catch(() => null);
  async function loadSound() {
    const s = doc()?.sound; if (!s) return null; const m = await soundReady; if (!m) return null;
    const blob = await getBlob(s.id); if (!blob) return null;
    try { return await m.decode(s.id,blob); } catch { return null; }
  }
  async function setSound(file) {
    const m = await soundReady; if (!m) { M().notice('Sound tools could not load. Check your connection and try again.'); return null; }
    if (file.size > 64*1048576) { M().notice('Choose a sound file under 64 MB.'); return null; }
    const id = StudioDocument.id(); let buffer;
    try { buffer = await m.decode(id,file); } catch { M().notice('That file could not be read as sound. Use MP3, M4A, WAV or OGG.'); return null; }
    M().R.media.register(id,file); const kept = await mediaPut(id,file), beat = m.findBeat(m.mono(buffer),buffer.sampleRate);
    M().change(() => { const d = doc(); d.sound = {id,name:file.name.replace(/\.[^.]+$/,'').slice(0,120),length:Math.round(buffer.duration*1000)/1000,trim:0,volume:1}; if (beat) { d.bpm = beat.bpm; if (beat.first) d.beat0 = beat.first; else delete d.beat0; } });
    M().notice((beat ? 'Soundtrack added at '+beat.bpm+' BPM.' : 'Soundtrack added. No steady beat found; set the tempo by tapping.')+(kept ? '' : ' Browser storage is full, so save your project now.'));
    return {buffer,beat};
  }
  function syncVideos(t, play) {
    Sound?.follow(doc(),t,play);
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
      if (loop && !exporting) { t0 = now; t = 0; } else {
        // A trimmed clip is no longer active exactly at its end. Never encode the empty
        // frame after the sequence, nor a fixed quarter-second blank tail.
        M().setTime(exporting ? Math.max(0,d-1/fps()) : d,exporting);
        pause(); paintHead(); onEnd?.(); return;
      }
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
    Sound?.unlock(); loadSound();
    playing = true; window.dispatchEvent(new CustomEvent('n0ise-motion',{detail:{playing:true}}));
    t0 = performance.now() - time() * 1000;
    q('[data-nst=play]').textContent = '❚❚'; q('[data-nst=play]').setAttribute('aria-label', 'Pause');
    raf = requestAnimationFrame(tick);
  }
  function pause(sync=true) {
    playing = false; cancelAnimationFrame(raf); window.dispatchEvent(new CustomEvent('n0ise-motion',{detail:{playing:false}}));
    const b = q('[data-nst=play]'); b.textContent = '▶'; b.setAttribute('aria-label', 'Play');
    if (sync && doc()) syncVideos(time(), false);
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
    if (exporting && recording.open && !frameExport) { recordingProgress.value = t; const stamp = Math.floor(t*10)/10+'s / '+doc().duration+'s'; if (recordingTime.textContent !== stamp) recordingTime.textContent = stamp; }
    const head = q('.nst-playhead'); if (head) head.style.transform = `translateX(${x(t)}px)`;
    const sc = q('#nst-scroll');
    if (playing) { const next = TV.followPlayhead({ pps, scrollLeft: sc.scrollLeft }, t, sc.clientWidth, 40); if (next !== sc.scrollLeft) sc.scrollLeft = next; }
  }
  function queueRefresh() { if (!open || drag || pending) return; pending = requestAnimationFrame(() => { pending = 0; refresh(); }); }
  window.n0iseMotionRefresh = () => { restoreMedia(); queueRefresh(); };
  function refresh() {
    q('[data-nst=silent-export]').hidden = !doc()?.layers.some(l => l.type === 'video' && !M().R.media.live(l.videoId));
    if (!open || !M()) return;
    const d = doc(), canvas = q('#nst-canvas'), names = q('#nst-names');
    const length = q('#nst-length'); if (document.activeElement !== length) length.value = d.duration;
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
      if (l.anim) {
        const mark = (cls,a,b) => { const m = el('i',cls); m.style.left = x(a)+'px'; if (b !== undefined) m.style.width = x(b)+'px'; m.setAttribute('aria-hidden','true'); clip.append(m); };
        if (l.anim.in) mark('nst-ramp',l.anim.in.delay || 0,l.anim.in.d);
        if (l.anim.out) mark('nst-ramp out',Math.max(0,c.dur-(l.anim.out.delay || 0)-l.anim.out.d),l.anim.out.d);
        for (const t of StudioAnim.keyTimes(l)) if (t >= c.start-.001 && t <= c.start+c.dur+.001) mark('nst-key-dot',t-c.start);
      }
      lane.append(clip); canvas.append(lane);
      if (l.type === 'video') ensureMedia(l);
    }
    canvas.append(endMark, el('div', 'nst-playhead'));
    const missingCount = new Set(d.layers.filter(l => l.type === 'video' && missing.has(l.videoId)).map(l=>l.videoId)).size;
    updateMediaButton();
    status(missingCount ? `${missingCount} video source${missingCount > 1 ? 's' : ''} missing. Reconnect media or camera.` : `${d.layers.length} layers · ${fps()} fps · ${d.duration}s`);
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
    drag = { mode, l, before: M().capture(), sl: q('#nst-scroll').scrollLeft, sx: e.clientX, start: c.start, dur: c.dur, keyOffset:l.opacityKeyOffset || 0, animOffset:l.anim?.offset || 0, trim: l.trim || 0, clipEl, moved: false };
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
    if (l.anim?.tracks && drag.mode === 'l') l.anim.offset = StudioAnim.tick(drag.animOffset+l.start-drag.start);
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
      /* the first half keeps the entrance and the second the exit, so a cut never replays either */
      if (b.anim?.tracks) b.anim.offset = StudioAnim.tick((pick.anim.offset || 0)+b.start-c.start);
      if (pick.anim) { delete pick.anim.out; delete b.anim.in; StudioAnim.prune(pick); StudioAnim.prune(b); }
      if (pick.type === 'video') b.trim = Math.round(((pick.trim || 0) + (t - c.start)) * 1000) / 1000;
      d.layers.splice(i, 0, b);
    });
  }
  async function probeVideo(file,decode=false) {
    const probe = document.createElement('video'); probe.preload=decode?'auto':'metadata'; probe.muted=true;probe.playsInline=true;
    const url=URL.createObjectURL(file);let timer;
    try {
      await new Promise((res,rej)=>{
        if(decode)probe.onloadeddata=()=>probe.videoWidth&&probe.videoHeight?res():rej(Error('No decoded video frame.'));
        else probe.onloadedmetadata=res;
        probe.onerror=()=>rej(Error('Could not read this video. Choose a playable MP4 or WebM.'));
        timer=setTimeout(()=>rej(Error('Video did not become ready. Try again.')),15000);probe.src=url;
      });
      clearTimeout(timer);
      if (!decode && !Number.isFinite(probe.duration)) {
        await new Promise(res=>{probe.ontimeupdate=()=>res();timer=setTimeout(res,4000);probe.currentTime=1e9;});
      }
      return {width:probe.videoWidth||1280,height:probe.videoHeight||720,duration:probe.duration};
    } finally {clearTimeout(timer);probe.onloadeddata=probe.onloadedmetadata=probe.onerror=probe.ontimeupdate=null;probe.removeAttribute('src');probe.load();URL.revokeObjectURL(url);}
  }
  async function prepareBlobs(d,blobs) {
    for(const [id,blob] of blobs){
      const l=allLayers(d).find(x=>x.type==='video'&&x.videoId===id);
      try{await probeVideo(blob,true);}
      catch{throw Error('This browser could not decode '+(l?.videoName||l?.name||'a video source')+'. The current project is unchanged. Use a compatible browser or extract the layout and reconnect a playable source.');}
    }
  }
  async function importVideos(files) {
    const made = [], target=doc();let cacheFailed=false;
    for (const file of files) {
      try {
        const probe=await probeVideo(file);
        if(doc()!==target)return;
        const id=StudioDocument.id(),hash=await sourceHash(file);
        if(doc()!==target)return;
        M().R.media.register(id,file);
        if(!await mediaPut(id,file))cacheFailed=true;
        if(doc()!==target)return;
        const [dw,dh]=M().dims(),vw=probe.width,vh=probe.height,k=Math.min(dw/vw,dh/vh);
        const dur=Math.min(Number.isFinite(probe.duration)&&probe.duration>0?probe.duration:5,600);
        made.push(StudioDocument.layer('video',{name:file.name.replace(/\.[^.]+$/,'').slice(0,120),videoId:id,videoName:file.name.slice(0,255),videoBytes:file.size,...(hash?{videoHash:hash}:{}),width:Math.round(vw*k),height:Math.round(vh*k),srcDur:dur,trim:0,start:0,dur,volume:1,muted:false}));
      }catch{M().notice(`Could not read ${file.name}. Use an MP4 or WebM that this browser can play.`);}
    }
    if(!made.length)return;
    M().add(made,()=>{const need=Math.ceil(Math.max(...made.map(l=>l.dur)));if(need>doc().duration)doc().duration=need;});
    setOpen(true);seek(0);
    M().notice(cacheFailed?'Video imported, but browser storage is full. Save a portable project now.':`Imported ${made.length} video${made.length>1?'s':''}. Timeline opened.`);
  }

  /* ---- export: exact frames for supported timelines; live canvas + clip sound otherwise ---- */
  const recording = el('dialog','nst-animate');
  recording.setAttribute('aria-labelledby','nst-recording-title');
  recording.setAttribute('aria-describedby','nst-record-description');
  recording.innerHTML = '<h2 id="nst-recording-title">Recording your timeline</h2><progress aria-label="Elapsed recording time"></progress> <span class="nst-record-stamp"></span><p id="nst-record-description" class="nst-record-description"></p><button type="button">Cancel export</button>';
  document.body.append(recording);
  const recordingProgress = recording.querySelector('progress'), recordingTime = recording.querySelector('.nst-record-stamp');
  let cancelExport = null, frameExport = false;
  const restoreExportFocus = opener => (open && opener?.isConnected && !opener.disabled && !opener.hidden ? opener : toggle).focus();
  recording.querySelector('button').onclick = () => cancelExport?.('Recording canceled.');
  recording.addEventListener('cancel',e => { e.preventDefault(); cancelExport?.('Recording canceled.'); });
  async function exportVideo(silentVideo = false) {
    if (exporting) return;
    // Choose by document capability; never silently downgrade a failed render.
    const module = await import('./frame-video.mjs').catch(() => null);
    if (exporting) return;
    /* clip sound and the soundtrack can be mixed into an exact MP4 when this browser has the encoders */
    const m = await soundReady, loud = !silentVideo && !!m?.soundPlan(doc()).length, mixes = loud && await m.canMix() && module && await module.movieFormat({width:M().dims()[0],height:M().dims()[1],fps:fps()}) === 'MP4';
    if (exporting) return;
    const choice = module?.framePlan(doc(),M().dims(),{silentVideo:silentVideo || mixes});
    if (choice?.plan && (!loud || mixes)) return exportFrames(module,choice.plan,mixes);
    if (silentVideo) { M().notice(choice?.reason || 'Frame-by-frame export is unavailable.'); return; }
    return recordLive(choice?.reason || 'Frame-by-frame export is unavailable.');
  }
  function saveMovie(blob,d) {
    if (!blob.size) throw Error('The browser produced an empty file.');
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (d.name || 'n0ise-motion').replace(/[^\w-]+/g,'-') + (blob.type === 'video/mp4' ? '.mp4' : '.webm');
    document.body.append(a); a.click(); a.remove();setTimeout(() => URL.revokeObjectURL(a.href),4000);
  }
  async function sourcesReady(d,signal) {
    const check = () => { if (signal.aborted || doc() !== d) throw Error('Project changed or export canceled.'); };
    for (const l of d.layers.filter(l => l.type === 'video')) {
      check();
      if (M().R.media.has(l.videoId)) continue;
      if (!M().R.media.live(l.videoId)) {
        const blob = await (window.n0iseMotionUI.getBlob?.(l.videoId) || mediaGet(l.videoId));
        check();
        if (blob) { M().R.media.register(l.videoId,blob); continue; }
      }
      throw Error('Missing video source: '+l.name+'. Reconnect it before exporting.');
    }
  }
  async function exportFrames(module,plan,withSound = false) {
    pause(); exporting = frameExport = true;
    const btn = q('[data-nst=export]'), opener = document.activeElement, d = doc(), ac = new AbortController(), surface = document.createElement('canvas');
    let canceled = '', failure = '', movieSources = null;
    cancelExport = reason => { canceled = reason; ac.abort(); };
    const hidden = () => { if (document.hidden) cancelExport?.('Export canceled because the tab was hidden.'); };
    document.addEventListener('visibilitychange',hidden);
    try {
      btn.disabled = q('[data-nst=silent-export]').disabled = q('[data-nst=live-export]').disabled = true; recordingProgress.max = plan.frames; recordingProgress.value = 0;
      recording.querySelector('h2').textContent = 'Rendering exact frames';
      recordingProgress.setAttribute('aria-label','Frames rendered');
      recording.querySelector('.nst-record-description').textContent = (withSound ? '' : 'Silent ')+await module.movieFormat(plan)+(withSound ? ' with sound' : '')+' · '+plan.width+' × '+plan.height+' · '+plan.fps+' fps. Each frame is rendered at its timeline time. Keep this tab visible.';
      recordingTime.textContent = '0 / '+plan.frames+' frames'; recording.showModal();
      await TV.waitForExportReady(()=>sourcesReady(d,ac.signal),ac.signal);
      if (doc() !== d) throw Error('The project changed during export.');
      const source = structuredClone(d);
      await TV.waitForExportReady(()=>Promise.all([M().R.prepare(source),document.fonts.ready]),ac.signal);
      movieSources = await module.openMovieVideos(source,M().R.media,ac.signal);
      await movieSources.seek(0);
      const sound = withSound ? await TV.waitForExportReady(() => Sound.mix(source,getBlob),ac.signal) : null;
      let next = 0;
      const result = await module.renderMovie({plan,sound,canvas:surface,signal:ac.signal,draw(i) {
        if (doc() !== d) throw Error('The project changed during export.');
        M().movieFrame(surface,source,i/plan.fps,movieSources.videos);
      },onFrame(n,total) {
        recordingProgress.value = n; recordingTime.textContent = n+' / '+total+' frames';
      },async yieldFrame() {
        if (++next < plan.frames) await movieSources.seek(next/plan.fps);
        await new Promise(r=>setTimeout(r,0));
      }});
      if (!canceled) { saveMovie(result,d); M().notice('Exported '+plan.frames+' frames at '+plan.fps+' fps · '+(sound ? '' : 'silent ')+(result.type === 'video/mp4' ? 'MP4' : 'WebM')+'.'); }
    } catch(e) { if (!canceled) failure = 'Frame export failed: '+(e?.message || 'Unknown error.')+' Use Record live if needed.'; }
    finally {
      ac.abort(); movieSources?.dispose(); surface.width = surface.height = 1; cancelExport = null; document.removeEventListener('visibilitychange',hidden);
      exporting = frameExport = false; btn.disabled = q('[data-nst=silent-export]').disabled = q('[data-nst=live-export]').disabled = false;
      if (recording.open) recording.close();
      M().schedule(); queueRefresh(); restoreExportFocus(opener);
      if (canceled || failure) M().notice(canceled || failure);
    }
  }
  async function recordLive(reason) {
    if (exporting) return;
    // Spatial mode suspends the 2D composition canvas; recording would save
    // a stale preview. Keep the current editor view and explain the step.
    if (stage.classList.contains('viewspatial')) { M().notice('Switch to Canvas before recording live.'); return; }
    if (!window.MediaRecorder || typeof M().canvas.captureStream !== 'function') { M().notice('This browser cannot record the canvas. Your editable project is unchanged.'); return; }
    const type = ['video/mp4;codecs=avc1','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t => MediaRecorder.isTypeSupported(t));
    if (!type) { M().notice('No supported video format in this browser.'); return; }
    pause(); exporting = true;
    const btn = q('[data-nst=export]'), opener = document.activeElement, d = doc(), previous = time(), ac = new AbortController();
    let stream = null, rec = null, canceled = '', failure = '';
    const stop = () => { if (rec && rec.state !== 'inactive') rec.stop(); };
    cancelExport = reason => { canceled = reason; ac.abort(); stop(); };
    const hidden = () => { if (document.hidden) cancelExport?.('Recording canceled because the tab was hidden.'); };
    document.addEventListener('visibilitychange',hidden);
    try {
      btn.disabled = q('[data-nst=silent-export]').disabled = q('[data-nst=live-export]').disabled = true; recordingProgress.max = d.duration; recordingProgress.value = 0; recordingTime.textContent = '0s / '+d.duration+'s';
      recording.querySelector('h2').textContent = 'Recording live (real time)';
      recordingProgress.setAttribute('aria-label','Elapsed recording time');
      recording.querySelector('.nst-record-description').textContent = reason+' Slow rendering can skip frames. Keep this tab visible, or cancel without downloading.'; recording.showModal();
      await TV.waitForExportReady(()=>sourcesReady(d,ac.signal),ac.signal);
      if (canceled) return;
      if (doc() !== d) throw Error('The project changed during export.');
      for (const l of d.layers) if (l.type === 'video') { const v = M().R.media.video(l); if (v) tap(v); }
      M().holdScale?.(1); seek(0); M().setTime(0,true);
      stream = M().canvas.captureStream(fps());
      // Clone audio, not just the MediaStream wrapper: cleanup must not stop playback audio.
      adest?.stream.getAudioTracks().forEach(t => stream.addTrack(t.clone()));
      rec = new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8e6});
      const chunks = []; rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
      const finished = new Promise((resolve,reject) => { rec.onstop = resolve; rec.onerror = e => reject(e.error || Error('Encoder failed.')); });
      onEnd = stop;
      rec.start(250); M().setTime(0,true); play(); await finished;
      if (canceled) return;
      const blob = new Blob(chunks,{type:rec.mimeType.split(';')[0] || type.split(';')[0]});
      saveMovie(blob,d);
      M().notice('Live recording exported '+Math.round(blob.size/1024)+' KB. Frame rate may vary.');
    } catch (e) {
      failure = 'Video export failed: '+(e?.message || 'this browser could not record the canvas.');
    } finally {
      ac.abort(); onEnd = null; cancelExport = null; document.removeEventListener('visibilitychange',hidden);
      if (rec) { rec.onerror = null; rec.onstop = null; rec.ondataavailable = null; try {stop();} catch {} }
      stream?.getTracks().forEach(tr => tr.stop()); pause(); exporting = false; btn.disabled = q('[data-nst=silent-export]').disabled = q('[data-nst=live-export]').disabled = false;
      if (recording.open) recording.close();
      M().holdScale?.(0); if (doc() === d) seek(previous); queueRefresh(); restoreExportFocus(opener);
      if (canceled || failure) M().notice(canceled || failure);
    }
  }

  /* ---- capture to a new timeline source (not an export/download) ----
     Record from the edit playhead; a raw feed uses cloned video tracks and
     never stops or rewires the live camera. Program capture is video-only:
     the project's original audio tracks remain editable, not doubled. */
  const sourceDialog = el('dialog','nst-animate nst-source-capture');
  sourceDialog.setAttribute('aria-labelledby','nst-source-title');
  sourceDialog.innerHTML = '<div class="nst-dialog-head"><h2 id="nst-source-title">Record to new source</h2></div><p>Create a new editable video clip at the playhead. Original layers stay intact. Video only; existing audio stays separate.</p><label>Record from<select data-source></select></label><p data-source-info></p><p role="status" aria-live="polite"></p><div class="nst-pair"><button type="button" data-start>● Start recording</button><button type="button" data-stop hidden>■ Stop &amp; add clip</button><button type="button" data-cancel>Cancel</button></div>';
  document.body.append(sourceDialog);
  const sourceField = sourceDialog.querySelector('[data-source]'), sourceInfo = sourceDialog.querySelector('[data-source-info]'),
    sourceStatus = sourceDialog.querySelector('[role=status]'), sourceStart = sourceDialog.querySelector('[data-start]'),
    sourceStop = sourceDialog.querySelector('[data-stop]'), sourceCancel = sourceDialog.querySelector('[data-cancel]');
  const TAKE_SECONDS = 120, TAKE_BYTES = 48 * 1048576;
  let sourceActive = false;
  function captureHint() {
    sourceInfo.textContent = sourceField.value === 'program'
      ? 'Record the whole canvas during playback until you stop or reach the sequence end.'
      : 'Record the selected camera or screen feed without changing its layer or running playback.';
  }
  sourceField.onchange = captureHint;
  function openSourceCapture() {
    if (exporting || sourceDialog.open) return;
    if (!window.MediaRecorder) { M().notice('This browser cannot record a video source. Your project is unchanged.'); return; }
    if (stage.classList.contains('viewspatial')) { M().notice('Switch to Canvas before recording a source.'); return; }
    pause();
    const program = new Option('Program · canvas playback','program');
    const feeds = doc().layers.filter(l => l.type === 'video' && M().R.media.live(l.videoId)
      && M().R.media.video(l)?.srcObject?.getVideoTracks().some(t => t.readyState === 'live'));
    sourceField.replaceChildren(program,...feeds.map(l => new Option('Live feed · '+l.name,l.id)));
    const selected = feeds.find(l => M().selection.includes(l.id));
    sourceField.value = selected?.id || 'program';
    sourceField.disabled = false; sourceStart.hidden = false; sourceStart.disabled = false;
    sourceStop.hidden = true; sourceStop.disabled = false;
    sourceStatus.textContent = 'Up to two minutes per take · 48 MB maximum.';
    captureHint(); sourceDialog.showModal();
  }
  sourceCancel.onclick = () => sourceActive ? cancelExport?.('Source recording canceled.') : sourceDialog.close();
  sourceDialog.addEventListener('cancel',e => { if (sourceActive) { e.preventDefault(); cancelExport?.('Source recording canceled.'); } });
  sourceDialog.addEventListener('close',() => { if (sourceActive) cancelExport?.('Source recording canceled.'); });
  sourceStart.onclick = () => captureSource();
  async function captureSource() {
    if (exporting || !sourceDialog.open) return;
    const selected = sourceField.value, program = selected === 'program', d = doc(), board = d.activeArtboard, previous = time();
    // File clips are placed at the actual playhead; do not wrap to zero.
    const start = Math.round(previous*1000)/1000;
    const limit = Math.min(TAKE_SECONDS,600-start,program?d.duration-start:Infinity);
    if (limit < MIN) { sourceStatus.textContent = 'Move the playhead earlier to leave room for the recording.'; return; }
    const layer = program ? null : d.layers.find(l => l.id === selected && l.type === 'video' && M().R.media.live(l.videoId));
    const feed = layer && M().R.media.video(layer)?.srcObject;
    if (!program && !feed?.getVideoTracks().some(t => t.readyState === 'live')) { sourceStatus.textContent = 'That live feed disconnected. Reconnect it and try again.'; return; }
    if (program && typeof M().canvas.captureStream !== 'function') { sourceStatus.textContent = 'This browser cannot record the canvas. Try a connected live feed.'; return; }
    const type = ['video/mp4;codecs=avc1','video/webm;codecs=vp8','video/webm','video/mp4'].find(t => MediaRecorder.isTypeSupported(t));
    if (!type) { sourceStatus.textContent = 'No supported video format in this browser.'; return; }
    const ac = new AbortController(), opener = q('[data-nst=record-source]');
    let rec = null, stream = null, timer = 0, stopTimer = 0, started = 0, ended = 0, bytes = 0, canceled = '', failure = '', success = '', stopLabel = '', settleError = null;
    const chunks = [];
    const same = () => doc() === d && doc().activeArtboard === board;
    const check = () => { if (ac.signal.aborted || !same()) throw Error('Project changed or recording canceled.'); };
    const stop = () => {
      if (!rec || rec.state === 'inactive') return;
      ended = performance.now();
      sourceStop.disabled = true; sourceStatus.textContent = 'Preparing the new video clip…';
      clearInterval(timer);
      try { rec.stop(); stopTimer = setTimeout(() => settleError?.(Error('The video encoder did not finish.')),15000); }
      catch (e) { settleError?.(e); }
    };
    cancelExport = reason => { canceled = reason; ac.abort(); stop(); };
    const hidden = () => { if (document.hidden) cancelExport?.('Source recording canceled because the tab was hidden.'); };
    const pagehide = () => cancelExport?.('Source recording canceled because the page closed.');
    const disconnected = () => cancelExport?.('Live feed disconnected. No clip was added.');
    sourceActive = exporting = true;
    sourceField.disabled = sourceStart.disabled = true;
    sourceStart.hidden = true; sourceStop.hidden = false; sourceStop.disabled = true;
    sourceStatus.textContent = 'Preparing recording…';
    sourceStop.onclick = stop;
    document.addEventListener('visibilitychange',hidden); window.addEventListener('pagehide',pagehide);
    try {
      if (program) await TV.waitForExportReady(()=>sourcesReady(d,ac.signal),ac.signal);
      check();
      if (program) {
        // Capture the actual composition surface; keep the editor's scale
        // when the artboard is unusually large so a mobile recording stays bounded.
        const [w,h] = M().dims();
        if (w*h <= 4194304) M().holdScale?.(1);
        seek(start); M().setTime(start,true);
        stream = M().canvas.captureStream(fps());
      } else {
        const track = feed.getVideoTracks().find(t => t.readyState === 'live');
        if (!track) throw Error('The live feed disconnected before recording started.');
        // Cleanup stops this clone only, not the original feed or other consumers.
        stream = new MediaStream([track.clone()]);
        track.addEventListener('ended',disconnected,{signal:ac.signal});
      }
      const track = stream.getVideoTracks()[0];
      if (!track || track.readyState !== 'live') throw Error('No active video track.');
      track.addEventListener('ended',disconnected,{signal:ac.signal});
      rec = new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:3000000});
      rec.ondataavailable = e => {
        if (!e.data?.size || canceled) return;
        bytes += e.data.size;
        if (bytes > TAKE_BYTES) { cancelExport?.('Recording exceeded 48 MB. No clip was added. Try a shorter take.'); return; }
        chunks.push(e.data);
        if (bytes >= TAKE_BYTES - 4*1048576) { stopLabel = ' · reached the size limit'; stop(); }
      };
      const finished = new Promise((res,rej) => {
        settleError = rej;
        rec.onstop = res;
        rec.onerror = e => rej(e.error || Error('Video encoder failed.'));
      });
      // A recorder may reject synchronously on start; avoid an unhandled
      // promise even when the catch/finally owns cleanup before the event.
      finished.catch(() => {});
      if (program) onEnd = stop;
      rec.start(250); started = performance.now(); sourceStop.disabled = false;
      timer = setInterval(() => {
        if (!same()) { cancelExport?.('Source recording canceled because the project changed.'); return; }
        if (!program && !feed.getVideoTracks().some(t => t.readyState === 'live')) { disconnected(); return; }
        const elapsed = (performance.now()-started)/1000;
        sourceStatus.textContent = '● Recording '+elapsed.toFixed(1)+' s · '+(bytes/1048576).toFixed(1)+' MB';
        if (elapsed >= limit) { stopLabel = ' · reached the take limit'; stop(); }
      },100);
      if (program) play();
      await finished;
      check(); pause();
      // The new source is not inserted until the encoder has stopped, so it
      // cannot feed back into its own recording.
      const mime = (rec.mimeType || type).split(';')[0];
      const label = program ? 'Program take' : (layer.name+' take').slice(0,100);
      const stamp = new Date().toISOString().replace(/[:.]/g,'-');
      const filename = label+' '+stamp+(mime.includes('mp4')?'.mp4':'.webm');
      const blob = new File(chunks,filename,{type:mime});
      if (!blob.size) throw Error('No video data was captured. Record a longer take.');
      const elapsed = ((ended || performance.now())-started)/1000;
      // Decode a frame before committing. MediaRecorder WebM may have no
      // finite duration header; the bounded wall clock is the fallback.
      const info = await TV.waitForExportReady(()=>probeVideo(blob,true),ac.signal);
      const meta = Number.isFinite(info.duration) && info.duration > 0 ? info : await TV.waitForExportReady(()=>probeVideo(blob),ac.signal);
      check();
      const measured = Number.isFinite(meta.duration) && meta.duration > 0 ? meta.duration : elapsed;
      const dur = Math.floor(Math.min(measured,limit)*1000)/1000;
      if (dur < MIN) throw Error('This take is too short. Record at least 0.1 seconds.');
      const id = StudioDocument.id(), hash = await TV.waitForExportReady(()=>sourceHash(blob),ac.signal); check();
      const cached = await TV.waitForExportReady(()=>mediaPut(id,blob),ac.signal);
      check();
      M().R.media.register(id,blob);
      const [dw,dh] = M().dims(), k = Math.min(dw/info.width,dh/info.height);
      const clip = StudioDocument.layer('video',{name:label,videoId:id,videoName:filename.slice(0,255),videoBytes:blob.size,...(hash?{videoHash:hash}:{}),width:Math.round(info.width*k),height:Math.round(info.height*k),srcDur:dur,trim:0,start,dur,volume:0,muted:true});
      // Put one entry into Studio's existing undo/change history. Keep the
      // source registered and cached so redo and portable Save can use it.
      seek(start);
      M().add([clip],()=>{d.duration=Math.min(600,Math.max(d.duration,Math.ceil(start+dur)));});
      success = 'Added '+label+' · '+dur.toFixed(2)+'s as a new video source'+stopLabel+'.'+(cached?'':' Browser storage is full; save a portable project now.');
    } catch (e) { if (!canceled) failure = 'Could not record a source: '+(e?.message||'Unknown error.')+' Your project is unchanged.'; }
    finally {
      ac.abort(); clearInterval(timer); clearTimeout(stopTimer); onEnd = null;
      document.removeEventListener('visibilitychange',hidden); window.removeEventListener('pagehide',pagehide);
      if (rec) { rec.onerror = rec.onstop = rec.ondataavailable = null; try { if(rec.state!=='inactive')rec.stop(); } catch {} }
      stream?.getTracks().forEach(t=>t.stop());
      cancelExport = null; sourceActive = exporting = false;
      if (sourceDialog.open) sourceDialog.close();
      M().holdScale?.(0);
      if (same()) { pause(); seek(previous); queueRefresh(); }
      restoreExportFocus(opener);
      M().notice(canceled || failure || success);
    }
  }

  /* ---- context menu: right-click, the menu key, or hold on touch (clip menu on a clip, transport menu on empty track) ---- */
  function runClip(id, l) {
    const t = time(), c = clipOf(l);
    if (id === 'split') { M().select([l.id]); split(); return; }
    if (id === 'delete') { M().select([l.id]); M().remove(); return; }
    M().change(() => {
      if (id === 'trimIn') { const r = TV.trimIn(c, t, l.trim || 0); if (r) { if (l.opacityKeys?.length) l.opacityKeyOffset = StudioDocument.keyTick((l.opacityKeyOffset || 0)+r.start-c.start); if (l.anim?.tracks) l.anim.offset = StudioAnim.tick((l.anim.offset || 0)+r.start-c.start); l.start = r.start; l.dur = r.dur; if (l.type === 'video') l.trim = r.trim; } }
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
    else if (k === 'reconnect') showReconnect();
    else if (k === 'record-source') openSourceCapture();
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
    else if (k === 'silent-export') exportVideo(true);
    else if (k === 'live-export') recordLive('You chose to record timeline playback.');
  });
  q('#nst-length').onchange = e => { const v = clamp(Math.round(+e.target.value) || 8, 1, 600); M().change(() => { doc().duration = v; }); };
  new ResizeObserver(() => { if (autoFit && open && M()) { const v = TV.fitSequence(doc().duration, visibleW(), limits()); if (Math.abs(v.pps - pps) > .01) { pps = v.pps; } } queueRefresh(); }).observe(panel);

  const modalOwnsKeys = e => e.defaultPrevented || !!document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  document.addEventListener('keydown', e => {
    if (!open || exporting || modalOwnsKeys(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); playing ? pause() : play(); }
    else if (e.key === 'Home') { e.preventDefault(); seek(0); }
    else if ((e.key === 's' || e.key === 'S') && !e.target.closest('#graph')) { e.preventDefault(); split(); }
    else if (e.key === 'ArrowLeft' && !e.target.closest('.nst-clip,#graph')) { e.preventDefault(); seek(time() - (e.shiftKey ? 1 : 1 / fps())); }
    else if (e.key === 'ArrowRight' && !e.target.closest('.nst-clip,#graph')) { e.preventDefault(); seek(time() + (e.shiftKey ? 1 : 1 / fps())); }
  }, true);
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !e.shiftKey || e.key !== 'T' || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    // Shift+T is also the explicit close-and-cancel shortcut during recording.
    // Keep it only for the active export dialog; no other modal may toggle.
    const closingExport = open && exporting && recording.open && e.target.closest('dialog[open]') === recording;
    if (document.querySelector('dialog[open]') && !closingExport) return;
    e.preventDefault(); setOpen(!open);
  });

  /* Live camera: asks for the camera, then adds a video layer fed by the stream (or reconnects the layers that already use one).
     The stream is never stored; after a reload, Add › Live camera reconnects it. */
  let facing = 'user';
  async function addCamera(opts = {}) {
    if (!navigator.mediaDevices?.getUserMedia) { M().notice('This browser cannot open a camera here. Use a recent Safari, Chrome or Firefox over https.'); return; }
    if (opts.flip) facing = facing === 'user' ? 'environment' : 'user';
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); }
    catch (e) { M().notice(e?.name === 'NotAllowedError' ? 'Camera access was blocked. Allow the camera for this site in your browser settings, then try again.' : 'No camera could be opened. Check that one is connected and not in use by another app.'); return; }
    if (opts.cancelled?.()) { stream.getTracks().forEach(t=>t.stop()); return; }
    const existing = doc().layers.filter(l => l.type === 'video' && M().R.media.live(l.videoId) && !l.videoId.startsWith('live:screen:'));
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
  function releaseProject(next){
    window.dispatchEvent(new Event('studio-project-release'));
    if(!M())return;
    cancelExport?.('Export canceled because the project changed.');
    pause(false);
    adest?.stream.getTracks().forEach(track=>track.stop());adest=null;
    Sound?.stop();
    actx?.close().catch(()=>{});actx=null;tapped=new WeakSet();
    const keep=new Set(allLayers(next).filter(l=>l.type==='video').map(l=>l.videoId));if(next.sound)keep.add(next.sound.id);
    M().R.media.releaseExcept(keep);
    for(const id of missing)if(!keep.has(id))missing.delete(id);
  }
  window.n0iseMotionUI = { importVideos, addCamera, getBlob, installBlobs, prepareBlobs, releaseProject, showReconnect, restoreMedia, toggle: () => setOpen(!open), seek, play, pause, exportVideo, setSound, loadSound, sound: () => Sound, get exporting() { return exporting; }, get loop() { return loop; }, set loop(v) { loop = v; }, get playing() { return playing; }, get open() { return open; } };
})();
