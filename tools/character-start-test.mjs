// node --test tools/character-start-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

for (const page of ['character','human']) for (const scenario of ['success','module missing','WebGL unavailable']) {
  test(page + ': ' + scenario, async t => {
    const html = await readFile(new URL('../'+page+'.html',import.meta.url),'utf8');
    const [, entry, status] = html.match(/src="ui\/character-start\.js" data-entry="([^"]+)" data-status="([^"]+)"/);
    assert.match(entry,page === 'human' ? /^src\/hx\/lab\.js/ : /^assets\/figure\.js/);
    const classes = {remove(){},add(){}}, panel = {}, body = {classList:classes,dataset:{}};
    let message='', retry, focused=false, reloads=0;
    const notice = {classList:classes,setAttribute(){},replaceChildren(m,r){message=m;retry=r}};
    const url = scenario==='success' ? 'data:text/javascript,void 0' : scenario==='module missing' ? new URL('nonexistent-entry.mjs',import.meta.url).href : 'data:text/javascript,throw Error("Error creating WebGL context")';
    t.mock.method(console,'error',()=>{});
    const prevDoc=global.document,prevLoc=global.location;
    t.after(()=>{global.document=prevDoc;global.location=prevLoc;});
    global.location={reload(){reloads++}};
    global.document={baseURI:pathToFileURL(process.cwd()+'/').href,currentScript:{dataset:{entry:url,status}},body,getElementById(id){assert.equal(id,status);return notice},querySelectorAll(){return [panel]},createTextNode:s=>s,createElement(){return {focus(){focused=true}}}};
    // Source runs as a classic script in the pages; execute it as such with native import().
    const source=await readFile(new URL('../ui/character-start.js',import.meta.url),'utf8');
    const {runInThisContext}=await import('node:vm');
    const {constants}=await import('node:vm');
    runInThisContext(source,{importModuleDynamically:constants.USE_MAIN_CONTEXT_DEFAULT_LOADER});
    for(let i=0;i<50 && !retry && scenario!=='success';i++) await new Promise(r=>setTimeout(r,5));
    await new Promise(r=>setImmediate(r));
    if(scenario==='success'){assert.equal(message,'');assert.equal(panel.inert,undefined);return}
    assert.equal(body.dataset.fstate,'failed');assert.ok(panel.inert && focused);
    assert.match(message,scenario==='module missing'?/connection/:/WebGL/);
    retry.onclick();assert.equal(reloads,1);
  });
}
