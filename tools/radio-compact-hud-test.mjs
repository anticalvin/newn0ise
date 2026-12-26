import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Shell} from '../projects/templates/open-world/shell.js';

test('dashboard and on-foot radio stay compact, expand only explicitly and never show offline music',()=>{
 const elements=new Map(), q=s=>{if(!elements.has(s))elements.set(s,{hidden:false,textContent:'',attrs:{},setAttribute(k,v){this.attrs[k]=v;}});return elements.get(s);};
 let attempted=0;
 const radio={liveChoice:null,station:null,liveMode:'off',liveFrame:null,liveFallback:false,
  checkLive(){},maybeAutoLive(){attempted++;},label(){return 'Radio off';},has(){return true;},quiet(){return false;}};
 const w={radio,active:true,ready:true,mode:'play',driving:false,a:{ui:{}}}, shell=new Shell(w);
 shell.$={liveRadio:{hidden:false}};shell.q=q;
 shell.liveRadio(true);assert.equal(attempted,0);assert.equal(shell.$.liveRadio.hidden,false);
 assert.equal(q('.z-live-panel').hidden,true);assert.equal(q('.z-live-title').textContent,'Radio off');
 radio.liveChoice={name:'UCT Radio',url:'https://iframe.iono.fm/s/36'};radio.liveFrame={};radio.liveMode='live';radio.heard=false;
 shell.liveRadio();assert.equal(q('.z-live-title').textContent,'UCT Radio');assert.equal(q('.z-live-state').textContent,'Press Play to go online');
 shell.radioExpanded=true;shell.liveRadio();assert.equal(q('.z-live-panel').hidden,false);assert.match(q('.z-live-status').textContent,/official player/i);
 shell.radioPicker=true;shell.liveRadio();assert.equal(q('.z-live-panel').hidden,true);
 shell.radioPicker=false;radio.liveFallback=true;radio.liveFrame=null;shell.liveRadio();assert.equal(q('.z-live-title').textContent,'UCT Radio');assert.match(q('.z-live-state').textContent,/Disconnected/);assert.match(q('.z-live-status').textContent,/Radio is silent/);
 w.home={visit:true};shell.liveRadio();assert.equal(shell.$.liveRadio.hidden,false);
 w.ready=false;shell.liveRadio();assert.equal(shell.$.liveRadio.hidden,true);assert.equal(q('.z-live-panel').hidden,true);
});
