'use strict';

/* Describe exactly what the SVG writer will emit before a file is downloaded.
   Kept independent of the canvas so the same policy can be tested headless. */
function studioSvgPlan(doc) {
  const groups = new Map(doc.layers.filter(l => l.type === 'group').map(g => [g.id,[]]));
  const roots = [], shown = [], time = doc.time ?? 0;
  for (const l of [...doc.layers].reverse()) {
    if (!l.visible || !StudioDocument.opacityAt(l,time) || (l.type !== 'group' && l.dur !== undefined && l.start !== undefined && !(time >= l.start && time < l.start+l.dur))) continue;
    const children = groups.get(l.group);
    if (children) children.push(l); else roots.push(l);
  }
  const gather = l => { if (l.type !== 'group') return [l]; const inside = groups.get(l.id).flatMap(gather); return inside.length ? [l,...inside] : []; };
  for (const l of roots) shown.push(...gather(l));
  const vector = l => ['shape','text','path','brush','procedure'].includes(l.type) && !(l.mask || l.pictureClip || StudioLayerFx.hasStyle(l)) && !l.look &&
    !(l.type === 'text' && l.warp?.bend && !l.flow) && l.paint?.kind !== 'angle' && !(l.paint && l.flow) && !l.chain?.nodes.some(n => n.type === 'effect');
  const reasons = [];
  const name = l => l.name || StudioDocument.labels[l.type] || l.type;
  if (StudioDocument.pipeline(doc.graph)?.some(n => n.amount > 0)) reasons.push('Document effect graph');
  for (const l of shown) {
    if (l.blend === 'destination-out') reasons.push(name(l)+' — erases the backdrop');
    if (StudioBlend.isCustom(l.blend)) reasons.push(name(l)+' — custom blend');
    if (l.type === 'adjustment') reasons.push(name(l)+' — adjustment');
    if (l.group && l.type !== 'group' && !vector(l)) reasons.push(name(l)+' — raster or styled layer in a group');
    if (l.mask?.kind === 'layer') reasons.push(name(l)+' — mask from another layer');
    if (l.pictureClip) reasons.push(name(l)+' — clipping mask');
  }
  if (shown.some(l => { const p = typeof StudioAnim !== 'undefined' && StudioAnim.pose(l,time,doc,1000); return p && (p.wipe || p.text); })) reasons.push('A layer is part-way through its entrance or exit');
  const rasterNames = reasons.length ? [] : shown.filter(l => l.type !== 'group' && !vector(l)).map(name);
  return {groups,roots,vector,reasons,rasterNames,composite:!!reasons.length};
}

function createStudioRender(vector) {
  const {Rect,Ellipse,Triangle,FabricImage,FabricText,Path,Point} = StudioFabric;
  const {dimensions,pipeline,opacityAt} = StudioDocument;
  const assets = new Map();
  let fontEpoch = 0; const bumpFonts = () => { fontEpoch++; };
  const projections = new WeakMap();
  const radians = degrees => degrees*Math.PI/180;
  const transform = (x,y,a) => ({x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)});
  const center = (l,w,h) => ({x:w/2+l.x,y:h/2+l.y});
  /* a point in a layer's own space, turned, scaled, flipped and slanted the way the layer is (add center() for the artboard position), and back again */
  const place = (l,x,y) => { const m = StudioKit.matrix(l); return {x:m[0]*x+m[2]*y,y:m[1]*x+m[3]*y}; };
  const unplace = (l,x,y) => { const [a,b,c,d] = StudioKit.matrix(l), k = a*d-b*c || 1e-9; return {x:(d*x-c*y)/k,y:(a*y-b*x)/k}; };
  const art = createVectorArt({Path,FabricText});

  let onDecode = null;
  function image(src) {
    if (!assets.has(src)) {
      const img = new Image();
      img.src = src;
      const ready = img.decode().then(() => img);
      ready.then(() => onDecode?.(),() => {});
      assets.set(src,{img,ready});
      /* a long retouching session leaves many versions behind: drop the oldest, an undo decodes them again */
      let heavy = 0; for (const key of [...assets.keys()].reverse()) if (key.length > 4e5 && ++heavy > 16) assets.delete(key);
    }
    return assets.get(src);
  }

  /* a canvas shown in place of a layer's picture (or its mask, as 'mask:<id>') while it is being retouched; the document keeps its last saved picture */
  const lives = new Map(); let liveCount = 0;
  function setLive(id,canvas) { if (!canvas) { lives.delete(id); return; } canvas.naturalWidth = canvas.width; canvas.naturalHeight = canvas.height; lives.set(id,{canvas,v:++liveCount}); }
  const pictureOf = l => lives.get(l.id)?.canvas || image(l.src).img;

  /* video: clips keep their file in memory (and in IndexedDB, via motion.js); each layer owns one <video> that the timeline seeks or plays */
  /* live camera: a video layer whose videoId starts with "live:" draws a MediaStream instead of a file; it never seeks, and each new
     camera frame asks for a redraw, so effects run on live video */
  const mediaUrls = new Map(), mediaBlobs = new Map(), videoEls = new Map(), streams = new Map();
  let movieVideos = null;
  const media = {
    onFrame: null,
    register(id,blob) { if (!mediaUrls.has(id)) { mediaUrls.set(id,URL.createObjectURL(blob)); mediaBlobs.set(id,blob); } },
    blob(id) { return mediaBlobs.get(id); },
    registerStream(id,stream) {
      streams.get(id)?.getTracks().forEach(t => { if (!stream.getTracks().includes(t)) t.stop(); });
      streams.set(id,stream);
      for (const v of videoEls.values()) if (v._src === id) { v.srcObject = stream; v.play().catch(() => {}); }
    },
    stopStream(id) { streams.get(id)?.getTracks().forEach(t => t.stop()); streams.delete(id); },
    live(id) { return typeof id === 'string' && id.startsWith('live:'); },
    has(id) { return mediaUrls.has(id) || streams.has(id); },
    video(l) {
      if (movieVideos?.has(l.id)) return movieVideos.get(l.id);
      if (streams.has(l.videoId)) {
        let v = videoEls.get(l.id);
        if (!v || v._src !== l.videoId) {
          v = document.createElement('video');
          v._src = l.videoId; v.muted = true; v.playsInline = true; v.autoplay = true; v.srcObject = streams.get(l.videoId);
          v._drawn = performance.now();
          /* ask for a redraw per camera frame, but only while the layer is still being drawn (deleted or hidden layers go quiet) */
          const tick = () => {
            if (!v.srcObject || v.srcObject.getVideoTracks().every(t => t.readyState === 'ended')) return;
            if (performance.now()-v._drawn > 1500) { setTimeout(tick,500); return; }
            media.onFrame?.(); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(tick) : setTimeout(tick,33);
          };
          v.addEventListener('loadeddata',tick,{once:true});
          v.play().catch(() => {});
          videoEls.set(l.id,v);
        }
        return v;
      }
      if (!mediaUrls.has(l.videoId)) return null;
      let v = videoEls.get(l.id);
      if (!v || v._src !== l.videoId) {
        v = document.createElement('video');
        v._src = l.videoId; v.src = mediaUrls.get(l.videoId);
        v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
        for (const ev of ['loadeddata','seeked']) v.addEventListener(ev,() => media.onFrame?.());
        videoEls.set(l.id,v);
      }
      return v;
    },
    releaseExcept(keep) {
      // A successful project replacement discards its history. Old decoders
      // and audio must not outlive it; sources shared with the next document
      // (including inactive artboards) are retained. IndexedDB is untouched.
      for (const v of videoEls.values()) {
        v.pause();v.muted=true;v.srcObject=null;v.removeAttribute('src');v.load();
      }
      videoEls.clear();
      for(const [id,url] of mediaUrls) if(!keep.has(id)){
        URL.revokeObjectURL(url);mediaUrls.delete(id);mediaBlobs.delete(id);
      }
      const retained=new Set([...streams].filter(([id])=>keep.has(id)).flatMap(([,stream])=>stream.getTracks()));
      for(const [id,stream] of streams) if(!keep.has(id)){
        for(const track of stream.getTracks())if(!retained.has(track))track.stop();
        streams.delete(id);
      }
    },
    elements() { return [...videoEls.values()]; }
  };
  const activeAt = (l,t) => l.dur === undefined || l.start === undefined || (t >= l.start && t < l.start+l.dur);
  async function prepare(doc) {
    await Promise.all(doc.layers.flatMap(l => [l.type === 'image' ? l.src : null,l.mask?.kind === 'bitmap' ? l.mask.src : null]).filter(Boolean).map(src => image(src).ready));   /* pictures and bitmap masks, so the first frame is already masked */
  }

  const {pathData,generateGeometry,geometryMarkup,geometryBounds,viewBox} = vector;
  const vectorCache = new WeakMap();
  function procedural(l) {
    let entry = vectorCache.get(l.definition);
    if (!entry) {
      const geometry = generateGeometry(l.definition);
      entry = {geometry, paths:geometry.map(path => new Path2D(pathData(path))),bounds:geometryBounds(geometry,0)};
      vectorCache.set(l.definition,entry);
    }
    return entry;
  }

  function drawVector(ctx,l) {
    const {geometry,paths} = procedural(l);
    ctx.lineCap = ctx.lineJoin = 'round';
    const alpha = ctx.globalAlpha;
    for (let i = 0; i < paths.length; i++) {
      const g = geometry[i];
      ctx.strokeStyle = g.stroke;
      ctx.lineWidth = g.strokeWidth;
      ctx.setLineDash(g.dash > 0 ? [g.dash,g.dash*.8+g.strokeWidth] : []);
      ctx.globalAlpha = alpha*(g.strokeOpacity ?? 1);
      ctx.stroke(paths[i]);
    }
    ctx.setLineDash([]); ctx.globalAlpha = alpha;
  }

  function vectorImage(l) {
    const surface = document.createElement('canvas');
    const [x,y,w,h] = viewBox(procedural(l).geometry);
    const density = Math.max(2,Math.min(4096/w,l.scale/100));
    surface.width = Math.ceil(w*density);
    surface.height = Math.ceil(h*density);
    const ctx = surface.getContext('2d');
    ctx.scale(surface.width/w,surface.height/h);
    ctx.translate(-x,-y);
    drawVector(ctx,l);
    return {src:surface.toDataURL('image/png'),width:w,height:h};
  }

  function project(l) {
    const key = [l.type,l.videoId,l.fill,l.stroke,l.strokeWidth,l.shape,l.width,l.height,l.text,l.font,l.fontSize,l.letterSpacing,l.align,l.lineHeight,l.fontWeight,fontEpoch,l.src,l.crop,l.points,l.points?.length,l.closed,l.breaks,lives.get(l.id)?.v,
      l.geo || l.line || l.paint || l.flow || l.italic || l.underline || l.strike || l.case || l.boxWidth ? JSON.stringify([l.geo,l.line,l.paint,l.flow,l.italic,l.underline,l.strike,l.case,l.boxWidth]) : 0];
    const cached = projections.get(l);
    if (cached && (cached.key === key || (Array.isArray(key) && key.every((v,i) => v === cached.key[i])))) return cached.value;
    const style = {originX:'center',originY:'center',objectCaching:false,fill:l.fill,
      stroke:l.stroke,strokeWidth:l.strokeWidth ?? 0,strokeLineJoin:'round',strokeLineCap:'round',...art.lineStyle(l)};
    let object, x = 0, y = 0;
    if (art.composed(l)) {
      const made = art.build(l,style); if (!made) return null; object = made; x = made.pathOffset?.x || 0; y = made.pathOffset?.y || 0;
    } else if (l.type === 'shape') {
      const {width,height} = l;
      if (l.shape === 'ellipse') object = new Ellipse({...style,rx:width/2,ry:height/2});
      else if (l.shape === 'triangle') object = new Triangle({...style,width,height});
      else object = new Rect({...style,width,height});
    } else if (l.type === 'text') {
      object = new FabricText(art.words(l),{...style,...art.textStyle(l),fontFamily:typeof StudioFonts !== 'undefined' ? StudioFonts.css(l.font) : l.font,fontSize:l.fontSize,charSpacing:l.letterSpacing || 0,textAlign:l.align || 'left',lineHeight:l.lineHeight || 1.16,fontWeight:l.fontWeight || 400});
    } else if (l.type === 'image') {
      const img = pictureOf(l);
      if (!img.naturalWidth) return null;
      const [cx,cy,cw,ch] = l.crop ?? [0,0,1,1];
      object = new FabricImage(img,{...style,cropX:cx*img.naturalWidth,cropY:cy*img.naturalHeight,
        width:cw*img.naturalWidth,height:ch*img.naturalHeight,
        scaleX:l.width/img.naturalWidth,scaleY:l.height/img.naturalHeight});
      x = (cx+cw/2-0.5)*l.width;
      y = (cy+ch/2-0.5)*l.height;
    } else if (l.type === 'video') {
      /* geometry only (selection, hit tests); the frame itself is drawn straight from the <video> in drawLayer */
      object = new Rect({...style,fill:'transparent',stroke:null,strokeWidth:0,width:l.width,height:l.height});
    } else if (l.type === 'brush' || l.type === 'path') {
      object = new Path(pathData(l),{...style,fill:l.closed || l.breaks ? l.fill : null,fillRule:'evenodd',
        strokeWidth:l.strokeWidth || (l.closed ? 0 : 4)});
      x = object.pathOffset.x;
      y = object.pathOffset.y;
    } else return null;
    if (l.paint && !(object instanceof art.Composed)) { const paint = art.filler(l.paint,object); if (object.fill || l.type === 'text') object.set({fill:paint}); }
    object.set({left:x,top:y});
    object.setCoords();
    const value = {object,x,y};
    projections.set(l,{key,value});
    return value;
  }

  function chromeRings(ctx,size) {
    ctx.beginPath();
    ctx.ellipse(0,0,size*.33,size*.18,-.46,0,Math.PI*2);
    ctx.moveTo(Math.cos(-.46)*size*.18,Math.sin(-.46)*size*.18);
    ctx.ellipse(0,0,size*.18,size*.38,-.46,0,Math.PI*2);
  }

  function crt(ctx,w,h) {
    ctx.fillStyle = '#d8e4dd';
    for (let y=-h/2;y<h/2;y+=10) ctx.fillRect(-w/2,y,w,2);
    ctx.fillStyle = '#8db8ba';
    for (let i=0;i<650;i++) ctx.fillRect(Math.sin(i*17.1)*w*.48,Math.cos(i*12.2)*h*.48,3,3);
  }

  function drawProcedural(ctx,type,w,h,scale,layer) {
    if (type === 'background' && layer?.fill) {
      ctx.fillStyle = layer.fill;
      ctx.fillRect(-w/2,-h/2,w,h);
    } else if (type === 'background') {
      const g = ctx.createRadialGradient(0,0,20,0,0,Math.max(w,h)*.7);
      g.addColorStop(0,'#494a4b');
      g.addColorStop(.6,'#1d1e20');
      g.addColorStop(1,'#090a0b');
      ctx.fillStyle = g;
      ctx.fillRect(-w/2,-h/2,w,h);
    } else if (type === 'gradient') {
      const value = layer.gradient ?? {kind:'linear',from:[-w/2,0],to:[w/2,0],start:'#e9e5db',end:'#101112'};
      if (value.kind === 'free' && value.points?.length > 1) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(freeform(value.points,w,h),-w/2,-h/2,w,h); return; }
      const from = value.from ?? [-w/2,0], to = value.to ?? [w/2,0];
      const g = value.kind === 'radial'
        ? ctx.createRadialGradient(from[0],from[1],0, ...(value.radialMode === 'center' ? from : to),Math.max(1,Math.hypot(to[0]-from[0],to[1]-from[1])))
        : ctx.createLinearGradient(from[0],from[1],to[0],to[1]);
      if (Array.isArray(value.stops) && value.stops.length >= 2) for (const s of value.stops) g.addColorStop(Math.max(0,Math.min(1,s.at)),s.color);
      else { g.addColorStop(0,value.start ?? '#e9e5db'); g.addColorStop(1,value.end ?? '#101112'); }
      ctx.fillStyle = g;
      ctx.fillRect(-w/2,-h/2,w,h);
    } else if (type === 'chrome') {
      const size = Math.min(w,h);
      ctx.shadowColor = '#e1dfd9';
      ctx.shadowBlur = size*.045*scale;
      ctx.lineWidth = size*.13;
      const grad = ctx.createLinearGradient(-size*.38,-size*.36,size*.38,size*.36);
      [[0,'#f8f5ef'],[.15,'#3d4146'],[.29,'#e8e4dc'],[.49,'#14171a'],[.7,'#dad8d2'],
        [.86,'#42474b'],[1,'#f2eee7']].forEach(([at,color]) => grad.addColorStop(at,color));
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0,0,size*.33,size*.18,-.46,0,Math.PI*2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0,0,size*.18,size*.38,-.46,0,Math.PI*2);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff80';
      ctx.beginPath();
      ctx.ellipse(0,0,size*.31,size*.18,-.46,0,Math.PI*2);
      ctx.stroke();
    } else if (type === 'crt') crt(ctx,w,h);
  }

  const raster = document.createElement('canvas');

  /* Text warp: the live text is drawn flat into a scratch canvas, then re-sampled in one-pixel columns. Each column is
     shifted and stretched vertically by the warp function, so the text stays editable and nothing is baked. */
  const warpScratch = document.createElement('canvas');
  const WARP = {
    arc:(u,b) => ({dy:-b*(1-(2*u-1)**2)*.5,sy:1}),
    arch:(u,b) => ({dy:-b*Math.sin(u*Math.PI)*.5,sy:1}),
    bulge:(u,b) => ({dy:0,sy:1+b*(1-(2*u-1)**2)*.9}),
    flag:(u,b) => ({dy:b*.25*Math.sin(u*Math.PI*2),sy:1}),
    wave:(u,b) => ({dy:b*.2*Math.sin(u*Math.PI*4),sy:1}),
    rise:(u,b) => ({dy:0,sy:1+b*(u-.5)*1.4}),
    fisheye:(u,b) => ({dy:0,sy:1+b*(.5-Math.abs(u-.5))*1.6})
  };
  function drawWarped(ctx,object,warp) {
    const bw = Math.max(1,Math.ceil(object.width+(object.strokeWidth||0))), bh = Math.max(1,Math.ceil(object.height+(object.strokeWidth||0)));
    const fn = WARP[warp.style]; if (!fn) { object.render(ctx); return; }
    const b = warp.bend/100, pad = Math.ceil(bh*Math.abs(b)*1.2)+4, W = bw, H = bh+pad*2;
    if (warpScratch.width < W || warpScratch.height < H) { warpScratch.width = Math.max(W,warpScratch.width); warpScratch.height = Math.max(H,warpScratch.height); }
    const g = warpScratch.getContext('2d'); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,warpScratch.width,warpScratch.height);
    g.save(); g.translate(W/2,H/2); object.globalCompositeOperation = 'source-over'; object.render(g); g.restore();
    for (let x = 0; x < W; x++) {
      const {dy,sy} = fn((x+.5)/W,b), shift = dy*bh, h2 = Math.max(.5,H*sy);
      ctx.drawImage(warpScratch,x,0,1,H,x-W/2,shift-(H/2)*sy,1.0001,h2);
    }
  }
  function drawLayer(ctx,l,w,h,composite = true,opacity = l.opacity) {
    const p = center(l,w,h), scale = l.scale/100;
    ctx.save();
    if (composite) {
      ctx.globalAlpha = opacity/100;
      ctx.globalCompositeOperation = l.blend;
    }
    ctx.translate(p.x,p.y);
    ctx.transform(...StudioKit.matrix(l),0,0);
    const projected = project(l);
    if (l.type === 'video') {
      const v = media.video(l);
      if (v) v._drawn = performance.now();
      if (v && v.videoWidth && v.readyState >= 2) ctx.drawImage(v,-l.width/2,-l.height/2,l.width,l.height);
    } else if (projected && l.type === 'text' && l.warp && l.warp.bend && !l.flow) {
      projected.object.globalCompositeOperation = composite ? l.blend : 'source-over';
      drawWarped(ctx,projected.object,l.warp);
    } else if (projected) {
      projected.object.globalCompositeOperation = composite ? l.blend : 'source-over';
      projected.object.render(ctx);
    } else if (l.type === 'procedure') drawVector(ctx,l);
    else if (l.type === 'procgraph') drawProcGraph(ctx,l,w,h);
    else drawProcedural(ctx,l.type,w,h,scale,l);
    ctx.restore();
  }

  /* ---- procedural graph layers: the runtime (StudioProc) renders pixels at the graph's resolution, scaled into the artboard ---- */
  let liveDoc = null;
  const procEntries = new Map(), procScratch = document.createElement('canvas');
  /* Quality model: previews run at the graph's own resolution (240-720 px on the long side) and are scaled up on screen;
     a still export (setExact(true)) evaluates at the artboard's real size, up to EXACT_MAX pixels, and says so when it cannot. */
  let exact = false, exactNote = '';
  const EXACT_MAX = 16.8e6;
  const procStack = new Set(), rasterCache = new Map();
  /* what a node that reads layer `l` must watch: its geometry and paint, plus (for graph layers) its own graph, time and inputs */
  function layerSig(l,depth = 0) {
    if (!l) return 0;
    const base = [l.id,l.type,l.x,l.y,l.scale,l.rotation,l.width,l.height,l.shape,l.text,l.fontSize,l.letterSpacing,l.align,l.lineHeight,l.font,l.fill,l.stroke,l.strokeWidth,l.gradient,l.points,l.breaks,l.closed,l.crop,l.definition,l.src ? String(l.src).length : 0,l.opacity,l.visible];
    if (!StudioKit.plain(l) || l.geo || l.line || l.paint || l.flow || l.italic || l.underline || l.strike || l.case || l.boxWidth) base.push([l.flipX,l.flipY,l.skewX,l.skewY,l.geo,l.line,l.paint,l.flow,l.italic,l.underline,l.strike,l.case,l.boxWidth]);
    if (l.type === 'procgraph' && depth < 6) { const layers = liveDoc?.layers || []; base.push(liveDoc?.time ?? 0,JSON.stringify(l.graph),StudioProc.refsOf(l.graph).map(r => layerSig(layers.find(x => x.id === r.layer),depth+1))); }
    return JSON.stringify(base);
  }
  /* draw one layer, alone, into a W x H raster in artboard space (coordinates scale; nothing else changes) */
  function layerCanvas(l,W,H) {
    const [dw,dh] = dimensions(liveDoc), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d',{willReadFrequently:true}); g.scale(W/dw,H/dh);
    if (l.type === 'background') { g.fillStyle = l.fill || '#000'; g.fillRect(0,0,dw,dh); }
    else if (l.type === 'procgraph') { g.save(); g.translate(dw/2,dh/2); drawProcGraph(g,l,dw,dh); g.restore(); }
    else drawLayer(g,l,dw,dh,false);
    return cv;
  }
  /* one layer alone as pixels at W x H, with its look and layer style applied; its mask comes back separately (a canvas with the coverage in alpha, or null).
     For layered exports (PSD). Call after a render so liveDoc is the current document. */
  function layerRaster(l,W,H) {
    const [dw] = dimensions(liveDoc), k = W/dw;
    let cv = layerCanvas(l,W,H);
    if (l.look && typeof StudioLooks !== 'undefined') { try { cv = StudioLooks.apply(cv,l.look,W,H,liveDoc.time ?? 0) || cv; } catch { /* keep the plain layer */ } }
    if (l.style) applyFx(cv.getContext('2d'),{...l,mask:null},W,H,k,liveDoc);
    let mask = l.mask ? maskSurface(l.mask,W,H,k,l,liveDoc) : null;
    if (l.pictureClip) {
      // PSD's editable raster mask combines the existing mask with the
      // evaluated clipping base. Keep the original link in Studio JSON.
      const both = document.createElement('canvas'); both.width=W; both.height=H;
      const g = both.getContext('2d'), target = pictureClipMasks.get(l.pictureClip);
      if (target && StudioDocument.pictureClipState(liveDoc.layers,l,liveDoc.time ?? 0) === 'ok') {
        g.drawImage(target,0,0,W,H);
        if (mask) { g.globalCompositeOperation = 'destination-in'; g.drawImage(mask,0,0); }
      }
      mask = both;
    }
    return {canvas:cv,mask};
  }
  const rasterizeLayer = (l,W,H) => layerCanvas(l,W,H).getContext('2d').getImageData(0,0,W,H).data;
  function procSource(kind,type,layerId,W,H,fit) {
    const layers = liveDoc?.layers || [];
    if (type === 'render' || type === 'mask') {
      const l = layerId && layers.find(x => x.id === layerId);
      if (kind === 'key') return layerSig(l);
      if (!l) return null;
      if (procStack.has(l.id)) throw Error('That layer reads this graph back, so it cannot be used as an input here.');
      const key = layerSig(l)+'|'+W+'x'+H, hit = rasterCache.get(l.id+'|'+type);
      let px = hit && hit.key === key ? hit.px : null;
      if (!px) { px = rasterizeLayer(l,W,H); rasterCache.set(l.id+'|'+type,{key,px}); if (rasterCache.size > 24) rasterCache.delete(rasterCache.keys().next().value); }
      if (type === 'render') return px;
      const plane = new Uint8ClampedArray(W*H); const luma = fit === 'luma';
      for (let i = 0,j = 0; j < plane.length; i += 4,j++) plane[j] = luma ? px[i+3]*(.299*px[i]+.587*px[i+1]+.114*px[i+2])/255 : px[i+3];
      return plane;
    }
    const l0 = liveDoc?.__sources || layers, l = (layerId && l0.find(x => x.id === layerId && x.type === type)) || l0.find(x => x.type === type);
    if (kind === 'key') return l ? [l.id,type === 'image' ? String(l.src).length : 0,JSON.stringify(l.crop || null)] : null;
    if (!l) return null;
    let src, sw, sh;
    if (type === 'video') { const v = media.video(l); if (v) v._drawn = performance.now(); if (!v || !v.videoWidth || v.readyState < 2) return null; src = v; sw = v.videoWidth; sh = v.videoHeight; }
    else { const im = pictureOf(l); if (!im || !im.naturalWidth) return null; src = im; sw = im.naturalWidth; sh = im.naturalHeight; }
    if (procScratch.width !== W) procScratch.width = W; if (procScratch.height !== H) procScratch.height = H;
    const g = procScratch.getContext('2d',{willReadFrequently:true}); g.clearRect(0,0,W,H);
    const k = fit === 'stretch' ? null : fit === 'contain' ? Math.min(W/sw,H/sh) : Math.max(W/sw,H/sh), dw = k ? sw*k : W, dh = k ? sh*k : H;
    g.drawImage(src,(W-dw)/2,(H-dh)/2,dw,dh);
    return g.getImageData(0,0,W,H).data;
  }
  function drawProcGraph(ctx,l,w,h) {
    if (!l.graph) return;
    let e = procEntries.get(l.id); if (!e) { e = {rt:new StudioProc.Runtime(l.graph,{}),cv:document.createElement('canvas'),errors:new Map()}; procEntries.set(l.id,e); }
    e.rt.setGraph(l.graph); e.rt.source = procSource;
    /* GPU when the device has WebGL2 (and the context is alive); otherwise the same graph runs on the CPU */
    const gpu = typeof StudioProcGPU !== 'undefined' && l.graph.cpu !== true ? StudioProcGPU.get() : null; e.rt.setGPU(gpu && !gpu.lost ? gpu : null);
    const res = Math.min(l.graph.res || 480,e.rt.gpu ? 4096 : 720), ar = w/h;   /* above 720 px only on the GPU */ let W = Math.round(ar >= 1 ? res : res*ar), H = Math.round(ar >= 1 ? res/ar : res);
    e.mode = 'preview';
    if (exact) { const k = Math.min(1,Math.sqrt(EXACT_MAX/(w*h))); W = Math.max(8,Math.round(w*k)); H = Math.max(8,Math.round(h*k)); e.mode = 'exact'; if (k < 1) exactNote = `The graph was evaluated at ${W} x ${H}, below the ${w} x ${h} artboard: that is the largest still size this build renders.`; }
    if (procStack.has(l.id)) { e.errors = new Map([['output','This graph reads itself.']]); return; }
    procStack.add(l.id);
    let r; const t0 = performance.now(); try { r = e.rt.render(liveDoc?.time ?? 0,W,H); } finally { procStack.delete(l.id); }
    e.errors = r.errors; e.stats = r.stats; e.warnings = r.warnings; e.size = [W,H]; e.backend = r.backend;
    if (r.gpuImage) { e.rt.gpu.present(r.gpuImage,e.cv); e.ms = (e.ms ?? 0)*.8+(performance.now()-t0)*.2; ctx.imageSmoothingEnabled = true; ctx.drawImage(e.cv,-w/2,-h/2,w,h); }
    else if (r.image) { e.ms = (e.ms ?? 0)*.8+(performance.now()-t0)*.2; if (e.cv.width !== W) e.cv.width = W; if (e.cv.height !== H) e.cv.height = H; e.cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.image),W,H),0,0); ctx.imageSmoothingEnabled = true; ctx.drawImage(e.cv,-w/2,-h/2,w,h); }
  }
  const procStatus = id => { const e = procEntries.get(id); return e ? {errors:e.errors,stats:e.stats,canvas:e.cv,warnings:e.warnings || [],size:e.size,mode:e.mode,backend:e.backend,ms:e.ms} : null; };
  const procPeek = (layerId,nodeId) => { const e = procEntries.get(layerId), r = e?.rt.peek(nodeId); return r && e.size ? {...r,size:e.size} : null; };
  const setExact = on => { exact = !!on; exactNote = ''; };

  /* freeform gradient: every pixel is the mix of all points, nearer ones counting far more, mixed in Oklab so two strong colours do not go grey between them */
  const freeCache = new Map();
  function freeform(points,w,h) {
    const key = JSON.stringify([points,Math.round(w/h*100)]); if (freeCache.has(key)) return freeCache.get(key);
    const k = 288/Math.max(w,h), W = Math.max(8,Math.round(w*k)), H = Math.max(8,Math.round(h*k)), cv = document.createElement('canvas'), lin = v => { v /= 255; return v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4; }, out = v => (v <= .0031308 ? v*12.92 : 1.055*Math.max(0,v)**(1/2.4)-.055)*255; cv.width = W; cv.height = H;
    const P = points.map(q => { const n = parseInt(q.color.slice(1),16), r = lin(n>>16), g = lin(n>>8&255), b = lin(n&255), a = Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b), c = Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b), d = Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b); return [q.x*W,q.y*H,.2104542553*a+.793617785*c-.0040720468*d,1.9779984951*a-2.428592205*c+.4505937099*d,.0259040371*a+.7827717662*c-.808675766*d,(q.size || 1)**2]; });
    const ctx = cv.getContext('2d'), img = ctx.createImageData(W,H), D = img.data, e = (W*W+H*H)*.0009;
    for (let y = 0,i = 0; y < H; y++) for (let x = 0; x < W; x++,i += 4) { let s = 0, L = 0, A = 0, B = 0; for (const q of P) { const d = ((x+.5-q[0])**2+(y+.5-q[1])**2)/q[5]+e, t = 1/(d*Math.sqrt(d)); s += t; L += q[2]*t; A += q[3]*t; B += q[4]*t; } L /= s; A /= s; B /= s; const a = (L+.3963377774*A+.2158037573*B)**3, c = (L-.1055613458*A-.0638541728*B)**3, d = (L-.0894841775*A-1.291485548*B)**3, n = ((x*7+y*13)%16)/16-.5; D[i] = out(4.0767416621*a-3.3077115913*c+.2309699292*d)+n; D[i+1] = out(-1.2684380046*a+2.6097574011*c-.3413193965*d)+n; D[i+2] = out(-.0041960863*a-.7034186147*c+1.707614701*d)+n; D[i+3] = 255; }
    ctx.putImageData(img,0,0); if (freeCache.size > 24) freeCache.delete(freeCache.keys().next().value); freeCache.set(key,cv); return cv;
  }
  const groupCvs = []; let adjSnap = null, clipOut = null, blendScratch = null;
  /* Coverage is captured from the already rendered base, before its blend
     into the backdrop. Unlike a bitmap mask this follows transforms, live
     video, animated opacity, crops and all existing layer effects. */
  const pictureClipMasks = new Map(), clipBuffers = new Map();
  function retainCoverage(id,source,opacity,masks) {
    const c = clipBuffers.get(id) || document.createElement('canvas');
    clipBuffers.set(id,c);
    if (c.width !== source.width) c.width = source.width;
    if (c.height !== source.height) c.height = source.height;
    const g = c.getContext('2d'); g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,c.width,c.height); g.globalAlpha = opacity/100;
    g.globalCompositeOperation = 'source-over'; g.drawImage(source,0,0); g.globalAlpha = 1;
    masks.set(id,c);
  }
  function finishPicture(ctx,l,source,opacity,clipCv,keep,masks) {
    if (clipCv) {
      const g = source.getContext('2d'); g.save(); g.setTransform(1,0,0,1,0,0); g.globalAlpha=1;
      g.globalCompositeOperation='destination-in'; g.drawImage(clipCv,0,0); g.restore();
    }
    if (keep) retainCoverage(l.id,source,opacity,masks);
    if (!l.__clipOnly) compositeSurface(ctx,source,l.blend,opacity);
  }
  /* The cached coverage is also used by hit testing and layered exports.
     A missing or hidden base never reveals the clipped picture. */
  function pictureClipHit(l,x,y) {
    if (!l.pictureClip) return true;
    const c = pictureClipMasks.get(l.pictureClip);
    if (!c || !liveDoc) return false;
    const [w,h] = dimensions(liveDoc), px=Math.floor(x*c.width/w),py=Math.floor(y*c.height/h);
    return px >= 0 && py >= 0 && px < c.width && py < c.height && c.getContext('2d').getImageData(px,py,1,1).data[3] > 20;
  }
  /* Isolate a layer before blending so overlapping strokes and warped slices
     don't each blend separately into the backdrop. Reuse one surface. */
  function compositeSurface(ctx,source,mode,opacity) {
    if (!opacity) return;
    if (StudioBlend.isCustom(mode)) {
      const W=ctx.canvas.width,H=ctx.canvas.height;
      const dst=ctx.getImageData(0,0,W,H), src=source.getContext('2d').getImageData(0,0,W,H);
      StudioBlend.compositeRGBA(dst.data,src.data,mode,opacity/100,W);
      ctx.putImageData(dst,0,0);
      return;
    }
    ctx.save(); ctx.setTransform(1,0,0,1,0,0);
    ctx.globalAlpha=opacity/100; ctx.globalCompositeOperation=mode;
    ctx.drawImage(source,0,0); ctx.restore();
  }
  /* ---- layer styles and masks (data model: layerfx.js). Applied to the layer's own surface before it is blended into the picture. ---- */
  const fxPost = l => (typeof StudioLayerFx !== 'undefined') && (!!l.mask || StudioLayerFx.hasStyle(l) || l.fillOpacity < 100);
  const fxSurf = {a:null,b:null,m:null};
  const fxCanvas = (key,W,H) => { const c = fxSurf[key] ||= document.createElement('canvas'); if (c.width !== W) c.width = W; if (c.height !== H) c.height = H; return c; };
  const rgba = (hex,opacity) => { const n = parseInt(hex.slice(1),16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${opacity/100})`; };
  function maskSurface(m,W,H,k,t,doc) {
    const c = fxCanvas('m',W,H), g = c.getContext('2d'), [dw,dh] = dimensions(doc);
    g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.shadowColor = 'transparent'; g.clearRect(0,0,W,H);
    const toPx = () => g.setTransform(k,0,0,k,0,0);
    if (m.kind === 'rect' || m.kind === 'ellipse') {
      toPx(); g.fillStyle = '#fff';
      const path = () => { g.beginPath(); if (m.kind === 'rect') g.rect(m.x,m.y,m.w,m.h); else g.ellipse(m.x+m.w/2,m.y+m.h/2,m.w/2,m.h/2,0,0,Math.PI*2); };
      if (m.feather > 0) { /* a feathered edge: draw the shape far off-canvas and keep only its blurred shadow */
        const far = W+dw*2; g.setTransform(k,0,0,k,-far*k,0); g.shadowColor = '#fff'; g.shadowBlur = m.feather*k*.9; g.shadowOffsetX = far*k;
        path(); g.fill(); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0;
      } else { path(); g.fill(); }
    } else if (m.kind === 'gradient') {
      toPx(); const grad = g.createLinearGradient(m.from[0],m.from[1],m.to[0],m.to[1]);
      grad.addColorStop(0,'rgba(255,255,255,1)'); grad.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle = grad; g.fillRect(0,0,dw,dh);
    } else if (m.kind === 'layer') {
      const src = (doc.layers || []).find(x => x.id === m.ref);
      if (!src || src.id === t.id) return null;
      const lc = layerCanvas(src,W,H); g.drawImage(lc,0,0);
      if (m.channel === 'luma') { const px = g.getImageData(0,0,W,H), d = px.data; for (let i = 0; i < d.length; i += 4) { d[i+3] = d[i+3]*(.299*d[i]+.587*d[i+1]+.114*d[i+2])/255; } g.putImageData(px,0,0); }
    } else if (m.kind === 'bitmap') {
      const im = lives.get('mask:'+t.id)?.canvas || image(m.src).img; if (!im || !im.naturalWidth) return null;
      toPx(); g.drawImage(im,0,0,dw,dh);
    }
    if (m.invert) { const px = g.getImageData(0,0,W,H), d = px.data; for (let i = 3; i < d.length; i += 4) d[i] = 255-d[i]; g.putImageData(px,0,0); }
    return c;
  }
  function applyFx(g,l,W,H,k,doc) {
    g.save(); g.setTransform(1,0,0,1,0,0); g.globalAlpha = 1;
    if (l.mask) {
      const mc = maskSurface(l.mask,W,H,k,l,doc);
      if (mc) { g.globalCompositeOperation = 'destination-in'; g.drawImage(mc,0,0); g.globalCompositeOperation = 'source-over'; }
      else if (l.mask.kind === 'layer' || l.mask.kind === 'bitmap') { /* source not ready or missing: show the layer unmasked rather than hide it */ }
    }
    const s = l.style;
    if (s) {
      if (s.overlay) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(s.overlay.color,s.overlay.opacity); g.fillRect(0,0,W,H); g.globalCompositeOperation = 'source-over'; }
      const body = fxCanvas('a',W,H); { const b = body.getContext('2d'); b.setTransform(1,0,0,1,0,0); b.globalCompositeOperation = 'copy'; b.drawImage(g.canvas,0,0); b.globalCompositeOperation = 'source-over'; }
      const under = (draw) => { g.globalCompositeOperation = 'destination-over'; draw(); g.globalCompositeOperation = 'source-over'; };
      const halo = (x,y,blur,color,opacity,passes) => {
        const far = W*2+Math.abs(x)+Math.abs(blur)*4, t = fxCanvas('b',W,H), tg = t.getContext('2d');
        tg.setTransform(1,0,0,1,0,0); tg.clearRect(0,0,W,H);
        tg.shadowColor = rgba(color,opacity); tg.shadowBlur = blur; tg.shadowOffsetX = far+x; tg.shadowOffsetY = y;
        for (let i = 0; i < passes; i++) tg.drawImage(body,-far,0);
        tg.shadowColor = 'transparent'; tg.shadowBlur = 0; tg.shadowOffsetX = 0; tg.shadowOffsetY = 0;
        under(() => g.drawImage(t,0,0));
      };
      if (s.stroke && s.stroke.width > 0) {
        const t = fxCanvas('b',W,H), tg = t.getContext('2d'), r = s.stroke.width*k, steps = Math.max(12,Math.min(48,Math.round(r*2)));
        tg.setTransform(1,0,0,1,0,0); tg.globalCompositeOperation = 'source-over'; tg.clearRect(0,0,W,H);
        for (let i = 0; i < steps; i++) { const a = i/steps*Math.PI*2; tg.drawImage(body,Math.cos(a)*r,Math.sin(a)*r); }
        tg.globalCompositeOperation = 'source-in'; tg.fillStyle = rgba(s.stroke.color,100); tg.fillRect(0,0,W,H); tg.globalCompositeOperation = 'source-over';
        g.globalAlpha = s.stroke.opacity/100; under(() => g.drawImage(t,0,0)); g.globalAlpha = 1;
      }
      if (s.glow) halo(0,0,s.glow.blur*k,s.glow.color,s.glow.opacity,2);
      if (s.shadow) halo(s.shadow.x*k,s.shadow.y*k,s.shadow.blur*k,s.shadow.color,s.shadow.opacity,1);
      /* fill opacity: knock the picture out of its own styles, then put it back at the fill strength */
      if (l.fillOpacity < 100) {
        g.globalCompositeOperation = 'destination-out'; g.drawImage(body,0,0);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = l.fillOpacity/100; g.drawImage(body,0,0);
      }
    } else if (l.fillOpacity < 100) { g.globalCompositeOperation = 'destination-in'; g.fillStyle = `rgba(0,0,0,${l.fillOpacity/100})`; g.fillRect(0,0,W,H); }
    g.restore();
  }
  function blendLayer(ctx,l,drawSource,opacity = l.opacity,clipCv = null,keep = false,masks = pictureClipMasks) {
    if (!blendScratch) blendScratch=document.createElement('canvas');
    const W=ctx.canvas.width,H=ctx.canvas.height;
    if(blendScratch.width!==W)blendScratch.width=W;
    if(blendScratch.height!==H)blendScratch.height=H;
    const g=blendScratch.getContext('2d');
    g.save(); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,W,H);
    g.setTransform(ctx.getTransform()); g.globalAlpha=1; g.globalCompositeOperation='source-over';
    const k = ctx.getTransform().a;
    try { drawSource(g); } finally { g.restore(); }
    if (fxPost(l)) applyFx(g,l,W,H,k,liveDoc);
    finishPicture(ctx,l,blendScratch,opacity,clipCv,keep,masks);
  }
  /* a moved copy of a layer; it keeps the text and path measurements of the original, which do not depend on where it stands */
  function poseLayer(l,p) { const c = StudioAnim.posed(l,p); delete c.anim; project(l); const known = projections.get(l); if (known) projections.set(c,known); return c; }
  /* letters, words, lines and wipes: the finished layer (with its effects) is drawn once, then shown through moving windows */
  function drawPieces(ctx,l,p,doc,gpu,scale,opacity,clipCv,keep,masks) {
    const cw = ctx.canvas.width, ch = ctx.canvas.height, [w,h] = dimensions(doc);
    const whole = pieceCv[0] ??= document.createElement('canvas'), out = pieceCv[1] ??= document.createElement('canvas');
    draw(whole,{...doc,layers:[{...l,opacity:100,opacityKeys:undefined,blend:'source-over',pictureClip:undefined,__clipOnly:false}]},gpu,scale,true,new Map());
    if (out.width !== cw) out.width = cw; if (out.height !== ch) out.height = ch;
    const g = out.getContext('2d'), c = center(l,w,h), k = l.scale/100, m = StudioKit.matrix(l), [ia,ib,ic,id] = m, det = ia*id-ib*ic || 1e-9;
    g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,cw,ch);
    const place = () => { g.setTransform(cw/w,0,0,ch/h,0,0); g.translate(c.x,c.y); g.transform(...m,0,0); };
    /* undo the layer transform, so the finished picture lands exactly where it was before the piece moved */
    const paint = () => { g.transform(id/det,-ib/det,-ic/det,ia/det,0,0); g.translate(-c.x,-c.y); g.drawImage(whole,0,0,w,h); };
    if (p.wipe) {
      const [side,q] = p.wipe, box = localBox(l,w,h), pad = Math.max(box.w,box.h)*.06+20/k, x = box.x-pad, y = box.y-pad, W = box.w+pad*2, H = box.h+pad*2;
      g.save(); place(); g.beginPath();
      if (side === 'left') g.rect(x,y,W*q,H); else if (side === 'up') g.rect(x,y+H*(1-q),W,H*q); else g.arc(x+W/2,y+H/2,Math.hypot(W,H)/2*q,0,Math.PI*2);
      g.clip(); paint(); g.restore();
    } else {
      const units = textUnits(l,p.text.def.unit), n = units.length;
      units.forEach((u,i) => {
        const m = StudioAnim.unitPose(p.text,i,n,u.h); if (m.o <= 0) return;
        g.save(); g.globalAlpha = m.o; place();
        const mx = u.x+u.w/2, my = u.y+u.h/2; g.translate(mx+m.x,my+m.y); g.rotate(radians(m.r)); g.scale(m.s,m.s); g.translate(-mx,-my);
        g.beginPath(); g.rect(u.x-u.l,u.y-(u.t || 0),u.w+u.l+u.r,u.h+(u.t || 0)+(u.b || 0)); g.clip(); paint(); g.restore();
      });
    }
    finishPicture(ctx,l,out,opacity,clipCv,keep,masks);
  }
  const pieceCv = [];
  function localBox(l,w,h) { const p = corners(l,w,h).map(q => local(l,q,w,h)), x = Math.min(...p.map(q => q.x)), y = Math.min(...p.map(q => q.y)); return {x,y,w:Math.max(...p.map(q => q.x))-x,h:Math.max(...p.map(q => q.y))-y}; }
  /* where each letter, word or line sits, from the same measurements the text is drawn with. l and r are slack at the outer edges, where nothing else is. */
  function textUnits(l,unit) {
    const o = project(l)?.object; if (!o?.__charBounds || l.warp?.bend) { return [{...localBox(l,...dimensions(liveDoc)),l:40,r:40}]; }
    const out = [], H = o.height; let y = -H/2;
    o._textLines.forEach((chars,row) => {
      const h = o.getHeightOfLine(row), x0 = -o.width/2+o._getLineLeftOffset(row), slack = l.fontSize*.4, line = [];
      let run = null;
      chars.forEach((ch,i) => {
        const b = o.__charBounds[row][i]; if (!b) return;
        const space = !String(ch).trim();
        if (unit === 'letter') { if (!space) line.push({x:x0+b.left,y,w:b.kernedWidth || b.width,h,l:0,r:0}); return; }
        if (unit === 'word' && space) { run = null; return; }
        if (!run) line.push(run = {x:x0+b.left,y,w:0,h,l:0,r:0});
        run.w = x0+b.left+b.width-run.x;
      });
      if (line.length) { line[0].l = slack; line[line.length-1].r = slack; for (const u of line) { u.t = row ? 0 : slack; u.b = row === o._textLines.length-1 ? slack : 0; } }
      out.push(...line); y += h;
    });
    return out.length ? out : [{x:-o.width/2,y:-H/2,w:o.width,h:H,l:0,r:0}];
  }
  /* scale > 1 re-renders the vectors at screen resolution so shapes and text stay crisp when zoomed in */
  /* nested = drawing the members of a group into their own surface: no document-wide stages (mode, legacy CRT chain) and no GPU frame bookkeeping */
  function draw(canvas,doc,gpu,scale = 1,nested = false,masks = nested ? new Map() : pictureClipMasks) {
    const [w,h] = dimensions(doc), cw = Math.round(w*scale), ch = Math.round(h*scale);
    if (!nested) {
      liveDoc = doc; masks.clear();
      const keep = new Set(doc.layers.map(l => l.pictureClip).filter(Boolean));
      for (const id of clipBuffers.keys()) if (!keep.has(id)) clipBuffers.delete(id);
    }
    const targets = new Set(doc.layers.filter(l => l.pictureClip && StudioDocument.pictureClipState(doc.layers,l,doc.time ?? 0) === 'ok').map(l => l.pictureClip));
    /* graph layers that left the document give back their GPU memory (they rebuild if undo brings them back) */
    if (!nested && procEntries.size && performance.now()-(draw.swept || 0) > 4000) { draw.swept = performance.now(); const ids = new Set(doc.layers.map(l => l.id)); for (const [id,e] of procEntries) if (!ids.has(id)) { e.rt.dispose(); procEntries.delete(id); } }
    const headers = new Set(doc.layers.filter(g => g.type === 'group').map(g => g.id));
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,cw,ch);
    ctx.setTransform(cw/w,0,0,ch/h,0,0);
    if (!nested) gpu?.begin();
    for (let i=doc.layers.length-1;i>=0;i--) {
      let l = doc.layers[i];
      if (l.group && headers.has(l.group)) continue;   /* members are drawn by their group */
      if (l.type === 'group') {
        if (!l.visible || !l.opacity) continue;
        const family = StudioDocument.familyOf(doc.layers,[l.id]), kids = doc.layers.filter(k => k !== l && family.has(k.id)); if (!kids.length) continue;
        const groupCv = groupCvs.pop() || document.createElement('canvas');   /* one surface per level that is being drawn */
        draw(groupCv,{...doc,layers:kids},gpu,scale,true,masks);
        compositeSurface(ctx,groupCv,l.blend,l.opacity); groupCvs.push(groupCv);
        continue;
      }
      const keep = targets.has(l.id);
      let pictureMask = null;
      if (l.pictureClip) {
        if (StudioDocument.pictureClipState(doc.layers,l,doc.time ?? 0) !== 'ok') continue;
        pictureMask = masks.get(l.pictureClip);
        if (!pictureMask) continue;
      }
      let opacity = opacityAt(l,doc.time ?? 0);
      if (!l.visible || !opacity || !activeAt(l,doc.time ?? 0)) continue;
      if (l.anim) {
        const p = StudioAnim.pose(l,doc.time ?? 0,doc,Math.min(w,h));
        if (p) {
          if (p.o <= .001 || (p.wipe && p.wipe[1] <= .001)) continue;
          l = poseLayer(l,p); opacity *= p.o;
          if (p.wipe || p.text) { drawPieces(ctx,l,p,doc,gpu,scale,opacity,pictureMask,keep,masks); continue; }
        }
      }
      if (l.type === 'adjustment') {
        /* clipped: only where the target layer paints (see StudioDocument.clipState); a hidden or missing target shows nothing */
        let clipCv = null;
        if (l.clip) { if (StudioDocument.clipState(liveDoc?.layers || doc.layers,l,doc.time ?? 0) !== 'ok') continue; clipCv = layerCanvas((liveDoc?.layers || doc.layers).find(x => x.id === l.clip),cw,ch); }
        if (!adjSnap) adjSnap = document.createElement('canvas');
        adjSnap.width = cw; adjSnap.height = ch;
        adjSnap.getContext('2d').drawImage(canvas,0,0);
        let out = StudioLooks.adjust(adjSnap,l,cw,ch,doc.time ?? 0,cw/w);
        if (clipCv) {
          if (!clipOut) clipOut = document.createElement('canvas');
          clipOut.width = cw; clipOut.height = ch;
          const cg = clipOut.getContext('2d'); cg.drawImage(out,0,0); cg.globalCompositeOperation = 'destination-in'; cg.drawImage(clipCv,0,0); cg.globalCompositeOperation = 'source-over';
          out = clipOut;
        }
        ctx.save();
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,cw,ch);
        ctx.drawImage(adjSnap,0,0);
        compositeSurface(ctx,out,l.blend,l.opacity);
        ctx.restore();
        continue;
      }
      let frame;
      const makeRaster = () => {
        if (raster.width !== w) raster.width = w;
        if (raster.height !== h) raster.height = h;
        const input = raster.getContext('2d');
        input.clearRect(0,0,w,h);
        drawLayer(input,l,w,h,false);
        return raster;
      };
      if (gpu && l.chain) {
        const projection = l.type === 'procedure' ? procedural(l) : project(l)?.object ?? l.type;
        const key = l.type === 'scene' ? 'scene' : null;
        if (key) frame = gpu.renderLayer(l,doc,w,h,makeRaster,key);
        else frame = gpu.renderLayer(l,doc,w,h,makeRaster,
          rasterSignature(l,projection));
      }
      if (!frame && l.type === 'procedure' && (opacity !== 100 || l.blend !== 'source-over')) frame = makeRaster();
      if (l.look) { frame = StudioLooks.apply(frame || makeRaster(),l.look,w,h,doc.time ?? 0); }
      if (frame) {
        const paint = g => {
          if (l.type === 'scene') {
            const p = center(l,w,h);
            g.translate(p.x,p.y); g.rotate(radians(l.rotation)); g.scale(l.scale/100,l.scale/100);
            g.drawImage(frame,-w/2,-h/2);
          } else g.drawImage(frame,0,0);
        };
        if (l.blend !== 'source-over' || fxPost(l) || pictureMask || keep || l.__clipOnly) blendLayer(ctx,l,paint,opacity,pictureMask,keep,masks);
        else { ctx.save(); ctx.globalAlpha=opacity/100; ctx.globalCompositeOperation='source-over'; paint(ctx); ctx.restore(); }
      } else if (l.type === 'scene') {
        const p = center(l,w,h), size = Math.min(w,h)*.28;
        const paint = g => {
          g.save(); g.strokeStyle = '#a5a29b'; g.strokeRect(p.x-size/2,p.y-size/2,size,size);
          g.fillStyle = '#c2beb5'; g.font = '18px system-ui'; g.textAlign = 'center';
          g.fillText('Scene unavailable',p.x,p.y); g.restore();
        };
        if (pictureMask || keep || l.__clipOnly) blendLayer(ctx,l,paint,opacity,pictureMask,keep,masks); else paint(ctx);
      } else if (l.blend !== 'source-over' || fxPost(l) || pictureMask || keep || l.__clipOnly) blendLayer(ctx,l,g => drawLayer(g,l,w,h,false),opacity,pictureMask,keep,masks);
      else drawLayer(ctx,l,w,h,true,opacity);
    }
    for (const node of nested ? [] : pipeline(doc.graph) ?? []) {
      ctx.save();
      ctx.translate(w/2,h/2);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = node.amount/100;
      crt(ctx,w,h);
      ctx.restore();
    }
    if (!nested && (doc.mode === 'gray' || doc.mode === 'bitmap') && typeof StudioAdjust !== 'undefined') {
      const img = ctx.getImageData(0,0,cw,ch); StudioAdjust.applyMode(img.data,doc); ctx.putImageData(img,0,0);
    }
    const w0 = nested ? [] : gpu?.end() ?? [];
    return exactNote ? [...w0,exactNote] : w0;
  }
  function drawMovie(canvas,doc,gpu,videos) {
    movieVideos = videos;
    try { return draw(canvas,doc,gpu,1); } finally { movieVideos = null; }
  }
  function toSVG(doc,gpu,preview,report = {}) {
    if (typeof StudioAnim !== 'undefined' && doc.layers.some(l => l.anim)) doc = {...doc,layers:doc.layers.map(l => { const p = l.anim && StudioAnim.pose(l,doc.time ?? 0,doc,Math.min(...dimensions(doc))); return p && !p.wipe && !p.text ? {...poseLayer(l,p),opacity:l.opacity*p.o} : l; })};
    const [w,h] = dimensions(doc);
    const root = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="isolation:isolate">`;
    const image = surface => `<image width="${w}" height="${h}" href="${surface.toDataURL('image/png')}"/>`;
    const {groups,roots,vector,reasons,rasterNames,composite} = studioSvgPlan(doc);
    report.composite = composite;
    report.reasons = reasons;
    report.rasterNames = rasterNames;
    report.rasterLayers = 0;
    if (report.composite) return root+image(preview)+'</svg>';
    const surface = document.createElement('canvas');
    const groupName = name => String(name ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    function fragment(l) {
      const mode = StudioBlend.svgMode(l.blend);
      const css = [l.type === 'group' && 'isolation:isolate',mode && 'mix-blend-mode:'+mode].filter(Boolean).join(';');
      let markup;
      if (l.type === 'group') {
        const kids = groups.get(l.id); if (!kids.length) return '';
        markup = '<title>'+groupName(l.name)+'</title>'+kids.map(fragment).join('');
      } else if (vector(l)) {
        const p = center(l,w,h);
        const transform = StudioKit.plain(l) ? `translate(${p.x} ${p.y}) rotate(${l.rotation}) scale(${l.scale/100})` : `matrix(${[...StudioKit.matrix(l),p.x,p.y].join(' ')})`;
        const drawing = l.type === 'procedure' ? geometryMarkup(procedural(l).geometry) : project(l).object.toSVG();
        markup = `<g transform="${transform}">${drawing}</g>`;
      } else {
        draw(surface,{...doc,layers:[{...l,opacity:100,opacityKeys:undefined,blend:'source-over'}],__sources:doc.layers},gpu);
        markup = image(surface); report.rasterLayers++;
      }
      return `<g opacity="${opacityAt(l,doc.time ?? 0)/100}"${css ? ' style="'+css+'"' : ''}>${markup}</g>`;
    }
    return root+roots.map(fragment).join('')+'</svg>';
  }

  const rasterKeys = new WeakMap();
  function rasterSignature(layer,projection) {
    const transform = JSON.stringify([layer.x,layer.y,layer.scale,layer.rotation,layer.gradient,layer.fill,
      layer.stroke,layer.strokeWidth,layer.width,layer.height,layer.shape,layer.text,layer.fontSize,layer.letterSpacing,layer.warp,
      layer.points,layer.breaks,layer.crop,[layer.flipX,layer.flipY,layer.skewX,layer.skewY,layer.geo,layer.line,layer.paint,layer.flow,layer.italic,layer.underline,layer.strike,layer.case,layer.boxWidth],layer.type === 'procgraph' ? [liveDoc?.time,JSON.stringify(layer.graph),layerSig(layer)] : null,layer.type === 'video' ? [layer.start,layer.trim,media.live(layer.videoId) ? performance.now() : media.video(layer)?.currentTime] : null]);
    const key = rasterKeys.get(layer);
    if (key && key.transform === transform && key.projection === projection) return key;
    const next = {projection,transform};
    rasterKeys.set(layer,next);
    return next;
  }

  const hitContext = document.createElement('canvas').getContext('2d');
  function local(l,p,w,h) {
    const c = center(l,w,h);
    return unplace(l,p.x-c.x,p.y-c.y);
  }

  function inside(l,p,w,h,tolerance) {
    if (!l.visible || !l.opacity || l.type === 'crt' || l.type === 'background' || l.type === 'adjustment' || l.type === 'group') return false;
    if (l.type === 'gradient' || l.type === 'procgraph') return p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h;
    const q = local(l,p,w,h);
    if (l.type === 'scene') return Math.hypot(q.x,q.y) <= Math.min(w,h)*.39;
    if (l.type === 'chrome') {
      const size = Math.min(w,h);
      chromeRings(hitContext,size);
      hitContext.lineWidth = size*.13+tolerance*100/l.scale;
      return hitContext.isPointInStroke(q.x,q.y);
    }
    if (l.type === 'procedure') {
      const {geometry,paths,bounds} = procedural(l);
      const margin = tolerance*100/l.scale;
      if (q.x < bounds.left-margin || q.x > bounds.right+margin || q.y < bounds.top-margin || q.y > bounds.bottom+margin) return false;
      hitContext.lineCap = 'round';
      return paths.some((path,i) => {
        hitContext.lineWidth = geometry[i].strokeWidth+2*margin;
        return hitContext.isPointInStroke(path,q.x,q.y);
      });
    }
    const projected = project(l);
    if (!projected) return false;
    const {object} = projected;
    if (l.type === 'shape' && art.composed(l)) {
      const g = StudioKit.geometry(l), path = new Path2D(pathData(g)), band = Math.max(g.closed ? l.strokeWidth || 0 : l.strokeWidth || 4,tolerance*200/l.scale); hitContext.lineWidth = band; hitContext.lineCap = 'round';
      return (g.closed && hitContext.isPointInPath(path,q.x,q.y,'evenodd')) || (band > 0 && hitContext.isPointInStroke(path,q.x,q.y));
    }
    if (l.type === 'shape' && l.shape === 'ellipse') {
      return Math.hypot(q.x/(object.rx+l.strokeWidth/2),q.y/(object.ry+l.strokeWidth/2)) <= 1;
    }
    if (l.type === 'shape' && l.shape === 'triangle') {
      const ratio = (q.y/l.height+.5);
      return ratio >= 0 && ratio <= 1 && Math.abs(q.x) <= ratio*l.width/2+l.strokeWidth/2;
    }
    if (l.type === 'path' || l.type === 'brush') {
      const path = new Path2D(pathData(l));
      hitContext.lineWidth = Math.max(l.strokeWidth || 4,tolerance*200/l.scale);
      hitContext.lineCap = 'round';
      return ((l.closed || l.breaks) && l.fill && hitContext.isPointInPath(path,q.x,q.y,'evenodd')) || hitContext.isPointInStroke(path,q.x,q.y);
    }
    return object.containsPoint(new Point(q.x,q.y));
  }

  function corners(l,w,h) {
    const projected = project(l);
    let points = projected?.object.getCoords();
    if (l.type === 'procedure') {
      const {left,right,top,bottom} = procedural(l).bounds;
      points = [{x:left,y:top},{x:right,y:top},{x:right,y:bottom},{x:left,y:bottom}];
    }
    if (!points) {
      const s = Math.min(w,h), x = l.type === 'chrome' || l.type === 'scene' ? s*.38 : w/2;
      const y = l.type === 'chrome' || l.type === 'scene' ? s*.44 : h/2;
      points = [{x:-x,y:-y},{x,y:-y},{x,y},{x:-x,y}];
    }
    const c = center(l,w,h);
    return points.map(p => {
      const q = place(l,p.x,p.y);
      return {x:q.x+c.x,y:q.y+c.y};
    });
  }
  function bounds(l,w,h) {
    const p = corners(l,w,h);
    return {left:Math.min(...p.map(a => a.x)),right:Math.max(...p.map(a => a.x)),
      top:Math.min(...p.map(a => a.y)),bottom:Math.max(...p.map(a => a.y))};
  }

  const textObject = l => project(l)?.object || null;
  return {set onDecode(f) { onDecode = f; },setLive,maskSurface,pictureClipHit,media,activeAt,draw,drawMovie,drawLayer,toSVG,svgPlan:studioSvgPlan,prepare,image,inside,bounds,corners,local,dimensions,center,place,unplace,transform,radians,pathData,vectorImage,procStatus,procPeek,setExact,rasterizeLayer,layerRaster,layerSig,textObject,bumpFonts};
}
