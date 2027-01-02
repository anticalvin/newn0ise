import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HomeComputer,DESKTOP_APPS} from '../projects/templates/open-world/home-computer.js';
import {Belongings} from '../projects/templates/open-world/belongings.js';
import {OUTFITS} from '../projects/templates/open-world/daily-rules.js';

test('Bree computer uses the existing owned items, actual market listing and cancel, and existing game actions',()=>{
  const events=[],life={data:{me:{fuel:.7,outfit:-1}},brief:()=>({name:'Deliver <parcel>',text:'Go to <street>'}),save:()=>events.push('life.save'),act:a=>events.push('life:'+a)};
  const w={active:true,ready:true,mode:'play',home:{},play:{record:{credits:1234}},walker:{vx:1,vz:1},brawl:{held:true},say:t=>events.push(t),a:{env:{p:{time:15.5}},player:{hp:98},input:{keys:new Set(['w'])},ui:{modalOpen:()=>false},map:{toggle:()=>events.push('map')},fx:{sound:true}},life,save:()=>{events.push('world.save');return true;}};
  const d=life.daily={w,l:life,me:life.data.me,wear:i=>{d.me.outfit=i;events.push('wear:'+i);},music:on=>{d.beat=on;events.push('music:'+on);}};
  const own=d.own=new Belongings(d), shell=w.shell={w,paused:false,el:{},page:(t,preview)=>{assert.equal(preview,true);return t;}};
  const c=new HomeComputer(shell);
  assert.equal(c.allowed(),true); assert.equal(DESKTOP_APPS.length,12);assert.ok(DESKTOP_APPS.some(a=>a[0]==='messages'));assert.ok(DESKTOP_APPS.some(a=>a[0]==='operations'));
  const i=own.g.add('radio',{at:'bag'}); assert.ok(i);
  c.opened=true; c.el={hidden:false}; c.show=app=>{c.app=app;return true;}; c.status={textContent:''};
  assert.match(c.content('home'),/Deliver &lt;parcel&gt;/);
  assert.match(c.content('market'),/View item/);
  c.act('own:pick:'+i.id); assert.equal(own.pick,i.id); c.act('own:sell:'+i.id); const list=own.g.active(); assert.equal(list.length,1); assert.equal(own.g.get(i.id).at,'market');
  assert.match(c.content('market'),/Cancel listing/); c.act('own:cancel:'+list[0].id); assert.equal(own.g.active().length,0); assert.equal(own.g.get(i.id).at,'bag');
  assert.equal(c.content('missions'),'missions');
  c.act('wear:0'); assert.equal(d.me.outfit,0); assert.ok(OUTFITS[0]);
  c.act('music'); assert.equal(d.beat,true);
  c.act('save'); assert.equal(c.status.textContent,'Game saved locally'); assert.ok(events.includes('world.save'));
  w.save=()=>false; c.act('save'); assert.match(c.status.textContent,/unavailable/);
  c.close(false); assert.equal(c.opened,false); assert.equal(w.a.input.keys.size,0); assert.equal(w.walker.vx,0);
  w.home=null;assert.equal(c.allowed(),false);
});
