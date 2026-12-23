import assert from 'node:assert/strict';
import {cut,ribbon,acc} from '../../projects/templates/open-world/roads.js';

// A kerb run omitted at a junction must still use the exact cross-sections
// tested against that junction. Recomputing endpoint tangents can move them
// well inside the carriageway at a bend.
const line=[[0,0],[3,0],[5,2],[6,5]], color={r:1,g:1,b:1};
for(const [start,end] of [[1,2],[0,2],[1,3]]) for(const offset of [-6,6]) {
  const full=acc(), partial=acc();
  ribbon(full,line,[0,0,0,0],1.6,offset,color,0);
  ribbon(partial,cut(line,start,end),Array(end-start+1).fill(0),1.6,offset,color,0);
  assert.deepEqual(partial.p,full.p.slice(start*6,(end+1)*6));
}
console.log('Road ribbon: all six clipped cross-sections match the original corridor.');
