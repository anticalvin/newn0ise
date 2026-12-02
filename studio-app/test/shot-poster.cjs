const {chromium}=require('/Users/calvinkorkie_1/Downloads/node_modules/playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:800}});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push('PAGE '+e.message));
await p.goto('http://127.0.0.1:8790/studio-app.html');await p.locator('#launcher').waitFor();
await p.click('#launchPoster');await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>JSON.stringify(window.n0iseStudio.layers)));
await p.screenshot({path:'docs/ui/after-studio/poster-split-1280x800.png'});console.log(errs.join('\n')||'no errors');await b.close()})().catch(e=>{console.error(e.message.slice(0,400));process.exit(1)});
