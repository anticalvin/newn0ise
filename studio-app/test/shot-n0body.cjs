/* Screenshot helper: node studio-app/test/shot-n0body.cjs [width height out.png] */
const {chromium}=require('/Users/calvinkorkie_1/Downloads/node_modules/playwright');
const [w=1280,h=800,out='docs/ui/after-studio/n0body-dock-1280x800.png']=process.argv.slice(2);
(async()=>{
  const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w,height:+h}});
  await p.goto('http://127.0.0.1:8790/studio-app.html');await p.waitForTimeout(2000);
  await p.keyboard.press('Escape');
  await p.keyboard.press('r');const s=await p.locator('#stage').boundingBox();
  await p.mouse.move(s.x+200,s.y+200);await p.mouse.down();await p.mouse.move(s.x+400,s.y+380,{steps:6});await p.mouse.up();await p.waitForTimeout(900);
  await p.screenshot({path:out});await b.close();
})().catch(e=>{console.error(e.message.slice(0,300));process.exit(1)});
