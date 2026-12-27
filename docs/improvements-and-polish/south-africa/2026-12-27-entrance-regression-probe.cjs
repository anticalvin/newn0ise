/* Source-only synthetic geometry regression. Node, no runtime/real-world data.
 * Run: node entrance-regression-probe.cjs /path/to/projects/templates/open-world
 */
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const src = process.argv[2] || path.join(process.cwd(), 'projects/templates/open-world'), read = name => fs.readFileSync(path.join(src, name), 'utf8');
const inside = read('insides.js');
const pure = inside.slice(inside.indexOf('const PEACE ='),inside.indexOf('/* A home is bigger'));
const {kindOf, areaOf, front, fit} = Function(pure.replaceAll('export ', '')+'\nreturn {kindOf,areaOf,front,fit};')();
const pts=[0,0,14,0,14,2.1,0,2.1], b={id:1,k:'house',h:4};
const kind=kindOf(b,Math.abs(areaOf(pts))), f=front(pts,0), F=fit(pts,f,kind);
assert.equal(kind,'house'); assert.equal(F,null);
const buildings=read('buildings.js'), draw=buildings.slice(buildings.indexOf('function pushWalls('),buildings.indexOf('/* what makes a door'));
const S={pos:[],nor:[],col:[],base:[],facade:[],idx:[]};
Function(draw+'\nreturn pushWalls;')()(S,[0,14,14,0],[0,0,2.1,2.1],-.6,4,{r:1,g:1,b:1},0,1,null,{i:0});
assert.ok(S.facade[3]>0);
console.log(JSON.stringify({candidate:kind,door:F===null?'visible-but-no-valid-fit':'fit',positiveFacadeBay:S.facade[3],interiorFit:F}));
const stage=read('stage.js'), a=stage.indexOf('const wall = (kind, x, z, a, l, step, tint, open)'), z=stage.indexOf('const yardStats',a), body=stage.slice(a,z);
const wallFixture=Function('const own=[], near=new Map([[0,[{x:0,z:0,nx:0,nz:-1}]]]), free={}, cls=()=>9, ROAD=1,WATER=2,PATH=3,lines=[], H=()=>0,fence=[],acrossPavement=()=>false;\n'+body+'\nreturn {wall,fence};')();
assert.equal(wallFixture.wall('wall',0,-.8,0,4,4,0,false),false); // actual immediate protection
const blocker=wallFixture.wall('wall',0,-3,0,4,4,0,false); // same synthetic corridor, further along
assert.ok(blocker);
console.log(JSON.stringify({immediateWallRejected:true,fartherCorridorWallAccepted:blocker,fixture:'no road under either wall, flat terrain, one existing synthetic doorway, public approach beyond z=-3'}));
