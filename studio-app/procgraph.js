'use strict';
/* Studio procedural graph: a small node runtime that composes images from nodes (inputs, generators, filters, blends, feedback) and animates them with number nodes.
   It is separate from how a graph is drawn. Pixels are plain RGBA typed arrays, so the runtime runs (and is tested) without a DOM.
   - Ports are typed: 'image' wires carry pixels, 'number' wires carry one value. Any numeric parameter can be driven by a number node (bind), normalised 0..1 across the parameter's range.
   - Evaluation is demand driven from the output node, in dependency order. Each node caches its result; it is reused until a parameter, a bound number or an input changes.
     Nodes that depend on time (noise speed, time, LFO, video, feedback...) are marked dynamic and re-evaluate every frame, and so do the nodes downstream of them.
   - Feedback is a one-frame delay, not a cycle: its output is the previous frame stored inside the node, so a graph may loop back through it.
   - Ports are typed: 'image' (RGBA pixels), 'mask' (one 8-bit coverage plane) and 'number'. A vector layer becomes a mask only through the explicit "Layer to mask" node, which rasterises it at the evaluation size.
   - A node may reference a layer by its stable id (Layer output, Layer to mask, Image input). References to other graph layers are checked for cycles (layerCycle, canReference) and guarded again at render time.
   - Version 2 adds mask ports, layer references, Curves and Composite, and a graph seed. Version 1 graphs load unchanged. Nodes this build does not know are kept in graph.extra and written back untouched, with an actionable notice in graph.notices.
   - Errors are kept per node; a failing node outputs nothing and the rest of the graph keeps running. */
const StudioProc = (() => {
  let peekAll = false;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const lerp = (a,b,t) => a+(b-a)*t;
  const hash = (x,y,z,s) => { let h = Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,2147483647)^Math.imul(s|0,1013904223); h = Math.imul(h^(h>>>13),1274126177); return ((h^(h>>>16))>>>0)/4294967296; };
  const fade = t => t*t*(3-2*t);
  function vnoise(x,y,z,s) {
    const xi = Math.floor(x),yi = Math.floor(y),zi = Math.floor(z),fx = fade(x-xi),fy = fade(y-yi),fz = fade(z-zi);
    const a = (i,j,k) => hash(xi+i,yi+j,zi+k,s);
    return lerp(lerp(lerp(a(0,0,0),a(1,0,0),fx),lerp(a(0,1,0),a(1,1,0),fx),fy),lerp(lerp(a(0,0,1),a(1,0,1),fx),lerp(a(0,1,1),a(1,1,1),fx),fy),fz);
  }
  const hexRGB = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c)); const n = m ? parseInt(m[1],16) : 0xffffff; return [n>>16&255,n>>8&255,n&255]; };
  const frame = (w,h) => new Uint8ClampedArray(w*h*4);
  const luma = (r,g,b) => (.299*r+.587*g+.114*b)/255;
  /* two box passes ≈ gaussian, on one 8-bit plane */
  function blurPlane(src,w,h,r) {
    let a = Float32Array.from(src),b = new Float32Array(src.length),n = 2*r+1;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) { let s = 0; const row = y*w; for (let x = -r; x <= r; x++) s += a[row+clamp(x,0,w-1)]; for (let x = 0; x < w; x++) { b[row+x] = s/n; s += a[row+clamp(x+r+1,0,w-1)]-a[row+clamp(x-r,0,w-1)]; } }
      for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[clamp(y,0,h-1)*w+x]; for (let y = 0; y < h; y++) { a[y*w+x] = s/n; s += b[clamp(y+r+1,0,h-1)*w+x]-b[clamp(y-r,0,h-1)*w+x]; } }
    }
    return Uint8ClampedArray.from(a);
  }

  /* ---- number sources ---- */
  function keyframes(text) {
    const pts = []; for (const part of String(text || '').split(/[;,]/)) { const m = /^\s*(-?[\d.]+)\s*[:=]\s*(-?[\d.]+)\s*$/.exec(part); if (m) pts.push([+m[1],+m[2]]); }
    return pts.sort((a,b) => a[0]-b[0]).slice(0,64);
  }
  function sampleKeys(pts,t,smooth,loop) {
    if (!pts.length) return 0; const end = pts[pts.length-1][0];
    if (loop && end > 0) t = ((t%end)+end)%end;
    if (t <= pts[0][0]) return pts[0][1]; if (t >= end) return pts[pts.length-1][1];
    let i = 1; while (pts[i][0] < t) i++; const a = pts[i-1],b = pts[i]; let u = (t-a[0])/(b[0]-a[0] || 1); if (smooth) u = fade(u); return lerp(a[1],b[1],u);
  }
  const wave = (shape,p,seed) => {
    p = p-Math.floor(p);
    if (shape === 'triangle') return 1-Math.abs(p*2-1);
    if (shape === 'saw') return p;
    if (shape === 'square') return p < .5 ? 1 : 0;
    if (shape === 'noise') return vnoise(p*8,0,0,seed);
    return .5+.5*Math.sin(p*Math.PI*2);
  };

  /* ---- node library ---- */
  const N = (label,group,inputs,params,extra) => ({label,group,inputs,params,...extra});
  const P = {
    num: (k,label,min,max,def,step = .01) => ({k,label,min,max,def,step,t:'num'}),
    sel: (k,label,opts,def) => ({k,label,opts,def,t:'sel'}),
    col: (k,label,def) => ({k,label,def,t:'col'}),
    txt: (k,label,def) => ({k,label,def,t:'txt'}),
    bool: (k,label,def) => ({k,label,def,t:'bool'}),
    layer: (k,label,kinds) => ({k,label,def:'',t:'layer',kinds}),
    curve: (k,label) => ({k,label,def:() => StudioCurves.identity(),t:'curve'})
  };
  const LAYER_KINDS = {image:['image'],video:['video'],raster:['image','video','shape','path','brush','text','procedure','gradient','procgraph','background'],mask:['shape','path','brush','text','procedure','image','gradient']};
  const adjustNode = (kind,c,params) => { const {w,h,p} = c,src = c.img.input; if (!src) return frame(w,h); return StudioAdjust.apply(kind,new Uint8ClampedArray(src),params,p.amount,{w,h,scale:1}); };
  /* a plugin adjustment becomes a Graph node of type "plugin:<id>", built from the same definition as the layer (so both give the same pixels) */
  const pluginNode = (kind,d) => N(d.label,'Plugins',{input:'image'},[...d.params.map(q => q.t === 'color' ? P.col(q.k,q.label,q.def) : {...q}),P.num('amount','Amount',0,1,1)],{out:'image',plugin:kind,run:(c) => adjustNode(kind,c,c.p)});
  const NODES = {
    time: N('Time','Modulation',{},[P.num('scale','Speed',-8,8,1),P.num('offset','Offset',-100,100,0,.1),P.num('wrap','Wrap at (s, 0 = never)',0,60,0,.5)],{out:'number',dynamic:true,
      value:(c) => { let v = c.t*c.p.scale+c.p.offset; if (c.p.wrap > 0) v = ((v%c.p.wrap)+c.p.wrap)%c.p.wrap/c.p.wrap; return v; }}),
    lfo: N('Oscillator','Modulation',{},[P.sel('shape','Shape',['sine','triangle','saw','square','noise'],'sine'),P.num('freq','Frequency (Hz)',.05,8,.5,.05),P.num('phase','Phase',0,1,0),P.num('amp','Amount',0,1,.5),P.num('offset','Centre',0,1,.5)],{out:'number',dynamic:true,
      value:(c) => clamp(c.p.offset+(wave(c.p.shape,c.t*c.p.freq+c.p.phase,(c.p.seed|0)+(c.seed|0))-.5)*2*c.p.amp,0,1)}),
    keyframe: N('Keyframes','Modulation',{},[P.txt('points','Time:value pairs','0:0, 2:1, 4:0'),P.bool('smooth','Smooth',true),P.bool('loop','Loop',true)],{out:'number',dynamic:true,
      value:(c) => sampleKeys(keyframes(c.p.points),c.t,c.p.smooth,c.p.loop)}),
    signal: N('Signal','Modulation',{},[P.sel('name','Listen to',['level','bass','mid','treble','beat','x','y','press','tiltx','tilty','hour'],'level')],{out:'number',dynamic:true,
      value:(c) => clamp(globalThis.n0heard?.[c.p.name] ?? 0,0,1)}),
    map: N('Remap','Modulation',{input:'number'},[P.num('inMin','In min',-10,10,0),P.num('inMax','In max',-10,10,1),P.num('outMin','Out min',-10,10,0),P.num('outMax','Out max',-10,10,1),P.bool('clamp','Clamp',true)],{out:'number',
      value:(c) => { const v = c.num.input ?? 0; let u = (v-c.p.inMin)/((c.p.inMax-c.p.inMin) || 1); if (c.p.clamp) u = clamp(u,0,1); return lerp(c.p.outMin,c.p.outMax,u); }}),

    image: N('Image input','Input',{},[P.txt('layer','Layer id (blank = first image)',''),P.sel('fit','Fit',['cover','contain','stretch'],'cover')],{out:'image',dynamic:false,source:'image'}),
    video: N('Video input','Input',{},[P.txt('layer','Layer id (blank = first video)',''),P.sel('fit','Fit',['cover','contain','stretch'],'cover')],{out:'image',dynamic:true,source:'video'}),
    noise: N('Noise','Generate',{},[P.num('scale','Scale',1,64,8,.5),P.num('octaves','Detail',1,5,3,1),P.num('speed','Speed',0,4,.4,.05),P.num('seed','Seed',0,999,1,1),P.num('contrast','Contrast',0,4,1.4,.05)],{out:'image',
      dynamicIf:p => p.speed > 0,run:(c) => {
        const {w,h,p} = c,o = frame(w,h),z = c.t*p.speed,oct = Math.round(p.octaves),sc = p.scale/Math.max(w,h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let v = 0,a = .5,f = 1,s = 0; for (let k = 0; k < oct; k++) { v += a*vnoise(x*sc*f,y*sc*f,z*f,p.seed+c.seed+k*17); s += a; a *= .5; f *= 2; }
          v = clamp((v/s-.5)*p.contrast+.5,0,1)*255; const i = (y*w+x)*4; o[i] = o[i+1] = o[i+2] = v; o[i+3] = 255;
        }
        return o; }}),
    pattern: N('Pattern','Generate',{},[P.sel('kind','Pattern',['stripes','checker','grid','dots','rings','gradient'],'stripes'),P.num('scale','Scale',1,64,10,.5),P.num('angle','Angle',0,180,0,1),P.num('soft','Softness',0,1,.1),P.num('speed','Scroll speed',-2,2,0,.05)],{out:'image',
      dynamicIf:p => p.speed !== 0,run:(c) => {
        const {w,h,p} = c,o = frame(w,h),a = p.angle*Math.PI/180,ca = Math.cos(a),sa = Math.sin(a),m = Math.max(w,h),ph = c.t*p.speed,soft = Math.max(.001,p.soft*.5);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const u = ((x-w/2)*ca+(y-h/2)*sa)/m*p.scale+ph,v = (-(x-w/2)*sa+(y-h/2)*ca)/m*p.scale; let t;
          if (p.kind === 'stripes') t = fade(clamp((Math.abs((u%1+1)%1-.5)*2-.5)/soft*.5+.5,0,1));
          else if (p.kind === 'checker') { const k = (Math.floor(u)+Math.floor(v))&1; t = k; }
          else if (p.kind === 'grid') { const gu = Math.abs((u%1+1)%1-.5),gv = Math.abs((v%1+1)%1-.5); t = Math.max(gu,gv) > .45-soft*.2 ? 1 : 0; }
          else if (p.kind === 'dots') { const gu = (u%1+1)%1-.5,gv = (v%1+1)%1-.5; t = 1-fade(clamp((Math.hypot(gu,gv)-.3)/soft+.5,0,1)); }
          else if (p.kind === 'rings') { const r = Math.hypot(x-w/2,y-h/2)/m*p.scale+ph; t = fade(clamp((Math.abs((r%1+1)%1-.5)*2-.5)/soft*.5+.5,0,1)); }
          else t = clamp((u/p.scale+.5),0,1);
          const i = (y*w+x)*4; o[i] = o[i+1] = o[i+2] = t*255; o[i+3] = 255;
        }
        return o; }}),
    shape: N('Shape','Generate',{},[P.sel('kind','Shape',['rectangle','ellipse','triangle','polygon'],'ellipse'),P.num('sides','Sides',3,12,6,1),P.num('x','X',0,1,.5),P.num('y','Y',0,1,.5),P.num('size','Size',.02,1.5,.5),P.num('aspect','Aspect',.2,4,1),P.num('rot','Rotation',0,360,0,1),P.num('soft','Edge softness',0,1,.02),P.col('fill','Fill','#ffffff'),P.col('bg','Background','#000000'),P.bool('transparent','Transparent background',false)],{out:'image',
      run:(c) => {
        const {w,h,p} = c,o = frame(w,h),[fr,fg,fb] = hexRGB(p.fill),[br,bg,bb] = hexRGB(p.bg),r = p.rot*Math.PI/180,cr = Math.cos(r),sr = Math.sin(r),m = Math.min(w,h),soft = Math.max(.002,p.soft*.2);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let dx = (x-p.x*w)/m,dy = (y-p.y*h)/m; const ux = (dx*cr+dy*sr)/(p.size*.5*p.aspect),uy = (-dx*sr+dy*cr)/(p.size*.5); let d;
          if (p.kind === 'rectangle') d = Math.max(Math.abs(ux),Math.abs(uy))-1;
          else if (p.kind === 'ellipse') d = Math.hypot(ux,uy)-1;
          else { const n = p.kind === 'triangle' ? 3 : Math.round(p.sides),ang = Math.atan2(uy,ux)+Math.PI/2,seg = Math.PI*2/n; d = Math.hypot(ux,uy)*Math.cos(((ang%seg)+seg)%seg-seg/2)-Math.cos(seg/2); }
          const k = 1-fade(clamp(d/soft*.5+.5,0,1)),i = (y*w+x)*4;
          o[i] = lerp(br,fr,k); o[i+1] = lerp(bg,fg,k); o[i+2] = lerp(bb,fb,k); o[i+3] = p.transparent ? k*255 : 255;
        }
        return o; }}),

    transform: N('Transform','Modify',{input:'image'},[P.num('x','Move X',-1,1,0),P.num('y','Move Y',-1,1,0),P.num('scale','Scale',.1,4,1),P.num('rot','Rotate',-180,180,0,1),P.sel('edge','Edges',['transparent','repeat','mirror'],'transparent')],{out:'image',
      run:(c) => {
        const {w,h,p} = c,src = c.img.input,o = frame(w,h); if (!src) return o;
        const r = -p.rot*Math.PI/180,cr = Math.cos(r),sr = Math.sin(r),s = 1/p.scale;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let dx = x-w/2-p.x*w/2,dy = y-h/2-p.y*h/2; let sx = (dx*cr-dy*sr)*s+w/2,sy = (dx*sr+dy*cr)*s+h/2;
          if (p.edge === 'repeat') { sx = ((sx%w)+w)%w; sy = ((sy%h)+h)%h; } else if (p.edge === 'mirror') { const mx = ((sx%(2*w))+2*w)%(2*w),my = ((sy%(2*h))+2*h)%(2*h); sx = mx > w ? 2*w-mx : mx; sy = my > h ? 2*h-my : my; }
          if (sx < 0 || sy < 0 || sx > w-1 || sy > h-1) continue;
          const x0 = sx|0,y0 = sy|0,x1 = Math.min(w-1,x0+1),y1 = Math.min(h-1,y0+1),fx = sx-x0,fy = sy-y0,i = (y*w+x)*4;
          for (let ch = 0; ch < 4; ch++) o[i+ch] = lerp(lerp(src[(y0*w+x0)*4+ch],src[(y0*w+x1)*4+ch],fx),lerp(src[(y1*w+x0)*4+ch],src[(y1*w+x1)*4+ch],fx),fy);
        }
        return o; }}),
    color: N('Colour','Modify',{input:'image'},[P.num('bright','Brightness',-1,1,0),P.num('contrast','Contrast',0,3,1),P.num('sat','Saturation',0,3,1),P.num('hue','Hue shift',-180,180,0,1),P.bool('invert','Invert',false)],{out:'image',
      run:(c) => {
        const {w,h,p} = c,src = c.img.input,o = frame(w,h); if (!src) return o; const hr = p.hue*Math.PI/180,ch = Math.cos(hr),sh = Math.sin(hr);
        for (let i = 0; i < w*h*4; i += 4) {
          let r = src[i]/255,g = src[i+1]/255,b = src[i+2]/255;
          if (p.hue) { const nr = r*(.299+.701*ch+.168*sh)+g*(.587-.587*ch+.330*sh)+b*(.114-.114*ch-.497*sh),ng = r*(.299-.299*ch-.328*sh)+g*(.587+.413*ch+.035*sh)+b*(.114-.114*ch+.292*sh),nb = r*(.299-.3*ch+1.25*sh)+g*(.587-.588*ch-1.05*sh)+b*(.114+.886*ch-.203*sh); r = nr; g = ng; b = nb; }
          const l = luma(r*255,g*255,b*255); r = l+(r-l)*p.sat; g = l+(g-l)*p.sat; b = l+(b-l)*p.sat;
          r = (r-.5)*p.contrast+.5+p.bright; g = (g-.5)*p.contrast+.5+p.bright; b = (b-.5)*p.contrast+.5+p.bright;
          if (p.invert) { r = 1-r; g = 1-g; b = 1-b; }
          o[i] = r*255; o[i+1] = g*255; o[i+2] = b*255; o[i+3] = src[i+3];
        }
        return o; }}),
    blur: N('Blur','Modify',{input:'image'},[P.num('radius','Radius (px)',0,40,6,.5)],{out:'image',
      run:(c) => {
        const {w,h} = c,src = c.img.input; if (!src) return frame(w,h); const r = Math.round(c.p.radius); if (r < 1) return new Uint8ClampedArray(src);
        let a = new Float32Array(src),b = new Float32Array(src.length);
        for (let pass = 0; pass < 2; pass++) {                                     /* two box passes approximate a gaussian */
          for (let y = 0; y < h; y++) for (let ch = 0; ch < 4; ch++) { let s = 0; const row = y*w;
            for (let x = -r; x <= r; x++) s += a[(row+clamp(x,0,w-1))*4+ch];
            for (let x = 0; x < w; x++) { b[(row+x)*4+ch] = s/(2*r+1); s += a[(row+clamp(x+r+1,0,w-1))*4+ch]-a[(row+clamp(x-r,0,w-1))*4+ch]; } }
          for (let x = 0; x < w; x++) for (let ch = 0; ch < 4; ch++) { let s = 0;
            for (let y = -r; y <= r; y++) s += b[(clamp(y,0,h-1)*w+x)*4+ch];
            for (let y = 0; y < h; y++) { a[(y*w+x)*4+ch] = s/(2*r+1); s += b[(clamp(y+r+1,0,h-1)*w+x)*4+ch]-b[(clamp(y-r,0,h-1)*w+x)*4+ch]; } }
        }
        return Uint8ClampedArray.from(a); }}),
    threshold: N('Threshold','Modify',{input:'image'},[P.num('level','Level',0,1,.5),P.num('soft','Softness',0,.5,.02),P.bool('invert','Invert',false),P.col('light','Light','#ffffff'),P.col('dark','Dark','#000000')],{out:'image',
      run:(c) => {
        const {w,h,p} = c,src = c.img.input,o = frame(w,h); if (!src) return o; const [lr,lg,lb] = hexRGB(p.light),[dr,dg,db] = hexRGB(p.dark),sf = Math.max(.001,p.soft);
        for (let i = 0; i < w*h*4; i += 4) { let t = fade(clamp((luma(src[i],src[i+1],src[i+2])-p.level)/sf*.5+.5,0,1)); if (p.invert) t = 1-t; o[i] = lerp(dr,lr,t); o[i+1] = lerp(dg,lg,t); o[i+2] = lerp(db,lb,t); o[i+3] = src[i+3]; }
        return o; }}),
    blend: N('Blend','Combine',{a:'image',b:'image'},[P.sel('mode','Mode',['normal','add','multiply','screen','difference','overlay','mix'],'normal'),P.num('amount','Amount',0,1,1)],{out:'image',
      run:(c) => {
        const {w,h,p} = c,A = c.img.a,B = c.img.b; if (!A && !B) return frame(w,h); if (!B) return new Uint8ClampedArray(A); if (!A) return new Uint8ClampedArray(B);
        const o = frame(w,h);
        for (let i = 0; i < w*h*4; i += 4) {
          const ab = B[i+3]/255*p.amount;
          for (let ch = 0; ch < 3; ch++) {
            const a = A[i+ch]/255,b = B[i+ch]/255; let v;
            switch (p.mode) { case 'add': v = Math.min(1,a+b); break; case 'multiply': v = a*b; break; case 'screen': v = 1-(1-a)*(1-b); break; case 'difference': v = Math.abs(a-b); break; case 'overlay': v = a < .5 ? 2*a*b : 1-2*(1-a)*(1-b); break; case 'mix': v = lerp(a,b,.5); break; default: v = b; }
            o[i+ch] = lerp(a,v,ab)*255;
          }
          o[i+3] = Math.max(A[i+3],B[i+3]);
        }
        return o; }}),
    feedback: N('Feedback','Combine',{input:'image'},[P.num('decay','Decay',0,1,.9),P.num('zoom','Zoom per frame',.9,1.1,1.01),P.num('shift','Drift X',-.05,.05,0,.001),P.num('mix','Mix in new',0,1,.5)],{out:'image',dynamic:true,delayed:true,
      run:(c) => {
        const {w,h,p} = c,prev = c.state.prev,cur = c.img.input || c.state.cur,o = frame(w,h);   /* inside a loop the input is last frame's */
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = (y*w+x)*4; let pr = 0,pg = 0,pb = 0;
          if (prev) { const sx = (x-w/2)/p.zoom+w/2-p.shift*w,sy = (y-h/2)/p.zoom+h/2; if (sx >= 0 && sy >= 0 && sx <= w-1 && sy <= h-1) { const j = ((sy|0)*w+(sx|0))*4; pr = prev[j]*p.decay; pg = prev[j+1]*p.decay; pb = prev[j+2]*p.decay; } }
          const cr = cur ? cur[i] : 0,cg = cur ? cur[i+1] : 0,cb = cur ? cur[i+2] : 0;
          o[i] = Math.max(pr,cr*p.mix+pr*(1-p.mix)); o[i+1] = Math.max(pg,cg*p.mix+pg*(1-p.mix)); o[i+2] = Math.max(pb,cb*p.mix+pb*(1-p.mix)); o[i+3] = 255;
        }
        return o; }}),
    layer: N('Layer output','Input',{},[P.layer('layer','Layer','raster'),P.sel('fit','Fit',['stretch','cover','contain'],'stretch')],{out:'image',dynamic:false,source:'render',missing:'Pick a layer for this node.'}),
    layermask: N('Layer to mask','Mask',{},[P.layer('layer','Layer (rasterised to a mask)','mask'),P.sel('fit','Mask from',['alpha','luma'],'alpha'),P.num('feather','Feather (% of short side)',0,10,0,.1),P.bool('invert','Invert',false)],{out:'mask',dynamic:false,source:'mask',missing:'Pick the layer whose shape becomes the mask.',
      post:(c,plane) => { const {w,h,p} = c; let m = plane; const r = Math.round(p.feather/100*Math.min(w,h)); if (r >= 1) m = blurPlane(m,w,h,r); if (p.invert) { m = new Uint8ClampedArray(m); for (let i = 0; i < m.length; i++) m[i] = 255-m[i]; } return m; }}),
    curves: N('Curves','Modify',{input:'image'},[P.curve('curve','Curve'),P.num('amount','Amount',0,1,1)],{out:'image',
      run:(c) => { const {w,h,p} = c,src = c.img.input; if (!src) return frame(w,h); const o = StudioCurves.apply(src,p.curve); if (p.amount >= 1) return o; for (let i = 0; i < o.length; i += 4) for (let k = 0; k < 3; k++) o[i+k] = lerp(src[i+k],o[i+k],p.amount); return o; }}),
    /* shared adjustments (adjust.js): same parameters, defaults and maths as the adjustment layers in Layers */
    levels: N('Levels','Modify',{input:'image'},[...StudioAdjust.defs.levels.params.map(q => ({...q})),P.num('amount','Amount',0,1,1)],{out:'image',run:(c) => adjustNode('levels',c,c.p)}),
    posterize: N('Posterize','Modify',{input:'image'},[...StudioAdjust.defs.posterize.params.map(q => ({...q})),P.num('amount','Amount',0,1,1)],{out:'image',run:(c) => adjustNode('posterize',c,c.p)}),
    lut: N('Color lookup','Modify',{input:'image'},[P.sel('look','Film look',typeof StudioLutLib !== 'undefined' ? StudioLutLib.list.map(e => e.name) : [StudioAdjust.LUT_NONE],StudioAdjust.LUT_NONE),P.num('amount','Amount',0,1,1)],{out:'image',
      run:(c) => adjustNode('lut',c,{lut:{name:c.p.look,cube:StudioLutLib.cube(c.p.look)},amount:100})}),
    ...Object.fromEntries(Object.entries(StudioAdjust.defs).filter(([k,d]) => !['levels','posterize','lut','curves','threshold','unsharp'].includes(k)).map(([k,d]) => [k,N(d.label,'Modify',{input:'image'},[...d.params.map(q => q.t === 'color' ? P.col(q.k,q.label,q.def) : {...q}),P.num('amount','Amount',0,1,1)],{out:'image',run:(c) => adjustNode(k,c,c.p)})])),
    composite: N('Composite','Combine',{base:'image',top:'image',mask:'mask'},[P.sel('mode','Mode',['normal','add','multiply','screen','difference','overlay'],'normal'),P.num('amount','Amount',0,1,1)],{out:'image',optional:['mask'],
      run:(c) => {
        const {w,h,p} = c,A = c.img.base,B = c.img.top,M = c.mask.mask; if (!A && !B) return frame(w,h); if (!B) return new Uint8ClampedArray(A); const o = frame(w,h);
        for (let i = 0,j = 0; i < w*h*4; i += 4,j++) {
          const as = B[i+3]/255*p.amount*(M ? M[j]/255 : 1), ab = A ? A[i+3]/255 : 0, ar = as+ab*(1-as);
          if (ar <= 0) continue;
          for (let ch = 0; ch < 3; ch++) {
            const cb = A ? A[i+ch]/255 : 0, cs = B[i+ch]/255; let v;
            switch (p.mode) { case 'add': v = Math.min(1,cb+cs); break; case 'multiply': v = cb*cs; break; case 'screen': v = 1-(1-cb)*(1-cs); break; case 'difference': v = Math.abs(cb-cs); break; case 'overlay': v = cb < .5 ? 2*cb*cs : 1-2*(1-cb)*(1-cs); break; default: v = cs; }
            o[i+ch] = ((1-as)*ab*cb+as*((1-ab)*cs+ab*v))/ar*255;
          }
          o[i+3] = ar*255;
        }
        return o; }}),
    /* ---- launch set: TouchDesigner-style operators (TOP-like images, CHOP-like numbers) ---- */
    ramp: N('Ramp','Generate',{},[P.sel('kind','Kind',['horizontal','vertical','radial','angle'],'horizontal'),P.col('c1','Start colour','#000000'),P.col('c2','End colour','#ffffff'),P.num('offset','Offset',-1,1,0),P.num('repeat','Repeat',1,12,1,1)],{out:'image',
      run:(c) => {
        const {w,h,p} = c,o = frame(w,h),A = hexRGB(p.c1),B = hexRGB(p.c2),rep = Math.max(1,p.repeat|0);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const u = x/(w-1 || 1),v = y/(h-1 || 1); let t = p.kind === 'vertical' ? v : p.kind === 'radial' ? Math.hypot(u-.5,(v-.5)*h/w)*2 : p.kind === 'angle' ? Math.atan2(v-.5,u-.5)/(Math.PI*2)+.5 : u;
          t = t*rep+p.offset; t = rep > 1 || p.kind === 'angle' ? t-Math.floor(t) : clamp(t,0,1);
          const i = (y*w+x)*4; o[i] = lerp(A[0],B[0],t); o[i+1] = lerp(A[1],B[1],t); o[i+2] = lerp(A[2],B[2],t); o[i+3] = 255;
        }
        return o;
      }}),
    constant: N('Constant colour','Generate',{},[P.col('color','Colour','#ff5a1f'),P.num('alpha','Opacity',0,1,1)],{out:'image',
      run:(c) => { const {w,h,p} = c,o = frame(w,h),[r,g,b] = hexRGB(p.color),a = Math.round(p.alpha*255); for (let i = 0; i < o.length; i += 4) { o[i] = r; o[i+1] = g; o[i+2] = b; o[i+3] = a; } return o; }}),
    edge: N('Edge detect','Modify',{input:'image'},[P.num('strength','Strength',0,6,1.5,.05),P.bool('invert','Ink on paper',false),P.bool('color','Keep colour',false)],{out:'image',
      run:(c) => {
        const {w,h,p} = c,src = c.img.input; if (!src) return frame(w,h); const o = frame(w,h),L = new Float32Array(w*h);
        for (let i = 0; i < w*h; i++) L[i] = luma(src[i*4],src[i*4+1],src[i*4+2]);
        const at = (x,y) => L[clamp(y,0,h-1)*w+clamp(x,0,w-1)];
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const gx = at(x+1,y-1)+2*at(x+1,y)+at(x+1,y+1)-at(x-1,y-1)-2*at(x-1,y)-at(x-1,y+1),gy = at(x-1,y+1)+2*at(x,y+1)+at(x+1,y+1)-at(x-1,y-1)-2*at(x,y-1)-at(x+1,y-1);
          let e = clamp(Math.hypot(gx,gy)*p.strength,0,1); if (p.invert) e = 1-e; const i = (y*w+x)*4;
          if (p.color) { o[i] = src[i]*e; o[i+1] = src[i+1]*e; o[i+2] = src[i+2]*e; } else o[i] = o[i+1] = o[i+2] = e*255;
          o[i+3] = 255;
        }
        return o;
      }}),
    displace: N('Displace','Modify',{input:'image',map:'image'},[P.num('amount','Amount',0,1,.15),P.num('angle','Direction (deg)',0,360,0,1),P.sel('mode','Use map',['red + green','brightness'],'red + green')],{out:'image',optional:['map'],
      run:(c) => {
        const {w,h,p} = c,src = c.img.input,map = c.img.map; if (!src) return frame(w,h); if (!map || !p.amount) return new Uint8ClampedArray(src);
        const o = frame(w,h),amt = p.amount*Math.min(w,h)*.5,a = p.angle*Math.PI/180,ca = Math.cos(a),sa = Math.sin(a);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = (y*w+x)*4; let dx,dy;
          if (p.mode === 'brightness') { const l = luma(map[i],map[i+1],map[i+2])-.5; dx = ca*l; dy = sa*l; } else { dx = map[i]/255-.5; dy = map[i+1]/255-.5; }
          const sx = clamp(Math.round(x+dx*amt),0,w-1),sy = clamp(Math.round(y+dy*amt),0,h-1),j = (sy*w+sx)*4;
          o[i] = src[j]; o[i+1] = src[j+1]; o[i+2] = src[j+2]; o[i+3] = src[j+3];
        }
        return o;
      }}),
    mirror: N('Mirror / tile','Modify',{input:'image'},[P.sel('mode','Mode',['mirror left to right','mirror top to bottom','four-way','tile 2 x 2','tile 3 x 3','kaleidoscope'],'four-way'),P.num('segments','Kaleidoscope segments',2,16,6,1),P.num('spin','Kaleidoscope spin',0,1,0)],{out:'image',
      run:(c) => {
        const {w,h,p} = c,src = c.img.input; if (!src) return frame(w,h); const o = frame(w,h),m = p.mode;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let sx = x,sy = y;
          if (m === 'mirror left to right' || m === 'four-way') { if (x >= w/2) sx = w-1-x; }
          if (m === 'mirror top to bottom' || m === 'four-way') { if (y >= h/2) sy = h-1-y; }
          if (m === 'tile 2 x 2' || m === 'tile 3 x 3') { const k = m === 'tile 2 x 2' ? 2 : 3; sx = (x*k)%w; sy = (y*k)%h; }
          if (m === 'kaleidoscope') { const cx = x-w/2,cy = y-h/2,r = Math.hypot(cx,cy),seg = Math.PI*2/Math.max(2,p.segments|0); let an = Math.atan2(cy,cx)+p.spin*Math.PI*2; an = ((an%seg)+seg)%seg; if (an > seg/2) an = seg-an; sx = clamp(Math.round(w/2+Math.cos(an)*r),0,w-1); sy = clamp(Math.round(h/2+Math.sin(an)*r),0,h-1); }
          const i = (y*w+x)*4,j = (sy*w+sx)*4; o[i] = src[j]; o[i+1] = src[j+1]; o[i+2] = src[j+2]; o[i+3] = src[j+3];
        }
        return o;
      }}),
    invert: N('Invert','Modify',{input:'image'},[P.num('amount','Amount',0,1,1)],{out:'image',
      run:(c) => { const {w,h,p} = c,src = c.img.input; if (!src) return frame(w,h); const o = new Uint8ClampedArray(src); for (let i = 0; i < o.length; i += 4) for (let k = 0; k < 3; k++) o[i+k] = lerp(src[i+k],255-src[i+k],p.amount); return o; }}),
    switch: N('Switch','Combine',{a:'image',b:'image',c:'image',d:'image'},[P.num('index','Show input (0 to 3)',0,3,0,1),P.bool('fade','Crossfade between inputs',false)],{out:'image',optional:['b','c','d'],
      run:(c) => {
        const {w,h,p} = c,ins = ['a','b','c','d'].map(k => c.img[k]),avail = ins.map((x,i) => x ? i : -1).filter(i => i >= 0); if (!avail.length) return frame(w,h);
        const pick = v => ins[clamp(Math.round(v),0,3)] || ins[avail[0]];
        if (!p.fade) return new Uint8ClampedArray(pick(p.index));
        const i0 = Math.floor(clamp(p.index,0,3)),t = clamp(p.index,0,3)-i0,A = pick(i0),B = pick(Math.min(3,i0+1)),o = frame(w,h);
        for (let i = 0; i < o.length; i++) o[i] = lerp(A[i],B[i],t);
        return o;
      }}),
    math: N('Math','Modulation',{a:'number',b:'number'},[P.sel('op','Operation',['add','subtract','multiply','divide','min','max','power','sine of A','absolute of A'],'add'),P.num('av','A when not connected',-10,10,0),P.num('bv','B when not connected',-10,10,1)],{out:'number',optional:['a','b'],
      value:(c) => { const a = c.num.a ?? c.p.av,b = c.num.b ?? c.p.bv;
        switch (c.p.op) { case 'subtract': return a-b; case 'multiply': return a*b; case 'divide': return b ? a/b : 0; case 'min': return Math.min(a,b); case 'max': return Math.max(a,b); case 'power': return Math.pow(Math.abs(a),b); case 'sine of A': return .5+.5*Math.sin(a*Math.PI*2); case 'absolute of A': return Math.abs(a); default: return a+b; } }}),
    lag: N('Smooth (lag)','Modulation',{input:'number'},[P.num('lag','Lag (seconds)',0,3,.3,.01)],{out:'number',dynamic:true,
      value:(c) => { const st = c.state || {},v = c.num.input ?? 0; if (st.v == null || c.t < (st.t ?? 0)) { st.v = v; st.t = c.t; return v; } const dt = c.t-st.t,k = c.p.lag > 0 ? 1-Math.exp(-dt/c.p.lag) : 1; st.v += (v-st.v)*k; st.t = c.t; return st.v; }}),
    random: N('Random','Modulation',{},[P.num('rate','Changes per second',.1,30,2,.1),P.bool('smooth','Glide between values',true),P.num('min','Low',0,1,0),P.num('max','High',0,1,1)],{out:'number',dynamic:true,
      value:(c) => { const f = c.t*c.p.rate,i = Math.floor(f),s = c.seed|0,a = hash(i,7,3,s),b = hash(i+1,7,3,s),u = c.p.smooth ? fade(f-i) : 0; return lerp(c.p.min,c.p.max,lerp(a,b,u)); }}),
    output: N('Output','Output',{input:'image'},[],{out:null})
  };
  const groups = () => { const g = {}; for (const [id,d] of Object.entries(NODES)) if (id !== 'output') (g[d.group] ||= []).push(id); return g; };
  const defaults = type => Object.fromEntries((NODES[type]?.params || []).map(p => [p.k,typeof p.def === 'function' ? p.def() : p.def]));
  const isNum = type => NODES[type]?.out === 'number';

  /* ---- graph model ---- */
  let counter = 0;
  const uid = type => type+'_'+(++counter).toString(36)+Math.floor(Math.random()*1296).toString(36);
  function createNode(type,x = 0,y = 0,id) { if (!NODES[type]) throw Error('Unknown node type: '+type); return {id:id || uid(type),type,x,y,params:defaults(type),bind:{},bypass:false}; }
  function create() { return {version:2,res:480,seed:0,nodes:[createNode('output',520,120,'output')],edges:[]}; }
  /* is there a path from `from` to `to`? Feedback inputs are one-frame delays, so they never count as dependencies */
  function reaches(g,from,to) {
    const nodes = new Map(g.nodes.map(n => [n.id,n])), seen = new Set(), stack = [from];
    while (stack.length) { const id = stack.pop(); if (id === to) return true; if (seen.has(id)) continue; seen.add(id);
      for (const e of g.edges) if (e.from === id && nodes.get(e.to)?.type !== 'feedback') stack.push(e.to);
      for (const n of g.nodes) if (Object.values(n.bind || {}).includes(id) && !seen.has(n.id)) stack.push(n.id); }
    return false;
  }
  const ART = {image:'an image',mask:'a mask',number:'a number'};
  function connection(g,from,to,input) {
    const a = g.nodes.find(n => n.id === from),b = g.nodes.find(n => n.id === to);
    if (!a || !b) return 'Both nodes must exist.'; if (from === to && b.type !== 'feedback') return 'A node cannot connect to itself.';
    const out = NODES[a.type].out,want = NODES[b.type].inputs[input];
    if (!out) return 'The output node has nothing to connect from.'; if (!want) return 'That input does not exist.';
    if (out !== want) return `This input needs ${ART[want]}, not ${ART[out]}.`;
    if (b.type !== 'feedback' && reaches(g,to,from)) return 'That would create a loop. Use a Feedback node to loop back one frame at a time.';
    return null;
  }
  function connect(g,from,to,input) { const e = connection(g,from,to,input); if (e) return e; g.edges = g.edges.filter(x => !(x.to === to && x.in === input)); g.edges.push({from,to,in:input}); return null; }
  /* Splice a stage in one transaction: refuse incompatible/multi-route edits
     rather than quietly overwrite an input or remove somebody else's branch. */
  function splice(g,edge,id,apply = true) {
    const e = g.edges.find(x => x.from === edge?.from && x.to === edge?.to && x.in === edge?.in);
    const n = g.nodes.find(x => x.id === id), a = g.nodes.find(x => x.id === e?.from), b = g.nodes.find(x => x.id === e?.to), def = NODES[n?.type];
    const kind = NODES[a?.type]?.out;
    if (!e || !def?.out || !kind || [e.from,e.to].includes(id) || def.out !== kind || NODES[b?.type]?.inputs[e.in] !== kind) return 'Choose a compatible stage and cable.';
    const incoming = g.edges.filter(x => x.to === id), outgoing = g.edges.filter(x => x.from === id);
    if (g.extra?.edges?.some(x=>x.to===id||x.from===id) || g.extra?.binds?.some(x=>x.from===id||x.to===id)) return 'This node has wires from an unavailable adapter; preserve them or reconnect explicitly.';
    if (incoming.length > 1 || outgoing.length > 1 || incoming.length !== outgoing.length) return 'Disconnect this stage first; its other cable would be lost.';
    if (Object.values(n.bind || {}).some(from => from === e.from) || g.nodes.some(x => x.id !== id && Object.values(x.bind || {}).includes(id))) return 'This node drives another parameter. Keep its wires, or disconnect it first.';
    const ports = Object.keys(def.inputs).filter(k => def.inputs[k] === kind);
    const input = incoming.length ? incoming[0].in : ports.includes('input') ? 'input' : ports.length === 1 ? ports[0] : null;
    if (!ports.includes(input)) return 'Choose a stage with one compatible input.';
    const trial = {...g,edges:g.edges.filter(x => x !== e && x.from !== id && x.to !== id)};
    let err;
    if (incoming.length) err = connect(trial,incoming[0].from,outgoing[0].to,outgoing[0].in);
    if (!err) err = connect(trial,e.from,id,input) || connect(trial,id,e.to,e.in);
    if (err || trial.edges.length > 256) return err || 'This graph has reached its cable limit.';
    if (apply) g.edges = trial.edges;
    return null;
  }
  function bind(g,from,to,param) {
    const a = g.nodes.find(n => n.id === from),b = g.nodes.find(n => n.id === to),def = NODES[b?.type]?.params.find(p => p.k === param);
    if (!a || !b || !def || def.t !== 'num') return 'Only number parameters can be driven by a number node.';
    if (NODES[a.type].out !== 'number') return 'Only number nodes can drive a parameter.'; if (reaches(g,to,from)) return 'That would create a loop.';
    b.bind[param] = from; return null;
  }
  const unbind = (g,to,param) => { const b = g.nodes.find(n => n.id === to); if (b) delete b.bind[param]; };
  function remove(g,id) {
    if (id === 'output') return;
    g.nodes = g.nodes.filter(n => n.id !== id);
    g.edges = g.edges.filter(e => e.from !== id && e.to !== id); for (const n of g.nodes) for (const [k,v] of Object.entries(n.bind || {})) if (v === id) delete n.bind[k];
  }
  /* Version 1 and 2 load. Unknown node types and unknown parameters are kept (graph.extra, node.unknown) and written back unchanged;
     graph.notices says what was kept and what to do about it. Notices are not serialised. */
  function normalize(raw) {
    if (!raw || (raw.version !== 1 && raw.version !== 2) || !Array.isArray(raw.nodes) || !Array.isArray(raw.edges) || raw.nodes.length > 96 || raw.edges.length > 256) throw Error('Unsupported procedural graph.');
    const g = {version:2,res:[240,360,480,720,1080,1440,2160].includes(raw.res) ? raw.res : 480,seed:Number.isFinite(raw.seed) ? clamp(Math.round(raw.seed),0,9999) : 0,nodes:[],edges:[]},ids = new Set(),notices = [];
    if (raw.cpu === true) g.cpu = true;
    const extra = {nodes:[],edges:[],binds:[]}, unknownIds = new Set();
    const rawNodes = [...raw.nodes,...(Array.isArray(raw.extra?.nodes) ? raw.extra.nodes : [])];
    for (const n of rawNodes) {
      if (!n || typeof n.id !== 'string' || !n.id || ids.has(n.id)) throw Error('Invalid procedural node.'); ids.add(n.id);
      if (!NODES[n.type]) { extra.nodes.push(JSON.parse(JSON.stringify(n))); unknownIds.add(n.id); notices.push({code:'unknown-node',node:n.id,text:String(n.type).startsWith('plugin:') ? `The plugin "${String(n.type).slice(7,64)}" is not installed or is turned off. Its node and settings are kept and saved unchanged; install or enable it in File, Plugins to use it again.` : `"${String(n.type).slice(0,40)}" is not available in this version of Studio. It is kept and saved unchanged. Update Studio to use it, or delete the node.`}); continue; }
      const node = createNode(n.type,Number.isFinite(n.x) ? n.x : 0,Number.isFinite(n.y) ? n.y : 0,n.id);
      const known = new Set(NODES[n.type].params.map(d => d.k)), keep = (n.unknown && typeof n.unknown === 'object' && !Array.isArray(n.unknown)) ? JSON.parse(JSON.stringify(n.unknown)) : {};
      for (const k of Object.keys(n.params || {})) if (!known.has(k)) keep[k] = n.params[k];
      if (Object.keys(keep).length) { node.unknown = keep; notices.push({code:'unknown-param',node:n.id,text:`${NODES[n.type].label} has settings from a newer version (${Object.keys(keep).join(', ')}). They are kept and saved unchanged.`}); }
      for (const def of NODES[n.type].params) { const v = n.params?.[def.k]; if (def.t === 'num' && Number.isFinite(v)) node.params[def.k] = clamp(v,def.min,def.max); else if (def.t === 'sel' && def.opts.includes(v)) node.params[def.k] = v; else if (def.t === 'col' && /^#[0-9a-f]{6}$/i.test(v)) node.params[def.k] = v.toLowerCase(); else if (def.t === 'txt' && typeof v === 'string') node.params[def.k] = v.slice(0,400); else if (def.t === 'bool' && typeof v === 'boolean') node.params[def.k] = v; else if (def.t === 'layer' && typeof v === 'string') node.params[def.k] = v.slice(0,80); else if (def.t === 'curve' && v && typeof v === 'object') node.params[def.k] = StudioCurves.normalize(v); }
      node.bypass = n.bypass === true; g.nodes.push(node);
    }
    if (!g.nodes.some(n => n.id === 'output' && n.type === 'output')) throw Error('This graph has no output node.');
    const rawEdges = [...raw.edges,...(Array.isArray(raw.extra?.edges) ? raw.extra.edges : [])];
    for (const e of rawEdges) {
      if (!e || !ids.has(e.from) || !ids.has(e.to) || typeof e.in !== 'string') throw Error('Invalid procedural connection.');
      if (unknownIds.has(e.from) || unknownIds.has(e.to)) { extra.edges.push({...e}); continue; }
      const err = connect(g,e.from,e.to,e.in); if (err) throw Error(err);
    }
    const binds = [];
    for (const n of rawNodes) if (NODES[n.type]) for (const [k,v] of Object.entries(n.bind || {})) binds.push({to:n.id,param:k,from:v});
    for (const b of (Array.isArray(raw.extra?.binds) ? raw.extra.binds : [])) binds.push(b);
    for (const b of binds) {
      if (!ids.has(b.from) || !ids.has(b.to)) continue;
      if (unknownIds.has(b.from)) { extra.binds.push({...b}); continue; }
      const err = bind(g,b.from,b.to,b.param); if (err) throw Error(err);
    }
    if (extra.nodes.length || extra.edges.length || extra.binds.length) g.extra = extra;
    Object.defineProperty(g,'notices',{value:notices,enumerable:false,writable:true,configurable:true});
    return g;
  }

  /* ---- layer references: stable ids, checked across layers ---- */
  const refsOf = g => g.nodes.flatMap(n => (NODES[n.type]?.params || []).filter(d => d.t === 'layer' && n.params[d.k]).map(d => ({node:n.id,param:d.k,layer:n.params[d.k]}))).concat(g.nodes.filter(n => n.type === 'image' || n.type === 'video').filter(n => n.params.layer).map(n => ({node:n.id,param:'layer',layer:n.params.layer})));
  /* graph layers that read this layer's output (directly): used to stop a graph from reading itself back */
  const depsOf = (layers,id) => { const l = layers.find(x => x.id === id); return l?.type === 'procgraph' && l.graph ? [...new Set(refsOf(l.graph).map(r => r.layer))] : []; };
  function layerCycle(layers,from = null) {
    const state = new Map(), path = [];
    const visit = id => { if (state.get(id) === 2) return null; if (state.get(id) === 1) return path.slice(path.indexOf(id)).concat(id);
      state.set(id,1); path.push(id); for (const d of depsOf(layers,id)) { const c = visit(d); if (c) return c; } path.pop(); state.set(id,2); return null; };
    if (from) return visit(from);
    for (const l of layers) { const c = visit(l.id); if (c) return c; }
    return null;
  }
  /* may graph layer `fromId` read layer `targetId`? Returns an error sentence, or null. */
  function canReference(layers,fromId,targetId) {
    if (!targetId) return null;
    if (targetId === fromId) return 'A graph cannot read its own output.';
    const seen = new Set(), stack = [targetId];
    while (stack.length) { const id = stack.pop(); if (id === fromId) return 'That layer reads this graph back, so using it here would loop.'; if (seen.has(id)) continue; seen.add(id); stack.push(...depsOf(layers,id)); }
    return null;
  }

  /* ---- runtime ---- */
  class Runtime {
    constructor(graph,opts = {}) { this.setGraph(graph); this.source = opts.source || (() => null); this.gpu = opts.gpu || null; this.store = new Map(); this.cache = new Map(); this.results = new Map(); this.state = new Map(); this.ver = 0; this.stats = {evaluated:0,cached:0}; }
    setGraph(g) { this.graph = g; this.nodes = new Map(g.nodes.map(n => [n.id,n])); this.inc = new Map(); for (const e of g.edges) this.inc.set(e.to+':'+e.in,e.from); }
    reset() { this.cache.clear(); this.results.clear(); this.state.clear(); this.gpu?.drop(this.store); }
    /* free GPU memory held by this graph */
    dispose() { this.gpu?.drop(this.store); this.cache.clear(); this.results.clear(); }
    /* switch the GPU on or off (null = CPU); results and feedback memory start fresh */
    setGPU(gpu) { if (gpu === this.gpu) return; this.reset(); this.gpu = gpu || null; }
    /* an image or mask result as CPU pixels (read back from the GPU once, then kept on the result) */
    cpu(r) { if (!r) return null; if (!r.data && r.gpu) r.data = this.gpu.read(r.gpu); return r.data; }
    /* a result as a GPU slot (uploaded once per version of the producing node) */
    tex(r,W,H) {
      if (r.gpu) return r.gpu; const key = 'up:'+r.owner, s0 = this.store.get(key);
      if (s0 && s0.ver === r.ver && s0.w === W && s0.h === H) return s0;
      const s = this.gpu.upload(this.store,key,r.data,W,H,r.kind); s.ver = r.ver; return s;
    }
    /* effective parameters: stored values, with bound number nodes mapped across each parameter's range */
    effective(n,t,numbers) {
      const p = {...n.params};
      for (const [k,from] of Object.entries(n.bind || {})) { const def = NODES[n.type].params.find(d => d.k === k),v = numbers(from); if (def && Number.isFinite(v)) p[k] = lerp(def.min,def.max,clamp(v,0,1)); }
      return p;
    }
    render(t,w,h) {
      const W = Math.max(8,w|0),H = Math.max(8,h|0),errors = new Map(),done = new Map(),visiting = new Set(); this.stats = {evaluated:0,cached:0}; this.errors = errors;
      const dyn = new Map(), numbers = id => { const r = visit(id); return r && r.kind === 'number' ? r.v : 0; };
      const visit = id => {
        if (done.has(id)) return done.get(id); if (visiting.has(id)) return null; const n = this.nodes.get(id); if (!n) return null; visiting.add(id);
        const def = NODES[n.type]; let res = null,dynamic = !!def.dynamic;
        try {
          const img = {},num = {},msk = {},keys = [];
          for (const input of Object.keys(def.inputs)) {
            const from = this.inc.get(id+':'+input); if (!from) continue;
            const r = visit(from); if (!r) continue; if (def.inputs[input] === 'image') img[input] = r; else if (def.inputs[input] === 'mask') msk[input] = r; else num[input] = r.v; keys.push(input+'@'+r.ver); dynamic = dynamic || r.dynamic;
          }
          const p = this.effective(n,t,nid => { const r = visit(nid); if (r) { keys.push('b'+nid+'@'+r.ver); dynamic = dynamic || r.dynamic; } return r?.v; });
          if (def.dynamicIf && def.dynamicIf(p)) dynamic = true;
          if (n.bypass) { const first = Object.keys(def.inputs).find(k => img[k] && def.inputs[k] === 'image'); res = first ? {kind:'image',data:img[first].data,gpu:img[first].gpu,owner:id,ver:this.nextVer(),dynamic} : null; }
          else {
            const key = JSON.stringify([p,keys,W,H,this.graph.seed|0,dynamic ? t : 0,def.source ? this.source('key',def.source,p.layer) : 0]), hit = this.cache.get(id);
            if (hit && hit.key === key) { if (hit.res) this.stats.cached++; res = hit.res; }
            else {
              if (def.run || def.value || def.source) this.stats.evaluated++; const state = this.state.get(id) || this.state.set(id,{}).get(id);
              if (def.out === 'number') res = {kind:'number',v:def.value({p,t,num,state,seed:this.graph.seed|0}),ver:this.nextVer(),dynamic};
              else if (def.source) {
                if (def.missing && !p.layer) throw Error(def.missing);
                let px = this.source('pixels',def.source,p.layer,W,H,p.fit,t);
                if (!px) throw Error(def.missing ? 'That layer was deleted or cannot be drawn. Pick another.' : 'No '+def.source+' layer to read. Add one to the composition.');
                if (def.post) px = def.post({p,w:W,h:H},px);
                res = {kind:def.out,data:px,owner:id,ver:this.nextVer(),dynamic};
              }
              else if (def.run && this.gpu && this.gpu.can(n.type,W,H)) {
                const ins = {}; for (const [k,r] of Object.entries(img)) ins[k] = this.tex(r,W,H); for (const [k,r] of Object.entries(msk)) ins[k] = this.tex(r,W,H);
                res = {kind:'image',gpu:this.gpu.run(this.store,id,n.type,def,p,ins,{W,H,t,seed:this.graph.seed|0}),owner:id,ver:this.nextVer(),dynamic};
              }
              else if (def.run) {
                const imgD = {},mskD = {}; for (const [k,r] of Object.entries(img)) imgD[k] = this.cpu(r); for (const [k,r] of Object.entries(msk)) mskD[k] = this.cpu(r);
                res = {kind:'image',data:def.run({p,t,w:W,h:H,img:imgD,mask:mskD,state,seed:this.graph.seed|0}),owner:id,ver:this.nextVer(),dynamic};
              }
              this.cache.set(id,{key,res});
            }
          }
        } catch (e) { errors.set(id,String(e.message || e)); res = null; }
        visiting.delete(id); if (res) res.dynamic = dynamic; done.set(id,res); return res;
      };
      const out = visit('output'),first = this.inc.get('output:input'),final = first ? visit(first) : null;
      /* while the editor is open, nodes that feed nothing yet are evaluated too, so every node can show its own picture */
      if (peekAll) { const used = new Set([...this.inc.values()]); for (const n of this.nodes.values()) for (const f of Object.values(n.bind || {})) used.add(f); for (const id of this.nodes.keys()) if (!used.has(id) && !done.has(id)) visit(id); }
      /* feedback nodes keep this frame's output (and input, for loops) for the next frame */
      for (const n of this.nodes.values()) if (n.type === 'feedback' && !n.bypass) {
        const from = this.inc.get(n.id+':input'),src = from ? visit(from) : null,st = this.state.get(n.id) || this.state.set(n.id,{}).get(n.id),mine = done.get(n.id);
        if (mine && mine.gpu && this.gpu) { this.gpu.keep(this.store,n.id,mine.gpu,src && src.kind === 'image' ? this.tex(src,W,H) : null,W,H); continue; }
        if (mine) st.prev = new Uint8ClampedArray(this.cpu(mine)); if (src && src.kind === 'image') st.cur = new Uint8ClampedArray(this.cpu(src));
      }
      /* GPU memory of nodes that were deleted */
      if (this.gpu) this.gpu.drop(this.store,k => this.nodes.has(k.slice(k.indexOf(':')+1)));
      this.results = done; // exact current node result, including bypass and errors
      void out; const warnings = []; if ([...this.nodes.values()].some(n => n.type === 'feedback' && !n.bypass)) warnings.push('This graph uses Feedback: each frame depends on the frames before it, so a single exported frame starts from an empty buffer and will not match what you saw while playing.');
      const result = {gpuImage:final && final.kind === 'image' && final.gpu || null,w:W,h:H,errors,stats:this.stats,warnings,backend:this.gpu ? 'gpu' : 'cpu'};
      Object.defineProperty(result,'image',{enumerable:true,get:() => final && final.kind === 'image' ? this.cpu(final) : null});
      return result;
    }
    /* last result of one node (for previews); never evaluates anything */
    peek(id) { const r = this.results.get(id); return r ? {kind:r.kind,data:r.kind === 'number' ? undefined : this.cpu(r),v:r.v} : null; }
    nextVer() { return ++this.ver; }
  }
  /* The mixed-media poster: photo -> Curves, composited over the plain photo through a vector layer's mask; an Oscillator drives the blend amount. */
  function posterGraph(photoId,maskId) {
    const g = create(),img = createNode('layer',20,20),cur = createNode('curves',230,20),msk = createNode('layermask',20,440),comp = createNode('composite',450,350),lfo = createNode('lfo',450,20),col = createNode('color',230,210);
    img.params.layer = photoId; msk.params.layer = maskId; msk.params.feather = 1.5;
    cur.params.curve = {rgb:[[0,0],[.28,.12],[.62,.78],[1,1]],r:[[0,0],[1,1]],g:[[0,0],[1,1]],b:[[0,.06],[1,.92]]};
    col.params.sat = .15; col.params.contrast = 1.05; lfo.params.freq = .25; lfo.params.amp = .5; lfo.params.offset = .5; comp.bind.amount = lfo.id;
    g.nodes.push(img,cur,col,msk,lfo,comp);
    connect(g,img.id,cur.id,'input'); connect(g,img.id,col.id,'input'); connect(g,col.id,comp.id,'base'); connect(g,cur.id,comp.id,'top'); connect(g,msk.id,comp.id,'mask'); connect(g,comp.id,'output','input');
    return tidy(g);
  }
  /* starting points */
  /* keep the output node to the right of everything */
  const tidy = g => { const out = g.nodes.find(n => n.id === 'output'); out.x = Math.max(...g.nodes.filter(n => n !== out).map(n => n.x))+230; out.y = 60; return g; };
  function inkField(radial) {
    const g = create(), pattern = createNode('pattern',20,20), noise = createNode('noise',20,230),
      warp = createNode('displace',240,20), ink = createNode('threshold',460,20);
    Object.assign(pattern.params,{kind:radial ? 'rings' : 'stripes',angle:34,scale:radial ? 8 : 15,speed:.15,soft:.35});
    Object.assign(noise.params,{scale:radial ? 4 : 2,octaves:3,speed:.22});
    Object.assign(warp.params,{amount:radial ? .09 : .24,angle:75,mode:'brightness'});
    Object.assign(ink.params,{light:radial ? '#ff5938' : '#beffda',dark:radial ? '#210e27' : '#12246b',soft:.2});
    g.nodes.push(pattern,noise,warp,ink);
    connect(g,pattern.id,warp.id,'input'); connect(g,noise.id,warp.id,'map');
    connect(g,warp.id,ink.id,'input'); connect(g,ink.id,'output','input');
    return g;
  }
  const templates0 = {
    'Solar ink': () => inkField(true),
    'Tidal lines': () => inkField(false),
    'Noise threshold': () => { const g = create(),a = createNode('noise',20,40),b = createNode('threshold',260,40),l = createNode('lfo',20,260); a.params.scale = 6; b.params.level = .5; b.bind.level = l.id; g.nodes.push(a,b,l); connect(g,a.id,b.id,'input'); connect(g,b.id,'output','input'); return g; },
    'Video threshold + noise': () => { const g = create(),v = createNode('video',20,20),t = createNode('threshold',230,20),n = createNode('noise',20,200),bl = createNode('blend',430,100),l = createNode('lfo',230,230);
      n.params.scale = 5; n.params.speed = .5; bl.params.mode = 'difference'; bl.params.amount = .85; t.params.level = .45; t.bind.level = l.id; l.params.freq = .15; l.params.amp = .25; g.nodes.push(v,t,n,bl,l);
      connect(g,v.id,t.id,'input'); connect(g,t.id,bl.id,'a'); connect(g,n.id,bl.id,'b'); connect(g,bl.id,'output','input'); return g; },
    'Feedback trails': () => { const g = create(),s = createNode('shape',20,20),f = createNode('feedback',250,20),l = createNode('lfo',20,260); s.params.size = .18; s.params.soft = .3; s.params.transparent = false; s.bind.x = l.id; l.params.freq = .25; f.params.decay = .93; f.params.zoom = 1.01;
      g.nodes.push(s,f,l); connect(g,s.id,f.id,'input'); connect(g,f.id,'output','input'); return g; },
    'Pattern warp': () => { const g = create(),p = createNode('pattern',20,20),t = createNode('transform',230,20),k = createNode('keyframe',20,240); p.params.kind = 'rings'; p.params.speed = .3; t.params.edge = 'mirror'; k.params.points = '0:0, 3:1, 6:0'; t.bind.rot = k.id; g.nodes.push(p,t,k);
      connect(g,p.id,t.id,'input'); connect(g,t.id,'output','input'); return g; }
  };
  const templates = Object.fromEntries(Object.entries(templates0).map(([k,f]) => [k,() => tidy(f())]));
  /* A neutral fixed sample, run with the real node implementation. Picker
     previews never execute plugins or start camera/mic/layer reads. */
  function previewNode(type,w = 96,h = 56) {
    const d = NODES[type];
    if (!d || d.plugin || d.source || type === 'signal' || type === 'output') return {label:d?.source ? 'Requires a layer source' : type === 'signal' ? 'Requires a live signal' : 'Preview unavailable'};
    const base = frame(w,h), second = frame(w,h), mask = new Uint8ClampedArray(w*h);
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const u=x/(w-1),v=y/(h-1),i=(y*w+x)*4,k=((x>>3)+(y>>3))%2;
      base[i] = 18+220*u; base[i+1] = 22+184*v; base[i+2] = k ? 210 : 55; base[i+3]=255;
      second[i] = k ? 35 : 230; second[i+1] = 210-150*u; second[i+2] = 55+180*v; second[i+3]=255;
      mask[i/4] = Math.hypot(u-.5,v-.5)<.36 ? 255 : 0;
    }
    const img={},msk={},num={}; let j=0;
    for (const [key,kind] of Object.entries(d.inputs)) {
      if (kind === 'image') img[key] = j++ ? second : base;
      else if (kind === 'mask') msk[key] = mask;
      else if (kind === 'number') num[key] = .6;
    }
    try {
      const c={p:defaults(type),t:.75,w,h,img,mask:msk,num,state:{},seed:7};
      if (d.out === 'number' && d.value) return {kind:'number',v:d.value(c),label:'Sample at 0.75 s'};
      // Feedback has no previous frame on first evaluation. Render the real
      // node with a short synthetic history so its stateful preview is honest.
      if (type === 'feedback') { c.state.prev = second; c.state.cur = base; }
      if (!d.run) return {label:'Preview unavailable'};
      const data=d.run(c);
      if (!data || data.length !== w*h*(d.out === 'mask' ? 1 : 4)) return {label:'Preview unavailable'};
      return {kind:d.out,data,size:[w,h],label:'Sample · default settings'};
    } catch { return {label:'Preview unavailable'}; }
  }
  const registerAdjustment = kind => { const d = StudioAdjust.def(kind); if (d) NODES['plugin:'+kind] = pluginNode(kind,d); };
  const unregisterAdjustment = kind => { delete NODES['plugin:'+kind]; };
  return {setPeekAll:on => { peekAll = !!on; },registerAdjustment,unregisterAdjustment,NODES,LAYER_KINDS,posterGraph,refsOf,layerCycle,canReference,blurPlane,groups,defaults,isNum,create,createNode,connect,connection,splice,bind,unbind,remove,normalize,Runtime,previewNode,templates,keyframes,sampleKeys,hexRGB,vnoise};
})();
