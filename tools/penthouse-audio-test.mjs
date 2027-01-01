import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { suiteShelter, suiteBed, ambience, rainBed } from '../src/core/city/audiomap.js';
import { CityAudio } from '../src/core/cityaudio.js';
import { Weather } from '../src/core/weather.js';
const home={x:-1365,z:4007,y:123,angle:-.72};
const place=(u,v)=>({x:home.x+Math.cos(home.angle)*u+Math.sin(home.angle)*v,z:home.z-Math.sin(home.angle)*u+Math.cos(home.angle)*v,y:home.y});
const geo = () => ({ready:true,active:true,home,walker:place(0,-2),origin:{x:100,z:-200},sim:{actors:new Map(),stats:{cars:100},events:{on(){return ()=>{}}}},heightAt:()=>12,driving:false});
const param=()=>({value:0,setTargetAtTime(v){this.value=v;}});
test('shelter uses the surveyed player coordinates and re-opens on all balconies; street mix unchanged',()=>{
  let g=geo(); const base=ambience(22,100,.7);
  assert.equal(suiteShelter(g),1); assert.deepEqual(suiteBed(base,1),{traffic:base.traffic*.15,wind:0,birds:0,crickets:0});
  for(const [u,v] of [[7.5,-4],[-7.5,-4],[0,6.5]]){g.walker=place(u,v);assert.equal(suiteShelter(g),0);assert.deepEqual(suiteBed(base,suiteShelter(g)),base);}
  g.walker=place(0,4.55);assert(suiteShelter(g)>0&&suiteShelter(g)<1);
  g.home=null;assert.equal(suiteShelter(g),0);assert.deepEqual(suiteBed(base,0),base);
});
test('CityAudio actual update fades wind, insects and street voices on entry; outdoor return and mute still work',()=>{
  const g=geo(), fx={sound:true,audio:{state:'running',currentTime:10,listener:{setPosition(){},setOrientation(){}}},engine(){},out:{gain:{value:.9}}}, app={fx,camera:{position:new THREE.Vector3(),quaternion:new THREE.Quaternion()},env:{p:{time:23,wind:.8}}};
  const a=new CityAudio(app,g);a.built=true;a.out={gain:param()};a.lp={frequency:param()};a.bed={wind:{g:{gain:param()}},traffic:{g:{gain:param()}}};a.crickets={gain:param()};a.squeal={g:{gain:param()}};
  g.home=null;a.update(1);const outdoor=a.bed.wind.g.gain.value;assert(outdoor>0 && outdoor<=.003);assert(a.crickets.gain.value>0);
  g.home=home;a.update(2);assert(a.bed.wind.g.gain.value<1e-8);assert(a.crickets.gain.value<1e-8);assert(a.stats.indoor>.99);assert.equal(fx.out.gain.value,.9);
  g.walker=place(-7.5,0);a.update(2);assert(a.bed.wind.g.gain.value>outdoor*.99);assert.equal(a.stats.indoor,0);
  g.walker=place(0,0);a.update(1);g.home=null;a.update(2);assert(a.bed.wind.g.gain.value>outdoor*.99);
  fx.sound=false;a.update(.02);assert.equal(a.out.gain.value,0);assert.equal(a.squeal.g.gain.value,0);
});
test('Weather rain gain stays silent in the suite and when master muted, even with an already-running loop',()=>{
  const g=geo(), fx={sound:true,audio:{state:'running',currentTime:2}}, w=Object.create(Weather.prototype);w.a={geo:g,fx};w.rain=.8;w.noise={g:{gain:param()}};
  w.bed();assert.equal(w.noise.g.gain.value,0);g.walker=place(0,6);w.bed();assert.equal(w.noise.g.gain.value,rainBed(.8,0));
  fx.sound=false;w.bed();assert.equal(w.noise.g.gain.value,0);fx.sound=true;g.home=null;w.bed();assert.equal(w.noise.g.gain.value,rainBed(.8,0));
});

test('recorded rain shares shelter, cabin attenuation, mute and procedural fallback rules', () => {
  const g=geo(), fx={sound:true,audio:{state:'running',currentTime:2},out:{}}, w=Object.create(Weather.prototype);
  w.a={geo:g,fx};w.rain=.8;w.noise={g:{gain:param()}};g.home=null;
  let mixed,mutes=0;w.recorded={mix(c,out,level){mixed=level;return 0;},mute(){mutes++;}};
  w.bed();assert.equal(mixed,rainBed(.8,0));assert.equal(w.noise.g.gain.value,0);
  g.driving=true;w.bed();assert(mixed>0&&mixed<rainBed(.8,0));
  g.driving=false;g.storeActive=true;g.storeFrame={cx:g.walker.x,cz:g.walker.z,yaw:0,w:10,d:10};
  w.bed();assert.equal(mixed,0);g.walker.x+=20;w.bed();assert.equal(mixed,rainBed(.8,0));
  fx.sound=false;w.bed();assert.equal(mutes,1);assert.equal(w.noise.g.gain.value,0);
});
