import test from 'node:test';import assert from 'node:assert/strict';
import {photoCurve,photoRGB,photoExposure,photoEye,PHOTO_SURFACE} from '../src/core/photographic.js';
import {createPost} from '../src/core/post.js';import {renderPolicy,blankLook,streamedLook,neuralLook,naturalPhotoStyle,legacyBlankLook} from '../src/core/render-profile.js';
test('calibrated scene-linear gray, continuous monotonic shoulder and separated high stops',()=>{
 assert.equal(photoCurve(.18),.18);assert.deepEqual(photoRGB([.18,.18,.18]),[.18,.18,.18]);assert.equal(photoCurve(.5),.5);
 assert.ok(Math.abs((photoCurve(.50001)-photoCurve(.5))/.00001-1)<.0001);
 for(let i=-10;i<6;i++){const x=2**i;assert.ok(photoCurve(x*2)>photoCurve(x));}
 assert.ok(photoCurve(4)<.95);assert.ok(photoCurve(8)<.98);assert.ok(photoCurve(16)<.99);assert.ok(photoCurve(32)<1);
 const c=photoRGB([4,1,.25]);assert.ok(c[0]>c[1]&&c[1]>c[2]&&c.every(Number.isFinite));assert.ok(photoRGB([64,64,64]).every(x=>x<1));
 assert.equal(photoExposure(NaN),1);assert.equal(photoExposure(0),.025);assert.equal(photoExposure(1e9),16);
 assert.deepEqual(photoRGB([NaN,Infinity,-1]),[0,0,0]);assert.ok(photoRGB([.2,.2,.2],2).every(v=>Math.abs(v-.4)<1e-12));
});
test('environment exposure is stable during turns; room and cloud transition retain authored range',()=>{
 for(const day of [0,.4,1])for(const cloud of [0,.3,.9])for(const over of [0,.7,1]){
  const q={day,cloud,over,up:.65},a=photoEye({...q,toward:-1}),b=photoEye({...q,toward:1});assert.equal(a,b);assert.ok(a>=.74&&a<=1.12);
 }
 assert.equal(photoEye({room:true}),1.1);assert.ok(photoEye({day:1,cloud:0,over:1})>photoEye({day:1,cloud:0,over:0}));assert.equal(PHOTO_SURFACE.value,0);
});
test('only photographic-capable routes use new transform, no persistence and legacy styles identical',()=>{
 const legacy=renderPolicy({mode:'legacy'}),cin=renderPolicy({mode:'cinematic'});assert.deepEqual(blankLook(legacy,{}),legacyBlankLook());assert.equal(blankLook(cin,{}).photographic,true);assert.equal(streamedLook({},cin).photographic,true);assert.deepEqual(streamedLook({},legacy),{});
 for(const s of ['console','console2','deep','print','etching','under','source']){assert.equal(naturalPhotoStyle(s),false);assert.equal(neuralLook({},s,cin).photographic,false);}
 for(const s of ['film','photo','painted','gouache'])assert.equal(neuralLook({},s,cin).photographic,true);
 const renderer={toneMapping:4,toneMappingExposure:.65},post=createPost({renderer,scene:{},camera:{}});post.render=()=>{assert.equal(post.photographic,true);throw Error('fixture');};assert.throws(()=>post.renderWith({photographic:true}),/fixture/);assert.equal(post.photographic,false);assert.equal(renderer.toneMapping,4);assert.equal(renderer.toneMappingExposure,.65);
});
