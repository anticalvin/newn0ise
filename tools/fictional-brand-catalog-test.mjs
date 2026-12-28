import test from 'node:test';
import assert from 'node:assert/strict';
import {BUSINESS_ALIASES} from '../projects/templates/open-world/business-names.js';
import {fictionalBrandStyle} from '../projects/templates/open-world/fictional-brand-style.js';
import {BANKS} from '../projects/templates/open-world/invented.js';

test('every verified commercial identity has a registered display identity, protected game identities untouched',()=>{
 const names=new Set(BUSINESS_ALIASES.map(a=>a[0]));
 assert.equal(names.size,317);
 for(const n of names)assert.equal(fictionalBrandStyle(n)?.brand,n,n);
 for(const n of BANKS)if(n!=='EishBank')assert.equal(fictionalBrandStyle(n)?.brand,n,n);
 assert.equal(fictionalBrandStyle('EishBank at Ordinary Bank'),null);
 assert.equal(fictionalBrandStyle('Cash Confusers High Road'),null);
 assert.equal(fictionalBrandStyle('Unmapped independent business'),null);
});
