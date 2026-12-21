'use strict';
/* Use the same CHROME, PLAYWRIGHT_MODULE and STUDIO_URL as integration.cjs. */
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {readFile}=require('node:fs/promises');
const assert=require('node:assert/strict');
(async () => {
  const b=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const p=await b.newPage({viewport:{width:1280,height:800},acceptDownloads:true});
    await p.goto(process.env.STUDIO_URL || 'http://127.0.0.1:8791/studio-app.html');
    await p.waitForFunction(()=>!!window.n0iseStudio);
    const fixture=await p.evaluate(()=>{
      const graph=StudioProc.create(), node=StudioProc.createNode('layermask'); node.params.layer='stencil'; graph.nodes.push(node);
      const shape={type:'shape',shape:'rectangle',fill:'#649bc1',width:50,height:80};
      return {format:'n0ise-studio',version:2,ratio:'custom',size:[160,96],name:'Linked marks',layers:[
        {type:'group',id:'kit',name:'Mark'}, {type:'procgraph',id:'fx',name:'Procedural',group:'kit',graph},
        {...shape,id:'face',name:'Face',group:'kit',mask:{kind:'layer',ref:'stencil',channel:'alpha'}},
        {...shape,id:'stencil',name:'Stencil',group:'kit',mask:{kind:'layer',ref:'outside',channel:'alpha'}},
        {...shape,id:'outside',name:'External'}]};
    });
    const file=(name,bytes)=>({name:name+'.n0studio.json',mimeType:'application/json',buffer:bytes});
    await p.locator('#launchFile').setInputFiles(file('linked',Buffer.from(JSON.stringify(fixture))));
    await p.locator('[data-action="kit:select"]').click();
    await p.locator('#menubar [data-menu=Layer]').click();
    await p.getByRole('menuitem',{name:/^Duplicate/}).click();
    await p.locator('#menubar [data-menu=File]').click();
    const [savedFile]=await Promise.all([p.waitForEvent('download'),
      p.getByRole('menuitem',{name:'Save project (editable)',exact:true}).click()]);
    const saved=await readFile(await savedFile.path());
    const check=layers=>{
      const leaf=name=>layers.find(l=>l.name===name);
      assert.equal(leaf('Face copy').mask.ref,leaf('Stencil copy').id,'a cloned mask must refer to the copied stencil');
      assert.equal(leaf('Procedural copy').graph.nodes.find(n=>n.type==='layermask').params.layer,leaf('Stencil copy').id,'graph input follows copy');
      assert.equal(leaf('Stencil copy').mask.ref,'outside','genuinely external references stay external');
      assert.equal(leaf('Face').mask.ref,'stencil','original untouched');
      assert.equal(leaf('Face copy').group,leaf('Mark copy').id);
    };
    check(JSON.parse(saved).layers);
    const fresh=await b.newPage();
    await fresh.goto(p.url()); await fresh.waitForFunction(()=>!!window.n0iseStudio);
    await fresh.locator('#launchFile').setInputFiles(file('saved',saved));
    await fresh.waitForFunction(()=>window.n0iseStudio.layers.some(l=>l.name==='Mark copy'));
    check(await fresh.evaluate(()=>window.n0iseStudio.project().layers));
    console.log('PASS: Studio Layer > Duplicate preserves mask/graph targets inside a group and external references through native save + fresh reopen.');
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
