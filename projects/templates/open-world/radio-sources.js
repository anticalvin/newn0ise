// Explicit, source-reviewed playback allowlist. Radio Browser metadata does not
// authorize loading a broadcast. Add an entry only for a station whose provider
// or rights owner has explicitly supplied/authorized the HTTPS media endpoint
// for this n0ise use, retaining the permission evidence in the source review.
// Example shape: stationId: {url, mime, permission}. No approved direct endpoints
// have been supplied for the existing live lineup. They retain official embeds.
export const APPROVED_RADIO_SOURCES=Object.freeze({});
const MIMES=new Set(['audio/mpeg','audio/aac','audio/aacp','audio/ogg','audio/webm','audio/mp4','audio/wav','audio/x-wav']);
export function approvedRadioSource(sources,id){
 if(!Object.hasOwn(sources||{},id))return null;const s=sources[id];if(!s||typeof s.url!=='string'||typeof s.permission!=='string'||!s.permission.trim()||!MIMES.has(s.mime))return null;
 try{const u=new URL(s.url);if(u.protocol!=='https:'||u.username||u.password||u.hash)return null;return Object.freeze({url:u.href,mime:s.mime,permission:s.permission});}catch{return null;}
}
