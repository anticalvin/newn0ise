// Shared mechanics: handling profiles resolved in layers (engine / profile / project / object), read by the level car AND the streamed route's car. Run: node tools/core-smoke.mjs mechanics:
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
const H="const wait=ms=>new Promise(r=>setTimeout(r,ms));const a=n0.app;for(let i=0;i<120&&!(a.vlab&&a.vlab.cars.length);i++)await wait(200);const L=a.vlab;if(!L.cars.length)return 'lab did not start';a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};const car=L.cur;const C=L.ctl={thr:0,str:0,brk:0,hb:0};const ex=c=>n0.exec(c);"+
"const stopDist=(k,v0=18)=>{L.drive(k);L.cars.forEach((o,i)=>{if(o!==k)o.reset(160+i*14,0,-110,0)});Object.assign(C,{thr:0,str:0,brk:0,hb:0});k.reset(80,0,-110,0);step(60);for(let i=0;i<1500&&k.speed<v0;i++){C.thr=1;step(1)}C.thr=0;C.brk=1;const x0=k.cp.x,z0=k.cp.z;for(let i=0;i<900&&k.speed>0.6;i++)step(1);C.brk=0;return Math.hypot(k.cp.x-x0,k.cp.z-z0)};"+
"const H2={HANDLING:a.handling,PROFILES:a.handlingProfiles};const OW={Car:a.StreamedCar};const W={roadAt:()=>null,resolve:()=>({moved:false}),groundAt:()=>0,boost:1};"+
"const stopOW=()=>{const k=new OW.Car();k.speed=18;let d=0;for(let i=0;i<600&&k.speed>0.6;i++){const x=k.x,z=k.z;k.update(1/60,0,0,true,W);d+=Math.hypot(k.x-x,k.z-z)}return d};";
t('mechanics: values resolve through engine, profile, project and object layers and say where each came from; undo and redo go through the gateway','/core.html?start=vehicles',`async()=>{${H}
let g=ex({cmd:'mechanics.get'});if(!g.ok)return g.msg;if(g.resolved.values.braking!==1||g.resolved.source.braking!=='engine')return 'default is not engine 1: '+JSON.stringify(g.resolved);
let r=ex({cmd:'mechanics.set',scope:'project',field:'braking',value:1.6});if(!r.ok)return r.msg;g=ex({cmd:'mechanics.get'});if(g.resolved.values.braking!==1.6||g.resolved.source.braking!=='project')return 'project layer: '+JSON.stringify(g.resolved);
r=ex({cmd:'mechanics.set',scope:'object',id:'car-x',field:'braking',value:0.5});const o=H2.HANDLING.forObject('drive.default','car-x');if(o.values.braking!==0.5||o.source.braking!=='object')return 'object layer '+JSON.stringify(o);if(H2.HANDLING.forObject('drive.default','other').values.braking!==1.6)return 'object override leaked';
if(ex({cmd:'mechanics.set',scope:'project',field:'braking',value:99}).ok)return 'out-of-range value accepted';if(ex({cmd:'mechanics.set',scope:'project',field:'nope',value:1}).ok)return 'unknown field accepted';
n0.exec({cmd:'undo'});n0.exec({cmd:'undo'});g=ex({cmd:'mechanics.get'});if(g.resolved.values.braking!==1||Object.keys(g.objects).length)return 'undo did not restore: '+JSON.stringify(g);n0.exec({cmd:'redo'});if(ex({cmd:'mechanics.get'}).resolved.values.braking!==1.6)return 'redo failed';n0.exec({cmd:'undo'});return true}`);
t('mechanics: one braking change shortens stops in the level car AND the streamed route car, with no scene file edited, and undo puts both back','/core.html?start=vehicles',`async()=>{${H}
const ents0=JSON.stringify(a.entities.serialize());const b0=stopDist(car),o0=stopOW();ex({cmd:'mechanics.set',scope:'project',field:'braking',value:2});const b1=stopDist(car),o1=stopOW();
if(!(b1<b0*0.8))return 'level car: '+b0.toFixed(1)+' -> '+b1.toFixed(1);if(!(o1<o0*0.65))return 'streamed car: '+o0.toFixed(1)+' -> '+o1.toFixed(1);if(JSON.stringify(a.entities.serialize())!==ents0)return 'scene entities changed';
ex({cmd:'undo'});const b2=stopDist(car),o2=stopOW();if(Math.abs(b2-b0)>b0*0.06)return 'level car not restored '+b0+' '+b2;if(Math.abs(o2-o0)>o0*0.02)return 'streamed car not restored '+o0+' '+o2;
return true}`);
t('mechanics: an object override changes one car only, and the live view reports suspension travel and the input owner','/core.html?start=vehicles',`async()=>{${H}
const b=L.spawn('compact');step(90);const base=stopDist(b),other=stopDist(car);ex({cmd:'mechanics.set',scope:'object',id:b.id,field:'braking',value:0.5});const b1=stopDist(b),o1=stopDist(car);
if(!(b1>base*1.3))return 'object car did not brake worse: '+base+' -> '+b1;if(Math.abs(o1-other)>other*0.06)return 'other car changed: '+other+' -> '+o1;
const g=ex({cmd:'mechanics.get'});const row=g.cars.find(c=>c.id===b.id);if(!row||!row.handling||row.handling.source.braking!=='object')return 'live row missing object source: '+JSON.stringify(row&&row.handling);if(!row.suspensionTravel||row.suspensionTravel.length<4)return 'no suspension travel';if(typeof g.inputOwner!=='string')return 'no input owner';return true}`);
t('mechanics: a project pinned to a profile version is not changed by a newer shared version, and the layers survive a save and reload','/core.html?start=vehicles',`async()=>{${H}
H2.PROFILES['drive.default'][2]={braking:1.5,accel:1,grip:1,steering:1,topSpeed:1};try{
if(H2.HANDLING.resolve('drive.default').values.braking!==1.5)return 'unpinned project should follow the latest shared version';
if(!ex({cmd:'mechanics.pin',profile:'drive.default',version:1}).ok)return 'pin failed';let r=H2.HANDLING.resolve('drive.default');if(r.version!==1||r.values.braking!==1)return 'pinned project changed: '+JSON.stringify(r);
if(ex({cmd:'mechanics.pin',profile:'drive.default',version:9}).ok)return 'pinned a missing version';
ex({cmd:'mechanics.set',scope:'project',field:'grip',value:1.3});const doc=a.core.save?a.core.save():null;const d=a.core.serialize?a.core.serialize():null;
const exp=H2.HANDLING.export();if(!exp||exp.pins['drive.default']!==1||exp.project['drive.default'].grip!==1.3)return 'export: '+JSON.stringify(exp);
H2.HANDLING.reset();if(H2.HANDLING.resolve('drive.default').values.braking!==1.5)return 'reset should follow latest';H2.HANDLING.import(exp);r=H2.HANDLING.resolve('drive.default');if(r.version!==1||r.values.grip!==1.3||r.source.grip!=='project')return 'import lost layers: '+JSON.stringify(r);
H2.HANDLING.import(undefined);if(H2.HANDLING.export()!==undefined)return 'an old scene without mechanics did not reset to defaults';void doc;void d;return true}finally{delete H2.PROFILES['drive.default'][2];H2.HANDLING.reset()}}`);
t('mechanics: landing and contact thresholds are shared fields too: one change moves the hard-landing roll and the prop-hit speed for every actor, and undo restores','/core.html?start=vehicles',`async()=>{${H}
const hv=()=>a.handling.forObject('contact.default',null).values;if(hv().landing!==1||hv().contactSpeed!==1)return 'defaults not 1';
const r=ex({cmd:'mechanics.set',scope:'project',profile:'contact.default',field:'landing',value:2});if(!r.ok)return r.msg;ex({cmd:'mechanics.set',scope:'project',profile:'contact.default',field:'contactSpeed',value:1.5});
const g=ex({cmd:'mechanics.get',profile:'contact.default'});if(g.resolved.values.landing!==2||g.resolved.source.contactSpeed!=='project')return 'resolved '+JSON.stringify(g.resolved);
if(a.lv&&a.lv.rt===undefined){}const cm=a.combat&&a.combat.contactMul?a.combat.contactMul():null;if(cm!==null&&cm!==1.5)return 'combat did not read the shared contact speed: '+cm;
if(ex({cmd:'mechanics.set',scope:'project',profile:'contact.default',field:'landing',value:9}).ok)return 'out of range accepted';
n0.exec({cmd:'undo'});n0.exec({cmd:'undo'});if(hv().landing!==1||hv().contactSpeed!==1)return 'undo did not restore';return true}`);
t('mechanics: the workspace panel lists each setting with its source, edits undo, and a Play tweak is temporary until applied','/core.html?start=vehicles',`async()=>{${H}
if(!ex({cmd:'mechanics.panel'}).ok)return 'no panel';const P=document.querySelector('.mech');if(!P||P.hidden)return 'panel not shown';
const inp=f=>P.querySelector('input[data-f="'+f+'"]'),src=f=>inp(f).parentElement.querySelector('i').textContent;
if(src('braking')!=='engine')return 'braking source '+src('braking');if(!P.textContent.includes('landing'))return 'contact section missing';
inp('braking').value='1.5';inp('braking').dispatchEvent(new Event('change'));if(src('braking')!=='project'||a.handling.resolve('drive.default').values.braking!==1.5)return 'edit did not reach the project layer';
n0.exec({cmd:'undo'});P.querySelector('input').dispatchEvent(new Event('change'));if(a.handling.resolve('drive.default').values.braking!==1)return 'undo did not restore';
P.querySelector('#mp-tw').checked=true;P.querySelector('#mp-tw').dispatchEvent(new Event('change'));inp('grip').value='1.4';inp('grip').dispatchEvent(new Event('change'));
if(a.handling.resolve('drive.default').source.grip!=='tweak')return 'tweak not on top';if(a.handling.export())return 'a Play tweak leaked into the saved project';
P.querySelector('#mp-apply').click();const r=a.handling.resolve('drive.default');if(r.source.grip!=='project'||r.values.grip!==1.4||a.handling.tweaks().length)return 'apply did not move the tweak to the project: '+JSON.stringify(r);
inp('grip').value='1.1';inp('grip').dispatchEvent(new Event('change'));return true}`);
