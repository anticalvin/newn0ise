// Use the published navigation directory's file route and the actual accessible
// controls. This does not assert that the unreleased candidate is deployed.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {launch} from './cdp.mjs';
const map=JSON.parse(await readFile(new URL('../.well-known/n0ise-navigation.json',import.meta.url),'utf8'));
const route=map.routes.lab;
assert.equal(route.path,'/lab');assert.equal(route.file,'lab.html');
const b=await launch({width:1280,height:900});
try{
  await b.send('Network.enable');await b.send('Network.setBlockedURLs',{urls:['*cdnjs.cloudflare.com*']});
  assert.ok(await b.open('/'+route.file,"!!document.querySelector('#rec')?.onclick"));
  async function press(sel){const [x,y]=await b.eval(`(()=>{const el=document.querySelector(${JSON.stringify(sel)});el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);await b.sleep(120);await b.click(x,y);}
  const buttons=async()=>{const {nodes}=await b.send('Accessibility.getFullAXTree');return nodes.filter(n=>!n.ignored&&n.role?.value==='button').map(n=>n.name?.value);};
  assert.ok((await buttons()).includes('Export'));
  await press('[data-drawer="export"]');
  const names=await buttons();console.log(JSON.stringify(names.filter(n=>/record|studio|png/i.test(n))));
  if(process.env.BASELINE!=='1'){
    assert.ok(names.includes('Record live 6s'));assert.ok(names.includes('Send PNG still to Studio'));
    const hint=await b.eval("document.querySelector('#lab-export .hint').textContent");
    assert.match(hint,/single image layer/i);assert.match(hint,/source and animation/i);
    const {nodes}=await b.send('Accessibility.getFullAXTree');assert.ok(nodes.some(n=>!n.ignored&&String(n.name?.value).includes('single image layer')));
    assert.ok(map.unpublished.some(s=>/Lab.*72 frames.*6 seconds.*12 fps.*fallback/i.test(s)));
  }
  await press('#modeVector');await b.sleep(600);await press('[data-vector-drawer="export"]');
  const vectorNames=await buttons();assert.ok(vectorNames.includes('Send to Studio'));assert.ok(!vectorNames.includes('Send PNG still to Studio'));
  console.log('PASS: discovered Lab route, accessible sketch and vector export modes');
}finally{await b.close()}
