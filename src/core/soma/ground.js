import { Vector3, LineSegments, BufferGeometry, LineBasicMaterial } from 'three';
import { profile, Response } from './response.js';
import { panel } from './panel.js';

const modes = ['player','operator','observer'];
const drives = ['hold','shuttle','surge','lift','drive'];
const unit = n => Number.isFinite(n) && Math.abs(n)<=1;
const fail = msg => ({ok:false,msg});

export class ProvingGround {
  constructor(runtime) {
    this.rt = runtime;
    this.app = runtime.a;
    this.mode = 'player';
    this.rate = 1;
    this.selected = 0;
    this.scenario = 'hold';
    this.clock = 0;
    this.offset = new Vector3();
    this.delta = new Vector3();
    this.deck = runtime.deck;
    if (this.deck) this.deck.drive = (dt,target) => this.drive(dt,target);
    this.subjects = [this.app.player,...runtime.actors].map(actor => {
      const tags = this.app.entities.recs.get(actor.fromEntity)?.tags || [];
      actor.soma = new Response(actor,tags.includes('soma-light')?'light':tags.includes('soma-heavy')?'heavy':'regular');
      return actor.soma;
    });
    this.lines = new LineSegments(new BufferGeometry(),new LineBasicMaterial({color:0x39ffdf,depthTest:false}));
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 999;
    this.lines.visible = false;
    this.app.scene.add(this.lines);
    this.ui = panel(this);
  }
  get controlled() {
    return this.mode === 'player' ? this.subjects[this.selected].actor : null;
  }
  drive(dt,target) {
    const deck = this.deck;
    this.clock += dt;
    const t = this.clock;
    if (this.scenario === 'drive') {
      const m = this.app.input.mv;
      const x = (this.mode==='operator'?m.x:0);
      const z = (this.mode==='operator'?-m.y:0);
      this.offset.x = Math.max(-4,Math.min(4,this.offset.x+x*3*dt));
      this.offset.z = Math.max(-2,Math.min(2,this.offset.z+z*3*dt));
    } else if (this.scenario === 'surge') {
      this.offset.x = 1.2*Math.sin(6*t)*Math.sin(Math.min(1,t/3)*Math.PI)**2;
      if(t>=3) this.scenario='hold';
    } else if (this.scenario === 'lift') this.offset.y = 1.45*(1-Math.cos(t*1.8));
    else if (this.scenario === 'shuttle') {
      this.offset.copy(deck.displacement).multiplyScalar(.5-.5*Math.cos(2*Math.PI*t/deck.period));
    }
    // Bound travel speed even when changing programmes mid-cycle.
    const delta = this.delta.copy(this.offset).add(deck.origin).sub(target).clampLength(0,5*dt);
    target.add(delta);
  }
  state() {
    return {ok:true, mode:this.mode, rate:this.rate, selected:this.selected, scenario:this.scenario,
      deck:this.deck?.body.translation(), subjects:this.subjects.map(s=>s.snapshot())};
  }
  exec(c) {
    if (c.cmd==='soma.state') return this.state();
    const id = c.subject ?? this.selected, s = this.subjects[id], v = c.value;
    if (!Number.isInteger(id) || !s) return fail('Unknown subject');
    switch(c.action) {
      case 'select': this.controlled?.tryJump(false,false); this.selected=id; break;
      case 'mode':
        if(!modes.includes(v)) return fail('Use player, operator or observer');
        this.controlled?.tryJump(false,false);
        this.mode=v;
        if (v==='operator' && this.deck) this.offset.copy(this.deck.body.translation()).sub(this.deck.origin);
        if(v==='operator' && this.deck) this.scenario='drive';
        break;
      case 'deck':
        if(!this.deck || !drives.includes(v)) return fail('Select a valid deck programme');
        this.scenario=v; this.clock=0;
        this.offset.copy(this.deck.body.translation()).sub(this.deck.origin);
        break;
      case 'profile': {
        const p=profile(v);
        if(!p || s.actor.fall) return fail('Provide a valid v1 profile while upright');
        s.profile=p; break;
      }
      case 'intent':
        if(v==null) s.intent=null;
        else if(unit(v.x)&&unit(v.z)) s.intent={mx:v.x,mz:v.z,run:!!v.run};
        else return fail('Expected x and z in [-1,1]');
        break;
      case 'brace': s.brace=!!v; break;
      case 'push': {
        const x=c.x??1,z=c.z??0,impulse=v??85;
        if(!unit(x)||!unit(z)||!Number.isFinite(impulse)||impulse<0||impulse>400) return fail('Invalid push');
        const d=new Vector3(x,0,z).setLength(impulse);
        s.disturb(d.x,d.z); break;
      }
      case 'fall': if(!s.release(new Vector3(1.8,0,-1))) return fail('Rig unavailable'); break;
      case 'debug': this.debug=!!v; break;
      case 'rate': if(![0,.25,1].includes(v)) return fail('Use 0, 0.25 or 1'); this.rate=v; break;
      case 'step': {
        const count=v??1;
        if(this.rate!==0 || !Number.isInteger(count)||count<1||count>600) return fail('Pause first, then step 1–600 ticks');
        const now=performance.now();
        for(let i=0;i<count;i++) this.app.fixedStep({},false);
        return {...this.state(),msPerTick:(performance.now()-now)/count};
      }
      case 'reset': {
        const lv=this.app.lv;
        lv.end(); lv.start(); return {ok:true};
      }
      default: return fail('Unknown SOMA action');
    }
    return {ok:true};
  }
  present(camera,dt) {
    this.ui.host.hidden = this.app.ui.modalOpen() || this.app.phone.open;
    const s = this.subjects[this.selected], a=s.actor;
    if(this.mode!=='player' || this.selected!==0) {
      const c=this.app.cam;
      const center=a.rpos.clone(); center.y+=.9;
      const dist=Math.max(3,c.dist)*(this.mode==='operator'?1.7:1);
      const pitch=Math.max(.1,c.pitch);
      camera.position.set(Math.sin(c.yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(c.yaw)*Math.cos(pitch)).multiplyScalar(dist).add(center);
      camera.lookAt(center);
    }
    this.lines.visible=!!this.debug;
    if(this.debug) {
      const points=[], rig=a.fall?.rig;
      if(rig) for(const {a,b} of rig.joints) points.push(rig.p(a),rig.p(b));
      else {
        const state=s.snapshot(), cp=new Vector3(...state.capture);
        points.push(new Vector3(...state.com),cp,cp.clone().addScalar(-.08),cp.clone().addScalar(.08));
        for(const limb of [a.character.legL,a.character.legR,a.character.armL,a.character.armR]) {
          const mid=limb.lo.getWorldPosition(new Vector3());
          points.push(limb.up.getWorldPosition(new Vector3()),mid,mid,limb.end.getWorldPosition(new Vector3()));
        }
      }
      if(this.lines.geometry.attributes.position?.count!==points.length) {
        this.lines.geometry.dispose();
        this.lines.geometry=new BufferGeometry();
      }
      this.lines.geometry.setFromPoints(points);
    }
    this.ui.update(s,dt);
  }
  dispose() {
    this.ui.host.remove();
    this.lines.removeFromParent(); this.lines.geometry.dispose(); this.lines.material.dispose();
    for(const s of this.subjects) delete s.actor.soma;
    if(this.deck) this.deck.drive=null;
  }
}
