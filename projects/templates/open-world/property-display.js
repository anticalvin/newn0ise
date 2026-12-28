// Read-only property presentation. Never changes a deed, quote, room, booking or wallet.
export const PROPERTY_GLYPHS = {
  owned: 'M2 7L8 2l6 5v7H2V7M5 10l2 2 4-4',
  sale: 'M1 7l6-5 5 4M2 7v7h6M9 8h5v4l-3 3-3-3V9zM12 10h.1',
  book: 'M1 13V5M1 10h9v3H1M3 8V7h3v3M10 13v-3M12 2a2 2 0 1 0 0 4 2 2 0 1 0 0-4M12 6v5h2v-2',
};
export const propertyGlyph = p => p.property || p.t;
const finite = p => Number.isFinite(p?.x) && Number.isFinite(p?.z);
const rand = n => Number(n).toLocaleString('en-ZA').replace(/\u00a0|,/g,' ');
// A known hotel is only a reception/destination marker, not a promise a room is available.
export function propertyPlaces(w, { details = true } = {}) {
  if(!w?.active || !w.frame || !w.indoors?.deeds)return [];
  const D=w.indoors.deeds,out=[];
  const put=(p,property,t,n,say,id)=>{if(finite(p))out.push(details ? {...w.frame.toLatLon(p.x,p.z),x:p.x,z:p.z,property,t,n,say:typeof say==='function'?say():say,id} : {x:p.x,z:p.z,property,t,id});};
  for(const s of D.listed()) {
    const I=s.I;if(!I || I.kind!=='house'||I.room||I.honest||I.den||I.b?.n||!Number.isFinite(s.cost))continue;
    put(s,'sale','home','House for sale · Number '+I.number,()=> 'R '+rand(s.cost)+' once · view at entrance'+(!D.can(I)?' · ownership limit reached':Number.isFinite(w.play?.record?.credits)&&s.cost>w.play.record.credits?' · R '+rand(Math.ceil(s.cost-w.play.record.credits))+' to go':''),'sale-'+s.id);
  }
  for(const d of D.here()) put(d,'owned','home',d.n||'Your property','Your home','owned-'+d.k);
  const hotels=w.indoors.hotels;
  for(const [id,s] of hotels?.signs||[]) {
    const I=w.indoors.cache?.get(id);
    if(!I?.hotel||I.no||I.honest||I.frame!==w.frame||!finite(I.f))continue;
    put({x:I.f.x+I.f.nx*.75,z:I.f.z+I.f.nz*.75},'book','bed',I.hotel,'Hotel reception · check room availability','hotel-'+id);
  }
  return out;
}
