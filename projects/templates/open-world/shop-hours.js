// In-game storefront opening hours. The packed POI source generally has no
// opening_hours, so these are explicitly fictional schedules, not advertised real hours.
// Stable POI/owner identity, never local time, random frame values or a saved building edit.
const hash=(id,s=0)=>((Math.imul(Number(id)|0,2654435761)^Math.imul(s,1597334677))>>>0)/4294967296;
const mod=h=>((h%24)+24)%24;
export function shopHours(o={}) {
  const k=o.k||o.sourceKind||'',n=o.n||o.name||'',raw=o.opening_hours||o.openingHours||'';
  if(o.hours) return o.hours;
  if(o.from!==undefined)return null; // existing market/vendor schedule is separate
  if(o.station||o.kind==='fuel'||k==='amenity:fuel'||raw==='24/7'||/\b24\s*(?:\/\s*7|h(?:ours?)?)\b/i.test(n)) return {from:0,to:24,source:'always'};
  if(!/^(shop:|amenity:(restaurant|cafe|fast_food|bar|pub|nightclub|pharmacy|ice_cream)$)/.test(k)&&!['restaurant','cafe','shop'].includes(o.kind)) return null;
  const exact=/^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-4]):([0-5]\d)$/.exec(raw);
  if(exact&&(+exact[3]!==24||+exact[4]===0)){
    const from=+exact[1]+ +exact[2]/60,to=+exact[3]+ +exact[4]/60;
    if(from!==to)return {from,to,source:'mapped'};
  }
  const r=hash(o.id,11),s=hash(o.id,29),hours=(from,to)=>({from,to,source:'game'});
  if(/^amenity:(nightclub|pub|bar)$/.test(k))return hours(16,2);
  if(/fast_food/.test(k))return hours(8,s>.76?1:23);
  if(/restaurant/.test(k)||o.kind==='restaurant')return hours(r>.5?11:7,23);
  if(/cafe|bakery/.test(k)||o.kind==='cafe')return hours(6.5,r>.65?20:17.5);
  if(/convenience|kiosk|general/.test(k))return s>.86?hours(0,24):hours(7,r>.6?23:21);
  if(/supermarket|grocery/.test(k))return hours(7,r>.6?21:20);
  if(/pharmacy|chemist/.test(k))return hours(8,r>.8?22:19);
  return hours(r>.6?8:9,s>.65?19:18);
}
export function isShopOpen(o,h) {
  const a=shopHours(o);if(!a)return true;if(a.from===0&&a.to===24)return true;h=mod(h);
  return a.from<a.to?h>=a.from&&h<a.to:h>=a.from||h<a.to;
}
export function shopAccess(o,h,visit=null) {
  return isShopOpen(o,h)||(visit!==null&&visit!==undefined&&(o.poiId===visit||o.id===visit));
}
// Roll for ~3 game minutes while access is closed: last minutes before opening,
// first minutes after closing. At opening the curtain is entirely raised.
export function shutterAmount(o,h,visit=null) {
  if(shopAccess(o,h,visit))return 0;
  const a=shopHours(o),since=mod(h-a.to),until=mod(a.from-h);
  return Math.max(0,Math.min(1,since/.05,until/.05));
}
export const shopClock=h=>String(Math.floor(h)).padStart(2,'0')+':'+String(Math.round(h%1*60)).padStart(2,'0');
