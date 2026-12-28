import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import {registerHooks} from 'node:module';
const root=path.resolve(process.argv[2]||'.'),dir='projects/templates/open-world/',seen=new Set();registerHooks({resolve(spec,ctx,next){let r=next(spec,ctx);if(r.url.startsWith('file:')){let p=path.relative(root,fileURLToPath(r.url));if(!p.startsWith('..')&&!p.startsWith('node_modules/'))seen.add(p);}return r;}});
const imp=p=>import(pathToFileURL(path.join(root,dir+p)).href);
const {Daily}=await imp('daily.js'),{Goods}=await imp('goods.js'),{FOOD,menu}=await imp('daily-rules.js'),{paintShelfLabel,shelfArtFor,shelfRoomFromCell,foregroundShelfUV}=await imp('package-art.js');
const THREE=await import(pathToFileURL(path.join(root,'node_modules/three/build/three.module.js')).href);
function run(source){let record={credits:100};let w={driving:false,tour:{mode:false},walker:{swimming:false},brawl:{weapon:'fists',holster(){}},a:{player:{hp:50,maxHp:120}},play:{record},shell:{note(){}},say(){}};let l={w,data:{me:source||{goods:{items:[],list:[],n:1,clock:0}}},group:new THREE.Group(),save(){l.snapshot=JSON.parse(JSON.stringify(l.data.me))},pay(v){record.credits+=v;},night:{had(){return false}},gyms:{ate(){}}};let d=Object.create(Daily.prototype);Object.assign(d,{l,w,tables:{},held:null,shopAt:{k:'shop:convenience',prov:'WC',name:'Fictional Spaza',role:'clerk'},menuAt(){}});const g=new Goods(l.data.me.goods);d.own={g};
 const slot=menu(d.shopAt.k,d.shopAt.prov).findIndex(i=>i[0]==='Cold drink');assert(slot>=0&&FOOD['Cold drink'][0]===14);
 function buy(){d.take(slot);return held()}function held(){return {left:d.held?.left??null,items:g.items.map(x=>({...x})),credits:record.credits,part:structuredClone(d.me.part||null)};}
 function sip(){d.eat();d.stepFood(.6);d.stepFood(.6);return held()}
 return{d,g,l,buy,held,sip};
}
let a=run(),fresh=a.buy(),sip=a.sip();a.d.swap();let stowed=a.held(),second=a.buy();a.d.away(false);a.d.hold('Cold drink');let old=a.held();
assert.equal(fresh.left,3);assert.equal(sip.left,2);assert.equal(stowed.part['Cold drink'],2);assert.equal(second.left,2);assert.equal(second.credits,72);assert.equal(old.left,3);
let p=run();p.buy();p.sip();p.l.save();let recovered=run(p.l.snapshot);recovered.d.hold('Cold drink');let afterReload=recovered.held();assert.equal(afterReload.left,3);
let q=run();q.buy();q.d.swap();let fullNext=q.buy();q.d.away(false);q.d.hold('Cold drink');let fullOriginal=q.held();assert.equal(fullNext.left,3);assert.equal(fullOriginal.left,3);
const src=fs.readFileSync(path.join(root,dir,'places.js'),'utf8');seen.add(dir+'places.js');seen.add(dir+'shopdepth.js');const block=src.slice(src.indexOf('const ROOM ='),src.indexOf('/* Display-only original forecourt'));assert(block.includes('paintShelfLabel'));
function capture(){let logs=[],last=null,ctx={fillStyle:'',createLinearGradient(){return{addColorStop(){}}},fillRect(){},beginPath(){},moveTo(){},lineTo(){},arc(){},fill(){},save(){},rect(){},clip(){},restore(){},drawImage(){assert(last);logs.push(last);}};
 const canvas={getContext(){return ctx}};function paint(g,art,k,row,x,...rest){last=shelfArtFor(k,row,x)?.id;return paintShelfLabel(g,art,k,row,x,...rest)};
 const fn=new Function('document','THREE','paintShelfLabel','loadShelfAtlas',block+';return {ROOM,rooms}');let n=fn({createElement(){return canvas}}, {CanvasTexture:class{constructor(c){this.canvas=c}},SRGBColorSpace:'srgb'},paint,cb=>cb({}));n.rooms();
 const cats=['amenity:pharmacy','shop:chemist','shop:supermarket','shop:convenience','amenity:clinic','shop:clothes'].map(k=>{let cell=n.ROOM(k),cu=(cell%4)/4,cv=1-(Math.floor(cell/4)+1)/2;return{k,cell,shaderRoom:shelfRoomFromCell(cu,cv),foreground:foregroundShelfUV(cell,1,2,0,.3,.4,.8)?.id??null,menu:menu(k,'WC')?.map(x=>x[0])??null}});
 const counts=Object.fromEntries([...new Set(logs)].sort().map(k=>[k,logs.filter(x=>x===k).length]));return{cats,labels:logs.length,distinct:Object.keys(counts).length,counts};
}
const windowArt=capture();assert.equal(windowArt.labels,183);assert.equal(windowArt.distinct,28);assert.deepEqual(windowArt.cats.slice(0,4).map(x=>x.cell),[3,3,3,3]);assert.equal(windowArt.cats[4].cell,6);assert.deepEqual(windowArt.cats[0].menu,['First aid kit','Water']);assert.equal(windowArt.counts.fizzytaxi+windowArt.counts.fizzytaxibottle,15);
const files=Object.fromEntries([...seen].sort().map(k=>{let b=fs.readFileSync(path.join(root,k));return[k,createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')]}));
console.log(JSON.stringify({scope:'Real Daily.take/give/hold/eat/stepFood/swap/away, actual Goods constructor and JSON state, synthetic scene/player/save; native room classifier/paint function executed with mocked Canvas calls and actual package helpers. No live or GPU. No user state.',windowArt,drinks:{fresh,sip,stowed,second,old,afterReload,fullNext,fullOriginal},files},null,2));
