import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {ArchiveBook,galleryImageURL,ARCHIVE_REFERENCES} from '../projects/templates/neural-net/gallery.js';import {world} from '../projects/templates/neural-net/data.js';import {AUTHORED} from '../projects/templates/neural-net/worlds.js';
const store=()=>{const values=new Map();return {get:k=>values.get(k),set:(k,v)=>values.set(k,structuredClone(v)),values};};
const JPEG='data:image/jpeg;base64,AA==',NEXT='data:image/jpeg;base64,AQ==';
test('Archive preserves exact retained memory, legacy local recent snapshots and account namespace',()=>{
 const S=store();S.set('pics',[{id:'street',name:'Old name',url:JPEG}]);const g=new ArchiveBook(S,world);assert.equal(g.recent.length,1);assert.equal(g.recent[0].name,world('street').name);assert.equal(g.keep('memory:street').ok,true);
 assert.equal(g.capture({id:'street',url:NEXT}),true);assert.equal(g.get('memory:street').url,JPEG,'retained photograph must not be replaced by newer arrival');
 assert.equal(g.recent[0].url,NEXT);const reopened=new ArchiveBook(S,world);assert.equal(reopened.get('memory:street').url,JPEG);
 const acct=new ArchiveBook(S,world,'fixture-account');assert.equal(acct.kept.length,0);assert.equal(acct.recent.length,0);assert.equal(acct.capture({id:'bar',url:JPEG}),true);assert.equal(new ArchiveBook(S,world).recent[0].id,'street');
 assert.equal(acct.capture({id:'private:workshop:secret',url:JPEG}),false);assert.equal(acct.capture({id:'bar',url:'https://example.invalid/stolen.jpg'}),false);assert.equal(galleryImageURL({kind:'reference',id:'street',url:'https://example.invalid/a.jpg'}),null);
});
test('six real retained memories, tending is idempotent and persistent; failed writes preserve old state',()=>{
 const S=store(),g=new ArchiveBook(S,world);for(const p of g.references().slice(0,6))assert.equal(g.keep(p.key).ok,true);assert.equal(g.kept.length,6);assert.match(g.keep(g.references()[6].key).note,/full/);
 const first=g.kept[0].key;assert.equal(g.tend(first).ok,true);assert.equal(g.tend(first).ok,false);assert.equal(new ArchiveBook(S,world).tended.length,1);
 assert.equal(g.remove(first),true);assert.equal(new ArchiveBook(S,world).tended.length,0);
 const previous=JSON.stringify(g.kept);S.set=()=>{};assert.equal(g.keep(first).ok,false);assert.equal(JSON.stringify(g.kept),previous);
});
test('authored reference images exist and original routes remain real; frames have a catalogue and memory garden ritual',()=>{
 const S=store(),g=new ArchiveBook(S,world);assert.equal(g.references().length,ARCHIVE_REFERENCES.length);assert.equal(g.frames().length,10);
 for(const r of g.references()){const path=new URL('../'+r.url,import.meta.url);assert.ok(fs.existsSync(new URL('../assets/neural/atlas/'+r.id+'.webp',import.meta.url)));assert.ok(galleryImageURL(r,'https://n0ise.art/neural-net').startsWith('https://n0ise.art/assets/neural/atlas/'));assert.ok(world(r.id));}
 assert.equal(AUTHORED.archive.frames,12);assert.equal(AUTHORED.archive.things.catalogue.act,'galleryDesk');
 assert.equal(AUTHORED.archive.links.garden.to[0],'memory');assert.equal(AUTHORED.memory.links.back.to[0],'archive');assert.equal(AUTHORED.memory.things.plant.act,'grow');
});
