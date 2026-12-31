import test from 'node:test';import assert from 'node:assert/strict';
import {checkCreatorBody,savedCreatorBody,writeBlankHandoff,readBlankHandoff,BLANK_HANDOFF} from '../src/core/creator-body.js';
const storage=()=>{const m=new Map();return{setItem:(k,v)=>m.set(k,String(v)),getItem:k=>m.get(k)||null,removeItem:k=>m.delete(k)}};
const character={format:'n0character',version:3,look:{stature:173,skinTex:'young_african_female',eye:'#785634'}};
test('scene creator body selection is a detached exact look; legacy remains absent',()=>{
 assert.equal(checkCreatorBody(null),null);assert.deepEqual(checkCreatorBody({mode:'basic',version:1}),{version:1,mode:'basic'});
 const input={version:1,mode:'human',character:structuredClone(character)},body=checkCreatorBody(input);input.character.look.stature=190;assert.equal(body.character.look.stature,173);
 assert.throws(()=>checkCreatorBody({version:1,mode:'human',character:{format:'n0character',version:4,look:{}}}));
 assert.throws(()=>checkCreatorBody({version:1,mode:'human',character:{format:'n0character',version:3,look:[]}}));
});
test('sent character and new builder return do not mutate each other',()=>{
 const L=storage(),S=storage();L.setItem('n0.core.character',JSON.stringify(character));
 const from=savedCreatorBody(L);const selected={...character,look:{...character.look,stature:180}};
 writeBlankHandoff(S,selected);const handoff=readBlankHandoff(S);assert.equal(handoff.character.look.stature,180);assert.equal(from.character.look.stature,173);
 assert.equal(savedCreatorBody(L).character.look.stature,173);
 assert.equal(readBlankHandoff(S,Date.now()+3600001),null);S.removeItem(BLANK_HANDOFF);assert.equal(readBlankHandoff(S),null);
 L.setItem('n0.core.character','bad');assert.equal(savedCreatorBody(L),null);
});
import {pinWorkspace,workspaceKey,workspaceKeys,workspaceScope,lockWorkspace} from '../src/core/creator-workspace.js';
test('guest and two account keyspaces never alias, locked account cannot read or write',()=>{
 const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
 pinWorkspace(null);const guest=workspaceKey('project:x');pinWorkspace(A);const a=workspaceKey('project:x');pinWorkspace(B);const b=workspaceKey('project:x');
 assert.equal(new Set([guest,a,b]).size,3);assert.deepEqual(workspaceKeys([a,b,guest]),['project:x']);pinWorkspace(A);assert.deepEqual(workspaceKeys([a,b,guest]),['project:x']);lockWorkspace();assert.equal(workspaceScope().locked,true);assert.throws(()=>workspaceKey('project:x'));assert.throws(()=>workspaceKeys([a,b,guest]));pinWorkspace(null);assert.deepEqual(workspaceKeys([a,b,guest]),['project:x']);assert.equal(workspaceKey('project:x'),guest);
});
