import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareOrchidNavigation} from '../projects/templates/neural-net/orchid-web.js';
test('real HTTPS links and actual query search, credentials and local protocols refused',()=>{
 assert.equal(prepareOrchidNavigation('example.com/a?b=1').url,'https://example.com/a?b=1');
 assert.equal(new URL(prepareOrchidNavigation('South African plants','search').url).searchParams.get('q'),'South African plants');
 assert.equal(prepareOrchidNavigation('South African plants').kind,'search');
 for(const x of ['javascript:alert(1)','data:text/html,abc','http://example.com','https://user:pass@example.com','https://localhost/a','https://127.0.0.1','https://192.168.0.1','https://[::1]','https://evil.local','https://example.com:8080'])assert.throws(()=>prepareOrchidNavigation(x));
});
test('only official exact YouTube video IDs get opt-in privacy-enhanced embed',()=>{
 const id='AbCdEfGhI_j';
 for(const url of ['https://youtu.be/'+id,'https://www.youtube.com/watch?v='+id,'https://www.youtube.com/shorts/'+id]){
  const q=prepareOrchidNavigation(url);assert.equal(q.kind,'video');const u=new URL(q.embed);assert.equal(u.hostname,'www.youtube-nocookie.com');assert.equal(u.pathname,'/embed/'+id);assert.equal(u.searchParams.get('autoplay'),'0');assert.equal(q.url,'https://www.youtube.com/watch?v='+id);
 }
 assert.equal(prepareOrchidNavigation('https://youtube.com.fake.example/watch?v='+id).embed,undefined);
 assert.equal(prepareOrchidNavigation('https://music.youtube.com/watch?v='+id).embed,undefined);
 assert.equal(prepareOrchidNavigation('https://youtube.com/watch?v=bad').embed,undefined);
});
