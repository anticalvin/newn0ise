import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Shell} from '../projects/templates/open-world/shell.js';

test('dashboard radio remains compact on automatic entry, expands only explicitly, exposes honest fallback',()=>{
 const elements=new Map(), q=s=>{if(!elements.has(s))elements.set(s,{hidden:false,textContent:'',attrs:{},setAttribute(k,v){this.attrs[k]=v;}});return elements.get(s);};
 let attempted=0;
 const radio={liveChoice:{name:'UCT Radio',url:'https://iframe.iono.fm/s/36'},station:{name:'Goldreef FM'},liveMode:'auto',liveFrame:null,liveFallback:false,
  checkLive(){},maybeAutoLive(){attempted++;this.liveFrame={};},label(){return 'UCT Radio · online player';},has(){return true;},quiet(){return false;}};
 const w={radio,active:true,ready:true,mode:'play',a:{ui:{}}}, shell=new Shell(w);
 shell.$={liveRadio:{hidden:false}};shell.q=q;
 shell.liveRadio(true);assert.equal(attempted,1);assert.ok(radio.liveFrame,'automatic selection still attaches provider');
 assert.equal(q('.z-live-panel').hidden,true,'automatic entry never expands the provider');
 assert.equal(q('.z-live-title').textContent,'UCT Radio');assert.equal(q('.z-live-state').textContent,'Live player · open');
 assert.equal(q('[data-z-live=player]').attrs['aria-expanded'],'false');
 shell.radioExpanded=true;shell.liveRadio();assert.equal(q('.z-live-panel').hidden,false);assert.match(q('.z-live-status').textContent,/if unavailable choose Offline music/i);assert.equal(q('[data-z-live=player]').attrs['aria-expanded'],'true');
 shell.radioPicker=true;shell.liveRadio();assert.equal(q('.z-live-panel').hidden,true,'station cards do not overlap expanded player');
 shell.radioPicker=false;radio.liveFallback=true;radio.liveFrame=null;shell.liveRadio();assert.equal(q('.z-live-title').textContent,'Goldreef FM');assert.equal(q('.z-live-state').textContent,'Offline music · tune');
 w.ready=false;shell.liveRadio();assert.equal(shell.$.liveRadio.hidden,true);assert.equal(q('.z-live-panel').hidden,true);
});
