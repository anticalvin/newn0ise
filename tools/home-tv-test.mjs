import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HomeTV,TV_CHANNELS,SA_TV_PROVIDERS,couchPoint,videoFit} from '../projects/templates/open-world/home-tv.js';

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

test('C and TV View use a close, aspect-aware physical screen camera and return to original couch orbit without restarting the video',()=>{
 const parent=new THREE.Group();parent.position.set(10,20,-40);parent.rotation.y=.7;
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(2.7,1.38),new THREE.MeshBasicMaterial());screen.position.set(1.7,1.73,1.32);screen.rotation.y=-Math.PI/2;parent.add(screen);
 const w={active:true,ready:true,mode:'play',home:{tvScreen:screen},play:{},brawl:{},a:{cam:{yaw:.2,pitch:.3,dist:3.2,target:new THREE.Vector3()},input:{keys:new Set(['w'])},ui:{},fx:{sound:true}}},shell={w},tv=new HomeTV(shell);
 let pauses=0,plays=0;const same={paused:false,currentTime:42,src:'unchanged',pause(){pauses++;},play(){plays++;}};
 tv.seated=true;tv.powered=true;tv.video=same;const event=key=>({key,prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}});
 const e=event('c');assert.equal(tv.key(e),true);assert.ok(e.prevented&&e.stopped);assert.equal(tv.focused,true);assert.equal(w.a.input.keys.size,0);
 for(const aspect of [16/9,4/3,21/9,9/16]){
   const cam=new THREE.PerspectiveCamera(60,aspect,.06,100);assert.equal(tv.focusCamera(cam),true);cam.updateMatrixWorld();screen.updateWorldMatrix(true,false);
   const corners=[[-1.35,-.69],[-1.35,.69],[1.35,-.69],[1.35,.69]].map(([x,y])=>screen.localToWorld(new THREE.Vector3(x,y,0)).project(cam));
   assert.ok(corners.every(p=>Math.abs(p.x)<1&&Math.abs(p.y)<1),'screen must fit viewport');
   const extent=Math.max(...corners.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))));assert.ok(extent>.91&&extent<.96,'screen should fill the frame without clipping');
 }
 w.a.cam.yaw=9;const ep=event('Escape');assert.equal(tv.key(ep),true);assert.equal(tv.focused,false);assert.equal(w.a.cam.yaw,.2);assert.equal(w.a.cam.pitch,.3);assert.equal(w.a.cam.dist,3.2);
 assert.equal(tv.video,same);assert.equal(same.currentTime,42);assert.equal(same.src,'unchanged');assert.equal(pauses,0);assert.equal(plays,0);
 w.play.panel='talk';assert.equal(tv.key(event('c')),false);assert.equal(tv.focused,false);
});

test('TV volume presets are real video gain settings and local mute cannot override master mute',()=>{
 const w={a:{cam:{},fx:{sound:true}}},tv=new HomeTV({w});const video=tv.video={volume:.75,muted:false};
 assert.equal(tv.setVolume('low'),true);assert.equal(video.volume,.30);
 assert.equal(tv.setVolume('medium'),true);assert.equal(video.volume,.75);
 assert.equal(tv.setVolume('loud'),true);assert.equal(video.volume,1);
 assert.equal(tv.setVolume('invalid'),false);assert.equal(video.volume,1);
 tv.toggleMute();assert.equal(video.muted,true);tv.toggleMute();assert.equal(video.muted,false);
 w.a.fx.sound=false;tv.setVolume('medium');assert.equal(video.muted,true,'changing TV preset does not unmute game master');
 tv.toggleMute();tv.toggleMute();assert.equal(video.muted,true);
 w.a.fx.sound=true;tv.applyVolume();assert.equal(video.muted,false);
});

test('South African official provider directory is separate from licensed in-world video channels',()=>{assert.equal(SA_TV_PROVIDERS.length,3);assert.ok(SA_TV_PROVIDERS.every(row=>row.length===3&&row[2].startsWith('https://')&&!/\.(webm|mp4|m3u8)(?:$|\?)/i.test(row[2])));assert.ok(SA_TV_PROVIDERS.every(row=>!TV_CHANNELS.some(c=>c[2]===row[2])));assert.equal(TV_CHANNELS.length,5);});
