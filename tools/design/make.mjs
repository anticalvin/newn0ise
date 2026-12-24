/* "n0 make": one JSON recipe that chains Lab sketches, 3D models, Effects looks, pictures and a Studio layout, as a still or an MP4.
     {"size":"4:5","seconds":4,"steps":[
        {"id":"back","sketch":"flow","params":{"hue":20}},
        {"id":"ring","model":"torus(1, 0.32) | rot(x=60)","look":"chrome"},
        {"id":"mix","stack":["back",{"from":"ring","scale":0.9}]},
        {"id":"print","effect":["newsprint"]} ]}
   A step without "on" works on the step before it. Checked here in Node with plain-language errors, drawn by make-page.js in a local headless Chrome.
   Nothing is uploaded; sketches run without network or page access. */
import {readFileSync} from 'node:fs';
import zlib from 'node:zlib';
import {launch} from '../cdp.mjs';
import {check,model,functions,toGLB} from '../../src/model/agent.js';
import {EXAMPLES} from '../../src/model/examples.js';
import {REGISTRY} from '../../src/model/parts.js';
import {MODS,strict} from '../../src/modstack.js';
import {GENS} from '../../src/meshgen.js';

const root = new URL('../../',import.meta.url), read = f => readFileSync(new URL(f,root),'utf8');
export const bad = (msg,code = 'invalid') => { throw Object.assign(Error(msg),{design:true,code}); };
const once = f => { let v; return () => v ??= f(); };
const LOOKS = ['own','clay','chrome','gold','black','plastic','glass','rubber'];
const SIZES = {'1:1':[1080,1080],'4:5':[1080,1350],'9:16':[1080,1920],'16:9':[1920,1080],'3:4':[1080,1440],'4:3':[1440,1080]};
const BLENDS = ['source-over','multiply','screen','overlay','lighten','darken','lighter','difference','exclusion','soft-light','hard-light','color-dodge','color-burn','luminosity','color','hue','saturation'];

/* everything a step can name, read from the same files the site uses */
export const library = once(() => {
  const src = read('src/lab-page.js'), cut = src.indexOf('\nlet specs='); if (cut < 0) throw Error('src/lab-page.js: the sketch list was not found.');
  const lab = new Function('location',src.slice(0,cut)+'\nreturn {presets,LABELS,PHOTO};')({hash:''}), w = {}; new Function('window',read('src/lab-sketches-more.js'))(w);
  const more = w.labMoreSketches, sketches = new Map(Object.entries({...lab.presets,...more.presets}).map(([id,code]) => [id,{id,name:lab.LABELS[id] || more.labels[id] || id,family:more.groups.find(g => g[1].includes(id))?.[0] || 'Studies',picture:/\b(lum|px)\s*\(/.test(code),code}]));
  const effects = new Map(new Function(read('studio-app/effect-catalog.js')+'\nreturn StudioEffectCatalog;')().filter(e => !e.id.startsWith('hw:')).map(e => [e.id,e]));
  const models = new Map([...EXAMPLES,...REGISTRY].map(m => [m.id,m]));
  return {sketches,effects,models};
});
/* one search over all of it: what an agent calls first */
export function find(words = '',{kind,limit = 40} = {}) {
  const L = library(), q = String(words).toLowerCase().split(/\s+/).filter(Boolean), out = [];
  const add = (k,id,name,family,about,extra) => { if (kind && kind !== k) return; const own = (id+' '+name).toLowerCase(), all = own+' '+(family+' '+about).toLowerCase(); if (!q.every(w => all.includes(w))) return; out.push({kind:k,id,name,family,about,...extra,rank:q.reduce((n,w) => n+(own.includes(w) ? 2 : 1),0)}); };
  for (const e of L.effects.values()) add('effect',e.id,e.name,e.family || '',e.about || '',{params:e.params.map(p => p.t === 'color' ? `${p.k}=#rrggbb` : `${p.k}=${p.min}..${p.max} (${p.def})`)});
  for (const s of L.sketches.values()) add('sketch',s.id,s.name,s.family,s.picture ? 'reads a picture: set "on"' : 'p5 sketch',{});
  for (const m of L.models.values()) add('model',m.id,m.title || m.name || m.id,'3D part',m.about || '',{});
  return out.sort((a,b) => b.rank-a.rank).slice(0,limit).map(({rank,...x}) => x);
}
const near = (id,keys) => { const s = String(id).toLowerCase().replace(/[^a-z0-9]/g,''), hit = [...keys].filter(k => { const t = k.toLowerCase(); return t.includes(s) || s.includes(t) || (t[0] === s[0] && [...s].filter(c => t.includes(c)).length >= s.length-1 && Math.abs(t.length-s.length) < 3); }).slice(0,4); return hit.length ? ` Did you mean ${hit.join(', ')}?` : ''; };
const num = (v,name,lo,hi,def) => { if (v === undefined) return def; if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) bad(`${name} must be a number from ${lo} to ${hi}.`); return v; };
const colour = (v,name) => { if (v === undefined) return undefined; if (!/^#[0-9a-f]{6}$/i.test(v)) bad(`${name} must be a colour such as #ff8800.`); return v; };

const PRIMS = ['cube','sphere','cylinder','cone','torus','plane'], xyz = (v,name,def,lo = -1000,hi = 1000) => { if (v === undefined) return def; if (!Array.isArray(v) || v.length !== 3) bad(`${name} must be [x,y,z].`); return v.map(n => num(n,name,lo,hi)); };
const script = (src,where,L) => { const part = L.models.get(src), code = part ? part.script ?? part.code ?? part.src : src; if (typeof code !== 'string' || !code.trim() || code.length > 20000) bad(`${where}: model must be a part name or a script of up to 20000 characters.`); if (!part && !/[(|]/.test(code)) bad(`${where}: "${code.slice(0,40)}" is not a 3D part or a model script.${near(code,L.models.keys())}`); const m = model(code); if (!m.ok) bad(`${where}: the model script has a problem. ${(check(code,{render:false}).errors || []).slice(0,3).map(e => `Line ${e.line}: ${e.message}${e.hint ? ' '+e.hint : ''}`).join(' ')}`); return Buffer.from(toGLB(m._result)).toString('base64'); };
/* the objects of a scene step: one of make, shape, model or scatter, then modifiers, place and material */
function objects(list,where,L) {
  if (!Array.isArray(list) || !list.length || list.length > 40) bad(`${where}: scene lists 1 to 40 objects.`);
  const names = new Map(), set = (d,g,w) => { try { return strict(d,g,w); } catch (e) { bad(e.message); } };
  return list.map((s,i) => {
    const w = `${where}, object ${i+1}`, kinds = ['make','shape','model','scatter'].filter(k => s?.[k] !== undefined); if (kinds.length !== 1) bad(`${w}: give exactly one of make, shape, model or scatter.`);
    const known = ['name','params','modify','at','turn','scale','size','color','look','roughness','metalness','shade','hidden','animate',...kinds], odd = Object.keys(s).find(k => !known.includes(k)); if (odd) bad(`${w}: "${odd}" is not a setting. Use ${known.slice(0,-1).join(', ')}.`);
    const o = {name:String(s.name ?? kinds[0]+(i+1)),modify:[],animate:[],at:xyz(s.at,`${w}: at`,[0,0,0]),turn:xyz(s.turn,`${w}: turn`,[0,0,0],-3600,3600),scale:num(s.scale,`${w}: scale`,.001,1000,1),size:s.size === undefined ? undefined : xyz(s.size,`${w}: size`,null,.001,1000),color:colour(s.color,`${w}: color`),look:s.look ?? 'own',roughness:num(s.roughness,`${w}: roughness`,0,1),metalness:num(s.metalness,`${w}: metalness`,0,1),shade:{auto:32,flat:0,smooth:180}[s.shade ?? 'auto'],hidden:!!s.hidden};
    if (names.has(o.name)) bad(`${w}: the name "${o.name}" is used twice.`); if (!LOOKS.includes(o.look)) bad(`${w}: look must be ${LOOKS.join(', ')}.`); if (o.shade === undefined) bad(`${w}: shade must be auto, flat or smooth.`);
    if (s.make !== undefined) { const G = Object.hasOwn(GENS,s.make) ? GENS[s.make] : bad(`${w}: there is no shape "${s.make}".${near(s.make,Object.keys(GENS))} Shapes: ${Object.keys(GENS).join(', ')}.`), {points,rings,...rest} = s.params || {}; o.make = s.make; o.params = set(G.params,rest,`${w}: ${s.make}`); const pts = (v,n,lo,hi) => { if (!Array.isArray(v) || v.length < lo || v.length > hi || !v.every(p => Array.isArray(p) && p.length >= n && p.every(Number.isFinite))) bad(`${w}: ${s.make} needs ${lo} to ${hi} points of ${n} numbers.`); return v; }; if (s.make === 'path') o.params.points = pts(points,3,2,400); if (s.make === 'lathe' && points !== undefined) o.params.points = pts(points,2,2,400); if (s.make === 'logo') { if (!Array.isArray(rings) || !rings.length || rings.length > 300) bad(`${w}: logo needs rings, a list of outlines.`); o.params.rings = rings.map(r => pts(r,2,3,4000)); } }
    else if (s.shape !== undefined) { if (!PRIMS.includes(s.shape)) bad(`${w}: shape must be ${PRIMS.join(', ')}.`); o.shape = s.shape; }
    else if (s.model !== undefined) o.glb = script(s.model,w,L);
    else { const a = s.scatter || {}, who = (k) => names.has(a[k]) ? a[k] : bad(`${w}: scatter needs ${k}, the name of an earlier object.${names.size ? ' Earlier: '+[...names.keys()].join(', ')+'.' : ''}`); o.scatter = {on:who('on'),item:who('item'),count:Math.round(num(a.count,`${w}: count`,1,2000,60)),seed:num(a.seed,`${w}: seed`,0,1e6,1)|0,scale:num(a.scale,`${w}: scale`,.001,2,.15),vary:num(a.vary,`${w}: vary`,0,.95,.4),align:a.align !== false,sink:num(a.sink,`${w}: sink`,-1,1,0)}; }
    const mods = s.modify === undefined ? [] : [].concat(s.modify); if (mods.length > 24) bad(`${w}: up to 24 modifiers.`);
    o.modify = mods.map((m,k) => { const e = typeof m === 'string' ? {t:m} : m, t = e?.t; if (!Object.hasOwn(MODS,t)) bad(`${w}: there is no modifier "${t}".${near(t,Object.keys(MODS))} Modifiers: ${Object.keys(MODS).join(', ')}.`); const {t:_,p,on,...flat} = e; return {t,on:on !== false,p:set(MODS[t].params,{...flat,...(p || {})},`${w}, ${t}`)}; });
    /* "0.angle":[0,360] moves a modifier's setting, "depth":[.1,1] a made shape's */
    for (const [key,v] of Object.entries(s.animate || {})) { const m = /^(\d+)\.(\w+)$/.exec(key), step = m ? +m[1] : undefined, k = m ? m[2] : key, defs = m ? o.modify[step] && MODS[o.modify[step].t].params : o.make && GENS[o.make].params, d = defs && defs.find(q => q.k === k && q.type === 'num'); if (!d) bad(`${w}: animate "${key}" does not match a number setting. Use "0.angle" for the first modifier, or a setting of a made shape.`); if (!Array.isArray(v) || v.length < 2) bad(`${w}: animate "${key}" must be [from,to] or [from,to,"loop"].`); const [from,to] = v.slice(0,2).map(n => num(n,`${w}: ${key}`,d.min,d.max)); o.animate.push({step,key:k,from,to,ease:v[2] === 'loop' ? 'loop' : 'linear',whole:d.step >= 1}); }
    names.set(o.name,o); return o;
  });
}

/* recipe -> checked steps with every default filled in */
export function plan(r,{pictures = {}} = {}) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) bad('A recipe is an object with steps.');
  if (!Array.isArray(r.steps) || !r.steps.length || r.steps.length > 24) bad('steps must list 1 to 24 steps.');
  const [W,H] = Array.isArray(r.size) ? r.size : SIZES[r.size ?? '4:5'] || bad(`size must be ${Object.keys(SIZES).join(', ')} or [width,height].`);
  for (const v of [W,H]) if (!Number.isInteger(v) || v < 64 || v > 2160 || v%2) bad('width and height must be even whole numbers from 64 to 2160.');
  const seconds = num(r.seconds,'seconds',0,20,0), fps = num(r.fps,'fps',6,60,24), seed = num(r.seed,'seed',0,1e9,7)|0, L = library(), seen = new Map(), steps = [];
  if (!Number.isInteger(fps)) bad('fps must be a whole number.');
  if (seconds && Math.round(seconds*fps) > 600) bad('A movie can have up to 600 frames. Lower seconds or fps.');
  r.steps.forEach((s,i) => {
    const where = `Step ${i+1}`, kinds = ['sketch','model','scene','effect','picture','stack'].filter(k => s?.[k] !== undefined);
    if (kinds.length !== 1) bad(`${where}: give exactly one of sketch, model, scene, effect, picture or stack.`);
    const kind = kinds[0], id = s.id ?? kind+(i+1), prev = steps.at(-1)?.id; if (!/^[a-z0-9][a-z0-9_-]{0,39}$/i.test(id)) bad(`${where}: id "${id}" may only use letters, numbers, - and _.`);
    if (seen.has(id)) bad(`${where}: the id "${id}" is used twice.`);
    const ref = v => seen.has(v) ? v : bad(`${where}: there is no earlier step called "${v}".${seen.size ? ' Earlier steps: '+[...seen.keys()].join(', ')+'.' : ''}`);
    const o = {id,kind};
    if (kind === 'sketch') {
      const known = L.sketches.get(s.sketch); if (!known && !/\bfunction\s+(setup|draw)\b|\b(setup|draw)\s*=/.test(s.sketch)) bad(`${where}: "${String(s.sketch).slice(0,40)}" is not a Lab sketch, and it is not p5 code with setup() or draw().${near(s.sketch,L.sketches.keys())}`);
      if (String(s.sketch).length > 20000) bad(`${where}: sketch code can be up to 20000 characters.`);
      o.code = known ? known.code : s.sketch; o.params = {}; for (const [k,v] of Object.entries(s.params || {})) o.params[k] = num(v,`${where}: ${k}`,-1e6,1e6);
      o.frames = Math.round(num(s.frames,`${where}: frames`,1,600,90)); if (s.on !== undefined) o.on = ref(s.on); o.label = known?.name || 'p5 code';
    } else if (kind === 'model') {
      const part = L.models.get(s.model), script = part ? part.script ?? part.code ?? part.src : s.model; if (typeof script !== 'string' || !script.trim() || script.length > 20000) bad(`${where}: model must be a part name or a script of up to 20000 characters.`);
      if (!part && !/[(|]/.test(script)) bad(`${where}: "${script.slice(0,40)}" is not a 3D part or a model script.${near(script,L.models.keys())}`);
      const m = model(script); if (!m.ok) { const c = check(script,{render:false}); bad(`${where}: the model script has a problem. ${(c.errors || []).slice(0,3).map(e => `Line ${e.line}: ${e.message}${e.hint ? ' '+e.hint : ''}`).join(' ')}`); }
      const look = s.look ?? 'own'; if (!LOOKS.includes(look)) bad(`${where}: look must be ${LOOKS.join(', ')}.`);
      Object.assign(o,{glb:Buffer.from(toGLB(m._result)).toString('base64'),look,color:colour(s.color,`${where}: color`),background:s.background === 'transparent' ? 'transparent' : colour(s.background,`${where}: background`) ?? 'transparent',yaw:num(s.yaw,`${where}: yaw`,-360,360,35),pitch:num(s.pitch,`${where}: pitch`,-85,85,undefined),zoom:num(s.zoom,`${where}: zoom`,.2,6,1.15),fov:num(s.fov,`${where}: fov`,10,90,28),turns:num(s.turns,`${where}: turns`,-10,10,1),exposure:num(s.exposure,`${where}: exposure`,.1,4,1),shadow:s.shadow !== false,label:part?.id || 'script'});
      o.cutout = o.background === 'transparent';
    } else if (kind === 'scene') {
      const look = 'own'; o.objects = objects(s.scene,where,L);
      Object.assign(o,{look,background:s.background === 'transparent' ? 'transparent' : colour(s.background,`${where}: background`) ?? 'transparent',yaw:num(s.yaw,`${where}: yaw`,-360,360,35),pitch:num(s.pitch,`${where}: pitch`,-85,85,undefined),zoom:num(s.zoom,`${where}: zoom`,.2,6,1.15),fov:num(s.fov,`${where}: fov`,10,90,28),turns:num(s.turns,`${where}: turns`,-10,10,1),exposure:num(s.exposure,`${where}: exposure`,.1,4,1),shadow:s.shadow !== false}); if (s.turns === undefined && o.objects.some(q => q.animate.length)) o.turns = 0;
      o.cutout = o.background === 'transparent'; o.label = o.objects.map(q => q.name).slice(0,5).join(', ');
    } else if (kind === 'effect') {
      o.on = s.on !== undefined ? ref(s.on) : prev ?? bad(`${where}: an effect needs a picture. Put a sketch, model or picture step before it.`);
      const list = Array.isArray(s.effect) ? s.effect : [s.effect]; if (!list.length || list.length > 8) bad(`${where}: use 1 to 8 effects.`);
      o.chain = list.map(x => { const e = typeof x === 'string' ? {id:x,...(list.length === 1 ? {params:s.params,strength:s.strength} : {})} : x, d = L.effects.get(e?.id); if (!d) bad(`${where}: there is no effect "${e?.id}".${near(e?.id,L.effects.keys())} Search with: find.`);
        const params = {}; for (const [k,v] of Object.entries(e.params || {})) { const p = d.params.find(q => q.k === k) || bad(`${where}: ${d.name} has no setting "${k}". It has ${d.params.map(q => q.k).join(', ')}.`); params[k] = p.t === 'color' ? colour(v,`${where}: ${k}`) : num(typeof v === 'boolean' ? +v : v,`${where}: ${k}`,p.min ?? 0,p.max ?? (p.opts ? p.opts.length-1 : 1)); }
        return {id:d.id,params,strength:num(e.strength,`${where}: strength`,0,100,100)}; });
      o.cutout = s.cutout ?? !!seen.get(o.on).cutout; o.label = o.chain.map(e => e.id).join(' + ');
    } else if (kind === 'picture') {
      const p = pictures[s.picture] ?? (/^data:image\/(png|jpeg|webp);base64,/.test(s.picture) ? s.picture : null); if (!p) bad(`${where}: the picture "${String(s.picture).slice(0,60)}" was not given.`);
      o.src = p; o.fit = s.fit === 'contain' ? 'contain' : 'cover'; o.cutout = o.fit === 'contain' || !!s.cutout; o.label = 'picture';
    } else {
      if (!Array.isArray(s.stack) || !s.stack.length || s.stack.length > 12) bad(`${where}: stack lists 1 to 12 earlier steps, bottom first.`);
      o.layers = s.stack.map(l => { const e = typeof l === 'string' ? {from:l} : l; if (e.blend && !BLENDS.includes(e.blend)) bad(`${where}: blend must be one of ${BLENDS.join(', ')}.`); return {from:ref(e.from),blend:e.blend,opacity:num(e.opacity,`${where}: opacity`,0,100,100),scale:num(e.scale,`${where}: scale`,.01,20,1),x:num(e.x,`${where}: x`,-2,3,.5),y:num(e.y,`${where}: y`,-2,3,.5)}; });
      o.background = colour(s.background,`${where}: background`); o.cutout = !o.background && o.layers.every(l => seen.get(l.from).cutout); o.label = o.layers.map(l => l.from).join(' + ');
    }
    seen.set(id,o); steps.push(o);
  });
  return {steps,width:W,height:H,seed,seconds,fps};
}

const PAGE = '/__n0make', HTML = `<!doctype html><meta charset=utf-8><title>n0 make</title><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><body style="margin:0"><script type="module" src="/tools/design/make-page.js"></script>`;
/* a local Chrome kept open between jobs; one job at a time. No Playwright needed: any installed Chrome works (or set CHROME).
   Uses the graphics card on Mac and Windows; N0_SOFTWARE=1 (and Linux servers) draws in software, slower but the same picture. */
export function createMaker() {
  let make, studio, queue = Promise.resolve();
  const browser = () => launch({width:1280,height:900,gl:process.env.N0_SOFTWARE || process.platform === 'linux' ? 'swiftshader' : 'gpu',request:(q,r) => { if (q.url !== PAGE) return false; r.writeHead(200,{'content-type':'text/html'}); r.end(HTML); return true; }}).catch(e => bad(e.message,'unavailable'));
  const line = f => (queue = queue.catch(() => {}).then(f));
  const png = u => Buffer.from(u.split(',')[1],'base64');
  return {
    draw:(p,want = [p.steps.at(-1).id]) => line(async () => {
      if (!make) { make = await browser(); if (!await make.open(PAGE,'!!window.n0make')) { const why = make.errors[0]; make.close(); make = null; throw Error('The drawing page did not start. '+(why || 'Run npm ci first.')); } }
      const raw = await make.eval(`window.n0make(${JSON.stringify({...p,want})})`,600000); let r; try { r = JSON.parse(raw); } catch { throw Error(String(raw).slice(0,300)); }
      if (r.error) bad(r.error);
      return {images:Object.fromEntries(Object.entries(r.images).map(([k,v]) => [k,png(v)])),glb:r.glb ? Buffer.from(r.glb,'base64') : null,movie:r.movie ? Buffer.from(r.movie.slice(r.movie.indexOf(',')+1),'base64') : null};
    }),
    /* a Studio project drawn by Studio itself (the same path as render.mjs) */
    studio:(project,{max = 0} = {}) => line(async () => {
      if (!studio) { studio = await browser(); if (!await studio.open('/studio-app.html','!!window.n0iseStudio?.open')) { studio.close(); studio = null; throw Error('Studio did not start.'); } }
      const raw = await studio.eval(`(async()=>{try{const S=window.n0iseStudio,max=${+max || 0};await S.open(${JSON.stringify(project)});let u=await S.png();if(max){const i=new Image();i.src=u;await i.decode();const k=Math.min(1,max/Math.max(i.width,i.height));if(k<1){const c=document.createElement('canvas');c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(i,0,0,c.width,c.height);u=c.toDataURL('image/png')}}return JSON.stringify({u,w:await S.audit()})}catch(e){return JSON.stringify({error:String(e.message||e)})}})()`);
      const r = JSON.parse(raw); if (r.error) throw Error(r.error); return {png:png(r.u),warnings:r.w};
    }),
    close() { make?.close(); studio?.close(); make = studio = null; }
  };
}
/* recipe -> files' bytes. With "layout" (Studio commands), step ids become image assets and the result is an editable Studio project. */
export async function runRecipe(recipe,{maker,agent,pictures,glb} = {}) {
  const p = plan(recipe,{pictures}), layout = recipe.layout; if (layout !== undefined && (!Array.isArray(layout) || layout.length > 60)) bad('layout must be a list of up to 60 Studio commands.');
  if (layout && !agent) bad('layout is not available here.','unavailable');
  if (layout && p.seconds) bad('layout makes a still design. Leave out seconds, or leave out layout.');
  if (glb) { const solid = p.steps.filter(s => s.kind === 'scene' || s.kind === 'model').at(-1); if (!solid) bad('A .glb needs a scene or model step.'); p.glb = solid.id; p.seconds = 0; }
  const last = p.steps.at(-1).id, used = layout ? [...new Set(layout.filter(c => c?.tool === 'image.add').map(c => c.args?.asset))] : [], ids = new Set(p.steps.map(s => s.id));
  for (const u of used) if (!ids.has(u)) bad(`layout: image.add asks for "${u}", which is not a step. Steps: ${[...ids].join(', ')}.`);
  const want = [...new Set([last,...used,...(recipe.keep || []).filter(k => ids.has(k))])], out = await maker.draw(p,want);
  const result = {width:p.width,height:p.height,seconds:p.seconds,steps:p.steps.map(s => ({id:s.id,kind:s.kind,uses:s.label})),png:out.images[last],images:out.images,movie:out.movie,glb:out.glb};
  if (glb) return result;
  if (layout) {
    const r = await agent.tools.n0ise_studio_apply({canvas:{width:p.width,height:p.height},background:recipe.background,commands:layout,assets:Object.fromEntries(used.map(u => [u,{base64:out.images[u].toString('base64')}]))});
    const {_png,...design} = r; result.design = design; result.png = _png;
  }
  return result;
}
export const deflate = b => zlib.deflateSync(b);
export {functions};
