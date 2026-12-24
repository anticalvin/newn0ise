'use strict';
/* Retouch and Distort on the canvas. Strokes run on a private pixel surface (retouch.js) that the renderer shows in place of the layer's picture while you
   work; the encoded result lands in the document as one undo step per stroke. Works on picture layers, on an empty pixel layer (made for you when you paint
   with nothing selected) and on any layer's mask. app.js hands in what it needs; nothing here reaches into its state. */
const StudioRetouchUI = (() => {
  const MODES = [
    ['paint','Paint','Paint pixels'],['erase','Erase','Erase pixels'],['remove','Remove','Brush over something to make it disappear'],['heal','Heal','Brush over spots. Texture comes from nearby'],
    ['clone','Clone','Copy from one place to another'],['maskhide','Hide','Paint to hide part of the layer. Nothing is deleted'],['maskshow','Reveal','Paint to bring hidden parts back'],
    ['dodge','Lighten','Lighten where you brush'],['burn','Darken','Darken where you brush'],['saturate','Vivid','More colour'],['desaturate','Mute','Less colour'],
    ['smudge','Smudge','Drag wet paint'],['blur','Blur','Soften where you brush'],['sharpen','Sharpen','Bring out detail'],
    ['push','Push','Push the picture like clay'],['bloat','Swell','Swell what is under the brush'],['pinch','Pinch','Pinch what is under the brush'],['twirl','Twirl','Twist what is under the brush'],['restore','Restore','Paint back how it was before you started retouching']];
  const ICON = {
    paint:'<path d="M20 4 11 13"/><path d="M11 13c-2.600-.6-4.600 1-4.600 3.200 0 1.600-.9 2.500-2.900 3.300 4.400 1.400 8.600-.4 8.600-3.800"/>',erase:'<path d="M3.500 15.500 13.500 5.500a2 2 0 0 1 2.800 0l3.200 3.200a2 2 0 0 1 0 2.800L11.500 19.500H6.500z"/><path d="M9 10l6 6"/>',
    remove:'<circle cx="11" cy="12" r="6.500" stroke-dasharray="3 2.400"/><path d="M19 4v4M17 6h4M18.500 17v3M17 18.500h3"/>',heal:'<rect x="2.500" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M11 11h.01M13 13h.01M13 11h.01M11 13h.01"/>',
    clone:'<path d="M9 14V11C7.500 10 7 8.800 7 7.500a5 5 0 0 1 10 0c0 1.300-.5 2.500-2 3.500v3h3a1.500 1.500 0 0 1 1.500 1.500V17h-15v-1.500A1.500 1.500 0 0 1 6 14zM5 20h14"/>',maskhide:'<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><circle cx="12" cy="12" r="3.600"/>',maskshow:'<rect x="3.500" y="5" width="17" height="14" rx="2.500" fill="currentColor" fill-opacity=".25"/><circle cx="12" cy="12" r="3.600" fill="currentColor"/>',
    dodge:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>',burn:'<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>',saturate:'<path d="M12 4s6 6.400 6 10.200A6 6 0 0 1 6 14.200C6 10.400 12 4 12 4z" fill="currentColor"/>',desaturate:'<path d="M12 4s6 6.400 6 10.200A6 6 0 0 1 6 14.200C6 10.400 12 4 12 4z"/>',
    smudge:'<path d="M10 20c-3-2-5-4.500-5-7l3 1V5.500a1.500 1.500 0 0 1 3 0V11l5 1.500c1.500.5 2 1.500 2 3L17 20z"/>',blur:'<circle cx="12" cy="12" r="2.500"/><circle cx="12" cy="12" r="7.500" stroke-dasharray="1 3"/>',sharpen:'<path d="M12 4 20 19H4z"/>',
    push:'<path d="M4 12h12M12 7l5 5-5 5M20 6v12"/>',bloat:'<path d="M12 12 5 5M5 9V5h4M12 12l7 7M19 15v4h-4M12 12l7-7M15 5h4v4M12 12l-7 7M5 15v4h4"/>',pinch:'<path d="M4 4l6 6M10 6v4H6M20 20l-6-6M14 18v-4h4M20 4l-6 6M14 6v4h4M4 20l6-6M10 18v-4H6"/>',twirl:'<path d="M12 12c0-2 3-2 3 .5S12 17 9.500 15 8 8 12.500 7 20 11 18 16"/>',restore:'<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500"/>'};
  const LIQUIFY = ['push','bloat','pinch','twirl'];
  function create(d) {
    const {R,E,opts} = d; let s = null, st = null, queue = Promise.resolve(), waiting = 0, source = null, arm = false, warnedAt = 0, hold = 0, quad = null;
    const isMask = m => m === 'maskhide' || m === 'maskshow', mode = () => MODES.some(m => m[0] === opts.rtMode) ? opts.rtMode : 'paint';
    const say = t => { const now = Date.now(); if (now-warnedAt > 900) { warnedAt = now; d.notice(t); } };
    const canvasOf = (w,h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    /* artboard point -> pixel of the surface */
    function toPixel(p) {
      const [w,h] = d.dims(); if (s.mask) return {x:p.x*s.w/w,y:p.y*s.h/h}; const l = s.layer(), q = R.local(l,p,w,h);
      return {x:(q.x/l.width+.5)*s.w,y:(q.y/l.height+.5)*s.h};
    }
    function toBoard(x,y) {
      const [w,h] = d.dims(); if (s.mask) return {x:x*w/s.w,y:y*h/s.h}; const l = s.layer(), c = R.center(l,w,h), k = l.scale/100, q = R.transform((x/s.w-.5)*l.width*k,(y/s.h-.5)*l.height*k,R.radians(l.rotation)); return {x:c.x+q.x,y:c.y+q.y};
    }
    const perPixel = () => { const [w] = d.dims(); if (s.mask) return s.w/w; const l = s.layer(); return s.w/l.width/(l.scale/100); };
    /* open (or keep) the surface for a layer; `src` ties it to the document, so an undo or another edit reopens it fresh */
    function open(l,mask) {
      const src = mask ? JSON.stringify([l.mask?.kind,l.mask?.invert,l.mask?.src?.length,l.mask?.src?.slice(-64)]) : l.src;
      if (s && s.id === l.id && s.mask === mask && (waiting || s.src === src)) return true;
      close(); const [w,h] = d.dims(); let c;
      if (mask) {
        const k = Math.min(1,2048/Math.max(w,h)); c = canvasOf(Math.round(w*k),Math.round(h*k)); const g = c.getContext('2d',{willReadFrequently:true}), at = l.mask && R.maskSurface(l.mask,c.width,c.height,k,l,d.doc());
        if (at) g.drawImage(at,0,0); else { g.fillStyle = '#fff'; g.fillRect(0,0,c.width,c.height); }
      } else {
        const img = R.image(l.src).img; if (!img?.naturalWidth) { say('That picture is still loading. Try again in a moment.'); return false; }
        c = canvasOf(img.naturalWidth,img.naturalHeight); c.getContext('2d',{willReadFrequently:true}).drawImage(img,0,0);
      }
      const ctx = c.getContext('2d',{willReadFrequently:true}), pixels = ctx.getImageData(0,0,c.width,c.height); let solid = !mask; if (solid) for (let i = 3; i < pixels.data.length; i += 4*37) if (pixels.data[i] < 255) { solid = false; break; }
      s = {id:l.id,mask,w:c.width,h:c.height,canvas:c,ctx,pixels,surf:{w:c.width,h:c.height,data:pixels.data},original:mask ? null : pixels.data.slice(),src,solid,layer:() => d.doc().layers.find(x => x.id === l.id)};
      return true;
    }
    function close() { if (s) { R.setLive(s.id,null); R.setLive('mask:'+s.id,null); } s = null; st = null; source = null; }
    function gate() {   /* the pixel selection, seen from this surface */
      const mask = d.selectionCanvas(); if (!mask) return null; const c = canvasOf(s.w,s.h), g = c.getContext('2d',{willReadFrequently:true}), [w,h] = d.dims(); g.imageSmoothingEnabled = true;
      if (!s.mask) { const l = s.layer(), q = R.center(l,w,h); g.translate(s.w/2,s.h/2); g.scale(s.w/l.width,s.h/l.height); g.scale(100/l.scale,100/l.scale); g.rotate(-R.radians(l.rotation)); g.translate(-q.x,-q.y); g.drawImage(mask,0,0,w,h); } else g.drawImage(mask,0,0,s.w,s.h);
      const px = g.getImageData(0,0,s.w,s.h).data, out = new Uint8Array(s.w*s.h); for (let i = 0; i < out.length; i++) out[i] = px[i*4+3]; return out;
    }
    function target(p) {   /* the layer a stroke lands on */
      const m = mode(), [w,h] = d.dims(), chosen = d.selected(); let l = chosen.length === 1 ? chosen[0] : null; if (l?.locked) l = null;
      if (isMask(m)) { if (l && d.canMask(l)) return l; l = d.doc().layers.find(x => !x.locked && x.visible && d.canMask(x) && R.inside(x,p,w,h,2)); if (!l) { say('Tap the layer whose mask you want to paint.'); return null; } d.select([l.id]); return l; }
      if (l?.type === 'image') return l;
      const hit = d.doc().layers.find(x => x.type === 'image' && !x.locked && x.visible && R.inside(x,p,w,h,2)); if (hit && m !== 'paint') { d.select([hit.id]); return hit; }
      if (m === 'paint') return 'new'; say(l ? 'This brush works on pictures. Turn the layer into pixels first, from Adjust or the Layer menu.' : 'Add a picture first, or tap one to retouch it.'); return null;
    }
    /* heal picks its own source: the nearby patch whose rim looks most like the rim of the spot */
    function bestSource(x,y,r) {
      const a = s.surf.data, ring = 20, R1 = r*1.15, seen = []; for (let i = 0; i < ring; i++) { const t = i/ring*Math.PI*2; seen.push([Math.cos(t)*R1,Math.sin(t)*R1]); }
      const at = (px,py) => { px = Math.round(px); py = Math.round(py); if (px < 0 || py < 0 || px >= s.w || py >= s.h) return null; const o = (py*s.w+px)*4; return a[o+3] < 200 ? null : [a[o],a[o+1],a[o+2]]; };
      const rim = seen.map(([i,j]) => at(x+i,y+j)); let best = null, low = Infinity;
      for (const dist of [2.4,3.4,4.8]) for (let i = 0; i < 16; i++) { const t = i/16*Math.PI*2+dist, ox = Math.cos(t)*r*dist, oy = Math.sin(t)*r*dist; let e = dist*40,n = 0,vary = 0; for (let q = 0; q < ring; q++) { const z = at(x+ox+seen[q][0],y+oy+seen[q][1]); if (!z) { e = Infinity; break; } if (rim[q]) { n++; for (let c = 0; c < 3; c++) e += (z[c]-rim[q][c])**2/8; } const mid = at(x+ox+seen[q][0]*.5,y+oy+seen[q][1]*.5); if (mid) for (let c = 0; c < 3; c++) vary += (mid[c]-z[c])**2/6; } if (n && (e+vary)/n < low) { low = (e+vary)/n; best = [ox,oy]; } }
      return best || [r*2.6,0];
    }
    const hexRgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
    function start(p,e) {
      const m = mode(); let l = target(p); if (!l) return false; let before = null;
      if (l === 'new') { const [w,h] = d.dims(); before = d.capture(); l = d.addPixels(w,h); if (!l) return false; }
      if (!open(l,isMask(m))) return false;
      const q = toPixel(p), size = Math.max(1,opts.rtSize*perPixel());
      if (m === 'clone' && (arm || !source || source.id !== l.id)) { source = {id:l.id,at:q,offset:null}; arm = false; navigator.vibrate?.(12); d.notice('Copying from here. Now paint where it should go.'); d.redraw(); return false; }
      const o = {tool:m === 'maskhide' ? 'erase' : m === 'maskshow' ? 'paint' : m,size,hardness:LIQUIFY.includes(m) ? 0 : opts.rtHard,strength:opts.rtFlow,color:m === 'maskshow' ? [255,255,255] : hexRgb(d.color()),gate:gate(),original:s.original,range:opts.rtRange,reverse:!!opts.rtReverse,pressureSize:e.pointerType === 'pen',pressureFlow:false};
      if (m === 'clone') { source.offset ??= [source.at.x-q.x,source.at.y-q.y]; o.offset = source.offset; }
      if (m === 'heal') { o.offset = bestSource(q.x,q.y,size/2); }
      st = {k:E.stroke(s.surf,o),undo:s.surf.data.slice(),before,mode:m,last:q,p}; R.setLive((s.mask ? 'mask:' : '')+s.id,s.canvas,s.mask ? s.layer() : null);
      paint(st.k.to(q.x,q.y,e.pressure || 1)); if (LIQUIFY.includes(m) && m !== 'push' || m === 'blur') hold = setInterval(() => { if (st) paint(st.k.to(st.last.x,st.last.y,1)); },40);   /* these keep working while you hold still */
      return true;
    }
    function paint(b) { if (!b) return; s.ctx.putImageData(s.pixels,0,0,b[0],b[1],b[2]-b[0],b[3]-b[1]); R.setLive((s.mask ? 'mask:' : '')+s.id,s.canvas,s.mask ? s.layer() : null); d.schedule(); }
    function move(e,position) {
      if (!st) return; const list = e.getCoalescedEvents?.(); let box = null;
      for (const c of list?.length ? list : [e]) { const p = position(c.clientX,c.clientY), q = toPixel(p); st.last = q; st.p = p; const b = st.k.to(q.x,q.y,c.pressure || 1); if (b) box = box ? [Math.min(box[0],b[0]),Math.min(box[1],b[1]),Math.max(box[2],b[2]),Math.max(box[3],b[3])] : b; }
      paint(box); d.redraw();
    }
    function cancel() { clearInterval(hold); if (!st) return; const {before,undo} = st; s.surf.data.set(undo); s.ctx.putImageData(s.pixels,0,0); st = null; if (!waiting) R.setLive((s.mask ? 'mask:' : '')+s.id,null); if (before) { close(); d.restore(before); } else d.schedule(); }
    function end() {
      clearInterval(hold); if (!st) return; const {k,before,mode:m} = st; st = null; const run = () => { const b = k.finish(); if (b) paint(b); commit(before,m); };
      if (m === 'remove') { d.notice('Filling in…'); const own = s; requestAnimationFrame(() => setTimeout(() => { if (s === own) { run(); d.notice('Removed. Undo brings it back.'); } },30)); } else run();
    }
    const encode = (c,type) => new Promise((ok,no) => c.toBlob(b => { if (!b) { no(Error('The browser could not save that stroke.')); return; } const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); },type,.95));
    function commit(before,m) {
      const own = s, name = MODES.find(x => x[0] === m)?.[1]; waiting++; const heavy = own.solid && own.w*own.h > 1.2e6, frame = canvasOf(own.w,own.h); frame.getContext('2d').drawImage(own.canvas,0,0);   /* photos stay JPEG at 95%, anything see-through stays lossless */
      queue = queue.then(async () => {
        try {
          const src = await encode(frame,heavy ? 'image/jpeg' : 'image/png'); await R.image(src).ready; const l = d.doc().layers.find(x => x.id === own.id); if (!l) return;
          const was = before || d.capture(); if (own.mask) l.mask = {kind:'bitmap',invert:false,src}; else l.src = src; own.src = own.mask ? JSON.stringify(['bitmap',false,src.length,src.slice(-64)]) : src; d.finish(was,name);
        } catch (error) { d.notice(error.message); } finally { waiting--; if (!waiting && !st) { R.setLive((own.mask ? 'mask:' : '')+own.id,null); d.schedule(); } }
      });
    }
    /* undo and save wait for the stroke that is still being written */
    const settle = () => queue;
    function removeSelection() {
      const l = d.selected().find(x => x.type === 'image') || d.doc().layers.find(x => x.type === 'image' && x.visible && !x.locked); if (!l) { d.notice('Fill in works on pictures. Select one first.'); return; }
      if (!open(l,false)) return; const g = gate(); if (!g) { d.notice('Make a selection first.'); return; } const hole = new Uint8Array(g.length); let n = 0; for (let i = 0; i < g.length; i++) if (g[i] > 100) { hole[i] = 1; n++; } if (!n) { d.notice('The selection does not touch that picture.'); return; }
      d.notice('Filling in…'); setTimeout(() => { if (!s) return; E.inpaint(s.surf,hole); paint([0,0,s.w,s.h]); commit(null,'remove'); d.clearSelection(); },30);
    }

    /* the same brushes for scripts and agents. points and size are artboard pixels from the top-left */
    async function apply(id,{tool = 'remove',points = [],size = 40,hardness = 60,strength = 100,color = '#000000',offset,range} = {}) {
      const l = d.doc().layers.find(x => x.id === id); if (!l) throw Error('There is no layer "'+id+'".'); const mask = isMask(tool); if (!MODES.some(m => m[0] === tool)) throw Error('Unknown brush "'+tool+'". Use one of: '+MODES.map(m => m[0]).join(', ')+'.');
      if (!mask && l.type !== 'image') throw Error('"'+id+'" is a '+l.type+' layer. Pixel brushes work on pictures; maskhide and maskshow work on any layer.'); if (!points.length) throw Error('Give at least one point, for example [[540,960]].');
      await queue; if (!mask) await R.image(l.src).ready; if (!open(l,mask)) throw Error('The picture is not ready.'); const q = points.map(p => toPixel({x:p[0],y:p[1]})), r = Math.max(1,size*perPixel()), k = perPixel();
      const o = {tool:tool === 'maskhide' ? 'erase' : tool === 'maskshow' ? 'paint' : tool,size:r,hardness,strength,color:tool === 'maskshow' ? [255,255,255] : hexRgb(color),original:s.original,range,offset:offset ? [offset[0]*k,offset[1]*k] : tool === 'heal' ? bestSource(q[0].x,q[0].y,r/2) : [0,0]};
      if (tool === 'clone' && !offset) throw Error('Clone needs an offset, for example [200,0] to copy from 200 pixels to the right.'); const stroke = E.stroke(s.surf,o); q.forEach(p => stroke.to(p.x,p.y,1)); const b = stroke.finish(); if (b) paint(b); commit(null,tool); await queue; return {layer:id,tool};
    }

    /* ---- distort: drag the four corners of a picture ---- */
    function distort(l) {
      if (l?.type !== 'image' || l.locked) { d.notice('Select a picture to distort.'); return false; } const img = R.image(l.src).img; if (!img?.naturalWidth) return false; close();
      const [cx,cy,cw,ch] = l.crop || [0,0,1,1], full = canvasOf(Math.max(1,Math.round(img.naturalWidth*cw)),Math.max(1,Math.round(img.naturalHeight*ch))); full.getContext('2d',{willReadFrequently:true}).drawImage(img,cx*img.naturalWidth,cy*img.naturalHeight,cw*img.naturalWidth,ch*img.naturalHeight,0,0,full.width,full.height);
      const k = Math.min(1,360/Math.max(full.width,full.height)), small = canvasOf(Math.max(1,Math.round(full.width*k)),Math.max(1,Math.round(full.height*k))); small.getContext('2d',{willReadFrequently:true}).drawImage(full,0,0,small.width,small.height);
      const px = c => ({w:c.width,h:c.height,data:c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data}), [w,h] = d.dims(), at = {...l,crop:l.crop && [...l.crop]}, x0 = (cx-.5)*l.width, y0 = (cy-.5)*l.height, x1 = x0+cw*l.width, y1 = y0+ch*l.height;
      quad = {id:l.id,before:d.capture(),at,small:px(small),full:() => px(full),fw:full.width/(cw*l.width),pts:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],start:null,drag:-1,w,h}; quad.start = quad.pts.map(p => [...p]); return true;
    }
    const board = q => { const c = R.center(quad.at,quad.w,quad.h), t = R.transform(q[0]*quad.at.scale/100,q[1]*quad.at.scale/100,R.radians(quad.at.rotation)); return {x:c.x+t.x,y:c.y+t.y}; };
    const convex = pts => { let sign = 0; for (let i = 0; i < 4; i++) { const a = pts[i],b = pts[(i+1)%4],c = pts[(i+2)%4], z = (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]); if (Math.abs(z) < 1) return false; if (sign && Math.sign(z) !== sign) return false; sign = Math.sign(z); } return true; };
    function bake(src,limit) {
      const xs = quad.pts.map(p => p[0]), ys = quad.pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), lw = Math.max(...xs)-x0, lh = Math.max(...ys)-y0, k = Math.min(limit/Math.max(lw,lh),limit > 1000 ? quad.fw : 9), ow = Math.max(1,Math.round(lw*k)), oh = Math.max(1,Math.round(lh*k));
      const out = E.perspective(src,quad.pts.map(p => [(p[0]-x0)*ow/lw,(p[1]-y0)*oh/lh]),ow,oh), c = canvasOf(ow,oh); c.getContext('2d').putImageData(new ImageData(out.data,ow,oh),0,0); const mid = board([x0+lw/2,y0+lh/2]); return {c,props:{width:lw,height:lh,x:mid.x-quad.w/2,y:mid.y-quad.h/2}};
    }
    function preview() { const l = d.doc().layers.find(x => x.id === quad.id), {c,props} = bake(quad.small,360); delete l.crop; Object.assign(l,props); R.setLive(l.id,c); d.schedule(); d.redraw(); }
    function grab(p,zoom) { let best = -1, low = 40/zoom; quad.pts.forEach((q,i) => { const b = board(q), z = Math.hypot(b.x-p.x,b.y-p.y); if (z < low) { low = z; best = i; } }); quad.drag = best; return best >= 0; }
    function pull(p) { const l = quad.at, q = R.local(l,p,quad.w,quad.h), next = quad.pts.map((v,i) => i === quad.drag ? [q.x,q.y] : v); if (!convex(next)) return; quad.pts = next; if (!quad.raf) quad.raf = requestAnimationFrame(() => { if (quad) { quad.raf = 0; preview(); } }); }
    async function distortDone(keep) {
      if (!quad) return; const own = quad, moved = own.pts.some((p,i) => p[0] !== own.start[i][0] || p[1] !== own.start[i][1]); if (own.raf) cancelAnimationFrame(own.raf); if (!keep || !moved) { quad = null; R.setLive(own.id,null); if (moved) d.restore(own.before); return; }
      d.notice('Applying…'); await new Promise(r => setTimeout(r,20)); const {c,props} = bake(own.full(),4096); quad = null; try { const src = await encode(c,'image/png'); await R.image(src).ready; const l = d.doc().layers.find(x => x.id === own.id); if (l) { delete l.crop; Object.assign(l,props,{src}); d.finish(own.before,'Distort'); d.notice('Distorted.'); } } catch (error) { d.restore(own.before); d.notice(error.message); } R.setLive(own.id,null); d.schedule();
    }
    /* what the overlay should show: brush ring, clone source, distort corners */
    function marks(zoom,tool) {
      const out = []; if (tool === 'distort' && quad) { const b = quad.pts.map(board); out.push({kind:'quad',points:b}); b.forEach(p => out.push({kind:'corner',...p})); return out; }
      if (tool !== 'retouch') return out; if (st) out.push({kind:'ring',...st.p,r:opts.rtSize/2});
      if (s && source && source.id === s.id && mode() === 'clone') { const q = source.offset && st ? {x:st.last.x+source.offset[0],y:st.last.y+source.offset[1]} : source.at, b = toBoard(q.x,q.y); out.push({kind:'cross',...b}); } return out;
    }
    return {MODES,ICON,LIQUIFY,mode,isMask,start,move,end,cancel,close,settle,apply,removeSelection,distort,distortDone,grab,pull,marks,armSource:() => { arm = true; source = null; d.notice('Tap where to copy from.'); d.redraw(); },get busy() { return waiting > 0 || !!st; },get distorting() { return !!quad; }};
  }
  return {create,MODES};
})();
