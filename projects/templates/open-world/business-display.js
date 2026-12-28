// Commercial display adapters: use the same mapped-POI resolver without changing
// a building's source name, type, identity, footprint, service or route.
import { dub } from './invented.js';

export function mappedBusinessFields(k,n,resolve=dub) {
  const raw=n||'', result=resolve(k,raw);
  return result.n!==raw ? {...result,sourceName:raw} : result;
}
export const sourceBusinessName = p => p?.sourceName ?? p?.n ?? '';

export function displayBuildingName(b, fallbackKind='', resolve=dub) {
  const name=b?.n;
  if (!name || b.sourceName !== undefined) return name;
  // Explicit civic/residential building metadata must not be overridden by a
  // nearby shop or by a name that happens to resemble a chain.
  if (/^(house|hut|apartments|residential|church|mosque|school|cathedral|chapel|temple|synagogue|hospital|civic)$/i.test(b.k||'') && !b.shop && !b.am) return name;
  const am=b.am ? 'amenity:'+b.am : '', shop=b.shop ? 'shop:'+b.shop : '';
  const kind=am || shop || (/^(hotel|motel|guest_house|hostel)$/.test(b.k||'') ? 'tourism:'+b.k : fallbackKind || (/^retail$/.test(b.k||'') ? 'shop:yes' : ''));
  return kind ? resolve(kind,name).n : name;
}

// The forecourt is assembled earlier than the normal tile POI alias pass.
// Resolve its display string here, preserving the original record and service.
export function stationBusinessLabels(p, b=null, resolve=dub) {
  const brand=p?.sourceName!==undefined ? p.n : resolve('amenity:fuel',(p?.n||'').trim()).n;
  const generated=/garage|service|shop|station/i.test(brand) ? brand : (brand||'Garage')+' shop';
  if (!b?.n) return {brand,label:generated};
  // Some forecourts map both the building and the fuel point with the same
  // source brand, rather than a separate convenience-store name.
  const same = b.n.trim().toLowerCase() === sourceBusinessName(p).trim().toLowerCase();
  const asFuel = resolve('amenity:fuel',b.n).n;
  return {brand, label:same ? brand : asFuel!==b.n ? asFuel : displayBuildingName(b,'shop:convenience',resolve)};
}

// A search record has a public name/key and optional private matching key for
// the original business spelling. Never render sourceKey or use it as a route ID.
export function indexBusinessPlace(p,fold,resolve=dub) {
  const mapped=p?.k && p.n && p.sourceName===undefined ? {...p,...mappedBusinessFields(p.k,p.n,resolve)} : {...p};
  const key=fold(mapped.n||''), sourceKey=fold(sourceBusinessName(mapped));
  return {...mapped,key,...(sourceKey!==key?{sourceKey}:{})};
}
export const businessSearchMatch = (p,q,rawQ=q) => !!p.key && (p.key.includes(q) || p.key.includes(rawQ) || !!p.sourceKey?.includes(rawQ));
export const businessSearchRank = (p,q,rawQ=q) => { const score=(k,v)=>k===v?0:k?.startsWith(v)?1:2; return Math.min(score(p.key,q),score(p.key,rawQ),score(p.sourceKey,rawQ)); };
// Real mapped branches with identical fictional brand must not collapse across
// whole city blocks: dedupe only effectively co-located display records.
export const businessSearchIdentity = p => p.key+':'+p.lat.toFixed(5)+':'+p.lon.toFixed(5);
