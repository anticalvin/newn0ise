/* Writes the files agents find by visiting the site: openapi.json, mcp.json, .well-known/mcp.json, .well-known/mcp/server-card.json, .well-known/n0ise-tools.json.
   One source: agent/config.json (where the server is) and studio-app/registry.js (what the tools are). Run by tools/build.mjs, so they cannot go stale. */
import fs from 'node:fs';
import path from 'node:path';
import {Registry} from '../design/studio.mjs';
import {TOOLS,AGENT_TOOLS} from '../design/mcp.mjs';
const cfg = JSON.parse(fs.readFileSync(new URL('../../agent/config.json',import.meta.url),'utf8'));
const w = (f,o) => { fs.mkdirSync(path.dirname(f),{recursive:true}); fs.writeFileSync(f,typeof o === 'string' ? o : JSON.stringify(o,null,2)+'\n'); };
const reg = Registry.describe();
w('.well-known/n0ise-tools.json',{...reg,mcp:cfg.mcpUrl,about:'Studio tool registry. Call it through the MCP tool n0ise_studio_apply: {commands:[{tool,args}]}.'});
const card = {name:'n0ise',title:'n0ise',description:'Make editable designs, p5 sketches and 3D models with n0ise and get the picture back in chat.',version:'1.1.0',homepage:cfg.site,
  transport:{type:'streamable-http',url:cfg.mcpUrl},authentication:{required:false},tools:AGENT_TOOLS.map(t => ({name:t.name,title:t.title,description:t.description})),
  docs:cfg.site+'/llms.txt',registry:cfg.site+'/.well-known/n0ise-tools.json'};
w('.well-known/mcp.json',card); w('.well-known/mcp/server-card.json',card);
w('mcp.json',{mcpServers:{n0ise:{type:'http',url:cfg.mcpUrl}}});
const obj = (props,req = []) => ({type:'object',additionalProperties:false,properties:props,...(req.length ? {required:req} : {})});
const sch = name => AGENT_TOOLS.find(t => t.name === name).inputSchema;
const ok = d => ({'200':{description:d,content:{'application/json':{schema:{type:'object',additionalProperties:true}}}},'400':{description:'The request was invalid; the message says how to fix it.'},'429':{description:'Rate limited; retry in a minute.'}});
const post = (id,summary,description,name) => ({post:{operationId:id,summary,description,'x-openai-isConsequential':false,requestBody:{required:true,content:{'application/json':{schema:sch(name)}}},responses:ok('Result with draft_id, layers, links.open_in_n0ise, preview_url and openaiFileResponse (the preview picture).')}});
w('openapi.json',{openapi:'3.1.0',info:{title:'n0ise',version:'1.1.0',description:'Make editable n0ise Studio designs, p5 sketches and 3D models. Start with listTools. After each call show the user preview_url (an image) and links.open_in_n0ise, look at the picture yourself, and refine with draft_id.'},
  servers:[{url:cfg.apiBase}],
  paths:{'/api/tools':{get:{operationId:'listTools',summary:'List every Studio tool with typed parameters and ranges',responses:ok('The tool registry.')}},
    '/api/studio/apply':post('studioApply','Make or change a Studio design',AGENT_TOOLS.find(t => t.name === 'n0ise_studio_apply').description,'n0ise_studio_apply'),
    '/api/lab/sketch':post('labSketch','Run a p5.js sketch',AGENT_TOOLS.find(t => t.name === 'n0ise_lab_sketch').description,'n0ise_lab_sketch'),
    '/api/model3d':post('model3d','Build a 3D model from a script',AGENT_TOOLS.find(t => t.name === 'n0ise_model_3d').description,'n0ise_model_3d')}});
console.log('agent discovery files written ('+reg.tools.length+' studio tools)');
