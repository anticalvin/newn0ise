// Native browser proof of the production Minds + Habits label lifecycle.
// Small original two-NPC scene; this is not a whole mapped-city route.
import assert from 'node:assert/strict';
import { launch } from './cdp.mjs';
const html = `<!doctype html><style>html,body{margin:0;width:100%;height:100%;background:#adb4af;overflow:hidden}</style>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { Minds, labelMaterial } from '/projects/templates/open-world/minds.js';
import { meet, step } from '/projects/templates/open-world/habits.js';
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(48, innerWidth/innerHeight,.01,60);
scene.background=new THREE.Color(0xaab6ae); camera.position.set(0,1.7,7);camera.lookAt(0,1.25,0);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);document.body.append(renderer.domElement);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshBasicMaterial({color:0x817f77}));floor.rotation.x=-Math.PI/2;scene.add(floor);
const group=new THREE.Group();scene.add(group);
const make=(id,x,seed,color)=>{
  const body=new THREE.Group();const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.85,4,12),new THREE.MeshBasicMaterial({color}));
  torso.position.y=.82;const head=new THREE.Mesh(new THREE.SphereGeometry(.165,14,12),new THREE.MeshBasicMaterial({color:0x805743}));
  head.position.y=1.57;body.add(torso,head);scene.add(body);return{id,kind:'ped',tier:'near',x:1000+x,z:1000,yaw:0,seed,speed:1.35,body,panic:0};
};
const a=make('ped-a',-2,7,0x41494d), b=make('ped-b',2,22,0x777b50);
const w={a:{env:{p:{time:12}},camera,renderer},group,origin:{x:1000,z:1000},walker:{x:1000,z:1004},sim:{actors:new Map([[a.id,a],[b.id,b]]),time:0,frame:0},graph:{clearOfRoads:()=>true},folk:{on:null}};
const minds=new Minds(w);minds.next=99999;meet(a,b,0,25);
function present(dt=0){
  w.sim.time+=dt;w.sim.frame++;
  for(const p of [a,b]){
    if(dt&&p.trip){step(p,dt,w.sim.time);if(p.trip){p.x=p.trip.x;p.z=p.trip.z;}}
    p.body.position.set(p.x-w.origin.x,0,p.z-w.origin.z);p.dx=p.x;p.dy=0;p.dz=p.z;p.drawn=w.sim.frame;
  }
  minds.update(dt||.001);minds.render();renderer.render(scene,camera);
}
present();
window.fixture={a,b,w,minds,present,scene,camera,renderer,labelMaterial};
window.labelReady=true;
</script>`;
const b=await launch({width:840,height:480,request(q,r){
  if(q.url==='/conversation-label-proof.html'){r.writeHead(200,{'content-type':'text/html'});r.end(html);return true;}return false;
}});
try{
  assert(await b.open('/conversation-label-proof.html','window.labelReady===true'));
  assert.equal(await b.eval('fixture.minds.visible.size'),0,'no topic while walking to meetup');
  const ready=await b.eval(`(()=>{
    const {a,b,w,minds,present}=fixture;
    for(let i=0;i<80;i++)present(.05);
    const q=[...minds.visible.values()][0],s=q.sprite, mat=s.material, c=mat.map.image,pixel=c.getContext('2d').getImageData(c.width/2,14,1,1).data;
    window.initialLabel={id:q.key,uuid:s.uuid,material:mat.uuid,topic:q.topic};
    return {count:minds.visible.size,topic:q.topic,alpha:pixel[3],ink:[...pixel].slice(0,3),pose:[a.trip.go,b.trip.go],label:x(s),rect:mat.userData.aspect};
    function x(s){return [s.position.x,s.position.y,s.position.z,s.scale.x,s.scale.y];}
  })()`);
  const icons=await b.eval(`(()=>{const topics=['Music','Football','Weather','Home','Money','Jokes','Cars','Books','Food','Relationships'];return topics.map(t=>{const m=fixture.labelMaterial(t);return [m.userData.symbol,m.map.image.toDataURL()];});})()`);assert.ok(icons.every(x=>x[0]));assert.equal(new Set(icons.map(x=>x[1])).size,10);
  assert.equal(ready.count,1);assert.deepEqual(ready.pose,[0,0]);assert.equal(ready.alpha,255);
  assert.deepEqual(ready.ink,[23,23,25]);assert.ok(ready.rect>1.2&&ready.rect<5.5);assert(ready.label[1]>2);
  if(process.env.N0_LABEL_SHOT)await b.shot(process.env.N0_LABEL_SHOT);
  await b.send('Emulation.setDeviceMetricsOverride',{width:390,height:720,deviceScaleFactor:2,mobile:false});
  const narrow=await b.eval(`(()=>{
    const {w,minds,camera,renderer,present}=fixture;
    renderer.setSize(390,720);camera.aspect=390/720;camera.updateProjectionMatrix();present();
    const q=[...minds.visible.values()][0],p=q.sprite.position.clone();minds.g.updateMatrixWorld(true);p.applyMatrix4(minds.g.matrixWorld);
    // Project the anchor and label top to CSS screen height, not physical DPR.
    const A=p.clone().project(camera),B=p.clone().add(new p.constructor(0,q.sprite.scale.y,0)).project(camera);
    return {label:q.topic,count:minds.visible.size,size:Math.abs(A.y-B.y)*360};
  })()`);
  assert.equal(narrow.label,ready.topic);assert.equal(narrow.count,1);assert.ok(narrow.size>=19&&narrow.size<=36,JSON.stringify(narrow));
  const result=await b.eval(`(()=>{
    const {a,b,w,minds,present}=fixture;const first=window.initialLabel;let stable=true;
    for(let i=0;i<120;i++){a.seed=i*971;b.seed=i*123;w.sim.time+=.075;minds.near=i%2?[b,a]:[a,b];w.walker.x=1000+(i%2?17:19);present();
      const q=[...minds.visible.values()][0];stable&&=minds.visible.size===1&&q.key===first.id&&q.topic===first.topic&&q.sprite.uuid===first.uuid&&q.sprite.material.uuid===first.material;
    }
    const retained=minds.visible.size; w.walker.x=1023;present();const far=minds.visible.size;
    w.walker.x=1000;present();const returned=minds.visible.size;
    const sprite=[...minds.visible.values()][0].sprite;
    w.origin.x+=1000;present();const anchor=[sprite.position.x+minds.g.position.x,sprite.position.z+minds.g.position.z];
    w.origin.x-=1000; b.panic=999;present();const interrupted=minds.visible.size;
    b.panic=0; a.trip=null;b.trip=null;present();const inactive=minds.visible.size;
    w.folk.on={a,until:w.sim.time+3};minds.think(a,'laugh',3);present();const reaction=[...minds.visible.values()][0]?.topic;
    w.folk.on=null;present();const noPlayer=minds.visible.size;
    return {stable,retained,far,returned,anchor,interrupted,inactive,reaction,noPlayer,pool:minds.pool.length};
  })()`);
  assert(result.stable);assert.equal(result.retained,1);assert.equal(result.far,0);assert.equal(result.returned,1);
  assert(Math.abs(result.anchor[0]+1000)<.01&&Math.abs(result.anchor[1])<.01);
  assert.equal(result.interrupted,0);assert.equal(result.inactive,0);assert.equal(result.reaction,'Amused');
  assert.equal(result.noPlayer,0);assert.ok(result.pool<=7);assert.deepEqual(b.errors,[]);
  console.log(JSON.stringify({ready,narrow,result},null,2));
}finally{b.close();}
