// Repeatable headless visual audits. One evaluated model, a declared sequence
// of named physical cameras, and full-resolution CPU images for each channel.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { photo, text, VIEWS, PHOTO_MODES } from '../src/model/photo.js';
import { bbox } from '../src/model/geom.js';
import { UNIT_M } from '../src/model/export.js';
import { encodePNG } from '../src/model/png.js';

export const SHOTS_SCHEMA = 'n0ise.model-shots.v1';
export const SHOT_LIMITS = Object.freeze({manifestBytes:256*1024,maxShots:24,maxImages:48,maxImageSamples:6_000_000,maxTotalSamples:36_000_000,largestAxis:2400});
const sha = data=>createHash('sha256').update(data).digest('hex');
const has = (list,n)=>list.some(x=>n===x||n.startsWith(x+'.'));
const own = (o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const require = (ok,m)=>{if(!ok)throw new Error(m);};
const plain = x=>x!=null&&typeof x==='object'&&!Array.isArray(x);
function keys(o,allowed,label){require(plain(o),label+' must be an object.');for(const k of Object.keys(o))require(allowed.includes(k),label+' has unknown key '+k+'.');}
function numeric(v,min,max,label,integer=false){require(typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max&&(!integer||Number.isInteger(v)),label+' must be '+(integer?'an integer ':'a number ')+'from '+min+' to '+max+'.');return v;}
function flag(o,k,def,label){if(!own(o,k))return def;require(typeof o[k]==='boolean',label+'.'+k+' must be true or false.');return o[k];}
function selectors(v,label){if(v===undefined)return [];require(Array.isArray(v)&&v.length<=128&&v.every(s=>typeof s==='string'&&s.length>0&&s.length<=256&&s===s.trim()),label+' must be an array of up to 128 nonblank part names.');return [...new Set(v)];}
function target(v,label){require(Array.isArray(v)&&v.length===3,v+' must be three coordinates for '+label+'.');return v.map(x=>numeric(x,-1e9,1e9,label));}

export function readShotPlan(file){
  const s=fs.statSync(file);require(s.isFile()&&s.size<=SHOT_LIMITS.manifestBytes,'Shot manifest needs a JSON file at most 256 KiB.');
  return JSON.parse(fs.readFileSync(file,'utf8'));
}
function cameraBounds(parts,scale){
  const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];
  for(const p of parts){const b=p.bbox||bbox(p.mesh);for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],b.min[k]*scale);mx[k]=Math.max(mx[k],b.max[k]*scale);}}
  return {centre:mn.map((v,k)=>(v+mx[k])/2),diameter:Math.max(1e-9,Math.hypot(...mx.map((v,k)=>v-mn[k])))};
}
function checkSelectors(parts,items,label){for(const item of items)require(parts.some(p=>has([item],p.name)),label+' matches no part: '+item+'.');}
export function resolveShotPlan(result,manifest){
  keys(manifest,['schema','shots'],'Shot manifest');require(manifest.schema===SHOTS_SCHEMA,'Shot manifest schema must be '+SHOTS_SCHEMA+'.');
  require(Array.isArray(manifest.shots)&&manifest.shots.length>=1&&manifest.shots.length<=SHOT_LIMITS.maxShots,'Shot manifest needs 1–'+SHOT_LIMITS.maxShots+' named shots.');
  const scale=UNIT_M[result.unit]||1, seen=new Set(),resolved=[];let images=0,samples=0;
  for(const [i,s] of manifest.shots.entries()){
    const label='Shot '+(i+1);
    keys(s,['id','view','az','el','projection','fov','target_m','span_m','size','aa','channels','only','hide','focus','section_m','floor','allowEmpty'],label);
    require(typeof s.id==='string'&&/^[a-z][a-z0-9-]{0,27}$/.test(s.id),label+'.id needs a lowercase slug (1–28 chars).');
    require(!seen.has(s.id),'Duplicate shot id: '+s.id+'.');seen.add(s.id);
    const q='Shot '+s.id,view=s.view??'hero';require(typeof view==='string'&&own(VIEWS,view),q+' has an unknown view: '+view+'.');
    const az=numeric(s.az??VIEWS[view][0],-360,360,q+'.az'),el=numeric(s.el??VIEWS[view][1],-89.9,89.9,q+'.el'),projection=s.projection??'orthographic';
    require(['orthographic','perspective'].includes(projection),q+'.projection must be orthographic or perspective.');
    const fov=numeric(s.fov??28,1,179,q+'.fov');
    const size=s.size??[800,600];require(Array.isArray(size)&&size.length===2,q+'.size must be [width,height].');
    const [w,h]=size.map(x=>numeric(x,96,SHOT_LIMITS.largestAxis,q+'.size',true)),aa=numeric(s.aa??1,1,3,q+'.aa',true),n=w*h*aa*aa;
    require(n<=SHOT_LIMITS.maxImageSamples,q+' exceeds 6 million antialiasing samples per image.');
    const channels=s.channels??['lit','clay','albedo','roughness'];
    require(Array.isArray(channels)&&channels.length>0&&channels.length<=PHOTO_MODES.length&&channels.every(x=>PHOTO_MODES.includes(x))&&new Set(channels).size===channels.length,q+'.channels must list distinct photo modes.');
    images+=channels.length;samples+=n*channels.length;
    require(images<=SHOT_LIMITS.maxImages&&samples<=SHOT_LIMITS.maxTotalSamples,'Shot manifest exceeds 48 images or 36 million total antialiasing samples. Split into smaller manifests.');
    const only=selectors(s.only,q+'.only'),hide=selectors(s.hide,q+'.hide'),focus=selectors(s.focus,q+'.focus');
    checkSelectors(result.parts,only,q+'.only');checkSelectors(result.parts,hide,q+'.hide');
    const selected=result.parts.filter(p=>(!only.length||has(only,p.name))&&!has(hide,p.name));
    require(selected.length>0,q+' has no selected geometry.');checkSelectors(selected,focus,q+'.focus');
    const focusParts=focus.length?selected.filter(p=>has(focus,p.name)):selected;
    const explicit=own(s,'target_m')&&own(s,'span_m');
    require(own(s,'target_m')===own(s,'span_m'),q+' needs both target_m and span_m, or neither for auto-fit.');
    require(explicit||projection==='orthographic',q+' needs explicit target_m and span_m for perspective.');
    const b=cameraBounds(focusParts,scale), t=target(explicit?s.target_m:b.centre,q+'.target_m'), span=numeric(explicit?s.span_m:b.diameter*1.12*Math.max(1,h/w),1e-9,1e9,q+'.span_m');
    let section;
    if(own(s,'section_m')){const x=s.section_m;require(Array.isArray(x)&&x.length===3&&['x','y','z'].includes(x[0])&&['+','-'].includes(x[2]),q+'.section_m must be [axis,metres,side-to-cut].');section=[x[0],numeric(x[1],-1e9,1e9,q+'.section_m'),x[2]];}
    const floor=flag(s,'floor',false,q),allowEmpty=flag(s,'allowEmpty',false,q);
    // Auto-fit is resolved exactly once in metres before any channel renders.
    // This generated plan is valid input again; no per-revision reframing.
    const shot={id:s.id,view,az,el,projection,fov,target_m:[...t],span_m:span,size:[w,h],aa,channels:[...channels],only,hide,focus,...(section?{section_m:section}:{}),floor,allowEmpty};
    resolved.push({shot,selected:autoParts(selected),framing:explicit?'explicit':'resolved-auto-fit'});
  }
  return {scale,resolved,images,samples,locked:{schema:SHOTS_SCHEMA,shots:resolved.map(x=>x.shot)}};
}
const autoParts=parts=>parts.map(p=>p.name);

function maskStats(r){
  let visiblePixels=0,sum=0,x0=r.width,y0=r.height,x1=-1,y1=-1;
  for(let y=0;y<r.height;y++)for(let x=0;x<r.width;x++){const a=r.rgba[(y*r.width+x)*4+3];if(!a)continue;visiblePixels++;sum+=a;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  return {visiblePixels,coverage:sum/(255*r.width*r.height),boundsPx:visiblePixels?[x0,y0,x1+1,y1+1]:null,touchesFrame:visiblePixels>0&&(x0===0||y0===0||x1===r.width-1||y1===r.height-1)};
}
const CW=400,CH=288,TH=40,COLS=3,ROWS=3;
function pasteThumbnail(dst,dw,x,y,src,sw,sh){
  const k=Math.min(1,(CW-12)/sw,(CH-TH-8)/sh),w=Math.max(1,Math.floor(sw*k)),h=Math.max(1,Math.floor(sh*k)),ox=x+Math.floor((CW-w)/2),oy=y+TH+Math.floor((CH-TH-h)/2);
  // Box averaging of actual RGB pixels. Never invent a larger image, stretch
  // the aspect ratio, rerender the thumbnail, or retain every full-size frame.
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const sx=Math.floor(i*sw/w),ex=Math.min(sw,Math.ceil((i+1)*sw/w)),sy=Math.floor(j*sh/h),ey=Math.min(sh,Math.ceil((j+1)*sh/h)),n=(ex-sx)*(ey-sy),sum=[0,0,0];
    for(let b=sy;b<ey;b++)for(let a=sx;a<ex;a++){const q=(b*sw+a)*3;for(let c=0;c<3;c++)sum[c]+=src[q+c];}
    const d=((oy+j)*dw+ox+i)*3;for(let c=0;c<3;c++)dst[d+c]=Math.round(sum[c]/n);
  }
  return [ox,oy,w,h];
}
const png=(rgb,w,h)=>encodePNG(rgb,w,h,b=>zlib.deflateSync(b));
const exists=p=>{try{fs.lstatSync(p);return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}};
function publish(stage,out,files){
  // Reserve the destination exclusively after all renders have succeeded.
  // Copy files with EXCL, report.json last; never replace a pre-existing path.
  fs.mkdirSync(out);
  const copied=[];
  try{for(const f of files){fs.copyFileSync(path.join(stage,f),path.join(out,f),fs.constants.COPYFILE_EXCL);copied.push(f);}}
  catch(e){for(const f of copied)try{fs.unlinkSync(path.join(out,f));}catch{}try{fs.rmdirSync(out);}catch{}throw e;}
}

export function runShotAudit(result,manifest,out,source){
  const plan=resolveShotPlan(result,manifest),dest=path.resolve(out),parent=path.dirname(dest);
  require(!exists(dest),'Shot output already exists. Choose a fresh directory; no files were overwritten.');
  fs.mkdirSync(parent,{recursive:true});
  const stage=fs.mkdtempSync(path.join(parent,'.n0-shots-')),files=[],reports=[],pages=[];
  const write=(f,data)=>{fs.writeFileSync(path.join(stage,f),data);files.push(f);return sha(data);};
  const base={schema:'n0ise.model-shot-report.v1',render:'CPU native preview',sourceSha256:typeof source==='string'?sha(source):null,sourceUnit:result.unit||'m',limits:SHOT_LIMITS,totalImages:plan.images,totalSamples:plan.samples};
  let page=null,entries=0;
  const flush=()=>{if(!page)return;const bytes=png(page.rgb,page.width,page.height),file='contact-'+String(pages.length+1).padStart(2,'0')+'.png';pages.push({file,width:page.width,height:page.height,sha256:write(file,bytes),tiles:page.tiles});page=null;};
  const addContact=(r,s,mode,file,coverage)=>{
    if(!page){const n=Math.min(COLS*ROWS,plan.images-entries);page={width:COLS*CW,height:Math.ceil(n/COLS)*CH,tiles:[]};page.rgb=new Uint8Array(page.width*page.height*3).fill(29);}
    const i=page.tiles.length,x=(i%COLS)*CW,y=Math.floor(i/COLS)*CH;
    text(page.rgb,page.width,page.height,s.id, x+10,y+17,12,[240,240,241]);
    text(page.rgb,page.width,page.height,mode.toUpperCase()+' / '+r.width+'x'+r.height+(coverage.visiblePixels?'':' / EMPTY'),x+10,y+33,10,[215,179,112]);
    const bounds=pasteThumbnail(page.rgb,page.width,x,y,r.rgb,r.width,r.height);
    page.tiles.push({file,shot:s.id,mode,thumbnailBoundsPx:bounds});
    entries++;if(page.tiles.length===COLS*ROWS||entries===plan.images)flush();
  };
  try{
    for(const {shot:s,selected,framing} of plan.resolved){
      const o={view:s.view,az:s.az,el:s.el,fov:s.fov,width:s.size[0],height:s.size[1],aa:s.aa,orthographic:s.projection==='orthographic',target:s.target_m.map(x=>x/plan.scale),span:s.span_m/plan.scale,only:s.only.length?s.only:undefined,hide:s.hide.length?s.hide:undefined,focus:s.focus.length?s.focus:undefined,section:s.section_m?[s.section_m[0],s.section_m[1]/plan.scale,s.section_m[2]]:undefined,floor:s.floor,transparent:true};
      const sr={id:s.id,framing,selectedParts:selected,projection:s.projection,target_m:s.target_m,span_m:s.span_m,mmPerPixelAtTarget:s.span_m/s.size[1]*1000,channels:[]};let camera=null;
      for(const mode of s.channels){
        // Keep the opaque RGB result (including wire overlays). Request cover
        // mask independently; its alpha measures geometric sample coverage,
        // not the material's actual transmissivity.
        const r=photo(result,{...o,mode}),coverage=maskStats(r);
        require(coverage.visiblePixels||s.allowEmpty,'Shot '+s.id+' / '+mode+' has no covered geometry. Check target, span, view and section; set allowEmpty only for intentional blank frames.');
        if(!camera){camera=r.camera;sr.camera={projection:camera.projection,target_m:camera.target.map(v=>v*plan.scale),verticalSpan_m:camera.verticalSpan*plan.scale,horizontalSpan_m:camera.horizontalSpan*plan.scale,eye_m:camera.eye.map(v=>v*plan.scale),az:s.az,el:s.el,fov:s.fov};}
        else require(JSON.stringify(r.camera)===JSON.stringify(camera),'Camera unexpectedly changed between channels of '+s.id+'.');
        const file=s.id+'--'+mode+'.png',bytes=png(r.rgb,r.width,r.height);
        sr.channels.push({mode,file,width:r.width,height:r.height,sha256:write(file,bytes),...coverage,...(r.depthRange!==undefined?{depthRange_m:r.depthRange?.map(v=>v*plan.scale)??null}: {})});
        addContact(r,s,mode,file,coverage);
      }
      reports.push(sr);
    }
    flush();
    const lockedFile='locked-shots.json',lockedSha256=write(lockedFile,JSON.stringify(plan.locked,null,2)+'\n');
    const report={...base,lockedFile,lockedSha256,shots:reports,contactPages:pages,note:'Contact pages are reduced actual RGB previews. Covered pixels measure geometric raster samples, not material opacity. Orthographic target/span and view axes are locked; eye distance along the axis can change as scene bounds change. Depth is normalized per view.'};
    write('report.json',JSON.stringify(report,null,2)+'\n');
    publish(stage,dest,files);
    return report;
  }finally{fs.rmSync(stage,{recursive:true,force:true});}
}
