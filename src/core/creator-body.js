// One local creator body choice, scoped to the editable scene. Legacy scenes
// omit this field, preserving their previous Character Builder/global behavior.
export const BLANK_HANDOFF='n0.core.blankCharacter.v1';
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
export function checkCreatorBody(v) {
 if(v==null)return null;
 if(!plain(v)||v.version!==1||!['basic','human'].includes(v.mode))throw Error('Invalid creator body choice.');
 if(v.mode==='basic')return {version:1,mode:'basic'};
 const c=v.character;
 if(!plain(c)||c.format!=='n0character'||![1,2,3].includes(c.version)||!plain(c.look))throw Error('The chosen Character Builder look is missing or invalid.');
 if(JSON.stringify(c).length>16*1024*1024)throw Error('This character is too large for an editable Core project.');
 return {version:1,mode:'human',character:structuredClone(c)};
}
export function savedCreatorBody(storage) {
 try{return checkCreatorBody({version:1,mode:'human',character:JSON.parse(storage.getItem('n0.core.character')||'null')});}catch{return null;}
}
export function writeBlankHandoff(storage,character) {
 const body=checkCreatorBody({version:1,mode:'human',character});
 storage.setItem(BLANK_HANDOFF,JSON.stringify({created:Date.now(),body}));
 return body;
}
export function readBlankHandoff(storage,now=Date.now()) {
 try{const d=JSON.parse(storage.getItem(BLANK_HANDOFF)||'null');return d&&Number.isFinite(d.created)&&now>=d.created&&now-d.created<3600000?checkCreatorBody(d.body):null;}catch{return null;}
}
