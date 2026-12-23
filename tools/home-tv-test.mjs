import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HomeTV,TV_CHANNELS,couchPoint,videoFit} from '../projects/templates/open-world/home-tv.js';

test('home TV couch uses actual apartment local frame, held motion and safe stand; no media loads on sitting',()=>{
 const w={active:true,ready:true,mode:'play',home:{x:112,z:-72,y:50,angle:Math.PI/2,couchSeat:{x:-3.81,z:1.3,y:.63,yaw:Math.PI/2}},play:{},brawl:{},walker:{vx:3,vz:4,speed:4},a:{cam:{yaw:.2,pitch:.3,dist:2},input:{keys:new Set(['w'])}},say:()=>{}},shell={w},tv=new HomeTV(shell);
 assert.equal(tv.sit(),true); const p=couchPoint(w.home,-3.81,1.3);assert.equal(w.walker.x,p.x);assert.equal(w.walker.z,p.z);assert.ok(Math.abs(w.walker.y-50.18)<.001);assert.equal(w.walker.speed,0);assert.equal(w.a.input.keys.size,0);assert.equal(tv.video,undefined);
 w.walker.x=999;tv.holdSeat();assert.equal(w.walker.x,p.x);tv.stand();assert.equal(tv.seated,false);assert.equal(tv.powered,false);assert.ok(Math.abs(w.walker.z-p.z)>1);assert.equal(w.a.cam.yaw,.2);
});

test('home video fit keeps 4:3 and wide films inside television backing without changing aspect',()=>{
 assert.deepEqual(videoFit(4,3,16,9),[.75,1]);assert.deepEqual(videoFit(21,9,16,9),[1,16/21]);assert.deepEqual(videoFit(0,0,16,9),[1,1]);
 assert.equal(TV_CHANNELS.length,5);assert.equal(new Set(TV_CHANNELS.map(c=>c[2])).size,5);assert.ok(TV_CHANNELS.every(c=>c[2].startsWith('https://upload.wikimedia.org/')&&c[3].startsWith('https://commons.wikimedia.org/')&&c[1]));
});

test('TV watch uses actual video texture only after user action, restores backing and disposes source on stand',()=>{
 const saved=globalThis.document,listeners={},events=[],v={paused:true,volume:0,videoWidth:4,videoHeight:3,addEventListener(n,f){listeners[n]=f;},play(){this.paused=false;events.push('play');return Promise.resolve();},pause(){this.paused=true;events.push('pause');},removeAttribute(n){if(n==='src')this.src='';},load(){events.push('load');}};
 globalThis.document={createElement(k){return k==='video'?v:{}}};
 try {
  const g=new THREE.PlaneGeometry(16,9),m=new THREE.MeshBasicMaterial({color:0x05090d}),screen=new THREE.Mesh(g,m),home={x:0,z:0,y:2,angle:0,tvMaterial:m,tvScreen:screen};
  const w={active:true,ready:true,mode:'play',home,play:{},walker:{},brawl:{},a:{cam:{},input:{keys:new Set()},fx:{sound:true},ui:{}},say:()=>{}},shell={w,el:{}};
  const tv=new HomeTV(shell);tv.seated=true;const name={textContent:''},credit={textContent:'',append(){}},status={},play={};
  tv.panel={hidden:true,querySelector(q){return q==='.zt-name'?name:q==='.zt-credit'?credit:q==='.zt-status'?status:play;}};
  assert.equal(tv.watch(),true);assert.equal(v.crossOrigin,'anonymous');assert.equal(v.src,TV_CHANNELS[0][2]);assert.ok(events.includes('play'));assert.equal(screen.children.length,0);
  listeners.loadeddata();assert.ok(tv.texture.isVideoTexture);assert.equal(screen.children.length,1);assert.equal(tv.videoSurface.scale.x,.75);assert.equal(screen.material.color.getHex(),0x05090d);assert.ok(tv.videoSurface.material.map===tv.texture);
  const first=tv.texture;tv.cycle(1);assert.equal(v.src,TV_CHANNELS[1][2]);assert.equal(tv.videoSurface.visible,false);assert.equal(tv.texture,null);
  listeners.loadeddata();assert.ok(tv.texture!==first);assert.equal(tv.videoSurface.material.map,tv.texture);
  shell.paused=true;tv.tick();assert.equal(v.paused,true);assert.equal(tv.panel.hidden,true);shell.paused=false;w.a.fx.sound=false;tv.tick();assert.equal(v.muted,true);
  tv.stand(false);assert.equal(screen.children.length,0);assert.equal(tv.texture,null);assert.equal(v.src,'');assert.ok(events.includes('load'));assert.equal(m.color.getHex(),0x05090d);
 } finally {if(saved===undefined)delete globalThis.document;else globalThis.document=saved;}
});
