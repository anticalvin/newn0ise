'use strict';
/* Vector kit: everything about the shape of a vector layer that is plain maths. No DOM, so the page, the design server and the tests share it.
     live shapes   StudioKit.SHAPES, outline(layer)          a shape layer keeps its numbers (sides, corner radius, inner size) and stays editable
     stroke        normalizeLine, widthOutline               caps, joins, dashes, inside/outside, arrow ends, width profiles
     fills         normalizePaint                            linear, radial and angle gradients, and simple patterns, on the object itself
     transform     matrix(layer)                             flip and slant on top of scale and rotation
     pathfinder    combine, offset, expandStroke, simplify…  real curves in, real curves out (paper.js does the intersections, loaded on demand)
   A point is [x, y, dx, dy] or [x, y, dx, dy, ix, iy], the same path model as pathedit.js. */
const StudioKit = (() => {
  const K = .5522847498, TAU = Math.PI*2, rad = d => d*Math.PI/180;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v)), num = (v,d,a,b) => typeof v === 'number' && Number.isFinite(v) ? clamp(v,a,b) : d;
  const HEX = /^#[0-9a-f]{6}$/i, fail = m => { const e = Error(m); e.design = true; e.code = 'invalid'; throw e; };
  const outOf = p => [p[2] || 0,p[3] || 0], inOf = p => p.length >= 6 ? [p[4] || 0,p[5] || 0] : [-(p[2] || 0),-(p[3] || 0)];
  const pt = (x,y,ox = 0,oy = 0,ix = -ox,iy = -oy) => Math.abs(ix+ox) < 1e-9 && Math.abs(iy+oy) < 1e-9 ? [x,y,ox,oy] : [x,y,ox,oy,ix,iy];
  const ranges = (points,breaks) => { const s = [0,...(breaks || []).filter(b => b > 0 && b < points.length)]; return s.map((a,i) => [a,s[i+1] ?? points.length]); };

  /* ---- live shapes: params are [label, min, max, default, step] ---- */
  const P = (label,min,max,def,step = 1,unit = '') => ({label,min,max,def,step,unit});
  const corner = P('Corner radius',0,2000,0,1,'px');
  const SHAPES = {
    rectangle:{label:'Rectangle',params:{corner}}, ellipse:{label:'Ellipse',params:{}}, triangle:{label:'Triangle',params:{corner}},
    polygon:{label:'Polygon',params:{sides:P('Sides',3,60,6),corner}}, star:{label:'Star',params:{sides:P('Points',3,60,5),inner:P('Inner size',1,100,45,1,'%'),corner}},
    burst:{label:'Badge',params:{sides:P('Bumps',4,60,16),inner:P('Depth',50,100,88,1,'%')}}, gear:{label:'Gear',params:{sides:P('Teeth',4,60,10),inner:P('Root size',30,98,78,1,'%'),hole:P('Hole',0,80,30,1,'%')}},
    ring:{label:'Ring',params:{inner:P('Hole',1,99,60,1,'%')}}, pie:{label:'Pie',params:{start:P('Start angle',-360,360,0,1,'°'),sweep:P('Sweep',1,360,270,1,'°'),inner:P('Hole',0,99,0,1,'%')}},
    arrow:{label:'Arrow',params:{head:P('Head length',5,95,42,1,'%'),shaft:P('Shaft width',2,100,42,1,'%'),corner}}, cross:{label:'Cross',params:{shaft:P('Thickness',2,98,34,1,'%'),corner}},
    slant:{label:'Slanted',params:{lean:P('Lean',-90,90,25,1,'%'),corner}}, trapezoid:{label:'Trapezoid',params:{inner:P('Top width',0,100,60,1,'%'),corner}},
    bubble:{label:'Speech bubble',params:{corner:{...corner,def:40},tail:P('Tail',0,60,24,1,'%'),lean:P('Tail position',-90,90,-40,1,'%')}},
    heart:{label:'Heart',params:{}}, drop:{label:'Drop',params:{}}, moon:{label:'Moon',params:{inner:P('Phase',5,95,55,1,'%')}},
    spiral:{label:'Spiral',open:true,params:{sweep:P('Turns',.5,20,3,.25),inner:P('Inner size',0,95,0,1,'%')}}, arc:{label:'Arc',open:true,params:{start:P('Start angle',-360,360,180,1,'°'),sweep:P('Sweep',1,359,180,1,'°')}},
    wave:{label:'Wave',open:true,params:{sides:P('Waves',1,40,4)}}
  };
  const isLive = k => Object.hasOwn(SHAPES,k);
  const DEFAULTS = k => Object.fromEntries(Object.entries(SHAPES[k]?.params || {}).filter(([n]) => n !== 'corner' || SHAPES[k].params.corner.def).map(([n,p]) => [n,p.def]));
  function shapeProps(kind,raw = {}) {   /* only the numbers this shape has, clamped */
    const out = {};
    for (const [k,p] of Object.entries(SHAPES[kind]?.params || {})) {
      if (k === 'corner' && kind === 'rectangle' && Array.isArray(raw.corner) && raw.corner.length === 4 && raw.corner.every(Number.isFinite)) { out.corner = raw.corner.map(v => clamp(v,0,2000)); continue; }
      const v = num(raw[k],undefined,p.min,p.max); if (v !== undefined && !(k === 'corner' && v === 0 && !p.def)) out[k] = ['sides'].includes(k) ? Math.round(v) : v;
    }
    return out;
  }
  /* replace the straight corners of a closed outline with arcs. r is one number or one per point */
  function roundCorners(poly,r) {
    const n = poly.length, out = [];
    poly.forEach((p,i) => {
      const want = Array.isArray(r) ? r[i] || 0 : r, a = poly[(i+n-1)%n], b = poly[(i+1)%n];
      const u = [a[0]-p[0],a[1]-p[1]], v = [b[0]-p[0],b[1]-p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
      if (!(want > 0) || lu < 1e-6 || lv < 1e-6) { out.push([p[0],p[1],0,0]); return; }
      const cos = clamp((u[0]*v[0]+u[1]*v[1])/(lu*lv),-1,1), ang = Math.acos(cos); if (ang > Math.PI-.01 || ang < .01) { out.push([p[0],p[1],0,0]); return; }
      const cut = Math.min(want/Math.tan(ang/2),lu/2,lv/2), rr = cut*Math.tan(ang/2), h = 4/3*Math.tan((Math.PI-ang)/4)*rr;
      out.push(pt(p[0]+u[0]/lu*cut,p[1]+u[1]/lu*cut,-u[0]/lu*h,-u[1]/lu*h,0,0),pt(p[0]+v[0]/lv*cut,p[1]+v[1]/lv*cut,0,0,-v[0]/lv*h,-v[1]/lv*h));
    });
    return out;
  }
  const ellipse = (rx,ry,cx = 0,cy = 0) => [[cx+rx,cy,0,ry*K],[cx,cy+ry,-rx*K,0],[cx-rx,cy,0,-ry*K],[cx,cy-ry,rx*K,0]];
  /* an arc of an ellipse as points with handles, a0 to a1 in radians */
  function arcPoints(rx,ry,a0,a1) {
    const n = Math.max(1,Math.ceil(Math.abs(a1-a0)/(Math.PI/2)-1e-9)), d = (a1-a0)/n, h = 4/3*Math.tan(d/4), out = [];
    for (let i = 0; i <= n; i++) { const a = a0+d*i, x = Math.cos(a), y = Math.sin(a), ox = -y*h*rx, oy = x*h*ry; out.push(pt(x*rx,y*ry,i < n ? ox : 0,i < n ? oy : 0,i ? -ox : 0,i ? -oy : 0)); }
    return out;
  }
  const reversed = points => [...points].reverse().map(p => { const o = outOf(p), i = inOf(p); return pt(p[0],p[1],i[0],i[1],o[0],o[1]); });
  const joined = lists => { const points = [], breaks = []; for (const l of lists) { if (points.length) breaks.push(points.length); points.push(...l); } return {points,breaks:breaks.length ? breaks : undefined}; };
  /* the outline of a live shape, centred on 0,0 and filling width x height. Its numbers are in l.geo ({sides, inner, corner, ...}) */
  function outline(l) {
    const kind = isLive(l.shape) ? l.shape : 'rectangle', w = l.width, h = l.height, x = w/2, y = h/2, q = {...DEFAULTS(kind),...l.geo}, r = q.corner || 0;
    const poly = (list,close = true) => ({points:r ? roundCorners(list,r) : list.map(p => [p[0],p[1],0,0]),closed:close});
    const round = (n,f) => Array.from({length:n},(_,i) => { const a = i/n*TAU-Math.PI/2, k = f(i); return [Math.cos(a)*x*k,Math.sin(a)*y*k]; });
    switch (kind) {
      case 'ellipse': return {points:ellipse(x,y),closed:true};
      case 'triangle': return poly([[0,-y],[x,y],[-x,y]]);
      case 'polygon': return poly(round(q.sides,() => 1));
      case 'star': return poly(round(q.sides*2,i => i%2 ? q.inner/100 : 1));
      case 'burst': { const n = q.sides*2, list = round(n,i => i%2 ? q.inner/100 : 1); return {points:list.map((p,i) => { const a = list[(i+n-1)%n], b = list[(i+1)%n]; return [p[0],p[1],(b[0]-a[0])*.19,(b[1]-a[1])*.19]; }),closed:true}; }
      case 'gear': {
        const list = [], n = q.sides, root = q.inner/100;
        for (let i = 0; i < n; i++) for (const [t,k] of [[-.32,root],[-.17,1],[.17,1],[.32,root]]) { const a = (i+t)/n*TAU-Math.PI/2; list.push([Math.cos(a)*x*k,Math.sin(a)*y*k,0,0]); }
        return {...joined(q.hole > 0 ? [list,reversed(ellipse(x*q.hole/100,y*q.hole/100))] : [list]),closed:true};
      }
      case 'ring': return {...joined([ellipse(x,y),reversed(ellipse(x*q.inner/100,y*q.inner/100))]),closed:true};
      case 'pie': {
        if (q.sweep >= 360) return {...joined(q.inner ? [ellipse(x,y),reversed(ellipse(x*q.inner/100,y*q.inner/100))] : [ellipse(x,y)]),closed:true};
        const a0 = rad(q.start-90), a1 = a0+rad(q.sweep), outer = arcPoints(x,y,a0,a1);
        return {points:[...outer,...(q.inner > 0 ? arcPoints(x*q.inner/100,y*q.inner/100,a1,a0) : [[0,0,0,0]])],closed:true};
      }
      case 'arc': { const a0 = rad(q.start-90); return {points:arcPoints(x,y,a0,a0+rad(q.sweep)),closed:false}; }
      case 'arrow': { const hx = x-w*q.head/100, s = y*q.shaft/100; return poly([[-x,-s],[hx,-s],[hx,-y],[x,0],[hx,y],[hx,s],[-x,s]]); }
      case 'cross': { const s = Math.min(x,y)*q.shaft/100; return poly([[-s,-y],[s,-y],[s,-s],[x,-s],[x,s],[s,s],[s,y],[-s,y],[-s,s],[-x,s],[-x,-s],[-s,-s]]); }
      case 'slant': { const d = w*Math.abs(q.lean)/100, s = q.lean >= 0; return poly(s ? [[-x+d,-y],[x,-y],[x-d,y],[-x,y]] : [[-x,-y],[x-d,-y],[x,y],[-x+d,y]]); }
      case 'trapezoid': { const t = x*q.inner/100; return poly(t < .5 ? [[0,-y],[x,y],[-x,y]] : [[-t,-y],[t,-y],[x,y],[-x,y]]); }
      case 'bubble': {
        const t = h*q.tail/100, b = y-t, at = clamp(q.lean/100*x,-x+t*.6+1,x-t*.6-1), rr = Math.min(q.corner || 0,x,(h-t)/2), half = Math.min(t*.5,Math.max(0,x-rr));
        const base = clamp(at,-x+rr+half,x-rr-half), list = [[-x,-y],[x,-y],[x,b],[base+half,b],[base-half*.6+(at-base),y],[base-half,b],[-x,b]];
        return {points:t > 1 ? roundCorners(list,[rr,rr,rr,0,0,0,rr]) : roundCorners([[-x,-y],[x,-y],[x,y],[-x,y]],rr),closed:true};
      }
      case 'heart': return {points:[pt(0,-y*.55,x*.18,-y*.5,-x*.18,-y*.5),pt(x,-y*.36,0,y*.52,0,-y*.42),pt(0,y,0,0,0,0),pt(-x,-y*.36,0,-y*.42,0,y*.52)].map((p,i) => i === 1 ? pt(x,-y*.4,0,y*.5,0,-y*.4) : i === 2 ? pt(0,y,-x*.28,-y*.36,x*.28,-y*.36) : i === 3 ? pt(-x,-y*.4,0,-y*.4,0,y*.5) : pt(0,-y*.62,x*.2,-y*.52,-x*.2,-y*.52)),closed:true};
      case 'drop': { const c = Math.min(x,y*.72), cy = y-c; return {points:[[0,-y,0,0],pt(x,cy,0,c*K,0,-(cy+y)*.42),pt(0,y,-x*K,0,x*K,0),pt(-x,cy,0,-(cy+y)*.42,0,c*K)],closed:true}; }
      case 'moon': { const k = 1-q.inner/100*2, out = arcPoints(x*2,y,-Math.PI/2,Math.PI/2).map(p => { const o = outOf(p), i = inOf(p); return pt(x-p[0],p[1],-o[0],o[1],-i[0],i[1]); }); const inn = reversed(out).map(p => { const o = outOf(p), i = inOf(p), f = v => x-(x-v)*(1-(1-k)/2); return pt(f(p[0]),p[1],o[0]*(1-(1-k)/2),o[1],i[0]*(1-(1-k)/2),i[1]); }); return {points:[...out.slice(0,-1),pt(out.at(-1)[0],out.at(-1)[1],...outOf(inn[0]),...inOf(out.at(-1))),...inn.slice(1,-1)].map((p,i,a) => i ? p : pt(p[0],p[1],...outOf(p),...inOf(inn.at(-1)))),closed:true}; }
      case 'spiral': {
        const turns = q.sweep, n = Math.ceil(turns*8), r0 = q.inner/100, at = t => { const a = t*turns*TAU-Math.PI/2, k = r0+(1-r0)*t; return [Math.cos(a)*x*k,Math.sin(a)*y*k]; }, e = 1e-4, out = [];
        for (let i = 0; i <= n; i++) { const t = i/n, p = at(t), a = at(t-e), b = at(t+e), k = 1/n/3/(2*e), ox = (b[0]-a[0])*k, oy = (b[1]-a[1])*k; out.push(pt(p[0],p[1],i < n ? ox : 0,i < n ? oy : 0,i ? -ox : 0,i ? -oy : 0)); }
        return {points:out,closed:false};
      }
      case 'wave': { const n = q.sides*2, s = w/n, out = []; for (let i = 0; i <= n; i++) { const up = i%2 ? -y : y, ox = s*.3642; out.push(pt(-x+i*s,up,i < n ? ox : 0,0,i ? -ox : 0,0)); } return {points:out,closed:false}; }
      default: { const list = [[-x,-y],[x,-y],[x,y],[-x,y]]; return {points:(Array.isArray(r) ? r.some(v => v > 0) : r > 0) ? roundCorners(list,r) : list.map(p => [...p,0,0]),closed:true}; }
    }
  }
  /* any vector layer as points: {points, closed, breaks} in the layer's own space */
  const geometry = l => l.type === 'shape' ? outline(l) : l.type === 'path' ? {points:l.points,closed:!!l.closed || !!l.breaks?.length,breaks:l.breaks} : null;

  function bounds(points,closed,breaks) {
    let x0 = Infinity,y0 = Infinity,x1 = -Infinity,y1 = -Infinity; const add = (x,y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
    for (const [s,e] of ranges(points,breaks)) for (let i = s; i < e; i++) {
      const p = points[i]; add(p[0],p[1]); const last = i === e-1; if (last && !closed) continue; const q = points[last ? s : i+1], o = outOf(p), n = inOf(q);
      if (!o[0] && !o[1] && !n[0] && !n[1]) continue;
      for (const k of [0,1]) { const a = p[k], b = a+o[k], d = q[k], c = d+n[k], A = -a+3*b-3*c+d, B = 2*(a-2*b+c), C = b-a, ts = [];
        if (Math.abs(A) < 1e-9) { if (Math.abs(B) > 1e-9) ts.push(-C/B); } else { const D = B*B-4*A*C; if (D >= 0) { const s2 = Math.sqrt(D); ts.push((-B+s2)/(2*A),(-B-s2)/(2*A)); } }
        for (const t of ts) if (t > 0 && t < 1) { const f = j => (1-t)**3*p[j]+3*(1-t)**2*t*(p[j]+o[j])+3*(1-t)*t*t*(q[j]+n[j])+t**3*q[j]; add(f(0),f(1)); } }
    }
    return {x:x0,y:y0,w:x1-x0,h:y1-y0};
  }
  /* evenly spaced points along one outline: [{x,y,a}] with the direction in radians */
  function sample(points,closed,step = 4,range = null) {
    const [s,e] = range || [0,points.length], raw = [];
    const segs = closed ? e-s : e-s-1;
    for (let i = 0; i < segs; i++) {
      const p = points[s+i], q = points[s+(i+1)%(e-s)], o = outOf(p), n = inOf(q), flat = !o[0] && !o[1] && !n[0] && !n[1], N = flat ? 1 : clamp(Math.ceil((Math.hypot(q[0]-p[0],q[1]-p[1])+Math.hypot(...o)+Math.hypot(...n))/step),4,200);
      for (let j = 0; j < N; j++) { const t = j/N, u = 1-t; raw.push([u*u*u*p[0]+3*u*u*t*(p[0]+o[0])+3*u*t*t*(q[0]+n[0])+t*t*t*q[0],u*u*u*p[1]+3*u*u*t*(p[1]+o[1])+3*u*t*t*(q[1]+n[1])+t*t*t*q[1]]); }
    }
    const z = closed ? points[s] : points[e-1]; raw.push([z[0],z[1]]);
    const len = [0]; for (let i = 1; i < raw.length; i++) len.push(len[i-1]+Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]));
    const total = len.at(-1); let k = 1;
    const at = d => { d = clamp(d,0,total); if (len[k-1] > d) k = 1; while (k < raw.length-1 && len[k] < d) k++; const a = raw[k-1], b = raw[k] || a, L = len[k]-len[k-1] || 1, t = (d-len[k-1])/L; return {x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,a:Math.atan2(b[1]-a[1],b[0]-a[0])}; };
    return {total,at,raw};
  }

  /* ---- stroke ---- */
  const CAPS = ['round','butt','square'], JOINS = ['round','miter','bevel'], ALIGNS = ['center','inside','outside'], ENDS = ['none','arrow','triangle','dot','square','bar'], PROFILES = ['even','taper start','taper end','taper both','swell','wave'];
  function normalizeLine(raw) {
    if (!raw || typeof raw !== 'object') return null; const o = {}, pick = (k,list) => { if (list.includes(raw[k]) && raw[k] !== list[0]) o[k] = raw[k]; };
    pick('cap',CAPS); pick('join',JOINS); pick('align',ALIGNS); pick('from',ENDS); pick('to',ENDS); pick('profile',PROFILES);
    if (num(raw.dash,0,0,2000) > 0) { o.dash = num(raw.dash,0,0,2000); o.gap = num(raw.gap,o.dash,0,2000); if (num(raw.shift,0,-4000,4000)) o.shift = num(raw.shift,0,-4000,4000); }
    if ((o.from || o.to) && num(raw.ends,100,20,400) !== 100) o.ends = num(raw.ends,100,20,400);
    return Object.keys(o).length ? o : null;
  }
  const widthAt = {even:() => 1,'taper start':t => t,'taper end':t => 1-t,'taper both':t => Math.sin(t*Math.PI),swell:t => .35+.65*Math.sin(t*Math.PI),wave:t => .55+.45*Math.sin(t*Math.PI*6)};
  /* a stroke whose width changes along the way, as one closed outline per run */
  function widthOutline(points,closed,breaks,width,profile) {
    const f = widthAt[profile] || widthAt.even, lists = [];
    for (const r of ranges(points,breaks)) {
      if (r[1]-r[0] < 2) continue; const s = sample(points,closed,3,r), n = clamp(Math.ceil(s.total/6),8,400), L = [], R = [];
      for (let i = 0; i <= n; i++) { const t = i/n, p = s.at(t*s.total), k = Math.max(.02,f(t))*width/2, nx = -Math.sin(p.a)*k, ny = Math.cos(p.a)*k; L.push([p.x+nx,p.y+ny]); R.push([p.x-nx,p.y-ny]); }
      const loop = [...L,...R.reverse()], m = loop.length; lists.push(loop.map((p,i) => { const a = loop[(i+m-1)%m], b = loop[(i+1)%m], end = i === n || i === n+1 || i === 0 || i === m-1; return end ? [p[0],p[1],0,0] : [p[0],p[1],(b[0]-a[0])/6,(b[1]-a[1])/6]; }));
    }
    return lists.length ? {...joined(lists),closed:true} : null;
  }
  /* arrow heads: closed outlines at the two ends of every open run, plus how much of the line they cover */
  function lineEnds(points,closed,breaks,line,width) {
    if (closed || !line || !(line.from || line.to)) return []; const out = [], k = Math.max(1,width)*(line.ends || 100)/100;
    for (const r of ranges(points,breaks)) {
      if (r[1]-r[0] < 2) continue; const s = sample(points,false,2,r);
      for (const [kind,d,flip] of [[line.from,0,Math.PI],[line.to,s.total,0]]) {
        if (!kind) continue; const p = s.at(d), near = s.at(d ? Math.max(0,d-k*1.5) : Math.min(s.total,k*1.5)), a = Math.atan2(p.y-near.y,p.x-near.x), place = (x,y) => [p.x+Math.cos(a)*x-Math.sin(a)*y,p.y+Math.sin(a)*x+Math.cos(a)*y,0,0]; void flip;
        if (kind === 'triangle') out.push([place(k*2.2,0),place(-k*1.2,k*1.9),place(-k*1.2,-k*1.9)]);
        else if (kind === 'arrow') out.push([place(k*1.4,0),place(-k*1.9,k*2.3),place(-k*2.6,k*1.6),place(-k*1,0),place(-k*2.6,-k*1.6),place(-k*1.9,-k*2.3)]);
        else if (kind === 'dot') out.push(ellipse(k*1.6,k*1.6,p.x,p.y));
        else if (kind === 'square') out.push([place(k*1.4,k*1.4),place(-k*1.4,k*1.4),place(-k*1.4,-k*1.4),place(k*1.4,-k*1.4)]);
        else if (kind === 'bar') out.push([place(k*.5,k*2),place(-k*.5,k*2),place(-k*.5,-k*2),place(k*.5,-k*2)]);
      }
    }
    return out;
  }

  /* ---- fills on the object itself ---- */
  const PATTERNS = ['dots','lines','grid','checks','zigzag','crosses'];
  function normalizePaint(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.kind === 'pattern') { if (!PATTERNS.includes(raw.pattern)) return null; return {kind:'pattern',pattern:raw.pattern,color:HEX.test(raw.color) ? raw.color.toLowerCase() : '#101112',...(HEX.test(raw.back) ? {back:raw.back.toLowerCase()} : {}),size:num(raw.size,24,3,600),weight:num(raw.weight,35,2,98),angle:num(raw.angle,0,-360,360)}; }
    if (!['linear','radial','angle'].includes(raw.kind) || !Array.isArray(raw.stops)) return null;
    const stops = raw.stops.filter(s => s && Number.isFinite(s.at) && HEX.test(s.color)).slice(0,16).map(s => ({at:clamp(s.at,0,1),color:s.color.toLowerCase(),...(num(s.opacity,100,0,100) < 100 ? {opacity:num(s.opacity,100,0,100)} : {})})).sort((a,b) => a.at-b.at);
    if (stops.length < 2) return null;
    return {kind:raw.kind,stops,angle:num(raw.angle,0,-360,360),...(num(raw.x,50,-100,200) !== 50 ? {x:num(raw.x,50,-100,200)} : {}),...(num(raw.y,50,-100,200) !== 50 ? {y:num(raw.y,50,-100,200)} : {}),...(num(raw.size,100,5,400) !== 100 ? {size:num(raw.size,100,5,400)} : {})};
  }
  const TEXT_CASE = {upper:t => t.toUpperCase(),lower:t => t.toLowerCase(),title:t => t.replace(/(^|[\s\-–—/])(\p{L})/gu,(m,a,b) => a+b.toUpperCase())};
  const FLOWS = ['circle','arch','valley','wave','slope'];
  /* text that runs along a curve. kind circle: size = radius; path: its own points; the others: size = how deep the curve is */
  function normalizeFlow(raw) {
    if (!raw || typeof raw !== 'object') return null; if (raw.kind === 'path') { const p = raw.points; if (!Array.isArray(p) || p.length < 2 || p.length > 2000 || !p.every(q => Array.isArray(q) && (q.length === 4 || q.length === 6) && q.every(v => Number.isFinite(v) && Math.abs(v) <= 1e6))) return null; return {kind:'path',points:p,...(raw.closed === true ? {closed:true} : {}),start:num(raw.start,0,-100,100),shift:num(raw.shift,0,-1000,1000),...(raw.flip === true ? {flip:true} : {})}; }
    if (!FLOWS.includes(raw.kind)) return null; return {kind:raw.kind,size:num(raw.size,300,10,8000),start:num(raw.start,0,-100,100),shift:num(raw.shift,0,-1000,1000),...(raw.flip === true ? {flip:true} : {})};
  }
  /* the curve a flow follows, for a text of this length, centred on 0,0 */
  function flowCurve(flow,length) {
    const w = Math.max(20,length), d = flow.size; if (flow.kind === 'path') return {points:flow.flip ? reversed(flow.points) : flow.points,closed:!!flow.closed};
    if (flow.kind === 'circle') { return {points:flow.flip ? arcPoints(d,d,-Math.PI/2,-Math.PI*2.5) : arcPoints(d,d,-Math.PI*1.5,Math.PI/2),closed:false,ring:true}; }
    if (flow.kind === 'slope') return {points:[pt(-w/2,d/2,w/3,0,0,0),pt(w/2,-d/2,0,0,-w/3,0)],closed:false};
    if (flow.kind === 'wave') { const s = w/2, y = d/2; return {points:[pt(-w/2,0,s*.18,-y*1.1,0,0),pt(-w/4,-y,s*.182,0),pt(0,0,s*.16,y*.95),pt(w/4,y,s*.182,0),pt(w/2,0,0,0,-s*.18,y*1.1)],closed:false}; }
    const up = flow.kind === 'arch' ? -1 : 1, bow = Math.min(d,w*.49), R = (w*w/4+bow*bow)/(2*bow), half = Math.asin(Math.min(1,w/2/R)), a = arcPoints(R,R,-Math.PI/2-half,-Math.PI/2+half).map(p => { const o = outOf(p), i = inOf(p); return pt(p[0],(p[1]+R-bow/2)*-up,o[0],o[1]*-up,i[0],i[1]*-up); });
    return {points:a,closed:false};
  }

  /* ---- transform: scale, then flip and slant, then rotation ---- */
  function matrix(l) {
    const s = (l.scale ?? 100)/100, sx = s*(l.flipX ? -1 : 1), sy = s*(l.flipY ? -1 : 1), kx = Math.tan(rad(l.skewX || 0)), ky = Math.tan(rad(l.skewY || 0)), a = rad(l.rotation || 0), c = Math.cos(a), n = Math.sin(a);
    const m = [sx,ky*sx,kx*sy,sy]; return [c*m[0]-n*m[1],n*m[0]+c*m[1],c*m[2]-n*m[3],n*m[2]+c*m[3]];
  }
  const plain = l => !l.flipX && !l.flipY && !l.skewX && !l.skewY;
  const mapPoint = (m,p,x = 0,y = 0) => { const f = (u,v) => [m[0]*u+m[2]*v,m[1]*u+m[3]*v], a = f(p[0],p[1]), o = f(...outOf(p)), i = f(...inOf(p)); return pt(a[0]+x,a[1]+y,o[0],o[1],i[0],i[1]); };
  /* a vector layer in artboard space (0,0 is the middle of the canvas) */
  function placed(l) { const g = geometry(l); if (!g) return null; const m = matrix(l); return {...g,points:g.points.map(p => mapPoint(m,p,l.x,l.y))}; }
  /* artboard-space geometry back into a layer: centred on its own bounds, no scale, no rotation */
  function toLayer(g,style = {}) {
    const b = bounds(g.points,g.closed,g.breaks), cx = b.x+b.w/2, cy = b.y+b.h/2, r = v => Math.round(v*1000)/1000;
    return {...style,type:'path',closed:!!g.closed,points:g.points.map(p => { const o = outOf(p), i = inOf(p); return pt(r(p[0]-cx),r(p[1]-cy),r(o[0]),r(o[1]),r(i[0]),r(i[1])); }),...(g.breaks?.length ? {breaks:[...g.breaks]} : {}),x:r(cx),y:r(cy),scale:100,rotation:0};
  }

  /* ---- pathfinder. paper.js is a separate file: the page loads it when it is first needed, Node loads it next to this one ---- */
  let scope = null;
  function paperScope() { if (scope) return scope; const p = globalThis.paper; if (!p?.PaperScope) fail('The path tools are still loading. Try again in a moment.'); scope = new p.PaperScope(); scope.setup(new scope.Size(64,64)); scope.view.autoUpdate = false; scope.settings.insertItems = false; return scope; }
  const ready = () => !!(scope || globalThis.paper?.PaperScope);
  function toPaper(g,close = true) {
    const S = paperScope(), kids = ranges(g.points,g.breaks).filter(([a,b]) => b-a > 1).map(([a,b]) => new S.Path({segments:g.points.slice(a,b).map(p => new S.Segment(new S.Point(p[0],p[1]),new S.Point(...inOf(p)),new S.Point(...outOf(p)))),closed:close || g.closed}));
    return new S.CompoundPath({children:kids,fillRule:'evenodd'});
  }
  function fromPaper(item) {
    const kids = (item.children ? [...item.children] : [item]).filter(c => c.segments?.length > 1 && (!c.closed || Math.abs(c.area) > .05)), lists = kids.map(c => c.segments.map(s => pt(s.point.x,s.point.y,s.handleOut.x,s.handleOut.y,s.handleIn.x,s.handleIn.y)));
    return lists.length ? {...joined(lists),closed:kids.every(c => c.closed)} : null;
  }
  const clean = item => { const r = item.reduce ? item.reduce({simplify:true}) : item; return r; };
  const OPS = {unite:'Unite',subtract:'Minus front',intersect:'Intersect',exclude:'Exclude',divide:'Divide',trim:'Trim'};
  /* list runs from the top layer down, the way the layer list does. Returns geometries (divide gives several), each with the index of the layer whose look it keeps */
  function combine(op,list) {
    if (!OPS[op]) fail(`Unknown path operation "${op}". Use one of: ${Object.keys(OPS).join(', ')}.`); if (list.length < 2) fail('Choose two or more shapes that overlap.');
    const items = list.map(g => toPaper(g).unite()), back = items.length-1, out = (item,from) => { const g = fromPaper(clean(item)); return g ? [{geometry:g,from}] : []; };
    if (op === 'unite') return out(items.reduce((a,b) => a.unite(b)),0);
    if (op === 'exclude') return out(items.reduce((a,b) => a.exclude(b)),0);
    if (op === 'intersect') return out(items.reduce((a,b) => a.intersect(b)),0);
    if (op === 'subtract') return out(items.slice(0,-1).reduceRight((a,b) => a.subtract(b),items[back]),back);
    if (op === 'trim') return items.flatMap((it,i) => { let r = it; for (let j = 0; j < i; j++) r = r.subtract(items[j]); return out(r,i); });
    /* divide: every region the outlines make, each keeping the look of the topmost shape over it */
    let parts = [{item:items[back],from:back}];
    for (let i = back-1; i >= 0; i--) { const cut = items[i], next = []; let rest = cut; for (const p of parts) { const a = p.item.subtract(cut), b = p.item.intersect(cut); if (!a.isEmpty()) next.push({item:a,from:p.from}); if (!b.isEmpty()) next.push({item:b,from:i}); rest = rest.subtract(p.item); } if (!rest.isEmpty()) next.push({item:rest,from:i}); parts = next; if (parts.length > 200) fail('That makes more than 200 pieces. Divide fewer shapes at once.'); }
    return parts.flatMap(p => { const g = fromPaper(clean(p.item)); if (!g) return []; /* separate islands become separate pieces; holes stay with the island around them */ return islands(g).map(x => ({geometry:x,from:p.from})); });
  }
  function islands(g) {
    const rs = ranges(g.points,g.breaks); if (rs.length < 2) return [g]; const S = paperScope(), loops = rs.map(([a,b]) => ({list:g.points.slice(a,b),path:new S.Path({segments:g.points.slice(a,b).map(p => new S.Segment(new S.Point(p[0],p[1]),new S.Point(...inOf(p)),new S.Point(...outOf(p)))),closed:true})}));
    const depth = loops.map((l,i) => loops.filter((o,j) => j !== i && Math.abs(o.path.area) > Math.abs(l.path.area) && o.path.contains(l.path.getPointAt(0))).length), owner = loops.map((l,i) => depth[i]%2 ? loops.reduce((best,o,j) => j !== i && depth[j] === depth[i]-1 && o.path.contains(l.path.getPointAt(0)) && (best < 0 || Math.abs(o.path.area) < Math.abs(loops[best].path.area)) ? j : best,-1) : i);
    return loops.flatMap((l,i) => owner[i] === i ? [{...joined([l.list,...loops.filter((_,j) => j !== i && owner[j] === i).map(x => x.list)]),closed:true}] : []);
  }
  /* the area a stroke covers, as an outline. Built piece by piece (one slice per curve, one wedge per corner) and united, so tight curves and corners never fold over */
  function strokeArea(g,width,{cap = 'round',join = 'round'} = {}) {
    const S = paperScope(), h = width/2, src = toPaper(g,false), pieces = [], V = (p,n,k) => new S.Point(p.x+n.x*k,p.y+n.y*k);
    for (const path of src.children) {
      const curves = path.curves.filter(c => c.length > 1e-4), n = curves.length; if (!n) continue;
      const parts = []; for (const c of curves) { let list = [c.getValues ? c.values : null]; void list; const k = c.hasHandles() ? clamp(Math.ceil(c.length/Math.max(8,width*.6)),2,24) : 1; for (let i = 0; i < k; i++) parts.push([c,i/k,(i+1)/k]); }
      const slab = [];
      for (const [c,t0,t1] of parts) {
        const len = c.length, a = c.getPointAt(len*t0), b = c.getPointAt(len*t1), ta = c.getTangentAt(len*t0), tb = c.getTangentAt(len*t1), na = new S.Point(-ta.y,ta.x), nb = new S.Point(-tb.y,tb.x), chord = b.subtract(a).length, turn = Math.atan2(ta.x*tb.y-ta.y*tb.x,ta.x*tb.x+ta.y*tb.y), k = Math.abs(turn) < 1e-3 ? chord/3 : 4/3*Math.tan(Math.abs(turn)/4)*(chord/2/Math.sin(Math.min(1.5,Math.abs(turn)/2)));
        const e = Math.min(.05,width*.01), side = s => { const grow = Math.max(0,1-s*h*turn/Math.max(1e-6,len*(t1-t0))); return k*grow; }, A = V(a,ta,-e), B = V(b,tb,e), kl = side(1), kr = side(-1);   /* slices overlap by a hair so uniting them leaves no seam */
        slab.push(new S.Path({segments:[new S.Segment(V(A,na,h),null,ta.multiply(kl)),new S.Segment(V(B,nb,h),tb.multiply(-kl),null),new S.Segment(V(B,nb,-h),null,tb.multiply(-kr)),new S.Segment(V(A,na,-h),ta.multiply(kr),null)],closed:true}));
      }
      pieces.push(...slab);
      const cornerAt = (p,ta,tb) => {
        const turn = Math.atan2(ta.x*tb.y-ta.y*tb.x,ta.x*tb.x+ta.y*tb.y); if (Math.abs(turn) < .02) return; const s = turn > 0 ? -1 : 1, o1 = new S.Point(p.x-ta.y*h*s,p.y+ta.x*h*s), o2 = new S.Point(p.x-tb.y*h*s,p.y+tb.x*h*s);
        if (join === 'round') pieces.push(new S.Path.Circle(p,h)); else { const segs = [p,o1]; if (join === 'miter' && Math.abs(turn) < 2.64) { const m = o1.add(o2).multiply(.5).subtract(p), L = h/Math.cos(turn/2); segs.push(p.add(m.normalize(L))); } segs.push(o2); const w = new S.Path({segments:segs,closed:true}); pieces.push(w); }
      };
      for (let i = 1; i < n; i++) cornerAt(curves[i].point1,curves[i-1].getTangentAt(curves[i-1].length),curves[i].getTangentAt(0));
      if (path.closed) cornerAt(curves[0].point1,curves[n-1].getTangentAt(curves[n-1].length),curves[0].getTangentAt(0));
      else if (cap !== 'butt') for (const [p,t] of [[curves[0].point1,curves[0].getTangentAt(0).multiply(-1)],[curves[n-1].point2,curves[n-1].getTangentAt(curves[n-1].length)]]) pieces.push(cap === 'round' ? new S.Path.Circle(p,h) : new S.Path({segments:[V(p,new S.Point(-t.y,t.x),h),V(V(p,t,h),new S.Point(-t.y,t.x),h),V(V(p,t,h),new S.Point(-t.y,t.x),-h),V(p,new S.Point(-t.y,t.x),-h)],closed:true}));
    }
    if (!pieces.length) return null; if (pieces.length > 4000) fail('That path is too detailed to outline. Simplify it first.');
    let list = pieces.map(p => { if (p.area < 0) p.reverse(); return p; }); while (list.length > 1) { const next = []; for (let i = 0; i < list.length; i += 2) next.push(i+1 < list.length ? list[i].unite(list[i+1]) : list[i]); list = next; }
    return list[0];
  }
  const tidy = (item,tol = .02) => { const g = fromPaper(clean(item)); if (!g) return null; /* drop the hair-thin leftovers of the slices */ const keep = ranges(g.points,g.breaks).map(([a,b]) => g.points.slice(a,b).filter((p,i,l) => { const q = l[(i+l.length-1)%l.length]; return l.length < 4 || Math.hypot(p[0]-q[0],p[1]-q[1]) > tol*4 || Math.hypot(...outOf(p))+Math.hypot(...inOf(p)) > tol*8; })).filter(l => l.length > 2); return keep.length ? {...joined(keep),closed:true} : null; };
  function expandStroke(g,width,line = {}) {
    if (!(width > 0)) fail('This shape has no stroke to outline. Give it a stroke width first.');
    if (line?.profile) return widthOutline(g.points,g.closed,g.breaks,width,line.profile);
    let area = strokeArea(g,line?.align && line.align !== 'center' && g.closed ? width*2 : width,line || {}); if (!area) return null;
    if (g.closed && line?.align === 'inside') area = area.intersect(toPaper(g).unite()); else if (g.closed && line?.align === 'outside') area = area.subtract(toPaper(g).unite());
    for (const e of lineEnds(g.points,g.closed,g.breaks,line,width)) area = area.unite(toPaper({points:e,closed:true}));
    return tidy(area);
  }
  /* grow (positive) or shrink (negative) a closed shape by a distance; an open line becomes the band around it */
  function offset(g,distance,join = 'round') {
    if (!distance) return g; if (!g.closed) return expandStroke(g,Math.abs(distance)*2,{join});
    const body = toPaper(g).unite(), band = strokeArea(g,Math.abs(distance)*2,{join}); const r = tidy(distance > 0 ? body.unite(band) : body.subtract(band)); if (!r) fail('Shrinking that far leaves nothing. Use a smaller distance.'); return r;
  }
  function simplify(g,tolerance = 2.5) { const it = toPaper(g,false); for (const c of it.children) { if (c.segments.length > 3) c.simplify(tolerance); } return fromPaper(it) || g; }
  function smooth(g) { const it = toPaper(g,false); for (const c of it.children) c.smooth({type:'catmull-rom',factor:.5}); return fromPaper(it) || g; }
  const reverse = g => ({...g,...joined(ranges(g.points,g.breaks).map(([a,b]) => reversed(g.points.slice(a,b))))});
  /* cut every shape along a drawn line; list of geometries */
  function knife(g,a,b) {
    const S = paperScope(), d = [b.x-a.x,b.y-a.y], L = Math.hypot(...d); if (L < 2) return [g]; const u = [d[0]/L,d[1]/L], far = 1e5, p = (x,y) => [a.x+u[0]*x-u[1]*y,a.y+u[1]*x+u[0]*y,0,0]; void S;
    if (!g.closed) { const line = new (paperScope().Path)({segments:[[a.x,a.y],[b.x,b.y]]}), it = toPaper(g,false), out = []; for (const c of it.children) { let rest = c; const hits = c.getIntersections(line).map(h => h.offset).sort((m,n) => n-m); for (const o of hits) { const tail = rest.splitAt(o); if (tail && tail !== rest) out.push(tail); } out.push(rest); } return out.map(fromPaper).filter(Boolean); }
    const half = toPaper({points:[p(-far,0),p(far,0),p(far,far),p(-far,far)],closed:true}), body = toPaper(g).unite();
    const cross = body.getIntersections(new (paperScope().Path)({segments:[[a.x,a.y],[b.x,b.y]]})); if (cross.length < 2) return [g];
    return [body.intersect(half),body.subtract(half)].map(x => fromPaper(clean(x))).filter(Boolean).flatMap(islands);
  }
  /* join open paths end to end, nearest ends first */
  function join(list,close = false) {
    const runs = list.flatMap(g => ranges(g.points,g.breaks).map(([a,b]) => g.points.slice(a,b))).filter(r => r.length); if (!runs.length) return null; let cur = runs.shift(); const D = (p,q) => Math.hypot(p[0]-q[0],p[1]-q[1]);
    while (runs.length) {
      let best = null; runs.forEach((r,i) => { for (const [d,front,flip] of [[D(cur.at(-1),r[0]),false,false],[D(cur.at(-1),r.at(-1)),false,true],[D(cur[0],r.at(-1)),true,false],[D(cur[0],r[0]),true,true]]) if (!best || d < best.d) best = {d,i,front,flip}; });
      let r = runs.splice(best.i,1)[0]; if (best.flip) r = reversed(r); const [A,B] = best.front ? [r,cur] : [cur,r]; const p = A.at(-1), q = B[0];
      cur = best.d < .5 ? [...A.slice(0,-1),pt(p[0],p[1],...outOf(q),...inOf(p)),...B.slice(1)] : [...A,...B];
    }
    if (close && cur.length > 2 && D(cur[0],cur.at(-1)) < .5) { const e = cur.pop(); cur[0] = pt(cur[0][0],cur[0][1],...outOf(cur[0]),...inOf(e)); }
    return {points:cur,closed:!!close};
  }
  /* shapes between two shapes. t runs from 0 to 1 */
  function between(A,B,steps) {
    const N = 96, ring = g => { const r = ranges(g.points,g.breaks)[0], s = sample(g.points,g.closed,2,r); return Array.from({length:g.closed ? N : N+1},(_,i) => { const p = s.at(i/N*s.total); return [p.x,p.y]; }); };
    let a = ring(A), b = ring(B); const area = r => r.reduce((s,p,i) => { const q = r[(i+1)%r.length]; return s+p[0]*q[1]-q[0]*p[1]; },0), closed = A.closed && B.closed;
    if (closed) { if (area(a)*area(b) < 0) b.reverse(); const c = r => r.reduce((s,p) => [s[0]+p[0]/r.length,s[1]+p[1]/r.length],[0,0]), ca = c(a), cb = c(b); let best = 0, low = Infinity; for (let o = 0; o < b.length; o++) { let e = 0; for (let i = 0; i < a.length; i += 6) { const q = b[(i+o)%b.length]; e += (a[i][0]-ca[0]-q[0]+cb[0])**2+(a[i][1]-ca[1]-q[1]+cb[1])**2; } if (e < low) { low = e; best = o; } } b = [...b.slice(best),...b.slice(0,best)]; }
    return Array.from({length:steps},(_,k) => { const t = (k+1)/(steps+1), p = a.map((q,i) => [q[0]+(b[i][0]-q[0])*t,q[1]+(b[i][1]-q[1])*t]), n = p.length; return {t,geometry:{closed,points:p.map((q,i) => { const u = p[closed ? (i+n-1)%n : Math.max(0,i-1)], v = p[closed ? (i+1)%n : Math.min(n-1,i+1)], ang = Math.abs(Math.atan2((q[0]-u[0])*(v[1]-q[1])-(q[1]-u[1])*(v[0]-q[0]),(q[0]-u[0])*(v[0]-q[0])+(q[1]-u[1])*(v[1]-q[1]))); return ang > .5 ? [q[0],q[1],0,0] : [q[0],q[1],(v[0]-u[0])/6,(v[1]-u[1])/6]; })}}; });
  }
  const mixColour = (a,b,t) => HEX.test(a) && HEX.test(b) ? '#'+[1,3,5].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('') : a;

  /* where copies go: [{x,y,rotation,scale,flipX}] offsets for layer copies around (0,0 = the original's place) */
  function repeat(kind,o = {}) {
    const out = [];
    if (kind === 'grid') { const c = clamp(o.columns ?? 3,1,40), r = clamp(o.rows ?? 3,1,40), dx = o.stepX ?? 200, dy = o.stepY ?? 200; if (c*r > 400) fail('A repeat holds at most 400 copies.'); for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) out.push({x:i*dx+(o.brick && j%2 ? dx/2 : 0),y:j*dy,rotation:0,scale:1}); }
    else if (kind === 'radial') { const n = clamp(o.count ?? 8,2,200), R = o.radius ?? 200, arc = o.arc ?? 360; for (let i = 0; i < n; i++) { const a = arc*i/(Math.abs(arc) >= 360 ? n : n-1), t = rad(a-90); out.push({x:Math.cos(t)*R,y:Math.sin(t)*R,rotation:o.turn === false ? 0 : a,scale:1}); } }
    else if (kind === 'steps') { const n = clamp(o.count ?? 5,2,200); let x = 0,y = 0,k = 1; for (let i = 0; i < n; i++) { out.push({x,y,rotation:(o.rotate ?? 0)*i,scale:k}); x += o.stepX ?? 40; y += o.stepY ?? 0; k = clamp(k*(o.shrink ?? 100)/100,.01,20); } }
    else fail('repeat kind is grid, radial or steps.');
    return out;
  }
  /* even gaps (not even centres) between boxes along an axis; returns the shift for each box, in the order given */
  function spaceOut(boxes,axis,gap) {
    const [lo,hi] = axis === 'x' ? ['left','right'] : ['top','bottom'], order = boxes.map((_,i) => i).sort((a,b) => boxes[a][lo]-boxes[b][lo]), total = boxes.reduce((s,b) => s+b[hi]-b[lo],0), span = boxes[order.at(-1)][hi]-boxes[order[0]][lo], g = gap ?? (span-total)/(boxes.length-1), out = []; let at = boxes[order[0]][lo];
    for (const i of order) { out[i] = at-boxes[i][lo]; at += boxes[i][hi]-boxes[i][lo]+g; } return out;
  }
  return {SHAPES,isLive,DEFAULTS,shapeProps,roundCorners,outline,geometry,bounds,sample,ranges,reversed,CAPS,JOINS,ALIGNS,ENDS,PROFILES,normalizeLine,widthOutline,lineEnds,PATTERNS,normalizePaint,TEXT_CASE,FLOWS,normalizeFlow,flowCurve,
    matrix,plain,mapPoint,placed,toLayer,ready,toPaper,fromPaper,OPS,combine,islands,expandStroke,offset,simplify,smooth,reverse,knife,join,between,mixColour,repeat,spaceOut,fail};
})();
