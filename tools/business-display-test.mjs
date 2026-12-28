import test from 'node:test';
import assert from 'node:assert/strict';
import { mappedBusinessFields, sourceBusinessName, displayBuildingName, stationBusinessLabels, indexBusinessPlace, businessSearchMatch, businessSearchRank, businessSearchIdentity } from '../projects/templates/open-world/business-display.js';
import { assembleStations } from '../projects/templates/open-world/stations.js';
const aliases={
 'amenity:fuel':{'Raw Pump':'Flare Fuel'},
 'shop:convenience':{'Raw Shop':'Dune Mart'},
 'shop:yes':{'Raw Retail':'Dune Market'},
 'amenity:cafe':{'Raw Cafe':'Cloud Cup'},
 'tourism:hotel':{'Raw Hotel':'Sleep Junction'}
};
const resolver=(k,n)=>({k,n:Object.hasOwn(aliases[k]||{},n)?aliases[k][n]:n});
test('mapped commercial name changes presentation only, preserving POI service and route identity',()=>{
 const p={id:186429,x:45,z:73,k:'amenity:fuel',n:'Raw Pump',e:'',lat:-29.01,lon:28.01};
 const q={...p,...mappedBusinessFields(p.k,p.n,resolver)};
 assert.deepEqual(q,{...p,n:'Flare Fuel',sourceName:'Raw Pump'});
 assert.equal(sourceBusinessName(q),'Raw Pump');assert.equal(p.n,'Raw Pump');
 const again={...q,...mappedBusinessFields(q.k,q.n,resolver)};assert.deepEqual(q,again);
});
test('building display adapter uses typed service evidence, preserves raw names and avoids guessing streets/people',()=>{
 const p={id:8,k:'retail',shop:'convenience',n:'Raw Shop',p:[0,0,2,0,2,2,0,2]};
 assert.equal(displayBuildingName(p,'',resolver),'Dune Mart');assert.equal(sourceBusinessName(p),'Raw Shop');assert.equal(p.n,'Raw Shop');
 assert.equal(displayBuildingName({k:'retail',n:'Raw Retail'},'',resolver),'Dune Market');
 assert.equal(displayBuildingName({k:'hotel',n:'Raw Hotel'},'',resolver),'Sleep Junction');
 assert.equal(displayBuildingName({k:'yes',n:'Raw Cafe'},'amenity:cafe',resolver),'Cloud Cup');
 for(const p of [{k:'house',n:'Raw Shop'},{k:'church',n:'Raw Shop'},{k:'office',n:'Raw Shop'},{k:'yes',n:'Raw Shop'},{k:'yes',n:'Raw Shop',am:'school'}])assert.equal(displayBuildingName(p,'',resolver),'Raw Shop');
 assert.equal(displayBuildingName({n:'Raw Shop',k:'church'},'shop:convenience',resolver),'Raw Shop');
 assert.equal(displayBuildingName({k:'yes',n:'Raw Shop',am:'school',shop:'convenience'},'',resolver),'Raw Shop');
});
test('station names alias before normal tile POI normalization and link named or generated shop labels coherently',()=>{
 const p={id:3,k:'amenity:fuel',n:'Raw Pump'};
 assert.deepEqual(stationBusinessLabels(p,null,resolver),{brand:'Flare Fuel',label:'Flare Fuel shop'});
 assert.deepEqual(stationBusinessLabels(p,{k:'retail',n:'Raw Pump'},resolver),{brand:'Flare Fuel',label:'Flare Fuel'});
 assert.deepEqual(stationBusinessLabels(p,{k:'retail',n:'Raw Shop'},resolver),{brand:'Flare Fuel',label:'Dune Mart'});
 assert.equal(p.n,'Raw Pump');
});
const ring=(x,z,w,d)=>[x-w,z-d,x+w,z-d,x+w,z+d,x-w,z+d].map(v=>v*10);
const tile=()=>({size:1000,tx:0,tz:0,roads:[{id:6,c:'primary',p:[0,5000,10000,5000]}],buildings:[{id:1,k:'roof',h:5,p:ring(500,470,9,5)},{id:2,k:'retail',h:4,p:ring(500,452,8,5),n:'Raw Shop'}],pois:[{id:3,k:'amenity:fuel',n:'Raw Pump',x:5000,z:4700}]});
test('real station assembly: canopy and synthetic storefront use alias, geometry and IDs identical',()=>{
 const src=tile(), snapshot=structuredClone(src), a=assembleStations(src,()=>0,()=>false,(k,n)=>({k,n})),b=assembleStations(src,()=>0,()=>false,resolver);
 assert.equal(a.sites.length,1);assert.equal(b.sites[0].name,'Flare Fuel');
 assert.deepEqual({...b.sites[0],name:a.sites[0].name},a.sites[0]);
 assert.deepEqual(b.data.roads,a.data.roads);assert.deepEqual(b.data.buildings,a.data.buildings);assert.deepEqual(b.data.hard,a.data.hard);
 assert.equal(b.data.pois.find(q=>q.id===-3).n,'Dune Mart');
 assert.deepEqual(b.data.pois.map(p=>({...p,n:undefined})),a.data.pois.map(p=>({...p,n:undefined})));
 assert.deepEqual(src,snapshot);
});

test('national/local search index matches canonical and old spelling but exposes only canonical title; route and branches survive',()=>{
 const fold=s=>s.toLowerCase();
 const a={k:'amenity:fuel',n:'Raw Pump',id:41,lat:-29.0831,lon:28.01361},b={...a,id:42,lon:28.01403};
 const q=indexBusinessPlace(a,fold,resolver), second=indexBusinessPlace(b,fold,resolver);
 assert.equal(q.n,'Flare Fuel');assert.equal(q.id,41);assert.equal(q.lat,a.lat);assert.equal(q.lon,a.lon);assert.equal(q.k,a.k);assert.equal(q.key,'flare fuel');
 assert.equal(businessSearchMatch(q,'raw pump'),true);assert.equal(businessSearchMatch(q,'flare'),true);assert.equal(businessSearchRank(q,'raw pump'),0);assert.equal(businessSearchRank(q,'flare'),1);
 assert.notEqual(businessSearchIdentity(q),businessSearchIdentity(second));assert.deepEqual(indexBusinessPlace(q,fold,resolver),q);
 const place={k:'city',n:'Raw Pump',id:5,lat:-29,lon:29};assert.deepEqual(indexBusinessPlace(place,fold,resolver),{...place,key:'raw pump'});
});

test('previously normalized alias cannot be recast by a non-idempotent legacy category mapper',()=>{
 const p={k:'shop:electronics',n:'Original Electronics',id:6,lat:-29,lon:28},fold=s=>s.toLowerCase();
 const old=(k,n)=>n==='Original Electronics'?{k,n:'Circuit Store'}:{k:'shop:second_hand',n:'Another Store'};
 const indexed=indexBusinessPlace(p,fold,old);
 assert.equal(indexed.k,'shop:electronics');assert.equal(indexed.n,'Circuit Store');
 assert.deepEqual(indexBusinessPlace(indexed,fold,old),indexed);
 assert.equal(displayBuildingName({k:'retail',shop:'electronics',n:indexed.n,sourceName:indexed.sourceName},'',old),'Circuit Store');
});

test('canonicalized pawn query also retains raw spelling for existing mapped source lookup',()=>{
 const p={key:'cash confusers corner',sourceKey:'cash converters foreshore'};
 assert.equal(businessSearchMatch(p,'cash confusers foreshore','cash converters foreshore'),true);
 assert.equal(businessSearchRank(p,'cash confusers foreshore','cash converters foreshore'),0);
 assert.equal(businessSearchMatch({key:'cash confusers corner'},'cash confusers','cash converters'),true);
});
test('old business search alias does not hide a protected place with similar words',()=>{
 const fold=s=>s.toLowerCase().trim(), raw={k:'town',n:'Cash Converters Road',lat:-33,lon:18};
 const p=indexBusinessPlace(raw,fold);
 assert.equal(p.n,raw.n);
 assert.equal(businessSearchMatch(p,'cash confusers road','cash converters road'),true);
 assert.equal(businessSearchRank(p,'cash confusers road','cash converters road'),0);
});
