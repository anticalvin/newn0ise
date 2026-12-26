/* MCP (JSON-RPC 2.0) for the design service: initialize, tools/list, tools/call. Shared by HTTP and stdio. */
const PROTOCOLS = ['2025-06-18','2025-03-26','2024-11-05'];
const LAYER_DOC = `DesignSpec v1: {version:1, name?, canvas:{width,height}, layers:[...]} with layers listed bottom to top. Every layer has id (a-z 0-9 _ -, 2-40 chars, stable), name?, opacity? (0-100), rotation? (degrees); x,y = layer CENTRE in canvas pixels from the top-left.
background {fill} · shape {shape:'rectangle'|'ellipse'|'triangle', width,height, fill, stroke?, strokeWidth?} · text {text, font, fontSize 8-600, fontWeight?, fill} · image {asset, width, scale? (percent), subject? (true = must be transparent)} · adjustment {kind: levels|brightcontrast|exposure|vibrance|huesat|photofilter|desaturate|posterize, params?}.
Colours are #rrggbb. Fonts are Studio fonts such as Anton, Bebas Neue, Inter, Space Grotesk, Playfair Display, DM Serif Display, sans-serif. Use up to 40 layers.`;
export const TOOLS = [
  {name:'create_studio_design',title:'Create an editable n0ise Studio design',
   description:'Creates an editable n0ise Studio project (real layers: background, shapes, native text, a transparent subject image, an adjustment) and returns a preview, the layer list with stable ids, a short-lived "Open in n0ise" link and a project-file download. Do not write image bytes. Provide the subject as assets:{subject:{generate:{prompt}}} (one generated transparent image) or {fixture:"subject"} for a test image. '+LAYER_DOC+' Use idempotency_key so a retry does not repeat work.',
   inputSchema:{type:'object',required:['spec'],additionalProperties:false,properties:{
     spec:{type:'object',description:'The DesignSpec.',required:['version','canvas','layers'],properties:{version:{const:1},name:{type:'string',maxLength:120},canvas:{type:'object',required:['width','height'],properties:{width:{type:'integer',minimum:64,maximum:4096},height:{type:'integer',minimum:64,maximum:4096}}},layers:{type:'array',minItems:1,maxItems:40,items:{type:'object',required:['id','type'],properties:{id:{type:'string',pattern:'^[a-z0-9][a-z0-9_-]{1,39}$'},type:{enum:['background','shape','text','image','adjustment']}}}}}},
     assets:{type:'object',description:'Asset id -> {generate:{prompt}} | {fixture:"subject"} | {base64}. Referenced by image layers.',additionalProperties:{type:'object'}},
     idempotency_key:{type:'string',minLength:6,maxLength:80}}},
   annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true,openWorldHint:false}},
  {name:'revise_studio_design',title:'Revise a design by layer id',
   description:'Applies typed changes to an existing design draft by layer id and returns a new revision with fresh links. Never regenerates images. Operations: {op:"edit_text",id,text} {op:"set_fill",id,fill} {op:"set_opacity",id,opacity} {op:"move",id,x,y | dx,dy} {op:"resize",id, scale (image, percent) | fontSize (text) | width,height (shape)}. expectedRevision must be the revision you last received; a stale revision or unknown layer id is rejected and nothing changes. The Studio copy a person already opened is never overwritten: each revision opens as its own new project.',
   inputSchema:{type:'object',required:['draft','expectedRevision','operations'],additionalProperties:false,properties:{draft:{type:'string'},expectedRevision:{type:'integer',minimum:1},operations:{type:'array',minItems:1,maxItems:40,items:{type:'object',required:['op','id'],properties:{op:{enum:['edit_text','set_fill','set_opacity','move','resize']},id:{type:'string'}}}},idempotency_key:{type:'string',minLength:6,maxLength:80}}},
   annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true,openWorldHint:false}}
];

const RO = {readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false};
const CMD = {type:'object',required:['tool'],additionalProperties:false,properties:{tool:{type:'string',description:'A tool name from n0ise_list_tools, e.g. "text.add" or "adjust.exposure".'},args:{type:'object',description:'That tool\'s parameters. Layer tools take {layer:"<layer id>"}.'}}};
export const AGENT_TOOLS = [
  {name:'n0ise_list_tools',title:'List n0ise tools',
   description:'START HERE. Lists what n0ise can do. domain "studio" (default): the 2D editor\'s command registry (canvas, shapes, text, images, layer styles, adjustments, ...), each with typed parameters and ranges; filter with group or query, and pass names:[...] for full schemas. domain "model": the 3D model script language. domain "lab": the p5 sketch runner. The list grows as n0ise gains tools, so read it instead of assuming.',
   inputSchema:{type:'object',additionalProperties:false,properties:{domain:{enum:['studio','make','model','lab']},group:{type:'string',description:'Start of a group name, e.g. "Layers", "Adjust", "Layer styles".'},query:{type:'string',description:'Words to search names and descriptions.'},names:{type:'array',items:{type:'string'},maxItems:20,description:'Return full schemas for these tools.'},detail:{type:'boolean'}}},annotations:RO},
  {name:'n0ise_studio_apply',title:'Make or change a Studio design',
   description:'Runs Studio tool commands (see n0ise_list_tools) on a project and returns a PNG preview, the layer list with stable ids, an "Open in n0ise" link (the editable project lives inside the link, nothing is uploaded) and the project JSON. With no project it starts a blank canvas (canvas.width/height, background colour), so one call can build a whole design: commands run in order, all or nothing, and a bad command changes nothing and says how to fix it. To keep editing, pass back draft_id, or project / project_link from the last result. LOOK at the preview, read warnings, fix, and call again. Images come in as assets:{id:{base64}} (PNG/WebP/JPEG up to 8 MB) and are placed with image.add. Positions are canvas pixels from the top-left, x,y is the layer centre.',
   inputSchema:{type:'object',additionalProperties:false,properties:{
     commands:{type:'array',maxItems:60,items:CMD,description:'Ordered tool commands, e.g. [{"tool":"text.add","args":{"text":"HELLO","font":"Anton","fontSize":200}}].'},
     canvas:{type:'object',properties:{width:{type:'integer',minimum:64,maximum:4096},height:{type:'integer',minimum:64,maximum:4096}},description:'Only for a new project. Default 1080 x 1350.'},
     background:{type:'string',pattern:'^#[0-9a-fA-F]{6}$',description:'Only for a new project. Default #111111.'},
     draft_id:{type:'string',description:'Continue the draft from the last result (kept in server memory for an hour).'},
     project:{type:'object',description:'A full project (the .n0studio.json from a previous result).'},project_link:{type:'string',description:'An Open-in-n0ise link from a previous result.'},
     assets:{type:'object',additionalProperties:{type:'object',properties:{base64:{type:'string'}}},description:'id -> {base64}. Referenced by image.add.'},
     preview_max:{type:'integer',minimum:128,maximum:2048,description:'Longest side of the preview in pixels. Default 1280.'}}},
   annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false}},
  {name:'n0ise_make',title:'Make art from a recipe',
   description:'The quickest way to make something striking. One recipe chains p5 sketches, lit 3D models, 3D scenes with solid text and modifiers (bend, twist, lattice, scatter and more), hundreds of effects, your pictures and a Studio text layout, and returns a PNG, an MP4 (when the recipe has seconds) or an editable design. Example: {"size":"4:5","steps":[{"id":"back","sketch":"truchet"},{"id":"ring","model":"torus(1,0.32) | rot(x=60)","look":"chrome"},{"id":"mix","stack":["back","ring"]},{"id":"print","effect":"newsprint"}]}. Call n0ise_list_tools with domain "make" for the full format and to search effects, sketches and 3D parts by word.',
   inputSchema:{type:'object',required:['recipe'],additionalProperties:false,properties:{recipe:{type:'object',required:['steps'],properties:{size:{description:'1:1, 4:5, 3:4, 9:16, 16:9, 4:3 or [width,height].'},seed:{type:'integer'},seconds:{type:'number',minimum:0,maximum:20},fps:{type:'integer',minimum:6,maximum:60},steps:{type:'array',minItems:1,maxItems:24,items:{type:'object'}},layout:{type:'array',maxItems:60,items:{type:'object'}},background:{type:'string'}}},
     pictures:{type:'object',additionalProperties:{type:'object',properties:{base64:{type:'string'}}},description:'id -> {base64}. Use the id in a picture step.'}}},annotations:RO},
  {name:'n0ise_lab_sketch',title:'Run a p5.js sketch',
   description:'Runs a p5.js sketch (global mode with setup() and draw()) in a sandboxed frame (no network, no access to the page) and returns a PNG of the result after the given number of frames. Use it for generative art, patterns and textures; paste the code into n0ise Lab to keep working.',
   inputSchema:{type:'object',required:['code'],additionalProperties:false,properties:{code:{type:'string',maxLength:20000},width:{type:'integer',minimum:64,maximum:1600},height:{type:'integer',minimum:64,maximum:1600},frames:{type:'integer',minimum:1,maximum:600,description:'Frames to run before the picture. Default 1.'}}},annotations:RO},
  {name:'n0ise_model_3d',title:'Build a 3D model from a script',
   description:'Builds a detailed 3D model from a script of piped functions, for example rbox(1,0.1,0.6,0.02) | mat("walnut"). Returns a lit picture, sizes, a watertightness check, errors with fixes, a review of what still looks unfinished, and a GLB with textures plus an n0ise bundle. Read the language first: n0ise_list_tools with domain "model". Then work in a loop: block out the big shapes, LOOK at the picture, add parts and materials, use focus and section to check each area, and act on the review.',
   inputSchema:{type:'object',required:['script'],additionalProperties:false,properties:{script:{type:'string',maxLength:20000},size:{type:'integer',minimum:128,maximum:1024,description:'Height of each view in pixels. Default 480.'},
     views:{type:'array',minItems:1,maxItems:6,items:{enum:['hero','front','back','right','left','top','bottom','low','high','hero_left','hero_back']},description:'Default hero, front, right, top.'},az:{type:'number',description:'Any camera angle around, in degrees.'},el:{type:'number',description:'Camera height, in degrees.'},zoom:{type:'number',minimum:0.1,maximum:20},
     focus:{type:'array',items:{type:'string'},description:'Frame these parts up close.'},only:{type:'array',items:{type:'string'},description:'Show only these parts.'},hide:{type:'array',items:{type:'string'},description:'Leave these parts out, to see behind them.'},section:{type:'string',description:'Cut the model open: x=0, y=0.4, or z=0- for the other half.'},
     mode:{enum:['lit','clay','parts','normal','wire','plain']},labels:{type:'boolean',description:'Write the part names on the picture.'},lods:{type:'array',maxItems:4,items:{type:'number',exclusiveMinimum:0,exclusiveMaximum:1},description:'Also export lighter versions, e.g. [0.5, 0.2].'},collision:{type:'boolean',description:'Also export UCX_ collision hulls for game engines.'}}},annotations:RO}
];
const text = r => `${r.replayed ? 'Same request as before, no new work done. ' : ''}Design ${r.draft_id} revision ${r.revision}, ${r.canvas.width} × ${r.canvas.height}.\nLayers (top first): ${r.layers.map(l => `${l.id} (${l.type}${l.text ? ': "'+l.text+'"' : ''})`).join(', ')}.\nOpen in n0ise: ${r.links.open_in_n0ise}\nProject file: ${r.links.project_download}\nLinks expire at ${r.link_expires_at}; the project file keeps working after that.${r.warnings?.length ? '\nLayout warnings (fix with revise_studio_design, look at the preview):\n- '+r.warnings.map(w => w.message).join('\n- ') : '\nLayout check: no problems found.'}`;
const mdText = (name,r) => {
  if (name === 'n0ise_studio_apply') return `Design ${r.draft_id} revision ${r.revision}. Layers (top first): ${r.layers.map(l => `${l.id} (${l.type}${l.text ? ': "'+l.text+'"' : ''}${l.kind ? ': '+l.kind : ''})`).join(', ')}.\n${r.links.open_in_n0ise ? 'Open in n0ise (editable): '+r.links.open_in_n0ise : r.links.note}\n${r.warnings?.length ? 'Layout warnings (look at the preview and fix):\n- '+r.warnings.map(w => w.message).join('\n- ') : 'Layout check: no problems found.'}\n${r.preview_url ? 'Preview image (if you cannot see the attached picture): '+r.preview_url+'\n' : ''}Look at the preview, then call again with draft_id "${r.draft_id}" to refine.`;
  if (name === 'n0ise_make') return `Made ${r.width} x ${r.height}${r.seconds ? `, ${r.seconds} s movie (${r.mp4_bytes} bytes)` : ''} from ${r.steps.map(s => `${s.id} (${s.kind}: ${s.uses})`).join(' > ')}.\n${r.design?.links?.open_in_n0ise ? 'Open and edit: '+r.design.links.open_in_n0ise+'\n' : ''}${r.note}`;
  if (name === 'n0ise_lab_sketch') return `Sketch ran ${r.frames} frame(s) at ${r.width} x ${r.height}. ${r.note}`;
  if (name === 'n0ise_model_3d') return r.ok ? `Model built: ${r.report.join(' ')}\nReview ${r.review.score}/100. ${r.review.notes.slice(0,6).map(n => n.message+' Try: '+n.try).join(' | ')}\nGLB ${r.glb_bytes} bytes. ${r.note}${r.findings?.length ? '\nFindings: '+JSON.stringify(r.findings).slice(0,600) : ''}` : `The script has problems:\n${(r.errors || []).map(e => '- '+(e.message || e)).join('\n')}`;
  return JSON.stringify(r).slice(0,100000);
};
async function runAgentTool(agent,name,a) {
  try {
    const {_png,...r} = await agent.tools[name](a);
    return {content:[{type:'text',text:mdText(name,r)},...(_png ? [{type:'image',data:Buffer.from(_png).toString('base64'),mimeType:'image/png'}] : [])],structuredContent:r};
  } catch (e) { if (!e.design && process.env.N0_DEBUG) console.error(e); return {isError:true,content:[{type:'text',text:e.design ? e.message : 'n0ise hit an unexpected error. Nothing was saved. Try a smaller request.'}],...(e.design ? {structuredContent:{error:{code:e.code || 'invalid',message:e.message}}} : {})}; }
}
export async function handleRpc(msg,service,agent) {
  const reply = (id,result) => ({jsonrpc:'2.0',id,result}), err = (id,code,message) => ({jsonrpc:'2.0',id,error:{code,message}});
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return err(msg?.id ?? null,-32600,'Invalid request');
  const {id,method,params} = msg, isNote = id === undefined;
  if (method === 'initialize') return reply(id,{protocolVersion:PROTOCOLS.includes(params?.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],capabilities:{tools:{listChanged:false}},serverInfo:{name:'n0ise-design',title:'n0ise Studio designs',version:'1.1.0'},instructions:'n0ise: make things in the n0ise creative suite and get them back in chat. Call n0ise_list_tools first. n0ise_studio_apply builds and edits real, editable Studio layers and returns a preview plus an Open-in-n0ise link; n0ise_lab_sketch runs p5 art; n0ise_model_3d builds 3D models. Always look at the returned picture and fix what is wrong. Keep type and shapes native (text.add, shape.add); only photos are images.'});
  if (method.startsWith('notifications/')) return null;
  if (method === 'ping') return reply(id,{});
  if (method === 'tools/list') return reply(id,{tools:[...AGENT_TOOLS,...TOOLS]});
  if (method === 'tools/call') {
    const tool = TOOLS.find(t => t.name === params?.name) || AGENT_TOOLS.find(t => t.name === params?.name); if (!tool) return err(id,-32602,'Unknown tool');
    const a = params.arguments ?? {}; if (!a || typeof a !== 'object' || Array.isArray(a)) return reply(id,{isError:true,content:[{type:'text',text:'Arguments must be an object.'}]});
    try {
      if (agent && AGENT_TOOLS.includes(tool)) return reply(id,await runAgentTool(agent,tool.name,a));
      const r = tool.name === 'create_studio_design' ? await service.create(a) : await service.revise({draft:a.draft,expectedRevision:a.expectedRevision,operations:a.operations,idempotency_key:a.idempotency_key});
      const png = (await service.resolveLink?.(r.links.preview)) ?? null;
      return reply(id,{content:[{type:'text',text:text(r)},...(png ? [{type:'image',data:png.toString('base64'),mimeType:'image/png'}] : [])],structuredContent:r});
    } catch (e) { return reply(id,{isError:true,content:[{type:'text',text:e.design ? e.message : 'The design server hit an unexpected error. Nothing was saved.'}],...(e.design ? {structuredContent:{error:{code:e.code || 'invalid',message:e.message}}} : {})}); }
  }
  return isNote ? null : err(id,-32601,'Method not found');
}
