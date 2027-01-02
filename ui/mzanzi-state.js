// Local launcher preferences only; no cloud character or game save is modified.
export const PROFILE='n0.mzanzi.launch.v1', CUSTOM='n0.mzanzi.custom.v1', DRAFT='n0.mzanzi.draft.v1';
export const CITIES=Object.freeze({'joburg':{label:'Johannesburg',lat:-26.2041,lon:28.0473},'cape-town':{label:'Cape Town',lat:-33.9206,lon:18.4233},durban:{label:'Durban',lat:-29.8587,lon:31.0218}});
export function read(store,key){try{return JSON.parse(store.getItem(key)||'null')}catch{return null}}
export function validProfile(value){const {mode,city,kind,name}=value||{}; if(!['story','roam','online'].includes(mode)||!Object.hasOwn(CITIES,city)||!['sienna','male','custom'].includes(kind)||typeof name!=='string'||!name.trim()||name.trim().length>40)return null;return {mode,city,kind,name:name.trim()};}
// Keep the alternate-city interface reversible without migrating stored profiles.
export const STORY_START_CITY='joburg';
export const launchCity=(mode,city)=>mode==='story'?STORY_START_CITY:city;
export function localWorldURL(p,{resume=false}={}){p=validProfile(p);if(!p||p.mode==='online')throw new Error('Select a local profile');const q=new URLSearchParams({start:'world',mzanzi:'1',resume:'1'});if(!resume){const c=CITIES[launchCity(p.mode,p.city)];q.set('lat',c.lat);q.set('lon',c.lon)}return 'core.html?'+q;}
export function gameProfile(){try{if(new URLSearchParams(location.search).get('mzanzi')!=='1')return null;return validProfile(read(sessionStorage,PROFILE))}catch{return null}}

// Explicit Roam arrivals keep their selected city; Story has a fixed opening. The same
// URL on reload is a resume only for a recognized local Story/Roam profile.
export function localWorldOptions(q, profile, reloading=false){
  const p=validProfile(profile),local=q.get('mzanzi')==='1'&&p&&p.mode!=='online';
  const hasPlace=q.has('lat')&&q.has('lon'),homeResume=!!(local&&q.get('resume')==='1'&&(reloading||!hasPlace));
  const fixed=local&&p.mode==='story'&&hasPlace&&!homeResume?CITIES[STORY_START_CITY]:null;
  return {lat:!homeResume&&q.get('lat')?fixed?.lat??+q.get('lat'):undefined,lon:!homeResume&&q.get('lon')?fixed?.lon??+q.get('lon'):undefined,resume:q.get('resume')==='1',mzanziArrival:q.get('mzanzi')==='1'&&hasPlace&&!homeResume,homeResume,arrivalLat:hasPlace?+q.get('lat'):undefined,arrivalLon:hasPlace?+q.get('lon'):undefined};
}
