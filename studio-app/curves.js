'use strict';
/* CURVES: one parameter schema and one piece of colour maths for every Curves in Studio.
   Used by the Curves adjustment layer (Layers) and the Curves node (Graph), so the same numbers give the same pixels in both.
   Schema: {rgb, r, g, b}, each a list of [x, y] control points in 0..1, x ascending, first x = 0, last x = 1, 2..16 points.
   Maths: a monotone cubic (Fritsch-Carlson) through the points, sampled into a 256-entry table, applied to sRGB-encoded 8-bit values:
   the master curve (rgb) first, then the per-channel curve. Alpha is never touched. */
const StudioCurves = (() => {
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const CHANNELS = ['rgb','r','g','b'];
  const identity = () => ({rgb:[[0,0],[1,1]],r:[[0,0],[1,1]],g:[[0,0],[1,1]],b:[[0,0],[1,1]]});
  const clean = raw => {
    if (!Array.isArray(raw)) return [[0,0],[1,1]];
    let pts = raw.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map(p => [clamp(p[0],0,1),clamp(p[1],0,1)]).sort((a,b) => a[0]-b[0]).slice(0,16);
    const out = [];
    for (const p of pts) if (!out.length || p[0]-out[out.length-1][0] > 1e-4) out.push(p);
    if (!out.length || out[0][0] > 0) out.unshift([0,out.length ? out[0][1] : 0]);
    if (out[out.length-1][0] < 1) out.push([1,out[out.length-1][1]]);
    if (out.length < 2) return [[0,0],[1,1]];
    out[0][0] = 0; out[out.length-1][0] = 1;
    return out;
  };
  const normalize = raw => { const o = {}; for (const c of CHANNELS) o[c] = clean(raw?.[c]); return o; };
  const isIdentity = c => CHANNELS.every(k => { const p = c?.[k]; return !p || (p.length === 2 && p[0][0] === 0 && p[0][1] === 0 && p[1][0] === 1 && p[1][1] === 1); });
  /* Fritsch-Carlson monotone cubic through the points -> Uint8Array(256) */
  function table(points) {
    const p = clean(points), n = p.length, h = [], d = [], m = new Array(n);
    for (let i = 0; i < n-1; i++) { h[i] = p[i+1][0]-p[i][0]; d[i] = (p[i+1][1]-p[i][1])/h[i]; }
    m[0] = d[0]; m[n-1] = d[n-2];
    for (let i = 1; i < n-1; i++) m[i] = d[i-1]*d[i] <= 0 ? 0 : (d[i-1]+d[i])/2;
    for (let i = 0; i < n-1; i++) {
      if (d[i] === 0) { m[i] = m[i+1] = 0; continue; }
      const a = m[i]/d[i], b = m[i+1]/d[i], s = a*a+b*b;
      if (s > 9) { const t = 3/Math.sqrt(s); m[i] = t*a*d[i]; m[i+1] = t*b*d[i]; }
    }
    const t8 = new Uint8Array(256); let seg = 0;
    for (let i = 0; i < 256; i++) {
      const x = i/255; while (seg < n-2 && x > p[seg+1][0]) seg++;
      const x0 = p[seg][0], u = clamp((x-x0)/h[seg],0,1), u2 = u*u, u3 = u2*u;
      const y = (2*u3-3*u2+1)*p[seg][1]+(u3-2*u2+u)*h[seg]*m[seg]+(-2*u3+3*u2)*p[seg+1][1]+(u3-u2)*h[seg]*m[seg+1];
      t8[i] = Math.round(clamp(y,0,1)*255);
    }
    return t8;
  }
  /* the three per-channel lookup tables (master folded in) */
  function tables(curves) {
    const c = normalize(curves), M = table(c.rgb), R = table(c.r), G = table(c.g), B = table(c.b), out = [new Uint8Array(256),new Uint8Array(256),new Uint8Array(256)];
    for (let i = 0; i < 256; i++) { out[0][i] = R[M[i]]; out[1][i] = G[M[i]]; out[2][i] = B[M[i]]; }
    return out;
  }
  /* apply to RGBA pixels. `src` and `dst` may be the same array. Returns dst. */
  function apply(src,curves,dst = new Uint8ClampedArray(src.length)) {
    const [R,G,B] = tables(curves);
    for (let i = 0; i < src.length; i += 4) { dst[i] = R[src[i]]; dst[i+1] = G[src[i+1]]; dst[i+2] = B[src[i+2]]; dst[i+3] = src[i+3]; }
    return dst;
  }

  /* ---- editor: a square curve widget. The same one serves the layer inspector and the graph inspector. ---- */
  const NS = 'http://www.w3.org/2000/svg';
  function editor(host,{value,onLive,onCommit,channel = 'rgb'}) {
    const S = 200, pad = 10, inner = S-pad*2;
    let c = normalize(value), ch = channel, drag = -1, before = null;
    const tabs = document.createElement('div'); tabs.className = 'curve-tabs'; tabs.setAttribute('role','group'); tabs.setAttribute('aria-label','Curve channel');
    const svg = document.createElementNS(NS,'svg'); svg.setAttribute('viewBox',`0 0 ${S} ${S}`); svg.setAttribute('class','curve-svg'); svg.setAttribute('role','application');
    svg.setAttribute('aria-label','Curve. Tap to add a point, drag to move, double-tap a point to remove it. Arrow keys move the selected point.'); svg.tabIndex = 0;
    const px = x => pad+x*inner, py = y => pad+(1-y)*inner, ux = X => clamp((X-pad)/inner,0,1), uy = Y => clamp(1-(Y-pad)/inner,0,1);
    let selected = 0;
    const colour = {rgb:'#e9e5db',r:'#ff6b5e',g:'#6bd36f',b:'#6aa7ff'};
    const pts = () => c[ch];
    const note = document.createElement('p'); note.className = 'muted compact curve-note';
    function paint() {
      svg.replaceChildren();
      const bg = document.createElementNS(NS,'rect'); bg.setAttribute('x',pad); bg.setAttribute('y',pad); bg.setAttribute('width',inner); bg.setAttribute('height',inner); bg.setAttribute('class','curve-bg'); svg.append(bg);
      for (let i = 1; i < 4; i++) for (const [a,b,cc,d] of [[px(i/4),pad,px(i/4),pad+inner],[pad,py(i/4),pad+inner,py(i/4)]]) { const l = document.createElementNS(NS,'line'); l.setAttribute('x1',a); l.setAttribute('y1',b); l.setAttribute('x2',cc); l.setAttribute('y2',d); l.setAttribute('class','curve-grid'); svg.append(l); }
      const diag = document.createElementNS(NS,'line'); diag.setAttribute('x1',px(0)); diag.setAttribute('y1',py(0)); diag.setAttribute('x2',px(1)); diag.setAttribute('y2',py(1)); diag.setAttribute('class','curve-grid diag'); svg.append(diag);
      const t = table(pts()), path = document.createElementNS(NS,'path'); let dstr = '';
      for (let i = 0; i < 256; i += 4) dstr += (i ? 'L' : 'M')+px(i/255).toFixed(1)+' '+py(t[i]/255).toFixed(1); dstr += 'L'+px(1)+' '+py(t[255]/255).toFixed(1);
      path.setAttribute('d',dstr); path.setAttribute('class','curve-line'); path.setAttribute('stroke',colour[ch]); svg.append(path);
      pts().forEach((p,i) => { const k = document.createElementNS(NS,'circle'); k.setAttribute('cx',px(p[0])); k.setAttribute('cy',py(p[1])); k.setAttribute('r',i === selected ? 7 : 5.5); k.setAttribute('class','curve-pt'+(i === selected ? ' sel' : '')); k.dataset.i = i; svg.append(k);
        const hit = document.createElementNS(NS,'circle'); hit.setAttribute('cx',px(p[0])); hit.setAttribute('cy',py(p[1])); hit.setAttribute('r',22); hit.setAttribute('fill','transparent'); hit.dataset.i = i; hit.dataset.hit = '1'; svg.append(hit); });
      const p = pts()[selected]; note.textContent = p ? `Point ${selected+1} of ${pts().length}: in ${Math.round(p[0]*255)}, out ${Math.round(p[1]*255)}` : '';
    }
    const at = e => { const r = svg.getBoundingClientRect(), k = S/r.width; return [ux((e.clientX-r.left)*k),uy((e.clientY-r.top)*k)]; };
    const set = (next,commit) => { c[ch] = clean(next); onLive?.(normalize(c)); if (commit) { onCommit?.(normalize(c),before); before = null; } paint(); };
    let lastTap = {t:0,i:-2};
    svg.addEventListener('pointerdown',e => {
      e.preventDefault(); svg.focus({preventScroll:true}); try { svg.setPointerCapture(e.pointerId); } catch {}
      before = JSON.parse(JSON.stringify(normalize(c)));
      const hit = e.target.dataset?.i !== undefined ? +e.target.dataset.i : -1;
      if (hit >= 0) {
        const now = performance.now(), end = hit === 0 || hit === pts().length-1;
        if (lastTap.i === hit && now-lastTap.t < 380 && !end) { const next = pts().filter((_,i) => i !== hit); selected = Math.max(0,hit-1); set(next,true); lastTap = {t:0,i:-2}; return; }
        lastTap = {t:now,i:hit}; selected = hit; drag = hit; paint(); return;
      }
      if (pts().length >= 16) { note.textContent = 'A curve can have up to 16 points.'; before = null; return; }
      const [x,y] = at(e), next = [...pts(),[x,y]].sort((a,b) => a[0]-b[0]); selected = next.findIndex(p => p[0] === x); drag = selected; set(next,false);
    });
    svg.addEventListener('pointermove',e => {
      if (drag < 0) return; const [x,y] = at(e), list = pts().map(p => [...p]), last = list.length-1;
      const lo = drag === 0 ? 0 : list[drag-1][0]+.004, hi = drag === last ? 1 : list[drag+1][0]-.004;
      list[drag] = [drag === 0 ? 0 : drag === last ? 1 : clamp(x,lo,hi),y]; set(list,false);
    });
    const up = () => { if (drag >= 0) { drag = -1; onCommit?.(normalize(c),before); before = null; } };
    svg.addEventListener('pointerup',up); svg.addEventListener('pointercancel',up);
    svg.addEventListener('keydown',e => {
      const list = pts().map(p => [...p]), p = list[selected]; if (!p) return; const step = e.shiftKey ? .05 : .01;
      if (e.key === 'ArrowUp') p[1] = clamp(p[1]+step,0,1); else if (e.key === 'ArrowDown') p[1] = clamp(p[1]-step,0,1);
      else if (e.key === 'ArrowRight' && selected > 0 && selected < list.length-1) p[0] = clamp(p[0]+step,0,list[selected+1][0]-.004);
      else if (e.key === 'ArrowLeft' && selected > 0 && selected < list.length-1) p[0] = clamp(p[0]-step,list[selected-1][0]+.004,1);
      else if (e.key === 'Tab' && !e.shiftKey && selected < list.length-1) { selected++; paint(); e.preventDefault(); return; }
      else if (e.key === 'Tab' && e.shiftKey && selected > 0) { selected--; paint(); e.preventDefault(); return; }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selected > 0 && selected < list.length-1) { before = JSON.parse(JSON.stringify(normalize(c))); list.splice(selected,1); selected--; set(list,true); e.preventDefault(); return; }
      else return;
      e.preventDefault(); before = before || JSON.parse(JSON.stringify(normalize(c))); set(list,false); clearTimeout(up.t); up.t = setTimeout(() => { onCommit?.(normalize(c),before); before = null; },400);
    });
    for (const k of CHANNELS) { const b = document.createElement('button'); b.type = 'button'; b.textContent = k.toUpperCase(); b.setAttribute('aria-pressed',String(k === ch)); b.onclick = () => { ch = k; selected = 0; for (const x of tabs.children) x.setAttribute('aria-pressed',String(x.textContent === k.toUpperCase())); paint(); }; tabs.append(b); }
    const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = 'Reset'; reset.className = 'curve-reset';
    reset.onclick = () => { before = JSON.parse(JSON.stringify(normalize(c))); c = identity(); selected = 0; onLive?.(normalize(c)); onCommit?.(normalize(c),before); before = null; paint(); };
    tabs.append(reset);
    const box = document.createElement('div'); box.className = 'curve-box'; box.append(tabs,svg,note); host.append(box); paint();
    return {el:box,set(v) { c = normalize(v); selected = Math.min(selected,pts().length-1); paint(); }};
  }
  return {CHANNELS,identity,normalize,isIdentity,table,tables,apply,editor};
})();
