// Bundles src/ into assets/ (what effects.html and 3d.html load). No framework; three and Spark stay on the importmap CDN pins.
import {build} from 'esbuild';
import {buildSdf} from './sdf-embed.mjs';
import {releaseVersion} from './release-version.mjs';
await buildSdf(); // src/sdf/embed.js (for the FORM worker) and dist/n0sdf.js
const common={minify:true,legalComments:'none',bundle:true,format:'esm',target:'es2022',logLevel:'info',external:['three','three/addons/*','@sparkjsdev/spark','manifold-3d','three-mesh-bvh']};
await build({...common,entryPoints:{index:'src/app.js'},outdir:'assets'});
if((await import('node:fs')).existsSync('src/studio3d.js'))await build({...common,entryPoints:{studio:'src/studio3d.js'},outdir:'assets'});
await build({...common,entryPoints:{film:'src/film-page.js'},outdir:'assets',plugins:[{name:'wasm-path',setup(b){b.onResolve({filter:/n0trace\.js$/},()=>({path:'./engine/trace/n0trace.js',external:true}));}}]});   // worlds and film editor of the 3D page, loaded on demand
await build({...common,external:[],entryPoints:{labeditor:'src/labeditor.js'},outdir:'assets'});
await build({...common,entryPoints:{labform:'src/labform.js'},outdir:'assets'});
await build({...common,external:[],format:'iife',entryPoints:{modelkit:'src/model/iife.js'},outdir:'assets'});   // the model kit as a classic script for Lab's sandboxed p5 iframe (see src/lab-page.js)
await build({...common,entryPoints:{figure:'src/figure.js'},outdir:'assets'});
await build({...common,entryPoints:{gp:'src/gp-page.js'},outdir:'assets'});
// Core is fully vendored: three, its addons and Rapier (wasm embedded) are bundled, so core.html boots with no network.
// the skater's body is its own chunk, fetched when somebody first wants to skate
for(const f of (await import('node:fs')).readdirSync('assets'))if(/^room-part-.*\.js$/.test(f))(await import('node:fs')).unlinkSync('assets/'+f);
await build({...common,external:[],splitting:true,chunkNames:'room-part-[hash]',entryPoints:{room:'src/room/main.js'},outdir:'assets'});
await build({...common,external:[],entryPoints:{desktop:'src/desktop/main.js'},outdir:'assets'});
// Optional isolated neutral authoring bench: fully vendored Three, no CDN/auth/game dependency.
await build({...common,external:[],entryPoints:{'neutral-study-preview':'ui/neutral-study-preview.js'},outdir:'assets'});
await build({...common,external:[],entryPoints:{living:'src/living/page.js'},outdir:'assets'});   // living.html
await build({...common,external:[],entryPoints:{signals:'src/signal/page.js'},outdir:'assets'});   // signals.html
await build({...common,external:[],entryPoints:{sculpt:'src/make/sculpt-page.js',time:'src/make/time-page.js',breed:'src/make/breed-page.js'},outdir:'assets'});   // sculpt.html, time.html, breed.html
await build({...common,external:[],format:'iife',entryPoints:{'living-alone':'src/living/alone.js'},outdir:'assets'});   // what a saved living page carries inside itself
await build({...common,external:[],entryPoints:{nav:'src/core/nav/recast-entry.js'},outdir:'assets'});   // recast-navigation (wasm inlined), loaded on the first nav.* command
await build({...common,external:[],entryPoints:{core:'src/core/main.js'},outdir:'assets'});
await build({...common,external:[],entryPoints:{filmkit:'src/film/live.js'},outdir:'assets',plugins:[{name:'core-three',setup(b){b.onResolve({filter:/n0trace\.js$/},()=>({path:'./engine/trace/n0trace.js',external:true}));b.onResolve({filter:/^three$/},()=>({path:'three',namespace:'core'}));b.onLoad({filter:/.*/,namespace:'core'},()=>({contents:'module.exports=globalThis.n0THREE',loader:'js'}));}}]});   // film scenes inside Core, loaded on the first film.* command; three is the copy Core already runs
// cache-bust: the pages reference the bundles with ?v=<hash of the bundle>
import fs from 'node:fs';import crypto from 'node:crypto';
for(const [html,js] of [['effects.html','assets/index.js'],['3d.html','assets/studio.js'],['3d.html','assets/film.js'],['character.html','assets/figure.js'],['hub.html','assets/gp.js'],['index.html','assets/room.js'],['desktop.html','assets/desktop.js'],['neutral-study.html','assets/neutral-study-preview.js'],['lab.html','assets/gp.js'],['living.html','assets/living.js'],['signals.html','assets/signals.js'],['sculpt.html','assets/sculpt.js'],['time.html','assets/time.js'],['breed.html','assets/breed.js'],['core.html','assets/core.js'],['after-hours.html','assets/core.js'],['neural-net.html','assets/core.js'],['physics.html','assets/core.js']]){
  if(!fs.existsSync(js)||!fs.existsSync(html))continue;
  const h=crypto.createHash('sha1').update(fs.readFileSync(js)).digest('hex').slice(0,8);
  fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace(new RegExp(js.replace('.','\\.')+'\\?v=\\w+','g'),js+'?v='+h));
}

// Clean public URLs. GitHub Pages already serves /lab for lab.html, so the files keep their names (links, tools and the service worker keep working)
// and the address bar shows the clean path: every page gets a canonical link, share tags and a tiny script that hides ".html" with history.replaceState
// (same directory, so relative paths are unchanged). Two pages differ from their file name: studio-app.html is /studio and 3d.html is /3d.
// studio.html is generated: a copy of studio-app.html so /studio loads at once, and it sends the old studio.html (the 3D page) address to 3d.html.
// This block also writes sitemap.xml and robots.txt. Old .html addresses keep working because the files are all still there.
const SITE='https://n0ise.art';
const PAGES=[['index.html','','n0ise: a creative studio in your browser. Photo effects, layers and vectors, 3D, p5 code, nodes and a character builder.'],['hub.html','hub','Pick a tool: Studio, Effects, Camera, Lab, 3D, Board, Nodes, Character and Core.'],['effects.html','effects','Looks for pictures and video, live camera effects and export. Free, in your browser.'],['studio-app.html','studio','Design with layers, vectors and graphs. Open PSD, AI, SVG and n0ise files. Free, in your browser.'],['3d.html','3d','Build, sculpt, light and paint 3D scenes. Import and export GLB. Free, in your browser.'],['lab.html','lab','Write p5 sketches and vector art with live preview and export.'],['board.html','board','An infinite canvas for notes, shapes, images and sketches. Works offline.'],['living.html','living','Type a word and it comes alive. Touch it, breed it, save it as a file that goes on living. Free, in your browser.'],['signals.html','signals','One sound moves Studio, Effects, Lab and 3D at the same time. One set of wires, one undo, one file.'],['sculpt.html','sculpt','Turn a hum into a solid, two pictures into one object with two shadows, or put your word on Table Mountain.'],['breed.html','breed','Cross two things that have nothing in common: a word, a picture, a sound, a mountain or a living file. Nine children, and every one works.'],['time.html','time','Cut a video with a line you draw. Every part of the picture can be a different moment.'],['nodes.html','nodes','Build image effects by connecting nodes.'],['character.html','character','Build a person, dress them, pose them and send them to 3D or Core.'],['core.html','core','n0ise Core: an open world game and level builder that runs in your browser.'],['human.html','human',''],['physics.html','physics',''],['soma.html','soma',''],['desktop.html','desktop',''],['after-hours.html','after-hours',''],['neural-net.html','neural-net','A strange town inside the internet. Be a human, a shark, a dog or a television. Drink, dream, box.'],['agents.html','agents','Use n0ise from Claude and ChatGPT: install steps, what the tools do and what is sent.'],['n0world.html','n0world','Open a .n0world file: see its preview and contents, then open it in 3D or Core. Nothing is uploaded.']];
const CLEAN=`(function(){var l=location;if(l.protocol!=='https:'||!/(^|\\.)n0ise\\.art$|\\.github\\.io$/.test(l.hostname))return;var s=l.pathname.split('/'),f=s.pop();if(!/\\.html$/.test(f))return;var m={'studio-app.html':'studio','index.html':''},c=f in m?m[f]:f.slice(0,-5);try{history.replaceState(history.state,'',s.join('/')+'/'+c+l.search+l.hash)}catch(e){}})();`;
const esc=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const stampPage=(file,clean,srcHtml,legacy,pdesc)=>{
  let h=srcHtml.replace(/<!--n0:url-->[\s\S]*?<!--\/n0:url-->/,'');
  const title=(/<title>([^<]*)<\/title>/.exec(h)||[])[1]||'n0ise';
  const desc=(/<meta name="description" content="([^"]*)"/.exec(h)||[])[1]||pdesc||'Image and video effects, a 3D studio and game engine, a p5 Lab, nodes and a character builder. Free, in your browser.';
  const url=SITE+'/'+clean;
  const block='<!--n0:url-->'+(legacy?'<script>if(/\\/studio\\.html$/.test(location.pathname)){location.replace(location.pathname.replace(/studio\\.html$/,"3d.html")+location.search+location.hash)}</script>':'')+'<script>'+CLEAN+'</script><link rel="canonical" href="'+url+'">'
    +'<meta property="og:site_name" content="n0ise"><meta property="og:type" content="website"><meta property="og:url" content="'+url+'"><meta property="og:title" content="'+esc(title)+'">'
    +(/<meta name="description"/.test(h)?'':'<meta name="description" content="'+esc(desc)+'">')+'<meta property="og:description" content="'+esc(desc)+'"><meta property="og:image" content="'+SITE+'/assets/brand/n0ise-512.png"><meta name="twitter:card" content="summary"><!--/n0:url-->';
  return h.replace(/<meta charset="utf-8">/i,m=>m+block);
};
for(const [file,clean,pdesc] of PAGES){
  if(!fs.existsSync(file))continue;
  const out=stampPage(file,clean,fs.readFileSync(file,'utf8'),false,pdesc);
  if(out!==fs.readFileSync(file,'utf8'))fs.writeFileSync(file,out);
}
// the generated /studio entry (a copy of studio-app.html plus the old-address redirect)
fs.writeFileSync('studio.html',stampPage('studio.html','studio',fs.readFileSync('studio-app.html','utf8'),true,PAGES[3][2]).replace('<!--n0:url-->','<!--n0:url--><!-- generated by tools/build.mjs from studio-app.html: do not edit. /studio is served from this file; the old studio.html address (the 3D page) is sent to 3d.html. -->'));
fs.writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+PAGES.filter(p=>!['desktop','after-hours','human','physics','soma','n0world'].includes(p[1])).map(p=>'  <url><loc>'+SITE+'/'+p[1]+'</loc></url>\n').join('')+'</urlset>\n');
fs.writeFileSync('robots.txt','User-agent: *\nAllow: /\nSitemap: '+SITE+'/sitemap.xml\n');

// update stamp: version.json carries a hash of what the app is made of. The installed app (ui/update.js) compares it and asks the user to update.
fs.writeFileSync('version.json',JSON.stringify({v:releaseVersion()})+'\n');

// live effects an assistant can use, read from the same module the editor uses
await import('./effect-catalog.mjs');
// agent discovery files (openapi.json, mcp.json, .well-known/*) come from agent/config.json and the Studio tool registry
await import('./agent/gen-discovery.mjs');
