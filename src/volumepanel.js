/* "Make 3D from a closed path": the panel for an object made by outline_volume(). It rebuilds a light preview while a slider moves and the full mesh when it
   stops, keeps the last good shape if a value cannot be built, and never touches the source outline. */
import {volumeScript} from './model/volume.js';
export function createVolumePanel({el,sec,sliderRow,chipRow,btn,toast,parent,getObj,rebuild,view}){
  const root=el('div');parent.appendChild(root);let timer=0,status=null,seq=0;
  const spec=()=>{const o=getObj();return o&&o.meta&&o.meta.volume?o.meta.volume:null;};
  const apply=(detail,final)=>{const o=getObj(),s=spec();if(!o||!s)return;
    const res=rebuild(o,volumeScript(s,detail),{final});
    if(status){status.textContent=res.ok?(res.triangles.toLocaleString()+' triangles'+(final?'':' · preview')+' · '+s.pts.length+' outline points kept'):('Could not rebuild: '+res.message+' '+(res.next||'')+' The previous shape is still in place.');status.dataset.ok=res.ok?'1':'0';}};
  const live=()=>{apply(0.3,false);clearTimeout(timer);const my=++seq;timer=setTimeout(()=>{if(my===seq)apply(1,true);},320);};
  function refresh(){
    root.textContent='';const s=spec();if(!s)return;
    const S=sec(root,'Make 3D from path','');S.classList.add('volume');
    const note=el('div','hint');note.textContent='Your outline is kept exactly. Change how it gets its depth; only the changes below rebuild the shape.';S.appendChild(note);
    chipRow(S,[['rounded','Rounded volume'],['extrude','Extrude']],v=>s.mode===v,v=>{s.mode=v;live();});
    sliderRow(S,'Depth',()=>s.depth,v=>{s.depth=Math.max(0.01,v);live();},0.02,2,0.01);
    sliderRow(S,'Edge roundness',()=>s.roundness,v=>{s.roundness=Math.max(0.005,v);live();},0.005,1,0.005);
    sliderRow(S,'Front / back',()=>s.bias,v=>{s.bias=Math.max(-1,Math.min(1,v));live();},-1,1,0.05);
    const fs=sec(root,'Fold guides','');
    s.folds.forEach((f,i)=>{const row=el('div','row');const lab=el('span','',`Fold ${i+1}`);row.appendChild(lab);
      const rm=btn('Remove','',()=>{s.folds.splice(i,1);refresh();apply(1,true);});row.appendChild(rm);fs.appendChild(row);
      sliderRow(fs,'Depth',()=>f.depth,v=>{f.depth=v;live();},-0.5,0.5,0.01);sliderRow(fs,'Width',()=>f.width||0.06,v=>{f.width=Math.max(0.01,v);live();},0.01,0.4,0.01);
      sliderRow(fs,'Start x',()=>f.x1,v=>{f.x1=v;live();},-1.5,1.5,0.01);sliderRow(fs,'Start y',()=>f.y1,v=>{f.y1=v;live();},-1.5,1.5,0.01);sliderRow(fs,'End x',()=>f.x2,v=>{f.x2=v;live();},-1.5,1.5,0.01);sliderRow(fs,'End y',()=>f.y2,v=>{f.y2=v;live();},-1.5,1.5,0.01);});
    fs.appendChild(btn('Add fold guide','',()=>{const xs=s.pts.map(p=>p[0]),ys=s.pts.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,w=Math.max(...xs)-Math.min(...xs);s.folds.push({x1:cx-w*0.25,y1:cy,x2:cx+w*0.25,y2:cy-w*0.1,depth:-0.06,width:0.06});refresh();apply(1,true);}));
    const vs=sec(root,'Views','');const row=el('div','row');row.appendChild(btn('Front','',()=>view('front')));row.appendChild(btn('Three-quarter','',()=>view('three-quarter')));vs.appendChild(row);
    status=el('div','hint');status.setAttribute('role','status');S.appendChild(status);
  }
  return {refresh};
}
