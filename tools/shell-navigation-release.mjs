// Test controls via the real pages, not a synthetic DOM. Usage: CHROME=/path/to/chrome node tools/shell-navigation-release.mjs
import assert from 'node:assert/strict'
import {launch} from './cdp.mjs'

const b = await launch({width:390,height:844,mobile:true,args:['--disable-webgl']})
const failed=[]
const note=(name,ok,actual)=>{console.log(JSON.stringify({name,pass:!!ok,actual})); if(!ok)failed.push(name)}
const wait=async(expr,name=expr)=>{for(let t=0;t<100;t++){if(await b.eval(expr)===true)return;await b.sleep(50)}throw Error(name)}
const metrics=async(w,h,mobile)=>{
 await b.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile})
 await b.send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5})
 await b.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await b.sleep(140)
}
const click=async(selector,mobile=true)=>{
 const point=await b.eval(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;e.scrollIntoView({block:'nearest',inline:'nearest'});const r=e.getBoundingClientRect();return r.width&&r.height?[r.x+r.width/2,r.y+r.height/2]:null})()`)
 if(!point)return false
 const [x,y]=point
 if(mobile) {
  await b.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  await b.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 } else await b.click(x,y)
 return true
}

try {
 await metrics(390,844,true)
 await b.open('/index.html?mobile=1',"location.pathname==='/hub.html' && !!document.querySelector('[data-tool=board]')")
 const hub=await b.eval(`(()=>{const links=[...document.querySelectorAll('.door,#tools a')].filter(a=>a.offsetWidth);
 const r=document.querySelector('header .mark').getBoundingClientRect();
 return {paths:links.map(a=>new URL(a.href).pathname), brand:[r.width,r.height], topScroll:document.documentElement.scrollWidth, width:innerWidth}})()`)
 note('Home routes phones to all nine Hub tools without horizontal overflow', hub.paths.length===9 && hub.topScroll===hub.width,hub)
 note('Hub brand navigation is a 44px tap target',hub.brand.every(p=>p>=44),hub.brand)
 await click('button[data-view=grid]')
 await wait("document.body.classList.contains('desktop')")
 note('Phone Hub Grid retains nine tools',await b.eval("[...document.querySelectorAll('#tools a')].filter(e=>e.offsetWidth).length===9"))
 await metrics(844,390,true)
 await click('button[data-view=app]')
 await wait("!document.body.classList.contains('desktop')")
 const landscape=await b.eval(`(()=>{const a=[...document.querySelectorAll('#library :is(.door,#tools a)')].filter(a=>a.offsetWidth);return [innerWidth,a.length,Math.max(...a.map(e=>e.getBoundingClientRect().right)),Math.min(...a.map(e=>e.getBoundingClientRect().height))]})()`)
 note('Hub landscape List preserves all nine tools at touch size',landscape[1]===9&&landscape[2]<=landscape[0]&&landscape[3]>=44,landscape)

 await metrics(390,844,true)
 await b.open('/nodes.html?mobile=1','!!window.__nodes')
 await b.eval("(async()=>{const {record}=await import('/src/hub.js');await record({tool:'lab',name:'Signal study',layers:[{name:'Ink',kind:'Shape'}]});})()")
 await b.send('Page.reload',{ignoreCache:true})
 await wait("!!document.querySelector('#list .lr')")
 await click('#list .lr')
 await wait("!document.querySelector('#panel').hidden")
 const nodeClose=await b.eval(`(()=>{const e=document.querySelector('#panel .node-close');const r=e?.getBoundingClientRect();return r?[r.width,r.height]:null})()`)
 note('Nodes panel offers a 44px Close for touch',!!nodeClose&&nodeClose.every(px=>px>=44),nodeClose)
 await b.eval("[...document.querySelectorAll('#panel .row button')].find(b=>b.textContent==='Send to Effects')?.click()")
 const stayed=await b.eval("(async()=>{for(let i=0;i<25;i++){if(/No preview to send/.test(document.querySelector('#panel [role=status]')?.textContent||''))return location.pathname==='/nodes.html';await new Promise(r=>setTimeout(r,40))}return false})()")
 note('Nodes says there is no preview and keeps the project open',stayed===true)
 if(await b.eval("location.pathname!=='/nodes.html'")) {await b.open('/nodes.html?mobile=1','!!window.__nodes');await click('#list .lr');await wait("!document.querySelector('#panel').hidden")}
 await b.eval("document.querySelector('#panel .row button').focus()")
 await b.tap('Escape')
 note('Nodes Escape closes from the inspector and returns to its row',await b.eval("document.querySelector('#panel').hidden && document.activeElement.matches('#list .lr')"))
 await metrics(844,390,true)
 note('Nodes List/Graph control stays available when the phone rotates',await b.eval('document.querySelector("#viewtog").offsetWidth>=44'))
 if(await b.eval('document.querySelector("#viewtog").offsetWidth>0')){
   await click('#viewtog')
   note('Nodes keeps its graph reachable after rotating',await b.eval("document.body.dataset.mode==='graph' && !!document.querySelector('#svg [data-id]')"))
 }

 await metrics(390,844,true)
 await b.open('/desktop.html?mobile=1&boot=0','!!document.querySelector("#phoneHome")&&!!window.N0Desktop')
 await b.tap('Tab')
 note('Orchard phone launcher Tab never enters the covered windowed desktop',await b.eval("!!document.activeElement.closest('#phoneHome')"),await b.eval("document.activeElement.id"))
 await click('#phWin')
 await wait("!document.querySelector('#phoneHome')")
 note('Opening windowed Orchard transfers focus to a visible shell control',await b.eval("!!document.activeElement.closest('#menubar')"),await b.eval("document.activeElement.id"))
 const dock=await b.eval(`(()=>{const d=document.querySelector('#dock'),s=d.querySelector('button').getBoundingClientRect();return [s.width,s.height,d.scrollWidth,d.clientWidth,innerWidth]})()`)
 note('Orchard phone dock remains scrollable with at least 44px targets',dock[0]>=44&&dock[1]>=44&&dock[2]>=dock[3]&&dock[3]<dock[4],dock)
 await metrics(844,390,true)
 note('Orchard landscape keeps Apps exit visible and touch-sized',await b.eval("(()=>{const r=document.querySelector('#menubar a[href*=hub]').getBoundingClientRect();return r.width>=44&&r.height>=44&&r.right<=innerWidth})()"))

 await metrics(1280,800,false)
 await b.open('/desktop.html?desktop=1&boot=0','!!window.N0Desktop&&!document.querySelector("#boot")')
 await b.eval("document.querySelector('#brand').focus()")
 await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:'k',code:'KeyK',modifiers:2})
 await wait("!!document.querySelector('.dialog.launcher') && document.activeElement.type==='search'")
 await b.tap('Escape')
 note('Orchard desktop search focuses input, then returns focus on Escape',await b.eval("!document.querySelector('.dialog') && document.activeElement.id==='brand'"))

 await b.open('/index.html?desktop=1','!!document.querySelector("#sApps")?.onclick')
 note('Core Beta stays beside the clock on the desktop entrance',await b.eval("document.querySelector('.en-corelink + #sTime') !== null && document.querySelector('.en-corelink')?.getAttribute('href') === 'core.html'"))
 await click('#sApps', false)
 await wait("location.pathname==='/hub.html' && !!document.querySelector('[data-tool=board]')")
 await b.tap('ArrowDown')
 note('Desktop entrance leads to Hub keyboard navigation',await b.eval("document.activeElement.matches('.door,#tools a,#recent a')"))
 // Arrow navigation may still be moving focus/scroll on the landing page.
 // Wait for actual hit-testing after paint rather than clicking a geometrically
 // visible button before it receives input. Keep the same pointer and grid assertion.
 await b.eval('(async()=>{await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);return true})()')
 await wait("(()=>{const e=document.querySelector('[data-view=grid]');const r=e?.getBoundingClientRect();return !!r&&r.width>0&&r.height>0&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()",'Desktop Grid ready for pointer')
 await click('[data-view=grid]',false)
 await wait("document.body.classList.contains('desktop')")
 const hubIds=await b.eval("[...document.querySelectorAll('#tools [data-tool]')].filter(a=>a.offsetWidth).map(a=>a.dataset.tool).sort()")
 const expected=['3d','board','camera','character','effects','lab','library','nodes','room','studio']
 note('Desktop All Tools keeps all nine creative destinations and the Room link, not beta game tiles',
   JSON.stringify(hubIds)===JSON.stringify(expected) && await b.eval("document.querySelector('#tools [data-tool=room]')?.getAttribute('href')==='index.html?room&skip'"),hubIds)
 const betaRoutes=await b.eval("(async()=>{const {PAGES}=await import('/ui/kit.js');return Promise.all(['core','after','physics'].map(async id=>{const p=PAGES.find(p=>p.id===id);return p ? [p.href,(await fetch(p.href,{method:'HEAD'})).status] : null}))})()")
 note('Filter is local: desktop switcher still knows all three directly accessible beta routes',
   JSON.stringify(betaRoutes)===JSON.stringify([['core.html',200],['after-hours.html',200],['physics.html',200]]),betaRoutes)
 await b.open('/index.html?room&desktop=1','!!document.querySelector("#load a[href*=hub]")')
 note('Room stays recoverable without WebGL',await b.eval("document.querySelector('#sEnter').textContent==='Reload room'"))
 await click('#load a[href*=hub]',false)
 await wait("location.pathname==='/hub.html'")

 if(!process.argv.includes('--observe'))assert.deepEqual(failed,[])
 else console.log('Baseline repros: '+failed.join('; '))
} finally {await b.close()}
