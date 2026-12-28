// Standalone original neutral fixture runner. Never imports the game runtime.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { createNeutralPreview } from '../src/neutral-study.js';
import { neutralPhoneFixture,fixtureSnapshot,fixtureScreenCrossings } from './neutral-study-fixture.mjs';
import { photo,text } from '../src/model/photo.js';
import { encodePNG } from '../src/model/png.js';

const hash=v=>createHash('sha256').update(v).digest('hex');
const json=o=>JSON.stringify(o,null,2)+'\n';
const stateHash=root=>{
  // Include actual source geometry positions/indices/material groups and
  // transform values; exclude transient renderer/UUID state.
  const h=createHash('sha256');root.traverse(o=>{
    h.update(JSON.stringify([o.name,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.visible]));
    if(o.isMesh){const g=o.geometry;h.update(JSON.stringify(g.groups));for(const a of Object.values(g.attributes))h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));if(g.index)h.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));for(const m of Array.isArray(o.material)?o.material:[o.material])h.update(JSON.stringify([m.name,m.color?.toArray(),m.roughness,m.metalness,m.visible]));}
  });return h.digest('hex');
};
const a=process.argv.slice(2),arg=k=>{const i=a.indexOf(k);return i>=0?a[i+1]:null;};
if(!arg('--out')||a.some((v,i)=>i%2===0&&!['--out','--from'].includes(v))||a.length%2||new Set(a.filter((_,i)=>i%2===0)).size!==a.length/2){console.error('Usage: node tools/neutral-study-demo.mjs --out NEW_FOLDER [--from edited-study.json]');process.exitCode=1;}
else try{
  const dest=path.resolve(arg('--out'));let exists=true;try{fs.lstatSync(dest);}catch(e){if(e.code!=='ENOENT')throw e;exists=false;}if(exists)throw Error('Choose a new output directory; existing files are never replaced.');
  const f=neutralPhoneFixture(),from=arg('--from');if(from&&fs.statSync(from).size>1024*1024)throw Error('Study file exceeds 1 MiB.');
  const input=from?JSON.parse(fs.readFileSync(from,'utf8')):f.data,startRig=stateHash(f.rig),startProp=stateHash(f.prop),p=createNeutralPreview(input,f);
  let report,png,data,stock;
  try{
    const duration=p.durationMs,frontPlane={samples:121,verticesTested:0,crossings:0},contactSamples=Array.from({length:121},(_,i)=>{const s=p.seek(duration*i/120),c=fixtureScreenCrossings(p);frontPlane.verticesTested+=c.tested;frontPlane.crossings+=c.crossings;return s;}),worst=new Map();
    for(const s of contactSamples)for(const c of s.contacts){const m=worst.get(c.id);if(!m||m.error_m<c.error_m)worst.set(c.id,{id:c.id,time_ms:s.time_ms,error_m:c.error_m,limit_m:c.max_error_m,withinTolerance:c.withinTolerance});}
    const times=[0,.18,.36,.50,.72,1].map(t=>Math.round(t*duration)),replay=[...times,...times.slice().reverse()].map(t=>p.seek(t));
    const equalReplay=replay.slice(0,times.length).every((s,i)=>JSON.stringify(s)===JSON.stringify(replay.at(-1-i)));if(!equalReplay)throw Error('Absolute scrub replay mismatch.');
    const W=540,H=500,HEAD=32,COLS=3,ROWS=4,width=W*COLS,height=(H+HEAD)*ROWS,sheet=new Uint8Array(width*height*3).fill(33),frames=[];
    for(const [vi,view] of ['hero','right'].entries())for(const [i,t] of times.entries()){
      const s=p.seek(t),r=fixtureSnapshot(p.root),img=photo(r,{view,az:view==='hero'?30:90,el:view==='hero'?12:6,orthographic:true,target:[-.065,.14,.105],span:.62,width:W,height:H,mode:'lit',floor:false,aa:1});
      const x=(i%COLS)*W,y=(vi*2+Math.floor(i/COLS))*(H+HEAD);
      text(sheet,width,height,view.toUpperCase()+' / '+t+' ms',x+12,y+23,14,[240,240,240]);
      text(sheet,width,height,s.contacts.length?'contact '+Math.round(s.contacts[0].error_m*1000*100)/100+' mm':'no contact marker',x+255,y+23,12,[225,185,112]);
      for(let j=0;j<H;j++)sheet.set(img.rgb.subarray(j*W*3,(j+1)*W*3),((y+HEAD+j)*width+x)*3);
      frames.push({view,time_ms:t,camera:img.camera,parts:r.parts.length,triangles:r.parts.reduce((sum,b)=>sum+b.mesh.idx.length/3,0),pixelSha256:hash(img.rgb),contacts:s.contacts});
    }
    png=encodePNG(sheet,width,height,deflateSync);data=json(input);stock=json({clip:p.stockClip,bindingMap:p.bindingMap});
    report={schema:'n0ise.neutral-study-fixture-report.v1',scope:'Illustrative articulated arm and static neutral phone; real skinned mesh CPU preview, no full avatar/anatomic pose/IK/GPU/gameplay claim.',duration_ms:duration,authoredKeys:input.keys.length,sourceUnchanged:startRig===stateHash(f.rig)&&startProp===stateHash(f.prop),absoluteScrubReplayIdentical:equalReplay,contactSampleCount:contactSamples.length,worstMarkerError:[...worst.values()],fixtureScreenFrontPlane:frontPlane,frames,sheet:{file:'neutral-phone-frames.png',width,height,sha256:hash(png)}};
    if(!report.sourceUnchanged)throw Error('Source fixture changed unexpectedly.');
  }finally{p.dispose();}
  fs.mkdirSync(path.dirname(dest),{recursive:true});fs.mkdirSync(dest);
  for(const [name,bytes] of [['neutral-phone.study.json',data],['neutral-phone.stock-clip.json',stock],['neutral-phone-frames.png',png],['report.json',json(report)]])fs.writeFileSync(path.join(dest,name),bytes,{flag:'wx'});
  console.log(JSON.stringify(report));
}catch(e){console.error(e.message);process.exitCode=1;}
