#!/usr/bin/env node
// Stateless authoring service. No browser connection, saves, filesystem tools or engine mutations.
import {createServer} from 'node:http';
import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {ListToolsRequestSchema,CallToolRequestSchema} from '@modelcontextprotocol/sdk/types.js';
import {validateWorld,FORMAT,VERSION,LIMITS,PREFABS,TRIGGERS,ACTIONS} from '../../src/world-schema.js';
const max=256*1024;
const schema=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
const tools=[
 {name:'n0_world_format',description:'Discover the real n0world format, prefab parameters, rule registry and limits. This is static authoring, not live CORE.',inputSchema:schema(),annotations:{readOnlyHint:true,openWorldHint:false}},
 {name:'n0_validate_world',description:'Validate declarative n0world JSON using the same validator as n0ise. Returns the repaired document and report; never imports or runs it.',inputSchema:schema({world:{type:'string',maxLength:max}},['world']),annotations:{readOnlyHint:true,openWorldHint:false}}
];
const text=o=>({content:[{type:'text',text:JSON.stringify(o)}]});
function check(v,depth=0){
 if(depth>32)throw Error('World nesting exceeds 32');
 if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){
  if(['__proto__','constructor','prototype'].includes(k))throw Error('Reserved key');
  check(x,depth+1);
 }
}
function makeServer(){
 const server=new Server({name:'n0ise-world-authoring',version:'0.1.0'},{capabilities:{tools:{}},instructions:'Stateless n0ise world authoring. Discover the format, generate JSON, validate it and give the user the repaired world for manual import. No active CORE browser or rendered preview is available. Never claim a world has been built or played.'});
 server.setRequestHandler(ListToolsRequestSchema,async()=>({tools}));
 server.setRequestHandler(CallToolRequestSchema,async({params})=>{
  try{
   const a=params.arguments??{};
   if(params.name==='n0_world_format'&&Object.keys(a).length===0)return text({format:FORMAT,version:VERSION,limits:LIMITS,prefabs:PREFABS,triggers:TRIGGERS,actions:ACTIONS});
   if(params.name!=='n0_validate_world'||Object.keys(a).length!==1||typeof a.world!=='string'||Buffer.byteLength(a.world)>max)throw Error('Unknown tool or invalid arguments (world max 256 KiB)');
   const parsed=JSON.parse(a.world);check(parsed);
   const r=validateWorld(parsed);
   const result=text({ok:r.ok,doc:r.doc,stats:r.stats,report:r.report.items});
   if(Buffer.byteLength(result.content[0].text)>1024*1024)throw Error('Result too large; split the world into smaller files');
   return result;
  }catch(e){return {isError:true,content:[{type:'text',text:String(e.message).slice(0,500)}]};}
 });
 return server;
}
const host=process.env.LINK_HOST||'127.0.0.1',port=Number(process.env.PORT||8790);
let active=0;
const http=createServer(async(req,res)=>{
 const reply=(status,body)=>{if(!res.headersSent){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));}};
 if(req.url==='/health'&&req.method==='GET')return reply(200,{ok:true,mode:'stateless-world-authoring'});
 if(req.url!=='/mcp')return reply(404,{error:'Not found'});
 if(req.headers.origin)return reply(403,{error:'Browser origins are not accepted'});
 if(req.method!=='POST'){res.setHeader('Allow','POST');return reply(405,{jsonrpc:'2.0',id:null,error:{code:-32000,message:'Stateless endpoint accepts POST only'}});}
 if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json'))return reply(415,{error:'Expected JSON'});
 if(active>=8)return reply(503,{error:'Busy'});
 active++;let server,transport;
 try{
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>max*2){reply(413,{error:'Request too large'});return;}chunks.push(chunk);}
  const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if(Array.isArray(body))return reply(400,{error:'Batch requests are not supported'});
  server=makeServer();
  transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined});
  res.on('close',()=>{void transport.close();void server.close();});
  await server.connect(transport);
  await transport.handleRequest(req,res,body);
 }catch(e){reply(400,{jsonrpc:'2.0',id:null,error:{code:-32600,message:'Invalid request'}});if(!res.writableEnded)res.end();}
 finally{active--;}
});
http.requestTimeout=15000;http.headersTimeout=10000;http.listen(port,host,()=>console.error('[n0ise-world-authoring] listening on '+host+':'+port));
