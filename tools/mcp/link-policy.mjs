// Explicit allowlist for the private n0ise LINK connection.
const object=(properties={},required=[])=>({type:'object',properties,required,additionalProperties:false});
const str={type:'string',maxLength:160},num={type:'number'},draft={type:'string',minLength:1,maxLength:160};
const routes=['core.blank','core.city','core.streamed','first-light'];
const inspections=['entity.list','entity.inspect','stream.status','soma.state','mechanics.get','hud.state','project.list','direction.state','direction.deps','direction.drafts','sequence.state','component.list'];
const edits=['direction.role','direction.swap','direction.anchor','direction.shot','direction.patch','direction.reorder','direction.remove','direction.key','direction.shotfrom','direction.scene','direction.end','direction.trigger'];
const tool=(name,description,inputSchema=object(),readOnly=true,destructive=false)=>({name,description,inputSchema,annotations:{readOnlyHint:readOnly,destructiveHint:destructive,openWorldHint:false}});
export const tools=[
 tool('n0_status','Check whether the local n0ise scene or Vector Lab is connected.'),
 tool('n0_core_describe','Read the live CORE vocabulary. Listed commands are not automatically executable through LINK.'),
 tool('n0_capabilities','Read supported, experimental and unsupported cinematic capabilities.',object({route:{type:'string',enum:routes}})),
 tool('n0_inspect_core','Inspect live CORE entities, projects, streaming, SOMA, mechanics or direction state. No writes.',object({view:{type:'string',enum:inspections},id:str},['view'])),
 tool('n0_direct_find','Find sequence roles, anchors, shots, takes, stills, markers or entities.',object({q:str,kind:{type:'string',enum:['role','anchor','shot','take','still','marker','entity']}})),
 tool('n0_direct_read','Read a shot or a time range with current sequence revision.',object({shot:str,from:num,to:num,step:{type:'number',minimum:0.1}})),
 tool('n0_direct_propose','Create a non-applied cinematic draft. Human applies it in CORE.',object({label:{type:'string',maxLength:80},commands:{type:'array',minItems:1,maxItems:40,items:{type:'object',properties:{cmd:{type:'string',enum:edits}},required:['cmd'],additionalProperties:true}}},['commands']),false),
 tool('n0_direct_preview','Preview a draft or current sequence, optionally with up to four rendered frames.',object({draft,shot:str,times:{type:'array',maxItems:4,items:num},render:{type:'boolean'}})),
 tool('n0_direct_discard','Discard an unapplied cinematic draft; does not change the authored scene.',object({draft},['draft']),false,true)
];
const byName=new Map(tools.map(t=>[t.name,t]));
function safeKeys(v,depth=0){
 if(depth>32)throw Error('Input nesting exceeds 32');
 if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){
  if(['__proto__','constructor','prototype'].includes(k))throw Error('Reserved key');
  safeKeys(x,depth+1);
 }
}
function validate(v,s,p='arguments'){
 if(s.enum&&!s.enum.includes(v))throw Error(p+': value not permitted');
 if(s.type==='object'){
  if(!v||typeof v!=='object'||Array.isArray(v))throw Error(p+': expected object');
  for(const k of s.required||[])if(!Object.hasOwn(v,k))throw Error(p+'.'+k+': required');
  for(const [k,x] of Object.entries(v)){
   if(Object.hasOwn(s.properties||{},k))validate(x,s.properties[k],p+'.'+k);
   else if(s.additionalProperties===false)throw Error(p+'.'+k+': unexpected argument');
  }
 }else if(s.type==='array'){
  if(!Array.isArray(v)||v.length<(s.minItems??0)||v.length>(s.maxItems??Infinity))throw Error(p+': invalid array length');
  for(const x of v)validate(x,s.items,p+'[]');
 }else if(s.type==='string'){
  if(typeof v!=='string'||v.length<(s.minLength??0)||v.length>(s.maxLength??Infinity))throw Error(p+': invalid string');
 }else if(s.type==='number'){
  if(typeof v!=='number'||!Number.isFinite(v)||v<(s.minimum??-Infinity))throw Error(p+': invalid number');
 }else if(s.type==='boolean'&&typeof v!=='boolean')throw Error(p+': expected boolean');
}
export function forward(name,args={}){
 const spec=byName.get(name);
 if(!spec)throw Error('Tool not exposed by n0ise LINK');
 safeKeys(args);
 if(Buffer.byteLength(JSON.stringify(args))>65536)throw Error('Input exceeds 64 KiB');
 validate(args,spec.inputSchema);
 if(name==='n0_inspect_core'){
  if(args.view==='entity.inspect'&&!args.id)throw Error('entity.inspect requires id');
  if(args.view!=='entity.inspect'&&args.id!==undefined)throw Error('id is only accepted for entity.inspect');
  return {name:'n0_core',arguments:{command:{cmd:args.view,...(args.id?{id:args.id}:{})}}};
 }
 if(name==='n0_direct_read'&&args.from!==undefined&&args.to!==undefined&&(args.to<args.from||args.to-args.from>60))throw Error('Read range must be 0–60 seconds');
 return {name,arguments:args};
}
