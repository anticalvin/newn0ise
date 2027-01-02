// The launch reel uses only our published game captures. It never reads from a
// gameplay save, touches the render loop, or controls the actual loading gate.
const ROOT='assets/mzanzi/launch/';
export function validateReel(data){
 const seen=new Set();return (Array.isArray(data?.shots)?data.shots:[]).filter(s=>{
  if(!s||typeof s.file!=='string'||!/^[a-z0-9-]+\.(jpg|webp|png)$/.test(s.file)||seen.has(s.file)||typeof s.title!=='string'||!s.title.trim()||s.title.length>64||typeof s.location!=='string'||s.location.length>64)return false;
  seen.add(s.file);return true;
 }).slice(0,12).map(s=>({file:s.file,title:s.title,location:s.location,focus:/^\d{1,3}% \d{1,3}%$/.test(s.focus||'')?s.focus:'50% 50%'}));
}
export async function mountMzanziReel(stage,{caption=null,owner=stage,dwell=7000}={}){
 if(!stage||stage.dataset.reelMounted)return;
 stage.dataset.reelMounted='1';
 let shots=[];try{const res=await fetch(new URL(ROOT+'reel.json',document.baseURI),{cache:'force-cache'});if(res.ok)shots=validateReel(await res.json());}catch{}
 if(!shots.length)return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),layers=[document.createElement('img'),document.createElement('img')];
 for(const img of layers){img.alt='';img.className='mz-reel-frame';img.decoding='async';img.setAttribute('aria-hidden','true');stage.appendChild(img);}
 let front=0,index=-1,timer=null,busy=false,closed=false,exhausted=false;
 const shown=()=>!closed&&stage.isConnected&&!owner.hidden&&!document.hidden;
 const reveal=async()=>{
  if(!shown()||busy)return;
  busy=true;
  try{
   const img=layers[1-front];img.classList.remove('is-back','is-shot');let shot;
   for(let tries=0;tries<shots.length;tries++){
    index=(index+1)%shots.length;shot=shots[index];img.style.objectPosition=shot.focus;
    try{img.src=new URL(ROOT+shot.file,document.baseURI).href;await img.decode();if(img.naturalWidth>0)break;}catch{}
    shot=null;
   }
   if(shot&&shown()){
    layers[front].classList.remove('is-shot');if(stage.classList.contains('has-shot'))layers[front].classList.add('is-back');img.classList.add('is-shot');front=1-front;
    stage.classList.add('has-shot');if(caption)caption.textContent=shot.title+(shot.location?' / '+shot.location:'');
   }else if(!shot){exhausted=true;}
  }finally{busy=false;schedule();}
 };
 const schedule=()=>{clearTimeout(timer);timer=null;if(!exhausted&&shown()&&(!stage.classList.contains('has-shot')||(!motion.matches&&shots.length>1)))timer=setTimeout(reveal,stage.classList.contains('has-shot')?dwell:0);};
 const observe=new MutationObserver(()=>{if(!stage.isConnected){close();return;}schedule();});
 function close(){closed=true;clearTimeout(timer);observe.disconnect();document.removeEventListener('visibilitychange',schedule);motion.removeEventListener('change',schedule);}
 observe.observe(owner,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',schedule);motion.addEventListener('change',schedule);
 schedule();
 return close;
}
