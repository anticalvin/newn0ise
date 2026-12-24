// Version 1 uses Studio's anchor format: [x, y, outgoing tangent x, outgoing tangent y].
// Coordinates are centered. Incoming tangents are the inverse of outgoing tangents.
import {markSpecs,markGenerators} from './vector-marks.js';
export const VECTOR_FORMAT = 'n0ise-vector-generator';
export const VECTOR_SIZE = 440;
export const MAX_DEFINITION_LENGTH = 16384;
const numeric = (label, min, max, step, initial) => ({label,min,max,step,initial});
const choice = (label, options, initial) => ({label,options,initial});
const count = initial => numeric('Count', 2, 80, 1, initial);
const angle = (label, initial = 0) => numeric(label, -180, 180, 1, initial);
const spacing = choice('Spacing curve', ['linear','quadratic','exponential'], 'linear');
const radii = {diameter:numeric('Outer diameter', 60, 350, 1, 312),
  inner:numeric('Inner radius ratio', 0.02, .85, .01, .09), spacing,
  density:numeric('Density bias', .45, 2.6, .01, 1)};
const ring = {gap:numeric('Ring gap °', 0, 310, 1, 0), phase:angle('Phase °')};

export const GENERATORS = {
  concentric:{name:'Concentric Geometry', parameters:{
    count:count(16), ...radii, offset:numeric('Displacement X',-100,100,.5,32),
    offsetY:numeric('Displacement Y',-100,100,.5,0),
    eccentricity:numeric('Eccentricity',.2,1.8,.01,1), ...ring,
    twist:angle('Gap progression °',12)}},
  interference:{name:'Interference', parameters:{
    count:count(19), ...radii, systems:numeric('Centers',2,4,1,2),
    separation:numeric('Center separation',0,180,1,64), ...ring,
    drift:numeric('Phase drift',-.45,.45,.01,.16),
    mask:choice('Mask',['none','overlap'],'none')}},
  radial:{name:'Radial Systems', parameters:{
    count:numeric('Segments per repeat',2,24,1,11), sectors:numeric('Symmetry repeats',1,12,1,4),
    inner:numeric('Inner radius',0,130,1,21), length:numeric('Segment length',8,150,1,139),
    phase:angle('Angular offset °'), bend:angle('Sweep °',24),
    alternate:numeric('Alternate length',.1,1,.01,.69),
    density:numeric('Angular density',.35,3,.01,1),
    radialDensity:numeric('Radial density',0,.8,.01,.15)}},
  architecture:{name:'Architectural Geometry', parameters:{
    count:numeric('Nested outlines',2,32,1,13), diameter:numeric('Outer diameter',60,360,1,310),
    sides:numeric('Polygon sides',3,12,1,4), corner:numeric('Corner roundness',0,.48,.01,.15),
    scaleCurve:numeric('Scale progression',.3,3,.01,1),
    twist:angle('Rotational progression °',24), columns:numeric('Grid columns',1,4,1,1),
    rows:numeric('Grid rows',1,4,1,1)}},
  field:{name:'Curvature Fields', parameters:{
    count:count(32), spacing:numeric('Line spacing',.25,1.25,.01,1),
    attractX:numeric('Attractor X',-140,140,1,50), attractY:numeric('Attractor Y',-140,140,1,-32),
    curvature:numeric('Curvature',-160,160,1,105), spread:numeric('Attractor reach',12,180,1,95),
    distortion:numeric('Field distortion',0,90,1,32), phase:angle('Phase °')}},
  transform:{name:'Transform Sequences', parameters:{
    count:count(22), diameter:numeric('Starting diameter',16,320,1,281),
    sides:numeric('Polygon sides',3,12,1,4), scale:numeric('Scale per step',.65,1.02,.001,.938),
    twist:angle('Rotation per step °',11), x:numeric('Translation X per step',-28,28,.5,9),
    y:numeric('Translation Y per step',-28,28,.5,1),
    copies:numeric('Symmetry repeats',1,10,1,2)}},
  spiro:{name:'Spirograph', parameters:{
    ring:numeric('Ring teeth',24,150,1,96), wheel:numeric('Wheel teeth',6,140,1,42),
    pen:numeric('Pen offset',.05,1.4,.01,.78), size:numeric('Size',60,360,1,300),
    count:numeric('Nested curves',1,6,1,1), shrink:numeric('Nest scale',.4,.98,.01,.78),
    phase:angle('Phase °')}},
  lissajous:{name:'Lissajous Figures', parameters:{
    a:numeric('Frequency X',1,13,1,3), b:numeric('Frequency Y',1,13,1,4),
    phase:angle('Phase °',90), count:numeric('Layers',1,40,1,12),
    drift:numeric('Phase drift per layer °',0,30,.5,4), size:numeric('Size',60,360,1,300),
    decay:numeric('Layer scale',.6,1,.005,.97)}},
  phyllotaxis:{name:'Phyllotaxis', parameters:{
    count:numeric('Seeds',20,700,1,320), angle:numeric('Divergence °',130,145,.01,137.51),
    spread:numeric('Spread',2,14,.1,8.2), dot:numeric('Seed size',.5,14,.1,3.6),
    growth:numeric('Size growth',0,2,.01,.7), shape:choice('Seed shape',['circle','petal','line'],'circle')}},
  flow:{name:'Flow Field', parameters:{
    count:numeric('Lines',8,240,1,110), steps:numeric('Length',8,48,1,30),
    scale:numeric('Noise scale',.002,.03,.0005,.009), turbulence:numeric('Turbulence',0,3,.01,1.2),
    curl:angle('Field rotation °',0), step:numeric('Step size',2,12,.1,6),
    start:choice('Start points',['grid','random','ring'],'random')}},
  ridges:{name:'Ridge Lines', parameters:{
    count:numeric('Rows',6,90,1,46), amplitude:numeric('Peak height',0,160,1,72),
    scale:numeric('Noise scale',.005,.08,.001,.024), width:numeric('Peak width',20,220,1,95),
    detail:numeric('Roughness',0,1,.01,.45), occlude:choice('Hide lines behind',['on','off'],'on')}},
  truchet:{name:'Truchet Tiles', parameters:{
    count:numeric('Tiles per side',3,20,1,10), style:choice('Tile',['arcs','diagonals','mixed'],'arcs'),
    bias:numeric('Orientation bias',0,1,.01,.5), size:numeric('Size',80,380,1,340)}},
  rose:{name:'Rose Curves', parameters:{
    n:numeric('Petal numerator',1,13,1,5), d:numeric('Petal denominator',1,13,1,3),
    count:numeric('Layers',1,30,1,8), size:numeric('Size',60,360,1,300),
    decay:numeric('Layer scale',.5,1,.005,.9), twist:angle('Twist per layer °',6)}},
  moire:{name:'Line Moiré', parameters:{
    count:numeric('Lines per set',10,140,1,64), angle:numeric('Set rotation °',0,90,.1,4.5),
    sets:numeric('Sets',2,3,1,2), size:numeric('Size',80,380,1,330),
    bend:numeric('Bend',-60,60,1,0), mask:choice('Frame',['circle','square'],'circle')}},
  contour:{name:'Contour Lens', parameters:{
    count:numeric('Contour lines',6,72,1,48), size:numeric('Lens diameter',80,360,1,342),
    open:numeric('Center opening',.08,.7,.01,.26), aspect:numeric('Height ratio',.35,1.2,.01,.76),
    warp:numeric('Relief',0,1,.01,.55), lobe:numeric('Ridges',2,9,1,5),
    drift:angle('Twist through layers °',42), spread:numeric('Contour spacing',.55,2.3,.01,1.18),
    fold:numeric('Inclination',-.75,.75,.01,.22)}},
  logo:{name:'Logo Marks', parameters:{
    motif:choice('Motif',['orbit','petals','stack','monogram','knot','burst','frames','chevron','wave','dots','hex','link'],'orbit'),
    count:numeric('Elements',1,24,1,5), size:numeric('Size',80,380,1,300),
    gap:numeric('Gap',0,1,.01,.3), twist:angle('Twist °',0), variant:numeric('Variant',0,9,1,0)}},
  ...markSpecs({numeric,choice,angle})
};

// A named second ink is discrete by design: exports can isolate either plate without rasterizing.
export const INK_CONTROLS = Object.freeze({
  inkColor:'#e87e5b',
  inkEvery:Object.freeze(numeric('Accent interval',2,16,1,5)),
  inkWeight:Object.freeze(numeric('Accent weight',.25,3,.05,1.25))
});
const hexInk = (raw,label) => {
  if (typeof raw !== 'string' || !/^#[0-9a-f]{6}$/i.test(raw)) throw Error(label+' must be a six-digit hex color.');
  return raw.toLowerCase();
};
export const STYLE_CONTROLS = {
  stroke:numeric('Stroke width',.2,12,.1,1.65),
  progress:numeric('Stroke progression',-.95,3,.01,.16),
  rotation:angle('Rotation °'),
  dash:numeric('Dash length',0,40,.5,0),
  opacity:numeric('Stroke opacity',.05,1,.01,1)
};

for (const generator of Object.values(GENERATORS)) {
  for (const spec of Object.values(generator.parameters)) {
    if (spec.options) Object.freeze(spec.options);
    Object.freeze(spec);
  }
  Object.freeze(generator.parameters);
  Object.freeze(generator);
}
Object.freeze(GENERATORS);
Object.values(STYLE_CONTROLS).forEach(Object.freeze);
Object.freeze(STYLE_CONTROLS);

const defaults = specs => Object.fromEntries(Object.entries(specs).map(([key, spec]) => [key,spec.initial]));
export function vectorId() {
  return globalThis.crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
}
export function createDefinition(generator = 'concentric', id = vectorId()) {
  if (!Object.hasOwn(GENERATORS,generator)) throw Error('Unknown vector generator.');
  return validateDefinition({format:VECTOR_FORMAT, version:1, id, generator, seed:42,
    parameters:defaults(GENERATORS[generator].parameters),
    style:{color:'#e9e4d8', ...defaults(STYLE_CONTROLS)}, locks:[]});
}

function record(value, keys, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error(`${label} must be an object.`);
  for (const key of Object.keys(value)) if (!keys.includes(key)) throw Error(`Unknown ${label} field "${key}".`);
}
function checkedValues(value, specs, label) {
  record(value,Object.keys(specs),label);
  return Object.fromEntries(Object.entries(specs).map(([key,spec]) => {
    const raw = value[key];
    if (spec.options ? !spec.options.includes(raw) :
      !Number.isFinite(raw) || raw < spec.min || raw > spec.max || (spec.step === 1 && !Number.isInteger(raw))) {
      throw Error(`${spec.label} must be ${spec.options?.join(', ') ?? `between ${spec.min} and ${spec.max}${spec.step === 1 ? ' (whole number)' : ''}`}.`);
    }
    return [key,raw];
  }));
}

export function validateDefinition(raw) {
  record(raw,['format','version','id','generator','seed','parameters','style','locks'],'definition');
  if (raw.format !== VECTOR_FORMAT || raw.version !== 1) throw Error('Unsupported vector definition format or version.');
  if (typeof raw.id !== 'string' || !/^[a-z0-9-]{1,80}$/i.test(raw.id)) throw Error('Invalid generator ID.');
  if (typeof raw.generator !== 'string' || !Object.hasOwn(GENERATORS,raw.generator)) throw Error('Unknown vector generator.');
  if (!Number.isInteger(raw.seed) || raw.seed < 0 || raw.seed > 0xffffffff) throw Error('Seed must be a whole number from 0 to 4294967295.');
  const specs = GENERATORS[raw.generator].parameters;
  /* settings added in later releases take their defaults when an older definition does not have them */
  const parameters = checkedValues({...defaults(specs),...raw.parameters},specs,'parameter');
  record(raw.style,['color','twoInk',...Object.keys(INK_CONTROLS),...Object.keys(STYLE_CONTROLS)],'style');
  const {color,twoInk = false,inkColor = INK_CONTROLS.inkColor,
    inkEvery = INK_CONTROLS.inkEvery.initial,inkWeight = INK_CONTROLS.inkWeight.initial,...style} = {...defaults(STYLE_CONTROLS),...raw.style};
  if (typeof twoInk !== 'boolean') throw Error('Two inks must be enabled or disabled.');
  const ink = checkedValues({inkEvery,inkWeight},{inkEvery:INK_CONTROLS.inkEvery,inkWeight:INK_CONTROLS.inkWeight},'Ink');
  const allowedLocks = [...Object.keys(specs),...Object.keys(STYLE_CONTROLS).map(key => 'style.'+key)];
  const locks = raw.locks ?? [];
  if (!Array.isArray(locks) || locks.length > allowedLocks.length || !locks.every(key => allowedLocks.includes(key))) {
    throw Error('Invalid parameter locks.');
  }
  return {format:VECTOR_FORMAT,version:1,id:raw.id,generator:raw.generator,seed:raw.seed,parameters,
    style:{color:hexInk(color,'Stroke color'),...checkedValues(style,STYLE_CONTROLS,'style'),twoInk,inkColor:hexInk(inkColor,'Accent ink'),...ink},
    locks:allowedLocks.filter(key => locks.includes(key))};
}

export function parseDefinition(source) {
  if (typeof source !== 'string' || source.length > MAX_DEFINITION_LENGTH) throw Error('Vector definition exceeds 16 KB.');
  return validateDefinition(JSON.parse(source));
}

const point = (r,a) => [Math.cos(a)*r,Math.sin(a)*r];
const mix = (a,b,t) => a+(b-a)*t;
const degrees = a => a*Math.PI/180;
const full = 2*Math.PI;
const push = (paths,points,closed,t) => paths.push({points,closed,t});
function place(points, x, y, a, s = 1) {
  const c = Math.cos(a)*s, q = Math.sin(a)*s;
  return points.map(([px,py,dx,dy,ix,iy]) => [x+px*c-py*q,y+px*q+py*c,dx*c-dy*q,dx*q+dy*c,...(ix === undefined ? [] : [ix*c-iy*q,ix*q+iy*c])]);
}

function arc(cx,cy,rx,ry,from,sweep,closed = false) {
  const segments = Math.max(1,Math.ceil(sweep/(Math.PI/2))), step = sweep/segments;
  const handle = 4/3*Math.tan(step/4);
  return Array.from({length:segments+Number(!closed)},(_,i) => {
    const a = from+i*step, c = Math.cos(a), s = Math.sin(a);
    return [cx+rx*c,cy+ry*s,-rx*s*handle,ry*c*handle];
  });
}

function radius(p,t) {
  const u = t**p.density;
  const curve = p.spacing === 'quadratic' ? u*u : p.spacing === 'exponential' ? Math.expm1(3*u)/Math.expm1(3) : u;
  return p.diameter/2*mix(p.inner,1,curve);
}

function rings(paths,p) {
  const sweep = full-degrees(p.gap);
  for (let i = 0; i < p.count; i++) {
    const t = i/(p.count-1), r = radius(p,t);
    push(paths,arc(p.offset*(1-t),p.offsetY*(1-t),r,r*p.eccentricity,
      degrees(p.phase+i*p.twist),sweep,!p.gap),!p.gap,t);
  }
}

function fields(paths,p) {
  // Clip the ring's angular intervals analytically against a circular overlap mask.
  const maskRadius = p.diameter*.39;
  for (let system = 0; system < p.systems; system++) {
    const a = full*system/p.systems, d = p.separation/2;
    const [cx,cy] = point(d,a);
    for (let i = 0; i < p.count; i++) {
      const t = i/(p.count-1);
      const r = radius(p,Math.min(1,Math.max(0,t+p.drift*(system/(p.systems-1)-.5)*Math.sin(Math.PI*t))));
      const start = degrees(p.phase)+a, end = start+full-degrees(p.gap);
      if (p.mask === 'none' || r+d <= maskRadius) {
        push(paths,arc(cx,cy,r,r,start,end-start,!p.gap),!p.gap,t);
      } else if (d && Math.abs(r-d) < maskRadius) {
        const half = Math.acos((r*r+d*d-maskRadius*maskRadius)/(2*r*d));
        for (const middle of [a-Math.PI,a+Math.PI,a+3*Math.PI]) {
          const lo = Math.max(start,middle-half), hi = Math.min(end,middle+half);
          if (hi > lo) push(paths,arc(cx,cy,r,r,lo,hi-lo),false,t);
        }
      }
    }
  }
}

function radial(paths,p) {
  const per = p.count;
  for (let i = 0; i < p.sectors*per; i++) {
    const index = i%per, t = index/per;
    const a = degrees(p.phase)+full*(Math.floor(i/per)+t**p.density)/p.sectors;
    const extent = Math.min(203,p.inner+p.length*(index%2 ? p.alternate : 1));
    const start = mix(p.inner,extent,p.radialDensity*t), b = a+degrees(p.bend);
    const [x,y] = point(start,a), [X,Y] = point(extent,b), h = (extent-start)*.34;
    push(paths,[[x,y,...point(h,a)],[X,Y,...point(h,b)]],false,t);
  }
}

function polygon(sides, corner = 0) {
  const handle = Math.min(corner*2/3,(1-2*corner)*.4);
  const vertices = Array.from({length:sides},(_,i) => point(1,full*i/sides-Math.PI/2+(sides === 4 ? Math.PI/4 : 0)));
  return vertices.flatMap(([x,y],i) => {
    if (!corner) return [[x,y,0,0]];
    const [px,py] = vertices[(i+sides-1)%sides], [nx,ny] = vertices[(i+1)%sides];
    const ax = (px-x)*corner, ay = (py-y)*corner, bx = (nx-x)*corner, by = (ny-y)*corner;
    return [[x+ax,y+ay,(x-px)*handle,(y-py)*handle],[x+bx,y+by,(nx-x)*handle,(ny-y)*handle]];
  });
}

function architecture(paths,p) {
  const outline = polygon(p.sides,p.corner), cell = p.diameter/Math.max(p.rows,p.columns);
  for (let y = 0; y < p.rows; y++) for (let x = 0; x < p.columns; x++) {
    for (let i = 0; i < p.count; i++) {
      const t = i/(p.count-1);
      push(paths,place(outline,(x-(p.columns-1)/2)*cell,(y-(p.rows-1)/2)*cell,
        degrees(p.twist)*t,cell*.47*mix(.09,1,t**p.scaleCurve)),true,t);
    }
  }
}

function curvature(paths,p) {
  for (let i = 0; i < p.count; i++) {
    const t = i/(p.count-1), x = mix(-142,142,t)*p.spacing;
    const attraction = p.curvature*Math.exp(-((x-p.attractX)**2)/(2*p.spread**2));
    const wave = p.distortion*Math.sin(full*t*1.5+degrees(p.phase));
    push(paths,[[x,-160,0,56],[x+attraction+wave,p.attractY,wave*.62,45],[x,160,0,56]],false,t);
  }
}

function sequence(paths,p) {
  const outline = polygon(p.sides);
  for (let copy = 0; copy < p.copies; copy++) {
    let x = 0, y = 0, r = p.diameter/2;
    const base = full*copy/p.copies;
    for (let i = 0; i < p.count; i++) {
      const a = base+degrees(p.twist)*i;
      push(paths,place(outline,x,y,a,r),true,i/(p.count-1));
      x = Math.max(-160,Math.min(160,x+Math.cos(a)*p.x-Math.sin(a)*p.y));
      y = Math.max(-160,Math.min(160,y+Math.sin(a)*p.x+Math.cos(a)*p.y));
      r = Math.min(185,r*p.scale);
    }
  }
}

/* smooth curve through samples: Catmull-Rom tangents in Studio's anchor format */
function smooth(samples, closed) {
  const n = samples.length;
  return samples.map(([x,y],i) => {
    const a = samples[closed ? (i-1+n)%n : Math.max(0,i-1)], b = samples[closed ? (i+1)%n : Math.min(n-1,i+1)];
    return [x,y,(b[0]-a[0])/6,(b[1]-a[1])/6];
  });
}
const gcd = (a,b) => b ? gcd(b,a%b) : a;
function noise2(seed) {
  const r = random(seed), perm = new Uint8Array(512), grad = [];
  for (let i = 0; i < 256; i++) { perm[i] = i; const a = r()*full; grad.push([Math.cos(a),Math.sin(a)]); }
  for (let i = 255; i > 0; i--) { const j = Math.floor(r()*(i+1)); [perm[i],perm[j]] = [perm[j],perm[i]]; }
  for (let i = 0; i < 256; i++) perm[i+256] = perm[i];
  const fade = t => t*t*t*(t*(t*6-15)+10);
  return (x,y) => {
    const X = Math.floor(x), Y = Math.floor(y), fx = x-X, fy = y-Y, u = fade(fx), v = fade(fy);
    const g = (i,j) => { const h = grad[perm[(perm[(X+i)&255]+Y+j)&255]]; return h[0]*(fx-i)+h[1]*(fy-j); };
    return mix(mix(g(0,0),g(1,0),u),mix(g(0,1),g(1,1),u),v);
  };
}

function spirograph(paths,p) {
  const R = p.ring, r = Math.min(p.wheel,p.ring-1), turns = r/gcd(R,r);
  for (let c = 0; c < p.count; c++) {
    const k = p.shrink**c, scale = p.size/2*k/(R-r+p.pen*r), samples = [];
    const n = Math.min(1500,Math.max(120,Math.round(turns*90)));
    for (let i = 0; i < n; i++) {
      const t = i/n*full*turns+degrees(p.phase);
      samples.push([((R-r)*Math.cos(t)+p.pen*r*Math.cos((R-r)/r*t))*scale,((R-r)*Math.sin(t)-p.pen*r*Math.sin((R-r)/r*t))*scale]);
    }
    push(paths,smooth(samples,true),true,p.count > 1 ? c/(p.count-1) : 0);
  }
}

function lissajous(paths,p) {
  for (let c = 0; c < p.count; c++) {
    const k = p.decay**c, A = p.size/2*k, ph = degrees(p.phase+c*p.drift), samples = [];
    const n = Math.min(300,48*Math.max(p.a,p.b));
    for (let i = 0; i < n; i++) { const t = i/n*full; samples.push([A*Math.sin(p.a*t+ph),A*Math.sin(p.b*t)]); }
    push(paths,smooth(samples,true),true,p.count > 1 ? c/(p.count-1) : 0);
  }
}

function phyllotaxis(paths,p) {
  const a = degrees(p.angle);
  for (let i = 1; i <= p.count; i++) {
    const r = p.spread*Math.sqrt(i), th = i*a;
    if (r > 205) break;
    const t = i/p.count, size = p.dot*(1+p.growth*t), [x,y] = point(r,th);
    if (p.shape === 'circle') push(paths,arc(x,y,size,size,0,full,true),true,t);
    else if (p.shape === 'line') { const [dx,dy] = point(size,th); push(paths,[[x-dx,y-dy,0,0],[x+dx,y+dy,0,0]],false,t); }
    else { const [dx,dy] = point(size*1.6,th), [nx,ny] = point(size*.9,th+Math.PI/2); push(paths,[[x-dx,y-dy,nx,ny],[x+dx,y+dy,-nx,-ny]],true,t); }
  }
}

function flowField(paths,p,seed) {
  const n = noise2(seed), r = random(seed^0x9e3779b9), rot = degrees(p.curl), side = Math.ceil(Math.sqrt(p.count));
  for (let i = 0; i < p.count; i++) {
    let x, y;
    if (p.start === 'grid') { x = mix(-170,170,((i%side)+.5)/side); y = mix(-170,170,(Math.floor(i/side)+.5)/side); }
    else if (p.start === 'ring') { const a = full*i/p.count; x = Math.cos(a)*150; y = Math.sin(a)*150; }
    else { x = mix(-180,180,r()); y = mix(-180,180,r()); }
    const samples = [[x,y]];
    for (let k = 0; k < p.steps; k++) {
      const a = n(x*p.scale,y*p.scale)*full*p.turbulence+rot;
      x += Math.cos(a)*p.step; y += Math.sin(a)*p.step;
      if (Math.abs(x) > 205 || Math.abs(y) > 205) break;
      samples.push([x,y]);
    }
    if (samples.length > 2) push(paths,smooth(samples,false),false,i/(p.count-1));
  }
}

function ridges(paths,p,seed) {
  const n = noise2(seed), cols = 64, horizon = new Array(cols+1).fill(Infinity);
  for (let row = p.count-1; row >= 0; row--) {   /* front to back, so nearer rows hide what is behind them */
    const t = row/(p.count-1), y0 = mix(-150,175,t), run = [];
    const flush = () => { if (run.length > 1) push(paths,smooth(run.splice(0),false),false,t); else run.length = 0; };
    for (let c = 0; c <= cols; c++) {
      const x = mix(-180,180,c/cols), env = Math.exp(-(x*x)/(2*p.width*p.width));
      const h = (n(x*p.scale,row*.35)+.5+p.detail*n(x*p.scale*4,row*.9+7)*.5)*p.amplitude*env;
      const y = y0-Math.max(0,h);
      if (p.occlude === 'on' && y > horizon[c]+.5) { flush(); continue; }
      horizon[c] = Math.min(horizon[c],y);
      run.push([x,y]);
    }
    flush();
  }
}

function truchet(paths,p,seed) {
  const r = random(seed), cell = p.size/p.count, half = cell/2, o = -p.size/2;
  for (let j = 0; j < p.count; j++) for (let i = 0; i < p.count; i++) {
    const x = o+i*cell, y = o+j*cell, flip = r() < p.bias, t = (i+j)/(2*p.count-2);
    const style = p.style === 'mixed' ? (r() < .5 ? 'arcs' : 'diagonals') : p.style;
    if (style === 'diagonals') {
      push(paths,flip ? [[x,y,0,0],[x+cell,y+cell,0,0]] : [[x+cell,y,0,0],[x,y+cell,0,0]],false,t);
    } else if (flip) {
      push(paths,arc(x,y,half,half,0,Math.PI/2),false,t); push(paths,arc(x+cell,y+cell,half,half,Math.PI,Math.PI/2),false,t);
    } else {
      push(paths,arc(x+cell,y,half,half,Math.PI/2,Math.PI/2),false,t); push(paths,arc(x,y+cell,half,half,-Math.PI/2,Math.PI/2),false,t);
    }
  }
}

function rose(paths,p) {
  const g = gcd(p.n,p.d), n = p.n/g, d = p.d/g, k = n/d, period = (n*d)%2 ? Math.PI*d : full*d;
  for (let c = 0; c < p.count; c++) {
    const A = p.size/2*p.decay**c, tw = degrees(p.twist*c), samples = [], m = Math.min(400,Math.round(period*36));
    for (let i = 0; i < m; i++) { const t = i/m*period, rr = A*Math.cos(k*t); samples.push([rr*Math.cos(t+tw),rr*Math.sin(t+tw)]); }
    push(paths,smooth(samples,true),true,p.count > 1 ? c/(p.count-1) : 0);
  }
}

function moire(paths,p) {
  const R = p.size/2;
  for (let s = 0; s < p.sets; s++) {
    const a = degrees(p.angle*s), c = Math.cos(a), q = Math.sin(a);
    for (let i = 0; i < p.count; i++) {
      const t = i/(p.count-1), off = mix(-R,R,t);
      let h = p.mask === 'circle' ? Math.sqrt(Math.max(0,R*R-off*off)) : R;
      if (h < 1) continue;
      const bend = p.bend*Math.sin(Math.PI*t)*(s%2 ? -1 : 1);
      const ends = [[off,-h],[off+bend,0],[off,h]].map(([x,y]) => [x*c-y*q,x*q+y*c]);
      const [x0,y0] = ends[0], [x1,y1] = ends[1], [x2,y2] = ends[2];
      push(paths,bend ? [[x0,y0,(x1-x0)*.5,(y1-y0)*.5],[x1,y1,(x2-x0)*.25,(y2-y0)*.25],[x2,y2,(x2-x1)*.5,(y2-y1)*.5]] : [[x0,y0,0,0],[x2,y2,0,0]],false,t);
    }
  }
}

/* logo marks: twelve compact motifs that read at favicon size; the seed reshuffles the monogram strokes and dot masks */
function logo(paths,p,seed) {
  const R = p.size/2, n = Math.round(p.count), v = Math.round(p.variant), tw = degrees(p.twist), rnd = random(seed*31+v*7+n);
  const circle = (x,y,r) => arc(x,y,r,r,0,full,true);
  const line = (x0,y0,x1,y1) => [[x0,y0,0,0],[x1,y1,0,0]];
  const rot = (pts,a) => place(pts,0,0,a);
  switch (p.motif) {
    case 'orbit': for (let i = 0; i < n; i++) { const r = R*(1-i/(n+1)*.9), g = full*p.gap*(.3+.7*((i+v)%3)/2); push(paths,arc(0,0,r,r*(v%2 ? .55+.45*(i/n) : 1),tw*i+i*.7,full-g),false,i/Math.max(1,n-1)); } break;
    case 'petals': { const k = Math.max(2,n); for (let i = 0; i < k; i++) { const a = full*i/k+tw, w = R*(.18+.3*(1-p.gap)), off = R*(.3+.05*v); push(paths,rot(arc(off,0,R*.55,w,0,full,true),a),true,i/k); } if (v%3 === 0) push(paths,circle(0,0,R*.16),true,0); break; }
    case 'stack': for (let i = 0; i < n; i++) { const y = mix(-R*.8,R*.8,n > 1 ? i/(n-1) : .5), w = R*(v%3 === 0 ? 1-Math.abs(i/(Math.max(1,n-1))-.5)*1.4 : v%3 === 1 ? .3+.7*i/Math.max(1,n-1) : .5+.5*Math.cos(i*1.7)), x = v%2 ? -R+w : 0; push(paths,rot(line(x-w,y,x+w,y),tw),false,i/Math.max(1,n-1)); } break;
    case 'monogram': { const g = [[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1],[1,1]]; let c = Math.floor(rnd()*9); for (let i = 0; i < Math.max(2,n); i++) { const pts = [[g[c][0]*R*.8,g[c][1]*R*.8]]; for (let k = 0; k < 2+v%3; k++) { c = Math.floor(rnd()*9); pts.push([g[c][0]*R*.8,g[c][1]*R*.8]); } const curve = rnd() < p.gap; push(paths,rot(curve ? smooth(pts,false) : pts.map(([x,y]) => [x,y,0,0]),tw),false,i/Math.max(1,n-1)); } break; }
    case 'knot': { const lobes = Math.max(2,n), depth = .15+.6*p.gap, m = 240, pts = []; for (let i = 0; i < m; i++) { const t = full*i/m, r = R*(1-depth+depth*Math.cos(lobes*t)); pts.push([r*Math.cos(t*(1+v%3)+tw),r*Math.sin(t*(1+v%3)+tw)]); } push(paths,smooth(pts,true),true,0); if (v > 4) push(paths,circle(0,0,R*(1-depth)*.5),true,1); break; }
    case 'burst': { const k = Math.max(3,n*2); for (let i = 0; i < k; i++) { const a = full*i/k+tw, long = i%2 === 0 || v%2, r0 = R*p.gap*.8, r1 = R*(long ? 1 : .7); const [x0,y0] = point(r0,a), [x1,y1] = point(r1,a); push(paths,line(x0,y0,x1,y1),false,i/k); } if (v%3 === 2) push(paths,circle(0,0,R*p.gap*.6),true,0); break; }
    case 'frames': { const sides = 3+v%6; for (let i = 0; i < n; i++) { const s = R*(1-i/(n+.5)*(1-p.gap*.6)); push(paths,place(polygon(sides,v > 5 ? .2 : 0),0,0,tw*i*.5+degrees(i*(v%2 ? 180/sides : 0)),s),true,i/Math.max(1,n-1)); } break; }
    case 'chevron': for (let i = 0; i < n; i++) { const y = mix(-R*.7,R*.7,n > 1 ? i/(n-1) : .5)-R*.2, w = R*(.9-.4*p.gap*i/Math.max(1,n)), h = R*(.25+.05*v); push(paths,rot([[-w,y+h,0,0],[0,y,0,0],[w,y+h,0,0]],tw+(v%2 ? Math.PI : 0)),false,i/Math.max(1,n-1)); } break;
    case 'wave': for (let i = 0; i < n; i++) { const y0 = mix(-R*.8,R*.8,n > 1 ? i/(n-1) : .5), h = Math.sqrt(Math.max(0,R*R-y0*y0)), pts = []; if (h < 4) continue; for (let k = 0; k <= 24; k++) { const x = mix(-h,h,k/24); pts.push([x,y0+Math.sin(x/R*Math.PI*(1+v*.5)+i*p.gap*2)*R*.12]); } push(paths,rot(smooth(pts,false),tw),false,i/Math.max(1,n-1)); } break;
    case 'dots': { const k = Math.max(2,n), step = 2*R/k; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const x = -R+step*(i+.5)+(v%2 && j%2 ? step/2 : 0), y = -R+step*(j+.5), d = Math.hypot(x,y)/R; if (d > 1) continue; const r = step*.45*(v%3 === 0 ? 1-d*(1-p.gap) : v%3 === 1 ? .3+.7*d : .35+.6*p.gap); if (r > .5) push(paths,place(circle(x,y,r),0,0,tw),true,d); } break; }
    case 'hex': { const k = Math.max(1,Math.min(6,n)), s = R/(k*1.8+.2), hex = polygon(6,0); for (let q = -k; q <= k; q++) for (let r = -k; r <= k; r++) { if (Math.abs(q+r) > k) continue; const x = s*1.732*(q+r/2), y = s*1.5*r; if (v%2 && (q+r+k)%2) continue; push(paths,place(place(hex,x,y,degrees(30),s*(1-p.gap*.5)),0,0,tw),true,Math.hypot(x,y)/R); } break; }
    case 'link': { const k = Math.max(2,n), rr = R*(.25+.35*p.gap), ring = R-rr; for (let i = 0; i < k; i++) { const a = full*i/k+tw, [x,y] = point(ring*(v%2 ? .7 : 1),a); push(paths,circle(x,y,rr*(v > 5 ? .6+.4*(i%2) : 1)),true,i/k); } break; }
  }
}

// Nested continuous linework. All contours share the seeded ridges but the
// twist and offset vary across layers, making ridges read like engraved relief.
function contour(paths,p,seed) {
  const r = random(seed), seedPhase = r()*full, echo = r()*full;
  const n = 84, R = p.size/2;
  for (let i = 0; i < p.count; i++) {
    const t = i/(p.count-1), radius = R*mix(p.open,1,t**p.spread), twist = degrees(p.drift)*t;
    const samples = [];
    for (let j = 0; j < n; j++) {
      const a = full*j/n, c = Math.cos(a), s = Math.sin(a);
      const relief = 1+p.warp*(.18*Math.cos(p.lobe*a+seedPhase+twist)
        + .08*Math.sin((p.lobe+2)*a+echo-twist*2)
        + .12*Math.sin(2*a-twist)+.075*Math.cos(3*a+echo+twist));
      const x = radius*c*relief, y = radius*s*relief*p.aspect;
      samples.push([x+p.fold*y+(1-t)*R*.12, y+p.warp*x*.18*Math.sin(a*2+twist)]);
    }
    push(paths,smooth(samples,true),true,t);
  }
}

const generate = {logo,contour,concentric:rings,interference:fields,radial,architecture,field:curvature,transform:sequence,
  spiro:spirograph,lissajous,phyllotaxis,flow:flowField,ridges,truchet,rose,moire,
  ...markGenerators({arc,place,polygon,smooth,random,full,degrees,mix,push})};
const rounded = n => Number(n.toFixed(4));
const isAccent = (style,index) => style.twoInk && (index+1)%style.inkEvery === 0;
export function generateGeometry(definition) {
  const {generator,parameters,style,seed} = validateDefinition(definition);
  const paths = [];
  generate[generator](paths,parameters,seed);
  const rotation = degrees(style.rotation);
  return paths.map(({points,closed,t},i) => {
    const accent = isAccent(style,i);
    return {
      points:place(points,0,0,rotation).map(point => point.map(rounded)),
      closed, stroke:accent ? style.inkColor : style.color,
      strokeWidth:rounded(Math.max(.05,style.stroke*(1+style.progress*t)*(accent ? style.inkWeight : 1))),
      ...(style.dash > 0 ? {dash:rounded(style.dash)} : {}), ...(style.opacity < 1 ? {strokeOpacity:rounded(style.opacity)} : {})
    };
  });
}

export function pathData({points,closed,breaks}) {
  if (!points.length) return 'M 0 0';
  /* breaks lists the index where each further closed outline starts (compound paths such as letters with holes) */
  const starts = [0,...(Array.isArray(breaks) ? breaks.filter(b => Number.isInteger(b) && b > 0 && b < points.length) : [])], ends = [...starts.slice(1),points.length];
  let d = '';
  starts.forEach((a,k) => {
    const part = points.slice(a,ends[k]), close = closed || starts.length > 1;
    if (!part.length) return;
    const [x,y] = part[0];
    if (part.length === 1) { d += (d ? ' ' : '')+`M ${x} ${y} l 0.01 0`; return; }
    d += (d ? ' ' : '')+`M ${x} ${y}`;
    for (let i = 1; i < part.length+Number(!!close); i++) {
      const [px,py,pdx = 0,pdy = 0] = part[i-1];
      const next = part[i % part.length], [nx,ny,ndx = 0,ndy = 0] = next;
      /* a fifth and sixth number set the incoming handle on its own; with four it mirrors the outgoing one */
      const ix = next.length >= 6 ? nx+(next[4] || 0) : nx-ndx, iy = next.length >= 6 ? ny+(next[5] || 0) : ny-ndy;
      d += ` C ${px+pdx} ${py+pdy} ${ix} ${iy} ${nx} ${ny}`;
    }
    if (close) d += ' Z';
  });
  return d;
}

export function geometryBounds(paths, pad = VECTOR_SIZE/2) {
  const result = {left:-pad,top:-pad,right:pad,bottom:pad};
  for (const {points,strokeWidth} of paths) {
    for (const [x,y,ox,oy,ix = 0,iy = 0] of points) {
      const half = strokeWidth/2, dx = Math.max(Math.abs(ox),Math.abs(ix)), dy = Math.max(Math.abs(oy),Math.abs(iy));
      result.left = Math.min(result.left,x-Math.abs(dx)-half);
      result.top = Math.min(result.top,y-Math.abs(dy)-half);
      result.right = Math.max(result.right,x+Math.abs(dx)+half);
      result.bottom = Math.max(result.bottom,y+Math.abs(dy)+half);
    }
  }
  return result;
}

export function geometryMarkup(paths) {
  return '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'+
    paths.map(path => `<path d="${pathData(path)}" stroke="${path.stroke}" stroke-width="${path.strokeWidth}"`+
      (path.dash > 0 ? ` stroke-dasharray="${path.dash} ${rounded(path.dash*.8+path.strokeWidth)}"` : '')+
      (path.strokeOpacity < 1 ? ` stroke-opacity="${path.strokeOpacity}"` : '')+'/>').join('')+'</g>';
}

import {frameViewBox} from './lab-canvas.js';
export function viewBox(paths) {
  const {left,top,right,bottom} = geometryBounds(paths);
  const radius = Math.ceil(Math.max(-left,-top,right,bottom));
  return [-radius,-radius,radius*2,radius*2];
}

// One physical layout for SVG and Studio. SVG uses xMidYMid meet: the tighter
// axis sets the uniform scale; the viewBox is centred on the generator origin.
export function vectorOutputLayout(paths,frame) {
  const base = viewBox(paths);
  if (!(frame?.w > 0 && frame.h > 0)) return {size:base.slice(2),box:base,scale:1,offset:[0,0]};
  const size = [frame.w,frame.h];
  const box = frameViewBox(base,...size).map(n => Math.round(n*1000)/1000);
  const scale = Math.min(size[0]/box[2],size[1]/box[3]);
  // Rounding x/y and extent in the existing file format can shift an odd-sized
  // frame's centre by half a thousandth. Preserve even that shift in Studio.
  const offset = [-(box[0]+box[2]/2)*scale,-(box[1]+box[3]/2)*scale];
  return {size,box,scale,offset};
}

/* frame: optional {w,h} from Lab's canvas size. The viewBox is framed to that ratio and the SVG's width and height are the chosen pixels, so the file and the preview agree. */
export function exportVectorSVG(definition,frame,plate) {
  const paths = generateGeometry(definition), {size,box} = vectorOutputLayout(paths,frame);
  let output = paths;
  if (plate != null) {
    const {style} = validateDefinition(definition);
    if (!style.twoInk || !['primary','accent'].includes(plate)) throw Error('Choose a valid two-ink plate.');
    output = paths.filter((_,i) => isAccent(style,i) === (plate === 'accent'));
    if (!output.length) throw Error('This plate has no paths. Adjust the accent interval or add more paths.');
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size[0]}" height="${size[1]}" viewBox="${box.join(' ')}">${geometryMarkup(output)}</svg>`;
}

function random(seed) {
  return () => {
    seed = (seed+0x6d2b79f5)|0;
    let t = Math.imul(seed^seed>>>15,seed|1);
    t ^= t+Math.imul(t^t>>>7,t|61);
    return ((t^t>>>14)>>>0)/4294967296;
  };
}

export function applyVectorPatch(definition, patch) {
  const base = validateDefinition(definition);
  record(patch,['seed','parameters','style','locks'],'patch');
  if (Object.hasOwn(patch,'parameters')) record(patch.parameters,Object.keys(base.parameters),'parameter');
  if (Object.hasOwn(patch,'style')) record(patch.style,Object.keys(base.style),'style');
  return validateDefinition({...base,...patch,parameters:{...base.parameters,...patch.parameters},style:{...base.style,...patch.style}});
}

export function createVectorVariation(definition, seed = (definition.seed+1)>>>0) {
  const next = applyVectorPatch(definition,{seed});
  const take = random(seed);
  const choose = spec => spec.options
    ? spec.options[Math.floor(take()*spec.options.length)]
    : Math.min(spec.max,Number((spec.min+spec.step*Math.round((spec.max-spec.min)*take()/spec.step)).toFixed(4)));
  for (const [key,spec] of Object.entries(GENERATORS[next.generator].parameters)) {
    const value = choose(spec);
    if (!next.locks.includes(key)) next.parameters[key] = value;
  }
  for (const [key,spec] of Object.entries(STYLE_CONTROLS)) {
    if (key === 'dash' || key === 'opacity') continue;   /* a variation explores the form; dashes and opacity stay as the artist set them */
    const value = choose(spec);
    if (!next.locks.includes('style.'+key)) next.style[key] = value;
  }
  return validateDefinition(next);
}
