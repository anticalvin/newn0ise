// Bundles src/ into assets/ (what effects.html and studio.html load). No framework; three and Spark stay on the importmap CDN pins.
import {build} from 'esbuild';
import {buildSdf} from './sdf-embed.mjs';
await buildSdf(); // src/sdf/embed.js (for the FORM worker) and dist/n0sdf.js
const common={minify:true,legalComments:'none',bundle:true,format:'esm',target:'es2022',logLevel:'info',external:['three','three/addons/*','@sparkjsdev/spark','manifold-3d','three-mesh-bvh']};
await build({...common,entryPoints:{index:'src/app.js'},outdir:'assets'});
if((await import('node:fs')).existsSync('src/studio3d.js'))await build({...common,entryPoints:{studio:'src/studio3d.js'},outdir:'assets'});
await build({...common,external:[],entryPoints:{labeditor:'src/labeditor.js'},outdir:'assets'});
await build({...common,entryPoints:{labform:'src/labform.js'},outdir:'assets'});
await build({...common,external:[],format:'iife',entryPoints:{modelkit:'src/model/iife.js'},outdir:'assets'});   // the model kit as a classic script for Lab's sandboxed p5 iframe (see src/lab-page.js)
await build({...common,entryPoints:{figure:'src/figure.js'},outdir:'assets'});
await build({...common,entryPoints:{gp:'src/gp-page.js'},outdir:'assets'});
// Core is fully vendored: three, its addons and Rapier (wasm embedded) are bundled, so core.html boots with no network.
await build({...common,external:[],entryPoints:{room:'src/room/main.js'},outdir:'assets'});
await build({...common,external:[],entryPoints:{desktop:'src/desktop/main.js'},outdir:'assets'});
await build({...common,external:[],entryPoints:{nav:'src/core/nav/recast-entry.js'},outdir:'assets'});   // recast-navigation (wasm inlined), loaded on the first nav.* command
await build({...common,external:[],entryPoints:{core:'src/core/main.js'},outdir:'assets'});
// cache-bust: the pages reference the bundles with ?v=<hash of the bundle>
import fs from 'node:fs';import crypto from 'node:crypto';
for(const [html,js] of [['effects.html','assets/index.js'],['studio.html','assets/studio.js'],['character.html','assets/figure.js'],['hub.html','assets/gp.js'],['index.html','assets/room.js'],['desktop.html','assets/desktop.js'],['lab.html','assets/gp.js'],['core.html','assets/core.js'],['after-hours.html','assets/core.js'],['physics.html','assets/core.js']]){
  if(!fs.existsSync(js)||!fs.existsSync(html))continue;
  const h=crypto.createHash('sha1').update(fs.readFileSync(js)).digest('hex').slice(0,8);
  fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace(new RegExp(js.replace('.','\\.')+'\\?v=\\w+','g'),js+'?v='+h));
}

// update stamp: version.json carries a hash of what the app is made of. The installed app (ui/update.js) compares it and asks the user to update.
function walk(d,out){for(const n of fs.readdirSync(d,{withFileTypes:true})){const f=d+'/'+n.name;if(n.isDirectory()){if(!/^(node_modules|\.git|data|dist|references|projects|engine|tools|docs|studio-app\/test)$/.test(f.replace(/^\.\//,'')))walk(f,out);}else out.push(f);}}
const stamp=[];for(const d of ['ui','src'])walk(d,stamp);
for(const f of fs.readdirSync('assets'))if(/\.js$/.test(f))stamp.push('assets/'+f);
for(const f of fs.readdirSync('.'))if(/\.(html)$/.test(f)||f==='manifest.webmanifest'||f==='icon.svg'||f==='sw.js')stamp.push(f);
const sh=crypto.createHash('sha1');for(const f of stamp.sort())sh.update(f).update(fs.readFileSync(f));
fs.writeFileSync('version.json',JSON.stringify({v:sh.digest('hex').slice(0,10)})+'\n');
