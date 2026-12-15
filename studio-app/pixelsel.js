'use strict';
/* Pixel selections: a coverage plane (0..255) at a working resolution, plus the operations a selection needs (shapes, magic wand, combine, invert,
   feather, grow, shrink, outline). Pure arrays, no DOM, so it is tested headless. A selection is {w,h,a:Uint8Array(w*h)}.
   Coordinates are plane pixels; the app maps artboard points onto the plane. */
const StudioPixelSel = (() => {
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const create = (w,h) => ({w:Math.max(1,w|0),h:Math.max(1,h|0),a:new Uint8Array(Math.max(1,w|0)*Math.max(1,h|0))});
  const copy = s => ({w:s.w,h:s.h,a:s.a.slice()});
  const isEmpty = s => { for (let i = 0; i < s.a.length; i++) if (s.a[i]) return false; return true; };
  function fromRect(w,h,x0,y0,x1,y1) {
    const s = create(w,h), ax = Math.min(x0,x1), bx = Math.max(x0,x1), ay = Math.min(y0,y1), by = Math.max(y0,y1);
    for (let y = clamp(Math.floor(ay),0,s.h); y < clamp(Math.ceil(by),0,s.h); y++) for (let x = clamp(Math.floor(ax),0,s.w); x < clamp(Math.ceil(bx),0,s.w); x++) s.a[y*s.w+x] = 255;
    return s;
  }
  function fromEllipse(w,h,x0,y0,x1,y1) {
    const s = create(w,h), cx = (x0+x1)/2, cy = (y0+y1)/2, rx = Math.abs(x1-x0)/2, ry = Math.abs(y1-y0)/2;
    if (rx < .5 || ry < .5) return s;
    for (let y = clamp(Math.floor(cy-ry),0,s.h); y < clamp(Math.ceil(cy+ry),0,s.h); y++) for (let x = clamp(Math.floor(cx-rx),0,s.w); x < clamp(Math.ceil(cx+rx),0,s.w); x++) {
      const nx = (x+.5-cx)/rx, ny = (y+.5-cy)/ry; if (nx*nx+ny*ny <= 1) s.a[y*s.w+x] = 255;
    }
    return s;
  }
  /* even-odd fill of a closed polygon [[x,y],...] sampled at pixel centres */
  function fromPolygon(w,h,pts) {
    const s = create(w,h); if (!pts || pts.length < 3) return s;
    for (let y = 0; y < s.h; y++) {
      const yc = y+.5, xs = [];
      for (let i = 0,j = pts.length-1; i < pts.length; j = i++) {
        const [xi,yi] = pts[i],[xj,yj] = pts[j];
        if ((yi > yc) !== (yj > yc)) xs.push(xi+(yc-yi)*(xj-xi)/(yj-yi));
      }
      xs.sort((p,q) => p-q);
      for (let k = 0; k+1 < xs.length; k += 2) for (let x = clamp(Math.ceil(xs[k]-.5),0,s.w); x < clamp(Math.ceil(xs[k+1]-.5),0,s.w); x++) s.a[y*s.w+x] = 255;
    }
    return s;
  }
  /* magic wand on RGBA data (w*h*4). tolerance 0..100 maps to a per-channel distance of up to 255; alpha counts as a channel.
     contiguous: flood from the point through 4-neighbours; otherwise every matching pixel in the plane. */
  function wand(rgba,w,h,x,y,tolerance = 20,contiguous = true) {
    const s = create(w,h); x = Math.floor(x); y = Math.floor(y);
    if (x < 0 || y < 0 || x >= w || y >= h) return s;
    const lim = clamp(tolerance,0,100)*2.55, o = (y*w+x)*4, r = rgba[o],g = rgba[o+1],b = rgba[o+2],al = rgba[o+3];
    const match = i => { const k = i*4; return Math.abs(rgba[k]-r) <= lim && Math.abs(rgba[k+1]-g) <= lim && Math.abs(rgba[k+2]-b) <= lim && Math.abs(rgba[k+3]-al) <= lim; };
    if (!contiguous) { for (let i = 0; i < w*h; i++) if (match(i)) s.a[i] = 255; return s; }
    const stack = new Int32Array(w*h); let sp = 0; stack[sp++] = y*w+x; s.a[y*w+x] = 255;
    while (sp) {
      const i = stack[--sp], px = i%w, py = (i-px)/w;
      if (px > 0 && !s.a[i-1] && match(i-1)) { s.a[i-1] = 255; stack[sp++] = i-1; }
      if (px < w-1 && !s.a[i+1] && match(i+1)) { s.a[i+1] = 255; stack[sp++] = i+1; }
      if (py > 0 && !s.a[i-w] && match(i-w)) { s.a[i-w] = 255; stack[sp++] = i-w; }
      if (py < h-1 && !s.a[i+w] && match(i+w)) { s.a[i+w] = 255; stack[sp++] = i+w; }
    }
    return s;
  }
  /* mode: replace | add | subtract | intersect */
  function combine(base,next,mode = 'replace') {
    if (!base || mode === 'replace' || base.w !== next.w || base.h !== next.h) return copy(next);
    const out = create(base.w,base.h);
    for (let i = 0; i < out.a.length; i++) {
      const p = base.a[i], q = next.a[i];
      out.a[i] = mode === 'add' ? Math.max(p,q) : mode === 'subtract' ? Math.round(p*(255-q)/255) : Math.min(p,q);
    }
    return out;
  }
  function invert(s) { const o = create(s.w,s.h); for (let i = 0; i < o.a.length; i++) o.a[i] = 255-s.a[i]; return o; }
  function bounds(s) {
    let x0 = s.w,y0 = s.h,x1 = -1,y1 = -1;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.a[y*s.w+x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x1 < 0 ? null : {x0,y0,x1:x1+1,y1:y1+1};
  }
  /* box blur, radius in plane pixels, two passes of a separable running sum: a close match for a gaussian feather */
  function feather(s,r) {
    r = Math.round(clamp(r,0,200)); if (!r) return copy(s);
    let cur = s.a, tmp = new Float32Array(s.a.length);
    const w = s.w,h = s.h, d = r*2+1;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) {                                  /* horizontal */
        let sum = 0; const row = y*w;
        for (let x = -r; x <= r; x++) sum += cur[row+clamp(x,0,w-1)];
        for (let x = 0; x < w; x++) { tmp[row+x] = sum/d; sum += cur[row+clamp(x+r+1,0,w-1)]-cur[row+clamp(x-r,0,w-1)]; }
      }
      const out = new Float32Array(cur.length);
      for (let x = 0; x < w; x++) {                                    /* vertical */
        let sum = 0;
        for (let y = -r; y <= r; y++) sum += tmp[clamp(y,0,h-1)*w+x];
        for (let y = 0; y < h; y++) { out[y*w+x] = sum/d; sum += tmp[clamp(y+r+1,0,h-1)*w+x]-tmp[clamp(y-r,0,h-1)*w+x]; }
      }
      cur = out;
    }
    const o = create(w,h); for (let i = 0; i < o.a.length; i++) o.a[i] = Math.round(clamp(cur[i],0,255)); return o;
  }
  /* grow (dilate) or shrink (erode) by n pixels with a square kernel */
  function morph(s,n,grow) {
    n = Math.round(clamp(n,0,200)); if (!n) return copy(s);
    const w = s.w,h = s.h; let cur = s.a;
    const pick = grow ? Math.max : Math.min, edge = grow ? 0 : 255;
    for (let pass = 0; pass < n; pass++) {
      const t = new Uint8Array(cur.length), o = new Uint8Array(cur.length);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y*w+x; t[i] = pick(cur[i],x > 0 ? cur[i-1] : edge,x < w-1 ? cur[i+1] : edge); }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y*w+x; o[i] = pick(t[i],y > 0 ? t[i-w] : edge,y < h-1 ? t[i+w] : edge); }
      cur = o;
    }
    return {w,h,a:cur};
  }
  const grow = (s,n) => morph(s,n,true), shrink = (s,n) => morph(s,n,false);
  /* the boundary between selected (>=128) and unselected cells as unit-grid segments [x1,y1,x2,y2], with straight runs merged: what the marching ants follow */
  function outline(s) {
    const on = (x,y) => x >= 0 && y >= 0 && x < s.w && y < s.h && s.a[y*s.w+x] >= 128, out = [];
    for (let y = 0; y <= s.h; y++) {
      let x0 = -1;
      for (let x = 0; x <= s.w; x++) {
        const edge = x < s.w && on(x,y) !== on(x,y-1);
        if (edge && x0 < 0) x0 = x; else if (!edge && x0 >= 0) { out.push([x0,y,x,y]); x0 = -1; }
      }
    }
    for (let x = 0; x <= s.w; x++) {
      let y0 = -1;
      for (let y = 0; y <= s.h; y++) {
        const edge = y < s.h && on(x,y) !== on(x-1,y);
        if (edge && y0 < 0) y0 = y; else if (!edge && y0 >= 0) { out.push([x,y0,x,y]); y0 = -1; }
      }
    }
    return out;
  }
  /* RGBA bytes (white with the coverage as alpha), ready for ImageData */
  function toRGBA(s) { const d = new Uint8ClampedArray(s.w*s.h*4); for (let i = 0; i < s.a.length; i++) { d[i*4] = d[i*4+1] = d[i*4+2] = 255; d[i*4+3] = s.a[i]; } return d; }
  /* the other way: read alpha from RGBA bytes */
  function fromRGBA(rgba,w,h) { const s = create(w,h); for (let i = 0; i < s.a.length; i++) s.a[i] = rgba[i*4+3]; return s; }
  /* working size for an artboard: the long side is capped, so wand and feather stay quick on a phone */
  function planeSize(w,h,cap = 1024) { const k = Math.min(1,cap/Math.max(w,h)); return [Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k))]; }
  return {create,copy,isEmpty,fromRect,fromEllipse,fromPolygon,wand,combine,invert,bounds,feather,grow,shrink,outline,toRGBA,fromRGBA,planeSize};
})();
