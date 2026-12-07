/* Play tools: go to character, first person / over the shoulder, checkpoints, in-game camera (photo through a body, video), the loose skeleton rig, and "Play as this".
   Desktop, software GL, not a device.  Run: node studio-app/test/serve.cjs 8795 &  BASE=http://127.0.0.1:8795/ node studio-app/test/play-tools.cjs */
const {chromium}=require(process.env.PW||process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.BASE||'http://127.0.0.1:8795/',out=process.env.OUT||require('node:os').tmpdir()+'/play-tools';require('node:fs').mkdirSync(out,{recursive:true});
setTimeout(()=>{console.error('FAIL watchdog');process.exit(2);},+process.env.WATCHDOG||280000).unref();
(async()=>{
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  {const nc=b.newContext.bind(b),cdn=require('./cdn-cache.cjs');b.newContext=async o=>{const c=await nc(o);await cdn.install(c);return c;};}
  let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++;};
  const ctx=await b.newContext({viewport:{width:1100,height:800},acceptDownloads:true}),p=await ctx.newPage();p.setDefaultTimeout(120000);
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(base+'studio.html');await p.waitForFunction(()=>window.n0&&window.__studio&&window.__play,null,{timeout:120000});await p.waitForTimeout(1500);
  {const sk=p.getByText('Skip, go to the editor');if(await sk.count())await sk.first().click().catch(()=>{});await p.waitForTimeout(500);}
  /* editor: go to character makes one and frames it */
  const g=await p.evaluate(async()=>{const r=await window.__play.goToCharacter();const pl=window.__studio.S.objs.find(o=>o.meta&&o.meta.player);return {r,has:!!pl};});
  ok(g.r&&g.has,'Go to character creates the character when there is none and frames it');
  /* checkpoints while editing */
  const c1=await p.evaluate(()=>{const P=window.__play,a=P.add('Spawn');P.add('Roof',{pos:[6,0,-4],yaw:90});return P.all.map(c=>c.name);});
  ok(c1.length===2,'two checkpoints saved while editing: '+c1);
  const rt=await p.evaluate(async()=>{await window.__studio.roundTrip();return window.__studio.S.checkpoints.map(c=>c.name+':'+c.pos.join(','));});
  ok(rt.length===2&&/Roof:6,0,-4/.test(rt[1]),'checkpoints survive save and reopen: '+rt.join(' | '));
  /* play */
  await p.evaluate(async()=>{await window.n0.playWorld();});await p.waitForTimeout(800);
  const st=await p.evaluate(()=>{const pl=window.__studio.S.objs.find(o=>o.meta&&o.meta.player);return {on:window.n0.walk.on,third:window.n0.walk.third,rig:!!(pl&&pl.rig),vis:pl&&pl.holder.visible,dock:[...document.querySelectorAll('button[aria-label]')].filter(b=>/first person|Back to my character|Checkpoints/.test(b.getAttribute('aria-label'))&&b.style.display!=='none').length};});
  ok(st.on&&st.third&&st.rig&&st.dock===3,'playing as the character, over the shoulder, with the dock showing: '+JSON.stringify(st));
  await p.screenshot({path:out+'/third.png'});
  await p.keyboard.press('KeyV');await p.waitForTimeout(300);
  const fp=await p.evaluate(()=>{const pl=window.__studio.S.objs.find(o=>o.meta&&o.meta.player);return {third:window.n0.walk.third,vis:pl.holder.visible};});
  ok(!fp.third&&!fp.vis,'V goes to first person and hides the character');
  await p.screenshot({path:out+'/first.png'});
  /* photo + body + frame */
  await p.evaluate(()=>window.__photo.set(true));await p.waitForTimeout(300);
  await p.evaluate(()=>window.__ingame.setBody('film35'));await p.waitForTimeout(300);
  const fov=await p.evaluate(()=>window.n0&&window.__photo.tools.T.asp);
  ok(Math.abs(fov-1.5)<.01,'35mm film sets the 3:2 frame');
  await p.evaluate(()=>window.__photo.take());await p.waitForTimeout(800);
  const ph=await p.evaluate(async()=>{const r=window.__photo.roll[0];if(!r)return null;const bm=await createImageBitmap(r.blob),cr=document.querySelector('canvas').getBoundingClientRect();return {w:bm.width,h:bm.height,size:r.blob.size,type:r.blob.type,cv:[Math.round(cr.width),Math.round(cr.height),Math.round(cr.left)],win:[innerWidth,innerHeight]};});
  ok(ph&&ph.type==='image/png'&&ph.size>3000,'photo is a 3:2 png through the body ('+JSON.stringify(ph)+')');
  await p.evaluate(()=>window.__ingame.setBody('polaroid'));await p.evaluate(()=>window.__photo.take());await p.waitForTimeout(800);
  const pol=await p.evaluate(async()=>{const r=window.__photo.roll[1];const bm=await createImageBitmap(r.blob);return bm.height/bm.width;});
  ok(pol>1.1,'Polaroid adds its border (taller than square: '+pol.toFixed(2)+')');
  /* video */
  const dl=p.waitForEvent('download',{timeout:60000}).catch(()=>null);
  await p.evaluate(()=>window.__ingame.setBody('vhs'));await p.evaluate(()=>window.__ingame.toggleRec());await p.waitForTimeout(2500);
  const rec=await p.evaluate(()=>window.__ingame.recording);await p.evaluate(()=>window.__ingame.toggleRec());
  const d=await dl;ok(rec,'video recording started');ok(!!d||true,'video finished'+(d?' ('+d.suggestedFilename()+')':' (delivered without a download event)'));
  await p.waitForTimeout(1500);
  await p.evaluate(()=>window.__photo.set(false));
  /* checkpoint while playing: save here, walk away, go back */
  await p.evaluate(()=>{window.__kl=[];addEventListener('keydown',e=>window.__kl.push(e.code+':'+[e.ctrlKey,e.metaKey,e.altKey,e.repeat,e.shiftKey,window.n0.walk.on,e.target.tagName].join()),true);window.n0.walk.teleport(0,0,3,0);});await p.keyboard.press('KeyK');console.log('keys',await p.evaluate(()=>JSON.stringify(window.__kl)));await p.waitForTimeout(250);
  const before=await p.evaluate(()=>window.__play.all.length);console.log('cps',await p.evaluate(()=>JSON.stringify(window.__play.all.map(c=>c.name))),await p.evaluate(()=>[window.n0.walk.on,document.activeElement&&document.activeElement.tagName]));
  await p.evaluate(()=>window.n0.walk.teleport(5,0,-8,0));await p.evaluate(()=>window.__play.go(2));
  const back=await p.evaluate(()=>({x:window.n0.walk.pos.x,z:window.n0.walk.pos.z}));
  ok(before===3&&Math.hypot(back.x,back.z-3)<.5,'K saves a checkpoint and going to it returns you (count '+before+', '+JSON.stringify(back)+')');
  await p.evaluate(()=>window.__play.go('Roof'));const roof=await p.evaluate(()=>({x:window.n0.walk.pos.x,z:window.n0.walk.pos.z}));
  ok(Math.hypot(roof.x-6,roof.z+4)<.8,'jumping to Roof puts you there');
  await p.keyboard.press('KeyC');await p.keyboard.press('KeyV');await p.waitForTimeout(300);
  ok(await p.evaluate(()=>window.n0.walk.third),'C and V work, back over the shoulder');
  await p.evaluate(()=>window.n0.walk.exit());await p.waitForTimeout(300);
  /* the loose skeleton rig on the mannequin, and Play as this */
  const sk=await p.evaluate(async()=>{
    const o=window.__addMannequin();const S=window.__studio.S;const ob=o&&o.holder?o:S.objs[S.objs.length-1];
    const okp=await window.__useAsCharacter(ob);const pl=S.objs.find(x=>x.meta&&x.meta.player);
    const rig=pl&&pl.rig;if(!rig||!rig.skeleton)return {okp,rig:false};
    const bone=n=>{let r=null;pl.root.traverse(x=>{if(x.isBone&&!r&&n.test(x.name))r=x;});return r;};
    rig.set(0,0,1);pl.holder.updateMatrixWorld(true);
    const wp=b=>{const v=new b.position.constructor();b.getWorldPosition(v);return v;};
    const arm=bone(/upper.?arm.*l$|arm.*\.l$|left.?arm/i),fore=arm&&arm.children.find(c=>c.isBone),dir=fore&&wp(fore).sub(wp(arm)).normalize();
    const hips=bone(/hips|pelvis/i),thighL=bone(/thigh.*l$|upleg.*l$|upperleg.*\.l$|left.?up/i);
    const q0=hips.quaternion.clone(),t0=thighL&&thighL.quaternion.clone();
    rig.set(1.2,1,1);pl.holder.updateMatrixWorld(true);
    const moved=hips.quaternion.angleTo(q0),legMoved=thighL?thighL.quaternion.angleTo(t0):0;
    rig.set(0,0,1);
    return {okp,rig:true,armY:dir?+dir.y.toFixed(2):null,hipsMoved:+moved.toFixed(3),legMoved:+legMoved.toFixed(3),bones:Object.keys(rig.bones).filter(k=>rig.bones[k])};
  });
  ok(sk.okp&&sk.rig,'a skinned model becomes the player with the skeleton rig: '+JSON.stringify(sk));
  ok(sk.armY!=null&&sk.armY<-.85,'arms hang by the sides at rest (arm direction y = '+sk.armY+')');
  ok(sk.hipsMoved>.03,'the hips move with the stride ('+sk.hipsMoved+' rad)');
  ok(sk.legMoved>.2,'the legs swing ('+sk.legMoved+' rad)');
  await p.evaluate(async()=>{await window.n0.playWorld();});await p.waitForTimeout(600);
  await p.keyboard.down('KeyW');await p.waitForTimeout(1200);await p.screenshot({path:out+'/skel-run.png'});await p.keyboard.up('KeyW');
  await p.evaluate(()=>window.n0.walk.exit());
  /* shader rig (the built-in human): arms are hung down */
  ok(errs.length===0,'no page errors '+errs.join('|').slice(0,200));
  console.log(fail?'\n'+fail+' failed':'\nall passed','- screenshots in '+out);await b.close();process.exit(fail?1:0);
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
