import fs from 'node:fs';import {rasterizeTile} from '../projects/templates/open-world/surface.js';
const [,,r,x,z,h=16]=process.argv,X=+x,Z=+z,a=Math.floor(X/1000),b=Math.floor(Z/1000),d=JSON.parse(fs.readFileSync(`data/world/za/${r}/t_${a}_${b}.json`)),S=rasterizeTile(d,1000),c=1000/S.n;console.log('cell',c);
const i0=Math.floor((X-a*1000)/c),j0=Math.floor((Z-b*1000)/c);for(let j=j0-+h;j<=j0+ +h;j++){let o='';for(let i=i0-+h*2;i<=i0+ +h*2;i++)o+='.gwbpPRBLAY'[S.g[j*S.n+i]]??'?';console.log(o)}
