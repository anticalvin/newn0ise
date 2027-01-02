import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {suite} from '../projects/templates/open-world/penthouse.js';import {Daily} from '../projects/templates/open-world/daily.js';import {selectHomeSpot} from '../projects/templates/open-world/home-target.js';import {toWorld} from '../projects/templates/open-world/homeplan.js';
const fake=()=>({tiles:new Map([['-2_4',{hf:{at:()=>10},data:{buildings:[{id:1125233758,parts:[{id:1420022504,h:100,p:[0,0,100,100]}]}]}}]]),origin:{x:20,z:-10}});
test('actual suite TV ray wins nearby viewing location, cannot operate across wall or from terrace, shelf still works on its side',()=>{
 const w=fake(),h=suite(w),camera=new THREE.PerspectiveCamera(60,1.6,.05,100),screen=h.tvScreen;h.group.updateMatrixWorld(true);
 w.home=h;w.a={camera};w.shell={tv:{seated:false}};w.walker={y:h.y};
 const point=(x,z)=>Object.assign(w.walker,toWorld(h,x,z));const look=(x,y,z,tx,ty,tz)=>{camera.position.copy(h.group.localToWorld(new THREE.Vector3(x,y,z)));camera.lookAt(h.group.localToWorld(new THREE.Vector3(tx,ty,tz)));camera.updateMatrixWorld(true);};
 const daily=Object.create(Daily.prototype);daily.w=w;daily.l={data:{}};const action=[];w.shell.tv.sit=()=>{action.push('sit');return true;};w.shell.tv.watch=()=>{action.push('watch');return true;};
 try{const p=screen.position;point(1.2,1.32);look(-.6,1.6,1.32,p.x,p.y,p.z);assert.equal(daily.homeAim()?.id,'tv-view');assert.equal(daily.homeUse('tv-view',true),true);assert.deepEqual(action,['sit','watch']);
 point(3.1,1.25);look(3.25,1.6,1.3,4.4,1.1,1.25);assert.equal(daily.homeAim()?.id,'shelf');
 look(-.6,1.6,1.32,p.x,p.y,p.z);assert.notEqual(daily.homeAim()?.id,'tv-view');assert.equal(daily.homeUse('tv-view',true),false);assert.deepEqual(action,['sit','watch']);
 point(-6,5.3);look(-.6,1.6,1.32,p.x,p.y,p.z);assert.notEqual(daily.homeAim()?.id,'tv-view');
 point(-2.8,1.3);look(-4.5,1.6,1.32,p.x,p.y,p.z);assert.equal(daily.homeAim()?.id,'tv-view');
 w.shell.tv.seated=true;assert.equal(daily.homeAim()?.id,'tv');w.shell.tv.seated=false;
 w.walker.y=h.y+3;assert.equal(daily.homeAim(),null);
 }finally{h.dispose();}
});
test('reachable overlapping targets prefer viewed anchor but never extend interaction radius',()=>{const group=new THREE.Group(),camera=new THREE.PerspectiveCamera();camera.position.set(0,1.5,0);camera.lookAt(1,1.5,0);const w={walker:{x:0,y:0,z:0},a:{camera}},h={x:0,y:0,z:0,angle:0,group};const spots=[[0,.2,1,'Shelf','shelf'],[.8,0,1,'TV','tv'],[2,0,.5,'Remote','remote']];assert.equal(selectHomeSpot(w,h,spots).id,'tv');h.interactionWalls=[[.4,0,.05,.7]];assert.equal(selectHomeSpot(w,h,spots).id,'shelf');});
