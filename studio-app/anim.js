'use strict';
/* Studio motion: what a layer does over time. Pure data and maths, no DOM, so the editor, exact-frame export and agent tools share it.
   layer.anim = {
     in:  {p,d,e,delay},          how it arrives, in seconds from the start of its clip
     out: {p,d,e,delay},          how it leaves, ending at the end of its clip
     loop:{p,amt,beats},          what it does in between; one cycle lasts `beats` beats of doc.bpm, counted from doc.beat0
     tracks:{x:[{t,v,e}],…},      keyframes on x, y, scale, rotation, opacity, fx.<node>.<control> and, on 3D models, cam.orbit, cam.tilt, cam.zoom
     offset }                     clip-local time of the clip's left edge after a trim or split
   Presets are offsets on top of the layer, so moving or restyling it never breaks its motion. Tracks hold absolute values. */
const StudioAnim = (() => {
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v)), TAU = Math.PI*2;
  const tick = t => Math.round(t*1000)/1000;
  const fin = v => typeof v === 'number' && Number.isFinite(v);

  const bounceOut = x => { const n = 7.5625, d = 2.75;
    if (x < 1/d) return n*x*x; if (x < 2/d) return n*(x -= 1.5/d)*x+.75;
    if (x < 2.5/d) return n*(x -= 2.25/d)*x+.9375; return n*(x -= 2.625/d)*x+.984375; };
  const ease = {
    linear:x => x,
    in:x => x*x*x,
    out:x => 1-(1-x)**3,
    inout:x => x < .5 ? 4*x*x*x : 1-(-2*x+2)**3/2,
    back:x => 1+2.70158*(x-1)**3+1.70158*(x-1)**2,
    spring:x => x >= 1 ? 1 : 1-Math.exp(-6.2*x)*Math.cos(11*x),
    elastic:x => x <= 0 ? 0 : x >= 1 ? 1 : 2**(-10*x)*Math.sin((x*10-.75)*TAU/3)+1,
    bounce:bounceOut,
    hold:x => x >= 1 ? 1 : 0
  };
  const easeNames = {linear:'Even',in:'Ease in',out:'Ease out',inout:'Smooth',back:'Overshoot',spring:'Spring',elastic:'Elastic',bounce:'Bounce',hold:'Step'};

  /* Entrances. f(q,size) gets q = how far from rest (1 = not here yet, 0 = settled; springs pass below 0) and the canvas's short side. */
  const ins = {
    fade:{name:'Fade',e:'out',d:.6,f:() => ({})},
    rise:{name:'Rise',e:'out',d:.7,f:(q,s) => ({y:q*s*.09})},
    drop:{name:'Drop',e:'bounce',d:.9,f:(q,s) => ({y:-q*s*.45})},
    left:{name:'From left',e:'out',d:.7,f:(q,s) => ({x:-q*s*.6})},
    right:{name:'From right',e:'out',d:.7,f:(q,s) => ({x:q*s*.6})},
    pop:{name:'Pop',e:'spring',d:.8,f:q => ({s:Math.max(.001,1-q)})},
    zoom:{name:'Zoom in',e:'out',d:.8,f:q => ({s:1+q*1.4})},
    spin:{name:'Spin',e:'back',d:.9,f:q => ({r:-q*200,s:Math.max(.001,1-q*.8)})},
    swing:{name:'Swing',e:'elastic',d:1.2,f:(q,s) => ({r:q*38,y:-q*s*.04})},
    wipe:{name:'Wipe',e:'inout',d:.7,solid:true,f:q => ({wipe:['left',1-q]})},
    lift:{name:'Lift',e:'inout',d:.7,solid:true,f:q => ({wipe:['up',1-q]})},
    iris:{name:'Iris',e:'inout',d:.8,solid:true,f:q => ({wipe:['iris',1-q]})},
    type:{name:'Typewriter',e:'linear',d:1.2,text:true,unit:'letter',step:true},
    letters:{name:'Letters rise',e:'out',d:1.1,text:true,unit:'letter',u:(q,h) => ({y:q*h*.7})},
    cascade:{name:'Letters drop',e:'bounce',d:1.4,text:true,unit:'letter',u:(q,h) => ({y:-q*h*1.4})},
    lettersPop:{name:'Letters pop',e:'back',d:1.1,text:true,unit:'letter',u:q => ({s:Math.max(.001,1-q)})},
    tumble:{name:'Tumble',e:'back',d:1.3,text:true,unit:'letter',u:(q,h) => ({r:q*90,y:q*h*.6})},
    scatter:{name:'Scatter',e:'out',d:1.4,text:true,unit:'letter',u:(q,h,i) => ({x:q*h*3*(hash(i)-.5),y:q*h*3*(hash(i+91)-.5),r:q*240*(hash(i+17)-.5)})},
    words:{name:'Words rise',e:'out',d:1.1,text:true,unit:'word',u:(q,h) => ({y:q*h*.7})},
    wordsPop:{name:'Words pop',e:'spring',d:1.3,text:true,unit:'word',u:q => ({s:Math.max(.001,1-q)})},
    lines:{name:'Lines slide',e:'out',d:1.1,text:true,unit:'line',u:(q,h,i) => ({x:q*h*4*(i%2 ? 1 : -1)})}
  };
  /* Loops. f(c,amt,size) gets c = cycles since the first beat and amt 0..2. */
  const loops = {
    float:{name:'Float',beats:8,f:(c,a,s) => ({y:Math.sin(c*TAU)*s*.022*a})},
    pulse:{name:'Pulse',beats:4,f:(c,a) => ({s:1+Math.sin(c*TAU)*.06*a})},
    beat:{name:'Beat',beats:1,f:(c,a) => { const p = c-Math.floor(c); return {s:1+Math.exp(-p*6)*.16*a}; }},
    sway:{name:'Sway',beats:8,f:(c,a) => ({r:Math.sin(c*TAU)*7*a})},
    spin:{name:'Spin',beats:16,f:(c,a) => ({r:(c*360*Math.sign(a || 1))%360})},
    orbit:{name:'Orbit',beats:8,f:(c,a,s) => ({x:Math.cos(c*TAU)*s*.05*a,y:Math.sin(c*TAU)*s*.05*a})},
    wiggle:{name:'Wiggle',beats:2,f:(c,a,s) => ({x:noise(c*2,1)*s*.03*a,y:noise(c*2,2)*s*.03*a,r:noise(c*2,3)*6*a})},
    shake:{name:'Shake',beats:1,f:(c,a,s) => { const p = c-Math.floor(c), k = Math.exp(-p*5)*a; return {x:noise(c*14,4)*s*.05*k,y:noise(c*14,5)*s*.05*k,r:noise(c*14,6)*5*k}; }},
    flicker:{name:'Flicker',beats:2,f:(c,a) => ({o:clamp(1-(hash(Math.floor(c*12)) > .62 ? .75 : 0)*a,0,1)})},
    blink:{name:'Blink',beats:2,f:(c,a) => ({o:c-Math.floor(c) < .5 ? 1 : clamp(1-a,0,1)})},
    zoom:{name:'Slow zoom',beats:32,f:(c,a) => ({s:1+(.5-Math.cos(c*TAU)/2)*.3*a})}
  };
  function hash(n) { const x = Math.sin(n*127.1+11.7)*43758.5453; return x-Math.floor(x); }
  function noise(t,seed) { const i = Math.floor(t), f = t-i, k = f*f*(3-2*f), g = n => hash(n+seed*57.3)*2-1; return g(i)*(1-k)+g(i+1)*k; }

  const props = {x:['Position X',-20000,20000],y:['Position Y',-20000,20000],scale:['Scale',1,1000],rotation:['Rotation',-3600,3600],opacity:['Opacity',0,100],'cam.orbit':['Orbit',-3600,3600],'cam.tilt':['Tilt',-89,89],'cam.zoom':['Camera zoom',.3,3]};
  /* a 3D model layer's own camera. Written as a copy, so export frames and undo steps never share it. */
  const cams = {'cam.orbit':'azimuth','cam.tilt':'elevation','cam.zoom':'zoom'}, is3d = l => l.type === 'scene' && l.asset?.format === 'studio-mesh' && !!l.asset.camera;
  const fxPath = path => /^fx\.([\w-]{1,64})\.([\w-]{1,40})$/.exec(path);
  const fxNode = (l,m) => l.chain?.nodes.find(n => n.id === m[1] && n.type === 'effect');
  function read(l,path) {
    if (cams[path]) return is3d(l) ? l.asset.camera[cams[path]] : undefined;
    if (props[path]) return l[path];
    const m = fxPath(path), v = m && fxNode(l,m)?.params.values?.[m[2]]; return fin(v) ? v : undefined;
  }
  function write(l,path,v) {
    if (cams[path]) { if (is3d(l) && l.asset.camera[cams[path]] !== v) l.asset = {...l.asset,camera:{...l.asset.camera,[cams[path]]:v}}; return; }
    if (props[path]) { if (l[path] !== v) l[path] = v; return; }
    const m = fxPath(path), n = m && fxNode(l,m); if (n?.params.values && n.params.values[m[2]] !== v) n.params.values = {...n.params.values,[m[2]]:v};
  }

  /* ---- documents from anywhere: keep what is understood, bound everything ---- */
  function cleanKeys(raw,path) {
    if (!Array.isArray(raw)) return [];
    const at = new Map(), [,lo,hi] = props[path] || [,-1e6,1e6];
    for (const k of raw.slice(0,512)) if (k && fin(k.t) && Math.abs(k.t) <= 6000 && fin(k.v)) at.set(tick(k.t),{t:tick(k.t),v:clamp(k.v,lo,hi),e:ease[k.e] ? k.e : 'inout'});
    return [...at.values()].sort((a,b) => a.t-b.t);
  }
  function normalize(raw,type) {
    if (!raw || typeof raw !== 'object') return null;
    const out = {}, end = (o,table) => {
      if (!o || !Object.hasOwn(table,o.p) || (table[o.p].text && type !== 'text')) return null;
      const def = table[o.p], r = {p:o.p,d:clamp(fin(o.d) ? o.d : def.d,.05,20),e:ease[o.e] ? o.e : def.e};
      if (fin(o.delay) && o.delay > 0) r.delay = clamp(o.delay,0,60);
      return r;
    };
    for (const k of ['in','out']) { const r = end(raw[k],ins); if (r) out[k] = r; }
    if (raw.loop && Object.hasOwn(loops,raw.loop.p)) out.loop = {p:raw.loop.p,amt:clamp(fin(raw.loop.amt) ? raw.loop.amt : 1,-2,2),beats:clamp(fin(raw.loop.beats) ? raw.loop.beats : loops[raw.loop.p].beats,.125,128)};
    const tracks = {};
    for (const [path,keys] of Object.entries(raw.tracks || {}).slice(0,64)) {
      if (!Object.hasOwn(props,path) && !fxPath(path)) continue;
      const clean = cleanKeys(keys,path); if (clean.length) tracks[path] = clean;
    }
    if (Object.keys(tracks).length) out.tracks = tracks;
    if (!Object.keys(out).length) return null;
    if (fin(raw.offset) && raw.offset) out.offset = clamp(raw.offset,-6000,6000);
    return out;
  }

  /* ---- evaluating ---- */
  const localTime = (l,time) => tick(time-(l.start || 0)+(l.anim?.offset || 0));
  function valueAt(keys,t) {
    if (t <= keys[0].t) return keys[0].v;
    for (let i = 1; i < keys.length; i++) if (t < keys[i].t) { const a = keys[i-1], b = keys[i]; return a.v+(b.v-a.v)*(ease[a.e] || ease.inout)((t-a.t)/(b.t-a.t)); }
    return keys[keys.length-1].v;
  }
  /* write every track's value into the layer, so handles, hit tests and the inspector see the layer where it is drawn */
  function applyTracks(l,time) {
    if (!l.anim?.tracks) return false;
    const t = localTime(l,time);
    for (const [path,keys] of Object.entries(l.anim.tracks)) if (read(l,path) !== undefined) write(l,path,valueAt(keys,t));
    return true;
  }
  function applyAll(doc,time = doc.time || 0) { let any = false; for (const l of doc.layers) if (applyTracks(l,time)) any = true; return any; }
  /* a copy for export: the original layers are untouched, and layers without tracks keep their identity (and their caches) */
  function bake(doc,time) {
    return {...doc,time,layers:doc.layers.map(l => { if (!l.anim?.tracks) return l; const c = {...l}; if (l.chain) c.chain = {...l.chain,nodes:l.chain.nodes.map(n => ({...n,params:{...n.params}}))}; applyTracks(c,time); return c; })};
  }
  /* what in / loop / out add at this moment; null when the layer simply sits where it is */
  function pose(l,time,doc,size) {
    const own = ownPose(l,time,doc,size), wire = globalThis.n0pose?.(l,size); if (!wire) return own;   /* a live wire (src/signal/studio-plug.js) adds to the layer's own motion */
    return own ? {...own,x:own.x+wire.x,y:own.y+wire.y,s:own.s*wire.s,r:own.r+wire.r,o:own.o*wire.o} : wire;
  }
  function ownPose(l,time,doc,size) {
    const a = l.anim; if (!a || !(a.in || a.out || a.loop)) return null;
    const start = l.start || 0, end = l.dur === undefined ? doc.duration : start+l.dur, out = {x:0,y:0,s:1,r:0,o:1};
    let on = false;
    const add = p => { if (p.x) out.x += p.x; if (p.y) out.y += p.y; if (p.s !== undefined) out.s *= p.s; if (p.r) out.r += p.r; if (p.o !== undefined) out.o *= p.o; if (p.wipe) out.wipe = p.wipe; };
    const part = (def,cfg,u) => {
      /* u runs 0 (absent) to 1 (settled) */
      if (u > .99999) return; on = true;
      if (def.unit) { out.text = {def,cfg,u}; return; }
      const q = 1-ease[cfg.e](clamp(u,0,1));
      add(def.f(q,size));
      if (!def.solid) out.o *= clamp(u*(def === ins.fade ? 1 : 2.5),0,1);
      if (u <= 0) out.o = 0;
    };
    if (a.in) part(ins[a.in.p],a.in,(time-start-(a.in.delay || 0))/a.in.d);
    if (a.out) part(ins[a.out.p],a.out,(end-(a.out.delay || 0)-time)/a.out.d);
    if (a.loop) { const bar = a.loop.beats*60/(doc.bpm || 120); add(loops[a.loop.p].f((time-(doc.beat0 || 0))/bar,a.loop.amt,size)); on = true; }
    return on ? out : null;
  }
  /* the motion of piece i of n while a letter, word or line preset runs */
  function unitPose(text,i,n,height) {
    const {def,cfg,u} = text;
    if (def.step) return {x:0,y:0,s:1,r:0,o:u*n > i ? 1 : 0};
    const each = n > 1 ? .45 : 1, start = n > 1 ? (1-each)*i/(n-1) : 0, k = clamp((u-start)/each,0,1);
    const p = def.u(1-ease[cfg.e](k),height,i);
    return {x:p.x || 0,y:p.y || 0,s:p.s ?? 1,r:p.r || 0,o:clamp(k*3,0,1)};
  }
  const posed = (l,p) => ({...l,x:l.x+p.x,y:l.y+p.y,scale:Math.max(.05,l.scale*p.s),rotation:l.rotation+p.r});
  /* does anything here change with time? */
  const moves = l => !!(l.anim && (l.anim.in || l.anim.out || l.anim.loop || Object.values(l.anim.tracks || {}).some(k => k.length > 1)));

  /* ---- editing ---- */
  function prune(l) { const n = normalize(l.anim,l.type); if (n) l.anim = n; else delete l.anim; }
  function setKey(l,path,time,v = read(l,path),e) {
    if (!fin(v)) return false;
    const a = l.anim ??= {}, keys = (a.tracks ??= {})[path] ?? [], t = localTime(l,time), old = keys.find(k => Math.abs(k.t-t) < .0101);
    if (!old && keys.length >= 512) return false;
    a.tracks[path] = cleanKeys([...keys.filter(k => k !== old),{t:old ? old.t : t,v,e:e || old?.e || 'inout'}],path);
    return true;
  }
  function dropKey(l,path,time) {
    const keys = l.anim?.tracks?.[path]; if (!keys) return false;
    const t = localTime(l,time), rest = keys.filter(k => Math.abs(k.t-t) >= .0101); if (rest.length === keys.length) return false;
    if (rest.length) l.anim.tracks[path] = rest; else delete l.anim.tracks[path];
    prune(l); return true;
  }
  /* a 3D model goes round once (or more, or backwards) over its clip, starting from how it faces now */
  function turn(l,doc,turns = 1) {
    if (!is3d(l)) return false;
    const start = l.start || 0, end = l.dur === undefined ? doc.duration : start+l.dur, from = l.anim?.tracks?.['cam.orbit']?.[0]?.v ?? l.asset.camera.azimuth, a = l.anim ??= {}; (a.tracks ??= {}); delete a.tracks['cam.orbit'];
    setKey(l,'cam.orbit',start,from%360,'linear'); setKey(l,'cam.orbit',end,from%360+360*turns,'linear'); applyTracks(l,doc.time || 0); return true;
  }
  /* every distinct key time of a layer, in timeline seconds */
  function keyTimes(l) { const s = new Set(); for (const keys of Object.values(l.anim?.tracks || {})) for (const k of keys) s.add(tick(k.t+(l.start || 0)-(l.anim.offset || 0))); return [...s].sort((a,b) => a-b); }
  /* properties that already have keys and were changed by hand get a key at the playhead */
  function autoKey(before,after,time) {
    const old = new Map(before.map(l => [l.id,l])); let n = 0;
    for (const l of after) {
      const o = old.get(l.id); if (!o || !l.anim?.tracks || !o.anim?.tracks) continue;
      if ((l.start || 0) !== (o.start || 0) || JSON.stringify(l.anim) !== JSON.stringify(o.anim)) continue;
      for (const path of Object.keys(l.anim.tracks)) { const v = read(l,path); if (fin(v) && Math.abs(v-(read(o,path) ?? v)) > 1e-6 && setKey(l,path,time,v)) n++; }
    }
    return n;
  }
  /* one tap: everything arrives in reading order, the headline by letter, the ground stays still */
  function auto(doc,style = 'smooth') {
    const kit = {smooth:['rise','words','out',.7],punchy:['pop','lettersPop','spring',.55],calm:['fade','fade','out',1.2],playful:['drop','cascade','bounce',.9],sharp:['wipe','type','inout',.6]}[style] || null;
    if (!kit) throw Error('Unknown style. Use smooth, punchy, calm, playful or sharp.');
    const [w,h] = StudioDocument.dimensions(doc), hit = doc.layers.filter(l => l.visible !== false && !l.locked && !['background','group','adjustment','crt'].includes(l.type));
    const order = [...hit].sort((a,b) => (a.y-b.y) || (a.x-b.x)), beat = 60/(doc.bpm || 120), step = doc.sound ? beat/2 : Math.min(.18,1.6/Math.max(1,order.length));
    order.forEach((l,i) => {
      const covers = ['gradient','procgraph'].includes(l.type) || (l.width && l.height && l.width*l.scale/100 >= w*.95 && l.height*l.scale/100 >= h*.95), text = l.type === 'text';
      l.anim = {...l.anim,in:covers ? {p:'fade',d:.8,e:'out'} : {p:text ? kit[1] : kit[0],d:text ? kit[3]*1.6 : kit[3],e:kit[2],delay:tick((doc.sound ? doc.beat0 || 0 : 0)+i*step)}};
      if (covers) l.anim.loop = {p:'zoom',amt:.4,beats:32};
      prune(l);
    });
    return hit.length;
  }
  /* the first moment when everything has arrived: a good poster frame */
  function settled(doc) { let t = 0; for (const l of doc.layers) if (l.anim?.in) t = Math.max(t,(l.start || 0)+(l.anim.in.delay || 0)+l.anim.in.d); return Math.min(tick(t),doc.duration); }
  return {ease,easeNames,ins,loops,props,read,write,normalize,valueAt,localTime,applyTracks,applyAll,bake,pose,unitPose,posed,moves,prune,setKey,dropKey,keyTimes,turn,is3d,autoKey,auto,settled,tick};
})();
