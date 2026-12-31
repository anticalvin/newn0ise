import {GAMES} from './arcade.js';
import {RANK_VERSION,RANK_CHUNK,RANK_MAX_TICKS,packInput,unpackInput} from './arcade-replay.js';
const node=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
/** Optional native shared score panel. The ordinary Cabinet still owns solo
 * simulation, sound, drawing and local best. Only an expressly ranked game
 * records quantized input and publishes a server-derived score. */
export class RankedCabinetUI {
 constructor(hud,q,card,row,cabinet){
  this.hud=hud;this.g=hud.g;this.q=q;this.cabinet=cabinet;this.c=q.c;
  this.panel=node('section','');this.panel.className='nn-ranked';this.panel.style.cssText='max-height:10rem;overflow:auto;text-align:left;';
  this.status=node('p','');this.status.setAttribute('role','status');this.status.style.cssText='font-size:12px;line-height:1.3;margin:5px 0;';
  this.board=node('ol','');this.board.style.cssText='font:12px ui-monospace,monospace;line-height:1.5;margin:4px 0;padding-left:24px;';
  this.button=node('button','Ranked Start');this.button.type='button';this.button.className='go';this.button.addEventListener('click',e=>{e.stopPropagation();this.request();});
  this.available=!!cabinet&&this.g.net.rankedArcade===true&&this.g.link==='up'&&!this.g.privateWorld;
  if(this.available){card.querySelector('canvas').style.width='min(700px,90vw,max(220px,calc((100dvh - 365px)*1.333)))';row.append(this.button);this.panel.append(node('strong','Shared cabinet scores'),this.status,this.board);this.status.textContent='Ranked Start publishes your displayed name and completed score to this native room. Arcade B / controller Y selects Ranked; A starts.';this.board.append(node('li','Loading scores…'));this.send({op:'board',cabinet});}
  else {this.panel.append(this.status);this.status.textContent=this.g.net.homes?'Shared rankings need the native room server; hosted Line is local scores only.':'Local scores only. Connect to a native room server for shared rankings.';}
  card.append(this.panel);
 }
 send(m){this.g.net.send({k:'arcade',...m});}
 request(){
  if(!this.available||this.pending||this.run||this.c.phase==='play'||this.g.link!=='up'||this.g.net.rankedArcade!==true)return;
  this.pending=true;this.requestId=Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');this.wait=performance.now();this.button.disabled=true;this.status.textContent='Requesting a ranked seed. Your displayed name and score will be public on this cabinet.';this.send({op:'start',cabinet:this.cabinet,consent:true,request:this.requestId});
 }
 start(m){
  if(!this.pending||m.request!==this.requestId||m.version!==RANK_VERSION||m.game!==this.c.id||m.cabinet!==this.cabinet||typeof m.token!=='string'||!Number.isInteger(m.seed)||m.seed<1)return;
  this.pending=false;this.c.start();this.c.g=new GAMES[m.game].make(m.seed);this.c.acc=0;this.c.age=0;this.c.was=true;
  this.run={token:m.token,tick:0,frames:[],sent:0};const run=this.run,g=this.c.g,step=g.step;
  // Listen to each actual fixed Cabinet tick, not to frame timing or a second
  // simulator. Quantization takes place before Cabinet derives the A edge.
  g.step=(dt,input)=>{step.call(g,dt,input);if(this.run===run&&!run.finishing){run.frames.push(packInput(input));run.tick++;if(run.frames.length>=RANK_CHUNK)this.flush();}};
  this.status.textContent='Ranked run · '+String(m.alias||'Visitor')+' · finish the game to publish.';this.g.sound.play('bell');this.button.blur();this.q.go.blur();
 }
 flush(){const run=this.run;if(!run||!run.frames.length)return;const frames=run.frames;run.frames=[];this.send({op:'input',token:run.token,tick:run.sent,frames});run.sent+=frames.length;}
 onInput(i){return this.run&&!this.run.finishing?unpackInput(packInput(i)):i;}
 afterStep(was){
  if(this.pending&&performance.now()-this.wait>6000){this.send({op:'cancel',request:this.requestId});this.pending=false;this.button.disabled=false;this.status.textContent='No ranked response. Try again or play locally.';}
  const run=this.run;
  if(run&&(!this.g.net.rankedArcade||this.g.link!=='up'||this.g.sector!=='arcade'))this.fallback('Connection ended; this score is local only.');
  else if(run&&!run.finishing&&was==='play'&&this.c.phase==='results'){this.flush();run.finishing=true;run.ended=performance.now();this.status.textContent='Verifying completed run on the server…';}
  else if(run&&!run.finishing&&run.tick>=RANK_MAX_TICKS){this.fallback('Ranked time cap reached; local score only.');}
  else if(run?.finishing&&performance.now()-run.ended>6000){this.fallback('No server confirmation; local score only.');}
  if(this.available){this.button.hidden=this.c.phase==='play';this.button.disabled=!!(this.pending||this.run||this.g.link!=='up');}
 }
 fallback(text){const r=this.run;if(r)this.send({op:'cancel',token:r.token});this.run=null;this.pending=false;this.status.textContent=text;this.button.disabled=false;}
 close(){if(this.available){if(this.run)this.send({op:'cancel',token:this.run.token});else if(this.pending)this.send({op:'cancel',request:this.requestId});this.run=null;this.pending=false;}}
 receive(m){
  if(!this.available)return;
  if(m.op==='board'&&m.game===this.c.id){this.board.replaceChildren();if(!m.rows?.length)this.board.append(node('li','No completed ranked scores yet.'));else for(const row of m.rows.slice(0,20)){const li=node('li',String(row.alias)+' · '+String(row.score));this.board.append(li);}return;}
  if(m.op==='start'){this.start(m);return;}
  if(m.op==='error'&&(this.pending||this.run&&m.token===this.run.token)){this.fallback(String(m.why||'Ranked attempt ended.'));return;}
  if(m.op==='result'&&this.run&&m.token===this.run.token&&m.game===this.c.id){this.run=null;this.pending=false;this.button.disabled=false;this.status.textContent='Verified score '+m.score+(m.rank?' · rank '+m.rank:' · outside the top 20')+(m.saved?' · saved to shared board':m.rank?' · previous best preserved':'')+'.';}
 }
}
