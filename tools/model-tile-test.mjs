// Tile renderer proof: compare every decoded pixel against original single-frame
// rendering, including halos, AA, cuts, weathered materials and transmission.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { evaluate } from '../src/model/eval.js';
import { photo, createPhotoRegionRenderer } from '../src/model/photo.js';
import { planPhotoTiles, writeTiledPhoto, MAX_TILE_SAMPLES, MAX_FRAME_SAMPLES } from './model-tile-png.mjs';

const script = 'panel = rbox(1.1,0.62,0.08,0.03) | move(0,0.48,0) | mat("fleet", "#326456", look="car paint", weather="chips", wear=0.4, wear_seed=9, scale=0.32, wear_depth=0.0003)\nbutton = cyl(0.065,0.06,32) | rot(90,0,0) | move(-0.1,0.46,0.063) | mat("brushed steel")\nstand = rbox(0.48,0.08,0.38,0.02) | move(0,0.12,0.1) | mat("rubber")\nglass = rbox(0.45,0.38,0.009,0.004) | move(0.15,0.52,0.12) | mat("glass")';
const r = evaluate(script,{lint:false}); assert.ok(r.ok, JSON.stringify(r.errors));
function decodePNG(file) {
  const b = fs.readFileSync(file); assert.deepEqual([...b.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  const data=[]; let width,height,channels,iend=false;
  for(let p=8;p<b.length;) {const n=b.readUInt32BE(p),kind=b.toString('ascii',p+4,p+8), d=b.subarray(p+8,p+8+n);assert.ok(p+12+n<=b.length);
    if(kind==='IHDR'){width=d.readUInt32BE(0);height=d.readUInt32BE(4);assert.equal(d[8],8);channels=d[9]===6?4:3;}
    if(kind==='IDAT')data.push(d);
    if(kind==='IEND'){assert.equal(n,0);assert.equal(p+12,b.length);iend=true;}
    p+=n+12;
  }
  assert.ok(iend&&width&&height&&data.length);
  const raw=zlib.inflateSync(Buffer.concat(data)),stride=width*channels+1,out=Buffer.alloc(width*height*channels);assert.equal(raw.length,stride*height);
  for(let y=0;y<height;y++){assert.equal(raw[y*stride],0);raw.copy(out,y*width*channels,y*stride+1,(y+1)*stride);}
  return {width,height,channels,out,idats:data.length};
}
async function compare(o, expectedFn = photo) {
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'n0-tile-')), file=path.join(d,'view.png');
  try {
    const expected=expectedFn(r,o), meta=await writeTiledPhoto(r,file,o), p=decodePNG(file), want=o.transparent?expected.rgba:expected.rgb;
    assert.equal(p.width,o.width);assert.equal(p.height,o.height); assert.equal(p.channels,o.transparent?4:3);
    assert.equal(p.out.compare(Buffer.from(want)),0,'every sample, including seam pixels, must match');
    assert.deepEqual(meta.cameraFrames,[expected.camera]);assert.deepEqual(meta.renderedParts,[expected.renderedParts]);assert.equal(meta.tiled.tiles,meta.tiled.completedTiles);
    assert.ok(meta.tiled.columns>1&&meta.tiled.rows>1);assert.ok(meta.tiled.maxRegionSamples<=MAX_TILE_SAMPLES);
    return meta;
  } finally {fs.rmSync(d,{recursive:true,force:true});}
}

test('planner bounds 8K memory and work, rejects unsupported/invalid modes instead of making seams',()=>{
  const p=planPhotoTiles({width:8192,height:8192,aa:1,transparent:true});
  assert.equal(p.frameSamples,8192**2);assert.ok(p.frameSamples<=MAX_FRAME_SAMPLES);assert.ok(p.maxRegionSamples<=MAX_TILE_SAMPLES);assert.ok(p.maxBandBytes<32*1024*1024);assert.equal(p.halo,72);
  const q=planPhotoTiles({width:4096,height:4096,aa:2,mode:'albedo'});assert.equal(q.halo,0);assert.ok(q.maxRegionSamples<=MAX_TILE_SAMPLES);
  assert.throws(()=>planPhotoTiles({width:8192,height:8192,aa:2}),/72 million/);assert.throws(()=>planPhotoTiles({width:8193,height:4096}),/8192/);
  assert.throws(()=>planPhotoTiles({width:4096,height:2160,aa:2,tileSize:1200}),/tile-size/);
  for(const mode of ['wire','depth','nonsense'])assert.throws(()=>planPhotoTiles({mode}),/Tiled photos support/);
  assert.throws(()=>planPhotoTiles({labels:true}),/labels/);
});

test('lit perspective AA2 transparent weather/glass and contact shade match all pixels across tile seams',async()=>{
  const o={width:277,height:259,aa:2,mode:'lit',view:'hero',tileSize:128,transparent:true};const m=await compare(o);
  assert.equal(m.tiled.halo,72);
});

test('orthographic cutaway with lit floor and global hatch matches ordinary output',async()=>{
  await compare({width:257,height:211,aa:1,mode:'lit',view:'hero',orthographic:true,span:1.15,section:['x',0.03,'+'],tileSize:128});
});

test('all normal/albedo/roughness/metallic/UV channel crops and alpha match without AO halos',async()=>{
  for(const mode of ['normal','albedo','roughness','metallic','uv']) {
    const m=await compare({width:271,height:193,aa:1,orthographic:true,view:'front',span:0.9,target:[0.02,0.48,0.1],mode,tileSize:128,transparent:true});
    assert.equal(m.tiled.halo,0);
  }
});

test('parts and clay retain exact full-frame shading and cameras at non-even dimensions/AA',async()=>{
  for(const mode of ['parts','clay'])await compare({width:193,height:191,aa:3,mode,view:'hero_back',tileSize:128});
});

test('stream failures delete only partial output, preserve pre-existing destination and valid error',async()=>{
  const d=fs.mkdtempSync(path.join(os.tmpdir(),'n0-tile-fail-')), f=path.join(d,'safe.png');fs.writeFileSync(f,'do not overwrite');
  try{
    await assert.rejects(writeTiledPhoto(r,f,{width:512,height:512,tileSize:128,only:['missing-part']}),/No part matches/);
    assert.equal(fs.readFileSync(f,'utf8'),'do not overwrite');assert.deepEqual(fs.readdirSync(d),['safe.png']);
    const p=createPhotoRegionRenderer(r,{width:512,height:512});assert.throws(()=>p({x:500,y:0,width:20,height:20}),/inside/);assert.throws(()=>p(null),/rectangle/);
  }finally{fs.rmSync(d,{recursive:true,force:true});}
});

test('real n0 CLI creates a tiled PNG and reports camera, coverage, limits and disallowed modes',()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'n0-tile-cli-')),f='s.pipe';fs.writeFileSync(path.join(d,f),'panel = box(0.9,0.6,0.04) | mat("brick")');
 const cli=(...a)=>spawnSync(process.execPath,[fileURLToPath(new URL('./n0.mjs',import.meta.url)),'model',...a],{cwd:d,encoding:'utf8'}),ok=(...a)=>{let c=cli(...a);assert.equal(c.status,0,c.stdout+' '+c.stderr);return JSON.parse(c.stdout);};
 try{
  const o=ok('view',f,'--tiled','--size','320x240','--tile-size','128','--aa','1','--mode','albedo','--out','tiled.png','--json');assert.equal(o.width,320);assert.equal(o.height,240);assert.equal(o.tiled.tiles,6);assert.equal(o.tiled.completedTiles,6);
  ok('view',f,'--size','320x240','--aa','1','--mode','albedo','--out','plain.png','--json');
  assert.equal(decodePNG(path.join(d,'tiled.png')).out.compare(decodePNG(path.join(d,'plain.png')).out),0);
  for(const args of [['--view','hero,front'],['--labels'],['--mode','wire'],['--mode','depth'],['--size','8192x8192','--aa','2'],['--size','8193x4000']])assert.equal(cli('view',f,'--tiled',...args,'--out','bad.png').status,1,args.join(' '));
  assert.equal(cli('view',f,'--size','4096x2160','--out','bad.png').status,1);
  assert.equal(cli('build',f,'--tiled','--out','bad.png').status,1);
  assert.equal(cli('view',f,'--tile-size','128','--out','bad.png').status,1);
  assert.equal(fs.existsSync(path.join(d,'bad.png')),false);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});
