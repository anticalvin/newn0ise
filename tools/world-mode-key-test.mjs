import test from 'node:test';
import assert from 'node:assert/strict';
import {streamedModeKey} from '../src/core/input.js';
test('Tab owns mode switching in the streamed world but not UI or modifiers',()=>{
 const w={active:true,ready:true,mode:'play',play:{},shell:{},a:{ui:{modalOpen:()=>false},map:{el:{classList:{contains:()=>false}}}}};
 const e={key:'Tab',target:{tagName:'CANVAS'}};
 assert.equal(streamedModeKey(e,w),true);
 w.mode='edit';assert.equal(streamedModeKey(e,w),true);
 for(const key of ['e','E','Enter'])assert.equal(streamedModeKey({...e,key},w),false);
 for(const mod of ['repeat','shiftKey','ctrlKey','metaKey','altKey'])assert.equal(streamedModeKey({...e,[mod]:true},w),false);
 for(const tagName of ['INPUT','TEXTAREA','SELECT','BUTTON','A','IFRAME'])assert.equal(streamedModeKey({...e,target:{tagName}},w),false);
 assert.equal(streamedModeKey({...e,target:{isContentEditable:true}},w),false);
 for(const name of ['paused','radioPicker']){w.shell[name]=true;assert.equal(streamedModeKey(e,w),false);w.shell[name]=false;}
 w.shell.computer={opened:true};assert.equal(streamedModeKey(e,w),false);w.shell.computer.opened=false;
 w.shell.tv={seated:true};assert.equal(streamedModeKey(e,w),false);w.shell.tv.seated=false;
 w.play.panel='shop';assert.equal(streamedModeKey(e,w),false);w.play.panel=null;
 w.prompting=()=>{};assert.equal(streamedModeKey(e,w),false);w.prompting=null;
 w.a.map.el.classList.contains=()=>true;assert.equal(streamedModeKey(e,w),false);
});
