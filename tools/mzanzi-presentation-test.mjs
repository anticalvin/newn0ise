import test from 'node:test';import assert from 'node:assert/strict';
import {validateReel} from '../ui/mzanzi-presentation.js';
test('only original local capture filenames and bounded labels enter the reel',()=>{
 const good={file:'taxi-dusk.jpg',title:'Taxi at dusk',location:'Johannesburg',focus:'45% 60%'};
 const shots=[good,{...good},{...good,file:'../other.jpg'},{...good,file:'https://example.invalid/a.jpg'},{...good,title:'x'.repeat(65),file:'skyline.jpg'},{...good,file:'night-city.webp',focus:'url(other)'}];
 assert.deepEqual(validateReel({shots}),[good,{...good,file:'night-city.webp',focus:'50% 50%'}]);assert.deepEqual(validateReel({shots:null}),[]);assert.deepEqual(validateReel(null),[]);
 assert.equal(validateReel({shots:Array.from({length:15},(_,i)=>({...good,file:'frame-'+i+'.jpg'}))}).length,12);
});
