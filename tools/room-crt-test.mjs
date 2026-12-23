import assert from 'node:assert/strict';
import {createScreen} from '../src/room/crt.js';
const listeners={},messages=[],queue=[],rAF=[];
const nodes=new Map(),node=id=>{
 const n={id,style:{},classes:new Set(),attrs:{},
  getBoundingClientRect:()=>({bottom:54}),
  setAttribute(k,v){this.attrs[k]=v},
  contentWindow:{postMessage:(m,origin)=>messages.push([m,origin])},
  focus(){this.focused=true}
 };
 n.classList={add:(...a)=>a.forEach(v=>n.classes.add(v)),remove:(...a)=>a.forEach(v=>n.classes.delete(v)),toggle:(v,on)=>on?n.classes.add(v):n.classes.delete(v)};
 return n;
};
const $=id=>{if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)};
const saved=new Map();
Object.assign(globalThis,{innerWidth:1200,innerHeight:800,location:{origin:'https://n0ise.art'},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},
 addEventListener:(k,fn)=>listeners[k]=fn,requestAnimationFrame:fn=>rAF.push(fn),setTimeout:(fn,ms)=>queue.push([fn,ms]),matchMedia:()=>({matches:false})});
let exited=0;const walls=[];saved.set('n0ise.desktop','{"v":1,"wall":2}');
const screen=createScreen({$,getRect:()=>({x:300,y:180,w:600,h:450}),onExit:()=>exited++,onWallpaper:i=>walls.push(i)});
assert.deepEqual(walls,[2]);
screen.preload();assert.equal($('site').src,'desktop.html?room=1');screen.show();
assert.equal($('tube').style.cssText,'left:300px;top:180px;width:600px;height:450px');
assert.ok($('tube').classes.has('on'));rAF.shift()();
assert.ok($('crt').classes.has('vis'));
listeners.message({origin:'https://example.com',source:$('site').contentWindow,data:{type:'n0.desktop.exit'}});assert.equal(exited,0);
listeners.message({origin:location.origin,source:$('site').contentWindow,data:{type:'n0.desktop.ready'}});assert.ok(screen.ready);
const msg=(origin,source,wall)=>listeners.message({origin,source,data:{type:'n0.desktop.wallpaper',wall}});
msg('https://example.com',$('site').contentWindow,3);msg(location.origin,{},3);msg(location.origin,$('site').contentWindow,99);assert.deepEqual(walls,[2]);
msg(location.origin,$('site').contentWindow,3);assert.deepEqual(walls,[2,3]);
msg(location.origin,$('site').contentWindow,3);assert.deepEqual(walls,[2,3]);
saved.set('n0ise.desktop','{"v":1,"wall":4}');listeners.storage({key:'n0ise.desktop'});assert.deepEqual(walls,[2,3,4]);
$('btnFull').onclick();assert.ok(screen.covered);assert.ok($('crt').classes.has('full'));
assert.equal($('vp').style.cssText,'width:1200px;height:740px;transform:none');
$('btnFull').onclick();assert.ok(!screen.covered);
screen.setCRT(false);assert.equal(saved.get('n0ise-room-crt'),'0');assert.equal($('vp').style.cssText,'width:1200px;height:740px;transform:none');
let hidden=0;screen.hide(()=>hidden++);
assert.ok(! $('tube').classes.has('off'));for(const [fn] of queue.splice(0))fn();
assert.equal($('crt').style.display,'none');assert.equal(hidden,1);
msg(location.origin,$('site').contentWindow,5);assert.deepEqual(walls,[2,3,4,5]);
screen.setCRT(true);globalThis.matchMedia=()=>({matches:true});screen.show();assert.ok(!$('tube').classes.has('on'));
screen.hide(()=>hidden++);screen.show();
for(const [fn] of queue.splice(0))fn();for(const fn of rAF.splice(0))fn();
assert.equal($('crt').style.display,'block');assert.equal(hidden,1);assert.ok(screen.open);
console.log('CRT: projected aperture, expanded/flat workspace, origin guard, reduced motion and stale timer cancellation passed');
