(async()=>{
  /* contact sheet of the real renderer: each pose from the front and the side. POSES from window.__SHEET_POSES (set by tools/pose-sheet.mjs) */
  const names=window.__SHEET_POSES||Object.keys(window.__tools.POSES),views=window.__SHEET_VIEWS||['front','side'];
  const W=window.__SHEET_W||120,Hh=window.__SHEET_H||160,cols=Math.min(window.__SHEET_COLS||10,Math.floor((window.__SHEET_COLS||10)/views.length)),rows=Math.ceil(names.length/cols);
  const cv=document.createElement('canvas');cv.width=cols*views.length*W;cv.height=rows*(Hh+14);const g=cv.getContext('2d');g.fillStyle='#3a3a3e';g.fillRect(0,0,cv.width,cv.height);g.font='11px sans-serif';g.fillStyle='#fff';
  const load=u=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=u;});
  for(let n=0;n<names.length;n++){const cx=(n%cols)*views.length*W,cy=Math.floor(n/cols)*(Hh+14);g.fillText(names[n],cx+4,cy+11);
    for(let v=0;v<views.length;v++){const u=window.__tools.renderThumb({kind:'body',pose:names[n],view:views[v],w:W,h:Hh});g.drawImage(await load(u),cx+v*W,cy+14);}}
  return cv.toDataURL('image/png');
})()
