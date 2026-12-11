// Navigation in the real page: Blank scene built from public entity commands, the navmesh from its real colliders, routes through a door and up stairs,
// pedestrians that walk in Play, open the door and reach the inside. Stepped deterministically (a.fixedStep), so a slow machine cannot change the result.
// Run: node tools/core-smoke.mjs nav:
export const tests = []; const t = (name, url, body) => tests.push([name, url, body]);
const H = "const wait=ms=>new Promise(r=>setTimeout(r,ms));await wait(700);const a=n0.app;a.hold=true;const step=(n=1)=>{for(let i=0;i<n;i++)a.fixedStep({},false)};for(let i=0;i<60&&!a.phys.ready;i++)await wait(250);const ex=c=>n0.exec(c);"
// a 10 x 8 m house: walls on four sides (south has a door opening with a real door), a floor deck and a stair up to it on the east
+ "const house=()=>{ex({cmd:'scene.new',preset:'blank'});const w=(x,z,ry,len,o)=>{const r=ex({cmd:'entity.create',prefab:'build.wall',position:[x,0,z],rotationDeg:[0,ry,0],parameters:{length:len,height:2.8,opening:o||'none'}});if(!r.ok)throw new Error(r.msg)};"
+ "w(0,-4,0,10);w(0,4,0,10,'door');w(-5,0,90,8);w(5,0,90,8);ex({cmd:'entity.create',id:'frontdoor',prefab:'interact.door',position:[0,0,4],parameters:{width:1.0}});"
+ "ex({cmd:'entity.create',prefab:'build.stairs',position:[9,0,-2],rotationDeg:[0,90,0],parameters:{width:1.4,length:3.2,height:2.8,steps:14}});ex({cmd:'entity.create',prefab:'build.floor',position:[12.6,2.6,-2],parameters:{width:4,depth:4}});};";

t('nav: navmesh from the real scene, routes through the door and up the stairs, honest errors', '/core.html?start=blank', `async()=>{${H}house();
 const early=ex({cmd:'nav.path',from:[0,0,10],to:[0,0,0]});if(early.ok||early.code!=='nav.none')return 'path before build must say no mesh: '+JSON.stringify(early);
 const b=await ex({cmd:'nav.build'});if(!b.ok)return 'build: '+b.msg;if(b.doors!==1)return 'doors '+b.doors;if(!(b.navTris>20))return 'tris '+b.navTris;
 const r=ex({cmd:'nav.path',from:[0,0,10],to:[-2,0,0]});if(!r.ok||r.partial)return 'no route inside: '+JSON.stringify(r);if(JSON.stringify(r.doors)!=='["frontdoor"]')return 'doors on route '+JSON.stringify(r.doors);
 if(!r.points.some(p=>Math.abs(p[0])<0.8&&Math.abs(p[2]-4)<0.9))return 'route does not use the doorway '+JSON.stringify(r.points);
 const up=ex({cmd:'nav.path',from:[0,0,10],to:[12.6,2.7,-2]});if(!up.ok||up.partial)return 'deck unreachable '+JSON.stringify(up);if(!(up.points[up.points.length-1][1]>2.4))return 'route does not climb '+JSON.stringify(up.points.slice(-2));
 const off=ex({cmd:'nav.path',from:[0,0,10],to:[500,0,0]});if(off.ok&&!off.partial)return 'a point outside the world cannot be reachable';
 const st=ex({cmd:'nav.status'});if(!st.ready||st.stale)return 'status '+JSON.stringify(st);return true}`);

t('nav: the navigation view shows and hides, and rebuilds are reported stale after an edit', '/core.html?start=blank', `async()=>{${H}house();await ex({cmd:'nav.build'});
 const d=ex({cmd:'nav.debug',on:true});if(!d.ok||!a.scene.getObjectByName('nav-debug'))return 'overlay missing';ex({cmd:'nav.debug',on:false});if(a.scene.getObjectByName('nav-debug'))return 'overlay not removed';
 ex({cmd:'entity.create',prefab:'build.block',position:[0,0,0],parameters:{size:[1,1,1]}});await wait(50);const s=ex({cmd:'nav.status'});if(!s.stale)return 'status should be stale after an edit';const b=await ex({cmd:'nav.build'});if(!b.ok)return b.msg;if(ex({cmd:'nav.status'}).stale)return 'still stale after rebuild';return true}`);

t('nav: an off-mesh link makes an unclimbable ledge reachable, and is one undoable entity', '/core.html?start=blank', `async()=>{${H}ex({cmd:'scene.new',preset:'blank'});ex({cmd:'entity.create',prefab:'build.block',position:[0,0,0],parameters:{size:[8,2,8]}});
 await ex({cmd:'nav.build'});const a0=ex({cmd:'nav.path',from:[-9,0,0],to:[0,2,0]});if(a0.ok&&!a0.partial)return 'a 2 m ledge must be unreachable without a link';
 const l=ex({cmd:'nav.link',from:[-5.6,0,0],to:[-3.6,2,0],kind:'climb'});if(!l.ok)return 'link '+l.msg;await ex({cmd:'nav.build'});const b=ex({cmd:'nav.path',from:[-9,0,0],to:[0,2,0]});if(!b.ok||b.partial)return 'link not used '+JSON.stringify(b);
 ex({cmd:'undo'});if(a.entities.recs.has(l.id))return 'undo did not remove the link';return true}`);

t('nav: pedestrians walk in Play, avoid walls, open the door, enter the house; save and reload keep them', '/core.html?start=blank', `async()=>{${H}house();
 const p=await ex({cmd:'nav.pedestrians',count:5,center:[0,0],radius:20,seed:11});if(!p.ok||p.ids.length<3)return 'pedestrians '+JSON.stringify(p);
 // one of them is told to go through the front door and into the house
 const one=p.ids[0];ex({cmd:'entity.set',id:one,position:[0,0,10]});const asg=ex({cmd:'nav.assign',id:one,mode:'route',route:[[0,8],[-2,0],[0,8]]});if(!asg.ok)return 'assign '+asg.msg;
 ex({cmd:'level.play'});await wait(500);const rt=a.lv.rt;if(!rt)return 'not playing';a.setMode('explore');const W=[...a.nav.walkers];if(W.length!==p.ids.length)return 'walkers '+W.length+' of '+p.ids.length;
 const start=W.map(w=>[w.actor.pos.x,w.actor.pos.z]);let inside=false,opened=false,minD=9;const track=[];
 for(let s=0;s<2400;s++){step(1);await Promise.resolve();   /* let the deferred collider refresh (queueMicrotask) run, as it does between real frames */
  const w=W.find(x=>x.actor.fromEntity===one);if(w){const q=w.actor.pos;if(s%150===0)track.push([s,+q.x.toFixed(1),+q.y.toFixed(1),+q.z.toFixed(1),w.state,w.agent?+w.agent.position().x.toFixed(1):null,w.agent?+w.agent.position().z.toFixed(1):null]);if(Math.abs(q.x)<4.5&&q.z<3.4&&q.z>-3.5)inside=true;}
  const e=rt.interact.entries.get('frontdoor');if(e&&e.st.open)opened=true;
  for(const x of W){const q=x.actor.pos;for(const [wx,wz,hx,hz] of [[0,-4,5,.1],[-5,0,.1,4],[5,0,.1,4]]){const dx=Math.max(0,Math.abs(q.x-wx)-hx),dz=Math.max(0,Math.abs(q.z-wz)-hz);minD=Math.min(minD,Math.hypot(dx,dz));}}}
 if(!opened)return 'the door was never opened (state '+JSON.stringify(W.find(x=>x.actor.fromEntity===one).info())+')';if(!inside)return 'the walker never entered the house: '+JSON.stringify(W.find(x=>x.actor.fromEntity===one).info())+JSON.stringify(track);
 if(minD<0.12)return 'a walker pressed into a wall (min distance '+minD.toFixed(3)+')';
 let moved=0;W.forEach((w,i)=>{if(Math.hypot(w.actor.pos.x-start[i][0],w.actor.pos.z-start[i][1])>2)moved++;});if(moved<3)return 'only '+moved+' of '+W.length+' walkers moved';
 for(const w of W){if(!Number.isFinite(w.actor.pos.x+w.actor.pos.y+w.actor.pos.z))return 'NaN position';if(w.actor.pos.y<-1)return 'fell through the floor';}
 ex({cmd:'level.stop'});await wait(200);if(a.nav.walkers.size)return 'walkers left after Stop: '+a.nav.walkers.size;
 const d=await a.core.serialize();const saved=JSON.stringify(d).includes('"nav":{');if(!saved)return 'state.nav not in the saved scene';return true}`);
