// Matched source renders at the same authored room address and absolute road
// coordinates, with actual Film/Rapier + Three/Paint. Optional baseline is read
// from the exact pre-waymark git revision, never generated into the repo.
import {browser} from './neural-net-play.mjs';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {basename,dirname} from 'node:path';
import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {Realms} from './projects/templates/neural-net/realms.js';
import {Paint} from './projects/templates/neural-net/paint.js';
import {ForestDrive} from './projects/templates/neural-net/forest-drive.js';
import * as FR from './projects/templates/neural-net/forest-region.js';
import {createWindingRoad} from './src/core/road-stream.js';
const {forestCentre,forestHeading}=FR,matchedRoad=createWindingRoad({seed:0x614f,span:300,amplitude:14,detailSpan:144,detailAmplitude:1.6});
import {FOREST_ID} from './projects/templates/neural-net/forest-address.js';
const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});renderer.setSize(960,540);document.body.style.margin='0';document.body.append(renderer.domElement);
const realms=new Realms({renderer}),paint=new Paint(renderer);paint.size(960,540);const cam=new THREE.PerspectiveCamera(60,960/540,.08,450);
function draw(P,at,target){cam.position.set(...at);cam.lookAt(...target);P.update(.016,5,{camera:cam,tall:540,p:{x:at[0],y:at[1],z:at[2]}});paint.set(P.grade.style);paint.grade(P.grade);paint.lit={...P.lit,dt:.016};paint.render(P.scene,cam);return {tri:P.film.counts.triangles,at,target,waymark:P.w.waymark||null};}
window.journeyView=async what=>{
 if(what==='interline'){const p=await realms.open('~liminal:passage:0');p.world.step();return draw(p,[0,1.75,7.4],[-4.82,1.56,3.6]);}
 const P=await realms.open(FOREST_ID),z=what==='desert'?1800:111.6,start=z-17,drive=new ForestDrive(P,{version:FR.GREEN_ROUTE?2:1,...(FR.GREEN_ROUTE?{route:FR.GREEN_ROUTE}:{}),x:forestCentre(start),z:start,yaw:forestHeading(start),distance:z});
 await drive.art.kit.ready;drive.art.sync(drive.journey.region,drive.car.z);drive.car.apply(0,drive.art.origin);
 const o=drive.art.origin,s=drive.journey.region.chunk(Math.floor(z/72)).station,at=[matchedRoad.centre(start),4.1,start-o],target=[matchedRoad.centre(z)+(what==='desert'?0:12.8),2.1,z-o],res=draw(P,at,target);
 return {...res,station:s?.id||null,origin:o,worldZ:z,climate:FR.forestClimate?.(z)||null};
};
`;
const opts={stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false};
const changed=(await build(opts)).outputFiles[0].contents;
const base=process.env.JOURNEY_BASE_REPO||process.cwd(),ref=process.env.JOURNEY_BASE_REF||'ee2046c';
const files=new Set(['liminal.js','forest-region.js','forest-drive.js','forest-kit.js']);
const baseline=(await build({...opts,plugins:[{name:'matched-baseline',setup(b){b.onLoad({filter:/\/(liminal|forest-region|forest-drive|forest-kit)\.js$/},a=>files.has(basename(a.path))?{contents:execFileSync('git',['-C',base,'show',ref+':projects/templates/neural-net/'+basename(a.path)],{encoding:'utf8'}),loader:'js',resolveDir:dirname(a.path)}:null);}}]})).outputFiles[0].contents;
const s=createServer(async(q,r)=>{const f=q.url;try{if(f==='/'||f==='/baseline')return r.setHeader('Content-Type','text/html').end('<script type="module" src="'+(f==='/'?'./after.js':'./before.js')+'"></script>');if(f==='/after.js'||f==='/before.js')return r.setHeader('Content-Type','text/javascript').end(f==='/after.js'?changed:baseline);if(!/^\/(?:filmkit\.js|engine\/trace\/n0trace(?:_bg\.wasm|\.js)|neural\/[a-zA-Z0-9_./-]+)$/.test(f)||f.includes('..'))return r.writeHead(404).end();r.setHeader('Content-Type',f.endsWith('.wasm')?'application/wasm':f.endsWith('.json')?'application/json':f.endsWith('.glb')?'model/gltf-binary':'text/javascript');r.end(await readFile('assets'+f));}catch(e){r.writeHead(404).end();}});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:960,h:540});
try{
 const url='http://127.0.0.1:'+s.address().port,out=process.env.JOURNEY_SHOTS||'/tmp';await mkdir(out,{recursive:true});
 for(const what of ['interline','forest','desert']){
  const a=await b.page(url+'/baseline','typeof journeyView==="function"'),d=await a.eval('return await journeyView('+JSON.stringify(what)+')');await a.shot(out+'/journey-v2-'+what+'-before.jpg');await a.close();
  const c=await b.page(url,'typeof journeyView==="function"'),n=await c.eval('return await journeyView('+JSON.stringify(what)+')');await c.shot(out+'/journey-v2-'+what+'-after.jpg');await c.close();
  assert.deepEqual(d.at,n.at);assert.deepEqual(d.target,n.target);
  if(what==='interline'){assert.equal(d.waymark,null);assert.equal(n.waymark.station,'clock');assert.ok(n.tri>d.tri&&n.tri<30000);}
  else if(what==='forest'){assert.equal(d.station,null);assert.equal(n.station,'signal:0');assert.equal(n.worldZ,d.worldZ);}else{assert.equal(d.climate,null);assert.equal(n.climate.biome,'desert');assert.equal(n.worldZ,d.worldZ);}
  console.log('matched',what,d,n);
 }
}finally{await b.close();s.close();}
