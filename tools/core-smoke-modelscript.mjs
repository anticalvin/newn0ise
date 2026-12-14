// Scripted models: a script becomes a model resource, keeps its script, rebuilds, and places in a scene. Run: node tools/core-smoke.mjs modelscript:
export const tests=[];const t=(name,url,body)=>tests.push([name,url,body]);
t('modelscript: a script builds a model resource, keeps its script, and errors carry line numbers','/core.html?start=island',`async()=>{
const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(600);
if(!window.N0Model)return 'window.N0Model missing';const nc=N0Model.check('a = bx(1)',{render:false});if(nc.ok||!nc.errors[0].suggestion)return 'N0Model.check should explain errors';const np=await N0Model.place('box(1, 1, 1)',{name:'N0 box',at:[4,4]});if(!np.ok)return 'N0Model.place failed: '+JSON.stringify(np);
const bad=await n0.exec({cmd:'modelscript.build',id:'bad',script:'a = box(1, 1, 1\\nb = 2'});if(bad.ok||bad.code!=='modelscript.error'||!(bad.line>=1))return 'bad script should fail with a line: '+JSON.stringify(bad);
const empty=await n0.exec({cmd:'modelscript.build',id:'nothing',script:'x = 3'});if(empty.ok||empty.code!=='modelscript.empty')return 'no shapes should say so: '+JSON.stringify(empty);
const ex=await n0.exec({cmd:'modelscript.examples',id:'bracket'});if(!ex.ok||!ex.script)return 'examples missing';
const r=await n0.exec({cmd:'modelscript.build',id:'test-bracket',name:'Test bracket',script:ex.script});if(!r.ok)return 'build failed: '+JSON.stringify(r);
if(!(r.size[0]>0.05&&r.size[0]<3))return 'size should be in metres: '+r.size;
const g=await n0.exec({cmd:'modelscript.get',id:'test-bracket'});if(!g.ok||g.script!==ex.script)return 'script not kept';
if(!n0.app.assets.has('test-bracket'))return 'model not registered as an asset';
await n0.exec({cmd:'resource.sync'});const rl=await n0.exec({cmd:'resource.list'});if(!rl.ok||!rl.resources.some(x=>x.kind==='model'&&x.ref==='test-bracket'))return 'not in the resource registry: '+JSON.stringify(rl).slice(0,300);
const again=await n0.exec({cmd:'modelscript.build',id:'test-bracket',script:'box(0.5, 0.5, 0.5)'});if(!again.ok||!again.replaced||Math.abs(again.size[0]-0.5)>0.01)return 'rebuild failed: '+JSON.stringify(again);
const pl=await n0.exec({cmd:'asset.place',assetId:'test-bracket',at:[0,0]});if(!pl.ok)return 'place failed: '+JSON.stringify(pl);
const taken=await n0.exec({cmd:'modelscript.build',id:'test-bracket',script:'sphere(1)'});if(!taken.ok)return 'second rebuild failed';
const L=await n0.exec({cmd:'modelscript.list'});if(!L.ok||!L.models.some(m=>m.id==='test-bracket'))return 'list missing';
const one=await n0.exec({cmd:'modelscript.build',id:'one-shot',script:'box(1, 2, 1)',place:[2,2]});if(!one.ok||!one.entity)return 'place option failed: '+JSON.stringify(one);
return true;}`);
