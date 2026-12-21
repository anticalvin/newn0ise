// Browser actions: mobile Effects preview and export, Lab layout/source, and camera sample/Roll.
// Run after the normal bundle build. No real camera, native sharing, or external account.
import assert from 'node:assert/strict';
import {launch} from './cdp.mjs';

const b=await launch({width:390,height:844,mobile:true});
const until=async(label,expr)=>{
  for(let i=0;i<75;i++){const result=await b.eval(expr);if(result && !String(result).startsWith('threw:'))return result;await b.sleep(80);}
  throw Error('Timed out: '+label);
};
const point=sel=>b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const hit=document.elementFromPoint(x,y);return {x,y,w:r.width,h:r.height,hit:!!(hit&&e.contains(hit))};})()`);
const center=async sel=>{const p=await point(sel);assert.ok(p?.hit,`${sel} must be reachable at the current viewport: ${JSON.stringify(p)}`);return p;};
const touch=(type,pts=[])=>b.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(p=>({x:p.x,y:p.y,id:1}))});
const press=async(sel,mobile)=>{const p=await center(sel);if(mobile){await touch('touchStart',[p]);await touch('touchEnd');}else await b.click(p.x,p.y);await b.sleep(130);};
const key=async(k,code,v)=>{
  const event={key:k,code,windowsVirtualKeyCode:v,nativeVirtualKeyCode:v};
  await b.send('Input.dispatchKeyEvent',{...event,type:'rawKeyDown'});
  if(k==='Enter'||k===' '){const text=k==='Enter'?'\r':' ';await b.send('Input.dispatchKeyEvent',{...event,type:'char',text,unmodifiedText:text});}
  await b.send('Input.dispatchKeyEvent',{...event,type:'keyUp'});
};
const view=async(width,height,mobile)=>{
  await b.send('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1,screenOrientation:{angle:width>height?90:0,type:width>height?'landscapePrimary':'portraitPrimary'}});
  await b.send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
};
const doc=()=>b.eval("n0vector.run({cmd:'getVectorDocument'})");
const photos=()=>b.eval("Number(localStorage.getItem('n0ise.shots')||0)");
try{
  await b.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await b.send('Network.enable');
  await b.send('Network.setBlockedURLs',{urls:['*cdnjs.cloudflare.com*','*fonts.googleapis.com*','*fonts.gstatic.com*']});
  for(const [w,h,mobile] of [[390,844,true],[844,390,true],[1366,900,false]]){
    await view(w,h,mobile);
    assert.ok(await b.open('/effects.html',"!!(window.__n0?.V.frameNo>1&&document.querySelector('#fxiZoom'))"));
    await press('#srcchip',mobile);
    assert.equal(await b.eval("document.querySelector('#srcchip').getAttribute('aria-expanded')"),'true');
    await center('#srcmenu [data-a=open]');
    await key('Escape','Escape',27);
    assert.equal(await b.eval("document.activeElement.id"),'srcchip');
    await press('#srcchip',mobile);
    await b.eval("document.querySelector('#srcmenu').scrollTop=document.querySelector('#srcmenu').scrollHeight");
    await press('#srcmenu [data-a=test]',mobile);
    assert.equal(await b.eval("window.__n0.SRC.name"),'Test');

    const exportButton=mobile?'#fx-export-quick':'#save';
    await press(exportButton,mobile);
    await until('export image controls',"!!document.querySelector('#xp')");
    await b.sleep(330);
    await center('#xp');
    assert.equal(await b.eval("document.querySelector('#xp').textContent"),'Export PNG');
    await press('.x-modes [data-kind=video]',mobile);
    await center('#xv');
    assert.match(await b.eval("document.querySelector('#xpvs').textContent"),/fps/);
    assert.equal(await b.eval("document.querySelector('[data-k=fmt]').parentElement.hidden"),true);
    await press('.x-modes [data-kind=gif]',mobile);
    await center('#xg');
    assert.match(await b.eval("document.querySelector('#xpvd').textContent"),/GIF/);
    await press('.x-modes [data-kind=image]',mobile);
    if(w===390){
      // A single encoder failure must explain what happened and keep the options available for retry.
      await b.eval("const cv=document.querySelector('#gl'),toBlob=cv.toBlob.bind(cv);cv.toBlob=(cb,...a)=>{cv.toBlob=toBlob;cb(null);};");
      await press('#xp',mobile);
      await until('inline image export error',"/smaller image/.test(document.querySelector('#xm').textContent)");
      await center('#xp');
      await press('#xp',mobile);
      await until('retry PNG preview',"!!document.querySelector('.sheet .xrow a[download]')");
      await press('#cls',mobile);
    }else await press('#xc2',mobile);
    await until('editor restored',"!document.querySelector('.sheet')&&!document.querySelector('.fxpage').inert");
    if(mobile){
      await press('#fxiZoom',true);
      const values=()=>b.eval("JSON.stringify({p:__n0.P,l:__n0.STACK.layers.map(l=>[l.params,l.pos,l.size])})");
      const before=await values(),p=await center('#gl');
      await touch('touchStart',[p]);await touch('touchMove',[{x:p.x+36,y:p.y+25}]);await touch('touchEnd');
      assert.notEqual(await b.eval("document.querySelector('#gl').style.translate"),'0px 0px','touch pan moves only the view');
      assert.equal(await values(),before,'touch pan must not change effect parameters or layer placement');
      assert.equal(await b.eval("document.querySelector('#stage').classList.contains('fxi-panning')"),false);
      await press('#fxiZoom',true);
      assert.equal(await b.eval("document.querySelector('#gl').style.scale"),'');
    }

    assert.ok(await b.open('/lab.html',"!!window.n0vector"));
    await center('#stage');
    await press('#modeVector',mobile);
    await until('vector artwork is shown',"document.querySelector('#vector-info').textContent.includes('paths')");
    const before=await doc();
    await press('[data-vector-drawer=params]',mobile);
    assert.ok((await point('#vector-preview')).h>=125);
    if(mobile){
      await press('#labPlay [data-lm=code]',true);
      await center('.cm-editor');
      await press('#labPlay [data-lm=play]',true);
      await press('[data-vector-drawer=export]',true);
      await b.eval("document.querySelector('#vector-svg').scrollIntoView({block:'nearest'})");
      await center('#vector-svg');
    }else{
      await press('#src-toggle',false);
      await center('.cm-editor');
    }
    assert.deepEqual(await doc(),before,'layout and source view must not modify the generator');

    assert.ok(await b.open('/effects.html?cam=1&fakecam=deny',"!!document.querySelector('#camgate button')"));
    await press('#camgate .cgbtns button:nth-child(2)',mobile);
    await until('sample camera looks',"/Sample picture/.test(document.querySelector('#camsrc')?.textContent||'')");
    assert.equal(await b.eval("document.querySelector('.camswap').textContent"),'Looks');
    await press('.camswap',mobile);
    if(await b.eval("document.querySelector('#camui').classList.contains('dclosed')"))await press('.camdt button',mobile);
    await center('#camx');await center('#shutter');await center('#camroll');
    if(w>h&&h<521){
      const p=await point('.cambot');
      assert.ok(p.y-p.h/2>=63,'landscape tool panel stays below the top controls');
    }
    const shots=await photos();
    await b.eval("document.querySelector('#shutter').focus()");
    await key('Enter','Enter',13);
    await until('keyboard shutter saves exactly once',`Number(localStorage.getItem('n0ise.shots')||0)===${shots+1}`);
    if(mobile){
      await press('#shutter',true);
      await until('touch shutter saves exactly once',`Number(localStorage.getItem('n0ise.shots')||0)===${shots+2}`);
    }
    const captured=await photos();
    await b.eval("document.querySelector('#camroll').focus()");
    await key(' ','Space',32);
    await until('Space activates Roll',"!!document.querySelector('.rollbox .rollitem')");
    assert.equal(await photos(),captured,'Space on Roll must not trigger the shutter');
    await press('#rollx',mobile);
    console.log(`${w}×${h}: Effects source, fit/pan and all format controls, Lab workspace view, Camera Looks and Roll`);
  }
}finally{await b.close();}
