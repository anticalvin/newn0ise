/* n0 model <command>: the working loop for building detailed 3D from a terminal or an agent. No browser and no GPU. */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { check, model, functions, toGLB, toSTL, toOBJ, photoSheet, VIEWS, review, LOOKS, PATTERNS } from '../src/model/agent.js';
import { EXAMPLES } from '../src/model/examples.js';
import { REGISTRY } from '../src/model/parts.js';
import { buildBVH, closestDist } from '../src/model/bvh.js';
import { insideMesh } from '../src/model/bvh.js';
import { PHOTO_VIEW_MODES, PHOTO_MODES } from '../src/model/photo.js';
import { inspectionReport } from '../src/model/inspection.js';
import { recipeParameters, rewriteRecipeParameters, RECIPE_PARAMETER_LIMIT } from '../src/model/recipe-parameters.js';
import { writeTiledPhoto } from './model-tile-png.mjs';
import { modelDiff, renderModelComparison } from './model-diff.mjs';
import { lodReview, writeLODReview, LOD_REVIEW_LIMITS } from './model-lod-review.mjs';
import { writeLODPack, LOD_PACK_LIMITS } from './model-lod-pack.mjs';
import { reviewTextureFile, TEXTURE_REVIEW_LIMITS } from './model-texture-review.mjs';
import { resolveTexturePlan, TEXTURE_PLAN_SCHEMA, TEXTURE_PLAN_LIMITS } from '../src/model/texture-plan.js';
import { SHOTS_SCHEMA, SHOT_LIMITS, readShotPlan, runShotAudit } from './model-shots.mjs';

const HELP = `n0 model: build detailed 3D models from a short script. Y is up, sizes in metres unless units() says otherwise.

  the loop
    new chair.pipe [--from dining_chair]     a starter script, or a copy of an example
    build chair.pipe --out chair.glb         check, build and save (.glb .stl .obj; repeat --out for more)
    core-assets bench --json                 search the packed Core world catalogue with bounds and LOD counts
    stage set.json --out set.glb             instanced scene with Studio PBR packs, also .png or .mp4
    trace chair.pipe --out chair.mp4         --seconds 4 --fps 24 --orbit 360 --shutter 0.5
      --surface path/to/pack --meters 1      bind a Studio material to all surfaces; GLB also supported
      --end-el 60 --end-focus 1 --zoom 1     animate elevation and focus, zoom to frame details
    trace orrery_weave --out hero.png        Rust path tracer, --size 768 --height 768 --samples 32 --bounces 6
      --light Studio|Soft|Sky|Sunset|Night|Jewelry   --az 35 --el 30 --fov 35 --exposure 0 --aperture 0 --focus 1
      --no-floor --transparent --raw         omit floor, cut background, disable denoising
    view chair.pipe --out look.png           a lit picture. This is how you see what you made
    review chair.pipe                        what still looks unfinished, and the line that fixes it
    watch chair.pipe --out look.png          rebuild and redraw on every save
    params chair.pipe --json                 discover explicitly exposed numeric recipe values
    param-set chair.pipe --set w=.7 --out wide.pipe
                                              verify and write a NEW source preserving every other byte

  looking closer                             (options for view)
    --view hero,front,right,top              ${Object.keys(VIEWS).join(' ')}
    --az 40 --el 15 --zoom 2 --fov 28        any angle
    --target 0.2,1.1,-0.5 --span 0.12        macro centre and vertical field in scene units
    --ortho                                  orthographic: no perspective distortion
    --focus seat,leg_1   --only seat   --hide shade     frame, isolate or hide parts
    --section x=0        x=0-                cut the model open and see inside (the minus keeps the other half)
    --mode ${PHOTO_VIEW_MODES.join('|')}
    --matte part,branch  With --mode matte: nearest visible surface coverage, one camera, AA 1–3; omits lighting.
    albedo/roughness/metallic: material channels without lighting; uv: pattern repeat grid (purple=unmapped)
    depth: near white / far black, visible depth range in --json
    --labels names every part      --transparent for a poster
    --size 1200x900 --aa 2                    AA samples per side, 1-3 (max 6M total)
    --tiled --size 3840x2160                  full-resolution single-view PNG (up to 8192 axes / 72M core samples)
    --tile-size 768                          optional core side; bounded automatically for AA and contact-shade halos
      Tiled supports surface modes and transparency; not labels, wire, depth ranges or multi-view sheets.

  finding things
    fn [word]            every operation, or those matching a word:  fn round
    looks [word]         ready materials: mat("brushed steel")       looks --out looks.png draws them
    patterns             surfaces for pattern="…"
    examples             whole models to copy from                   show <name> prints one
    guide                the language and the method on one page      tools --json  everything, for a program

  checking
    inspect chair.pipe --json                exact bounds, topology, per-material area, sliver targets, texture density
    inspect chair.pipe --out details --only leg --view hero,back --size 960x720
                                              individual part contact sheets + report.json; --offset and --limit (default 12)
    shots chair.pipe shots.json --out audit  named camera/channel audit in metre-space; native PNGs, contact pages
                                              and a locked replay manifest. New output directory only; --json reports coverage.
    measure chair.pipe [part] [part]         sizes; with two parts, the gap or overlap between them
    diff old.pipe new.pipe                   actual per-part positions/indices/material changes
    diff old.pipe new.pipe --details --json  structured exact and canonical geometry/material audit
    diff old.pipe new.pipe --out compare.png --view hero,front --size 1800x1000
                                             matched orthographic before/after/absolute difference sheet
                                             use --only/--focus/--target/--span for specific details
    texture-review asset.glb --sizes 128,256,512,1024 --target-density 1024 --json
      exact embedded image/material/channel reuse, approximate GPU mip bytes and actual transformed UV density
    lod-pack model.pipe --lods .5,.2 --out NEW_FOLDER [--collision]
      independent compact GLBs per level, hashes and named source-part manifest; optional separate hull candidate
    lod-review model.pipe --lods .5,.2 --budget 40000 --out NEW_FOLDER
      inspect actual achieved LOD counts, topology, material seams, sampled deviation and projected aperture coverage
    build … --textures 512 --texture-plan plan.json --out model.glb
      explicit per-material PNG map sizes; same option works with lod-pack, no automatic reduction
    build … --lods 0.5,0.2 --collision --textures 1024      for games: LOD parts, UCX_ hulls, texture size (0 for none)

  - reads the script from standard input. --json answers in JSON. Other n0ise tools: node tools/n0.mjs`;

export const GUIDE = `BUILDING DETAILED MODELS WITH n0 model

LANGUAGE  one statement per line; # comments; a line starting with | carries on the line above
  units("mm")                                  m cm mm in ft. Y is up. Shapes start centred on the origin
  w = 0.9                                      numbers, "text", true/false, [lists]
  w = 0.9 # @param 0.5 1.2 0.01               optional Model recipe control (min max step)
  top = rbox(w, 0.04, 0.6, 0.012) | move(0, 0.74, 0) | mat("walnut")
  fn leg(x, z) = cyl(0.02, 0.72) | move(x, 0.36, z)            one line
  fn arm(a, b)                                                 or a block: the last line is the answer
    elbow = sphere(0.05) | move(a, b, 0)
    hull(elbow, sphere(0.03) | move(a + 0.4, b, 0))
  end
  legs = join(map([[-1,-1],[1,-1],[1,1],[-1,1]], corner))      repeat with map, range, grid, along, pattern_radial
  if(w > 1, a, b)   < > <= >= == !=   and or not
  Each named solid is a part. Names starting with _ are helpers and are not exported.

METHOD
  1  Write the real sizes first, as names. Everything else is computed from them.
  2  Block out the large masses. view it. Compare the silhouette with what it should be before adding anything.
  3  Cut openings, add thickness (shell, solidify), split it into the parts it is really made of.
  4  Round what a hand would touch: rbox, bevel(…, sharp, 2), blend for cast or moulded joins.
  5  Give every part a look. Vary roughness. Engrave or raise text with text3d.
  6  Add the small things: screws, seams, buttons, vents, stitching, cables, labels, wear only if asked for.
  7  view --view hero,front,right,top, then --focus on each area. For one large continuous surface,
     use --target x,y,z --span <vertical scene units> --ortho to inspect seam, edge or engraving at a known scale.
     For an entire assembled model at 4K/8K, view --tiled --size 7680x4320 --aa 1 streams one full-camera PNG
     with bounded render tiles, not an upscaled thumbnail. Use one view per large image.
  8  inspect --json gives triangle metrics, bounds and material channels per part. inspect --out details writes isolated
     contact sheets (page them with --offset N --limit N); compare --mode roughness, uv, normal, wire.
  9  diff baseline.pipe revised.pipe --details --json catches same-size/same-count edits; add --out compare.png
     to compare precise matched camera frames, not auto-framed thumbnails. Fix and repeat.

CHOOSING A TOOL
  hard surfaces     box rbox cyl tube extrude revolve + cut bevel inset extrude_face shell
  organic           blob, blend_all(r, …), hull chains for limbs, superquad, then remesh, relax, displace
  repeated detail   grid along scatter scatter_on pattern_linear pattern_radial knurl
  formula shapes    surface(f) for sheets, terrain(f), implicit(f) for lattices, deform(f) to push points about
  mechanical        thread knurl spring gear drill tube text3d(style="block")
  from 2D           svg_solid("M…Z") takes a path from Studio, Illustrator or an icon, holes included
  heavy result      simplify(0.4); blend and remesh get finer with a smaller detail=

MATERIALS
  mat("oak")                                   a ready look; n0 model looks lists ${Object.keys(LOOKS).length}
  mat("seat", "#224466", look="leather")       that surface in your colour
  mat("sign", "#d33", roughness=0.3, coat=1)   coat glass ior sheen iridescence emit opacity
  mat("wall", "#ddd", pattern="brick", color2="#999", scale=0.9, bump=0.008)     sizes in scene units
  paint(top, "steel")                          one side of a part
  GLB files carry colour, roughness, metal and normal textures plus coat, glass, sheen and iridescence.

WITH THE REST OF n0ise
  view m.pipe --transparent --out m.png        then place m.png in a Studio poster, or: n0 fx m.png newsprint --out print.png
  n0 3d m.pipe --look chrome --seconds 4 --out spin.mp4        a spinning film      (needs Chrome)
  build m.pipe --out m.glb                     opens in 3D, Studio's 3D layer, Core, Blender, Unity, Unreal
  text3d("NAME", 1, 0.2) | cut(…)              Studio lettering as real solids`;

const STARTER = `# {NAME}. Real sizes first; everything below follows from them.
w = 0.6 # @param 0.3 1.2 0.01
d = 0.35 # @param 0.25 0.75 0.01
h = 0.42 # @param 0.25 0.8 0.01

# the big masses
body = rbox(w, h, d, 0.02) | ground() | move(0, 0.05, 0) | mat("oak")
_opening = rbox(w - 0.06, h - 0.1, d, 0.012) | move(0, h / 2 + 0.05, 0.03)
body = body | cut(_opening)

# parts it is really made of
shelf = rbox(w - 0.06, 0.014, d - 0.06, 0.003) | move(0, h / 2 + 0.05, 0.028) | mat("walnut")
fn foot(p) = cyl(0.014, 0.05, 32, 0.02) | move(get(p, 0) * (w / 2 - 0.06), 0.025, get(p, 1) * (d / 2 - 0.05))
feet = join(map([[-1, -1], [1, -1], [1, 1], [-1, 1]], foot)) | mat("brass")

# the small things
label = text3d("N0", 0.018, 0.002) | move(0, h + 0.026, d / 2 + 0.001) | mat("brass")

# say what is meant to touch, so the checks only report surprises
joint("body", "shelf")
joint("body", "feet")
joint("body", "label")
`;

export const COMMANDS = ['help', 'trace', 'stage', 'core-assets', 'new', 'build', 'view', 'review', 'watch', 'fn', 'looks', 'patterns', 'examples', 'show', 'guide', 'tools', 'measure', 'diff', 'inspect', 'shots', 'lod-review', 'lod-pack', 'texture-review', 'params', 'param-set'];
class Stop extends Error {}
const stop = m => { throw new Stop(m); };

export async function modelMain(argv) {
  const cmd = argv[0], tracing = ['stage','trace'].includes(cmd), opt = {}, pos = [], BOOL = ['json', ...(tracing ? ['raw','glow'] : []), 'labels', 'collision', 'strict', 'transparent', 'no-floor', 'force', 'ortho', 'tiled', 'details'];
  for (let i = 1; i < argv.length; i++) { const x = argv[i]; if (!x.startsWith('--')) { pos.push(x); continue; } const [k, inl] = x.slice(2).split(/=(.*)/s); if (BOOL.includes(k)) opt[k] = true; else { const v = inl ?? argv[++i]; if (v === undefined) { console.error(`--${k} needs a value.`); return 1; } (opt[k] ??= []).push(v); } }
  const KNOWN = [...BOOL, ...(tracing ? ['fps','seconds','orbit','end-el','end-focus','shutter','surface','meters','height','bounces','exposure','light','aperture'] : []), 'out', 'from', 'view', 'az', 'el', 'zoom', 'fov', 'focus', 'only', 'hide', 'section', 'mode', 'size', 'lods', 'textures', 'once', 'target', 'span', 'aa', 'limit', 'offset', 'tile-size', 'budget', 'deviation', 'samples', 'mask-size', 'sizes', 'target-density', 'texture-plan', 'set', 'matte'], bad = Object.keys(opt).find(k => !KNOWN.includes(k)); if (bad) { console.error(`There is no option --${bad}. See: n0 model help`); return 1; }
  const one = k => opt[k]?.at(-1), many = k => opt[k]?.flatMap(v => v.split(',')).map(v => v.trim()).filter(Boolean), num = k => { const v = one(k); if (v === undefined) return undefined; if (!Number.isFinite(+v)) stop(`--${k} must be a number.`); return +v; }, say = (data, text) => console.log(opt.json ? JSON.stringify(data, null, 1) : text), deflate = b => zlib.deflateSync(b);
  const read = f => { if (!f) stop(`Which script? n0 model ${cmd} chair.pipe`); if (f === '-') return fs.readFileSync(0, 'utf8'); if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8'); const e = [...EXAMPLES, ...REGISTRY].find(x => x.id === f); if (e) return e.script; if (/[(|\n]/.test(f)) return f; stop(`There is no file or example called ${f}.`); };
  const fail = m => { const text = m.errors.map(e => `line ${e.line}:${e.col}  ${e.message}${e.hint ? ' ' + e.hint : ''}${e.snippet ? '\n' + e.snippet : ''}${e.suggestion ? `\nfix: replace "${e.suggestion.replace}" with "${e.suggestion.with}"` : ''}${e.signature ? '\nuse: ' + e.signature : ''}`).join('\n\n'); if (opt.json) console.log(JSON.stringify({ ok: false, errors: m.errors })); else console.error(text); return 1; };
  const readTexturePlan = () => {
    const file=one('texture-plan');if(file==null)return null;
    if(opt['texture-plan'].length!==1)stop('--texture-plan needs exactly one JSON file.');
    if(!fs.existsSync(file)||!fs.statSync(file).isFile()||fs.statSync(file).size>65536)stop('Texture plan needs one existing JSON file of at most 64 KiB.');
    try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){stop('Invalid texture plan JSON: '+e.message);}
  };
  const photoOptions = (defaultViews = ['hero']) => {
    const mode = one('mode'), views = many('view') || defaultViews; if (mode && !PHOTO_VIEW_MODES.includes(mode)) stop(`--mode is one of ${PHOTO_VIEW_MODES.join(', ')}.`); for (const v of views) if (!VIEWS[v]) stop(`There is no view called ${v}. Views: ${Object.keys(VIEWS).join(', ')}`);
    let section; if (one('section')) { const m = /^([xyz])\s*=?\s*(-?[\d.]+)([+-])?$/.exec(one('section')); if (!m || !Number.isFinite(+m[2])) stop('--section is written x=0, y=0.4 or z=0-.'); section = [m[1], +m[2], m[3] || '+']; }
    const s = one('size'), dim = s ? s.split('x').map(Number) : [], max = opt.tiled ? 8192 : 2400; if (s && (!/^\d+(x\d+)?$/.test(s) || !dim.every(v => v >= 96 && v <= max))) stop(`--size is a width, or WxH, from 96 to ${max}. Use --tiled for a large single image.`);
    const target = one('target')?.split(',').map(v => v.trim() === '' ? NaN : Number(v)); if (target && (target.length !== 3 || !target.every(Number.isFinite))) stop('--target needs x,y,z in script units, e.g. 0.2,1.1,-0.5.');
    const aa = num('aa'), span = num('span'), zoom = num('zoom'), fov = num('fov'); if (aa != null && ![1, 2, 3].includes(aa)) stop('--aa needs 1, 2 or 3 samples per side.');
    if (span != null && span <= 0) stop('--span must be positive.'); if (zoom != null && zoom <= 0) stop('--zoom must be positive.'); if (fov != null && !(fov > 0 && fov < 180)) stop('--fov must be between 0 and 180 degrees.');
    return { views, renderOpts: { az: num('az'), el: num('el'), zoom, fov, focus: many('focus'), only: many('only'), hide: many('hide'), section, mode, matte: many('matte'), labels: opt.labels, transparent: opt.transparent, floor: !opt['no-floor'], width: dim[0], height: dim[1], target, span, orthographic: opt.ortho, aa, deflate } };
  };
  const shoot = (r, out) => {
    const { views, renderOpts } = photoOptions(), p = photoSheet(r, views.map(view => ({ view })), renderOpts);
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, p.png); return p;
  };
  const save = (r, out, texturePlan) => { const ext = path.extname(out).toLowerCase(), lods = many('lods')?.map(Number); fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); if (lods?.some(v => !(v > 0 && v < 1))) stop('--lods are shares below 1, like 0.5,0.2.'); if (ext === '.glb') { const t = num('textures'); fs.writeFileSync(out, toGLB(r, { deflate, lods, collision: opt.collision, textures: t !== 0, textureSize: t || undefined, texturePlan })); } else if (ext === '.stl') fs.writeFileSync(out, toSTL(r)); else if (ext === '.obj') { const o = toOBJ(r, path.basename(out, ext)); fs.writeFileSync(out, o.obj); fs.writeFileSync(out.replace(/\.obj$/i, '.mtl'), o.mtl); } else if (ext === '.png') shoot(r, out); else stop(`${out}: save as .glb, .stl, .obj or .png.`); return `${out} (${Math.max(1, Math.round(fs.statSync(out).size / 1024))} KB)`; };
  const summary = m => { const n = m.meshes.reduce((s, x) => s + x.triangles, 0); return `${m.meshes.length} part${m.meshes.length === 1 ? '' : 's'}, ${n} triangles, ${m.ms} ms`; };
  const buildOnce = file => { const texturePlan=readTexturePlan(); if(one('texture-plan')!=null&&(!opt.out?.length||opt.out.some(o=>path.extname(o).toLowerCase()!=='.glb')))stop('--texture-plan build needs one or more .glb outputs only.'); if(one('texture-plan')!=null&&texturePlan==null)stop('Texture plan JSON must be an object.'); const src = read(file), c = check(src, { render: false, svg: false }); if (!c.ok) return fail(c); const m = model(src, { render: false, svg: false }), t=texturePlan==null?undefined:num('textures'), plan=resolveTexturePlan(m._result,texturePlan,{baseSize:t??512,textures:t!==0}), outs = (opt.out || []).map(o => save(m._result, o,texturePlan)), f = c.findings.filter(x => x.level === 'warn'), n = c.findings.length - f.length; say({ ok: true, summary: c.summary, wrote: opt.out || [], findings: c.findings, review: review(m._result), ...(plan?{texturePlan:{schema:TEXTURE_PLAN_SCHEMA,materials:plan.entries},texturePlanBaseSize:plan.baseSize,estimatedPlanMapTexels:plan.mapTexels}:{}) }, `${summary(m)}${outs.length ? '\nwrote ' + outs.join(', ') : ''}${f.map(x => `\ncheck ${x.part || ''}: ${x.message}${x.fix ? '\n  fix: ' + x.fix : ''}`).join('')}${n ? `\n${n} smaller note${n === 1 ? '' : 's'} (--json lists them)` : ''}${plan?'\nTexture plan: base '+plan.baseSize+' px; '+plan.entries.map(p=>p.name+' '+p.size+' px').join(', '):''}`); return f.length && opt.strict ? 2 : 0; };

  try {
    if ((opt.matte || one('mode') === 'matte') && cmd !== 'view') stop('Matte plates belong to view: n0 model view file.pipe --mode matte --matte part --out matte.png.');
    if (cmd === 'view' && one('mode') === 'matte' && (!many('matte')?.length || opt.transparent || opt.labels || (many('view')?.length || 1) !== 1)) stop('Matte needs --matte part[,branch], one view, no --transparent and no --labels.');
    if (opt.matte && one('mode') !== 'matte') stop('--matte needs --mode matte.');
    if (opt.set && cmd !== 'param-set') stop('--set belongs to param-set: n0 model param-set file.pipe --set width=0.8 --out new.pipe.');
    if (opt.tiled && cmd !== 'view') stop('--tiled is a single-view export option: n0 model view script.pipe --tiled --size 3840x2160.');
    if (!opt.tiled && one('tile-size') != null) stop('--tile-size needs --tiled.');
    if (one('texture-plan')!=null&&cmd!=='build'&&cmd!=='lod-pack')stop('--texture-plan is for build and lod-pack GLB exports.');
    if (cmd !== 'texture-review' && ['sizes','target-density'].some(k=>one(k)!=null)) stop('--sizes and --target-density are texture-review options.');
    if (cmd !== 'lod-review' && ['budget','deviation','samples','mask-size'].some(k=>one(k)!=null && !(tracing && k==='samples'))) stop('--budget, --deviation, --samples and --mask-size are lod-review options.');
    if (opt.details && cmd !== 'diff') stop('--details is a diff option. Use inspect --json for the part inventory.');
    if (cmd === 'help') { if (pos[0]) return modelMain(['fn', ...pos]); console.log(HELP); return 0; }
    if (cmd === 'guide') { console.log(GUIDE); return 0; }
    if (cmd === 'fn') { const w = pos.join(' ').toLowerCase(), all = functions(), exact = all.filter(f => f.name === w), hits = exact.length ? exact : all.filter(f => !w || (f.name + ' ' + f.doc + ' ' + f.group).toLowerCase().includes(w)); if (!hits.length) stop(`Nothing matches "${w}". Try a plain word: round, repeat, text, hole.`); if (opt.json) { console.log(JSON.stringify(hits)); return 0; } if (!w) { const g = {}; for (const f of hits) (g[f.group] ??= []).push(f.name); for (const [k, l] of Object.entries(g)) console.log(`${k.padEnd(14)}${l.join(' ')}`); console.log('\nfn <name> shows how to call one; fn <word> searches the descriptions.'); } else for (const f of hits) console.log(`${f.signature}\n    ${f.doc}`); return 0; }
    if (cmd === 'patterns') { say(PATTERNS, Object.entries(PATTERNS).map(([k, v]) => `${k.padEnd(12)}${v}`).join('\n')); return 0; }
    if (cmd === 'looks') {
      const w = pos.join(' ').toLowerCase(), hits = Object.entries(LOOKS).filter(([n, l]) => !w || (n + ' ' + l[0] + ' ' + (l[4]?.pattern || '')).toLowerCase().includes(w)); if (!hits.length) stop(`No look matches "${w}".`);
      if (one('out')) { const cols = Math.ceil(Math.sqrt(hits.length * 1.5)), src = hits.map(([n], i) => `s${i} = join(sphere(0.42, 48), rbox(0.9, 0.12, 0.9, 0.04) | move(0, -0.46, 0)) | move(${(i % cols) * 1.15}, 0, ${Math.floor(i / cols) * 1.25}) | mat("${n}")`).join('\n'), m = model(src, { lint: false }); if (!m.ok) return fail(m); const s = photoSheet(m._result, [{ view: 'high' }], { el: 58, az: 0, fov: 18, width: 1600, height: Math.round(1600 * Math.ceil(hits.length / cols) / cols * 0.98), aa: 1, deflate }); fs.writeFileSync(one('out'), s.png); console.log(`wrote ${one('out')}, left to right:`); for (let i = 0; i < hits.length; i += cols) console.log('  ' + hits.slice(i, i + cols).map(h => h[0]).join(' | ')); return 0; }
      if (opt.json) { console.log(JSON.stringify(Object.fromEntries(hits.map(([n, l]) => [n, { group: l[0], color: l[1], metallic: l[2], roughness: l[3], ...l[4] }])))); return 0; } const g = {}; for (const [n, l] of hits) (g[l[0]] ??= []).push(n); for (const [k, l] of Object.entries(g)) console.log(`${k.padEnd(10)}${l.join(', ')}`); return 0;
    }
    if (cmd === 'examples') { const L = [...EXAMPLES.map(e => ({ ...e, kind: 'example' })), ...REGISTRY].filter(e => !pos[0] || (e.id + ' ' + e.about).toLowerCase().includes(pos[0].toLowerCase())); say(L.map(e => ({ id: e.id, kind: e.kind, about: e.about })), L.map(e => `${e.id.padEnd(22)}${e.about}`).join('\n')); return 0; }
    if (cmd === 'show') { console.log(read(pos[0])); return 0; }
    if (cmd === 'tools') { const t = { commands: COMMANDS, recipeParameters:{commands:['params','param-set'],syntax:'value = 0.6 # @param 0.3 1.2 0.01',maxParameters:RECIPE_PARAMETER_LIMIT}, photoModes: PHOTO_MODES, photoViewModes: PHOTO_VIEW_MODES, matte: {mode: "matte", selectors: "--matte part,branch", policy: "nearest-geometric-surface", output: "RGB coverage plate"}, texturePlan: {option:'--texture-plan',schema:TEXTURE_PLAN_SCHEMA,limits:TEXTURE_PLAN_LIMITS}, textureReview: {command:'texture-review',schema:'n0ise.model-texture-review.v1',limits:TEXTURE_REVIEW_LIMITS}, lodPack: {command:'lod-pack',schema:'n0ise.model-lod-pack.v1',limits:LOD_PACK_LIMITS}, lodReview: { command: 'lod-review', schema: 'n0ise.model-lod-review.v1', limits:LOD_REVIEW_LIMITS }, namedShots: { command: 'shots', schema: SHOTS_SCHEMA, limits: SHOT_LIMITS, replayManifest: 'locked-shots.json' }, tiledPhoto: { command: 'view', flag: '--tiled', largestAxis: 8192, maxCoreSamples: 72_000_000, maxRegionSamples: 1_800_000, unsupported: ['depth', 'wire', 'labels', 'multi-view'] }, operations: functions(), looks: Object.keys(LOOKS), patterns: PATTERNS, views: VIEWS, examples: [...EXAMPLES, ...REGISTRY].map(e => e.id) }; console.log(opt.json ? JSON.stringify(t) : `${t.operations.length} operations, ${t.looks.length} looks, ${Object.keys(PATTERNS).length} patterns, ${t.examples.length} examples. Add --json for all of it.`); return 0; }
    if (cmd === 'new') { const f = pos[0] || 'model.pipe'; if (fs.existsSync(f) && !opt.force) stop(`${f} already exists. Pick another name, or add --force to replace it.`); const s = one('from') ? read(one('from')) : STARTER.replace('{NAME}', path.basename(f).replace(/\.\w+$/, '')); fs.writeFileSync(f, s); console.log(`wrote ${f}\nnext: n0 model view ${f} --out look.png`); return 0; }
    if (cmd === 'params' || cmd === 'param-set') {
      if (pos.length !== 1) stop('Supply exactly one script file, example or - for standard input.');
      const src = read(pos[0]), rep = recipeParameters(src);
      const bad = errors => { say({ ok: false, errors }, errors.map(e => (e.line ? 'line '+e.line+': ' : '')+e.message).join('\n')); return 1; };
      if (!rep.ok) return bad(rep.errors);
      if (cmd === 'params') {
        if (opt.out) stop('params only reads source. Use --json for machine-readable output.');
        say(rep, rep.parameters.map(p => p.name+' = '+p.value+' ('+p.min+' … '+p.max+'; step '+p.step+')').join('\n') || 'No exposed numeric values. Example: width = 0.6 # @param 0.3 1.2 0.01');
        return 0;
      }
      if (!opt.set?.length || opt.out?.length !== 1 || !/\.pipe$/i.test(one('out')) || opt.force) stop('param-set requires --set name=value (repeatable) and one NEW --out name.pipe; it never overwrites a file.');
      const pairs=new Map();
      for (const raw of opt.set) {
        const at=raw.indexOf('='), name=raw.slice(0,at);
        if (at<1 || pairs.has(name)) stop('--set must use a unique name=value each time.');
        pairs.set(name,raw.slice(at+1));
      }
      const changed=rewriteRecipeParameters(src,Object.fromEntries(pairs));
      if (!changed.ok) return bad(changed.errors);
      const built=model(changed.source,{render:false,svg:false});
      if (!built.ok) return fail(built);
      const out=one('out');
      // Exclusive creation protects the original source, aliases, and other work.
      try { fs.writeFileSync(out,changed.source,{encoding:'utf8',flag:'wx'}); }
      catch(e) { if(e.code==='EEXIST') stop(out+' already exists. Pick a new output file.'); throw e; }
      say({ok:true,wrote:out,changed:changed.changed,parameters:recipeParameters(changed.source).parameters},'wrote '+out+'; '+changed.changed.length+' changed parameter(s).');
      return 0;
    }
    if (cmd === 'build') return buildOnce(pos[0]);
    if (cmd==='core-assets') {
      const {coreAssets}=await import('./model-stage.mjs');
      const list=coreAssets(pos.join(' '));
      say(list,list.map(a=>a.model+'  '+a.triangles+' triangles').join('\n'));
      return 0;
    }
    if (tracing) {
      const out = one('out'), ext = path.extname(out||'').toLowerCase();
      if (!['.png','.mp4','.glb'].includes(ext)||pos.length!==1) stop(cmd+' needs one input and --out file.png, file.mp4 or file.glb');
      const supported = new Set(['out','force','json','surface','meters']);
      if (ext!=='.glb') for (const k of 'size height samples bounces light az el fov exposure aperture focus no-floor raw zoom glow'.split(' ')) supported.add(k);
      if (ext==='.mp4') for (const k of 'fps seconds orbit end-el end-focus shutter'.split(' ')) supported.add(k);
      if (ext==='.png') supported.add('transparent');
      for (const k of Object.keys(opt)) if (!supported.has(k)||opt[k].length>1) stop('Unsupported or repeated '+cmd+' option --'+k);
      if (opt.meters&&!opt.surface) stop('--meters requires --surface');
      if (fs.existsSync(out)&&!opt.force) stop('Output exists. Use --force to replace it.');
      const {stage,dress}=await import('./model-stage.mjs');
      let result, stats={};
      if (cmd==='stage') {
        const scene=await stage(pos[0]); result=scene.result;
        stats={instances:scene.instances,placedTriangles:scene.triangles};
      } else {
        const m=model(read(pos[0]),{lint:false,render:false,svg:false});
        if (!m.ok) return fail(m);
        result=m._result;
      }
      if (opt.surface) dress(result.materials,{'*':{pack:one('surface'),meters:num('meters')}},process.cwd());
      const write=bytes=>fs.writeFileSync(out,bytes,{flag:opt.force?'w':'wx'});
      if (ext==='.glb') write(toGLB(result,{deflate}));
      else {
        const {traceModel,traceMovie}=await import('./model-trace.mjs');
        const options={
          width:num('size'),height:num('height'),samples:num('samples'),bounces:num('bounces'),
          light:one('light'),az:num('az'),el:num('el'),fov:num('fov'),exposure:num('exposure'),
          aperture:num('aperture'),focus:num('focus'),floor:!opt['no-floor'],transparent:opt.transparent,denoise:!opt.raw,
          zoom:num('zoom'),glow:opt.glow,seconds:num('seconds'),fps:num('fps'),orbit:num('orbit'),
          endEl:num('end-el'),endFocus:num('end-focus'),shutter:num('shutter'),force:opt.force
        };
        if(ext==='.mp4') Object.assign(stats,await traceMovie(result,out,options));
        else {const {png,...info}=traceModel(result,options);write(png);Object.assign(stats,info);}
      }
      say({ok:true,file:out,...stats},'wrote '+out+' '+JSON.stringify(stats));
      return 0;
    }
    if (cmd === 'view') { const m = model(read(pos[0]), { lint: false }); if (!m.ok) return fail(m); const out = one('out') || (pos[0] === '-' || !fs.existsSync(pos[0]) ? 'model' : pos[0].replace(/\.\w+$/, '')) + '.png'; let p;
      if (opt.tiled) {
        const { views, renderOpts } = photoOptions();
        if (views.length !== 1) stop('--tiled needs one camera view (render each large image separately).');
        if (path.extname(out).toLowerCase() !== '.png') stop('--tiled writes a .png file.');
        p = await writeTiledPhoto(m._result, out, { ...renderOpts, view: views[0], tileSize: num('tile-size'), onProgress: opt.json ? undefined : (done, total) => console.error(`rendered ${done}/${total} tiles`) });
      } else p = shoot(m._result, out);
      say({ ok: true, file: out, width: p.width, height: p.height, views: p.views, cameraFrames: p.cameraFrames, renderedParts: p.renderedParts, ...(p.tiled ? { tiled: p.tiled } : {}), ...(p.depthRanges ? { depthRanges: p.depthRanges, depthUnit: m.unit } : {}), ...(p.matteParts ? { matteParts: p.matteParts, mattePolicy: p.mattePolicy } : {}), parts: m.meshes.map(x => x.name) }, `wrote ${out} (${p.width}×${p.height}; ${p.views.join(', ')})\n${summary(m)}: ${m.meshes.slice(0, 24).map(x => x.name).join(', ')}${m.meshes.length > 24 ? '…' : ''}`); return 0; }
    if (cmd === 'review') { const m = model(read(pos[0]), { render: false, svg: false }); if (!m.ok) return fail(m); const v = review(m._result); say(v, `${v.score}/100  ${v.stats.parts} parts, ${v.stats.materials} materials, ${v.stats.triangles} triangles, ${v.stats.size_m.join(' × ')} m\n${v.notes.map(n => `- ${n.message}\n    try: ${n.try}`).join('\n') || 'No quick fixes left. That is not a verdict on the design: look closer with view --focus <part> --zoom 2'}`); return 0; }
    if (cmd === 'shots') {
      if(pos.length!==2 || !one('out') || opt.out.length!==1)stop('Use: n0 model shots model.pipe shots.json --out NEW_FOLDER [--json]');
      const unexpected=Object.keys(opt).find(k=>!['out','json'].includes(k));if(unexpected)stop('shots takes camera and channel options from the manifest, not --'+unexpected+'.');
      const plan=readShotPlan(pos[1]),src=read(pos[0]),m=model(src,{render:false,svg:false,lint:false});if(!m.ok)return fail(m);
      const report=runShotAudit(m._result,plan,one('out'),src);
      say(report,`wrote ${report.totalImages} native images and ${report.contactPages.length} contact pages to ${one('out')}\nReplay: locked-shots.json • Details: report.json\n${report.shots.map(x=>x.id+': '+x.channels.map(c=>c.mode+' '+c.visiblePixels+' px covered').join(', ')).join('\n')}`);
      return 0;
    }
    if (cmd === 'texture-review') {
      if(pos.length!==1)stop('Use: n0 model texture-review native.glb [--sizes 128,256,512,1024] [--target-density 1024] [--out NEW.json]');
      const unexpected=Object.keys(opt).find(k=>!['json','sizes','target-density','out','limit'].includes(k));if(unexpected)stop('texture-review does not accept --'+unexpected+'.');
      if(opt.out?.length>1)stop('texture-review writes one new JSON report.');
      const out=one('out');if(out&&(path.extname(out).toLowerCase()!=='.json'||fs.existsSync(out)))stop('texture-review --out needs a new .json file.');
      const limit=num('limit')??8;if(!Number.isInteger(limit)||limit<1||limit>40)stop('--limit needs an integer 1–40 text rows.');
      const r=reviewTextureFile(pos[0],{sizes:many('sizes')?.map(Number),targetDensity:num('target-density')});
      if(out){fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});}
      const mib=x=>(x/1048576).toFixed(2)+' MiB',i=r.inventory;
      say(r,i.images+' images ('+i.uniqueImagePayloads+' exact payloads), '+i.activeMaterialBindings+' active channel bindings, '+i.activeAuthoredResourceGroups+' estimated resources.\nEmbedded '+mib(i.encodedImageBytes)+', estimated RGBA8 with sampler mips '+mib(i.estimatedRGBA8BytesAsAuthored)+'. Compatible dedup opportunity '+mib(i.potentialCompatibleRGBA8Bytes)+' GPU estimate / '+i.redundantExactEncodedBytes+' redundant exact encoded bytes.\n'+r.materials.filter(m=>m.activeBindingCount).slice(0,limit).map(m=>m.name+': '+mib(m.estimatedReferencedRGBA8Bytes)+' referenced, UV density p10 '+(m.uvDensity.p10??'unknown')+' repeats/m'+(m.smallestListedAtTargetP10?' (first listed size at target: '+m.smallestListedAtTargetP10+')':'')).join('\n')+(out?'\nReport: '+out:''));
      return 0;
    }
    if (cmd === 'lod-pack') {
      if(pos.length!==1||!one('out')||opt.out.length!==1)stop('Use: n0 model lod-pack model.pipe --lods .5,.2 --out NEW_FOLDER [--collision]');
      const unexpected=Object.keys(opt).find(k=>!['json','out','lods','textures','collision','only','hide','texture-plan'].includes(k));
      if(unexpected)stop('lod-pack does not accept --'+unexpected+'.');
      if(fs.existsSync(one('out')))stop('LOD pack output folder already exists; choose a new folder.');
      const source=read(pos[0]),m=model(source,{render:false,svg:false,lint:false});if(!m.ok)return fail(m);
      const texturePlan=readTexturePlan();if(one('texture-plan')!=null&&texturePlan==null)stop('Texture plan JSON must be an object.');
      const manifest=writeLODPack(m._result,source,{lods:many('lods')?.map(Number),textures:num('textures'),texturePlan,collision:opt.collision,only:many('only'),hide:many('hide')},one('out'));
      say(manifest,'Wrote '+one('out')+'/manifest.json and independent assets:\n'+manifest.levels.map(l=>'  '+l.file+': '+l.triangles+' triangles, '+l.parts.length+' parts, '+l.bytes+' bytes'+(l.missedPartTargets==null?'':' • '+l.missedPartTargets+' part targets missed')).join('\n')+(manifest.collision?'\n  '+(manifest.collision.file||'No collision file')+': '+manifest.collision.triangles+' candidate triangles, '+manifest.collision.missingSourceParts.length+' source parts without a hull':'')+'\nLoad one render level at a time. No automatic runtime switching.');
      return 0;
    }
    if (cmd === 'lod-review') {
      if(pos.length!==1)stop('Use: n0 model lod-review model.pipe [--lods .5,.2] [--budget 40000] [--deviation .001] [--out NEW_FOLDER]');
      const allowed=['json','out','lods','budget','deviation','samples','mask-size','only','hide','limit','view'],unexpected=Object.keys(opt).find(k=>!allowed.includes(k));
      if(unexpected)stop('lod-review does not accept --'+unexpected+'.');
      if(opt.out?.length>1)stop('lod-review writes one new output folder.');
      const views=many('view')||['hero'];if(views.length>3||views.some(v=>!VIEWS[v]))stop('lod-review takes one to three known views.');
      if(one('out')==null&&one('view')!=null)stop('--view needs --out for the matched comparison images.');
      const m=model(read(pos[0]),{render:false,svg:false,lint:false});if(!m.ok)return fail(m);
      const options={lods:many('lods')?.map(Number),budget:num('budget'),deviation:num('deviation'),samples:num('samples'),maskSize:num('mask-size'),only:many('only'),hide:many('hide'),limit:num('limit'),views};
      const r=one('out')?writeLODReview(m._result,options,one('out')):lodReview(m._result,options).report;
      const brief=r.levels.map(l=> {
        const focus=l.parts.filter(p=>p.risks.length).sort((a,b)=>b.risks.length-a.risks.length||b.before.triangles-a.before.triangles).slice(0,options.limit??6);
        return 'LOD'+l.level+' requested '+Math.round(l.requestedShare*100)+'%, actual '+l.triangles+' tris ('+(l.actualShare*100).toFixed(1)+'%), '+l.missedTargets+' missed part targets, '+l.topologyChanges+' topology changes, '+l.lostMaterialParts+' material slot losses, '+l.changedSeamParts+' seam changes, '+l.changedMaterialAreaParts+' material area shifts, '+l.projectionChangedParts+' projection drift'+(l.budgetPass===null?'':' • budget '+(l.budgetPass?'PASS':'MISS'))+(focus.length?'\n'+focus.map(p=>'  '+p.name+': '+p.actualTriangles+'/'+p.requestedTriangles+' tris, '+p.risks.join(', ')).join('\n'):'');
      }).join('\n');
      say(r,r.source.parts+' named parts • '+r.source.triangles+' source triangles\n'+brief+'\nAll levels simultaneously: '+r.totalTriangleReferencesIfAllLevelsVisible+' triangle references (switching is a separate runtime concern).'+(one('out')?'\nWrote report and matched evidence to '+one('out'):''));
      return 0;
    }
    if (cmd === 'inspect') {
      const m = model(read(pos[0]), { render: false, svg: false, lint: false }); if (!m.ok) return fail(m);
      const only = pos[1] ? [pos[1]] : many('only'), hide = many('hide'), report = inspectionReport(m._result, { only, hide, textureSize: num('textures') ?? 512 });
      const limit = num('limit') ?? 12, offset = num('offset') ?? 0;
      if (!Number.isInteger(limit) || limit < 1 || limit > 64 || !Number.isInteger(offset) || offset < 0) stop('--limit needs an integer 1-64; --offset needs a nonnegative integer.');
      const dir = one('out');
      if (dir) {
        if (one('target') != null || one('span') != null || one('focus') != null) stop('inspect frames each isolated part automatically. Use view --target or --focus for a deliberate close-up.');
        const rows = report.parts.slice(offset, offset + limit); if (!rows.length) stop('No parts in this page. Try a smaller --offset.');
        const { views, renderOpts } = photoOptions(['hero', 'hero_back']), width = renderOpts.width ?? 960, height = renderOpts.height ?? 720;
        const jobs = rows.map((p, j) => ({ part: p.name, file: String(offset + j + 1).padStart(4, '0') + '-' + p.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100) + '.png' }));
        const manifest = offset ? 'report-' + String(offset + 1).padStart(4, '0') + '.json' : 'report.json';
        if (!opt.force) for (const f of [...jobs.map(j => j.file), manifest]) if (fs.existsSync(path.join(dir, f))) stop(`File ${f} already exists in ${dir}; use a new folder or --force to overwrite the inspection output.`);
        fs.mkdirSync(dir, { recursive: true });
        for (const job of jobs) {
          // Isolate one leaf exactly, even when another name shares its dotted prefix.
          const part = m._result.parts.find(p => p.name === job.part), r = { ...m._result, parts: [part] }, p = photoSheet(r, views.map(view => ({ view })), { ...renderOpts, only: [job.part], hide: undefined, focus: undefined, width, height });
          job.width = p.width; job.height = p.height; job.views = p.views; job.cameraFrames = p.cameraFrames; if (p.depthRanges) job.depthRanges = p.depthRanges;
          fs.writeFileSync(path.join(dir, job.file), p.png);
        }
        report.files = jobs; report.offset = offset; report.limit = limit; report.nextOffset = offset + jobs.length < report.parts.length ? offset + jobs.length : null;
        fs.writeFileSync(path.join(dir, manifest), JSON.stringify(report, null, 2) + '\n');
      }
      say(report, `${report.selectedParts} parts • ${report.triangles} triangles (source coordinates in ${report.unit})\n${report.parts.slice(offset, offset + limit).map(p => `${p.name}: ${p.triangles} tris, ${p.watertight ? 'closed' : 'open'}, ${p.sliverTriangles} slivers, materials: ${p.materials.map(m => m.name).join(', ')}\n  target ${p.bounds.target.join(',')} • max edge ${p.maxEdge_m} m • area ${p.area_m2} m²`).join('\n')}${report.files ? '\nRendered ' + report.files.length + ' part sheets in ' + dir : ''}${report.parts.length > offset + limit ? '\nNext page: --offset ' + (offset + limit) : ''}`);
      return 0;
    }
    if (cmd === 'measure') {
      const m = model(read(pos[0]), { render: false, svg: false, lint: false }); if (!m.ok) return fail(m); const P = m._result.parts, find = n => P.find(p => p.name === n) || stop(`There is no part called ${n}. Parts: ${P.map(p => p.name).join(', ')}`), fx = v => +v.toPrecision(5), row = p => ({ name: p.name, size: p.bbox.size.map(fx), min: p.bbox.min.map(fx), max: p.bbox.max.map(fx), triangles: p.mesh.idx.length / 3 });
      if (pos.length < 3) { const L = (pos[1] ? [find(pos[1])] : P).map(row); say(L, L.map(p => `${p.name.padEnd(20)} ${p.size.join(' × ')}   y ${p.min[1]} to ${p.max[1]}   ${p.triangles} triangles`).join('\n')); return 0; }
      const [a, b] = [find(pos[1]), find(pos[2])], gap = (p, q) => { const T = buildBVH(q.mesh), n = p.mesh.pos.length / 3, st = Math.max(1, Math.floor(n / 4000)); let g = Infinity, deep = 0; for (let i = 0; i < n; i += st) { const v = [p.mesh.pos[i * 3], p.mesh.pos[i * 3 + 1], p.mesh.pos[i * 3 + 2]], d = closestDist(T, v); if (insideMesh(T, v)) deep = Math.max(deep, d); g = Math.min(g, d); } return [g, deep]; }, A = gap(a, b), B = gap(b, a), deep = Math.max(A[1], B[1]), g = deep > 0 ? 0 : Math.min(A[0], B[0]), ca = a.bbox.min.map((v, i) => (v + a.bbox.max[i]) / 2), cb = b.bbox.min.map((v, i) => (v + b.bbox.max[i]) / 2);
      say({ gap: fx(g), overlap: fx(deep), centre_to_centre: cb.map((v, i) => fx(v - ca[i])) }, `${deep > 1e-6 ? `${a.name} and ${b.name} overlap, up to ${fx(deep)} deep` : g < 1e-6 ? `${a.name} and ${b.name} touch` : `the gap between ${a.name} and ${b.name} is about ${fx(g)}`}\nfrom centre to centre: ${cb.map((v, i) => fx(v - ca[i])).join(', ')}`); return 0;
    }
    if (cmd === 'diff') {
      const [A, B] = [0, 1].map(i => model(read(pos[i]), { render: false, svg: false, lint: false })); for (const m of [A,B]) if(!m.ok) return fail(m);
      const r = modelDiff(A._result,B._result,{only:many('only'),hide:many('hide')});
      if(one('out')){
        const out=one('out');if(path.extname(out).toLowerCase()!=='.png')stop('diff --out writes a .png comparison sheet.');
        const {views,renderOpts}=photoOptions();r.visual=renderModelComparison(A._result,B._result,out,{...renderOpts,views});
      }
      const detail = opt.details ? '\n' + r.summary.modified + ' modified, ' + r.summary.added + ' added, ' + r.summary.removed + ' removed, ' + r.summary.unchanged + ' unchanged.' + r.changes.filter(x=>x.kind==='modified').map(x=>'\n  '+x.name+': '+x.geometry.canonicalStatus+'; material slots: '+x.material.assignmentBasis+x.material.definitions.flatMap(d=>d.fields?.map(f=>'\n    '+d.name+'.'+f.field+': '+JSON.stringify(f.before)+' → '+JSON.stringify(f.after))||[]).join('')).join('') : '';
      say(opt.details?r:r.lines,(r.lines.join('\n')||'No difference in compared mesh or material payloads.')+detail+(r.visual?'\nwrote '+r.visual.file+' ('+r.visual.width+'×'+r.visual.height+'; '+r.visual.rows.map(v=>v.view+': '+(v.compared?v.changedPixels+'/'+v.pixels+' changed px':'absent side (no RGB count)')).join(', ')+')':''));
      return 0;
    }
    if (cmd === 'watch') { const f = pos[0]; if (!f || !fs.existsSync(f)) stop('watch needs a script file.'); let busy = 0, last = ''; const go = () => { let s; try { s = fs.readFileSync(f, 'utf8'); } catch (e) { return; } if (s === last) return; last = s; console.log(`\n${new Date().toTimeString().slice(0, 8)}`); try { buildOnce(f); } catch (e) { console.error(e.message); } }; go(); if (one('once')) return 0; fs.watch(path.dirname(path.resolve(f)), (e, n) => { if (n && n !== path.basename(f)) return; clearTimeout(busy); busy = setTimeout(go, 80); }); console.log('watching for changes; Ctrl+C stops'); return await new Promise(() => {}); }
  } catch (e) { if (opt.json) console.log(JSON.stringify({ ok: false, error: e.message })); else console.error(e instanceof Stop || /^No part matches/.test(e.message) ? e.message : e.stack); return 1; }
  console.error(HELP); return 1;
}
