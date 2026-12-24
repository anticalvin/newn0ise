const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{webcrypto}=require('node:crypto');
const {D,A}=vm.runInNewContext(['graph-model','curves','adjust','looks','lutlib','layerfx','procgraph','anim','document'].map(n=>fs.readFileSync(path.join(__dirname,'..',n+'.js'),'utf8')).join('\n')+'\n;({D:StudioDocument,A:StudioAnim})',{crypto:webcrypto,structuredClone,Buffer,document:{},console});
const plain=v=>JSON.parse(JSON.stringify(v));
const make=(layers,extra={})=>D.normalize({...plain(D.create('square',false)),duration:4,layers:layers.map(l=>plain(D.layer(l.type||'shape',l))),...extra},()=>{});
test('motion survives save and open; unknown or unsafe values are dropped',()=>{
  const d=make([{id:'a',anim:{in:{p:'pop',d:99,e:'nope'},out:{p:'typo'},loop:{p:'beat',beats:1e9},tracks:{x:[{t:1,v:5},{t:0,v:1e9},{t:1,v:7}],__proto__x:[{t:0,v:1}],'fx.n1.amt':[{t:0,v:3}]}}},{id:'b',anim:{in:{p:'letters'}}}],{bpm:1000});
  const a=plain(d.layers[0].anim);
  assert.deepEqual(a.in,{p:'pop',d:20,e:'spring'}); assert.equal(a.out,undefined); assert.equal(a.loop.beats,128);
  assert.deepEqual(a.tracks.x,[{t:0,v:20000,e:'inout'},{t:1,v:7,e:'inout'}]); assert.deepEqual(Object.keys(a.tracks).sort(),['fx.n1.amt','x']);
  assert.equal(d.layers[1].anim,undefined,'letter presets need text'); assert.equal(d.bpm,300);
});
test('entrances start hidden, settle exactly on the layer, and exits end hidden',()=>{
  for(const id of Object.keys(A.ins)){
    const l=D.layer('text',{x:10,y:20,start:1,dur:3}); l.anim=A.normalize({in:{p:id},out:{p:id}},'text'); const doc={duration:4,layers:[l]};
    const at=t=>A.pose(l,t,doc,1000), shown=p=>p.o>.01&&(!p.wipe||p.wipe[1]>.01)&&(!p.text||A.unitPose(p.text,0,5,100).o>.01);
    assert.ok(!shown(at(1)),id+' hidden at its start'); assert.equal(at(1+l.anim.in.d),null,id+' rests'); assert.ok(!shown(at(4)),id+' hidden at its end');
    const last=at(1+l.anim.in.d-.001); if(!last.wipe&&!last.text) assert.ok(Math.hypot(last.x,last.y)<6&&Math.abs(last.s-1)<.02&&Math.abs(last.r)<3,id+' lands without a jump');
  }
});
test('loops repeat on the beat grid',()=>{
  const l=D.layer('shape',{}); l.anim=A.normalize({loop:{p:'beat'}},'shape'); const doc={duration:8,bpm:120,beat0:.25,layers:[l]};
  assert.ok(Math.abs(A.pose(l,.25,doc,1000).s-A.pose(l,2.75,doc,1000).s)<1e-9); assert.ok(A.pose(l,.26,doc,1000).s>A.pose(l,.7,doc,1000).s);
});
test('tracks drive live values, bake without touching the original, and follow trims',()=>{
  const l=D.layer('shape',{id:'k',x:0,start:1,dur:3}); A.setKey(l,'x',1,0,'linear'); A.setKey(l,'x',3,100,'linear'); const doc={duration:4,time:2,layers:[l,D.layer('shape',{})]};
  A.applyAll(doc); assert.equal(l.x,50); const baked=A.bake(doc,3); assert.equal(baked.layers[0].x,100); assert.equal(l.x,50); assert.equal(baked.layers[1],doc.layers[1]);
  l.start=1.5; l.anim.offset=.5; A.applyAll(doc); assert.equal(l.x,50,'left trim keeps timing'); assert.deepEqual(plain(A.keyTimes(l)),[1,3]);
  A.dropKey(l,'x',1); A.dropKey(l,'x',3); assert.equal(l.anim,undefined);
});
test('changing a keyframed property writes a key at the playhead, and only then',()=>{
  const l=D.layer('shape',{id:'k',x:0,y:0}); A.setKey(l,'x',0,0); const before=plain([l]); l.x=40; l.y=9; assert.equal(A.autoKey(before,[l],1),1); assert.equal(l.anim.tracks.x.length,2); assert.equal(l.anim.tracks.y,undefined); assert.equal(A.autoKey(plain([l]),[l],2),0);
});
test('animate everything leaves the ground still and reports when it has settled',()=>{
  const d=make([{id:'t',type:'text',text:'Hi',y:-100},{id:'s',y:50}]); d.layers.push(D.layer('background',{id:'bg'}));
  for(const s of ['smooth','punchy','calm','playful','sharp']) assert.equal(A.auto(d,s),2); assert.throws(()=>A.auto(d,'x'),/Use smooth/);
  assert.equal(d.layers[2].anim,undefined); assert.ok(A.settled(d)>.4&&A.settled(d)<=d.duration);
});
test('a 3D model turns, tilts and zooms on the timeline without sharing its camera',()=>{
  const l=D.layer('scene',{id:'m',start:1,dur:2}); l.type='scene'; l.asset={format:'studio-mesh',camera:{azimuth:22,elevation:12,zoom:1}}; const doc={duration:4,time:2,layers:[l]},first=l.asset;
  assert.ok(A.turn(l,doc)); assert.equal(A.read(l,'cam.orbit'),202); assert.equal(first.camera.azimuth,22,'the earlier camera is untouched');
  const b=A.bake(doc,3); assert.equal(b.layers[0].asset.camera.azimuth,382); assert.equal(l.asset.camera.azimuth,202);
  A.turn(l,doc,-1); assert.deepEqual(plain(l.anim.tracks['cam.orbit'].map(k=>k.v)),[22,-338]);
  A.setKey(l,'cam.tilt',1,500); assert.equal(l.anim.tracks['cam.tilt'][0].v,89);
  const s=D.layer('shape',{}); assert.equal(A.turn(s,doc),false); assert.equal(A.read(s,'cam.orbit'),undefined);
});
