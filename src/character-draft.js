// Durable editable-character checkpoints. Native exports and launcher profiles remain independent.
export const KEYS=Object.freeze({look:'n0.human',pending:'n0.human.pending.v1',backup:'n0.human.backup.v1',core:'n0.core.character',game:'n0.mzanzi.custom.v1',edit:'n0.editCharacter'});
const parse=(s,k)=>{try{return JSON.parse(s.getItem(k)||'null')}catch{return null}};
const put=(s,k,v)=>{try{s.setItem(k,JSON.stringify(v));return true}catch{return false}};
const del=(s,k)=>{try{s.removeItem(k)}catch{}};
export const editable=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&!!o.hair&&typeof o.hair.style==='string'&&('base' in o||typeof o.gender==='number');
const native=o=>!!o&&o.format==='n0character'&&Number.isInteger(o.version)&&o.version>=1&&o.version<=3&&editable(o.look);
const checkpoint=o=>!!o&&typeof o.id==='string'&&Number.isFinite(o.at)&&editable(o.look);
function fingerprint(o){if(!o)return null;let h=2166136261;for(const c of JSON.stringify(o)){h=Math.imul(h^c.charCodeAt(0),16777619)}return (h>>>0).toString(16)}
export function draftStore(local,session){
 const current=()=>{const p=[parse(local,KEYS.pending),parse(session,KEYS.pending)].filter(checkpoint).sort((a,b)=>b.at-a.at);return p[0]||null};
 const primary=()=>{const o=parse(local,KEYS.look);return editable(o)?o:null};
 let expected=fingerprint(primary());
 function backup(){const p=primary();if(p)put(local,KEYS.backup,p)}
 function stage(look){if(!editable(look)||fingerprint(primary())!==expected)return null;const prev=current();backup();const o={id:globalThis.crypto?.randomUUID?.()||String(Date.now())+Math.random(),at:Math.max(Date.now(),(prev?.at||0)+1),base:fingerprint(primary()),look:structuredClone(look)};
  const durable=put(local,KEYS.pending,o),temporary=put(session,KEYS.pending,o);return {id:o.id,durable,temporary};
 }
 function commit(look,id=null){if(!editable(look))return {ok:false};if(fingerprint(primary())!==expected)return {ok:false,stale:true};const p=current();if(p&&(p.id!==id||p.base!==fingerprint(primary())))return {ok:false,stale:true};
  if(!put(local,KEYS.look,look))return {ok:false};expected=fingerprint(look);
  if(id){for(const s of [local,session])if(parse(s,KEYS.pending)?.id===id)del(s,KEYS.pending)}
  return {ok:true};
 }
 function startup(){const p=current(),old=primary();return p&&p.base===fingerprint(old)?{look:p.look,pending:p}:old?{look:old,pending:null,conflict:!!p}:p?{look:p.look,pending:p}:null}
 function choices(){const a=[],old=parse(local,KEYS.backup);if(editable(old))a.push({label:'Last completed backup',look:old});
  for(const [key,label,s] of [[KEYS.game,'MZANZI confirmed look',session],[KEYS.game,'MZANZI saved look',local],[KEYS.core,'Core published look',local]]){const v=parse(s,key);if(native(v)&&!a.some(x=>JSON.stringify(x.look)===JSON.stringify(v.look)))a.push({label,look:v.look,native:v})}
  const f=parse(local,'n0.looks');if(Array.isArray(f))for(const v of f.slice(0,24))if(editable(v?.look)&&!a.some(x=>JSON.stringify(x.look)===JSON.stringify(v.look)))a.push({label:'Favourite: '+String(v.name||'Saved look'),look:v.look});
  return a;
 }
 return {current,primary,backup,stage,commit,choices,startup};
}
