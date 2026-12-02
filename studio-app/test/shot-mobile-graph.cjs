const {chromium,devices}=require('/Users/calvinkorkie_1/Downloads/node_modules/playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['iPhone 13']});const p=await c.newPage();
await p.goto('http://127.0.0.1:8790/studio-app.html');await p.locator('#launcher').waitFor();await p.locator('#launchPoster').tap();await p.waitForTimeout(1500);
await p.locator('[data-view=graph]').tap();await p.waitForTimeout(800);
console.log(JSON.stringify(await p.locator('.procpreview').boundingBox()), JSON.stringify(p.viewportSize()));
await p.screenshot({path:process.argv[2]||'docs/ui/after-studio/graph-iphone-390x844.png'});await b.close()})().catch(e=>{console.error(e.message.slice(0,300));process.exit(1)});
