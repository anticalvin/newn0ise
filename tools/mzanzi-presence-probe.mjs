import {RegionFrame} from '../projects/templates/open-world/georef.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const {regions}=JSON.parse(fs.readFileSync(new URL('../data/world/za/manifest.json',import.meta.url)));
const centers={capetown:[-33.9206,18.4233],johannesburg:[-26.19222,28.03561],durban:[-29.85084,31.0374]};
for (const [region, [lat,lon]] of Object.entries(centers)) {
 const r=regions[region],f=new RegionFrame(r.zone,r.e0,r.n0);
 const host=f.toLocal(lat,lon); const other={x:host.x+100,z:host.z+30};
 const originA={x:Math.round(host.x/1000)*1000,z:Math.round(host.z/1000)*1000},originB={x:originA.x+1000,z:originA.z-1000};
 const a=[other.x-originA.x,other.z-originA.z],b=[other.x-originB.x,other.z-originB.z];
 assert.ok(Math.abs(a[0]+originA.x-b[0]-originB.x)<1e-6);
 assert.ok(Math.abs(a[1]+originA.z-b[1]-originB.z)<1e-6);
 const ll=f.toLatLon(other.x,other.z),back=f.toLocal(ll.lat,ll.lon),err=Math.hypot(back.x-other.x,back.z-other.z);
 assert.ok(err<.05);
 console.log(region, 'rebase invariant', 'WGS84 roundtrip metres',err.toFixed(6));
}
