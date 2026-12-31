/* The Motion panel: pick how a layer arrives, moves and leaves, set keyframes and add music, with the artwork always in view.
   It sits under the canvas on phones and on desktop, edits the same document as everything else (one undo step per change),
   and plays the moment you just changed. The maths is in anim.js. */
(() => {
  'use strict';
  const stage = document.getElementById('stage'), A = StudioAnim; if (!stage || document.getElementById('motionPanel')) return;
  const M = () => window.n0iseMotion, T = () => window.n0iseMotionUI, doc = () => M().doc;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const el = (tag,cls,text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const btn = (cls,text,run,label) => { const b = el('button',cls,text); b.type = 'button'; b.onclick = run; if (label) b.setAttribute('aria-label',label); return b; };
  const hap = n => { try { navigator.vibrate?.(n || 6); } catch {} };
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v)), secs = t => (Math.round(t*10)/10).toFixed(1)+'s';

  const panel = el('section','motionpanel'); panel.id = 'motionPanel'; panel.hidden = true; panel.setAttribute('aria-label','Motion');
  panel.innerHTML = `<div class="mo-head"><button type="button" class="mo-play" data-mo="play" aria-label="Play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>
      <div class="mo-scrub" role="slider" tabindex="0" aria-label="Playhead" aria-valuemin="0"><canvas aria-hidden="true"></canvas><i class="mo-marks"></i><b class="mo-head-line"></b></div>
      <span class="mo-time"></span><button type="button" class="mo-done" data-mo="done">Done</button></div>
    <div class="mo-tabs" role="tablist" aria-label="Motion"></div>
    <div class="mo-body"></div>`;
  stage.append(panel);
  const q = s => panel.querySelector(s), body = q('.mo-body'), scrub = q('.mo-scrub');
  const tabs = {in:'In',loop:'Loop',out:'Out',keys:'Keys',sound:'Sound'};
  let tab = 'in', open = false, key = '', live = null, tiles = [], tileRaf = 0, run = null, prop = '', wave = null, waveKey = '';

  /* what the panel edits: the chosen layers, or the members of a chosen group */
  const targets = () => {
    const d = doc(), sel = new Set(M().selection), out = [];
    const inside = StudioDocument.familyOf(d.layers,[...sel]); for (const l of d.layers) if (inside.has(l.id) && l.type !== 'group' && !['background','adjustment','crt'].includes(l.type) && !l.locked) out.push(l);
    return out;
  };
  const clipStart = l => l.start || 0, clipEnd = l => l.dur === undefined ? doc().duration : clipStart(l)+l.dur;

  /* ---- playing a short range, then resting where everything is visible ---- */
  function stopRun() { if (run) { cancelAnimationFrame(run.raf); run = null; } }
  function playRange(from,to,rest = to) {
    stopRun(); T().pause(); from = clamp(from,0,doc().duration); to = clamp(to,from+.05,doc().duration);
    if (calm.matches) { T().seek(rest); return; }
    const r = run = {raf:0}, t0 = performance.now();
    const step = now => { if (run !== r) return; const t = from+(now-t0)/1000; if (t >= to) { run = null; T().seek(clamp(rest,0,doc().duration)); paint(); return; } M().setTime(Math.max(from,t),true); paint(); r.raf = requestAnimationFrame(step); };
    r.raf = requestAnimationFrame(step);
  }
  function preview(which) {
    const ls = targets(); if (!ls.length) return;
    if (which === 'in') { const a = Math.min(...ls.map(l => clipStart(l)+(l.anim?.in?.delay || 0))), b = Math.max(...ls.map(l => clipStart(l)+(l.anim?.in?.delay || 0)+(l.anim?.in?.d || 0))); playRange(a,b+.35); }
    else if (which === 'out') { const a = Math.min(...ls.map(l => clipEnd(l)-(l.anim?.out?.delay || 0)-(l.anim?.out?.d || 0))), b = Math.max(...ls.map(clipEnd)); playRange(a-.25,b,Math.max(0,a-.05)); }
    else { const t = Math.max(doc().time || 0,...ls.map(l => l.anim?.in ? clipStart(l)+(l.anim.in.delay || 0)+l.anim.in.d : 0)); const beat = 60/(doc().bpm || 120), len = Math.max(1.5,Math.min(4,Math.max(...ls.map(l => (l.anim?.loop?.beats || 1)*beat)))); const s = t+len > doc().duration ? Math.max(0,doc().duration-len) : t; playRange(s,s+len,s); }
  }

  /* ---- edits ---- */
  function apply(which,id) {
    const ls = targets(); if (!ls.length) { M().notice('Tap a layer on the canvas first, or use Animate everything.'); return; }
    hap();
    M().change(() => ls.forEach((l,i) => {
      const a = l.anim ??= {};
      if (!id) delete a[which];
      else if (which === 'loop') a.loop = {p:id,amt:a.loop?.p === id ? a.loop.amt : 1,beats:a.loop?.p === id ? a.loop.beats : A.loops[id].beats};
      else {
        const def = A.ins[id], fits = !def.text || l.type === 'text', room = Math.max(.1,clipEnd(l)-clipStart(l));
        const p = fits ? id : 'rise';
        a[which] = {p,d:Math.min(room*.8,A.ins[p].d),e:A.ins[p].e,...(ls.length > 1 ? {delay:A.tick((which === 'in' ? i : ls.length-1-i)*.12)} : a[which]?.delay ? {delay:a[which].delay} : {})};
      }
      A.prune(l);
    }));
    if (id) preview(which);
  }
  /* a slider that shows its change while it moves and makes one undo step when it is let go */
  function slider({label,min,max,step,value,show,set,done}) {
    const row = el('label','mo-slider'), name = el('span','',label), out = el('output','',show(value)), input = el('input'); input.type = 'range'; Object.assign(input,{min,max,step}); input.value = value; input.setAttribute('aria-label',label);
    input.oninput = () => { stopRun(); T().pause(); live ??= M().capture(); const v = +input.value; out.textContent = show(v); set(v); A.applyAll(doc()); M().schedule(); paintMarks(); };
    input.onchange = () => { if (live) { const b = live; live = null; M().finish(b); done?.(); } };
    row.append(name,input,out); return row;
  }

  /* ---- tiles: each one moves with the same maths the canvas uses ---- */
  function tile(which,id,on) {
    const def = which === 'loop' ? A.loops[id] : A.ins[id], b = btn('mo-tile'+(on ? ' on' : ''),undefined,() => apply(which,on && which === 'loop' ? null : id));
    b.setAttribute('aria-pressed',String(on));
    const box = el('span','mo-glyph'); const parts = [];
    if (def.unit) for (const c of def.unit === 'letter' ? 'abc' : ['—','—']) { const s = el('i','',c); box.append(s); parts.push(s); }
    else { const s = el('i','mo-block'); box.append(s); parts.push(s); }
    b.append(box,el('span','mo-name',def.name)); tiles.push({def,which,parts,b}); return b;
  }
  function animateTiles(now) {
    tileRaf = 0; if (!open || !tiles.length) return;
    const view = body.querySelector('.mo-tiles')?.getBoundingClientRect(), t = now/1000;
    for (const {def,which,parts,b} of tiles) {
      const r = b.getBoundingClientRect(); if (view && (r.right < view.left || r.left > view.right)) continue;
      if (which === 'loop') { const p = def.f(t*2/def.beats,1,90); parts[0].style.transform = `translate(${p.x || 0}px,${p.y || 0}px) rotate(${p.r || 0}deg) scale(${p.s ?? 1})`; parts[0].style.opacity = p.o ?? 1; continue; }
      const cycle = (t%2.2)/1.1, u = which === 'out' ? clamp(1.7-cycle,0,1) : clamp(cycle-.15,0,1);
      if (def.unit) parts.forEach((s,i) => { const p = A.unitPose({def,cfg:{e:def.e},u},i,parts.length,16); s.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.r}deg) scale(${p.s})`; s.style.opacity = p.o; });
      else { const p = def.f(1-A.ease[def.e](u),60), s = parts[0].style; s.transform = `translate(${p.x || 0}px,${p.y || 0}px) rotate(${p.r || 0}deg) scale(${p.s ?? 1})`; s.opacity = def.solid ? 1 : clamp(u*2.5,0,1); s.clipPath = p.wipe ? p.wipe[0] === 'left' ? `inset(0 ${(1-p.wipe[1])*100}% 0 0)` : p.wipe[0] === 'up' ? `inset(${(1-p.wipe[1])*100}% 0 0 0)` : `circle(${p.wipe[1]*75}%)` : ''; }
    }
    tileRaf = requestAnimationFrame(animateTiles);
  }
  const startTiles = () => { if (!tileRaf && !calm.matches && tiles.length) tileRaf = requestAnimationFrame(animateTiles); };

  /* ---- the five tabs ---- */
  function autoRow() {
    const wrap = el('div','mo-auto'); wrap.append(el('p','mo-note',targets().length ? 'Or animate every layer at once' : 'Tap a layer on the canvas, or animate every layer at once'));
    const row = el('div','mo-chips');
    for (const [id,name] of [['smooth','Smooth'],['punchy','Punchy'],['playful','Playful'],['calm','Calm'],['sharp','Sharp']]) row.append(btn('mo-chip',name,() => {
      let n = 0; hap(10); M().change(() => { n = A.auto(doc(),id); });
      if (!n) { M().notice('Add text, a shape or a picture first.'); return; }
      const end = A.settled(doc()); playRange(0,Math.min(doc().duration,end+.6),end);
    }));
    row.append(btn('mo-chip quiet','Clear',() => { hap(); M().change(() => { for (const l of doc().layers) delete l.anim; }); }));
    wrap.append(row); return wrap;
  }
  function presetTab(which) {
    const ls = targets(), first = ls[0], cur = first?.anim?.[which], table = which === 'loop' ? A.loops : A.ins, anyText = !ls.length || ls.some(l => l.type === 'text');
    if (!ls.length) { body.append(autoRow()); return; }
    const row = el('div','mo-tiles'); row.append((() => { const b = btn('mo-tile'+(cur ? '' : ' on'),undefined,() => apply(which,null)); b.setAttribute('aria-pressed',String(!cur)); const g = el('span','mo-glyph'); g.append(el('i','mo-none')); b.append(g,el('span','mo-name','None')); return b; })());
    const ids = Object.keys(table).filter(id => anyText || !table[id].text); if (first.type === 'text' && which !== 'loop') ids.sort((a,b) => !!table[b].text-!!table[a].text);
    for (const id of ids) row.append(tile(which,id,cur?.p === id));
    body.append(row);
    const ctl = el('div','mo-ctl');
    if (cur && which === 'loop') {
      const beats = [.25,.5,1,2,4,8,16,32,64], near = beats.reduce((a,b) => Math.abs(b-cur.beats) < Math.abs(a-cur.beats) ? b : a);
      ctl.append(slider({label:'Amount',min:.1,max:2,step:.05,value:Math.abs(cur.amt),show:v => Math.round(v*100)+'%',set:v => ls.forEach(l => { if (l.anim?.loop) l.anim.loop.amt = v*(Math.sign(l.anim.loop.amt) || 1); }),done:() => preview('loop')}),
        slider({label:'Every',min:0,max:beats.length-1,step:1,value:beats.indexOf(near),show:v => beats[v] === 1 ? '1 beat' : beats[v] < 1 ? '1/'+1/beats[v]+' beat' : beats[v]+' beats',set:v => ls.forEach(l => { if (l.anim?.loop) l.anim.loop.beats = beats[v]; }),done:() => preview('loop')}));
    } else if (cur) {
      ctl.append(slider({label:'Length',min:.1,max:4,step:.05,value:cur.d,show:secs,set:v => ls.forEach(l => { if (l.anim?.[which]) l.anim[which].d = v; }),done:() => preview(which)}),
        slider({label:which === 'in' ? 'Wait' : 'End early',min:0,max:Math.max(1,Math.min(8,doc().duration-.5)),step:.05,value:cur.delay || 0,show:secs,set:v => { const d = v-(cur0 || 0); cur0 = v; ls.forEach(l => { const a = l.anim?.[which]; if (a) a.delay = Math.max(0,(a.delay || 0)+d); }); },done:() => preview(which)}));
      let cur0 = cur.delay || 0;
    }
    if (ctl.childNodes.length) body.append(ctl); else body.append(autoRow());
    row.querySelector('.on')?.scrollIntoView({inline:'center',block:'nearest'});
  }
  /* controls of a layer's live effects can be keyframed too */
  function effectProps(l) {
    const out = []; for (const n of l.chain?.nodes || []) if (n.type === 'effect') { const def = M().effectDef?.(n.params.effect); for (const p of def?.params || []) if ((p.type || p.t) === 'range' || p.t === 'r' || Number.isFinite(p.min)) { const k = p.key || p.k; if (typeof n.params.values?.[k] === 'number') out.push({path:'fx.'+n.id+'.'+k,name:(def.name || 'Effect')+' · '+(p.label || k),min:p.min,max:p.max,step:p.step}); } }
    return out;
  }
  function keysTab() {
    const l = targets()[0]; if (!l) { body.append(el('p','mo-note','Tap a layer on the canvas to keyframe it.')); return; }
    const [w,h] = M().dims(), base = [{path:'x',name:'Left and right',min:-w,max:w,step:1},{path:'y',name:'Up and down',min:-h,max:h,step:1},{path:'scale',name:'Size',min:1,max:400,step:1},{path:'rotation',name:'Turn',min:-360,max:360,step:1},{path:'opacity',name:'Opacity',min:0,max:100,step:1}], cam = A.is3d(l) ? [{path:'cam.orbit',name:'Orbit',min:-360,max:720,step:1},{path:'cam.tilt',name:'Tilt',min:-89,max:89,step:1},{path:'cam.zoom',name:'Camera zoom',min:.3,max:3,step:.01}] : [], list = [...cam,...base,...effectProps(l)];
    let cur = list.find(p => p.path === prop); if (!cur) { cur = list.find(p => l.anim?.tracks?.[p.path]) || list[0]; prop = cur.path; }
    const row = el('div','mo-chips');
    for (const p of list) { const n = l.anim?.tracks?.[p.path]?.length || 0, b = btn('mo-chip'+(p === cur ? ' on' : ''),p.name+(n ? ' ◆'+n : ''),() => { prop = p.path; rebuild(); }); b.setAttribute('aria-pressed',String(p === cur)); row.append(b); }
    body.append(row);
    if (cam.length) { const spin = el('div','mo-chips'); for (const [n,name] of [[1,'Turn around'],[2,'Twice'],[-1,'Other way']]) spin.append(btn('mo-chip',name,() => { hap(10); M().change(() => A.turn(l,doc(),n)); prop = 'cam.orbit'; rebuild(); playRange(clipStart(l),clipEnd(l),clipStart(l)); })); body.append(spin); }
    const keys = l.anim?.tracks?.[cur.path] || [], now = doc().time || 0, t = A.localTime(l,now), at = keys.find(k => Math.abs(k.t-t) < .0101), v = A.read(l,cur.path), abs = k => k.t+clipStart(l)-(l.anim?.offset || 0);
    const prev = [...keys].reverse().find(k => k.t < t-.0101), next = keys.find(k => k.t > t+.0101), bar = el('div','mo-keys');
    const step = k => { stopRun(); T().seek(clamp(abs(k),0,doc().duration)); rebuild(); };
    const p = btn('mo-round','‹',() => step(prev),'Previous key'); p.disabled = !prev; const n = btn('mo-round','›',() => step(next),'Next key'); n.disabled = !next;
    const add = btn('mo-key'+(at ? ' on' : ''),at ? 'Remove key' : 'Add key',() => { hap(10); M().change(() => { at ? A.dropKey(l,cur.path,now) : A.setKey(l,cur.path,now); }); });
    const curve = el('select','mo-select'); curve.setAttribute('aria-label','Curve after this key'); for (const [id,name] of Object.entries(A.easeNames)) curve.append(new Option(name,id)); curve.value = at?.e || prev?.e || 'inout'; curve.disabled = !(at || prev);
    curve.onchange = () => { const k = at || prev; M().change(() => { const x = l.anim.tracks[cur.path].find(z => z.t === k.t); if (x) x.e = curve.value; }); };
    bar.append(p,add,n,curve); body.append(bar);
    if (typeof v === 'number') body.append(slider({label:cur.name,min:Math.min(cur.min,v),max:Math.max(cur.max,v),step:cur.step || .01,value:v,show:x => cur.path === 'opacity' || cur.path === 'scale' ? Math.round(x)+'%' : ['rotation','cam.orbit','cam.tilt'].includes(cur.path) ? Math.round(x)+'°' : String(Math.round(x*100)/100),
      set:x => { if (l.anim?.tracks?.[cur.path]) A.setKey(l,cur.path,now,x); else A.write(l,cur.path,x); }}));
    body.append(el('p','mo-note',keys.length ? 'Move the playhead and change the layer. A key is added for you.' : 'Add a key, move the playhead, then drag the layer or this slider.'));
  }
  let taps = [];
  function soundTab() {
    const d = doc(), s = d.sound, row = el('div','mo-sound');
    const input = el('input'); input.type = 'file'; input.accept = 'audio/*,.mp3,.m4a,.wav,.ogg,.aac'; input.hidden = true;
    input.onchange = async () => { const f = input.files[0]; if (!f) return; add.disabled = true; add.textContent = 'Listening…'; await T().setSound(f); key = ''; rebuild(); };
    const add = btn(s ? 'mo-chip' : 'mo-key',s ? 'Replace' : 'Add music',() => input.click());
    if (s) row.append(el('span','mo-track',s.name));
    row.append(add,input);
    if (s) row.append(btn('mo-chip quiet','Remove',() => { M().change(() => { delete doc().sound; delete doc().beat0; }); }));
    body.append(row);
    const tempo = el('div','mo-keys'), tap = btn('mo-key','Tap tempo',() => {
      const now = performance.now(); hap(8); if (taps.length && now-taps[taps.length-1] > 2000) taps = []; taps.push(now); if (taps.length > 8) taps.shift();
      if (taps.length < 3) { bpm.textContent = 'Keep tapping'; return; }
      const v = clamp(Math.round(60000*(taps.length-1)/(now-taps[0])),20,300); bpm.textContent = v+' BPM'; clearTimeout(tap.t); tap.t = setTimeout(() => M().change(() => { doc().bpm = v; }),900);
    }), bpm = el('span','mo-bpm',(d.bpm || 120)+' BPM');
    const by = n => M().change(() => { doc().bpm = clamp(Math.round((doc().bpm || 120)+n),20,300); });
    tempo.append(btn('mo-round','−',() => by(-1),'Slower'),bpm,btn('mo-round','+',() => by(1),'Faster'),tap); body.append(tempo);
    if (s) body.append(slider({label:'Volume',min:0,max:1,step:.01,value:s.volume,show:v => Math.round(v*100)+'%',set:v => { doc().sound.volume = v; }}),
      slider({label:'Start at',min:0,max:Math.max(.1,s.length-1),step:.1,value:s.trim,show:secs,set:v => { doc().sound.trim = v; }}));
    else body.append(el('p','mo-note','Loops keep time with the tempo. Add music and it is found for you.'));
  }

  function rebuild() {
    if (!open || live) return;
    const old = body.querySelector('.mo-tiles')?.scrollLeft;
    tiles = []; body.replaceChildren(); body.dataset.tab = tab;
    for (const b of q('.mo-tabs').children) { const on = b.dataset.tab === tab; b.classList.toggle('on',on); b.setAttribute('aria-selected',String(on)); }
    if (tab === 'keys') keysTab(); else if (tab === 'sound') soundTab(); else presetTab(tab);
    if (old !== undefined) { const r = body.querySelector('.mo-tiles'); if (r && !r.querySelector('.on')) r.scrollLeft = old; }
    paintMarks(); paint(); startTiles();
  }
  const signature = () => { const ls = targets(); return JSON.stringify([tab,ls.map(l => [l.id,l.anim,l.type]),doc().duration,doc().bpm,doc().sound,tab === 'keys' && [ls[0]?.x,ls[0]?.y,ls[0]?.scale,ls[0]?.rotation,ls[0]?.opacity,ls[0]?.chain?.nodes.map(n => n.params?.values)]]); };
  let queued = 0;
  function refresh() { if (!open || queued) return; queued = requestAnimationFrame(() => { queued = 0; if (!open || live || run) return; const k = signature(); if (k !== key) { key = k; rebuild(); } else paint(); }); }

  /* ---- the scrubber ---- */
  function paint() {
    if (!open) return; const t = doc().time || 0, d = doc().duration;
    q('.mo-head-line').style.left = clamp(t/d*100,0,100)+'%'; q('.mo-time').textContent = secs(t)+' / '+(Math.round(d*10)/10)+'s';
    scrub.setAttribute('aria-valuemax',d); scrub.setAttribute('aria-valuenow',Math.round(t*100)/100); scrub.setAttribute('aria-valuetext',secs(t));
    const on = !!(run || T()?.playing), b = q('.mo-play'); if (b.dataset.on !== String(on)) { b.dataset.on = String(on); b.setAttribute('aria-label',on ? 'Pause' : 'Play'); b.querySelector('path').setAttribute('d',on ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z'); }
  }
  function paintMarks() {
    const marks = q('.mo-marks'), d = doc().duration, ls = targets(); marks.replaceChildren();
    const bar = (cls,a,b) => { const i = el('i',cls); i.style.left = clamp(a/d*100,0,100)+'%'; if (b) i.style.width = clamp(b/d*100,.5,100)+'%'; marks.append(i); };
    for (const l of ls.slice(0,12)) { const a = l.anim; if (!a) continue; if (a.in) bar('ramp',clipStart(l)+(a.in.delay || 0),a.in.d); if (a.out) bar('ramp',clipEnd(l)-(a.out.delay || 0)-a.out.d,a.out.d); for (const t of A.keyTimes(l)) bar('dot',t); }
    paintWave();
  }
  async function paintWave() {
    const cv = scrub.querySelector('canvas'), s = doc().sound, W = scrub.clientWidth, k = s ? [s.id,s.trim,doc().duration,W].join() : ''; if (k === waveKey) return; waveKey = k;
    cv.width = Math.max(1,W*2); cv.height = 64; if (!s) return;
    const b = await T().loadSound(); if (!b || waveKey !== k) return;
    const n = Math.floor(W/3), p = T().sound().peaks(b,n,s.trim,doc().duration), g = cv.getContext('2d'); g.fillStyle = '#ffffff4d'; for (let i = 0; i < n; i++) { const h = Math.max(2,p[i]*52); g.fillRect(i*6+1,32-h/2,3,h); }
  }
  let scrubbing = false;
  const at = e => { const r = scrub.getBoundingClientRect(); T().seek(Math.round(clamp((e.clientX-r.left)/r.width,0,1)*doc().duration*(doc().fps || 30))/(doc().fps || 30)); paint(); };
  scrub.onpointerdown = e => { e.preventDefault(); scrub.focus({preventScroll:true}); stopRun(); T().pause(); scrubbing = true; scrub.setPointerCapture(e.pointerId); at(e); };
  scrub.onpointermove = e => { if (scrubbing) at(e); };
  scrub.onpointerup = scrub.onpointercancel = () => { if (!scrubbing) return; scrubbing = false; if (tab === 'keys') rebuild(); };
  scrub.onkeydown = e => { const f = 1/(doc().fps || 30), d = {ArrowLeft:-f,ArrowRight:f,PageDown:-1,PageUp:1}[e.key]; if (d) T().seek((doc().time || 0)+d*(e.shiftKey ? 10 : 1)); else if (e.key === 'Home') T().seek(0); else if (e.key === 'End') T().seek(doc().duration); else return; e.preventDefault(); e.stopPropagation(); if (tab === 'keys') rebuild(); else paint(); };
  function follow() { if (!open || !T().playing) { paint(); return; } paint(); requestAnimationFrame(follow); }
  window.addEventListener('n0ise-motion',e => { if (e.detail?.playing) requestAnimationFrame(follow); else requestAnimationFrame(() => { paint(); if (tab === 'keys' && open && !run) rebuild(); }); });

  /* ---- opening and closing ---- */
  for (const [id,name] of Object.entries(tabs)) { const b = btn('',name,() => { tab = id; hap(4); rebuild(); }); b.dataset.tab = id; b.setAttribute('role','tab'); q('.mo-tabs').append(b); }
  const bar = document.querySelector('.mobilebar [data-motion]');
  let fromTimeline = false;
  function show(which) {
    if (which && tabs[which]) tab = which;
    if (open) { rebuild(); return; }
    if (stage.classList.contains('viewspatial')) { M().notice('Switch to Canvas to animate layers.'); return; }
    M().sheet('canvas'); if (T().open) { T().toggle(); fromTimeline = true; } else fromTimeline = false;
    open = true; panel.hidden = false; document.body.classList.add('motioning'); toggle.setAttribute('aria-expanded','true');  key = signature(); rebuild(); requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }
  function hide() {
    if (!open) return; stopRun(); T().pause(); open = false; panel.hidden = true; document.body.classList.remove('motioning'); toggle.setAttribute('aria-expanded','false'); 
    if (tileRaf) { cancelAnimationFrame(tileRaf); tileRaf = 0; }
    /* leave the artwork on a frame where nothing is half-way in */
    const s = A.settled(doc()); if ((doc().time || 0) < s) T().seek(s);
    if (fromTimeline) { fromTimeline = false; if (!T().open) T().toggle(); }
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize'))); (M().mobile.matches && bar ? bar : toggle).focus({preventScroll:true});
  }
  /* Motion belongs to the timeline: it opens from there (or from a layer's Animate) and hands back to it */
  const toggle = btn('mo-toggle','Animate',() => open ? hide() : show()); toggle.title = 'Animate layers, set keyframes and add music'; toggle.setAttribute('aria-expanded','false'); toggle.setAttribute('aria-controls','motionPanel');
  document.querySelector('#nst-timeline [data-nst=animate]')?.before(toggle); if (bar) bar.onclick = () => { if (open) hide(); T().toggle(); };
  q('[data-mo=done]').onclick = hide;
  q('[data-mo=play]').onclick = () => { hap(); if (run || T().playing) { stopRun(); T().pause(); paint(); } else { T().seek(0); T().play(); } };
  panel.addEventListener('keydown',e => { if (e.key === 'Escape') { e.stopPropagation(); hide(); } });
  /* drag the panel down from its head to close it */
  { let d = null; const head = q('.mo-tabs');
    head.addEventListener('pointerdown',e => { d = {y:e.clientY,x:e.clientX,id:e.pointerId}; });
    head.addEventListener('pointermove',e => { if (!d || e.pointerId !== d.id) return; const y = e.clientY-d.y; if (!d.lock && Math.abs(y) > 8 && Math.abs(y) > Math.abs(e.clientX-d.x)) { d.lock = true; head.setPointerCapture(e.pointerId); } if (d.lock) panel.style.transform = `translateY(${Math.max(0,y)}px)`; });
    const end = e => { if (!d) return; const go = d.lock && e.clientY-d.y > 70; d = null; panel.style.transform = ''; if (go) hide(); }; head.addEventListener('pointerup',end); head.addEventListener('pointercancel',end); }
  const before = window.n0iseMotionRefresh; window.n0iseMotionRefresh = () => { before?.(); refresh(); };
  window.n0iseMotionPanel = {show,hide,get open() { return open; },refresh};
})();
