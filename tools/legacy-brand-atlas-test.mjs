import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {BRANDS,BRAND_BASE_COUNT} from '../projects/templates/open-world/brands.js';
import {FINANCIAL_IDENTITIES} from '../projects/templates/open-world/financial-sign-style.js';
import {BANKS} from '../projects/templates/open-world/invented.js';
test('all forty original ad slots have stable ids and the verified new lossless atlas',()=>{
 const ids='energy.eish mobile.izzit home.stagesix delivery.nownow beverage.gogorooibos car.skedonk transport.koekair food.braaiandsons media.taal food.padkos bank.vetplant sports.tackie power.voltlekker bakery.tanniebets auto.bravusi food.sigma beverage.koolkat mobile.skyf insurance.mzansi farm.oompiet food.burgerbureau coffee.bootlog coffee.seatlate retail.spare car.empirical car.honestish bank.absurd bank.feeb sports.totaltrain health.discountchem food.krisp food.peckish food.fishy food.oceansfew coffee.mugbeans beverage.redmule beverage.fizzle delivery.fastish media.showlag home.sheethappens'.split(' ');
 assert.equal(BRAND_BASE_COUNT,40);assert.deepEqual(BRANDS.slice(0,40).map(r=>r[4]),ids);
 const b=fs.readFileSync(new URL('../assets/world/brands.webp',import.meta.url));
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
 assert.equal(b.toString('ascii',12,16),'VP8L');assert.equal(b[20],0x2f);const bits=b.readUInt32LE(21);
 assert.equal(1+(bits&0x3fff),2048);assert.equal(1+((bits>>>14)&0x3fff),2560);
 assert.equal(createHash('sha256').update(b).digest('hex'),'cc26356cd8524ad69c5cd8cc87b99638e7ee9f7beaf09f8869bb95351cfeadbf');
 assert(b.length<700000);
});
test('all fictional bank branch identities are covered; EishBank keeps its own existing rendering',()=>{
 const names=new Set(FINANCIAL_IDENTITIES.map(s=>s.brand));assert.equal(names.size,28);
 for(const n of BANKS)if(n!=='EishBank')assert(names.has(n),n);else assert(!names.has(n));
});
