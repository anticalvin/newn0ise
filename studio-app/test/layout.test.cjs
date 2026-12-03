const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const L = runInNewContext(readFileSync(join(__dirname,'..','layout.js'),'utf8')+'\nStudioLayout');
const plain = v => JSON.parse(JSON.stringify(v));
const d = () => plain(L.defaultLayout());
const placed = l => plain(L.placed(l));
const shape = l => plain([L.EDGES.map(e => l.edges[e].groups.map(g => g.tabs.join('+'))),l.hidden]);

test('default layout is Layers left, Inspector right, nothing hidden',() => {
  assert.deepEqual(shape(d()),[[['layers'],['inspector']],[]]);
  assert.equal(L.validate(d()).problems.length,0);
});
test('move Layers left, tab Inspector beside it',() => {
  let l = L.move(d(),'inspector',{kind:'tab',with:'layers'});
  assert.deepEqual(shape(l),[[['layers+inspector'],[]],[]]);
  assert.equal(plain(l).edges.left.groups[0].active,'inspector');
  assert.equal(plain(l).edges.right.groups.length,0);
});
test('dock to the other edge, stack, reorder, pull out',() => {
  let l = L.move(d(),'layers',{kind:'edge',edge:'right',at:'start'});
  assert.deepEqual(shape(l)[0],[[],['layers','inspector']]);
  l = L.move(l,'layers',{kind:'tab',with:'inspector'});
  assert.deepEqual(shape(l)[0],[[],['inspector+layers']]);
  l = L.move(l,'layers',{kind:'reorder',with:'inspector',side:'before'});
  assert.deepEqual(shape(l)[0],[[],['layers+inspector']]);
  l = L.move(l,'layers',{kind:'split',with:'layers',side:'below'});
  assert.deepEqual(shape(l)[0],[[],['inspector','layers']]);
});
test('a lone panel dropped on itself, or an unknown target, changes nothing',() => {
  const l = d();
  assert.equal(L.move(l,'layers',{kind:'tab',with:'layers'}),l);
  assert.equal(L.move(l,'layers',{kind:'split',with:'layers',side:'below'}),l);
  assert.equal(L.move(l,'layers',{kind:'tab',with:'nope'}),l);
  assert.equal(L.move(l,'nope',{kind:'edge',edge:'left'}),l);
});
test('hide and reopen restore the previous spot',() => {
  let l = L.move(d(),'inspector',{kind:'tab',with:'layers'});
  l = L.hide(l,'inspector');
  assert.deepEqual(shape(l),[[['layers'],[]],['inspector']]);
  l = L.show(l,'inspector');
  assert.deepEqual(shape(l)[0],[['layers+inspector'],[]]);
  let m = L.hide(d(),'layers'); assert.deepEqual(shape(m)[0],[[],['inspector']]);
  m = L.hide(m,'inspector'); m = L.show(m,'inspector'); m = L.show(m,'layers');
  assert.deepEqual(shape(m),[[['layers'],['inspector']],[]]);
});
test('hiding every panel is allowed and reopening works from nothing',() => {
  let l = L.hide(L.hide(d(),'layers'),'inspector');
  assert.equal(placed(l).length,0);
  l = L.show(l,'layers'); assert.deepEqual(placed(l),['layers']);
});
test('resize clamps',() => {
  assert.equal(plain(L.resizeEdge(d(),'left',5000)).edges.left.size,L.SIZE.max);
  assert.equal(plain(L.resizeEdge(d(),'left',1)).edges.left.size,L.SIZE.min);
  assert.equal(plain(L.resizeEdge(d(),'left',NaN)).edges.left.size,L.SIZE.left);
  const l = L.move(d(),'layers',{kind:'edge',edge:'right',at:'start'});
  const r = plain(L.resizeGroups(l,'right',0,.9)).edges.right.groups;
  assert.ok(r[1].weight >= .15 && Math.abs(r[0].weight+r[1].weight-2) < 1e-6);
});
test('old, invalid and hostile layouts fall back to something usable',() => {
  for (const bad of [null,undefined,'x',7,[],{},{version:99},{version:1,edges:7},{version:1,edges:{left:{size:'wide',groups:'no'},right:null},hidden:'x'}]) {
    const {layout} = L.validate(bad);
    assert.deepEqual(placed(layout).sort(),['inspector','layers'],JSON.stringify(bad));
  }
  const v = L.validate({version:1,edges:{left:{size:-4,groups:[{tabs:['layers','ghost','layers'],active:'ghost',weight:-3}]},right:{size:1e9,groups:[{tabs:[]}]}},hidden:['layers','nope']});
  assert.deepEqual(shape(v.layout),[[['layers'],['inspector']],[]]);   /* ghost dropped, duplicate dropped, inspector restored at home, hidden entry ignored since placed */
  assert.equal(v.layout.edges.left.size,L.SIZE.min); assert.equal(v.layout.edges.right.size,L.SIZE.max);
  assert.equal(v.layout.edges.left.groups[0].weight,.15);
  assert.ok(v.problems.length > 0);
});
test('moves() lists menu choices equal to drag targets and every one applies',() => {
  const l = d(), ms = L.moves(l,'layers');
  assert.ok(ms.some(m => m.label === 'Dock on the right') && ms.some(m => m.label === 'Tab with Inspector'));
  for (const m of ms) assert.deepEqual(placed(L.move(l,'layers',m.target)).sort(),['inspector','layers']);
  const t = L.move(l,'inspector',{kind:'tab',with:'layers'});
  assert.ok(L.moves(t,'inspector').some(m => m.label === 'Move tab earlier'));
  assert.ok(L.moves(t,'layers').some(m => m.label === 'Move tab later'));
});
test('equals ignores lock and reopen memory, sees real changes',() => {
  const l = d();
  assert.ok(L.equals(l,L.setLocked(l,true)));
  assert.ok(L.equals(l,L.hide(L.show(L.hide(l,'layers'),'layers'),'inspector')) === false);
  assert.ok(!L.equals(l,L.resizeEdge(l,'left',300)));
});
test('workspaces: save as, switch away and back, update, rename, duplicate, delete',() => {
  let s = L.defaultStore();
  assert.equal(L.modified(s),false);
  s = L.withWorking(s,L.move(s.working.desktop,'inspector',{kind:'tab',with:'layers'}));
  assert.equal(L.modified(s),true);
  let r = L.saveAs(s,'My Studio'); assert.ok(!r.error); s = r.store;
  assert.equal(s.active,'My Studio'); assert.equal(L.modified(s),false);
  s = L.switchTo(s,'Canvas Focus');
  assert.deepEqual(placed(s.working.desktop),[]);
  s = L.switchTo(s,'My Studio');
  assert.deepEqual(shape(s.working.desktop)[0],[['layers+inspector'],[]]);
  /* a changed preset is only replaced by Update; switching away keeps the draft */
  s = L.withWorking(s,L.resizeEdge(s.working.desktop,'left',300));
  assert.equal(L.modified(s),true);
  s = L.switchTo(s,'Studio Default'); assert.equal(s.working.desktop.edges.left.size,194);
  assert.equal(L.presetLayout(s,'My Studio').edges.left.size,194);
  s = L.switchTo(s,'My Studio'); assert.equal(s.working.desktop.edges.left.size,300); assert.equal(L.modified(s),true);
  s = L.resetCurrent(s); assert.equal(s.working.desktop.edges.left.size,194); assert.equal(L.modified(s),false);
  s = L.withWorking(s,L.resizeEdge(s.working.desktop,'left',250)); s = L.update(s).store;
  assert.equal(L.presetLayout(s,'My Studio').edges.left.size,250); assert.equal(L.modified(s),false);
  assert.ok(L.update(L.defaultStore()).error);
  assert.ok(L.saveAs(s,'my studio').error);
  r = L.duplicate(s,'My Studio'); assert.equal(r.name,'My Studio copy'); s = r.store;
  r = L.rename(s,'My Studio copy','Wide'); assert.ok(!r.error); s = r.store;
  assert.ok(L.rename(s,'Studio Default','x').error);
  assert.ok(L.remove(s,'Tabbed').error);
  s = L.remove(s,'My Studio').store; assert.equal(s.active,'Studio Default');
  assert.deepEqual(plain(L.names(s)),['Studio Default','Tabbed','Canvas Focus','Wide']);
});
test('store survives a round trip, drops junk, keeps the phone slot apart',() => {
  let s = L.saveAs(L.withWorking(L.defaultStore(),L.hide(L.defaultStore().working.desktop,'layers')),'Mine').store;
  s.working.phone = {order:['inspector','layers']}; s.presets.Mine.phone = {order:['layers']};
  const {store,problems} = L.loadStore(JSON.parse(JSON.stringify(s)));
  assert.equal(problems.length,0);
  assert.deepEqual(plain(store.working.phone),{order:['inspector','layers']});
  assert.deepEqual(plain(store.presets.Mine.phone),{order:['layers']});
  assert.deepEqual(placed(store.working.desktop),['inspector']);
  for (const bad of [null,'x',{version:2},{version:1,active:'ghost',presets:{'Studio Default':{},'':{},ok:7},working:{desktop:'x'}}]) {
    const out = L.loadStore(bad).store; assert.ok(L.names(out).includes(out.active)); assert.equal(placed(out.working.desktop).length+out.working.desktop.hidden.length,2);
  }
});
test('resetAll always returns Studio Default',() => {
  let s = L.saveAs(L.withWorking(L.defaultStore(),L.hide(L.defaultStore().working.desktop,'layers')),'Mine').store;
  s = L.resetAll(s); assert.equal(s.active,'Studio Default'); assert.deepEqual(shape(s.working.desktop),[[['layers'],['inspector']],[]]);
  assert.ok(L.names(s).includes('Mine'));
});
test('toolbar: edge, order, hide, restore; Select stays; junk is repaired',() => {
  const all = ['select','brush','pen','text'], tb = l => plain(l.toolbar);
  let l = d(); assert.deepEqual(tb(l),{edge:'bottom',order:[],hidden:[]});
  l = L.setToolbarEdge(l,'left'); assert.equal(tb(l).edge,'left');
  assert.equal(L.setToolbarEdge(l,'middle'),l);
  l = L.moveTool(l,'text',-1,all); assert.deepEqual(plain(L.toolOrder(l,all)),['select','brush','text','pen']);
  assert.equal(L.moveTool(l,'select',-1,all),l,'cannot move past the start');
  l = L.setToolShown(l,'brush',false); assert.deepEqual(tb(l).hidden,['brush']);
  assert.equal(L.setToolShown(l,'select',false),l,'Select cannot be hidden');
  assert.equal(L.setToolShown(l,'brush',false),l);
  assert.ok(!L.equals(d(),l)); assert.ok(L.equals(L.resetToolbar(l),d()),'restore default');
  /* tools that appear later land at the end, removed ones are skipped */
  assert.deepEqual(plain(L.toolOrder(l,['select','pen','new','text'])),['select','text','pen','new']);
  const v = L.validate({version:1,edges:{},toolbar:{edge:'diagonal',order:['a','a',7,'b c','ok'],hidden:['select','x',null]}}).layout;
  assert.deepEqual(plain(v.toolbar),{edge:'bottom',order:['a','ok'],hidden:['x']});
  assert.deepEqual(plain(L.validate({version:1}).layout.toolbar),{edge:'bottom',order:[],hidden:[]},'old layouts without a toolbar get the default');
  /* the toolbar travels with saved workspaces */
  let s = L.withWorking(L.defaultStore(),L.setToolbarEdge(L.defaultStore().working.desktop,'top')); assert.ok(L.modified(s));
  s = L.saveAs(s,'Top').store; s = L.switchTo(s,'Studio Default'); assert.equal(s.working.desktop.toolbar.edge,'bottom');
  s = L.switchTo(s,'Top'); assert.equal(s.working.desktop.toolbar.edge,'top');
});
