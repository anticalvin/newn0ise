/* The agent tools: what a chatbot calls through MCP or REST to make things with n0ise and get them back in chat.
     n0ise_list_tools   what exists (Studio registry, 3D model language, Lab)  ->  read this first
     n0ise_studio_apply run Studio tool commands on a new or given project     ->  preview PNG + Open-in-n0ise link + project file
     n0ise_lab_sketch   run a p5 sketch in a sandboxed frame                   ->  PNG
     n0ise_make         chain sketches, 3D, effects and a layout from one recipe ->  PNG or MP4 (make.mjs)
     n0ise_model_3d     build a 3D model from a script                         ->  four-view PNG + report + GLB
   Stateless by design: every result carries the whole project (small ones) and a #project= link that opens it in the live site; a short-lived
   in-memory draft id is a convenience only, so a restart or a second server instance loses nothing the client still holds. */
import zlib from 'node:zlib';
import {randomBytes} from 'node:crypto';
import {Registry,Design} from './studio.mjs';
import {check,model,functions,toGLB} from '../../src/model/agent.js';
import {EXAMPLES} from '../../src/model/examples.js';
import {makeBundle} from '../../src/model/p5bridge.js';
import {createMaker,find,runRecipe} from './make.mjs';
import {GUIDE} from './guide.mjs';

const fail = (msg,code = 'invalid') => { const e = Error(msg); e.design = true; e.code = code; throw e; };
const plain = v => JSON.parse(JSON.stringify(v));
const MAX_PROJECT_BYTES = 6e6, MAX_LINK = 150000, MAX_INLINE = 400000;

export const encodeProject = project => zlib.deflateRawSync(Buffer.from(JSON.stringify(project)),{level:9}).toString('base64url');
export const decodeProject = data => { try { return JSON.parse(zlib.inflateRawSync(Buffer.from(data,'base64url'),{maxOutputLength:MAX_PROJECT_BYTES}).toString('utf8')); } catch { fail('That project link could not be read.'); } };

export function createAgent({render,maker,publicBase = '',siteUrl = process.env.N0_SITE_URL || 'https://n0ise.art/studio',ttlMs = 60*60e3,now = () => Date.now()}) {
  const drafts = new Map();                                  /* draft_id -> {project, revision, at}; memory only */
  const sweep = () => { for (const [k,v] of drafts) if (v.at < now()-ttlMs) drafts.delete(k); while (drafts.size > 200) drafts.delete(drafts.keys().next().value); };
  const summary = p => p.layers.map(l => ({id:l.id,type:l.type,name:l.name,...(l.type === 'text' ? {text:l.text} : {}),...(l.type === 'adjustment' ? {kind:l.adj?.kind} : {})}));

  async function loadAssets(raw = {}) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length > 6) fail('assets must be an object with at most 6 entries: {id:{base64}}.');
    const out = {};
    for (const [id,a] of Object.entries(raw)) {
      if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(id)) fail(`Asset id "${String(id).slice(0,40)}" is not valid.`);
      if (typeof a?.base64 !== 'string' || a.base64.length > 11e6 || !/^[A-Za-z0-9+/=]+$/.test(a.base64)) fail(`Asset "${id}" must be {base64: <PNG, WebP or JPEG, up to 8 MB>}. URLs are not fetched.`);
      const bytes = Buffer.from(a.base64,'base64'), info = plain(Design.inspectImage(bytes));
      out[id] = {src:Design.dataUrl(info.mime,bytes),width:info.width,height:info.height,alpha:info.alpha};
    }
    return out;
  }

  const own = () => maker ||= createMaker();
  const tools = {
    async n0ise_list_tools({domain = 'studio',group,query,names,detail} = {}) {
      if (domain === 'make') return {domain,guide:GUIDE,results:find(query || '',{kind:['effect','sketch','model'].includes(group) ? group : undefined,limit:query || group ? 80 : 30}),hint:'Search with query (for example "print" or "glass") and narrow with group: effect, sketch or model.'};
      if (domain === 'model') return {domain,guide:'Write a script of piped functions, e.g. box(1,1,1) | bevel(0.1). Call n0ise_model_3d with it; errors say how to fix them.',functions:functions().map(f => ({signature:f.signature,pipe:!!f.pipe,doc:f.doc})),examples:EXAMPLES.map(e => ({id:e.id,about:e.about,script:detail ? e.script : undefined}))};
      if (domain === 'lab') return {domain,guide:'Write a p5.js sketch (global mode: setup() and draw()). n0ise_lab_sketch runs it in a sandboxed frame and returns a PNG. The sketch cannot reach the network or the page. p5 1.11.11.',params:{code:'string, up to 20000 characters',width:'64-1600',height:'64-1600',frames:'1-600, how many frames to run before the picture'}};
      const d = Registry.describe(); let list = d.tools;
      if (Array.isArray(names) && names.length) list = list.filter(t => names.includes(t.name));
      if (group) list = list.filter(t => t.group.toLowerCase().startsWith(String(group).toLowerCase()));
      if (query) { const q = String(query).toLowerCase(); list = list.filter(t => (t.name+' '+t.title+' '+t.summary+' '+t.group).toLowerCase().includes(q)); }
      const full = detail || (Array.isArray(names) && names.length);
      return {domain:'studio',registry:d.registry,count:list.length,total:d.tools.length,groups:[...new Set(d.tools.map(t => t.group))],
        tools:list.map(t => full ? t : {name:t.name,title:t.title,group:t.group,summary:t.summary,params:Object.keys(t.params.properties),required:t.required}),
        hint:full ? undefined : 'Pass names:["text.add"] (or detail:true) for full parameter schemas with ranges.',enums:full ? d.enums : {blend:d.enums.blend,shape:d.enums.shape,styleEffect:d.enums.styleEffect,font:'pass detail:true or names to include the font list'},notes:d.notes};
    },
    async n0ise_studio_apply({project,project_link,draft_id,canvas,background,commands,assets,preview_max = 1280} = {}) {
      sweep();
      if (!Number.isInteger(preview_max) || preview_max < 128 || preview_max > 2048) fail('preview_max must be a whole number from 128 to 2048.');
      let base, revision = 0;
      const given = [project,project_link,draft_id].filter(v => v !== undefined).length;
      if (given > 1) fail('Give only one of project, project_link or draft_id.');
      if (draft_id !== undefined) { const d = drafts.get(draft_id); if (!d) fail('That draft is no longer on this server. Pass the project (or project_link) from the last result instead.','not_found'); base = d.project; revision = d.revision; }
      else if (project_link !== undefined) { const m = /#project=([A-Za-z0-9_-]+)/.exec(String(project_link)); base = Registry.normalize(decodeProject(m ? m[1] : String(project_link))); }
      else if (project !== undefined) { if (JSON.stringify(project).length > MAX_PROJECT_BYTES) fail('The project is larger than 6 MB.'); base = Registry.normalize(plain(project)); }
      else {
        base = Registry.blank(canvas?.width ?? 1080,canvas?.height ?? 1350,background || '#111111');
      }
      const cmds = Array.isArray(commands) ? commands : [];
      const r = cmds.length ? Registry.run(base,cmds,{assets:await loadAssets(assets)}) : {project:base,results:[],changed:[]};
      const out = await render(r.project,{max:preview_max});
      const png = Buffer.isBuffer(out) ? out : out.png, warnings = Buffer.isBuffer(out) ? [] : out.warnings || [];
      const id = draft_id ?? randomBytes(12).toString('base64url'); revision += 1; drafts.set(id,{project:r.project,revision,at:now(),png});
      const body = JSON.stringify(r.project), enc = body.length < 1.2e6 ? encodeProject(r.project) : null;
      return {draft_id:id,revision,preview_url:publicBase ? `${publicBase}/p/${id}.png` : undefined,layers:summary(r.project),results:r.results,changed:r.changed,warnings,
        links:{open_in_n0ise:enc && enc.length <= MAX_LINK ? `${siteUrl}#project=${enc}` : null,note:enc && enc.length <= MAX_LINK ? 'Opens the editable project in n0ise as a new project. Nothing is uploaded: the project is inside the link.' : 'The project is too large for a link. Save the project JSON below as a .n0studio.json file and open it with File > Open in n0ise Studio.'},
        project:body.length <= MAX_INLINE ? r.project : undefined,project_bytes:body.length,_png:png};
    },
    async n0ise_lab_sketch({code,width = 800,height = 800,frames = 1} = {}) {
      if (typeof code !== 'string' || !code.trim() || code.length > 20000) fail('code must be a p5.js sketch of 1 to 20000 characters.');
      for (const [k,v,lo,hi] of [['width',width,64,1600],['height',height,64,1600],['frames',frames,1,600]]) if (!Number.isInteger(v) || v < lo || v > hi) fail(`${k} must be a whole number from ${lo} to ${hi}.`);
      if (!render.sketch) fail('This server cannot run sketches.','unavailable');
      return {width,height,frames,code,_png:await render.sketch({code,width,height,frames}),note:'To keep editing, paste the code into n0ise Lab (https://n0ise.art/lab). The picture is frame '+frames+'.'};
    },
    async n0ise_make({recipe,pictures = {},preview_max = 1280} = {}) {
      if (JSON.stringify(recipe ?? null).length > 200000) fail('The recipe is larger than 200 KB. Send pictures in "pictures", not inside the recipe.');
      const given = {}; for (const [id,a] of Object.entries(await loadAssets(pictures))) given[id] = a.src;
      const r = await runRecipe(recipe,{maker:own(),agent:{tools},pictures:given}), movie = r.movie && r.movie.length <= 12e6 ? r.movie.toString('base64') : undefined;
      return {width:r.width,height:r.height,seconds:r.seconds,steps:r.steps,design:r.design,mp4_bytes:r.movie?.length,mp4_base64:movie,png_base64:r.movie || r.design || r.png.length > 6e6 ? undefined : r.png.toString('base64'),
        note:r.movie ? (movie ? 'Save mp4_base64 as an .mp4 file. The picture is its first frame.' : 'The movie is larger than 12 MB. Use a smaller size, or run: node tools/n0.mjs make recipe.json --out movie.mp4') : r.design ? 'An editable Studio design: text and layers stay live.' : 'To add live text, put Studio commands in layout.',_png:r.png};
    },
    async n0ise_model_3d({script,size = 480,format = 'glb'} = {}) {
      if (typeof script !== 'string' || !script.trim() || script.length > 20000) fail('script must be a model script of 1 to 20000 characters. Call n0ise_list_tools with domain:"model" for the language.');
      if (!Number.isInteger(size) || size < 128 || size > 1024) fail('size must be a whole number from 128 to 1024.');
      const c = check(script,{render:true,svg:false,size,deflate:b => zlib.deflateSync(b)});
      if (!c.ok) return {ok:false,errors:c.errors,findings:c.findings,report:c.report};
      const r = model(script)._result, glb = toGLB(r), bundle = makeBundle({name:'agent-model',script,meshes:undefined});
      return {ok:true,clean:c.clean,summary:c.summary,report:c.report,findings:c.findings,glb_bytes:glb.length,glb_base64:glb.length <= 1.5e6 ? Buffer.from(glb).toString('base64') : undefined,bundle:bundle && JSON.stringify(bundle).length < 400000 ? bundle : undefined,script,
        note:glb.length <= 1.5e6 ? 'Save glb_base64 as model.glb, or open bundle in the n0ise 3D page (Import).' : 'The GLB is larger than 1.5 MB; run the script with node tools/model.mjs --out model.glb.',_png:c.sheet?.png ? Buffer.from(c.sheet.png) : null};
    }
  };
  return {tools,summary,close:() => maker?.close(),preview:id => { const d = drafts.get(id); return d && d.at >= now()-ttlMs ? d.png : null; }};
}
