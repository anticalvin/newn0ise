/* DesignSpec compiler: no browser, no network, no API key. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Design as D} from '../../tools/design/studio.mjs';
const plain = v => JSON.parse(JSON.stringify(v));
const here = f => new URL(f,import.meta.url);
const spec = () => JSON.parse(readFileSync(here('../starter/design-poster.spec.json')));
const bytes = readFileSync(here('../starter/design-subject.png'));
const assets = () => ({subject:{...D.inspectImage(bytes),bytes}});
const msg = (fn) => { try { fn(); } catch (e) { assert.ok(e.design,'a design error, not a crash: '+e.message); return e.message; } assert.fail('expected a rejection'); };

test('the fixture compiles to a real Studio project with the right layers',() => {
  const {project: p0} = D.compile(spec(),assets()), project = plain(p0);
  assert.deepEqual(project.layers.map(l => l.type),['adjustment','text','text','image','shape','shape','background'],'top first, like the Layers panel');
  assert.deepEqual(project.layers.map(l => l.id),['grade','details','headline','subject','band','sun','background'],'stable ids kept');
  assert.equal(project.ratio,'custom'); assert.deepEqual(project.size,[1080,1920]);
  const subject = project.layers.find(l => l.id === 'subject'), head = project.layers.find(l => l.id === 'headline');
  assert.match(subject.src,/^data:image\/png;base64,/); assert.equal(Math.round(subject.height),800,'height follows the picture shape');
  assert.equal(head.x,0); assert.equal(head.y,250-960,'x,y are centre pixels from the top-left, stored as Studio offsets');
  assert.equal(project.layers[0].adj.kind,'vibrance'); assert.equal(project.layers[0].adj.vibrance,28);
});
test('image bytes are inspected, not trusted',() => {
  assert.deepEqual(plain(D.inspectImage(bytes)),{mime:'image/png',width:640,height:800,alpha:true});
  msg(() => D.inspectImage(Buffer.from('not an image at all, just words padded out to be long enough')));
  const flat = Buffer.from(bytes); flat[25] = 2; assert.equal(D.inspectImage(flat).alpha,false);
  const s = spec(); const a = assets(); a.subject.alpha = false;
  assert.match(msg(() => D.compile(s,a)),/no transparency/);
});
test('bad specs say what to fix',() => {
  const bad = (edit,re) => { const s = spec(); edit(s); assert.match(msg(() => D.compile(s,assets())),re); };
  bad(s => { s.version = 2; },/Unsupported spec version/);
  bad(s => { s.canvas.width = 9000; },/canvas\.width/);
  bad(s => { s.layers[4].font = 'Comic Nope'; },/not a Studio font/);
  bad(s => { s.layers[4].fontWeight = 650; },/has no weight|fontWeight/);
  bad(s => { s.layers[4].x = 5000; },/outside the canvas|\.x must/);
  bad(s => { s.layers[3].asset = 'missing'; },/was not provided/);
  bad(s => { s.layers[6].kind = 'plugin.exec'; },/kind must be one of/);
  bad(s => { s.layers[6].params.vibrance = 9999; },/params\.vibrance/);
  bad(s => { s.layers[6].params.evil = 1; },/no parameter "evil"/);
  bad(s => { s.layers[1].fill = 'red'; },/#rrggbb/);
  bad(s => { s.layers[2].id = 'sun'; },/used twice/);
  bad(s => { s.layers[2].id = '../x'; },/id must be/);
  bad(s => { s.layers.length = 0; },/at least one layer/);
  bad(s => { s.layers.push({id:'x1',type:'script',code:'alert(1)'}); },/type must be one of/);
  bad(s => { s.layers[4].text = 'x'.repeat(501); },/1–500/);
});
test('unknown extra keys are dropped from the compiled project',() => {
  const s = spec(); s.layers[4].onload = 'alert(1)'; s.layers[4].look = {evil:true};
  const {project} = D.compile(s,assets()); assert.equal(JSON.stringify(project).includes('alert'),false);
});
test('revise: typed operations by layer id, atomic, only the targets change',() => {
  const s = D.validate(spec(),assets()), before = D.compile(s,assets()).project;
  const next = D.revise(s,[{op:'edit_text',id:'headline',text:'LATE MARKET'},{op:'resize',id:'subject',scale:130}]);
  const after = D.compile(next,assets()).project, by = p => Object.fromEntries(p.layers.map(l => [l.id,JSON.stringify(l)]));
  const changed = Object.keys(by(after)).filter(k => by(after)[k] !== by(before)[k]).sort();
  assert.deepEqual(changed,['headline','subject']);
  assert.equal(after.layers.find(l => l.id === 'headline').text,'LATE MARKET'); assert.equal(after.layers.find(l => l.id === 'subject').scale,130);
  assert.equal(after.layers.find(l => l.id === 'subject').src,before.layers.find(l => l.id === 'subject').src,'image bytes untouched');
  assert.equal(s.layers.find(l => l.id === 'headline').text,'NIGHT MARKET','the original spec is not mutated');
  assert.match(msg(() => D.revise(s,[{op:'edit_text',id:'nope',text:'x'}])),/no layer "nope"/);
  assert.match(msg(() => D.revise(s,[{op:'edit_text',id:'sun',text:'x'}])),/not a text layer/);
  assert.match(msg(() => D.revise(s,[{op:'delete',id:'sun'}])),/op must be/);
  msg(() => D.validate(D.revise(s,[{op:'edit_text',id:'headline',text:'ok'},{op:'resize',id:'subject',scale:99999}]),assets()));
});

test('every starter template compiles, uses allowed fonts and keeps text ids unique',async () => {
  const {readdirSync} = await import('node:fs'), dir = here('../starter/templates/');
  const files = readdirSync(dir).filter(f => f.endsWith('.json')); assert.ok(files.length >= 4,'at least four templates');
  for (const f of files) {
    const t = JSON.parse(readFileSync(new URL(f,dir))), {project} = D.compile(t,assets());
    assert.equal(plain(project).layers.length,t.layers.length,f); assert.equal(new Set(t.layers.map(l => l.id)).size,t.layers.length,'unique ids in '+f);
    assert.ok(t.layers.some(l => l.type === 'text'),'a template has text to replace: '+f);
  }
});
