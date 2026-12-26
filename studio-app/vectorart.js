'use strict';
/* Draws what plain fabric objects cannot: live shapes, strokes that sit inside or outside, arrow ends, width profiles, gradient and pattern fills, and text on a curve.
   Every object here answers the same few calls a fabric object does (render, getCoords, toSVG, containsPoint, width, height), so render.js treats them alike. */
function createVectorArt({Path,FabricText}) {
  const Kit = StudioKit, CLASSIC = ['rectangle','ellipse','triangle'], rad = d => d*Math.PI/180;
  const rgba = s => { const n = parseInt(s.color.slice(1),16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${(s.opacity ?? 100)/100})`; };
  const esc = t => String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const d = g => { const f = v => Math.round(v*1000)/1000; let out = '';
    for (const [a,b] of Kit.ranges(g.points,g.breaks)) { const ps = g.points.slice(a,b); out += `M${f(ps[0][0])} ${f(ps[0][1])}`;
      const seg = (p,q) => { const o = [p[2] || 0,p[3] || 0], i = q.length >= 6 ? [q[4],q[5]] : [-(q[2] || 0),-(q[3] || 0)]; out += !o[0] && !o[1] && !i[0] && !i[1] ? `L${f(q[0])} ${f(q[1])}` : `C${f(p[0]+o[0])} ${f(p[1]+o[1])} ${f(q[0]+i[0])} ${f(q[1]+i[1])} ${f(q[0])} ${f(q[1])}`; };
      for (let i = 1; i < ps.length; i++) seg(ps[i-1],ps[i]); if (g.closed) { seg(ps.at(-1),ps[0]); out += 'Z'; } }
    return out; };

  /* ---- paint: x,y is the top left of the box it fills ---- */
  function tile(p) {
    const s = Math.max(4,p.size), k = Math.min(4,1024/s), c = document.createElement('canvas'); c.width = c.height = Math.max(4,Math.round(s*k)); const g = c.getContext('2d'); g.scale(c.width/s,c.height/s);
    if (p.back) { g.fillStyle = p.back; g.fillRect(0,0,s,s); } g.fillStyle = g.strokeStyle = p.color; const w = p.weight/100;
    if (p.pattern === 'dots') { g.beginPath(); g.arc(s/2,s/2,s*w*.7,0,Math.PI*2); g.fill(); if (w*.7 > .5) for (const [x,y] of [[-s/2,s/2],[s*1.5,s/2],[s/2,-s/2],[s/2,s*1.5]]) { g.beginPath(); g.arc(x,y,s*w*.7,0,Math.PI*2); g.fill(); } }
    else if (p.pattern === 'lines') g.fillRect(0,s*(1-w)/2,s,s*w);
    else if (p.pattern === 'grid') { g.fillRect(0,0,s,s*w*.5); g.fillRect(0,0,s*w*.5,s); }
    else if (p.pattern === 'checks') { g.fillRect(0,0,s/2,s/2); g.fillRect(s/2,s/2,s/2,s/2); }
    else if (p.pattern === 'crosses') { const t = s*w*.4; g.fillRect(s*.2,s/2-t/2,s*.6,t); g.fillRect(s/2-t/2,s*.2,t,s*.6); }
    else { g.lineWidth = s*w*.5; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(-s/2,s*.75+s*.5); g.lineTo(0,s*.75); g.lineTo(s/2,s*.25); g.lineTo(s,s*.75); g.lineTo(s*1.5,s*.25); g.moveTo(-s*.5,s*.25); g.stroke(); }
    return {canvas:c,k:s/c.width,s};
  }
  function style(ctx,p,w,h,x = 0,y = 0) {
    if (p.kind === 'pattern') { const t = tile(p), f = ctx.createPattern(t.canvas,'repeat'); f.setTransform(new DOMMatrix().translate(x+w/2,y+h/2).rotate(p.angle).scale(t.k)); return f; }
    const cx = x+w*(p.x ?? 50)/100, cy = y+h*(p.y ?? 50)/100, k = (p.size ?? 100)/100, a = rad(p.angle); let f;
    if (p.kind === 'radial') f = ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(.5,Math.hypot(w,h)/2*k)); else if (p.kind === 'angle') f = ctx.createConicGradient(a,cx,cy);
    else { const L = (Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a)))/2*k; f = ctx.createLinearGradient(cx-Math.cos(a)*L,cy-Math.sin(a)*L,cx+Math.cos(a)*L,cy+Math.sin(a)*L); }
    for (const s of p.stops) f.addColorStop(s.at,rgba(s)); return f;
  }
  let serial = 0;
  function paintSVG(p,w,h,x,y,id) {
    if (p.kind === 'pattern') { const t = tile(p); return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${t.s}" height="${t.s}" patternTransform="translate(${x+w/2} ${y+h/2}) rotate(${p.angle})"><image width="${t.s}" height="${t.s}" href="${t.canvas.toDataURL('image/png')}"/></pattern>`; }
    const cx = x+w*(p.x ?? 50)/100, cy = y+h*(p.y ?? 50)/100, k = (p.size ?? 100)/100, a = rad(p.angle), stops = p.stops.map(s => `<stop offset="${s.at}" stop-color="${s.color}"${(s.opacity ?? 100) < 100 ? ` stop-opacity="${s.opacity/100}"` : ''}/>`).join('');
    if (p.kind === 'radial') return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${Math.max(.5,Math.hypot(w,h)/2*k)}">${stops}</radialGradient>`;
    const L = (Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a)))/2*k; return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${cx-Math.cos(a)*L}" y1="${cy-Math.sin(a)*L}" x2="${cx+Math.cos(a)*L}" y2="${cy+Math.sin(a)*L}">${stops}</linearGradient>`;
  }
  /* the shape of a fabric "filler": fabric asks for toLive while drawing and toSVG while exporting */
  function filler(p,object) {
    const id = 'n0fill'+(++serial);
    return {id,offsetX:0,offsetY:0,gradientUnits:'pixels',toLive:ctx => style(ctx,p,object.width,object.height),
      toSVG:o => paintSVG(p,o.width,o.height,-o.width/2+(o.pathOffset?.x || 0),-o.height/2+(o.pathOffset?.y || 0),'SVGID_'+id),toObject:() => p};
  }

  /* ---- shapes and paths ---- */
  const lineStyle = l => { const o = {}, s = l.line; if (!s) return o; if (s.cap) o.strokeLineCap = s.cap; if (s.join) { o.strokeLineJoin = s.join; o.strokeMiterLimit = 12; } if (s.dash) { o.strokeDashArray = [s.dash,s.gap ?? s.dash]; if (s.shift) o.strokeDashOffset = s.shift; } return o; };
  const composed = l => !!l.flow && l.type === 'text' || l.type === 'shape' && (!CLASSIC.includes(l.shape) || !!l.geo) || ['shape','path'].includes(l.type) && !!l.line && !!(l.line.align || l.line.from || l.line.to || l.line.profile);
  class Composed {
    constructor(l) {
      const g = Kit.geometry(l), b = Kit.bounds(g.points,g.closed,g.breaks), s = l.line || {}, w = l.strokeWidth || (g.closed ? 0 : 4), arrows = !g.closed && (s.from || s.to);
      Object.assign(this,{l,g,b,line:s,stroke:w,width:b.w,height:b.h,strokeWidth:w,pathOffset:{x:b.x+b.w/2,y:b.y+b.h/2},d:d(g)});
      this.profile = s.profile && w ? Kit.widthOutline(g.points,g.closed,g.breaks,w,s.profile) : null; if (this.profile) this.profileD = d(this.profile);
      this.ends = arrows ? Kit.lineEnds(g.points,g.closed,g.breaks,s,w).map(points => d({points,closed:true})) : [];
      this.spill = (s.align === 'inside' && g.closed ? 0 : s.align === 'outside' && g.closed ? w : w/2)+(arrows ? w*2.2*(s.ends || 100)/100 : 0);
      this.path = new Path2D(this.d); this.fill = g.closed && l.fill !== null ? l.fill : null; if (this.profileD) this.profilePath = new Path2D(this.profileD); this.endPaths = this.ends.map(e => new Path2D(e));
    }
    set() { return this; } setCoords() {}
    getCoords() { const {b,spill:s} = this, x0 = b.x-s, y0 = b.y-s, x1 = b.x+b.w+s, y1 = b.y+b.h+s; return [{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}]; }
    containsPoint(p) { const c = this.getCoords(); return p.x >= c[0].x && p.x <= c[2].x && p.y >= c[0].y && p.y <= c[2].y; }
    render(ctx) {
      const {l,b,line:s,g,stroke:w} = this; ctx.save(); if (this.globalCompositeOperation) ctx.globalCompositeOperation = this.globalCompositeOperation;
      if (this.fill || (g.closed && l.paint)) { ctx.fillStyle = l.paint ? style(ctx,l.paint,b.w,b.h,b.x,b.y) : this.fill; ctx.fill(this.path,'evenodd'); }
      if (w && l.stroke) {
        ctx.strokeStyle = ctx.fillStyle = l.stroke; ctx.lineCap = s.cap || 'round'; ctx.lineJoin = s.join || 'round'; ctx.miterLimit = 12; if (s.dash) { ctx.setLineDash([s.dash,s.gap ?? s.dash]); ctx.lineDashOffset = s.shift || 0; }
        if (this.profilePath) ctx.fill(this.profilePath);
        else if (g.closed && (s.align === 'inside' || s.align === 'outside')) { ctx.save(); const clip = new Path2D(); if (s.align === 'outside') { const m = w*4+20; clip.rect(b.x-m,b.y-m,b.w+m*2,b.h+m*2); } clip.addPath(this.path); ctx.clip(clip,'evenodd'); ctx.lineWidth = w*2; ctx.stroke(this.path); ctx.restore(); }
        else { ctx.lineWidth = w; ctx.stroke(this.path); }
        ctx.setLineDash([]); for (const e of this.endPaths) ctx.fill(e);
      }
      ctx.restore();
    }
    toSVG() {
      const {l,b,line:s,g,stroke:w} = this, id = 'n0art'+(++serial); let defs = '', out = '';
      if (this.fill || (g.closed && l.paint)) { if (l.paint) defs += paintSVG(l.paint,b.w,b.h,b.x,b.y,id+'f'); out += `<path d="${this.d}" fill="${l.paint ? `url(#${id}f)` : this.fill}" fill-rule="evenodd"/>`; }
      if (w && l.stroke) {
        const dash = s.dash ? ` stroke-dasharray="${s.dash} ${s.gap ?? s.dash}"${s.shift ? ` stroke-dashoffset="${s.shift}"` : ''}` : '', look = `fill="none" stroke="${l.stroke}" stroke-linecap="${s.cap || 'round'}" stroke-linejoin="${s.join || 'round'}" stroke-miterlimit="12"${dash}`;
        if (this.profileD) out += `<path d="${this.profileD}" fill="${l.stroke}"/>`;
        else if (g.closed && (s.align === 'inside' || s.align === 'outside')) { const m = w*4+20; defs += `<clipPath id="${id}c"><path clip-rule="evenodd" d="${s.align === 'outside' ? `M${b.x-m} ${b.y-m}H${b.x+b.w+m}V${b.y+b.h+m}H${b.x-m}Z` : ''}${this.d}"/></clipPath>`; out += `<path d="${this.d}" clip-path="url(#${id}c)" stroke-width="${w*2}" ${look}/>`; }
        else out += `<path d="${this.d}" stroke-width="${w}" ${look}/>`;
        for (const e of this.ends) out += `<path d="${e}" fill="${l.stroke}"/>`;
      }
      return (defs ? `<defs>${defs}</defs>` : '')+out;
    }
  }

  /* ---- text ---- */
  const ruler = document.createElement('canvas').getContext('2d'), cssFont = l => typeof StudioFonts !== 'undefined' ? StudioFonts.css(l.font) : l.font;
  const textStyle = l => ({...(l.italic ? {fontStyle:'italic'} : {}),...(l.underline ? {underline:true} : {}),...(l.strike ? {linethrough:true} : {})});
  /* the text as it is shown: capitals applied, and wrapped to the box when the layer has one */
  function words(l) {
    let text = l.case ? Kit.TEXT_CASE[l.case](l.text || '') : l.text || ''; if (!l.boxWidth || l.flow) return text || ' ';
    ruler.font = `${l.italic ? 'italic ' : ''}${l.fontWeight || 400} ${l.fontSize}px ${cssFont(l)}`; const gap = (l.letterSpacing || 0)/1000*l.fontSize, wide = t => ruler.measureText(t).width+[...t].length*gap;
    return text.split('\n').map(row => { const out = []; let line = '';
      for (const word of row.split(/(?<=\s)/)) { if (line && wide((line+word).trimEnd()) > l.boxWidth) { out.push(line.trimEnd()); line = ''; }
        let rest = word; while (wide(rest.trimEnd()) > l.boxWidth && [...rest].length > 1) { const chars = [...rest]; let n = chars.length-1; while (n > 1 && wide(chars.slice(0,n).join('')) > l.boxWidth) n--; out.push(chars.slice(0,n).join('')); rest = chars.slice(n).join(''); } line += rest; }
      out.push(line.trimEnd()); return out.join('\n'); }).join('\n') || ' ';
  }
  const scratch = document.createElement('canvas');
  class Flow {
    constructor(l,base) {
      const text = words(l).replace(/\s*\n\s*/g,' '), o = new FabricText(text,{...base,...textStyle(l),fontFamily:cssFont(l),fontSize:l.fontSize,charSpacing:l.letterSpacing || 0,fontWeight:l.fontWeight || 400}), boxes = o.__charBounds?.[0] || [], T = o.width, c = Kit.flowCurve(l.flow,T), s = Kit.sample(c.points,c.closed,2), loop = c.ring || c.closed;
      this.l = l; this.strokeWidth = 0; this.font = `${l.italic ? 'italic ' : ''}${l.fontWeight || 400} ${l.fontSize}px ${cssFont(l)}`; this.curve = c;
      const begin = (l.flow.kind === 'path' ? 0 : (s.total-T)/2)+s.total*(l.flow.start || 0)/100; this.glyphs = [];
      const spots = (o._textLines?.[0] || [...text]).map((ch,i) => { const b = boxes[i] || {left:0,width:0}; return {ch,w:b.width,d:begin+b.left+b.width/2}; }), ends = [s.at(0),s.at(s.total)];
      if (loop) for (const g of spots) g.d = ((g.d%s.total)+s.total)%s.total;
      for (const g of spots.filter(g => String(g.ch).trim()).sort((a,b) => a.d-b.d)) { let p; if (!loop && g.d < 0) p = {x:ends[0].x+Math.cos(ends[0].a)*g.d,y:ends[0].y+Math.sin(ends[0].a)*g.d,a:ends[0].a}; else if (!loop && g.d > s.total) { const e = ends[1], k = g.d-s.total; p = {x:e.x+Math.cos(e.a)*k,y:e.y+Math.sin(e.a)*k,a:e.a}; } else p = s.at(g.d); this.glyphs.push({...g,...p}); }
      let x0 = Infinity,y0 = Infinity,x1 = -Infinity,y1 = -Infinity; const up = l.fontSize*.82+(l.flow.shift || 0), down = -l.fontSize*.24+(l.flow.shift || 0);
      for (const g of this.glyphs) for (const [u,v] of [[-g.w/2,-up],[g.w/2,-up],[g.w/2,-down],[-g.w/2,-down]]) { const x = g.x+Math.cos(g.a)*u-Math.sin(g.a)*v, y = g.y+Math.sin(g.a)*u+Math.cos(g.a)*v; x0 = Math.min(x0,x); x1 = Math.max(x1,x); y0 = Math.min(y0,y); y1 = Math.max(y1,y); }
      if (!this.glyphs.length) { x0 = y0 = -20; x1 = y1 = 20; } this.b = {x:x0,y:y0,w:x1-x0,h:y1-y0}; this.width = this.b.w; this.height = this.b.h; this.pathOffset = {x:0,y:0};
    }
    set() { return this; } setCoords() {}
    getCoords() { const {x,y,w,h} = this.b; return [{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}]; }
    containsPoint(p) { const {x,y,w,h} = this.b; return p.x >= x && p.x <= x+w && p.y >= y && p.y <= y+h; }
    letters(g) {
      const {l} = this; g.font = this.font; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
      for (const c of this.glyphs) { g.save(); g.translate(c.x,c.y); g.rotate(c.a); const y = -(l.flow.shift || 0); g.fillText(c.ch,0,y); if (l.strokeWidth) g.strokeText(c.ch,0,y); g.restore(); }
    }
    render(ctx) {
      const {l,b} = this; ctx.save(); if (this.globalCompositeOperation) ctx.globalCompositeOperation = this.globalCompositeOperation; ctx.fillStyle = l.fill; ctx.strokeStyle = l.stroke; ctx.lineWidth = l.strokeWidth || 0;
      if (!l.paint) this.letters(ctx);
      else { if (scratch.width !== ctx.canvas.width) scratch.width = ctx.canvas.width; if (scratch.height !== ctx.canvas.height) scratch.height = ctx.canvas.height; const g = scratch.getContext('2d'); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,scratch.width,scratch.height); g.setTransform(ctx.getTransform()); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.strokeStyle = l.stroke; g.lineWidth = l.strokeWidth || 0; this.letters(g); g.globalCompositeOperation = 'source-in'; g.fillStyle = style(g,l.paint,b.w,b.h,b.x,b.y); g.fillRect(b.x-50,b.y-50,b.w+100,b.h+100); g.globalCompositeOperation = 'source-over'; ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(scratch,0,0); }
      ctx.restore();
    }
    toSVG() { const {l} = this; return `<g font-family="${esc(cssFont(l))}" font-size="${l.fontSize}" font-weight="${l.fontWeight || 400}"${l.italic ? ' font-style="italic"' : ''} text-anchor="middle" fill="${l.fill}"${l.strokeWidth ? ` stroke="${l.stroke}" stroke-width="${l.strokeWidth}"` : ''}>`+this.glyphs.map(g => `<text transform="translate(${g.x.toFixed(2)} ${g.y.toFixed(2)}) rotate(${(g.a*180/Math.PI).toFixed(2)})" y="${-(l.flow.shift || 0)}">${esc(g.ch)}</text>`).join('')+'</g>'; }
  }
  const build = (l,base) => l.type === 'text' ? new Flow(l,base) : new Composed(l);
  Object.setPrototypeOf(Flow.prototype,Composed.prototype);   /* both draw their own paint */
  return {composed,build,Composed,filler,lineStyle,textStyle,words,pathString:d,paintStyle:style};
}
