import test from 'node:test';
import assert from 'node:assert/strict';
import {AVATARS,PROTOCOL,LIMITS} from '../projects/templates/neural-net/data.js';
import {bodyChoices,choiceAvatar,choiceInfo,wireHumanLook,isHumanPreset} from '../projects/templates/neural-net/human-choice.js';
import {cleanLook,createRoom} from '../projects/templates/neural-net/room.js';
import {DEFAULT} from '../src/human.js';

test('each user selector contains one Human while every legacy protocol body remains',()=>{
 const people=Object.keys(AVATARS).filter(isHumanPreset),others=Object.keys(AVATARS).filter(k=>!isHumanPreset(k));
 assert.ok(people.includes('suit')&&people.includes('casual')&&people.includes('mine'));
 for(const look of [null,DEFAULT]){
  const choices=bodyChoices(look);assert.equal(choices.filter(isHumanPreset).length,1);assert.equal(choices.length,others.length+1);assert.deepEqual(choices.slice(1),others);
  for(const k of people){assert.equal(choiceAvatar(k,look),look?'mine':'human');assert.equal(choiceInfo(k,look).name,'Human');}
 }
});
test('wire appearance remains safe and bounded without modifying the actual local character',()=>{
 const look=structuredClone(DEFAULT);look.top={style:'cut_tee_crew',color:'#af44e1'};look.bottom={style:'cut_jeans_faded',color:'#124e6b'};look.decal={img:'data:image/png;base64,'+'A'.repeat(9000)};look.detail=Object.fromEntries(Array.from({length:600},(_,i)=>['nose/test-'+i,.123456]));
 const before=JSON.stringify(look),wire=wireHumanLook(look);assert.equal(JSON.stringify(look),before);assert.ok(cleanLook(wire));assert.ok(JSON.stringify(wire).length<=LIMITS.look);assert.equal(wire.top.style,'cut_tee_crew');assert.equal(wire.bottom.color,'#124e6b');assert.ok(!wire.decal);assert.equal(wire.base,look.base);
});
test('legacy saved/remote player IDs remain valid and a canonical human is accepted without altering other identities',()=>{
 const mem=new Map(),old='test-old-identity-1',mine='test-new-identity-1',seen=[],other=[];mem.set('p:'+old,{name:'Legacy',avatar:'suit',items:[],seen:[]});
 const r=createRoom({store:{get:k=>mem.get(k),set:(k,v)=>mem.set(k,v)}});
 r.join(m=>other.push(m),{v:PROTOCOL,key:old,tab:'one'});
 const canon=wireHumanLook(DEFAULT);r.join(m=>seen.push(m),{v:PROTOCOL,key:mine,tab:'two',avatar:'mine',look:canon,name:'Saved'});
 const roster=seen.filter(m=>m.k==='roster').at(-1).players;
 assert.ok(roster.some(p=>p.name==='Legacy'&&p.avatar==='suit'));assert.ok(roster.some(p=>p.name==='Saved'&&p.avatar==='mine'));
 assert.equal(mem.get('p:'+old).avatar,'suit');
});
