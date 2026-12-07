import {record} from './hub.js';
/* every sketch you run becomes (or updates) the Lab node, with the values that made it */
let t=0;const save=()=>{clearTimeout(t);t=setTimeout(()=>{try{record({tool:'lab',name:LABELS[current]||'Sketch',layers:[{name:LABELS[current]||'Sketch',kind:'p5'}],params:{Sketch:LABELS[current]||'Custom code',Seed:seed,Aspect:aspect,...Object.fromEntries(Object.entries(params||{}).map(([k,v])=>[k,typeof v==='number'?Math.round(v*100)/100:v]))}});}catch(e){}},1500);};
addEventListener('message',e=>{if(e.data&&e.data.n0ise)save();});document.addEventListener('change',save);document.addEventListener('input',save);

/* publishPath(points) in a sketch: the latest path is kept here, turned into a tube in the 3D page, and sent again on Update so the same object keeps its look, paint and place */
{let labPath=null;const pid=(()=>{try{let v=localStorage.getItem('n0.labpath.id');if(!v){v='lp'+Math.random().toString(36).slice(2,10);localStorage.setItem('n0.labpath.id',v);}return v;}catch(e){return 'lp'+Math.random().toString(36).slice(2,10);}})();
  const bar=$('pathbar'),info=$('pathinfo');
  addEventListener('message',e=>{const d=e.data;if(!d||!d.n0ise||d.type!=='path'||e.source!==$('preview').contentWindow)return;
    import('./pathtube.js').then(m=>{const p=m.pathFromSketch(d);if(!p){info.textContent='The path needs at least 2 points.';bar.hidden=false;return;}labPath=p;bar.hidden=false;info.textContent='Path: '+(p.p.length/3)+' points';});});
  const send=async open=>{if(!labPath){return;}const [h,pt]=await Promise.all([import('./handoff.js'),import('./pathtube.js')]);
    const msg={id:pid,rev:Date.now(),path:labPath};
    await h.put(new Blob([JSON.stringify(msg)],{type:'application/json'}),{from:'lab',path:true},'lab-path');
    try{const bc=new BroadcastChannel('n0ise-lab-path');bc.postMessage(msg);bc.close();}catch(e){}
    if(open)window.open('studio.html#from=labpath','n0ise-3d');else $('status').textContent='Sent the new path to 3D.';};
  $('pathMake').addEventListener('click',()=>send(true));$('pathUpdate').addEventListener('click',()=>send(false));}
