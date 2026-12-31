import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {serve} from './neural-net/server.mjs';import {createRoom} from '../projects/templates/neural-net/room.js';import {GAMES,Cabinet} from '../projects/templates/neural-net/arcade.js';
import {ArcadeReplay,RANK_MAX_TICKS,packInput,unpackInput,validInput} from '../projects/templates/neural-net/arcade-replay.js';import {PROTOCOL} from '../projects/templates/neural-net/data.js';
const seed=12345,token=i=>i.toString(16).padStart(32,'0'),KEY=x=>x.repeat(32),input=[0,0,0],sleep=ms=>new Promise(r=>setTimeout(r,ms));
const start=(request='r1',cabinet='c3')=>({k:'arcade',op:'start',cabinet,consent:true,request});
test('all seven actual game rules are deterministic under quantized fixed tick input; unranked Cabinet unchanged',()=>{
 for(const game of Object.keys(GAMES)){const a=new ArcadeReplay(game,seed),b=new Cabinet(game);b.start();b.g=new GAMES[game].make(seed);b.acc=0;b.was=true;for(let i=0;i<600&&!a.over;i++){const q=packInput({x:Math.sin(i*.13),y:Math.cos(i*.11),a:i%12<5,b:i%37===0});assert.ok(validInput(q));assert.ok(a.step(q));b.step(1/60,unpackInput(q));}assert.equal(a.g.score,b.g.score);assert.equal(a.over,b.g.over);const state=x=>Object.fromEntries(Object.entries(x).filter(([,v])=>typeof v!=='function').map(([k,v])=>[k,k==='art'?{marks:v.marks,fallen:v.fallen,flashes:v.flashes}:v]));assert.deepEqual(state(a.g),state(b.g),game);}
 const c=new Cabinet('falling',500);c.start();assert.equal(c.best,500);assert.equal(c.phase,'play');assert.ok(!validInput([128,0,0])&&!validInput([0,0,4])&&!validInput([0,.1,0]));assert.deepEqual(unpackInput([127,-127,3]),{x:1,y:-1,a:true,b:true});
});
function fixture(){let now=1e6,n=0;const data=new Map(),store={get:k=>data.get(k),set:(k,v)=>data.set(k,structuredClone(v))};const room=createRoom({store,now:()=>now,rankRandom:()=>({seed,token:token(++n)}),rankOwner:k=>'hash:'+k});const v=(x)=>{const messages=[],id=room.join(m=>messages.push(m),{v:PROTOCOL,name:x,key:KEY(x),tab:'1'}),p=room.players.get(id);return {p,messages,send:m=>room.message(id,m),last:op=>messages.filter(x=>x.k==='arcade'&&x.op===op).at(-1),go(){p.sector='arcade';p.x=-9;p.z=-1.6;p.y=0;}}};return{room,data,v,advance:ms=>{now+=ms;room.step(.05);}};}
test('ranked room refuses wrong sector, distant touch, consent missing, fake score, out-of-range input, timing, replay, expiration and travel',()=>{
 const f=fixture(),a=f.v('a'),b=f.v('b');a.send(start());assert.match(a.last('error').why,/Visit/);a.go();a.p.x=0;a.send(start());assert.match(a.last('error').why,/Visit/);a.go();a.send({...start(),consent:false});assert.match(a.last('error').why,/consent/);
 a.send(start());let run=a.last('start');assert.ok(run.token);b.send({k:'arcade',op:'input',token:run.token,tick:0,frames:[input]});assert.match(b.last('error').why,/matching/);a.send({k:'arcade',op:'input',token:run.token,tick:0,frames:[input],score:999999});assert.match(a.last('error').why,/Invalid/);
 f.advance(5001);a.send(start('r2'));run=a.last('start');a.send({k:'arcade',op:'input',token:run.token,tick:0,frames:[[1,0,9]]});assert.match(a.last('error').why,/Invalid/);
 f.advance(5001);a.send(start('r3'));run=a.last('start');a.send({k:'arcade',op:'input',token:run.token,tick:0,frames:Array(60).fill(input)});a.send({k:'arcade',op:'input',token:run.token,tick:0,frames:[input]});assert.match(a.last('error').why,/Invalid/);
 f.advance(5001);a.send(start('r4'));run=a.last('start');a.send({k:'arcade',op:'input',token:run.token,tick:0,frames:Array(60).fill(input)});a.send({k:'arcade',op:'input',token:run.token,tick:60,frames:Array(60).fill(input)});assert.match(a.last('error').why,/timing/);
 f.advance(5001);a.send(start('r5'));f.advance(RANK_MAX_TICKS/60*1000+16000);assert.match(a.last('error').why,/expired/);
 f.advance(5001);a.send(start('r6'));run=a.last('start');a.p.sector='street';f.advance(20);assert.match(a.last('error').why,/left/);assert.equal(f.data.get('ranked-arcade:v1'),undefined);
});
test('hosted/solo room does not advertise ranked authority; ordinary local game allowed',()=>{const box=[],r=createRoom(),id=r.join(m=>box.push(m),{v:PROTOCOL,key:KEY('g')});assert.equal(box.find(x=>x.k==='welcome').rankedArcade,false);r.message(id,start());assert.ok(!box.some(x=>x.k==='arcade'));});
async function client(server,x){
 const box=[],ws=new WebSocket(server.url);ws.addEventListener('message',e=>box.push(JSON.parse(e.data)));await new Promise((res,rej)=>{ws.addEventListener('open',res,{once:true});ws.addEventListener('error',rej,{once:true});});
 const send=m=>ws.send(JSON.stringify(m));const wait=async(fn,from=0,ms=4000)=>{let end=Date.now()+ms;while(Date.now()<end){const q=box.slice(from).find(fn);if(q)return q;await sleep(20);}throw Error('wait '+JSON.stringify(box.slice(-8)));};
 send({k:'hello',v:PROTOCOL,key:KEY(x),name:'Rank-'+x,tab:'1'});const welcome=await wait(m=>m.k==='welcome');return {ws,box,send,wait,welcome};
}
async function cabinet(c){let n=c.box.length;c.send({k:'dial',to:'arcade'});const at=await c.wait(m=>m.k==='travel'&&m.sector==='arcade',n);let x=at.x,z=at.z,dx=-9-x,dz=-1.6-z,d=Math.hypot(dx,dz),N=Math.ceil(d/2);
 for(let i=1;i<=N;i++){c.send({k:'move',epoch:at.epoch,x:x+dx*i/N,z:z+dz*i/N,y:0,yaw:0});await sleep(240);}
 return at;
}
test('two independent native WebSocket visitors: completed replay score shared, reconnect persistence, forget removes row', {timeout:35000}, async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'ranked-nn-')),data=path.join(dir,'room.json');const s=await serve({port:0,data,files:false,quiet:true});let a,b;
 try{[a,b]=await Promise.all([client(s,'a'),client(s,'b')]);assert.equal(a.welcome.rankedArcade,true);assert.equal(b.welcome.rankedArcade,true);
 await Promise.all([cabinet(a),cabinet(b)]);
 let mark=a.box.length;a.send(start('native1'));const issued=await a.wait(m=>m.k==='arcade'&&m.op==='start',mark);const r=new ArcadeReplay(issued.game,issued.seed);let frames=[],sent=0;
 b.send({k:'arcade',op:'board',cabinet:'c3'});await b.wait(m=>m.k==='arcade'&&m.op==='board'&&m.game==='falling');
 const t=Date.now();while(!r.over){r.step(input);frames.push(input);if(frames.length===30||r.over){await sleep(Math.max(0,t+r.tick*1000/60-Date.now()));a.send({k:'arcade',op:'input',token:issued.token,tick:sent,frames});sent+=frames.length;frames=[];}}
 const result=await a.wait(m=>m.k==='arcade'&&m.op==='result',mark);assert.equal(result.score,r.score);assert.ok(result.score>0&&result.saved);
 const board=await b.wait(m=>m.k==='arcade'&&m.op==='board'&&m.rows.some(x=>x.alias==='Rank-a'));assert.deepEqual(board.rows,[{alias:'Rank-a',score:r.score}]);assert.ok(!JSON.stringify(board).includes(KEY('a')));
 b.ws.close();await sleep(100);b=await client(s,'b');await cabinet(b);b.send({k:'arcade',op:'board',cabinet:'c3'});const re=await b.wait(m=>m.k==='arcade'&&m.op==='board');assert.deepEqual(re.rows,board.rows);
 await sleep(1000);const saved=JSON.parse(await fs.readFile(data,'utf8'))['ranked-arcade:v1'];assert.equal(saved.falling[0].score,r.score);assert.notEqual(saved.falling[0].owner,KEY('a'));
 mark=b.box.length;a.send({k:'forget'});const empty=await b.wait(m=>m.k==='arcade'&&m.op==='board'&&m.game==='falling'&&m.rows.length===0,mark);assert.deepEqual(empty.rows,[]);await sleep(1000);assert.deepEqual(JSON.parse(await fs.readFile(data,'utf8'))['ranked-arcade:v1'].falling,[]);
 console.log('native ranked Falling Up',r.tick,'ticks, score',r.score,'published and erased');
 }finally{a?.ws.close();b?.ws.close();await s.close();await fs.rm(dir,{recursive:true,force:true});}
});
