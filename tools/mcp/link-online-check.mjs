// Starts the hosted authoring service on a local ephemeral port and tests real MCP.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');
const port=probe.address().port;await new Promise(r=>probe.close(r));
const url='http://127.0.0.1:'+port;
const child=spawn(process.execPath,[fileURLToPath(new URL('./link-online.mjs',import.meta.url))],{env:{...process.env,PORT:String(port),LINK_HOST:'127.0.0.1'},stdio:['ignore','inherit','inherit']});
const client=new Client({name:'link-online-check',version:'1'});
try{
 let ready=false;
 for(let i=0;i<50;i++){try{if((await fetch(url+'/health')).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
 assert.ok(ready,'hosted service started');
 await client.connect(new StreamableHTTPClientTransport(new URL(url+'/mcp')));
 const list=await client.listTools();assert.deepEqual(list.tools.map(t=>t.name).sort(),['n0_validate_world','n0_world_format']);
 const format=await client.callTool({name:'n0_world_format',arguments:{}});assert.equal(JSON.parse(format.content[0].text).format,'n0ise-world');
 const invalid=await client.callTool({name:'n0_validate_world',arguments:{world:'not JSON'}});assert.equal(invalid.isError,true);
 const wrong=await client.callTool({name:'n0_validate_world',arguments:{world:'{"format":"n0ise-world","version":999}'}});assert.equal(JSON.parse(wrong.content[0].text).ok,false);
 const unsafe=await client.callTool({name:'n0_validate_world',arguments:{world:'{"__proto__":{"bad":true}}'}});assert.equal(unsafe.isError,true);
 const result=await client.callTool({name:'n0_validate_world',arguments:{world:JSON.stringify({format:'n0ise-world',version:1,scene:{name:'LINK smoke'},instances:[{id:'start',prefab:'spawn',pos:[0,0,0]}]})}});
 assert.equal(result.isError??false,false);const v=JSON.parse(result.content[0].text);assert.equal(typeof v.ok,'boolean');assert.ok(Array.isArray(v.report));
 console.log('LINK online MCP smoke passed');
}finally{try{await client.close();}finally{child.kill();}}
