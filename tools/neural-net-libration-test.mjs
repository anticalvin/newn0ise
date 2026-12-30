import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve,dial} from '../projects/templates/neural-net/worlds.js';
import {createRoom} from '../projects/templates/neural-net/room.js';
import {PROTOCOL} from '../projects/templates/neural-net/data.js';
import {LIBRATION,LIBRATION_ACCESS,LIBRATION_RETURN,librationRampPoints} from '../projects/templates/neural-net/libration.js';
import {locomotionLaw} from '../projects/templates/neural-net/locomotion.js';
test('Second Moon keeps existing address/links/law; low gravity opens an optional rising route, walking ramp grade is gentle',()=>{
 const w=resolve('moon');assert.equal(dial('CH 14'),'moon');assert.deepEqual(w.anchors.start,[0,34,Math.PI]);assert.deepEqual(w.links.back.to,['railway','moon']);assert.deepEqual(w.links.tv.to,['garden','tv']);assert.deepEqual(w.links.ladder.to,['still','start']);assert.equal(w.laws.g,.18);
 const low=locomotionLaw(w.laws),normal=locomotionLaw({...w.laws,g:1});
 const jump=4.6*low.jump,lowHeight=jump*jump/(2*low.gravity),normalHeight=jump*jump/(2*normal.gravity);
 for(let i=0;i<LIBRATION.length-1;i++){const a=LIBRATION[i],b=LIBRATION[i+1],rise=b.y-a.y,gap=Math.hypot(a.x-b.x,a.z-b.z)-a.r-b.r;assert.ok(rise>normalHeight+.3&&rise<lowHeight-.4);assert.ok(gap>3&&gap<8);}
 for(const r of [LIBRATION_ACCESS,LIBRATION_RETURN]){const pts=librationRampPoints(r);for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];assert.ok(Math.abs(a[1]-b[1])/Math.hypot(a[0]-b[0],a[2]-b[2])<.43,'continuous gentle grade');}}
});
test('new note and seat are rejected from crater beneath; elevated visitor can discover and sit without save-state modification',()=>{
 const room=createRoom(),inbox=[],id=room.join(m=>inbox.push(m),{v:PROTOCOL,name:'Reader'}),p=room.players.get(id),send=m=>room.message(id,m);
 send({k:'dial',to:'moon'});for(let i=0;i<60;i++)room.step(1/60);assert.equal(p.sector,'moon');
 const w=resolve('moon'),n=w.things.librationSurvey,s=w.things.librationSeat;
 p.x=n.at[0];p.z=n.at[1];p.y=.3;send({k:'use',id:'librationSurvey'});assert.ok(!inbox.some(m=>m.k==='note'&&m.text===n.note));
 p.y=8.6;send({k:'use',id:'librationSurvey'});assert.ok(inbox.some(m=>m.k==='note'&&m.text===n.note));
 p.x=s.at[0];p.z=s.at[1];p.y=.2;send({k:'use',id:'librationSeat'});assert.notEqual(p.seat,'librationSeat');
 p.y=8.6;send({k:'use',id:'librationSeat'});assert.equal(p.seat,'librationSeat');assert.deepEqual(p.items,[]);
});
