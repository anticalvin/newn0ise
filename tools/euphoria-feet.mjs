// Measures the lowest skinned vertex of the player's model against the ground (standing, then walking). node tools/euphoria-feet.mjs
import { launch } from './cdp.mjs';
const b = await launch({ width: 480, height: 320, gl: process.env.GL || 'swiftshader' }); await b.open('/core.html?start=blank'); const ev = b.eval;
await ev(`(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));window.__w=wait;const a=n0.app;for(let i=0;i<120&&!(a.phys.ready&&a.bchars&&a.bchars.userT);i++)await wait(500);await wait(2500);await n0.exec({cmd:'level.play'});await wait(3500);
window.__minY=()=>{const P=a.player,m=P.character.model,V=P.pos.constructor,v=new V();let lo=1e9,lx=0;m.group.updateMatrixWorld(true);m.group.traverse(o=>{if(!o.isSkinnedMesh||!o.visible)return;o.skeleton.update();const p=o.geometry.attributes.position,n=p.count;for(let i=0;i<n;i+=3){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);if(v.y<lo){lo=v.y}}});return +(lo-P.pos.y).toFixed(3)}})()`);
const rd = `JSON.stringify({stand:__minY(),spd:n0.app.player.speed.toFixed(2)})`;
console.log('stand', await ev(rd)); await b.key('w', 'keyDown'); await b.sleep(2500); const s = []; for (let i = 0; i < 6; i++) { s.push(await ev(rd)); await b.sleep(150); } console.log('walk', s.join(' ')); await b.key('w', 'keyUp'); await b.sleep(1200); console.log('stand2', await ev(rd));
console.log(JSON.stringify(b.errors.slice(0, 3))); await b.close();
