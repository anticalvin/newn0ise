// Distant 3D CRT preview: the actual Orchard wallpaper asset and aspect-correct
// cover crop with a compact static desktop chrome. No screenshot of open apps,
// user data, iframe windows, or arbitrary remote images is needed.
import {wallpaper,WALLS} from '../desktop/icons.js';
import {validWallpaper} from '../desktop/wallpaper-bridge.js';

export function createDesktopPreview({canvas,onDraw=()=>{},makeImage=()=>new Image()}){
  const ctx=canvas.getContext('2d');
  let selected=null,readyImage=null;
  function redraw(){
    if(selected===null)return;
    const w=canvas.width,h=canvas.height;
    ctx.save();ctx.scale(w/640,h/480);
    if(readyImage){
      const iw=readyImage.naturalWidth,ih=readyImage.naturalHeight;
      const scale=Math.max(640/iw,480/ih),dw=iw*scale,dh=ih*scale;
      ctx.drawImage(readyImage,(640-dw)/2,(480-dh)/2,dw,dh);
    }else{
      ctx.fillStyle=WALLS[selected][2];ctx.fillRect(0,0,640,480);
    }
    ctx.fillStyle='#fbf8f3df';ctx.fillRect(0,0,640,29);
    ctx.fillStyle='#162036';ctx.font='bold 18px system-ui';ctx.fillText('   Orchard OS     File     Window     Help',10,21);
    ctx.fillStyle='#ffffff77';ctx.beginPath();ctx.roundRect(73,412,494,60,18);ctx.fill();
    ['#2575d6','#c1df30','#E66747','#a487db','#0b9198','#ffd881','#e4ecfb','#4728a9','#fc9270','#303448'].forEach((c,i)=>{
      ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(84+i*48,421,40,40,9);ctx.fill();
      ctx.fillStyle='#ffffffcf';ctx.fillRect(95+i*48,432,18,16);
    });
    ctx.restore();onDraw();
  }
  function setWallpaper(i){
    if(!validWallpaper(i)||i===selected)return;
    selected=i;readyImage=null;redraw();
    const im=makeImage();
    // Identity guard also rejects stale A→B→A completions. The palette
    // fallback remains if a bundled image fails to decode.
    current=im;
    im.onload=()=>{if(current!==im||!im.naturalWidth||!im.naturalHeight)return;readyImage=im;redraw()};
    im.src=wallpaper(i);
  }
  let current=null;
  return {setWallpaper,redraw,get wallpaper(){return selected}};
}
