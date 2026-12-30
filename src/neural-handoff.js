// Explicit cross-tool private draft handoff. Existing IndexedDB store, a unique one-time ticket.
// No account tokens, no network publication, no executable content.
import {put,take} from './handoff.js';
import {manifest} from '../projects/templates/neural-net/workshop.js';
const pattern=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const key=id=>'neural-core-draft:'+id;
export function creatorTicket(hash=globalThis.location?.hash||''){
  const m=/^#creator=([a-f0-9-]{36})$/i.exec(hash);
  return m&&pattern.test(m[1])?m[1]:null;
}
export async function putNeuralDraft(doc,notice=''){
  const clean=manifest(doc), blob=new Blob([JSON.stringify(clean)],{type:'application/json'});
  if(blob.size>400000)throw Error('The private draft exceeds 400 KB.');
  const ticket=crypto.randomUUID();
  await put(blob,{from:'core',kind:'neural-draft',notice:String(notice).slice(0,500)},key(ticket));
  return ticket;
}
export async function takeNeuralDraft(ticket){
  if(!pattern.test(ticket||''))return null;
  const r=await take(key(ticket));
  if(!r||r.meta?.from!=='core'||r.meta?.kind!=='neural-draft'||!(r.blob instanceof Blob)||r.blob.size>400000)return null;
  try{return {doc:manifest(JSON.parse(await r.blob.text())),notice:String(r.meta.notice||'').slice(0,500)}}catch{return null}
}
