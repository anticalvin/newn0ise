// Orchid: a scoped world-creation terminal in the apartment. Its "apps" are
// the real same-origin Core/3D editors and the existing private Workshop;
// account publication mounts the shared creator service, never another login.
import {workshopUI} from './workshop-ui.js';
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
const button=(label,fn,cls)=>{const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;};
const link=(path,label)=>{const a=el('a','orchid-launch',label);a.href=path;a.target='_blank';a.rel='noopener';return a;};
function flower(cls) {
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('class',cls);svg.setAttribute('aria-hidden','true');
 for(let i=0;i<5;i++){const e=document.createElementNS(svg.namespaceURI,'ellipse');e.setAttribute('cx','32');e.setAttribute('cy','18');e.setAttribute('rx','9');e.setAttribute('ry','16');e.setAttribute('transform','rotate('+(72*i)+' 32 32)');e.setAttribute('fill','currentColor');svg.append(e);}
 const dot=document.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('cx','32');dot.setAttribute('cy','32');dot.setAttribute('r','4');dot.setAttribute('fill','#513e63');svg.append(dot);return svg;
}
const CSS=`
.nn .nn-orchid{background:#070910b5;backdrop-filter:blur(8px)}
.nn .nn-orchid .orchid-shell{width:min(1050px,100%);height:min(730px,calc(100dvh - 2 * var(--safe,12px)));max-height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto;grid-template-columns:minmax(0,1fr);padding:0;gap:0;border:1px solid #9e91aa;border-radius:15px;background:#171923;color:#e8e3ee;overflow:hidden;box-shadow:0 30px 95px #000a;font-family:system-ui,sans-serif}
.orchid-shell *{box-sizing:border-box}
.orchid-top{display:flex;align-items:center;gap:14px;padding:14px 20px;border-bottom:1px solid #a996bb42;background:#20212e;min-width:0}
.orchid-mark{display:grid;place-items:center;width:35px;height:35px;flex:none;border:1px solid #e6c9ea;border-radius:12px;color:#f4d4f2;font-size:25px;line-height:1;background:#634a75}
.orchid-mark svg{width:24px;height:24px}.orchid-brand{min-width:0;flex:1;display:grid;gap:2px}
.orchid-brand strong{font-size:16px;letter-spacing:.13em;font-weight:700}
.orchid-brand small{font-size:11px;letter-spacing:.04em;color:#c8bccf}
.orchid-shell button,.orchid-shell .orchid-launch{min-height:44px;border:1px solid #8a829a;background:#292b38;color:#f6f2f8;border-radius:8px;padding:9px 13px;font:600 13px system-ui,sans-serif;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;text-align:center}
.orchid-shell button:focus-visible,.orchid-shell a:focus-visible{outline:2px solid #e4b5ee;outline-offset:2px}
.orchid-shell button:disabled{opacity:.45}
.orchid-body{display:grid;grid-template-columns:182px minmax(0,1fr);min-height:0}
.orchid-nav{border-right:1px solid #a996bb34;background:#181b26;padding:18px 12px;display:grid;align-content:start;gap:7px;overflow:auto}
.orchid-nav button{justify-content:flex-start;text-align:left;border:1px solid transparent;background:transparent;color:#cec5d9;font-weight:500;gap:8px}
.orchid-nav button[aria-selected=true]{background:#42354f;border-color:#bb9bc85e;color:#fff}
.orchid-nav>small{padding:8px 12px 3px;color:#b5a7c6;letter-spacing:.12em;font-size:10px;text-transform:uppercase}
.orchid-main{overflow:auto;min-width:0;min-height:0;padding:24px;scrollbar-width:thin;scrollbar-color:#93839e transparent}
.orchid-main [hidden]{display:none!important}
.orchid-hero{position:relative;overflow:hidden;min-height:164px;background:radial-gradient(ellipse at 80% 33%,#b88dbc90,transparent 47%),linear-gradient(110deg,#28233b,#3f3455 70%,#333b44);padding:19px 24px;border:1px solid #b5a1c25c;border-radius:14px;display:grid;align-content:center;gap:9px}
.orchid-watermark{width:190px;height:190px;color:#f7d2eb;opacity:.14;position:absolute;right:1%;bottom:-62px;pointer-events:none}
.orchid-hero .eyebrow{font-size:10px;color:#f3c9ed;letter-spacing:.17em;font-weight:700}
.orchid-hero h1{font-size:clamp(24px,4vw,37px);line-height:1.09;margin:0;max-width:620px;font-weight:600}
.orchid-hero p{max-width:400px;margin:0;color:#eee0f1;line-height:1.5;font-size:13px}
.orchid-apps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}
.orchid-app{border:1px solid #80758b;background:#262936;border-radius:11px;padding:13px;display:flex;flex-direction:column;gap:7px;min-width:0}
.orchid-app strong{font-size:17px}.orchid-app p{font:13px/1.5 system-ui,sans-serif!important;color:#cfc5d9;margin:0 0 3px!important;flex:1}
.orchid-app .orchid-glyph{font-size:25px;color:#ebcaec;line-height:1}
.orchid-app .orchid-launch,.orchid-app button{width:100%;justify-content:flex-start}
.orchid-footer{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 17px;border-top:1px solid #c3afca3a;background:#222431;font:11px system-ui,sans-serif;color:#c2b5ce}
.orchid-footer span:first-child:before{content:'●';margin-right:7px;color:#b4dcbe}
.orchid-shell .nn-workshop,.orchid-shell .nn-workshop article{color:#e8e3ee;background:#282b38;border-color:#82758b}
.orchid-shell .nn-workshop .ws-head{color:#e8e3ee;background:#40334c;border-color:#d2a2e2}
.orchid-shell .nn-workshop input,.orchid-shell .nn-workshop select{background:#181b27;color:#f7f3f8;border-color:#9b8aa7}
.orchid-shell .nn-workshop label,.orchid-shell .nn-workshop small{color:#e8e3ee}
.orchid-main h2{color:#ece3ef}.orchid-main .orchid-empty{padding:16px;border:1px solid #7f728a;border-radius:8px;color:#d8cade}
@media(max-width:680px){.nn .nn-orchid .orchid-shell{height:calc(100dvh - 2 * var(--safe,8px));border-radius:12px}.orchid-top{padding:10px 12px}.orchid-body{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}.orchid-nav{border-right:0;border-bottom:1px solid #a996bb34;display:flex;padding:6px;gap:4px;overflow-x:auto}.orchid-nav>small{display:none}.orchid-nav button{flex:none;white-space:nowrap;padding:8px 11px}.orchid-main{padding:14px}.orchid-hero{min-height:155px;padding:17px}.orchid-watermark{width:135px;height:135px;bottom:-42px}.orchid-apps{grid-template-columns:1fr}.orchid-footer{font-size:10px}.orchid-shell .nn-workshop{display:block}}
`;
export function mountOrchid(g,overlay,{close,arrange,canArrange,creatorMount}={}) {
 const shell=el('div','nn-card orchid-shell'),style=el('style','',CSS);overlay.append(style,shell);
 const top=el('header','orchid-top'),brand=el('div','orchid-brand');brand.append(el('strong','','ORCHID / OS'),el('small','','NEURAL.NET · CREATOR TERMINAL'));const mark=el('span','orchid-mark');mark.append(flower('orchid-symbol'));top.append(mark,brand,button('Power off',close));shell.append(top);
 const body=el('div','orchid-body'),nav=el('nav','orchid-nav'),main=el('div','orchid-main');nav.setAttribute('aria-label','Orchid applications');body.append(nav,main);shell.append(body);
 const tabs={}, pages={};let creatorOff=null,workshopMounted=false,creatorMounted=false;
 const show=(name,initialDoc)=>{
  for(const [k,b] of Object.entries(tabs)){b.setAttribute('aria-selected',String(k===name));pages[k].hidden=k!==name;}
  if(name==='workshop'&&!workshopMounted){workshopMounted=true;
   const transfer=el('div','orchid-app');transfer.append(el('small','','Keep working privately, or validate the current notebook for creator review.'),button('Review this notebook',()=>{const draft=g.workshopUIState?.draft;if(!draft){transfer.querySelector('small').textContent='Create or open a notebook first.';return;}if(creatorMounted&&!window.confirm('Replace only the unpublished review draft with this notebook?'))return;show('publish',structuredClone(draft));}));pages.workshop.append(transfer);workshopUI(g,pages.workshop);}

  if(name==='publish'&&(!creatorMounted||initialDoc)){creatorOff?.();pages.publish.replaceChildren();creatorMounted=true;if(creatorMount)creatorOff=creatorMount(g,pages.publish,initialDoc?{initialDoc}:undefined);else pages.publish.append(el('p','orchid-empty','Shared creator review is not available in this build. Private notebooks still work.'));}
  main.scrollTop=0;
 };
 nav.append(el('small','','Applications'));for(const [name,label] of [['home','Workspace'],['workshop','World notebook'],['publish','Creator review']]){
  tabs[name]=button(label,()=>show(name));tabs[name].setAttribute('role','tab');tabs[name].setAttribute('aria-controls','orchid-page-'+name);nav.append(tabs[name]);
  pages[name]=el('section','');pages[name].id='orchid-page-'+name;pages[name].setAttribute('role','tabpanel');pages[name].setAttribute('aria-label',label);main.append(pages[name]);
 }
 nav.setAttribute('role','tablist');
 const home=pages.home,hero=el('div','orchid-hero');hero.append(el('span','eyebrow','01 / MAKE A PLACE'),el('h1','','The universe is your workbench.'),el('p','','Start a world from scratch, model its objects, walk through your draft, and submit it for creator review. Your apartment stays exactly as you left it.'));hero.append(flower('orchid-watermark'));home.append(hero);
 const apps=el('div','orchid-apps');home.append(apps);
 const card=(glyph,title,description,action)=>{const c=el('article','orchid-app');c.append(el('span','orchid-glyph',glyph),el('strong','',title),el('p','',description),action);apps.append(c);};
 card('◫','Core editor','Open the real game and world editor from scratch. Export a Core world or Film JSON, then import it in the notebook.',link('/core.html','Launch Core'));
 card('◇','3D modelling','Use the existing 3D workbench to model individual assets. Export and add compatible static GLBs to your private world.',link('/3d.html','Launch 3D'));
 card('▤','World notebook','Create a blank world here, edit its forms and laws, save a portable notebook or privately preview it.',button('Open notebook',()=>show('workshop')));
 card('+','Creator review','The shared creator service uses the existing n0ise session. A submitted world is not a public multiplayer room until reviewed and supported.',button('Open creator review',()=>show('publish')));
 if(canArrange)card('⌂','Apartment','Keep the original furniture controls. None of the creator tools changes this apartment.',button('Arrange the rooms',arrange));
 const footer=el('footer','orchid-footer');footer.append(el('span','','Private workspace'),el('span','','Core / Neural-Net · Current session'));shell.append(footer);show('home');
 top.querySelector('button').focus({preventScroll:true});
 return ()=>{if(typeof creatorOff==='function')creatorOff();};
}
