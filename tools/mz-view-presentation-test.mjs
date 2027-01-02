import test from 'node:test';
import assert from 'node:assert/strict';
import {Eyes} from '../projects/templates/open-world/eyes.js';
import {Aim} from '../projects/templates/open-world/aim.js';
import {softPointMap} from '../projects/templates/open-world/soft-point.js';
test('first-person view uses existing presentation blend without mutating aim input, third and lookback preserve control',()=>{
 const a={viewGesture:{choice:'first',select(){return this.choice;},back:false}};
 const B={gunOut:true,canAttack:()=>true,aiming:true,held:false,arsenal:{reloading:false}};
 const w={a,active:true,ready:true,mode:'play',walker:{},shell:{},brawl:B};a.geo=w;
 const E=new Eyes(w);for(let i=0;i<30;i++)E.update(1/60);
 assert.equal(E.k,1);assert.equal(E.on,false);assert.equal(B.aiming,true);
 a.viewGesture.back=true;for(let i=0;i<40;i++)E.update(1/60);assert.equal(E.k,0);assert.equal(B.aiming,true);
 a.viewGesture.back=false;a.viewGesture.choice='third';for(let i=0;i<30;i++)E.update(1/60);assert.equal(E.k,0);assert.equal(B.aiming,true);
 a.viewGesture.choice='first';B.aiming=false;E.update(.1);assert.equal(E.k,0);assert.equal(B.aiming,false);
});
test('native HUD crossfades to virtual model artwork only while the actual view is active',()=>{
 const B={weapon:'virtual-item',canAttack:()=>true,arsenal:{reloading:false,reloadProgress:0},down:{open:0}};
 const A=new Aim({brawl:B,walker:{speed:0},eyes:{k:0}}),el={style:{}};A.out[0]=1;
 A.draw(el,null,60,0);assert.equal(el.hidden,false);assert.equal(el.style.opacity,'1');assert.match(el.innerHTML,/<svg/);
 A.draw(el,null,60,.54);assert.ok(+el.style.opacity>.4&&+el.style.opacity<.6);assert.equal(el.hidden,false);
 A.hitT=.2;A.hit='hit';B.arsenal.reloading=true;
 A.draw(el,null,60,1);assert.equal(el.hidden,true);assert.equal(el.style.opacity,'0');
 A.draw(el,null,60,0);assert.equal(el.hidden,false);assert.equal(el.style.opacity,'1');assert.match(el.innerHTML,/<svg/);
});
test('shared generic visual point sprite has symmetric soft alpha and preserves source colour',()=>{
 const t=softPointMap(),{data,width:n}=t.image,a=(x,y)=>data[(y*n+x)*4+3];
 assert.equal(softPointMap(),t);assert.equal(a(0,0),0);assert.equal(a(n/2,n/2),255);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;assert.deepEqual([...data.slice(i,i+3)],[255,255,255]);assert.equal(a(x,y),a(n-x-1,y));}
 assert.ok(a(5,16)>a(1,16)&&a(5,16)<255);
});
