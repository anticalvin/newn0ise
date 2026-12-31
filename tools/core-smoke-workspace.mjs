// Workspace shell regression tests (launcher, lifecycle, import safety, modal input, hierarchy, South Africa transitions). Same format as core-smoke.mjs.
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const W="const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(600);const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];const click=s=>{const e=typeof s==='string'?q(s):s;if(!e)throw new Error('missing '+s);e.click();};";

t('workspace: mounts once, the XMB start menu opens on Create with every category','/core.html',`async()=>{${W}
if(!n0.workspace)return 'workspace not mounted';const again=(await import('/src/core/ui.js?x='+Date.now())).mountWorkspace(n0);if(again!==n0.workspace)return 'mount is not idempotent';
if(qa('.ws-sidebar').length!==1)return 'duplicate sidebar';if(n0.xmb.state.layer==='boot'){n0.xmb.act('ok');await wait(400);}
if(!n0.xmb.isOpen||!n0.app.ui.startOpen)return 'start menu not shown on first run';if(qa('#xmb').length!==1)return 'duplicate menu';
return n0.xmb.categories().join()==='create,home,projects,library,settings,help,play'||'categories '+n0.xmb.categories();}`);

t('workspace: Create lists Blank and import; demos stay behind Development','/core.html',`async()=>{${W}
if(n0.xmb.state.layer==='boot'){n0.xmb.act('ok');await wait(400);}
const demos=n0.xmb.state.cats.find(c=>c.id==='play');
if(!demos.items.some(i=>i.id==='demo-lock')||demos.items.some(i=>i.id==='ex:world'))return 'development gate';
const create=n0.xmb.state.cats.find(c=>c.id==='create');const ids=create.items.map(i=>i.id);
for(const need of ['blank','import'])if(!ids.includes(need))return 'Create is missing '+need+' ('+ids+')';for(const demo of ['b:city','b:island','b:desert','b:highlands','first','third','drive','platform'])if(ids.includes(demo))return 'Demo escaped Development '+demo;if(!n0.xmb.state.cats.find(c=>c.id==='projects'))return 'My Developments missing';
return true}`);

t('workspace: create launches Blank, editor shell appears','/core.html',`async()=>{${W}
if(n0.xmb.state.layer==='boot'){n0.xmb.act('ok');await wait(400);}
n0.xmb.state.cats.find(c=>c.id==='create').items.find(i=>i.id==='blank').open();await wait(150);if(n0.xmb.state.layer!=='dlg')return 'body chooser did not open';click('#x-dlg-r [data-k="1"]');await wait(2000);
if(n0.xmb.isOpen||n0.app.ui.startOpen)return 'menu still open';if(n0.app.creatorBody?.mode!=='basic')return 'basic selection not retained';if(n0.app.name!=='Blank level')return 'scene '+n0.app.name;
if(!q('.ws-sidebar'))return 'no sidebar';if(getComputedStyle(q('.ws-status')).display==='none')return 'no status bar';
return true}`);

t('workspace: mode switch, workspace tools and dock groups','/core.html?start=island',`async()=>{${W}
click('#mode [data-m="edit"]');if(n0.app.mode!=='edit')return 'not edit';
click('[data-workspace="Assets"]');if(n0.app.ui.group!==3)return 'Assets did not open Place';
click('[data-workspace="Sky"]');if(n0.app.ui.group!==6)return 'Sky did not open the Sky group';
click('[data-workspace="World"]');if(n0.app.ui.group!==0)return 'World did not open Land';
for(const k of ['raise','lower','smooth','flatten']){n0.app.setTool(k);}
const h0=n0.app.terrain.hAt(0,0);n0.exec({cmd:'terrain.stroke',tool:'raise',center:[0,0],radius:8,strength:1,duration:1});if(!(n0.app.terrain.hAt(0,0)>h0))return 'terrain tool dead';
click('#mode [data-m="explore"]');if(n0.app.mode!=='explore')return 'not play';
if(getComputedStyle(q('.ws-sidebar')).display!=='none')return 'sidebar visible in Play';
return true}`);

t('workspace: scene hierarchy lists entities and edits position through entity.set','/core.html?start=island',`async()=>{${W}
n0.exec({cmd:'entity.create',prefab:'prim.box',id:'hb',position:[3,1,4],parameters:{size:[1,1,1],color:'#336699'}});
click('#mode [data-m="edit"]');click('[data-workspace="Scene"]');await wait(100);
if(!q('[data-entity="hb"]'))return 'entity missing from hierarchy';click('[data-entity="hb"]');
let f=q('[data-position="0"]');if(!f)return 'no position field';f.value='9';click('[data-inspect="apply"]');
if(n0.app.entities.get('hb').transform.position[0]!==9)return 'position not applied';
n0.exec({cmd:'undo'});if(n0.app.entities.get('hb').transform.position[0]!==3)return 'undo failed';
if(q('[data-position="0"]').value!=='3.000')return 'inspector stale after undo: '+q('[data-position="0"]').value;const f2=q('[data-position="0"]');f2.value='abc';const r=n0.app.entities.get('hb').transform.position[0];click('[data-inspect="apply"]');if(n0.app.entities.get('hb').transform.position[0]!==r)return 'invalid value applied';
return true}`);

t('workspace: unsaved-change guard on replacing the scene','/core.html?start=island',`async()=>{${W}
if(n0.workspace.dirty)return 'fresh scene dirty';n0.exec({cmd:'scatter.add',center:[10,10],radius:5,count:3});if(!n0.workspace.dirty)return 'edit not tracked';
const pal=n0.app.palms.items.length;const again=async()=>{if(!n0.xmb.isOpen){click('#ws-project');await wait(300);}let g=0;while(n0.xmb.categories()[n0.xmb.state.cat]!=='create'&&g++<8)n0.xmb.act(n0.xmb.state.cat<n0.xmb.categories().indexOf('create')?'next':'prev');n0.xmb.state.sel.create=0;if(n0.xmb.currentItem().id!=='blank')throw new Error('first Create item is '+n0.xmb.currentItem().id);n0.xmb.act('ok');await wait(150);if(n0.xmb.state.layer!=='dlg')throw Error('body chooser missing');click('#x-dlg-r [data-k="1"]');await wait(200);};await again();
if(!q('.ws-confirm.on'))return 'no confirm shown';if(n0.app.palms.items.length!==pal)return 'replaced before confirming';
if(!n0.app.ui.modalOpen())return 'confirm is not modal';click('.ws-confirm [data-r="0"]');await wait(100);if(q('.ws-confirm.on'))return 'cancel left dialog';if(n0.app.palms.items.length!==pal)return 'cancel still replaced the scene';
await again();click('.ws-confirm [data-r="1"]');await wait(1500);if(n0.app.palms.items.length===pal&&pal>0)return 'accept did not replace';if(n0.workspace.dirty)return 'dirty after new scene';
return true}`);

t('workspace: failed and cancelled imports do not change the scene','/core.html?start=island',`async()=>{${W}
n0.exec({cmd:'scatter.add',center:[10,10],radius:5,count:4});const snap=async()=>{const d=await n0.core.serialize();if(d.env)delete d.env.time;return JSON.stringify(d)};const s0=await snap();   // the world clock keeps running, so it is not part of the comparison

const mk=(txt,name)=>new File([txt],name);
await n0.workspace.importFile(mk('not json','a.n0scene'));if(await snap()!==s0)return 'bad json changed scene';
await n0.workspace.importFile(mk(JSON.stringify({format:'other'}),'b.n0scene'));if(await snap()!==s0)return 'wrong format changed scene';
const good=JSON.parse(s0);good.terrain={broken:true};const pc=n0.workspace.importFile(mk(JSON.stringify(good),'c.n0scene'));await wait(300);click('.ws-confirm [data-r="1"]');await pc;await wait(300);if(await snap()!==s0)return 'corrupt terrain changed scene';
const d=JSON.parse(s0);d.palms='x';let threw=false;try{await n0.core.load(d)}catch(e){threw=true}if(!threw)return 'bad palms accepted';if(await snap()!==s0)return 'rejected load changed scene';
return true}`);

t('workspace: valid import replaces after confirm, cancel keeps scene','/core.html?start=island',`async()=>{${W}
const d=JSON.parse(JSON.stringify(await n0.core.serialize()));d.name='IMPORTED';n0.exec({cmd:'scatter.add',center:[10,10],radius:5,count:3});
const p=n0.workspace.importFile(new File([JSON.stringify(d)],'ok.n0scene'));await wait(300);if(!q('.ws-confirm.on'))return 'no confirm for dirty import';click('.ws-confirm [data-r="0"]');await p;if(n0.app.name==='IMPORTED')return 'cancel imported';
const p2=n0.workspace.importFile(new File([JSON.stringify(d)],'ok.n0scene'));await wait(300);click('.ws-confirm [data-r="1"]');await p2;if(n0.app.name!=='IMPORTED')return 'confirm did not import';
return true}`);

t('workspace: sheets suppress gameplay input','/core.html?start=island',`async()=>{${W}
click('#bHelp');if(!n0.app.ui.modalOpen())return 'guide not modal';const m0=n0.app.mode;dispatchEvent(new KeyboardEvent('keydown',{key:'e'}));if(n0.app.mode!==m0)return 'E toggled mode under a sheet';
dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));if(n0.app.ui.modalOpen())return 'Escape did not close';
click('#ws-project');if(!n0.app.ui.modalOpen())return 'launcher not modal';dispatchEvent(new KeyboardEvent('keydown',{key:'e'}));if(n0.app.mode!==m0)return 'E toggled under launcher';
dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));if(q('#start.on'))return 'Escape did not close launcher';
dispatchEvent(new KeyboardEvent('keydown',{key:'e'}));if(n0.app.mode===m0)return 'input not restored after closing';
return true}`);

t('workspace: UI hide and show','/core.html?start=island',`async()=>{${W}
dispatchEvent(new KeyboardEvent('keydown',{key:'h'}));await wait(100);if(!q('#ui.hide'))return 'not hidden';dispatchEvent(new KeyboardEvent('keydown',{key:'h'}));if(q('#ui.hide'))return 'not shown';return true}`);

t('workspace: diagnostics shows real telemetry or a dash','/core.html?start=island',`async()=>{${W}
click('[data-workspace="Diagnostics"]');await wait(900);const m=q('#ws-metrics');if(!m)return 'no metrics';const t=n0.telemetry();
if(!/Draw calls/.test(m.textContent))return 'no draw calls row';if(!/FPS/.test(q('#ws-fps').textContent))return 'no fps';
if(!(t.calls>0))return 'telemetry empty';if(!q('#ws-metrics').textContent.includes(String(t.entities)))return 'entities not shown';return true}`);

t('workspace: South Africa guards, transition and return to the local scene','/core.html?start=island',`async()=>{${W}
n0.exec({cmd:'scatter.add',center:[10,10],radius:5,count:3});n0.exec({cmd:'entity.create',prefab:'prim.box',id:'keep',position:[2,1,2],parameters:{size:[1,1,1],color:'#aa6633'}});
const pal=n0.app.palms.items.length,name=n0.app.name,h=n0.app.terrain.hAt(5,5);
const p=n0.app.start('world');await wait(50);
if(!n0.app.geo.loading&&!n0.app.geo.active)return 'world did not start loading';
if(n0.app.geo.loading){const r=await n0.app.start('blank');if(r.ok!==false)return 'switch allowed while loading';}
const r=await p;await wait(300);if(!n0.app.geo.active)return 'world not active: '+JSON.stringify(r);
click('#ws-project');await wait(300);const leave=n0.xmb.state.cats[0].items.find(i=>i.id==='leave');if(!leave)return 'no return-to-local item';leave.open();await wait(500);
if(n0.app.geo.active)return 'still in world';if(n0.app.name!==name)return 'name '+n0.app.name;if(n0.app.palms.items.length!==pal)return 'palms lost';
if(!n0.app.entities.get('keep'))return 'entity lost';if(Math.abs(n0.app.terrain.hAt(5,5)-h)>1e-6)return 'terrain changed';
return true}`);

t('workspace: blank opens on a usable grid and shares selection across Build, Scene and Play','/core.html?start=blank',`async()=>{${W}
const a=n0.app, ed=a.editor;
if(a.mode!=='edit'||a.ui.curGroupId()!=='build'||!q('.ws-details .tile')?.offsetWidth)return 'placement library hidden';
if(a.cam.pitch<0.5||a.cam.dist<10)return 'camera too close to player';
for(const key of ['house','model','pieces']) {
  click('[data-build-tab='+key+']');
  if(!q('[data-build-tab='+key+'][aria-pressed=true]'))return 'tab '+key;
}
[...document.querySelectorAll('.tile')].find(x=>/City street/.test(x.textContent)).click();if(!ed.S.pending)return 'placement not armed';
click('[data-workspace=Scene]');if(ed.S.pending||!ed.active())return 'placement leaked into scene';
click('[data-go=Build]');if(!q('.ws-details .tile')?.offsetWidth)return 'empty scene did not open Build';
n0.exec({cmd:'entity.create',prefab:'prim.box',id:'crate',position:[3,1,4]});
ed.select(['crate']);click('[data-workspace=Scene]');
if(!q('[data-entity=crate][aria-pressed=true]'))return 'selection lost';
const input=q('.ws-tree input');input.value='missing';input.dispatchEvent(new Event('input'));
if(!q('[data-entity=crate]').hidden)return 'filter ignored';
input.value='';input.dispatchEvent(new Event('input'));click('[data-entity=crate]');click('[data-edit=duplicate]');
if(ed.selected()[0]==='crate'||a.entities.recs.size!==2)return 'duplicate failed';
click('#bUndo');if(a.entities.recs.size!==1||ed.selected().length)return 'stale selection after undo';
click('[data-entity=crate]');click('[data-view=focus]');
if(a.cam.target.x!==3)return 'camera focus';
click('#mode [data-m=explore]');await wait(250);
if(q('.ws-details').offsetWidth)return 'inspector leaked into play';
click('#mode [data-m=edit]');await wait(250);
return ed.selected()[0]==='crate'&&!!q('[data-entity=crate][aria-pressed=true]')||'selection not restored';
}`);

t('workspace: ASTRA selection alignment and spacing undo together','/core.html?start=blank',`async()=>{${W}
const a=n0.app, e=a.editor;
const ids=[10,1,0].map((x,i)=>n0.exec({cmd:'entity.create',prefab:'build.block',position:[x,0,i]}).entity.id);
e.select(ids);
const read=(axis)=>ids.map(id=>a.entities.get(id).transform.position[axis]).join();
e.arrange(0,true);if(read(0)!=='10,5,0')return 'spacing '+read(0);
e.arrange(2,false);if(read(2)!=='0,0,0')return 'alignment '+read(2);
n0.core.undo();if(read(2)!=='0,1,2')return 'undo alignment';
n0.core.undo();if(read(0)!=='10,1,0')return 'undo spacing';
e.focus();return Number.isFinite(a.cam.dist)&&a.cam.dist>5||'framing failed';
}`);

t('workspace: ASTRA local demo access and relock','/core.html',`async()=>{${W}
const x=n0.xmb;
if(x.state.layer==='boot'){x.act('ok');await wait(400)}
const demos=()=>x.state.cats.find(c=>c.id==='play').items;
const toggle=()=>demos().find(i=>i.id==='demo-lock').open();
const type=async()=>{const field=q('#x-in');if(field.type!=='password')throw Error('visible password');field.value='local-test';x.act('ok');await wait(100)};
const wrong=toggle();await type();await wrong;
if(demos().some(i=>i.id==='ex:world'||i.id==='neural-net'))return 'an arbitrary code opened the demo list';
const first=toggle(), personal=[...q('#x-dlg-r').querySelectorAll('button')].find(b=>b.textContent==='Use a personal password');
if(!personal)return 'fresh profile cannot choose to keep a local password';
personal.click();await wait(50);await type();await type();await first;
if(!demos().some(i=>i.id==='ex:world'))return 'missing South Africa';
if(!demos().some(i=>i.id==='neural-net'&&i.label==='Neural-Net'))return 'missing Neural-Net';
await toggle();if(demos().some(i=>i.id==='ex:world'||i.id==='neural-net'))return 'still visible';
const second=toggle();await type();await second;
if(!demos().some(i=>i.id==='l:lab'))return 'missing lab';
// Select the real Development menu and its visible game row, then activate it.
const cat=x.state.cats.findIndex(c=>c.id==='play'), idx=demos().findIndex(i=>i.id==='neural-net');
if(idx<0)return 'Neural-Net missing after reopening demos';
click('#x-tab-'+cat);
const row=q('#x-list-'+cat+' [data-j="'+idx+'"]');
if(!row||!row.textContent.includes('Neural-Net'))return 'Neural-Net row missing';
if(!row.classList.contains('cur'))click(row);
click(row);
for(let i=0;i<160&&!n0.app.neural?.active;i++)await wait(250);
if(!n0.app.neural?.active||x.isOpen)return 'Neural-Net did not launch from Development';
for(let i=0;i<120&&!n0.app.neural.game.hud?.goBtn;i++)await wait(250);
if(!n0.app.neural.game.hud?.goBtn)return 'Neural-Net title not shown';
n0.app.neural.close();await wait(400);
return !n0.app.neural.active&&x.isOpen||'leaving Neural-Net did not return to Core menu';
}`);
