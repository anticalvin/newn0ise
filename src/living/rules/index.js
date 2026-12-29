import {coral} from './coral.js'; import {folds} from './folds.js'; import {slime} from './slime.js'; import {vines} from './vines.js';
import {swarm} from './swarm.js'; import {flock} from './flock.js'; import {cracks} from './cracks.js'; import {brushes} from './brushes.js';
/* A rule is {name, about, params:{key:[default,min,max,label]}, init(L), step(L), touch(L,x,y,cut), paint(L,out)}.
   paint writes four numbers a cell: how much is here 0..1, which colour 0..1, the body 0..1, spare. It only reads. */
export const RULES = {coral, folds, slime, vines, swarm, flock, cracks, brushes};
