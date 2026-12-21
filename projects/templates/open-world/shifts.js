// Simulation hours, independent of browser time. Profiles control attendance,
// walking speed, destinations at junctions and short breaks in the shift.
const stations=[[-917,4538],[923,4812],[14980,9450],[1240,3420],[2050,-8450]];
export function shiftFor(a,hour){
  const id=a.id.split('#p')[1]|0;
  const h=(hour+24+(id%7-3)*.14)%24;
  const role=id%5;
  if(role===0)return 'local';
  if(role===1)return h<5||h>=20?'home':h<9||h>=16?'transit':'work';
  if(role===2)return h<8||h>=22?'home':h<11||h>=18?'transit':'market';
  if(role===3)return h<6||h>=19?'home':h<10||h>=16?'transit':'break';
  return h>=6&&h<17?'home':h<2||h>=20?'night':'transit';
}
export function updateShift(a,hour){
  const shift=shiftFor(a,hour);
  a.shift=shift;
  if(shift==='transit'&&!a.hub){
    let best=Infinity;
    for(const q of stations){
      const d=Math.hypot(a.x-q[0],a.z-q[1]);
      if(d<best){a.hub=q;best=d;}
    }
  }
  const minute=Math.floor(hour*60);
  a.pace=shift==='transit'?1.32:shift==='market'?.76:shift==='break'?.88:1;
  if((shift==='market'||shift==='break'||shift==='work')&&(minute+(a.id.split('#p')[1]|0))%13<2)a.pace=0;
}
export function towardHub(a,edges,node){
  if(a.shift!=='transit'||!a.hub||edges.length<2||a.panic>a.last)return;
  let score=Infinity,best;
  for(const e of edges){
    if(e.c.startsWith('motorway'))continue;
    const n=e.a===node?e.b:e.a;
    const d=Math.hypot(n.x-a.hub[0],n.z-a.hub[1]);
    if(d<score){best=e;score=d;}
  }
  return best;
}
