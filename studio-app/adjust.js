'use strict';
/* ADJUSTMENTS: one catalogue, one set of parameter definitions, one piece of colour maths per adjustment.
   The Layers inspector (adjustment layers) and the Graph editor (nodes) both read this file, so a setting means the same thing in
   both places and the same numbers give the same pixels. Add an adjustment by adding an entry to DEFS; plugins use register().

   A definition: {label, params:[{k,label,min,max,def,step,unit,t:'num'} | {k,t:'curve'} | {k,t:'lut'}], apply(px,params)}.
   Pixel maths works on sRGB-encoded 8-bit RGBA, in place, and never touches alpha.
   control() builds the shared touch-friendly control: slider + exact numeric entry + range + unit + reset.
   Depends on curves.js (Curves) and, for Color lookup, looks.js (StudioLooks.lutApply) and lutlib.js (the film LUT library). */
const StudioAdjust = (() => {
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const finite = (v,def,min,max,step = 0) => Number.isFinite(v) ? (step >= 1 ? Math.round(clamp(v,min,max)) : clamp(v,min,max)) : def;
  const num = (k,label,min,max,def,step = 1,unit = '') => ({k,label,min,max,def,step,unit,t:'num'});
  const LUT_NONE = 'Neutral (identity)';
  const lutNames = () => typeof StudioLutLib !== 'undefined' ? StudioLutLib.list.map(e => e.name) : [LUT_NONE];

  const DEFS = {
    levels: {label:'Levels',params:[num('black','Black point',0,254,0),num('gamma','Gamma',.1,4,1,.01),num('white','White point',1,255,255)],
      apply(px,p) {
        const t = new Uint8Array(256), span = Math.max(1,p.white-p.black);
        for (let i = 0; i < 256; i++) t[i] = clamp(Math.pow(clamp((i-p.black)/span,0,1),1/p.gamma)*255,0,255);
        for (let i = 0; i < px.length; i += 4) { px[i] = t[px[i]]; px[i+1] = t[px[i+1]]; px[i+2] = t[px[i+2]]; }
      }},
    threshold: {label:'Threshold',params:[num('level','Level',0,255,128)],
      apply(px,p) {
        for (let i = 0; i < px.length; i += 4) { const v = Math.round(.2126*px[i]+.7152*px[i+1]+.0722*px[i+2]) >= p.level ? 255 : 0; px[i] = px[i+1] = px[i+2] = v; }
      }},
    posterize: {label:'Posterize',params:[num('levels','Levels',2,32,4)],
      apply(px,p) {
        const t = new Uint8Array(256);
        for (let i = 0; i < 256; i++) t[i] = Math.round(Math.round(i/255*(p.levels-1))/(p.levels-1)*255);
        for (let i = 0; i < px.length; i += 4) { px[i] = t[px[i]]; px[i+1] = t[px[i+1]]; px[i+2] = t[px[i+2]]; }
      }},
    curves: {label:'Curves',params:[{k:'curves',label:'Curve',t:'curve'}],
      apply(px,p) { StudioCurves.apply(px,p.curves,px); }},
    /* Color lookup: a .cube 3D LUT, either one of the built-in film looks (by name) or a loaded file (kept as text in `lut`). */
    lut: {label:'Color lookup',params:[{k:'lut',label:'Look',t:'lut'},num('amount','Amount',0,100,100,1,'%')],
      apply(px,p) { const cube = p.lut?.cube; if (!cube || p.amount <= 0) return; StudioLooks.lutApply(px,cube,p.amount/100); }}
  };
  const plugins = new Map();   /* id -> definition registered by a plugin (see register) */
  const all = () => Object.assign({},DEFS,Object.fromEntries(plugins));
  const def = kind => all()[kind];
  const kinds = () => Object.keys(all());

  const defaults = kind => {
    const d = def(kind), o = {};
    if (!d) return o;
    for (const p of d.params) o[p.k] = p.t === 'num' ? p.def : p.t === 'curve' ? StudioCurves.identity() : undefined;
    if (kind === 'lut') o.lut = {name:LUT_NONE,cube:StudioLutLib.cube(LUT_NONE)};
    return o;
  };
  const maxCube = 3e6;
  function normalize(kind,raw) {
    const d = def(kind), out = {};
    if (!d) return out;
    raw = raw && typeof raw === 'object' ? raw : {};
    for (const p of d.params) {
      if (p.t === 'num') out[p.k] = finite(raw[p.k],p.def,p.min,p.max,p.step);
      else if (p.t === 'curve') out[p.k] = StudioCurves.normalize(raw[p.k]);
      else if (p.t === 'lut' && raw[p.k] && typeof raw[p.k].cube === 'string' && raw[p.k].cube.length < maxCube) {
        /* an unreadable cube is kept as the user's own data; rendering reports it instead of dropping it */
        out[p.k] = {name:String(raw[p.k].name || 'LUT').slice(0,80),cube:raw[p.k].cube};
      }
    }
    if (kind === 'levels') out.white = Math.max(out.black+1,out.white);
    if (kind === 'lut' && !out.lut) out.lut = defaults('lut').lut;
    return out;
  }
  const isIdentity = (kind,params) => {
    const d = defaults(kind), p = normalize(kind,params);
    if (kind === 'curves') return StudioCurves.isIdentity(p.curves);
    if (kind === 'lut') return p.amount <= 0 || p.lut.name === LUT_NONE;
    return Object.keys(d).every(k => p[k] === d[k]);
  };
  /* apply an adjustment to RGBA pixels in place; amount (0..1) mixes with the original. Returns px. */
  function apply(kind,px,params,amount = 1) {
    const d = def(kind); if (!d || amount <= 0) return px;
    const p = normalize(kind,params), src = amount < 1 ? new Uint8ClampedArray(px) : null;
    d.apply(px,p);
    if (src) for (let i = 0; i < px.length; i += 4) for (let k = 0; k < 3; k++) px[i+k] = src[i+k]+(px[i+k]-src[i+k])*amount;
    return px;
  }

  /* Plugin path: a plugin adds an adjustment by registering a definition. Only numeric parameters are allowed so Studio can build the
     controls itself; `apply` is a pure function of pixels and parameters. See docs/STUDIO_PLUGINS.md. */
  function register(id,definition) {
    if (!/^[a-z][a-z0-9_.-]{1,40}$/.test(id) || Object.hasOwn(DEFS,id)) throw Error('Choose a unique adjustment id.');
    if (!definition || typeof definition.apply !== 'function' || !Array.isArray(definition.params) || definition.params.some(p => p.t && p.t !== 'num')) throw Error('An adjustment needs numeric params and an apply function.');
    plugins.set(id,{label:String(definition.label || id).slice(0,40),params:definition.params.map(p => num(p.k,p.label,p.min,p.max,p.def,p.step,p.unit)),apply:definition.apply});
  }

  /* ---- image mode: a document-level final stage, not a change to any layer ----
     rgb: untouched. gray: Rec. 709 luma of the sRGB values. bitmap: luma >= level becomes white, else black.
     Alpha is kept. Layers keep their colours, vectors and settings, so switching back to RGB restores the picture exactly. */
  const MODES = {rgb:'RGB',gray:'Grayscale',bitmap:'Bitmap (black and white)'};
  function applyMode(px,doc) {
    const m = doc?.mode; if (m !== 'gray' && m !== 'bitmap') return px;
    const level = Number.isFinite(doc.bitmap?.level) ? doc.bitmap.level : 128;
    for (let i = 0; i < px.length; i += 4) {
      const y = Math.round(.2126*px[i]+.7152*px[i+1]+.0722*px[i+2]), v = m === 'gray' ? y : (y >= level ? 255 : 0);
      px[i] = px[i+1] = px[i+2] = v;
    }
    return px;
  }

  /* ---- shared control ---- */
  const fmt = (v,step) => String(step < 1 ? Math.round(v*100)/100 : Math.round(v));
  /* opts: {value, disabled, onLive(v), onCommit(v)}. onLive fires while dragging or typing; onCommit fires once, on release or Enter. */
  function control(p,{value,disabled = false,onLive,onCommit}) {
    const el = document.createElement('div'); el.className = 'adjctl';
    const head = document.createElement('div'); head.className = 'adjctl-head';
    const label = document.createElement('span'); label.className = 'fieldlabel'; label.textContent = p.label;
    const range = document.createElement('span'); range.className = 'adjctl-range muted'; range.textContent = fmt(p.min,p.step)+' to '+fmt(p.max,p.step)+(p.unit ? ' '+p.unit : '');
    const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'adjctl-reset'; reset.textContent = 'Reset'; reset.setAttribute('aria-label','Reset '+p.label+' to '+fmt(p.def,p.step));
    head.append(label,range,reset);
    const row = document.createElement('div'); row.className = 'adjctl-row';
    const slider = document.createElement('input'); slider.type = 'range'; slider.className = 'slider'; slider.min = p.min; slider.max = p.max; slider.step = p.step; slider.setAttribute('aria-label',p.label);
    const field = document.createElement('input'); field.type = 'number'; field.className = 'field adjctl-num'; field.min = p.min; field.max = p.max; field.step = p.step; field.inputMode = 'decimal'; field.setAttribute('aria-label',p.label+' value');
    row.append(slider,field); el.append(head,row);
    let current = value;
    const show = v => { current = v; slider.value = v; if (document.activeElement !== field) field.value = fmt(v,p.step); reset.disabled = disabled || v === p.def; };
    slider.disabled = field.disabled = disabled;
    show(value);
    slider.addEventListener('input',() => { const v = clamp(slider.valueAsNumber,p.min,p.max); show(v); field.value = fmt(v,p.step); onLive?.(v); });
    slider.addEventListener('change',() => onCommit?.(current));
    const enter = () => {
      const v = field.valueAsNumber;
      if (!Number.isFinite(v)) { field.value = fmt(current,p.step); return; }
      const next = clamp(v,p.min,p.max); show(next); field.value = fmt(next,p.step);
      if (next !== value) { onLive?.(next); onCommit?.(next); value = next; }
    };
    field.addEventListener('change',enter);
    field.addEventListener('keydown',e => { if (e.key === 'Enter') { e.preventDefault(); field.blur(); } });
    reset.onclick = () => { show(p.def); onLive?.(p.def); onCommit?.(p.def); value = p.def; };
    slider.addEventListener('change',() => { value = current; });
    return {el,set:show};
  }
  return {MODES,applyMode,defs:DEFS,def,kinds,defaults,normalize,isIdentity,apply,register,control,num,LUT_NONE,lutNames};
})();
