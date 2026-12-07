// N0BODY, the studio's pixel ghost ("specimen 003"), lives in the room. Same drawing as Studio (studio-app/n0body.js),
// shown as a glowing dithered billboard. It drifts between favourite spots, reacts to what you do, talks, sleeps at night,
// follows you when you skate, and hides: catch it three times for a secret.
import * as THREE from 'three';
const SPOTS={monitor:[.32,1.32,-2.0],shelf:[2.78,2.02,-1.2],window:[-2.2,1.25,-2.3],park:[2.1,1.1,.1],wall:[-2.5,1.9,-.4],tv:[2.32,2.1,-2.3],chair:[.3,1.1,-1.0],lamp:[-.7,1.35,-2.0]};
const HIDES=[[-1.75,.55,-2.15,'behind the plant'],[0,.18,-2.25,'under the desk'],[2.86,1.88,-.5,'between the books'],[2.15+.333,.83,.1+.117,'in the bowl'],[-2.6,.62,-.05,'on the stool'],[1.1,.62,-2.2,'in the bin']];
const LINES={hello:['Oh. Hi.','You came back.','It\'s quieter in here than in Studio.'],idle:['I like this room.','Have you looked out the window at night?','The tape in the drawer is mine. Don\'t tell anyone.','Try the blacklight with the lamps off.','Type my name. Well, the room\'s name.','Somewhere there\'s a letter under the desk.','The plank goes all the way up to the table.'],
  skate:['Go!','Grind the bowl. Round and round.','I can\'t skate. No feet.'],paint:['Ooh, colour.','Hold still and it drips.'],pick:['Looking at that one.','Careful, that\'s fragile. Probably.'],night:['Zzz.','…five more minutes.'],caught:['Hey!','You found me.','Okay okay, I\'ll come out.']};
const pickL=k=>{const a=LINES[k];return a[Math.random()*a.length|0]};
function loadN0body(){if(globalThis.N0body)return Promise.resolve(globalThis.N0body);
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='studio-app/n0body.js';s.onload=()=>{try{ok(globalThis.N0body||(0,eval)('N0body'))}catch(e){no(e)}};s.onerror=no;document.head.appendChild(s)})}
export function createGhost({scene,camera,interactive,toast,onCaught}){
  const cv=document.createElement('canvas');cv.width=cv.height=160;cv.setAttribute('aria-hidden','true');
  cv.style.cssText='position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:.01;pointer-events:none;z-index:0';document.body.appendChild(cv);
  const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearFilter;
  const mat=new THREE.ShaderMaterial({uniforms:{map:{value:tex},tint:{value:new THREE.Color(1,1,1)},op:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform sampler2D map;uniform vec3 tint;uniform float op;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;c=max(c-vec3(.12),0.)*1.25;gl_FragColor=vec4(c*tint*op,1.);}'});
  const g=new THREE.Mesh(new THREE.PlaneGeometry(1,1),mat);g.scale.setScalar(.34);g.renderOrder=5;g.userData={action:'ghost',noCast:true};g.frustumCulled=false;scene.add(g);interactive.push(g);
  const glow=new THREE.PointLight(0xdfe8ff,.12,1.4,2);scene.add(glow);
  const bubble=document.createElement('div');bubble.id='ghostSay';document.body.appendChild(bubble);
  let body=null,spot='monitor',target=new THREE.Vector3(...SPOTS.monitor),pos=target.clone(),hidden=null,catches=0,sayT=0,nextIdle=8,follow=null,sleeping=false;
  g.position.copy(pos);
  loadN0body().then(N=>{body=N.create({canvas:cv,size:160,options:{effect:'DITHER',reverse:true},ignoreReduced:false});body.setMood&&body.setMood('CURIOUS');setTimeout(()=>say(pickL('hello')),2500)}).catch(()=>{g.visible=false});
  function say(t,d=3.2){if(!t)return;bubble.textContent=t;bubble.classList.add('on');sayT=d}
  function goTo(k){spot=k;target.set(...SPOTS[k]);hidden=null}
  function hide(){const h=HIDES[Math.random()*HIDES.length|0];hidden=h;target.set(h[0],h[1],h[2])}
  const v=new THREE.Vector3();
  const api={get obj(){return g},
    react(evt){if(!body)return;try{body.react(evt)}catch(e){}if(sleeping&&evt!=='idle'){sleeping=false}},
    say,
    poke(){if(!body)return;body.poke&&body.poke();if(hidden){catches++;say(pickL('caught'));if(catches>=3)onCaught&&onCaught();toast&&toast(`Found N0BODY ${hidden[3]} · ${Math.min(catches,3)}/3`);hidden=null;goTo('monitor');setTimeout(()=>hide(),9000)}else{say(pickL(Math.random()<.5?'idle':'hello'));if(Math.random()<.5)setTimeout(()=>{hide();say('Bet you can\'t find me.',2)},2200)}},
    follow(o){follow=o},
    nudge(kind){if(kind==='paint'){goTo('wall');say(pickL('paint'))}else if(kind==='pick')say(pickL('pick'));else if(kind==='skate'){say(pickL('skate'))}},
    tick(dt,t,{night,state}){
      if(follow){follow.getWorldPosition(v);const r=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0);target.copy(v).addScaledVector(r,.16+Math.sin(t*.7)*.03).add(new THREE.Vector3(0,.13+Math.sin(t*1.1)*.02,0))}
      else if(!hidden){nextIdle-=dt;if(nextIdle<=0){nextIdle=14+Math.random()*16;if(Math.random()<.35)hide();else{const ks=Object.keys(SPOTS);goTo(ks[Math.random()*ks.length|0]);if(Math.random()<.4&&!night)say(pickL('idle'))}}}
      pos.lerp(target,1-Math.exp(-dt*(follow?3:1.1)));g.position.copy(pos);g.position.y+=Math.sin(t*1.6)*.025;
      const s=follow?.07:hidden?.16:.34;g.scale.setScalar(g.scale.x+(s-g.scale.x)*Math.min(1,dt*3));
      mat.uniforms.op.value=hidden?.55:1;glow.position.copy(g.position);glow.intensity=(night?.35:.08)*(hidden?.3:1)*(follow?.06:1);
      if(night&&!sleeping&&!follow&&Math.random()<dt*.01&&body){sleeping=true;try{body.setMood('SLEEP')}catch(e){}say(pickL('night'),2)}
      if(body&&body.frames!==api._f){api._f=body.frames;tex.needsUpdate=true}
      if(follow&&sayT>0)sayT=Math.min(sayT,1.2);
      if(sayT>0){sayT-=dt;v.copy(g.position);v.y+=g.scale.y*.6;v.project(camera);const vis=v.z<1&&Math.abs(v.x)<1.1&&Math.abs(v.y)<1.1&&state!=='site';
        bubble.style.transform=`translate(${(v.x+1)/2*innerWidth}px,${(1-v.y)/2*innerHeight}px) translate(-50%,-120%)`;bubble.style.opacity=vis?1:0;if(sayT<=0)bubble.classList.remove('on')}}};
  return api;
}
export {loadN0body};
