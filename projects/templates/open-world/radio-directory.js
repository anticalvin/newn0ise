// Radio Browser is a public-domain DIRECTORY, not a licence for any broadcast.
// No URL from a directory response is ever retained or used by the audio player.
// Official API: https://api.radio-browser.info/ and /howto
const POOL='https://all.api.radio-browser.info', SEARCH='/json/stations/search?countrycode=ZA&order=name&limit=1000';
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const normalize=s=>String(s??'').toLowerCase().normalize('NFKC').replace(/[^a-z0-9]/g,'');
// Exact aliases for the existing dial only; never use fuzzy or substring matches
// (e.g. HOT Club and HOT Rock are not HOT 102.7FM).
const ALIASES=Object.freeze({'947':['947','94.7','947 FM','94.7 FM','947 Johannesburg','94.7 Highveld Stereo'],kaya:['Kaya FM','Kaya FM 95.9'],ecr:['ECR - East Coast Radio -KwaZulu Natal'],vuma:['Vuma FM'],tuks:['Tuks FM 107.2'],atlantis:['Radio Atlantis 107.9FM'],rosestad:['Radio Rosestad 100.6 FM'],ofm:['OFM 94 & 97 FM Bloemfontein'],jozi:['Jozi FM (HiFi aac)']});
export function matchDirectory(stations, rows) {
 const out=new Map();if(!Array.isArray(rows))return out;
 for(const s of stations){const names=new Set([s.name,...(ALIASES[s.id]||[])].map(normalize)),hits=new Map();
   for(const x of rows.slice(0,1000)){if(x?.countrycode!=='ZA'||typeof x.name!=='string'||!names.has(normalize(x.name))||typeof x.stationuuid!=='string'||!UUID.test(x.stationuuid))continue;
    const id=x.stationuuid.toLowerCase(),ok=x.lastcheckok===1||x.lastcheckok===true,prev=hits.get(id);hits.set(id,Boolean(ok||prev));}
   if(hits.size)out.set(s.id,Object.freeze({count:hits.size,checked:[...hits.values()].some(Boolean)}));
 }return out;
}
export function directoryServers(rows){if(!Array.isArray(rows))return [];return [...new Set(rows.slice(0,100).map(x=>x?.name).filter(n=>typeof n==='string'&&/^[a-z0-9-]+\.api\.radio-browser\.info$/i.test(n)).map(n=>'https://'+n.toLowerCase()))];}
export class RadioDirectory {
 constructor(stations,{fetcher=globalThis.window?.location?.protocol==='https:'?globalThis.fetch?.bind(globalThis):null,now=Date.now,random=Math.random}={}){this.stations=stations;this.fetcher=fetcher;this.now=now;this.random=random;this.matches=new Map();this.revision=0;this.until=0;this.pending=null;this.controller=null;}
 describe(id){const s=this.matches.get(id);return !s?'':s.checked?'Radio Browser listed · last directory check passed':'Radio Browser listed · last directory check unavailable';}
 async json(url){const c=new AbortController();this.controller=c;const timer=setTimeout(()=>c.abort(),4500);try{const r=await this.fetcher(url,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',headers:{Accept:'application/json'}});if(!r.ok)throw Error('Directory unavailable');const type=r.headers?.get('content-type'),size=Number(r.headers?.get('content-length'));if(type&&!/application\/(?:[a-z.+-]*\+)?json/i.test(type)||size>8e6)throw Error('Directory response invalid');return await r.json();}finally{clearTimeout(timer);if(this.controller===c)this.controller=null;}}
 refresh(){if(!this.fetcher||this.now()<this.until)return this.pending||Promise.resolve(false);if(this.pending)return this.pending;
  // The chooser never waits for the lookup: preserve the official player even
  // if the community directory or one of its mirrors is unreachable.
  const generation=this.revision;this.pending=(async()=>{let servers=[];try{servers=directoryServers(await this.json(POOL+'/json/servers'));}catch{/* pool may still answer station queries */}
   if(this.revision!==generation)return false;
   // Random starting mirror, bounded retries; never contact a directory-supplied media hostname.
   if(servers.length){const i=Math.min(servers.length-1,Math.floor(this.random()*servers.length));servers=[...servers.slice(i),...servers.slice(0,i)];}
   for(const server of [...servers.slice(0,2),POOL]){if(this.revision!==generation)return false;try{const rows=await this.json(server+SEARCH);if(!Array.isArray(rows))continue;if(this.revision!==generation)return false;this.matches=matchDirectory(this.stations,rows);this.until=this.now()+10*60*1000;this.revision++;return true;}catch{/* next mirror */}}
   if(this.revision===generation)this.until=this.now()+60*1000;return false;
  })().finally(()=>{this.pending=null;});return this.pending;
 }
 dispose(){this.revision++;this.controller?.abort();this.controller=null;this.matches.clear();this.until=0;}
}
