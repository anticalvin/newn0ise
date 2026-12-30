import test from 'node:test';
import assert from 'node:assert/strict';
import {ATLAS} from '../projects/templates/neural-net/atlas.js';
import {REALITY_FAMILIES} from '../projects/templates/neural-net/reality-capabilities.js';
import {dial,resolve} from '../projects/templates/neural-net/worlds.js';
import {world} from '../projects/templates/neural-net/data.js';
test('all seven Atlas families contain actual unique reachable public addresses',()=>{
 assert.deepEqual(ATLAS.map(f=>f.id),REALITY_FAMILIES);
 const destinations=ATLAS.flatMap(f=>f.places);
 assert.equal(destinations.length,new Set(destinations).size);
 for(const id of destinations){assert.ok(world(id)||resolve(id),id);assert.equal(dial(id),id);assert.ok(!id.startsWith('private:')&&!id.startsWith('home:'));}
});
