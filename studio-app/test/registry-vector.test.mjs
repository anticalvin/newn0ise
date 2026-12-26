import test from 'node:test';
import assert from 'node:assert/strict';
import {Registry} from '../../tools/design/studio.mjs';
const S = (id,shape,x,y,width,height,o = {}) => ({tool:'shape.add',args:{id,shape,x,y,width,height,fill:'#ff3b30',...o}});
const run = (cmds,from = Registry.blank(1000,1000)) => Registry.run(from,cmds);
const layer = (r,id) => r.project.layers.find(l => l.id === id);
const two = [S('aa','ellipse',400,500,300,300),S('bb','rectangle',600,500,300,300,{fill:'#4c7dff'})];
test('live shapes keep their numbers through a save',() => { const r = run([S('st','star',500,500,300,300),{tool:'shape.edit',args:{layer:'st',sides:9,inner:60,corner:6}}]), again = Registry.normalize(r.project); assert.deepEqual({...again.layers[0].geo},{sides:9,inner:60,corner:6}); assert.throws(() => run([S('rr','ring',500,500,300,300),{tool:'shape.edit',args:{layer:'rr',sides:4}}]),/no "sides"/); });
test('pathfinder keeps the right look and place in the stack',() => {
  const u = run([...two,{tool:'path.combine',args:{layers:['aa','bb'],op:'unite'}}]); assert.equal(u.project.layers.length,2); assert.equal(u.project.layers[0].fill,'#4c7dff');
  const s = run([...two,{tool:'path.combine',args:{layers:['aa','bb'],op:'subtract',keep:true}}]); assert.equal(s.project.layers.length,4); assert.equal(s.project.layers[0].fill,'#ff3b30');
  const d = run([...two,{tool:'path.combine',args:{layers:['aa','bb'],op:'divide'}}]); assert.equal(d.results[2].pieces,3); assert.equal(new Set(d.project.layers.map(l => l.id)).size,4);
  assert.throws(() => run([S('aa','ellipse',100,100,50,50),S('bb','ellipse',800,800,50,50),{tool:'path.combine',args:{layers:['aa','bb'],op:'intersect'}}]),/do not overlap/);
});
test('offset, outline, cut, simplify, release',() => {
  const r = run([...two,{tool:'path.offset',args:{layer:'aa',distance:20,copy:true}},{tool:'stroke.set',args:{layer:'bb',color:'#ffffff',width:12,align:'inside'}},{tool:'path.outline',args:{layer:'bb'}},{tool:'path.cut',args:{layers:['aa'],x1:0,y1:500,x2:1000,y2:500}}]);
  assert.equal(r.project.layers.filter(l => l.type === 'path').length,5); assert.equal(layer(r,'bb').strokeWidth,0);
  assert.throws(() => run([...two,{tool:'path.offset',args:{layer:'aa',distance:-400}}]),/leaves nothing/);
  const p = run([{tool:'path.add',args:{id:'pp',d:'M0 0H100V100H0Z M200 0H300V100H200Z'}},{tool:'path.release',args:{layer:'pp'}}]); assert.equal(p.results[1].changed.length,2);
});
test('drawn paths land where the data says, and join',() => { const r = run([{tool:'path.add',args:{id:'pp',d:'M100 200 L300 200 L300 400 L100 400 Z',fill:'#ffffff'}}]), l = layer(r,'pp'); assert.deepEqual([l.x,l.y],[-300,-200]); const j = run([{tool:'path.add',args:{id:'p1',d:'M0 0L100 0'}},{tool:'path.add',args:{id:'p2',d:'M200 0L100 0'}},{tool:'path.join',args:{layers:['p1','p2']}}]); assert.equal(j.project.layers[0].points.length,3); assert.throws(() => run([{tool:'path.add',args:{d:'hello'}}])); });
test('fills, colours, repeat, blend, flip, type and spacing',() => {
  const r = run([...two,{tool:'paint.set',args:{layer:'aa',kind:'linear',colors:['#ff0000','#00ff00','#0000ff'],angle:30}},{tool:'paint.set',args:{layer:'bb',kind:'pattern',pattern:'dots',color:'#000000',back:'#ffffff',size:20}},{tool:'color.replace',args:{from:'#00ff00',to:'#ffffff'}},{tool:'layer.flip',args:{layer:'aa',axis:'horizontal',skewX:10}},
    {tool:'text.add',args:{id:'tt',text:'around'}},{tool:'text.path',args:{layer:'tt',kind:'path',path:'aa'}},{tool:'text.format',args:{layer:'tt',italic:true,case:'upper'}},{tool:'path.blend',args:{from:'aa',to:'bb',steps:4}},{tool:'layer.repeat',args:{layer:'tt',kind:'radial',count:6,radius:100}}]);
  assert.equal(layer(r,'aa').paint.stops[1].color,'#ffffff'); assert.equal(layer(r,'bb').paint.pattern,'dots'); assert.equal(layer(r,'aa').flipX,true); assert.equal(layer(r,'tt').flow.points.length,4); assert.equal(r.project.layers.length,3+1+4+5); assert.equal(new Set(r.project.layers.map(l => l.id)).size,13);
  const g = run([S('a1','rectangle',100,100,100,100),S('a2','rectangle',260,300,200,50),S('a3','rectangle',900,500,100,100),{tool:'layer.arrange',args:{layers:['a1','a2','a3'],to:'gaps-across'}},{tool:'layer.arrange',args:{layers:['a1','a2','a3'],to:'top'}}]); assert.equal(layer(g,'a2').x+500,500); assert.equal(layer(g,'a2').y,-425);
});
test('old projects are untouched',() => { const p = Registry.blank(400,400); const r = Registry.run(p,[S('aa','rectangle',200,200,100,100)]); assert.ok(!['geo','line','paint','flow','flipX','skewX','italic','boxWidth'].some(k => k in layer(r,'aa'))); });
