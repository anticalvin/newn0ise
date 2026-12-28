// Twelve hand-directed fictional South African streetscape identities. Original signs only.
// Display art, never account or payment logic. Protected EishBank/Cash Confusers remain on existing paths.
const rows=[
 ['First Naartjie Bank','#f38c39','#27162d','#f6e8cf','naartjie','geometric','Zest in your day.'],
 ['Ordinary Bank','#f1eadb','#262b28','#b75242','ordinary','editorial','Plain and simple.'],
 ['Oops Bank','#612bb3','#f7f479','#fefaf2','oops','bubble','Life happens.'],
 ['Vetplant Bank','#dfe6d8','#28513b','#cf964d','vetplant','botanical','Keep growing.'],
 ['Kleingeld Bank','#70dfcc','#162a36','#fff4dc','kleingeld','ledger','The small things count.'],
 ['Stoep Savings','#1a3e7b','#f8d77d','#f06d45','stoep','arcade','A place to put something aside.'],
 ['Tank You','#f2ca22','#25241f','#e6edd6','tank','raked','A little further.'],
 ['Orbit & Out','#35235c','#ffb641','#fdf7df','orbit','loop','Out past the horizon.'],
 ['Big Pump','#037e83','#fff7e7','#222e34','pump','industrial','Big on the road.'],
 ['Mollusk Motors','#8b293e','#e5ede9','#72e0c7','mollusk','ripple','Find your own pace.'],
 ['Entirely Energy','#e6e4cf','#633024','#dc6440','entirely','banded','For the whole journey.'],
 ['VeldVolt Fuel','#cfe240','#213a34','#f3f4ce','veldvolt','stencil','Go the extra veld.'],
];
const key=n=>String(n??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();
const num=s=>parseInt(s.slice(1),16);
export const FINANCIAL_IDENTITIES=Object.freeze(rows.map(([brand,bg,fg,accent,mark,layout,slogan])=>Object.freeze({brand,bg,fg,accent,mark,layout,slogan,financialArt:true,awn:num(bg),band:num(bg),words:num(fg)})));
const styles=new Map(FINANCIAL_IDENTITIES.map(s=>[key(s.brand),s]));
export function financialIdentityStyle(n){return styles.get(key(n))??null;}
const r=(x,y,w,h,fill,rx=0)=>({k:'rect',x,y,w,h,fill,rx});
const p=(d,fill,stroke=null,sw=0)=>({k:'path',d,fill,stroke,sw});
const c=(x,y,rad,fill,stroke=null,sw=0)=>({k:'circle',x,y,rad,fill,stroke,sw});
const l=(d,stroke,sw=1)=>p(d,'none',stroke,sw);
const t=(label,x,y,size,fill,max,face='sans',weight=700,anchor='start',italic=false)=>({k:'text',label,x,y,size,fill,max,face,weight,anchor,italic});
const textFace={sans:'Arial, Helvetica, sans-serif',heavy:'Arial Black, Arial, sans-serif',serif:'Georgia, Times New Roman, serif',mono:'Courier New, monospace',round:'Trebuchet MS, Arial, sans-serif',cond:'Impact, Arial Narrow, sans-serif'};
/* Unique layouts in normalized 256x48 sign coordinates. Each uses authored geometry,
   distinct letter hierarchy and asymmetric packing, not one icon/title template. */
export function financialSignScene(s){
 const {bg,fg,accent}=s, a=[r(0,0,256,48,bg)];
 switch(s.mark){
 case 'naartjie':
  a.push(p('M0 0H65L43 48H0Z',fg),c(23,24,14,accent),p('M23 9L23 39M10 17L36 31M10 31L36 17', 'none',bg,2.4),c(23,24,3,bg),
  t('FIRST NAARTJIE',73,19,19,fg,177,'heavy'),t('B A N K',73,35,10,fg,150,'mono',700),r(73,40,169,2,fg));break;
 case 'ordinary':
  a.push(r(4,4,248,40,bg),l('M5 5H251M5 43H251',fg,.9),t('Ordinary',17,24,30,fg,164,'serif',700,'start',true),r(185,10,61,28,fg),t('BANK',215.5,24,17,bg,52,'mono',700,'middle'),r(185,38,61,3,accent));break;
 case 'oops':
  a.push(p('M0 8Q24 0 49 7T95 8L95 48H0Z',accent),t('oops',46,24,32,bg,84,'round',700,'middle'),c(109,12,5,fg),c(118,6,2.4,accent),l('M108 20L116 37',fg,4),t('BANK',134,24,28,fg,112,'heavy'),p('M248 2L256 6V0Z',fg));break;
 case 'vetplant':
  a.push(l('M7 8H43V40H7Z',fg,1.5),p('M25 39L25 23Q7 20 11 11Q24 10 25 23Q37 8 42 16Q37 28 25 29Z',fg),p('M15 39H35L31 45H19Z',fg),t('Vetplant',56,21,28,fg,147,'serif',700,'start',true),t('BANK',242,33,13,fg,59,'sans',700,'end'),l('M56 36H175',fg,1.2));break;
 case 'kleingeld':
  a.push(r(0,0,256,7,fg),r(0,41,256,7,fg),r(187,7,69,34,fg),t('KLEINGELD',9,24,25,fg,172,'mono'),t('BANK',221,20,14,bg,62,'mono',700,'middle'),l('M201 29H241M201 34H241',accent,2),c(242,3.5,1.5,bg));break;
 case 'stoep':
  a.push(p('M185 48V20Q221 -12 256 20V48Z',accent),p('M197 48V24Q221 4 244 24V48Z',fg),p('M205 48V27Q221 15 236 27V48Z',bg),t('Stoep',14,22,29,fg,161,'serif',700,'start'),t('S A V I N G S',17,39,10,fg,154,'mono',700),r(7,6,3,36,accent));break;
 case 'tank':
  a.push(p('M0 0H256V48H0Z',bg),p('M198 0H225L203 48H176Z',accent),p('M225 0H256L234 48H203Z',fg),t('TANK',9,24,33,fg,101,'heavy',700,'start',true),t('YOU',113,24,32,fg,79,'heavy',700,'start',true),r(10,43,164,2,fg));break;
 case 'orbit':
  a.push(c(25,24,17,accent),l('M5 25Q27 2 45 18Q53 31 31 39Q12 43 7 34',fg,3),c(45,18,3,fg),t('ORBIT',55,22,26,fg,103,'sans',800),t('& OUT',158,22,24,accent,92,'round',700),l('M59 39Q145 34 244 39',accent,1.3));break;
 case 'pump':
  a.push(r(0,0,39,48,accent),r(6,8,27,32,fg),r(9,11,21,26,bg),t('BIG',48,24,31,fg,72,'heavy'),t('PUMP',122,24,31,fg,126,'cond'),c(19.5,17,3,fg),l('M14 27H25M14 31H25',fg,1.8));break;
 case 'mollusk':
  a.push(p('M0 0H39Q16 24 39 48H0Z',accent),l('M41 31Q15 43 12 23Q11 9 25 11Q35 13 30 23Q25 27 22 20',bg,3),t('Mollusk',47,19,26,fg,145,'round',700,'start',true),t('MOTORS',244,34,13,accent,99,'mono',700,'end'),l('M43 41H249',accent,1.5));break;
 case 'entirely':
  a.push(r(0,0,256,5,fg),r(0,43,256,5,fg),p('M0 5H39L60 43H0Z',accent),l('M12 14H35M12 24H42M12 34H49',fg,2.2),t('ENTIRELY',65,20,24,fg,181,'cond'),t('E N E R G Y',69,36,10,fg,165,'mono'),r(215,29,29,7,accent));break;
 case 'veldvolt':
  a.push(p('M0 0H48L34 48H0Z',fg),l('M17 43L15 12M17 25L7 16M17 31L29 20',accent,2.5),p('M31 5L22 24H34L23 43L42 19H30Z',accent),t('VELDVOLT',55,20,25,fg,194,'heavy'),t('F U E L',58,37,12,fg,170,'mono'),r(55,44,190,2,accent));break;
 default:return [];
 }
 return a;
}
export function drawFinancialIdentitySign(g,x,y,text,s,W,H){
 if(!s?.financialArt||typeof Path2D!=='function'||W<64||H<20)return false;
 const scene=financialSignScene(s);if(!scene.length)return false;
 g.save();g.beginPath();g.rect(x,y,W,H);g.clip();g.translate(x,y);g.scale(W/256,H/48);
 for(const q of scene){
  if(q.k==='text'){
   g.font=(q.italic?'italic ':'')+q.weight+' '+q.size+'px '+textFace[q.face];g.fillStyle=q.fill;g.textAlign=q.anchor==='middle'?'center':q.anchor==='end'?'right':'left';g.textBaseline='middle';
   g.fillText(q.label,q.x,q.y,q.max);
  }else if(q.k==='rect'){g.fillStyle=q.fill;g.fillRect(q.x,q.y,q.w,q.h);}
  else{
   const path=q.k==='circle'?new Path2D():new Path2D(q.d);if(q.k==='circle')path.arc(q.x,q.y,q.rad,0,Math.PI*2);
   if(q.fill&&q.fill!=='none'){g.fillStyle=q.fill;g.fill(path);}if(q.stroke&&q.sw){g.strokeStyle=q.stroke;g.lineWidth=q.sw;g.lineJoin='round';g.lineCap='round';g.stroke(path);}
  }
 }
 g.restore();return true;
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function financialSignSVG(s){
 const body=financialSignScene(s).map(q=>{
  const {fill}=q;if(q.k==='rect')return '<rect x="'+q.x+'" y="'+q.y+'" width="'+q.w+'" height="'+q.h+'" fill="'+fill+'"/>';
  if(q.k==='circle')return '<circle cx="'+q.x+'" cy="'+q.y+'" r="'+q.rad+'" fill="'+fill+'"'+(q.stroke?' stroke="'+q.stroke+'" stroke-width="'+q.sw+'"':'')+'/>';
  if(q.k==='path')return '<path d="'+q.d+'" fill="'+fill+'"'+(q.stroke?' stroke="'+q.stroke+'" stroke-width="'+q.sw+'" stroke-linejoin="round" stroke-linecap="round"':'')+'/>';
  return '<text x="'+q.x+'" y="'+q.y+'" fill="'+fill+'" font-family="'+textFace[q.face]+'" font-size="'+q.size+'" font-weight="'+q.weight+'" text-anchor="'+q.anchor+'" dominant-baseline="middle"'+(q.italic?' font-style="italic"':'')+'>'+esc(q.label)+'</text>';
 }).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="192" viewBox="0 0 256 48"><title>'+esc(s.brand)+' — original fictional game sign</title>'+body+'</svg>';
}
