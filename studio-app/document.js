'use strict';

const StudioDocument = (() => {
  const sizes = {landscape:[1920,1080], portrait:[1080,1920], square:[1440,1440]};
  const ratios = {landscape:'16:9', portrait:'9:16', square:'1:1'};
  const labels = {video:'Video',chrome:'Chrome form', crt:'CRT effect', background:'Background', shape:'Shape',
    brush:'Brush stroke', image:'Image', text:'Text', path:'Path', scene:'Metallic torus',gradient:'Gradient',procedure:'Procedural vector',adjustment:'Adjustment',procgraph:'Procedural graph',group:'Group'};
  // Keep this model usable by headless consumers which load document.js alone.
  const blends = new Set(["source-over","dissolve","darken","multiply","color-burn","linear-burn","darker-color","lighten","screen","color-dodge","lighter","lighter-color","overlay","soft-light","hard-light","vivid-light","linear-light","pin-light","hard-mix","difference","exclusion","subtract","divide","hue","saturation","color","luminosity","destination-out"]);
  const graph = () => ({
    nodes:[{id:'source',type:'source',x:35,y:55},{id:'output',type:'output',x:450,y:55}],
    edges:[{from:'source',to:'output'}]
  });
  /* documents are plain data. Copying them by hand shares the picture strings instead of duplicating them, so fifty undo steps of a photo cost one photo */
  function copy(value) {
    if (value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) return value.map(copy);
    const proto = Object.getPrototypeOf(value); if (proto && Object.getPrototypeOf(proto)) return structuredClone(value);
    const out = {}; for (const key of Object.keys(value)) out[key] = copy(value[key]); return out;
  }
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  const number = (value,fallback,min,max) => Number.isFinite(value) ? clamp(value,min,max) : fallback;
  const id = () => globalThis.crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  const layer = (type, props = {}) => ({
    id:id(),type,name:labels[type],visible:true,opacity:100,blend:'source-over',
    x:0,y:0,scale:100,rotation:0,...props
  });
  const minSize = 64, maxSize = 8192, maxPixels = 16777216;   // the largest picture Safari on a phone can hold: A4 at 300 PPI with bleed, and 5K artwork, fit
  const validSize = size => Array.isArray(size) && size.length === 2 &&
    size.every(n => Number.isInteger(n) && n >= minSize && n <= maxSize) && size[0]*size[1] <= maxPixels;
  const dimensions = doc => doc.ratio === 'custom' ? doc.size : sizes[doc.ratio];
  function ratioName(doc) {
    if (doc.ratio !== 'custom') return ratios[doc.ratio];
    let [a,b] = doc.size;
    while (b) [a,b] = [b,a%b];
    const [w,h] = doc.size.map(n => n/a);
    return w <= 100 && h <= 100 ? w+':'+h : 'CUSTOM';
  }
  /* Groups nest. A layer of type "group" is a header; its members (layer.group = header id), which may be groups too, sit directly below it in the list.
     repairGroups restores that order after any edit: members follow their header in their existing order, members of a missing header are freed, a loop is
     opened at the header that closes it, nesting stops at MAX_DEPTH, and empty groups disappear. Pure; returns a new array (layer objects are reused). */
  const MAX_DEPTH = 10;
  /* the headers around a layer, nearest first */
  function parentsOf(layers,l) { const by = new Map(layers.filter(g => g.type === 'group').map(g => [g.id,g])), out = [], seen = new Set([l?.id]); let g = by.get(l?.group); while (g && !seen.has(g.id)) { out.push(g); seen.add(g.id); g = by.get(g.group); } return out; }
  /* every layer inside these ids, at any depth, the ids themselves included, as a Set */
  function familyOf(layers,ids) { const out = new Set(ids), kids = new Map(); for (const l of layers) if (l.group) (kids.get(l.group) || kids.set(l.group,[]).get(l.group)).push(l.id); const stack = [...out]; while (stack.length) for (const k of kids.get(stack.pop()) || []) if (!out.has(k)) { out.add(k); stack.push(k); } return out; }
  /* on screen: visible itself and in every group around it */
  const reveals = (layers,l) => !!l && l.visible && parentsOf(layers,l).every(g => g.visible && g.opacity !== 0);
  function repairGroups(layers) {
    const headers = new Map(layers.filter(l => l.type === 'group').map(l => [l.id,l]));
    const members = new Map([...headers.keys()].map(k => [k,[]]));
    for (const l of layers) {
      if (l.group && l.type === 'group') { let d = 1; for (let g = headers.get(l.group); g; g = headers.get(g.group)) if (g === l || ++d > MAX_DEPTH) { delete l.group; break; } }
      if (l.group && headers.has(l.group)) members.get(l.group).push(l); else delete l.group;
    }
    const walk = list => list.flatMap(l => { if (l.type !== 'group') return [l]; const inside = walk(members.get(l.id)); return inside.length ? [l,...inside] : []; });
    return walk(layers.filter(l => !l.group));
  }
  /* A duplicated selection, group or whole artboard keeps its internal links;
     any target outside the copied set remains shared. Originals are never mutated. */
  function copyLayers(layers,idFor = id) {
    const ids = new Map(layers.map(l => [l.id,idFor(l)]));
    const re = value => ids.get(value) ?? value;
    const copies = copy(layers);
    for (const l of copies) {
      l.id = ids.get(l.id);
      if (l.group) l.group = re(l.group);
      if (l.clip) l.clip = re(l.clip);
      if (l.pictureClip) l.pictureClip = re(l.pictureClip);
      if (l.mask?.ref) l.mask.ref = re(l.mask.ref);
      if (l.type === 'procgraph') {
        const nodes = new Map(l.graph.nodes.map(n => [n.id,n]));
        for (const r of StudioProc.refsOf(l.graph)) nodes.get(r.node).params[r.param] = re(r.layer);
      }
    }
    return copies;
  }
  /* Selection commands operate on the active artboard, not on hidden/locked
     objects or group headers (which would implicitly select their members). */
  function selectableLayers(layers) {
    const blocked = new Set(layers.filter(l => l.type === 'group' && (l.visible === false || l.locked)).map(l => l.id));
    return layers.filter(l => l.type !== 'group' && l.visible !== false && !l.locked && !blocked.has(l.group));
  }
  function solidFill(l) {
    if (!l || !['shape','text','path','background'].includes(l.type) ||
        (l.type === 'path' && !l.closed && !l.breaks?.length) ||
        l.opacity === 0 || typeof l.fill !== 'string' || !/^#[0-9a-f]{6}$/i.test(l.fill)) return null;
    return l.fill.toLowerCase();
  }
  function matchingFill(layers,sourceId,tolerance = 0) {
    const candidates = selectableLayers(layers), source = solidFill(candidates.find(l => l.id === sourceId));
    if (!source) return [];
    const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16));
    const target = rgb(source), limit = Number.isFinite(tolerance) ? clamp(tolerance,0,255) : 0;
    return candidates.filter(l => {
      const fill = solidFill(l);
      return fill && rgb(fill).every((value,i) => Math.abs(value-target[i]) <= limit);
    }).map(l => l.id);
  }
  function inverseSelection(layers,ids) {
    const selected = new Set(ids);
    for (const l of layers) if (l.group && selected.has(l.group)) selected.add(l.id);
    return selectableLayers(layers).filter(l => !selected.has(l.id)).map(l => l.id);
  }
  function create(ratio, demo = false, size) {
    if (ratio === 'custom' && !validSize(size)) throw Error('Choose supported canvas dimensions.');
    return {
      format:'n0ise-studio',version:2,duration:8,name:'Untitled 01',ratio,swatches:[],...(ratio === 'custom' ? {size:[...size]} : {}),graph:graph(),time:0,fps:30,seed:7,
      layers:demo ? [
        sceneLayer(),
        layer('crt',{name:'CRT Lab',opacity:38,blend:'screen'}),
        layer('background')
      ] : []
    };
  }

  function sceneLayer() {
    return layer('scene',{
      asset:{format:'studio-scene',version:1,geometry:{kind:'torus',radius:.7,tube:.28,radialSegments:32,tubularSegments:64},
        material:{kind:'metal',color:'#d8d6cf',roughness:.21,metalness:1},
        transform:{rotation:[.72,-.41,-.47]}},
      chain:StudioGraph.create('scene')
    });
  }

  /* A mesh sent from 3D. The geometry is copied into the layer (the 3D scene is never touched), packed as base64 typed arrays.
     Everything is validated and clamped here, because a project file is untrusted input. */
  const meshLimits = {tris:100000,verts:200000,map:1500000};
  const b64 = /^[A-Za-z0-9+/]*={0,2}$/;
  const b64len = s => Math.floor(s.length*3/4)-(s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0);
  function meshAsset(a) {
    const m = a.mesh;
    if (!m || typeof m !== 'object') throw Error('This mesh layer has no geometry.');
    const vc = Number(m.vertexCount), tc = Number(m.triangleCount);
    if (!Number.isInteger(vc) || vc < 3 || vc > meshLimits.verts || !Number.isInteger(tc) || tc < 1 || tc > meshLimits.tris) throw Error('This mesh is too large or empty for Studio.');
    const u32 = m.indexType === 'u32';
    if (!u32 && m.indexType !== 'u16') throw Error('This mesh has an unknown index type.');
    for (const k of ['positions','normals','indices']) if (typeof m[k] !== 'string' || !b64.test(m[k])) throw Error('This mesh has damaged data.');
    if (b64len(m.positions) !== vc*12 || b64len(m.normals) !== vc*3 || b64len(m.indices) !== tc*3*(u32 ? 4 : 2)) throw Error('This mesh data does not match its counts.');
    if (m.uvs != null && (typeof m.uvs !== 'string' || !b64.test(m.uvs) || b64len(m.uvs) !== vc*8)) throw Error('This mesh has damaged UVs.');
    const mat = a.material && typeof a.material === 'object' ? a.material : {};
    const out = {format:'studio-mesh',version:1,
      source:{name:String(a.source?.name ?? 'Mesh').slice(0,80),...(a.source?.posed === true ? {posed:true} : {}),...(Number.isFinite(a.source?.reducedFrom) ? {reducedFrom:Math.round(a.source.reducedFrom)} : {})},
      mesh:{id:String(m.id ?? '').slice(0,40) || 'm'+vc+'-'+tc,vertexCount:vc,triangleCount:tc,indexType:m.indexType,positions:m.positions,normals:m.normals,indices:m.indices,...(m.uvs ? {uvs:m.uvs} : {})},
      material:{color:color(mat.color,'#d8d6cf'),roughness:number(mat.roughness,.5,0,1),metalness:number(mat.metalness,0,0,1)},
      transform:{rotation:Array.isArray(a.transform?.rotation) && a.transform.rotation.length === 3 && a.transform.rotation.every(Number.isFinite) ? a.transform.rotation.slice() : [0,0,0]},
      camera:{azimuth:number(a.camera?.azimuth,22,-3600,3600),elevation:number(a.camera?.elevation,12,-89,89),zoom:number(a.camera?.zoom,1,.3,3)}};
    if (typeof mat.map === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(mat.map) && mat.map.length <= meshLimits.map && m.uvs) {
      out.material.map = mat.map; out.material.mapFlipY = mat.mapFlipY !== false;
    }
    return out;
  }
  const color = (value,fallback) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  // Opacity keys are a percentage of the static layer opacity. Times are clip-local;
  // trim/split update the offset so the surviving part of an envelope doesn't jump.
  const keyTick = t => Math.round(t*1000000)/1000000;
  function cleanOpacityKeys(raw) {
    if (!Array.isArray(raw)) return [];
    const byTime = new Map();
    for (const key of raw.slice(0,256)) {
      if (key && Number.isFinite(key.t) && key.t >= -6000 && key.t <= 6000 && Number.isFinite(key.v))
        byTime.set(keyTick(key.t),clamp(key.v,0,100));
    }
    return [...byTime].sort((a,b) => a[0]-b[0]).map(([t,v]) => ({t,v}));
  }
  const localKeyTime = (l,t) => keyTick(t-(l.start || 0)+(l.opacityKeyOffset || 0));
  function keyValue(l,time) {
    const keys = l.opacityKeys;
    if (!keys?.length) return 100;
    const t = localKeyTime(l,time);
    if (t <= keys[0].t) return keys[0].v;
    for (let i=1;i<keys.length;i++) if (t <= keys[i].t) {
      const a = keys[i-1], b = keys[i]; return a.v+(b.v-a.v)*(t-a.t)/(b.t-a.t);
    }
    return keys[keys.length-1].v;
  }
  const opacityAt = (l,t) => l.opacityKeys?.length ? l.opacity*keyValue(l,t)/100 : l.opacity;

  function normalize(raw,validateDefinition) {
    if (!raw || raw.format !== 'n0ise-studio' || ![1,2].includes(raw.version) ||
      !(Object.hasOwn(sizes,raw.ratio) || (raw.ratio === 'custom' && validSize(raw.size))) || !Array.isArray(raw.layers)) {
      throw new Error('Choose a supported n0ise Studio project.');
    }
    const project = create(raw.ratio,false,raw.size);
    project.name = String(raw.name || project.name).slice(0,120);
    project.time = number(raw.time,0,0,1e6);
    project.fps = number(raw.fps,30,1,120);
    project.duration = number(raw.duration,8,1,600);
    project.seed = number(raw.seed,7,0,2147483647);
    if (Number.isFinite(raw.bpm)) project.bpm = number(raw.bpm,120,20,300);
    if (Number.isFinite(raw.beat0) && raw.beat0) project.beat0 = number(raw.beat0,0,0,10);
    /* one soundtrack under the whole timeline; the file itself lives beside the video sources */
    if (raw.sound && typeof raw.sound === 'object' && typeof raw.sound.id === 'string' && raw.sound.id) {
      const a = raw.sound; project.sound = {id:a.id.slice(0,80),name:String(a.name || 'Soundtrack').slice(0,120),length:number(a.length,0,0,36000),trim:number(a.trim,0,0,36000),volume:number(a.volume,1,0,1)};
    }
    if (raw.artboardLocked === true) project.artboardLocked = true;
    if (Number.isFinite(raw.ppi)) project.ppi = number(raw.ppi,72,1,2400);
    if (raw.mode === 'gray' || raw.mode === 'bitmap') { project.mode = raw.mode; project.bitmap = {level:number(raw.bitmap?.level,128,0,255)}; }
    project.swatches = Array.isArray(raw.swatches) ? [...new Set(raw.swatches.filter(c => /^#[0-9a-f]{6}$/i.test(c)).map(c => c.toLowerCase()))].slice(0,64) : [];
    const ids = new Set();
    project.layers = raw.layers.map(item => {
      if (!item || !Object.hasOwn(labels,item.type) || typeof item.id !== 'string' || ids.has(item.id)) {
        throw new Error('This project contains an invalid layer.');
      }
      ids.add(item.id);
      const l = layer(item.type,{
        id:item.id,name:String(item.name || labels[item.type]).slice(0,120),visible:item.visible !== false,
        ...(item.locked === true ? {locked:true} : {}),
        x:number(item.x,0,-1e6,1e6),y:number(item.y,0,-1e6,1e6),rotation:number(item.rotation,0,-36000,36000),
        opacity:number(item.opacity,100,0,100),scale:number(item.scale,100,1,2000),
        blend:blends.has(item.blend) ? item.blend : 'source-over'
      });
      /* Fill fades the layer's own pixels and leaves its styles (shadow, glow, outline) at full strength */
      if (Number.isFinite(item.fillOpacity) && item.fillOpacity < 100) l.fillOpacity = clamp(item.fillOpacity,0,100);
      if (Number.isFinite(item.start) && Number.isFinite(item.dur) && item.dur > 0) { l.start = number(item.start,0,0,6000); l.dur = number(item.dur,1,.05,6000); }
      if (l.type === 'video') {
        if (typeof item.videoId !== 'string' || !item.videoId) throw new Error('This project contains an invalid video.');
        l.videoId = item.videoId.slice(0,80);
        if (typeof item.videoName === 'string') l.videoName = item.videoName.slice(0,255);
        if (Number.isSafeInteger(item.videoBytes) && item.videoBytes > 0) l.videoBytes = item.videoBytes;
        if (typeof item.videoHash === 'string' && /^[0-9a-f]{64}$/.test(item.videoHash)) l.videoHash = item.videoHash;
        l.width = number(item.width,640,1,8192); l.height = number(item.height,360,1,8192);
        l.srcDur = number(item.srcDur,1,.05,6000); l.trim = number(item.trim,0,0,6000);
        l.volume = number(item.volume,1,0,1); l.muted = item.muted === true;
      }
      if (l.type === 'procedure') l.definition = validateDefinition(item.definition);
      if (l.type === 'procgraph') l.graph = StudioProc.normalize(item.graph);
      if (l.type === 'scene') {
        const asset = item.asset;
        if (!asset || typeof asset !== 'object' || Array.isArray(asset)) throw Error('Invalid scene asset.');
        l.asset = copy(asset);
        if (asset.format === 'studio-mesh' && asset.version === 1) l.asset = meshAsset(asset);
        else if (asset.format === 'studio-scene' && asset.version === 1) {
          if (!Array.isArray(asset.transform?.rotation) || asset.transform.rotation.length !== 3 ||
            !asset.transform.rotation.every(Number.isFinite)) throw Error('Invalid scene rotation.');
        }
      }
      if (l.type === 'scene' && item.link && typeof item.link === 'object' && !Array.isArray(item.link) && typeof item.link.id === 'string' && /^[a-z][a-z0-9-]{2,40}$/.test(item.link.id) && Number.isInteger(item.link.rev) && item.link.rev > 0) {
        /* a link to a shared asset made in 3D: its id, the revision this layer's snapshot came from, and whether the layer is pinned there. The snapshot itself is l.asset. */
        const k = item.link;
        l.link = {id:k.id,rev:k.rev,name:String(k.name ?? k.id).slice(0,80),kind:String(k.kind ?? '').slice(0,40),mesh:String(k.mesh ?? '').slice(0,60),...(typeof k.digest === 'string' && /^[a-z0-9]{4,40}$/.test(k.digest) ? {digest:k.digest} : {}),pinned:k.pinned === true,
          notes:Array.isArray(k.notes) ? k.notes.filter(n => typeof n === 'string').slice(0,6).map(n => n.slice(0,400)) : []};
      }
      if (pictureClippable(l) && typeof item.pictureClip === 'string' && item.pictureClip && item.pictureClip !== item.id) l.pictureClip = item.pictureClip.slice(0,80);
      if (l.type === 'adjustment') {
        l.adj = StudioLooks.normalizeAdj(item.adj);
        l.look = StudioLooks.normalize(item.look) || StudioLooks.blank();
        if (typeof item.clip === 'string' && item.clip && item.clip !== item.id) l.clip = item.clip.slice(0,80);
      } else
      { const look = l.type === 'crt' || l.type === 'background' ? null : StudioLooks.normalize(item.look); if (look) l.look = look; }
      if (!['adjustment','group','crt','background'].includes(l.type) && typeof StudioLayerFx !== 'undefined') {
        const style = StudioLayerFx.normalizeStyle(item.style); if (style) l.style = style;
        const mask = StudioLayerFx.normalizeMask(item.mask); if (mask && mask.ref !== item.id) l.mask = mask;
      }
      if (!['adjustment','group','crt','background'].includes(l.type) && typeof StudioAnim !== 'undefined') { const anim = StudioAnim.normalize(item.anim,l.type); if (anim) l.anim = anim; }
      if (item.chain || l.type === 'scene') l.chain = StudioGraph.normalize(item.chain,l.type);
      if (l.type === 'image') {
        if (typeof item.src !== 'string' || !/^data:image\/(png|jpeg|webp|gif|avif|bmp|svg\+xml);base64,[a-z0-9+/=]+$/i.test(item.src)) {
          throw new Error('This project contains an unsupported image.');
        }
        l.src = item.src;
        if (Array.isArray(item.palette)) l.palette = item.palette.filter(c => /^#[0-9a-f]{6}$/i.test(c)).map(c => c.toLowerCase()).slice(0,12);
        l.width = number(item.width,600,1,8192);
        l.height = number(item.height,600,1,8192);
        if (Array.isArray(item.crop) && item.crop.length === 4 && item.crop.every(Number.isFinite)) {
          const [x,y,w,h] = item.crop;
          if (x >= 0 && y >= 0 && w > 0 && h > 0 && x+w <= 1.00001 && y+h <= 1.00001) l.crop = item.crop;
        }
      }
      if (l.type === 'group' && item.collapsed === true) l.collapsed = true;
      if (typeof item.group === 'string' && item.group) l.group = item.group.slice(0,80);
      if (l.type === 'background' && /^#[0-9a-f]{6}$/i.test(item.fill)) l.fill = item.fill.toLowerCase();
      if (l.type === 'shape' || l.type === 'text' || l.type === 'path' || l.type === 'brush') {
        l.fill = l.type === 'path' && item.fill === null ? null : color(item.fill,l.type === 'shape' ? '#d5d0c5' : '#e9e5db');
        l.stroke = color(item.stroke,'#e9e5db');
        l.strokeWidth = number(item.strokeWidth,0,0,200);
        if (typeof StudioKit !== 'undefined' && l.type !== 'brush') { const line = StudioKit.normalizeLine(item.line), paint = StudioKit.normalizePaint(item.paint); if (line) l.line = line; if (paint) l.paint = paint; }
      }
      if (!['adjustment','group','crt','background','gradient','procgraph'].includes(l.type)) {
        if (item.flipX === true) l.flipX = true; if (item.flipY === true) l.flipY = true;
        for (const k of ['skewX','skewY']) if (Number.isFinite(item[k]) && item[k]) l[k] = clamp(item[k],-80,80);
      }
      if (l.type === 'shape') {
        const kit = typeof StudioKit !== 'undefined';
        l.shape = (kit ? StudioKit.isLive(item.shape) : ['rectangle','ellipse','triangle'].includes(item.shape)) ? item.shape : 'rectangle';
        /* a live shape's own numbers: sides, corner radius, inner size and so on */
        if (kit && item.geo && typeof item.geo === 'object') { const geo = StudioKit.shapeProps(l.shape,item.geo); if (Object.keys(geo).length) l.geo = geo; }
        l.width = number(item.width,240,1,8192);
        l.height = number(item.height,240,1,8192);
      }
      if (l.type === 'gradient') {
        const rawGradient = item.gradient && typeof item.gradient === 'object' ? item.gradient : {};
        const point = (value,fallback) => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
          ? value.map(n => clamp(n,-8192,8192)) : fallback;
        l.gradient = {
          kind:['radial','free'].includes(rawGradient.kind) ? rawGradient.kind : 'linear',
          ...(rawGradient.radialMode === 'center' ? {radialMode:'center'} : {}),
          from:point(rawGradient.from,[-dimensions(project)[0]/2,0]),
          to:point(rawGradient.to,[dimensions(project)[0]/2,0]),
          start:color(rawGradient.start,'#e9e5db'),end:color(rawGradient.end,'#101112')
        };
        /* freeform: colours that sit at points and flow into each other. Points are fractions of the artboard from its top left, so they follow a resize */
        if (Array.isArray(rawGradient.points)) { const pts = rawGradient.points.filter(q => q && Number.isFinite(q.x) && Number.isFinite(q.y) && /^#[0-9a-f]{6}$/i.test(q.color)).slice(0,16).map(q => ({x:clamp(q.x,-.5,1.5),y:clamp(q.y,-.5,1.5),color:q.color.toLowerCase(),...(Number.isFinite(q.size) && q.size !== 1 ? {size:clamp(q.size,.2,4)} : {})})); if (pts.length >= 2) l.gradient.points = pts; }
        if (l.gradient.kind === 'free' && !l.gradient.points) l.gradient.points = [{x:.15,y:.15,color:l.gradient.start},{x:.85,y:.25,color:l.gradient.end},{x:.3,y:.85,color:'#ff5a3c'},{x:.85,y:.85,color:'#4c7dff'}];
        if (Array.isArray(rawGradient.stops)) {
          const stops = rawGradient.stops.filter(s => s && Number.isFinite(s.at) && /^#[0-9a-f]{6}$/i.test(s.color)).slice(0,16)
            .map(s => ({at:clamp(s.at,0,1),color:s.color.toLowerCase()})).sort((a,b) => a.at-b.at);
          if (stops.length >= 2) { l.gradient.stops = stops; l.gradient.start = stops[0].color; l.gradient.end = stops[stops.length-1].color; }
        }
      }
      if (l.type === 'text') {
        const keys = cleanOpacityKeys(item.opacityKeys);
        if (keys.length) {
          l.opacityKeys = keys;
          if (Number.isFinite(item.opacityKeyOffset) && item.opacityKeyOffset) l.opacityKeyOffset = number(item.opacityKeyOffset,0,-6000,6000);
        }
        l.text = String(item.text ?? 'Type here').slice(0,2000);
        l.font = typeof item.font === 'string' && /^[A-Za-z0-9 ]{2,40}$|^(sans-serif|serif|monospace)$/.test(item.font) ? item.font : 'sans-serif';
        if (Number.isFinite(item.fontWeight)) l.fontWeight = Math.max(100,Math.min(900,Math.round(item.fontWeight/100)*100));
        l.fontSize = number(item.fontSize,96,8,600);
        if (['center','right'].includes(item.align)) l.align = item.align;
        if (Number.isFinite(item.lineHeight)) l.lineHeight = clamp(item.lineHeight,.6,3);
        if (Number.isFinite(item.letterSpacing) && item.letterSpacing) l.letterSpacing = Math.max(-200,Math.min(1000,Math.round(item.letterSpacing)));
        for (const k of ['italic','underline','strike']) if (item[k] === true) l[k] = true;
        if (['upper','lower','title'].includes(item.case)) l.case = item.case;
        if (Number.isFinite(item.boxWidth) && item.boxWidth > 0) l.boxWidth = clamp(item.boxWidth,20,8192);
        if (typeof StudioKit !== 'undefined') { const flow = StudioKit.normalizeFlow(item.flow); if (flow) l.flow = flow; }
        /* editable warp: the text stays text; style and bend are just two numbers on the layer */
        if (item.warp && typeof item.warp === 'object' && ['arc','arch','bulge','flag','wave','rise','fisheye'].includes(item.warp.style)) l.warp = {style:item.warp.style,bend:number(item.warp.bend,30,-100,100)};
      }
      if (l.type === 'path' || l.type === 'brush') {
        if (!Array.isArray(item.points) || item.points.length > 100000 || !item.points.every(point =>
          Array.isArray(point) && (l.type === 'path' ? (point.length === 4 || point.length === 6) : point.length === 2) &&
          point.every(v => Number.isFinite(v) && Math.abs(v) <= 1e6))) {
          throw new Error('This project contains invalid path geometry.');
        }
        l.points = item.points;
        l.closed = item.closed === true;
        if (l.type === 'path' && Array.isArray(item.breaks)) { const br = item.breaks.filter((b,i,arr) => Number.isInteger(b) && b > 0 && b < item.points.length && (i === 0 || b > arr[i-1])); if (br.length) l.breaks = br; }
      }
      return l;
    });
    if (raw.graph) {
      const nodes = raw.graph.nodes;
      if (!Array.isArray(nodes) || !Array.isArray(raw.graph.edges) ||
        !nodes.every(n => n && typeof n.id === 'string' && ['source','output','crt'].includes(n.type)) ||
        nodes.length !== new Set(nodes.map(n => n.id)).size ||
        nodes.filter(n => n.id === 'source' && n.type === 'source').length !== 1 ||
        nodes.filter(n => n.id === 'output' && n.type === 'output').length !== 1 ||
        nodes.some(n => n.type !== 'crt' && n.id !== n.type)) throw new Error('Invalid composition graph.');
      project.graph.nodes = nodes.map(n => ({
        id:n.id,type:n.type,x:number(n.x,0,-1e5,1e5),y:number(n.y,0,-1e5,1e5),
        ...(n.type === 'crt' ? {amount:number(n.amount,38,0,100)} : {})
      }));
      project.graph.edges = [];
      for (const e of raw.graph.edges) {
        if (!e || !connect(project.graph,e.from,e.to)) throw new Error('Invalid composition connection.');
      }
    }
    /* several artboards: the active one lives in project.layers, the others keep their own layers, graph and size */
    if (Array.isArray(raw.artboards) && raw.artboards.length > 1 && raw.artboards.length <= 12 && raw.artboards.some(ab => ab?.id === raw.activeArtboard)) {
      const seen = new Set();
      project.artboards = raw.artboards.map(ab => {
        if (!ab || typeof ab.id !== 'string' || !ab.id || seen.has(ab.id)) throw new Error('This project contains an invalid artboard.');
        seen.add(ab.id); const name = String(ab.name || 'Artboard').slice(0,60);
        if (ab.id === raw.activeArtboard) return {id:ab.id,name};
        if (!Array.isArray(ab.layers)) throw new Error('This project contains an invalid artboard.');
        const sub = normalize({...raw,ratio:ab.ratio,size:ab.size,layers:ab.layers,graph:ab.graph,artboards:undefined,activeArtboard:undefined},validateDefinition);
        return {id:ab.id,name,ratio:sub.ratio,...(sub.ratio === 'custom' ? {size:sub.size} : {}),layers:sub.layers,graph:sub.graph};
      });
      project.activeArtboard = raw.activeArtboard;
    }
    /* graph layers read other layers by id: refuse loops, say what changed */
    const notices = [];
    for (const l of project.layers) if (l.type === 'procgraph') for (const r of StudioProc.refsOf(l.graph)) {
      const n = l.graph.nodes.find(x => x.id === r.node), why = StudioProc.canReference(project.layers,l.id,r.layer);
      if (why) { n.params[r.param] = ''; notices.push(`"${l.name}": a node no longer reads layer ${r.layer}. ${why} Pick another layer in the node's settings.`); }
      else if (!project.layers.some(x => x.id === r.layer) && !(n.type === 'image' || n.type === 'video')) notices.push(`"${l.name}": a node points at a layer that is not in this project. Pick another layer in the node's settings.`);
    }
    Object.defineProperty(project,'notices',{value:[...notices,...project.layers.flatMap(l => l.type === 'procgraph' ? (l.graph.notices || []).map(x => `"${l.name}": ${x.text}`) : [])],enumerable:false,writable:true,configurable:true});
    project.layers = repairGroups(project.layers);
    return project;
  }

  function connect(g, from, to) {
    if (from === to || !g.nodes.some(n => n.id === from && n.type !== 'output') ||
      !g.nodes.some(n => n.id === to && n.type !== 'source')) return false;
    const edges = g.edges.filter(e => e.to !== to);
    for (let cursor = from; cursor;) {
      if (cursor === to) return false;
      cursor = edges.find(e => e.to === cursor)?.from;
    }
    g.edges = [...edges,{from,to}];
    return true;
  }

  function pipeline(g) {
    const effects = [];
    let cursor = 'output';
    while (cursor !== 'source') {
      cursor = g.edges.find(e => e.to === cursor)?.from;
      if (!cursor) return null;
      if (cursor !== 'source') effects.unshift(g.nodes.find(n => n.id === cursor));
    }
    return effects;
  }

  function history(limit = 2.4e8) {
    const past = [], future = [];
    return {
      get canUndo() { return past.length > 0; },
      get canRedo() { return future.length > 0; },
      push(before) {
        past.push(before);
        if (past.length > 50) past.shift();
        /* retouched pictures are heavy: keep as many steps as fit, never fewer than the last six */
        const heavy = new Set(); let size = 0;
        for (let i = past.length-1; i >= 0; i--) { for (const l of past[i]?.doc?.layers || []) for (const s of [l.src,l.mask?.src]) if (typeof s === 'string' && !heavy.has(s)) { heavy.add(s); size += s.length; } if (size > limit && past.length-i > 6) { past.splice(0,i+1); break; } }
        future.length = 0;
      },
      step(direction,current) {
        const [from,to] = direction === 'undo' ? [past,future] : [future,past];
        if (!from.length) return null;
        to.push(current);
        return from.pop();
      },
      clear() { past.length = 0; future.length = 0; }
    };
  }

  /* Clip to layer: an adjustment layer may carry `clip: <layer id>`. It then affects only the pixels the target layer paints, weighted by the
     target's alpha. The link is by stable id, so reordering never retargets it. Targets must be picture layers: an adjustment, a group or the
     layer itself is refused, which also rules out cycles (an adjustment is never a target, so no clip can lead back to itself). */
  const CLIP_REFUSE = {adjustment:'Clip to a picture layer, not another adjustment.',group:'Clip to a layer inside the group, not the group itself.',crt:'Clip to a picture layer, not an effect.'};
  function clipRefusal(layers,adj,targetId) {
    const t = layers.find(x => x.id === targetId);
    if (!adj || adj.type !== 'adjustment') return 'Only an adjustment layer can be clipped.';
    if (!t) return 'That layer is gone.';
    if (t.id === adj.id) return 'A layer cannot be clipped to itself.';
    return CLIP_REFUSE[t.type] || '';
  }
  /* what a clipped adjustment does right now: 'none' (not clipped), 'ok', 'missing' (target deleted), 'hidden' (target, or its group, hidden or fully transparent) */
  function clipState(layers,adj,time = 0) {
    if (!adj?.clip) return 'none';
    const t = layers.find(x => x.id === adj.clip);
    if (!t || clipRefusal(layers,adj,adj.clip)) return 'missing';
    if (!t.opacity || !reveals(layers,t) || (t.dur !== undefined && t.start !== undefined && !(time >= t.start && time < t.start+t.dur))) return 'hidden';
    return 'ok';
  }
  /* Picture clipping is a separate, nondestructive alpha link, not an adjustment clip
     or a replacement for an existing painted/vector mask. A base is strictly below
     the clipped picture in the same group. Invalid/reordered/missing links fail closed;
     an existing link never silently retargets itself. */
  const pictureClippable = l => !!l && !['adjustment','group','crt','background'].includes(l.type);
  function pictureClipRefusal(layers,l,targetId) {
    if (!pictureClippable(l)) return 'Select a picture or shape first.';
    const i = layers.findIndex(x => x.id === l.id), j = layers.findIndex(x => x.id === targetId);
    if (i < 0) return 'The clipped layer is missing.';
    if (j < 0) return 'The clipping base is missing.';
    if (i === j) return 'A layer cannot clip to itself.';
    if (j <= i) return 'The clipping base must be below this layer.';
    const t = layers[j];
    if (CLIP_REFUSE[t.type]) return CLIP_REFUSE[t.type];
    if ((t.group || '') !== (l.group || '')) return 'The clipping base must be in the same group.';
    return '';
  }
  function pictureClipBelow(layers,l) {
    const i = layers.findIndex(x => x.id === l?.id), t = layers[i+1];
    if (i < 0 || !t || pictureClipRefusal(layers,l,t.id)) return null;
    /* A stack of adjacent clipped pictures shares the same underlying base. */
    let base = t;
    while (base.pictureClip && !pictureClipRefusal(layers,base,base.pictureClip)) {
      base = layers.find(x => x.id === base.pictureClip);
    }
    return pictureClipRefusal(layers,l,base.id) ? null : base;
  }
  function pictureClipState(layers,l,time = 0) {
    if (!l?.pictureClip) return 'none';
    if (pictureClipRefusal(layers,l,l.pictureClip)) return 'missing';
    const t = layers.find(x => x.id === l.pictureClip);
    if (!opacityAt(t,time) || !reveals(layers,t) ||
        (t.dur !== undefined && t.start !== undefined && !(time >= t.start && time < t.start+t.dur))) return 'hidden';
    const state = pictureClipState(layers,t,time);
    return state === 'none' ? 'ok' : state;
  }
  /* Exporting only a clipped layer still needs its base for coverage. Such
     dependencies participate in the compositor, but contribute no own pixels. */
  function pictureClipRenderList(all,chosen) {
    const use = new Map(chosen.map(l => [l.id,l]));
    for (const l of chosen) {
      let owner = l;
      while (owner.pictureClip && !pictureClipRefusal(all,owner,owner.pictureClip)) {
        const t = all.find(x => x.id === owner.pictureClip);
        if (!use.has(t.id)) {
          use.set(t.id,{...t,__clipOnly:true,visible:reveals(all,t)});
        }
        owner=t;
      }
    }
    return all.filter(l => use.has(l.id)).map(l => use.get(l.id));
  }
  return {pictureClippable,pictureClipRefusal,pictureClipBelow,pictureClipState,pictureClipRenderList,keyTick,cleanOpacityKeys,localKeyTime,keyValue,opacityAt,copyLayers,selectableLayers,solidFill,matchingFill,inverseSelection,clipRefusal,clipState,repairGroups,parentsOf,familyOf,reveals,maxPixels,sizes,ratios,minSize,maxSize,validSize,dimensions,ratioName,labels,create,layer,sceneLayer,normalize,copy,clamp,id,history,connect,pipeline,outputConnected:g => pipeline(g) !== null};
})();
