// Actual packed Cape Town road geometry rendered in native WebGL.
import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {build} from 'esbuild';import {launch} from './cdp.mjs';
const files=new Map();
const manifest=JSON.parse(execFileSync('git',['show','HEAD:data/world/za/manifest.json'],{maxBuffer:32*1024*1024}));
for(const k of ['-2_3','1_12']){const B=execFileSync('git',['show','HEAD:data/world/za/capetown/t_'+k+'.json'],{maxBuffer:32*1024*1024});assert.equal(createHash('sha256').update(B).digest('hex'),manifest.regions.capetown.tiles[k].sha256);files.set('/tile'+k,B);}
const entry=String.raw`
import * as T from 'three';import {roadGeometries,toGeometry} from './projects/templates/open-world/roads.js';import {Decks} from './projects/templates/open-world/decks.js';import {HeightField} from './projects/templates/open-world/terrain.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(440,280);document.body.append(renderer.domElement);
const camera=new T.PerspectiveCamera(55,440/280,.1,500);
const results=[];
for(const k of ['-2_3','1_12']){
 const tile=await(await fetch('/tile'+k)).json(),hf=new HeightField(tile),H=(x,z)=>hf.at(x,z),d=new Decks(),out=roadGeometries(tile,H,new Set(),d),scene=new T.Scene();
 scene.background=new T.Color(0x91a9c0);scene.add(new T.HemisphereLight(0xffffff,0x7a694b,1.6));const sun=new T.DirectionalLight(0xffecd2,2);sun.position.set(-60,100,60);scene.add(sun);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:0.95,side:T.DoubleSide});for(const a of Object.values(out)){const g=toGeometry(a);if(g)scene.add(new T.Mesh(g,mat));}
 const views=k==='-2_3'?[[680.7,788.8],[667.8,801.8],[789.1,596.5]]:[[896.6,179.5]];
 for(const [x,z] of views){const y=H(x,z);camera.position.set(x-11,y+13,z+18);camera.lookAt(x,y,z);renderer.render(scene,camera);
 const gl=renderer.getContext(),pixels=new Uint8Array(440*280*4);gl.readPixels(0,0,440,280,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 let colors=new Set();for(let i=0;i<pixels.length;i+=4)colors.add((pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2]);results.push({k,x,z,colors:colors.size,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:gl.getError()});}
}
window.results=results;
`;
const js=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].contents;
const B=await launch({width:440,height:280,request(q,r){if(files.has(q.url)){r.setHeader('Content-Type','application/json').end(files.get(q.url));return true;}if(q.url==='/entry.js'){r.setHeader('Content-Type','text/javascript').end(js);return true;}if(q.url==='/fixture'){r.end('<script type="module" src="/entry.js"></script>');return true;}return false;}});
try{assert.ok(await B.open('/fixture','Array.isArray(window.results)'),B.errors.join('\n'));const q=await B.eval('results');console.log(q);assert.equal(q.length,4);for(const v of q)assert.ok(v.colors>20&&v.draws>0&&v.triangles>100&&v.error===0);assert.ok(!B.errors.some(e=>/GL_INVALID|shader|WebGLProgram|TypeError/i.test(e)),B.errors.join('\n'));}finally{B.close();}
