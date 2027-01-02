import { media, COARSE } from './media.js';
import {checkCreatorBody} from './creator-body.js';
// Builder characters in Core. The Character page (src/human.js, MakeHuman mesh, 163-bone rig) is the one body system: the player is the character the user sent from the
// Character page (localStorage "n0.core.character"), and every pedestrian, enemy and fighter gets one of a set of looks made by that same builder (sex, build, age, skin, hair,
// clothes), picked by a stable hash of the actor so the same person keeps the same face.
// Cost control: a skinned body is ~19 k vertices, so looks are baked once into templates (geometry and materials cloned, built a few at a time while the game runs), actors share
// templates, and only the nearest `max` actors within `range` wear one (18 and 34 m on desktop, 6 and 24 m on phones). The rest keep the block figure and, further out, the city's
// silhouette proxies. The block figure always animates underneath: the model's bones copy it (rigimport.js).
import * as THREE from 'three';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { createHuman, DEFAULT } from '../human.js';
import { BAKE } from '../skinlayers.js';
import { alive, SOAK, ACTIVE_WORLD } from './alive.js';
import { cloneMaterial } from '../matclone.js';
import { STYLED } from '../styled.js';
import { MZANZI_PRESETS } from '../../ui/mzanzi-presets.js';
import { gameProfile, read, CUSTOM } from '../../ui/mzanzi-state.js';
import { prepareTemplate, instantiate } from './rigimport.js';
import { stream } from './rng.js';
import { Strands } from './strands.js';
const RND = stream('core/builderchars');

/* what people on the street wear: separates, picked one by one. A suit jacket brings its own trousers most of the time. [top, bottom that belongs to it] */
const TOPS = {
  male: [['cut_tee_crew'], ['cut_tee_crew'], ['cut_tee_crew'], ['cut_tee_long'], ['namuhekam_male_polo_shirt'], ['elvs_male_shirt_untucked_bd1'], ['cut_shirt_stripe'], ['cut_jacket_field'], ['toigo_fisherman_sweater'], ['mindfront_knitted_sweater_01'], ['mindfront_tank_top_01'], ['cut_jacket_charcoal', 'cut_trousers_charcoal'], ['cut_jacket_open', 'cut_trousers_midnight'], ['cut_jacket_navy', 'cut_trousers_navy']],
  female: [['cut_tee_fitted'], ['cut_tee_fitted'], ['cut_tee_fitted'], ['toigo_basic_tucked_t-shirt'], ['cut_blouse_stripe'], ['punkduck_sleeveless_shirt'], ['punkduck_v_neck_top'], ['mindfront_knitted_sweater_02'], ['elvs_ruffle_sleeve_peasant_blouse_1'], ['cut_jacket_office', 'cut_skirt_office'], ['cut_jacket_plum', 'cut_trousers_plum']],
};
const WHOLE = { male: ['male_casualsuit01', 'male_casualsuit03', 'male_casualsuit04', 'male_casualsuit06', 'male_worksuit01', 'male_elegantsuit01'], female: ['female_casualsuit01', 'female_casualsuit02', 'female_elegantsuit01'] };   // and now and then somebody in a one-piece outfit
const LOWS = { male: ['cut_jeans_faded', 'cut_jeans_faded', 'elvs_jeans_straight_leg', 'mindfront_male_trousers_1', 'elvs_male_trouser', 'elvs_male_trouser_short_1', 'cut_trousers_charcoal'], female: ['cut_jeans_slim', 'cut_jeans_slim', 'elvs_jeans_straight_leg', 'cut_skirt_olive', 'elvs_pencil_skirt', 'mindfront_female_trousers_1', 'punkduck_female_short_jeans'] };
const PRINTED = { cut_tee_crew: 1, cut_tee_fitted: 1, elvs_male_shirt_untucked_bd1: 1, namuhekam_male_polo_shirt: 1 }, OWN_DYE = /^cut_(jacket|trousers|jeans|skirt)/;   // tailoring and washed denim keep the colour they were made in
/* Cloth has a picture of its own under the dye, and some of those pictures are nearly black: navy on top of one came out as a hole in the street. How bright a picture is on average, once per picture. */
const pale = new WeakMap(), brightness = im => { if (!im) return null; if (pale.has(im)) return pale.get(im); let v = null; try { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let t = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40) { t += .2126 * (d[i] / 255) ** 2.2 + .7152 * (d[i + 1] / 255) ** 2.2 + .0722 * (d[i + 2] / 255) ** 2.2; n++; } v = n ? t / n : null; } catch (e) { /* not a picture that can be read */ } pale.set(im, v); return v; };
const readable = group => group.traverse(n => { if (!n.isMesh || n.userData.kind !== 'clothes') return; for (const m of [].concat(n.material)) { const b = m.color && brightness(m.map?.image); if (!b) continue; const v = b * (m.cloth?.clLift?.value || 1) * (.2126 * m.color.r + .7152 * m.color.g + .0722 * m.color.b); if (v < .034) m.color.multiplyScalar(Math.min(9, .034 / Math.max(v, .001))); } });
const HAIR = { male: ['short01', 'short02', 'short04', 'afro01'], female: ['bob01', 'bob02', 'long01', 'ponytail01', 'braid01', 'short03'] };
const SKIN = ['young_caucasian', 'young_african', 'young_asian', 'middleage_caucasian', 'middleage_african'];
const HAIRC = ['#2b1d14', '#3b2417', '#1a1410', '#6b4a2a', '#8a6a3c', '#4a4a4a', '#b3a58c'], CLOTH = ['#d9d2c6', '#2f3b4a', '#7d2f2a', '#3d5a45', '#5a4a6a', '#b89a5e', '#2b2b2f', '#8a8f94', '#c2410c', '#39556b'];
const pick = (a, r) => a[Math.floor(r() * a.length) % a.length];

/* about one adult in three on the street has ink. Its own dice, so nobody's face or clothes change because of it */
const INKS = ['rose', 'skull', 'swallow', 'protea', 'dagger', 'moth', 'snake', 'koi', 'crown', 'eye', 'moon', 'daggerrose', 'lion', 'mandala', 'palm'];
function inked(n, seed, adult) { let s = (n * 1103515245 + seed * 12345 + 7) >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); r(); if (!adult || r() > .36) return []; const o = [], places = ['forearmL', 'forearmR', 'armL', 'armR', 'handR', 'calfL', 'neck']; for (let i = 0, k = 1 + Math.floor(r() * 3); i < k; i++) { const place = places.splice(Math.floor(r() * places.length), 1)[0], design = r() < .15 && /arm/.test(place) ? pick(['band', 'barb', 'chain'], r) : pick(INKS, r); o.push({ place, design, opacity: .92, old: r() * .5, scale: .9 + r() * .4, rot: 0, dx: 0, dy: 0 }); } return o; }

/** The look of the n-th NPC template: deterministic, varied. */
export function makeLook(n, seed = 11, skins = SKIN, part = null) {
  let s = (n * 2654435761 + seed * 40503) >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), female = part?.sex ? part.sex === 'female' : n % 2 === 1, sex = female ? 'female' : 'male';
  const skin = pick(skins, r), race = skin.includes('african') ? { african: 1, asian: 0, caucasian: 0 } : skin.includes('asian') ? { african: 0, asian: 1, caucasian: 0 } : { african: 0, asian: 0, caucasian: 1 };
  const look = {
    ...structuredClone(DEFAULT), base: sex, gender: female ? 0 : 1, stature: Math.round((female ? 152 : 164) + r() * (female ? 24 : 26)), statureUser: true, age: 0.38 + r() * 0.4, muscle: 0.3 + r() * 0.5, weight: 0.3 + r() * 0.45, race,
    skinTex: skin + '_' + sex, tone: 0.85 + r() * 0.15, hair: { style: pick(HAIR[sex], r), color: pick(HAIRC, r) }, brows: { style: 'eyebrow00' + (1 + Math.floor(r() * 9)), color: pick(HAIRC, r) },
    suit: { style: 'none', color: '#555555' }, shoes: { style: 'shoes0' + (1 + Math.floor(r() * 6)), color: pick(CLOTH, r) }, top: { style: 'none', color: '#555555' }, bottom: { style: 'none', color: '#444444' },
  };
  look.tattoos = inked(n, seed, look.age > .45);
  if (r() < .14) look.suit = { style: pick(WHOLE[sex], r), color: pick(CLOTH, r) }; else { const [t, own] = pick(TOPS[sex], r); look.top = { style: t, color: OWN_DYE.test(t) ? '#ffffff' : pick(CLOTH, r) }; look.bottom = { style: own && r() < .75 ? own : pick(LOWS[sex], r), color: '#ffffff' }; if (PRINTED[t] && r() < .3) look.mat = { top: { print: pick(['shweshwe', 'resort', 'camp', 'check', 'hibiscus'], r) } }; }
  if (!part) return look; if (part.top || part.suit) delete look.mat; const { sex: _s, tag, build, years, dyes, also, styled, extras, chains, ...slots } = part, put = v => Array.isArray(v) ? { style: v[0], color: v[1] } : { style: v, color: '#ffffff' };   // a cast part: named garments instead of a random suit
  for (const [k, v] of Object.entries(slots)) look[k] = put(v); if (slots.top || slots.bottom) look.suit = { style: 'none', color: '#555555' }; else if (slots.suit) for (const k of ['top', 'bottom']) look[k] = { style: 'none', color: '#555555' }; if (styled && STYLED[styled]) Object.assign(look, structuredClone(STYLED[styled].look), { styled }); if (extras) look.extras = structuredClone(extras); if (chains) look.chains = structuredClone(chains); if (years !== undefined) look.age = years; if (build !== undefined) look.weight = build; void [_s, tag, dyes, also]; return look;
}

const lowTier = () => media(COARSE).matches || typeof innerWidth === 'number' && innerWidth < 700;

const MAPS = ['map', 'alphaMap', 'normalMap', 'roughnessMap'], drawn = t => !t || !!(t.image && (t.image.width || t.image.videoWidth) && t.image.complete !== false);
/** Wait until every picture on a body has arrived. Clothes are cut out by their picture's alpha, so until it is here they are not drawn at all and the person stands there bare. A picture that never comes leaves plain, solid cloth. */
export async function dressed(root, ms = 12000) {
  const mats = new Set(); root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) mats.add(m); }); const waiting = () => [...mats].some(m => MAPS.some(k => !drawn(m[k]))), t0 = performance.now();
  while (waiting() && performance.now() - t0 < ms) await new Promise(r => setTimeout(r, 40));
  let bare = 0; for (const m of mats) for (const k of MAPS) if (!drawn(m[k])) { m[k] = null; if (k === 'map' || k === 'alphaMap') { m.alphaTest = 0; m.alphaToCoverage = false; m.transparent = false; } m.needsUpdate = true; bare++; } return bare;
}

const bald = look => !!look.head?.style && look.head.style !== 'none';   // under a hat no hair is loaded
/** What this look should be wearing and is not. A garment whose file failed to load is left out without a word, and the body under it would be worn by everybody who gets this look. */
export function missing(root, look) {
  const on = new Set(); root.traverse(n => { if (n.isMesh && n.userData.kind === 'clothes') on.add(n.name); }); const whole = look.suit?.style && look.suit.style !== 'none';
  const hair = look.hair?.style; if (hair && hair !== 'none' && !hair.startsWith('g:') && !bald(look)) { let has = false; root.traverse(n => { if (n.isMesh && n.userData.kind === 'hair') has = true; }); if (!has) return ['hair ' + hair]; }
  return (whole ? ['suit'] : ['top', 'bottom']).map(k => look[k]?.style).filter(id => id && id !== 'none' && !on.has(id));
}

/* eyes, lashes and shoes lie inside the shadow of the body or under the feet: nobody can see theirs, and each was drawn once more for it */
const casts = m => !/bodyhair|eye|cornea|lash|brow|teeth|tongue|shoe|flats|sandal|sneaker|flop/i.test(m.name);
/* an eyeball is made of thousands of faces for the character page; on somebody in the street a few hundred look the same */
const ball = m => /^(Eye|Cornea)\./.test(m.name) && m.geometry.parameters?.radius ? new THREE.SphereGeometry(m.geometry.parameters.radius, 22, 16) : null;
export class BuilderChars {
  constructor(app, o = {}) {
    this.a = app; this.templates = []; this.want = o.looks || (lowTier() ? 6 : 10); this.max = o.max || (lowTier() ? 6 : 18); this.range = o.range || (lowTier() ? 24 : 34);
    this.h = null; this.busy = false; this.failed = null; this.t = 0; this.userT = null; this.stats = { built: 0, worn: 0, swapped: 0, buildMs: [] }; this.on = o.on !== false; this.started = false; this.tries = 0; this.tried = new Set(); this.actorsDone = new WeakSet(); this.faces = new Map(); this.skins = SKIN; this.cast = null;
  }
  /** Clone the human's current geometry and materials into a standalone object that survives the next look being applied to the same builder. */
  bake(look, name) {
    this.h.hatCut?.(); const h = this.h, root = skClone(h.root); root.name = 'builder:' + name;
    // Skeleton.clone() shares the boneInverses ARRAY with its source, and the builder rewrites that array in place (calculateInverses) for the next look: every earlier template silently took the newest look's
    // inverse binds, so shorter figures were skinned against a taller rest pose (the skin shrank under rigid eyes, which then floated above the head). Give each baked skeleton its own copies.
    root.traverse(m => { if (m.isSkinnedMesh && m.skeleton) m.skeleton.boneInverses = m.skeleton.boneInverses.map(x => x.clone()); });
    root.traverse(m => { if (m.isMesh || m.isSkinnedMesh) { m.geometry = name.startsWith('npc') && ball(m) || m.geometry.clone(); m.material = Array.isArray(m.material) ? m.material.map(x => cloneMaterial(THREE, x)) : cloneMaterial(THREE, m.material); for (const x of [].concat(m.material)) { if (x.skinU) x.skinU.uHero.value = .62; if (x.cloth) x.cloth.clHero.value = .6; if (m.name.startsWith('Chain.') || m.name.startsWith('Extra.metal')) { x.envMapIntensity = 3.4; if ('metalness' in x) { x.metalness = Math.min(x.metalness, .62); x.roughness = Math.max(x.roughness, .3); } /* the sky is a dim mirror for polished gold: let some of the sun colour it directly */ } } m.frustumCulled = false; m.castShadow = casts(m); } });
    // Eyes are painted on one canvas that the builder paints again for the next person: without a copy, everybody in the street (you too) ends up with the eyes of whoever was made last.
    root.traverse(m => { const mt = m.isMesh && /^Eye\./.test(m.name) && m.material, im = mt?.map?.image; if (!im?.getContext) return; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); mt.map = mt.map.clone(); mt.map.source = new THREE.TextureSource(c); mt.map.needsUpdate = true; });
    return root;
  }
  /* one builder, one body at a time: two looks built at once overwrite each other, and you come out wearing a stranger */
  makeTemplate(look, name, valid) {
    const original=look, carry=(name==='you'||name==='reference')&&this.a.myCarryBag;
    if(carry)look=carry(look);
    const injected=!!carry&&!(Array.isArray(original.extras)?original.extras:[]).some(e=>['crossbody','sling','backpack','duffel'].includes(e?.id))&&(Array.isArray(look.extras)?look.extras:[]).some(e=>['crossbody','duffel'].includes(e?.id));
    const job=(this.queue||Promise.resolve()).then(()=>!valid||valid()?this.makeNow(look,name,valid):null).then(T=>{
      if(!T)return null;
      if(injected){
        // The in-game bag is not a change to the saved Character Builder look.
        T.look=original;T.mzCarryInjected=true;
        T.root.traverse(n=>{if(n.isMesh&&/^Extra(?:\.metal)?\.(?:crossbody|duffel)\./.test(n.name)){n.userData.mzCarryInjected=true;n.visible=this.a.myCarryBag===carry&&!!carry.visible?.()&&n.name.includes('.'+(carry.style?.()||'duffel')+'.');}});
      }
      return T;
    });
    this.queue=job.catch(()=>{});return job;
  }
  async makeNow(look, name, valid) {
    const h = this.h, t0 = performance.now(), mine = !name.startsWith('npc'); if (h.portrait) { h.portrait.inkRes = mine ? 2048 : 1024; h.portrait.fuzz = mine ? lowTier() ? .45 : 1 : lowTier() ? 0 : .22; } h.load(look); await h.apply(); if(valid&&!valid())return null; await h.outfit(); if(valid&&!valid())return null; for (let i = 0; missing(h.root, look).length; i++) { if (i > 2) { if (!name.startsWith('npc')) break; throw new Error('these clothes did not load: ' + missing(h.root, look).join(', ')); } await new Promise(r => setTimeout(r, 700 * (i + 1))); await h.outfit(); if(valid&&!valid())return null; } await h.groom?.()?.settled(true); if(valid&&!valid())return null;   /* hair that is grown, not loaded, comes last: without waiting, a body was copied bald, or in the hair of whoever was made before */ const v = h.validate(); if (!v.ok) throw new Error('look failed the rig check: ' + v.errs[0]);
    if (!name.startsWith('npc')) await h.skinLayers?.bake().catch(() => {}); if(valid&&!valid())return null;   /* your own skin is finished before it is copied: tone, tattoos and scars are in the map, the rest is drawn by the shader */
    h.pose('Relaxed'); h.root.updateMatrixWorld(true); const root = this.bake(look, name); await dressed(root); const T = await prepareTemplate({ root, gltf: null, warnings: [], name }, { height: (look.stature || 171) / 100, solve: false });
    if (!T.rigged) throw new Error('builder skeleton did not map to the humanoid roles (' + (T.warnings[0] || T.how) + ')'); T.look = look; if (!name.startsWith('npc') && !lowTier()) T.groom = Strands.keep(h); this.stats.buildMs.push(Math.round(performance.now() - t0)); return T;
  }
  async init() {
    if (this.h || this.busy) return; this.busy = true;
    try { this.h = await createHuman({ THREE, base: 'assets/human/', onTex: () => {} }); this.h.setTier && this.h.setTier('low'); } catch (e) { this.failed = this.userFailed = String(e.message || e); this.busy = false;if(this.a.creatorBody?.mode==='human')this.a.ui?.toast('Chosen human could not load: '+this.failed+'. Project retains the look.'); return; }
    this.busy = false; await this.buildUser();
  }
  userLook() { if(this.a.creatorBody?.mode==='human')return structuredClone(this.a.creatorBody.character.look); try { const launch = gameProfile(); if (launch) { if (launch.kind !== 'custom') return {...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS[launch.kind === 'sienna' ? 'Sienna' : 'Jules'])}; const own=read(sessionStorage,CUSTOM); if (own && !this.h.validateCharacter(own).length) return own.look; if(launch.mode==='online')return {...structuredClone(DEFAULT),...structuredClone(MZANZI_PRESETS.Sienna)}; } const o = JSON.parse(localStorage.getItem('n0.core.character') || 'null'); if (o && !this.h.validateCharacter(o).length) return o.look; } catch (e) { /* none */ } return null; }
  chooseCreator(value,{fresh=false}={}) {
    const body=checkCreatorBody(value), A=this.a, P=A.player;
    if(!body&&!A.creatorBody)return;
    this.userRevision=(this.userRevision||0)+1;A.creatorBody=body;const previous=this.userT;this.userT=null;this.userSent=false;this.failed=this.userFailed=null;this.startupFallback=false;
    if(P?.modelAsset==='builder'||P?.trying){this.detach(P);P.builderT=null;P.builderUser=false;}
    if(fresh&&A.models?.playerModel){A.models.clearActor(P);A.models.playerModel=null;}
    this.releaseUser(previous);
    if(body?.mode==='basic')return;
    if(A.models?.playerModel)return;
    if(body?.mode==='human')A.ui?.toast('Preparing your Character Builder human…',5000);
    if(this.h)this.buildUser();else if(!this.busy){this.started=true;this.init();}
  }
  releaseUser(T){if(!T?.root)return;const geometry=new Set(),materials=new Set(),skeletons=new Set();T.root.traverse(m=>{if(m.isMesh){geometry.add(m.geometry);for(const mt of [].concat(m.material))materials.add(mt);}if(m.isSkinnedMesh&&m.skeleton)skeletons.add(m.skeleton);});for(const g of geometry)g?.dispose();for(const m of materials)m?.dispose();for(const s of skeletons)s.dispose();}
  async buildUser() {
    const revision=this.userRevision||0;
    if(this.a.creatorBody?.mode==='basic'||this.a.models?.playerModel)return;
    const choice=this.a.creatorBody,look=this.userLook();this.userSent=!!look;
    const l=choice?.mode==='human'?look:this.a.myLook?.(look || makeLook(0,3)) || look || makeLook(0,3);
    try {
      if(choice?.mode==='human'){const issues=this.h.validateCharacter(choice.character);if(issues.length)throw Error(issues[0]);}
      const T=await this.makeTemplate(l,look?'you':'reference');
      if(revision!==(this.userRevision||0)||this.a.creatorBody?.mode==='basic'||this.a.models?.playerModel){this.releaseUser(T);return;}
      this.userT=T;this.userFailed=null;this.stats.built++;this.attach(this.a.player,T,true);
    }catch(e){if(revision===(this.userRevision||0)){this.failed=this.userFailed=String(e.message||e);if(choice?.mode==='human')this.a.ui?.toast('Chosen human could not load: '+this.failed+'. Project retains the look.');}}
  }
  /* Begin with the user, not every possible cast member. If the bounded
   * entry gate has to use a basic body, keep it consistent while visible
   * instead of visibly replacing it several seconds after the cover lifts. */
  beginStartup(){this.startupFallback=false;this.startupBasic=new WeakSet();if(this.on&&!this.started&&!this.busy){this.started=true;void this.init();}}
  finishStartup(state){
    const P=this.a.player;
    if(!state.human&&P&&!P.modelAsset){this.startupFallback=true;this.detach(P);this.veil(P,false);}
    for(const ac of state.fallbackWaiting||state.waiting||[]){if(!ac.modelAsset){this.startupBasic ||= new WeakSet();this.startupBasic.add(ac);this.detach(ac);this.veil(ac,false);}}
  }
  /* a new body is made ready out of sight and put on in one go; until then the person keeps the figure they had */
  attach(actor, T, user = false, over = false, immediate = false) {
    if (user&&this.startupFallback || !user&&this.startupBasic?.has(actor) || !actor || !actor.character || actor.modelAsset === 'builder' && !over || actor.trying) return false;
    const drv = instantiate(T, actor.character); drv.group.name = 'builderChar'; drv.group.userData.whole = true; const flash = [];
    drv.group.traverse(n => { if (n.isMesh) { n.material = Array.isArray(n.material) ? n.material.map(x => cloneMaterial(THREE, x)) : cloneMaterial(THREE, n.material); alive(n); n.castShadow = casts(n); if (/cornea/i.test(n.name)) (drv.shine ||= []).push(n); for (const mt of [].concat(n.material)) if (mt.emissive) flash.push({ m: mt, e: mt.emissive.clone() }); } });
    drv.flash = flash; actor.builderT = T; if (actor.character?.root) { const bag = T.mzCarryInjected || !!T.look?.extras?.some(e => ['sling','crossbody','backpack','duffel'].includes(e.id)); actor.character.root.traverse(n => { if (n.name === 'worn sling' || n.name === 'worn pack' || n.name === 'worn duffel') n.visible = !bag; }); }   // one bag is enough
    if (!user) { this.dye(actor, drv.group, T); this.lift(drv.group); } else drv.group.traverse(n => { if (n.isMesh && n.userData.kind === 'clothes') for (const m of [].concat(n.material)) if (m.color && m.map && !(m.cloth?.clLift?.value > 1.01)) { const v = Math.max(m.color.r, m.color.g, m.color.b, .001); if (v < .3) m.color.multiplyScalar(Math.min(4, Math.sqrt(.3 / v))); } });   /* the cloth has a colour of its own under the dye: twice dark is black */ actor.trying = { drv, user, t: this.t };
    if (this.a.shaderWarm?.on && !immediate) drv.group.userData.ready = () => this.wear(actor, drv); else this.wear(actor, drv); return true;
  }
  wear(actor, drv) { if (actor.trying?.drv !== drv) return; const user = actor.trying.user; this.veil(actor, false); actor.trying = null; drv.group.userData.ready = null; const old = actor.modelAsset === 'builder' ? actor.character.model : null; actor.character.useModel(drv); this.shed(old); actor.modelAsset = 'builder'; actor.builderUser = user; this.stats.worn++; if (user) { this.strands?.dispose(); this.strands = actor.builderT.groom ? new Strands(this.a, drv, actor.builderT.groom) : null; if(this.a.creatorBody?.mode==='human')this.a.ui?.toast('Your human is ready to play-test.',4000); } }
  lift(group) { readable(group); }
  shed(m) { m && m.group && m.group.traverse(n => { if (n.isMesh) for (const mt of [].concat(n.material)) mt.dispose(); }); }
  /* another body or other clothes on somebody who has one: the old one stays on until the new one is ready, so nobody turns into the plain figure in between */
  swap(actor, T, user = false, immediate = false) { if (actor.trying) { const d = actor.trying.drv; actor.trying = null; d.group.userData.ready = null; d.dispose(); this.shed(d); } return this.attach(actor, T, user, true, immediate); }
  detach(actor) { if (actor.builderUser && actor.modelAsset === 'builder') { this.strands?.dispose(); this.strands = null; } if (actor.trying) { const d = actor.trying.drv; actor.trying = null; d.group.userData.ready = null; d.dispose(); d.group.traverse(n => { if (n.isMesh) for (const mt of [].concat(n.material)) mt.dispose(); }); } if (actor.modelAsset !== 'builder') return; const m = actor.character.model; actor.character.clearModel(); m && m.group && m.group.traverse(n => { if (n.isMesh) { for (const mt of [].concat(n.material)) mt.dispose(); } }); actor.modelAsset = null; this.stats.swapped++; }
  templateFor(actor) { const k = [...String(actor.id || actor.name || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) >>> 0, any = this.templates.some(Boolean); if (!any) return null;
    const tag = actor.lookTag || null, all = this.templates.filter(Boolean), some = this.cast ? all.filter(q => (q.tag || null) === tag || (tag && q.also === tag)) : all, ready = some.length ? some : all; if (actor.face !== undefined && this.cast?.[actor.face]) { const own = this.templates[actor.face]; if (own) return own; const like = ready.filter(q => q.female === undefined || q.female === (this.cast[actor.face].sex === 'female')), some2 = like.length ? like : ready; if (!this.tried.has(actor.face) && actor.plain) return null; return some2[k % some2.length]; }   /* somebody whose body was decided waits for that one while the street still draws them in their own clothes. Whoever has to be shown now is dressed from what is ready */
    if (this.cast && !some.length && this.tries < this.want) return null;
    const known = this.faces.get(actor.id); if (known && (!this.cast || !some.length || some.includes(known))) return known; const worn = new Set(this.a.combat.actors.filter(a => a.modelAsset === 'builder' && !a.isPlayer).map(a => a.builderT)); let T = null; for (let i = 0; i < ready.length && !T; i++) { const q = ready[(k + i) % ready.length]; if (!worn.has(q)) T = q; }
    if (!T && this.tries < this.want) return null; T ||= ready[k % ready.length]; if (this.faces.size > 400) this.faces.clear(); if (actor.id != null) this.faces.set(actor.id, T); return T;   // nobody nearby shares a face while there is one to spare
  }
  /* the same clothes in another colour: people who share a garment do not share its dye */
  dye(actor, group, T) { if (T.look?.styled) return; /* styled people keep the colours that were chosen together */ if (this.colour && actor.face !== undefined) { const L = T.look, slot = n => ['outer', 'top', 'suit', 'bottom', 'shoes', 'head'].find(k => L[k]?.style === n.name); group.traverse(n => { if (!n.isMesh || n.userData.kind !== 'clothes' || OWN_DYE.test(n.name)) return; const s = slot(n), hex = s && this.colour(actor, s); if (!hex) return; const c = new THREE.Color(hex), v = Math.max(c.r, c.g, c.b, .001); c.multiplyScalar(Math.max(1, .5 / v)); for (const m of [].concat(n.material)) if (m.color) m.color.lerp(c, .8); }); return; }
    const P = T?.dyes || CLOTH; const k = [...String(actor.id || '')].reduce((a, c) => (a * 33 + c.charCodeAt(0)) | 0, 5) >>> 0; let i = 0; group.traverse(n => { if (!n.isMesh || n.userData.kind !== 'clothes' || OWN_DYE.test(n.name)) return; const c = new THREE.Color(P[(k + i++ * 7) % P.length]), v = Math.max(c.r, c.g, c.b, .001); c.multiplyScalar(Math.max(1, .5 / v)); for (const m of [].concat(n.material)) if (m.color) m.color.lerp(c, .8); }); }
  /* the next look to build: the one the nearest person without a body is waiting for, or the next in the list */
  nextLook() { const P = this.a.player.pos, open = i => i < this.want && !this.templates[i] && !this.tried.has(i); let best = -1, bd = 1e9; for (const ac of this.a.combat.actors) if (ac.face !== undefined && open(ac.face)) { const d = Math.hypot(ac.pos.x - P.x, ac.pos.z - P.z); if (d < bd) { bd = d; best = ac.face; } } if (best >= 0) return best; for (let i = 0; i < this.want; i++) if (open(i)) return i; return this.want - 1; }
  /** Called from the fixed step. Builds looks in the background, then dresses the nearest actors. */
  step(dt) {
    const inWorld=!!this.a.geo?.active; ACTIVE_WORLD.value=inWorld?1:0; if(!inWorld)SOAK.value=0;else SOAK.value += ((this.soak || 0) - SOAK.value) * Math.min(1, dt * .25);   // clothes take a few seconds to soak, and to dry
    if(this.a.creatorBody?.mode==='basic'&&!this.started&&!this.a.combat.actors.some(a=>!a.isPlayer))return;
    if (!this.on || (window.__N0_PLAYER__ && !window.__N0_FILES__?.['assets/human/human.json'])) return; this.t += dt; const A = this.a, P = A.player; if (!P) return; BAKE.ms = A.geo && !A.geo.ready ? 0 : this.hurry ? 1.5 : 4;   // while the place loads, as fast as it goes
    if (!this.started) { if (this.t > 1.5) { this.started = true; this.init(); } return; }
    if (!this.h || this.busy) return;
    this.pause = Math.max(0, (this.pause || 0) - dt); const built = this.templates.filter(Boolean).length;   /* making a body is heavy work: never at speed, where nobody can see a face, and with a breath between two */
    if (this.tries < this.want && !this.building && !this.fittingRoom && this.t > 3 && !this.hurry && (!this.pause || built < 2)) { this.building = true; const n = this.nextLook() + 1; this.tries++; const part = this.cast?.[n - 1] || null; this.makeTemplate(makeLook(n, 11, this.skins, part), 'npc' + n).then(T => { T.tag = part?.tag || null; T.female = part ? part.sex === 'female' : undefined; T.also = part?.also || null; T.dyes = part?.dyes || null; return T; }).then(T => (this.a.shaderWarm?.prepare(T.root) || Promise.resolve()).then(() => T)).then(T => { this.templates[n - 1] = T; this.stats.built++; }).catch(e => { this.failed = String(e.message || e); }).finally(() => { this.tried.add(n - 1); this.building = false; this.pause = 1.5; }); }
    if (this.userT && !this.startupFallback && this.a.creatorBody?.mode!=='basic' && !this.a.models?.playerModel && !P.modelAsset && !P.trying) this.attach(P, this.userT, true);
    this.tick = (this.tick || 0) - dt; if (this.tick > 0) return; this.tick = 0.4; let fresh = this.hurry ? 1 : 4;   /* so many newly dressed at a time, and nobody from a fast car */
    const near = []; for (const ac of A.combat.actors) { if (ac.isPlayer || !ac.character) continue; if(this.startupBasic?.has(ac)&&Math.hypot(ac.pos.x-P.pos.x,ac.pos.z-P.pos.z)>this.range+16&&!this.inView(ac))this.startupBasic.delete(ac); if (ac.modelAsset && ac.modelAsset !== 'builder') continue; const d = Math.hypot(ac.pos.x - P.pos.x, ac.pos.z - P.pos.z); if (d < this.range + 4) near.push([d, ac]); }
    for (const q of near) { const ac = q[1]; if (ac.modelAsset === 'builder') q[0] -= 7; if (ac.officer || ac.hp <= 0 || ac.brain?.aggro || ac.state && ac.state !== 'free') q[0] -= 14; }   /* whoever you are fighting, or have just dropped, is who you are looking at */ near.sort((a, b) => a[0] - b[0]);   /* whoever has a body keeps it until somebody is clearly nearer: two people at the same distance do not take turns */
    if (inWorld) this.cover(near);
    const cap=this.max+Math.ceil(this.max/3), keep=new Set();
    // Existing fitted bodies that are reacting or getting up retain their exact
    // mesh and materials before the ordinary nearest-body budget is filled.
    // The grace interval straddles the falling->free transition, and never
    // grows the pool beyond the existing visible-body reserve.
    if(inWorld){
      const hold=this.reactionLooks ||= new WeakMap(), protectedLooks=[];
      for(const ac of A.combat.actors){
        if(ac.isPlayer||ac.modelAsset!=='builder')continue;
        if(ac.fall||/^(hit|down|getup)$/.test(ac.state))hold.set(ac,this.t+1.1);
        const d=Math.hypot(ac.pos.x-P.pos.x,ac.pos.z-P.pos.z);
        if((hold.get(ac)||0)>this.t&&d<=this.range+16&&this.inView(ac))protectedLooks.push([d,ac]);
      }
      protectedLooks.sort((a,b)=>a[0]-b[0]);
      for(const [,ac] of protectedLooks.slice(0,cap))keep.add(ac);
    }
    for(const [d,ac] of near){if(keep.size>=this.max)break;if(d<this.range)keep.add(ac);}
    let spare = cap - keep.size; const held = ac => { if (ac.modelAsset !== 'builder' || spare <= 0 || Math.hypot(ac.pos.x - P.pos.x, ac.pos.z - P.pos.z) > this.range + 16 || !this.inView(ac)) return false; spare--; return true; };   /* nobody turns into the plain figure while you can see them */
    for (const ac of A.combat.actors) if (!ac.isPlayer && (ac.modelAsset === 'builder' || ac.trying) && !keep.has(ac) && !held(ac)) this.detach(ac); else if (ac.trying && this.t - ac.trying.t > 2.5) this.wear(ac, ac.trying.drv);
    for (const ac of keep) if (ac.modelAsset !== 'builder' && !ac.trying && (ac.root.visible !== false || ac.plain) && fresh > 0) { const T = this.templateFor(ac); if (T && this.attach(ac, T)) fresh--; }
  }
  /* somebody has to be seen now (hit, falling, fighting): their body goes on this instant, whatever it was waiting for. Nobody who is there is ever hidden */
  now(ac) { if (!this.on || this.failed || this.startupBasic?.has(ac) || !ac?.character || ac.modelAsset || ac.isPlayer) return !!ac?.modelAsset; if (!ac.trying) { const was = ac.plain; ac.plain = false; const T = this.templateFor(ac) || this.templates.find(Boolean); ac.plain = was; if (!T || !this.attach(ac, T)) return false; } if (ac.trying) this.wear(ac, ac.trying.drv); return !!ac.modelAsset; }
  cover(near) { const P = this.a.player; this.veil(P, this.on && !this.startupFallback && !this.failed && !P.modelAsset && !this.a.models?.playerModel && this.a.creatorBody?.mode !== 'basic' && this.t < 45); let n = 0; for (const [, ac] of near) if (!ac.plain && !ac.modelAsset && ac.root.visible !== false && n < 2 && this.now(ac)) n++; }
  veil(ac, on) { if (!!ac?.veiled === !!on || !ac?.character) return; ac.veiled = on; ac.character.root.traverse(o => { if (o.isMesh) on ? o.layers.disable(0) : o.layers.enable(0); }); }
  inView(ac) { const c = this.a.camera; if (!c) return true; const e = c.matrixWorld.elements, dx = ac.pos.x - e[12], dy = ac.pos.y + 1 - e[13], dz = ac.pos.z - e[14], d = Math.hypot(dx, dy, dz) || 1; return -(dx * e[8] + dy * e[9] + dz * e[10]) / d > .3; }
  worn() { return this.a.combat.actors.filter(a => a.modelAsset === 'builder').length; }
  state() { return { ready: this.templates.filter(Boolean).length, want: this.want, user: this.a.creatorBody?.mode==='basic'?'basic':this.userSent ? 'sent' : this.userT ? 'reference' : null, worn: this.worn(), max: this.max, range: this.range, failed: this.failed, buildMs: this.stats.buildMs, swapped: this.stats.swapped }; }
}
void RND;
