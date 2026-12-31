'use strict';
/* DESIGN SPEC: a small, versioned description of a poster that any assistant can write, compiled into a real n0ise Studio project.
   Used by the design server (Node, through vm) and testable on its own. It never executes anything from the spec: every value is checked,
   then the project is built with StudioDocument's own constructors and run through StudioDocument.normalize, the same validation Studio applies on open.
   Depends on: graph-model, curves, adjust, looks, lutlib, procgraph, document, fonts.

   DesignSpec v1
   { version:1, name?, canvas:{width,height}, layers:[ ...bottom to top... ] }
   layer (all): id (stable, a-z 0-9 _ -), name?, opacity? 0-100, rotation? degrees, x,y = centre in canvas pixels from the top-left
     background  fill
     shape       shape:'rectangle'|'ellipse'|'triangle', width, height, fill, stroke?, strokeWidth?
     text        text, font (a Studio font), fontSize 8-600, fontWeight?, fill
     image       asset (id), width (display width px, height keeps the picture's shape), scale? percent (default 100), subject? (true = must be transparent)
     adjustment  kind (allowlist), params? (numbers inside the documented range)
   Revision operations (by layer id): edit_text {id,text} · set_fill {id,fill} · move {id,x,y | dx,dy} · resize {id, scale | width,height | fontSize} · set_opacity {id,opacity} */
const StudioDesign = (() => {
  const VERSION = 1, MAX_LAYERS = 40, MAX_IMAGE = 8e6;
  const ADJUSTMENTS = ['levels','brightcontrast','exposure','vibrance','huesat','photofilter','desaturate','posterize'];
  const TYPES = ['background','shape','text','image','adjustment'];
  const ID = /^[a-z0-9][a-z0-9_-]{1,39}$/, HEX = /^#[0-9a-f]{6}$/i;
  const fail = (msg) => { const e = Error(msg); e.design = true; throw e; };
  const num = (v,what,min,max) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) fail(`${what} must be a number from ${min} to ${max}.`); return v; };
  const hex = (v,what) => { if (typeof v !== 'string' || !HEX.test(v)) fail(`${what} must be a #rrggbb colour.`); return v.toLowerCase(); };
  const clone = v => JSON.parse(JSON.stringify(v));

  /* ---- image bytes: signature, size, transparency (PNG, WebP, JPEG) ---- */
  function inspectImage(bytes) {
    const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (u.length < 24 || u.length > MAX_IMAGE) fail('The image is empty or larger than 8 MB.');
    const dv = new DataView(u.buffer,u.byteOffset,u.byteLength), ascii = (o,n) => String.fromCharCode(...u.subarray(o,o+n));
    if (ascii(1,3) === 'PNG' && u[0] === 0x89) {
      if (ascii(12,4) !== 'IHDR') fail('This PNG is damaged.');
      const w = dv.getUint32(16), h = dv.getUint32(20), ct = u[25]; let alpha = ct === 4 || ct === 6;
      for (let o = 8; o + 8 <= u.length;) { const len = dv.getUint32(o), t = ascii(o+4,4); if (t === 'tRNS') alpha = true; if (t === 'IDAT' || t === 'IEND') break; o += 12 + len; }
      return {mime:'image/png',width:w,height:h,alpha};
    }
    if (ascii(0,4) === 'RIFF' && ascii(8,4) === 'WEBP') {
      const k = ascii(12,4);
      if (k === 'VP8X') return {mime:'image/webp',width:1+(u[24]|u[25]<<8|u[26]<<16),height:1+(u[27]|u[28]<<8|u[29]<<16),alpha:!!(u[20] & 0x10)};
      if (k === 'VP8L') { const b = dv.getUint32(21,true); return {mime:'image/webp',width:(b & 0x3fff)+1,height:((b >> 14) & 0x3fff)+1,alpha:!!((b >> 28) & 1)}; }
      if (k === 'VP8 ') return {mime:'image/webp',width:dv.getUint16(26,true) & 0x3fff,height:dv.getUint16(28,true) & 0x3fff,alpha:false};
      fail('This WebP is damaged.');
    }
    if (u[0] === 0xff && u[1] === 0xd8) {
      for (let o = 2; o + 9 < u.length;) { if (u[o] !== 0xff) { o++; continue; } const m = u[o+1]; if (m >= 0xc0 && m <= 0xcf && ![0xc4,0xc8,0xcc].includes(m)) return {mime:'image/jpeg',width:dv.getUint16(o+7),height:dv.getUint16(o+5),alpha:false}; o += 2 + dv.getUint16(o+2); }
      fail('This JPEG is damaged.');
    }
    fail('Images must be PNG, WebP or JPEG.');
  }
  const dataUrl = (mime,bytes) => 'data:' + mime + ';base64,' + (typeof Buffer !== 'undefined' ? Buffer.from(bytes).toString('base64') : btoa(String.fromCharCode(...bytes)));

  /* ---- validation: returns a normalised copy of the spec or throws a message that says what to fix ---- */
  function validate(raw,assets = {}) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('The design spec must be an object.');
    if (raw.version !== VERSION) fail(`Unsupported spec version. Use version ${VERSION}.`);
    const W = num(raw.canvas?.width,'canvas.width',64,8192), H = num(raw.canvas?.height,'canvas.height',64,8192);
    if (!Number.isInteger(W) || !Number.isInteger(H) || W*H > 16777216) fail('The canvas must be whole pixels, 64 to 8192 per side, up to 16.7 megapixels.');
    if (!Array.isArray(raw.layers) || !raw.layers.length) fail('The design needs at least one layer.');
    if (raw.layers.length > MAX_LAYERS) fail(`Use at most ${MAX_LAYERS} layers.`);
    const seen = new Set(), layers = raw.layers.map((l,i) => {
      const at = `layers[${i}]`;
      if (!l || typeof l !== 'object' || Array.isArray(l)) fail(`${at} must be an object.`);
      if (!TYPES.includes(l.type)) fail(`${at}.type must be one of ${TYPES.join(', ')}.`);
      if (typeof l.id !== 'string' || !ID.test(l.id)) fail(`${at}.id must be 2–40 characters of a-z, 0-9, _ or -.`);
      if (seen.has(l.id)) fail(`Layer id "${l.id}" is used twice.`); seen.add(l.id);
      const out = {id:l.id,type:l.type,name:String(l.name ?? l.id).slice(0,80)};
      if (l.opacity !== undefined) out.opacity = num(l.opacity,at+'.opacity',0,100);
      if (l.rotation !== undefined) out.rotation = num(l.rotation,at+'.rotation',-360,360);
      const place = () => { out.x = num(l.x ?? W/2,at+'.x',-W,2*W); out.y = num(l.y ?? H/2,at+'.y',-H,2*H); if (out.x < 0 || out.x > W || out.y < 0 || out.y > H) fail(`${at} ("${l.id}") is centred outside the canvas (${W} × ${H}). Keep x and y inside it.`); };
      if (l.type === 'background') out.fill = hex(l.fill,at+'.fill');
      else if (l.type === 'shape') {
        if (!['rectangle','ellipse','triangle'].includes(l.shape)) fail(`${at}.shape must be rectangle, ellipse or triangle.`);
        out.shape = l.shape; place(); out.width = num(l.width,at+'.width',1,2*W); out.height = num(l.height,at+'.height',1,2*H); out.fill = hex(l.fill,at+'.fill');
        if (l.stroke !== undefined) { out.stroke = hex(l.stroke,at+'.stroke'); out.strokeWidth = num(l.strokeWidth ?? 2,at+'.strokeWidth',0,200); }
      } else if (l.type === 'text') {
        if (typeof l.text !== 'string' || !l.text.length || l.text.length > 500) fail(`${at}.text must be 1–500 characters.`);
        if (typeof l.font !== 'string' || !StudioFonts.has(l.font)) fail(`${at}.font "${l.font}" is not a Studio font. Try Anton, Inter, Playfair Display, Space Grotesk, Bebas Neue or sans-serif.`);
        out.text = l.text; out.font = l.font; place(); out.fontSize = num(l.fontSize,at+'.fontSize',8,600); out.fill = hex(l.fill,at+'.fill');
        if (l.fontWeight !== undefined) { const w = num(l.fontWeight,at+'.fontWeight',100,900); if (!StudioFonts.weights(l.font).includes(Math.round(w/100)*100)) fail(`${at}: ${l.font} has no weight ${w}. It has ${StudioFonts.weights(l.font).join(', ')}.`); out.fontWeight = Math.round(w/100)*100; }
      } else if (l.type === 'image') {
        if (typeof l.asset !== 'string' || !ID.test(l.asset)) fail(`${at}.asset must name an asset.`);
        const a = assets[l.asset]; if (!a) fail(`${at}: asset "${l.asset}" was not provided.`);
        out.asset = l.asset; place(); out.width = num(l.width,at+'.width',8,4*W); out.scale = l.scale === undefined ? 100 : num(l.scale,at+'.scale',1,2000);
        if (l.subject === true) { out.subject = true; if (!a.alpha) fail(`${at}: "${l.asset}" is marked as a subject but has no transparency. Generate or supply a transparent PNG or WebP.`); }
      } else if (l.type === 'adjustment') {
        if (!ADJUSTMENTS.includes(l.kind)) fail(`${at}.kind must be one of ${ADJUSTMENTS.join(', ')}.`);
        const def = StudioAdjust.def(l.kind), given = l.params ?? {}, params = {};
        if (typeof given !== 'object' || Array.isArray(given)) fail(`${at}.params must be an object.`);
        for (const [k,v] of Object.entries(given)) {
          const p = def.params.find(q => q.k === k); if (!p) fail(`${at}: ${l.kind} has no parameter "${k}". It has ${def.params.map(q => q.k).join(', ') || 'none'}.`);
          params[k] = p.t === 'color' ? hex(v,`${at}.params.${k}`) : num(v,`${at}.params.${k}`,p.min,p.max);
        }
        out.kind = l.kind; out.params = params;
      }
      return out;
    });
    return {version:VERSION,name:String(raw.name ?? 'Poster').slice(0,120),canvas:{width:W,height:H},layers};
  }

  /* ---- compile: spec + assets -> a normalised Studio project (the .n0studio.json object) ---- */
  function compile(rawSpec,assets = {}) {
    const spec = validate(rawSpec,assets), W = spec.canvas.width, H = spec.canvas.height, D = StudioDocument;
    const doc = D.create('custom',false,[W,H]); doc.name = spec.name;
    const common = l => ({id:l.id,name:l.name,...(l.opacity !== undefined ? {opacity:l.opacity} : {}),...(l.rotation !== undefined ? {rotation:l.rotation} : {})});
    const at = l => ({x:Math.round((l.x-W/2)*100)/100,y:Math.round((l.y-H/2)*100)/100});
    const built = spec.layers.map(l => {
      if (l.type === 'background') return D.layer('background',{...common(l),fill:l.fill});
      if (l.type === 'shape') return D.layer('shape',{...common(l),...at(l),shape:l.shape,width:l.width,height:l.height,fill:l.fill,stroke:l.stroke ?? l.fill,strokeWidth:l.strokeWidth ?? 0});
      if (l.type === 'text') return D.layer('text',{...common(l),...at(l),text:l.text,font:l.font,fontSize:l.fontSize,fill:l.fill,...(l.fontWeight ? {fontWeight:l.fontWeight} : {})});
      if (l.type === 'image') { const a = assets[l.asset]; return D.layer('image',{...common(l),...at(l),src:dataUrl(a.mime,a.bytes),width:l.width,height:Math.round(l.width*a.height/a.width*100)/100,scale:l.scale}); }
      return D.layer('adjustment',{...common(l),adj:{kind:l.kind,...l.params}});
    });
    doc.layers = built.reverse();   /* Studio lists the top layer first */
    const project = D.normalize(clone(doc),() => { throw Error('Procedural layers are not part of a design spec.'); });
    if (project.layers.length !== spec.layers.length) fail('Studio dropped a layer while validating the project.');
    return {spec,project:clone(project)};
  }

  /* ---- revise: typed operations by layer id, all or nothing ---- */
  function revise(spec,ops) {
    if (!Array.isArray(ops) || !ops.length) fail('operations must be a non-empty list.');
    if (ops.length > 40) fail('Use at most 40 operations at once.');
    const next = clone(spec), W = next.canvas.width, H = next.canvas.height;
    for (const [i,op] of ops.entries()) {
      const at = `operations[${i}]`;
      if (!op || typeof op !== 'object') fail(`${at} must be an object.`);
      const l = typeof op.id === 'string' ? next.layers.find(x => x.id === op.id) : null;
      if (!l) fail(`${at}: there is no layer "${String(op.id).slice(0,40)}".`);
      switch (op.op) {
        case 'edit_text': if (l.type !== 'text') fail(`${at}: "${l.id}" is not a text layer.`); l.text = op.text; break;
        case 'set_fill': if (!['shape','text','background'].includes(l.type)) fail(`${at}: "${l.id}" has no fill.`); l.fill = op.fill; break;
        case 'set_opacity': l.opacity = op.opacity; break;
        case 'move':
          if (l.type === 'background' || l.type === 'adjustment') fail(`${at}: "${l.id}" cannot be moved.`);
          if (op.x !== undefined || op.y !== undefined) { if (op.x !== undefined) l.x = op.x; if (op.y !== undefined) l.y = op.y; }
          else if (op.dx !== undefined || op.dy !== undefined) { l.x += num(op.dx ?? 0,at+'.dx',-2*W,2*W); l.y += num(op.dy ?? 0,at+'.dy',-2*H,2*H); }
          else fail(`${at}: move needs x and y, or dx and dy.`);
          break;
        case 'resize':
          if (l.type === 'image' && op.scale !== undefined) l.scale = op.scale;
          else if (l.type === 'text' && op.fontSize !== undefined) l.fontSize = op.fontSize;
          else if ((l.type === 'shape' || l.type === 'image') && op.width !== undefined) { l.width = op.width; if (l.type === 'shape') { if (op.height === undefined) fail(`${at}: shapes need width and height.`); l.height = op.height; } }
          else fail(`${at}: resize "${l.id}" with scale (image), fontSize (text) or width and height (shape).`);
          break;
        default: fail(`${at}.op must be edit_text, set_fill, set_opacity, move or resize.`);
      }
    }
    return next;   /* the caller validates and compiles it; nothing is kept if that throws */
  }

  const summary = spec => spec.layers.map(l => ({id:l.id,type:l.type,name:l.name,...(l.type === 'text' ? {text:l.text} : {})})).reverse();
  return {VERSION,ADJUSTMENTS,validate,compile,revise,inspectImage,summary,dataUrl};
})();
if (typeof module !== 'undefined') module.exports = StudioDesign;
