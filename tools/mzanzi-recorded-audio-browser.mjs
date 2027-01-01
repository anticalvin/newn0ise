// Native Chromium / Web Audio proof: actual Weather + CityAudio module graph
// with a small deterministic world fixture. Does not boot a packed city.
import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';
const page = `<!doctype html><button id="start">Enable sound</button>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { CityAudio } from '/src/core/cityaudio.js';
import { Weather } from '/src/core/weather.js';
import { RecordedLoop, RECORDINGS } from '/src/core/city/recorded-loop.js';
window.started = false;
document.getElementById('start').onclick = async () => {
  const c = new AudioContext(); await c.resume();
  const out = c.createGain(); out.connect(c.destination);
  const geo = {active:true, ready:true, walker:{x:0,z:0,y:2}, origin:{x:0,z:0},
      sim:{actors:new Map(),stats:{cars:110},events:{on(){return ()=>{}}}},
      driving:false, car:{handling:()=>({topSpeed:1}),speed:0,aLong:0,slip:0,clsId:'sedan'}, heightAt:()=>0};
  const a = { scene:new THREE.Scene(), camera:{position:new THREE.Vector3(), quaternion:new THREE.Quaternion()},
      fx:{sound:true,audio:c,out}, env:{p:{time:15,wind:.7}}, geo };
  const city = new CityAudio(a, geo), weather = new Weather(a); weather.rain=.8;
  window.fixture={c, geo,a,city,weather,RecordedLoop,RECORDINGS};window.started=true;
};
window.fixtureReady=true;
</script>`;
const requested=[];
const b=await launch({width:400,height:240,args:['--autoplay-policy=user-gesture-required'],request(q,r) {
  if(q.url.startsWith('/assets/core/recordings/')) requested.push(q.url);
  if(q.url==='/audio-proof.html'){r.writeHead(200,{'content-type':'text/html'});r.end(page);return true;} return false;
}});
try{
  assert(await b.open('/audio-proof.html','window.fixtureReady===true'));
  assert.equal(requested.length,0,'no recording downloads before enable');
  await b.click(55,20);
  for(let i=0;i<50&&!(await b.eval('window.started'));i++)await b.sleep(100);
  assert(await b.eval('window.started'));
  const result=await b.eval(`(async()=>{
    const {c,geo,a,city,weather,Recordings}=window.fixture;
    city.update(1);weather.bed();geo.driving=true;city.update(1);
    await Promise.all([weather.recorded.pending,...Object.values(city.recorded).map(r=>r.pending)]);
    const sample = () => {
      const all={rain:weather.recorded,...city.recorded};
      return Object.fromEntries(Object.entries(all).map(([name,rec])=>{
        const d=rec.source?.buffer.getChannelData(0)||[],len=d.length;
        let sum=0,peak=0;for(let i=0;i<len;i++){sum+=d[i]*d[i];peak=Math.max(peak,Math.abs(d[i]));}
        return [name,{state:rec.state,loop:rec.source?.loop,duration:rec.source?.buffer.duration,peak,rms:Math.sqrt(sum/len),seam:Math.abs(d[0]-d[len-1]),level:rec.gain?.gain.value}];
      }));
    };
    const sleep=ms=>new Promise(r=>setTimeout(r,ms));
    geo.driving=false;city.update(2);weather.bed();await sleep(1800);const outdoor=sample();
    const fallback={wind:city.bed.wind.g.gain.value,street:city.bed.traffic.g.gain.value,rain:weather.noise.g.gain.value};
    geo.driving=true;city.update(2);weather.bed();await sleep(1800);const cabin=sample();
    const rate0=city.recorded.engine.source.playbackRate.value;
    geo.car.speed=8;city.update(.2);await sleep(600);const fast={level:city.recorded.engine.gain.gain.value,rate:city.recorded.engine.source.playbackRate.value};
    geo.driving=false;geo.home={x:0,z:0,angle:0};city.update(2);weather.bed();await sleep(1800);const sheltered=sample();
    a.fx.sound=false;city.update(.1);weather.bed();await sleep(700);const muted=sample();
    city.stop();weather.dispose();const disposed=Object.values(city.recorded).every(r=>!r.source)&&!weather.recorded.source;
    const status=c.state;await c.close();return {status,outdoor,fallback,cabin,rate0,fast,sheltered,muted,disposed};
  })()`,25000);
  assert.equal(result.status,'running',JSON.stringify(result));
  for(const r of Object.values(result.outdoor)){
    assert.equal(r.state,'ready');assert(r.loop);assert(r.duration>5&&r.peak>.1&&r.peak<1.05);assert(r.rms>.06&&r.rms<.2);assert(r.seam<.15);
  }
  assert.deepEqual(new Set(requested),new Set(['rain','wind','traffic','engine'].map(n=>'/assets/core/recordings/'+n+'.mp3')));
  assert(result.outdoor.rain.level>.01&&result.outdoor.wind.level>.003&&result.outdoor.street.level>.01);
  assert(Object.values(result.fallback).every(v=>v<.005),'procedural fallback fades when recorded layer ready');
  assert(result.cabin.rain.level<result.outdoor.rain.level*.55);
  assert(result.cabin.wind.level<result.outdoor.wind.level*.55);
  assert(result.cabin.street.level<result.outdoor.street.level*.8);
  assert(result.cabin.engine.level>.02);assert(result.fast.level<result.cabin.engine.level);assert(result.fast.rate>result.rate0);
  assert(result.sheltered.wind.level<.001&&result.sheltered.rain.level<.001&&result.sheltered.engine.level<.001);
  assert(Object.values(result.muted).every(r=>r.level<.001));assert(result.disposed);
  assert.deepEqual(b.errors,[]);
  console.log(JSON.stringify(result,null,2));
}finally{b.close();}
