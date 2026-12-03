'use strict';
/* Record-and-replay for the CDN scripts the pages load (three, bvh, spark, p5 …). The first run downloads and stores each file in
   tmp/cdn-cache (or $CDN_CACHE); later runs read from disk, so the suites run offline. If p5 itself can't be fetched and isn't cached,
   a tiny stand-in with the few calls the path test sketches use is served instead. */
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const dir = process.env.CDN_CACHE || path.join(__dirname,'..','..','tmp','cdn-cache');
const P5_STUB = `(function(){var cv,g;window.TWO_PI=Math.PI*2;window.width=600;window.height=600;
window.createCanvas=function(w,h){window.width=w;window.height=h;cv=document.createElement('canvas');cv.width=w;cv.height=h;document.body.appendChild(cv);g=cv.getContext('2d');return cv};
window.noLoop=function(){};window.loop=function(){};window.background=function(c){g.fillStyle='rgb('+c+','+c+','+c+')';g.fillRect(0,0,width,height)};window.noFill=function(){};window.stroke=function(){g.strokeStyle='#fff'};
window.fill=function(c){g.fillStyle=typeof c==='number'?'rgb('+c+','+c+','+c+')':c};window.noStroke=function(){};window.rect=function(x,y,w,h){g.fillRect(x,y,w,h)};window.randomSeed=function(){};window.noiseSeed=function(){};window.color=function(s){return s};
window.beginShape=function(){g.beginPath();window.__f=1};window.vertex=function(x,y){window.__f?g.moveTo(x,y):g.lineTo(x,y);window.__f=0};window.endShape=function(){g.stroke()};window.frameCount=0;
window.loadImage=function(){};
addEventListener('DOMContentLoaded',function(){setTimeout(function(){try{window.setup&&window.setup();window.draw&&window.draw();window.__fitInit&&window.__fitInit()}catch(e){window.onerror&&window.onerror(String(e.message),'',0)}},0)});})();`;
async function install(ctx) {
  fs.mkdirSync(dir,{recursive:true});
  await ctx.route(/^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com)\//,async route => {
    const url = route.request().url(), key = path.join(dir,crypto.createHash('sha1').update(url).digest('hex'));
    if (fs.existsSync(key+'.body')) { const meta = JSON.parse(fs.readFileSync(key+'.json','utf8')); return route.fulfill({status:200,headers:{'content-type':meta.type,'access-control-allow-origin':'*'},body:fs.readFileSync(key+'.body')}); }
    try {
      const res = await route.fetch(), body = await res.body();
      if (res.ok()) { fs.writeFileSync(key+'.body',body); fs.writeFileSync(key+'.json',JSON.stringify({url,type:res.headers()['content-type'] || 'text/javascript'})); }
      return route.fulfill({response:res,body});
    } catch (e) {
      if (/p5(\.min)?\.js/.test(url)) return route.fulfill({status:200,headers:{'content-type':'text/javascript'},body:P5_STUB});
      return route.abort();
    }
  });
}
module.exports = {install};
