import test from 'node:test'; import assert from 'node:assert/strict'; import {muxMp4} from '../mp4.mjs';
test('the index points at the right bytes for picture and sound',async()=>{
  const v={kind:'video',width:64,height:64,scale:30*512,delta:512,config:Uint8Array.of(1,2,3),samples:Array.from({length:45},(_,i)=>({data:new Uint8Array(3+i%4).fill(i+1),key:i%30===0}))};
  const a={kind:'audio',scale:48000,delta:1024,channels:2,bitrate:192000,config:Uint8Array.of(17,144),samples:Array.from({length:71},(_,i)=>({data:new Uint8Array(5).fill(100+i)})),skip:1024};
  const b=new Uint8Array(await muxMp4([v,a]).arrayBuffer()),d=new DataView(b.buffer),name=i=>String.fromCharCode(...b.subarray(i,i+4));
  const top=[];for(let i=0;i<b.length;){top.push(name(i+4));i+=d.getUint32(i);}assert.deepEqual(top,['ftyp','moov','mdat']);
  const co=[];for(let i=0;i<b.length-4;i++)if(name(i)==='stco')co.push(i);
  [v,a].forEach((t,k)=>{const n=d.getUint32(co[k]+8);assert.equal(n,t.samples.length);for(let i=0;i<n;i++)assert.equal(b[d.getUint32(co[k]+12+i*4)],t.samples[i].data[0]);});
});
test('an incomplete encode is refused',()=>assert.throws(()=>muxMp4([{kind:'video',samples:[]}]),/complete/));
