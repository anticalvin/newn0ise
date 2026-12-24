/* Renders one small picture of every Lab sketch into assets/lab-thumbs.webp (a sheet) and assets/lab-thumbs.json (the order).
   Run by hand after adding sketches: node tools/lab-thumbs.mjs. Uses the recipe renderer (tools/design/make.mjs); needs a network for p5. */
import {writeFileSync} from 'node:fs';
import {createMaker,library,plan} from './design/make.mjs';
import {launch} from './cdp.mjs';
const SIZE = 100, COLS = 16, WORKERS = 2, all = [...library().sketches.values()], shots = {}, failed = [];
const makers = Array.from({length:WORKERS},createMaker), queue = [...all]; let done = 0;
/* sketches that read a picture get a simple portrait-like one */
const sun = 'function setup(){createCanvas(700,700);noStroke()}function draw(){for(let y=0;y<height;y+=4){fill(lerp(20,240,y/height),lerp(40,150,y/height),lerp(110,90,y/height));rect(0,y,width,4)}fill(255,240,200);circle(width*.5,height*.45,width*.5);fill(16,12,30);rect(0,height*.72,width,height*.3)}';
await Promise.all(makers.map(async m => { for (let s; (s = queue.shift());) {
  const steps = [...(s.picture ? [{id:'pic',sketch:sun,frames:1}] : []),{id:'art',sketch:s.code,frames:s.picture ? 20 : /utomat/.test(s.family) || s.id === 'rules' ? 420 : 90,...(s.picture ? {on:'pic'} : {})}];
  try { shots[s.id] = (await m.draw(plan({size:[264,264].map(v => v*2),steps}))).images.art; } catch (e) { failed.push(s.id+': '+e.message); }
  if (++done%40 === 0) console.log(done+' of '+all.length);
} }));
makers.forEach(m => m.close());
const b = await launch({width:400,height:400}); await b.open('/404.html','true');
await b.eval(`window.c=document.createElement('canvas');c.width=${COLS*SIZE};c.height=${Math.ceil(all.length/COLS)*SIZE};window.g=c.getContext('2d');g.fillStyle='#111';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';1`);
for (let i = 0; i < all.length; i++) if (shots[all[i].id]) await b.eval(`(async()=>{const i=new Image();i.src='data:image/png;base64,${shots[all[i].id].toString('base64')}';await i.decode();const X=${i%COLS*SIZE},Y=${Math.floor(i/COLS)*SIZE},S=${SIZE};g.drawImage(i,X,Y,S,S);
  /* thin lines on black vanish at this size: lift dark pictures, at most three times */
  const d=g.getImageData(X,Y,S,S),h=[];for(let k=0;k<d.data.length;k+=4)h.push(Math.max(d.data[k],d.data[k+1],d.data[k+2]));h.sort((a,b)=>a-b);const top=h[Math.floor(h.length*.97)],gain=Math.min(3,Math.max(1,215/Math.max(1,top)));if(gain>1.05){for(let k=0;k<d.data.length;k+=4)for(let c=0;c<3;c++)d.data[k+c]=d.data[k+c]>22?Math.min(255,22+(d.data[k+c]-22)*gain):d.data[k+c];g.putImageData(d,X,Y);}})()`);
const sheet = await b.eval(`c.toDataURL('image/webp',.6)`); b.close();
writeFileSync('assets/lab-thumbs.webp',Buffer.from(sheet.split(',')[1],'base64')); writeFileSync('assets/lab-thumbs.json',JSON.stringify({size:SIZE,cols:COLS,names:all.map(s => s.id)})+'\n');
console.log(all.length+' sketches'+(failed.length ? ', not drawn:\n'+failed.join('\n') : ', all drawn')); process.exit(0);
