// The browser, not Neural-Net, owns remote navigation. No proxy, fetch,
// credentials, arbitrary iframe or CSP bypass. Search and video open only
// after the person selects the resulting explicit address.
const YT=new Set(['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com','youtube-nocookie.com']);
const malformed=t=>typeof t!=='string'||!t.trim()||t.length>2048||/[\u0000-\u001f\u007f]/.test(t);
const local=h=>/^(?:localhost|[^.]+|\[.*\]|\d+(?:\.\d+){3})$/i.test(h)||/\.(?:localhost|local|internal|test|invalid)$/i.test(h);
const scheme=/^[a-z][a-z0-9+.-]*:/i;
const domain=/^(?:[\w-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#]|$)/i;
function videoId(u) {
 if(!YT.has(u.hostname))return null;
 const p=u.pathname.split('/').filter(Boolean);const id=u.hostname==='youtu.be'?p[0]:u.pathname==='/watch'?u.searchParams.get('v'):['embed','shorts','live'].includes(p[0])?p[1]:null;
 return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null;
}
export function prepareOrchidNavigation(raw,mode='auto') {
 if(malformed(raw))throw Error('Enter a website or a search query.');
 const text=raw.trim();if(mode==='search'||(!scheme.test(text)&&!domain.test(text))){
  if(text.length>500)throw Error('Search is limited to 500 characters.');
  const u=new URL('https://duckduckgo.com/');u.searchParams.set('q',text);return {kind:'search',url:u.href,label:'Search the web',input:text};
 }
 let u;try{u=new URL(scheme.test(text)?text:'https://'+text);}catch{throw Error('Enter a valid HTTPS address.');}
 if(u.protocol!=='https:'||u.username||u.password||local(u.hostname)||u.port&&u.port!=='443')throw Error('Use a normal public HTTPS website without credentials or a custom port.');
 const id=videoId(u);
 return id?{kind:'video',url:'https://www.youtube.com/watch?v='+id,label:'Open video',embed:'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=0&playsinline=1&rel=0',input:text}:{kind:'web',url:u.href,label:'Open website',input:text};
}
const el=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b;};
const out=(url,label)=>{const a=el('a',label,'orchid-launch');a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;};
export function mountOrchidWeb(host) {
 const root=el('section','','orchid-web'),head=el('header','','orchid-web-head'),address=el('div','','orchid-address');
 head.append(el('strong','BROWSER'),el('small','Web links · external browser or supported player'));root.append(head);
 const form=el('form','','orchid-address-form'),label=el('label','Address or search query'),input=el('input');input.type='text';input.placeholder='example.com or a search…';input.maxLength=2048;input.autocomplete='off';input.autocapitalize='none';input.spellcheck=false;label.append(input);form.append(label);
 const go=el('button','Go');go.type='submit';form.append(go,button('Search',()=>navigate('search')));form.onsubmit=e=>{e.preventDefault();navigate('auto');};address.append(form);root.append(address);
 const status=el('p','Enter an address to prepare a link. No website is loaded until you choose how to open it.','orchid-web-status');status.setAttribute('role','status');root.append(status);
 const result=el('div','','orchid-web-result'),history=el('div','','orchid-web-history');root.append(result,history);
 const prepared=[];let frame=null,last=null;
 function stop(){frame?.remove();frame=null;}
 function render(q){
  stop();last=q;result.replaceChildren();
  const card=el('article','','orchid-app');card.append(el('strong',q.kind==='search'?'Web search':q.kind==='video'?'Video link':'Website'),el('p',q.url,'orchid-destination'),out(q.url,q.label+' in browser'));
  if(q.embed){
    const info=el('small','Optional official YouTube privacy-enhanced player. Nothing plays automatically. Some sites or accounts block playback; the external link always remains.');
    card.append(info,button('Open embedded video',()=>{
      if(frame)return;const f=frame=el('iframe');f.title='Video player (user selected)';f.sandbox='allow-scripts allow-same-origin allow-presentation';f.allow='encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.loading='lazy';
      f.src=q.embed;card.append(el('small','If the player is blank, unavailable or refuses embedding, use Open video in browser.'),f,button('Close player',()=>render(q)));
    }));
  }else card.append(el('small','Normal websites and search results open in your device browser. This terminal does not bypass sites’ frame restrictions.'));
  result.append(card);status.textContent='Ready. Choose Open in browser to navigate.';
  history.replaceChildren(el('small','Prepared links · this terminal only'));
  for(const row of prepared){history.append(button(row.input.slice(0,70),()=>{input.value=row.input;render(row);}));}
 }
 function navigate(mode){try{const q=prepareOrchidNavigation(input.value,mode);if(!prepared.some(x=>x.url===q.url)){prepared.unshift(q);if(prepared.length>8)prepared.pop();}render(q);}catch(e){stop();last=null;result.replaceChildren();status.textContent=e.message;}}
 host.append(root);
 return {pause(){stop();if(last?.embed)render(last);},close(){stop();root.remove();}};
}
