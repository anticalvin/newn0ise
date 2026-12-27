// Read-only source-method probes for MZANZI. Run with a checkout and its installed dependencies:
// node path/to/venue-checkpoint-probe.mjs /path/to/newn0ise
// Does not start a game, touch a save, make network calls or write files.
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const root = resolve(process.argv[2] || '.');
const src = f => import(pathToFileURL(join(root, 'projects/templates/open-world', f + '.js')).href);
const [{Dens,ruin},{Hideouts,about,place},{LOTS},{Indoors},{floorPlan},{Stage}] =
  await Promise.all(['dens','hideouts','scenes','indoors','insides','stage'].map(src));
const noop = () => {}, empty = () => [];

function mappedProbe(){
  const D = {id:301,kind:'crew',seed:.137}, L={took:{}}, F={w:16,d:14,door:0};
  const w={a:{},say:noop,shell:{card:noop},sitting:{spots:empty}};
  const life={w,data:{me:{}},save:noop,pay:noop,incidents:{cross:noop}};
  const v=new Dens(life);
  const I=w.indoors={unstaff:noop,again:noop,gain:noop,book:{[D.id]:L}};
  const build=()=>{
    const P=ruin(floorPlan('shed',F,7919,0,5),D,v.round(D));
    const H=I.H={I:{id:D.id,den:D,kind:'shed',F},level:0,plans:[P]};
    // No renderer or encounter actor is needed. Empty the room list only for the actor-placement
    // pass. All objective placement, counts, and prompt generation retain the real floor plan.
    const rooms=P.rooms; P.rooms=[]; v.staff(); P.rooms=rooms;
    return {H,L:0,log:()=>L,deeds:{owns:()=>false,selling:()=>false},hotels:{spots:empty},people:[],w};
  };
  const actions = a => Indoors.prototype.spots.call(a).filter(s=>s[3]==='Take the case').map(s=>s[4]);
  const take = (a,id) => v.take(Indoors.prototype.find.call(a,id),id,L);
  let a=build(), ids=actions(a); assert.equal(ids.length,3);
  take(a,ids[0]); v.gone(); a=build(); const afterReturn=actions(a);
  for (const id of afterReturn) take(a,id);
  const result={scheduled:ids.length,availableAfterReturn:afterReturn.length,uniqueClaimed:Object.keys(L.took).length,visitCount:v.on.took,targetCount:v.on.of,promptsAtEnd:actions(a).length,roundCompleted:!!v.on.full};
  v.gone(); result.roundAfterExit=v.round(D); return result;
}

function stagedProbe(){
  const s={id:'qa:test-site',x:80,z:80,yaw:.37,site:LOTS.loft.site,...about('loft',80,80,'capetown')};
  const w={a:{combat:{remove:noop}},brawl:{stats:{shots:0}},walker:{},say:noop};
  const life={data:{me:{}},w,foes:[],work:{passes:()=>false},daily:{errands:{gain:noop}},save:noop};
  // Inert actor renderer. The real Hideouts lifecycle and objective methods run unchanged.
  life.foesAt=()=>life.foes.push({gun:{},ac:{hp:100,character:{setGun:noop}},who:{x:0,z:0}});
  const v=new Hideouts(life); v.gather(s);
  Object.assign(w.walker,place(s,...s.site.case[0]),{y:0});
  const first=v.aim(); assert.ok(first?.i===0); v.use(first);
  const afterClaim=v.aim(); v.end(); v.gather(s);
  const afterReturn=v.aim(); const high={};
  for (const y of [0,3.1,6.2]) { w.walker.y=y; high[y]=v.aim()?.i??null; }
  return {caseId:first.i,offeredJustAfterClaim:afterClaim?.i??null,offeredAfterReturn:afterReturn?.i??null,crewMemoryPresent:!!v.of(s).robbed,round:v.of(s).round,sameXZPromptAtPlayerHeight:high};
}

function regionIdentity(){
  // Independent fictional regions reuse their own tile-space. A synthetic equal-coordinate
  // case checks the key contract; this is not a claim that two shipped sites coincide.
  const w={focus:()=>({x:0,z:0})}, life={w,data:{me:{}}}, v=new Hideouts(life);
  const sample=region=>{
    w.regionKey=region;
    w.stage={sets:new Map([['0_0',{t:{ox:0,oz:0},L:{spots:[{q:LOTS.loft,x:80,z:80,yaw:0}]}}]])};
    v.plan(); return v.list[0];
  };
  const a=sample('capetown'); v.of(a).qaVisited=true; const b=sample('johannesburg');
  return {first:{name:a.name,id:a.id},second:{name:b.name,id:b.id},sameSavedRecord:!!v.of(b).qaVisited};
}
function stackedSupport(){
  const S={t:{ox:0,oz:0},floors:new Map()}, stage={sets:new Map([['qa',S]])};
  Stage.prototype.tread.call(stage,S,[10,10,1,0,3,3,0]);
  const at=()=>Stage.prototype.floor.call(stage,10,10);
  const onlyLower=at(); Stage.prototype.tread.call(stage,S,[10,10,1,0,3,3,3.1]);
  return {onlyLower,withBothLandingsAtSameXZ:at(),supports:[0,3.1]};
}
console.log(JSON.stringify({mapped:mappedProbe(),staged:stagedProbe(),stackedSupport:stackedSupport(),regionIdentity:regionIdentity()},null,2));
