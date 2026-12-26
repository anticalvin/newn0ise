import test from 'node:test';import assert from 'node:assert/strict';import {CITIES,validProfile,localWorldURL,read} from '../ui/mzanzi-state.js';import {MZANZI_PRESETS} from '../ui/mzanzi-presets.js';
const p={city:'cape-town',kind:'sienna',mode:'story',name:'Sienna'};
test('local starts retain current save and explicit arrival',()=>{for(const city of Object.keys(CITIES)){for(const mode of ['story','roam']){const u=new URL(localWorldURL({...p,mode,city}),'https://n0ise.art');assert.equal(u.pathname,'/core.html');assert.equal(u.searchParams.get('start'),'world');assert.equal(u.searchParams.get('resume'),'1');assert.equal(+u.searchParams.get('lat'),CITIES[city].lat);assert.equal(+u.searchParams.get('lon'),CITIES[city].lon)}}});
test('continue does not silently move city',()=>{const u=new URL(localWorldURL(p,{resume:true}),'https://n0ise.art');assert.equal(u.searchParams.has('lat'),false);assert.equal(u.searchParams.has('lon'),false)});
test('online cannot enter the local scene',()=>assert.throws(()=>localWorldURL({...p,mode:'online'})));
test('invalid or prototype cities rejected; names bounded and trimmed',()=>{assert.equal(validProfile({...p,city:'__proto__'}),null);assert.equal(validProfile({...p,name:'a'.repeat(41)}),null);assert.equal(validProfile({...p,name:'  A  '}).name,'A')});
test('same canonical builder presets',()=>{assert.equal(MZANZI_PRESETS.Sienna.base,'female');assert.equal(MZANZI_PRESETS.Jules.base,'male')});
test('damaged storage safe',()=>assert.equal(read({getItem:()=>'{bad'},'x'),null));
