'use strict';
/* STUDIO TOOL REGISTRY: one machine-readable list of everything an assistant (or a person using the command search) can do to a Studio project,
   and one function that does it. No DOM: it works on the project JSON (.n0studio.json), so the browser, the design server and the tests share it.

     StudioRegistry.describe()                 -> {registry:1, tools:[{name,title,group,summary,description,params,required,target,example}], enums}
     StudioRegistry.run(project, commands, ctx) -> {project, results:[{tool,ok,layer?,...}], changed:[layerIds]}   (all or nothing; throws a message that says what to fix)

   A command is {tool:'text.add', args:{...}}. Layer tools take args.layer (a layer id). Positions are canvas pixels from the top-left, x,y = the layer's centre.
   Adjustment tools (adjust.*) are generated from StudioAdjust, so a new adjustment shows up here with no extra work.
   Depends on: adjust.js, layerfx.js, blend.js, fonts.js, document.js (and curves/looks/lutlib/graph-model/procgraph that those load). */
const StudioRegistry = (() => {
  const VERSION = 1, MAX_COMMANDS = 60, MAX_LAYERS = 120;
  const D = StudioDocument, A = StudioAdjust, FX = StudioLayerFx, B = StudioBlend, F = StudioFonts;
  const ID = /^[a-z0-9][a-z0-9_-]{1,39}$/, HEX = /^#[0-9a-f]{6}$/i;
  const fail = msg => { const e = Error(msg); e.design = true; e.code = 'invalid'; throw e; };
  const clone = v => JSON.parse(JSON.stringify(v));
  const round = v => Math.round(v*100)/100;
  const num = (v,what,min,max) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) fail(`${what} must be a number from ${min} to ${max}.`); return v; };
  const hex = (v,what) => { if (typeof v !== 'string' || !HEX.test(v)) fail(`${what} must be a #rrggbb colour.`); return v.toLowerCase(); };
  const BLENDS = () => B.modes.map(m => m.id);
  const SHAPES = typeof StudioKit !== 'undefined' ? Object.keys(StudioKit.SHAPES) : ['rectangle','ellipse','triangle'];
  const EFFECTS = FX.KEYS || ['shadow','glow','stroke','overlay'];

  /* ---- parameter specs: {type,min,max,default,enum,description} -> checked values ---- */
  const P = {
    layer: {type:'string',description:'Id of the layer to change (see the layer list; ids are stable).'},
    id: {type:'string',pattern:'^[a-z0-9][a-z0-9_-]{1,39}$',description:'Optional id for the new layer (a-z 0-9 _ -, 2-40 characters). Generated when left out.'},
    name: {type:'string',maxLength:80,description:'Layer name shown in the layer list.'},
    x: {type:'number',minimum:-32768,maximum:32768,description:'Centre, in canvas pixels from the left edge. Default: the middle.'},
    y: {type:'number',minimum:-32768,maximum:32768,description:'Centre, in canvas pixels from the top edge. Default: the middle.'},
    colour: d => ({type:'string',pattern:'^#[0-9a-fA-F]{6}$',default:d,description:'Colour as #rrggbb.'})
  };
  function check(spec,args,tool) {
    const out = {};
    for (const [k,s] of Object.entries(spec)) {
      let v = args[k];
      if (v === undefined || v === null) { if (s.required) fail(`${tool}: "${k}" is required.`); if (s.default !== undefined) out[k] = s.default; continue; }
      const at = `${tool}.${k}`;
      if (s.type === 'number' || s.type === 'integer') { num(v,at,s.minimum ?? -1e9,s.maximum ?? 1e9); if (s.type === 'integer' && !Number.isInteger(v)) fail(`${at} must be a whole number.`); out[k] = v; }
      else if (s.type === 'boolean') { if (typeof v !== 'boolean') fail(`${at} must be true or false.`); out[k] = v; }
      else if (s.type === 'string') {
        if (typeof v !== 'string') fail(`${at} must be text.`);
        if (s.enum && !s.enum.includes(v)) fail(`${at} must be one of ${s.enum.slice(0,40).join(', ')}${s.enum.length > 40 ? ', …' : ''}.`);
        if (s.maxLength && v.length > s.maxLength) fail(`${at} is longer than ${s.maxLength} characters.`);
        if (s.minLength && v.length < s.minLength) fail(`${at} cannot be empty.`);
        if (s.pattern && !new RegExp(s.pattern).test(v)) fail(`${at} is not in the right form (${s.description || s.pattern}).`);
        out[k] = /^#[0-9a-f]{6}$/i.test(v) && s.pattern?.includes('0-9a-fA-F') ? v.toLowerCase() : v;
      } else if (s.type === 'array') {
        if (!Array.isArray(v)) fail(`${at} must be a list.`);
        if (s.minItems && v.length < s.minItems) fail(`${at} needs at least ${s.minItems} items.`);
        if (s.maxItems && v.length > s.maxItems) fail(`${at} can have at most ${s.maxItems} items.`);
        const it = s.items?.type; if (it) v.forEach((x,i) => { if (typeof x !== it && !(it === 'object' && x && typeof x === 'object')) fail(`${at}[${i}] must be ${it === 'string' ? 'text' : 'an ' + it}.`); if (it === 'string' && s.items.maxLength && x.length > s.items.maxLength) fail(`${at}[${i}] is too long.`); });
        out[k] = v;
      } else out[k] = v;
    }
    for (const k of Object.keys(args)) if (!(k in spec) && k !== 'layer' && k !== 'id') fail(`${tool} has no parameter "${k}". It has: ${Object.keys(spec).join(', ') || 'none'}.`);
    return out;
  }
  const n = (min,max,def,description,type = 'number') => ({type,minimum:min,maximum:max,...(def !== undefined ? {default:def} : {}),description});

  /* ---- context passed to every handler ---- */
  const ctxOf = (project,assets) => {
    const [W,H] = D.dimensions(project);
    return {project,W,H,assets,
      find(id,types) { const l = project.layers.find(x => x.id === id); if (!l) fail(`There is no layer "${String(id).slice(0,40)}". Layers: ${project.layers.map(x => x.id).join(', ') || 'none'}.`); if (types && !types.includes(l.type)) fail(`Layer "${id}" is a ${l.type} layer; this tool needs ${types.join(' or ')}.`); return l; },
      newId(want,base,reserved) { const taken = id => reserved?.has(id) || project.layers.some(x => x.id === id); if (want !== undefined) { if (!ID.test(want)) fail(`Layer id "${String(want).slice(0,40)}" must be 2-40 characters of a-z, 0-9, _ or -.`); if (taken(want)) fail(`A layer "${want}" already exists.`); return want; } let i = 1, id; do id = `${base}-${i++}`; while (taken(id)); return id; },
      pos(a) { return {x:round((a.x ?? this.W/2)-this.W/2),y:round((a.y ?? this.H/2)-this.H/2)}; },
      add(l) { if (project.layers.length >= MAX_LAYERS) fail(`A project holds at most ${MAX_LAYERS} layers.`); project.layers.unshift(l); return l; }   /* Studio lists the top layer first */
    };
  };

  /* ---- the tools ---- */
  const TOOLS = [];
  const def = (name,title,group,summary,spec,run,extra = {}) => TOOLS.push({name,title,group,summary,spec,run,...extra});
  const layerCommon = a => ({...(a.opacity !== undefined ? {opacity:a.opacity} : {}),...(a.rotation !== undefined ? {rotation:a.rotation} : {}),...(a.blend ? {blend:a.blend} : {})});
  const COMMON = {opacity:n(0,100,undefined,'Opacity, percent.'),rotation:n(-360,360,undefined,'Rotation in degrees.'),blend:{type:'string',enum:null,description:'Blend mode id (see enums.blend).'},name:P.name,id:P.id};

  def('canvas.resize','Resize the canvas','Canvas','Change the artboard size in pixels (64 to 8192 per side, up to 16.7 megapixels). Layers keep their centre offsets.',
    {width:{...n(64,8192,undefined,'Width in pixels.','integer'),required:true},height:{...n(64,8192,undefined,'Height in pixels.','integer'),required:true}},
    (c,a) => { if (!D.validSize([a.width,a.height])) fail('The canvas must be 64 to 8192 pixels per side and at most 16.7 megapixels.'); c.project.ratio = 'custom'; c.project.size = [a.width,a.height]; return {size:[a.width,a.height]}; },{target:'canvas',example:{width:1080,height:1350}});
  def('canvas.rename','Name the project','Canvas','Set the project name.',{name:{...P.name,required:true}},(c,a) => { c.project.name = a.name.slice(0,120); return {name:c.project.name}; },{target:'canvas',example:{name:'Summer poster'}});
  def('background.set','Set the background colour','Canvas','Make the bottom layer a solid colour background (creates it if the project has none).',
    {fill:{...P.colour('#000000'),required:true}},
    (c,a) => { let l = c.project.layers.find(x => x.type === 'background'); if (!l) { l = D.layer('background',{id:c.newId(undefined,'background'),name:'Background'}); c.project.layers.push(l); } l.fill = a.fill; return {layer:l.id}; },{target:'canvas',example:{fill:'#111111'}});
  def('shape.add','Add a shape','Layers','Add a live shape with a fill and optional outline: rectangle, ellipse, polygon, star, ring, pie, arrow, gear, speech bubble, spiral and more. Position is the shape centre in canvas pixels. Change its own numbers (corner radius, points, sweep) with shape.edit.',
    {shape:{type:'string',enum:SHAPES,default:'rectangle',description:'Which shape.'},x:P.x,y:P.y,width:{...n(1,16384,undefined,'Width in pixels.'),required:true},height:{...n(1,16384,undefined,'Height in pixels.'),required:true},fill:{...P.colour('#ffffff')},stroke:{...P.colour(undefined),description:'Outline colour #rrggbb.'},strokeWidth:n(0,200,0,'Outline width in pixels.'),...COMMON},
    (c,a) => { const l = c.add(D.layer('shape',{id:c.newId(a.id,'shape'),name:a.name || 'Shape',...c.pos(a),shape:a.shape,width:a.width,height:a.height,fill:a.fill,stroke:a.stroke ?? a.fill,strokeWidth:a.strokeWidth || (typeof StudioKit !== 'undefined' && StudioKit.SHAPES[a.shape].open ? 6 : 0),...layerCommon(a)})); return {layer:l.id}; },{target:'new',example:{shape:'ellipse',x:540,y:600,width:700,height:700,fill:'#ff3b30'}});
  def('text.add','Add text','Layers','Add a native, editable text layer. Use \\n for line breaks (lines are left-aligned inside a box centred on x,y; use one layer per line to centre lines). Check font casing: Bebas Neue and Anton are all-caps.',
    {text:{type:'string',minLength:1,maxLength:500,required:true,description:'The words.'},font:{type:'string',enum:null,default:'Inter',description:'A Studio font (see enums.font).'},fontSize:n(8,600,64,'Size in pixels.'),fontWeight:n(100,900,undefined,'Weight 100-900 (must exist for the font).'),fill:P.colour('#ffffff'),x:P.x,y:P.y,...COMMON},
    (c,a) => { if (a.fontWeight !== undefined) { const w = Math.round(a.fontWeight/100)*100; if (!F.weights(a.font).includes(w)) fail(`${a.font} has no weight ${a.fontWeight}. It has ${F.weights(a.font).join(', ')}.`); a.fontWeight = w; }
      const l = c.add(D.layer('text',{id:c.newId(a.id,'text'),name:a.name || a.text.slice(0,24),...c.pos(a),text:a.text,font:a.font,fontSize:a.fontSize,fill:a.fill,...(a.fontWeight ? {fontWeight:a.fontWeight} : {}),...layerCommon(a)})); return {layer:l.id}; },{target:'new',example:{text:'SUMMER\\nSALE',font:'Anton',fontSize:220,fill:'#ffffff'}});
  def('text.edit','Edit text','Layers','Change the words, font, size, weight or colour of a text layer.',
    {layer:{...P.layer,required:true},text:{type:'string',minLength:1,maxLength:500,description:'New words.'},font:{type:'string',enum:null,description:'A Studio font.'},fontSize:n(8,600,undefined,'Size in pixels.'),fontWeight:n(100,900,undefined,'Weight.'),fill:P.colour(undefined)},
    (c,a) => { const l = c.find(a.layer,['text']); for (const k of ['text','font','fontSize','fill']) if (a[k] !== undefined) l[k] = a[k]; if (a.fontWeight !== undefined) { const w = Math.round(a.fontWeight/100)*100; if (!F.weights(l.font).includes(w)) fail(`${l.font} has no weight ${a.fontWeight}. It has ${F.weights(l.font).join(', ')}.`); l.fontWeight = w; } return {layer:l.id}; },{target:'layer',example:{layer:'text-1',text:'New words'}});
  def('image.add','Add an image','Layers','Place a picture that was provided as an asset (PNG, WebP or JPEG). Width sets its size; the height keeps the picture shape.',
    {asset:{type:'string',required:true,description:'Asset id given in the assets object of the request.'},x:P.x,y:P.y,width:{...n(8,16384,undefined,'Display width in pixels.'),required:true},...COMMON},
    (c,a) => { const s = c.assets?.[a.asset]; if (!s) fail(`image.add: asset "${a.asset}" was not provided. Available: ${Object.keys(c.assets || {}).join(', ') || 'none'}.`);
      const l = c.add(D.layer('image',{id:c.newId(a.id,'image'),name:a.name || a.asset,...c.pos(a),src:s.src,width:a.width,height:round(a.width*s.height/s.width),...layerCommon(a)})); return {layer:l.id}; },{target:'new',example:{asset:'photo',width:900}});
  def('layer.set','Change layer properties','Layers','Set name, opacity, blend mode, rotation, scale, visibility or lock on any layer.',
    {layer:{...P.layer,required:true},name:P.name,opacity:n(0,100,undefined,'Opacity, percent.'),blend:COMMON.blend,rotation:n(-360,360,undefined,'Degrees.'),scale:n(1,2000,undefined,'Scale, percent.'),visible:{type:'boolean',description:'Show or hide.'},locked:{type:'boolean',description:'Lock against edits in the editor.'}},
    (c,a) => { const l = c.find(a.layer); for (const k of ['name','opacity','blend','rotation','scale','visible']) if (a[k] !== undefined) l[k] = a[k]; if (a.locked !== undefined) { if (a.locked) l.locked = true; else delete l.locked; } return {layer:l.id}; },{target:'layer',example:{layer:'shape-1',opacity:60,blend:'multiply'}});
  def('layer.move','Move a layer','Layers','Move a layer to a canvas position (x,y = centre) or by an offset (dx,dy).',
    {layer:{...P.layer,required:true},x:P.x,y:P.y,dx:n(-32768,32768,undefined,'Move right by this many pixels.'),dy:n(-32768,32768,undefined,'Move down by this many pixels.')},
    (c,a) => { const l = c.find(a.layer); if (['background','adjustment'].includes(l.type)) fail(`"${l.id}" is a ${l.type} layer and cannot be moved.`);
      if (a.x === undefined && a.y === undefined && a.dx === undefined && a.dy === undefined) fail('layer.move needs x and y, or dx and dy.');
      if (a.x !== undefined) l.x = round(a.x-c.W/2); if (a.y !== undefined) l.y = round(a.y-c.H/2); if (a.dx) l.x = round(l.x+a.dx); if (a.dy) l.y = round(l.y+a.dy); return {layer:l.id,x:round(l.x+c.W/2),y:round(l.y+c.H/2)}; },{target:'layer',example:{layer:'text-1',dy:-40}});
  def('layer.resize','Resize a layer','Layers','Resize a shape (width, height), an image (width) or set the scale percent of any layer. Text size is set with text.edit fontSize.',
    {layer:{...P.layer,required:true},width:n(1,16384,undefined,'Pixels.'),height:n(1,16384,undefined,'Pixels (shapes).'),scale:n(1,2000,undefined,'Scale, percent.')},
    (c,a) => { const l = c.find(a.layer,['shape','image','text','group']); if (a.scale !== undefined) l.scale = a.scale; if (a.width !== undefined) { if (l.type === 'image') { const r = l.height/l.width; l.width = a.width; l.height = round(a.width*r); } else if (l.type === 'shape') l.width = a.width; else fail('Only shapes and images have a width.'); } if (a.height !== undefined) { if (l.type !== 'shape') fail('Only shapes take a height.'); l.height = a.height; } return {layer:l.id}; },{target:'layer',example:{layer:'shape-1',width:400,height:400}});
  def('layer.delete','Delete a layer','Layers','Remove a layer from the project.',{layer:{...P.layer,required:true}},(c,a) => { const l = c.find(a.layer); const family = D.familyOf(c.project.layers,[l.id]); c.project.layers = c.project.layers.filter(k => !family.has(k.id)); return {deleted:l.id}; },{target:'layer',example:{layer:'shape-1'}});
  def('layer.duplicate','Duplicate a layer','Layers','Copy a layer above itself. For a group, copy its members and reconnect internal references.',{layer:{...P.layer,required:true},id:P.id,dx:n(-32768,32768,0,'Offset right in pixels.'),dy:n(-32768,32768,0,'Offset down in pixels.')},
    (c,a) => {
      const l = c.find(a.layer), layers = c.project.layers, family = D.familyOf(layers,[l.id]), source = layers.filter(k => family.has(k.id));
      if (layers.length+source.length > MAX_LAYERS) fail(`A project holds at most ${MAX_LAYERS} layers.`);
      const reserved = new Set();
      const copies = D.copyLayers(source,item => {
        const base = item.id.toLowerCase().replace(/[^a-z0-9_-]/g,'-').replace(/^[^a-z0-9]+/,'').replace(/-\d+$/,'').slice(0,29) || item.type;
        const id = c.newId(item === l ? a.id : undefined,base+'-copy',reserved); reserved.add(id); return id;
      });
      for (const k of copies) { k.name = (k.name+' copy').slice(0,120); k.x += a.dx || 0; k.y += a.dy || 0; }
      layers.splice(layers.indexOf(l),0,...copies);
      return {layer:copies[0].id,...(copies.length > 1 ? {changed:copies.map(k => k.id)} : {})};
    },{target:'layer',example:{layer:'text-1',dy:80}});
  def('layer.reorder','Change stacking order','Layers','Move a layer to the top or bottom of the stack, or one step up or down. Layers above cover layers below; an adjustment affects everything below it.',
    {layer:{...P.layer,required:true},to:{type:'string',enum:['top','bottom','up','down'],required:true,description:'Where to move it.'}},
    (c,a) => { const L = c.project.layers, i = L.findIndex(x => x.id === a.layer); if (i < 0) c.find(a.layer); const [l] = L.splice(i,1); L.splice(a.to === 'top' ? 0 : a.to === 'bottom' ? L.length : a.to === 'up' ? Math.max(0,i-1) : Math.min(L.length,i+1),0,l); return {layer:l.id,index:L.indexOf(l)}; },{target:'layer',example:{layer:'text-1',to:'top'}});
  def('style.set','Layer style: shadow, glow, outline, overlay','Layer styles','Turn a non-destructive layer style on, change it, or turn it off. Shadow: color, opacity, x, y, blur. Glow: color, opacity, blur. Outline (stroke): color, opacity, width. Overlay: color, opacity.',
    {layer:{...P.layer,required:true},effect:{type:'string',enum:EFFECTS,required:true,description:'Which style.'},enabled:{type:'boolean',default:true,description:'false removes the style.'},color:P.colour(undefined),opacity:n(0,100,undefined,'Percent.'),x:n(-500,500,undefined,'Shadow offset right, pixels.'),y:n(-500,500,undefined,'Shadow offset down, pixels.'),blur:n(0,200,undefined,'Blur radius, pixels.'),width:n(0,80,undefined,'Outline width, pixels.')},
    (c,a) => { const l = c.find(a.layer,['text','shape','image','group','vector','path']); const keys = Object.keys(FX.DEFAULTS?.[a.effect] || {}); let st = FX.setEffect(l.style,a.effect,a.enabled !== false);
      if (a.enabled !== false) for (const k of ['color','opacity','x','y','blur','width']) if (a[k] !== undefined) { if (!keys.includes(k)) fail(`The ${a.effect} style has no "${k}". It has ${keys.join(', ')}.`); st = FX.setParam(st,a.effect,k,a[k]); }
      if (st) l.style = st; else delete l.style; return {layer:l.id,style:l.style || null}; },{target:'layer',example:{layer:'text-1',effect:'shadow',blur:24,opacity:50}});

  /* adjustments: one typed tool per kind, plus set */
  const adjKinds = () => A.kinds ? A.kinds() : Object.keys(A.defs);
  const adjSpec = kind => { const d = A.def(kind), s = {}; for (const p of d.params) {
      if (p.t === 'num') s[p.k] = {...n(p.min,p.max,p.def,`${p.label}${p.unit ? ' ('+p.unit+')' : ''}.`),...(p.step >= 1 ? {type:'integer'} : {})};
      else if (p.t === 'color') s[p.k] = P.colour(p.def);
      else if (p.t === 'sel') s[p.k] = {type:'string',enum:p.opts,default:p.def,description:`${p.label}.`}; }
    return s; };
  const adjParams = (kind,a) => { const given = {}; for (const [k,v] of Object.entries(a)) given[k] = v; return A.normalize(kind,given); };
  for (const kind of adjKinds()) {
    const d = A.def(kind); if (!d || d.params.some(p => !['num','color','sel'].includes(p.t))) continue;
    def('adjust.'+kind,d.label,'Adjust · '+(d.group || 'Other'),`Add a ${d.label} adjustment layer. It affects every layer below it, so keep it above what it should change. Parameters are the sliders in the Adjust tray.`,
      {...adjSpec(kind),id:P.id,name:P.name,opacity:n(0,100,undefined,'Strength: layer opacity, percent.')},
      (c,a) => { const {id,name,opacity,...p} = a; const l = c.add(D.layer('adjustment',{id:c.newId(id,kind),name:name || d.label,adj:{kind,...adjParams(kind,p)},...(opacity !== undefined ? {opacity} : {})})); return {layer:l.id}; },
      {target:'new',adjustKind:kind,example:Object.fromEntries(d.params.slice(0,1).map(p => [p.k,p.t === 'num' ? Math.round((p.min+(p.max-p.min)*.6)/(p.step || 1))*(p.step || 1) : p.def]))});
  }
  def('adjust.set','Change an adjustment layer','Adjust · Other','Change parameters of an existing adjustment layer. Only the parameters you give change.',
    {layer:{...P.layer,required:true},opacity:n(0,100,undefined,'Strength percent.'),params:{type:'object',description:'Parameter name -> value, as in the adjust.<kind> tool for that kind.'}},
    (c,a) => { const l = c.find(a.layer,['adjustment']), d = A.def(l.adj.kind); const next = {...l.adj}; for (const [k,v] of Object.entries(a.params || {})) { const p = d.params.find(q => q.k === k); if (!p) fail(`${l.adj.kind} has no parameter "${k}". It has ${d.params.map(q => q.k).join(', ')}.`); if (p.t === 'num') num(v,`params.${k}`,p.min,p.max); else if (p.t === 'color') hex(v,`params.${k}`); else if (p.t === 'sel' && !p.opts.includes(v)) fail(`params.${k} must be one of ${p.opts.join(', ')}.`); next[k] = v; }
      l.adj = {kind:l.adj.kind,...A.normalize(l.adj.kind,next)}; if (a.opacity !== undefined) l.opacity = a.opacity; return {layer:l.id}; },{target:'layer',example:{layer:'exposure-1',params:{exposure:0.5}}});

  /* extension point: later tool batches call StudioRegistry.define(...) from their own file */
  const api = {
    VERSION,
    /* a validated copy of a project (the same checks as File > Open) */
    normalize: p => D.normalize(clone(p),() => { fail('Procedural layers cannot be edited with these tools.'); }),
    blank(width,height,fill = '#111111') {
      if (!D.validSize([width,height])) fail('The canvas must be whole pixels, 64 to 8192 per side, up to 16.7 megapixels.');
      const doc = D.create('custom',false,[width,height]); doc.name = 'n0ise design'; doc.layers = [D.layer('background',{id:'background',name:'Background',fill:hex(fill,'background')})]; return api.normalize(doc);
    },
    define: def,
    kit: {n,P,fail,hex,num,round,clone,D,FX,F,MAX_LAYERS,ID},   /* what later tool files (registry-*.js) build on */
    tools: () => TOOLS,
    enums() { return {font:[...F.groups().values()].flat(),blend:BLENDS(),shape:SHAPES,adjustment:adjKinds().filter(k => TOOLS.some(t => t.name === 'adjust.'+k)),styleEffect:EFFECTS}; },
    describe() {
      const en = api.enums();
      const props = t => Object.fromEntries(Object.entries(t.spec).map(([k,s]) => { const o = {...s}; delete o.required; if (o.enum === null) o.enum = k === 'font' ? en.font : en.blend; if (o.type === 'string' && o.pattern && o.default === undefined) delete o.default; return [k,o]; }));
      return {registry:VERSION,tools:TOOLS.map(t => ({name:t.name,title:t.title,group:t.group,summary:t.summary,target:t.target || 'layer',
        params:{type:'object',additionalProperties:false,properties:{...(t.target === 'layer' ? {} : {}),...props(t)}},required:Object.entries(t.spec).filter(([,s]) => s.required).map(([k]) => k),
        ...(t.example && !t.skipExample ? {example:t.example} : {})})),enums:en,notes:'Positions are canvas pixels from the top-left; x,y = the layer centre. Layers listed top first. An adjustment affects every layer below it.'};
    },
    /* run commands on a COPY of the project; returns the normalised result or throws and changes nothing */
    run(project,commands,ctx = {}) {
      if (!Array.isArray(commands) || !commands.length) fail('commands must be a non-empty list.');
      if (commands.length > MAX_COMMANDS) fail(`Use at most ${MAX_COMMANDS} commands at once.`);
      const work = clone(project), c = ctxOf(work,ctx.assets), results = [], changed = new Set();
      for (const [i,cmd] of commands.entries()) {
        const at = `commands[${i}]`;
        if (!cmd || typeof cmd !== 'object' || typeof cmd.tool !== 'string') fail(`${at} must be {tool, args}.`);
        const t = TOOLS.find(x => x.name === cmd.tool); if (!t) fail(`${at}: unknown tool "${cmd.tool.slice(0,60)}". Call the tool list to see what exists.`);
        const args = cmd.args && typeof cmd.args === 'object' && !Array.isArray(cmd.args) ? {...cmd.args} : {};
        if (cmd.layer && args.layer === undefined) args.layer = cmd.layer;
        const spec = {}; for (const [k,s] of Object.entries(t.spec)) spec[k] = s.enum === null ? {...s,enum:k === 'font' ? api.enums().font : BLENDS()} : s;
        let r; try { const a = check(spec,args,t.name); if (a.fill && t.name !== 'adjust.set') a.fill = hex(a.fill,t.name+'.fill'); r = t.run(c,a); } catch (e) { if (e.design) e.message = `${at} (${t.name}): ${e.message}`; throw e; }
        for (const v of [r?.layer,r?.deleted,...(r?.changed || [])]) if (v) changed.add(v);
        results.push({tool:t.name,ok:true,...r});
      }
      const project2 = D.normalize(clone(work),ctx.validateDefinition || (() => { fail('Procedural layers cannot be edited with these tools.'); }));
      return {project:project2,results,changed:[...changed]};
    }
  };
  return api;
})();
if (typeof module !== 'undefined') module.exports = StudioRegistry;
