// Contact sheet of the clip-driven character: side view of each locomotion state. Run: node tools/clip-shots.mjs [outDir]
import { launch } from './cdp.mjs'; import { mkdirSync } from 'node:fs';
const out = process.argv[2] || 'docs/ascension/clips'; mkdirSync(out, { recursive: true });
const b = await launch({ width: 1100, height: 420, mobile: false }); await b.open('/core.html?start=blank'); const ev = b.eval;
await ev(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));const a=n0.app;for(let i=0;i<60&&!a.clips;i++)await wait(250);window.__w=wait;a.hold=true;
 const C=a.player.character.constructor;window.__row=[];const THREE_G=a.player.root.constructor;
 const states=[['idle',0,{}],['walk 1.4',1.4,{}],['jog 3.6',3.6,{}],['sprint 6.2',6.2,{}],['crouch walk',1.0,{crouch:true}],['jump',3,{onGround:false,vy:5}],['swim',1.6,{onGround:false,depth:1.2}],['sit',0,{act:'sit',actT:3,actHold:true}],['hit front',0,{act:'hitF',actT:0.16}]];
 
 states.forEach(([n,sp,o],i)=>{const ch=new C(a.shared,{});ch.root.position.set(-5.4+i*1.35,0.02,0);ch.root.rotation.y=Math.PI/2;a.scene.add(ch.root);const st={speed:sp,vf:sp,vs:0,onGround:true,vy:0,depth:0,leanF:0,leanR:0,stance:0,act:null,actT:0,actHold:false,blocking:false,landT:0,...o};
  for(let f=0;f<95;f++)ch.update(1/60,st);window.__row.push([ch,st]);});
 a.camera.up.set(0,1,0);a.camera.fov=34;a.camera.updateProjectionMatrix();a.camera.position.set(0,1.0,16);a.camera.lookAt(0,1.0,0);a.camera.updateMatrixWorld();return 1})()`);
await ev(`(async()=>{const a=n0.app;a.player.root.visible=false;await window.__w(300);return 1})()`); await b.shot(out + '/states-side.png'); console.log('shot');
await b.close();
