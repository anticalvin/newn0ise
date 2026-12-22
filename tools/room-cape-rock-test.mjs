import test from 'node:test';
import assert from 'node:assert/strict';
import {LinearMipmapLinearFilter, RepeatWrapping} from 'three';
import {capeRockMap, capeRockTone} from '../src/room/cape-rock.js';

test('seeded cliff tones repeat across seams without flattening the face',()=>{
  const samples=[];
  for(let x=0;x<20;x++)for(let y=0;y<20;y++){
    const u=(x+.7)/20,v=(y+.3)/20,k=capeRockTone(u,v);
    assert.ok(Math.abs(k-capeRockTone(u+1,v))<1e-10);
    assert.ok(Math.abs(k-capeRockTone(u,v-1))<1e-10);
    assert.ok(k>=.47&&k<=1);
    samples.push(k);
  }
  assert.ok(Math.max(...samples)-Math.min(...samples)>.22);
});

test('mobile and desktop produce deterministic mipmapped linear rock textures',()=>{
  for(const [mobile,size] of [[true,128],[false,256]]){
    const tex=capeRockMap(mobile), again=capeRockMap(mobile);
    assert.equal(tex.image.width,size);assert.equal(tex.image.height,size);
    assert.equal(tex.generateMipmaps,true);
    assert.equal(tex.minFilter,LinearMipmapLinearFilter);
    assert.equal(tex.wrapS,RepeatWrapping);assert.equal(tex.wrapT,RepeatWrapping);
    assert.deepEqual(tex.image.data,again.image.data);
    for(let i=0;i<tex.image.data.length;i+=4)assert.equal(tex.image.data[i+3],255);
  }
});
