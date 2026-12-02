/* Builds the starter project: node studio-app/test/make-starter.cjs   (needs the preview server on 8790)
   Writes studio-app/starter/poster-photo.jpg (a generated, flat-looking dusk landscape: our own asset, no licence needed)
   and studio-app/starter/poster.n0studio.json (photo + Bézier shape + graph: Layer output -> Curves/Colour -> Composite with the shape as mask, Oscillator on the amount). */
const {chromium} = require('/Users/calvinkorkie_1/Downloads/node_modules/playwright');
const fs = require('fs'), path = require('path');
const out = path.join(__dirname,'..','starter');
(async () => {
  fs.mkdirSync(out,{recursive:true});
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto('http://127.0.0.1:8790/studio-app.html'); await p.waitForFunction(() => typeof StudioProc !== 'undefined' && typeof StudioDocument !== 'undefined');
  const photo = await p.evaluate(() => {
    const W = 810,H = 1440,c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    let seed = 11; const rnd = () => (seed = (seed*1664525+1013904223)>>>0)/4294967296;
    const sky = g.createLinearGradient(0,0,0,H*.7); sky.addColorStop(0,'#6f7b8f'); sky.addColorStop(.55,'#b49a8a'); sky.addColorStop(1,'#d9b48a'); g.fillStyle = sky; g.fillRect(0,0,W,H);
    const sun = g.createRadialGradient(W*.62,H*.46,0,W*.62,H*.46,W*.34); sun.addColorStop(0,'#f6e3b8'); sun.addColorStop(.25,'#e8c58f88'); sun.addColorStop(1,'#e8c58f00'); g.fillStyle = sun; g.fillRect(0,0,W,H);
    g.fillStyle = '#f2dcae'; g.beginPath(); g.arc(W*.62,H*.46,W*.085,0,Math.PI*2); g.fill();
    const hills = [['#8c7d78',.56,.05,.9],['#6d6663',.62,.07,1.7],['#4b4a4d',.7,.09,2.6],['#2f3236',.8,.12,3.4]];
    for (const [col,base,amp,f] of hills) { g.fillStyle = col; g.beginPath(); g.moveTo(0,H); for (let x = 0; x <= W; x += 6) g.lineTo(x,H*base+Math.sin(x/W*f*6.28+f)*H*amp*.5+Math.sin(x/W*f*17+f*3)*H*amp*.12); g.lineTo(W,H); g.closePath(); g.fill(); }
    g.fillStyle = '#1d1f23'; for (let i = 0; i < 26; i++) { const x = rnd()*W, h = 40+rnd()*110, y = H*(.84+rnd()*.12); g.beginPath(); g.moveTo(x,y-h); g.lineTo(x-h*.16,y); g.lineTo(x+h*.16,y); g.fill(); }
    const id = g.getImageData(0,0,W,H),d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd()-.5)*18; d[i] += n; d[i+1] += n; d[i+2] += n; } g.putImageData(id,0,0);
    return c.toDataURL('image/jpeg',.8);
  });
  fs.writeFileSync(path.join(out,'poster-photo.jpg'),Buffer.from(photo.split(',')[1],'base64'));
  const json = await p.evaluate(src => {
    const D = StudioDocument, doc = D.create('portrait',false);
    doc.name = 'Mixed-media poster';
    const img = D.layer('image',{name:'Photo',src,width:1080,height:1920,x:0,y:0});
    /* six smooth anchors on a blob, tangent handles for a round-ish curve */
    const n = 6,pts = []; for (let i = 0; i < n; i++) { const a = i/n*Math.PI*2-Math.PI/2,r = [430,360,470,380,440,350][i],k = r*4/3*Math.tan(Math.PI/(2*n)); pts.push([Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r-120),Math.round(-Math.sin(a)*k),Math.round(Math.cos(a)*k)]); }
    const shape = D.layer('path',{name:'Poster shape (mask)',points:pts,closed:true,fill:'#ffffff',stroke:'#ffffff',strokeWidth:0,visible:false});
    const graph = StudioProc.posterGraph(img.id,shape.id);
    const g = D.layer('procgraph',{name:'Poster graph',graph});
    doc.layers = [g,shape,img];
    return JSON.stringify(doc);
  },photo);
  fs.writeFileSync(path.join(out,'poster.n0studio.json'),json);
  console.log('wrote',(json.length/1024).toFixed(0)+' KB project,',(photo.length*.75/1024).toFixed(0)+' KB photo');
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
