#!/usr/bin/env node
/* n0ise MCP bridge.
   An AI client (Claude Code, Claude Desktop, any MCP host) talks to this process over stdio. This process runs a tiny
   WebSocket server on 127.0.0.1:8787. Open n0ise 3D with ?mcp=1 (or tap "Connect AI") and the page connects to it.
   Every tool is forwarded to the page's scene API (src/studio-api.js) and the JSON result comes back.
   Nothing leaves your machine: the socket only listens on localhost. */
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {WebSocketServer} from 'ws';
import {z} from 'zod';
import fs from 'node:fs';
import path from 'node:path';

const PORT=+process.env.N0_PORT||8787,TIMEOUT=+process.env.N0_TIMEOUT||90000;
const log=(...a)=>console.error('[n0ise-mcp]',...a);
let seq=0;const pending=new Map(),pages=new Map();

const wss=new WebSocketServer({host:'127.0.0.1',port:PORT});
wss.on('listening',()=>log('waiting for the page on ws://127.0.0.1:'+PORT));
wss.on('error',e=>log('socket error: '+e.message+(e.code==='EADDRINUSE'?' (another bridge is already running; set N0_PORT)':'')));
wss.on('connection',(ws,req)=>{
  const workspace=req.url==='/vector'?'vector':'scene';
  const previous=pages.get(workspace);
  if(previous?.readyState===1)previous.close(4000,'replaced');
  pages.set(workspace,ws);log('page connected', req.headers['user-agent']?.slice(0,40), req.url);
  ws.on('message',buf=>{let m;try{m=JSON.parse(String(buf));}catch(e){return;}
    if(m.id!=null&&pending.get(m.id)?.ws===ws){const p=pending.get(m.id);pending.delete(m.id);clearTimeout(p.t);m.error?p.rej(new Error(m.error)):p.res(m.result);}});
  ws.on('close',()=>{pending.forEach((p,id)=>{if(p.ws===ws){clearTimeout(p.t);p.rej(new Error('The page disconnected. Reopen the workspace and try again.'));pending.delete(id);}});if(pages.get(workspace)===ws){pages.delete(workspace);log('page disconnected');}});
});
function call(args,workspace='scene'){
  return new Promise((res,rej)=>{
    const page=pages.get(workspace);
    if(!page||page.readyState!==1)return rej(new Error(workspace==='vector'?'Open lab.html?mcp=vector to connect Vector Lab.':'n0ise 3D isn’t connected. Open 3d.html?mcp=1 in a browser (or tap Connect AI), then try again.'));
    const id=++seq,t=setTimeout(()=>{pending.delete(id);rej(new Error('The page didn’t answer in time.'));},TIMEOUT);
    pending.set(id,{res,rej,t,ws:page});page.send(JSON.stringify({id,args}));
  });
}

const server=new McpServer({name:'n0ise',version:'0.1.0'},{instructions:
`You are building a 3D scene in n0ise 3D, live in the user's browser. Units are metres, rotation is degrees, colours are '#rrggbb'.
Objects sit with their base at pos.y (pos.y=0 is the floor). Use dims:[w,h,d] to give an object an exact size.
Typical loop: n0_environment (ground, sky colour, sun, shadows) → n0_add shapes or models → n0_render and LOOK at the picture → fix with n0_set → n0_walk to test the space.
n0_scene returns exact bounds, so use it to align things instead of guessing. n0_batch runs many commands in one round trip.
For Vector Lab, use n0_vector with command {cmd:'describe'}. The designer reviews proposed changes in Lab.`});

const text=o=>({content:[{type:'text',text:typeof o==='string'?o:JSON.stringify(o,null,1)}]});
const fail=e=>({isError:true,content:[{type:'text',text:String(e&&e.message||e)}]});
const wrap=fn=>async a=>{try{return await fn(a);}catch(e){return fail(e);}};
const V3=z.array(z.number()).length(3);
const ID={id:z.number().int().optional().describe('Object id from n0_scene'),name:z.string().optional().describe('Object name, if no id')};
const LOOK={color:z.string().optional().describe('#rrggbb'),metalness:z.number().min(0).max(1).optional(),roughness:z.number().min(0).max(1).optional(),emissive:z.string().optional().describe('#rrggbb glow colour'),opacity:z.number().min(0).max(1).optional()};
const PHYS=z.object({type:z.enum(['static','dynamic','kinematic','none']).optional(),shape:z.enum(['box','sphere','capsule','cylinder','hull']).optional(),mass:z.number().optional(),bounce:z.number().optional(),friction:z.number().optional()}).optional().describe('physics body settings');
const XFORM={pos:V3.optional().describe('[x,y,z] metres; y is the base of the object'),rot:V3.optional().describe('[x,y,z] degrees'),dims:V3.optional().describe('exact [width,height,depth] in metres'),size:z.number().optional().describe('longest side in metres'),scale:z.union([z.number(),V3]).optional().describe('raw scale multiplier (prefer dims)')};
const fwd=cmd=>wrap(async a=>text(await call({cmd,...a})));

server.tool('n0_status','Is the n0ise page connected to this bridge?',{},wrap(async()=>text({connected:pages.get('scene')?.readyState===1,vectorConnected:pages.get('vector')?.readyState===1,port:PORT})));
server.tool('n0_describe','List every scene command and its arguments. topic modify or make lists every modifier or made shape with its settings and ranges.',{topic:z.enum(['modify','make']).optional()},fwd('describe'));
server.tool('n0_scene','Read the whole scene: objects (id, name, pos, rot, size, bounds, colour), lights, camera, environment.',{},fwd('scene'));
server.tool('n0_add','Add a shape (cube, sphere, torus, knot, plane, cylinder, cone, capsule) or import a model/photo from a URL or base64 (glb, gltf, obj, stl, ply, splat, jpg, png).',
  {type:z.string().optional().describe('cube|sphere|torus|knot|plane|cylinder|cone|capsule, or ready-made human|wall|floor|platform|pillar|crate|ball'),url:z.string().optional().describe('http(s) or same-origin URL of a model or image'),data:z.string().optional().describe('base64 file bytes (use with filename)'),filename:z.string().optional(),name:z.string().optional(),...XFORM,...LOOK,phys:PHYS},fwd('add'));
server.tool('n0_set','Change an object: move, rotate, resize, recolour, rename, hide.',{...ID,newName:z.string().optional(),visible:z.boolean().optional(),...XFORM,...LOOK,phys:PHYS},fwd('set'));
server.tool('n0_delete','Delete an object.',ID,fwd('delete'));
server.tool('n0_duplicate','Copy a shape.',{...ID,name:z.string().optional(),pos:V3.optional()},fwd('duplicate'));
const REC=z.record(z.string(),z.any());
server.tool('n0_make','Make a solid that keeps its settings: text (any words and font), lathe (a profile spun round), coil, loop, path (a tube along points), logo (outlines), terrain, rock. Call n0_describe with topic "make" for every setting and range.',{type:z.enum(['text','logo','lathe','coil','loop','path','terrain','rock']),params:REC.optional(),name:z.string().optional(),...XFORM,...LOOK},fwd('make'));
server.tool('n0_modify','Non-destructive modifiers on a mesh, in order: array, radial, mirror, subdivide, bevel, relax, bend, twist, taper, stretch, spherify, inflate, noise, ripple, solidify, lattice, explode, fuse, decimate. add appends, stack replaces all, edit changes one, shape changes a made shape (for example its text), apply bakes. Returns the stack, triangle count and any errors. Call n0_describe with topic "modify" for ranges.',{...ID,add:z.union([REC,z.array(REC)]).optional().describe('{t:"bend",p:{angle:90,axis:"x"}} or a list'),stack:z.array(REC).optional(),edit:z.object({index:z.number().int(),params:REC.optional(),on:z.boolean().optional()}).optional(),remove:z.number().int().optional(),clear:z.boolean().optional(),shape:REC.optional(),shade:z.enum(['auto','flat','smooth']).optional(),apply:z.boolean().optional()},fwd('modify'));
server.tool('n0_mesh','Edit the faces of a mesh that point one way: extrude, inset, bevel, push, delete, subdivide or flatten. amount is metres.',{...ID,op:z.enum(['extrude','inset','bevel','push','delete','subdivide','flatten']),faces:z.union([z.enum(['all','top','bottom','left','right','front','back']),V3]).optional(),amount:z.number().optional(),within:z.number().optional().describe('degrees, default 30')},fwd('mesh'));
server.tool('n0_scatter','Spread copies of one mesh over the surface of another, as a new object.',{on:z.union([z.string(),z.number()]),item:z.union([z.string(),z.number()]),count:z.number().int().optional(),scale:z.number().optional(),vary:z.number().optional(),seed:z.number().int().optional(),align:z.boolean().optional(),sink:z.number().optional(),name:z.string().optional()},fwd('scatter'));
server.tool('n0_convert','Turn a model, posed character or drawing into one plain mesh that n0_modify and n0_mesh accept. The original is hidden.',ID,fwd('convert'));
server.tool('n0_select','Select an object (shows its gizmo for the human).',ID,fwd('select'));
server.tool('n0_light','Add, change or remove a light. type: point, spot or dir.',{op:z.enum(['add','set','delete','clear']).optional(),id:z.string().optional().describe('light id like L1'),type:z.enum(['point','spot','dir']).optional(),pos:V3.optional(),target:V3.optional(),color:z.string().optional(),intensity:z.number().optional(),angle:z.number().optional()},fwd('light'));
server.tool('n0_environment','Sky colour, ground plane, fog, sun, shadows, grid.',{bg:z.string().optional(),envIntensity:z.number().optional(),sun:z.object({intensity:z.number().optional(),pos:V3.optional(),color:z.string().optional()}).optional(),
  ground:z.union([z.boolean(),z.object({color:z.string().optional(),size:z.number().optional()})]).optional(),fog:z.union([z.null(),z.object({color:z.string().optional(),near:z.number().optional(),far:z.number().optional()})]).optional(),grid:z.boolean().optional(),shadows:z.boolean().optional()},fwd('environment'));
server.tool('n0_camera','Move the orbit camera. Give pos/target, or lookAt an object, or frame everything.',{pos:V3.optional(),target:V3.optional(),fov:z.number().optional(),lookAt:z.string().optional().describe('object name or id'),frame:z.boolean().optional()},fwd('camera'));
server.tool('n0_view','Display mode: shaded, clay, normal, depth, wire.',{mode:z.enum(['shaded','clay','normal','depth','wire'])},fwd('view'));
server.tool('n0_look','Turn the effect look over the scene on or off (off for a clean 3D render).',{on:z.boolean()},fwd('look'));
server.tool('n0_walk','Enter or leave first-person walk mode. Collision uses object bounds; floor is y=0.',{on:z.boolean(),pos:V3.optional(),yaw:z.number().optional().describe('degrees; 0 looks toward -z')},fwd('walk'));
server.tool('n0_sim','Physics. op play (build bodies from the scene and run), pause, reset (put everything back), gravity. Mark objects dynamic with phys first.',{op:z.enum(['play','pause','reset','gravity']),g:z.number().optional()},fwd('sim'));
server.tool('n0_sdf','Model with signed distance fields: smooth-blended primitives (sphere, box, roundbox, capsule, cylinder, cone, torus, plane) combined with union, subtract and intersect and a blend radius k, baked to a mesh that stays editable. op: add (recipe), get, set (whole recipe, tree, res or crease), outline (every part with its path, plus warnings: cheap, use it to look), edit (change one part by name or path without resending the tree), measure (size, volume, closed mesh, warnings), parts (ready-made parts and material presets: bolt, knob, gear, hinge, handle, pipe, lens, wheel, mug…; use {part:"bolt"} and {repeat:{…},of:…} for fine detail), describe (node format and limits). After a few edits call n0_sdf_view to LOOK at the model. Name your parts, then use edit. Run op describe first.',{op:z.enum(['add','get','set','outline','edit','measure','parts','describe']).optional(),...ID,edits:z.array(z.record(z.any())).optional().describe('[{node:"stem",set:{r:0.04}},{node:"base",move:[0,0.1,0]},{node:"shade",rename:"lampshade"},{node:"stem",duplicate:true,offset:[0.2,0,0]},{node:"bulb",remove:true},{parent:"root",add:{t:"sphere",r:0.07,name:"bulb",pos:[0,1,0]}}]; node is a name, a path like "0.2" or "root"; set:{field:null} removes a field'),newName:z.string().optional(),recipe:z.record(z.any()).optional().describe('{sdf:1,res:48,crease:40,materials:[{name,color}],tree:{t:"union",k:0.2,children:[{t:"sphere",r:0.5,pos:[0,0.5,0]},...]}}'),tree:z.record(z.any()).optional(),res:z.number().optional(),crease:z.number().optional(),name:z.string().optional(),pos:V3.optional(),rot:V3.optional(),scale:z.number().optional(),color:z.string().optional()},fwd('sdf'));
server.tool('n0_sdf_view','Look at an SDF model: one picture with it from several angles (front, side, top, iso; also back, left, bottom, low, iso back). Use after every few edits and fix what looks wrong. focus zooms to one named part.',{...ID,views:z.array(z.string()).max(6).optional(),focus:z.string().optional(),pass:z.enum(['beauty','clay','normal']).optional().describe('clay shows shape without colour, normal shows surface direction'),size:z.number().int().min(200).max(1000).optional(),isolate:z.boolean().optional(),light:z.number().min(.1).max(3).optional().describe('1 is bright, default 0.7')},
  wrap(async a=>{const r=await call({cmd:'sdf',op:'view',...a});return{content:[{type:'image',data:r.base64,mimeType:r.mime},{type:'text',text:`${r.object} · ${r.views.join(', ')}${r.focus?' · focus '+r.focus:''}`}]};}));
server.tool('n0_clear','Remove every object and light.',{},fwd('clear'));
server.tool('n0_batch','Run several commands in one call. ops is a list like [{cmd:"add",type:"cube",...},{cmd:"set",...}].',{ops:z.array(z.record(z.any())),stopOnError:z.boolean().optional()},fwd('batch'));
server.tool('n0_run','Send any raw command object to the scene API (see n0_describe).',{command:z.record(z.any())},wrap(async a=>text(await call(a.command))));
server.tool('n0_core','n0ise Core (the terrain, sea and physics world at core.html?mcp=1). command is one Core command such as {cmd:"scene.new",preset:"blank"}, {cmd:"terrain.stroke",tool:"raise",center:[0,0],radius:10}, {cmd:"environment.set",time:18}, {cmd:"world.import",world:{...}}. Models and scenes: model.search, model.add {name,at:[x,z],yawDeg,height}, model.set, model.import, scale.check/fix/audit, scene.library, scene.template, character.import/setup/reset (examples in AI.md). Same validation, limits and undo as the UI. Run n0_core_describe for the list.',{command:z.record(z.any())},wrap(async a=>text(await call({cmd:'core',command:a.command}))));
// ---- Scout and Direct: compact tools over the SAME Core gateway the editor uses (direction.* commands). They change sequence data only: no scripts, no shell, no file access. ----
const dc = command => call({ cmd: 'core', command });
const EDIT = z.object({ cmd: z.string().regex(/^direction\.[a-z]+$/, 'Only direction.* editing commands are allowed in a draft') }).passthrough();
server.tool('n0_direct_find', 'Scout and Direct: find roles, anchors, shots, takes, stills, take markers and scene entities by id or label. Start here to see what exists. Compact; at most 40 matches.', { q: z.string().optional(), kind: z.enum(['role', 'anchor', 'shot', 'take', 'still', 'marker', 'entity']).optional() }, wrap(async a => text(await dc({ cmd: 'direction.find', ...a }))));
server.tool('n0_direct_read', 'Scout and Direct: read one shot (shot:"s2") or a time range (from, to, step seconds) with its shots, markers and camera samples. Also returns the project rev you must base a draft on.', { shot: z.string().optional(), from: z.number().optional(), to: z.number().optional(), step: z.number().optional() }, wrap(async a => text(await dc({ cmd: 'direction.read', ...a }))));
server.tool('n0_direct_propose', 'Scout and Direct: propose a bounded edit (at most 40 direction.* commands: direction.shotfrom, direction.patch, direction.reorder, direction.shot, direction.scene, direction.end...). Nothing changes yet. Returns a draft id, the changed ids and a short diff. Use direction.patch with only the fields you mean to change so a person\'s other edits are never flattened. Then preview, then apply or discard.', { label: z.string().max(80).optional(), commands: z.array(EDIT).min(1).max(40) }, wrap(async a => text(await dc({ cmd: 'direction.propose', label: a.label, commands: a.commands, by: 'agent' }))));
server.tool('n0_direct_preview', 'Scout and Direct: camera and role poses at chosen frames of a draft (or the project): give times, or a shot id for start/middle/end. render:true also returns small rendered stills when a world is running.', { draft: z.string().optional(), shot: z.string().optional(), times: z.array(z.number()).max(12).optional(), render: z.boolean().optional() },
  wrap(async a => { const r = await dc({ cmd: 'direction.preview', ...a }); const imgs = (r.frames || []).filter(f => f.image).map(f => ({ type: 'image', data: String(f.image).replace(/^data:image\/\w+;base64,/, ''), mimeType: 'image/jpeg' })); if (r.frames) r.frames.forEach(f => { delete f.image; }); return { content: [{ type: 'text', text: JSON.stringify(r, null, 1) }, ...imgs] }; }));
server.tool('n0_direct_apply', 'Scout and Direct: apply a draft as ONE undoable step. If a person edited the project after the draft was made, this stops with direction.stale, naming the ids both sides touched. Nothing is overwritten. Read the project again and propose a fresh draft, or direction.rebase only when it says canRebase.', { draft: z.string() }, wrap(async a => text(await dc({ cmd: 'direction.apply', draft: a.draft }))));
server.tool('n0_direct_discard', 'Scout and Direct: drop a draft without changing anything.', { draft: z.string() }, wrap(async a => text(await dc({ cmd: 'direction.discard', draft: a.draft }))));
server.tool('n0_direct_rebase', 'Scout and Direct: move a stale draft onto the current revision. Only works when the draft touches none of the ids that changed; you still have to apply it afterwards.', { draft: z.string() }, wrap(async a => text(await dc({ cmd: 'direction.rebase', draft: a.draft }))));
server.tool('n0_capabilities', 'What Scout and Direct (and capture, sequences, audio, doors) support on each ROUTE: core.blank, core.city, core.streamed, first-light. Check this before relying on a feature: "works in the generated City" does not mean it works in streamed Cape Town.', { route: z.string().optional() }, wrap(async a => text(await dc({ cmd: 'capabilities', ...(a.route ? { route: a.route } : {}) }))));
server.tool('n0_core_describe','List every n0ise Core command, its arguments and the limits.',{},wrap(async()=>text(await call({cmd:'core',command:{cmd:'describe'}}))));
server.tool('n0_vector','Read Vector Lab or preview a validated vector action in lab.html?mcp=vector. The designer applies changes from the preview.',{command:z.record(z.any())},
  wrap(async a=>text(await call({command:a.command},'vector'))));
server.tool('n0_render','Render the scene to a picture you can look at. pass: beauty (with the look), clean, clay, normal, depth, wire.',{pass:z.enum(['beauty','clean','clay','normal','depth','wire']).optional(),width:z.number().int().min(160).max(3600).optional()},
  wrap(async a=>{const r=await call({cmd:'render',...a});return{content:[{type:'image',data:r.base64,mimeType:r.mime},{type:'text',text:`${r.pass} ${r.width}x${r.height}`}]};}));
server.tool('n0_export','Export the scene to a file on this computer. format: glb or zip (project). Returns the path.',{format:z.enum(['glb','zip']),path:z.string().optional().describe('output file path; defaults to ./n0ise-exports/')},
  wrap(async a=>{const r=await call({cmd:'export',format:a.format});const out=path.resolve(a.path||path.join('n0ise-exports',`scene-${Date.now()}.${a.format}`));
    fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,Buffer.from(r.base64,'base64'));return text({saved:out,bytes:fs.statSync(out).size});}));

/* n0 film works in Node, so these need no open page */
server.tool('n0_film_guide','Read this before n0_film. The whole format for scenes, camera shots and movies on one page. With `about` (a kit piece, a place, "materials"...) it lists the settings of that one.',{about:z.string().optional()},
  wrap(async a=>{const g=await import('../film/guide.mjs');return text(a.about?g.filmList(a.about):g.filmGuide());}));
server.tool('n0_film','Make a detailed world and film it: one JSON spec with a place, things, time, weather and shots becomes path-traced pictures. Returns one sheet with every shot (or the shots you name) to look at. Needs no open page. Add out:"name.mp4" for a movie, "name.glb" for a model or "name.png" for a full-quality picture on this computer.',{spec:z.record(z.any()),shot:z.string().optional().describe('shot names or numbers, separated by commas'),quality:z.enum(['draft','preview','standard','high','final']).optional(),out:z.string().optional()},
  wrap(async a=>{const [{open,contact,summary},{Renderer,png,save},{filmGLB}]=await Promise.all([import('../film/cli.mjs'),import('../film/render.mjs'),import('../../src/film/glb.js')]);const {film}=await open(a.spec),info=summary(film),out=a.out&&path.resolve(a.out);
    if(out)fs.mkdirSync(path.dirname(out),{recursive:true});if(out?.endsWith('.glb')){fs.writeFileSync(out,filmGLB(film,{encode:t=>png(t.rgba,t.w,t.h),...await(await import('../film/bake.mjs')).baker()}).bytes);return text({saved:out,...info});}
    const shots=a.shot?film.shots.filter((s,i)=>a.shot.split(',').some(q=>q.trim()===s.name||q.trim()===String(i+1))):film.shots;if(!shots.length)throw Error('There is no shot "'+a.shot+'". Shots: '+film.shots.map(s=>s.name).join(', ')+'.');
    const r=new Renderer(film);try{if(out&&/\.(mp4|gif)$/.test(out)){await r.movie(out,{quality:a.quality||'preview',shots});return text({saved:out,...info});}
      const pics=[];for(const s of shots)pics.push(await r.still(s,{quality:a.quality||'draft',width:out?undefined:640}));const sheet=pics.length>1?contact(pics):pics[0];if(out)save(out,sheet);return{content:[{type:'image',data:Buffer.from(png(sheet.rgba,sheet.w,sheet.h)).toString('base64'),mimeType:'image/png'},{type:'text',text:JSON.stringify({...(out?{saved:out}:{}),...info},null,1)}]};}finally{await r.close();}}));

await server.connect(new StdioServerTransport());
log('MCP ready on stdio');
