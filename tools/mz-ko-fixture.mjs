import * as THREE from 'three';
import {Actor} from '../src/core/actor.js';
import {makeShared} from '../src/core/glsl.js';
import {WorldRig} from '../projects/templates/open-world/rig.js';
import {Knockout} from '../projects/templates/open-world/ko.js';
export function fixture(){
 const a={shared:makeShared(),scene:new THREE.Scene(),terrain:{hAt:()=>0,stamp(){}},ground:{heightAt:()=>0,materialAt:()=> 'asphalt'},phys:{ready:false,moveActor(p){p.pos.y=0;p.onGround=true;p.vel.y=0;},teleport(){},groundAt:()=>0},fx:{play(){},dustPuff(){}},hitphys:{step(){},land(){}},rig:{land(){}},env:{p:{time:9},set(d){Object.assign(this.p,d);}},mode:'explore',ui:{modalOpen:()=>false},slowmo(){},water:{level:-10},lv:{}};
 const p=new Actor(a,{player:true,hp:120,x:0,y:0,z:0});a.player=p;a.character=p.character;
 a.combat={actors:[p],t:0,onKO(){},step(dt,level){this.t+=dt;p.step(dt,level);},remove(){}};
 const w={a,active:true,ready:true,knocked:false,driving:false,god:false,walker:{x:0,z:0,y:0},origin:{x:0,z:0},sim:{time:0},brawl:{holster(){}},life:{floored(){}},say(){},nightfall(){}};
 a.geo=w;globalThis.addEventListener??=()=>{};w.ko=new Knockout(w);const r=new WorldRig(w);return {a,p,w,r};
}
export const frame=(x,n)=>{for(let i=0;i<n;i++){x.r.step(1/60);x.w.ko.update(1/60);}};
export const head=(p)=>p.character.headG.getWorldPosition(new THREE.Vector3()).y;
