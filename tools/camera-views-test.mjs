import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readCameraPose,readCameraViews,cameraViewFileLabel,changeCameraViews,MAX_CAMERA_VIEWS} from '../src/camera-views.js';

const pose={p:[4,3,6],t:[0,1,0],fov:36,zoom:1.2,near:.03,far:180};
test('old active cameras get clear perspective defaults without changing their aim',()=>{
  assert.deepEqual(readCameraPose({p:pose.p,t:pose.t}),{p:pose.p,t:pose.t,fov:42,zoom:1,near:.05,far:200});
  assert.equal(readCameraPose({p:[6,0,Infinity],t:pose.t}),null);
  assert.equal(readCameraPose({p:pose.t,t:pose.t}),null);
});
test('save, update, rename and remove preserve independent stable view IDs',()=>{
  const first=changeCameraViews([],{type:'save',label:'Hero'},pose);
  assert.ok(first.ok);
  const id=first.items[0].id, second=changeCameraViews(first.items,{type:'save'},pose);
  assert.equal(second.label,'View 1');
  assert.notEqual(second.items[1].id,id);
  const p2={...pose,p:[-3,3,3]};
  const updated=changeCameraViews(second.items,{type:'replace',id},p2);
  assert.deepEqual(updated.items[0].pose,p2);
  assert.equal(updated.items[0].label,'Hero');
  assert.deepEqual(first.items[0].pose,pose);
  const renamed=changeCameraViews(updated.items,{type:'rename',id,label:'  Porch  plate '});
  assert.equal(renamed.items[0].label,'Porch plate');
  assert.equal(renamed.items[0].id,id);
  assert.equal(changeCameraViews(renamed.items,{type:'delete',id}).items.length,1);
});
test('bad imported view metadata does not poison good cameras or reassign valid IDs',()=>{
  const good={id:'hero-1',label:'Hero',pose};
  const result=readCameraViews([null,{},good,{...good,label:'Repeat duplicate'},
    {id:'other',label:'hERO',pose},{id:'../oops',label:'Traversal name',pose},
    {id:'bad',label:'Bad',pose:{p:[1,'2',3],t:[0,0,0]}}]);
  assert.deepEqual(result,[good]);
  result[0].pose.p[0]=99;
  assert.equal(good.pose.p[0],4);
});
test('duplicate labels and too many views are rejected instead of replacing an angle',()=>{
  const items=Array.from({length:MAX_CAMERA_VIEWS},(_,i)=>({id:'v_'+i,label:'View '+(i+1),pose}));
  assert.equal(changeCameraViews(items,{type:'save',label:'Extra'},pose).ok,false);
  assert.equal(changeCameraViews(items,{type:'rename',id:'v_0',label:'view 2'}).ok,false);
  assert.equal(changeCameraViews(items,{type:'rename',id:'v_0',label:''}).ok,false);
  assert.deepEqual(readCameraViews([...items,{id:'v_extra',label:'Extra',pose}]),items);
});

 test('PNG filename matches an actual saved pose only',()=>{
 const view=changeCameraViews([],{type:'save',label:'Mémo / Front'},pose);
 assert.equal(cameraViewFileLabel(view.items,pose),'memo-front');
 assert.equal(cameraViewFileLabel(view.items,{...pose,zoom:1.25}),'');
 assert.equal(cameraViewFileLabel(view.items,{...pose,p:[1,3,6]}),'');
});
