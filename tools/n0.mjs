#!/usr/bin/env node
/* n0: one command for making anything in n0ise from a terminal or an AI agent. Requires private CLI access, npm ci and an installed Chrome.
     node tools/n0.mjs studio help                       Studio designs, project rendering and PBR texture packs
     node tools/n0.mjs model stage set.json --out set.glb     instanced models for Core, PNGs or MP4 camera moves
     node tools/n0.mjs find chrome                       effects, sketches and 3D parts that match
     node tools/n0.mjs guide                             the whole recipe format on one page (give this to an agent)
     node tools/n0.mjs make recipe.json --out art.png    sketches, 3D, effects, pictures and a layout in one go (.mp4 when the recipe has seconds)
     node tools/n0.mjs 3d "torus(1,0.3)" --look chrome --out ring.png     a lit 3D picture; add --seconds 4 for a spinning MP4, or use --out ring.glb
     node tools/n0.mjs 3d scene.json --out scene.glb     a scene of made shapes with modifiers, as a picture (.png), a movie (.mp4) or a model (.glb)
     node tools/n0.mjs fx photo.jpg newsprint --set cell=8 --out print.png
     node tools/n0.mjs sketch flow --set hue=20 --seconds 4 --out flow.mp4
     node tools/n0.mjs film new street --out scene.json   whole scenes, camera shots and movies: film guide, film render scene.json --draft, --out film.mp4
     node tools/n0.mjs poster …      node tools/n0.mjs model …            the full design and modeling tools */
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {dirname,extname,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {enforceCliAccess} from './cli-access.mjs';
const [cmd,...rest] = process.argv.slice(2), here = dirname(fileURLToPath(import.meta.url)), die = (m,code = 1) => { console.error(m); process.exit(code); };
const studioDesign=cmd==='studio'&&['make','templates','revise','list','serve'].includes(rest[0]);
await enforceCliAccess({forward:studioDesign||['poster','design','model'].includes(cmd)});
const pass = file => process.exit(spawnSync(process.execPath,[resolve(here,file),...rest],{stdio:'inherit'}).status ?? 1);
if (studioDesign || cmd === 'poster' || cmd === 'design') pass('design/cli.mjs');
if (cmd === 'studio') {
  try { await (await import('./studio-cli.mjs')).studioMain(rest); }
  catch(e) { die(e.message); }
  process.exit(0);
}
if (cmd === 'model') pass('model.mjs');
if (cmd === 'film') { await (await import('./film/cli.mjs')).filmMain(rest); process.exit(0); }
const flags = {}, pos = []; for (let i = 0; i < rest.length; i++) { const a = rest[i]; if (!a.startsWith('--')) { pos.push(a); continue; } const k = a.slice(2); if (['json','no-shadow'].includes(k)) flags[k] = true; else { if (rest[i+1] === undefined) die(`--${k} needs a value.`); (flags[k] ||= []).push(rest[++i]); } }
const one = k => flags[k]?.at?.(-1), number = k => { const v = one(k); if (v === undefined) return undefined; const n = Number(v); if (!Number.isFinite(n)) die(`--${k} must be a number.`); return n; };
const {find,library,plan,runRecipe,createMaker,GUIDE} = {...await import('./design/make.mjs'),...await import('./design/guide.mjs')};

if (cmd === 'guide') { console.log(GUIDE); process.exit(0); }
if (cmd === 'find') {
  const r = find(pos.join(' '),{kind:one('kind'),limit:number('limit') ?? 30});
  if (flags.json) console.log(JSON.stringify(r,null,1)); else { for (const x of r) console.log(`${x.kind.padEnd(7)} ${x.id.padEnd(20)} ${x.name}${x.about ? ': '+x.about : ''}${x.params?.length ? '\n'+' '.repeat(29)+x.params.join('  ') : ''}`); if (!r.length) console.log('Nothing matches. Try one word, such as print, glass or noise.'); }
  process.exit(0);
}
if (cmd === 'show') { const L = library(), x = L.sketches.get(pos[0]) || L.models.get(pos[0]) || L.effects.get(pos[0]); if (!x) die(`There is nothing called "${pos[0]}". Try: find ${pos[0] || 'print'}`); console.log(x.code || x.script || JSON.stringify(x,null,1)); process.exit(0); }
if (!['make','3d','fx','sketch'].includes(cmd)) die(readFileSync(fileURLToPath(import.meta.url),'utf8').split('*/')[0].split('\n').slice(1).map(l => l.replace(/^\/\* /,'').replace(/^ {5}/,'  ')).join('\n').trim(),cmd ? 1 : 0);

const set = Object.fromEntries((flags.set || []).map(s => { const i = s.indexOf('='); if (i < 1) die('--set needs name=value.'); const v = s.slice(i+1); return [s.slice(0,i),v !== '' && Number.isFinite(+v) ? +v : v]; }));
const pictures = {}, picture = f => { const p = resolve(f), m = {'.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.webp':'webp'}[extname(p).toLowerCase()]; if (!m) die(`${f} must be a PNG, JPEG or WebP picture.`); if (!existsSync(p)) die(`There is no file at ${f}.`); pictures[f] = `data:image/${m};base64,${readFileSync(p).toString('base64')}`; return f; };
const sizeOf = v => v && /^\d+x\d+$/.test(v) ? v.split('x').map(Number) : v, common = {size:sizeOf(one('size')),seconds:number('seconds'),fps:number('fps'),seed:number('seed')};
const code = v => v && /\.(js|pipe|txt)$/.test(v) && existsSync(v) ? readFileSync(v,'utf8') : v;
let recipe, out = one('out');
try {
  if (cmd === 'make') {
    if (!pos[0]) die('make needs a recipe file, or - to read it from the pipe. See: guide');
    try { recipe = JSON.parse(readFileSync(pos[0] === '-' ? 0 : pos[0],'utf8')); } catch (e) { die('The recipe could not be read: '+e.message); }
    for (const [k,v] of Object.entries(common)) if (v !== undefined) recipe[k] = v;
    /* pictures are files next to the recipe */
    const base = pos[0] === '-' ? process.cwd() : dirname(resolve(pos[0])); for (const s of recipe.steps || []) if (typeof s?.picture === 'string' && !s.picture.startsWith('data:')) s.picture = picture(resolve(base,s.picture));
    if (recipe.steps?.some(s => s?.film !== undefined)) recipe = await (await import('./film/recipe.mjs')).filmSteps(recipe,pos[0] === '-' ? 'x' : pos[0],pictures,m => console.error(m)).catch(e => die(e.message));
  } else if (cmd === '3d') {
    if (!pos[0]) die('3d needs a part name, a script or a .pipe file. See: find --kind model');
    if (/\.json$/.test(pos[0])) { let sc; try { sc = JSON.parse(readFileSync(pos[0],'utf8')); } catch (e) { die('The scene could not be read: '+e.message); } recipe = {...common,size:common.size ?? sc.size ?? '1:1',seconds:common.seconds ?? sc.seconds,steps:[{id:'scene',background:one('background'),yaw:number('yaw'),pitch:number('pitch'),zoom:number('zoom'),...(Array.isArray(sc) ? {scene:sc} : (({size,seconds,...r}) => r)(sc))}]}; }
    else if (/\.(glb|stl|obj)$/.test(out || '')) { const s = library().models.get(pos[0])?.script ?? code(pos[0]); process.exit(spawnSync(process.execPath,[resolve(here,'model.mjs'),'-','--out',out,'--report'],{input:s,stdio:['pipe','inherit','inherit']}).status ?? 1); }
    recipe ??= {...common,size:common.size ?? '1:1',steps:[{id:'model',model:code(pos[0]),look:one('look'),color:one('color'),background:one('background') ?? (common.seconds ? '#e9e7e2' : undefined),yaw:number('yaw'),pitch:number('pitch'),zoom:number('zoom'),turns:number('turns'),shadow:!flags['no-shadow']}]};
  } else if (cmd === 'fx') {
    if (pos.length < 2) die('fx needs a picture and one or more effects: fx photo.jpg newsprint grain');
    const f = picture(pos[0]); recipe = {...common,steps:[{id:'picture',picture:f},{id:'art',effect:pos.length === 2 ? pos[1] : pos.slice(1).map(id => ({id})),...(pos.length === 2 ? {params:set,strength:number('strength')} : {})}]};
    if (!common.size) { const {inspect} = await import('./design/guide.mjs'), d = inspect(readFileSync(resolve(f))); if (d) { const k = Math.min(1,1600/Math.max(d.width,d.height)); recipe.size = [d.width,d.height].map(v => Math.max(64,Math.round(v*k/2)*2)); } }
  } else recipe = {...common,size:common.size ?? '1:1',steps:[{id:'sketch',sketch:code(pos[0] || 'flow'),params:set,frames:number('frames')}]};
  for (const s of recipe.steps || []) for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k];
  for (const k of Object.keys(recipe)) if (recipe[k] === undefined) delete recipe[k];
  const solid = extname(out || '') === '.glb', movie = plan(recipe,{pictures}).seconds > 0 && !solid; out = resolve(out || `n0-${cmd}.${movie ? 'mp4' : 'png'}`);
  if (movie && extname(out) !== '.mp4') die('A recipe with seconds makes a movie: use --out name.mp4.'); if (!movie && !solid && extname(out) !== '.png') die('Use --out name.png. For a movie, add --seconds 4 and --out name.mp4.');
  const maker = createMaker(), {createAgent} = await import('./design/agent.mjs'), agent = createAgent({render:Object.assign((p,o) => maker.studio(p,o),{}),maker});
  let r; try { r = await runRecipe(recipe,{maker,agent,pictures,glb:solid}); } finally { maker.close(); }
  mkdirSync(dirname(out),{recursive:true}); const wrote = [out]; writeFileSync(out,r.glb || r.movie || r.png);
  if (r.design?.project) { const f = out.replace(/\.png$/,'.n0studio.json'); writeFileSync(f,JSON.stringify(r.design.project)); wrote.push(f); }
  for (const k of recipe.keep || []) if (r.images[k]) { const f = out.replace(/\.\w+$/,`-${k}.png`); writeFileSync(f,r.images[k]); wrote.push(f); }
  if (flags.json) console.log(JSON.stringify({ok:true,width:r.width,height:r.height,seconds:r.seconds,steps:r.steps,files:wrote,warnings:r.design?.warnings,open:r.design?.links?.open_in_n0ise}));
  else { console.log(`${r.width} × ${r.height}${r.movie ? `, ${r.seconds} s` : ''}`); for (const s of r.steps) console.log(`  ${s.id}: ${s.kind} (${s.uses})`); for (const f of wrote) console.log('wrote '+f); for (const w of r.design?.warnings || []) console.log('look at: '+w.message); if (r.design?.links?.open_in_n0ise) console.log('open and edit: '+r.design.links.open_in_n0ise); else if (r.design) console.log('open and edit: File > Open in Studio, then pick the .n0studio.json file'); }
  process.exit(0);
} catch (e) { if (flags.json) console.log(JSON.stringify({ok:false,error:e.message})); die(e.design || !process.env.N0_DEBUG ? e.message : e.stack); }
