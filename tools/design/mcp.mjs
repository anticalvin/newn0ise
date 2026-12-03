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
const text = r => `${r.replayed ? 'Same request as before, no new work done. ' : ''}Design ${r.draft_id} revision ${r.revision}, ${r.canvas.width} × ${r.canvas.height}.\nLayers (top first): ${r.layers.map(l => `${l.id} (${l.type}${l.text ? ': "'+l.text+'"' : ''})`).join(', ')}.\nOpen in n0ise: ${r.links.open_in_n0ise}\nProject file: ${r.links.project_download}\nLinks expire at ${r.link_expires_at}; the project file keeps working after that.${r.warnings?.length ? '\nLayout warnings (fix with revise_studio_design, look at the preview):\n- '+r.warnings.map(w => w.message).join('\n- ') : '\nLayout check: no problems found.'}`;
export async function handleRpc(msg,service) {
  const reply = (id,result) => ({jsonrpc:'2.0',id,result}), err = (id,code,message) => ({jsonrpc:'2.0',id,error:{code,message}});
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return err(msg?.id ?? null,-32600,'Invalid request');
  const {id,method,params} = msg, isNote = id === undefined;
  if (method === 'initialize') return reply(id,{protocolVersion:PROTOCOLS.includes(params?.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],capabilities:{tools:{listChanged:false}},serverInfo:{name:'n0ise-design',title:'n0ise Studio designs',version:'1.0.0'},instructions:'Create editable posters as real n0ise Studio layers, then revise them by layer id. Keep type and shapes native; only the subject is an image.'});
  if (method.startsWith('notifications/')) return null;
  if (method === 'ping') return reply(id,{});
  if (method === 'tools/list') return reply(id,{tools:TOOLS});
  if (method === 'tools/call') {
    const tool = TOOLS.find(t => t.name === params?.name); if (!tool) return err(id,-32602,'Unknown tool');
    const a = params.arguments; if (!a || typeof a !== 'object' || Array.isArray(a)) return reply(id,{isError:true,content:[{type:'text',text:'Arguments must be an object.'}]});
    try {
      const r = tool.name === 'create_studio_design' ? await service.create(a) : await service.revise({draft:a.draft,expectedRevision:a.expectedRevision,operations:a.operations,idempotency_key:a.idempotency_key});
      const png = (await service.resolveLink?.(r.links.preview)) ?? null;
      return reply(id,{content:[{type:'text',text:text(r)},...(png ? [{type:'image',data:png.toString('base64'),mimeType:'image/png'}] : [])],structuredContent:r});
    } catch (e) { return reply(id,{isError:true,content:[{type:'text',text:e.design ? e.message : 'The design server hit an unexpected error. Nothing was saved.'}],...(e.design ? {structuredContent:{error:{code:e.code || 'invalid',message:e.message}}} : {})}); }
  }
  return isNote ? null : err(id,-32601,'Method not found');
}
