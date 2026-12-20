import {launch} from './cdp.mjs';
import assert from 'node:assert/strict';
const b=await launch({width:1120,height:740});
try{
 await b.open('/desktop.html','!!window.N0Desktop');
 const ev=expr=>b.eval(expr);
 await ev("desk.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:250,clientY:160}))");
 assert.equal(await ev("document.querySelector('.menupop').style.left"),'250px');
 await ev("document.querySelector('.menupop button').click()");
 assert.ok(await ev("!!document.querySelector('.win')"));
 await ev("N0Desktop.wm.close(N0Desktop.wm.active)");
 await b.sleep(500);
 const mouse=(type,x,y)=>b.send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});
 const r=await ev("document.querySelector('.desktop-icon').getBoundingClientRect().toJSON()");
 await mouse('mousePressed',r.x+36,r.y+25);await mouse('mouseMoved',350,290);await mouse('mouseReleased',350,290);
 await b.sleep(350);
 assert.ok(Math.abs(await ev("document.querySelector('.desktop-icon').getBoundingClientRect().x")-314)<3);
 await b.open('/desktop.html','!!window.N0Desktop');
 assert.ok(Math.abs(await ev("document.querySelector('.desktop-icon').getBoundingClientRect().x")-314)<3);
 await ev("N0Desktop.open('core')");
 assert.equal(await ev("!!N0Desktop.wm.get('core')"),false);
 for(const value of ['incorrect','Kloof-409']){
   await ev("document.querySelector('input[type=password]').value='"+value+"';document.querySelector('.dialog form').requestSubmit()");
   assert.equal(await ev("!!N0Desktop.wm.get('core')"),value!=='incorrect');
 }
 console.log('Context menu, note, drag, restore, beta lock and unlock passed',b.errors);
}finally{b.close()}
