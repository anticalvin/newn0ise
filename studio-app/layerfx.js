'use strict';
/* Layer styles and layer masks: the data model only (no DOM, so it is validated and tested headless).
   A layer may carry  l.style = {shadow?, glow?, stroke?, overlay?}  and  l.mask = {kind, ...}. Both are optional and non-destructive: the picture is untouched,
   render.js applies them when it composites. Sizes are in artboard pixels. Unknown keys are dropped and every number is clamped, so a hand-edited project cannot break the renderer. */
const StudioLayerFx = (() => {
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const num = (v,d,a,b) => Number.isFinite(v) ? clamp(v,a,b) : d;
  const col = (v,d) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d;
  const DEFAULTS = {
    shadow:{color:'#000000',opacity:55,x:10,y:12,blur:18},
    glow:{color:'#ffffff',opacity:80,blur:24},
    stroke:{color:'#ffffff',opacity:100,width:6},
    overlay:{color:'#ff3b30',opacity:100}
  };
  const LABEL = {shadow:'Drop shadow',glow:'Outer glow',stroke:'Outline',overlay:'Colour overlay'};
  const KEYS = Object.keys(DEFAULTS);
  const LIMITS = {x:[-500,500],y:[-500,500],blur:[0,200],width:[0,80],opacity:[0,100]};
  function one(kind,raw) {
    if (!raw || typeof raw !== 'object') return null;
    const d = DEFAULTS[kind], out = {};
    for (const k of Object.keys(d)) out[k] = k === 'color' ? col(raw[k],d[k]) : num(raw[k],d[k],...LIMITS[k]);
    return out;
  }
  /* returns a clean style object, or null when nothing is set */
  function normalizeStyle(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const out = {};
    for (const k of KEYS) { const v = one(k,raw[k]); if (v) out[k] = v; }
    return Object.keys(out).length ? out : null;
  }
  const hasStyle = l => !!l?.style && KEYS.some(k => l.style[k]);
  /* turn one effect on (with defaults) or off; returns a new style object or undefined when empty */
  function setEffect(style,kind,on) {
    const next = {...(style || {})};
    if (on) next[kind] = {...DEFAULTS[kind],...(next[kind] || {})}; else delete next[kind];
    return Object.keys(next).length ? next : undefined;
  }
  function setParam(style,kind,key,value) {
    if (!style?.[kind] || !(key in DEFAULTS[kind])) return style;
    const next = {...style,[kind]:{...style[kind]}};
    next[kind][key] = key === 'color' ? col(value,style[kind].color) : num(Number(value),style[kind][key],...LIMITS[key]);
    return next;
  }
  /* how far the styles can reach beyond the layer's own pixels, in artboard px: the renderer pads its surface by this much */
  function reach(style) {
    if (!style) return 0;
    let r = 0;
    if (style.shadow) r = Math.max(r,Math.hypot(style.shadow.x,style.shadow.y)+style.shadow.blur*2);
    if (style.glow) r = Math.max(r,style.glow.blur*2);
    if (style.stroke) r = Math.max(r,style.stroke.width);
    return Math.ceil(r);
  }

  /* ---- masks ---- */
  const MASK_KINDS = ['rect','ellipse','gradient','layer','bitmap'];
  const point = (v,d) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) ? v.map(n => clamp(n,-16384,16384)) : d;
  function normalizeMask(raw) {
    if (!raw || typeof raw !== 'object' || !MASK_KINDS.includes(raw.kind)) return null;
    const m = {kind:raw.kind,invert:raw.invert === true};
    if (m.kind === 'rect' || m.kind === 'ellipse') {
      m.x = num(raw.x,0,-16384,16384); m.y = num(raw.y,0,-16384,16384);
      m.w = num(raw.w,400,1,16384); m.h = num(raw.h,400,1,16384); m.feather = num(raw.feather,0,0,2000);
    } else if (m.kind === 'gradient') {
      m.from = point(raw.from,[0,-200]); m.to = point(raw.to,[0,200]);
    } else if (m.kind === 'layer') {
      if (typeof raw.ref !== 'string' || !raw.ref) return null;
      m.ref = raw.ref.slice(0,80); m.channel = raw.channel === 'luma' ? 'luma' : 'alpha';
    } else if (m.kind === 'bitmap') {
      if (typeof raw.src !== 'string' || !/^data:image\/png;base64,[a-z0-9+/=]+$/i.test(raw.src)) return null;
      m.src = raw.src;
    }
    return m;
  }
  /* A layer mask is a stable link to another picture's source pixels. Both the
     inspector and the command registry use the same rules. Old projects retain
     their references; invalid/missing links can be repaired or removed by name. */
  const canMask = l => !!l && !l.locked && !['background','group','adjustment','crt'].includes(l.type);
  function maskRefusal(layers,target,ref) {
    const src = layers.find(l => l.id === ref);
    if (!target || !layers.some(l => l.id === target.id)) return 'Choose a layer to mask.';
    if (!src) return 'The source layer is missing.';
    if (src.id === target.id) return 'A layer cannot mask itself.';
    if (['background','group','adjustment','crt'].includes(src.type)) return 'Choose a picture layer as the mask source.';
    const seen = new Set([target.id]);
    let cursor = src;
    while (cursor) {
      if (seen.has(cursor.id)) return 'That source would create a circular mask link.';
      seen.add(cursor.id);
      cursor = cursor.mask?.kind === 'layer' ? layers.find(l => l.id === cursor.mask.ref) : null;
    }
    return '';
  }
  function maskLinkInfo(layers,target) {
    if (target?.mask?.kind !== 'layer') return null;
    const source = layers.find(l => l.id === target.mask.ref), reason = maskRefusal(layers,target,target.mask.ref);
    return {source,status:!source ? 'missing' : reason ? 'invalid' : 'linked',reason};
  }
  /* a starting mask for the artboard, centred, covering the middle of it */
  function newMask(kind,w,h) {
    const rect = {x:w*.2,y:h*.2,w:w*.6,h:h*.6,feather:Math.round(Math.min(w,h)*.02)};
    if (kind === 'rect' || kind === 'ellipse') return {kind,invert:false,...rect};
    if (kind === 'gradient') return {kind,invert:false,from:[w/2,h*.35],to:[w/2,h*.75]};
    return null;
  }
  /* per-pixel coverage 0..1 of a vector mask at artboard point (px,py); used by tests and the (small-surface) renderer fallback */
  function coverage(m,px,py) {
    let a;
    if (m.kind === 'rect' || m.kind === 'ellipse') {
      let d;                                   /* signed distance inside the shape: positive inside */
      if (m.kind === 'rect') d = Math.min(px-m.x,m.x+m.w-px,py-m.y,m.y+m.h-py);
      else { const rx = m.w/2,ry = m.h/2,nx = (px-(m.x+rx))/rx,ny = (py-(m.y+ry))/ry; d = (1-Math.hypot(nx,ny))*Math.min(rx,ry); }
      a = m.feather > 0 ? clamp(.5+d/m.feather,0,1) : (d >= 0 ? 1 : 0);
    } else if (m.kind === 'gradient') {
      const [x0,y0] = m.from,[x1,y1] = m.to,dx = x1-x0,dy = y1-y0,len2 = dx*dx+dy*dy || 1;
      a = 1-clamp(((px-x0)*dx+(py-y0)*dy)/len2,0,1);
    } else return 1;
    return m.invert ? 1-a : a;
  }
  return {DEFAULTS,LABEL,KEYS,MASK_KINDS,normalizeStyle,hasStyle,setEffect,setParam,reach,normalizeMask,canMask,maskRefusal,maskLinkInfo,newMask,coverage};
})();
