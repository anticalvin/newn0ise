import {browser} from './neural-net-play.mjs';
import {build} from 'esbuild';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
const entry=`
import * as THREE from 'three';
import {buildCarModel} from './src/core/carmodel.js';
import {Goods} from './projects/templates/open-world/goods.js';
import {FOOD} from './projects/templates/open-world/daily-rules.js';
import {VehicleCargo} from './projects/templates/open-world/vehicle-cargo.js';
import {writeCheckpoint} from './projects/templates/open-world/local-checkpoint.js';
const model=buildCarModel('coupe',0x657f8e),r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(700,600);r.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(r.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x222b35);scene.add(model.root,new THREE.HemisphereLight(0xc9d6df,0x55504c,2.3));const light=new THREE.DirectionalLight(0xffe4cb,3);light.position.set(-3,6,-4);scene.add(light);
const camera=new THREE.PerspectiveCamera(48,700/600,.1,100);camera.position.set(2.2,2.8,-4.8);camera.lookAt(0,.65,-1);
const prior=localStorage.getItem('cargo-test'),g=new Goods(prior?JSON.parse(prior):{});if(!prior){g.add('novel');g.add(Object.keys(FOOD)[0]);}
const c={x:0,y:0,z:0,yaw:0,clsId:'saloon',cls:{len:4,name:'Street coupé'},cargoId:'00000000-0000-4000-8000-000000000001',mesh:{userData:{model}},root:model.root};
const w={a:{},car:c,walker:{x:0,y:0,z:-2.3},say(){},manualSave:()=>writeCheckpoint([{key:'cargo-test',value:g.d}],localStorage),play:{panel:'talk',close(){}},shell:{open(html){document.querySelector('aside').innerHTML=html},note(msg){document.querySelector('header span').title=msg}}};
const cargo=new VehicleCargo({w,daily:{goods:g},garages:{kept:[]},rides:{on:false}});
document.querySelector('aside').onclick=e=>{const b=e.target.closest('[data-z]');if(b)cargo.action(b.dataset.z.slice('life:boot:'.length));};
cargo.open();window.store=()=>{document.querySelectorAll('[data-z^="life:boot:store:"]')[0]?.click();document.querySelectorAll('[data-z^="life:boot:store:"]')[0]?.click();return draw();};
window.draw=()=>{for(let i=0;i<60;i++)cargo.update(.016);r.render(scene,camera);return {stored:g.in('car').length,shown:cargo.displayed,gl:r.getContext().getError(),saved:JSON.parse(localStorage.getItem('cargo-test')||'{}').items?.length||0};}; draw();
`;
const js=(await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,format:'esm',write:false,preserveSymlinks:true})).outputFiles[0].contents;
const srv=createServer((q,r)=>{if(q.url==='/app.js')return r.setHeader('Content-Type','text/javascript').end(js);r.setHeader('Content-Type','text/html').end('<style>body{margin:0;background:#222b35;color:#eee;font:15px Arial;display:flex}aside{order:2;width:240px;padding:16px}button{display:flex;justify-content:space-between;width:100%;padding:9px;background:#33414d;color:white;border:1px solid #667}h4{color:#9ad0da}header{display:flex;justify-content:space-between}</style><aside></aside><script type="module" src="/app.js"></script>');});
await new Promise(r=>srv.listen(0,'127.0.0.1',r));const b=await browser({software:true,w:960,h:600});
try{const url='http://127.0.0.1:'+srv.address().port,p=await b.page(url,'typeof store==="function"');const q=await p.eval('return store()');assert.equal(q.stored,2);assert.equal(q.saved,2);assert(q.shown>=1);assert.equal(q.gl,0);await p.shot('/tmp/mzanzi-cargo-ui.jpg');await p.eval('setTimeout(()=>location.reload(),0);return true');await new Promise(r=>setTimeout(r,1800));await p.until('typeof draw==="function"');const restored=await p.eval('return draw()');assert.equal(restored.stored,2);assert.equal(restored.shown,2);console.log(q,restored,p.errors);assert(!p.errors.some(e=>/Shader Error|VALIDATE_STATUS/.test(e)));}finally{await b.close();srv.close();}
