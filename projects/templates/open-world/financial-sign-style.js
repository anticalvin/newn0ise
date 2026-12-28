// Hand-directed fictional South African streetscape identities. Original signs only.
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
 ['Tannie Trust','#863c51','#f5e0ab','#f3b45d','tannie','seal','A little more tomorrow.'],
 ['TeaTime Bank','#174d45','#f4e5c2','#e08460','teatime','tea-stamp','Time for a breather.'],
 ['Surprise Bank','#e8d54a','#392743','#ef7057','surprise','folded','Not quite what you expected.'],
 ['Bids & Bobs Bank','#284d8d','#f3e9b6','#f07c50','bids','stacked','All the little bits.'],
 ['Almost Nothing Bank','#e7e8df','#293437','#e58b3c','almost','negative','Keep the change.'],
 ['Skuld Savings','#773c37','#f0dfc1','#e6a74e','skuld','passbook','One little step.'],
 ['Till & Trade Bank','#503b31','#f9ecd4','#73c7b4','till','counter','Open for business.'],
 ['Boland-ish Savings','#453045','#f0d7a4','#aabf7c','boland','hills','A little closer to home.'],
 ['Absurd Bank','#a55343','#fff8e9','#252e44','absurd','theatrical','Banking, but make it dramatic.'],
 ['Fee & B','#66b8b5','#171d1d','#fff1c8','fee','receipt','Your money has a subscription.'],
 ['Four-Star Filling','#253a66','#fff4cf','#d7e855','fourstar','four-squares','Four stops, one road.'],
 ['Pavement Panther','#29292e','#f3de83','#b4a9e4','panther','paw-stride','Quick on the pavement.'],
 ['Excel-ish Fuel','#e39a45','#28374b','#f6dfb0','excelish','crosshatch','A little more road.'],
 ['Quest-ish Fuel','#273b50','#f5d7bb','#b9d94e','questish','horizon','Take the long way.'],
 ['Watt-ish Roadstop','#f0d24e','#293d52','#7ac6cd','wattish','zigzag','Charge up the day.'],
 ['M-B-Tank','#703a4b','#f6e8c6','#73c9bb','mbtank','block-initials','Onward, now now.'],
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

 case 'tannie':
  a.push(c(24,24,17,accent),c(24,24,13,'none',bg,1.6),l('M12 24Q24 9 36 24Q24 39 12 24Z',bg,2),c(24,24,2.8,bg),t('Tannie',43,20,28,fg,115,'serif',700,'start',true),r(166,4,84,40,accent,20),t('TRUST',208,24,16,'#402738',72,'sans',700,'middle'),l('M44 38H151',accent,1.3));break;
 case 'teatime':
  a.push(r(0,0,87,48,accent),p('M8 18H63L58 35Q35 43 13 35Z',fg),l('M63 19Q80 14 79 24Q77 30 60 30',fg,3),l('M15 43H61M28 14Q24 5 30 3M43 14Q39 5 45 3',bg,1.9),t('TeaTime',98,19,26,fg,151,'serif',700,'start',true),t('B A N K',102,36,11,fg,120,'mono'));break;
 case 'surprise':
  a.push(p('M178 0H256V48H203L174 25Z',accent),p('M203 7H244V34H203Z',fg),l('M203 7L223 22L244 7M203 34L216 22M244 34L230 22',bg,2),p('M221 2L225 7L231 5L229 11L235 15L228 16L224 22L221 16L214 14L220 10Z',bg),
  t('SURPRISE',9,19,24,fg,166,'heavy'),t('B A N K',13,36,11,fg,143,'mono'));break;
 case 'bids':
  a.push(r(0,0,256,5,accent),r(0,43,256,5,accent),r(8,8,36,14,fg),r(21,26,36,14,accent),t('BIDS & BOBS',69,20,24,fg,174,'cond'),t('B A N K',73,35,11,fg,126,'mono'));break;
 case 'almost':
  a.push(l('M5 5H251V43H5Z',fg,1.5),r(206,6,44,36,fg),c(228,24,12,'none',accent,3),t('ALMOST NOTHING',11,19,19,fg,186,'mono'),t('BANK',11,35,12,fg,78,'sans',700),l('M78 33H196',accent,2));break;
 case 'skuld':
  a.push(r(0,0,46,48,accent),r(7,6,31,36,fg,2),l('M11 11H33M11 21H33M11 27H33M11 33H25',bg,1.6),l('M15 6V42',bg,1.8),t('Skuld',57,20,28,fg,118,'serif',700,'start',true),t('SAVINGS',246,33,13,fg,94,'mono',700,'end'),l('M57 38H248',accent,1.5));break;
 case 'till':
  a.push(p('M0 0H64V48H0Z',accent),p('M8 22H53L58 41H5Z',bg),r(14,8,33,13,bg,1),r(17,11,27,7,fg),l('M15 29H48M15 34H48',fg,2),t('TILL & TRADE',73,18,24,fg,175,'cond'),t('B A N K',76,36,12,accent,162,'mono'),r(73,40,172,2,accent));break;
 case 'boland':
  a.push(r(0,0,72,48,accent),p('M0 35L21 13L37 26L56 7L72 27V48H0Z',bg),l('M0 42Q36 26 72 39',fg,1.6),t('Boland-ish',82,18,25,fg,170,'serif',700,'start',true),t('S A V I N G S',87,35,11,fg,158,'mono'));break;
 case 'absurd':
  a.push(p('M0 0H45Q16 24 38 48H0Z',accent),p('M256 0H211Q240 24 218 48H256Z',accent),l('M3 8Q21 17 3 40M253 8Q235 17 253 40',fg,1.6),
  t('ABSURD',128,19,28,fg,174,'serif',700,'middle',true),t('B A N K',128,36,11,fg,122,'mono',700,'middle'),c(128,4,1.7,fg));break;
 case 'fee':
  a.push(r(180,0,76,48,accent),p('M180 0L175 5L180 10L175 15L180 20L175 25L180 30L175 35L180 40L175 45L180 48Z',fg),t('FEE & B',15,24,34,fg,149,'heavy'),l('M192 8H242M192 14H232M192 20H242M192 31H242M192 37H232',fg,1.5),c(242,42,2,fg));break;
 case 'fourstar':
  a.push(r(0,0,256,4,accent),r(0,44,256,4,accent),
  ...[11,29,47,65].map(x=>p('M'+x+' 12l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',accent)),t('FOUR-STAR',83,19,20,fg,164,'heavy'),t('F I L L I N G',87,36,11,fg,157,'mono'));break;
 case 'panther':
  a.push(p('M0 0H64L50 48H0Z',accent),p('M11 34L19 20L29 15L40 19L46 34L29 39Z',bg),...[14,25,36,47].map((x,i)=>c(x,11+((i===0||i===3)?3:0),4,bg)),
  t('PAVEMENT',74,17,18,fg,176,'cond'),t('PANTHER',73,34,23,fg,175,'heavy',700,'start',true),r(72,43,174,2,accent));break;
 case 'excelish':
  a.push(p('M0 0H64L48 48H0Z',fg),l('M9 11L42 36M9 36L42 11M25 8V40',accent,3),
  t('EXCEL-ISH',75,21,26,fg,171,'heavy',700,'start',true),t('F U E L',80,37,11,fg,151,'mono'));break;
 case 'questish':
  a.push(r(0,0,256,5,accent),p('M8 37Q28 15 62 24L62 37Z',accent),l('M10 23L28 13L62 15M21 40L57 40',fg,1.8),t('QUEST-ISH',74,18,24,fg,174,'serif',700,'start',true),t('F U E L',78,36,12,accent,161,'mono'));break;
 case 'wattish':
  a.push(p('M0 0H60L45 48H0Z',fg),p('M27 3L12 25H28L17 46L44 18H29L38 3Z',accent),t('WATT-ISH',69,19,27,fg,178,'heavy'),t('ROADSTOP',73,37,13,fg,169,'mono'),r(70,42,176,3,accent));break;
 case 'mbtank':
  a.push(r(0,0,67,48,accent),r(67,0,65,48,fg),t('M-',33,24,32,bg,61,'heavy',700,'middle'),t('B-',99,24,32,bg,59,'heavy',700,'middle'),t('TANK',192,24,31,fg,114,'cond',700,'middle'),l('M138 42H249',accent,2));break;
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
