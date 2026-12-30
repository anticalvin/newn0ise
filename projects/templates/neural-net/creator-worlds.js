// Account-bound publication is a review workflow, not arbitrary shared-world execution.
import {manifest,checkedRecord,newNotebook,NOTEBOOK} from './workshop.js';
export const CREATOR_FORMAT='n0.neural-creator/1';
const keys=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(x=>k.includes(x));
const n=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const vec=(v,a,b)=>Array.isArray(v)&&v.length===3&&v.every(q=>n(q,a,b));
const rgb=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const token=v=>typeof v==='string'&&/^[a-z0-9 -]{1,30}$/i.test(v);
const mat=v=>token(v)||(keys(v,['color','rough','metal','glow','power','from'])&&(!('color'in v)||rgb(v.color))&&(!('glow'in v)||rgb(v.glow))&&(!('rough'in v)||n(v.rough,0,1))&&(!('metal'in v)||n(v.metal,0,1))&&(!('power'in v)||n(v.power,0,28))&&(!('from'in v)||token(v.from)));
const optional=(o,k,f)=>!Object.hasOwn(o,k)||f(o[k]);
const trip=(v,a,b)=>n(v,a,b)||vec(v,a,b);
const bad=()=>{throw Error('Publication v1 supports self-contained static Film shapes, simple materials, flat ground and bounded light only. Remove unsupported fields or keep your richer scene in private Workshop.');};
export function validateCreatorManifest(m){
 if(!keys(m,['format','name','size','start','style','laws','scene'])||m.format!=='n0.neural-place/1'||typeof m.name!=='string'||m.name.length<1||m.name.length>40||!n(m.size,10,200)||!vec(m.start,-200,200)||!token(m.style)||!keys(m.laws,['g','jump','swim','time'])||!n(m.laws.g,.05,3)||m.laws.jump!==1||m.laws.swim!==false||m.laws.time!==1)bad();
 const s=m.scene;if(!keys(s,['things','lamps','ground','time','weather'])||!Array.isArray(s.things)||s.things.length>900||!Array.isArray(s.lamps)||s.lamps.length>16||!optional(s,'time',v=>n(v,0,24)||token(v))||!optional(s,'weather',token))bad();
 if(s.ground&&! (keys(s.ground,['shape','material','size'])&&s.ground.shape==='flat'&&mat(s.ground.material)&&n(s.ground.size,1,1000)))bad();
 for(const t of s.things){if(!keys(t,['shape','kit','at','size','turn','scale','material','bevel'])||!( ['box','sphere','cylinder','cone','plane','wall','torus'].includes(t.shape)&&!t.kit || ['crate','bench','streetlamp','chair','table','bin','vending','phonebooth'].includes(t.kit)&&!t.shape )||!optional(t,'at',v=>vec(v,-180,180)||Array.isArray(v)&&v.length===2&&v.every(x=>n(x,-180,180)))||!optional(t,'size',v=>trip(v,.01,100))||!optional(t,'turn',v=>trip(v,-360,360))||!optional(t,'scale',v=>trip(v,.01,20))||!optional(t,'bevel',v=>n(v,0,1))||!optional(t,'material',mat))bad();}
 for(const l of s.lamps){if(!keys(l,['at','color','power','aim','cone'])||!vec(l.at,-180,180)||!rgb(l.color)||!n(l.power,0,8000)||!optional(l,'aim',v=>vec(v,-180,180))||!optional(l,'cone',v=>n(v,5,160)))bad();}
 if(new TextEncoder().encode(JSON.stringify(m)).byteLength>240000)bad(); return structuredClone(m);
}
export function creatorDraft(doc,name){
 const r=doc?.format===NOTEBOOK?checkedRecord(doc):{...newNotebook(),scene:manifest(doc)};
 if(r.models.length)throw Error('Cloud submissions do not accept imported GLBs yet. Your full notebook remains private and exportable.');
 r.name=String(name||r.scene.name).trim().slice(0,40);r.scene.name=r.name;r.scene.scene.lamps??=[];
 return {...r,scene:validateCreatorManifest({...manifest(r.scene),name:r.name})};
}
export function publishedNotebook(row){if(!row||row.status!=='approved')throw Error('Only approved versions can be visited.');const m=validateCreatorManifest(row.manifest);return checkedRecord({...newNotebook(),name:m.name,scene:m,source:{kind:'creator-copy',id:row.id,authorId:row.authorId,author:row.author}});}
export const creatorAddress=id=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id||'')?'creator:'+id:null;
export async function creatorRpc(api,p,expectedAccount){
 const session=await api.getAccountSession();if(!session?.user?.id)throw Error('Sign in to your existing n0ise account.');
 if(expectedAccount&&session.user.id!==expectedAccount)throw Error('Account switched. Refresh the creator portal.');
 const c=await api.getSupabaseClient();if(!c)throw Error('Creator service unavailable.');
 const {data,error}=await c.rpc('neural_creator_worlds',{p:{format:CREATOR_FORMAT,...p,expectedAccount:session.user.id}});
 if(error)throw Error('Creator service unavailable or not enabled yet. Your private notebook is unchanged.');
 if(!data?.ok)throw Error(data?.message||'Creator request refused.');
 if((await api.getAccountSession())?.user?.id!==session.user.id)throw Error('Account switched. Refresh the creator portal.');
 return data;
}
