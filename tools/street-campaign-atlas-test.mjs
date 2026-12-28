import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BRANDS, BRAND_BASE_COUNT } from '../projects/templates/open-world/brands.js';
import { BRANDS_EXTRA } from '../projects/templates/open-world/brands-extra.js';
import { ADS } from '../projects/templates/open-world/clutter.js';
import { fictionalBrandStyle } from '../projects/templates/open-world/fictional-brand-style.js';
test('20 original campaign variants append five rows; base ids and active registry preserved',()=>{
 assert.equal(BRAND_BASE_COUNT,40); assert.equal(BRANDS_EXTRA.length,20); assert.equal(BRANDS.length,60);
 assert.equal(ADS,BRANDS); assert.deepEqual(BRANDS.slice(40),BRANDS_EXTRA);
 assert.equal(BRANDS[0][4],'energy.eish'); assert.equal(BRANDS[39][4],'home.sheethappens');
 assert.equal(new Set(BRANDS.map(r=>r[4])).size,60);
 const p=fs.readFileSync(new URL('../assets/world/brands-extra.png',import.meta.url));
 assert.deepEqual([...p.subarray(0,8)],[137,80,78,71,13,10,26,10]);assert.equal(p.readUInt32BE(16),2048);assert.equal(p.readUInt32BE(20),1280);
 for(const r of BRANDS_EXTRA.slice(8)){const s=fictionalBrandStyle(r[0]);assert.equal(s.bg.toLowerCase(),r[2].toLowerCase());assert.equal(s.fg.toLowerCase(),r[3].toLowerCase());}
});
