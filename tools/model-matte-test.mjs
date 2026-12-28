import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate } from '../src/model/eval.js';
import { photo, createPhotoRegionRenderer, photoSheet, PHOTO_MODES, PHOTO_VIEW_MODES } from '../src/model/photo.js';
import { macroPlan, renderMacro } from '../src/model/inspect-panel.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { planPhotoTiles, writeTiledPhoto } from './model-tile-png.mjs';
const run=s=>{const r=evaluate(s,{lint:false});assert.ok(r.ok,JSON.stringify(r.errors));return r;};
const base=run(`assembly frame()
  rear = box(1,1,.1) | mat("rear","#ff0000")
  front = box(.5,.5,.1) | move(.12,.12,.3) | mat("front","#00ff00")
end
organizer = frame()
other = box(.2,.3,.12) | move(-.43,0,.5) | mat("other","#0000ff")
organizerx = box(.12,.15,.1) | move(.66,0,.4)`);
const opt={width:137,height:123,view:'front',az:0,el:0,orthographic:true,span:1.4,target:[0,0,0],aa:2};
const img=(r,opts)=>photo(r,{...opt,mode:'matte',...opts});
const value=(p,x,y)=>p.rgb[(y*p.width+x)*3];
test('selectors retain full frame/occluders; nearest sample is not selected-only silhouette',()=>{
 const rear=img(base,{matte:['organizer.rear']}),front=img(base,{matte:['organizer.front']}), all=img(base,{matte:['organizer']});
 assert.deepEqual(rear.camera,front.camera);assert.deepEqual(rear.renderedParts,base.parts.map(p=>p.name));assert.deepEqual(all.matteParts,['organizer.rear','organizer.front']);assert.equal(all.mattePolicy,'nearest-geometric-surface');
 assert.equal(value(rear,68,61),0);assert.equal(value(front,68,61),255);assert.equal(value(all,68,61),255);
 assert.equal(value(rear,31,85),255);assert.equal(value(front,31,85),0);
 assert.equal(value(all,125,61),0); // similarly named organizerx excluded
 const only=img(base,{matte:['organizer.rear'],only:['organizer.rear']});assert.equal(value(only,68,61),255);
});
test('fractional coverage equals independent higher-resolution single-sample raster',()=>{
 const opts={...opt,matte:['organizer.rear'],aa:3,az:26,el:18,orthographic:false};
 const a=img(base,opts), high=img(base,{...opts,width:opts.width*3,height:opts.height*3,aa:1});
 let partial=0;
 for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){
  let n=0;for(let j=0;j<3;j++)for(let i=0;i<3;i++)n+=value(high,x*3+i,y*3+j)===255;
  const got=value(a,x,y);assert.equal(got,Math.round(255*n/9));if(got>0&&got<255)partial++;
  const k=(y*a.width+x)*3;assert.equal(a.rgb[k],a.rgb[k+1]);assert.equal(a.rgb[k],a.rgb[k+2]);
 }
 assert.ok(partial>50);
});
test('regional matte pixel parity without AO halo, perspective and section cut',()=>{
 const opts={...opt,mode:'matte',matte:['organizer.rear','other'],section:['x',.22,'+'],az:31,el:14,orthographic:false};
 const full=photo(base,opts), render=createPhotoRegionRenderer(base,opts);
 for (const region of [{x:0,y:0,width:71,height:83},{x:71,y:83,width:66,height:40},{x:19,y:35,width:38,height:37}]) {
  const p=render(region);assert.deepEqual(p.camera,full.camera);
  for(let y=0;y<p.height;y++)assert.deepEqual(p.rgb.subarray(y*p.width*3,(y+1)*p.width*3),full.rgb.subarray(((y+region.y)*full.width+region.x)*3,((y+region.y)*full.width+region.x+p.width)*3));
 }
 assert.equal(planPhotoTiles({width:1024,height:768,mode:'matte',aa:2}).halo,0);
});
test('glass is explicitly nearest geometric surface, not transmittance',()=>{
 const r=run('rear = box(1,1,.1)\ncover = box(.7,.7,.05) | move(0,0,.3) | mat("glass","#99ccdd",glass=.8,opacity=.2)');
 assert.equal(value(img(r,{matte:['rear']}),68,61),0);assert.equal(value(img(r,{matte:['cover']}),68,61),255);
});
test('reject incompatible data plate options and unknown selectors, preserve old channel enumeration',()=>{
 assert.equal(PHOTO_MODES.length,10);assert.ok(PHOTO_VIEW_MODES.includes('matte'));
 for (const opts of [{matte:[]},{matte:['ghost']},{matte:['other'],hide:['other']},{matte:['other'],labels:true},{matte:['other'],transparent:true},{matte:['other'],caption:'label'}])assert.throws(()=>img(base,opts));
 assert.throws(()=>photo(base,{...opt,matte:['other']}));
 assert.throws(()=>photoSheet(base,[{view:'front'},{view:'back'}],{...opt,mode:'matte',matte:['other']}));
});
test('one-view sheet and browser macro are genuine coverage data; no scene mutation',()=>{
 const p=photoSheet(base,[{view:'front'}],{...opt,mode:'matte',matte:['other']});assert.deepEqual(p.matteParts,['other']);assert.equal(p.width,opt.width);assert.equal(p.height,opt.height);
 const before=base.parts.map(p=>p.name);const index=base.parts.findIndex(p=>p.name==='organizer.rear'),plan=macroPlan(base,index,{mode:'matte',context:true,size:96});
 assert.equal(plan.options.aa,2);assert.equal(plan.options.transparent,false);assert.equal(plan.scope,base);const picture=renderMacro(base,index,{mode:'matte',context:true,size:96}).picture;
 assert.deepEqual(picture.matteParts,['organizer.rear']);assert.deepEqual(base.parts.map(p=>p.name),before);
});

test('streaming PNG is RGB data and every decoded pixel matches full frame; matte metadata retained',async()=>{
 const opts={...opt,width:269,height:181,mode:'matte',matte:['organizer'],aa:2,tileSize:128,az:24,el:12};
 const expected=photo(base,opts),d=fs.mkdtempSync(path.join(os.tmpdir(),'n0-matte-')),f=path.join(d,'fixture.png');
 try {
  const meta=await writeTiledPhoto(base,f,opts), b=fs.readFileSync(f), idat=[];
  assert.deepEqual(meta.matteParts,expected.matteParts);assert.equal(meta.mattePolicy,expected.mattePolicy);assert.equal(meta.tiled.completedTiles,6);
  assert.equal(b.readUInt32BE(16),opts.width);assert.equal(b.readUInt32BE(20),opts.height);assert.equal(b[25],2);
  for(let p=8;p<b.length;){ const n=b.readUInt32BE(p);if(b.toString('ascii',p+4,p+8)==='IDAT')idat.push(b.subarray(p+8,p+8+n));p+=n+12; }
  const raw=zlib.inflateSync(Buffer.concat(idat)), stride=opts.width*3+1;assert.equal(raw.length,stride*opts.height);
  for(let y=0;y<opts.height;y++){assert.equal(raw[y*stride],0);assert.deepEqual(raw.subarray(y*stride+1,(y+1)*stride),Buffer.from(expected.rgb.subarray(y*opts.width*3,(y+1)*opts.width*3)));}
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});

test('official n0 command produces aligned named matte and rejects invalid selector without overwriting',async()=>{
 const {spawnFixtureCli}=await import('./cli-test-fixture.mjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'n0-matte-cli-'));
 const source='rear = box(.8,.5,.05) | mat("blue","#326456")\nfront = box(.3,.2,.04) | move(.12,.12,.08) | mat("red","#bf553c")';
 fs.writeFileSync(path.join(dir,'tray.pipe'),source);
 const view=(...args)=>spawnFixtureCli('n0.mjs',['model','view','tray.pipe','--view','hero','--size','320x240','--aa','2',...args,'--json'],{cwd:dir,encoding:'utf8'});
 const ok=(...args)=>{const r=view(...args);assert.equal(r.status,0,r.stdout+' '+r.stderr);return JSON.parse(r.stdout);};
 try{
  const beauty=ok('--out','beauty.png'), matte=ok('--mode','matte','--matte','rear,front','--out','mask.png');
  assert.deepEqual(matte.cameraFrames,beauty.cameraFrames);assert.deepEqual(matte.matteParts,['rear','front']);assert.equal(matte.mattePolicy,'nearest-geometric-surface');
  const orig=fs.readFileSync(path.join(dir,'mask.png'));
  const bad=view('--mode','matte','--matte','missing-part','--out','mask.png');
  assert.equal(bad.status,1);assert.deepEqual(fs.readFileSync(path.join(dir,'mask.png')),orig);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
